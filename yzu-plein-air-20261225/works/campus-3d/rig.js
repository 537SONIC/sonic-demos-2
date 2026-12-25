// 元智 3D 校園實驗室：通用體素角色骨架。
// 人形骨架沿用首頁 SONIC 角色的比例與步態（擺盪腳才彎膝、支撐腳伸直、擺手與異側腳同步），
// 讓每位角色只需描述服裝、道具與招牌動作。另附四足的草泥馬骨架。
// 角色面向本地 +Z，雙腳站在 y = 0，全高約 3.9 單位（場景中再縮放 0.9）。

import { blinkAt, blendGesture } from '../../components/sonic-voxel-campus-hero/models/sonic-avatar.js';

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const LEG = 1.5;

function makeKit(THREE) {
  const mats = new Map();
  const geoms = new Map();
  const mat = (color, { rough = .82, metal = 0, emissive = null, glow = 0, transparent = false, opacity = 1 } = {}) => {
    const key = [color, rough, metal, emissive, glow, opacity].join('|');
    if (!mats.has(key)) {
      mats.set(key, new THREE.MeshStandardMaterial({
        color, roughness: rough, metalness: metal,
        emissive: emissive ?? '#000000', emissiveIntensity: glow,
        transparent: transparent || opacity < 1, opacity,
      }));
    }
    return mats.get(key);
  };
  const box = (parent, size, position, material, cast = true) => {
    const key = size.join(',');
    if (!geoms.has(key)) geoms.set(key, new THREE.BoxGeometry(...size));
    const mesh = new THREE.Mesh(geoms.get(key), typeof material === 'string' ? mat(material) : material);
    mesh.position.set(...position);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const cyl = (parent, radius, height, position, material, segments = 10, cast = true) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), typeof material === 'string' ? mat(material) : material);
    mesh.position.set(...position);
    mesh.castShadow = cast;
    parent.add(mesh);
    return mesh;
  };
  const pivot = (parent, position, order = 'XYZ') => {
    const group = new THREE.Group();
    group.position.set(...position);
    group.rotation.order = order;
    parent.add(group);
    return group;
  };
  return { mat, box, cyl, pivot };
}

function makeShadow(THREE, root, radius = .95, sx = 1, sz = .8) {
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 24),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: .26, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .04;
  shadow.scale.set(sx, sz, 1);
  root.add(shadow);
  return shadow;
}

// 共用的人形動作；角色可再加入自己的招牌動作。
const BASE_ACTIONS = {
  wave: { duration: 2.6, label: '揮手打招呼', pose: ({ t, talk }) => ({ rShZ: -2.75, rShX: -.15, rElZ: Math.sin(t * 11) * .45, rElX: -.25, headZ: .12, headY: .12, mouth: talk, lShZ: .15 }) },
  point: { duration: 2.2, label: '指向看板', pose: ({ a, talk }) => ({ rShX: -1.52, rShZ: .05, rElX: 0, rElZ: 0, headX: -.05, lShX: .1, lShZ: .2, mouth: a > .3 && a < .8 ? talk : 0, lean: .05 }) },
  crossArms: {
    duration: 3.4, label: '雙手抱胸想一想',
    pose: ({ t }) => ({ lShX: -.42, lShZ: -.18, lElX: -1.62, lElY: -1.32, rShX: -.32, rShZ: .18, rElX: -1.78, rElY: 1.25, headX: -.04, headZ: Math.sin(t * 1.2) * .12, headY: Math.sin(t * .9) * .18, mouth: 0 }),
  },
  look: { duration: 2.8, label: '左右張望', pose: ({ a }) => { const yaw = a < .33 ? .6 : a < .66 ? -.6 : 0; return { headY: yaw, headX: -.05, torsoYaw: yaw * .2 }; } },
  hop: {
    duration: .9, label: '嚇了一跳',
    pose: ({ a, t }) => {
      const h = Math.sin(Math.PI * Math.min(1, a * 1.25));
      return { body: Math.max(0, h) * .9, lShZ: 1.1, rShZ: -1.1, lShX: -.3, rShX: -.3, lKnee: .8, rKnee: .8, lLeg: -.5, rLeg: -.5, eyesOpen: 1, mouth: 1, headY: a > .7 ? Math.sin(t * 22) * .25 : 0 };
    },
  },
  cheer: {
    duration: 1.6, label: '開心歡呼',
    pose: ({ a }) => { const jump = Math.abs(Math.sin(a * Math.PI * 2)); return { body: jump * .7, lShZ: 2.75, rShZ: -2.75, lElZ: -.2, rElZ: .2, lKnee: jump * .7, rKnee: jump * .7, lLeg: -jump * .4, rLeg: -jump * .4, mouth: 1, headX: -.18 }; },
  },
  stretch: { duration: 2.4, label: '伸個懶腰', pose: ({ a }) => ({ lShZ: 2.9, rShZ: -2.9, lElX: -.1, rElX: -.1, lean: -.1, headX: -.3, mouth: a > .3 && a < .7 ? 1 : 0, breathe: 1.03 }) },
  bow: { duration: 2.0, label: '鞠躬致意', pose: ({ a }) => { const k = Math.sin(Math.PI * a); return { lean: k * .55, headX: k * .3, lShX: -k * .2, rShX: -k * .2, lShZ: .05, rShZ: -.05 }; } },
};

