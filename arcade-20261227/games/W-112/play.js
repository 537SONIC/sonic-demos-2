import { loadVoxelAtlas } from './components/sprite-stage/atlas.js?v=depth-4';
import { WORLD_VIEW_WIDTH } from './components/sprite-stage/stack.js?v=depth-4';
let atlas;

// Three chapters of a very ordinary day on campus.
export const game = {
  stages: [
    { title: '崩壞街區', objective: '穿過失控的街區，前往校園入口。' },
    { title: '實習審核區', objective: '避開審核機器，帶著課本抵達企業大門。' },
    { title: '企業核心', objective: '看準核心機器人的攻擊空檔，為自己爭取畢業。' },
  ],
  actions: [
    ['left', '←'],
    ['right', '→'],
    ['jump', '跳躍'],
    ['pulse', '手機脈衝'],
    ['paper', '課本紙張'],
  ],
  keys: {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    Space: 'jump',
    ArrowUp: 'jump',
    KeyW: 'jump',
    KeyZ: 'pulse',
    KeyJ: 'pulse',
    KeyX: 'paper',
    KeyK: 'paper',
  },
  async prepare() {
    atlas ||= await loadVoxelAtlas(import.meta.url);
  },
  create(index, checkpoint) {
    return makeStage(index, checkpoint);
  },
};

