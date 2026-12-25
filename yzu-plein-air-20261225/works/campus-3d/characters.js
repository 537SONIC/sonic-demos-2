// 元智 3D 校園實驗室的角色名單。所有造型都是原創的體素人物：
// 歷史與神話人物取材自公有領域的典型形象，不套用特定影視作品的角色設計；
// 「校長」是通用的大學校長形象，不對應任何特定人物。
import { createSonicAvatar } from '../../components/sonic-voxel-campus-hero/models/sonic-avatar.js';
import { createHumanoid, createAlpaca, wrapCharacter } from './rig.js';

// 長袍：每條腿各一片（跟著腿擺動，不會穿模），腰下再補一片固定前後襬。
function robe({ box, legs, hips }, color, { hem = null, short = false, waistPanel = true } = {}) {
  Object.values(legs).forEach((leg) => {
    box(leg.hip, [.56, .66, .64], [0, -.3, 0], color);
    if (!short) {
      box(leg.knee, [.54, .62, .62], [0, -.3, 0], color);
      if (hem) box(leg.knee, [.56, .08, .64], [0, -.58, 0], hem, false);
    } else if (hem) {
      box(leg.hip, [.58, .08, .66], [0, -.6, 0], hem, false);
    }
  });
  if (waistPanel) box(hips, [1.1, .5, .72], [0, -.16, 0], color);
}

// 寬袖：手肘處加一段喇叭袖
function bellSleeves({ box, arms }, color, cuff = null) {
  Object.values(arms).forEach((arm) => {
    box(arm.elbow, [.44, .42, .46], [0, -.26, 0], color);
    if (cuff) box(arm.elbow, [.46, .08, .48], [0, -.46, 0], cuff, false);
  });
}

const sway = (state, speed = 2, amount = .08) => Math.sin(state.time * speed) * amount;

