// CM108G 3D Drama Engine — Post-Processing Pipeline (GTAO, Bokeh DoF, Bloom, Rim Light, Grade)
// Enforces 4-layer NaN/Inf protection + adaptive GPU governor (mobile <560px / ?fx=low / ?fx=0)
import * as THREE from 'three';
import { EffectComposer } from '../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from '../vendor/jsm/postprocessing/GTAOPass.js';
import { BokehPass } from '../vendor/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from '../vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from '../vendor/jsm/postprocessing/ShaderPass.js';

// Shared view-space Fresnel rim light for stylized character separation
export const RIM = {
  uRim: { value: 0.36 },
  uRimColor: { value: new THREE.Color(0xfff5e4) },
};

// Gently boost untextured emissives (lamp shades, bulbs) without blowing out boards/screens
function boostGlow(m) {
  if (!m || m.userData.glowBoosted) return;
  m.userData.glowBoosted = true;
  if (m.emissive && !m.map && !m.emissiveMap && m.emissiveIntensity > 0 && m.emissive.getHex() !== 0) {
    m.emissiveIntensity *= 2.2;
  }
}

// Layer 3 of 4-layer NaN-normal Bloom protection: guard normal & view-vector division in rim shader
function patchToon(m) {
  if (!m || m.userData.rimPatched || !m.isMeshToonMaterial) return;
  m.userData.rimPatched = true;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uRim = RIM.uRim;
    sh.uniforms.uRimColor = RIM.uRimColor;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uRim;\nuniform vec3 uRimColor;')
      .replace('#include <opaque_fragment>', `
        {
          float _nl = length(normal);
          float _vl = length(vViewPosition);
          vec3 _nn = _nl > 1e-5 ? (normal / _nl) : vec3(0.0, 0.0, 1.0);
          vec3 _nv = _vl > 1e-5 ? (vViewPosition / _vl) : vec3(0.0, 0.0, 1.0);
          float ndv = clamp(dot(_nn, _nv), 0.0, 1.0);
          float rimF = smoothstep(0.58, 0.90, 1.0 - ndv);
          outgoingLight += uRimColor * rimF * uRim * (0.35 + 0.65 * diffuseColor.rgb);
        }
        #include <opaque_fragment>`);
  };
  const pk = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => 'rim2' + (pk ? pk() : '');
  m.needsUpdate = true;
}

