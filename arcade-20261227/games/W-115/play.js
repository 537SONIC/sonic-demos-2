import { loadVoxelAtlas } from './components/sprite-stage/atlas.js?v=depth-4';

const C = {
  road: '#344d4a',
  grass: '#579260',
  sand: '#dfc58a',
  leaf: '#3c9a68',
  bark: '#815338',
  gold: '#ffc75a',
  cream: '#fff0c6',
  dark: '#234348',
};
const STAGES = [
  {
    title: '椰林大道',
    objective: '沿椰林往右，跨越矮欄並跳上青綠跳台。',
    theme: 'avenue',
    length: 3500,
    finish: '椰林校門',
  },
  {
    title: '實習農場',
    objective: '蹲過紅黃拱門、跳過灌溉溝，再沿田埂往右。',
    theme: 'farm',
    length: 3700,
    finish: '豐收小屋',
  },
  {
    title: '校園接力道',
    objective: '交替跳過矮欄和蹲過拱門，沿紅色跑道往右。',
    theme: 'relay',
    length: 3900,
    finish: '接力終點',
  },
];
let atlas;
const asset = (key) => atlas.sprite(key);
function artFor(theme) {
  const walk = [-1, 0, 1].map((step) => asset(`runner-walk-${step}`));
  return {
    palm: asset('palm'),
    tree: asset('campus-tree'),
    coconut: asset('coconut'),
    post: asset('hurdle'),
    beam: asset('low-gate'),
    walk,
    duck: asset('runner-duck'),
    jump: asset('runner-jump'),
    sign: asset(`sign-${theme}`),
    hut: asset('farm-shed'),
    rice: asset('rice-paddy'),
    bench: asset('grandstand-bench'),
    stand: asset('track-grandstand'),
    ridgeFar: asset('ridge-far'),
    ridgeNear: asset('ridge-near'),
    wall: asset(theme === 'avenue' ? 'brick-campus-wall' : 'farm-field-wall'),
    hall: asset('avenue-hall'),
    flag: asset('track-flag'),
    railing: asset('campus-railing'),
    greenhouse: asset('farm-greenhouse'),
    platform: asset(`raised-${theme}`),
    ditch: asset('irrigation-ditch'),
    finish: asset(`finish-${theme}`),
  };
}
function worldFor(stage, a) {
  const pickups = [],
    hazards = [],
    platforms = [],
    checkpoints = [];
  const put = (x, type) => hazards.push({ x, type, hit: false, radius: type === 'duck' ? 35 : 31 });
  const start = stage.theme === 'avenue' ? 640 : stage.theme === 'farm' ? 610 : 620;
  const stride = stage.theme === 'avenue' ? 490 : stage.theme === 'farm' ? 465 : 455;
  for (let i = 0, x = 280; x < stage.length - 150; i++, x += stage.theme === 'farm' ? 195 : 190)
    pickups.push({ x, z: i % 4 === 0 ? 69 : i % 2 ? 21 : 11, got: false });
  const types =
    stage.theme === 'avenue'
      ? ['jump', 'duck', 'jump', 'duck', 'jump', 'duck']
      : stage.theme === 'farm'
        ? ['duck', 'ditch', 'duck', 'jump', 'duck', 'ditch', 'duck']
        : ['jump', 'duck', 'jump', 'duck', 'jump', 'duck', 'jump', 'duck'];
  types.forEach((type, i) => put(start + i * stride, type));
  const decks =
    stage.theme === 'avenue'
      ? [820, 1800, 2780]
      : stage.theme === 'farm'
        ? [1180, 2130, 3050]
        : [760, 1660, 2570];
  for (const x of decks) platforms.push({ x, y: 0, z: 44, w: 240 });
  for (const p of pickups) {
    const deck = platforms.find((deck) => p.x >= deck.x && p.x <= deck.x + deck.w);
    p.floor = deck?.z ?? 0;
    p.z = p.floor + p.z;
  }
  checkpoints.push({
    x: stage.theme === 'avenue' ? 2220 : stage.theme === 'farm' ? 2065 : 2055,
    done: false,
  });
  const scenery = [];
  // Campus planting fills both verges while leaving the runner's y=0 lane clear.
  for (let i = 0, x = 25; x < stage.length + 260; i++, x += stage.theme === 'avenue' ? 185 : 260) {
    const tree = stage.theme === 'avenue' || i % 3 !== 1 ? a.palm : a.tree;
    scenery.push({ x, y: -190 - (i % 2) * 18, a: tree, layer: 0, foliage: true });
    if (stage.theme === 'avenue')
      scenery.push({ x: x + 72, y: 175, a: a.palm, layer: 0, foliage: true, occluder: true });
    if (stage.theme === 'farm' && i % 2 === 0) scenery.push({ x: x + 110, y: 175, a: a.rice, layer: -1 });
    if (stage.theme === 'relay' && i % 3 === 0) scenery.push({ x: x + 110, y: -145, a: a.bench, layer: 0 });
  }
  // Low, overlapping foothill ridges replace the repeated isolated mound silhouette.
  for (let i = 0, x = -230; x < stage.length + 300; i++, x += 610) {
    scenery.push({ x, y: -280, a: i % 2 ? a.ridgeFar : a.ridgeNear, layer: -4 });
    scenery.push({ x: x + 300, y: -247, a: i % 2 ? a.ridgeNear : a.ridgeFar, layer: -3 });
  }
  // Continuous campus construction in the middle distance.
  for (let i = 0, x = -230; x < stage.length + 300; i++, x += stage.theme === 'avenue' ? 305 : 410) {
    scenery.push({ x, y: -225, a: a.wall, layer: 0 });
    scenery.push({ x: x + 170, y: 208, a: a.railing, layer: -1 });
  }
  if (stage.theme === 'avenue') {
    for (let i = 0; i < 4; i++) scenery.push({ x: 340 + i * 960, y: -287, a: a.hall, layer: 0 });
  }
  if (stage.theme === 'farm') {
    for (let i = 0; i < 5; i++) scenery.push({ x: 700 + i * 570, y: -135, a: a.hut, layer: 0 });
    // Larger glasshouses sit behind the furrowed fields and are visible from the start.
    for (let i = 0; i < 5; i++) scenery.push({ x: 260 + i * 790, y: -255, a: a.greenhouse, layer: 0 });
  }
  if (stage.theme === 'relay') {
    for (const x of [180, 1380, 2670]) scenery.push({ x, y: -207, a: a.stand, layer: 0 });
    for (let i = 0, x = 230; x < stage.length; i++, x += 470)
      scenery.push({ x, y: -165 - (i % 2) * 22, a: a.flag, layer: 0 });
  }
  return { pickups, hazards, platforms, checkpoints, scenery };
}

