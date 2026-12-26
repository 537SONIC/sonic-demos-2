// CM108G Complete Management Series — All 9 Canonical 3D Sets
// Exports: SET_IDS, buildSet(stage, setId, opts)
// Anti-clipping physics: open-underside desks, exact 0.43-0.46m seat heights,
// zScale 0.78-0.84 on deep seats, >=0.55m desk clearance, >=0.20m backrest clearance,
// strict camBounds inset 0.45m inside walls, and 6-mood lighting (face-safe >= 85 luma).

import { THREE, toon, addOutline, addInkEdges } from './core.js';
import { SetBuilder, FACE } from './sets.js';
import { preloadKit, kit } from './kit.js';
import {
  woodPlankTexture,
  courtWoodTexture,
  carpetTexture,
  indoorTileTexture,
  plasterWallTexture,
  stoneTileTexture,
} from './textures.js';
import { cityBackdrop, createBoard, textPanel } from './props.js';
import { addAtmosphericMotes } from './vfx.js';

export const SET_IDS = [
  'judyOffice',
  'minaOffice',
  'accountingOffice',
  'liaisonOffice',
  'meetingRoom',
  'volleyballArena',
  'loungeHotel',
  'restaurant',
  'yzuClassroom',
];

// ── 6 Lighting Mood Presets (all maintain warm readable facial luminance) ──
const MOOD_PRESETS = {
  morning: {
    sky: 0xfff5e4,
    ground: 0x9b8672,
    hemi: 1.78,
    sun: 2.35,
    sunColor: 0xfff0d4,
    sunPos: [12, 20, 11],
    bg: 0xcbe5f8,
    key: 1.05,
    keyColor: 0xfff6e8,
    shadowTint: 0xc8daf2,
    grade: { exp: 1.08, lift: 0.018, sat: 1.12, warm: 0.14, vig: 0.04 },
    winGlow: 0xfff4da,
    winInt: 0.34,
    lampMult: 0.78,
  },
  day: {
    sky: 0xeaf4ff,
    ground: 0x8f7d6a,
    hemi: 1.85,
    sun: 2.45,
    sunColor: 0xfff9ee,
    sunPos: [14, 24, 10],
    bg: 0xc2def4,
    key: 1.08,
    keyColor: 0xfff8f0,
    shadowTint: 0xcadbf5,
    grade: { exp: 1.08, lift: 0.016, sat: 1.13, warm: 0.08, vig: 0.04 },
    winGlow: 0xeef7ff,
    winInt: 0.30,
    lampMult: 0.72,
  },
  dusk: {
    sky: 0xffd5b0,
    ground: 0x7a5c54,
    hemi: 1.68,
    sun: 1.95,
    sunColor: 0xffc088,
    sunPos: [-16, 12, 8],
    bg: 0x8f6f8e,
    key: 1.18,
    keyColor: 0xffebd4,
    shadowTint: 0xc8b2d8,
    grade: { exp: 1.12, lift: 0.024, sat: 1.16, warm: 0.24, vig: 0.05 },
    winGlow: 0xffb878,
    winInt: 0.42,
    lampMult: 1.05,
  },
  night: {
    sky: 0xa8bee4,
    ground: 0x6b6068,
    hemi: 1.72,
    sun: 1.55,
    sunColor: 0xe2ecff,
    sunPos: [8, 18, 10],
    bg: 0x26355a,
    key: 1.45,
    keyColor: 0xfff2dc,
    shadowTint: 0xa6b8e2,
    grade: { exp: 1.18, lift: 0.036, sat: 1.14, warm: 0.14, vig: 0.05 },
    winGlow: 0x6486be,
    winInt: 0.26,
    lampMult: 1.38,
  },
  arena: {
    sky: 0xeef5ff,
    ground: 0x9c8266,
    hemi: 1.92,
    sun: 2.60,
    sunColor: 0xfff7e6,
    sunPos: [6, 26, 10],
    bg: 0x243456,
    key: 1.20,
    keyColor: 0xfff8ee,
    shadowTint: 0xb9cce8,
    grade: { exp: 1.10, lift: 0.020, sat: 1.18, warm: 0.06, vig: 0.05 },
    winGlow: 0xd8ecff,
    winInt: 0.28,
    lampMult: 1.18,
  },
  warmDinner: {
    sky: 0xffd6ac,
    ground: 0x7c5a48,
    hemi: 1.72,
    sun: 1.65,
    sunColor: 0xffd59e,
    sunPos: [6, 15, 10],
    bg: 0x242d4a,
    key: 1.42,
    keyColor: 0xffecd0,
    shadowTint: 0xc2aac8,
    grade: { exp: 1.17, lift: 0.034, sat: 1.17, warm: 0.26, vig: 0.05 },
    winGlow: 0x5c78ad,
    winInt: 0.26,
    lampMult: 1.38,
  },
};

// ── Shared Safe Placement & Anti-Clipping Helpers ──────────────────────────

// Wraps kit() and flags cloned GLB geometries as shared so stage.clearSet()
// never disposes cached BufferGeometries when returning to a previous set.
function placeKit(set, name, pos, opts = {}) {
  const holder = kit(set, name, pos, opts);
  holder.traverse((o) => {
    if (o.geometry) {
      o.userData.shared = true;
      o.geometry.userData.shared = true;
    }
  });
  holder.updateMatrixWorld(true);
  return holder;
}

// Exact measured Kenney seat dimensions so seat surface sits at y = 0.43-0.45m
// and zScale keeps deep cushions clear of chibi thighs.
const SEAT_SPECS = {
  'furniture-kit/chairDesk': { size: [0.56, 1.16, 0.52], stretch: true, zScale: 0.80, backOff: 0.145 },
  'furniture-kit/chairModernCushion': { size: [0.54, 0.86, 0.50], stretch: true, zScale: 0.78, backOff: 0.15 },
  'furniture-kit/chairModernFrameCushion': { size: [0.54, 0.86, 0.50], stretch: true, zScale: 0.78, backOff: 0.14 },
  'furniture-kit/chairCushion': { size: [0.54, 0.86, 0.50], stretch: true, zScale: 0.78, backOff: 0.14 },
  'furniture-kit/chairRounded': { size: [0.54, 0.90, 0.50], stretch: true, zScale: 0.78, backOff: 0.14 },
  'furniture-kit/loungeChair': { size: [0.82, 0.88, 0.76], stretch: true, zScale: 0.78, backOff: 0.13 },
};

function placeSeat(set, markName, kitName, [mx, my, mz], facingDeg, opts = {}) {
  const spec = SEAT_SPECS[kitName] || SEAT_SPECS['furniture-kit/chairModernCushion'];
  const rad = THREE.MathUtils.degToRad(facingDeg);
  const backOff = opts.backOff ?? spec.backOff;
  const cx = mx - Math.sin(rad) * backOff;
  const cz = mz - Math.cos(rad) * backOff;

  const chair = placeKit(set, kitName, [cx, my, cz], {
    size: opts.size || spec.size,
    stretch: opts.stretch ?? spec.stretch,
    zScale: opts.zScale ?? spec.zScale,
    rot: facingDeg,
    tint: opts.tint,
    swivel: !!opts.swivel,
    collide: false,
    occlude: false,
    outline: opts.outline !== false,
    ink: 0.007,
    name: `seat_${markName}`,
  });

  // Register seat collider cleanly (qa.js skips kind==='seat' for actor-collider)
  set.colliderBox(
    [cx - 0.25, my, cz - 0.25],
    [cx + 0.25, my + 0.46, cz + 0.25],
    'seat',
    `seat_${markName}`
  );
  set.mark(markName, mx, mz, facingDeg, my, { seated: true, seatObj: chair });
  return chair;
}

// Open-underside desk or table: thin top slab at y = h-0.05..h (clear knee space!),
// 4 corner legs (non-colliding), optional modesty panel well back from knees, and 1 clean colliderBox.
function buildOpenTable(set, {
  x = 0,
  z = 0,
  w = 1.9,
  d = 0.88,
  h = 0.76,
  topThick = 0.05,
  rot = 0,
  woodHex = '#b88352',
  topColor = 0xffffff,
  legColor = 0x3b404c,
  clothColor = null,
  name = 'desk',
  texRepeat = [2, 1],
} = {}) {
  const grp = new THREE.Group();
  grp.name = name;
  grp.position.set(x, 0, z);
  grp.rotation.y = THREE.MathUtils.degToRad(rot);
  set.root.add(grp);

  const topMat = clothColor != null
    ? toon(clothColor, { paint: true })
    : toon(topColor, { map: woodPlankTexture(texRepeat[0], texRepeat[1], woodHex), paint: true });

  // Top slab
  set.box(w, topThick, d, topColor, [0, h - topThick, 0], {
    parent: grp,
    mat: topMat,
    bevel: 0.014,
    bevelSeg: 1,
    ink: 0.006,
    collide: false,
    occlude: false,
    name: `${name}_top`,
  });

  // Optional draped tablecloth trim around top edge (kept thin & high >= 0.63m so knees clear!)
  if (clothColor != null) {
    set.box(w + 0.04, 0.11, d + 0.04, clothColor, [0, h - 0.11, 0], {
      parent: grp,
      bevel: 0.015,
      bevelSeg: 1,
      ink: 0.005,
      collide: false,
      occlude: false,
      name: `${name}_drape`,
    });
  }

  // Slender corner legs positioned near outer corners (zero knee interference)
  const lx = Math.max(0.15, w / 2 - 0.09);
  const lz = Math.max(0.12, d / 2 - 0.09);
  for (const sx of [-lx, lx]) {
    for (const sz of [-lz, lz]) {
      set.box(0.055, h - topThick, 0.055, legColor, [sx, 0, sz], {
        parent: grp,
        collide: false,
        occlude: false,
        outline: false,
        name: `${name}_leg`,
      });
    }
  }

  // Under-frame perimeter rail just below top (y = h - topThick - 0.035)
  set.box(w - 0.14, 0.035, 0.04, legColor, [0, h - topThick - 0.035, -lz], {
    parent: grp, collide: false, occlude: false, outline: false,
  });
  set.box(w - 0.14, 0.035, 0.04, legColor, [0, h - topThick - 0.035, lz], {
    parent: grp, collide: false, occlude: false, outline: false,
  });

  // Rotated bounding collider box for the tabletop footprint
  const rad = THREE.MathUtils.degToRad(rot);
  const c = Math.abs(Math.cos(rad));
  const s = Math.abs(Math.sin(rad));
  const hw = (w * c + d * s) / 2;
  const hd = (w * s + d * c) / 2;
  set.colliderBox([x - hw, 0, z - hd], [x + hw, h, z + hd], 'solid', name);
  return grp;
}

// Procedural storytelling hero props (crisp cel-shaded, zero bloat)
function buildSuitcase(set, pos, rot = 0, color = 0x2d4868, scale = 1) {
  const g = new THREE.Group();
  g.name = 'prop_suitcase';
  g.position.set(...pos);
  g.rotation.y = THREE.MathUtils.degToRad(rot);
  g.scale.setScalar(scale);
  set.root.add(g);
  set.box(0.46, 0.62, 0.24, color, [0, 0.04, 0], { parent: g, bevel: 0.03, bevelSeg: 2, ink: 0.006, collide: false, occlude: false });
  // Ribbed stripes & handle
  for (const ry of [0.22, 0.36, 0.50]) {
    set.box(0.47, 0.025, 0.25, 0x1e2c40, [0, ry, 0], { parent: g, collide: false, occlude: false, outline: false });
  }
  set.box(0.18, 0.24, 0.03, 0x3a404a, [0, 0.64, -0.06], { parent: g, collide: false, occlude: false, outline: false });
  set.box(0.20, 0.04, 0.05, 0x22262e, [0, 0.86, -0.06], { parent: g, collide: false, occlude: false, outline: false });
  for (const wx of [-0.16, 0.16]) {
    set.cyl(0.035, 0.035, 0.04, 0x22252b, [wx, 0, 0], { parent: g, collide: false, occlude: false, outline: false });
  }
  set.colliderBox([pos[0] - 0.26 * scale, pos[1], pos[2] - 0.22 * scale], [pos[0] + 0.26 * scale, pos[1] + 0.88 * scale, pos[2] + 0.22 * scale], 'solid', 'suitcase');
  return g;
}

function buildRingLight(set, pos, rot = 0) {
  const g = new THREE.Group();
  g.name = 'prop_ringlight';
  g.position.set(...pos);
  g.rotation.y = THREE.MathUtils.degToRad(rot);
  set.root.add(g);
  // Tripod legs
  const legMat = toon(0x282d36);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.72, 8), legMat);
    leg.position.set(Math.sin(a) * 0.20, 0.30, Math.cos(a) * 0.20);
    leg.rotation.set(-Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
    leg.castShadow = true;
    g.add(leg);
  }
  set.cyl(0.020, 0.024, 1.48, 0x282d36, [0, 0.22, 0], { parent: g, collide: false, occlude: false, outline: false });
  // Glowing LED ring + phone mount
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xfff8e8, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 10, 28), ringMat);
  ring.position.set(0, 1.88, 0.02);
  ring.userData.noAO = true;
  g.add(ring);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 10, 28), toon(0x2c323c));
  rim.position.set(0, 1.88, -0.008);
  g.add(rim);
  set.box(0.07, 0.13, 0.02, 0x1c222e, [0, 1.82, 0.02], { parent: g, collide: false, occlude: false, outline: false });
  set.colliderBox([pos[0] - 0.34, 0, pos[2] - 0.34], [pos[0] + 0.34, 2.15, pos[2] + 0.34], 'solid', 'ringlight');
  return g;
}

function buildStandingMirror(set, pos, rot = 90, w = 0.88, h = 1.98, vanityBulbs = false) {
  const g = new THREE.Group();
  g.name = 'prop_mirror';
  g.position.set(...pos);
  g.rotation.y = THREE.MathUtils.degToRad(rot);
  set.root.add(g);
  // Frame
  set.box(w + 0.10, h + 0.10, 0.07, 0x6f5038, [0, 0.02, 0], { parent: g, bevel: 0.015, bevelSeg: 1, ink: 0.006, collide: false, occlude: false });
  // Glossy reflective glass surface with subtle diagonal highlight sheen
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 256, 512);
  grad.addColorStop(0, '#dceaf6');
  grad.addColorStop(0.45, '#c5dceb');
  grad.addColorStop(1, '#9ab8ce');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(86, 0); ctx.lineTo(0, 220); ctx.lineTo(0, 140); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(145, 0); ctx.lineTo(175, 0); ctx.lineTo(0, 390); ctx.lineTo(0, 345); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 244, 500);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
  glass.position.set(0, 0.07 + h / 2, 0.042);
  glass.userData.noAO = true;
  g.add(glass);

  if (vanityBulbs) {
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false });
    for (let i = 0; i < 5; i++) {
      const bx = -w * 0.42 + (i / 4) * w * 0.84;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), bulbMat);
      b.position.set(bx, 0.07 + h + 0.02, 0.055);
      b.userData.noAO = true;
      g.add(b);
    }
  }
  return { group: g, tex };
}