function makeStage(index, checkpoint) {
  const i = Math.max(0, Math.min(2, index | 0));
  const lengths = [2650, 3150, 2700],
    length = lengths[i];
  const palettes = [
    ['#28354d', '#c87766', '#536879', '#283d4b', '#e8b479'],
    ['#313b58', '#d3a795', '#687f88', '#354e5d', '#f3d593'],
    ['#252940', '#926d84', '#4f6476', '#263541', '#ffb66f'],
  ];
  const p = palettes[i];
  const sprite = (key) => atlas.sprite(key);
  const hero = [0, 1, 2].map((n) => sprite(`hero_${n}`));
  const bot = [0, 1, 2].map((n) => sprite(`bot_${n}`));
  const drone = sprite('drone'),
    ranged = sprite('ranged'),
    bossSprite = sprite('boss');
  const paperSprite = sprite('paper'),
    bolt = sprite('bolt'),
    flare = sprite('flare');
  const pulseFx = sprite('pulse'),
    beam = sprite('beam');
  const ground = sprite(`ground_${i}`),
    verge = sprite(`verge_${i}`);
  const building = sprite('building'),
    tower = sprite('tower'),
    office = sprite('office');
  const industry = sprite('industry'),
    tree = sprite('tree'),
    barrier = sprite('barrier');
  const gate = sprite('gate'),
    lamp = sprite('lamp'),
    checkpointSprite = sprite('checkpoint');
  const skyline = [sprite(`skyline_${i}`), sprite(`skyline_${(i + 1) % 3}`)];
  const sceneBack = i === 0 ? sprite('ruin_front') : i === 1 ? sprite('review_wing') : sprite('core_tanks');
  const sceneProp = i === 0 ? sprite('utility') : i === 1 ? sprite('divider') : sprite('vent_block');
  const foreground = i === 0 ? sprite('rubble') : i === 1 ? sprite('divider') : sprite('foreground_pipe');
  const sceneLink = i === 0 ? sprite('ruin_link') : i === 1 ? sprite('review_wing') : sprite('hall_frame');
  const scenery = [];
  for (let x = 90; x < length + 500; x += 210) {
    scenery.push({
      x,
      y: -145 - (((x / 210) | 0) % 2) * 45,
      sprite: ((x / 210) | 0) % 3 === 0 ? tower : i === 1 ? office : i === 2 ? industry : building,
    });
    scenery.push({ x: x + 95, y: 142, sprite: ((x / 210) | 0) % 2 ? tree : lamp });
  }
  const checkpoints = [
    [975, 1750],
    [905, 2190],
    [1010, 1680, 2120],
  ][i];
  // Only resume at this stage’s recorded safe rest points.
  const start = Number.isFinite(checkpoint)
    ? [80, ...checkpoints].filter((x) => x <= checkpoint).pop() ?? 80
    : 80;
  const player = {
    x: start,
    z: 0,
    vz: 0,
    hp: 5,
    inv: start > 80 ? 1.35 : 0,
    facing: 1,
    pulse: 0,
    paper: 0,
    coyote: 0,
    jumpBuffer: 0,
  };
  const enemies = [];
  const positions =
    i === 0
      ? [530, 850, 1200, 1590, 1960, 2250]
      : i === 1
        ? [480, 750, 1080, 1380, 1670, 1980, 2350, 2710]
        : [520, 850, 1190, 1530, 1830];
  positions.forEach((x, n) =>
    enemies.push({
      x,
      base: x,
      hp: n % 3 === 1 ? 2 : 3,
      type: n % 3 === 1 ? 'drone' : n % 3 === 2 ? 'ranged' : 'bot',
      phase: n * 1.2,
      hit: 0,
      attack: 1.5 + (n % 3) * 0.5,
    }),
  );
  const blocks = (i === 0 ? [680, 1450, 2080] : i === 1 ? [620, 1230, 1870, 2520] : [730, 1390]).map((x) => ({
    x,
  }));
  // Allow the foot to catch an edge, with more side clearance for the body.
  const crateTop = 33,
    crateHalf = 27,
    crateContact = 33,
    crateSide = 39;
  const enemyZ = (e) => e.type === 'drone' ? 43 + Math.sin(e.phase * 3) * 5 : 0;
  const enemyRadius = (e) => e.type === 'drone' ? 24 : 29;
  const enemyOverlapsHeight = (e, z) => z < enemyZ(e) + (e.type === 'drone' ? 18 : 55) && z + 67 > enemyZ(e);
  function stopAtInterval(from, to, left, right) {
    if (from <= left && to > left) return left;
    if (from >= right && to < right) return right;
    if (left < from && from < right) return from - left < right - from ? left : right;
    return to;
  }
  function movePlayerX(target) {
    const from = player.x;
    let x = Math.max(25, Math.min(length - 20, target));
    for (const e of enemies) {
      if (e.hp <= 0 || !enemyOverlapsHeight(e, player.z)) continue;
      const radius = enemyRadius(e);
      x = stopAtInterval(from, x, e.x - radius, e.x + radius);
    }
    if (player.z < crateTop - 0.01) {
      for (const b of blocks) x = stopAtInterval(from, x, b.x - crateSide, b.x + crateSide);
    }
    player.x = x;
  }
  function supportHeight(x, z) {
    return z >= crateTop && blocks.some((b) => Math.abs(x - b.x) <= crateHalf) ? crateTop : 0;
  }
  function supportAt(x, z) {
    return (
      z <= 0.01 || blocks.some((b) => Math.abs(x - b.x) <= crateContact && Math.abs(z - crateTop) < 0.01)
    );
  }
  let boss = i === 2 ? { x: 2350, hp: 14, phase: 'rest', timer: 1.5, facing: -1, hit: 0 } : null;
  let shots = [],
    hostileShots = [],
    effects = [],
    time = 0,
    camera = Math.max(0, start - 190),
    done = false;
  let cp = start > 80 ? start : 80;
  let waitingToResume = start > 80;
  const jumpingSprite = sprite('hero_jump');
  let oldRenderX = start;
  const addEffect = (x, z, kind) => effects.push({ x, z, kind, t: kind === 'pulse' ? 0.25 : 0.32 });
  function hurtPlayer(amount, fromX) {
    if (player.inv > 0) return;
    player.hp -= amount;
    player.inv = 1.15;
    player.vz = 175;
    movePlayerX(player.x + (player.x < fromX ? -42 : 42));
    addEffect(player.x, player.z + 32, 'hurt');
  }
  function hitEnemy(e, damage) {
    e.hp -= damage;
    e.hit = 0.22;
    addEffect(e.x, 35, 'hit');
  }
  return {
    snapshot(){return {x:player.x,z:player.z,hp:player.hp}},
    cpu(){return ['right','paper','pulse',...(blocks.some(b=>b.x-player.x>8 && b.x-player.x<65 && player.z<crateTop)?['jump']:[])]},
    update(dt, input) {
      if (done) return;
      if (waitingToResume) {
        if (!['left', 'right', 'jump', 'pulse', 'paper'].some((key) => input.down(key) || input.pressed(key))) return;
        waitingToResume = false;
      }
      dt = Math.min(0.05, Math.max(0, dt));
      time += dt;
      player.inv = Math.max(0, player.inv - dt);
      player.pulse = Math.max(0, player.pulse - dt);
      player.paper = Math.max(0, player.paper - dt);
      let dir = (input.down('right') ? 1 : 0) - (input.down('left') ? 1 : 0);
      if (dir) player.facing = dir;
      const wasSupported = supportAt(player.x, player.z) && player.vz <= 0;
      player.coyote = wasSupported ? 0.1 : Math.max(0, player.coyote - dt);
      player.jumpBuffer = input.pressed('jump') ? 0.16 : Math.max(0, player.jumpBuffer - dt);
      movePlayerX(player.x + dir * 170 * dt);
      if (boss?.hp > 0) player.x = Math.min(player.x, boss.x - 54);
      if (player.jumpBuffer > 0 && player.coyote > 0) {
        player.vz = 370;
        player.coyote = 0;
        player.jumpBuffer = 0;
      }
      const oldZ = player.z;
      player.vz -= 880 * dt;
      let nextZ = player.z + player.vz * dt;
      if (player.vz <= 0) {
        for (const b of blocks) {
          if (Math.abs(player.x - b.x) <= crateContact && oldZ >= crateTop && nextZ <= crateTop) {
            nextZ = crateTop;
            player.vz = 0;
            break;
          }
        }
      }
      // An actor leaving the edge drops outside the side collision box.
      if (nextZ < crateTop && oldZ >= crateTop) {
        for (const b of blocks) {
          const offset = player.x - b.x;
          if (Math.abs(offset) < crateSide) player.x = b.x + Math.sign(offset) * crateSide;
        }
      }
      if (nextZ <= 0) {
        nextZ = 0;
        player.vz = 0;
      }
      player.z = nextZ;
      if ((input.down('pulse') || input.pressed('pulse')) && player.pulse <= 0) {
        player.pulse = 0.65;
        addEffect(player.x, player.z + 32, 'pulse');
        for (const e of enemies)
          if (
            e.hp > 0 &&
            Math.abs(e.x - player.x) < 105 &&
            Math.abs((e.type === 'drone' ? 45 : 25) - player.z) < 75
          )
            hitEnemy(e, 1);
        if (boss && boss.hp > 0 && Math.abs(boss.x - player.x) < 135) {
          boss.hp--;
          boss.hit = 0.2;
        }
      }
      if ((input.down('paper') || input.pressed('paper')) && player.paper <= 0) {
        player.paper = 0.34;
        shots.push({ x: player.x + player.facing * 25, z: player.z + 36, v: player.facing * 370, life: 1.3 });
      }
      for (const s of shots) {
        s.x += s.v * dt;
        s.life -= dt;
        for (const e of enemies)
          if (
            s.life > 0 &&
            e.hp > 0 &&
            Math.abs(e.x - s.x) < 24 &&
            Math.abs((e.type === 'drone' ? 55 : 32) - s.z) < 48
          ) {
            hitEnemy(e, 1);
            s.life = 0;
          }
        if (boss && boss.hp > 0 && s.life > 0 && Math.abs(boss.x - s.x) < 48 && s.z < 130) {
          boss.hp--;
          boss.hit = 0.2;
          s.life = 0;
        }
      }
      shots = shots.filter((s) => s.life > 0);
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        e.phase += dt;
        e.hit = Math.max(0, e.hit - dt);
        e.attack -= dt;
        const target = e.base + Math.sin(e.phase * (e.type === 'drone' ? 1.6 : 1)) * (e.type === 'ranged' ? 12 : 45);
        const radius = enemyRadius(e);
        let touchingPlayer = false;
        if (enemyOverlapsHeight(e, player.z)) {
          const left = player.x - radius;
          const right = player.x + radius;
          const next = stopAtInterval(e.x, target, left, right);
          touchingPlayer = next !== target || Math.abs(e.x - player.x) <= radius + 0.1;
          // Keep a patrol on the same side throughout contact, including knockback immunity.
          e.x = next;
        } else {
          e.x = target;
        }
        if (e.type !== 'drone') {
          for (const b of blocks) {
            if (e.base < b.x && e.x > b.x - 33) e.x = b.x - 33;
            if (e.base > b.x && e.x < b.x + 33) e.x = b.x + 33;
          }
        }
        e.x = Math.max(25, Math.min(length - 20, e.x));
        if (e.type === 'ranged' && e.attack <= 0 && Math.abs(player.x - e.x) < 440) {
          hostileShots.push({ x: e.x, z: 26, v: player.x < e.x ? -210 : 210, life: 2.4 });
          e.attack = 3.1;
        }
        if (e.type === 'ranged' && e.attack <= 0) e.attack = 0.3;
        if (touchingPlayer) hurtPlayer(1, e.x);
      }
      for (const shot of hostileShots) {
        const from = shot.x;
        let to = shot.x + shot.v * dt;
        // Resolve the first obstacle along the shot's path, including at large frame steps.
        if (shot.z <= crateTop) {
          for (const b of blocks) {
            const edge = shot.v > 0 ? b.x - crateHalf : b.x + crateHalf;
            if ((shot.v > 0 && from <= edge && to >= edge) ||
                (shot.v < 0 && from >= edge && to <= edge)) {
              to = edge;
              shot.life = 0;
            }
          }
        }
        const crossedPlayer = Math.min(from, to) <= player.x + 19 && Math.max(from, to) >= player.x - 19;
        if (crossedPlayer && shot.z >= player.z && shot.z <= player.z + 65) {
          hurtPlayer(1, from);
          shot.life = 0;
        }
        shot.x = to;
        shot.life -= dt;
      }
      hostileShots = hostileShots.filter((shot) => shot.life > 0);
      if (boss && boss.hp > 0) {
        boss.hit = Math.max(0, boss.hit - dt);
        boss.timer -= dt;
        if (boss.timer <= 0) {
          if (boss.phase === 'rest') {
            boss.phase = 'warn';
            boss.timer = 1.05;
            boss.facing = player.x < boss.x ? -1 : 1;
          } else if (boss.phase === 'warn') {
            boss.phase = 'strike';
            boss.timer = 0.3;
          } else if (boss.phase === 'strike') {
            boss.phase = 'rest';
            boss.timer = 1.7;
          }
        }
        if (
          boss.phase === 'strike' &&
          (player.x - boss.x) * boss.facing > 0 &&
          Math.abs(player.x - boss.x) < 230 &&
          player.z < 55
        )
          hurtPlayer(1, boss.x);
      }
      for (const e of effects) e.t -= dt;
      effects = effects.filter((e) => e.t > 0);
      for (const x of checkpoints) if (player.x >= x && x > cp) cp = x;
      camera +=
        (Math.max(0, Math.min(length - WORLD_VIEW_WIDTH, player.x - 260)) - camera) * Math.min(1, dt * 5);
      if (player.hp <= 0) {
        done = true;
        return {
          type: 'fail',
          heading: '先喘口氣',
          detail:
            cp > 80
              ? '休息點已記錄。重來時會補滿體力。'
              : '還沒到休息點。從本關起點重來，按住 X 或「課本紙張」可以連續發射。',
          checkpoint: cp > 80 ? cp : undefined,
        };
      }
      if (player.x > length - 115 && (!boss || boss.hp <= 0)) {
        done = true;
        return {
          type: 'clear',
          heading: i === 2 ? '畢業不只是一份履歷' : '通過了！',
          detail: i === 2 ? '你走出了演算法替你安排的路。' : '下一段旅程等著你。',
        };
      }
    },
    render(draw) {
      draw.sky(p[0], p[1]);
      draw.camera(camera, 340);
      for (let n = 0; n < 11; n++) {
        const x = Math.floor((camera * 0.68) / 110) * 110 + n * 110 - 110;
        draw.sprite(skyline[n % 2], x + camera * 0.32, -230 - i * 13, 0, { layer: -3 });
      }
      for (const s of scenery) draw.sprite(s.sprite, s.x, s.y, 0, { layer: s.y > 0 ? 0 : -2, occluder: s.y > 0 });
      for (let x = 0; x < length + 200; x += 180) draw.sprite(sceneLink, x, -132, 0, { layer: -2 });
      for (let x = 120; x < length + 200; x += 420) {
        draw.sprite(sceneBack, x, -112, 0, { layer: -2 });
        draw.sprite(sceneProp, x + 160, -150, 0, { layer: -1 });
        draw.sprite(foreground, x + 70, 270, 0, { layer: 1 });
      }
      for (let x = 0; x < length + 300; x += 300) {
        draw.sprite(ground, x, 0, 0, { layer: -1 });
        draw.sprite(verge, x, 180, 0, { layer: -1, sort: 181 });
      }
      for (const x of checkpoints) {
        draw.sprite(checkpointSprite, x, 75, 0, { alpha: x <= cp ? 1 : 0.7 });
        if (Math.abs(player.x - x) < 100)
          draw.text(x <= cp ? '已記錄休息點' : '休息點', x, 75, 96, { size: 13, color: '#effff8' });
      }
      for (const b of blocks) {
        draw.shadow(b.x, 0, 0, 24);
        draw.sprite(barrier, b.x, 0);
        if (player.x > b.x - 235 && player.x <= b.x - crateContact && player.z < crateTop)
          draw.text('按住往右，再跳上箱頂', b.x, -25, 84, { size: 14, color: '#effff8' });
      }
      draw.sprite(gate, length - 85, -8, 0, { layer: 0 });
      if (i === 0) {
        draw.text('校園入口', length - 85, -30, 120, { size: 16, color: '#fff1d3' });
        draw.text('實習保證？', 1000, -175, 126, { size: 14, color: '#ffe5ba' });
      }
      if (i === 1) {
        draw.text('履歷審核中', 970, -175, 125, { size: 14, color: '#ffe5ba' });
        draw.text('企業核心', length - 85, -30, 120, { size: 16, color: '#fff1d3' });
      }
      if (i === 2) draw.text('績效就是一切？', 2110, -175, 126, { size: 14, color: '#ffe5ba' });
      for (const e of enemies)
        if (e.hp > 0) {
          const z = enemyZ(e);
          const floor = supportHeight(e.x, z);
          draw.shadow(e.x, 0, floor, e.type === 'drone' ? 15 : 20, { layer: floor ? 1 : 0 });
          draw.sprite(
            e.type === 'drone' ? drone : e.type === 'ranged' ? ranged : bot[Math.floor(e.phase * 5) % 3],
            e.x,
            0,
            z,
            { alpha: e.hit > 0 ? 0.5 : 1, flip: e.x > player.x },
          );
          if (e.type === 'ranged' && e.attack < 0.8 && e.attack > 0 && Math.abs(e.x - player.x) < 440)
            draw.sprite(flare, e.x, 0, 70, { layer: 1, alpha: 0.5 + Math.sin(time * 18) * 0.4 });
        }
      if (boss && boss.hp > 0) {
        draw.shadow(boss.x, 0, 0, 43);
        draw.sprite(bossSprite, boss.x, 0, 0, { flip: boss.facing > 0, alpha: boss.hit > 0 ? 0.55 : 1 });
        if (boss.phase === 'warn') {
          draw.text('即將掃描！跳起或退開', boss.x - 95, -15, 130, { size: 17, color: '#fff1a6' });
          draw.sprite(flare, boss.x + boss.facing * 45, 0, 50, {
            layer: 1,
            alpha: 0.55 + Math.sin(time * 16) * 0.4,
          });
        }
        if (boss.phase === 'strike')
          draw.sprite(beam, boss.x + boss.facing * 110, 0, 28, {
            layer: 1,
            alpha: 0.75 + Math.sin(time * 30) * 0.2,
          });
      }
      for (const s of hostileShots) draw.sprite(bolt, s.x, 0, s.z, { layer: 1 });
      for (const s of shots) draw.sprite(paperSprite, s.x, 0, s.z, { layer: 1 });
      const floor = supportHeight(player.x, player.z);
      draw.shadow(player.x, 0, floor, Math.max(8, 20 - (player.z - floor) * 0.11), {
        layer: floor ? 1 : 0,
      });
      draw.sprite(
        player.vz !== 0
          ? jumpingSprite
          : hero[Math.abs(player.x - oldRenderX) > 1 ? Math.floor(time * 9) % 3 : 1],
        player.x,
        0,
        player.z,
        {
          flip: player.facing < 0,
          focus: true,
          layer: floor ? 1 : 0,
          alpha: player.inv > 0 && Math.floor(time * 12) % 2 === 0 ? 0.45 : 1,
        },
      );
      oldRenderX = player.x;
      for (const e of effects)
        draw.sprite(e.kind === 'pulse' ? pulseFx : flare, e.x, 0, e.z, {
          layer: 1,
          alpha: Math.min(1, e.t * 4),
        });
    },
    guide() {
      if (waitingToResume) return '已回到休息點，體力補滿。按 → 或 D 繼續，按住 X 可發射。';
      if (boss?.hp > 0 && player.x > boss.x - 410) {
        if (boss.phase !== 'rest') return '核心正在掃描。看到預警就跳起，或往左退開。';
        return '核心擋住出口。面向它按住 X（課本紙張），靠近時按 Z（手機脈衝）。';
      }
      if (blocks.some((b) => Math.abs(player.x - b.x) <= crateContact && player.z === crateTop))
        return '已站上青綠箱頂。可以往前走下，或再跳一次。';
      if (blocks.some((b) => b.x - player.x >= crateContact && b.x - player.x < 140 && player.z < crateTop))
        return '青綠箱頂可以落腳。按住往右，同時按空白鍵或「跳躍」。';
      if (
        enemies.some(
          (e) =>
            e.hp > 0 &&
            e.type === 'ranged' &&
            e.attack > 0 &&
            e.attack < 0.8 &&
            Math.abs(player.x - e.x) < 370,
        )
      )
        return '機器亮橘燈時準備發射。跳過靠近地面的彈道。';
      return '按 → 或 D 往右。按住 X（課本紙張），敵人靠近時按 Z（手機脈衝）。';
    },
    hud() {
      return `體力 ${'♥'.repeat(Math.max(0, player.hp))}${'♡'.repeat(Math.max(0, 5 - player.hp))}　${boss && boss.hp > 0 ? `核心機器人 ${Math.max(0, boss.hp)}/14` : `進度 ${Math.min(100, Math.floor((player.x / length) * 100))}%`}${cp > 80 ? '　已記錄休息點' : ''}`;
    },
  };
}
