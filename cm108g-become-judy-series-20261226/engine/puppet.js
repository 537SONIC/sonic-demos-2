// CM108G 3D Drama Engine — Upgraded Procedural Puppet Rig
// Keeps ALL atari anti-clipping physics (_seatHip, adaptive leg IK, seated cloth swaps, sitBack/_rise,
// _swivel, _onFixedSeat, _armGuard, 8 EXPR, 17+ POSES, per-frame head reset)
// Upgrades: layered eyes/catchlights, curved brows, nose bridge, soft blush, distinct layered hair styles
// (wavy/long/ponytail/bob/bun/short), tailored collars/lapels, earrings, smartwatch, lanyards,
// striped henley, jacket stripes, hi-vis safety vest, holdProp(), and smooth audio-synced setTalking().
import { THREE, toon as coreToon, stylize, addOutline } from './core.js';
import { SWIVELS } from './kit.js';

// Puppets stay clean (no triplanar paint overlay on skin/clothes) with the same 2-band cel shading
const toon = (c, o = {}) => coreToon(c, { ...o, noPaint: true });

const D2R = Math.PI / 180;
const lerp = (a, b, k) => a + (b - a) * k;

function part(geo, mat, parent, pos = [0, 0, 0], opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  if (opts.rot) m.rotation.set(...opts.rot);
  if (opts.scale) m.scale.set(...opts.scale);
  m.castShadow = opts.shadow !== false;
  m.receiveShadow = opts.receive !== false;
  if (opts.noAO) m.userData.noAO = true;
  if (opts.name) m.name = opts.name;
  parent.add(m);
  if (opts.outline !== false) addOutline(m, opts.ink ?? 0.012);
  return m;
}

const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 10, 24);
const sph = (r, ws = 32, hs = 22) => new THREE.SphereGeometry(r, ws, hs);

function rod(a, b, r, mat, parent, opts = {}) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  if (len < 1e-5) return null;
  const m = part(
    new THREE.CylinderGeometry(r, r, len, 12),
    mat,
    parent,
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    { outline: false, ...opts }
  );
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}

const polyRod = (pts, r, mat, parent, opts) => {
  for (let i = 0; i < pts.length - 1; i++) {
    rod(pts[i], pts[i + 1], r, mat, parent, opts);
    part(sph(r, 8, 6), mat, parent, pts[i + 1], { outline: false, ...(opts || {}) });
  }
};

// Implicit torso surface: union of vertical body capsule + shoulder ellipsoid
const _gv = new THREE.Vector3();
const _gw = new THREE.Vector3();
function torsoR(phi, y, fem) {
  const bx = 0.165 * (fem ? 0.98 : 1.12);
  const bz = 0.165 * (fem ? 0.8 : 0.82);
  const yx = 0.165 * (fem ? 1.22 : 1.36);
  const yy = 0.165 * (fem ? 0.55 : 0.58);
  const yz = 0.165 * (fem ? 0.8 : 0.82);
  const s = Math.sin(phi);
  const c = Math.cos(phi);
  let rr = 0;
  if (y >= 0.1 && y <= 0.3) rr = 1;
  else if (y > 0.3 && y < 0.465) rr = Math.sqrt(Math.max(0, 1 - ((y - 0.3) / 0.165) ** 2));
  else if (y < 0.1 && y > -0.065) rr = Math.sqrt(Math.max(0, 1 - ((0.1 - y) / 0.165) ** 2));
  const tc = rr / Math.hypot(s / bx, c / bz);
  const dy = (y - 0.335) / yy;
  const ty = dy * dy < 1 ? Math.sqrt(1 - dy * dy) / Math.hypot(s / yx, c / yz) : 0;
  return Math.max(tc, ty);
}

function torsoZ(x, y, fem) {
  let lo = 0;
  let hi = 0.3;
  for (let i = 0; i < 24; i++) {
    const z = (lo + hi) / 2;
    const phi = Math.atan2(x, z);
    const r = torsoR(phi, y, fem);
    if (Math.hypot(x, z) < r) lo = z;
    else hi = z;
  }
  return lo;
}

function subdivide(geo, times = 3) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  for (let t = 0; t < times; t++) {
    const p = g.attributes.position.array;
    const uv = g.attributes.uv?.array;
    const out = [];
    const ouv = [];
    for (let i = 0; i < p.length; i += 9) {
      const v = [0, 1, 2].map((k) => [p[i + k * 3], p[i + k * 3 + 1], p[i + k * 3 + 2]]);
      const w = uv ? [0, 1, 2].map((k) => [uv[(i / 3 + k) * 2], uv[(i / 3 + k) * 2 + 1]]) : null;
      const m = (A, B) => A.map((x, k) => (x + B[k]) / 2);
      const V = [v[0], v[1], v[2], m(v[0], v[1]), m(v[1], v[2]), m(v[2], v[0])];
      const W = w ? [w[0], w[1], w[2], m(w[0], w[1]), m(w[1], w[2]), m(w[2], w[0])] : null;
      for (const tri of [[0, 3, 5], [3, 1, 4], [5, 4, 2], [3, 4, 5]]) {
        for (const k of tri) {
          out.push(...V[k]);
          if (W) ouv.push(...W[k]);
        }
      }
    }
    const n = new THREE.BufferGeometry();
    n.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
    if (uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(ouv, 2));
    g = n;
  }
  return g;
}

