// 吳相勳主任的體素角色（原創）：參考 share/sonic-avatar/ 的本人頭像 V2——
// 及下顎的蓬鬆微捲黑髮、笑起來瞇眼、張嘴大笑、深灰羅紋短袖亨利領 T 恤、白殼深藍錶帶手錶。
// 全身以關節群組組成，可走路、閒置、被拖曳，並播放揮手、指向看板、抱胸、看錶、跳躍、歡呼、驚嚇等動作。
// 角色面向本地 +Z；雙腳站在 y = 0；全高約 3.85 場景單位。

const COLORS = {
  skin: '#f1c18e',
  skinShade: '#dba574',
  hair: '#17120f',
  hairWarm: '#2b2019',
  shirt: '#4b4f55',
  shirtDark: '#3a3d42',
  shirtLight: '#5d6168',
  trousers: '#2c3340',
  belt: '#1b1b1d',
  shoe: '#23262c',
  sole: '#e7e3da',
  eye: '#231a16',
  mouth: '#7c2a25',
  teeth: '#fbf6ee',
  tongue: '#d9686b',
  blush: '#f09a9a',
  watchCase: '#f3f1ec',
  watchFace: '#1d2229',
  watchStrap: '#1f3a73',
  button: '#c9ccd1',
};

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

// 眨眼沿眼睛中心壓扁，保留原有的眼型與揚眉動畫。時間由場景的更新迴圈提供。
export function blinkAt(time) {
  const d = Math.abs((time + 1.2) % 4.2 - 2.1);
  return 1 - .82 * ease(Math.max(0, 1 - d / .095));
}

// 空間不足時，只收斂肢體動作；保留當下表情、步伐和模型比例。
export function blendGesture(base, pose, amount) {
  if (!pose) return base;
  for (const key in base) {
    const v = pose[key];
    if (['mouth','eyesOpen','happy','wide','jaw','fingers'].includes(key)) base[key] = v;
    else if (Array.isArray(base[key]) && Array.isArray(v)) base[key] = base[key].map((x,i)=>lerp(x,v[i],amount));
    else if (typeof v === 'number') base[key] = lerp(base[key],v,amount);
  }
  return base;
}

