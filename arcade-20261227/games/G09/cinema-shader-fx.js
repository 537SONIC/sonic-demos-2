/**
 * BULDAK Campus Rush — cinema-shader-fx.js (v3.0)
 * 手繪鋼筆墨線 × 水彩宣紙後製渲染管線（WebGL2 Depth+Color Wobble Sobel + Cold-Press Paper）、
 * 水彩漸層雲朵天空球、溫潤日光／冷霧天光影、三層防暈雲台鏡頭、
 * 3 段關節自然擺臂與雙手端碗第一人稱模型（水彩曲帶熱氣）、以及 2D 動漫速度線／衝擊波特效。
 *
 * Export: createCinemaRig(renderer, scene, camera, fxCanvas)
 * Return: { applyLighting, attachViewmodel, updateCameraAndHands, spawnActionFX, renderFrame, setRenderStyle, resize, dispose }
 */
import * as THREE from 'three';
import { PALETTE, ANCHORS, GAME_PHASES, CEL_STYLE } from 'https://537sonic.cc/share/campus-noodle-rush-20261122/contract.js';
import { createCelMaterial, addInkOutline, createCampusTextures } from 'https://537sonic.cc/share/campus-noodle-rush-20261122/campus-textures.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

const WATERCOLOR_INK_HEX = 0x181512;