function buildOfficeSafe(set, pos, rot = 0) {
  const g = new THREE.Group();
  g.name = 'prop_safe';
  g.position.set(...pos);
  g.rotation.y = THREE.MathUtils.degToRad(rot);
  set.root.add(g);
  set.box(0.62, 0.78, 0.56, 0x3b4452, [0, 0, 0], { parent: g, bevel: 0.025, bevelSeg: 1, ink: 0.007, collide: false, occlude: false });
  set.box(0.50, 0.64, 0.03, 0x4b5668, [0, 0.07, 0.28], { parent: g, bevel: 0.01, bevelSeg: 1, collide: false, occlude: false, outline: false });
  // Dial + handle
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 16), toon(0xd0d6de));
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0.02, 0.42, 0.31);
  g.add(dial);
  set.box(0.04, 0.18, 0.04, 0xc8a44e, [-0.14, 0.30, 0.31], { parent: g, collide: false, occlude: false, outline: false });
  set.colliderBox([pos[0] - 0.34, 0, pos[2] - 0.32], [pos[0] + 0.34, 0.82, pos[2] + 0.32], 'solid', 'safe');
  return g;
}

function buildBankerLamp(set, pos) {
  const g = new THREE.Group();
  g.position.set(...pos);
  set.root.add(g);
  set.cyl(0.055, 0.075, 0.03, 0xc9a24b, [0, 0, 0], { parent: g, collide: false, occlude: false, outline: false });
  set.cyl(0.012, 0.014, 0.28, 0xc9a24b, [0, 0.03, 0], { parent: g, collide: false, occlude: false, outline: false });
  set.box(0.22, 0.09, 0.11, 0x2a8858, [0, 0.28, 0.02], {
    parent: g,
    bevel: 0.02,
    bevelSeg: 1,
    mat: toon(0x329c64, { emissive: 0x38b870, emissiveIntensity: 0.35 }),
    collide: false,
    occlude: false,
    outline: false,
  });
  return g;
}

function buildArtPlaque(set, pos, rot, lines, opts = {}) {
  const w = opts.w || 0.95;
  const h = opts.h || 0.62;
  const g = new THREE.Group();
  g.position.set(...pos);
  g.rotation.y = THREE.MathUtils.degToRad(rot);
  set.root.add(g);
  set.box(w + 0.08, h + 0.08, 0.04, opts.frame ?? 0x463a32, [0, -h / 2 - 0.04, 0], {
    parent: g, collide: false, occlude: false, outline: false,
  });
  const tex = set.textTexture(lines, {
    w: 512,
    h: Math.round(512 * (h / w)),
    bg: opts.bg || '#fbf6ea',
    fg: opts.fg || '#263042',
    border: opts.border || '#c9a24b',
    size: opts.size || 56,
    pad: 28,
  });
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
  face.position.set(0, 0, 0.026);
  face.userData.noAO = true;
  g.add(face);
  return { group: g, tex };
}

function buildWarmLampGlow(set, pos, color = 0xffe4a8, r = 0.07) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(r, 10, 8),
    new THREE.MeshBasicMaterial({ color, toneMapped: false })
  );
  m.position.set(...pos);
  m.userData.noAO = true;
  set.root.add(m);
  return m;
}

function buildPendantLamp(set, pos, shadeColor = 0x3a4354, glowColor = 0xfff0cc) {
  const [x, y, z] = pos;
  set.cyl(0.012, 0.012, 1.35, 0x383d46, [x, y + 0.14, z], { collide: false, occlude: false, outline: false });
  set.cyl(0.08, 0.24, 0.18, shadeColor, [x, y, z], { collide: false, occlude: false, outline: false });
  buildWarmLampGlow(set, [x, y + 0.02, z], glowColor, 0.065);
}

// Standard architectural room shell with baseboards, chair rail, upper cornice,
// ceiling beams, window openings with sky/city glow, and clean doorway frame.
function buildRoomShell(set, {
  w,
  d,
  h = 5.0,
  floorMap,
  floorColor = 0xffffff,
  wallHex = '#efe8d8',
  wainscotColor = 0xdad0be,
  trimColor = 0x7c5e42,
  accentNorthColor = null,
  windowWall = null, // 'W' | 'E' | 'N' | null
  windowSpan = [-1.6, 1.6],
  windowY = [0.95, 2.75],
  doorWall = 'S',
  doorX = null,
  beams = true,
  beamColor = 0x7d6046,
  disposables = [],
} = {}) {
  const hw = w / 2;
  const hd = d / 2;
  const wallT = 0.22;

  // Floor
  set.floor(w + 0.2, d + 0.2, floorColor, [0, 0, 0], {
    name: 'room_floor',
    map: floorMap,
  });

  const wallMat = toon(0xffffff, { map: plasterWallTexture(3, 2, wallHex), paint: true });
  const northMat = accentNorthColor != null ? toon(accentNorthColor, { paint: true }) : wallMat;
  const winGlowMat = toon(0xeef6ff, { emissive: 0xd8ecff, emissiveIntensity: 0.30, transparent: true, opacity: 0.34, noPaint: true });
  winGlowMat.depthWrite = false;
  const windowGlassMats = [winGlowMat];

  // Helper to build a wall either solid or with a clean recessed window opening
  const makeWall = (side, mat) => {
    const isWin = windowWall === side;
    if (side === 'N' || side === 'S') {
      const zc = side === 'N' ? -hd - wallT / 2 : hd + wallT / 2;
      if (!isWin) {
        set.box(w + wallT * 2, h, wallT, 0xffffff, [0, 0, zc], {
          name: `wall_${side}`, mat, edges: true, edgeOpacity: 0.22,
        });
      } else {
        const [a, b] = windowSpan;
        const [y0, y1] = windowY;
        const leftW = (a + hw) + wallT;
        const rightW = (hw - b) + wallT;
        if (leftW > 0.05) set.box(leftW, h, wallT, 0xffffff, [-hw - wallT + leftW / 2, 0, zc], { name: `wall_${side}_L`, mat, edges: true, edgeOpacity: 0.22 });
        if (rightW > 0.05) set.box(rightW, h, wallT, 0xffffff, [b + rightW / 2, 0, zc], { name: `wall_${side}_R`, mat, edges: true, edgeOpacity: 0.22 });
        set.box(b - a, y0, wallT, 0xffffff, [(a + b) / 2, 0, zc], { name: `wall_${side}_sill`, mat, edges: true, edgeOpacity: 0.22 });
        set.box(b - a, h - y1, wallT, 0xffffff, [(a + b) / 2, y1, zc], { name: `wall_${side}_head`, mat, edges: true, edgeOpacity: 0.22 });
        // Window frame + mullions + glass
        const winW = b - a;
        const winH = y1 - y0;
        const wx = (a + b) / 2;
        set.box(winW + 0.08, 0.07, wallT + 0.08, trimColor, [wx, y0 - 0.03, zc], { collide: false, occlude: false, outline: false });
        set.box(winW + 0.08, 0.07, wallT + 0.06, trimColor, [wx, y1 - 0.03, zc], { collide: false, occlude: false, outline: false });
        for (const mx of [a + 0.04, wx, b - 0.04]) {
          set.box(0.06, winH, 0.09, trimColor, [mx, y0, zc], { collide: false, occlude: false, outline: false });
        }
        set.box(winW, winH, 0.03, 0xeef6ff, [wx, y0, zc], { mat: winGlowMat, collide: 'glass', occlude: false, outline: false, noShadow: true });
      }
    } else {
      const xc = side === 'W' ? -hw - wallT / 2 : hw + wallT / 2;
      if (!isWin) {
        set.box(wallT, h, d + wallT * 2, 0xffffff, [xc, 0, 0], {
          name: `wall_${side}`, mat, edges: true, edgeOpacity: 0.22,
        });
      } else {
        const [a, b] = windowSpan;
        const [y0, y1] = windowY;
        const backD = (a + hd) + wallT;
        const frontD = (hd - b) + wallT;
        if (backD > 0.05) set.box(wallT, h, backD, 0xffffff, [xc, 0, -hd - wallT + backD / 2], { name: `wall_${side}_N`, mat, edges: true, edgeOpacity: 0.22 });
        if (frontD > 0.05) set.box(wallT, h, frontD, 0xffffff, [xc, 0, b + frontD / 2], { name: `wall_${side}_S`, mat, edges: true, edgeOpacity: 0.22 });
        set.box(wallT, y0, b - a, 0xffffff, [xc, 0, (a + b) / 2], { name: `wall_${side}_sill`, mat, edges: true, edgeOpacity: 0.22 });
        set.box(wallT, h - y1, b - a, 0xffffff, [xc, y1, (a + b) / 2], { name: `wall_${side}_head`, mat, edges: true, edgeOpacity: 0.22 });
        const winD = b - a;
        const winH = y1 - y0;
        const wz = (a + b) / 2;
        set.box(wallT + 0.08, 0.07, winD + 0.08, trimColor, [xc, y0 - 0.03, wz], { collide: false, occlude: false, outline: false });
        set.box(wallT + 0.08, 0.07, winD + 0.06, trimColor, [xc, y1 - 0.03, wz], { collide: false, occlude: false, outline: false });
        for (const mz of [a + 0.04, wz, b - 0.04]) {
          set.box(0.09, winH, 0.06, trimColor, [xc, y0, mz], { collide: false, occlude: false, outline: false });
        }
        set.box(0.03, winH, winD, 0xeef6ff, [xc, y0, wz], { mat: winGlowMat, collide: 'glass', occlude: false, outline: false, noShadow: true });
      }
    }
  };

  makeWall('N', northMat);
  makeWall('S', wallMat);
  makeWall('W', wallMat);
  makeWall('E', wallMat);

  // Baseboards & wainscoting trim along interior perimeter (non-colliding, thin)
  const baseH = 0.13;
  set.box(w, baseH, 0.03, trimColor, [0, 0, -hd + 0.015], { collide: false, occlude: false, outline: false });
  set.box(w, baseH, 0.03, trimColor, [0, 0, hd - 0.015], { collide: false, occlude: false, outline: false });
  set.box(0.03, baseH, d, trimColor, [-hw + 0.015, 0, 0], { collide: false, occlude: false, outline: false });
  set.box(0.03, baseH, d, trimColor, [hw - 0.015, 0, 0], { collide: false, occlude: false, outline: false });

  // Wainscot band + chair rail on solid walls
  if (wainscotColor != null) {
    if (windowWall !== 'N') {
      set.box(w, 0.88, 0.02, wainscotColor, [0, baseH, -hd + 0.01], { collide: false, occlude: false, outline: false });
      set.box(w, 0.045, 0.04, trimColor, [0, baseH + 0.88, -hd + 0.02], { collide: false, occlude: false, outline: false });
    }
    if (windowWall !== 'S') {
      set.box(w, 0.88, 0.02, wainscotColor, [0, baseH, hd - 0.01], { collide: false, occlude: false, outline: false });
      set.box(w, 0.045, 0.04, trimColor, [0, baseH + 0.88, hd - 0.02], { collide: false, occlude: false, outline: false });
    }
    if (windowWall !== 'W') {
      set.box(0.02, 0.88, d, wainscotColor, [-hw + 0.01, baseH, 0], { collide: false, occlude: false, outline: false });
      set.box(0.04, 0.045, d, trimColor, [-hw + 0.02, baseH + 0.88, 0], { collide: false, occlude: false, outline: false });
    }
    if (windowWall !== 'E') {
      set.box(0.02, 0.88, d, wainscotColor, [hw - 0.01, baseH, 0], { collide: false, occlude: false, outline: false });
      set.box(0.04, 0.045, d, trimColor, [hw - 0.02, baseH + 0.88, 0], { collide: false, occlude: false, outline: false });
    }
  }

  // Interior door panel & brass handle on south wall
  if (doorWall === 'S') {
    const dx = doorX ?? (hw - 1.35);
    set.box(1.06, 2.22, 0.06, trimColor, [dx, 0, hd - 0.03], { collide: false, occlude: false, outline: false });
    set.box(0.92, 2.12, 0.05, 0x8f6b48, [dx, 0, hd - 0.04], { collide: false, occlude: false, outline: false });
    set.box(0.04, 0.14, 0.07, 0xd8b25a, [dx - 0.34, 0.98, hd - 0.07], { collide: false, occlude: false, outline: false });
  }

  // Architectural ceiling beams high at y = 4.75 (never blocks cameras inside camBounds)
  if (beams) {
    const step = Math.max(1.8, w / 4);
    for (let bx = -hw + step * 0.5; bx < hw - 0.3; bx += step) {
      set.box(0.16, 0.22, d - 0.1, beamColor, [bx, h - 0.25, 0], { collide: false, occlude: false, outline: false, noShadow: true });
    }
  }

  // Strict camBounds inset 0.45m inside interior walls
  const camBounds = set.setCamBounds({
    minX: +( -hw + 0.45 ).toFixed(2),
    maxX: +(  hw - 0.45 ).toFixed(2),
    minY: 0.6,
    maxY: Math.min(4.8, +(h - 0.45).toFixed(2)),
    minZ: +( -hd + 0.45 ).toFixed(2),
    maxZ: +(  hd - 0.45 ).toFixed(2),
  });

  return { camBounds, windowGlassMats, disposables };
}

// Mood controller shared by every set
function makeMoodController(stage, { defaultMood = 'day', lamps = [], windowGlassMats = [], customMood = null } = {}) {
  const baseIntensities = lamps.map((l) => l.intensity);
  const setMood = (moodName = defaultMood) => {
    const m = MOOD_PRESETS[moodName] || MOOD_PRESETS[defaultMood] || MOOD_PRESETS.day;
    stage.setLighting(m);
    for (const gm of windowGlassMats) {
      if (gm.emissive) gm.emissive.set(m.winGlow);
      gm.emissiveIntensity = m.winInt;
    }
    lamps.forEach((l, i) => {
      l.intensity = baseIntensities[i] * m.lampMult;
    });
    if (customMood) customMood(moodName, m);
  };
  return setMood;
}

// ═══════════════════════════════════════════════════════════════════════════
// SET 1: judyOffice — Judy's Office & Creator Studio (8m x 7m)
// ═══════════════════════════════════════════════════════════════════════════
const KIT_JUDY = [
  'furniture-kit/chairDesk',
  'furniture-kit/chairModernCushion',
  'furniture-kit/laptop',
  'furniture-kit/lampRoundTable',
  'furniture-kit/bookcaseOpen',
  'furniture-kit/books',
  'furniture-kit/sideTableDrawers',
  'furniture-kit/coatRackStanding',
  'furniture-kit/pottedPlant',
  'furniture-kit/plantSmall2',
  'furniture-kit/rugRectangle',
  'furniture-kit/trashcan',
  'mini-shop/clothing-rack',
  'mini-shop/mannequin',
  'food-kit/cup-coffee',
  'q/BookCaseLargeBooks',
  'q/survival__Phone',
];