export function createSonicAvatar(THREE) {
  const mats = Object.fromEntries(Object.entries(COLORS).map(([key, color]) => [key, new THREE.MeshStandardMaterial({ color, roughness: key === 'watchCase' ? .35 : .82 })]));
  const geometryCache = new Map();
  const box = (parent, size, position, material, cast = true) => {
    const key = size.join(',');
    if (!geometryCache.has(key)) geometryCache.set(key, new THREE.BoxGeometry(...size));
    const mesh = new THREE.Mesh(geometryCache.get(key), material);
    mesh.position.set(...position);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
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

  const root = new THREE.Group();
  const body = pivot(root, [0, 0, 0]); // 跳躍與上下起伏
  const hips = pivot(body, [0, 1.5, 0]);

  // ---------- 腿 ----------
  const legs = [-1, 1].map((side) => {
    const hip = pivot(hips, [side * .26, 0, 0]);
    box(hip, [.44, .62, .48], [0, -.3, 0], mats.trousers);
    const knee = pivot(hip, [0, -.6, 0]);
    box(knee, [.4, .66, .44], [0, -.33, 0], mats.trousers);
    box(knee, [.42, .08, .46], [0, -.62, 0], mats.trousers, false);
    const foot = pivot(knee, [0, -.66, 0]);
    box(foot, [.48, .2, .7], [0, -.14, .1], mats.shoe);
    box(foot, [.5, .06, .74], [0, -.24, .1], mats.sole, false);
    box(foot, [.3, .05, .2], [0, -.03, .3], mats.sole, false); // 鞋帶
    return { hip, knee, foot };
  });
  box(hips, [1.0, .2, .64], [0, .05, 0], mats.trousers);
  box(hips, [1.02, .09, .66], [0, .15, 0], mats.belt, false);
  box(hips, [.14, .1, .04], [0, .15, .34], mats.button, false);

  // ---------- 軀幹：深灰羅紋亨利領 T 恤 ----------
  const torso = pivot(hips, [0, .1, 0]);
  box(torso, [1.12, 1.12, .66], [0, .58, 0], mats.shirt);
  for (let i = -4; i <= 4; i += 1) {
    if (i === 0) continue;
    box(torso, [.028, 1.02, .02], [i * .12, .56, .335], mats.shirtDark, false); // 前片羅紋
    box(torso, [.028, 1.02, .02], [i * .12, .56, -.335], mats.shirtDark, false);
  }
  box(torso, [1.14, .08, .68], [0, .04, 0], mats.shirtDark, false); // 衣襬
  box(torso, [.15, .4, .03], [0, .94, .34], mats.shirtLight, false); // 亨利領門襟
  box(torso, [.06, .06, .03], [0, 1.02, .358], mats.button, false);
  box(torso, [.06, .06, .03], [0, .86, .358], mats.button, false);
  box(torso, [.58, .1, .5], [0, 1.15, 0], mats.shirtDark, false); // 立領
  box(torso, [.32, .2, .3], [0, 1.22, 0], mats.skin); // 脖子

  // ---------- 手臂：短袖、膚色前臂、左手腕手錶 ----------
  const arms = [-1, 1].map((side) => {
    const shoulder = pivot(torso, [side * .7, 1.0, 0]);
    box(shoulder, [.4, .46, .5], [side * .02, -.16, 0], mats.shirt);
    box(shoulder, [.42, .07, .52], [side * .02, -.37, 0], mats.shirtDark, false);
    box(shoulder, [.3, .26, .32], [0, -.5, 0], mats.skin);
    const elbow = pivot(shoulder, [0, -.62, 0], 'YXZ');
    box(elbow, [.29, .4, .31], [0, -.18, 0], mats.skin);
    const hand = pivot(elbow, [0, -.4, 0]);
    box(hand, [.31, .26, .33], [0, -.12, 0], mats.skin);
    box(hand, [.08, .16, .1], [side * -.12, -.12, .19], mats.skin, false); // 拇指
    const finger = box(hand, [.09, .26, .09], [0, -.36, .08], mats.skin, false); // 指向用食指
    finger.visible = false;
    if (side > 0) {
      // 左手腕：白色錶殼、深藍錶帶
      box(elbow, [.33, .1, .35], [0, -.33, 0], mats.watchStrap, false);
      box(elbow, [.06, .2, .2], [.17, -.33, 0], mats.watchCase, false);
      box(elbow, [.02, .13, .13], [.205, -.33, 0], mats.watchFace, false);
    }
    return { shoulder, elbow, hand, finger, side };
  });

  // ---------- 頭 ----------
  const head = pivot(torso, [0, 1.3, .02]);
  box(head, [1.04, .98, .94], [0, .5, 0], mats.skin);
  box(head, [.94, .1, .86], [0, .02, -.02], mats.skinShade, false); // 下顎陰影
  [-1, 1].forEach((side) => box(head, [.1, .22, .18], [side * .54, .44, -.02], mats.skin));
  // 臉：瞇眼笑的弧形眼、粗眉、鼻子、腮紅
  head.name = 'avatar-head';
  const eyesHappy = new THREE.Group();
  const eyesOpen = new THREE.Group();
  eyesHappy.name = 'eyes-normal';
  eyesOpen.name = 'eyes-wide';
  head.add(eyesHappy, eyesOpen);
  [-1, 1].forEach((side) => {
    const ex = side * .23;
    box(eyesHappy, [.13, .05, .03], [ex, .59, .475], mats.eye, false);
    box(eyesHappy, [.06, .05, .03], [ex - .085, .56, .475], mats.eye, false);
    box(eyesHappy, [.06, .05, .03], [ex + .085, .56, .475], mats.eye, false);
    box(eyesOpen, [.12, .14, .03], [ex, .57, .475], mats.eye, false);
    box(eyesOpen, [.04, .04, .02], [ex + .03, .6, .49], mats.teeth, false);
    box(head, [.27, .065, .04], [ex, .73, .48], mats.hair, false);
    box(head, [.15, .07, .02], [side * .33, .36, .475], mats.blush, false);
  });
  eyesOpen.visible = false;
  box(head, [.13, .13, .1], [0, .44, .51], mats.skinShade, false);
  const mouthClosed = new THREE.Group();
  const mouthOpen = new THREE.Group();
  head.add(mouthClosed, mouthOpen);
  box(mouthClosed, [.3, .05, .03], [0, .25, .475], mats.mouth, false);
  box(mouthClosed, [.06, .05, .03], [-.17, .27, .475], mats.mouth, false);
  box(mouthClosed, [.06, .05, .03], [.17, .27, .475], mats.mouth, false);
  mouthOpen.position.set(0, .26, .475);
  box(mouthOpen, [.36, .17, .03], [0, -.02, 0], mats.mouth, false);
  box(mouthOpen, [.3, .05, .035], [0, .045, .002], mats.teeth, false);
  box(mouthOpen, [.18, .05, .035], [0, -.07, .002], mats.tongue, false);
  mouthOpen.visible = false;

  // 頭髮：及下顎、蓬鬆微捲，前額留出瀏海分線。
  const hair = new THREE.Group();
  head.add(hair);
  box(hair, [1.16, .3, 1.06], [0, 1.06, -.02], mats.hair);
  box(hair, [1.16, 1.02, .22], [0, .55, -.5], mats.hair);
  [-1, 1].forEach((side) => {
    box(hair, [.18, .86, .9], [side * .6, .58, -.04], mats.hair);
    box(hair, [.2, .3, .5], [side * .62, .1, -.16], mats.hair); // 及下顎的髮尾
    const curl = box(hair, [.22, .22, .3], [side * .7, .2, -.32], mats.hairWarm);
    curl.rotation.z = side * .5;
    const curl2 = box(hair, [.2, .2, .26], [side * .68, .62, -.38], mats.hair);
    curl2.rotation.z = side * -.4;
  });
  [[-.3, 1.22, .05, .34], [.12, 1.25, -.1, .38], [.38, 1.18, .12, .3], [-.05, 1.2, -.38, .36], [-.42, 1.12, -.3, .3]].forEach(([x, y, z, s], index) => {
    const tuft = box(hair, [s, s * .7, s], [x, y, z], index % 2 ? mats.hairWarm : mats.hair);
    tuft.rotation.set(index * .3, index * .7, index % 2 ? .25 : -.2);
  });
  // 瀏海：自右向左掃過額頭，左側留出分線。
  box(hair, [.52, .2, .14], [-.24, .92, .46], mats.hair);
  box(hair, [.3, .16, .12], [.06, .9, .48], mats.hair);
  box(hair, [.2, .24, .12], [.46, .86, .45], mats.hair);
  box(hair, [.16, .12, .1], [-.47, .82, .45], mats.hairWarm);

  // 地面柔和陰影（不隨跳躍升高）
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(.95, 24),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: .26, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .04;
  shadow.scale.set(1, .8, 1);
  root.add(shadow);

  // ---------- 動作系統 ----------
  const ACTIONS = {
    wave: { duration: 2.6, label: '揮手打招呼' },
    point: { duration: 2.2, label: '指向看板' },
    crossArms: { duration: 3.4, label: '雙手抱胸想一想' },
    checkWatch: { duration: 2.6, label: '看一下手錶' },
    look: { duration: 2.8, label: '左右張望' },
    hop: { duration: .9, label: '嚇了一跳' },
    cheer: { duration: 1.6, label: '開心歡呼' },
    stretch: { duration: 2.4, label: '伸個懶腰' },
  };
  const state = {
    mode: 'idle', // idle | walk | drag
    speed: 1,
    phase: 0,
    action: null,
    actionTime: 0,
    weight: 0,
    lookYaw: 0,
    time: 0,
    talk: false,
    walkBlend: 0,
    dragBlend: 0,
  };

  const LEG = 1.5; // 髖到腳底的長度（本地單位）

  function idlePose() {
    const t = state.time;
    return {
      body: 0, lean: 0, torsoYaw: 0, breathe: 1 + Math.sin(t * 1.8) * .012,
      headX: Math.sin(t * .7) * .03, headY: state.lookYaw, headZ: 0,
      lShX: 0, lShZ: .1 + Math.sin(t * 1.8) * .02, lElX: -.12, lElY: 0, lElZ: 0,
      rShX: 0, rShZ: -.1 - Math.sin(t * 1.8) * .02, rElX: -.12, rElY: 0, rElZ: 0,
      lLeg: 0, rLeg: 0, lKnee: 0, rKnee: 0, lFoot: 0, rFoot: 0,
      mouth: 0, eyesOpen: 0, fingers: 0,
    };
  }

  // 步態：腳往前擺（擺盪期）時才彎膝，著地的那隻腳伸直往後推；擺手與異側腳同步；
  // 身體在雙腳交錯（單腳支撐）時最高、跨步最大時最低，讓腳底始終貼地。
  function walkPose() {
    const p = idlePose();
    const run = state.speed > 2.2;
    const s = Math.sin(state.phase);
    const c = Math.cos(state.phase);
    const amp = run ? .72 : .46;
    const knee = run ? 1.45 : .95;
    p.lLeg = s * amp;
    p.rLeg = -s * amp;
    p.lKnee = Math.max(0, c) * knee + .05;
    p.rKnee = Math.max(0, -c) * knee + .05;
    const stance = c > 0 ? p.rLeg : p.lLeg;
    p.body = LEG * (Math.cos(stance) - 1) + (run ? Math.abs(c) * .12 : 0);
    // 腳掌：著地時保持水平，抬腳時腳尖微翹
    p.lFoot = (p.lLeg - p.lKnee) * .85 - (c > 0 ? .15 : 0);
    p.rFoot = (p.rLeg - p.rKnee) * .85 - (c < 0 ? .15 : 0);
    // 擺手：左手跟右腳同步往前（負值為往前）
    p.lShX = -p.rLeg * (run ? 1.1 : .85);
    p.rShX = -p.lLeg * (run ? 1.1 : .85);
    p.lShZ = .12;
    p.rShZ = -.12;
    p.lElX = run ? -1.35 : -.28 - Math.max(0, s) * .25;
    p.rElX = run ? -1.35 : -.28 - Math.max(0, -s) * .25;
    p.lean = run ? .22 : .05;
    p.torsoYaw = s * (run ? .14 : .08);
    p.headY = -s * .05;
    p.headX = run ? -.12 : -.02;
    p.breathe = 1;
    return p;
  }

  function dragPose() {
    const t = state.time;
    const p = idlePose();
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
    if (drag && state.dragBlend > .5) idle.mouth = 1;
    return idle;
  }

  function actionPose(name, a, p) {
    // a：動作進度 0–1；回傳覆寫的關節目標值。
    const t = state.time;
    const talk = Math.abs(Math.sin(t * 13)) > .35 ? 1 : 0;
    switch (name) {
      case 'wave': {
        const w = Math.sin(t * 11) * .45;
        return { rShZ: -2.75, rShX: -.15, rElZ: w, rElX: -.25, headZ: .12, headY: .12, mouth: talk, lShZ: .15 };
      }
      case 'point':
        return { rShX: -1.52, rShZ: .05, rElX: 0, rElZ: 0, fingers: 1, headX: -.05, lShX: .1, lShZ: .2, mouth: a > .3 && a < .8 ? talk : 0, lean: .05 };
      case 'crossArms':
        return {
          lShX: -.42, lShZ: -.18, lElX: -1.62, lElY: -1.32,
          rShX: -.32, rShZ: .18, rElX: -1.78, rElY: 1.25,
          headX: -.04, headZ: Math.sin(t * 1.2) * .12, headY: Math.sin(t * .9) * .18, mouth: 0,
        };
      case 'checkWatch':
        return { lShX: -.75, lShZ: -.1, lElX: -1.95, lElY: -1.0, headX: .38, headY: .22, mouth: a > .55 ? 1 : 0 };
      case 'look': {
        const yaw = a < .33 ? .6 : a < .66 ? -.6 : 0;
        return { headY: yaw, headX: -.05, torsoYaw: yaw * .2 };
      }
      case 'hop': {
        const h = Math.sin(Math.PI * Math.min(1, a * 1.25));
        return {
          body: Math.max(0, h) * .9, lShZ: 1.1, rShZ: -1.1, lShX: -.3, rShX: -.3,
          lKnee: .8, rKnee: .8, lLeg: -.5, rLeg: -.5, eyesOpen: 1, mouth: 1,
          headY: a > .7 ? Math.sin(t * 22) * .25 : 0,
        };
      }
      case 'cheer': {
        const jump = Math.abs(Math.sin(a * Math.PI * 2));
        return {
          body: jump * .7, lShZ: 2.75, rShZ: -2.75, lElZ: -.2, rElZ: .2,
          lKnee: jump * .7, rKnee: jump * .7, lLeg: -jump * .4, rLeg: -jump * .4, mouth: 1, headX: -.18,
        };
      }
      case 'stretch':
        return { lShZ: 2.9, rShZ: -2.9, lElX: -.1, rElX: -.1, lean: -.1, headX: -.3, mouth: a > .3 && a < .7 ? 1 : 0, breathe: 1.03 };
      default:
        return {};
    }
  }

  function play(name) {
    if (!ACTIONS[name]) return null;
    state.action = name;
    state.actionTime = 0;
    return ACTIONS[name];
  }

  function apply(p) {
    body.position.y = p.body;
    hips.rotation.x = p.lean;
    torso.rotation.y = p.torsoYaw;
    torso.scale.y = p.breathe;
    head.rotation.set(p.headX, p.headY, p.headZ);
    const [right, left] = arms; // side -1 為右手（角色面向 +Z，右手在 -X）
    left.shoulder.rotation.set(p.lShX, 0, p.lShZ);
    left.elbow.rotation.set(p.lElX, p.lElY, p.lElZ);
    right.shoulder.rotation.set(p.rShX, 0, p.rShZ);
    right.elbow.rotation.set(p.rElX, p.rElY, p.rElZ);
    right.finger.visible = p.fingers > .5;
    const [rightLeg, leftLeg] = legs;
    leftLeg.hip.rotation.x = -p.lLeg;
    rightLeg.hip.rotation.x = -p.rLeg;
    leftLeg.knee.rotation.x = p.lKnee;
    rightLeg.knee.rotation.x = p.rKnee;
    leftLeg.foot.rotation.x = p.lFoot;
    rightLeg.foot.rotation.x = p.rFoot;
    const open = p.mouth > .5;
    mouthOpen.visible = open;
    mouthClosed.visible = !open;
    eyesOpen.visible = p.eyesOpen > .5;
    eyesHappy.visible = !eyesOpen.visible;
    const blink = blinkAt(state.time);
    eyesHappy.scale.y = eyesOpen.scale.y = blink;
    eyesHappy.position.y = eyesOpen.position.y = .57 * (1 - blink);
    const lift = Math.max(0, p.body);
    shadow.scale.set(1 - lift * .35, .8 - lift * .28, 1);
    shadow.material.opacity = .26 - lift * .12;
  }

  let currentPose;
  function update(delta) {
    state.time += delta;
    // 走路姿勢的權重平滑切換，停下或起步時不會瞬間跳格。
    state.walkBlend = lerp(state.walkBlend, state.mode === 'walk' ? 1 : 0, Math.min(1, delta * 9));
    state.dragBlend = lerp(state.dragBlend, state.mode === 'drag' ? 1 : 0, Math.min(1, delta * 7));
    if (state.mode !== 'walk' && state.walkBlend < .05) state.phase = 0;
    // 閒置時偶爾自然地轉頭
    if (state.mode === 'idle' && !state.action) state.lookYaw = lerp(state.lookYaw, Math.sin(state.time * .45) * .28, delta * 2);
    const pose = basePose();
    let progress = 0;
    if (state.action) {
      const { duration } = ACTIONS[state.action];
      state.actionTime += delta;
      progress = state.actionTime / duration;
      if (progress >= 1) {
        state.action = null;
      }
    }
    const target = state.action ? 1 : 0;
    state.weight = lerp(state.weight, target, Math.min(1, delta * (state.action === 'hop' || state.action === 'cheer' ? 18 : 8)));
    if (state.action || state.weight > .01) {
      const name = state.action || state.lastAction;
      if (name) {
        state.lastAction = name;
        const override = actionPose(name, Math.min(1, progress), pose);
        const w = ease(Math.min(1, state.weight));
        Object.entries(override).forEach(([key, value]) => {
          if (['mouth', 'eyesOpen', 'fingers'].includes(key)) {
            if (w > .5) pose[key] = value;
          } else {
            pose[key] = lerp(pose[key] ?? 0, value, w);
          }
        });
      }
    }
    currentPose = pose;
    apply(pose);
  }

  apply(basePose());

  return {
    object: root,
    actions: ACTIONS,
    play,
    update,
    reduceGesture(amount) {
      const base = state.mode === 'walk' && state.speed <= 2.2 ? walkPose() : idlePose();
      apply(blendGesture(base, currentPose, amount));
    },
    get action() { return state.action; },
    setMode(mode, speed = 1) {
      state.mode = mode;
      state.speed = speed;
    },
    // 依實際移動距離推進步伐（世界單位）；scale 為角色縮放，讓腳步與地面同步、不打滑。
    locomote(distance, scale = 1) {
      const run = state.speed > 2.2;
      const amp = run ? .72 : .46;
      const stepLength = 2 * LEG * scale * Math.sin(amp) * (run ? 1.35 : 1);
      state.phase += (distance / (2 * stepLength)) * Math.PI * 2;
    },
  };
}