const DISCRETE = ['mouth', 'eyesOpen', 'fingers'];

function runActionSystem(state, actions, pose, delta, hooks) {
  let progress = 0;
  if (state.action) {
    state.actionTime += delta;
    progress = state.actionTime / actions[state.action].duration;
    const effect = actions[state.action].effect;
    if (effect && !state.effectFired && progress >= effect.at) {
      state.effectFired = true;
      hooks.onEffect?.(effect.type, state.action);
    }
    if (progress >= 1) state.action = null;
  }
  const quick = state.action && actions[state.action]?.quick;
  state.weight = lerp(state.weight, state.action ? 1 : 0, Math.min(1, delta * (quick ? 18 : 8)));
  if (state.action || state.weight > .01) {
    const name = state.action || state.lastAction;
    if (name && actions[name]) {
      state.lastAction = name;
      const talk = Math.abs(Math.sin(state.time * 13)) > .35 ? 1 : 0;
      const override = actions[name].pose({ a: Math.min(1, progress), t: state.time, talk, base: pose });
      const w = ease(Math.min(1, state.weight));
      Object.entries(override).forEach(([key, value]) => {
        if (DISCRETE.includes(key)) {
          if (w > .5) pose[key] = value;
        } else {
          pose[key] = lerp(pose[key] ?? 0, value, w);
        }
      });
    }
  }
  return pose;
}