function conform(geo, fem, off = 0.004) {
  geo = subdivide(geo, 3);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + torsoZ(p.getX(i), p.getY(i), fem) + off);
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function vestGeo(fem) {
  const NY = 48;
  const y0 = -0.02;
  const y1 = 0.45;
  const pos = [];
  const idx = [];
  const open = (y) => 0.24 + Math.max(0, y - 0.2) * 2.7;
  const hole = (y) => {
    const t = 1 - ((y - 0.31) / 0.11) ** 2;
    return t > 0 ? 0.6 * Math.sqrt(t) : 0;
  };
  const panels = [
    [(y) => open(y), (y) => Math.PI / 2 - hole(y), 22],
    [(y) => Math.PI / 2 + hole(y), (y) => Math.PI * 1.5 - hole(y), 40],
    [(y) => Math.PI * 1.5 + hole(y), (y) => Math.PI * 2 - open(y), 22],
  ];
  for (const [fa, fb, NP] of panels) {
    const base = pos.length / 3;
    for (let j = 0; j <= NY; j++) {
      const y = y0 + ((y1 - y0) * j) / NY;
      const a = fa(y);
      let b = fb(y);
      if (b < a) b = a;
      for (let i = 0; i <= NP; i++) {
        const phi = a + ((b - a) * i) / NP;
        const r = torsoR(phi, y, fem) * 1.07 + 0.006;
        pos.push(r * Math.sin(phi), y, r * Math.cos(phi));
      }
    }
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NP; i++) {
        const a = base + j * (NP + 1) + i;
        const b = a + 1;
        const c = a + NP + 1;
        const d = c + 1;
        idx.push(a, b, d, a, d, c);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Procedural fabric textures (cached)
const _fabricCache = new Map();
function stripeTex(base, stripe) {
  const key = `tie_${base.getHexString()}_${stripe.getHexString()}`;
  if (_fabricCache.has(key)) return _fabricCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = `#${base.getHexString()}`;
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = `#${stripe.getHexString()}`;
  g.lineWidth = 7;
  for (let i = -64; i < 128; i += 22) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 64, 64);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(14, 14);
  t.colorSpace = THREE.SRGBColorSpace;
  _fabricCache.set(key, t);
  return t;
}

function verticalStripeTex(baseHex, stripeHex) {
  const key = `vstr_${baseHex}_${stripeHex}`;
  if (_fabricCache.has(key)) return _fabricCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const base = new THREE.Color(baseHex);
  const dark = new THREE.Color(stripeHex);
  const light = base.clone().offsetHSL(0, 0, 0.07);
  g.fillStyle = `#${base.getHexString()}`;
  g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) {
    g.fillStyle = `#${dark.getHexString()}`;
    g.fillRect(x, 0, 5, 128);
    g.fillStyle = `#${light.getHexString()}`;
    g.fillRect(x + 7, 0, 2, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  _fabricCache.set(key, t);
  return t;
}

let _blushTex = null;
function softBlushTexture() {
  if (_blushTex) return _blushTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  g.addColorStop(0, 'rgba(242, 134, 134, 0.62)');
  g.addColorStop(0.55, 'rgba(242, 146, 146, 0.30)');
  g.addColorStop(1, 'rgba(242, 150, 150, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  _blushTex = new THREE.CanvasTexture(c);
  _blushTex.colorSpace = THREE.SRGBColorSpace;
  return _blushTex;
}

const joint = (parent, pos) => {
  const g = new THREE.Group();
  g.position.set(...pos);
  parent.add(g);
  return g;
};

// Complete pose table (all 17+ poses + aliases)
const POSES = {
  none: {},
  idle: {},
  rest: {},
  point: { rsx: -1.45, rsz: -0.1, rex: -0.1 },
  pointup: { rsx: -2.5, rsz: -0.38, rex: -0.1 },
  talk: { rsx: -0.55, rsz: -0.15, rex: -1.0, _talk: 1 },
  shrug: { lsx: -0.35, lsz: 0.55, lex: -1.35, rsx: -0.35, rsz: -0.55, rex: -1.35, _shrug: 1 },
  listen: { lsx: -0.45, lsz: -0.18, lex: -1.25, rsx: -0.45, rsz: 0.18, rex: -1.25 },
  think: { rsx: -0.35, rsz: 0.1, rex: -2.25, lsx: -0.45, lsz: -0.2, lex: -1.35, hx: 0.08, hz: 0.12 },
  worried: { lsx: -0.42, lsz: -0.16, lex: -1.38, rsx: -0.42, rsz: 0.16, rex: -1.38, hx: 0.1, hz: -0.06 },
  raise: { rsx: -2.75, rsz: -0.42, rex: -0.15 },
  cheer: { lsx: -2.65, lsz: 0.55, rsx: -2.65, rsz: -0.55, _cheer: 1 },
  surprised: { lsx: -0.6, lsz: 0.5, lex: -1.7, rsx: -0.6, rsz: -0.5, rex: -1.7, hx: -0.12 },
  type: { lsx: -0.75, lsz: -0.05, lex: -0.85, rsx: -0.75, rsz: 0.05, rex: -0.85, _type: 1 },
  down: { hx: 0.38, lsz: 0.06, rsz: -0.06 },
  phone: { lsx: -0.55, lsz: -0.15, lex: -1.45, rsx: -0.55, rsz: 0.15, rex: -1.45, hx: 0.36 },
  cross: { lsx: -0.35, lsz: -0.35, lex: -1.75, rsx: -0.35, rsz: 0.35, rex: -1.75 },
  shake: { _shake: 1 },
  nod: { _nod: 1 },
};

// 8 facial expressions
const EXPR = {
  neutral: { by: 0, bt: null, eye: 'normal', mouth: 'smile' },
  happy: { by: 0.008, bt: -0.12, eye: 'happy', mouth: 'grin' },
  worried: { by: 0.006, bt: -0.42, eye: 'normal', mouth: 'frown' },
  surprised: { by: 0.022, bt: -0.05, eye: 'wide', mouth: 'o' },
  thinking: { by: 0.004, bt: 0.0, eye: 'side', mouth: 'flat', browL: 0.02 },
  serious: { by: -0.006, bt: 0.32, eye: 'normal', mouth: 'flat' },
  sad: { by: 0.002, bt: -0.45, eye: 'half', mouth: 'frown' },
  proud: { by: 0.004, bt: 0.1, eye: 'half', mouth: 'smirk', browL: 0.016 },
};

const POSE_EXPR = {
  shrug: 'worried',
  worried: 'worried',
  surprised: 'surprised',
  cheer: 'happy',
  think: 'thinking',
  down: 'sad',
  phone: 'worried',
  cross: 'serious',
  shake: 'serious',
  nod: 'happy',
};

export const EXPRESSIONS = Object.keys(EXPR);
export const POSE_NAMES = Object.keys(POSES);

// Build compact, clean handheld props mounted on arms.r.hand (and arms.l.hand for dual pompom)
function buildHandheldProp(propType, side = 'r') {
  const g = new THREE.Group();
  g.name = `prop:${propType}`;
  g.userData.isProp = true;
  g.userData.noAO = true;

  const mk = (geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], sc = [1, 1, 1], ink = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.scale.set(...sc);
    m.castShadow = false;
    m.receiveShadow = false;
    m.userData.isProp = true;
    m.userData.noAO = true;
    g.add(m);
    if (ink > 0) addOutline(m, ink);
    return m;
  };

  // In hand local coords when forearm is raised: -Y points forward, +Z points up, -X is outward (right hand)
  switch (propType) {
    case 'phone': {
      const body = mk(new THREE.BoxGeometry(0.068, 0.126, 0.012), toon(0x232833), [0, -0.045, 0.045], [0.22, 0, 0], [1, 1, 1], 0.004);
      mk(new THREE.PlaneGeometry(0.056, 0.106), new THREE.MeshBasicMaterial({ color: 0x8fd3ff, toneMapped: false }), [0, -0.045, 0.052], [0.22, 0, 0]);
      void body;
      break;
    }
    case 'clipboard': {
      mk(new THREE.BoxGeometry(0.165, 0.22, 0.012), toon(0x9a6b42), [0.02, -0.06, 0.055], [0.35, 0, 0.08], [1, 1, 1], 0.005);
      mk(new THREE.BoxGeometry(0.14, 0.185, 0.004), toon(0xfaf8f2), [0.02, -0.06, 0.063], [0.35, 0, 0.08]);
      mk(new THREE.BoxGeometry(0.065, 0.024, 0.016), toon(0x8a95a5), [0.012, 0.036, 0.095], [0.35, 0, 0.08]);
      break;
    }
    case 'coffee': {
      mk(new THREE.CylinderGeometry(0.037, 0.028, 0.115, 16), toon(0xf5efe6), [0, -0.045, 0.038], [Math.PI / 2, 0, 0], [1, 1, 1], 0.004);
      mk(new THREE.CylinderGeometry(0.036, 0.032, 0.045, 16), toon(0xc48b56), [0, -0.045, 0.038], [Math.PI / 2, 0, 0]);
      mk(new THREE.CylinderGeometry(0.040, 0.039, 0.018, 16), toon(0x3a322e), [0, -0.045, 0.098], [Math.PI / 2, 0, 0]);
      break;
    }
    case 'ledger': {
      mk(new THREE.BoxGeometry(0.17, 0.22, 0.026), toon(0x2d5446), [0.02, -0.06, 0.052], [0.32, 0, 0.05], [1, 1, 1], 0.005);
      mk(new THREE.BoxGeometry(0.156, 0.205, 0.020), toon(0xf6f0e0), [0.028, -0.06, 0.052], [0.32, 0, 0.05]);
      mk(new THREE.BoxGeometry(0.11, 0.028, 0.004), toon(0xe6be54), [0.018, -0.01, 0.068], [0.32, 0, 0.05]);
      break;
    }
    case 'mic': {
      mk(new THREE.CylinderGeometry(0.015, 0.012, 0.15, 12), toon(0x282d38), [0, -0.045, 0.032], [Math.PI / 2 - 0.2, 0, 0], [1, 1, 1], 0.003);
      mk(new THREE.SphereGeometry(0.034, 14, 10), toon(0xa9b3c2), [0, -0.065, 0.11], [0, 0, 0], [1, 1, 1], 0.004);
      mk(new THREE.TorusGeometry(0.032, 0.0045, 6, 16), toon(0xe0533d), [0, -0.065, 0.11], [0.2, 0, 0]);
      break;
    }
    case 'pompom': {
      const colA = side === 'l' ? 0xd83a56 : 0xf2c46a;
      const colB = side === 'l' ? 0xf2c46a : 0xfff3d6;
      const matA = toon(colA);
      const matB = toon(colB);
      mk(new THREE.SphereGeometry(0.088, 14, 10), matA, [0, -0.075, 0.03], [0, 0, 0], [1, 1, 1], 0.005);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        mk(new THREE.SphereGeometry(0.048, 10, 8), k % 2 ? matB : matA, [Math.cos(a) * 0.056, -0.075 + Math.sin(a) * 0.052, 0.03 + (k % 2 ? 0.028 : -0.018)]);
      }
      break;
    }
    case 'hotdog': {
      mk(new THREE.CapsuleGeometry(0.028, 0.12, 8, 12), toon(0xdba25e), [0, -0.045, 0.045], [0, 0, Math.PI / 2], [1, 1, 1], 0.004);
      mk(new THREE.CapsuleGeometry(0.017, 0.14, 8, 12), toon(0xb54434), [0, -0.045, 0.062], [0, 0, Math.PI / 2], [1, 1, 1], 0.003);
      mk(new THREE.BoxGeometry(0.11, 0.008, 0.008), toon(0xf4d03f), [0, -0.045, 0.080]);
      break;
    }
    case 'folder': {
      mk(new THREE.BoxGeometry(0.175, 0.225, 0.016), toon(0x3a6496), [0.02, -0.06, 0.052], [0.32, 0, 0.05], [1, 1, 1], 0.005);
      mk(new THREE.BoxGeometry(0.065, 0.025, 0.014), toon(0x3a6496), [-0.03, 0.055, 0.090], [0.32, 0, 0.05]);
      mk(new THREE.BoxGeometry(0.16, 0.21, 0.006), toon(0xfaf8f2), [0.025, -0.055, 0.056], [0.32, 0, 0.05]);
      break;
    }
    default:
      return null;
  }
  return g;
}

export class Puppet {
  constructor(def) {
    const L = {
      skin: 0xf6d2b4,
      hair: 0x2a2024,
      top: 0x5a7a9a,
      bottom: 0x3a3f4a,
      shoes: 0x2a2024,
      scale: 1,
      ...def.look,
    };
    this.id = def.id;
    this.def = def;
    this.meta = def;
    this.L = L;
    this.root = new THREE.Group();
    this.root.userData.puppet = true;
    this.root.name = `puppet:${def.id}`;
    const S = L.scale;
    this.model = new THREE.Group();
    this.model.scale.setScalar(S);
    this.root.add(this.model);

    // Optional striped henley fabric for Prof. Wu
    const topMat = (L.stripedHenley || (L.henley && L.stripes))
      ? toon(0xffffff, {
        map: verticalStripeTex(L.top, L.stripeColor ?? new THREE.Color(L.top).multiplyScalar(0.76).getHex()),
        noPaint: true,
      })
      : toon(L.top);

    const M = {
      skin: toon(L.skin),
      nose: toon(new THREE.Color(L.skin).multiplyScalar(0.93)),
      hair: toon(L.hair),
      top: topMat,
      bottom: toon(L.bottom),
      shoes: toon(L.shoes),
      white: toon(0xffffff),
      ink: new THREE.MeshBasicMaterial({ color: 0x241c20 }),
      iris: new THREE.MeshBasicMaterial({ color: L.iris ?? 0x4d3428 }),
      blush: new THREE.MeshBasicMaterial({
        map: softBlushTexture(),
        transparent: true,
        opacity: L.blushOpacity ?? 0.65,
        depthWrite: false,
      }),
      accent: toon(L.accent ?? 0xe07a2f),
      inner: toon(L.inner ?? 0xf4f1ea),
    };
    M.blush.userData.noAO = true;
    this.M = M;

    const legLen = 0.6;
    const thigh = 0.29;
    const shin = 0.27;
    this.legLen = legLen;

    // Pelvis / Hips
    const hips = joint(this.model, [0, legLen, 0]);
    this.hips = hips;
    part(sph(0.17), M.bottom, hips, [0, 0.02, 0], { scale: [1.05, 0.62, 0.8] });

    // Legs
    this.legs = {};
    for (const side of ['l', 'r']) {
      const sx = side === 'l' ? 0.085 : -0.085;
      const th = joint(hips, [sx, -0.02, 0]);
      part(cap(0.07, thigh - 0.06), M.bottom, th, [0, -thigh / 2, 0]);
      const kn = joint(th, [0, -thigh, 0]);
      part(cap(0.062, shin - 0.07), L.skirt ? M.skin : M.bottom, kn, [0, -shin / 2, 0]);
      part(new THREE.BoxGeometry(0.1, 0.07, 0.19), M.shoes, kn, [0, -shin - 0.005, 0.035]);
      this.legs[side] = { th, kn };
    }

    // Torso
    const torso = joint(hips, [0, 0.06, 0]);
    this.torso = torso;
    const fem = !!L.fem;
    part(cap(0.165, 0.2), M.top, torso, [0, 0.2, 0], { scale: fem ? [0.98, 1, 0.8] : [1.12, 1, 0.82] });
    part(sph(0.165, 24, 14), M.top, torso, [0, 0.335, 0], { scale: fem ? [1.22, 0.55, 0.8] : [1.36, 0.58, 0.82] });

    // Standing + seated skirt swap (prevents skirt clipping through chair seat)
    const skirtMat = L.skirt ? (typeof L.skirt === 'number' ? toon(L.skirt) : M.bottom) : (L.dress ? M.top : null);
    if (skirtMat) {
      const standGrp = new THREE.Group();
      hips.add(standGrp);
      part(
        L.skirt
          ? new THREE.CylinderGeometry(0.17, 0.27, 0.36, 20, 1, false)
          : new THREE.CylinderGeometry(0.17, 0.3, 0.5, 20),
        skirtMat,
        standGrp,
        [0, L.skirt ? -0.13 : -0.15, 0],
        { scale: [1, 1, 0.85] }
      );
      const sit = new THREE.Group();
      hips.add(sit);
      part(sph(0.17), skirtMat, sit, [0, -0.005, 0.1], { scale: [1.12, 0.52, 1.35] });
      part(new THREE.CylinderGeometry(0.175, 0.19, L.dress ? 0.16 : 0.11, 20, 1, true), skirtMat, sit, [0, L.dress ? -0.1 : -0.07, 0.27], { scale: [1, 1, 0.32] });

      // Crisp athletic white stripe hem for pleated cheer skirt
      if (L.pleated) {
        const trimMat = toon(0xfaf8f2);
        part(new THREE.CylinderGeometry(0.245, 0.264, 0.048, 20, 1, true), trimMat, standGrp, [0, -0.265, 0], { scale: [1.01, 1, 0.86], outline: false });
        part(new THREE.CylinderGeometry(0.184, 0.192, 0.028, 20, 1, true), trimMat, sit, [0, -0.11, 0.272], { scale: [1.01, 1, 0.34], outline: false });
      }
      sit.visible = false;
      this._skirt = { stand: standGrp, sit };
    }

    const wrap = (color, y, h, rTop, rBot, th0, thLen, parent = torso, ink = 0.008) => {
      const g = new THREE.CylinderGeometry(rTop, rBot, h, 28, 1, true, th0, thLen);
      return part(g, toon(color, { side: THREE.DoubleSide }), parent, [0, y, 0], {
        scale: [fem ? 0.98 : 1.12, 1, 0.84],
        ink,
        outline: ink > 0,
      });
    };

    // Tie helper (striped silk tie conformed smoothly to torso surface)
    const tie = (off) => {
      const col = new THREE.Color(L.tie);
      const stripe = col.clone().lerp(new THREE.Color(0xffffff), 0.35);
      const mat = new THREE.MeshToonMaterial({ color: 0xffffff, map: stripeTex(col, stripe) });
      mat.userData.noPaint = true;
      stylize(mat);
      const sh = new THREE.Shape();
      const top = 0.4;
      sh.moveTo(-0.018, top);
      sh.lineTo(0.018, top);
      sh.lineTo(0.034, top - 0.19);
      sh.lineTo(0, top - 0.225);
      sh.lineTo(-0.034, top - 0.19);
      sh.closePath();
      const g = conform(new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false, curveSegments: 1, steps: 1 }), fem, off);
      part(g, mat, torso, [0, 0, 0], { ink: 0.004 });
      const ky = 0.412;
      const kz = torsoZ(0, ky, fem) + off + 0.006;
      part(new THREE.CylinderGeometry(0.026, 0.017, 0.036, 4), mat, torso, [0, ky, kz], { rot: [-0.55, Math.PI / 4, 0], scale: [1, 1, 0.55], ink: 0.004 });
      part(new THREE.TorusGeometry(0.06, 0.014, 8, 24), toon(L.inner ?? L.top), torso, [0, 0.432, 0.004], { rot: [Math.PI / 2 + 0.28, 0, 0], ink: 0.004 });
    };

    // Tailored blazer / jacket with crisp collar, notched lapels, buttons & chest welt pocket
    if (L.jacket || L.lapel) {
      if (!L.scarf) {
        const sh = new THREE.Shape();
        sh.moveTo(-0.075, 0.44);
        sh.lineTo(0.075, 0.44);
        sh.lineTo(0, 0.245);
        sh.closePath();
        part(conform(new THREE.ShapeGeometry(sh, 1), fem, 0.003), toon(L.inner ?? 0xf4f1ea), torso, [0, 0, 0], { outline: false, shadow: false });
      }
      const lapelCol = new THREE.Color(L.top).multiplyScalar(0.76);
      const lapelMat = toon(lapelCol);
      // Folded jacket collar hugging neck
      part(new THREE.TorusGeometry(0.072, 0.015, 8, 22, Math.PI * 1.4), lapelMat, torso, [0, 0.432, -0.006], { rot: [Math.PI / 2 + 0.24, 0, Math.PI * 0.8], ink: 0.004 });
      // Tailored notched lapels
      for (const sx of [-1, 1]) {
        const sh = new THREE.Shape();
        sh.moveTo(sx * 0.074, 0.44);
        sh.lineTo(sx * 0.106, 0.422);
        sh.lineTo(sx * 0.088, 0.368);
        sh.lineTo(sx * 0.098, 0.352);
        sh.lineTo(sx * 0.022, 0.232);
        sh.lineTo(0, 0.248);
        sh.closePath();
        part(conform(new THREE.ExtrudeGeometry(sh, { depth: 0.007, bevelEnabled: false }), fem, 0.004), lapelMat, torso, [0, 0, 0], { ink: 0.003 });
      }
      // Subtle chest pocket welt
      const pZ = torsoZ(0.085, 0.31, fem) + 0.005;
      part(new THREE.BoxGeometry(0.048, 0.009, 0.006), lapelMat, torso, [0.085, 0.31, pZ], { rot: [0, 0.42, 0], outline: false, shadow: false });
      if (L.tie) tie(0.007);
      for (const y of [0.18, 0.10]) {
        part(sph(0.0085, 8, 6), toon(0x241c20), torso, [0, y, torsoZ(0, y, fem) + 0.005], { outline: false, shadow: false });
      }
    } else if (L.tie) {
      tie(0.004);
    }

    // Open cardigan over blouse (Bookkeeper)
    if (L.cardigan) {
      const sh = new THREE.Shape();
      sh.moveTo(-0.062, 0.435);
      sh.lineTo(0.062, 0.435);
      sh.lineTo(0.042, 0.02);
      sh.lineTo(-0.042, 0.02);
      sh.closePath();
      part(conform(new THREE.ShapeGeometry(sh, 1), fem, 0.003), toon(L.inner ?? 0xf7f3ea), torso, [0, 0, 0], { outline: false, shadow: false });
      const trimMat = toon(new THREE.Color(L.top).multiplyScalar(0.84));
      for (const sx of [-1, 1]) {
        const tr = new THREE.Shape();
        tr.moveTo(sx * 0.058, 0.435);
        tr.lineTo(sx * 0.080, 0.435);
        tr.lineTo(sx * 0.060, 0.02);
        tr.lineTo(sx * 0.038, 0.02);
        tr.closePath();
        part(conform(new THREE.ExtrudeGeometry(tr, { depth: 0.005, bevelEnabled: false }), fem, 0.004), trimMat, torso, [0, 0, 0], { ink: 0.002 });
      }
      for (const y of [0.30, 0.21, 0.12]) {
        part(sph(0.0075, 8, 6), toon(0x6e5a44), torso, [0.052, y, torsoZ(0.052, y, fem) + 0.009], { outline: false, shadow: false });
      }
    }

    // Crisp collared shirt (Liaison, etc.)
    if (L.collar) {
      const cMat = toon(new THREE.Color(L.top).multiplyScalar(0.92));
      part(new THREE.TorusGeometry(0.064, 0.015, 8, 24), cMat, torso, [0, 0.432, 0.002], { rot: [Math.PI / 2 + 0.22, 0, 0], ink: 0.004 });
      for (const sx of [-1, 1]) {
        const sh = new THREE.Shape();
        sh.moveTo(sx * 0.01, 0.422);
        sh.lineTo(sx * 0.068, 0.415);
        sh.lineTo(sx * 0.052, 0.365);
        sh.closePath();
        part(conform(new THREE.ExtrudeGeometry(sh, { depth: 0.005, bevelEnabled: false }), fem, 0.005), cMat, torso, [0, 0, 0], { ink: 0.002 });
      }
      for (const y of [0.33, 0.24, 0.15]) {
        part(sph(0.0065, 8, 6), toon(0xc4bfb6), torso, [0, y, torsoZ(0, y, fem) + 0.004], { outline: false, shadow: false });
      }
    }

    // Striped Henley neckline & 3-button placket (Prof. Sonic Wu)
    if (L.stripedHenley || L.henley) {
      const plMat = toon(new THREE.Color(L.top).multiplyScalar(0.74));
      part(new THREE.TorusGeometry(0.064, 0.014, 8, 24), plMat, torso, [0, 0.432, 0.003], { rot: [Math.PI / 2 + 0.25, 0, 0], ink: 0.004 });
      const sh = new THREE.Shape();
      sh.moveTo(-0.022, 0.425);
      sh.lineTo(0.022, 0.425);
      sh.lineTo(0.022, 0.265);
      sh.lineTo(-0.022, 0.265);
      sh.closePath();
      part(conform(new THREE.ExtrudeGeometry(sh, { depth: 0.005, bevelEnabled: false }), fem, 0.004), plMat, torso, [0, 0, 0], { ink: 0.002 });
      for (const y of [0.39, 0.34, 0.29]) {
        part(sph(0.007, 8, 6), toon(0xd8dde4), torso, [0, y, torsoZ(0, y, fem) + 0.009], { outline: false, shadow: false });
      }
    }

    // Jacket accent stripes (Ms. Kao gold stripe, Event Manager orange stripe)
    if (L.jacketStripe) {
      const sCol = L.jacketStripe;
      wrap(sCol, 0.24, 0.036, 0.172, 0.172, 0, Math.PI * 2, torso, 0);
      part(new THREE.TorusGeometry(0.066, 0.015, 8, 22), toon(new THREE.Color(L.top).multiplyScalar(0.8)), torso, [0, 0.43, 0.002], { rot: [Math.PI / 2 + 0.22, 0, 0], ink: 0.004 });
      // Front center zip line
      const zSh = new THREE.Shape();
      zSh.moveTo(-0.007, 0.425);
      zSh.lineTo(0.007, 0.425);
      zSh.lineTo(0.007, 0.02);
      zSh.lineTo(-0.007, 0.02);
      zSh.closePath();
      part(conform(new THREE.ShapeGeometry(zSh, 1), fem, 0.004), toon(sCol), torso, [0, 0, 0], { outline: false, shadow: false });
    }

    // Vest or Hi-Vis Safety Vest (with reflective silver stripes for Arena Floor Staff)
    if (L.vest || L.hiVisVest) {
      const vestColor = typeof L.hiVisVest === 'number' ? L.hiVisVest : (L.vest || 0xd8f04a);
      part(vestGeo(fem), toon(vestColor, { side: THREE.DoubleSide }), torso, [0, 0, 0], { ink: 0.007 });
      if (L.hiVisVest) {
        const refMat = toon(0xf1f5f9, { emissive: 0xdbeafe, emissiveIntensity: 0.25, side: THREE.DoubleSide });
        for (const ry of [0.10, 0.20]) {
          const rg = new THREE.CylinderGeometry(0.181, 0.181, 0.028, 28, 1, true, 0.26, Math.PI * 2 - 0.52);
          part(rg, refMat, torso, [0, ry, 0], { scale: [fem ? 0.98 : 1.12, 1, 0.85], outline: false, shadow: false });
        }
      }
    }

    // Athletic jersey accent (Volleyball Fan)
    if (L.jerseyNum) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = `#${new THREE.Color(L.top).getHexString()}`;
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#ffffff';
      g.font = '900 72px system-ui,sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(L.jerseyNum), 64, 68);
      const nt = new THREE.CanvasTexture(c);
      nt.colorSpace = THREE.SRGBColorSpace;
      const sh = new THREE.Shape();
      sh.moveTo(-0.07, 0.34);
      sh.lineTo(0.07, 0.34);
      sh.lineTo(0.07, 0.17);
      sh.lineTo(-0.07, 0.17);
      sh.closePath();
      const geo = new THREE.ShapeGeometry(sh);
      const posA = geo.attributes.position;
      const uvs = [];
      for (let i = 0; i < posA.count; i++) {
        uvs.push((posA.getX(i) + 0.07) / 0.14, (posA.getY(i) - 0.17) / 0.17);
      }
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      part(conform(geo, fem, 0.005), toon(0xffffff, { map: nt, noPaint: true }), torso, [0, 0, 0], { outline: false, shadow: false });
    }

    // Apron (with seated lap swap)
    if (L.apron) {
      const bib = wrap(L.apron, 0.1, 0.5, 0.172, 0.178, -0.75, 1.5);
      const skirt = wrap(L.apron, -0.1, 0.3, 0.178, 0.2, -0.85, 1.7, this.hips);
      const lap = new THREE.Group();
      this.hips.add(lap);
      const lm = toon(L.apron);
      lap.rotation.x = 0.12;
      part(new THREE.BoxGeometry(0.32, 0.006, 0.3), lm, lap, [0, 0.052, 0.15], { ink: 0.004 });
      part(new THREE.BoxGeometry(0.32, 0.09, 0.006), lm, lap, [0, 0.01, 0.3], { rot: [0.1, 0, 0], ink: 0.004 });
      this._apron = { bib, skirt, lap };
      const am = toon(new THREE.Color(L.apron).multiplyScalar(0.85));
      for (const sx of [-1, 1]) polyRod([[sx * 0.07, 0.345, 0.148], [sx * 0.066, 0.405, 0.102], [sx * 0.06, 0.44, 0.035], [sx * 0.058, 0.45, 0.0]], 0.011, am, torso);
      part(new THREE.TorusGeometry(0.058, 0.011, 6, 18, Math.PI), am, torso, [0, 0.45, 0], { rot: [-Math.PI / 2 - 0.12, 0, 0], outline: false });
      const bsx = fem ? 0.98 : 1.12;
      const bsz = fem ? 0.8 : 0.82;
      part(new THREE.TorusGeometry(0.168, 0.012, 6, 28, Math.PI), am, torso, [0, 0.05, 0], { rot: [-Math.PI / 2, 0, 0], scale: [bsx * 1.03, bsz * 1.04, 1], outline: false });
      for (const sx of [-1, 1]) part(sph(0.03, 10, 8), am, torso, [sx * 0.03, 0.05, -0.145], { scale: [1.3, 0.8, 0.5], ink: 0.004 });
      for (const sx of [-1, 1]) rod([sx * 0.008, 0.045, -0.145], [sx * 0.03, -0.04, -0.15], 0.01, am, torso);
    }

    // Color-coded ID Lanyard + Badge (Mina, Liaison, Interpreter)
    const lanyardCol = L.lanyard ?? L.badge;
    if (lanyardCol) {
      const lm = toon(lanyardCol);
      const cz30 = torsoZ(0.012, 0.3, fem) + 0.012;
      const cz39 = torsoZ(0.045, 0.39, fem) + 0.012;
      for (const sx of [-1, 1]) {
        polyRod(
          [
            [sx * 0.012, 0.295, cz30],
            [sx * 0.045, 0.388, cz39],
            [sx * 0.056, 0.435, 0.05],
            [sx * 0.058, 0.448, 0.0],
          ],
          0.0075,
          lm,
          torso
        );
      }
      part(new THREE.TorusGeometry(0.058, 0.0075, 6, 18, Math.PI), lm, torso, [0, 0.448, 0], { rot: [-Math.PI / 2 - 0.12, 0, 0], outline: false });
      const bz = torsoZ(0, 0.24, fem) + 0.018;
      // Metallic clip + crisp ID card
      part(new THREE.BoxGeometry(0.022, 0.016, 0.010), toon(0xa8b2be), torso, [0, 0.294, bz], { rot: [-0.1, 0, 0], outline: false });
      part(new THREE.BoxGeometry(0.072, 0.092, 0.008), M.white, torso, [0, 0.242, bz], { rot: [-0.1, 0, 0], ink: 0.004 });
      part(new THREE.BoxGeometry(0.072, 0.022, 0.0095), lm, torso, [0, 0.277, bz + 0.002], { rot: [-0.1, 0, 0], outline: false });
      part(new THREE.BoxGeometry(0.028, 0.032, 0.0095), toon(0xb8c4cc), torso, [-0.017, 0.238, bz + 0.002], { rot: [-0.1, 0, 0], outline: false });
      part(new THREE.BoxGeometry(0.024, 0.006, 0.0095), toon(0x6e7b8a), torso, [0.014, 0.248, bz + 0.002], { rot: [-0.1, 0, 0], outline: false });
      part(new THREE.BoxGeometry(0.020, 0.006, 0.0095), toon(0x94a3b8), torso, [0.012, 0.236, bz + 0.002], { rot: [-0.1, 0, 0], outline: false });
    }

    if (L.scarf) {
      const sm = toon(L.scarf);
      part(new THREE.TorusGeometry(0.078, 0.034, 10, 24), sm, torso, [0, 0.448, 0.008], { rot: [Math.PI / 2 + 0.3, 0, 0], ink: 0.006 });
      part(sph(0.04, 14, 10), sm, torso, [0.012, 0.395, 0.152], { scale: [1.1, 0.9, 0.7], ink: 0.006 });
      part(new THREE.BoxGeometry(0.056, 0.2, 0.018), sm, torso, [0.03, 0.3, 0.158], { rot: [-0.18, 0, 0.1], ink: 0.005 });
      part(new THREE.BoxGeometry(0.05, 0.15, 0.018), sm, torso, [-0.008, 0.325, 0.165], { rot: [-0.2, 0, -0.16], ink: 0.005 });
    }

    if (L.hoodie) {
      const hm = toon(new THREE.Color(L.top).multiplyScalar(0.92));
      part(new THREE.TorusGeometry(0.1, 0.038, 10, 20, Math.PI), hm, torso, [0, 0.425, 0], { rot: [-Math.PI / 2, 0, 0], ink: 0.006 });
      part(sph(0.11, 16, 12), hm, torso, [0, 0.39, -0.115], { scale: [1.15, 0.8, 0.55], ink: 0.006 });
      const dm = toon(0xf4f1ea);
      for (const sx of [-1, 1]) {
        rod([sx * 0.03, 0.4, 0.118], [sx * 0.034, 0.28, 0.15], 0.006, dm, torso);
        part(sph(0.011, 8, 6), dm, torso, [sx * 0.034, 0.275, 0.151], { outline: false });
      }
    }

    if (L.headphones) {
      const pm = toon(L.headphones);
      const cm = toon(0x2a2a2e);
      if (L.hoodie) part(new THREE.TorusGeometry(0.112, 0.014, 8, 28, Math.PI), pm, torso, [0, 0.462, 0.0], { rot: [-Math.PI / 2 - 0.2, 0, 0], scale: [1, 1.62, 1], ink: 0.005 });
      else part(new THREE.TorusGeometry(0.105, 0.012, 6, 20, Math.PI), pm, torso, [0, 0.455, -0.005], { rot: [-Math.PI / 2 - 0.25, 0, 0], ink: 0.004 });
      for (const sx of [-1, 1]) {
        part(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 18), pm, torso, [sx * 0.105, 0.44, 0.075], { rot: [0.9, 0, sx * 0.5], ink: 0.006 });
        part(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 16), cm, torso, [sx * 0.098, 0.452, 0.088], { rot: [0.9, 0, sx * 0.5], outline: false });
      }
    }

    if (L.backpack) {
      const bp = toon(L.backpack);
      const bs = toon(new THREE.Color(L.backpack).multiplyScalar(0.72));
      part(new THREE.BoxGeometry(0.26, 0.3, 0.12), bp, torso, [0, 0.22, -0.185], { ink: 0.007 });
      part(new THREE.BoxGeometry(0.2, 0.12, 0.04), bs, torso, [0, 0.15, -0.255], { ink: 0.005 });
      for (const sx of [-1, 1]) {
        const x = sx * 0.075;
        const f = (y, dx = 0) => torsoZ(x + dx, y, fem) + 0.012;
        polyRod([[x, 0.35, -0.13], [x, 0.425, -0.07], [x, 0.44, 0.0], [x, 0.41, 0.07], [x, 0.36, f(0.36)], [x * 1.05, 0.25, f(0.25)], [x * 1.2, 0.15, f(0.15, x * 0.2)], [sx * 0.15, 0.12, 0.06], [sx * 0.16, 0.1, -0.06], [sx * 0.11, 0.09, -0.13]], 0.013, bs, torso);
      }
    }

    // Crossbody bag (Mina) — smoothly shifts to lap when seated
    if (L.bag) {
      const bm = toon(L.bag);
      const sm2 = toon(new THREE.Color(L.bag).multiplyScalar(0.8));
      const inside = (x, y, z) => Math.hypot(x, z) < torsoR(Math.atan2(x, z), y, fem);
      const onSurf = (q, off) => {
        const c = new THREE.Vector3(0, Math.min(q.y, 0.3), 0);
        const d = new THREE.Vector3().subVectors(q, c);
        const len = d.length();
        d.normalize();
        let lo = 0;
        let hi = len * 1.6 + 0.05;
        for (let i = 0; i < 26; i++) {
          const m = (lo + hi) / 2;
          const t = c.clone().addScaledVector(d, m);
          if (inside(t.x, t.y, t.z)) lo = m;
          else hi = m;
        }
        return c.addScaledVector(d, lo + off);
      };
      const guide = [[0.03, 0.2, 0.175], [-0.07, 0.33, 0.16], [-0.115, 0.42, 0.07], [-0.125, 0.45, -0.01], [-0.115, 0.42, -0.08]];
      for (let k = 1; k <= 7; k++) {
        const t = k / 8;
        const ph = -2.2 - t * 2.05;
        const y = 0.39 - t * 0.38;
        guide.push([Math.sin(ph) * 0.2, y, Math.cos(ph) * 0.2]);
      }
      const curve = new THREE.CatmullRomCurve3(guide.map((g) => new THREE.Vector3(...g)));
      const pts = curve.getPoints(40).map((q) => onSurf(q, 0.013).toArray());
      polyRod([[0.13, 0.02, 0.158], ...pts, [0.19, 0.0, 0.05], [0.16, 0.0, 0.12]], 0.012, sm2, torso);
      const bag = joint(torso, [0.14, -0.04, 0.13]);
      bag.rotation.y = -0.35;
      this._bag = bag;
      part(new THREE.BoxGeometry(0.19, 0.14, 0.06), bm, bag, [0, 0, 0], { ink: 0.006 });
      part(new THREE.BoxGeometry(0.195, 0.07, 0.065), sm2, bag, [0, 0.04, 0.003], { outline: false });
      part(new THREE.BoxGeometry(0.03, 0.02, 0.01), toon(0xc8a050), bag, [0, 0.005, 0.037], { outline: false });
    }

    if (L.robe) {
      const stand = part(new THREE.CylinderGeometry(0.2, 0.3, 0.85, 18), M.top, hips, [0, -0.3, 0], { scale: [1, 1, 0.85] });
      const sit = new THREE.Group();
      hips.add(sit);
      part(sph(0.19), M.top, sit, [0, 0, 0.1], { scale: [1.12, 0.55, 1.3] });
      part(new THREE.CylinderGeometry(0.19, 0.23, 0.36, 18, 1, true), M.top, sit, [0, -0.2, 0.27], { scale: [1, 1, 0.3] });
      sit.visible = false;
      this._robe = { stand, sit };
    }

    // Arms + Sleeve Stripe + Left-Wrist Smartwatch + Prop Sockets
    this.arms = {};
    for (const side of ['l', 'r']) {
      const sx = (side === 'l' ? 1 : -1) * (fem ? 0.155 : 0.172);
      const sh = joint(torso, [sx, 0.335, 0]);
      part(sph(0.064, 24, 16), M.top, sh, [0, -0.012, 0], { ink: 0.007 });
      part(cap(0.056, 0.17), M.top, sh, [0, -0.115, 0]);
      // Sporty/executive sleeve accent stripe
      if (L.jacketStripe) {
        part(new THREE.CylinderGeometry(0.059, 0.059, 0.028, 16), toon(L.jacketStripe), sh, [0, -0.095, 0], { outline: false });
      }
      const el = joint(sh, [0, -0.235, 0]);
      part(cap(0.052, 0.14), L.shortSleeve ? M.skin : M.top, el, [0, -0.1, 0]);
      // Crisp shirt cuff when wearing a jacket
      if ((L.jacket || L.lapel) && !L.shortSleeve) {
        part(new THREE.CylinderGeometry(0.051, 0.051, 0.022, 16), M.inner, el, [0, -0.175, 0], { outline: false });
      }
      // Left-wrist smartwatch (Prof. Sonic Wu)
      if (side === 'l' && L.watch) {
        const wCol = typeof L.watch === 'number' ? L.watch : 0x1e3a5f;
        part(new THREE.TorusGeometry(0.051, 0.0085, 8, 20), toon(wCol), el, [0, -0.176, 0], { rot: [Math.PI / 2, 0, 0], ink: 0.003, shadow: false });
        part(new THREE.BoxGeometry(0.022, 0.032, 0.014), toon(0x1b2029), el, [0.050, -0.176, 0.012], { rot: [0, 0.25, 0], outline: false, shadow: false });
        part(new THREE.BoxGeometry(0.006, 0.024, 0.018), new THREE.MeshBasicMaterial({ color: 0x5ad4ff, toneMapped: false }), el, [0.059, -0.176, 0.014], { rot: [0, 0.25, 0], outline: false, shadow: false, noAO: true });
      }
      const hand = part(sph(0.058), L.gloves ? toon(L.gloves) : M.skin, el, [0, -0.225, 0]);
      this.arms[side] = { sh, el, hand };
    }

    // Handheld prop sockets
    this.propSocket = joint(this.arms.r.hand, [0, 0, 0]);
    this.propSocketL = joint(this.arms.l.hand, [0, 0, 0]);
    this.currentProp = null;
    this._propMeshes = [];

    // Head + Refined Facial Details
    const neck = joint(torso, [0, 0.43, 0]);
    part(new THREE.CylinderGeometry(0.048, 0.054, 0.1, 14), M.skin, neck, [0, 0.03, 0], { ink: 0.006 });
    const head = joint(neck, [0, 0.235, 0]);
    this.head = head;
    const HR = 0.205;
    const headBall = part(sph(HR, 30, 22), M.skin, head, [0, 0, 0], { scale: [1.02, 0.97, 0.96] });

    // Sculpted side ears + optional gold earrings
    for (const sx of [-1, 1]) {
      part(sph(0.031, 12, 8), M.skin, head, [sx * HR * 0.96, -0.012, -0.012], { scale: [0.45, 1.05, 0.72], ink: 0.004 });
      if (L.earrings || L.earring) {
        const eCol = typeof L.earrings === 'number' ? L.earrings : 0xe8c15a;
        const eMat = toon(eCol, { emissive: 0x6b5314, emissiveIntensity: 0.2 });
        part(sph(0.006, 8, 6), eMat, head, [sx * HR * 0.99, -0.034, -0.008], { outline: false, shadow: false });
        part(new THREE.TorusGeometry(0.010, 0.0032, 6, 14), eMat, head, [sx * HR * 0.99, -0.047, -0.008], { rot: [0, Math.PI / 2, 0], outline: false, shadow: false });
      }
    }

    // Subtle sculpted nose bridge
    const eyeY = -0.01;
    const eyeX = 0.072;
    const faceZ = HR * 0.93;
    this.faceGeom = { eyeY, eyeX, faceZ };
    part(sph(0.014, 12, 8), M.nose, head, [0, -0.030, faceZ - 0.001], { scale: [0.76, 1.04, 0.85], outline: false, shadow: false });

    // Refined eyes (iris depth + dual specular catchlights), curved brows, curved lashes, soft cheek blush
    this.eyes = [];
    this.happyEyes = [];
    this.brows = [];
    this.lashes = [];
    const browMat = toon(L.brow ?? L.hair);
    for (const sx of [-1, 1]) {
      const e = part(sph(0.026, 16, 12), M.ink, head, [sx * eyeX, eyeY, faceZ - 0.01], { scale: [0.88, 1.16, 0.48], outline: false, shadow: false });
      // Subtle lower warm iris ring
      part(sph(0.017, 10, 8), M.iris, e, [0, -0.005, 0.012], { scale: [0.95, 0.78, 0.55], outline: false, shadow: false });
      // Primary + secondary specular catchlights
      part(sph(0.0082, 8, 6), M.white, e, [0.0075, 0.0105, 0.022], { outline: false, shadow: false });
      part(sph(0.0042, 8, 6), M.white, e, [-0.007, -0.009, 0.022], { outline: false, shadow: false });

      const he = part(new THREE.TorusGeometry(0.023, 0.0065, 8, 16, Math.PI), M.ink, head, [sx * eyeX, eyeY - 0.008, faceZ - 0.005], { outline: false, shadow: false });
      he.visible = false;

      if (L.lashes || fem) {
        const lashGrp = new THREE.Group();
        lashGrp.position.set(sx * eyeX, eyeY + 0.018, faceZ - 0.006);
        head.add(lashGrp);
        part(new THREE.TorusGeometry(0.027, 0.0045, 6, 14, Math.PI * 0.72), M.ink, lashGrp, [0, -0.01, 0], { rot: [0, 0, Math.PI * 0.14], outline: false, shadow: false });
        part(new THREE.BoxGeometry(0.016, 0.006, 0.006), M.ink, lashGrp, [sx * 0.026, 0.008, 0], { rot: [0, 0, sx * 0.45], outline: false, shadow: false });
        this.lashes.push(lashGrp);
      }

      // Smooth curved eyebrow arch pivoted cleanly at brow center
      const br = new THREE.Group();
      br.position.set(sx * eyeX, eyeY + 0.058 + (L.browY ?? 0), faceZ - 0.011);
      br.rotation.z = sx * (L.browTilt ?? -0.08);
      head.add(br);
      part(new THREE.TorusGeometry(0.062, 0.0062, 6, 14, Math.PI * 0.34), browMat, br, [0, -0.054, 0], { rot: [0, 0, Math.PI * 0.33], outline: false, shadow: false });
      br.userData.base = { y: br.position.y, tilt: L.browTilt ?? -0.08, sx };

      // Soft gradient cheek blush
      if (L.blush !== false) {
        const b = part(new THREE.PlaneGeometry(0.072, 0.056), M.blush, head, [sx * 0.106, -0.052, faceZ - 0.026], { outline: false, shadow: false, noAO: true });
        b.rotation.y = sx * 0.48;
      }

      this.eyes.push(e);
      this.happyEyes.push(he);
      this.brows.push(br);
    }

    // Mouths + smooth talking mouth
    const lip = fem ? toon(0xc04652) : M.ink;
    const my = -0.072;
    const mz = faceZ - 0.012 + (L.beard ? 0.03 : 0);
    const arc = (r, a0, len) => new THREE.TorusGeometry(r, 0.0062, 6, 14, len);
    this.mouths = {
      smile: part(arc(0.022, 0, Math.PI), lip, head, [0, my, mz], { rot: [0, 0, Math.PI], outline: false, shadow: false }),
      frown: part(arc(0.02, 0, Math.PI), lip, head, [0, my - 0.022, mz], { outline: false, shadow: false }),
      flat: part(new THREE.BoxGeometry(0.04, 0.0085, 0.01), lip, head, [0, my - 0.008, mz], { outline: false, shadow: false }),
      smirk: part(arc(0.02, 0, Math.PI * 0.75), lip, head, [0.008, my, mz], { rot: [0, 0, Math.PI * 1.08], outline: false, shadow: false }),
      grin: (() => {
        const sh = new THREE.Shape();
        sh.absarc(0, 0, 0.03, Math.PI, Math.PI * 2, false);
        sh.closePath();
        return part(new THREE.ShapeGeometry(sh), toon(0x8e2d34), head, [0, my + 0.004, mz + 0.002], { outline: false, shadow: false });
      })(),
      o: part(new THREE.TorusGeometry(0.016, 0.0065, 6, 16), lip, head, [0, my - 0.01, mz], { scale: [0.9, 1.15, 1], outline: false, shadow: false }),
    };
    this.mouthOpen = part(sph(0.022, 12, 8), toon(0x8a2a2e), head, [0, my - 0.007, mz - 0.006], { scale: [1, 0.55, 0.42], outline: false, shadow: false });
    this.mouthOpen.visible = false;
    this.mouth = this.mouths.smile;
    this.expr = L.defaultExpr || 'neutral';
    this.exprLock = L.defaultExpr || null;
    this._applyExpr();

    if (L.glasses) {
      const gCol = typeof L.glasses === 'number' ? L.glasses : 0x2b2628;
      const gMat = toon(gCol);
      for (const sx of [-1, 1]) {
        part(new THREE.TorusGeometry(0.038, 0.0055, 6, 20), gMat, head, [sx * eyeX, eyeY, faceZ + 0.005], { outline: false, shadow: false });
        // Delicate side temple arms
        rod([sx * (eyeX + 0.038), eyeY + 0.004, faceZ + 0.003], [sx * HR * 0.96, 0.002, -0.015], 0.004, gMat, head, { shadow: false });
      }
      part(new THREE.BoxGeometry(0.05, 0.0055, 0.0055), gMat, head, [0, eyeY + 0.007, faceZ + 0.006], { outline: false, shadow: false });
    }
    if (L.sunglasses) part(new THREE.BoxGeometry(0.2, 0.035, 0.02), M.ink, head, [0, 0.12, 0.13], { rot: [-0.6, 0, 0], outline: false });
    if (L.beard) part(sph(0.15, 18, 12), M.hair, head, [0, -0.1, 0.06], { scale: [1.15, 0.95, 0.85] });
    if (L.mustache) {
      for (const sx of [-1, 1]) {
        part(sph(0.024, 12, 8), toon(L.mustacheColor ?? 0xb8b2a8), head, [sx * 0.022, -0.05, faceZ - 0.006], { scale: [1.2, 0.55, 0.6], rot: [0, 0, sx * 0.25], outline: false });
      }
    }

    // Distinct layered hair silhouettes
    this._hair(L, head, HR, M);

    if (L.halo) {
      this.halo = part(new THREE.TorusGeometry(0.11, 0.016, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffe27a, toneMapped: false }), head, [0, HR + 0.11, 0], { rot: [Math.PI / 2, 0, 0], outline: false, noAO: true });
    }
    if (L.cap) {
      const capMat = toon(L.cap);
      part(new THREE.SphereGeometry(HR * 1.11, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.44), capMat, head, [0, 0.05, -0.015], { rot: [-0.22, 0, 0] });
      part(new THREE.CylinderGeometry(0.115, 0.125, 0.018, 18, 1, false, -Math.PI * 0.5, Math.PI), capMat, head, [0, 0.112, 0.155], { rot: [-0.15, 0, 0], scale: [0.95, 1, 1.15], ink: 0.006 });
      part(sph(0.016, 10, 8), capMat, head, [0, HR * 1.12, -0.035], { outline: false });
    }

    // Default prop if specified in look
    if (L.defaultProp) this.holdProp(L.defaultProp);

    // Dimensions & runtime animation state
    this.height = (legLen + 0.06 + 0.43 + 0.21 + HR) * S;
    this.radius = def.radius || 0.28 * S;
    this.headR = HR * S;
    this.pose = 'none';
    this.poseT = 0;
    this.seed = Math.random() * 10;
    this.path = null;
    this.walkPhase = 0;
    this.walking = 0;
    this.cur = {};
    this.talking = false;
    this._audioEnergy = 0;
    this._hasAudioEnergy = false;
    this._lipCur = 0;
    this.blinkT = 2 + Math.random() * 3;
    this.root.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    // Prevent hair/brows/glasses/earrings from casting shadow stripes onto the face
    head.traverse((o) => {
      if (o.isMesh) {
        o.receiveShadow = false;
        if (o !== headBall) o.castShadow = false;
      }
    });
  }

  _hair(L, head, R, M) {
    const st = L.hairStyle || 'short';
    const capGeo = (s = 1.07, phi = 0.56) => new THREE.SphereGeometry(R * s, 26, 16, 0, Math.PI * 2, 0, Math.PI * phi);

    if (st === 'bald') {
      for (let k = 0; k <= 12; k++) {
        const a = Math.PI * (0.4 + (1.2 * k) / 12);
        const y = -R * (0.02 + 0.12 * Math.abs(Math.cos(a)));
        part(new THREE.SphereGeometry(R * 0.3, 14, 10), M.hair, head, [Math.sin(a) * R * 0.9, y, Math.cos(a) * R * 0.9], { scale: [1.15, 0.95, 0.75], rot: [0, a, 0], ink: 0.005 });
      }
      return;
    }

    if (st === 'wavy') {
      // Fluffy layered dark waves (signature Prof. Sonic Wu silhouette)
      part(capGeo(1.10, 0.56), M.hair, head, [0, 0.025, -0.015], { rot: [-0.30, 0, 0], ink: 0.008 });
      part(new THREE.SphereGeometry(R * 1.08, 24, 14, Math.PI * 0.80, Math.PI * 1.40, Math.PI * 0.25, Math.PI * 0.48), M.hair, head, [0, -0.01, -0.012], { ink: 0.007 });
      // Fluffy wavy crown & forehead curls (off-center natural waves)
      const topWaves = [
        [-0.085, R * 0.74, 0.13, 0.072, [1.25, 0.78, 0.95], [0.15, -0.2, 0.28]],
        [0.015, R * 0.80, 0.145, 0.078, [1.3, 0.75, 0.9], [0.1, 0.1, -0.18]],
        [0.105, R * 0.72, 0.115, 0.068, [1.15, 0.78, 0.95], [0.12, 0.25, -0.32]],
        [-0.04, R * 0.92, 0.03, 0.084, [1.35, 0.72, 1.1], [0, 0, 0.12]],
        [0.06, R * 0.90, -0.02, 0.080, [1.25, 0.74, 1.15], [0, 0, -0.15]],
      ];
      for (const [x, y, z, rad, sc, rot] of topWaves) {
        part(sph(rad, 14, 10), M.hair, head, [x, y, z], { scale: sc, rot, ink: 0.005 });
      }
      // Fluffy wavy side locks framing temples/ears + medium-long nape waves
      for (const sx of [-1, 1]) {
        part(sph(0.066, 14, 10), M.hair, head, [sx * R * 0.92, 0.04, -0.01], { scale: [0.75, 1.25, 1.05], rot: [0, 0, sx * 0.18], ink: 0.005 });
        part(sph(0.060, 14, 10), M.hair, head, [sx * R * 0.88, -0.06, -0.045], { scale: [0.78, 1.2, 1.05], rot: [0.15, 0, sx * -0.14], ink: 0.005 });
        part(sph(0.056, 12, 8), M.hair, head, [sx * R * 0.56, -0.11, -R * 0.78], { scale: [1.15, 1.05, 0.85], ink: 0.005 });
      }
      part(sph(0.072, 14, 10), M.hair, head, [0, -0.10, -R * 0.88], { scale: [1.35, 0.95, 0.75], ink: 0.005 });
      return;
    }

    // Crown cap
    part(capGeo(1.08, st === 'long' || st === 'bob' ? 0.54 : 0.50), M.hair, head, [0, 0.022, -0.012], { rot: [-0.36, 0, 0] });

    // Back coverage for non-draping styles
    if (st !== 'bob' && st !== 'long') {
      part(new THREE.SphereGeometry(R * 1.06, 26, 12, Math.PI * 0.88, Math.PI * 1.24, Math.PI * 0.3, Math.PI * 0.4), M.hair, head, [0, 0.0, -0.008], { ink: 0.006 });
    }

    // Refined bangs / side-part forelock
    if (st === 'short') {
      // Crisp side-parted swept forelock
      part(sph(0.068, 16, 10), M.hair, head, [-0.042, R * 0.66, R * 0.62], { scale: [1.45, 0.52, 0.78], rot: [0.22, -0.18, 0.22], outline: false });
      part(sph(0.052, 14, 10), M.hair, head, [0.088, R * 0.58, R * 0.58], { scale: [1.1, 0.48, 0.72], rot: [0.2, 0.25, -0.28], outline: false });
      if (L.silverTemples) {
        const sMat = toon(0xb4bcc8);
        for (const sx of [-1, 1]) {
          part(sph(0.036, 10, 8), sMat, head, [sx * R * 0.96, 0.03, 0.03], { scale: [0.35, 1.3, 0.85], outline: false });
        }
      }
    } else if (st !== 'slick') {
      // Soft side-swept bangs
      part(new THREE.SphereGeometry(R * 1.065, 22, 10, Math.PI * 0.16, Math.PI * 0.68, Math.PI * 0.16, Math.PI * 0.20), M.hair, head, [0, 0.02, 0.005], { rot: [0, Math.PI, 0], outline: false });
      if (st === 'long' || st === 'bob' || st === 'ponytail') {
        part(sph(0.056, 14, 10), M.hair, head, [-0.065, R * 0.54, R * 0.72], { scale: [1.35, 0.50, 0.55], rot: [0.15, -0.22, 0.34], outline: false });
        part(sph(0.048, 14, 10), M.hair, head, [0.082, R * 0.50, R * 0.68], { scale: [1.1, 0.48, 0.52], rot: [0.15, 0.24, -0.34], outline: false });
      }
    }

    if (st === 'spiky') {
      for (let k = 0; k < 6; k++) {
        part(new THREE.ConeGeometry(0.05, 0.11, 5), M.hair, head, [Math.sin(k * 1.05) * 0.1, R * 0.95, Math.cos(k * 1.05) * 0.08 - 0.03], { rot: [Math.cos(k * 1.05) * -0.5, 0, Math.sin(k * 1.05) * 0.5] });
      }
    }

    if (st === 'bob' || st === 'long') {
      const len = st === 'long' ? (L.hairLen ?? 0.36) : (L.bobLen ?? 0.20);
      // Outer sculpted drape shell
      part(new THREE.CylinderGeometry(R * 1.06, R * (st === 'long' ? 1.04 : 1.09), len, 26, 1, true, Math.PI * 0.32, Math.PI * 1.36), M.hair, head, [0, -len / 2 + 0.03, -0.012], { outline: true, ink: 0.008 });
      // Solid inner back volume (tucked forward enough to stay clear of chair backrests)
      part(new THREE.CylinderGeometry(R * 0.88, R * 0.92, len - 0.02, 18), M.hair, head, [0, -len / 2 + 0.02, -0.055], { scale: [1, 1, 0.70] });
      // Face-framing layered temple strands
      for (const sx of [-1, 1]) {
        part(cap(0.034, st === 'long' ? len * 0.55 : len * 0.42), M.hair, head, [sx * R * 0.88, -len * 0.22, 0.045], { scale: [0.75, 1, 0.72], rot: [0.06, 0, sx * -0.08], ink: 0.005 });
      }
      // Sleek curved bottom hem for bob
      if (st === 'bob') {
        part(new THREE.TorusGeometry(R * 0.96, 0.026, 8, 22, Math.PI * 1.25), M.hair, head, [0, -len + 0.035, -0.015], { rot: [Math.PI / 2, 0, Math.PI * 0.875], scale: [1.04, 0.92, 1], ink: 0.004 });
      }
    }

    if (st === 'ponytail' || st === 'bun') {
      for (const sx of [-1, 1]) {
        part(sph(0.05, 14, 10), M.hair, head, [sx * R * 0.86, -0.02, -0.065], { scale: [0.55, 1.3, 1.0], ink: 0.005 });
      }
    }

    if (st === 'ponytail') {
      // Accent hair tie / scrunchie + sculpted layered high ponytail
      const tieCol = L.hairTie ?? L.accent ?? 0xd85a5a;
      part(new THREE.TorusGeometry(0.045, 0.014, 8, 18), toon(tieCol), head, [0, 0.07, -R * 0.98], { rot: [0.35, 0, 0], ink: 0.004 });
      part(sph(0.058, 16, 12), M.hair, head, [0, 0.065, -R * 1.04], { scale: [1.05, 0.95, 1.0], ink: 0.006 });
      part(cap(0.054, 0.19), M.hair, head, [0, -0.065, -R * 1.12], { rot: [0.28, 0, 0], ink: 0.006 });
      part(new THREE.ConeGeometry(0.046, 0.09, 12), M.hair, head, [0, -0.195, -R * 1.16], { rot: [Math.PI + 0.15, 0, 0], ink: 0.004 });
    }

    if (st === 'bun') {
      // Sculpted executive chignon bun + gold hairband accent
      part(sph(0.084, 18, 14), M.hair, head, [0, R * 0.86, -0.075], { scale: [1.08, 0.90, 0.94], ink: 0.006 });
      part(new THREE.TorusGeometry(0.072, 0.011, 8, 20), toon(L.hairPin ?? 0xe6be54), head, [0, R * 0.78, -0.068], { rot: [Math.PI / 2 - 0.35, 0, 0], ink: 0.003 });
    }

    if (st === 'curly') {
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2;
        part(sph(0.07), M.hair, head, [Math.sin(a) * R * 0.85, R * 0.55 + Math.cos(a * 2) * 0.02, Math.cos(a) * R * 0.8 - 0.03], { outline: false });
      }
    }
  }

  // Mount/clear handheld prop safely in hand without clipping face or desk
  holdProp(propType) {
    const clean = (!propType || propType === 'none') ? null : String(propType);
    if (clean === this.currentProp) return this;
    for (const m of this._propMeshes) {
      if (m.parent) m.parent.remove(m);
    }
    this._propMeshes = [];
    this.currentProp = clean;
    if (!clean) return this;
    const pR = buildHandheldProp(clean, 'r');
    if (pR) {
      this.propSocket.add(pR);
      this._propMeshes.push(pR);
    }
    if (clean === 'pompom') {
      const pL = buildHandheldProp(clean, 'l');
      if (pL) {
        this.propSocketL.add(pL);
        this._propMeshes.push(pL);
      }
    }
    return this;
  }

  // Drive smooth audio-reactive lip-flap (or procedural modulation when energy01 is omitted)
  setTalking(bool, energy01 = null) {
    this.talking = !!bool;
    if (energy01 !== null && energy01 !== undefined && Number.isFinite(energy01)) {
      this._audioEnergy = Math.max(0, Math.min(1, energy01));
      this._hasAudioEnergy = true;
    } else if (!this.talking) {
      this._audioEnergy = 0;
      this._hasAudioEnergy = false;
    } else {
      this._hasAudioEnergy = false;
    }
    return this;
  }

  place(m) {
    if (this._chair) {
      this._chair.userData.taken = null;
      this._chair = null;
    }
    this._seatCache = null;
    this._sitT = null;
    this._rise = null;
    this.headYaw = 0;
    this.root.position.set(m.x, m.y || 0, m.z);
    this.root.rotation.y = (m.facing ?? 0) * D2R;
    this.path = null;
    this.targetYaw = null;
  }

  face(deg) { this._turn(deg * D2R); }
  faceToward(p) { this._turn(Math.atan2(p.x - this.root.position.x, p.z - this.root.position.z)); }

  _onFixedSeat() {
    if (!(this.pose || '').startsWith('sit')) return false;
    const R = this.root.position;
    const inScene = (o) => {
      let cur = o;
      while (cur) { if (cur.isScene) return true; cur = cur.parent; }
      return false;
    };
    return !SWIVELS.some((c) => inScene(c) && (c.userData.taken === this || !c.userData.taken) && Math.hypot(c.getWorldPosition(new THREE.Vector3()).x - R.x, c.getWorldPosition(new THREE.Vector3()).z - R.z) < 0.5);
  }

  _turn(yaw) {
    if (this._onFixedSeat()) {
      const d = Math.atan2(Math.sin(yaw - this.root.rotation.y), Math.cos(yaw - this.root.rotation.y));
      this.headYaw = Math.max(-0.75, Math.min(0.75, d));
      this.targetYaw = null;
      return;
    }
    this.headYaw = 0;
    this.targetYaw = yaw;
  }

  walk(points, speed = 1.15) {
    const pts = [{ x: this.root.position.x, z: this.root.position.z }, ...points];
    this._sitT = null;
    if ((this.pose || '').startsWith('sit') || this._justStood || (this.cur.hipY ?? this.legLen) < this.legLen - 0.05) {
      const p = this.root.position;
      const f = points[0];
      const yaw = this._chair && f ? Math.atan2(f.x - p.x, f.z - p.z) : this.root.rotation.y;
      const rise = 0.34;
      pts.splice(1, 0, { x: p.x + Math.sin(yaw) * rise, z: p.z + Math.cos(yaw) * rise });
      this._rise = { d: rise, hip0: this.cur.hipY ?? 0.46 };
      this.setPose('none');
    }
    let len = 0;
    const seg = [];
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      seg.push(d);
      len += d;
    }
    this.path = { pts, seg, len, t: 0, speed, endFacing: points[points.length - 1].facing };
    return len / speed;
  }

  static samplePath(path, dist) {
    let d = Math.min(dist, path.len);
    for (let i = 0; i < path.seg.length; i++) {
      if (d <= path.seg[i] || i === path.seg.length - 1) {
        const a = path.pts[i];
        const b = path.pts[i + 1];
        const k = path.seg[i] > 0 ? Math.min(1, d / path.seg[i]) : 1;
        return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
      }
      d -= path.seg[i];
    }
    const e = path.pts[path.pts.length - 1];
    return { x: e.x, z: e.z, yaw: 0 };
  }

  finishWalk() {
    if (!this.path) return;
    const e = this.path.pts[this.path.pts.length - 1];
    this.root.position.x = e.x;
    this.root.position.z = e.z;
    if (this.path.endFacing !== undefined) {
      this.root.rotation.y = this.path.endFacing * D2R;
      this.targetYaw = null;
    }
    const sb = this.path.sitBack;
    this.path = null;
    if (sb) {
      const R = this.root.position;
      const ox = R.x;
      const oz = R.z;
      R.x = sb.x;
      R.z = sb.z;
      this._seatCache = null;
      const hip = this._seatHip(true) ?? 0.46;
      R.x = ox;
      R.z = oz;
      this._seatCache = null;
      this.pose = sb.pose;
      this.poseT = 0;
      this._sitT = { x0: e.x, z0: e.z, x1: sb.x, z1: sb.z, t: 0, dur: 0.6, hip: hip + 0.05 };
    }
  }

  setPose(p) {
    const next = p || 'none';
    if (this.path && String(next).startsWith('sit')) {
      const P = this.path;
      if (!P.sitBack) {
        const last = P.pts[P.pts.length - 1];
        const prev = P.pts[P.pts.length - 2];
        const yaw = P.endFacing !== undefined ? P.endFacing * D2R : Math.atan2(last.x - prev.x, last.z - prev.z);
        const fx = last.x + Math.sin(yaw) * 0.3;
        const fz = last.z + Math.cos(yaw) * 0.3;
        P.sitBack = { x: last.x, z: last.z, pose: next };
        P.pts[P.pts.length - 1] = { x: fx, z: fz };
        P.len -= P.seg[P.seg.length - 1];
        P.seg[P.seg.length - 1] = Math.hypot(fx - prev.x, fz - prev.z);
        P.len += P.seg[P.seg.length - 1];
        if (P.endFacing === undefined) P.endFacing = yaw / D2R;
      } else {
        P.sitBack.pose = next;
      }
      return;
    }
    if (next !== this.pose) {
      if ((this.pose || '').startsWith('sit') && !String(next).startsWith('sit')) this._justStood = true;
      this.pose = next;
      this.poseT = 0;
    }
  }

  setExpr(e) {
    this.exprLock = e || null;
    this._applyExpr();
  }

  _curExpr() {
    if (this.exprLock) return this.exprLock;
    const arms = (this.pose || 'none').replace(/^sit_?/, '');
    return POSE_EXPR[arms] || this.L.defaultExpr || 'neutral';
  }

  _applyExpr() {
    const name = this._curExpr();
    const E = EXPR[name] || EXPR.neutral;
    this.expr = name;
    for (const br of this.brows) {
      const b = br.userData.base;
      const tilt = E.bt == null ? b.tilt : E.bt;
      br.position.y = b.y + E.by + (E.browL && b.sx > 0 ? E.browL : 0);
      br.rotation.z = b.sx * tilt;
    }
    for (const [k, m] of Object.entries(this.mouths)) m.visible = k === E.mouth;
    this.mouth = this.mouths[E.mouth];
    this._eyeMode = E.eye;
    this.happyEyes.forEach((h) => { h.visible = E.eye === 'happy'; });
    this.eyes.forEach((e, i) => {
      e.visible = E.eye !== 'happy';
      e.position.x = (i ? 1 : -1) * this.faceGeom.eyeX + (E.eye === 'side' ? 0.012 : 0);
    });
  }

  headWorld(out = new THREE.Vector3()) {
    this.root.updateMatrixWorld(true);
    return this.head.getWorldPosition(out);
  }

  // Raycast downward across 3 points to measure true seat surface height (anti-sink & anti-float)
  _seatHip(probe) {
    if (this.path && !probe) return null;
    if (this._sitT && !probe) return this._sitT.hip;
    const R = this.root;
    const p = R.position;
    const c = this._seatCache;
    if (!probe && c && Math.abs(c.x - p.x) < 0.02 && Math.abs(c.z - p.z) < 0.02 && Math.abs(c.y - p.y) < 0.02 && c.chair === this._chair) {
      return c.hip;
    }
    let scene = R;
    while (scene.parent) scene = scene.parent;
    const rc = Puppet._rc || (Puppet._rc = Object.assign(new THREE.Raycaster(), { camera: new THREE.PerspectiveCamera() }));
    let top = null;
    for (const [ox, oz] of [[0, 0], [0.05, 0], [-0.05, 0]]) {
      const yaw = R.rotation.y;
      const wx = p.x + ox * Math.cos(yaw) + oz * Math.sin(yaw);
      const wz = p.z - ox * Math.sin(yaw) + oz * Math.cos(yaw);
      rc.set(new THREE.Vector3(wx, p.y + 0.9, wz), new THREE.Vector3(0, -1, 0));
      rc.far = 1.0;
      for (const h of rc.intersectObject(scene, true)) {
        let o = h.object;
        let mine = false;
        while (o) {
          if (o.userData?.puppet) { mine = true; break; }
          o = o.parent;
        }
        if (mine || !h.object.visible || !h.face) continue;
        const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
        if (Math.abs(n.y) < 0.5 || h.point.y > p.y + 0.75) continue;
        if (top === null || h.point.y > top) top = h.point.y;
        break;
      }
    }
    const S = this.model.scale.y;
    const hip = top === null ? 0.46 : Math.min(0.95, Math.max(0.2, (top - p.y) / S + 0.126));
    this._seatCache = { x: p.x, y: p.y, z: p.z, hip, chair: this._chair };
    this._seatTop = top === null ? null : top - p.y;
    return hip;
  }

  _swivel() {
    const inScene = (o) => {
      let cur = o;
      while (cur) { if (cur.isScene) return true; cur = cur.parent; }
      return false;
    };
    // Release chair cleanly if the previous set was disposed
    if (this._chair && !inScene(this._chair)) {
      this._chair.userData.taken = null;
      this._chair = null;
      this._seatCache = null;
    }
    const sitting = (this.pose || '').startsWith('sit');
    if (!sitting && this._rise && (this._rise.k ?? 0) < 1 && this._chair) {
      this._chair.rotation.y = this.root.rotation.y + this._chairOff.yaw;
      return;
    }
    if (!sitting) {
      if (this._chair) {
        this._chair.userData.taken = null;
        this._chair = null;
      }
      return;
    }
    if (this._sitT) {
      const R0 = this.root;
      for (const c of SWIVELS) {
        if (!inScene(c) || c.userData.yawOff == null || (c.userData.taken && c.userData.taken !== this)) continue;
        const w = c.getWorldPosition(new THREE.Vector3());
        if (Math.hypot(w.x - R0.position.x, w.z - R0.position.z) > 0.7) continue;
        const want = (this.targetYaw ?? R0.rotation.y) + c.userData.yawOff;
        const d = Math.atan2(Math.sin(want - c.rotation.y), Math.cos(want - c.rotation.y));
        c.rotation.y += d * Math.min(1, (this._dtLast || 0.016) * 8);
      }
      return;
    }
    const R = this.root;
    if (!this._chair) {
      let best = null;
      let bd = 0.45;
      for (const c of SWIVELS) {
        if (c.userData.taken || !inScene(c)) continue;
        const w = c.getWorldPosition(new THREE.Vector3());
        const d = Math.hypot(w.x - R.position.x, w.z - R.position.z);
        if (d < bd) { bd = d; best = c; }
      }
      if (!best) return;
      best.userData.taken = this;
      this._chair = best;
      const w = best.getWorldPosition(new THREE.Vector3());
      const dx = w.x - R.position.x;
      const dz = w.z - R.position.z;
      const a = -R.rotation.y;
      const yaw0 = best.userData.yawOff ?? (best.userData.yawOff = best.rotation.y - R.rotation.y);
      this._chairOff = best.userData.off0
        ? { ...best.userData.off0 }
        : { x: dx * Math.cos(a) + dz * Math.sin(a), z: -dx * Math.sin(a) + dz * Math.cos(a), yaw: yaw0 };
      this._chairOff.z = Math.max(-0.17, Math.min(this._chairOff.z, -0.13));
      best.userData.off0 ||= { ...this._chairOff };
    }
    const c = this._chair;
    const o = this._chairOff;
    const a = R.rotation.y;
    if (c.parent) {
      const wp = new THREE.Vector3(
        R.position.x + o.x * Math.cos(a) + o.z * Math.sin(a),
        c.getWorldPosition(new THREE.Vector3()).y,
        R.position.z - o.x * Math.sin(a) + o.z * Math.cos(a)
      );
      c.parent.worldToLocal(wp);
      c.position.x = wp.x;
      c.position.z = wp.z;
    }
    c.rotation.y = a + o.yaw;
  }

  update(dt) {
    this._dtLast = dt;
    if (dt > 0) this._justStood = false;
    if (this.path) {
      const P = this.path;
      P.t += dt;
      const d = P.t * P.speed;
      if (d >= P.len) this.finishWalk();
      else {
        const s = Puppet.samplePath(P, d);
        this.root.position.x = s.x;
        this.root.position.z = s.z;
        this.targetYaw = s.yaw;
      }
    }
    if (this._sitT && !this.path) {
      const S = this._sitT;
      S.t += dt;
      const k = Math.min(1, S.t / S.dur);
      const e = k * k * (3 - 2 * k);
      this.root.position.x = S.x0 + (S.x1 - S.x0) * e;
      this.root.position.z = S.z0 + (S.z1 - S.z0) * e;
      if (k >= 1) this._sitT = null;
    }
    if (this.targetYaw != null) {
      const cur = this.root.rotation.y;
      const diff = Math.atan2(Math.sin(this.targetYaw - cur), Math.cos(this.targetYaw - cur));
      const step = Math.min(Math.abs(diff), dt * 6);
      this.root.rotation.y = cur + Math.sign(diff) * step;
      if (Math.abs(diff) < 0.01) {
        this.root.rotation.y = this.targetYaw;
        this.targetYaw = null;
      }
    }
    this._swivel();
    this.poseT += dt;
    this.walking = lerp(this.walking, this.path ? 1 : 0, Math.min(1, dt * 8));
    if (this.path) this.walkPhase += dt * this.path.speed * 5.2;
    this._animate(dt);
  }

  // Iterative self-clipping solver (keeps hands/forearms clear of torso & crossbody bag)
  _armGuard(C) {
    const fem = !!this.L?.fem;
    const T = this.torso;
    const v = _gv;
    this.root.updateMatrixWorld(true);
    for (const side of ['l', 'r']) {
      const A = this.arms[side];
      const out = side === 'l' ? 1 : -1;
      for (let it = 0; it < 14; it++) {
        let hit = 0;
        for (const f of [1, 0.5]) {
          A.hand.getWorldPosition(v);
          if (f < 1) {
            A.el.getWorldPosition(_gw);
            v.lerp(_gw, 1 - f);
          }
          const w = v.clone();
          T.worldToLocal(v);
          if (v.y > -0.07 && v.y < 0.47) {
            const r = torsoR(Math.atan2(v.x, v.z), Math.min(0.46, Math.max(-0.06, v.y)), fem) + (f === 1 ? 0.05 : 0.045);
            if (Math.hypot(v.x, v.z) < r) hit = 1;
          }
          if (!hit && this._bag && f === 1) {
            this._bag.worldToLocal(w);
            if (Math.abs(w.x) < 0.15 && Math.abs(w.y) < 0.12 && Math.abs(w.z) < 0.085) hit = 2;
          }
          if (hit) break;
        }
        if (!hit) break;
        C[side + 'sx'] -= 0.06;
        if (hit === 2) C[side + 'sz'] += 0.05 * out;
        A.sh.rotation.set(C[side + 'sx'], 0, C[side + 'sz']);
        A.sh.updateMatrixWorld(true);
      }
    }
  }

  _animate(dt) {
    const p = this.pose || 'none';
    const sitting = p.startsWith('sit');
    const arms = sitting ? (p.replace(/^sit_?/, '') || 'rest') : p;
    const P = POSES[arms] || {};
    const t = this.poseT;
    const osc = Math.sin(t * 5.2 + this.seed * 3);
    const slow = Math.sin(t * 1.7 + this.seed);
    const w = this.walking;
    const ph = this.walkPhase;
    const swing = Math.sin(ph) * 0.55 * w;

    const tgt = {
      lsx: (P.lsx ?? swing * -0.8),
      lsz: P.lsz ?? 0.14,
      lex: P.lex ?? -0.15 - 0.25 * w,
      rsx: (P.rsx ?? swing * 0.8),
      rsz: P.rsz ?? -0.14,
      rex: P.rex ?? -0.15 - 0.25 * w,
      hx: P.hx ?? 0,
      hz: P.hz ?? 0,
      hy: sitting ? (this.headYaw || 0) : 0,
      ltx: -swing,
      rtx: swing,
      lkx: Math.max(0, -Math.sin(ph)) * 0.7 * w,
      rkx: Math.max(0, Math.sin(ph)) * 0.7 * w,
      hipY: this.legLen + Math.abs(Math.cos(ph)) * 0.025 * w,
      tx: 0.05 * w,
    };

    // Resting seated hands over lap so arms don't clip chair armrests
    if (sitting) {
      if (P.lsx === undefined) { tgt.lsx = -0.55; tgt.lex = P.lex ?? -0.5; tgt.lsz = P.lsz ?? 0.05; }
      if (P.rsx === undefined) { tgt.rsx = -0.55; tgt.rex = P.rex ?? -0.5; tgt.rsz = P.rsz ?? -0.05; }
    }

    // Gently lift right forearm when holding a prop in neutral/idle pose so it's readable and clear
    if (this.currentProp && P.rsx === undefined && !w) {
      tgt.rsx = sitting ? -0.62 : -0.45;
      tgt.rex = -1.05;
      tgt.rsz = -0.10;
      if (this.currentProp === 'pompom' && P.lsx === undefined) {
        tgt.lsx = sitting ? -0.62 : -0.45;
        tgt.lex = -1.05;
        tgt.lsz = 0.10;
      }
    }

    if (P._talk) {
      tgt.rsx += 0.18 * slow;
      tgt.rex += 0.25 * osc;
      if (slow < -0.3) { tgt.lsx = -0.45; tgt.lex = -1.0 + 0.2 * osc; }
      tgt.hz = 0.05 * slow;
    }
    if (P._shrug) tgt.hx = -0.05;
    if (P._cheer) { tgt.lsx += 0.15 * osc; tgt.rsx -= 0.15 * osc; }
    if (P._type) { tgt.lex += 0.08 * osc; tgt.rex -= 0.08 * osc; }
    if (P._shake) tgt.hy = 0.32 * Math.sin(t * 7);
    if (P._nod) tgt.hx = 0.22 * Math.max(0, Math.sin(t * 6));
    if (arms === 'point' || arms === 'pointup' || arms === 'raise') tgt.rsx += 0.04 * osc;

    // Seated cloth & bag swaps
    if (this._bag) {
      this._bag.position.y = sitting ? 0.03 : -0.04;
      this._bag.position.z = sitting ? 0.17 : 0.13;
      this._bag.rotation.x = sitting ? -0.5 : 0;
    }
    {
      const seatedCloth = sitting || !!(this._rise && (this._rise.k ?? 0) < 0.75);
      for (const k of ['_skirt', '_robe']) {
        if (this[k]) {
          this[k].stand.visible = !seatedCloth;
          this[k].sit.visible = seatedCloth;
        }
      }
    }
    if (this._apron) {
      const A = this._apron;
      A.skirt.visible = !sitting;
      A.lap.visible = sitting;
      A.bib.scale.y = sitting ? 0.72 : 1;
      A.bib.position.y = sitting ? 0.17 : 0.1;
    }

    // Rise-from-seat forward transition
    if (this._rise) {
      const dd = this.path ? this.path.t * this.path.speed : 1e9;
      const g = Math.min(1, dd / (this._rise.d + 0.6));
      tgt.ltx *= g;
      tgt.rtx *= g;
      tgt.lkx *= g;
      tgt.rkx *= g;
      const k = Math.min(1, dd / this._rise.d);
      const e = k * k * (3 - 2 * k);
      this._rise.k = k;
      tgt.ltx = tgt.ltx * e - 1.45 * (1 - e);
      tgt.rtx = tgt.rtx * e - 1.45 * (1 - e);
      tgt.lkx = tgt.lkx * e + 1.45 * (1 - e);
      tgt.rkx = tgt.rkx * e + 1.45 * (1 - e);
      tgt.hipY = this._rise.hip0 + (tgt.hipY - this._rise.hip0) * e;
      if (g >= 1) this._rise = null;
    }

    // Adaptive seated leg IK
    if (sitting) {
      const hip = this._seatHip() ?? 0.46;
      const reach = 0.425;
      let th = 1.45;
      let kn = 1.45;
      if (hip < 0.45) kn = 1.45 - Math.acos(Math.max(0, Math.min(1, (hip - 0.035) / reach)));
      else if (hip > 0.52) {
        const psi = Math.min(0.5, Math.asin(Math.min(1, (hip - 0.5) / 0.29)));
        th = 1.45 - psi;
        kn = 1.45 - psi;
      }
      tgt.ltx = -th;
      tgt.rtx = -th;
      tgt.lkx = kn;
      tgt.rkx = kn;
      tgt.hipY = hip;
      tgt.tx = 0;
    }

    // Subtle idle breathing
    tgt.tx += 0.015 * Math.sin(performance.now() / 900 + this.seed);
    const k = Math.min(1, dt * 10) || 1;
    const C = this.cur;
    for (const key in tgt) {
      C[key] = C[key] === undefined
        ? tgt[key]
        : lerp(C[key], tgt[key], key.startsWith('h') && key !== 'hipY' ? k * 0.8 : k);
    }

    const A = this.arms;
    const Lg = this.legs;
    A.l.sh.rotation.set(C.lsx, 0, C.lsz);
    A.l.el.rotation.set(C.lex, 0, 0);
    A.r.sh.rotation.set(C.rsx, 0, C.rsz);
    A.r.el.rotation.set(C.rex, 0, 0);
    this._armGuard(C);
    Lg.l.th.rotation.x = C.ltx;
    Lg.l.kn.rotation.x = C.lkx;
    Lg.r.th.rotation.x = C.rtx;
    Lg.r.kn.rotation.x = C.rkx;
    this.hips.position.y = C.hipY;
    this.torso.rotation.x = C.tx;
    // Per-frame explicit head-rotation reset (never accumulates)
    this.head.rotation.set(C.hx, C.hy, C.hz);

    // Facial expressions & audio-reactive lip-flap
    if (this._curExpr() !== this.expr) this._applyExpr();
    let targetLip = 0;
    if (this.talking) {
      targetLip = this._hasAudioEnergy
        ? this._audioEnergy
        : Math.max(0, 0.45 + 0.35 * Math.sin(t * 15 + this.seed) + 0.25 * Math.sin(t * 23 + this.seed * 1.7));
    }
    this._lipCur = lerp(this._lipCur, targetLip, Math.min(1, (dt || 0.016) * 22));
    const open = this._lipCur > 0.12;
    this.mouthOpen.visible = open;
    this.mouth.visible = !open;
    if (open) {
      this.mouthOpen.scale.set(0.85 + this._lipCur * 0.32, 0.24 + this._lipCur * 0.82, 0.45);
    }

    // Periodic natural eye blink
    this.blinkT -= dt;
    const blink = this.blinkT < 0.12 && this.blinkT > 0;
    if (this.blinkT <= 0) this.blinkT = 2.5 + Math.random() * 3;
    const ey = { normal: 1.16, wide: 1.45, half: 0.62, side: 1.12, happy: 1.16 }[this._eyeMode] ?? 1.16;
    const es = this._eyeMode === 'wide' ? 1.12 : 0.88;
    for (const e of this.eyes) {
      e.scale.y = blink ? 0.15 : ey;
      e.scale.x = es;
    }
    if (this.halo) this.halo.position.y = 0.205 + 0.11 + Math.sin(performance.now() / 500) * 0.012;
  }
}