// Layer 4b: Finite clamp in GradeShader + clean warm sRGB color grading and gentle vignette
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uVig: { value: 0.05 },
    uSat: { value: 1.14 },
    uCon: { value: 1.03 },
    uWarm: { value: 0.14 },
    uExp: { value: 1.08 },
    uLift: { value: 0.018 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uVig, uSat, uCon, uWarm, uExp, uLift;
    varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 sc = vec3(
        (c.r >= 0.0 && c.r < 64.0) ? c.r : 0.0,
        (c.g >= 0.0 && c.g < 64.0) ? c.g : 0.0,
        (c.b >= 0.0 && c.b < 64.0) ? c.b : 0.0
      );
      vec3 col = sc * uExp + vec3(uLift);
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, uSat);
      col = (col - 0.5) * uCon + 0.5;
      col += vec3(0.016, 0.007, -0.012) * uWarm;
      vec2 d = vUv - 0.5;
      d.x *= 1.35;
      col *= 1.0 - uVig * smoothstep(0.38, 0.98, length(d));
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a);
    }`,
};

export class FX {
  constructor(stage) {
    const q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
    this.enabled = q.get('fx') !== '0';
    this.stage = stage;
    const { renderer, scene, camera } = stage;
    const W = Math.max(1, renderer.domElement.clientWidth || window.innerWidth || 1280);
    const H = Math.max(1, renderer.domElement.clientHeight || window.innerHeight || 720);
    this.low = q.get('fx') === 'low' || Math.min(W, H) < 560;
    this.focus = { dist: 6, aperture: 0, target: 0 };
    this._frame = 0;
    this._outlineList = [];
    this.ao = null;
    this.bokeh = null;
    this.bloom = null;
    this.grade = null;
    this.composer = null;

    if (!this.enabled) return;

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

    // On mobile (<560px) or ?fx=low, skip both GTAO and Bokeh cleanly for crisp 60fps performance
    if (!this.low) {
      const ao = new GTAOPass(scene, camera, W, H);
      ao.output = GTAOPass.OUTPUT.Default;
      ao.blendIntensity = 0.26;
      ao.updateGtaoMaterial({ radius: 0.32, distanceExponent: 1.5, thickness: 0.85, scale: 1.0, samples: 12 });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 });
      // Exclude outlines, sprites, and userData.noAO meshes from GTAO so they never cast gray halos
      const orig = ao._renderOverride.bind(ao);
      ao._renderOverride = (...args) => {
        this._outlines(false);
        orig(...args);
        this._outlines(true);
      };
      composer.addPass(ao);
      this.ao = ao;

      this.bokeh = new BokehPass(scene, camera, { focus: 6, aperture: 0.0, maxblur: 0.006 });
      this.bokeh.enabled = false;
      composer.addPass(this.bokeh);
    }

    this.bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.16, 0.35, 1.65);
    // Layer 4a of 4-layer NaN-normal Bloom protection: clamp NaN/Inf before separable Gaussian blur
    this.bloom.materialHighPassFilter.fragmentShader = this.bloom.materialHighPassFilter.fragmentShader.replace(
      'vec4 texel = texture2D( tDiffuse, vUv );',
      'vec4 texel = texture2D( tDiffuse, vUv );\ntexel.rgb = vec3((texel.r >= 0.0 && texel.r < 64.0) ? texel.r : 0.0, (texel.g >= 0.0 && texel.g < 64.0) ? texel.g : 0.0, (texel.b >= 0.0 && texel.b < 64.0) ? texel.b : 0.0);'
    );
    this.bloom.materialHighPassFilter.needsUpdate = true;
    composer.addPass(this.bloom);

    composer.addPass(new OutputPass());
    this.grade = new ShaderPass(GradeShader);
    composer.addPass(this.grade);
    this.composer = composer;
  }

  _outlines(v) {
    for (const o of this._outlineList) {
      o.visible = v && o.userData._vis !== false;
    }
  }

  invalidate() {
    this._outlineList = [];
    this._frame = 0;
  }

  prepare() {
    const list = [];
    this.stage.scene.traverse((o) => {
      const mm = o.material;
      const matNoAO = mm && (Array.isArray(mm) ? mm.some((x) => x?.userData?.noAO) : mm.userData?.noAO);
      if (o.userData?.isOutline || o.isSprite || o.userData?.noAO || matNoAO) {
        list.push(o);
      }
      if (!mm) return;
      for (const x of Array.isArray(mm) ? mm : [mm]) {
        patchToon(x);
        boostGlow(x);
      }
    });
    this._outlineList = list;
  }

  setSize(w, h) {
    if (this.composer) {
      this.composer.setSize(w, h);
      this.composer.setPixelRatio(this.stage.renderer.getPixelRatio());
    }
  }

  setAOBlend(v) {
    if (this.ao) this.ao.blendIntensity = v;
  }

  // Adaptive GPU governor: if 2s rolling average frame time > 28ms on live devices,
  // step down GTAO -> Bokeh -> pixelRatio down to 1.0 (disabled under webdriver QA)
  _adapt() {
    if (typeof navigator !== 'undefined' && navigator.webdriver) return;
    if (this._frame < 180) return;
    const now = performance.now();
    if (this._last) {
      const dt = now - this._last;
      if (dt < 250) { // ignore tab-switch pause spikes
        this._acc = (this._acc || 0) + dt;
        this._n = (this._n || 0) + 1;
      }
    }
    this._last = now;
    if (this._acc > 2000 && this._n > 0) {
      const avg = this._acc / this._n;
      this._acc = 0;
      this._n = 0;
      if (avg > 28) {
        if (this.ao && this.ao.enabled) {
          this.ao.enabled = false;
        } else if (this.bokeh && this.bokeh.enabled) {
          this.bokeh.enabled = false;
          this._bokehDisabled = true;
        } else {
          const r = this.stage.renderer;
          const pr = r.getPixelRatio();
          if (pr > 1) {
            r.setPixelRatio(Math.max(1, pr - 0.5));
            this.stage.resize();
          }
        }
      }
    }
  }

  render() {
    this._adapt();
    if (this._frame++ % 90 === 0) this.prepare();
    if (!this.composer) {
      this.stage.renderer.render(this.stage.scene, this.stage.camera);
      return;
    }
    if (this.bokeh && !this._bokehDisabled) {
      const f = this.focus;
      f.cur = f.cur == null ? f.dist : f.cur + (f.dist - f.cur) * (f.snap ? 1 : 0.2);
      f.ap = f.ap == null ? f.aperture : f.ap + (f.aperture - f.ap) * (f.snap ? 1 : 0.15);
      f.snap = false;
      const u = this.bokeh.uniforms;
      u.focus.value = f.cur;
      u.aperture.value = f.ap;
      this.bokeh.enabled = f.ap > 0.00005;
    } else if (this.bokeh) {
      this.bokeh.enabled = false;
    }
    for (const o of this._outlineList) o.userData._vis = o.visible;
    this.composer.render();
  }
}