// ---------------------------------------------------------------------------
// 人形角色
// spec：{ colors: { skin, top, sleeve, longSleeve, waist, thigh, shin, shoe, sole, hand }, face: {...},
//         dress(kit) 加上服裝與道具, actions, float, calm, idle, stroll, click, collide }
export function createHumanoid(THREE, spec) {
  const kit = makeKit(THREE);
  const { mat, box, pivot } = kit;
  const c = { skin: '#f1c18e', top: '#4b4f55', sleeve: null, waist: null, thigh: null, shin: null, shoe: '#23262c', sole: '#d8d2c4', hand: null, eye: '#231a16', mouth: '#7c2a25', brow: '#2a1f18', ...spec.colors };
  const sleeve = c.sleeve ?? c.top;
  const thigh = c.thigh ?? '#2c3340';
  const shin = c.shin ?? thigh;
  const hand = c.hand ?? c.skin;

  const root = new THREE.Group();
  const body = pivot(root, [0, 0, 0]);
  const hips = pivot(body, [0, 1.5, 0]);

  const legs = {};
  [['right', -1], ['left', 1]].forEach(([name, side]) => {
    const hip = pivot(hips, [side * .26, 0, 0]);
    box(hip, [.44, .62, .48], [0, -.3, 0], thigh);
    const knee = pivot(hip, [0, -.6, 0]);
    box(knee, [.4, .66, .44], [0, -.33, 0], shin);
    const foot = pivot(knee, [0, -.66, 0]);
    box(foot, [.48, .2, .7], [0, -.14, .1], c.shoe);
    box(foot, [.5, .06, .74], [0, -.24, .1], c.sole, false);
    legs[name] = { hip, knee, foot, side };
  });
  box(hips, [1.0, .2, .64], [0, .05, 0], c.waist ?? thigh);

  const torso = pivot(hips, [0, .1, 0]);
  box(torso, [1.12, 1.12, .66], [0, .58, 0], c.top);
  box(torso, [.32, .2, .3], [0, 1.22, 0], c.neck ?? c.skin);

  const arms = {};
  [['right', -1], ['left', 1]].forEach(([name, side]) => {
    const shoulder = pivot(torso, [side * .7, 1.0, 0]);
    box(shoulder, [.4, .46, .5], [side * .02, -.16, 0], sleeve);
    box(shoulder, [.3, .26, .32], [0, -.5, 0], c.longSleeve ? sleeve : c.skin);
    const elbow = pivot(shoulder, [0, -.62, 0], 'YXZ');
    box(elbow, [.29, .4, .31], [0, -.18, 0], c.longSleeve ? sleeve : c.skin);
    const handPivot = pivot(elbow, [0, -.4, 0]);
    box(handPivot, [.31, .26, .33], [0, -.12, 0], hand);
    box(handPivot, [.08, .16, .1], [side * -.12, -.12, .19], hand, false);
    arms[name] = { shoulder, elbow, hand: handPivot, side };
  });

  const head = pivot(torso, [0, 1.3, .02]);
  box(head, [1.04, .98, .94], [0, .5, 0], c.headSkin ?? c.skin);
  [-1, 1].forEach((side) => box(head, [.1, .22, .18], [side * .54, .44, -.02], c.headSkin ?? c.skin));
  const f = { eyeY: .57, eyeX: .23, browY: .73, mouthY: .25, eyeStyle: 'dot', ...spec.face };
  const eyesNormal = new THREE.Group();
  const eyesWide = new THREE.Group();
  head.name = 'avatar-head';
  eyesNormal.name = 'eyes-normal';
  eyesWide.name = 'eyes-wide';
  head.add(eyesNormal, eyesWide);
  [-1, 1].forEach((side) => {
    const ex = side * f.eyeX;
    if (f.eyeStyle === 'smile') {
      box(eyesNormal, [.13, .05, .03], [ex, f.eyeY + .02, .475], c.eye, false);
      box(eyesNormal, [.06, .05, .03], [ex - .085, f.eyeY - .01, .475], c.eye, false);
      box(eyesNormal, [.06, .05, .03], [ex + .085, f.eyeY - .01, .475], c.eye, false);
    } else if (f.eyeStyle === 'calm') {
      box(eyesNormal, [.16, .05, .03], [ex, f.eyeY, .475], c.eye, false);
    } else if (f.eyeStyle === 'phoenix') {
      const e = box(eyesNormal, [.2, .06, .03], [ex, f.eyeY, .475], c.eye, false);
      e.rotation.z = side * -.22;
    } else if (f.eyeStyle === 'kohl') {
      box(eyesNormal, [.13, .12, .03], [ex, f.eyeY, .475], c.eye, false);
      box(eyesNormal, [.12, .04, .03], [ex + side * .12, f.eyeY - .03, .475], c.eye, false);
    } else {
      box(eyesNormal, [.11, .14, .03], [ex, f.eyeY, .475], c.eye, false);
      box(eyesNormal, [.04, .04, .02], [ex + .03, f.eyeY + .03, .49], '#ffffff', false);
    }
    box(eyesWide, [.15, .18, .03], [ex, f.eyeY, .475], c.eye, false);
    box(eyesWide, [.05, .05, .02], [ex + .03, f.eyeY + .04, .49], '#ffffff', false);
    if (f.brow !== false) {
      const brow = box(head, [.26, f.browThick ?? .06, .04], [ex, f.browY, .48], c.brow, false);
      brow.rotation.z = side * (f.browTilt ?? 0);
    }
    if (f.blush) box(head, [.15, .07, .02], [side * .33, .36, .475], f.blush, false);
  });
  eyesWide.visible = false;
  box(head, [.13, .13, .1], [0, .44, .51], c.nose ?? c.headSkin ?? c.skin, false);
  const mouthClosed = new THREE.Group();
  const mouthOpen = new THREE.Group();
  head.add(mouthClosed, mouthOpen);
  // 嘴型隨口鼻或鬍鬚的正面前移，避免做表情時藏進飾物。
  const lip = f.mouthZ ?? .475;
  mouthClosed.position.z = lip - .475;
  box(mouthClosed, [.26, .05, .03], [0, f.mouthY, .475], c.mouth, false);
  if (f.smile !== false) {
    box(mouthClosed, [.06, .05, .03], [-.15, f.mouthY + .02, .475], c.mouth, false);
    box(mouthClosed, [.06, .05, .03], [.15, f.mouthY + .02, .475], c.mouth, false);
  }
  mouthOpen.position.set(0, f.mouthY + .01, lip);
  box(mouthOpen, [.3, .15, .03], [0, -.02, 0], c.mouth, false);
  box(mouthOpen, [.24, .045, .035], [0, .04, .002], '#fbf6ee', false);
  mouthOpen.visible = false;

  const shadow = makeShadow(THREE, root);
  const hooks = { updates: [], onEffect: null };
  const extras = {};
  spec.dress?.({ THREE, ...kit, root, body, hips, torso, head, arms, legs, extras, onUpdate: (fn) => hooks.updates.push(fn) });

  const actions = { ...BASE_ACTIONS, ...(spec.actions ?? {}) };
  const state = { mode: 'idle', speed: 1, phase: 0, action: null, actionTime: 0, weight: 0, lookYaw: 0, time: 0, walkBlend: 0, dragBlend: 0, effectFired: false };

  function idlePose() {
    const t = state.time;
    return {
      body: 0, lean: 0, torsoYaw: 0, breathe: 1 + Math.sin(t * 1.8) * .012, spin: 0, flip: 0, prop: 0,
      headX: Math.sin(t * .7) * .03, headY: state.lookYaw, headZ: 0,
      lShX: 0, lShZ: .1 + Math.sin(t * 1.8) * .02, lElX: -.12, lElY: 0, lElZ: 0,
      rShX: 0, rShZ: -.1 - Math.sin(t * 1.8) * .02, rElX: -.12, rElY: 0, rElZ: 0,
      lLeg: 0, rLeg: 0, lKnee: 0, rKnee: 0, lFoot: 0, rFoot: 0,
      mouth: 0, eyesOpen: 0, fingers: 0,
      ...(spec.restPose ?? {}),
    };
  }
  function walkPose() {
    const p = idlePose();
    const run = state.speed > 2.2;
    const s = Math.sin(state.phase);
    const cph = Math.cos(state.phase);
    const amp = (run ? .72 : .46) * (spec.stride ?? 1);
    const knee = run ? 1.45 : .95;
    p.lLeg = s * amp;
    p.rLeg = -s * amp;
    p.lKnee = Math.max(0, cph) * knee + .05;
    p.rKnee = Math.max(0, -cph) * knee + .05;
    const stance = cph > 0 ? p.rLeg : p.lLeg;
    p.body = LEG * (Math.cos(stance) - 1) + (run ? Math.abs(cph) * .12 : 0);
    p.lFoot = (p.lLeg - p.lKnee) * .85 - (cph > 0 ? .15 : 0);
    p.rFoot = (p.rLeg - p.rKnee) * .85 - (cph < 0 ? .15 : 0);
    const swing = spec.armSwing ?? 1;
    p.lShX = -p.rLeg * (run ? 1.1 : .85) * swing;
    p.rShX = -p.lLeg * (run ? 1.1 : .85) * swing;
    p.lShZ = .12;
    p.rShZ = -.12;
    p.lElX = run ? -1.35 : -.28 - Math.max(0, s) * .25;
    p.rElX = run ? -1.35 : -.28 - Math.max(0, -s) * .25;
    p.lean = run ? .22 : .05;
    p.torsoYaw = s * (run ? .14 : .08);
    p.headY = -s * .05;
    p.headX = run ? -.12 : -.02;
    p.breathe = 1;
    spec.walkPose?.(p, { s, c: cph, run });
    return p;
  }
  function dragPose() {
    const t = state.time;
    const p = idlePose();
    if (spec.calm) {
      // 端莊的角色被拖起時只是輕輕飄起、雙手微張
      p.body = .5 + Math.sin(t * 2) * .06;
      p.lShZ = .55;
      p.rShZ = -.55;
      p.lKnee = .25;
      p.rKnee = .25;
      return p;
    }
    const s = Math.sin(t * 9);
    p.body = .45 + Math.sin(t * 4) * .05;
    p.lShZ = 2.35 + s * .12;
    p.rShZ = -2.35 - s * .12;
    p.lElX = -.3;
    p.rElX = -.3;
    p.lLeg = Math.sin(t * 7) * .45;
    p.rLeg = -Math.sin(t * 7) * .45;
    p.lKnee = .5 + Math.sin(t * 7 + 1) * .3;
    p.rKnee = .5 - Math.sin(t * 7 + 1) * .3;
    p.mouth = 1;
    p.headX = -.12;
    return p;
  }
  function basePose() {
    const idle = idlePose();
    const walk = state.walkBlend > .001 ? walkPose() : null;
    const drag = state.dragBlend > .001 ? dragPose() : null;
    Object.keys(idle).forEach((key) => {
      if (walk) idle[key] = lerp(idle[key], walk[key], state.walkBlend);
      if (drag) idle[key] = lerp(idle[key], drag[key], state.dragBlend);
    });
    if (drag && state.dragBlend > .5 && !spec.calm) idle.mouth = 1;
    return idle;
  }

  function apply(p) {
    const hover = (spec.lift ?? 0) + (spec.float ? spec.float + Math.sin(state.time * 1.6) * .07 : 0);
    body.position.y = p.body + hover;
    body.rotation.y = p.spin;
    hips.rotation.x = p.lean + p.flip; // 翻筋斗繞腰部旋轉
    torso.rotation.y = p.torsoYaw;
    torso.scale.y = p.breathe;
    head.rotation.set(p.headX, p.headY, p.headZ);
    arms.left.shoulder.rotation.set(p.lShX, 0, p.lShZ);
    arms.left.elbow.rotation.set(p.lElX, p.lElY, p.lElZ);
    arms.right.shoulder.rotation.set(p.rShX, 0, p.rShZ);
    arms.right.elbow.rotation.set(p.rElX, p.rElY, p.rElZ);
    legs.left.hip.rotation.x = -p.lLeg;
    legs.right.hip.rotation.x = -p.rLeg;
    legs.left.knee.rotation.x = p.lKnee;
    legs.right.knee.rotation.x = p.rKnee;
    legs.left.foot.rotation.x = p.lFoot;
    legs.right.foot.rotation.x = p.rFoot;
    const open = p.mouth > .5;
    mouthOpen.visible = open;
    mouthClosed.visible = !open;
    eyesWide.visible = p.eyesOpen > .5;
    eyesNormal.visible = !eyesWide.visible;
    const blink = blinkAt(state.time);
    eyesNormal.scale.y = eyesWide.scale.y = blink;
    eyesNormal.position.y = eyesWide.position.y = f.eyeY * (1 - blink);
    const lift = Math.max(0, p.body + hover);
    shadow.scale.set(Math.max(.4, 1 - lift * .25), Math.max(.3, .8 - lift * .2), 1);
    shadow.material.opacity = Math.max(.08, .26 - lift * .08);
    hooks.updates.forEach((fn) => fn(p, state));
  }

  let currentPose;
  function update(delta) {
    state.time += delta;
    state.walkBlend = lerp(state.walkBlend, state.mode === 'walk' ? 1 : 0, Math.min(1, delta * 9));
    state.dragBlend = lerp(state.dragBlend, state.mode === 'drag' ? 1 : 0, Math.min(1, delta * 7));
    if (state.mode !== 'walk' && state.walkBlend < .05) state.phase = 0;
    if (state.mode === 'idle' && !state.action) state.lookYaw = lerp(state.lookYaw, Math.sin(state.time * .45) * .28, delta * 2);
    currentPose = runActionSystem(state, actions, basePose(), delta, hooks);
    apply(currentPose);
  }
  apply(basePose());

  return wrapCharacter(spec, {
    object: root,
    actions,
    play(name) {
      if (!actions[name]) return null;
      state.action = name;
      state.actionTime = 0;
      state.effectFired = false;
      return actions[name];
    },
    update,
    reduceGesture(amount) {
      const base = state.mode === 'walk' && state.speed <= 2.2 ? walkPose() : idlePose();
      apply(blendGesture(base, currentPose, amount));
    },
    get action() { return state.action; },
    setMode(mode, speed = 1) { state.mode = mode; state.speed = speed; },
    locomote(distance, scale = 1) {
      const run = state.speed > 2.2;
      const amp = (run ? .72 : .46) * (spec.stride ?? 1);
      const stepLength = 2 * LEG * scale * Math.sin(amp) * (run ? 1.35 : 1);
      state.phase += (distance / (2 * stepLength)) * Math.PI * 2;
    },
    set onEffect(fn) { hooks.onEffect = fn; },
  });
}

