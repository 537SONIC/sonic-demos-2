// CM108G 3D Drama Engine — Core Stage, Stylized Cel Shading, Warm Outlines & Texel-Snapped Shadows
// Ported and hardened from atari-moment-theatre-20261219/engine/core.js (with 4-layer NaN-normal Bloom protection)
import * as THREE from 'three';
import { FX } from './fx.js';

export { THREE };

let _grad = null;
export function toonGradient() {
  if (_grad) return _grad;
  const data = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  _grad = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  _grad.minFilter = _grad.magFilter = THREE.NearestFilter;
  _grad.needsUpdate = true;
  return _grad;
}

// ── Zelda-style Stylized Cel Material ────────────────────────────────────
// 1. Crisp 2-band fwidth-antialiased shading with sky-tinted cool/dusk shadows
// 2. World-space triplanar hand-painted brushstroke texture on environment meshes
//    (puppets, boards, and UI panels opt out via userData.noPaint)
let _paintTex = null;
export function paintTexture() {
  if (_paintTex) return _paintTex;
  if (typeof document === 'undefined') return null;
  const N = 512;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // R: value brushstrokes, G: warm/cool shift, B: fine paper grain
  const layer = (n, len, wid, alpha) => {
    const L = document.createElement('canvas');
    L.width = L.height = N;
    const x = L.getContext('2d');
    x.fillStyle = 'rgb(128,128,128)';
    x.fillRect(0, 0, N, N);
    for (let i = 0; i < n; i++) {
      const px = rnd() * N;
      const py = rnd() * N;
      const a = rnd() * Math.PI;
      const l = len * (0.5 + rnd());
      const w = wid * (0.5 + rnd());
      const v = Math.round(60 + rnd() * 136);
      x.fillStyle = `rgba(${v},${v},${v},${alpha})`;
      for (const ox of [-N, 0, N]) {
        for (const oy of [-N, 0, N]) {
          x.save();
          x.translate(px + ox, py + oy);
          x.rotate(a);
          x.beginPath();
          x.ellipse(0, 0, l, w, 0, 0, Math.PI * 2);
          x.fill();
          x.restore();
        }
      }
    }
    return x.getImageData(0, 0, N, N).data;
  };
  const r = layer(900, 46, 9, 0.18);
  const gg = layer(260, 90, 30, 0.22);
  const b = layer(5000, 4, 2, 0.35);
  const img = g.createImageData(N, N);
  for (let i = 0; i < N * N * 4; i += 4) {
    img.data[i] = r[i];
    img.data[i + 1] = gg[i];
    img.data[i + 2] = b[i];
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  _paintTex = new THREE.CanvasTexture(c);
  _paintTex.wrapS = _paintTex.wrapT = THREE.RepeatWrapping;
  _paintTex.colorSpace = THREE.NoColorSpace;
  _paintTex.anisotropy = 4;
  return _paintTex;
}

export const STYLE = {
  uPaint: { value: null },
  uPaintAmt: { value: 0.11 },
  uPaintScale: { value: 0.55 },
  uShadowTint: { value: new THREE.Color(0xced9f0) },
  uSunTint: { value: new THREE.Color(0xfffaf0) },
};

export function stylize(m, { paint = true } = {}) {
  if (!m || !m.isMeshToonMaterial || m.userData.stylized) return m;
  m.userData.stylized = true;
  m.gradientMap = null;
  const usePaint = paint && !m.userData.noPaint;
  if (usePaint && !STYLE.uPaint.value && typeof document !== 'undefined') {
    STYLE.uPaint.value = paintTexture();
  }
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    const floor = usePaint ? '0.50' : '0.58';
    sh.uniforms.uShadowTint = STYLE.uShadowTint;
    sh.uniforms.uSunTint = STYLE.uSunTint;
    // Layer 2 of 4-layer NaN-normal Bloom protection: safe normal normalization in toon irradiance
    sh.fragmentShader = sh.fragmentShader.replace('#include <gradientmap_pars_fragment>', `
      uniform vec3 uShadowTint;
      uniform vec3 uSunTint;
      vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
        float _gnl = length( normal );
        vec3 _gn = _gnl > 1e-5 ? ( normal / _gnl ) : vec3( 0.0, 1.0, 0.0 );
        float d = clamp( dot( _gn, lightDirection ), -1.0, 1.0 );
        float fw = max( fwidth( d ) * 0.65, 0.025 );
        float lit = smoothstep( -0.04 - fw, 0.10 + fw, d );
        float hi = smoothstep( 0.58, 0.82, d ) * 0.10;
        vec3 shCol = uShadowTint * ${floor};
        vec3 litCol = uSunTint * ( 1.0 + hi );
        return mix( shCol, litCol, lit );
      }`);
    if (usePaint) {
      sh.uniforms.uPaint = STYLE.uPaint;
      sh.uniforms.uPaintAmt = STYLE.uPaintAmt;
      sh.uniforms.uPaintScale = STYLE.uPaintScale;
      // Safe normal normalization + multiplication quartic (no pow(0, 4) NaN)
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNrm;')
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvec3 _wn = mat3(modelMatrix) * objectNormal;\nvWNrm = length(_wn) > 1e-5 ? normalize(_wn) : vec3(0.0, 1.0, 0.0);'
        );
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNrm;\nuniform sampler2D uPaint;\nuniform float uPaintAmt, uPaintScale;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float _wl = length(vWNrm);
          vec3 _an = _wl > 1e-5 ? abs(vWNrm / _wl) : vec3(0.0, 1.0, 0.0);
          vec3 bw = _an * _an; bw = bw * bw;
          bw /= max(bw.x + bw.y + bw.z, 1e-5);
          vec3 p = vWPos * uPaintScale;
          vec3 t = texture2D(uPaint, p.zy).rgb * bw.x + texture2D(uPaint, p.xz).rgb * bw.y + texture2D(uPaint, p.xy).rgb * bw.z;
          vec3 t2 = texture2D(uPaint, p.zy * 0.23 + 0.37).rgb * bw.x + texture2D(uPaint, p.xz * 0.23 + 0.37).rgb * bw.y + texture2D(uPaint, p.xy * 0.23 + 0.37).rgb * bw.z;
          float lum = (t.r - 0.5) * 1.4 + (t2.r - 0.5) * 1.0 + (t.b - 0.5) * 0.28;
          float warm = (t2.g - 0.5) * 1.2;
          diffuseColor.rgb *= 1.0 + uPaintAmt * lum;
          diffuseColor.rgb += uPaintAmt * 0.35 * warm * vec3(0.06, 0.02, -0.04);
        }`);
    }
  };
  const key = usePaint ? 'zel2-p' : 'zel2';
  const pk = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => key + (pk ? pk() : '');
  m.needsUpdate = true;
  return m;
}

export function toon(color, opts = {}) {
  const m = new THREE.MeshToonMaterial({
    color: new THREE.Color(color),
    gradientMap: toonGradient(),
    map: opts.map || null,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    vertexColors: !!opts.vertexColors,
  });
  if (opts.emissive !== undefined && opts.emissive !== null) {
    m.emissive = new THREE.Color(opts.emissive);
    m.emissiveIntensity = opts.emissiveIntensity ?? 0.8;
  }
  if (opts.emissiveMap) {
    m.emissiveMap = opts.emissiveMap;
    m.emissive = new THREE.Color(opts.emissive ?? 0xffffff);
    m.emissiveIntensity = opts.emissiveIntensity ?? 1;
  }
  if (opts.noPaint || (opts.map && !opts.paint) || opts.transparent) m.userData.noPaint = true;
  if (opts.noAO) m.userData.noAO = true;
  return stylize(m);
}

// Warm dark-brown silhouette outline shell (Layer 2b: safe zero-normal guard)
const _outlineCache = new Map();
export function outlineMaterial(color = 0x453732, thickness = 0.011, skinned = false) {
  const key = `${color}|${thickness}|${skinned}`;
  if (_outlineCache.has(key)) return _outlineCache.get(key);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uThick = { value: thickness };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uThick;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvec3 _on = length(normal) > 1e-5 ? normalize(normal) : vec3(0.0);\ntransformed += _on * uThick;'
      );
  };
  m.userData.outline = true;
  _outlineCache.set(key, m);
  return m;
}

export function addOutline(mesh, thickness = 0.011, color = 0x453732) {
  if (!mesh.geometry || !mesh.geometry.attributes.normal) return null;
  let o;
  if (mesh.isSkinnedMesh) {
    o = new THREE.SkinnedMesh(mesh.geometry, outlineMaterial(color, thickness, true));
    o.bind(mesh.skeleton, mesh.bindMatrix);
  } else {
    o = new THREE.Mesh(mesh.geometry, outlineMaterial(color, thickness));
  }
  o.userData.isOutline = true;
  o.userData.noAO = true;
  o.castShadow = false;
  o.receiveShadow = false;
  o.raycast = () => {};
  mesh.add(o);
  return o;
}

// Fine architectural ink edges (EdgesGeometry avoids thick outlines on flat walls/boxes)
export function addInkEdges(mesh, thresholdDeg = 28, color = 0x473832, opacity = 0.36) {
  if (!mesh.geometry) return null;
  const line = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry, thresholdDeg),
    new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity })
  );
  line.userData.isOutline = true;
  line.userData.noAO = true;
  line.renderOrder = 2;
  line.raycast = () => {};
  mesh.add(line);
  return line;
}

const SH = 14;
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _v5 = new THREE.Vector3();
const _v6 = new THREE.Vector3();

export class Stage {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: opts.antialias ?? true,
      // Always true by default so Playwright qa.js readPixels luminance checks work reliably
      preserveDrawingBuffer: opts.preserveDrawingBuffer ?? true,
      powerPreference: 'high-performance',
    });
    const maxPR = Math.min(window.innerWidth || 1280, window.innerHeight || 720) < 560 ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(maxPR, window.devicePixelRatio || 1));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.05, 600);
    this.colliders = []; // { box: Box3, name, kind: 'solid'|'glass'|'opening'|'seat'|'decor', obj? }
    this.occluders = []; // meshes that block line of sight
    this.lights = {};
    this._clearHooks = new Set();
    this.setRoot = new THREE.Group();
    this.setRoot.name = 'set';
    this.actorsRoot = new THREE.Group();
    this.actorsRoot.name = 'actors';
    this.scene.add(this.setRoot, this.actorsRoot);
    this._setupLights();
    this.fx = new FX(this);
    this._onResize = () => this.resize();
    this.resize();
    window.addEventListener('resize', this._onResize);
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight(0xdfefff, 0x6b5a4c, 1.25);
    const sun = new THREE.DirectionalLight(0xffffff, 1.9);
    sun.position.set(14, 22, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const c = sun.shadow.camera;
    c.left = -SH;
    c.right = SH;
    c.top = SH;
    c.bottom = -SH;
    c.near = 1;
    c.far = 120;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.012;
    this._sunDir = new THREE.Vector3(14, 22, 10).normalize();
    // Camera-mounted front fill light so speakers' faces stay readable even when backlit
    const key = new THREE.PointLight(0xffffff, 1.25, 16, 1.15);
    key.position.set(0.3, 0.4, 0);
    this.camera.add(key);
    this.scene.add(hemi, sun, sun.target, this.camera);
    this.lights = { hemi, sun, key };
  }

  setLighting({
    sky = 0xdfefff,
    ground = 0x6b5a4c,
    hemi = 1.65,
    sun = 2.4,
    sunColor = 0xfff8ec,
    sunPos = [14, 22, 10],
    bg = 0xbfdcf0,
    fog = null,
    key = 1.0,
    keyColor = 0xfff6ea,
    shadowTint = null,
    sunTint = null,
    grade = null,
  } = {}) {
    const L = this.lights;
    L.key.intensity = key;
    L.key.color.set(keyColor);
    L.hemi.color.set(sky);
    L.hemi.groundColor.set(ground);
    L.hemi.intensity = hemi;
    L.sun.intensity = sun;
    L.sun.color.set(sunColor);
    L.sun.position.set(...sunPos);
    this._sunDir = new THREE.Vector3(...sunPos).normalize();
    this.scene.background = new THREE.Color(bg);
    this._sky(bg, sky);
    this.scene.fog = fog ? new THREE.Fog(fog.color, fog.near, fog.far) : null;
    const hsl = {};
    new THREE.Color(bg).getHSL(hsl);
    if (shadowTint) STYLE.uShadowTint.value.set(shadowTint);
    else if (hsl.l < 0.35) STYLE.uShadowTint.value.set(0x9fb2e0);
    else if (hsl.h < 0.14 || hsl.h > 0.85) STYLE.uShadowTint.value.set(0xd2b8d8);
    else STYLE.uShadowTint.value.set(0xc9dcf5);
    if (sunTint) STYLE.uSunTint.value.set(sunTint);
    else STYLE.uSunTint.value.copy(new THREE.Color(sunColor)).lerp(new THREE.Color(0xffffff), 0.55);
    if (this.fx?.grade) {
      const u = this.fx.grade.uniforms;
      u.uExp.value = grade?.exp ?? (hsl.l < 0.35 ? 1.18 : 1.08);
      u.uLift.value = grade?.lift ?? (hsl.l < 0.35 ? 0.032 : 0.016);
      u.uSat.value = grade?.sat ?? 1.14;
      u.uWarm.value = grade?.warm ?? (hsl.h < 0.14 ? 0.25 : 0.08);
      u.uVig.value = grade?.vig ?? 0.05;
    }
  }

  // Atmospheric gradient SkyDome with painted clouds (day) & twinkling stars (night)
  _sky(bg, skyLight) {
    if (!this.skyDome) {
      if (!STYLE.uPaint.value) STYLE.uPaint.value = paintTexture();
      const u = {
        uHor: { value: new THREE.Color() },
        uZen: { value: new THREE.Color() },
        uCloud: { value: 0 },
        uStar: { value: 0 },
        uCloudCol: { value: new THREE.Color() },
        uPaint: STYLE.uPaint,
        uT: { value: 0 },
      };
      const m = new THREE.ShaderMaterial({
        uniforms: u,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
        fragmentShader: `uniform vec3 uHor, uZen, uCloudCol; uniform float uCloud, uStar, uT; uniform sampler2D uPaint; varying vec3 vDir;
          float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          void main(){
            float _dl = length(vDir);
            vec3 d = _dl > 1e-5 ? (vDir / _dl) : vec3(0.0, 1.0, 0.0);
            float h = d.y;
            vec3 col = mix(uHor, uZen, smoothstep(0.0, 0.58, h));
            col = mix(col, uHor * 0.94, smoothstep(0.0, -0.2, h));
            if (uCloud > 0.0 && h > 0.0) {
              vec2 q = d.xz / (h + 0.12) * 0.12 + vec2(uT * 0.004, 0.0);
              float c = texture2D(uPaint, q).g * 0.65 + texture2D(uPaint, q * 2.3 + 0.31).r * 0.35;
              float m = smoothstep(0.49, 0.6, c) * smoothstep(0.0, 0.06, h) * (1.0 - smoothstep(0.55, 0.9, h));
              float shade = smoothstep(0.52, 0.7, texture2D(uPaint, q + vec2(0.0, 0.012)).g);
              col = mix(col, mix(uCloudCol * 0.88, uCloudCol, shade), m * uCloud);
            }
            if (uStar > 0.0 && h > 0.05) {
              vec2 g = d.xz / (h + 0.3) * 115.0; vec2 id = floor(g); float r = h21(id);
              float st = step(0.988, r) * smoothstep(0.24, 0.0, length(fract(g) - 0.5)) * (0.45 + 0.45 * sin(uT * 2.0 + r * 40.0));
              col += vec3(st) * uStar * 0.72 * smoothstep(0.06, 0.32, h);
            }
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }`,
      });
      this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), m);
      this.skyDome.frustumCulled = false;
      this.skyDome.renderOrder = -10;
      this.skyDome.userData.noAO = true;
      this.skyDome.raycast = () => {};
      this.scene.add(this.skyDome);
    }
    const u = this.skyDome.material.uniforms;
    const H = new THREE.Color(bg);
    const hsl = {};
    H.getHSL(hsl);
    u.uHor.value.copy(H).lerp(new THREE.Color(hsl.l > 0.45 ? 0xffffff : 0x7b93cc), hsl.l > 0.45 ? 0.24 : 0.22);
    const Z = new THREE.Color().setHSL(
      hsl.h * 0.65 + 0.6 * 0.35,
      Math.min(1, hsl.s * 1.12 + 0.14),
      hsl.l > 0.45 ? hsl.l * 0.82 : Math.max(0.14, hsl.l * 0.72)
    );
    u.uZen.value.copy(Z);
    const day = hsl.l > 0.38;
    u.uCloud.value = day ? 0.85 : 0.18;
    u.uStar.value = day ? 0 : 0.85;
    u.uCloudCol.value.copy(new THREE.Color(day ? 0xffffff : 0x5c6fa6)).lerp(new THREE.Color(skyLight), 0.25);
  }

  resize() {
    const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h, false);
    if (this.fx) this.fx.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  onClear(fn) {
    if (typeof fn === 'function') this._clearHooks.add(fn);
  }

  clearSet() {
    if (this.setRoot) {
      this.scene.remove(this.setRoot);
      this.setRoot.traverse((o) => {
        if (o.geometry && !o.userData?.shared) o.geometry.dispose();
      });
    }
    this.setRoot = new THREE.Group();
    this.setRoot.name = 'set';
    this.scene.add(this.setRoot);
    this.colliders = [];
    this.occluders = [];
    for (const fn of this._clearHooks) fn();
    this.fx?.invalidate?.();
  }

  // Texel-snapped directional shadow frustum tracking the camera focus point
  _fitShadow() {
    const sun = this.lights.sun;
    const cam = this.camera;
    cam.updateMatrixWorld();
    const o = cam.getWorldPosition(_v1);
    const f = cam.getWorldDirection(_v2);
    let d = 9;
    if (f.y < -0.05) d = Math.min(14, Math.max(3, (o.y - 0.0) / -f.y));
    const ctr = _v3.copy(o).addScaledVector(f, Math.min(d, 9)).setY(Math.max(0, Math.min(o.y, 1.0)));
    const L = this._sunDir;
    const up = Math.abs(L.y) > 0.99 ? _v4.set(1, 0, 0) : _v4.set(0, 1, 0);
    const rx = _v5.crossVectors(up, L).normalize();
    const ry = _v6.crossVectors(L, rx).normalize();
    const ext = Math.round(Math.max(10, Math.min(30, o.y * 1.1 + 8, d + 6 + o.y * 0.6)));
    const sc = sun.shadow.camera;
    if (sc.right !== ext) {
      sc.left = -ext;
      sc.right = ext;
      sc.top = ext;
      sc.bottom = -ext;
      sc.updateProjectionMatrix();
    }
    const texel = (2 * ext) / sun.shadow.mapSize.x;
    const a = Math.round(ctr.dot(rx) / texel) * texel;
    const b = Math.round(ctr.dot(ry) / texel) * texel;
    const cz = ctr.dot(L);
    ctr.copy(rx).multiplyScalar(a).addScaledVector(ry, b).addScaledVector(L, cz);
    sun.target.position.copy(ctr);
    sun.position.copy(ctr).addScaledVector(L, 50);
    sun.target.updateMatrixWorld();
  }

  render() {
    this._fitShadow();
    if (this.skyDome) {
      this.skyDome.position.copy(this.camera.getWorldPosition(_v1));
      this.skyDome.material.uniforms.uT.value = performance.now() / 1000;
    }
    this.fx.render();
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.clearSet();
    this.renderer.dispose();
  }
}

export async function applyBakedAO(stage, glbUrl, aoUrl, { intensity = 0.36, gtaoblend = 0.20 } = {}) {
  const [{ GLTFLoader }, texLoader] = await Promise.all([
    import('../vendor/jsm/loaders/GLTFLoader.js'),
    Promise.resolve(new THREE.TextureLoader()),
  ]);
  try {
    const [gltf, aoTex] = await Promise.all([
      new GLTFLoader().loadAsync(glbUrl),
      texLoader.loadAsync(aoUrl),
    ]);
    aoTex.flipY = false;
    aoTex.colorSpace = THREE.NoColorSpace;
    aoTex.channel = 1;
    aoTex.anisotropy = 4;
    const byName = new Map();
    gltf.scene.traverse((o) => {
      if (o.isMesh && o.name && o.geometry?.attributes?.uv1) byName.set(o.name, o);
    });
    const matMap = new Map();
    let count = 0;
    stage.setRoot.traverse((o) => {
      if (!o.isMesh || o.userData.isOutline || !o.name) return;
      const src = byName.get(o.name);
      if (!src) return;
      const oldGeo = o.geometry;
      o.geometry = src.geometry.clone();
      for (const ch of o.children) {
        if (ch.userData.isOutline) ch.geometry = o.geometry;
      }
      if (oldGeo && !oldGeo.userData?.shared) oldGeo.dispose();
      const origM = o.material;
      if (origM && !Array.isArray(origM) && origM.isMeshToonMaterial) {
        let m = matMap.get(origM.uuid);
        if (!m) {
          m = origM.clone();
          m.onBeforeCompile = origM.onBeforeCompile;
          if (origM.customProgramCacheKey) m.customProgramCacheKey = origM.customProgramCacheKey;
          m.userData = { ...origM.userData, stylized: true, bakedAO: true };
          m.aoMap = aoTex;
          m.aoMapIntensity = intensity;
          m.needsUpdate = true;
          matMap.set(origM.uuid, m);
        }
        o.material = m;
        count++;
      }
    });
    if (count > 0 && stage.fx?.setAOBlend) stage.fx.setAOBlend(gtaoblend);
    stage.bakedAOCount = count;
    return count;
  } catch (e) {
    console.warn('applyBakedAO skipped:', e?.message || e);
    return 0;
  }
}