async function buildJudyOffice(stage, opts = {}) {
  await preloadKit(KIT_JUDY);
  const set = new SetBuilder(stage);
  const disposables = [];
  const shell = buildRoomShell(set, {
    w: 8.0,
    d: 7.0,
    h: 5.0,
    floorMap: woodPlankTexture(4, 3.5, '#c29263'),
    wallHex: '#f4ede0',
    wainscotColor: 0xdfd5c4,
    trimColor: 0x6f5138,
    windowWall: 'W',
    windowSpan: [-2.4, -0.35],
    windowY: [0.92, 2.78],
    doorX: 2.55,
    disposables,
  });

  // Taipei skyline visible through west studio window
  cityBackdrop(set, {
    radius: [18, 56],
    count: 34,
    baseY: -12,
    keep: [{ x0: -10, x1: 14, z0: -12, z1: 12 }],
    seed: 11,
    night: opts.mood === 'night',
  });

  // Cozy area rug under workspace (ignored by clipScan via /rug/i name)
  placeKit(set, 'furniture-kit/rugRectangle', [0, 0.012, 0.15], {
    size: [4.6, 0.02, 3.3], stretch: true, tint: 0xd8cdb8, outline: false, noShadow: true, name: 'studio_rug',
  });

  // Executive Desk (open underside, centered at x=0, z=-1.20; z in [-1.66, -0.74])
  buildOpenTable(set, {
    x: 0, z: -1.20, w: 2.10, d: 0.92, h: 0.76,
    woodHex: '#9d6a40', legColor: 0x2c3442, name: 'judy_desk',
  });
  // Desk props (y = 0.76, safely spaced from seated marks)
  placeKit(set, 'furniture-kit/laptop', [0.05, 0.76, -1.25], { size: [0.38, null, null], rot: 180, outline: false });
  placeKit(set, 'furniture-kit/lampRoundTable', [-0.76, 0.76, -1.42], { size: [null, 0.44, null], rot: 25, outline: false });
  buildWarmLampGlow(set, [-0.76, 1.12, -1.42], 0xffe6a6, 0.055);
  placeKit(set, 'food-kit/cup-coffee', [0.64, 0.76, -1.04], { size: [null, 0.11, null], rot: -35, outline: false });
  placeKit(set, 'furniture-kit/books', [0.76, 0.76, -1.44], { size: [null, 0.18, null], rot: 12, outline: false });
  placeKit(set, 'furniture-kit/plantSmall2', [-0.46, 0.76, -1.46], { size: [null, 0.24, null], outline: false });
  const jPhone = placeKit(set, 'q/survival__Phone', [0.42, 0.77, -1.04], { size: [0.14, 0.14, 0.14], rot: 22, outline: false });
  jPhone.rotation.x = -Math.PI / 2;
  jPhone.updateMatrixWorld(true);
  set.box(0.28, 0.02, 0.21, 0xfaf5e8, [-0.36, 0.76, -1.02], { rot: -8, collide: false, occlude: false, outline: false });

  // Dynamic 3D Whiteboard on North Wall
  const board = createBoard(set, {
    w: 2.70, h: 1.35, pos: [0, 1.76, -3.44], rotY: 0, theme: 'whiteboard', accent: '#2f5d8a',
    name: 'judy_whiteboard',
    initial: {
      title: "JUDY'S STUDIO · MANAGEMENT BOARD",
      badge: 'CM108G',
      layout: 'bullets',
      bullets: ['Become Judy: From One Person to a Company', 'Separate Facts, Inferences & Open Questions'],
    },
  });

  // Signature Creator-to-Company Props: Costume Rack + Mannequin + Suitcases + Ring Light + Mirror
  placeKit(set, 'mini-shop/clothing-rack', [2.95, 0, -2.35], {
    size: [1.32, 1.56, 0.68], rot: -28, collide: 'solid', name: 'costume_rack',
  });
  placeKit(set, 'mini-shop/mannequin', [3.35, 0, -1.25], {
    size: [null, 1.52, null], rot: -75, collide: 'solid', name: 'costume_mannequin',
  });
  buildSuitcase(set, [3.22, 0, -2.98], -22, 0x2f4b6e, 0.96);
  buildSuitcase(set, [2.42, 0, -3.08], 18, 0xc85848, 0.80);
  buildRingLight(set, [-2.95, 0, -2.10], 38);

  // Full-length reflection mirror on west wall (faces +X toward standMirror)
  const mirror = buildStandingMirror(set, [-3.90, 0, 0.40], 90, 0.92, 2.02, false);
  disposables.push(mirror.tex);

  // Creator Gold Play Button Plaque + Brand Poster
  const plaque = buildArtPlaque(set, [-2.70, 2.10, -3.44], 0, ['500K SUBS', 'CREATOR AWARD'], {
    w: 0.78, h: 0.56, bg: '#222b3c', fg: '#f4cf6a', border: '#e6b84c', size: 54,
  });
  disposables.push(plaque.tex);

  // Bookcases, Side Drawers, Plants, Coat Rack, Trashcan
  placeKit(set, 'q/BookCaseLargeBooks', [3.62, 0, 0.75], {
    size: [0.46, 1.85, 1.58], rot: 0, collide: 'solid', name: 'judy_bookcase',
  });
  placeKit(set, 'furniture-kit/sideTableDrawers', [3.52, 0, -0.40], {
    size: [0.85, 0.72, 0.46], rot: -90, collide: 'solid', name: 'judy_drawers',
  });
  placeKit(set, 'furniture-kit/bookcaseOpen', [-3.55, 0, 2.25], {
    size: [0.90, 1.68, 0.46], rot: 90, collide: 'solid', name: 'judy_shelf_sw',
  });
  placeKit(set, 'furniture-kit/coatRackStanding', [3.45, 0, 2.85], {
    size: [null, 1.78, null], collide: 'solid', name: 'coat_rack',
  });
  placeKit(set, 'furniture-kit/pottedPlant', [-3.45, 0, -2.95], { size: [null, 1.38, null], collide: 'solid', name: 'plant_nw', outline: false });
  placeKit(set, 'furniture-kit/pottedPlant', [-3.40, 0, -0.55], { size: [null, 1.10, null], collide: 'solid', name: 'plant_w', outline: false });
  placeKit(set, 'furniture-kit/pottedPlant', [1.15, 0, 3.05], { size: [null, 1.25, null], collide: 'solid', name: 'plant_s', outline: false });
  placeKit(set, 'furniture-kit/trashcan', [1.28, 0, -1.45], { size: [null, 0.38, null], outline: false });

  // Ceiling Pendant Lamps + Balanced Face-Safe Fill Lights
  buildPendantLamp(set, [-1.4, 3.55, -0.6], 0x354054);
  buildPendantLamp(set, [1.4, 3.55, -0.6], 0x354054);
  const lamps = [
    set.light('point', 0xfff0d6, 1.55, [0, 3.0, 0.4], { distance: 11, decay: 1.3 }),
    set.light('point', 0xffe4bc, 1.25, [-1.8, 2.6, -1.6], { distance: 8.5, decay: 1.35 }),
    set.light('point', 0xffebd0, 1.15, [2.0, 2.6, -1.2], { distance: 8.5, decay: 1.35 }),
    set.light('point', 0xfff4e2, 1.10, [-2.2, 2.2, 0.9], { distance: 7.5, decay: 1.4 }),
  ];

  // Subtle floating studio dust motes
  addAtmosphericMotes(set, {
    count: 42, bounds: [[-3.3, 3.3], [0.6, 3.2], [-2.8, 2.6]],
    color: 0xfff2d2, size: 0.045, opacity: 0.24, drift: [0.04, 0.03, 0.02], seed: 101,
  });

  // All 8 Canonical Marks (100% zero-clipping clearances!)
  placeSeat(set, 'deskSeat', 'furniture-kit/chairDesk', [0, 0, -2.26], FACE.S, { swivel: true });
  placeSeat(set, 'guestL', 'furniture-kit/chairModernCushion', [-0.68, 0, -0.14], 165, { swivel: false, tint: 0xd8cdb8 });
  placeSeat(set, 'guestR', 'furniture-kit/chairModernCushion', [0.68, 0, -0.14], -165, { swivel: false, tint: 0xd8cdb8 });
  set.mark('standCenter', 0, 1.45, FACE.N);
  set.mark('standBoard', -1.65, -2.25, 22);
  set.mark('standMirror', -2.25, 0.40, FACE.W);
  set.mark('standRack', 1.90, -1.65, 72);
  set.mark('doorway', 2.45, 2.35, FACE.N);

  const setMood = makeMoodController(stage, { defaultMood: 'day', lamps, windowGlassMats: shell.windowGlassMats });
  setMood(opts.mood || 'day');

  return {
    id: 'judyOffice',
    root: set.root,
    marks: set.marks,
    camBounds: shell.camBounds,
    defaultCam: { pos: [2.35, 2.0, 2.65], look: [0, 1.15, -1.2], fov: 42 },
    board,
    board2: null,
    anim: set.anim,
    update: (t, dt) => set.update(t, dt),
    setMood,
    dispose() {
      board.dispose();
      for (const d of disposables) d?.dispose?.();
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SET 2: minaOffice — Mina's Ops Workstation (6.5m x 6m)
// ═══════════════════════════════════════════════════════════════════════════
const KIT_MINA = [
  'furniture-kit/chairModernCushion',
  'furniture-kit/chairRounded',
  'furniture-kit/computerScreen',
  'furniture-kit/computerKeyboard',
  'furniture-kit/computerMouse',
  'furniture-kit/laptop',
  'furniture-kit/lampSquareTable',
  'furniture-kit/cardboardBoxOpen',
  'furniture-kit/cardboardBoxClosed',
  'furniture-kit/sideTableDrawers',
  'furniture-kit/cabinetBedDrawer',
  'furniture-kit/bookcaseOpen',
  'furniture-kit/books',
  'furniture-kit/pottedPlant',
  'furniture-kit/plantSmall1',
  'furniture-kit/trashcan',
  'furniture-kit/rugRound',
  'food-kit/mug',
  'q/survival__Phone',
];

async function buildMinaOffice(stage, opts = {}) {
  await preloadKit(KIT_MINA);
  const set = new SetBuilder(stage);
  const disposables = [];
  const shell = buildRoomShell(set, {
    w: 6.5,
    d: 6.0,
    h: 5.0,
    floorMap: woodPlankTexture(3.5, 3, '#c8a67e'),
    wallHex: '#edf1ea',
    wainscotColor: 0xd4ddd2,
    trimColor: 0x5c6b5e,
    windowWall: 'W',
    windowSpan: [-1.4, 1.3],
    windowY: [1.0, 2.75],
    doorX: 2.05,
    disposables,
  });

  cityBackdrop(set, {
    radius: [18, 52],
    count: 26,
    baseY: -12,
    keep: [{ x0: -9, x1: 12, z0: -10, z1: 10 }],
    seed: 22,
    night: opts.mood === 'night',
  });

  placeKit(set, 'furniture-kit/rugRound', [-0.3, 0.012, 0.25], {
    size: [2.8, 0.02, 2.8], stretch: true, tint: 0xc5d3ca, outline: false, noShadow: true, name: 'ops_rug',
  });

  // Compact Ops Corner Workstation: main desk (-1.15, -1.60) + west side return (-2.50, -0.55)
  buildOpenTable(set, {
    x: -1.15, z: -1.60, w: 1.90, d: 0.80, h: 0.76,
    woodHex: '#d2b48c', legColor: 0x3b4450, name: 'mina_main_desk',
  });
  buildOpenTable(set, {
    x: -2.55, z: -0.55, w: 0.68, d: 1.40, h: 0.76,
    woodHex: '#d2b48c', legColor: 0x3b4450, name: 'mina_side_desk',
  });

  // Dual Screen + Laptop + Keyboard + Mouse + Mug + Phone + Late-Night Lamp
  placeKit(set, 'furniture-kit/computerScreen', [-1.48, 0.76, -1.82], { size: [0.56, null, null], rot: 14, outline: false });
  placeKit(set, 'furniture-kit/laptop', [-0.72, 0.76, -1.62], { size: [0.36, null, null], rot: -16, outline: false });
  placeKit(set, 'furniture-kit/computerKeyboard', [-1.32, 0.76, -1.46], { size: [0.42, null, null], rot: 4, outline: false });
  placeKit(set, 'furniture-kit/computerMouse', [-1.02, 0.76, -1.46], { size: [0.09, null, null], outline: false });
  placeKit(set, 'furniture-kit/lampSquareTable', [-1.92, 0.76, -1.80], { size: [null, 0.42, null], outline: false });
  buildWarmLampGlow(set, [-1.92, 1.09, -1.80], 0xffe4a0, 0.052);
  placeKit(set, 'food-kit/mug', [-0.40, 0.76, -1.36], { size: [null, 0.11, null], rot: 30, outline: false });
  const mPhone = placeKit(set, 'q/survival__Phone', [-2.42, 0.77, -0.78], { size: [0.14, 0.14, 0.14], rot: 65, outline: false });
  mPhone.rotation.x = -Math.PI / 2;
  mPhone.updateMatrixWorld(true);
  placeKit(set, 'furniture-kit/books', [-2.62, 0.76, -0.18], { size: [null, 0.20, null], rot: 85, outline: false });
  placeKit(set, 'furniture-kit/plantSmall1', [-2.60, 0.76, -1.06], { size: [null, 0.22, null], outline: false });

  // Dynamic Capacity / Hours Board (North Wall Right)
  const board = createBoard(set, {
    w: 2.38, h: 1.22, pos: [1.05, 1.72, -2.92], rotY: 0, theme: 'whiteboard', accent: '#2d8a68',
    name: 'mina_capacity_board',
    initial: {
      title: 'OPS CAPACITY · MINA WEEKLY HOURS',
      badge: '40H CAP',
      layout: 'metrics',
      metrics: [
        { label: 'Core Ops', value: '35h', sub: 'Normal Week', tone: 'ok' },
        { label: 'Peak Load', value: '44 / 40h', sub: 'Overtime Warning', tone: 'danger' },
      ],
    },
  });

  // Glowing 23:00 Digital Clock Display (North Wall Left above monitors)
  const board2 = createBoard(set, {
    w: 1.40, h: 0.72, pos: [-1.42, 2.12, -2.92], rotY: 0, theme: 'tv', accent: '#e05348',
    tray: false, name: 'mina_clock_board',
    initial: {
      title: 'OPS SHIFT CLOCK',
      badge: 'LATE NIGHT',
      layout: 'metrics',
      metrics: [{ label: 'TAIPEI TIME', value: '23:00', sub: 'OVER 40H CAP', tone: 'danger' }],
    },
  });

  // Supply Boxes, Filing Drawers, Bookcase, Plants
  placeKit(set, 'furniture-kit/sideTableDrawers', [2.80, 0, -2.15], { size: [0.85, 0.72, 0.46], rot: -90, collide: 'solid', name: 'ops_drawers' });
  placeKit(set, 'furniture-kit/cabinetBedDrawer', [2.85, 0, -1.15], { size: [0.58, 0.62, 0.48], rot: -90, collide: 'solid', name: 'ops_file_cab' });
  placeKit(set, 'furniture-kit/bookcaseOpen', [2.88, 0, 0.35], { size: [0.88, 1.65, 0.44], rot: -90, collide: 'solid', name: 'ops_bookcase' });
  placeKit(set, 'furniture-kit/cardboardBoxOpen', [-2.65, 0, 1.95], { size: [0.64, null, null], rot: 14, collide: 'solid', name: 'supply_box_1' });
  placeKit(set, 'furniture-kit/cardboardBoxClosed', [-2.55, 0, 2.52], { size: [0.54, null, null], rot: -18, collide: 'solid', name: 'supply_box_2' });
  placeKit(set, 'furniture-kit/cardboardBoxClosed', [-2.58, 0.50, 2.50], { size: [0.42, null, null], rot: 8, outline: false });
  placeKit(set, 'furniture-kit/pottedPlant', [-2.75, 0, -2.45], { size: [null, 1.25, null], collide: 'solid', name: 'ops_plant_nw', outline: false });
  placeKit(set, 'furniture-kit/pottedPlant', [0.75, 0, 2.55], { size: [null, 1.10, null], collide: 'solid', name: 'ops_plant_s', outline: false });
  placeKit(set, 'furniture-kit/trashcan', [-0.20, 0, -1.85], { size: [null, 0.38, null], outline: false });

  buildPendantLamp(set, [-0.8, 3.55, -0.5], 0x4b5c54);
  buildPendantLamp(set, [1.2, 3.55, 0.4], 0x4b5c54);
  const lamps = [
    set.light('point', 0xfff2dc, 1.50, [0.1, 2.9, 0.3], { distance: 10, decay: 1.3 }),
    set.light('point', 0xffe4bc, 1.30, [-1.4, 2.2, -1.2], { distance: 7.5, decay: 1.35 }),
    set.light('point', 0xfff0d8, 1.15, [1.5, 2.5, -1.4], { distance: 7.5, decay: 1.35 }),
  ];

  // All 5 Canonical Marks (opsSeat 0.58m from main desk edge -1.20!)
  placeSeat(set, 'opsSeat', 'furniture-kit/chairModernCushion', [-1.10, 0, -0.60], FACE.N, { swivel: true, tint: 0x588a7d });
  placeSeat(set, 'visitorSeat', 'furniture-kit/chairRounded', [0.35, 0, 0.45], -55, { swivel: false, tint: 0xd8cebc });
  set.mark('standDesk', 1.20, -0.40, FACE.W);
  set.mark('standBoard', 1.45, -1.85, FACE.S);
  set.mark('doorway', 2.05, 1.95, FACE.N);

  const setMood = makeMoodController(stage, { defaultMood: 'day', lamps, windowGlassMats: shell.windowGlassMats });
  setMood(opts.mood || 'day');

  return {
    id: 'minaOffice',
    root: set.root,
    marks: set.marks,
    camBounds: shell.camBounds,
    defaultCam: { pos: [2.15, 1.95, 2.25], look: [-0.35, 1.15, -0.9], fov: 43 },
    board,
    board2,
    anim: set.anim,
    update: (t, dt) => set.update(t, dt),
    setMood,
    dispose() {
      board.dispose();
      board2.dispose();
      for (const d of disposables) d?.dispose?.();
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SET 3: accountingOffice — Bookkeeper's Finance Office (6.5m x 6m)
// ═══════════════════════════════════════════════════════════════════════════
const KIT_ACCT = [
  'furniture-kit/chairDesk',
  'furniture-kit/chairModernCushion',
  'furniture-kit/computerScreen',
  'furniture-kit/computerKeyboard',
  'furniture-kit/computerMouse',
  'furniture-kit/bookcaseClosedDoors',
  'furniture-kit/cabinetBedDrawer',
  'furniture-kit/sideTableDrawers',
  'furniture-kit/books',
  'furniture-kit/lampSquareFloor',
  'furniture-kit/pottedPlant',
  'furniture-kit/cardboardBoxClosed',
  'furniture-kit/rugSquare',
  'furniture-kit/trashcan',
  'food-kit/cup-tea',
  'q/BookCaseBooks',
  'q/medievaldungeon__Book_Open',
];

async function buildAccountingOffice(stage, opts = {}) {
  await preloadKit(KIT_ACCT);
  const set = new SetBuilder(stage);
  const disposables = [];
  const shell = buildRoomShell(set, {
    w: 6.5,
    d: 6.0,
    h: 5.0,
    floorMap: woodPlankTexture(3.5, 3, '#a47850'),
    wallHex: '#f2ead8',
    wainscotColor: 0xd6cab4,
    trimColor: 0x5c4430,
    windowWall: 'W',
    windowSpan: [-0.4, 1.8],
    windowY: [1.0, 2.75],
    doorX: 2.05,
    disposables,
  });

  cityBackdrop(set, {
    radius: [18, 52],
    count: 24,
    baseY: -12,
    keep: [{ x0: -9, x1: 12, z0: -10, z1: 10 }],
    seed: 33,
    night: opts.mood === 'night',
  });

  placeKit(set, 'furniture-kit/rugSquare', [0, 0.012, -0.4], {
    size: [3.2, 0.02, 3.0], stretch: true, tint: 0xd6cab4, outline: false, noShadow: true, name: 'finance_rug',
  });

  // Bookkeeper's Desk at (0, -1.10); z in [-1.53, -0.67]
  buildOpenTable(set, {
    x: 0, z: -1.10, w: 1.92, d: 0.86, h: 0.76,
    woodHex: '#8d5f3b', legColor: 0x3a2e25, name: 'bookkeeper_desk',
  });
  placeKit(set, 'furniture-kit/computerScreen', [-0.45, 0.76, -1.24], { size: [0.54, null, null], rot: 162, outline: false });
  placeKit(set, 'furniture-kit/computerKeyboard', [-0.36, 0.76, -1.04], { size: [0.40, null, null], rot: 180, outline: false });
  placeKit(set, 'furniture-kit/computerMouse', [-0.64, 0.76, -1.04], { size: [0.09, null, null], rot: 180, outline: false });
  placeKit(set, 'q/medievaldungeon__Book_Open', [0.34, 0.76, -1.06], { size: [0.36, null, null], rot: 12, outline: false });
  placeKit(set, 'furniture-kit/books', [0.74, 0.76, -1.32], { size: [null, 0.20, null], rot: -8, outline: false });
  placeKit(set, 'food-kit/cup-tea', [0.68, 0.76, -0.86], { size: [null, 0.10, null], outline: false });
  buildBankerLamp(set, [-0.76, 0.76, -0.85]);

  // Dynamic Cash Calendar / NT$100K Red-Line Board (North Wall)
  const board = createBoard(set, {
    w: 2.65, h: 1.32, pos: [0, 1.72, -2.92], rotY: 0, theme: 'whiteboard', accent: '#c83e3b',
    name: 'cash_calendar_board',
    initial: {
      title: 'CASH CALENDAR · NT$100K RED LINE',
      badge: 'FINANCE',
      layout: 'metrics',
      metrics: [
        { label: 'Bank Cash', value: 'NT$130K', sub: 'Opening Balance', tone: 'ok' },
        { label: 'Cash Floor', value: 'NT$100K', sub: 'Mandatory Red Line', tone: 'danger' },
      ],
    },
  });

  // Secondary Cash Floor Alert Panel (East Wall)
  const board2 = createBoard(set, {
    w: 1.48, h: 0.74, pos: [3.16, 1.82, -1.05], rotY: -90, theme: 'tv', accent: '#d97706',
    tray: false, name: 'cash_floor_gauge',
    initial: {
      title: 'PAYMENT PRIORITY RULE',
      badge: 'CHECK',
      layout: 'bullets',
      bullets: ['1. Performers & Staff First', '2. Defend NT$100K Floor'],
    },
  });

  // Cash Safe, Filing Cabinets (grounded side-by-side!), Bookcases, Floor Lamp, Archive Boxes
  buildOfficeSafe(set, [-2.70, 0, -2.42], 18);
  placeKit(set, 'furniture-kit/cabinetBedDrawer', [-2.82, 0, -1.55], { size: [0.60, 0.76, 0.48], rot: 90, collide: 'solid', name: 'file_cab_1' });
  placeKit(set, 'furniture-kit/cabinetBedDrawer', [-2.82, 0, -0.88], { size: [0.60, 0.76, 0.48], rot: 90, collide: 'solid', name: 'file_cab_2' });
  placeKit(set, 'furniture-kit/sideTableDrawers', [2.82, 0, -1.95], { size: [0.85, 0.76, 0.46], rot: -90, collide: 'solid', name: 'acct_cred' });
  placeKit(set, 'furniture-kit/bookcaseClosedDoors', [2.85, 0, -0.15], { size: [0.88, 1.80, 0.48], rot: -90, collide: 'solid', name: 'acct_bookcase_closed' });
  placeKit(set, 'q/BookCaseBooks', [2.90, 0, 1.00], { size: [0.46, 1.72, 0.84], rot: 0, collide: 'solid', name: 'acct_bookcase_open' });
  placeKit(set, 'furniture-kit/lampSquareFloor', [-2.68, 0, 2.35], { size: [null, 1.62, null], collide: 'solid', name: 'acct_floor_lamp' });
  buildWarmLampGlow(set, [-2.68, 1.48, 2.35], 0xffe4a8, 0.06);
  placeKit(set, 'furniture-kit/cardboardBoxClosed', [-1.85, 0, 2.52], { size: [0.54, null, null], rot: 12, collide: 'solid', name: 'archive_box' });
  placeKit(set, 'furniture-kit/pottedPlant', [0.70, 0, 2.58], { size: [null, 1.18, null], collide: 'solid', name: 'acct_plant', outline: false });
  placeKit(set, 'furniture-kit/trashcan', [1.14, 0, -1.35], { size: [null, 0.38, null], outline: false });

  buildPendantLamp(set, [0, 3.55, -0.6], 0x445848);
  const lamps = [
    set.light('point', 0xfff0d4, 1.55, [0, 2.95, 0.3], { distance: 10.5, decay: 1.3 }),
    set.light('point', 0xffe4b8, 1.20, [-1.6, 2.5, -1.6], { distance: 8, decay: 1.35 }),
    set.light('point', 0xffebd0, 1.15, [1.6, 2.5, -0.8], { distance: 8, decay: 1.35 }),
  ];

  // All 5 Canonical Marks (bookSeat 0.58m from north desk edge -1.53; guestSeat 0.59m from south edge -0.67!)
  placeSeat(set, 'bookSeat', 'furniture-kit/chairDesk', [0, 0, -2.11], FACE.S, { swivel: true });
  placeSeat(set, 'guestSeat', 'furniture-kit/chairModernCushion', [0, 0, -0.08], FACE.N, { swivel: false, tint: 0xc9b38a });
  set.mark('standBoard', -1.60, -1.90, 20);
  set.mark('standSide', 1.55, 0.80, -145);
  set.mark('doorway', 2.05, 1.95, FACE.N);

  const setMood = makeMoodController(stage, { defaultMood: 'day', lamps, windowGlassMats: shell.windowGlassMats });
  setMood(opts.mood || 'day');

  return {
    id: 'accountingOffice',
    root: set.root,
    marks: set.marks,
    camBounds: shell.camBounds,
    defaultCam: { pos: [2.15, 1.95, 2.25], look: [0, 1.15, -1.0], fov: 42 },
    board,
    board2,
    anim: set.anim,
    update: (t, dt) => set.update(t, dt),
    setMood,
    dispose() {
      board.dispose();
      board2.dispose();
      for (const d of disposables) d?.dispose?.();
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SET 4: liaisonOffice — Performer Liaison's Bilingual Hub (6.5m x 6m)
// ═══════════════════════════════════════════════════════════════════════════
const KIT_LIAISON = [
  'furniture-kit/chairRounded',
  'furniture-kit/chairModernCushion',
  'furniture-kit/computerScreen',
  'furniture-kit/computerKeyboard',
  'furniture-kit/computerMouse',
  'furniture-kit/laptop',
  'furniture-kit/bookcaseOpen',
  'furniture-kit/books',
  'furniture-kit/lampRoundFloor',
  'furniture-kit/lampWall',
  'furniture-kit/sideTable',
  'furniture-kit/pottedPlant',
  'furniture-kit/plantSmall2',
  'furniture-kit/plantSmall3',
  'furniture-kit/rugRounded',
  'furniture-kit/trashcan',
  'food-kit/cup-tea',
  'q/BookCaseBooks',
  'q/survival__Phone',
  'q/survival__WaterBottle_1',
];

async function buildLiaisonOffice(stage, opts = {}) {
  await preloadKit(KIT_LIAISON);
  const set = new SetBuilder(stage);
  const disposables = [];
  const shell = buildRoomShell(set, {
    w: 6.5,
    d: 6.0,
    h: 5.0,
    floorMap: woodPlankTexture(3.5, 3, '#c9b08e'),
    wallHex: '#edf2f5',
    wainscotColor: 0xd6e1e8,
    trimColor: 0x566c7a,
    windowWall: 'W',
    windowSpan: [-1.45, 1.85],
    windowY: [0.88, 2.82],
    doorX: 2.05,
    disposables,
  });

  cityBackdrop(set, {
    radius: [18, 56],
    count: 30,
    baseY: -12,
    keep: [{ x0: -9, x1: 12, z0: -10, z1: 10 }],
    seed: 44,
    night: opts.mood === 'night',
  });

  placeKit(set, 'furniture-kit/rugRounded', [-0.2, 0.012, -0.35], {
    size: [3.4, 0.02, 2.8], stretch: true, tint: 0xc8d8e2, outline: false, noShadow: true, name: 'liaison_rug',
  });

  // Bilingual Hub Desk at (-0.35, -1.00); x in [-1.25, 0.55], z in [-1.42, -0.58]
  buildOpenTable(set, {
    x: -0.35, z: -1.00, w: 1.80, d: 0.84, h: 0.76,
    woodHex: '#be986e', legColor: 0x3b4d5a, name: 'liaison_desk',
  });
  placeKit(set, 'furniture-kit/computerScreen', [-0.76, 0.76, -1.14], { size: [0.54, null, null], rot: 162, outline: false });
  placeKit(set, 'furniture-kit/computerKeyboard', [-0.66, 0.76, -0.94], { size: [0.40, null, null], rot: 180, outline: false });
  placeKit(set, 'furniture-kit/computerMouse', [-0.94, 0.76, -0.94], { size: [0.09, null, null], rot: 180, outline: false });
  placeKit(set, 'furniture-kit/laptop', [0.16, 0.76, -1.02], { size: [0.35, null, null], rot: -162, outline: false });
  placeKit(set, 'food-kit/cup-tea', [0.34, 0.76, -0.76], { size: [null, 0.10, null], outline: false });
  placeKit(set, 'furniture-kit/plantSmall2', [-1.04, 0.76, -0.76], { size: [null, 0.22, null], outline: false });
  const lPhone = placeKit(set, 'q/survival__Phone', [-0.14, 0.77, -0.78], { size: [0.14, 0.14, 0.14], rot: 18, outline: false });
  lPhone.rotation.x = -Math.PI / 2;
  lPhone.updateMatrixWorld(true);

  // Dynamic Korean / RACI Communication Board (North Wall)
  const board = createBoard(set, {
    w: 2.60, h: 1.30, pos: [0.45, 1.72, -2.92], rotY: 0, theme: 'whiteboard', accent: '#3f93b0',
    name: 'liaison_raci_board',
    initial: {
      title: 'BILINGUAL CHANNEL · RACI & KOREAN LOG',
      badge: 'KR · ZH · EN',
      layout: 'bullets',
      bullets: ['Single Official Channel to Performers', 'Written Say-Back Required on All Changes'],
    },
  });

  // Secondary Dual-Timezone Panel (East Wall)
  const board2 = createBoard(set, {
    w: 1.45, h: 0.72, pos: [3.16, 1.86, -0.75], rotY: -90, theme: 'tv', accent: '#3f93b0',
    tray: false, name: 'seoul_taipei_clock',
    initial: {
      title: 'CROSS-BORDER SCHEDULE',
      badge: 'KST / CST',
      layout: 'metrics',
      metrics: [
        { label: 'Seoul (KST)', value: 'UTC+9', sub: 'Agency HQ', tone: 'info' },
        { label: 'Taipei (CST)', value: 'UTC+8', sub: 'Home Arena', tone: 'ok' },
      ],
    },
  });

  // East Bookcases, Side Table, Floor Lamp, Plants, Wall Sconces
  placeKit(set, 'q/BookCaseBooks', [2.90, 0, -2.05], { size: [0.46, 1.72, 0.88], rot: 0, collide: 'solid', name: 'liaison_books_1' });
  placeKit(set, 'furniture-kit/bookcaseOpen', [2.88, 0, 0.65], { size: [0.88, 1.65, 0.44], rot: -90, collide: 'solid', name: 'liaison_books_2' });
  placeKit(set, 'furniture-kit/sideTable', [-2.82, 0, 2.38], { size: [0.62, 0.68, 0.62], rot: 90, collide: 'solid', name: 'liaison_sidetable' });
  placeKit(set, 'q/survival__WaterBottle_1', [-2.78, 0.68, 2.36], { size: [null, 0.24, null], outline: false });
  placeKit(set, 'furniture-kit/plantSmall3', [-2.94, 0.68, 2.50], { size: [null, 0.22, null], outline: false });
  placeKit(set, 'furniture-kit/lampRoundFloor', [-2.75, 0, -2.42], { size: [null, 1.62, null], collide: 'solid', name: 'liaison_floor_lamp' });
  buildWarmLampGlow(set, [-2.75, 1.48, -2.42], 0xffe6b0, 0.06);
  placeKit(set, 'furniture-kit/lampWall', [-1.85, 2.15, -2.92], { size: [0.34, null, null], rot: 0, outline: false });
  placeKit(set, 'furniture-kit/pottedPlant', [-2.75, 0, -1.78], { size: [null, 1.12, null], collide: 'solid', name: 'liaison_plant_nw', outline: false });
  placeKit(set, 'furniture-kit/pottedPlant', [0.40, 0, 2.58], { size: [null, 1.24, null], collide: 'solid', name: 'liaison_plant_s', outline: false });
  placeKit(set, 'furniture-kit/trashcan', [0.74, 0, -1.22], { size: [null, 0.38, null], outline: false });

  buildPendantLamp(set, [-0.2, 3.55, -0.4], 0x3b6074);
  const lamps = [
    set.light('point', 0xfff4e2, 1.55, [0, 2.95, 0.35], { distance: 10.5, decay: 1.3 }),
    set.light('point', 0xffe8c6, 1.20, [-1.7, 2.4, 0.3], { distance: 8, decay: 1.35 }),
    set.light('point', 0xfff0d8, 1.15, [1.5, 2.5, -1.4], { distance: 8, decay: 1.35 }),
  ];

  // All 6 Canonical Marks
  placeSeat(set, 'liaisonSeat', 'furniture-kit/chairRounded', [-0.35, 0, -2.00], FACE.S, { swivel: true, tint: 0x4c8299 });
  placeSeat(set, 'guestSeat', 'furniture-kit/chairModernCushion', [-0.35, 0, 0.02], FACE.N, { swivel: false, tint: 0xddd4c4 });
  set.mark('standWindow', -2.25, 0.50, FACE.W);
  set.mark('standBoard', 1.45, -1.85, FACE.S);
  set.mark('standCenter', 0.95, 1.20, FACE.N);
  set.mark('doorway', 2.05, 1.95, FACE.N);

  const setMood = makeMoodController(stage, { defaultMood: 'day', lamps, windowGlassMats: shell.windowGlassMats });
  setMood(opts.mood || 'day');

  return {
    id: 'liaisonOffice',
    root: set.root,
    marks: set.marks,
    camBounds: shell.camBounds,
    defaultCam: { pos: [2.15, 1.95, 2.25], look: [-0.25, 1.15, -0.8], fov: 42 },
    board,
    board2,
    anim: set.anim,
    update: (t, dt) => set.update(t, dt),
    setMood,
    dispose() {
      board.dispose();
      board2.dispose();
      for (const d of disposables) d?.dispose?.();
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SET 5: meetingRoom — Company War Room / "The Face-Off Table" (9m x 7.5m)
// ═══════════════════════════════════════════════════════════════════════════
const KIT_MEETING = [
  'furniture-kit/chairModernFrameCushion',
  'furniture-kit/laptop',
  'furniture-kit/sideTableDrawers',
  'furniture-kit/kitchenCoffeeMachine',
  'furniture-kit/lampSquareCeiling',
  'furniture-kit/lampWall',
  'furniture-kit/pottedPlant',
  'furniture-kit/coatRackStanding',
  'furniture-kit/trashcan',
  'food-kit/glass',
  'food-kit/cup-coffee',
  'q/BookCaseLargeBooks',
  'q/Vase',
  'q/survival__WaterBottle_1',
];

async function buildMeetingRoom(stage, opts = {}) {
  await preloadKit(KIT_MEETING);
  const set = new SetBuilder(stage);
  const disposables = [];
  const shell = buildRoomShell(set, {
    w: 9.0,
    d: 7.5,
    h: 5.0,
    floorMap: carpetTexture(6, 5, '#99a0ad'),
    wallHex: '#f1ede4',
    wainscotColor: 0xd9d2c4,
    trimColor: 0x5c4b3b,
    windowWall: 'E',
    windowSpan: [-2.0, 1.6],
    windowY: [0.95, 2.85],
    doorX: 3.35,
    disposables,
  });

  cityBackdrop(set, {
    radius: [20, 62],
    count: 34,
    baseY: -12,
    keep: [{ x0: -12, x1: 12, z0: -12, z1: 12 }],
    seed: 55,
    night: opts.mood === 'night',
  });

  // Acoustic Walnut Wood Slat Accent Flanking North Presentation Screen
  for (let sx = -4.15; sx <= 4.15; sx += 0.24) {
    if (Math.abs(sx) < 1.92) continue;
    set.box(0.08, 3.25, 0.04, 0x8a6544, [sx, 0.14, -3.72], { collide: false, occlude: false, outline: false });
  }

  // Giant Dynamic 3D Presentation Screen / Whiteboard on North Wall
  const board = createBoard(set, {
    w: 3.50, h: 1.75, pos: [0, 1.88, -3.65], rotY: 0, theme: 'whiteboard', accent: '#2f5d8a',
    name: 'warroom_board',
    initial: {
      title: 'COMPANY WAR ROOM · MANAGEMENT REVIEW',
      badge: 'CM108G',
      layout: 'bullets',
      bullets: ['Facts · Inferences · Open Questions', 'Clear Owners, Red Lines & Stop Conditions'],
    },
  });

  // Long Conference Table at (0, 0.25): x in [-1.80, 1.80], z in [-0.37, 0.87]
  // Shifted +0.25 south so standBoard at (0, -2.45) has 1.50m open stage behind north chairs!
  buildOpenTable(set, {
    x: 0, z: 0.25, w: 3.60, d: 1.24, h: 0.76,
    woodHex: '#9d724c', legColor: 0x2c323e, name: 'conference_table', texRepeat: [3, 1],
  });

  // Tabletop Details along Center Spine (well clear of seated hands/arms)
  for (const gx of [-1.20, -0.45, 0.45, 1.20]) {
    placeKit(set, 'food-kit/glass', [gx, 0.76, -0.05], { size: [null, 0.12, null], outline: false });
    placeKit(set, 'food-kit/glass', [gx, 0.76, 0.55], { size: [null, 0.12, null], outline: false });
  }
  placeKit(set, 'furniture-kit/laptop', [-1.36, 0.76, 0.25], { size: [0.35, null, null], rot: 90, outline: false });
  placeKit(set, 'furniture-kit/laptop', [1.36, 0.76, 0.25], { size: [0.35, null, null], rot: -90, outline: false });
  // Center Conference Speakerphone + Subtle Vase + Brief Folders
  set.cyl(0.11, 0.12, 0.035, 0x2c323e, [0, 0.76, 0.25], { collide: false, occlude: false, outline: false });
  set.cyl(0.05, 0.05, 0.04, 0x4ba3d8, [0, 0.76, 0.25], { collide: false, occlude: false, outline: false });
  placeKit(set, 'q/Vase', [0.55, 0.76, 0.25], { size: [null, 0.24, null], outline: false });
  set.box(0.28, 0.018, 0.21, 0xfff8ea, [-0.62, 0.76, 0.25], { rot: 8, collide: false, occlude: false, outline: false });

  // All 8 Well-Spaced Fixed Conference Chairs (exact 0.58m clearance from table edge, 1.20m pitch!)
  const chairTint = 0x42526a;
  placeSeat(set, 'headL', 'furniture-kit/chairModernFrameCushion', [-2.38, 0, 0.25], FACE.E, { swivel: false, tint: chairTint });
  placeSeat(set, 'headR', 'furniture-kit/chairModernFrameCushion', [2.38, 0, 0.25], FACE.W, { swivel: false, tint: chairTint });
  placeSeat(set, 'northL', 'furniture-kit/chairModernFrameCushion', [-1.20, 0, -0.95], FACE.S, { swivel: false, tint: chairTint });
  placeSeat(set, 'northC', 'furniture-kit/chairModernFrameCushion', [0.00, 0, -0.95], FACE.S, { swivel: false, tint: chairTint });
  placeSeat(set, 'northR', 'furniture-kit/chairModernFrameCushion', [1.20, 0, -0.95], FACE.S, { swivel: false, tint: chairTint });
  placeSeat(set, 'southL', 'furniture-kit/chairModernFrameCushion', [-1.20, 0, 1.45], FACE.N, { swivel: false, tint: chairTint });
  placeSeat(set, 'southC', 'furniture-kit/chairModernFrameCushion', [0.00, 0, 1.45], FACE.N, { swivel: false, tint: chairTint });
  placeSeat(set, 'southR', 'furniture-kit/chairModernFrameCushion', [1.20, 0, 1.45], FACE.N, { swivel: false, tint: chairTint });

  // Standing Marks
  set.mark('standBoard', 0, -2.45, FACE.S);
  set.mark('standCorner', 3.20, -2.10, -70);
  set.mark('doorway', 3.35, 2.65, FACE.N);

  // West Credenza Coffee Station, Bookcase, Corner Plants, Ceiling Lamps, Sconces
  placeKit(set, 'furniture-kit/sideTableDrawers', [-4.05, 0, -0.45], { size: [1.10, 0.76, 0.50], rot: 90, collide: 'solid', name: 'credenza_1' });
  placeKit(set, 'furniture-kit/sideTableDrawers', [-4.05, 0, 0.72], { size: [1.10, 0.76, 0.50], rot: 90, collide: 'solid', name: 'credenza_2' });
  placeKit(set, 'furniture-kit/kitchenCoffeeMachine', [-4.02, 0.76, -0.58], { size: [null, 0.34, null], rot: 90, outline: false });
  placeKit(set, 'food-kit/cup-coffee', [-3.98, 0.76, -0.15], { size: [null, 0.11, null], outline: false });
  placeKit(set, 'food-kit/cup-coffee', [-3.98, 0.76, 0.08], { size: [null, 0.11, null], outline: false });
  placeKit(set, 'q/survival__WaterBottle_1', [-4.02, 0.76, 0.58], { size: [null, 0.24, null], outline: false });
  placeKit(set, 'q/survival__WaterBottle_1', [-4.02, 0.76, 0.78], { size: [null, 0.24, null], outline: false });

  placeKit(set, 'q/BookCaseLargeBooks', [-3.95, 0, 2.30], { size: [0.46, 1.85, 1.56], rot: 180, collide: 'solid', name: 'meeting_bookcase' });
  placeKit(set, 'furniture-kit/coatRackStanding', [4.00, 0, 3.15], { size: [null, 1.78, null], collide: 'solid', name: 'meeting_coat_rack' });
  placeKit(set, 'furniture-kit/trashcan', [-4.00, 0, -1.35], { size: [null, 0.40, null], outline: false });

  for (const [px, pz, h] of [[-3.95, -3.15, 1.48], [3.95, -3.15, 1.45], [-2.50, 3.25, 1.25], [1.75, 3.25, 1.22]]) {
    placeKit(set, 'furniture-kit/pottedPlant', [px, 0, pz], { size: [null, h, null], collide: 'solid', name: 'meeting_plant', outline: false });
  }

  // Suspended Modern Ceiling Lamps & Wall Sconces
  for (const lx of [-2.1, 0, 2.1]) {
    placeKit(set, 'furniture-kit/lampSquareCeiling', [lx, 3.85, 0.25], { size: [null, 0.42, null], outline: false });
    buildWarmLampGlow(set, [lx, 3.84, 0.25], 0xfff2d4, 0.07);
  }
  for (const lz of [-1.4, 1.4]) {
    placeKit(set, 'furniture-kit/lampWall', [-4.40, 2.25, lz], { size: [0.34, null, null], rot: 90, outline: false });
  }

  // Balanced Lighting Across All 8 Seats + Board Presenter Stage
  const lamps = [
    set.light('point', 0xfff3de, 1.65, [0, 3.25, 0.25], { distance: 12, decay: 1.25 }),
    set.light('point', 0xffe8c8, 1.30, [-2.2, 2.75, 0.25], { distance: 9, decay: 1.3 }),
    set.light('point', 0xffe8c8, 1.30, [2.2, 2.75, 0.25], { distance: 9, decay: 1.3 }),
    set.light('point', 0xfff4e4, 1.35, [0, 2.85, -2.35], { distance: 9, decay: 1.3 }),
  ];

  const setMood = makeMoodController(stage, { defaultMood: 'day', lamps, windowGlassMats: shell.windowGlassMats });
  setMood(opts.mood || 'day');

  return {
    id: 'meetingRoom',
    root: set.root,
    marks: set.marks,
    camBounds: shell.camBounds,
    defaultCam: { pos: [3.25, 2.25, 3.15], look: [0, 1.15, -0.25], fov: 44 },
    board,
    board2: null,
    anim: set.anim,
    update: (t, dt) => set.update(t, dt),
    setMood,
    dispose() {
      board.dispose();
      for (const d of disposables) d?.dispose?.();
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SET 6: volleyballArena — Pro Volleyball Home Arena (14m x 11m)
// ═══════════════════════════════════════════════════════════════════════════
const KIT_ARENA = [
  'furniture-kit/chairModernCushion',
  'furniture-kit/benchCushion',
  'furniture-kit/laptop',
  'furniture-kit/computerScreen',
  'furniture-kit/speaker',
  'furniture-kit/speakerSmall',
  'mini-arcade/ticket-machine',
  'mini-arcade/vending-machine',
  'mini-shop/fence',
  'mini-shop/column',
  'city-kit-commercial/detail-awning',
  'mini-arena/banner',
  'mini-arena/trophy',
  'mini-arena/stairs',
  'food-kit/soda',
  'food-kit/hot-dog',
  'q/survival__WaterBottle_1',
];

async function buildVolleyballArena(stage, opts = {}) {
  await preloadKit(KIT_ARENA);
  const set = new SetBuilder(stage);
  const disposables = [];

  const W = 14.0;
  const D = 11.0;
  const H = 6.8;
  const hw = W / 2;
  const hd = D / 2;

  // Arena Outer Concourse + Maple Court Floor
  set.floor(W + 0.4, D + 0.4, 0xffffff, [0, 0, 0], {
    name: 'arena_maple_floor',
    map: courtWoodTexture(5, 4, '#d9b17b'),
  });

  // Painted Orange Inner Volleyball Court (x: -4.2..4.2, z: -2.1..2.7)
  set.box(8.4, 0.012, 4.8, 0xe07b42, [0, 0.002, 0.30], {
    collide: false, occlude: false, outline: false, noShadow: true, name: 'court_inner_orange',
  });
  // Crisp White Court Lines
  const lineCol = 0xfaf7f0;
  set.box(8.5, 0.015, 0.08, lineCol, [0, 0.006, -2.10], { collide: false, occlude: false, outline: false, noShadow: true });
  set.box(8.5, 0.015, 0.08, lineCol, [0, 0.006, 2.70], { collide: false, occlude: false, outline: false, noShadow: true });
  set.box(0.08, 0.015, 4.88, lineCol, [-4.20, 0.006, 0.30], { collide: false, occlude: false, outline: false, noShadow: true });
  set.box(0.08, 0.015, 4.88, lineCol, [4.20, 0.006, 0.30], { collide: false, occlude: false, outline: false, noShadow: true });
  set.box(8.4, 0.015, 0.06, lineCol, [0, 0.006, -0.55], { collide: false, occlude: false, outline: false, noShadow: true }); // 3m attack line

  // Arena Perimeter Walls (deep sporty slate-navy with crisp horizontal stripes)
  const wallCol = 0x2a3752;
  const wallT = 0.26;
  set.box(W + wallT * 2, H, wallT, wallCol, [0, 0, -hd - wallT / 2], { name: 'arena_wall_N', edges: true, edgeColor: 0x4b628c, edgeOpacity: 0.3 });
  set.box(W + wallT * 2, H, wallT, wallCol, [0, 0, hd + wallT / 2], { name: 'arena_wall_S', edges: true, edgeColor: 0x4b628c, edgeOpacity: 0.3 });
  set.box(wallT, H, D + wallT * 2, wallCol, [-hw - wallT / 2, 0, 0], { name: 'arena_wall_W', edges: true, edgeColor: 0x4b628c, edgeOpacity: 0.3 });
  set.box(wallT, H, D + wallT * 2, wallCol, [hw + wallT / 2, 0, 0], { name: 'arena_wall_E', edges: true, edgeColor: 0x4b628c, edgeOpacity: 0.3 });
  // Sporty orange accent ribbon along walls
  set.box(W, 0.16, 0.04, 0xe87c38, [0, 2.35, -hd + 0.02], { collide: false, occlude: false, outline: false });
  set.box(0.04, 0.16, D, 0xe87c38, [-hw + 0.02, 2.35, 0], { collide: false, occlude: false, outline: false });
  set.box(0.04, 0.16, D, 0xe87c38, [hw - 0.02, 2.35, 0], { collide: false, occlude: false, outline: false });

  // Overhead Arena Steel Roof Trusses & Stadium Floodlights (y = 6.1m, non-colliding)
  for (const tz of [-3.2, 0, 3.2]) {
    set.box(W - 0.4, 0.22, 0.20, 0x3f4c68, [0, 6.15, tz], { collide: false, occlude: false, outline: false, noShadow: true });
    for (const fx of [-4.2, 0, 4.2]) {
      set.box(0.45, 0.14, 0.24, 0x1d2434, [fx, 5.98, tz], { collide: false, occlude: false, outline: false, noShadow: true });
      buildWarmLampGlow(set, [fx, 5.90, tz], 0xfff6dc, 0.12);
    }
  }

  // Volleyball Net & Twin Posts at z = 2.65 (frames south court cleanly without slicing across north fan bleachers!)
  for (const px of [-3.45, 3.45]) {
    set.cyl(0.055, 0.06, 2.42, 0x2f5d8a, [px, 0, 2.65], { collide: 'solid', name: 'net_post' });
    set.cyl(0.08, 0.08, 1.32, 0xe87c38, [px, 0, 2.65], { collide: false, occlude: false, outline: false }); // padded post wrap
    set.cyl(0.012, 0.012, 0.62, 0xe64840, [px * 0.94, 2.20, 2.65], { collide: false, occlude: false, outline: false }); // antenna
  }
  const netCanvas = document.createElement('canvas');
  netCanvas.width = 512; netCanvas.height = 128;
  const nctx = netCanvas.getContext('2d');
  nctx.clearRect(0, 0, 512, 128);
  nctx.fillStyle = '#ffffff'; nctx.fillRect(0, 0, 512, 14); nctx.fillRect(0, 118, 512, 10);
  nctx.strokeStyle = 'rgba(255,255,255,0.82)'; nctx.lineWidth = 2.5;
  for (let gx = 0; gx <= 512; gx += 16) { nctx.beginPath(); nctx.moveTo(gx, 14); nctx.lineTo(gx, 118); nctx.stroke(); }
  for (let gy = 14; gy <= 118; gy += 16) { nctx.beginPath(); nctx.moveTo(0, gy); nctx.lineTo(512, gy); nctx.stroke(); }
  const netTex = new THREE.CanvasTexture(netCanvas);
  netTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(netTex);
  const netMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(6.82, 0.90),
    new THREE.MeshBasicMaterial({ map: netTex, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false })
  );
  netMesh.position.set(0, 1.88, 2.65);
  netMesh.userData.noAO = true;
  set.root.add(netMesh);

  // Giant Dynamic Arena Jumbotron / Scoreboard on North Wall
  const board = createBoard(set, {
    w: 4.80, h: 2.15, pos: [0, 3.65, -5.32], rotY: 0, theme: 'scoreboard', accent: '#f09436',
    tray: false, name: 'arena_scoreboard',
    initial: {
      title: 'TAIPEI PRO VOLLEYBALL · HOME ARENA',
      badge: 'HOME 2 : 0 AWAY',
      layout: 'metrics',
      metrics: [
        { label: 'HOME TEAM', value: '2', sub: 'Set 3 · 18-14', tone: 'ok' },
        { label: 'AWAY TEAM', value: '0', sub: 'Live Crowd 3 Tribes', tone: 'info' },
        { label: 'SHOWTIME', value: 'SET BREAK', sub: 'Cheer Stage Ready', tone: 'warn' },
      ],
    },
  });

  // 3 Color-Coded Spectator Bleacher Sections (North Side, seat top y = 0.45m, slim 0.40m depth -> 0 calf clips!)
  const sections = [
    { mark: 'standBlue', cx: -2.80, seatCol: 0x2e64a8, backCol: 0x20477a, label: 'BLUE · GAME FANS' },
    { mark: 'standPink', cx:  0.00, seatCol: 0xd9567c, backCol: 0xa6395a, label: 'PINK · CHEER FANS' },
    { mark: 'standGrey', cx:  2.80, seatCol: 0x76808e, backCol: 0x525a66, label: 'GREY · CASUAL FANS' },
  ];
  for (const s of sections) {
    // Flat bench seat at exact y = 0.45m, centered at z=-4.36 (front at -4.16, only 0.09m ahead of mark -> zero calf clips!)
    set.box(2.20, 0.45, 0.40, s.seatCol, [s.cx, 0, -4.36], {
      bevel: 0.02, bevelSeg: 1, collide: 'seat', occlude: false, name: `bleacher_${s.mark}`,
    });
    // Upper decorative back tier (well behind seated backs at z = -5.05)
    set.box(2.26, 1.15, 0.42, s.backCol, [s.cx, 0, -5.05], {
      bevel: 0.02, bevelSeg: 1, collide: 'solid', occlude: false, name: `bleacher_tier_${s.mark}`,
    });
    // Section banner plaque above rear tier
    const secSign = buildArtPlaque(set, [s.cx, 1.56, -5.22], 0, [s.label], {
      w: 1.95, h: 0.34, bg: '#182234', fg: '#ffffff', border: `#${s.seatCol.toString(16).padStart(6, '0')}`, size: 42,
    });
    disposables.push(secSign.tex);
    // Seated fan mark centered cleanly on 0.45m seat bench facing court (+Z)
    set.mark(s.mark, s.cx, -4.25, FACE.S, 0, { seated: true });
  }
  // Bleacher aisle stairs facing +Z toward court
  placeKit(set, 'mini-arena/stairs', [-1.40, 0, -4.55], { size: [0.56, 0.85, 1.05], stretch: true, rot: 0, tint: 0x627086, outline: false });
  placeKit(set, 'mini-arena/stairs', [1.40, 0, -4.55], { size: [0.56, 0.85, 1.05], stretch: true, rot: 0, tint: 0x627086, outline: false });

  // Sponsor Banners along North-West & North-East
  placeKit(set, 'mini-arena/banner', [-5.30, 0, -4.85], { size: [1.10, 2.20, 0.40], rot: 0, collide: 'solid', name: 'sponsor_banner_L' });
  placeKit(set, 'mini-arena/banner', [5.30, 0, -4.85], { size: [1.10, 2.20, 0.40], rot: 0, collide: 'solid', name: 'sponsor_banner_R' });
  const spBanner = buildArtPlaque(set, [-5.30, 1.50, -4.52], 0, ['HYDRATE PRO', 'SPORTS DRINK'], {
    w: 1.35, h: 0.52, bg: '#164e68', fg: '#ffffff', border: '#58d4f4', size: 42,
  });
  disposables.push(spBanner.tex);

  // Arena Media Desk on West Sideline (desk at x=-5.10, west edge -5.50; mark mediaDesk at -6.08 = 0.58m clearance!)
  buildOpenTable(set, {
    x: -5.10, z: 0.20, w: 0.80, d: 1.95, h: 0.76,
    woodHex: '#3e4e68', legColor: 0x222836, name: 'arena_media_desk',
  });
  placeKit(set, 'furniture-kit/laptop', [-5.08, 0.76, -0.25], { size: [0.36, null, null], rot: -90, outline: false });
  placeKit(set, 'furniture-kit/computerScreen', [-5.06, 0.76, 0.45], { size: [0.50, null, null], rot: -90, outline: false });
  placeKit(set, 'food-kit/soda', [-5.12, 0.76, 0.90], { size: [null, 0.16, null], outline: false });
  placeSeat(set, 'mediaDesk', 'furniture-kit/chairModernCushion', [-6.08, 0, 0.20], FACE.E, { swivel: false, tint: 0x334768 });

  // Ticket Booth (South-West Concourse)
  placeKit(set, 'mini-arcade/ticket-machine', [-5.90, 0, 3.85], { size: [0.95, 1.95, 0.92], rot: 90, collide: 'solid', name: 'ticket_machine' });
  placeKit(set, 'city-kit-commercial/detail-awning', [-5.45, 2.05, 3.85], { size: [1.45, null, null], rot: 90, outline: false });
  placeKit(set, 'mini-shop/fence', [-5.20, 0, 4.75], { size: [1.30, 0.82, 0.22], rot: 0, collide: 'solid', name: 'ticket_rail' });
  placeKit(set, 'mini-arcade/vending-machine', [-3.40, 0, 4.95], { size: [0.96, 1.85, 0.86], rot: 180, collide: 'solid', name: 'arena_vending' });
  const tktPlaque = buildArtPlaque(set, [-5.90, 2.55, 3.85], 90, ['TICKETS', 'HOME ARENA'], {
    w: 1.25, h: 0.42, bg: '#d9534f', fg: '#ffffff', border: '#ffd26a', size: 48,
  });
  disposables.push(tktPlaque.tex);

  // Team Bench on East Sideline (seats at exact y = 0.447m, facing -X toward court!)
  const teamBench = placeKit(set, 'furniture-kit/benchCushion', [5.46, 0, 0.0], {
    size: [2.25, 0.86, 0.52], stretch: true, zScale: 0.84, rot: FACE.W,
    tint: 0x2f5d8a, collide: false, occlude: false, name: 'team_bench',
  });
  set.colliderBox([5.15, 0, -1.15], [5.75, 0.46, 1.15], 'seat', 'team_bench');
  set.mark('benchL', 5.35, -0.58, FACE.W, 0, { seated: true, seatObj: teamBench });
  set.mark('benchR', 5.35, 0.58, FACE.W, 0, { seated: true, seatObj: teamBench });

  // Water cooler table & sports bottles next to team bench
  set.box(0.56, 0.72, 0.56, 0x3b485e, [5.85, 0, 1.85], { name: 'cooler_stand', bevel: 0.02 });
  placeKit(set, 'q/survival__WaterBottle_1', [5.78, 0.72, 1.75], { size: [null, 0.24, null], outline: false });
  placeKit(set, 'q/survival__WaterBottle_1', [5.95, 0.72, 1.94], { size: [null, 0.24, null], outline: false });
  placeKit(set, 'food-kit/hot-dog', [2.85, 0.46, -4.16], { size: [0.22, null, null], rot: 25, outline: false }); // Grey-section snack detail

  // Speaker Stacks, Trophies & Structural Arena Columns
  for (const [sx, sz, r] of [[-6.25, -4.65, 35], [6.25, -4.65, -35], [-6.25, 2.25, 115], [6.25, 3.65, -135]]) {
    placeKit(set, 'furniture-kit/speaker', [sx, 0, sz], { size: [0.58, 1.72, 0.54], rot: r, collide: 'solid', name: 'arena_speaker' });
  }
  for (const [tx, tz] of [[-4.45, -4.75], [4.45, -4.75]]) {
    set.box(0.68, 0.88, 0.68, 0x303c54, [tx, 0, tz], { bevel: 0.02, name: 'trophy_plinth' });
    placeKit(set, 'mini-arena/trophy', [tx, 0.88, tz], { size: [null, 0.58, null], outline: false });
  }
  for (const cx of [-6.45, 6.45]) {
    placeKit(set, 'mini-shop/column', [cx, 0, -2.25], { size: [0.56, 4.4, 0.56], collide: 'solid', name: 'arena_col', outline: false });
  }

  // Energetic Stadium Lighting (face-safe across court, stands, media desk & bench!)
  const lamps = [
    set.light('point', 0xfff8ea, 1.95, [0, 4.8, 0.5], { distance: 18, decay: 1.1 }),
    set.light('point', 0xfff0d4, 1.55, [-3.6, 3.6, 1.5], { distance: 13, decay: 1.2 }),
    set.light('point', 0xfff0d4, 1.55, [3.6, 3.6, 1.5], { distance: 13, decay: 1.2 }),
    set.light('point', 0xe6f0ff, 1.50, [0, 3.4, -3.5], { distance: 12, decay: 1.2 }),
    set.light('point', 0xffeacc, 1.25, [-4.8, 2.8, 3.5], { distance: 9.5, decay: 1.3 }),
  ];

  // Remaining Standing Marks
  set.mark('courtCenter', 0, 0.35, FACE.S);
  set.mark('courtL', -2.20, 0.40, FACE.E);
  set.mark('courtR', 2.20, 0.40, FACE.W);
  set.mark('sidelineL', -3.80, 2.00, 75);
  set.mark('sidelineC', 0, 3.65, FACE.N);
  set.mark('sidelineR', 3.80, 2.00, -75);
  set.mark('ticketBooth', -4.55, 3.80, FACE.E);

  const camBounds = set.setCamBounds({
    minX: -6.55, maxX: 6.55, minY: 0.6, maxY: 4.8, minZ: -5.05, maxZ: 5.05,
  });

  const setMood = makeMoodController(stage, { defaultMood: 'arena', lamps });
  setMood(opts.mood || 'arena');

  return {
    id: 'volleyballArena',
    root: set.root,
    marks: set.marks,
    camBounds,
    defaultCam: { pos: [-3.2, 3.25, 4.65], look: [0.4, 1.40, -2.0], fov: 46 },
    board,
    board2: null,
    anim: set.anim,
    update: (t, dt) => set.update(t, dt),
    setMood,
    dispose() {
      board.dispose();
      for (const d of disposables) d?.dispose?.();
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SET 7: loungeHotel — Performers' Backstage Lounge / Hotel (7.5m x 6.5m)
// ═══════════════════════════════════════════════════════════════════════════
const KIT_LOUNGE = [
  'furniture-kit/loungeSofa',
  'furniture-kit/loungeChair',
  'furniture-kit/pillowBlue',
  'furniture-kit/pillow',
  'furniture-kit/sideTableDrawers',
  'furniture-kit/kitchenCoffeeMachine',
  'furniture-kit/lampRoundFloor',
  'furniture-kit/lampWall',
  'furniture-kit/pottedPlant',
  'furniture-kit/plantSmall1',
  'furniture-kit/rugRounded',
  'food-kit/cup-tea',
  'food-kit/cup-coffee',
  'q/Vase',
  'q/survival__WaterBottle_1',
];

async function buildLoungeHotel(stage, opts = {}) {
  await preloadKit(KIT_LOUNGE);
  const set = new SetBuilder(stage);
  const disposables = [];
  const shell = buildRoomShell(set, {
    w: 7.5,
    d: 6.5,
    h: 5.0,
    floorMap: woodPlankTexture(4, 3.5, '#b68960'),
    wallHex: '#f5ede0',
    wainscotColor: 0xe3d6c2,
    trimColor: 0x73563c,
    windowWall: 'W',
    windowSpan: [-1.2, 1.6],
    windowY: [0.92, 2.80],
    doorX: 2.55,
    disposables,
  });

  cityBackdrop(set, {
    radius: [18, 56],
    count: 28,
    baseY: -12,
    keep: [{ x0: -10, x1: 12, z0: -10, z1: 10 }],
    seed: 77,
    night: opts.mood === 'night',
  });

  // Soft Lounge Rug
  placeKit(set, 'furniture-kit/rugRounded', [-0.2, 0.012, -0.15], {
    size: [4.2, 0.02, 3.4], stretch: true, tint: 0xd9c8b4, outline: false, noShadow: true, name: 'lounge_rug',
  });

  // Plush Wide Sofa (centered at x=0, z=-1.56; exact seatY = 0.44m, facing +Z!)
  const sofa = placeKit(set, 'furniture-kit/loungeSofa', [0, 0, -1.56], {
    size: [2.42, 0.88, 0.78], stretch: true, zScale: 0.80, rot: FACE.S,
    tint: 0x5c758a, collide: false, occlude: false, name: 'lounge_sofa',
  });
  set.colliderBox([-1.24, 0, -1.90], [1.24, 0.46, -1.24], 'seat', 'lounge_sofa');
  set.mark('sofaL', -0.58, -1.43, FACE.S, 0, { seated: true, seatObj: sofa });
  set.mark('sofaR',  0.58, -1.43, FACE.S, 0, { seated: true, seatObj: sofa });
  // Decorative pillows tucked neatly at far outer sofa armrests (never touching seated actors)
  placeKit(set, 'furniture-kit/pillowBlue', [-1.02, 0.44, -1.62], { size: [0.28, null, null], rot: 22, outline: false });
  placeKit(set, 'furniture-kit/pillow', [1.02, 0.44, -1.62], { size: [0.28, null, null], rot: -22, outline: false });

  // Cozy Lounge Armchair (facing +X toward coffee table & sofa!)
  placeSeat(set, 'armchair', 'furniture-kit/loungeChair', [-2.22, 0, 0.15], FACE.E, {
    swivel: false, tint: 0xc27b5c,
  });

  // Low Walnut Coffee Table at (0, 0.15) (1.25m clear of sofa, 1.55m clear of armchair!)
  buildOpenTable(set, {
    x: 0, z: 0.15, w: 1.28, d: 0.68, h: 0.44, topThick: 0.045,
    woodHex: '#8d5f3c', legColor: 0x3b312b, name: 'lounge_coffee_table',
  });
  placeKit(set, 'q/Vase', [0.02, 0.44, 0.12], { size: [null, 0.24, null], outline: false });
  placeKit(set, 'q/survival__WaterBottle_1', [-0.36, 0.44, 0.02], { size: [null, 0.22, null], outline: false });
  placeKit(set, 'q/survival__WaterBottle_1', [0.38, 0.44, 0.26], { size: [null, 0.22, null], outline: false });
  placeKit(set, 'food-kit/cup-tea', [-0.26, 0.44, 0.30], { size: [null, 0.10, null], outline: false });
  placeKit(set, 'food-kit/cup-tea', [0.28, 0.44, -0.02], { size: [null, 0.10, null], outline: false });

  // Dynamic 12-Hour Rest / Backstage Policy Board on North Wall
  const board = createBoard(set, {
    w: 2.55, h: 1.28, pos: [0, 1.88, -3.16], rotY: 0, theme: 'whiteboard', accent: '#2d8a68',
    name: 'lounge_rest_board',
    initial: {
      title: 'PERFORMER WELFARE · 12-HOUR REST RULE',
      badge: 'RED LINE',
      layout: 'bullets',
      bullets: ['Minimum 12 Hours Between Night Finish & Next Call', '72-Hour Written Notice for Any Schedule Change'],
    },
  });

  // Backstage Lighted Vanity Mirror + Slim Console Shelf on East Wall (faces -X toward standMirror!)
  const vanity = buildStandingMirror(set, [3.65, 0.72, -0.60], -90, 1.15, 1.25, true);
  disposables.push(vanity.tex);
  set.box(0.36, 0.74, 1.38, 0x8e6644, [3.50, 0, -0.60], { bevel: 0.02, name: 'vanity_console' });
  placeKit(set, 'furniture-kit/plantSmall1', [3.48, 0.74, -1.10], { size: [null, 0.22, null], outline: false });

  // Coffee Bar Station, Travel Suitcases, Floor Lamps, Plants
  placeKit(set, 'furniture-kit/sideTableDrawers', [-3.28, 0, -2.05], { size: [1.05, 0.78, 0.48], rot: 90, collide: 'solid', name: 'lounge_coffee_bar' });
  placeKit(set, 'furniture-kit/kitchenCoffeeMachine', [-3.25, 0.78, -2.18], { size: [null, 0.34, null], rot: 90, outline: false });
  placeKit(set, 'food-kit/cup-coffee', [-3.22, 0.78, -1.78], { size: [null, 0.11, null], outline: false });
  buildSuitcase(set, [-3.18, 0, 2.20], 24, 0xd45b76, 0.94);
  buildSuitcase(set, [-2.55, 0, 2.70], -12, 0x3b5878, 0.80);

  for (const lx of [-2.15, 2.15]) {
    placeKit(set, 'furniture-kit/lampRoundFloor', [lx, 0, -2.65], { size: [null, 1.65, null], collide: 'solid', name: 'lounge_lamp' });
    buildWarmLampGlow(set, [lx, 1.50, -2.65], 0xffe2a4, 0.065);
  }
  placeKit(set, 'furniture-kit/lampWall', [3.62, 2.35, 1.10], { size: [0.34, null, null], rot: -90, outline: false });
  placeKit(set, 'furniture-kit/pottedPlant', [3.22, 0, -2.68], { size: [null, 1.32, null], collide: 'solid', name: 'lounge_plant_ne', outline: false });
  placeKit(set, 'furniture-kit/pottedPlant', [-1.05, 0, 2.75], { size: [null, 1.15, null], collide: 'solid', name: 'lounge_plant_s', outline: false });

  buildPendantLamp(set, [0, 3.55, 0.0], 0x8a6d52);
  const lamps = [
    set.light('point', 0xffebd0, 1.55, [0, 2.95, 0.25], { distance: 11, decay: 1.3 }),
    set.light('point', 0xffe0b2, 1.25, [-1.9, 2.35, -0.4], { distance: 8.5, decay: 1.35 }),
    set.light('point', 0xffe8c6, 1.25, [2.1, 2.45, -0.6], { distance: 8.5, decay: 1.35 }),
  ];

  // Remaining Standing Marks
  set.mark('standCenter', 0.20, 1.65, FACE.N);
  set.mark('standMirror', 2.45, -0.60, FACE.E);
  set.mark('standSide', -1.80, 1.80, 62);
  set.mark('doorway', 2.55, 2.30, FACE.N);

  const setMood = makeMoodController(stage, { defaultMood: 'day', lamps, windowGlassMats: shell.windowGlassMats });
  setMood(opts.mood || 'day');

  return {
    id: 'loungeHotel',
    root: set.root,
    marks: set.marks,
    camBounds: shell.camBounds,
    defaultCam: { pos: [2.45, 1.95, 2.50], look: [-0.2, 1.05, -0.65], fov: 43 },
    board,
    board2: null,
    anim: set.anim,
    update: (t, dt) => set.update(t, dt),
    setMood,
    dispose() {
      board.dispose();
      for (const d of disposables) d?.dispose?.();
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SET 8: restaurant — Taipei Evening Restaurant (7.5m x 6.5m)
// ═══════════════════════════════════════════════════════════════════════════
const KIT_RESTAURANT = [
  'furniture-kit/chairCushion',
  'furniture-kit/benchCushion',
  'furniture-kit/bookcaseClosed',
  'furniture-kit/lampWall',
  'furniture-kit/pottedPlant',
  'furniture-kit/rugRound',
  'food-kit/plate-dinner',
  'food-kit/bowl-soup',
  'food-kit/glass-wine',
  'food-kit/wine-red',
  'food-kit/utensil-fork',
  'food-kit/utensil-knife',
  'q/Vase2',
  'q/medievaldungeon__Candle',
];

async function buildRestaurant(stage, opts = {}) {
  await preloadKit(KIT_RESTAURANT);
  const set = new SetBuilder(stage);
  const disposables = [];
  const shell = buildRoomShell(set, {
    w: 7.5,
    d: 6.5,
    h: 5.0,
    floorMap: woodPlankTexture(4, 3.5, '#7c5338'),
    wallHex: '#e6d6c2',
    wainscotColor: 0x6b3a34,
    trimColor: 0x4b2c22,
    windowWall: 'N',
    windowSpan: [-2.4, 2.4],
    windowY: [0.90, 2.88],
    doorX: 2.55,
    beamColor: 0x523626,
    disposables,
  });

  // Glittering Taipei Night Skyline outside the panoramic north restaurant window
  cityBackdrop(set, {
    radius: [18, 66],
    count: 42,
    baseY: -14,
    keep: [{ x0: -10, x1: 10, z0: -10, z1: 12 }],
    seed: 88,
    night: true,
  });

  placeKit(set, 'furniture-kit/rugRound', [0, 0.012, 0.15], {
    size: [3.2, 0.02, 3.2], stretch: true, tint: 0x8f4448, outline: false, noShadow: true, name: 'dinner_rug',
  });

  // Clothed Dining Table for Two at (0, 0.15): x in [-0.65, 0.65], z in [-0.33, 0.63]
  buildOpenTable(set, {
    x: 0, z: 0.15, w: 1.30, d: 0.96, h: 0.76,
    clothColor: 0xf7f0e4, legColor: 0x4a2f22, name: 'dining_table',
  });

  // Rich Tableware & Flickering Candlelight Centerpiece
  placeKit(set, 'food-kit/plate-dinner', [-0.36, 0.76, 0.15], { size: [0.28, null, null], outline: false });
  placeKit(set, 'food-kit/plate-dinner', [ 0.36, 0.76, 0.15], { size: [0.28, null, null], outline: false });
  placeKit(set, 'food-kit/bowl-soup', [-0.26, 0.76, 0.38], { size: [0.16, null, null], outline: false });
  placeKit(set, 'food-kit/bowl-soup', [ 0.26, 0.76, -0.08], { size: [0.16, null, null], outline: false });
  placeKit(set, 'food-kit/glass-wine', [-0.24, 0.76, -0.08], { size: [null, 0.19, null], tint: 0xd8eaf6, outline: false });
  placeKit(set, 'food-kit/glass-wine', [ 0.24, 0.76, 0.38], { size: [null, 0.19, null], tint: 0xd8eaf6, outline: false });
  placeKit(set, 'food-kit/wine-red', [0.06, 0.76, -0.18], { size: [null, 0.28, null], outline: false });
  placeKit(set, 'food-kit/utensil-fork', [-0.36, 0.765, 0.33], { size: [0.17, 0.17, 0.17], rot: 90, outline: false });
  placeKit(set, 'food-kit/utensil-knife', [0.36, 0.765, -0.03], { size: [0.17, 0.17, 0.17], rot: -90, outline: false });
  placeKit(set, 'q/Vase2', [-0.08, 0.76, 0.34], { size: [null, 0.22, null], outline: false });
  placeKit(set, 'q/medievaldungeon__Candle', [0.0, 0.76, 0.14], { size: [null, 0.22, null], outline: false });

  // Animated Warm Dinner Candle Flame
  const flame = buildWarmLampGlow(set, [0.0, 1.00, 0.14], 0xffcc66, 0.028);
  const candleLight = set.light('point', 0xffbe68, 1.05, [0, 1.15, 0.15], { distance: 4.8, decay: 1.5 });
  set.onFrame((t) => {
    const f = 1 + Math.sin(t * 9.5) * 0.08 + Math.cos(t * 14.2) * 0.05;
    flame.scale.set(f, 1.25 * f, f);
    candleLight.intensity = 0.95 + Math.sin(t * 7.8) * 0.12;
  });

  // 2 Generously-Spaced Dining Chairs (0.60m from table edge!)
  placeSeat(set, 'dinnerL', 'furniture-kit/chairCushion', [-1.25, 0, 0.15], FACE.E, { swivel: false, tint: 0x7d3b3e });
  placeSeat(set, 'dinnerR', 'furniture-kit/chairCushion', [ 1.25, 0, 0.15], FACE.W, { swivel: false, tint: 0x7d3b3e });

  // Background Intimate Booth (NW Corner)
  const booth = placeKit(set, 'furniture-kit/benchCushion', [-2.55, 0, -2.02], {
    size: [1.55, 0.86, 0.52], stretch: true, zScale: 0.82, rot: FACE.S,
    tint: 0x7d3b3e, collide: false, occlude: false, name: 'dinner_booth',
  });
  set.colliderBox([-3.34, 0, -2.30], [-1.76, 0.46, -1.74], 'seat', 'dinner_booth');
  set.mark('boothBack', -2.55, -1.90, FACE.S, 0, { seated: true, seatObj: booth });
  buildOpenTable(set, {
    x: -2.55, z: -0.95, w: 0.95, d: 0.72, h: 0.74,
    clothColor: 0xf5ede0, legColor: 0x4a2f22, name: 'booth_table',
  });
  placeKit(set, 'q/medievaldungeon__Candle', [-2.55, 0.74, -0.95], { size: [null, 0.18, null], outline: false });
  buildWarmLampGlow(set, [-2.55, 0.94, -0.95], 0xffcc66, 0.022);

  // Entryway Mark + Hostess Menu Stand + Wine Cabinet + Wall Sconces + Plants
  set.mark('standEntry', 2.55, 2.05, FACE.W);
  placeKit(set, 'furniture-kit/bookcaseClosed', [-3.35, 0, 0.85], { size: [0.95, 1.85, 0.48], rot: 90, collide: 'solid', name: 'wine_cabinet' });
  for (const [wx, wz, r] of [[-3.62, -0.8, 90], [-3.62, 2.0, 90], [3.62, -1.8, -90], [3.62, 1.2, -90]]) {
    placeKit(set, 'furniture-kit/lampWall', [wx, 2.18, wz], { size: [0.34, null, null], rot: r, outline: false });
    buildWarmLampGlow(set, [wx + (r > 0 ? 0.12 : -0.12), 2.18, wz], 0xffd690, 0.045);
  }
  for (const [px, pz, h] of [[3.22, -2.68, 1.42], [-3.22, 2.68, 1.32], [1.15, 2.75, 1.15]]) {
    placeKit(set, 'furniture-kit/pottedPlant', [px, 0, pz], { size: [null, h, null], collide: 'solid', name: 'rest_plant', outline: false });
  }

  // Discreet Framed Bistro Board on East Wall
  const board = createBoard(set, {
    w: 1.85, h: 0.96, pos: [3.65, 1.80, -0.45], rotY: -90, theme: 'tv', accent: '#d97706',
    tray: false, name: 'restaurant_board',
    initial: {
      title: 'TAIPEI EVENING DINNER · DEC 9',
      badge: 'PRIVATE TABLE',
      layout: 'bullets',
      bullets: ['Informal Pressure Outside Official Channels', 'Renewal Fear vs. Written Communication Rules'],
    },
  });

  buildPendantLamp(set, [0, 3.25, 0.15], 0x5c3228, 0xffd68e);
  const lamps = [
    set.light('point', 0xffdfae, 1.55, [0, 2.85, 0.45], { distance: 10.5, decay: 1.25 }),
    set.light('point', 0xffe4be, 1.30, [-1.45, 2.25, 1.0], { distance: 8.5, decay: 1.3 }),
    set.light('point', 0xffe4be, 1.30, [ 1.45, 2.25, 1.0], { distance: 8.5, decay: 1.3 }),
  ];

  const setMood = makeMoodController(stage, { defaultMood: 'warmDinner', lamps, windowGlassMats: shell.windowGlassMats });
  setMood(opts.mood || 'warmDinner');

  return {
    id: 'restaurant',
    root: set.root,
    marks: set.marks,
    camBounds: shell.camBounds,
    defaultCam: { pos: [0.35, 1.85, 2.75], look: [0, 1.05, 0.05], fov: 42 },
    board,
    board2: null,
    anim: set.anim,
    update: (t, dt) => set.update(t, dt),
    setMood,
    dispose() {
      board.dispose();
      for (const d of disposables) d?.dispose?.();
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SET 9: yzuClassroom — YZU CM108G Seminar Studio (9m x 7.5m)
// ═══════════════════════════════════════════════════════════════════════════
const KIT_CLASSROOM = [
  'furniture-kit/chairModernCushion',
  'furniture-kit/laptop',
  'furniture-kit/books',
  'furniture-kit/lampSquareCeiling',
  'furniture-kit/pottedPlant',
  'furniture-kit/coatRackStanding',
  'food-kit/cup-coffee',
  'q/BookCaseLargeBooks',
  'q/survival__WaterBottle_1',
  'nature-kit/tree_oak',
  'nature-kit/plant_bushDetailed',
];

async function buildYzuClassroom(stage, opts = {}) {
  await preloadKit(KIT_CLASSROOM);
  const set = new SetBuilder(stage);
  const disposables = [];
  const shell = buildRoomShell(set, {
    w: 9.0,
    d: 7.5,
    h: 5.0,
    floorMap: woodPlankTexture(4.5, 3.8, '#c69d6e'),
    wallHex: '#f5f0e6',
    wainscotColor: 0xdecbb0,
    trimColor: 0x7a593a,
    windowWall: 'W',
    windowSpan: [-1.8, 2.2],
    windowY: [0.95, 2.95],
    doorX: 3.45,
    disposables,
  });

  // Sunlit YZU Campus Courtyard Trees Outside West Window
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2),
    toon(0x88a262)
  );
  lawn.position.set(-22, -0.05, 0);
  set.root.add(lawn);
  for (const [tx, tz, th, r] of [[-8.5, -2.5, 5.4, 20], [-10.2, 1.5, 6.2, 115], [-8.0, 4.2, 4.8, 210]]) {
    placeKit(set, 'nature-kit/tree_oak', [tx, 0, tz], { size: [null, th, null], rot: r, outline: false });
  }
  for (const [bx, bz] of [[-6.8, -1.0], [-7.2, 2.4]]) {
    placeKit(set, 'nature-kit/plant_bushDetailed', [bx, 0, bz], { size: [null, 1.4, null], outline: false });
  }

  // Warm Acoustic Wood Paneling on East Wall
  for (let ez = -3.1; ez <= 2.6; ez += 0.34) {
    set.box(0.04, 2.45, 0.14, 0xb58658, [4.46, 1.05, ez], { collide: false, occlude: false, outline: false });
  }

  // Giant Dynamic Presentation Screen on North Wall (center-right)
  const board = createBoard(set, {
    w: 3.45, h: 1.72, pos: [0.75, 1.92, -3.65], rotY: 0, theme: 'whiteboard', accent: '#2f5d8a',
    name: 'yzu_main_screen',
    initial: {
      title: 'YZU CM108G · BECOME JUDY',
      badge: 'MANAGEMENT',
      layout: 'bullets',
      bullets: ['From One Person to a Company (Weeks 1-18)', 'POLC · PDCA · Five Business Functions'],
    },
  });

  // Classic YZU Green Chalkboard on North-West Wall
  const board2 = createBoard(set, {
    w: 2.35, h: 1.28, pos: [-2.70, 1.84, -3.65], rotY: 0, theme: 'chalkboard', accent: '#f0c458',
    name: 'yzu_chalkboard',
    initial: {
      title: 'CM108G · CORE LENS',
      badge: 'YZU',
      layout: 'bullets',
      bullets: ['Plan · Organize · Lead · Control', 'Facts before Inferences'],
    },
  });

  // Sculpted Wooden Lecture Podium (placed at x=0.92, z=-1.72 — cleanly beside Prof. Wu at podium (0, -1.30)!)
  const podGrp = new THREE.Group();
  podGrp.position.set(0.92, 0, -1.72);
  podGrp.rotation.y = THREE.MathUtils.degToRad(-12);
  set.root.add(podGrp);
  set.box(0.68, 1.04, 0.46, 0x865c3a, [0, 0, 0], { parent: podGrp, bevel: 0.02, bevelSeg: 1, collide: false, occlude: false, name: 'podium_body' });
  set.box(0.76, 0.06, 0.54, 0x6b472b, [0, 1.04, 0.02], { parent: podGrp, bevel: 0.015, bevelSeg: 1, collide: false, occlude: false });
  set.colliderBox([0.52, 0, -2.02], [1.32, 1.12, -1.42], 'solid', 'podium_lectern');
  placeKit(set, 'furniture-kit/laptop', [0.88, 1.10, -1.74], { size: [0.34, null, null], rot: 168, outline: false });
  placeKit(set, 'q/survival__WaterBottle_1', [1.14, 1.10, -1.64], { size: [null, 0.22, null], outline: false });

  // Tiered / Angled Student Seminar Desks (Row 1 at z ≈ 1.32; seats at z = 2.04-2.22 -> >=0.58m clearance!)
  buildOpenTable(set, {
    x: -1.62, z: 1.24, w: 2.24, d: 0.60, h: 0.76, rot: 10,
    woodHex: '#c9a170', legColor: 0x454d5c, name: 'student_desk_L',
  });
  buildOpenTable(set, {
    x: 1.62, z: 1.24, w: 2.24, d: 0.60, h: 0.76, rot: -10,
    woodHex: '#c9a170', legColor: 0x454d5c, name: 'student_desk_R',
  });
  // Student Desktop Laptops, Notebooks & Coffee
  placeKit(set, 'furniture-kit/laptop', [-2.12, 0.76, 1.32], { size: [0.34, null, null], rot: 10, outline: false });
  placeKit(set, 'furniture-kit/books', [-1.06, 0.76, 1.14], { size: [null, 0.16, null], rot: 12, outline: false });
  placeKit(set, 'food-kit/cup-coffee', [-1.45, 0.76, 1.22], { size: [null, 0.10, null], outline: false });
  placeKit(set, 'furniture-kit/laptop', [1.08, 0.76, 1.14], { size: [0.34, null, null], rot: -10, outline: false });
  placeKit(set, 'furniture-kit/books', [2.14, 0.76, 1.32], { size: [null, 0.16, null], rot: -8, outline: false });
  placeKit(set, 'food-kit/cup-coffee', [1.66, 0.76, 1.22], { size: [null, 0.10, null], outline: false });

  // All 4 Seated Student Marks (fixed chairs, exact 0.447m seat height, >=0.60m from desks!)
  const sTint = 0x4f6d8c;
  placeSeat(set, 'seat1', 'furniture-kit/chairModernCushion', [-2.15, 0, 2.22], 170, { swivel: false, tint: sTint });
  placeSeat(set, 'seat2', 'furniture-kit/chairModernCushion', [-0.85, 0, 2.02], 175, { swivel: false, tint: sTint });
  placeSeat(set, 'seat3', 'furniture-kit/chairModernCushion', [ 0.85, 0, 2.02], -175, { swivel: false, tint: sTint });
  placeSeat(set, 'seat4', 'furniture-kit/chairModernCushion', [ 2.15, 0, 2.22], -170, { swivel: false, tint: sTint });

  // Decorative Rear Tier Riser + Seminar Bookshelf + Plants + Overhead Studio Lamps
  set.box(6.4, 0.22, 0.78, 0xb8966e, [-0.6, 0, 3.30], { bevel: 0.02, collide: 'solid', name: 'rear_tier' });
  placeKit(set, 'q/BookCaseLargeBooks', [4.02, 0, -1.35], { size: [0.46, 1.88, 1.62], rot: 0, collide: 'solid', name: 'yzu_bookcase' });
  placeKit(set, 'furniture-kit/coatRackStanding', [3.95, 0, 2.95], { size: [null, 1.78, null], collide: 'solid', name: 'yzu_coat_rack' });
  for (const [px, pz, h] of [[-4.02, -3.15, 1.45], [3.98, -3.15, 1.42], [-3.98, 3.10, 1.28]]) {
    placeKit(set, 'furniture-kit/pottedPlant', [px, 0, pz], { size: [null, h, null], collide: 'solid', name: 'yzu_plant', outline: false });
  }
  for (const [lx, lz] of [[-2.0, -1.2], [2.0, -1.2], [-2.0, 1.4], [2.0, 1.4]]) {
    placeKit(set, 'furniture-kit/lampSquareCeiling', [lx, 3.85, lz], { size: [null, 0.42, null], outline: false });
    buildWarmLampGlow(set, [lx, 3.84, lz], 0xfff5dc, 0.068);
  }

  // Sunlit Classroom Dust Motes
  addAtmosphericMotes(set, {
    count: 45, bounds: [[-3.8, 3.8], [0.7, 3.4], [-3.0, 2.8]],
    color: 0xfff5d6, size: 0.045, opacity: 0.25, drift: [0.04, 0.03, 0.01], seed: 909,
  });

  // Balanced Studio Lighting
  const lamps = [
    set.light('point', 0xfff5e2, 1.65, [0, 3.3, -0.8], { distance: 12, decay: 1.25 }),
    set.light('point', 0xffeed6, 1.35, [-2.2, 2.9, -1.8], { distance: 9.5, decay: 1.3 }),
    set.light('point', 0xffeed6, 1.35, [2.2, 2.9, -1.8], { distance: 9.5, decay: 1.3 }),
    set.light('point', 0xfff4e0, 1.30, [0, 3.0, 2.0], { distance: 10, decay: 1.3 }),
  ];

  // Remaining Standing Marks
  set.mark('podium', 0, -1.30, FACE.S);
  set.mark('boardSide', -2.15, -2.05, 24);
  set.mark('frontL', -1.85, 0.15, 165);
  set.mark('frontR',  1.85, 0.15, -165);

  const setMood = makeMoodController(stage, { defaultMood: 'morning', lamps, windowGlassMats: shell.windowGlassMats });
  setMood(opts.mood || 'morning');

  return {
    id: 'yzuClassroom',
    root: set.root,
    marks: set.marks,
    camBounds: shell.camBounds,
    defaultCam: { pos: [2.55, 2.15, 3.05], look: [-0.15, 1.35, -1.65], fov: 44 },
    board,
    board2,
    anim: set.anim,
    update: (t, dt) => set.update(t, dt),
    setMood,
    dispose() {
      board.dispose();
      board2.dispose();
      for (const d of disposables) d?.dispose?.();
    },
  };
}

// ── Public Factory ─────────────────────────────────────────────────────────

const BUILDERS = {
  judyOffice: buildJudyOffice,
  minaOffice: buildMinaOffice,
  accountingOffice: buildAccountingOffice,
  liaisonOffice: buildLiaisonOffice,
  meetingRoom: buildMeetingRoom,
  volleyballArena: buildVolleyballArena,
  loungeHotel: buildLoungeHotel,
  restaurant: buildRestaurant,
  yzuClassroom: buildYzuClassroom,
};

export async function buildSet(stage, setId, opts = {}) {
  const fn = BUILDERS[setId];
  if (!fn) {
    throw new Error(`[sets-cm108g] Unknown setId "${setId}". Valid sets: ${SET_IDS.join(', ')}`);
  }
  if (!stage.setRoot) stage.clearSet();
  const handle = await fn(stage, opts);
  handle?.root?.updateMatrixWorld?.(true);
  return handle;
}

export default { SET_IDS, buildSet };