// 把角色資料（名稱、台詞、動作清單）掛到骨架回傳值上，場景只認這個介面。
export function wrapCharacter(spec, api) {
  return Object.assign(api, {
    id: spec.id,
    name: spec.name,
    short: spec.short ?? spec.name,
    title: spec.title,
    intro: spec.intro,
    lines: spec.lines ?? [],
    idleActions: spec.idle ?? ['crossArms', 'look', 'wave', 'stretch'],
    strollActions: spec.stroll ?? ['look', 'stretch'],
    clickAction: spec.click ?? 'cheer',
    collideAction: spec.collide ?? 'hop',
    signature: spec.signature ?? [],
    hitBox: spec.hitBox ?? [2.0, 4.1, 1.8],
  });
}

// ---------------------------------------------------------------------------
// 草泥馬：四足骨架。對角線兩腳一組（左前＋右後）交替擺動。
export function createAlpaca(THREE, spec) {
  const kit = makeKit(THREE);
  const { box, pivot, mat } = kit;
  const wool = mat('#efe3cf', { rough: .95 });
  const woolShade = mat('#e2d2b8', { rough: .95 });
  const face = mat('#d9c3a1');
  const dark = mat('#2a211b');
  const hoof = mat('#4a3a2e');
  const root = new THREE.Group();
  const body = pivot(root, [0, 0, 0]);
  const trunk = pivot(body, [0, 1.55, 0]);
  box(trunk, [1.1, 1.0, 2.0], [0, .2, 0], wool);
  // 蓬鬆的毛團
  [[-.5, .55, .6], [.5, .55, .1], [-.45, .6, -.5], [.48, .52, -.75], [0, .75, -.2], [0, .72, .55]].forEach(([x, y, z], i) => {
    const tuft = box(trunk, [.42, .32, .42], [x, y, z], i % 2 ? wool : woolShade);
    tuft.rotation.y = i * .5;
  });
  box(trunk, [.34, .34, .3], [0, .45, -1.1], wool); // 尾巴
  const neck = pivot(trunk, [0, .45, .82]);
  box(neck, [.52, 1.4, .5], [0, .62, .05], wool);
  box(neck, [.58, .4, .56], [0, .2, 0], woolShade);
  const head = pivot(neck, [0, 1.35, .1]);
  box(head, [.62, .56, .66], [0, .1, .05], wool);
  box(head, [.68, .3, .62], [0, .42, -.02], woolShade); // 頭頂瀏海
  box(head, [.4, .34, .38], [0, -.04, .48], face); // 口鼻
  box(head, [.1, .05, .04], [0, .02, .68], dark, false);
  head.name = 'avatar-head';
  // 以鼻口為中心的短笑紋，正面與斜側均可見。
  for (const side of [-1,1]) {
    const smile=box(head,[.115,.031,.021],[side*.048,-.097,.674],dark,false);
    smile.rotation.z=side*.3;
  }
  const jaw = pivot(head, [0, -.18, .45]);
  box(jaw, [.32, .1, .3], [0, -.04, .05], face, false);
  const ears = [-1, 1].map((side) => {
    const ear = pivot(head, [side * .22, .5, -.05]);
    box(ear, [.12, .4, .12], [0, .18, 0], woolShade);
    ear.rotation.z = side * -.18;
    return ear;
  });
  const eyes = [-1, 1].map((side) => box(head, [.095, .13, .11], [side * .269, .178, .348], dark, false));
  eyes.forEach(e => { e.name = 'eyes-normal'; });
  const eyesHappy = [-1, 1].map((side) => {
    const e = box(head, [.111, .041, .112], [side * .265, .183, .349], dark, false);
    e.visible = false;
    return e;
  });
  [-1, 1].forEach((side) => box(head, [.085, .06, .06], [side * .264, .063, .379], '#f0a5a5', false));
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([side, front]) => {
    const hip = pivot(trunk, [side * .36, -.25, front * .72]);
    box(hip, [.32, .7, .34], [0, -.3, 0], wool);
    const knee = pivot(hip, [0, -.62, 0]);
    box(knee, [.22, .62, .24], [0, -.3, 0], face);
    box(knee, [.26, .12, .3], [0, -.62, .04], hoof);
    return { hip, knee, front, side };
  });
  const shadow = makeShadow(THREE, root, 1.15, .8, 1.2);
  const actions = {
    look: { duration: 2.6, label: '左右張望', pose: ({ a }) => ({ headYaw: a < .33 ? .7 : a < .66 ? -.7 : 0 }) },
    hop: { duration: .9, label: '嚇了一跳', pose: ({ a }) => ({ body: Math.max(0, Math.sin(Math.PI * Math.min(1, a * 1.25))) * .8, wide: 1, earUp: 1 }) },
    pronk: { duration: 1.8, label: '原地彈跳', pose: ({ a }) => ({ body: Math.abs(Math.sin(a * Math.PI * 3)) * .9, legStraight: 1, happy: 1, earUp: 1 }) },
    chew: { duration: 3.0, label: '慢慢嚼草', pose: ({ t }) => ({ jaw: Math.abs(Math.sin(t * 7)) * .35, neckX: .5, headX: .25 }) },
    hum: { duration: 2.4, label: '哼哼叫', pose: ({ t }) => ({ neckX: -.25, headX: -.2, jaw: .12 + Math.abs(Math.sin(t * 3)) * .1, happy: 1, earUp: 1 }) },
    shake: { duration: 1.4, label: '甩甩頭', pose: ({ t }) => ({ headZ: Math.sin(t * 24) * .4, earUp: 1 }) },
    cheer: { duration: 1.8, label: '開心彈跳', pose: ({ a }) => ({ body: Math.abs(Math.sin(a * Math.PI * 3)) * .9, legStraight: 1, happy: 1, earUp: 1 }) },
  };
  const state = { mode: 'idle', speed: 1, phase: 0, action: null, actionTime: 0, weight: 0, time: 0, walkBlend: 0, dragBlend: 0 };
  const hooks = { onEffect: null };
  function basePose() {
    const t = state.time;
    const p = { body: 0, neckX: Math.sin(t * .8) * .05, headX: 0, headYaw: Math.sin(t * .4) * .25, headZ: 0, jaw: 0, legs: [0, 0, 0, 0], knees: [0, 0, 0, 0], legStraight: 0, happy: 0, wide: 0, earUp: 0, pitch: 0 };
    if (state.walkBlend > .001) {
      const s = Math.sin(state.phase);
      const cc = Math.cos(state.phase);
      const run = state.speed > 2.2;
      const amp = (run ? .55 : .38) * state.walkBlend;
      // 對角線：左前與右後同相
      p.legs = [s * amp, -s * amp, -s * amp, s * amp];
      p.knees = [Math.max(0, cc), Math.max(0, -cc), Math.max(0, -cc), Math.max(0, cc)].map((k) => k * .6 * state.walkBlend);
      p.body = -Math.abs(s) * .04 * state.walkBlend;
      p.neckX = lerp(p.neckX, Math.sin(state.phase * 2) * .06, state.walkBlend);
      p.headYaw *= 1 - state.walkBlend;
    }
    if (state.dragBlend > .001) {
      p.body = lerp(p.body, .5 + Math.sin(t * 4) * .05, state.dragBlend);
      p.legs = p.legs.map((v, i) => lerp(v, Math.sin(t * 8 + i) * .5, state.dragBlend));
      p.wide = state.dragBlend > .5 ? 1 : 0;
      p.earUp = 1;
    }
    return p;
  }
  function apply(p) {
    body.position.y = p.body;
    neck.rotation.x = p.neckX;
    head.rotation.set(p.headX, p.headYaw, p.headZ);
    jaw.rotation.x = p.jaw;
    legs.forEach((leg, i) => {
      leg.hip.rotation.x = -(Array.isArray(p.legs) ? p.legs[i] : 0) * (1 - p.legStraight);
      leg.knee.rotation.x = (leg.front > 0 ? 1 : -1) * (Array.isArray(p.knees) ? p.knees[i] : 0) * (1 - p.legStraight);
    });
    ears.forEach((ear, i) => { ear.rotation.x = p.earUp > .5 ? -.15 : .25; ear.rotation.z = (i ? 1 : -1) * (p.earUp > .5 ? .05 : .3); });
    const blink = blinkAt(state.time);
    eyes.forEach((e) => { e.visible = p.happy < .5; e.scale.y = (p.wide > .5 ? 1.5 : 1) * blink; });
    eyesHappy.forEach((e) => { e.visible = p.happy >= .5; });
    const lift = Math.max(0, p.body);
    shadow.scale.set(.8 - lift * .2, 1.2 - lift * .3, 1);
  }
  let currentPose;
  function update(delta) {
    state.time += delta;
    state.walkBlend = lerp(state.walkBlend, state.mode === 'walk' ? 1 : 0, Math.min(1, delta * 9));
    state.dragBlend = lerp(state.dragBlend, state.mode === 'drag' ? 1 : 0, Math.min(1, delta * 7));
    if (state.mode !== 'walk' && state.walkBlend < .05) state.phase = 0;
    const pose = basePose();
    // 動作系統：陣列欄位不參與插值，直接以動作權重切換
    let progress = 0;
    if (state.action) {
      state.actionTime += delta;
      progress = state.actionTime / actions[state.action].duration;
      if (progress >= 1) state.action = null;
    }
    state.weight = lerp(state.weight, state.action ? 1 : 0, Math.min(1, delta * 10));
    const name = state.action || state.lastAction;
    if (name && (state.action || state.weight > .01)) {
      state.lastAction = name;
      const override = actions[name].pose({ a: Math.min(1, progress), t: state.time });
      const w = ease(Math.min(1, state.weight));
      Object.entries(override).forEach(([key, value]) => {
        if (['happy', 'wide', 'earUp', 'legStraight'].includes(key)) { if (w > .5) pose[key] = value; } else pose[key] = lerp(pose[key] ?? 0, value, w);
      });
    }
    currentPose = pose;
    apply(pose);
  }
  apply(basePose());
  return wrapCharacter({ hitBox: [1.8, 3.6, 3.0], ...spec }, {
    object: root,
    actions,
    play(n) {
      if (!actions[n]) return null;
      state.action = n;
      state.actionTime = 0;
      return actions[n];
    },
    update,
    reduceGesture(amount) {
      const drag = state.dragBlend;
      state.dragBlend = 0;
      const base = basePose();
      state.dragBlend = drag;
      apply(blendGesture(base, currentPose, amount));
    },
    get action() { return state.action; },
    setMode(mode, speed = 1) { state.mode = mode; state.speed = speed; },
    locomote(distance, scale = 1) {
      const stepLength = 2 * 1.2 * scale * Math.sin(state.speed > 2.2 ? .55 : .38) * 1.4;
      state.phase += (distance / (2 * stepLength)) * Math.PI * 2;
    },
    set onEffect(fn) { hooks.onEffect = fn; },
  });
}
