// CM108G 3D Drama Engine — Stylized Atmospheric VFX (Clouds, Mist, Motes, Cel River)
import { THREE } from './core.js';

let _cloudTex = null;
function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export function cloudAtlasTexture() {
  if (_cloudTex) return _cloudTex;
  const S = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const paintCloud = (ox, oy, puffs) => {
    for (const [px, py, r] of puffs) {
      const g = ctx.createRadialGradient(ox + px, oy + py + 12, r * 0.15, ox + px, oy + py + 12, r);
      g.addColorStop(0, 'rgba(196,208,224,0.92)');
      g.addColorStop(0.65, 'rgba(182,196,214,0.58)');
      g.addColorStop(1, 'rgba(182,196,214,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ox + px, oy + py + 12, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const [px, py, r] of puffs) {
      const g = ctx.createRadialGradient(ox + px - 6, oy + py - 10, r * 0.1, ox + px, oy + py - 6, r * 0.88);
      g.addColorStop(0, 'rgba(255,253,248,0.98)');
      g.addColorStop(0.62, 'rgba(246,248,252,0.82)');
      g.addColorStop(1, 'rgba(246,248,252,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ox + px, oy + py - 6, r * 0.88, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const layouts = [
    [[72, 138, 42], [116, 120, 56], [162, 126, 48], [198, 142, 34]],
    [[64, 142, 36], [104, 114, 52], [148, 108, 60], [192, 132, 42]],
    [[80, 136, 48], [128, 118, 54], [176, 132, 44], [128, 146, 42]],
    [[76, 132, 40], [118, 126, 46], [166, 122, 50], [202, 138, 30]],
  ];
  layouts.forEach((puffs, i) => paintCloud((i % 2) * H, Math.floor(i / 2) * H, puffs));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  _cloudTex = t;
  return t;
}

let _mistTex = null;
export function mistPuffTexture() {
  if (_mistTex) return _mistTex;
  const N = 256;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const ctx = c.getContext('2d');
  const rnd = seeded(88);
  for (let i = 0; i < 6; i++) {
    const px = 80 + rnd() * 96;
    const py = 96 + rnd() * 64;
    const r = 52 + rnd() * 34;
    const g = ctx.createRadialGradient(px, py, 6, px, py, r);
    g.addColorStop(0, 'rgba(255,255,255,0.48)');
    g.addColorStop(0.55, 'rgba(246,249,255,0.22)');
    g.addColorStop(1, 'rgba(246,249,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  _mistTex = t;
  return t;
}

function makeSpriteFromAtlas(tex, variant, color, opacity) {
  const mat = new THREE.SpriteMaterial({
    map: tex.clone(),
    color,
    opacity,
    transparent: true,
    depthWrite: false,
    fog: true,
    toneMapped: true,
  });
  mat.map.needsUpdate = true;
  mat.map.repeat.set(0.5, 0.5);
  mat.map.offset.set((variant % 2) * 0.5, Math.floor(variant / 2) * 0.5);
  const sp = new THREE.Sprite(mat);
  sp.userData.noAO = true;
  sp.raycast = () => {};
  sp.renderOrder = 2;
  return sp;
}

export function addVolumetricClouds(set, {
  count = 16,
  xRange = [-95, 95],
  yRange = [16, 30],
  zRange = [-88, -32],
  scale = [14, 28],
  color = 0xf4f7fc,
  opacity = 0.72,
  speed = [0.25, 0.65],
  seed = 7,
} = {}) {
  const atlas = cloudAtlasTexture();
  const rnd = seeded(seed);
  const items = [];
  const grp = new THREE.Group();
  grp.name = 'vfx_clouds';
  grp.userData.noAO = true;
  set.root.add(grp);
  for (let i = 0; i < count; i++) {
    const sp = makeSpriteFromAtlas(atlas, i % 4, new THREE.Color(color), opacity * (0.72 + rnd() * 0.32));
    const sx = scale[0] + rnd() * (scale[1] - scale[0]);
    const sy = sx * (0.42 + rnd() * 0.16);
    sp.scale.set(sx, sy, 1);
    const x = xRange[0] + rnd() * (xRange[1] - xRange[0]);
    const y = yRange[0] + rnd() * (yRange[1] - yRange[0]);
    const z = zRange[0] + rnd() * (zRange[1] - zRange[0]);
    sp.position.set(x, y, z);
    grp.add(sp);
    items.push({
      sp,
      spd: speed[0] + rnd() * (speed[1] - speed[0]),
      baseOp: sp.material.opacity,
      baseY: y,
      phase: rnd() * Math.PI * 2,
    });
  }
  const api = { group: grp, items };
  api.setTint = (col, opScale = 1) => {
    const c = new THREE.Color(col);
    for (const it of items) {
      it.sp.material.color.copy(c);
      it.sp.material.opacity = it.baseOp * opScale;
    }
  };
  set.onFrame((t, dt) => {
    const span = xRange[1] - xRange[0];
    for (const it of items) {
      it.sp.position.x += it.spd * dt;
      if (it.sp.position.x > xRange[1]) it.sp.position.x -= span;
      it.sp.position.y = it.baseY + Math.sin(t * 0.25 + it.phase) * 0.35;
    }
  });
  return api;
}

export function addLowMist(set, {
  count = 14,
  xRange = [-75, 75],
  yRange = [0.6, 2.8],
  zRange = [-50, -6],
  scale = [16, 30],
  color = 0xdce6ee,
  opacity = 0.28,
  speed = [0.35, 0.9],
  seed = 19,
} = {}) {
  const tex = mistPuffTexture();
  const rnd = seeded(seed);
  const items = [];
  const grp = new THREE.Group();
  grp.name = 'vfx_mist';
  grp.userData.noAO = true;
  set.root.add(grp);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: new THREE.Color(color),
      opacity: opacity * (0.65 + rnd() * 0.55),
      transparent: true,
      depthWrite: false,
      fog: true,
    });
    const sp = new THREE.Sprite(mat);
    const sx = scale[0] + rnd() * (scale[1] - scale[0]);
    sp.scale.set(sx, sx * 0.26, 1);
    const x = xRange[0] + rnd() * (xRange[1] - xRange[0]);
    const y = yRange[0] + rnd() * (yRange[1] - yRange[0]);
    const z = zRange[0] + rnd() * (zRange[1] - zRange[0]);
    sp.position.set(x, y, z);
    sp.userData.noAO = true;
    sp.raycast = () => {};
    sp.renderOrder = 3;
    grp.add(sp);
    items.push({
      sp,
      spd: speed[0] + rnd() * (speed[1] - speed[0]),
      baseOp: mat.opacity,
      phase: rnd() * Math.PI * 2,
    });
  }
  const api = { group: grp, items };
  api.setTint = (col, opScale = 1) => {
    const c = new THREE.Color(col);
    for (const it of items) {
      it.sp.material.color.copy(c);
      it.sp.material.opacity = it.baseOp * opScale;
    }
  };
  set.onFrame((t, dt) => {
    const span = xRange[1] - xRange[0];
    for (const it of items) {
      it.sp.position.x += it.spd * dt;
      if (it.sp.position.x > xRange[1]) it.sp.position.x -= span;
      it.sp.material.opacity = Math.min(0.65, it.baseOp * (0.85 + 0.15 * Math.sin(t * 0.4 + it.phase)));
    }
  });
  return api;
}

export function addAtmosphericMotes(set, {
  count = 140,
  bounds = [[-8, 8], [0.4, 4.2], [-6, 6]],
  color = 0xffecc8,
  size = 0.09,
  opacity = 0.42,
  drift = [0.08, 0.12, 0.04],
  rain = false,
  seed = 31,
} = {}) {
  const rnd = seeded(seed);
  const pos = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const [xr, yr, zr] = bounds;
  for (let i = 0; i < count; i++) {
    pos[i * 3] = xr[0] + rnd() * (xr[1] - xr[0]);
    pos[i * 3 + 1] = yr[0] + rnd() * (yr[1] - yr[0]);
    pos[i * 3 + 2] = zr[0] + rnd() * (zr[1] - zr[0]);
    phase[i] = rnd() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  const uniforms = {
    uT: { value: 0 },
    uColor: { value: new THREE.Color(color) },
    uSize: { value: size * (typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1) },
    uOpacity: { value: opacity },
    uRain: { value: rain ? 1 : 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    fog: false,
    vertexShader: `
      attribute float aPhase;
      uniform float uT, uSize;
      varying float vFade;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(1.5, -mv.z);
        gl_PointSize = clamp(uSize * 340.0 / dist, 1.5, 16.0);
        vFade = 0.55 + 0.45 * sin(uT * 1.4 + aPhase);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity, uRain;
      varying float vFade;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float a = uRain > 0.5
          ? smoothstep(0.14, 0.02, abs(p.x + p.y * 0.2)) * smoothstep(0.5, 0.05, abs(p.y))
          : smoothstep(0.5, 0.08, length(p));
        if (a < 0.02) discard;
        gl_FragColor = vec4(uColor, a * uOpacity * vFade);
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.name = rain ? 'vfx_rain_pts' : 'vfx_motes';
  pts.userData.noAO = true;
  pts.raycast = () => {};
  pts.renderOrder = 4;
  set.root.add(pts);
  set.onFrame((t, dt) => {
    uniforms.uT.value = t;
    const arr = geo.attributes.position.array;
    const sx = xr[1] - xr[0];
    const sy = yr[1] - yr[0];
    const sz = zr[1] - zr[0];
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      arr[i3] += drift[0] * dt + (rain ? 0 : Math.sin(t * 0.6 + phase[i]) * 0.08 * dt);
      arr[i3 + 1] += drift[1] * dt;
      arr[i3 + 2] += drift[2] * dt;
      if (arr[i3] > xr[1]) arr[i3] -= sx;
      if (arr[i3] < xr[0]) arr[i3] += sx;
      if (arr[i3 + 1] > yr[1]) arr[i3 + 1] -= sy;
      if (arr[i3 + 1] < yr[0]) arr[i3 + 1] += sy;
      if (arr[i3 + 2] > zr[1]) arr[i3 + 2] -= sz;
      if (arr[i3 + 2] < zr[0]) arr[i3 + 2] += sz;
    }
    geo.attributes.position.needsUpdate = true;
  });
  return {
    points: pts,
    uniforms,
    setColor: (c, op) => {
      uniforms.uColor.value.set(c);
      if (op != null) uniforms.uOpacity.value = op;
    },
  };
}

export function createCelRiverMaterial({ deep = 0x4b6a7d, shallow = 0x7ea2b5, foam = 0xe8f2f6 } = {}) {
  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      uT: { value: 0 },
      uDeep: { value: new THREE.Color(deep) },
      uShallow: { value: new THREE.Color(shallow) },
      uFoam: { value: new THREE.Color(foam) },
      uSun: { value: 0.2 },
    },
  ]);
  return new THREE.ShaderMaterial({
    uniforms,
    fog: true,
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 vWPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWPos = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform float uT, uSun;
      uniform vec3 uDeep, uShallow, uFoam;
      varying vec3 vWPos;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float shore = clamp((vWPos.z + 2.0) / -14.0, 0.0, 1.0);
        vec2 p = vec2(vWPos.x * 0.14 - uT * 0.12, vWPos.z * 0.24);
        float w1 = noise(p);
        float w2 = noise(p * 2.2 + vec2(-uT * 0.18, 1.7));
        float band = smoothstep(0.54, 0.62, w1 * 0.65 + w2 * 0.35);
        vec3 col = mix(uShallow, uDeep, smoothstep(0.0, 0.8, shore));
        col = mix(col, uFoam * 0.92, band * 0.22);
        float edgeFoam = (1.0 - smoothstep(0.0, 0.12, shore)) * smoothstep(0.32, 0.56, w2 + 0.18 * sin(vWPos.x * 0.8 + uT * 1.4));
        col = mix(col, uFoam, edgeFoam * 0.72);
        float gl = smoothstep(0.76, 0.84, w1 * w2 + 0.1 * sin(vWPos.x * 1.5 - uT * 2.2)) * uSun;
        col += vec3(0.95, 0.92, 0.82) * gl * 0.28;
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