export const game = {
  stages: STAGES.map(({ title, objective }) => ({ title, objective })),
  actions: [
    ['left', '←'],
    ['right', '→'],
    ['jump', '跳躍'],
    ['duck', '蹲下'],
    ['boost', '加速'],
  ],
  keys: {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    Space: 'jump',
    ArrowDown: 'duck',
    KeyS: 'duck',
    ShiftLeft: 'boost',
    ShiftRight: 'boost',
  },
  async prepare() {
    atlas ||= await loadVoxelAtlas(import.meta.url);
  },
  create(index, checkpoint) {
    const st = STAGES[index] || STAGES[0],
      a = artFor(st.theme),
      w = worldFor(st, a),
      saved = checkpoint && typeof checkpoint === 'object' ? checkpoint : null,
      resume = saved?.x ?? (Number.isFinite(checkpoint) ? checkpoint : 0);
    for (const point of w.checkpoints) point.done = point.x <= resume;
    for (const pickup of w.pickups) pickup.got = saved?.taken.includes(pickup.x) || false;
    let x = Math.max(120, Math.min(st.length - 80, resume)),
      vx = 0,
      z = 0,
      vz = 0,
      onGround = true,
      jumpBuffer = 0,
      coyote = 0,
      elapsed = saved?.elapsed ?? 0,
      score = saved?.score ?? 0,
      coconuts = saved?.taken.length ?? 0,
      boost = saved?.boost ?? 100,
      facing = 1,
      hits = 0,
      invuln = 0,
      rolling = 0,
      lastCheckpoint = saved,
      lastHit = '',
      cleared = false;
    const ground = asset(`ground-${st.theme}`);
    const dash = asset(`track-mark-${st.theme}`);
    const pickupHeight = (p) => p.z + 4 * Math.sin(elapsed * 3 + p.x * 0.037);
    const body = () =>
      !onGround
        ? a.jump
        : rolling > 0
          ? a.duck
          : a.walk[Math.abs(vx) > 25 ? Math.floor(elapsed * Math.max(6, Math.abs(vx) / 25)) % 3 : 1];
    function hit(kind) {
      if (invuln > 0) return;
      hits++;
      lastHit = kind;
      invuln = 0.9;
      vx *= 0.55;
      score = Math.max(0, score - 70);
    }
    function moveAlongDecks(target) {
      for (const deck of w.platforms) {
        if (z >= deck.z) continue;
        const left = deck.x - 10;
        const right = deck.x + deck.w + 10;
        // Match the visible end faces and allow a player to back away.
        if (x <= left && target > left) target = left;
        else if (x >= right && target < right) target = right;
        else if (x > left && x < right) target = target <= x ? left : right;
      }
      return target;
    }
    const gameInst = {
      snapshot(){return {x,z,score,coconuts}},
      cpu(){
        const duck=w.hazards.some(h=>h.type==='duck' && Math.abs(h.x-x)<65);
        const jump=onGround&&(w.hazards.some(h=>h.type!=='duck'&&h.x-x>0&&h.x-x<78)||w.platforms.some(p=>p.x-x>0&&p.x-x<75));
        return ['right',...(duck?['duck']:jump?['jump']:[])];
      },
      update(dt, input) {
        if (cleared) return;
        dt = Math.min(0.05, Math.max(0, dt));
        elapsed += dt;
        const left = input.down('left'),
          right = input.down('right'),
          boosting = input.down('boost') && boost > 0,
          ducking = input.down('duck') || (rolling > 0 && z <= 8 &&
            w.hazards.some((h) => h.type === 'duck' && Math.abs(h.x - x) < h.radius));
        const accel = boosting ? 760 : 560;
        if (right) vx += accel * dt;
        else if (left) vx -= accel * dt;
        else vx = Math.sign(vx) * Math.max(0, Math.abs(vx) - 430 * dt);
        if (boosting) {
          vx += 170 * dt;
          boost = Math.max(0, boost - 30 * dt);
        } else boost = Math.min(100, boost + 16 * dt);
        vx = Math.max(-150, Math.min(boosting ? 405 : 300, vx));
        const oldX = x;
        const target = Math.max(34, x + vx * dt);
        const nextX = moveAlongDecks(target);
        if (nextX !== target) vx = 0;
        if (nextX !== x) facing = Math.sign(nextX - x);
        else if (left !== right) facing = right ? 1 : -1;
        x = nextX;
        if (input.pressed('jump')) jumpBuffer = 0.14;
        else jumpBuffer = Math.max(0, jumpBuffer - dt);
        coyote = onGround ? 0.12 : Math.max(0, coyote - dt);
        if (!ducking && jumpBuffer > 0 && (onGround || coyote > 0)) {
          vz = 440;
          onGround = false;
          jumpBuffer = 0;
          coyote = 0;
        }
        const oldZ = z;
        vz -= 1000 * dt;
        z = Math.max(0, z + vz * dt);
        onGround = z === 0;
        // Only a downward crossing lands on the bright surface.
        for (const p of w.platforms)
          if (x >= p.x && x <= p.x + p.w && oldZ >= p.z && z <= p.z && vz < 0) {
            z = p.z;
            vz = 0;
            onGround = true;
          }
        if (onGround) vz = 0;
        invuln = Math.max(0, invuln - dt);
        rolling = ducking ? Math.min(1, rolling + dt * 6) : Math.max(0, rolling - dt * 6);
        for (const h of w.hazards) {
          const gap = Math.abs(h.x - x);
          if (gap >= h.radius) {
            if (gap > h.radius + 4) h.hit = false;
            continue;
          }
          if (h.type === 'ditch' ? z >= 18 : h.type === 'duck' ? (ducking && z <= 8) || z >= 79 : z >= 35)
            continue;
          if (h.type !== 'ditch') {
            const side = (Math.abs(h.x - oldX) >= h.radius ? Math.sign(oldX - h.x) : Math.sign(x - h.x)) || -1;
            x = h.x + side * h.radius;
            vx = 0;
          }
          if (!h.hit && invuln === 0) {
            h.hit = true;
            hit(h.type);
          }
        }
        if (hits >= 3)
          return {
            type: 'fail',
            heading: '再挑戰這一關',
            detail:
              (lastCheckpoint ? '從最近的檢查點繼續。' : '從本關起點重新出發。') +
              (lastHit === 'duck'
                ? '遇到紅黃拱門時，按住 ↓ 和往右。'
                : '遇到矮欄或灌溉溝時，按住往右並跳躍。'),
            checkpoint: lastCheckpoint,
          };
        for (const p of w.pickups)
          if (!p.got && Math.abs(p.x - x) < 35 && Math.abs(z + 32 - (pickupHeight(p) + 7)) < 27) {
            p.got = true;
            coconuts++;
            score += 100;
          }
        for (const c of w.checkpoints)
          if (!c.done && x >= c.x) {
            c.done = true;
            hits = 0;
            score += 250;
            lastCheckpoint = {
              x: c.x,
              elapsed,
              score,
              boost,
              taken: w.pickups.filter((p) => p.got).map((p) => p.x),
            };
          }
        if (x >= st.length) {
          cleared = true;
          const rating =
            elapsed < st.length / 250 && coconuts >= 8
              ? 'A'
              : elapsed < st.length / 185 && coconuts >= 4
                ? 'B'
                : 'C';
          return {
            type: 'clear',
            heading: st.finish,
            detail: `${rating} 評級・${coconuts} 顆椰子・${Math.floor(elapsed)} 秒・${score} 分`,
            checkpoint: lastCheckpoint,
          };
        }
      },
      render(draw) {
        draw.camera(x - 245, 340);
        draw.sky(
          st.theme === 'farm' ? '#bde2ca' : st.theme === 'relay' ? '#a5d1df' : '#99d5d1',
          st.theme === 'farm' ? '#f2e4b8' : '#f7e4b3',
        );
        for (const e of w.scenery) {
          if (e.foliage) draw.shadow(e.x, e.y, 0, 46, { layer: e.layer });
          draw.sprite(e.a, e.x, e.y, 0, { layer: e.layer, occluder: e.occluder });
        }
        // Tile terrain in world coordinates, with fixed dash coordinates so it visibly scrolls.
        const first = Math.floor((x - 435) / 760) * 760;
        for (let sx = first; sx < x + 760; sx += 760) draw.sprite(ground, sx, -8, 0, { layer: -1, sort: 0 });
        for (let sx = Math.floor((x - 245) / 125) * 125; sx < x + 760; sx += 125)
          draw.sprite(dash, sx, 53, 0, { layer: -0.9, sort: 1 });
        for (const p of w.platforms)
          if (p.x < x + 820 && p.x + p.w > x - 100)
            draw.sprite(a.platform, p.x + p.w / 2, p.y, 0, { layer: 0, sort: p.y });
        for (const p of w.pickups)
          if (!p.got && p.x > x - 100 && p.x < x + 760) {
            const height = pickupHeight(p);
            const layer = p.floor ? 1 : 0;
            const radius = height - p.floor > 40 ? 12 : 9;
            draw.shadow(p.x, 0, p.floor, radius + 4, { layer, tint: 'rgba(244, 205, 120, 0.64)' });
            draw.shadow(p.x, 0, p.floor, radius - 3, { layer, tint: 'rgba(16, 25, 27, 0.86)' });
            draw.sprite(a.coconut, p.x, 0, height, { layer, sort: 0 });
          }
        for (const h of w.hazards)
          if (h.x > x - 120 && h.x < x + 760) {
            const art = h.type === 'jump' ? a.post : h.type === 'ditch' ? a.ditch : a.beam;
            draw.sprite(art, h.x, 0, 0, { layer: h.type === 'ditch' ? -0.8 : 0, sort: 3 });
            if (h === w.hazards[0]) {
              draw.sprite(a.sign, h.x - 118, -26, 0, { layer: 0, sort: -26 });
              draw.text(h.type === 'duck' ? '按 ↓ 蹲下' : '空白鍵跳躍', h.x - 118, -24, 51, {
                color: '#fff8dc',
                size: 13,
              });
            }
          }
        for (const c of w.checkpoints)
          if (c.x > x - 100 && c.x < x + 700) {
            draw.sprite(a.sign, c.x, -74, 0, { sort: -74 });
            draw.text(c.done ? '已抵達' : '檢查點', c.x, -70, 51, { color: '#fff8dc', size: 13 });
          }
        const deck = w.platforms.find((p) => x >= p.x && x <= p.x + p.w && z >= p.z);
        draw.shadow(x, 0, deck ? deck.z : 0, Math.max(8, 18 - (z - (deck?.z || 0)) * 0.09), {
          layer: deck ? 1 : 0,
        });
        draw.sprite(body(), x, 0, z, {
          layer: 1,
          focus: true,
          flip: facing < 0,
          alpha: invuln > 0 && Math.floor(elapsed * 12) % 2 ? 0.5 : 1,
        });
        draw.sprite(a.finish, st.length - 60, 0, 0, { layer: 1 });
        draw.text(st.finish, st.length - 90, 0, 92, { color: '#fff8dc', size: 15 });
        const deckAhead = w.platforms.find((p) => x < p.x + p.w && x > p.x - 150);
        if (deckAhead && x <= deckAhead.x && z < 30)
          draw.text('按住往右，再跳上青綠面', x + 80, -115, 65, {
            color: '#eafff8',
            size: 13,
          });
      },
      guide() {
        if (invuln > 0) {
          return lastHit === 'duck'
            ? '遇到紅黃拱門時，按住 ↓ 或「蹲下」，同時往右。'
            : lastHit === 'ditch'
              ? '越過灌溉溝時，按住往右，再按跳躍越過整條水溝。'
              : '跳過矮欄時，按住往右，再按空白鍵或「跳躍」。';
        }
        const deck =
          onGround && w.platforms.find((p) => x >= p.x && x < p.x + p.w && Math.abs(z - p.z) < 0.01);
        const blocked = w.hazards.find((h) => h.hit && Math.abs(h.x - x) <= h.radius + 4);
        if (blocked?.type === 'duck') return '拱門擋住了。按住 ↓ 或「蹲下」，再往前。';
        if (blocked?.type === 'jump') return '矮欄擋住了。按住移動鍵，再按跳躍。';
        const danger = w.hazards.find((h) => h.x - x >= -24 && h.x - x < 175);
        const nextDeck = w.platforms.find((p) => p.x - x >= 0 && p.x - x < 155);
        if (deck && (!danger || danger.x - x > 110)) return '已站上青綠跳台。繼續往右可回到跑道。';
        if (danger && (!nextDeck || danger.x < nextDeck.x)) {
          if (danger.type === 'duck') return '前方是紅黃拱門。保持往右，按住 ↓ 或「蹲下」。';
          if (danger.type === 'ditch') return '前方是灌溉溝。保持往右，按跳躍越過水面。';
          return '前方是矮欄。保持往右，接近時按跳躍跨過。';
        }
        if (nextDeck) return '青綠亮邊可以落腳。按住往右，同時按空白鍵或「跳躍」。';
        return '按 → 或 D 往右。青綠亮邊可落腳，留意跑道上的紅黃障礙。';
      },
      hud() {
        return `體力 ${'♥'.repeat(Math.max(0, 3 - hits))}${'♡'.repeat(Math.min(3, hits))}　椰子 ${coconuts}　分數 ${score}　${Math.floor(elapsed)} 秒　加速 ${Math.round(boost)}%${lastCheckpoint ? '　已記錄檢查點' : ''}`;
      },
    };
    return gameInst;
  },
};