export function createCinemaRig(renderer, scene, camera, fxCanvas) {
  // ───────────────────────── 基礎設定 ─────────────────────────
  if (renderer) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !window.__lighter;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  camera.near = 0.08;
  camera.updateProjectionMatrix();

  const BASE_FOV = 66;
  const MAX_FOV = 74;
  const textures = createCampusTextures ? createCampusTextures() : {};

  let renderStyle = 'watercolor'; // 'watercolor' | 'cel'
  let currentDpr = clamp((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 1, 2);

  // ───────────────────────── 水彩天空球（跟隨相機 XZ） ─────────────────────────
  const skyUniforms = {
    uZenith: { value: new THREE.Color(0x8eb8cc) },
    uMid: { value: new THREE.Color(0xb6d2de) },
    uHorizon: { value: new THREE.Color(0xd5e4e8) },
    uCloud: { value: new THREE.Color(0xf7f3ea) },
    uCloudShade: { value: new THREE.Color(0xc2d5e0) },
    uTime: { value: 0 },
  };
  const skyGeo = new THREE.SphereGeometry(380, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: true,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uCloud;
      uniform vec3 uCloudShade;
      uniform float uTime;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float a = 0.5;
        float s = 0.0;
        for (int i = 0; i < 4; i++) {
          s += a * vnoise(p);
          p = p * 2.03 + vec2(7.3, 13.1);
          a *= 0.5;
        }
        return s;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);

        // 水彩天空漸層：#8eb8cc (頂) -> #d5e4e8 (地平線) + 微暖宣紙地平暈染
        vec3 grad = mix(uHorizon, uMid, smoothstep(0.0, 0.34, h));
        grad = mix(grad, uZenith, smoothstep(0.28, 0.92, h));
        float horizonGlow = (1.0 - smoothstep(0.0, 0.18, abs(d.y))) * 0.28;
        grad = mix(grad, vec3(0.92, 0.89, 0.83), horizonGlow);

        // 濕畫法柔雲絮
        vec2 skyUv = d.xz / (abs(d.y) + 0.24);
        float cBase = fbm(skyUv * 0.55 + vec2(uTime * 0.004, -uTime * 0.002));
        float cDetail = fbm(skyUv * 1.35 + vec2(4.1, 8.7) - vec2(uTime * 0.003, 0.0));
        float wisp = cBase * 0.72 + cDetail * 0.28;
        float cloudMask = smoothstep(0.50, 0.76, wisp) * smoothstep(0.03, 0.24, h);
        float cloudLit = smoothstep(0.42, 0.75, cDetail + d.y * 0.35);
        vec3 cloudCol = mix(uCloudShade, uCloud, cloudLit);
        vec3 skyCol = mix(grad, cloudCol, cloudMask * 0.74);

        // 水彩紙色微調（轉線性送入渲染管線）
        gl_FragColor = vec4(pow(max(skyCol, 0.0), vec3(2.2)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.name = 'watercolor-sky-dome';
  skyDome.renderOrder = -100;
  skyDome.frustumCulled = false;
  scene.add(skyDome);

  // ───────────────────────── 水彩光影與教室窗光束 ─────────────────────────
  const lightRoot = new THREE.Group();
  lightRoot.name = 'cinema-lights';
  scene.add(lightRoot);

  // 冷霧天光補光 (0x9ec6d8) + 溫潤大地漫射，避免陰影過黑
  const hemi = new THREE.HemisphereLight(0x9ec6d8, 0xbab3a6, 1.05);
  lightRoot.add(hemi);

  // 溫潤日光主光源 (0xfff2dc)
  const sun = new THREE.DirectionalLight(0xfff2dc, 1.58);
  sun.position.set(30, 70, 20);
  sun.castShadow = !window.__lighter;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 160;
  const sc = 38;
  sun.shadow.camera.left = -sc;
  sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc;
  sun.shadow.camera.bottom = -sc;
  sun.shadow.bias = -0.0004;
  lightRoot.add(sun);
  lightRoot.add(sun.target);

  const cafeGlow = new THREE.PointLight(PALETTE.windowWarmGlow, 40, 26, 1.6);
  cafeGlow.position.set(ANCHORS.CAFE_WINDOWS_X[0], 3.2, -229.5);
  lightRoot.add(cafeGlow);

  const bakeryGlow = new THREE.PointLight(PALETTE.windowWarmGlow, 18, 14, 1.8);
  bakeryGlow.position.set(ANCHORS.SHOP_BAKERY.x + 1.2, ANCHORS.SHOP_BAKERY.y + 2.4, ANCHORS.SHOP_BAKERY.z);
  lightRoot.add(bakeryGlow);

  // 室內柔光補光與第一人稱手部補光（保持手部溫潤水彩桃膚色）
  const indoorFill = new THREE.PointLight(0xf6f3ea, 0.0, 16, 1.4);
  indoorFill.position.set(0, 0.45, -0.35);
  const handFill = new THREE.PointLight(0xffe9d6, 1.15, 3.2, 1.6);
  handFill.position.set(0.18, 0.35, 0.22);

  // 403 教室西側窗戶斜射光束（純視覺，僅在 4F 教室附近顯示）
  const shaftGroup = new THREE.Group();
  shaftGroup.name = 'classroom-light-shafts';
  const shaftTex = (() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0.0, 'rgba(255, 244, 214, 0.65)');
    gr.addColorStop(0.45, 'rgba(255, 240, 200, 0.28)');
    gr.addColorStop(1.0, 'rgba(255, 240, 200, 0.0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 256);
    // 窗框切割的細緻亮條
    g.fillStyle = 'rgba(255, 252, 235, 0.22)';
    g.fillRect(14, 0, 42, 220);
    g.fillRect(72, 0, 42, 220);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0xfff3d4,
    map: shaftTex,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const shaftGeo = new THREE.PlaneGeometry(1.75, 4.6);
  [3.6, 5.75, 7.9].forEach((wz) => {
    const plane = new THREE.Mesh(shaftGeo, shaftMat);
    plane.position.set(-7.65, 24.3, wz);
    plane.rotation.set(0.08, Math.PI / 2, -0.78);
    plane.renderOrder = 2;
    shaftGroup.add(plane);
    const cross = new THREE.Mesh(shaftGeo, shaftMat);
    cross.position.set(-7.65, 24.3, wz);
    cross.rotation.set(0.28, Math.PI / 2 - 0.35, -0.76);
    cross.renderOrder = 2;
    shaftGroup.add(cross);
  });
  scene.add(shaftGroup);

  let weather = 'overcast';
  let fogBase = 0.0034;
  let indoorBlend = 0;

  function applyLighting(modifiers = {}) {
    weather = modifiers.weather || 'overcast';
    const skyHex = weather === 'rain' ? 0xb4c4cf : 0xc8d8df;

    if (!scene.background || !scene.background.isColor) scene.background = new THREE.Color(skyHex);
    else scene.background.setHex(skyHex);

    fogBase = weather === 'rain' ? 0.0068 : weather === 'sunny' ? 0.0024 : 0.0034;
    if (!scene.fog || !scene.fog.isFogExp2) scene.fog = new THREE.FogExp2(skyHex, fogBase);
    else {
      scene.fog.color.setHex(skyHex);
      scene.fog.density = fogBase;
    }

    if (weather === 'sunny') {
      hemi.color.setHex(0x9ec6d8);
      hemi.groundColor.setHex(0xc8bfb0);
      hemi.intensity = 1.12;
      sun.color.setHex(0xfff2dc);
      sun.intensity = 1.92;
      sun.position.set(40, 80, 25);
      shaftMat.color.setHex(0xfff1c4);
      shaftMat.opacity = 0.16;
      skyUniforms.uZenith.value.setHex(0x84b4cc);
      skyUniforms.uMid.value.setHex(0xb4d2e0);
      skyUniforms.uHorizon.value.setHex(0xd9e6ea);
      skyUniforms.uCloud.value.setHex(0xfcf8ef);
    } else if (weather === 'rain') {
      hemi.color.setHex(0x90b3c7);
      hemi.groundColor.setHex(0x8e99a6);
      hemi.intensity = 0.92;
      sun.color.setHex(0xe2e8f0);
      sun.intensity = 0.96;
      sun.position.set(20, 70, 30);
      shaftMat.color.setHex(0xd6e4f8);
      shaftMat.opacity = 0.045;
      skyUniforms.uZenith.value.setHex(0x7894a8);
      skyUniforms.uMid.value.setHex(0x9cb3c2);
      skyUniforms.uHorizon.value.setHex(0xbccad4);
      skyUniforms.uCloud.value.setHex(0xdde4ea);
    } else {
      hemi.color.setHex(0x9ec6d8);
      hemi.groundColor.setHex(0xbab3a6);
      hemi.intensity = 1.05;
      sun.color.setHex(0xfff2dc);
      sun.intensity = 1.58;
      sun.position.set(30, 70, 20);
      shaftMat.color.setHex(0xfff4d6);
      shaftMat.opacity = 0.10;
      skyUniforms.uZenith.value.setHex(0x8eb8cc);
      skyUniforms.uMid.value.setHex(0xb6d2de);
      skyUniforms.uHorizon.value.setHex(0xd5e4e8);
      skyUniforms.uCloud.value.setHex(0xf7f3ea);
    }

    cafeGlow.intensity = weather === 'rain' ? 54 : 40;
    bakeryGlow.intensity = weather === 'rain' ? 26 : 18;

    const idx = clamp(Math.floor(num(modifiers.activeWindowIdx, 0)), 0, ANCHORS.CAFE_WINDOWS_X.length - 1);
    cafeGlow.position.set(ANCHORS.CAFE_WINDOWS_X[idx], 3.2, -229.5);
    rain.visible = weather === 'rain';
  }

  // 雨絲：循環使用的線段體積，跟隨相機
  const RAIN_N = 420;
  const RAIN_BOX = { x: 26, y: 16, z: 26 };
  const rainPos = new Float32Array(RAIN_N * 6);
  const rainSeed = new Float32Array(RAIN_N * 3);
  for (let i = 0; i < RAIN_N; i++) {
    rainSeed[i * 3] = Math.random();
    rainSeed[i * 3 + 1] = Math.random();
    rainSeed[i * 3 + 2] = Math.random();
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xdfe8f5,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    fog: false,
  });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);
  let rainT = 0;

  function updateRain(dt, indoor) {
    rain.visible = weather === 'rain' && !indoor;
    if (!rain.visible) return;
    rainT += dt;
    const cx = camera.position.x;
    const cy = camera.position.y;
    const cz = camera.position.z;
    for (let i = 0; i < RAIN_N; i++) {
      const sx = rainSeed[i * 3];
      const sy = rainSeed[i * 3 + 1];
      const sz = rainSeed[i * 3 + 2];
      const fall = (((sy - rainT * (0.9 + sz * 0.5)) % 1) + 1) % 1;
      const x = cx + (sx - 0.5) * RAIN_BOX.x;
      const y = cy - RAIN_BOX.y * 0.5 + fall * RAIN_BOX.y;
      const z = cz + (sz - 0.5) * RAIN_BOX.z;
      const o = i * 6;
      rainPos[o] = x;
      rainPos[o + 1] = y;
      rainPos[o + 2] = z;
      rainPos[o + 3] = x - 0.04;
      rainPos[o + 4] = y - 0.55;
      rainPos[o + 5] = z - 0.03;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  // ───────────────────────── 材質與描邊工具 ─────────────────────────
  const vm = new THREE.Group();
  vm.name = 'viewmodel';

  const cel = (hex, opts = {}) => createCelMaterial(hex, opts);
  const ink = (mesh, scale = CEL_STYLE.handOutlineScale) => {
    const out = addInkOutline(mesh, scale, WATERCOLOR_INK_HEX);
    if (out) {
      out.frustumCulled = false;
      out.castShadow = false;
      out.receiveShadow = false;
    }
    return out;
  };
  function noCull(g) {
    g.traverse((o) => {
      o.frustumCulled = false;
      if (o.isMesh) {
        o.castShadow = false;
        o.receiveShadow = false;
      }
    });
    return g;
  }

  // 溫潤水彩桃膚色手部材質（保有透亮水彩陰影與清晰墨線）
  const skinMat = cel(0xf6cdb2, { emissive: 0x26120a, emissiveIntensity: 0.14 });
  const navyMat = cel(PALETTE.uniformNavy, textures.uniformFabric ? { map: textures.uniformFabric } : {});
  const navySleeveMat = cel(PALETTE.uniformNavy);
  const cuffRibMat = cel(0x1b2338);
  const whiteMat = cel(0xf4efe4);
  const crimsonMat = cel(PALETTE.uniformCrimson);

  // ───────────────────────── 3 段關節人體工學手臂 ─────────────────────────
  const UPPER_LEN = 0.30;
  const FORE_LEN = 0.28;

  // One indexed skin for wrist, palm and all digits. The four distal rims
  // share their web vertices with the palm, and the thumb grows from a side opening.
  const HAND_RING = 32;
  const DIGIT_RING = 8;
  const watchWrist = new THREE.Vector3(-0.057, -0.022, 0.072);
  const watchGrip = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, -0.37, 2.58, 'YXZ'));
  const bowlWrist = (side) => new THREE.Vector3(side * 0.127, -0.059, 0.083);
  const bowlGrip = (side) => new THREE.Quaternion().setFromEuler(new THREE.Euler(
    0.29, side * 0.10, -side * 1.28, 'YXZ',
  ));

  function loftHand(side, curl, opposition, prop = '') {
    const positions = [];
    const faces = [];
    const thumbEdges = new Map();
    const v = (x, y, z) => {
      positions.push(x, y, z);
      return positions.length / 3 - 1;
    };
    const pos = (id) => new THREE.Vector3().fromArray(positions, id * 3);
    const quad = (a, b, c, d) => faces.push(a, b, c, a, c, d);
    const stitch = (a, b) => {
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length;
        quad(a[i], b[i], b[j], a[j]);
      }
    };
    const cap = (ring, tip, start = false) => {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        if (start) faces.push(a, b, tip);
        else faces.push(b, a, tip);
      }
    };
    const sections = [
      [0.046, -0.003, -0.002, 0.024, 0.021],
      [0.024, -0.002, -0.001, 0.021, 0.017],
      [0.004, 0, 0, 0.022, 0.015],
      [-0.016, 0.003, 0.001, 0.029, 0.017],
      [-0.034, 0.003, 0.001, 0.036, 0.019],
      [-0.054, 0.002, 0.001, 0.038, 0.016],
      [-0.069, 0.001, 0, 0.037, 0.013],
    ];
    const palm = sections.map(([z, x, y, width, depth]) =>
      Array.from({ length: HAND_RING }, (_, i) => {
        const angle = i * 2 * Math.PI / HAND_RING;
        const up = Math.sin(angle);
        return v(x + width * Math.cos(angle), y + depth * up + 0.0026 * up ** 2, z - 0.004 * up ** 2);
      }));
    cap(palm[0], v(-0.003, -0.002, 0.048), true);
    for (let row = 0; row < palm.length - 1; row++) {
      for (let i = 0; i < HAND_RING; i++) {
        const j = (i + 1) % HAND_RING;
        const face = [palm[row][i], palm[row + 1][i], palm[row + 1][j], palm[row][j]];
        // Save the boundary of the opening using the winding of its removed faces.
        if (row >= 3 && row <= 4 && (i < 3 || i >= HAND_RING - 3)) {
          face.forEach((a, k) => {
            const b = face[(k + 1) % face.length];
            if (!thumbEdges.delete(`${b}/${a}`)) thumbEdges.set(`${a}/${b}`, [a, b]);
          });
        } else quad(...face);
      }
    }

    const seams = [[0.038, -0.077], [0.017, -0.083], [-0.002, -0.089], [-0.020, -0.084], [-0.037, -0.074]];
    const web = seams.map(([x, z], i) => v(x, -0.001, z + (i > 0 && i < 4 ? 0.003 : 0)));
    const lengths = [0.073, 0.080, 0.074, 0.061];
    const digitRims = lengths.map((length, finger) => {
      const [hi, hz] = seams[finger];
      const [lo, lz] = seams[finger + 1];
      const centerX = (hi + lo) / 2;
      const baseZ = (hz + lz) / 2;
      const width = (hi - lo) / 2;
      const depth = 0.0094 - finger * 0.00058;
      const root = Array.from({ length: DIGIT_RING }, (_, i) => {
        if (i === 0) return web[finger];
        if (i === DIGIT_RING / 2) return web[finger + 1];
        const a = i * 2 * Math.PI / DIGIT_RING;
        return v(centerX + width * Math.cos(a), depth * Math.sin(a), baseZ - 0.004 * Math.abs(Math.sin(a)));
      });
      const bends = [[0, 0.35], [0.43, 0.94], [0.73, 1.48], [1, 1.85]];
      const progress = [0.15, 0.32, 0.47, 0.59, 0.73, 0.85, 0.94, 0.985];
      const center = new THREE.Vector3(centerX, 0, baseZ);
      let prev = root, last = 0;
      const flex = curl * (0.94 + finger * 0.10);
      const angleAt = (t) => {
        const j = bends.findIndex(([end]) => end >= t);
        const [a, from] = bends[j - 1], [b, to] = bends[j];
        return flex * lerp(from, to, (t - a) / (b - a));
      };
      for (const t of progress) {
        const angle = angleAt(t), span = length * (t - last), bend = angleAt((t + last) * 0.5);
        center.y -= Math.sin(bend) * span;
        center.z -= Math.cos(bend) * span;
        center.x += (1.3 - finger) * 0.095 * span * (1 - curl * 0.45);
        last = t;
        const taper = (0.97 - 0.30 * t) * Math.sqrt(1 - Math.max(0, (t - 0.84) / 0.16) ** 2);
        const ring = Array.from({ length: DIGIT_RING }, (_, i) => {
          const a = i * 2 * Math.PI / DIGIT_RING, up = Math.sin(a) * depth * taper;
          return v(center.x + Math.cos(a) * width * taper, center.y + up * Math.cos(angle),
            center.z - up * Math.sin(angle));
        });
        stitch(prev, ring);
        prev = ring;
      }
      cap(prev, v(center.x, center.y - 0.001, center.z - 0.001));
      return root;
    });
    const distal = digitRims.flatMap((rim) => rim.slice(0, 4)).concat(
      [...digitRims].reverse().flatMap((rim) => rim.slice(4)));
    stitch(palm.at(-1), distal);

    const border = new Map([...thumbEdges.values()].map(([a, b]) => [b, a]));
    const first = border.keys().next().value;
    const rim = [first];
    for (let next = border.get(first); next !== first; next = border.get(next)) rim.push(next);
    const rootCenter = rim.reduce((sum, id) => sum.add(pos(id)), new THREE.Vector3()).divideScalar(rim.length);
    const thumbCenters = [
      rootCenter,
      new THREE.Vector3(0.050 - opposition * 0.010, -0.007 - opposition * 0.010, -0.054),
      new THREE.Vector3(0.058 - opposition * 0.021, -0.010 - opposition * 0.023, -0.072),
      new THREE.Vector3(0.061 - opposition * 0.032, -0.013 - opposition * 0.029, -0.090),
    ];
    const thumbCurve = new THREE.CatmullRomCurve3(thumbCenters);
    const along = thumbCurve.getTangent(0.13).normalize();
    const u = new THREE.Vector3(0, 1, 0).cross(along).normalize();
    const w = along.clone().cross(u);
    const radial = rim.map((id) => {
      const p = pos(id).sub(rootCenter);
      return Math.atan2(p.dot(w), p.dot(u));
    });
    let prev = rim;
    for (const t of [0.22, 0.38, 0.55, 0.71, 0.84, 0.94, 0.985]) {
      const center = thumbCurve.getPoint(t);
      const dir = thumbCurve.getTangent(t).normalize();
      u.set(0, 1, 0).cross(dir).normalize();
      w.crossVectors(dir, u).normalize();
      const radius = (0.0135 - t * 0.0048) * Math.sqrt(1 - Math.max(0, (t - 0.83) / 0.17) ** 2);
      const ring = radial.map((angle) => {
        const p = center.clone().addScaledVector(u, radius * Math.cos(angle)).addScaledVector(w, radius * 0.85 * Math.sin(angle));
        return v(p.x, p.y, p.z);
      });
      stitch(prev, ring);
      prev = ring;
    }
    const thumbTip = thumbCurve.getPoint(1);
    cap(prev, v(thumbTip.x, thumbTip.y, thumbTip.z));

    const geometry = new THREE.BufferGeometry();
    const mirror = -side;
    for (let i = 0; i < positions.length; i += 3) positions[i] *= mirror;
    if (mirror < 0) for (let i = 0; i < faces.length; i += 3) [faces[i + 1], faces[i + 2]] = [faces[i + 2], faces[i + 1]];

    if (prop) {
      const wrist = prop === 'bowl' ? bowlWrist(side) : watchWrist;
      const rotation = prop === 'bowl' ? bowlGrip(side) : watchGrip;
      const inverse = rotation.clone().invert();
      const p = new THREE.Vector3();
      for (let i = 0; i < positions.length; i += 3) {
        p.fromArray(positions, i).applyQuaternion(rotation).add(wrist);
        if (prop === 'bowl' && p.y > -0.053 && p.y < 0.056) {
          // The inner skin rides outside the tapered paper wall, including the lip.
          const radius = p.y > 0.040 ? 0.123 : 0.077 + (p.y + 0.052) * (0.042 / 0.104);
          const r = Math.hypot(p.x, p.z);
          if (r < radius) { p.x *= radius / r; p.z *= radius / r; }
        }
        if (prop === 'watch' && Math.abs(p.x) < 0.033 && Math.abs(p.z) < 0.055 &&
            p.y > -0.010 && p.y < 0.014) {
          // The pad of the hand supports the case from below the key face.
          p.y = -0.010;
        }
        p.sub(wrist).applyQuaternion(inverse).toArray(positions, i);
      }
    }
    geometry.setIndex(faces);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    return geometry;
  }

  function buildArticulatedArm(side) {
    const root = new THREE.Group();
    root.name = side < 0 ? 'arm-left' : 'arm-right';
    const upperGroup = new THREE.Group();
    const foreGroup = new THREE.Group();
    const handGroup = new THREE.Group();
    function sleeve(group, material, length, near, far, base, flatten = 0.91) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(far, near, length, 16), material);
      mesh.rotation.x = Math.PI / 2;
      mesh.scale.x = flatten;
      mesh.position.z = base + length / 2;
      group.add(mesh);
      ink(mesh, 1.025);
    }
    sleeve(upperGroup, navyMat, UPPER_LEN, 0.048, 0.037, 0);
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.037, 12, 8), navySleeveMat);
    elbow.position.z = UPPER_LEN;
    upperGroup.add(elbow);
    const cuffStart = FORE_LEN - 0.043;
    sleeve(foreGroup, navySleeveMat, cuffStart, 0.037, 0.028, 0);
    sleeve(foreGroup, whiteMat, 0.014, 0.031, 0.0304, cuffStart - 0.030);
    sleeve(foreGroup, crimsonMat, 0.010, 0.0305, 0.030, cuffStart - 0.016);
    sleeve(foreGroup, cuffRibMat, 0.028, 0.029, 0.027, cuffStart - 0.004);

    const skin = loftHand(side, 0.32, 0.30);
    const poses = [
      loftHand(side, 1.23, 0.88),
      loftHand(side, 0.64, 0.72, 'watch'),
      loftHand(side, 0.71, 0.43, 'bowl'),
    ];
    for (const name of ['position', 'normal']) {
      skin.morphAttributes[name] = poses.map((g) => g.getAttribute(name));
    }
    for (const geometry of poses) geometry.dispose();
    const hand = new THREE.Mesh(skin, skinMat);
    hand.name = side < 0 ? 'lofted-skin-left' : 'lofted-skin-right';
    handGroup.add(hand);
    root.add(upperGroup, foreGroup, handGroup);
    root.userData = { side, upperGroup, foreGroup, handGroup, hand };
    return noCull(root);
  }

  function shapeHand(arm, curl, grip = '', gripWeight = 1) {
    const weights = arm.userData.hand.morphTargetInfluences;
    const gripMix = grip ? gripWeight : 0;
    weights[0] = clamp((curl - 0.32) / 0.91, 0, 1) * (1 - gripMix);
    weights[1] = grip === 'watch' ? gripMix : 0;
    weights[2] = grip === 'bowl' ? gripMix : 0;
  }

  // 2-Bone IK 與矩陣定位（零翻轉）
  const _dir = new THREE.Vector3();
  const _sideV = new THREE.Vector3();
  const _upV = new THREE.Vector3();
  const _mat4 = new THREE.Matrix4();
  const _elbow = new THREE.Vector3();
  const _upWorld = new THREE.Vector3(0, 1, 0);

  function aimSegment(group, fromPos, toPos, upHint) {
    group.position.copy(fromPos);
    _dir.subVectors(toPos, fromPos);
    const len = _dir.length();
    if (len < 1e-5) return;
    _dir.multiplyScalar(1 / len);
    _sideV.crossVectors(upHint, _dir);
    if (_sideV.lengthSq() < 1e-6) _sideV.set(1, 0, 0);
    else _sideV.normalize();
    _upV.crossVectors(_dir, _sideV).normalize();
    _mat4.makeBasis(_sideV, _upV, _dir);
    group.quaternion.setFromRotationMatrix(_mat4);
  }

  const _shAdj = new THREE.Vector3();
  const _poleVec = new THREE.Vector3();
  const _handEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  function poseArm(arm, shoulderPos, poleDir, wristPos, handEulerOrQuat, fingerCurl, grip, gripWeight) {
    // 若目標超過總臂長，讓肩膀自然前探（避免拉斷）
    _dir.subVectors(wristPos, shoulderPos);
    let dist = _dir.length();
    const maxReach = UPPER_LEN + FORE_LEN - 0.008;
    _shAdj.copy(shoulderPos);
    if (dist > maxReach) {
      _shAdj.addScaledVector(_dir, (dist - maxReach) / dist);
      dist = maxReach;
    } else if (dist < 0.12) {
      dist = 0.12;
    }

    _dir.subVectors(wristPos, _shAdj).normalize();
    // 餘弦定理求肘部位置
    const cosA = clamp((UPPER_LEN * UPPER_LEN + dist * dist - FORE_LEN * FORE_LEN) / (2 * UPPER_LEN * dist), -0.999, 0.999);
    const proj = UPPER_LEN * cosA;
    const perp = Math.sqrt(Math.max(0, UPPER_LEN * UPPER_LEN - proj * proj));

    _poleVec.copy(poleDir).addScaledVector(_dir, -poleDir.dot(_dir));
    if (_poleVec.lengthSq() < 1e-5) _poleVec.set(arm.userData.side * 0.5, -0.8, 0.2);
    _poleVec.normalize();

    _elbow.copy(_shAdj).addScaledVector(_dir, proj).addScaledVector(_poleVec, perp);

    aimSegment(arm.userData.upperGroup, _shAdj, _elbow, _upWorld);
    aimSegment(arm.userData.foreGroup, _elbow, wristPos, _upWorld);

    arm.userData.handGroup.position.copy(wristPos);
    if (handEulerOrQuat.isQuaternion) {
      arm.userData.handGroup.quaternion.copy(handEulerOrQuat);
    } else {
      _handEuler.set(handEulerOrQuat.x, handEulerOrQuat.y, handEulerOrQuat.z, 'YXZ');
      arm.userData.handGroup.quaternion.setFromEuler(_handEuler);
    }
    shapeHand(arm, fingerCurl, grip, gripWeight);
  }

  const armL = buildArticulatedArm(-1);
  const armR = buildArticulatedArm(1);
  vm.add(armL, armR);

  // ───────────────────────── Mode A：白色按鍵電話錶（附描邊） ─────────────────────────
  const watchGroup = new THREE.Group();
  const SCR_W = 256;
  const SCR_H = 192;
  const scrCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const sctx = scrCanvas ? scrCanvas.getContext('2d') : null;
  if (scrCanvas) {
    scrCanvas.width = SCR_W;
    scrCanvas.height = SCR_H;
  }
  const scrTex = scrCanvas ? new THREE.CanvasTexture(scrCanvas) : null;
  if (scrTex) scrTex.colorSpace = THREE.SRGBColorSpace;
  let lastScrKey = '';

  function drawScreen(remain, urgent) {
    if (!sctx || !scrTex) return;
    const secs = Math.max(0, Math.ceil(remain));
    const key = `${secs}${urgent ? 'u' : ''}${Math.floor(performance.now() / 500) % 2}`;
    if (key === lastScrKey) return;
    lastScrKey = key;
    const c = sctx;
    c.fillStyle = urgent ? '#2a0f12' : '#0f1a14';
    c.fillRect(0, 0, SCR_W, SCR_H);
    c.fillStyle = urgent ? '#ff6a4d' : '#8cffb0';
    c.textAlign = 'center';
    c.font = 'bold 44px "Courier New", monospace';
    const t = 12 * 3600 - secs;
    const hh = String(Math.floor(t / 3600)).padStart(2, '0');
    const mm = String(Math.floor((t % 3600) / 60)).padStart(2, '0');
    const ss = String(t % 60).padStart(2, '0');
    c.fillText(`${hh}:${mm}:${ss}`, SCR_W / 2, 62);
    c.font = 'bold 26px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    c.fillText(`還有 ${secs} 秒下課`, SCR_W / 2, 112);
    c.font = '20px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    c.fillStyle = urgent ? '#ffd0c4' : '#bfffd2';
    c.fillText('牛肉麵快賣完了', SCR_W / 2, 152);
    c.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < SCR_H; y += 4) c.fillRect(0, y, SCR_W, 1);
    scrTex.needsUpdate = true;
  }
  drawScreen(5, false);

  (function buildWatch() {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.017, 0.108), cel(0xf5f7fa));
    ink(body, 1.05);
    watchGroup.add(body);

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.005, 0.048), cel(0x1a1d22));
    bezel.position.set(0, 0.0095, -0.026);
    watchGroup.add(bezel);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.048, 0.036),
      new THREE.MeshBasicMaterial({ map: scrTex, color: 0xffffff, toneMapped: false })
    );
    screen.rotation.x = -Math.PI / 2;
    screen.position.set(0, 0.0124, -0.026);
    watchGroup.add(screen);

    const keyMat = cel(0xd9dde3);
    const keyDark = cel(0x3a3f48);
    const keyRed = cel(PALETTE.uniformCrimson);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const k = new THREE.Mesh(
          new THREE.BoxGeometry(0.014, 0.0055, 0.0105),
          r === 0 && c === 2 ? keyRed : keyMat
        );
        k.position.set(-0.017 + c * 0.017, 0.0102, 0.012 + r * 0.0125);
        ink(k, 1.07);
        watchGroup.add(k);
      }
    }
    const nav = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.0055, 12), keyDark);
    nav.position.set(0, 0.0102, 0.0);
    ink(nav, 1.07);
    watchGroup.add(nav);

    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.010, 0.061), cel(0xf2f4f8));
    strap.position.set(0, -0.007, 0.078);
    ink(strap, 1.045);
    watchGroup.add(strap);
    noCull(watchGroup);
  })();
  vm.add(watchGroup);

  // ───────────────────────── Mode C：高細節 3-Tone 麻辣牛肉麵紙碗 ─────────────────────────
  const bowlGroup = new THREE.Group();
  const noodleTilt = new THREE.Group();
  const noodleMound = new THREE.Group();
  const bowlWrapTex = (() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const g = c.getContext('2d');
    // 溫潤水彩宣紙碗身底色
    g.fillStyle = '#f6f0e2';
    g.fillRect(0, 0, 512, 192);
    for (let i = 0; i < 14; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(228, 214, 188, 0.24)' : 'rgba(255, 250, 240, 0.26)';
      g.beginPath();
      g.ellipse((i * 41) % 512, 90 + ((i * 29) % 80), 48, 22, 0.2 * i, 0, Math.PI * 2);
      g.fill();
    }
    // 上緣水彩紅條
    g.fillStyle = '#c42b3b';
    g.fillRect(0, 0, 512, 34);
    // 中段墨黑辣味條紋帶
    g.fillStyle = '#1d1a18';
    g.fillRect(0, 44, 512, 74);
    g.fillStyle = '#d9311a';
    for (let x = 0; x < 512; x += 64) {
      g.beginPath();
      g.moveTo(x + 8, 108);
      g.lineTo(x + 28, 56);
      g.lineTo(x + 48, 108);
      g.closePath();
      g.fill();
    }
    g.fillStyle = '#f2b84b';
    g.font = 'bold 27px "Microsoft JhengHei", sans-serif';
    g.textAlign = 'center';
    g.fillText('麻辣牛肉麵', 128, 92);
    g.fillText('麻辣牛肉麵', 384, 92);
    // 下緣細紅線與手繪墨線邊
    g.fillStyle = '#d62d18';
    g.fillRect(0, 132, 512, 14);
    g.fillStyle = '#181512';
    g.fillRect(0, 34, 512, 3);
    g.fillRect(0, 118, 512, 3);
    g.fillRect(0, 146, 512, 2);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    return t;
  })();

  const sauceMat = cel(PALETTE.buldakSauce, {
    map: textures.buldakGlaze || null,
    emissive: 0x4f0a04,
    emissiveIntensity: 0.42,
  });
  const noodleMat = cel(PALETTE.buldakNoodle, {
    emissive: 0x261202,
    emissiveIntensity: 0.14,
  });

  (function buildBowl() {
    const paperOuterMat = cel(PALETTE.bowlPaper, {
      map: bowlWrapTex,
      side: THREE.FrontSide,
    });
    const paperInnerMat = cel(0xf0e7d6, { side: THREE.BackSide });
    const bowlGeo = new THREE.CylinderGeometry(0.118, 0.076, 0.104, 32, 1, true);

    const bowlOuter = new THREE.Mesh(bowlGeo, paperOuterMat);
    ink(bowlOuter, CEL_STYLE.propOutlineScale);

    const bowlInner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.114, 0.073, 0.100, 32, 1, true),
      paperInnerMat
    );
    const bowlBottom = new THREE.Mesh(new THREE.CircleGeometry(0.076, 24), cel(0xf2eadc));
    bowlBottom.rotation.x = -Math.PI / 2;
    bowlBottom.position.y = -0.051;

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.118, 0.0048, 10, 36),
      cel(PALETTE.uniformCrimson)
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.052;
    ink(rim, 1.03);

    bowlGroup.add(bowlOuter, bowlInner, bowlBottom, rim);

    // 碗內亮紅辣醬底層 + Cel 光澤高光
    const sauceBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.108, 0.096, 0.012, 28),
      sauceMat
    );
    sauceBase.position.y = 0.032;
    noodleMound.add(sauceBase);

    const glazeShine = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.0022, 6, 18, Math.PI * 0.42),
      new THREE.MeshBasicMaterial({ color: 0xffb38a, transparent: true, opacity: 0.65 })
    );
    glazeShine.rotation.set(Math.PI / 2, 0, 0.8);
    glazeShine.position.y = 0.041;
    noodleMound.add(glazeShine);

    // 牛肉麵條（CatmullRomCurve3 + TubeGeometry，非厚甜甜圈）
    const rng = (() => {
      let s = 537;
      return () => (s = (s * 16807) % 2147483647) / 2147483647;
    })();
    const STRAND_COUNT = 21;
    for (let i = 0; i < STRAND_COUNT; i++) {
      const layer = Math.floor(i / 7); // 0..3
      const pts = [];
      const baseAngle = rng() * Math.PI * 2;
      const arcSpan = Math.PI * (0.82 + rng() * 0.73);
      const rMid = 0.067 - layer * 0.013 + (rng() - 0.5) * 0.014;
      const waveFreq = 5 + Math.floor(rng() * 4);
      const wavePhase = rng() * Math.PI * 2;
      const nPts = 16;

      for (let k = 0; k < nPts; k++) {
        const u = k / (nPts - 1);
        const ang = baseAngle + u * arcSpan;
        const wiggleR = Math.sin(u * Math.PI * waveFreq + wavePhase) * 0.0085;
        const rr = clamp(rMid + wiggleR + (rng() - 0.5) * 0.004, 0.012, 0.098);
        const dome = Math.max(0, 1 - (rr / 0.102) ** 2);
        const yWave = Math.cos(u * Math.PI * waveFreq + wavePhase) * 0.0045;
          const y = 0.038 + dome * (0.023 + layer * 0.0040) + yWave;
        pts.push(new THREE.Vector3(Math.cos(ang) * rr, y, Math.sin(ang) * rr));
      }

      const curve = new THREE.CatmullRomCurve3(pts);
      const radius = 0.0038 + rng() * 0.0010;
      const strandGeo = new THREE.TubeGeometry(curve, 22, radius, 6, false);
      const strand = new THREE.Mesh(strandGeo, noodleMat);
      if (i >= STRAND_COUNT - 8) ink(strand, 1.055);
      noodleMound.add(strand);
    }

    // 牛腱肉、青蔥和辣椒。牛肉與麵條使用同一組碗內動畫。
    const beefMat = cel(0x633127);
    const tendonMat = cel(0xba8361);
    const beefGeo = new THREE.DodecahedronGeometry(1, 0);
    const scallionMat = cel(0x46883f);
    const scallionGeo = new THREE.TorusGeometry(0.005, 0.0014, 4, 8);
    for (const [x, z, angle] of [[-0.056, 0.028, 0.3], [-0.021, 0.050, 2.3], [0.062, -0.011, 0.7],
      [0.047, -0.051, 1.2], [0.012, -0.066, 2.8]]) {
      const beef = new THREE.Mesh(beefGeo, beefMat);
      beef.scale.set(0.024, 0.011, 0.019);
      beef.position.set(x, 0.065, z);
      beef.rotation.set(0.16, angle, -0.16);
      noodleMound.add(beef);
      const tendon = new THREE.Mesh(beefGeo, tendonMat);
      tendon.scale.set(0.015, 0.0022, 0.0042);
      tendon.position.set(x, 0.074, z);
      tendon.rotation.y = angle;
      noodleMound.add(tendon);
    }
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4, r = 0.016 + i * 0.004;
      const scallion = new THREE.Mesh(scallionGeo, scallionMat);
      scallion.position.set(r * Math.cos(a), 0.070 + 0.012 * (1 - r / 0.09), r * Math.sin(a));
      scallion.rotation.set(-1.4, 0.2 * Math.sin(a), a);
      noodleMound.add(scallion);
    }

    // 辣椒碎粒與蔥末
    const sesameMat = cel(0xfaf2df);
    const scallionFleckMat = cel(0x346d39);
    const chiliMat = cel(0xa81208);
    for (let i = 0; i < 36; i++) {
      const a = rng() * Math.PI * 2;
      const rr = Math.sqrt(rng()) * 0.078;
      const dome = Math.max(0, 1 - (rr / 0.102) ** 2);
      const y = 0.044 + dome * 0.031 + rng() * 0.004;
      let fleck;
      if (i % 4 === 0) {
        fleck = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.0014, 0.0052), scallionFleckMat);
        fleck.rotation.set((rng() - 0.5) * 0.4, rng() * Math.PI, (rng() - 0.5) * 0.4);
      } else if (i % 7 === 0) {
        fleck = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.0018, 0.0045), chiliMat);
        fleck.rotation.y = rng() * Math.PI;
      } else {
        fleck = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 6, 5), sesameMat);
        fleck.scale.set(0.75, 0.5, 1.35);
        fleck.rotation.y = rng() * Math.PI;
      }
      fleck.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
      noodleMound.add(fleck);
    }

    noodleTilt.add(noodleMound);
    bowlGroup.add(noodleTilt);

    // 雙枝竹木筷斜架在碗緣
    const chopMat = cel(0xd4a468);
    const chopBandMat = cel(0x281b14);
    for (let i = 0; i < 2; i++) {
      const chGroup = new THREE.Group();
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0022, 0.27, 8), chopMat);
      ink(ch, 1.07);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0040, 0.0038, 0.022, 8), chopBandMat);
      band.position.y = 0.098;
      chGroup.add(ch, band);
      chGroup.rotation.set(0.04 * i, 0.34 + i * 0.06, Math.PI / 2 - 0.14);
      chGroup.position.set(0.012, 0.078 + i * 0.006, -0.012 + i * 0.016);
      bowlGroup.add(chGroup);
    }
    noCull(bowlGroup);
  })();
  vm.add(bowlGroup);

  // 手繪水彩風優雅曲線熱氣緞帶（在筷子上方柔順蜿蜒升起）
  const STEAM_N = 6;
  const STEAM_H = 0.25;
  const steamTex = (() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 96, 256);

    // 柔羽化水彩白煙筆觸核心與雙絲縷
    for (let y = 0; y < 256; y++) {
      const v = y / 255; // 0 (top) -> 1 (bottom)
      const vertFade = Math.sin(v * Math.PI);
      const env = Math.pow(vertFade, 0.72);
      const centerShift = Math.sin(v * Math.PI * 2.2) * 10;
      const halfW = (14 + Math.sin(v * Math.PI) * 14) * (0.65 + 0.35 * (1 - v));
      const cx = 48 + centerShift;
      const gr = g.createLinearGradient(cx - halfW, 0, cx + halfW, 0);
      gr.addColorStop(0.0, 'rgba(255,252,246,0)');
      gr.addColorStop(0.28, `rgba(255,252,246,${(0.32 * env).toFixed(3)})`);
      gr.addColorStop(0.5, `rgba(255,254,250,${(0.82 * env).toFixed(3)})`);
      gr.addColorStop(0.72, `rgba(255,252,246,${(0.32 * env).toFixed(3)})`);
      gr.addColorStop(1.0, 'rgba(255,252,246,0)');
      g.fillStyle = gr;
      g.fillRect(0, y, 96, 1.5);
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const steams = [];
  for (let i = 0; i < STEAM_N; i++) {
    const geo = new THREE.PlaneGeometry(0.044 + (i % 2) * 0.012, STEAM_H, 2, 14);
    geo.translate(0, STEAM_H * 0.5, 0);
    const basePos = new Float32Array(geo.attributes.position.array);
    const mat = new THREE.MeshBasicMaterial({
      map: steamTex,
      color: 0xfffdf8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 1002;
    m.frustumCulled = false;
    m.rotation.y = ((i / STEAM_N) - 0.5) * 0.55;
    bowlGroup.add(m);
    steams.push({
      s: m,
      geo,
      mat,
      basePos,
      age: i / STEAM_N,
      x: ((i % 3) - 1) * 0.036 + (i % 2 === 0 ? -0.008 : 0.008),
      z: ((i % 2) - 0.5) * 0.032,
      phase: i * 1.37,
      freq: 2.0 + (i % 3) * 0.35,
    });
  }

  // 紅油噴濺小球：16 顆循環
  const OIL_N = 16;
  const oilMat = new THREE.MeshBasicMaterial({
    color: PALETTE.buldakSauce,
    depthTest: false,
    transparent: true,
    opacity: 0.95,
  });
  const oils = [];
  for (let i = 0; i < OIL_N; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 5), oilMat);
    m.visible = false;
    m.renderOrder = 1003;
    m.frustumCulled = false;
    vm.add(m);
    oils.push({ m, v: new THREE.Vector3(), life: 0 });
  }
  let oilCursor = 0;
  function burstOil(count = 10) {
    for (let k = 0; k < count; k++) {
      const o = oils[oilCursor++ % OIL_N];
      o.m.position.set((Math.random() - 0.5) * 0.15, -0.14, -0.42);
      o.v.set(
        (Math.random() - 0.5) * 0.7,
        0.5 + Math.random() * 0.7,
        -0.1 + (Math.random() - 0.5) * 0.4
      );
      o.life = 0.7 + Math.random() * 0.3;
      o.m.visible = true;
    }
  }

  vm.traverse((o) => {
    if (o.isMesh && !oils.some((x) => x.m === o)) o.renderOrder = 1000;
  });
  vm.scale.setScalar(0.94);

  function attachViewmodel(cam = camera) {
    cam.near = 0.08;
    cam.updateProjectionMatrix();
    if (cam.parent !== scene) scene.add(cam);
    if (vm.parent !== cam) cam.add(vm);
    if (handFill.parent !== cam) cam.add(handFill);
    if (indoorFill.parent !== cam) cam.add(indoorFill);
    vm.traverse((o) => {
      o.frustumCulled = false;
    });
    return vm;
  }

  // ───────────────────────── 鏡頭與手部動畫狀態 ─────────────────────────
  const S = {
    y: null,
    eye: 1.62,
    bobPhase: 0,
    bobAmp: 0,
    roll: 0,
    rollTarget: 0,
    fov: BASE_FOV,
    prevYaw: null,
    prevVx: 0,
    prevVz: 0,
    accLong: 0,
    accLat: 0,
    tumbleT: 0,
    tumbleDir: 1,
    tiltX: 0,
    tiltZ: 0,
    tiltVX: 0,
    tiltVZ: 0,
    shove: 0,
    shout: 0,
    lastPhase: null,
    watchPutAwayT: 0,
    time: 0,
    sauceVis: 1,
    splashT: 0,
    breathPulse: 0,
  };
  const HAND_MODE = { A: 'A', B: 'B', C: 'C' };

  function modeFor(phase) {
    if (phase === GAME_PHASES.COUNTDOWN) return HAND_MODE.A;
    if (phase === GAME_PHASES.PICKUP || phase === GAME_PHASES.RETURN) return HAND_MODE.C;
    return HAND_MODE.B;
  }

  const tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  function updateCameraAndHands(simState = {}, dt = 1 / 60, comfortMode = false) {
    dt = clamp(num(dt, 1 / 60), 0.0001, 0.1);
    S.time += dt;
    const p = simState.player || simState;
    const phase = simState.phase ?? p.phase ?? GAME_PHASES.OUTBOUND;
    const seated = phase === GAME_PHASES.COUNTDOWN;

    // 偵測 COUNTDOWN -> OUTBOUND，觸發 0.45s 收錶過渡
    if (S.lastPhase === GAME_PHASES.COUNTDOWN && phase === GAME_PHASES.OUTBOUND) {
      S.watchPutAwayT = 0.45;
    }
    S.lastPhase = phase;
    if (S.watchPutAwayT > 0) {
      S.watchPutAwayT = Math.max(0, S.watchPutAwayT - dt);
    }

    const vx = num(p.vx);
    const vz = num(p.vz);
    const speed = num(p.speed, Math.hypot(vx, vz));
    const feetY = num(p.y, 22.8);
    const yaw = num(p.yaw);
    const pitch = num(p.pitch);

    // ── 層 1：高度雲台阻尼（樓梯不跳格）
    const targetEye = seated ? 1.18 : 1.62;
    S.eye = lerp(S.eye, targetEye, 1 - Math.exp(-6 * dt));
    const targetY = feetY + S.eye;
    if (S.y === null || Math.abs(targetY - S.y) > 6) S.y = targetY;
    else S.y = lerp(S.y, targetY, 1 - Math.exp(-12 * dt));

    // ── 層 2：步伐起伏與轉彎傾斜
    const grounded = p.grounded !== false;
    const moving = !seated && grounded && speed > 0.4;
    const freq = 1.6 + speed * 0.55;
    S.bobPhase += dt * freq * (moving ? Math.PI * 2 * 0.5 : 0);
    const bobAmpTarget = moving ? (comfortMode ? 0.008 : 0.022) * clamp(speed / 6, 0.3, 1.2) : 0;
    S.bobAmp = lerp(S.bobAmp, bobAmpTarget, 1 - Math.exp(-8 * dt));
    const bob = Math.sin(S.bobPhase) * S.bobAmp;
    const sway = Math.cos(S.bobPhase * 0.5) * S.bobAmp * 0.55;

    let yawRate = 0;
    if (S.prevYaw !== null) {
      let d = yaw - S.prevYaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      yawRate = d / dt;
    }
    S.prevYaw = yaw;

    // 加速度（局部座標，完全對齊 crowd-physics-ai.js：yaw=0 面向 +Z）
    const ax = (vx - S.prevVx) / dt;
    const az = (vz - S.prevVz) / dt;
    S.prevVx = vx;
    S.prevVz = vz;
    const sy = Math.sin(yaw);
    const cy = Math.cos(yaw);
    const aFwd = clamp(ax * sy + az * cy, -40, 40);
    const aRight = clamp(ax * -cy + az * sy, -40, 40);
    S.accLong = lerp(S.accLong, aFwd, 1 - Math.exp(-10 * dt));
    S.accLat = lerp(S.accLat, aRight, 1 - Math.exp(-10 * dt));

    S.rollTarget =
      clamp(-yawRate * 0.035, -0.025, 0.025) * (comfortMode ? 0.6 : 1) +
      (seated ? 0 : clamp(-S.accLat * 0.0008, -0.01, 0.01));
    S.roll = lerp(S.roll, S.rollTarget, 1 - Math.exp(-7 * dt));

    // ── 層 3：跌撞後 0.55s 雲台回正
    const tumble = num(p.tumbleTimer);
    let tumbleRoll = 0;
    if (tumble > 0) {
      if (S.tumbleT <= 0) S.tumbleDir = Math.random() < 0.5 ? -1 : 1;
      S.tumbleT = tumble;
      const k = clamp(tumble / 0.55, 0, 1);
      tumbleRoll = S.tumbleDir * 0.16 * k * k * (comfortMode ? 0.5 : 1);
    } else if (S.tumbleT > 0) {
      S.tumbleT = Math.max(0, S.tumbleT - dt);
    }

    // FOV
    const boost = num(p.catapultBoostTimer) > 0;
    const sprintK = clamp((speed - 4.5) / 4.5, 0, 1);
    const fovTarget = lerp(BASE_FOV, MAX_FOV, Math.max(sprintK * (comfortMode ? 0.55 : 1), boost ? 1 : 0));
    S.fov = lerp(S.fov, fovTarget, 1 - Math.exp(-6 * dt));
    if (Math.abs(camera.fov - S.fov) > 0.01) {
      camera.fov = S.fov;
      camera.updateProjectionMatrix();
    }

    // 套用相機（Three.js 相機本地前向為 -Z，需對齊 yaw + Math.PI）
    const rightX = -cy;
    const rightZ = sy;
    camera.position.set(
      num(p.x) + rightX * sway,
      S.y + bob,
      num(p.z) + rightZ * sway
    );
    tmpEuler.set(pitch + Math.sin(S.bobPhase * 2) * S.bobAmp * 0.28, yaw + Math.PI, S.roll + tumbleRoll);
    camera.quaternion.setFromEuler(tmpEuler);
    camera.updateMatrixWorld(true);

    // 光源、天空球與教室光束跟隨
    sun.position.set(camera.position.x + 30, camera.position.y + 60, camera.position.z + 20);
    sun.target.position.set(camera.position.x, camera.position.y - 10, camera.position.z);
    sun.target.updateMatrixWorld();
    skyDome.position.set(camera.position.x, camera.position.y * 0.45, camera.position.z);
    skyUniforms.uTime.value = S.time;

    const surface = simState.surface || p.surface;
    const isIndoor = !!surface?.isIndoor;
    indoorBlend = lerp(indoorBlend, isIndoor ? 1 : 0, 1 - Math.exp(-6 * dt));
    indoorFill.intensity = indoorBlend * 0.42;
    handFill.visible = true;

    shaftGroup.visible = camera.position.y > 19.8 && camera.position.z > -3.5;

    updateRain(dt, isIndoor);
    if (typeof simState.activeWindowIdx === 'number' || typeof p.activeWindowIdx === 'number') {
      const idx = clamp(
        Math.floor(num(simState.activeWindowIdx, num(p.activeWindowIdx))),
        0,
        ANCHORS.CAFE_WINDOWS_X.length - 1
      );
      cafeGlow.position.x = ANCHORS.CAFE_WINDOWS_X[idx];
    }

    // 手部
    updateHands(simState, p, phase, dt, comfortMode, speed, yawRate);

    // 2D 疊層
    drawFx(simState, p, dt, comfortMode, speed);
  }

  // 暫存向量避免每幀 GC
  const _shL = new THREE.Vector3();
  const _shR = new THREE.Vector3();
  const _poleL = new THREE.Vector3();
  const _poleR = new THREE.Vector3();
  const _wrL = new THREE.Vector3();
  const _wrR = new THREE.Vector3();
  const _eL = { x: 0, y: 0, z: 0 };
  const _eR = { x: 0, y: 0, z: 0 };
  const _wrWatch = new THREE.Vector3();
  const _wrRunL = new THREE.Vector3();
  const _gripW = new THREE.Vector3();
  const _gripRotation = new THREE.Quaternion();
  const _releaseRotation = new THREE.Quaternion();
  const _bowlWrists = [bowlWrist(-1), bowlWrist(1)];
  const _bowlGrips = [bowlGrip(-1), bowlGrip(1)];
  function posePropArm(arm, shoulder, pole, prop, wrist, rotation, grip) {
    prop.updateMatrix();
    _gripW.copy(wrist).applyMatrix4(prop.matrix);
    _gripRotation.multiplyQuaternions(prop.quaternion, rotation);
    poseArm(arm, shoulder, pole, _gripW, _gripRotation, 0, grip);
  }

  function computeSprintPose(side, ph, run, bobA, fatigue) {
    // 自然斜向 8 字型擺臂軌跡：向前時略往胸前內側收、向上抬並帶微內旋；向後時略往外側下放
    const phase = side < 0 ? ph : ph + Math.PI;
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    const s2 = Math.sin(phase * 2);

    const dropY = fatigue * 0.048;
    const breath = fatigue > 0 ? Math.sin(S.time * 5.0) * 0.011 * fatigue : Math.sin(S.time * 1.9) * 0.003;

    // 擺動幅隨速度與體力調整
    const amp = (0.12 + 0.88 * clamp(run, 0, 1.15)) * bobA * (1 - fatigue * 0.25);

    // 腕部位置：斜向 8 字弧
    const baseX = side * 0.205;
    const baseY = -0.244 - dropY + breath;
    const baseZ = -0.385;

    const wx = baseX - side * (s * 0.082 + c * 0.018) * amp;
    const wy = baseY + (s * 0.062 + (1 - Math.cos(phase * 2)) * 0.014 + s2 * 0.012) * amp;
    const wz = baseZ - (s * 0.115) * amp;

    // 肘部導向（外下後方，保持約 85° 自然彎曲）
    const pole = side < 0 ? _poleL : _poleR;
    pole.set(side * (0.48 - s * 0.08 * amp), -0.68 - fatigue * 0.15, 0.24 - s * 0.14 * amp);

    // 拳面略微內旋（pronation：掌心朝內微向下，指尖朝前內）
    const euler = side < 0 ? _eL : _eR;
    euler.x = 0.28 + s * 0.26 * amp - fatigue * 0.14;
    euler.y = side * (0.22 + s * 0.18 * amp);
    euler.z = -side * (1.05 + s * 0.14 * amp);

    return { wx, wy, wz, pole, euler };
  }

  function updateHands(simState, p, phase, dt, comfortMode, speed, yawRate) {
    const mode = modeFor(phase);
    vm.visible = phase !== GAME_PHASES.MENU;

    const puttingAway = mode === HAND_MODE.B && S.watchPutAwayT > 0;
    watchGroup.visible = mode === HAND_MODE.A || puttingAway;
    bowlGroup.visible = mode === HAND_MODE.C;
    armL.visible = true;
    armR.visible = mode !== HAND_MODE.A;

    const t = S.time;
    const bobA = comfortMode ? 0.5 : 1;
    const stamina = num(p.stamina, 100);
    const fatigue = stamina < 25 ? clamp((25 - stamina) / 25, 0, 1) : 0;

    // ── Mode A：倒數坐姿看白色按鍵電話錶
    if (mode === HAND_MODE.A) {
      const remain = num(simState.countdownRemaining, num(simState.countdown, 5));
      const urgent = remain <= 2.2;
      drawScreen(remain, urgent);
      const breathe = Math.sin(t * 1.7) * 0.004 * bobA;

      watchGroup.scale.setScalar(1);
      watchGroup.position.set(-0.060, -0.143 + breathe, -0.375);
      watchGroup.rotation.set(1.00, 0.14, -0.10);

      _shL.set(-0.34, -0.42, -0.02);
      _poleL.set(-0.72, -0.68, 0.10);
      posePropArm(armL, _shL, _poleL, watchGroup, watchWrist, watchGrip, 'watch');
      return;
    }

    // ── Mode B：跑步自然 8 字擺臂 ＋ 收錶過渡 ＋ E 推擠 ＋ Q 開噴
    if (mode === HAND_MODE.B) {
      const run = clamp(speed / 8, 0, 1.2);
      const ph = S.bobPhase;

      // E：架肘硬擠（右前臂橫擋胸前爆發前推）
      S.shove = Math.max(0, S.shove - dt / 0.5);
      const sv = S.shove > 0 ? Math.sin((1 - S.shove) * Math.PI) : 0;

      // Q：開噴（左手舉至嘴角呈喇叭狀）
      S.shout = Math.max(0, S.shout - dt / 0.75);
      const sh = S.shout > 0 ? Math.sin((1 - S.shout) * Math.PI) : 0;

      // 左手基礎 8 字跑姿
      const lp = computeSprintPose(-1, ph, run, bobA, fatigue);
      _shL.set(-0.32, -0.35 - fatigue * 0.03, -0.02);
      _wrRunL.set(lp.wx, lp.wy, lp.wz);

      let curlL = lerp(0.95, 0.72, fatigue);
      let watchWeight = 0;
      let leftRotation = lp.euler;

      // 疊加 E 推擠防禦姿態
      if (sv > 0.001) {
        _wrRunL.x = lerp(_wrRunL.x, -0.18, sv);
        _wrRunL.y = lerp(_wrRunL.y, -0.24, sv);
        _wrRunL.z = lerp(_wrRunL.z, -0.30, sv);
        curlL = lerp(curlL, 1.15, sv);
      }

      // 疊加 Q 嘴邊杯狀手
      if (sh > 0.001) {
        _wrRunL.x = lerp(_wrRunL.x, -0.075, sh);
        _wrRunL.y = lerp(_wrRunL.y, -0.112, sh);
        _wrRunL.z = lerp(_wrRunL.z, -0.255, sh);
        lp.pole.set(-0.46, -0.58, 0.14);
        lp.euler.x = lerp(lp.euler.x, 1.05, sh);
        lp.euler.y = lerp(lp.euler.y, -0.95, sh);
        lp.euler.z = lerp(lp.euler.z, 0.55, sh);
        curlL = lerp(curlL, 0.36, sh);
      }

      // 疊加 0.45s 收錶過渡
      if (puttingAway) {
        const k = smoothstep(1 - S.watchPutAwayT / 0.45);
        watchGroup.position.set(lerp(-0.060, -0.26, k), lerp(-0.143, -0.48, k),
          lerp(-0.375, -0.28, k));
        watchGroup.rotation.set(1.00 + k * 0.35, 0.14 - k * 0.35, -0.10 + k * 0.35);
        watchGroup.scale.setScalar(1);
        watchGroup.updateMatrix();
        _wrWatch.copy(watchWrist).applyMatrix4(watchGroup.matrix);
        const release = smoothstep((k - 0.50) * 2);
        watchWeight = 1 - release;
        _wrL.lerpVectors(_wrWatch, _wrRunL, release);
        _handEuler.set(lp.euler.x, lp.euler.y, lp.euler.z, 'YXZ');
        _releaseRotation.setFromEuler(_handEuler);
        _gripRotation.multiplyQuaternions(watchGroup.quaternion, watchGrip).slerp(_releaseRotation, release);
        leftRotation = _gripRotation;
      } else {
        watchGroup.scale.setScalar(1);
        _wrL.copy(_wrRunL);
      }
      poseArm(armL, _shL, lp.pole, _wrL, leftRotation, curlL, 'watch', watchWeight);

      // 右手基礎 8 字跑姿
      const rp = computeSprintPose(1, ph, run, bobA, fatigue);
      _shR.set(0.32, -0.35 - fatigue * 0.03, -0.02);
      _wrR.set(rp.wx, rp.wy, rp.wz);
      let curlR = lerp(0.95, 0.72, fatigue);

      if (puttingAway) {
        const k = smoothstep(1 - S.watchPutAwayT / 0.45);
        _wrR.y = lerp(-0.46, _wrR.y, k);
        _wrR.z = lerp(-0.20, _wrR.z, k);
      }

      // E：右前臂橫擋胸前爆發推開（cross-body forearm guard shove）
      if (sv > 0.001) {
        _wrR.x = lerp(_wrR.x, -0.08, sv);
        _wrR.y = lerp(_wrR.y, -0.135, sv);
        _wrR.z = lerp(_wrR.z, -0.42, sv);
        rp.pole.set(0.42, -0.22, -0.24); // 手肘上抬橫架於胸前
        rp.euler.x = lerp(rp.euler.x, -0.15, sv);
        rp.euler.y = lerp(rp.euler.y, 1.32, sv);
        rp.euler.z = lerp(rp.euler.z, -1.25, sv);
        curlR = lerp(curlR, 1.18, sv);
      }
      poseArm(armR, _shR, rp.pole, _wrR, rp.euler, curlR);
      return;
    }

    // ── Mode C：雙手緊握牛肉麵紙碗左右碗緣，隨加減速與轉向動態晃動
    watchGroup.scale.setScalar(1);
    const integrityRaw = num(p.sauceIntegrity, 100);
    const integrity = clamp(integrityRaw > 1.001 ? integrityRaw / 100 : integrityRaw, 0, 1);
    S.sauceVis = lerp(S.sauceVis, integrity, 1 - Math.exp(-4 * dt));

    const jumpVy = num(p.jumpVy, num(p.vy));
    const tx = clamp(S.accLong * 0.012 + jumpVy * -0.02, -0.45, 0.45);
    const tz = clamp(-S.accLat * 0.012 - yawRate * 0.02, -0.45, 0.45);
    const kS = 90;
    const dmp = 9;
    S.tiltVX += ((tx - S.tiltX) * kS - S.tiltVX * dmp) * dt;
    S.tiltVZ += ((tz - S.tiltZ) * kS - S.tiltVZ * dmp) * dt;
    S.tiltX += S.tiltVX * dt;
    S.tiltZ += S.tiltVZ * dt;
    if (num(p.tumbleTimer) > 0) {
      S.tiltVX += (Math.random() - 0.5) * 6 * dt * 6;
      S.tiltVZ += (Math.random() - 0.5) * 6 * dt * 6;
    }
    S.tiltX = clamp(S.tiltX, -0.55, 0.55);
    S.tiltZ = clamp(S.tiltZ, -0.55, 0.55);

    const run = clamp(speed / 8, 0, 1.2);
    const bobY = Math.sin(S.bobPhase * 2) * 0.008 * run * bobA;
    const bobZ = Math.cos(S.bobPhase) * 0.004 * run * bobA;

    bowlGroup.position.set(0, -0.176 + bobY, -0.452 + bobZ);
    bowlGroup.rotation.set(S.tiltX * 0.52, 0, S.tiltZ * 0.52);
    bowlGroup.updateMatrix();
    noodleTilt.rotation.set(S.tiltX * 0.42, 0, S.tiltZ * 0.42);

    // 殘量下降時麵團與醬汁微幅下沉
    noodleMound.position.y = -0.048 * (1 - S.sauceVis);
    const moundSc = lerp(0.68, 1, S.sauceVis);
    noodleMound.scale.set(lerp(0.92, 1, S.sauceVis), moundSc, lerp(0.92, 1, S.sauceVis));
    sauceMat.emissiveIntensity = lerp(0.18, 0.44, S.sauceVis);

    // Both wrists follow the bowl transform so braking and turns retain contact.
    _shL.set(-0.32, -0.43, -0.02);
    _shR.set(0.32, -0.43, -0.02);
    _poleL.set(-0.58, -0.75, -0.03);
    _poleR.set(0.58, -0.75, -0.03);
    posePropArm(armL, _shL, _poleL, bowlGroup, _bowlWrists[0], _bowlGrips[0], 'bowl');
    posePropArm(armR, _shR, _poleR, bowlGroup, _bowlWrists[1], _bowlGrips[1], 'bowl');

    // 優雅曲線水彩蒸氣緞帶上升（於筷子上方飄蕩）
    const heat = lerp(0.35, 1, S.sauceVis);
    for (let i = 0; i < steams.length; i++) {
      const st = steams[i];
      st.age += dt * 0.44;
      if (st.age >= 1) {
        st.age -= 1;
        st.x = (Math.random() - 0.5) * 0.10;
        st.z = (Math.random() - 0.5) * 0.08;
        st.phase = Math.random() * Math.PI * 2;
      }
      const a = st.age;
      st.s.position.set(
        st.x - S.tiltZ * a * 0.10,
        0.072 + a * 0.105,
        st.z - S.tiltX * a * 0.05
      );
      const posAttr = st.geo.attributes.position;
      const arr = posAttr.array;
      const base = st.basePos;
      for (let v = 0; v < arr.length; v += 3) {
        const bx = base[v];
        const by = base[v + 1];
        const u = clamp(by / STEAM_H, 0, 1);
        const taper = 0.55 + Math.sin(u * Math.PI) * 0.65;
        const swayX = Math.sin(u * Math.PI * st.freq - t * 2.5 + st.phase) * (0.008 + u * 0.024) - S.tiltZ * u * 0.10;
        const swayZ = Math.cos(u * Math.PI * (st.freq * 0.8) - t * 2.0 + st.phase) * (0.005 + u * 0.014) - S.tiltX * u * 0.05;
        arr[v] = bx * taper + swayX;
        arr[v + 1] = by;
        arr[v + 2] = base[v + 2] + swayZ;
      }
      posAttr.needsUpdate = true;
      st.mat.opacity = Math.sin(a * Math.PI) * 0.24 * heat;
    }
  }

  // 噴濺油珠更新
  function updateOil(dt) {
    for (let i = 0; i < oils.length; i++) {
      const o = oils[i];
      if (o.life <= 0) continue;
      o.life -= dt;
      o.v.y -= 2.2 * dt;
      o.m.position.addScaledVector(o.v, dt);
      if (o.life <= 0) o.m.visible = false;
    }
  }

  // ───────────────────────── WebGL2 離屏水彩宣紙後製管線 ─────────────────────────
  let rt = null;
  let depthTex = null;
  let postScene = null;
  let postCamera = null;
  let postQuadGeo = null;
  let postMat = null;
  let postUniforms = null;
  let postReady = false;
  let paperTarget = null;
  let paperScene = null;
  let paperMaterial = null;
  let paperDirty = true;
  // Keep the backbuffer at the screen's pixel ratio. Supersized desktops benefit
  // from a separate watercolor render resolution while text and HUD stay sharp.
  const watercolorScale = 0.75;
  const targetPixels = (cssSize, dpr) => clamp(Math.floor(cssSize * dpr * watercolorScale), 1, 4096);

  const fx = fxCanvas;
  const fctx = fx ? fx.getContext('2d') : null;
  let fw = (fx && fx.width) || 1280;
  let fh = (fx && fx.height) || 720;
  const splashes = [];
  const shockwaves = []; // Q 開噴動漫衝擊波環
  const slashes = [];    // E 架肘氣流弧線
  let speedAlpha = 0;
  let vignette = 0;
  let whistleT = 0;

  function resize(w, h) {
    fw = Math.max(1, Math.floor(num(w, 1280)));
    fh = Math.max(1, Math.floor(num(h, 720)));
    const dpr = clamp((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 1, 2);
    currentDpr = dpr;
    if (fx) {
      fx.width = Math.floor(fw * dpr);
      fx.height = Math.floor(fh * dpr);
      fx.style.width = `${fw}px`;
      fx.style.height = `${fh}px`;
      if (fctx) fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const rtW = targetPixels(fw, dpr);
    const rtH = targetPixels(fh, dpr);
    if (rt && (rt.width !== rtW || rt.height !== rtH)) {
      rt.setSize(rtW, rtH);
      paperDirty = true;
    }
    if (postUniforms) {
      postUniforms.uResolution.value.set(rtW, rtH);
      postUniforms.uDpr.value = dpr * watercolorScale;
    }
    camera.aspect = fw / fh;
    camera.updateProjectionMatrix();
  }
  if (fx && !fx.width) resize(fx.clientWidth || 1280, fx.clientHeight || 720);
  else if (fx && fx.getBoundingClientRect) {
    const r = fx.getBoundingClientRect();
    if (r && r.width) {
      fw = r.width;
      fh = r.height;
    }
  }

  // These fields depend only on pixel coordinates and DPR. Bake them after a resize
  // instead of evaluating 48 hash samples per pixel on every frame.
  const paperNoise = /* glsl */ `
        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float valueNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        float fbm3(vec2 p) {
          float sum = 0.0;
          float amp = 0.5;
          for (int i = 0; i < 3; i++) {
            sum += amp * valueNoise(p);
            p = p * 2.04 + vec2(5.7, 9.3);
            amp *= 0.5;
          }
          return sum;
        }

  `;

  if (renderer && typeof renderer.setRenderTarget === 'function' && THREE.WebGLRenderTarget && THREE.DepthTexture) {
    const initW = targetPixels(fw, currentDpr);
    const initH = targetPixels(fh, currentDpr);
    const supportsHalfFloat = !!(
      renderer.extensions?.get?.('EXT_color_buffer_float') ||
      renderer.extensions?.get?.('EXT_color_buffer_half_float')
    );

    depthTex = new THREE.DepthTexture(initW, initH, THREE.UnsignedIntType);
    depthTex.minFilter = THREE.NearestFilter;
    depthTex.magFilter = THREE.NearestFilter;
    depthTex.generateMipmaps = false;

    rt = new THREE.WebGLRenderTarget(initW, initH, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      type: supportsHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
    });
    rt.depthTexture = depthTex;

    postUniforms = {
      tDiffuse: { value: rt.texture },
      tDepth: { value: rt.depthTexture },
      tPaper: { value: null },
      uResolution: { value: new THREE.Vector2(initW, initH) },
      uNear: { value: camera.near || 0.08 },
      uFar: { value: camera.far || 600 },
      uTime: { value: 0 },
      uDpr: { value: currentDpr * watercolorScale },
    };

    postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    postScene = new THREE.Scene();
    postQuadGeo = new THREE.PlaneGeometry(2, 2);
    paperTarget = new THREE.WebGLRenderTarget(1, 2, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false,
    });
    postUniforms.tPaper.value = paperTarget.texture;
    paperScene = new THREE.Scene();
    paperMaterial = new THREE.ShaderMaterial({
      uniforms: { uResolution: postUniforms.uResolution, uDpr: postUniforms.uDpr },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec2 uResolution;
        uniform float uDpr;
        varying vec2 vUv;
        ${paperNoise}
        void main() {
          float washBand = step(0.5, vUv.y);
          vec2 px = vec2(vUv.x, vUv.y * 2.0 - washBand) * uResolution / max(1.0, uDpr);
          if (washBand > 0.5) {
            float wash = fbm3(px / 95.0 + vec2(4.2, 9.1));
            float warm = fbm3(px / 165.0 + vec2(17.5, 1.8));
            gl_FragColor = vec4(wash, warm, 0.0, 1.0);
          } else {
            vec2 wobble = px / 26.0;
            float x = valueNoise(wobble + vec2(3.1, 7.4));
            float y = valueNoise(wobble + vec2(19.7, 2.3));
            float pen = valueNoise(px / 22.0 + vec2(5.2, 13.7));
            float grain = 0.45 * valueNoise(px / 1.8) +
              0.35 * valueNoise(px / 5.5 + vec2(11.3, 4.7)) +
              0.20 * valueNoise(px / vec2(14.0, 3.2) + vec2(2.1, 8.9));
            gl_FragColor = vec4(x, y, pen, grain);
          }
        }
      `,
    });
    const paperMesh = new THREE.Mesh(postQuadGeo, paperMaterial);
    paperMesh.frustumCulled = false;
    paperScene.add(paperMesh);

    postMat = new THREE.ShaderMaterial({
      uniforms: postUniforms,
      depthTest: false,
      depthWrite: false,
      toneMapped: true,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform sampler2D tPaper;
        uniform vec2 uResolution;
        uniform float uNear;
        uniform float uFar;
        uniform float uTime;
        uniform float uDpr;
        varying vec2 vUv;

        float linearizeDepth(float d) {
          float z = d * 2.0 - 1.0;
          return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - z * (uFar - uNear)));
        }

        vec3 samplePerceptual(vec2 uv) {
          vec3 lin = texture2D(tDiffuse, clamp(uv, vec2(0.0), vec2(1.0))).rgb;
          return pow(max(lin, 0.0), vec3(1.0 / 2.2));
        }

        void main() {
          vec2 res = max(uResolution, vec2(1.0));
          vec2 texel = 1.0 / res;
          float dprSafe = max(uDpr, 1.0);
          float paperY = clamp(vUv.y, texel.y * 0.5, 1.0 - texel.y * 0.5) * 0.5;
          vec4 paper = texture2D(tPaper, vec2(vUv.x, paperY));
          vec2 washes = texture2D(tPaper, vec2(vUv.x, 0.5 + paperY)).rg;
          vec2 wobblePx = (paper.rg - 0.5) * (1.70 * dprSafe);
          vec2 uvInk = clamp(vUv + wobblePx * texel, texel * 0.5, 1.0 - texel * 0.5);

          float rawC = texture2D(tDepth, uvInk).r;
          float linC = linearizeDepth(rawC);

          // 2) 分級手繪鋼筆筆壓：主輪廓線依距離與筆壓噪點變化粗細，遠景細緻淡雅
          float penPressure = 0.58 + 0.52 * paper.b;
          float dStepScale = mix(1.08, 0.42, smoothstep(3.5, 65.0, linC)) * penPressure * max(uDpr, 1.0);
          vec2 dStep = texel * dStepScale;

          float r00 = texture2D(tDepth, clamp(uvInk + vec2(-dStep.x, -dStep.y), texel * 0.5, 1.0 - texel * 0.5)).r;
          float r10 = texture2D(tDepth, clamp(uvInk + vec2(0.0, -dStep.y), texel * 0.5, 1.0 - texel * 0.5)).r;
          float r20 = texture2D(tDepth, clamp(uvInk + vec2(dStep.x, -dStep.y), texel * 0.5, 1.0 - texel * 0.5)).r;
          float r01 = texture2D(tDepth, clamp(uvInk + vec2(-dStep.x, 0.0), texel * 0.5, 1.0 - texel * 0.5)).r;
          float r21 = texture2D(tDepth, clamp(uvInk + vec2(dStep.x, 0.0), texel * 0.5, 1.0 - texel * 0.5)).r;
          float r02 = texture2D(tDepth, clamp(uvInk + vec2(-dStep.x, dStep.y), texel * 0.5, 1.0 - texel * 0.5)).r;
          float r12 = texture2D(tDepth, clamp(uvInk + vec2(0.0, dStep.y), texel * 0.5, 1.0 - texel * 0.5)).r;
          float r22 = texture2D(tDepth, clamp(uvInk + vec2(dStep.x, dStep.y), texel * 0.5, 1.0 - texel * 0.5)).r;

          float minRaw = min(rawC, min(min(min(r00, r10), min(r20, r01)), min(min(r21, r02), min(r12, r22))));
          float minLin = linearizeDepth(minRaw);

          float lC  = log2(max(linC, uNear));
          float l10 = log2(max(linearizeDepth(r10), uNear));
          float l01 = log2(max(linearizeDepth(r01), uNear));
          float l21 = log2(max(linearizeDepth(r21), uNear));
          float l12 = log2(max(linearizeDepth(r12), uNear));

          // 使用二階拉普拉斯深度跳變（平滑斜坡與天花板二階導數為零，徹底消除天花板條紋，僅保留真實輪廓墨線）
          float lapDepth = abs(l01 + l21 + l10 + l12 - 4.0 * lC);
          float anyGeo = 1.0 - smoothstep(0.9985, 0.9999, minRaw);
          float depthEdge = smoothstep(0.06, 0.22, lapDepth) * anyGeo;

          // 3) 極細鋼筆尖次要細節線（與主輪廓拉開粗細對比：極細 0.44px、較高門檻、溫潤淡墨）
          float cStepScale = mix(0.54, 0.34, smoothstep(8.0, 55.0, linC)) * max(uDpr, 1.0);
          vec2 cStep = texel * cStepScale;
          vec3 c00 = samplePerceptual(uvInk + vec2(-cStep.x, -cStep.y));
          vec3 c10 = samplePerceptual(uvInk + vec2(0.0, -cStep.y));
          vec3 c20 = samplePerceptual(uvInk + vec2(cStep.x, -cStep.y));
          vec3 c01 = samplePerceptual(uvInk + vec2(-cStep.x, 0.0));
          vec3 c21 = samplePerceptual(uvInk + vec2(cStep.x, 0.0));
          vec3 c02 = samplePerceptual(uvInk + vec2(-cStep.x, cStep.y));
          vec3 c12 = samplePerceptual(uvInk + vec2(0.0, cStep.y));
          vec3 c22 = samplePerceptual(uvInk + vec2(cStep.x, cStep.y));

          vec3 cGx = -c00 + c20 - 2.0 * c01 + 2.0 * c21 - c02 + c22;
          vec3 cGy = -c00 - 2.0 * c10 - c20 + c02 + 2.0 * c12 + c22;
          vec3 lumaW = vec3(0.299, 0.587, 0.114);
          float lGx = dot(cGx, lumaW);
          float lGy = dot(cGy, lumaW);
          float gColor = max(length(vec2(lGx, lGy)), 0.52 * (length(cGx) + length(cGy)));

          float notSky = 1.0 - smoothstep(0.9985, 0.9999, rawC);
          float distColorFade = 1.0 - smoothstep(18.0, 85.0, linC);
          float colorEdge = smoothstep(0.36, 0.80, gColor) * notSky * distColorFade;

          // 4) 冷壓水彩宣紙紋理 (0.93..1.03) + 有機水彩暈染斑塊
          float paperMod = mix(0.93, 1.03, paper.a);
          float wash = washes.r;
          float washWarm = washes.g;

          // 5) 顏料邊緣聚積（Pigment Edge Pooling）與冷暖繪畫調色
          vec3 c = samplePerceptual(vUv + wobblePx * 0.26 * texel);
          vec2 pStep = texel * (2.6 * dprSafe);
          vec3 cBlur = 0.25 * (
            samplePerceptual(uvInk + vec2(pStep.x, 0.0)) +
            samplePerceptual(uvInk - vec2(pStep.x, 0.0)) +
            samplePerceptual(uvInk + vec2(0.0, pStep.y)) +
            samplePerceptual(uvInk - vec2(0.0, pStep.y))
          );
          float edgePool = clamp(length(c - cBlur) * 1.45 + colorEdge * 0.35 + depthEdge * 0.45, 0.0, 1.0) * notSky;

          // 水彩筆觸暈染微調
          c *= mix(vec3(0.965, 0.975, 1.01), vec3(1.035, 1.005, 0.96), wash);
          c *= mix(0.97, 1.03, washWarm);

          // 邊緣顏料沉積暗化（保持通透水彩亮感）
          c = mix(c, c * (0.86 + 0.12 * c), edgePool * 0.18);

          // 冷調青灰藍陰影 + 暖羊皮紙日光受光面
          float lum = dot(c, lumaW);
          float shadowW = 1.0 - smoothstep(0.08, 0.42, lum);
          float litW = smoothstep(0.52, 0.92, lum);
          c = mix(c, mix(c, vec3(0.16, 0.21, 0.33), 0.20) + vec3(0.015, 0.02, 0.042), shadowW * notSky);
          c = mix(c, c * vec3(1.03, 1.00, 0.94) + vec3(0.018, 0.014, 0.005), litW * notSky * 0.62);

          // 冷壓紙纖與溫潤宣紙底色
          c *= paperMod * vec3(1.02, 0.995, 0.955);

          // 6) 三層粗細漸變墨線（主輪廓濃墨、內部細節淡細線、遠景柔霧）
          float farFade = smoothstep(22.0, 160.0, minLin);
          vec3 fgInk = vec3(0.10, 0.085, 0.075);
          vec3 detailInk = vec3(0.24, 0.21, 0.19);
          vec3 bgInk = vec3(0.34, 0.38, 0.42);
          float primaryAlpha = depthEdge * mix(0.76, 0.22, farFade) * mix(0.82, 1.05, penPressure);
          float detailAlpha = colorEdge * mix(0.28, 0.08, farFade);
          vec3 inkCol = mix(mix(detailInk, fgInk, clamp(depthEdge * 1.4, 0.0, 1.0)), bgInk, farFade);
          float finalInkAlpha = max(primaryAlpha, detailAlpha);
          c = mix(c, inkCol, clamp(finalInkAlpha, 0.0, 0.80));

          gl_FragColor = vec4(pow(max(c, 0.0), vec3(2.2)), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const postMesh = new THREE.Mesh(postQuadGeo, postMat);
    postMesh.frustumCulled = false;
    postScene.add(postMesh);
    postReady = true;
  }

  function setRenderStyle(style) {
    renderStyle = style === 'cel' ? 'cel' : 'watercolor';
    return renderStyle;
  }

  function renderFrame(targetScene = scene, targetCamera = camera) {
    if (!renderer || typeof renderer.render !== 'function') return;
    const activeScene = targetScene || scene;
    const activeCam = targetCamera || camera;

    skyDome.visible = renderStyle === 'watercolor';
    if (skyDome.visible && activeCam) {
      skyDome.position.set(activeCam.position.x, activeCam.position.y * 0.45, activeCam.position.z);
      skyUniforms.uTime.value = S.time;
    }

    if (renderStyle === 'cel' || !postReady || !rt) {
      if (typeof renderer.setRenderTarget === 'function') renderer.setRenderTarget(null);
      renderer.render(activeScene, activeCam);
      return;
    }

    postUniforms.uNear.value = activeCam.near || 0.08;
    postUniforms.uFar.value = activeCam.far || 600;
    postUniforms.uTime.value = S.time;
    postUniforms.uResolution.value.set(rt.width, rt.height);
    postUniforms.uDpr.value = currentDpr * watercolorScale;
    postUniforms.tDiffuse.value = rt.texture;
    postUniforms.tDepth.value = rt.depthTexture;

    if (paperDirty) {
      const limit = renderer.capabilities.maxTextureSize;
      paperTarget.setSize(Math.min(rt.width, limit), 2 * Math.min(rt.height, Math.floor(limit / 2)));
      renderer.setRenderTarget(paperTarget);
      renderer.render(paperScene, postCamera);
      paperDirty = false;
    }

    renderer.setRenderTarget(rt);
    renderer.render(activeScene, activeCam);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCamera);
  }

  function spawnSplashDroplets(n) {
    for (let i = 0; i < n; i++) {
      const edge = Math.floor(Math.random() * 4);
      let x;
      let y;
      if (edge === 0) {
        x = Math.random() * fw;
        y = Math.random() * fh * 0.18;
      } else if (edge === 1) {
        x = Math.random() * fw;
        y = fh - Math.random() * fh * 0.18;
      } else if (edge === 2) {
        x = Math.random() * fw * 0.14;
        y = Math.random() * fh;
      } else {
        x = fw - Math.random() * fw * 0.14;
        y = Math.random() * fh;
      }
      splashes.push({
        x,
        y,
        r: 6 + Math.random() * 22,
        age: 0,
        life: 1.2,
        drip: 10 + Math.random() * 40,
        stretch: 1 + Math.random() * 1.6,
      });
    }
  }

  function spawnActionFX(type, payload = {}) {
    switch (type) {
      case 'sauce_splash':
        S.splashT = 1.2;
        spawnSplashDroplets(14 + Math.floor(Math.random() * 8));
        burstOil(10);
        break;
      case 'elbow_clear':
        S.shove = 1;
        slashes.push({ age: 0, life: 0.36 });
        break;
      case 'verbal_blast':
        S.shout = 1;
        shockwaves.push({ age: 0, life: 0.52, cx: fw * 0.45, cy: fh * 0.62 });
        break;
      case 'whistle':
      case 'whistle_freeze':
        whistleT = Math.max(whistleT, num(payload.duration, 1.6));
        break;
      default:
        break;
    }
  }

  function drawFx(simState, p, dt, comfortMode, speed) {
    updateOil(dt);
    if (!fctx) return;
    fctx.clearRect(0, 0, fw, fh);

    // 速度線
    const boost = num(p.catapultBoostTimer) > 0;
    const near = num(p.nearMissTimer) > 0;
    const fast = speed > 6.6;
    let target = 0;
    if (boost) target = 1;
    else if (near) target = 0.8;
    else if (fast) target = clamp((speed - 6.6) / 3.4, 0, 1) * 0.65;
    if (comfortMode) target *= 0.45;
    speedAlpha = lerp(speedAlpha, target, 1 - Math.exp(-(target > speedAlpha ? 14 : 5) * dt));
    if (speedAlpha > 0.02) {
      const cx = fw / 2;
      const cy = fh / 2;
      const maxR = Math.hypot(cx, cy);
      const lines = comfortMode ? 28 : 54;
      const t = S.time;
      fctx.save();
      fctx.lineCap = 'round';
      for (let i = 0; i < lines; i++) {
        const seed = i * 12.9898;
        const ang = (i / lines) * Math.PI * 2 + Math.sin(seed) * 0.08;
        const flick = (Math.sin(t * 22 + seed * 3) + 1) * 0.5;
        const r0 = maxR * (0.55 + 0.18 * ((Math.sin(seed * 2.3) + 1) / 2) + flick * 0.04);
        const r1 = maxR * (0.95 + 0.1 * ((Math.sin(seed * 5.1) + 1) / 2));
        const dx = Math.cos(ang);
        const dy = Math.sin(ang);
        const isInk = i % 5 === 0;
        fctx.strokeStyle = isInk
          ? `rgba(24,21,18,${0.36 * speedAlpha})`
          : `rgba(255,250,240,${0.56 * speedAlpha})`;
        fctx.lineWidth = (isInk ? 1.7 : 1.1) + ((Math.sin(seed * 7.7) + 1) * 0.9) * speedAlpha;
        fctx.beginPath();
        fctx.moveTo(cx + dx * r0, cy + dy * r0);
        fctx.lineTo(cx + dx * r1, cy + dy * r1);
        fctx.stroke();
      }
      fctx.restore();
    }

    // Q 開噴：動漫聲波衝擊環
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.age += dt;
      if (sw.age >= sw.life) {
        shockwaves.splice(i, 1);
        continue;
      }
      const k = sw.age / sw.life;
      const ease = 1 - (1 - k) * (1 - k);
      const alpha = (1 - k) * 0.85;
      const maxR = Math.min(fw, fh) * 0.52;
      fctx.save();
      for (let ring = 0; ring < 2; ring++) {
        const rk = clamp(ease - ring * 0.16, 0, 1);
        if (rk <= 0) continue;
        const rad = 28 + rk * maxR;
        fctx.strokeStyle = ring === 0 ? `rgba(255,255,255,${alpha})` : `rgba(255,204,72,${alpha * 0.85})`;
        fctx.lineWidth = (1 - k) * (ring === 0 ? 7 : 4) + 1.5;
        fctx.beginPath();
        fctx.arc(sw.cx, sw.cy, rad, 0, Math.PI * 2);
        fctx.stroke();
        fctx.strokeStyle = `rgba(24,21,18,${alpha * 0.58})`;
        fctx.lineWidth = 1.5;
        fctx.stroke();
      }
      // 漫畫放射鋸齒線
      fctx.strokeStyle = `rgba(255,245,210,${alpha * 0.8})`;
      fctx.lineWidth = 2.4 * (1 - k) + 0.8;
      const rays = 14;
      for (let j = 0; j < rays; j++) {
        const a = (j / rays) * Math.PI * 2 + 0.15;
        const rA = 36 + ease * maxR * 0.65;
        const rB = rA + 32 * (1 - k * 0.5);
        fctx.beginPath();
        fctx.moveTo(sw.cx + Math.cos(a) * rA, sw.cy + Math.sin(a) * rA);
        fctx.lineTo(sw.cx + Math.cos(a) * rB, sw.cy + Math.sin(a) * rB);
        fctx.stroke();
      }
      fctx.restore();
    }

    // E 架肘推開：動漫氣流弧線
    for (let i = slashes.length - 1; i >= 0; i--) {
      const sl = slashes[i];
      sl.age += dt;
      if (sl.age >= sl.life) {
        slashes.splice(i, 1);
        continue;
      }
      const k = sl.age / sl.life;
      const a = (1 - k) * 0.72;
      fctx.save();
      fctx.lineCap = 'round';
      fctx.strokeStyle = `rgba(255,250,240,${a})`;
      fctx.lineWidth = (1 - k) * 9 + 2;
      fctx.beginPath();
      fctx.arc(fw * 0.52, fh * 0.68, Math.min(fw, fh) * (0.28 + k * 0.14), Math.PI * 1.12, Math.PI * 1.72);
      fctx.stroke();
      fctx.strokeStyle = `rgba(24,21,18,${a * 0.55})`;
      fctx.lineWidth = 2;
      fctx.stroke();
      fctx.restore();
    }

    // 紅油邊緣噴濺
    if (splashes.length) {
      for (let i = splashes.length - 1; i >= 0; i--) {
        const s = splashes[i];
        s.age += dt;
        if (s.age >= s.life) {
          splashes.splice(i, 1);
          continue;
        }
        const k = 1 - s.age / s.life;
        const a = k * k * 0.75;
        const dripY = s.drip * (1 - k);
        fctx.fillStyle = `rgba(217,40,20,${a})`;
        fctx.beginPath();
        fctx.ellipse(s.x, s.y + dripY * 0.5, s.r * 0.8, s.r * s.stretch * 0.9 + dripY * 0.5, 0, 0, Math.PI * 2);
        fctx.fill();
        fctx.fillStyle = `rgba(255,150,90,${a * 0.45})`;
        fctx.beginPath();
        fctx.arc(s.x - s.r * 0.25, s.y + dripY * 0.3 - s.r * 0.25, s.r * 0.22, 0, Math.PI * 2);
        fctx.fill();
      }
    }
    S.splashT = Math.max(0, S.splashT - dt);

    // 喘息與糾察哨暗角
    whistleT = Math.max(0, whistleT - dt);
    const stamina = num(p.stamina, 100);
    const frozen = whistleT > 0 || !!p.whistleFreeze || num(p.freezeTimer) > 0;
    let vt = 0;
    if (stamina < 18) vt = 0.35 + (1 - stamina / 18) * 0.35;
    if (frozen) vt = Math.max(vt, 0.7);
    vignette = lerp(vignette, vt, 1 - Math.exp(-6 * dt));
    if (vignette > 0.01) {
      S.breathPulse += dt * (frozen ? 3 : 2 + (1 - clamp(stamina / 18, 0, 1)) * 3);
      const pulse = 0.82 + 0.18 * Math.sin(S.breathPulse * Math.PI * 2);
      const a = vignette * pulse * (comfortMode ? 0.7 : 1);
      const g = fctx.createRadialGradient(
        fw / 2,
        fh / 2,
        Math.min(fw, fh) * (0.32 + (1 - pulse) * 0.1),
        fw / 2,
        fh / 2,
        Math.hypot(fw, fh) * 0.56
      );
      g.addColorStop(0, 'rgba(8,10,18,0)');
      g.addColorStop(1, `rgba(8,10,18,${clamp(a, 0, 0.85)})`);
      fctx.fillStyle = g;
      fctx.fillRect(0, 0, fw, fh);
    }
  }

  function dispose() {
    scene.remove(lightRoot);
    scene.remove(skyDome);
    scene.remove(rain);
    scene.remove(shaftGroup);
    skyGeo.dispose();
    skyMat.dispose();
    rainGeo.dispose();
    rainMat.dispose();
    shaftGeo.dispose();
    shaftMat.dispose();
    if (shaftTex) shaftTex.dispose();
    if (rt) rt.dispose();
    if (depthTex) depthTex.dispose();
    if (postQuadGeo) postQuadGeo.dispose();
    if (postMat) postMat.dispose();
    if (paperTarget) paperTarget.dispose();
    if (paperMaterial) paperMaterial.dispose();
    if (vm.parent) vm.parent.remove(vm);
    if (handFill.parent) handFill.parent.remove(handFill);
    if (indoorFill.parent) indoorFill.parent.remove(indoorFill);
    vm.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          if (m.map && m.map !== scrTex && m.map !== bowlWrapTex && m.map !== steamTex) m.map = null;
          if (m.gradientMap) m.gradientMap = null;
          m.dispose();
        });
      }
    });
    if (scrTex) scrTex.dispose();
    if (bowlWrapTex) bowlWrapTex.dispose();
    if (steamTex) steamTex.dispose();
    oilMat.dispose();
    if (hemi.dispose) hemi.dispose();
    if (sun.shadow.map) sun.shadow.map.dispose();
    if (fctx) fctx.clearRect(0, 0, fw, fh);
    splashes.length = 0;
    shockwaves.length = 0;
    slashes.length = 0;
  }

  // 初始：預設陰天
  applyLighting({ weather: 'overcast' });
  attachViewmodel(camera);
  vm.position.set(0, 0, 0);

  return {
    applyLighting,
    attachViewmodel,
    updateCameraAndHands,
    spawnActionFX,
    renderFrame,
    setRenderStyle,
    resize,
    dispose,
  };
}