export const CHARACTERS = [
  {
    id: 'sonic',
    short: 'SONIC',
    name: 'SONIC 吳相勳',
    title: '終身教育部主任',
    intro: '首頁原本的主角：喜歡在校園裡散步、指看板，點他會開心歡呼。',
    lines: ['歡迎來到元智 3D 校園！', '拖我去哪裡都可以，我會自己走回步道。', '這個校園接了天氣、時間和音樂三種資料喔。'],
    idle: ['crossArms', 'checkWatch', 'look', 'wave', 'stretch'],
    stroll: ['look', 'checkWatch', 'stretch'],
    click: 'cheer',
    signature: ['wave', 'checkWatch', 'cheer', 'stretch'],
    create(THREE, spec) {
      return wrapCharacter(spec, createSonicAvatar(THREE));
    },
  },
  {
    id: 'principal',
    name: '校長',
    title: '一位大學校長（通用形象）',
    intro: '學位袍、方帽、手拿畢業證書。這是通用的校長形象，不代表任何特定人物。',
    lines: ['歡迎來到元智大學！', '今天也要好好學習喔。', '畢業快樂，前程似錦！'],
    colors: { skin: '#f0c49a', top: '#1d1f26', sleeve: '#1d1f26', longSleeve: true, waist: '#1d1f26', thigh: '#1d1f26', shin: '#3a3d44', shoe: '#141414', sole: '#2a2a2a', brow: '#8a8a8a' },
    face: { eyeStyle: 'smile' },
    idle: ['speech', 'look', 'bow', 'wave'],
    stroll: ['look', 'wave'],
    click: 'present',
    signature: ['present', 'speech', 'bow'],
    dress(k) {
      const { box, pivot, legs, torso, head, arms, onUpdate } = k;
      const velvet = '#24356e';
      Object.values(legs).forEach((leg) => box(leg.hip, [.56, .66, .64], [0, -.3, 0], '#1d1f26'));
      Object.values(legs).forEach((leg) => box(leg.knee, [.54, .3, .62], [0, -.12, 0], '#1d1f26'));
      box(k.hips, [1.1, .5, .72], [0, -.16, 0], '#1d1f26');
      [-.22, .22].forEach((x) => box(torso, [.16, 1.1, .02], [x, .56, .335], velvet, false));
      bellSleeves(k, '#1d1f26');
      Object.values(arms).forEach((arm) => [-.06, -.16, -.26].forEach((y) => box(arm.shoulder, [.42, .05, .52], [arm.side * .02, y, 0], velvet, false)));
      box(torso, [.92, .5, .08], [0, .85, -.37], '#c9a227');
      box(torso, [.7, .3, .09], [0, .8, -.38], '#27408b', false);
      // 灰白短髮與眼鏡
      box(head, [1.08, .32, .5], [0, .78, -.26], '#9a9a9a');
      [-1, 1].forEach((s) => box(head, [.1, .42, .6], [s * .55, .62, -.12], '#9a9a9a'));
      [-1, 1].forEach((s) => {
        const ex = s * .23;
        box(head, [.24, .035, .02], [ex, .65, .49], '#222', false);
        box(head, [.24, .035, .02], [ex, .49, .49], '#222', false);
        box(head, [.035, .16, .02], [ex - .12, .57, .49], '#222', false);
        box(head, [.035, .16, .02], [ex + .12, .57, .49], '#222', false);
      });
      box(head, [.1, .03, .02], [0, .6, .49], '#222', false);
      // 方帽與流蘇
      box(head, [1.1, .26, 1.0], [0, 1.0, 0], '#141414');
      box(head, [1.5, .06, 1.5], [0, 1.15, 0], '#141414');
      box(head, [.12, .06, .12], [0, 1.2, 0], '#c9a227', false);
      const tassel = pivot(head, [.68, 1.15, .1]);
      box(tassel, [.05, .5, .05], [0, -.25, 0], '#e2b93b', false);
      box(tassel, [.1, .16, .1], [0, -.52, 0], '#e2b93b', false);
      // 畢業證書
      const scroll = pivot(arms.right.hand, [0, -.16, .18]);
      const roll = k.cyl(scroll, .09, .8, [0, 0, 0], '#f4efe1');
      roll.rotation.z = Math.PI / 2;
      box(scroll, [.08, .2, .2], [0, 0, 0], '#b3261e', false);
      onUpdate((p, state) => { tassel.rotation.z = sway(state, 3, .12) + (p.lean ?? 0) * .3; });
    },
    actions: {
      present: { duration: 2.6, label: '頒發證書', pose: ({ a, talk }) => { const k = Math.sin(Math.PI * a); return { rShX: -1.35 * k, rElX: -.2, lShX: -.5 * k, lElX: -.6, lean: .22 * k, headX: .15 * k, mouth: a > .3 && a < .8 ? talk : 0 }; } },
      speech: { duration: 3.4, label: '致詞', pose: ({ t, talk }) => ({ rShX: -.7 + Math.sin(t * 2.4) * .25, rElX: -.9, rShZ: -.25, lShX: -.5, lElX: -1.0, lShZ: .2, headY: Math.sin(t * .9) * .25, mouth: talk }) },
    },
  },
  {
    id: 'alpaca',
    name: '草泥馬',
    title: '校園吉祥物（羊駝）',
    intro: '毛茸茸的草泥馬：愛嚼草、會原地彈跳，叫聲其實是低低的哼哼聲。',
    lines: ['嗯～（草泥馬的叫聲其實是哼哼聲）', '我是草泥馬，不是綿羊！', '戲綠塘旁的草最好吃。'],
    idle: ['chew', 'look', 'hum', 'shake'],
    stroll: ['look', 'shake'],
    click: 'pronk',
    collide: 'hop',
    signature: ['pronk', 'hum', 'chew', 'shake'],
    create(THREE, spec) { return createAlpaca(THREE, spec); },
  },
  {
    id: 'egyptian',
    short: '埃及人',
    name: '古埃及書記官',
    title: '來自尼羅河畔',
    intro: '藍金條紋頭巾、寬領圈與白色亞麻短裙，會擺出壁畫上的經典側身姿勢。',
    lines: ['尼羅河的智慧，也用得上管理學。', '金字塔是史上最早的大型專案管理。', '這裡的太陽，跟開羅一樣熱！'],
    colors: { skin: '#b8774a', top: '#b8774a', sleeve: '#b8774a', waist: '#f4efe1', thigh: '#b8774a', shin: '#b8774a', shoe: '#b48a55', sole: '#8a6a40', brow: '#111', eye: '#111' },
    face: { eyeStyle: 'kohl' },
    idle: ['pharaohPose', 'look', 'sunPraise', 'crossArms'],
    click: 'pharaohPose',
    signature: ['pharaohPose', 'sunPraise', 'bow'],
    dress(k) {
      const { box, hips, torso, head, arms } = k;
      const gold = '#d4a017';
      box(hips, [1.08, .62, .74], [0, -.22, 0], '#f4efe1');
      box(hips, [1.1, .1, .76], [0, .07, 0], gold, false);
      box(hips, [.3, .5, .05], [0, -.25, .39], '#f4efe1', false);
      box(hips, [.06, .5, .06], [0, -.25, .41], gold, false);
      [['#1f6fb2', 1.0, 1.05], [gold, .9, .94], ['#c0392b', .8, .84], ['#1f6fb2', .66, .74]].forEach(([color, w, y]) => box(torso, [w, .1, .04], [0, y, .34], color, false));
      box(torso, [1.16, .06, .7], [0, 1.14, 0], gold, false);
      Object.values(arms).forEach((arm) => box(arm.shoulder, [.42, .08, .52], [arm.side * .02, -.36, 0], gold, false));
      // 藍金條紋頭巾
      box(head, [1.12, .3, 1.0], [0, 1.02, -.02], '#1f4fa0');
      for (let i = 0; i < 4; i += 1) box(head, [1.13, .04, 1.01], [0, .92 + i * .07, -.02], gold, false);
      box(head, [1.08, .08, .04], [0, .86, .48], gold, false);
      [-1, 1].forEach((s) => {
        box(head, [.1, .62, .5], [s * .57, .55, .05], '#1f4fa0');
        box(torso, [.22, .6, .12], [s * .42, 1.02, .3], '#1f4fa0');
        [0, 1, 2].forEach((i) => box(torso, [.23, .04, .13], [s * .42, .82 + i * .16, .3], gold, false));
      });
      box(head, [.5, .6, .12], [0, .3, -.52], '#1f4fa0');
      // 生命之符
      const ankh = k.pivot(arms.left.hand, [0, -.2, .18]);
      box(ankh, [.06, .4, .06], [0, -.1, 0], gold, false);
      box(ankh, [.26, .06, .06], [0, .1, 0], gold, false);
      box(ankh, [.18, .06, .06], [0, .3, 0], gold, false);
      box(ankh, [.06, .2, .06], [-.09, .2, 0], gold, false);
      box(ankh, [.06, .2, .06], [.09, .2, 0], gold, false);
    },
    actions: {
      pharaohPose: { duration: 3.0, label: '壁畫側身姿勢', pose: ({ a }) => { const k = Math.sin(Math.PI * a); return { spin: 1.4 * k, rShX: -1.1 * k, rElX: -1.5 * k, lShX: -.5 * k, lElX: -.7 * k, lLeg: .3 * k, rLeg: -.2 * k, headY: -.2 * k }; } },
      sunPraise: { duration: 2.6, label: '向太陽致敬', pose: () => ({ lShZ: 2.6, rShZ: -2.6, lElZ: -.3, rElZ: .3, headX: -.35 }) },
    },
  },
  {
    id: 'roman',
    short: '羅馬人',
    name: '羅馬百夫長',
    title: '條條大路通元智',
    intro: '紅色橫向冠飾的頭盔、分段鎧甲、紅披風與大方盾，會原地踏步、舉盾防禦。',
    lines: ['條條大路通元智！', '羅馬不是一天造成的，論文也是。', '列隊，前進！'],
    colors: { skin: '#e2b48c', top: '#a51f1f', sleeve: '#a51f1f', waist: '#6b4a2b', thigh: '#e2b48c', shin: '#e2b48c', shoe: '#7a5230', sole: '#5a3a20', brow: '#3a2a1a' },
    idle: ['shieldUp', 'march', 'look', 'crossArms'],
    click: 'march',
    signature: ['march', 'shieldUp', 'thrust'],
    dress(k) {
      const { box, pivot, hips, torso, head, arms, onUpdate } = k;
      const metal = k.mat('#aeb4bb', { rough: .45, metal: .6 });
      box(hips, [1.06, .42, .72], [0, -.2, 0], '#a51f1f');
      for (let i = 0; i < 7; i += 1) box(hips, [.12, .5, .06], [-.42 + i * .14, -.32, .38], '#6b4a2b', false);
      [.25, .45, .65, .85].forEach((y) => box(torso, [1.16, .16, .7], [0, y, 0], metal));
      Object.values(arms).forEach((arm) => {
        box(arm.shoulder, [.5, .12, .56], [arm.side * .04, .04, 0], metal);
        box(arm.shoulder, [.46, .1, .54], [arm.side * .04, -.08, 0], metal, false);
      });
      // 紅披風
      const cape = pivot(torso, [0, 1.05, -.38]);
      box(cape, [1.0, 1.7, .06], [0, -.85, 0], '#8e1515');
      // 頭盔與橫向紅冠
      box(head, [1.12, .36, 1.02], [0, 1.02, 0], metal);
      box(head, [1.1, .08, .14], [0, .86, .5], metal, false);
      [-1, 1].forEach((s) => box(head, [.08, .42, .3], [s * .56, .5, .2], metal));
      box(head, [1.0, .08, .3], [0, .88, -.52], metal, false);
      box(head, [.2, .12, .2], [0, 1.24, 0], metal, false);
      box(head, [1.36, .32, .14], [0, 1.42, 0], '#c0281e');
      // 大方盾（左手）與短劍（右手）
      const shield = pivot(arms.left.hand, [.24, -.1, .05]);
      box(shield, [.1, 1.3, .9], [0, 0, 0], '#a51f1f');
      box(shield, [.11, 1.32, .06], [0, 0, .45], '#d4a017', false);
      box(shield, [.11, 1.32, .06], [0, 0, -.45], '#d4a017', false);
      const boss = k.cyl(shield, .14, .1, [.06, 0, 0], '#d4a017');
      boss.rotation.z = Math.PI / 2;
      const sword = pivot(arms.right.hand, [0, -.2, .1]);
      box(sword, [.2, .06, .12], [0, -.02, 0], '#6b4a2b', false);
      box(sword, [.06, .66, .12], [0, -.38, 0], metal, false);
      onUpdate((p, state) => { cape.rotation.x = .08 + Math.abs(p.lLeg - p.rLeg) * .25 + sway(state, 1.5, .04); });
    },
    actions: {
      shieldUp: { duration: 2.4, label: '舉盾防禦', pose: () => ({ lShX: -1.3, lShZ: .25, lElX: -.4, lKnee: .35, rKnee: .35, lLeg: -.15, rLeg: -.15, body: -.08, lean: .12, rShX: -.3, rElX: -.6 }) },
      march: { duration: 2.6, label: '原地踏步', pose: ({ t, talk }) => { const s = Math.sin(t * 6); return { lLeg: Math.max(0, s) * 1.0, lKnee: Math.max(0, s) * 1.4, rLeg: Math.max(0, -s) * 1.0, rKnee: Math.max(0, -s) * 1.4, lShX: -Math.max(0, -s) * .8, rShX: -Math.max(0, s) * .8, body: Math.abs(s) * .06, mouth: talk, headX: -.1 }; } },
      thrust: { duration: 1.6, label: '短劍出擊', quick: true, pose: ({ a }) => ({ rShX: -1.5 + Math.sin(a * Math.PI * 4) * .25, rElX: -.1, lean: .2, lShX: -1.1, lElX: -.5, lLeg: .4, rLeg: -.4, rKnee: .3 }) },
    },
  },
  {
    id: 'palaceMaid',
    short: '清代宮女',
    name: '清代宮女',
    title: '紫禁城來的客人',
    intro: '梳著旗頭、穿淺綠旗裝與花盆底鞋，見人先請安，手絹不離手。',
    lines: ['給您請安～', '這園子可真大，比御花園還大呢。', '主子吩咐的報告，今晚就得交了。'],
    colors: { skin: '#f3d2b5', top: '#9cc9b4', sleeve: '#9cc9b4', longSleeve: true, waist: '#9cc9b4', thigh: '#9cc9b4', shin: '#9cc9b4', shoe: '#ffffff', sole: '#f2f2f2', brow: '#2a1f18', mouth: '#c0394b' },
    face: { eyeStyle: 'smile', blush: '#f2a3a8' },
    lift: .16,
    stride: .7,
    armSwing: .3,
    idle: ['curtsy', 'hankie', 'shy', 'look'],
    stroll: ['look', 'hankie'],
    click: 'curtsy',
    signature: ['curtsy', 'hankie', 'shy'],
    dress(k) {
      const { box, pivot, legs, torso, head, arms, onUpdate } = k;
      const pink = '#e58fa8';
      robe(k, '#9cc9b4', { hem: pink });
      Object.values(legs).forEach((leg) => box(leg.foot, [.18, .18, .22], [0, -.34, .08], '#ffffff', false)); // 花盆底
      const lapel = box(torso, [.12, .8, .02], [-.16, .74, .335], pink, false);
      lapel.rotation.z = .55;
      box(torso, [.52, .1, .5], [0, 1.15, 0], pink, false);
      bellSleeves(k, '#9cc9b4', pink);
      // 旗頭（大拉翅）、花飾、流蘇
      box(head, [1.08, .34, .98], [0, 1.0, -.04], '#151515');
      box(head, [1.72, .56, .18], [0, 1.46, -.12], '#151515');
      [[-.55, '#e0476b'], [-.25, '#f5c542'], [.1, '#f07aa0'], [.45, '#e0476b'], [.7, '#ffffff']].forEach(([x, color], i) => box(head, [.2, .2, .1], [x, 1.42 + (i % 2) * .12, -.01], color, false));
      const tassels = [-1, 1].map((s) => {
        const t = pivot(head, [s * .78, 1.2, -.1]);
        box(t, [.06, .5, .06], [0, -.25, 0], pink, false);
        box(t, [.1, .1, .1], [0, -.52, 0], '#e0476b', false);
        return t;
      });
      box(head, [.82, .3, .3], [0, .32, -.52], '#151515');
      // 手絹
      const hankie = pivot(arms.right.hand, [0, -.22, .12]);
      box(hankie, [.32, .34, .02], [0, -.12, 0], '#f7c6d4', false);
      onUpdate((p, state) => {
        tassels.forEach((t, i) => { t.rotation.z = sway(state, 2.5 + i, .1) - p.headZ; });
        hankie.rotation.x = sway(state, 3.2, .25);
      });
    },
    actions: {
      curtsy: { duration: 2.6, label: '請安', pose: ({ a }) => { const k = Math.sin(Math.PI * a); return { rShX: -.35, rShZ: .3, rElX: -1.25, rElY: .6, lShX: -.35, lShZ: .55, lElX: -1.3, lElY: .8, lKnee: .55 * k, rKnee: .55 * k, lLeg: -.25 * k, rLeg: -.25 * k, body: -.2 * k, headX: .18 * k, headZ: .12 * k }; } },
      hankie: { duration: 2.4, label: '揮手絹', pose: ({ t }) => ({ rShZ: -2.1, rElZ: Math.sin(t * 9) * .5, headZ: .1, mouth: 1 }) },
      shy: { duration: 2.4, label: '掩嘴一笑', pose: () => ({ rShX: -1.0, rElX: -1.95, rElY: .3, headX: .22, headZ: .18, headY: -.2 }) },
    },
  },
  {
    id: 'guangong',
    name: '關公',
    title: '武聖・義薄雲天',
    intro: '紅臉長髯、綠袍金甲，手持青龍偃月刀；撫鬚、亮相、揮刀三種招牌動作。',
    lines: ['義薄雲天。', '過五關斬六將，今天先走完六個館。', '夜讀春秋，白天讀個案。'],
    colors: { skin: '#a8231c', top: '#2e6b3a', sleeve: '#2e6b3a', longSleeve: true, waist: '#c9a227', thigh: '#2e6b3a', shin: '#2e6b3a', shoe: '#1a1a1a', sole: '#ececec', brow: '#111', eye: '#111', mouth: '#a45743' },
    face: { eyeStyle: 'phoenix', browThick: .09, browTilt: .25, smile: false, mouthZ: .546 },
    armSwing: .6,
    idle: ['strokeBeard', 'stance', 'look'],
    click: 'brandish',
    signature: ['brandish', 'strokeBeard', 'stance'],
    dress(k) {
      const { box, pivot, torso, head, arms, onUpdate } = k;
      const gold = k.mat('#c9a227', { rough: .5, metal: .5 });
      robe(k, '#2e6b3a', { hem: '#c9a227' });
      box(torso, [.72, .62, .04], [0, .72, .34], gold, false);
      for (let i = 0; i < 4; i += 1) box(torso, [.72, .02, .05], [0, .5 + i * .14, .345], '#8a6d17', false);
      Object.values(arms).forEach((arm) => box(arm.shoulder, [.48, .14, .56], [arm.side * .04, .02, 0], gold));
      bellSleeves(k, '#2e6b3a', '#c9a227');
      // 綠巾
      box(head, [1.12, .34, 1.02], [0, 1.04, 0], '#2e6b3a');
      box(head, [1.13, .1, 1.04], [0, .88, 0], '#1f4d29', false);
      [-1, 1].forEach((s) => { const tail = box(head, [.12, .5, .06], [s * .2, .7, -.54], '#1f4d29', false); tail.rotation.z = s * .2; });
      // 長髯
      box(head, [.52, .07, .07], [0, .33, .5], '#111', false);
      box(head, [.72, .36, .12], [0, .12, .48], '#111');
      const beard = pivot(head, [0, -.02, .5]);
      box(beard, [.52, 1.0, .1], [0, -.5, 0], '#111');
      box(beard, [.3, .3, .1], [0, -1.12, 0], '#111');
      // 青龍偃月刀
      const blade = pivot(arms.right.hand, [0, -.12, .12]);
      k.cyl(blade, .05, 3.6, [0, .6, 0], '#5b3a1f');
      box(blade, [.12, .9, .44], [0, 2.4, .2], k.mat('#d9dde2', { rough: .3, metal: .7 }));
      box(blade, [.12, .4, .3], [0, 2.95, .32], k.mat('#d9dde2', { rough: .3, metal: .7 }));
      box(blade, [.18, .22, .22], [0, 1.95, 0], gold, false);
      box(blade, [.1, .3, .1], [0, 1.75, .12], '#c0281e', false);
      onUpdate((p, state) => { beard.rotation.x = -p.headX * .6 + sway(state, 1.7, .05); beard.rotation.z = sway(state, 1.1, .04); blade.rotation.x = p.prop; });
    },
    actions: {
      strokeBeard: { duration: 3.0, label: '撫鬚', pose: ({ t }) => ({ lShX: -1.15, lShZ: -.35, lElX: -1.6 + Math.sin(t * 2.2) * .15, lElY: -.6, headX: -.12 }) },
      stance: { duration: 2.6, label: '亮相', pose: () => ({ lKnee: .55, rKnee: .2, lLeg: .45, rLeg: -.35, body: -.12, lShX: -.9, lShZ: .5, lElX: -1.1, rShX: -.4, rShZ: -.4, headY: .4, headX: -.1, eyesOpen: 1 }) },
      brandish: { duration: 2.4, label: '揮舞大刀', pose: ({ a, talk }) => { const k = Math.sin(a * Math.PI * 2); return { rShX: -1.1 + k * .5, rShZ: -.5, rElX: -.3, prop: -.9 + k * .9, torsoYaw: k * .35, lKnee: .3, rKnee: .3, lLeg: .25, mouth: talk, eyesOpen: 1 }; } },
    },
  },
  {
    id: 'mazu',
    name: '媽祖',
    title: '天上聖母',
    intro: '冕冠垂旒、紅袍金霞帔，雙手持笏，總是輕輕浮在地面上方；可以為你賜福。',
    lines: ['風平浪靜，出入平安。', '祝你考試順利、諸事平安。', '出門前，記得先看看天氣。'],
    colors: { skin: '#f6d9be', top: '#b3262d', sleeve: '#b3262d', longSleeve: true, waist: '#d8b04c', thigh: '#b3262d', shin: '#b3262d', shoe: '#d8b04c', sole: '#b8902c', brow: '#3a2a20', mouth: '#b24a4a' },
    face: { eyeStyle: 'calm', blush: '#f0b8b0' },
    calm: true,
    float: .22,
    stride: .6,
    armSwing: 0,
    restPose: { lShX: -.75, lElX: -.95, lShZ: -.05, rShX: -.75, rElX: -.95, rShZ: .05 },
    walkPose(p) { Object.assign(p, { lShX: -.75, lElX: -.95, lShZ: -.05, rShX: -.75, rElX: -.95, rShZ: .05 }); },
    idle: ['bless', 'calmSea', 'look'],
    stroll: ['look'],
    click: 'bless',
    collide: 'look',
    signature: ['bless', 'calmSea', 'bow'],
    dress(k) {
      const { box, pivot, torso, head, arms, onUpdate } = k;
      const gold = k.mat('#d8b04c', { rough: .45, metal: .45 });
      robe(k, '#b3262d', { hem: '#d8b04c' });
      box(torso, [1.32, .26, .82], [0, 1.0, 0], gold);
      box(torso, [.22, 1.0, .02], [0, .5, .335], gold, false);
      box(torso, [.3, .3, .03], [0, .25, .345], '#1f6fb2', false);
      bellSleeves(k, '#b3262d', '#d8b04c');
      // 冕冠與垂旒
      box(head, [1.1, .4, 1.0], [0, 1.05, 0], gold);
      box(head, [.3, .2, .1], [0, 1.18, .5], '#c0281e', false);
      box(head, [1.36, .06, 1.24], [0, 1.3, 0], '#1a1a1a');
      const beads = ['#c0281e', '#f4efe1', '#d8b04c'];
      for (let i = 0; i < 7; i += 1) {
        const x = -.54 + i * .18;
        [[.6, 1], [-.6, -1]].forEach(([z]) => {
          box(head, [.025, .36, .025], [x, 1.1, z], '#d8b04c', false);
          box(head, [.06, .06, .06], [x, .94, z], beads[i % 3], false);
        });
      }
      box(head, [1.0, .5, .2], [0, .4, -.5], '#151515');
      // 笏
      const hu = pivot(arms.right.hand, [.14, -.1, .2]);
      box(hu, [.14, .74, .04], [0, .22, 0], '#efe2b8', false);
      // 賜福時手邊出現的金色光點
      const sparkles = new k.THREE.Group();
      k.root.add(sparkles);
      for (let i = 0; i < 14; i += 1) {
        const s = box(sparkles, [.08, .08, .08], [0, 0, 0], k.mat('#ffd76a', { emissive: '#ffcf4a', glow: 1.2 }), false);
        s.userData.seed = i;
      }
      sparkles.visible = false;
      onUpdate((p, state) => {
        sparkles.visible = p.prop > .05;
        sparkles.children.forEach((s) => {
          const a = state.time * 1.5 + s.userData.seed * .7;
          s.position.set(Math.cos(a) * (1.1 + s.userData.seed % 3 * .25), 1.2 + ((state.time * .8 + s.userData.seed * .23) % 2.6), Math.sin(a) * 1.0);
        });
      });
    },
    actions: {
      bless: { duration: 3.0, label: '賜福', effect: { at: .3, type: 'sparkle' }, pose: ({ a }) => ({ rShX: -1.05, rShZ: -.35, rElX: -1.25, lShX: -.6, lElX: -1.0, headX: .06, prop: Math.sin(Math.PI * a) }) },
      calmSea: { duration: 3.6, label: '風平浪靜', pose: ({ a }) => { const k = Math.sin(Math.PI * a); return { lShZ: 1.3 * k + .1, rShZ: -1.3 * k - .1, lShX: -.75 * (1 - k), rShX: -.75 * (1 - k), lElX: -.25, rElX: -.25, body: .35 * k, headX: -.15 * k }; } },
    },
  },
  {
    id: 'athena',
    name: '雅典娜',
    title: '希臘神話・智慧與策略女神',
    intro: '金色科林斯頭盔、白色長袍與藍披肩，一手長矛、一手刻著貓頭鷹的圓盾。',
    lines: ['智慧就是最好的策略。', '想打贏，先想清楚要在哪裡打。', '祝你的論文口試順利！'],
    colors: { skin: '#f0caa0', top: '#f5f2ea', sleeve: '#f5f2ea', waist: '#c9a54a', thigh: '#f5f2ea', shin: '#f5f2ea', shoe: '#b8864b', sole: '#8a6a40', brow: '#4a3020' },
    face: { blush: '#f0b0a0' },
    stride: .85,
    idle: ['spearRaise', 'crossArms', 'look'],
    click: 'spearRaise',
    signature: ['spearRaise', 'crossArms', 'point'],
    dress(k) {
      const { box, pivot, torso, head, arms } = k;
      const bronze = k.mat('#c9a54a', { rough: .4, metal: .6 });
      robe(k, '#f5f2ea', { hem: '#c9a54a' });
      for (let i = -3; i <= 3; i += 1) if (i) box(torso, [.03, 1.0, .02], [i * .14, .52, .335], '#dcd6c8', false);
      const sash = box(torso, [.26, 1.45, .04], [0, .6, .35], '#3b5d9c', false);
      sash.rotation.z = .7;
      box(torso, [1.04, 1.5, .06], [0, .45, -.37], '#3b5d9c');
      box(head, [.92, .95, .2], [0, .25, -.52], '#5a3a22');
      [-1, 1].forEach((s) => box(head, [.12, .6, .4], [s * .58, .35, -.2], '#5a3a22'));
      box(head, [1.12, .4, 1.04], [0, 1.04, 0], bronze);
      box(head, [1.0, .18, .2], [0, 1.22, .45], bronze, false);
      box(head, [.16, .42, 1.32], [0, 1.46, -.05], '#b8322a');
      // 長矛
      const spear = pivot(arms.right.hand, [0, -.12, .1]);
      k.cyl(spear, .045, 4.0, [0, .8, 0], '#7a5a3a');
      box(spear, [.1, .38, .1], [0, 2.95, 0], bronze);
      // 貓頭鷹圓盾
      const shield = pivot(arms.left.hand, [.26, -.1, .05]);
      const disc = k.cyl(shield, .72, .1, [0, 0, 0], bronze, 20);
      disc.rotation.z = Math.PI / 2;
      box(shield, [.04, .34, .3], [.07, .02, 0], '#f4efe1', false);
      [-1, 1].forEach((s) => box(shield, [.04, .1, .1], [.09, .1, s * .07], '#2a211b', false));
      box(shield, [.04, .06, .06], [.09, -.02, 0], '#d4a017', false);
    },
    actions: {
      spearRaise: { duration: 2.6, label: '舉矛', pose: () => ({ rShZ: -2.5, rShX: -.2, rElX: -.15, lShX: -.9, lElX: -.6, lShZ: .2, headX: -.15, lLeg: .25, lKnee: .2 }) },
    },
  },
  {
    id: 'zeus',
    name: '宙斯',
    title: '希臘神話・眾神之王',
    intro: '白髮白鬍、桂冠與托加長袍，手握雷電；點他會召喚一道閃電照亮整個校園。',
    lines: ['雷霆萬鈞！', '今天的天氣……由我決定。', '奧林帕斯山也沒有這麼大的校園。'],
    colors: { skin: '#e8b98f', top: '#f6f3ec', sleeve: '#e8b98f', waist: '#d4a017', thigh: '#f6f3ec', shin: '#f6f3ec', shoe: '#a07a4a', sole: '#7a5a3a', brow: '#f2f2f2' },
    face: { browThick: .1, smile: false, mouthZ: .586 },
    idle: ['laugh', 'look', 'crossArms'],
    click: 'thunder',
    signature: ['thunder', 'laugh', 'point'],
    dress(k) {
      const { box, pivot, torso, head, arms } = k;
      robe(k, '#f6f3ec', { hem: '#d4a017' });
      const border = box(torso, [.14, 1.5, .04], [.05, .6, .35], '#d4a017', false);
      border.rotation.z = -.6;
      box(torso, [.6, 1.1, .68], [.27, .56, 0], '#f6f3ec');
      const white = '#f2f2f2';
      box(head, [1.1, .3, 1.0], [0, 1.0, 0], white);
      box(head, [1.08, .9, .2], [0, .5, -.5], white);
      [-1, 1].forEach((s) => box(head, [.12, .6, .6], [s * .57, .55, -.1], white));
      box(head, [.6, .08, .08], [0, .34, .5], white, false);
      box(head, [.92, .46, .2], [0, .1, .48], white);
      box(head, [.72, .5, .18], [0, -.3, .46], white);
      box(head, [.4, .3, .16], [0, -.66, .44], white);
      for (let i = 0; i < 10; i += 1) {
        const a = i / 10 * Math.PI * 2;
        box(head, [.18, .1, .12], [Math.sin(a) * .58, .95, Math.cos(a) * .52], i % 2 ? '#4f8a3a' : '#d4a017', false);
      }
      const bolt = pivot(arms.right.hand, [0, -.18, .14]);
      const glow = k.mat('#ffd23a', { emissive: '#ffc400', glow: .9 });
      [[0, .3, .3], [.08, .05, -.35], [-.02, -.25, .35], [.05, -.52, -.3]].forEach(([x, y, r]) => { const b = box(bolt, [.12, .36, .08], [x, y, 0], glow, false); b.rotation.z = r; });
    },
    actions: {
      thunder: { duration: 2.4, label: '召喚雷電', effect: { at: .55, type: 'lightning' }, pose: ({ a, talk }) => (a < .5 ? { rShZ: -2.9, rElX: -.2, rShX: -.1, lShZ: .5, headX: -.3, body: .1 } : { rShX: -1.6, rShZ: -.3, rElX: -.1, lean: .2, lLeg: .4, lKnee: .3, mouth: talk, eyesOpen: 1 }) },
      laugh: { duration: 2.4, label: '哈哈大笑', pose: ({ t }) => ({ lShX: .35, lShZ: .55, lElX: -1.5, lElY: -1.1, rShX: .35, rShZ: -.55, rElX: -1.5, rElY: 1.1, lean: -.15, headX: -.25 + Math.sin(t * 14) * .05, mouth: 1 }) },
    },
  },
  {
    id: 'wukong',
    name: '孫悟空',
    title: '中國神話・齊天大聖',
    intro: '金箍、虎皮裙、金箍棒和一條會擺動的尾巴；會翻筋斗、耍棍，還能駕筋斗雲。',
    lines: ['俺老孫來也！', '一個筋斗雲，十萬八千里。', '火眼金睛，一眼看穿報告的重點。'],
    colors: { skin: '#8a5a2b', headSkin: '#8a5a2b', hand: '#8a5a2b', top: '#e5a32a', sleeve: '#e5a32a', longSleeve: true, waist: '#c0392b', thigh: '#c0392b', shin: '#c0392b', shoe: '#1a1a1a', sole: '#ececec', brow: '#5a3a1a', nose: '#c98f63', mouth: '#5a1f1f' },
    face: { eyeX: .22, mouthZ: .576 },
    idle: ['lookFar', 'staffSpin', 'look', 'somersault'],
    stroll: ['lookFar', 'look'],
    click: 'somersault',
    signature: ['somersault', 'cloudRide', 'staffSpin', 'lookFar'],
    dress(k) {
      const { box, pivot, hips, head, arms, onUpdate } = k;
      const tan = '#e9c39b';
      box(head, [.82, .7, .02], [0, .46, .468], tan, false);
      box(head, [.5, .26, .14], [0, .26, .5], tan, false);
      [-1, 1].forEach((s) => box(head, [.12, .24, .22], [s * .58, .48, 0], tan));
      box(head, [1.1, .3, 1.0], [0, 1.0, -.03], '#8a5a2b');
      box(head, [1.12, .1, 1.04], [0, .86, -.02], '#e3b22a', false);
      box(head, [.16, .14, .06], [0, .88, .52], '#e3b22a', false);
      // 虎皮裙
      box(hips, [1.08, .52, .74], [0, -.2, 0], '#e8902a');
      for (let i = 0; i < 5; i += 1) box(hips, [.06, .4, .76], [-.4 + i * .2, -.24, 0], '#1a1a1a', false);
      // 尾巴
      const tail = pivot(hips, [0, -.1, -.36]);
      const seg1 = pivot(tail, [0, 0, 0]);
      box(seg1, [.14, .14, .6], [0, 0, -.3], '#8a5a2b');
      const seg2 = pivot(seg1, [0, 0, -.58]);
      box(seg2, [.13, .6, .13], [0, .28, 0], '#8a5a2b');
      // 金箍棒
      const staff = pivot(arms.right.hand, [0, -.14, .12]);
      k.cyl(staff, .06, 3.0, [0, .3, 0], '#b3261e');
      k.cyl(staff, .085, .28, [0, 1.7, 0], '#e3b22a');
      k.cyl(staff, .085, .28, [0, -1.1, 0], '#e3b22a');
      // 筋斗雲
      const cloud = new k.THREE.Group();
      k.root.add(cloud);
      [[0, 0, 0, .9], [.7, .1, .2, .6], [-.7, .08, -.1, .65], [.2, .25, -.5, .55], [-.3, .2, .5, .5]].forEach(([x, y, z, s]) => box(cloud, [s * 1.4, s * .7, s * 1.2], [x, y, z], k.mat('#ffffff', { emissive: '#ffe9a8', glow: .25 }), false));
      cloud.visible = false;
      onUpdate((p, state) => {
        seg1.rotation.x = .5 + sway(state, 3, .15);
        seg1.rotation.y = sway(state, 2.2, .35);
        staff.rotation.z = p.prop;
        cloud.visible = p.cloud > .5;
        cloud.position.y = Math.max(0, p.body - .1);
      });
    },
    actions: {
      somersault: { duration: 1.3, label: '翻筋斗', quick: true, pose: ({ a }) => ({ body: Math.sin(Math.PI * a) * 1.6, flip: -a * Math.PI * 2, lKnee: 1.3, rKnee: 1.3, lLeg: -.9, rLeg: -.9, lShX: -1.0, rShX: -1.0, lElX: -1.4, rElX: -1.4, mouth: 1 }) },
      staffSpin: { duration: 2.0, label: '耍金箍棒', pose: ({ t }) => ({ rShX: -1.45, rElX: -.25, prop: t * 14, lShZ: .9, lKnee: .3, rKnee: .3, body: -.06, mouth: 1 }) },
      cloudRide: { duration: 3.4, label: '駕筋斗雲', pose: ({ a }) => ({ body: Math.sin(Math.PI * a) * 2.4, cloud: 1, lKnee: .4, rKnee: .4, lShZ: .6, rShZ: -1.6, rElX: -1.8, headX: -.1, mouth: 1 }) },
      lookFar: { duration: 2.6, label: '火眼金睛', pose: () => ({ rShZ: -1.6, rShX: -.6, rElX: -1.85, headX: -.12, eyesOpen: 1, lean: .1, lKnee: .3, lLeg: .25 }) },
    },
  },
  {
    id: 'change',
    name: '嫦娥',
    title: '中國神話・月宮仙子',
    intro: '高髻插花、粉白長裙與飄逸披帛，懷裡抱著玉兔；會翩翩起舞，也會奔月。',
    lines: ['今晚的月亮好圓。', '玉兔，我們去戲綠塘看月亮吧。', '桂花開了，校園也香香的。'],
    colors: { skin: '#f6d7c0', top: '#f7eef2', sleeve: '#f7eef2', longSleeve: true, waist: '#e88aa6', thigh: '#f2b6c6', shin: '#f2b6c6', shoe: '#f2b6c6', sole: '#e8a0b4', brow: '#2a1f18', mouth: '#c8455c' },
    face: { eyeStyle: 'smile', blush: '#f4a6b2' },
    calm: true,
    float: .14,
    stride: .7,
    armSwing: .3,
    restPose: { lShX: -.55, lElX: -1.45, lElY: -.55 },
    walkPose(p) { Object.assign(p, { lShX: -.55, lElX: -1.45, lElY: -.55 }); },
    idle: ['twirl', 'look', 'bow'],
    stroll: ['look'],
    click: 'twirl',
    collide: 'look',
    signature: ['twirl', 'flyMoon', 'bow'],
    dress(k) {
      const { box, pivot, torso, head, arms, onUpdate } = k;
      robe(k, '#f2b6c6', { hem: '#fbe3ea' });
      box(torso, [.6, .1, .5], [0, 1.15, 0], '#e88aa6', false);
      bellSleeves(k, '#f7eef2', '#e88aa6');
      // 高髻、髮簪、花
      box(head, [1.1, .34, 1.02], [0, 1.0, -.03], '#151515');
      box(head, [.56, .56, .5], [0, 1.4, -.18], '#151515');
      [-1, 1].forEach((s) => box(head, [.3, .36, .3], [s * .36, 1.36, -.25], '#151515'));
      box(head, [.92, 1.1, .18], [0, .25, -.52], '#151515');
      box(head, [.7, .04, .06], [.1, 1.42, .1], '#d8b04c', false);
      box(head, [.18, .18, .1], [-.3, 1.2, .3], '#f07aa0', false);
      // 披帛：身後一道弧、兩端從手肘垂下
      const ribbonMat = k.mat('#9fd3f0', { opacity: .92 });
      const backRibbon = pivot(torso, [0, .75, -.48]);
      box(backRibbon, [1.7, .1, .04], [0, 0, 0], ribbonMat, false);
      const ends = Object.values(arms).map((arm) => {
        const end = pivot(arm.elbow, [arm.side * .2, -.1, -.05]);
        box(end, [.06, 1.1, .04], [0, -.55, 0], ribbonMat, false);
        return end;
      });
      // 玉兔
      const rabbit = pivot(arms.left.hand, [.05, -.12, .22]);
      box(rabbit, [.3, .24, .36], [0, 0, 0], '#ffffff');
      box(rabbit, [.22, .2, .2], [0, .16, .16], '#ffffff');
      [-1, 1].forEach((s) => box(rabbit, [.05, .22, .05], [s * .06, .34, .12], '#ffffff', false));
      [-1, 1].forEach((s) => box(rabbit, [.03, .04, .02], [s * .07, .18, .26], '#e0476b', false));
      onUpdate((p, state) => {
        backRibbon.rotation.x = .2 + sway(state, 1.6, .12);
        ends.forEach((e, i) => { e.rotation.x = -.2 - Math.abs(p.body) * .3 + sway(state, 1.9 + i * .4, .18); e.rotation.z = (i ? 1 : -1) * (.15 + sway(state, 1.3, .08)); });
      });
    },
    actions: {
      twirl: { duration: 2.4, label: '翩翩起舞', pose: ({ a }) => ({ spin: a * Math.PI * 2, rShZ: -1.4, rElX: -.2, body: Math.sin(Math.PI * a) * .3, headX: -.1 }) },
      flyMoon: { duration: 3.8, label: '奔月', pose: ({ a }) => ({ body: Math.sin(Math.PI * a) * 2.8, rShZ: -2.5, rShX: -.3, lKnee: .5, rKnee: .2, headX: -.3 }) },
    },
  },
];

export function createCharacter(THREE, id) {
  const spec = CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
  return spec.create ? spec.create(THREE, spec) : createHumanoid(THREE, spec);
}
