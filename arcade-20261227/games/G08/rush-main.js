// 同學，上課啦！（works/campus-rush/，原名「像素校園趕課遊戲」）。
// 校園模型、碰撞、人潮與天光都引用首頁元件的 models/（components/sonic-voxel-campus-hero/models/），本頁不複製 scene 檔。
// 第一階段（2026-11-17）：像素風繪製、追尾與第一人稱鏡頭、外圍街區生成、隨機起點與最短時間、加速時鐘與限時、門口判定與結算、
// 手機畫面樣式的操作介面，以及行人、車子、紅綠燈三種阻礙。
import * as THREE from './three.module.js';
import { createCampusCore } from 'https://537sonic.cc/components/sonic-voxel-campus-hero/models/campus-core.js';
import { smoothTurnYaw } from './components/sonic-voxel-campus-hero/models/campus-collision.js';
import { mapPoint, BOULEVARD_SLOPE_TOP } from './components/sonic-voxel-campus-hero/models/campus-map.js';
import { buildWalkGraph, createCrowd, lightingAt } from 'https://537sonic.cc/components/sonic-voxel-campus-hero/models/campus-life.js';
import { createPixelRenderer, FLICKER_LEVELS } from 'https://537sonic.cc/works/campus-rush/pixel-render.js';
import { createRushCamera } from 'https://537sonic.cc/works/campus-rush/rush-camera.js';
import { createStudent } from 'https://537sonic.cc/works/campus-rush/student.js';
import { createWorld, ARTERIAL_Z, CHUNK } from 'https://537sonic.cc/works/campus-rush/rush-world.js';
import { createChunkManager } from './rush-chunks.js';
import { createRushNav } from 'https://537sonic.cc/works/campus-rush/rush-nav.js';
import { createTraffic, nearbyLinks, sampleLink } from 'https://537sonic.cc/works/campus-rush/rush-traffic.js';
import { createStreetEvents } from 'https://537sonic.cc/works/campus-rush/rush-events.js';
import { createOddities } from 'https://537sonic.cc/works/campus-rush/rush-oddities.js';
import { createGame, RULES, BUILDING_NAMES } from 'https://537sonic.cc/works/campus-rush/rush-game.js';
import { createStreetLife } from 'https://537sonic.cc/works/campus-rush/rush-life.js';
import { createFx } from 'https://537sonic.cc/works/campus-rush/rush-fx.js';
import { createAudio } from 'https://537sonic.cc/works/campus-rush/rush-audio.js';
import { nameFor } from 'https://537sonic.cc/works/campus-rush/rush-names.js';
import { createSigns } from 'https://537sonic.cc/works/campus-rush/rush-signs.js';

const params = new URLSearchParams(window.location.search);
const canvas = document.querySelector('#rush-canvas');
const loading = document.querySelector('#loading');
const coarse = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 720;
// 畫質（細節提升 D7）：精簡時車輛、行人、粒子的數量與載入範圍比較少。手機預設精簡，可以在設定表單更改，重新整理後生效。
const savedQuality = (() => { try { return JSON.parse(window.localStorage.getItem('campusRushSettings') || '{}').quality; } catch (error) { return null; } })();
const quality = params.get('quality') || savedQuality || (coarse ? 'low' : 'high');
const lite = window.__lighter || quality === 'low';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- 單位與速度（規劃文件第 5.3 節：開工時校準） ----------
// 以操場校準：模型的操場外緣 18.4 × 9.2 單位，對應 400 公尺跑道約 176 × 93 公尺 → 地圖上 1 單位約 10 公尺。
// 跑速每秒 3.5 公尺（遊戲時間）；時鐘 6 倍 → 畫面上每秒 2.1 單位。
export const TUNING = {
  metresPerUnit: 10,
  clockRate: 6,
  runMetresPerSecond: 3.5,
  sprintFactor: 1.45,
  turnRate: 2.5,
  playerRadius: .2,
  gateDelay: 15,        // 進校門要繞過車道的固定延誤（遊戲時間的秒數）
};
const RUN_SPEED = TUNING.runMetresPerSecond / TUNING.metresPerUnit * TUNING.clockRate;

// ---------- 場景 ----------
const scene = new THREE.Scene();
// 霧的距離配合外圍區塊的載入範圍：看得到的地方都已經生成
const CHUNK_RADIUS = Number(params.get('radius')) || (lite ? 3 : 4);
scene.fog = new THREE.Fog('#8fc7ff', CHUNK_RADIUS * CHUNK * .45, CHUNK_RADIUS * CHUNK + 4);
const camera = new THREE.PerspectiveCamera(56, 1, .1, 320);
const pixel = createPixelRenderer({ THREE, canvas, scene, camera });

const hemi = new THREE.HemisphereLight('#bfe7ff', '#102b17', 2.4);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d2', 3.6);
sun.castShadow = !coarse;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 });
sun.shadow.bias = -.0006;
scene.add(sun, sun.target);
pixel.renderer.shadowMap.enabled = !window.__lighter && !coarse;

// 建物名牌：首頁與實驗室用永遠面向鏡頭、穿透建物的名牌；趕課遊戲要玩家自己認路，所以不放。門口的像素門牌之後另外做。
// 校外的碰撞與校門：交給 campus-collision.js 的 world 參數。chunkManager 在校園建好之後才建立，所以先用變數轉接。
let chunkManager = null;
let worldRules = null;
const core = createCampusCore({
  THREE,
  scene,
  buildingTag: () => {},
  collisionOptions: {
    world: {
      blockedOutside: (x, z, rad) => (chunkManager ? chunkManager.blocked(x, z, rad) : false),
      isGate: (x, z) => isGate(x, z),
    },
  },
});
const { campus, collisionSystem } = core;

// ---------- 世界規則：校地外框、坡度、校門與側門 ----------
const PLATE_Z = mapPoint(0, 1424)[1] + .2; // 這條線以南是校門前的遠東路路段
const MAIN_GATE = { x: mapPoint(548.5, 0)[0], z: ARTERIAL_Z, name: '大門' };
// 側門是為了遊戲設的出入口（校內外路網相接的位置），不代表實際的校門位置。
// 2026-11-17 Sonic 決定：只保留運動場南側、球場旁的這一個側門（原本另有北側與西側兩個）。
const SIDE_GATES = [
  { name: '側門', x: 26.45, z: 6.35, nx: .9, nz: .45 },
].map((g) => { const n = Math.hypot(g.nx, g.nz); return { ...g, nx: g.nx / n, nz: g.nz / n }; });
function isGate(x, z) {
  if (z > PLATE_Z) return true;
  return SIDE_GATES.some((g) => Math.hypot(x - g.x, z - g.z) < 1.35);
}
const worldConfig = {
  seed: Number(params.get('seed')) || 537,
  polygon: campus.campusPolygon,
  slope: { z0: mapPoint(0, 992)[1], z1: mapPoint(0, 1448)[1], neckZ: mapPoint(0, 1120)[1], top: BOULEVARD_SLOPE_TOP },
  plateZ: PLATE_Z,
  mainGate: { x: MAIN_GATE.x },
  gates: SIDE_GATES.map((g) => ({ ...g })),
};
worldRules = createWorld(worldConfig);
const world = worldRules;
const groundAt = (x, z) => world.height(x, z);
chunkManager = createChunkManager({
  THREE, scene, world, config: worldConfig, radius: CHUNK_RADIUS, castShadow: !coarse,
  useWorker: false,
});

// 校地邊界的樹籬（校門與側門留開口）與側門的門柱
{
  const pieces = [];
  const polygon = campus.campusPolygon;
  polygon.forEach((a, index) => {
    const b = polygon[(index + 1) % polygon.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const count = Math.max(1, Math.round(len / 1.2));
    for (let k = 0; k < count; k += 1) {
      const t = (k + .5) / count;
      const x = a[0] + (b[0] - a[0]) * t; const z = a[1] + (b[1] - a[1]) * t;
      if (z > PLATE_Z - .5 || SIDE_GATES.some((g) => Math.hypot(x - g.x, z - g.z) < 1.5)) continue;
      pieces.push({ x, z, len: len / count + .04, yaw: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) });
    }
  });
  const hedge = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .5, .22).translate(0, .25, 0), new THREE.MeshLambertMaterial({ color: '#1f4d2c' }), pieces.length);
  const dummy = new THREE.Object3D();
  pieces.forEach((p, index) => {
    dummy.position.set(p.x, Math.min(campus.groundHeightAt(p.x, p.z), world.outsideHeight(p.x, p.z)) - .05, p.z);
    dummy.rotation.set(0, p.yaw, 0);
    dummy.scale.set(p.len, 1.3, 1);
    dummy.updateMatrix();
    hedge.setMatrixAt(index, dummy.matrix);
  });
  hedge.castShadow = !coarse;
  scene.add(hedge);
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(.3, 1.3, .3).translate(0, .65, 0), new THREE.MeshLambertMaterial({ color: '#dcdcd4' }), SIDE_GATES.length * 2);
  SIDE_GATES.forEach((g, index) => {
    [-1, 1].forEach((side, k) => {
      dummy.position.set(g.x - g.nz * side * 1.5, 0, g.z + g.nx * side * 1.5);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      posts.setMatrixAt(index * 2 + k, dummy.matrix);
    });
  });
  scene.add(posts);
}
const graph = buildWalkGraph();
// 人物之間不互相穿透（2026-11-17 Sonic 指出）：
// - 學生（玩家）：校園人潮登記為動態障礙，stepWithSlide 會沿著人繞過去。
// - 人潮：遇到玩家或其他小人時往旁邊讓開，讓不開就先停下來等（campus-life.js 的 avoid 選項）。
const PERSON_RADIUS = .17;
let crowdQuery = false; // 人潮自己查詢障礙時，不把人潮算進去（否則每個人都被自己擋住）
const crowdObstacles = [];
const crowd = createCrowd(THREE, scene, graph, lite ? 36 : 72, {
  isClear: (x, z, rad) => {
    crowdQuery = true;
    const clear = collisionSystem.isClearLive(x, z, rad);
    crowdQuery = false;
    return clear;
  },
  avoid: params.get('avoid') === 'off' ? null : (x, z, rad, index) => {
    const reach = rad + PERSON_RADIUS;
    if (Math.hypot(x - player.x, z - player.z) < reach + .06) return 'hard';
    const list = crowd.people;
    for (let j = 0; j < list.length; j += 1) {
      if (j === index) continue;
      const other = list[j];
      if (!other.active || other.scale < .5) continue;
      const dx = x - other.x;
      const dz = z - other.z;
      if (dx * dx + dz * dz < reach * reach) return true;
    }
    return false;
  },
});
collisionSystem.addDynamicProvider(() => {
  if (crowdQuery || params.get('avoid') === 'off') return null;
  crowdObstacles.length = 0;
  const list = crowd.people;
  for (let j = 0; j < list.length; j += 1) {
    const other = list[j];
    if (other.active && other.scale >= .5) crowdObstacles.push({ x: other.x, z: other.z, r: PERSON_RADIUS });
  }
  return crowdObstacles;
});
crowd.setTargets(lite ? 18 : 34, 2);
campus.setTraffic(2, 1);
campus.setTrackJoggers(3);

const student = createStudent(THREE);
scene.add(student.object);
const player = { x: -9.0, z: -4.3, yaw: .15, speed: 0, sprint: false, down: 0, safe: 0, pushX: 0, pushZ: 0, boost: 1, boostTimer: 0 };
if (params.has('at')) {
  const [x, z, yaw] = params.get('at').split(',').map(Number);
  Object.assign(player, { x, z, yaw: yaw || 0 });
}

const rushCamera = createRushCamera({
  THREE,
  camera,
  groundHeightAt: groundAt,
  blocksView: (x, z) => (world.inPoly(x, z) ? collisionSystem.insideBuildingXY(x, z, .12) : chunkManager.blocked(x, z, .12)),
});
rushCamera.state.yaw = player.yaw;
if (params.get('view') === 'first') rushCamera.setMode('first');

// ---------- 各館入口、尋路、車流 ----------
// 入口位置取自校園步道網絡的入口節點（campus-life.js），都在建物外框外側。
const DOOR_NODES = { b1E: 1, octS: 2, octN: 2, b3N: 3, b3W: 3, b3S: 3, lib: 5, rW: 6, b7E: 7, b7S: 7 };
const doors = Object.entries(DOOR_NODES).map(([id, building]) => ({ id, building, x: graph.nodes[id].x, z: graph.nodes[id].z }));
// 自動閒逛用的目的地：兩個出入口也當成可以走過去的地點
const GATE_SPOTS = [
  { id: 'gateMain', building: 'gateMain', x: MAIN_GATE.x, z: PLATE_Z + 1.2 },
  ...SIDE_GATES.map((g, k) => ({ id: `gateSide${k}`, building: `gateSide${k}`, x: g.x - g.nx * .9, z: g.z - g.nz * .9 })),
];
const nav = createRushNav({ world, polygon: campus.campusPolygon, isClearStatic: collisionSystem.isClearStatic, doors: [...doors, ...GATE_SPOTS], mainGate: MAIN_GATE, tuning: TUNING });
const traffic = createTraffic({ THREE, scene, world, chunks: chunkManager, count: lite ? 8 : 14, riders: lite ? 5 : 9, dinos: lite ? 1 : 2, robots: 1, gorillas: lite ? 0 : 1, buses: lite ? 1 : 2, deliveries: lite ? 1 : 3, emergencies: lite ? 1 : 2 });
// 天上的鳥、飛機、空拍機、飛碟，以及地上的外星人與瘋狂科學家
const oddities = createOddities({ THREE, scene, world, isClear: collisionSystem.isClearStatic, birds: lite ? 8 : 14, drones: lite ? 1 : 2 });
collisionSystem.addDynamicProvider(() => (crowdQuery ? null : oddities.getObstacles()));
const streetEvents = createStreetEvents({ THREE, scene, world });
collisionSystem.addDynamicProvider(() => (crowdQuery ? null : streetEvents.getObstacles()));
collisionSystem.addDynamicProvider(() => (crowdQuery ? null : traffic.getObstacles()));
// 校外的行人、小狗小貓、警察；粒子效果；電子合成音
const life = createStreetLife({ THREE, scene, world, isClear: collisionSystem.isClearStatic, pedestrians: lite ? 10 : 18, animals: lite ? 4 : 6, clockRate: RULES.clockRate });
collisionSystem.addDynamicProvider(() => (crowdQuery ? null : life.getObstacles()));
const fx = createFx({ THREE, scene, max: lite ? 110 : 220 });
const audio = createAudio();
const soundButton = document.querySelector('#sound-button');
function showSound() { soundButton.textContent = audio.enabled ? '聲音：開' : '聲音：關'; soundButton.setAttribute('aria-pressed', String(audio.enabled)); }
soundButton.addEventListener('click', () => { audio.setEnabled(!audio.enabled); showSound(); });
showSound();
// 出現與消失：行人、動物與車輛盡量在畫面外出現（細節提升 A1）
const frustum = new THREE.Frustum();
const frustumMatrix = new THREE.Matrix4();
const probe = new THREE.Vector3();
function refreshFrustum() { camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(frustumMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
const onScreen = (x, z) => Math.hypot(x - player.x, z - player.z) < 60 && frustum.containsPoint(probe.set(x, groundAt(x, z) + .6, z));
traffic.setVisible(onScreen);
life.setVisible(onScreen);
// 貼地陰影：每個角色腳下一塊深色的方塊，遠看時不會像浮在地面上（細節提升 B6）
const BLOBS = lite ? 70 : 140;
const blobs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .02, 1), new THREE.MeshBasicMaterial({ color: '#0d1220', transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), BLOBS);
blobs.frustumCulled = false; blobs.renderOrder = 1; scene.add(blobs);
const blobDummy = new THREE.Object3D();
function updateBlobs() {
  let n = 0;
  const put = (x, z, size) => { if (n >= BLOBS || Math.abs(x - player.x) + Math.abs(z - player.z) > 44) return; blobDummy.position.set(x, groundAt(x, z) + .03, z); blobDummy.scale.set(size, 1, size); blobDummy.updateMatrix(); blobs.setMatrixAt(n, blobDummy.matrix); n += 1; };
  if (!rushCamera.firstPerson) put(player.x, player.z, .4);
  life.peds.forEach((p) => { if (p.active) put(p.x, p.z, .36 * (p.grow ?? 1)); });
  life.pets.forEach((a) => { if (a.active) put(a.x, a.z, .3 * (a.grow ?? 1)); });
  streetEvents.getObstacles().forEach((o) => { if (o.r < .3) put(o.x, o.z, o.r * 2.2); });
  blobs.count = n;
  blobs.instanceMatrix.needsUpdate = true;
}
// 街頭活動的粒子與單次聲音（鞭炮、歡呼），聲音依距離調整大小
const hearing = (x, z, range = 18) => Math.max(0, 1 - Math.hypot(x - player.x, z - player.z) / range) ** 1.5;
streetEvents.hooks.fx = (kind, x, y, z, count) => { if (Math.hypot(x - player.x, z - player.z) < 30) fx.emit(kind, x, y, z, count); };
streetEvents.hooks.cue = (name, x, z) => audio.cue(name, hearing(x, z));
// 街頭活動對應的場景音效
const SCENE_SOUND = { dancer: 'dance', plaza: 'dance', parade: 'parade', dragon: 'lion', mazu: 'temple', fight: 'fight', race: 'race', pyramid: 'cheer', flips: 'cheer', busker: 'busker', banquet: 'banquet', taichi: 'taichi', drunk: 'drunk', crash: 'crash', garbage: 'garbage', roadwork: 'roadwork', school: 'school', claw: 'arcade', longqueue: 'crowd', busqueue: 'crowd' };
const SCENE_RANGE = { siren: 30, garbage: 26, temple: 24, giant: 16, crowd: 10, drunk: 8, taichi: 10 };
let ambienceTimer = 0;
function updateAmbience(delta, playing) {
  ambienceTimer -= delta;
  if (ambienceTimer > 0) return;
  ambienceTimer = .15;
  if (!playing) { audio.ambience([]); return; }
  const best = {};
  const add = (kind, x, z) => { if (!kind) return; const l = hearing(x, z, SCENE_RANGE[kind] ?? 16); if (l > (best[kind] ?? 0)) best[kind] = l; };
  streetEvents.sounds().forEach((e) => add(SCENE_SOUND[e.kind], e.x, e.z));
  traffic.sounds().forEach((e) => add(e.kind, e.x, e.z));
  audio.ambience(Object.entries(best).map(([kind, level]) => ({ kind, level })));
}

// 入口的像素門牌：館名用點陣字型畫在小看板上
try { await Promise.race([document.fonts.load('12px "Fusion Pixel 12px Proportional zh_hant"', '一二三五六七館圖書雞排珍奶香腸剉冰滷味燒烤豆花蔥餅'), new Promise((resolve) => setTimeout(resolve, 2500))]); } catch (error) { /* 字型載入失敗時用系統字型 */ }
chunkManager.refreshAtlas();
{
  const textures = {};
  doors.forEach((door) => {
    if (!textures[door.building]) {
      const c = document.createElement('canvas');
      const label = BUILDING_NAMES[door.building].slice(0, 2);
      c.width = 32; c.height = 18;
      const g = c.getContext('2d');
      g.fillStyle = door.building === 5 ? '#27606c' : '#1b2233';
      g.fillRect(0, 0, 32, 18);
      g.fillStyle = '#f8e060';
      g.fillRect(0, 0, 32, 1); g.fillRect(0, 17, 32, 1); g.fillRect(0, 0, 1, 18); g.fillRect(31, 0, 1, 18);
      g.font = '12px "Fusion Pixel 12px Proportional zh_hant", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#f6f3e8';
      g.fillText(label, 16, 10);
      const texture = new THREE.CanvasTexture(c);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.magFilter = THREE.NearestFilter;
      texture.minFilter = THREE.NearestFilter;
      textures[door.building] = new THREE.SpriteMaterial({ map: texture, fog: false });
    }
    const sign = new THREE.Sprite(textures[door.building]);
    sign.scale.set(1.2, .675, 1);
    sign.position.set(door.x, groundAt(door.x, door.z) + 1.75, door.z);
    scene.add(sign);
  });
}

const game = createGame({
  world, nav, doors,
  host: {
    polygon: campus.campusPolygon,
    footprints: collisionSystem.buildingFootprints,
    mainGate: MAIN_GATE,
    campusCentre: { x: -10, z: 0 },   // 六館前的圓環
    beginRound(round) {
      roundNames = [];
      arrivedZoom = false;
      showHints();
      const start = round.start;
      let x = start.x; let z = start.z;
      if (start.outside) {
        // 起點放在路口或轉角旁的人行道上，不在車道中央
        const offset = (start.node?.junction ? (start.node.junction.j === world.arterialRow ? 2.6 : .75) : start.half) + .28;
        x += offset; z += offset;
      }
      const next = round.route[1] ?? (start.outside ? MAIN_GATE : nav.campusStep(round.building, x, z)) ?? { x, z: z + 1 };
      Object.assign(player, { x, z, yaw: Math.atan2(next.x - x, next.z - z), down: 0, safe: 0 });
      setHours(round.classHour + .05);
      crowd.setTargets(lite ? 20 : 40, 2);
      chunkManager.setDensity(round.difficulty); // 難度越高，街上的建物越密
      chunkManager.update(x, z);
      traffic.reset();
      life.reset();
      audio.startMusic();
      rushCamera.setMode(rushCamera.state.mode);
      rushCamera.state.yaw = player.yaw;
      rushCamera.snap();
      pixel.resetHistory();
      introPending = true;
    },
    beginExplore() {
      Object.assign(player, { down: 0, safe: 0 });
      Object.assign(auto, { link: null, building: null, mode: null });
      setHours(10.2);
      crowd.setTargets(lite ? 18 : 34, 2);
      chunkManager.setDensity('normal');
      chunkManager.update(player.x, player.z);
      traffic.reset();
      life.reset();
      audio.startMusic();
      rushCamera.state.yaw = player.yaw;
      rushCamera.snap();
      pixel.resetHistory();
      introPending = true;
    },
    endRound(result) {
      audio.stopMusic();
      arrivedZoom = Boolean(result.arrived) && !result.quit;
      const namesEl = document.querySelector('#result-names');
      namesEl.hidden = !roundNames.length;
      namesEl.textContent = roundNames.length ? `這一局遇到：${roundNames.slice(0, 8).join('、')}${roundNames.length > 8 ? ` 等 ${roundNames.length} 個名稱` : ''}` : '';
      if (result.quit) return;
      const y = groundAt(player.x, player.z) + .9;
      if (!result.arrived) { audio.sfx('bell'); fx.emit('sad', player.x, y, player.z, 14); } else {
        audio.sfx(result.grade);
        fx.emit(result.grade === 'late' ? 'sad' : 'confetti', player.x, y, player.z, result.grade === 'onTime' ? 60 : 24);
      }
    },
    onEvent(type) { if (type === 'wrong') audio.sfx('wrong'); if (type === 'begin') audio.sfx('start'); },
  },
});
// ---------- 自動閒逛：主角自己沿著人行道與校園步道走 ----------
const auto = { link: null, forward: true, s: 0, building: null, mode: null, checkTimer: 0, lastX: 0, lastZ: 0, nudge: 0, entering: null };
const STROLL_SPOTS = [1, 2, 3, 5, 6, 7, ...GATE_SPOTS.map((g) => g.building)];
function autoWalk(delta) {
  if (keys.size || stickState.active) { game.setAuto(false); debugInput = null; return; } // 玩家一操作就交還控制
  let target = null;
  const inCampus = world.inPoly(player.x, player.z);
  if (auto.entering) {
    target = auto.entering;
    if (inCampus && Math.hypot(target.x - player.x, target.z - player.z) < 1.2) { auto.entering = null; auto.mode = 'campus'; auto.building = null; }
  } else if (inCampus && auto.mode !== 'road') {
    if (!auto.building) auto.building = STROLL_SPOTS[Math.floor(Math.random() * STROLL_SPOTS.length)];
    const next = nav.campusStep(auto.building, player.x, player.z);
    if (!next || next.d < 1.3) {
      if (String(auto.building).startsWith('gate')) { auto.mode = 'road'; auto.link = null; }
      auto.building = null;
      return;
    }
    target = next;
  } else {
    auto.mode = 'road';
    if (!auto.link) {
      let best = null;
      nearbyLinks(world, player.x, player.z, 1, .1).forEach((l) => {
        for (let s = 0; s <= l.length; s += 1.5) {
          const q = sampleLink(l, true, s);
          const d = Math.hypot(q.x - player.x, q.z - player.z);
          if (!best || d < best.d) best = { l, s, d };
        }
      });
      if (!best) return;
      Object.assign(auto, { link: best.l, forward: Math.random() < .5, s: best.s });
      if (!auto.forward) auto.s = best.l.length - best.s;
    }
    const l = auto.link;
    const point = (s) => { const q = sampleLink(l, auto.forward, Math.min(l.length, s)); const off = l.half + .25; return { x: q.x - q.dz * off, z: q.z + q.dx * off }; };
    target = point(auto.s);
    // 走到有紅綠燈的路口前，遇到紅燈就停下來等（細節提升 C8）
    {
      const end = auto.forward ? l.b : l.a;
      const cross = (end.j === world.arterialRow ? 2.6 : .75) + .6;
      const left = l.length - auto.s;
      if (world.hasLight(end.i, end.j) && left < cross + 1.4 && left > cross - .2) {
        const lastDir = sampleLink(l, auto.forward, l.length - .01);
        if (world.signal(end.i, end.j, Math.abs(lastDir.dx) > .5 ? 'h' : 'v', elapsed * RULES.clockRate) !== 'g') { debugInput = { forward: 0, turn: 0, sprint: false }; auto.lastX = player.x + 9; return; }
      }
    }
    while (auto.s < l.length && Math.hypot(target.x - player.x, target.z - player.z) < 1.1) { auto.s += .5; target = point(auto.s); }
    if (auto.s >= l.length && Math.hypot(target.x - player.x, target.z - player.z) < 1.6) {
      const end = auto.forward ? l.b : l.a;
      const gate = SIDE_GATES.find((g) => world.ci(g.x + g.nx * 3.2) === end.i && world.ci(g.z + g.nz * 3.2) === end.j);
      const atMain = end.i === world.ci(MAIN_GATE.x) && end.j === world.arterialRow;
      if ((gate || atMain) && Math.random() < .5) {
        auto.entering = gate ? { x: gate.x - gate.nx * 1.2, z: gate.z - gate.nz * 1.2 } : { x: MAIN_GATE.x, z: PLATE_Z - 1.5 };
        auto.link = null;
        return;
      }
      const options = world.junctionLinks(end.i, end.j).filter((n) => n !== l);
      const next = options.length ? options[Math.floor(Math.random() * options.length)] : l;
      auto.forward = next === l ? !auto.forward : next.a === end;
      auto.link = next;
      auto.s = Math.min(next.length, next.half + 1.5);
      return;
    }
  }
  // 轉向目標並前進；一段時間沒有前進就換方向
  const desired = Math.atan2(target.x - player.x, target.z - player.z) + (auto.nudge > 0 ? 1.5 : 0);
  const diff = Math.atan2(Math.sin(desired - player.yaw), Math.cos(desired - player.yaw));
  player.yaw += diff * Math.min(1, delta * 5);
  debugInput = { forward: Math.abs(diff) > 1.6 ? .3 : 1, turn: 0, sprint: false };
  auto.nudge -= delta;
  auto.checkTimer -= delta;
  if (auto.checkTimer <= 0) {
    auto.checkTimer = 1.5;
    if (Math.hypot(player.x - auto.lastX, player.z - auto.lastZ) < .35 && !life.holding && player.down <= 0) {
      auto.stuck = (auto.stuck ?? 0) + 1;
      auto.nudge = .7;
      if (auto.stuck % 3 === 0) { auto.link = null; auto.building = null; auto.entering = null; }
    }
    auto.lastX = player.x; auto.lastZ = player.z;
  }
}

let autoWasOn = false;
let fxTimer = 0;
let steamTimer = 0;
let introPending = false;
let introTimer = 0;

// ---------- 天光 ----------
let hours = Number(params.get('hours')) || 10.1;
const horizon = new THREE.Color();
function applyLighting() {
  const light = lightingAt(THREE, hours);
  hemi.color.copy(light.hemiSky);
  hemi.groundColor.copy(light.hemiGround);
  hemi.intensity = light.hemi;
  sun.color.copy(light.sunColor);
  sun.intensity = light.sun;
  sun.userData.direction = light.sunDirection;
  horizon.copy(light.bottom);
  scene.fog.color.copy(horizon);
  pixel.setSky({ top: light.top, mid: light.mid, horizon });
}
applyLighting();

// ---------- 輸入 ----------
const keys = new Set();
const input = { forward: 0, turn: 0, sprint: false };
const MOVE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'];
window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
  if (MOVE_KEYS.includes(event.code)) { keys.add(event.code); event.preventDefault(); }
  if (event.code === 'KeyV' && !event.repeat) setView(rushCamera.toggleMode());
  if (event.code === 'KeyP' && !event.repeat) takeScreenshot();
  if (event.code === 'Enter' && game.state.phase !== 'play' && game.state.phase !== 'loading') { game.start(); event.preventDefault(); }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());

const stickState = { active: false, id: null, x: 0, y: 0 };
const touchSprint = { on: false };
function readInput() {
  const up = keys.has('ArrowUp') || keys.has('KeyW');
  const down = keys.has('ArrowDown') || keys.has('KeyS');
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  input.forward = (up ? 1 : 0) - (down ? .6 : 0);
  input.turn = (left ? 1 : 0) - (right ? 1 : 0);
  input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || touchSprint.on;
  if (stickState.active) {
    input.forward = Math.abs(stickState.y) > .18 ? -stickState.y : 0;
    input.turn = Math.abs(stickState.x) > .22 ? -stickState.x : 0;
  }
  if (debugInput) Object.assign(input, debugInput);
}
let debugInput = null;

// 拖曳畫面：左右轉動角色面向，上下調整俯仰
let look = null;
canvas.addEventListener('pointerdown', (event) => {
  look = { id: event.pointerId, x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (!look || look.id !== event.pointerId) return;
  const dx = event.clientX - look.x;
  const dy = event.clientY - look.y;
  look.x = event.clientX;
  look.y = event.clientY;
  if (photo.on) { photo.yaw -= dx * .0052; photo.pitch = Math.max(-.1, Math.min(1.35, photo.pitch + dy * .004)); return; }
  player.yaw -= dx * .0052;
  rushCamera.state.pitch = Math.max(-.7, Math.min(.5, rushCamera.state.pitch - dy * .004));
});
const endLook = (event) => { if (look && look.id === event.pointerId) look = null; };
canvas.addEventListener('pointerup', endLook);
canvas.addEventListener('pointercancel', endLook);

// 觸控搖桿
const stick = document.querySelector('#stick');
const knob = document.querySelector('#knob');
function stickMove(event) {
  const rect = stick.getBoundingClientRect();
  const half = rect.width / 2;
  let x = (event.clientX - rect.left - half) / half;
  let y = (event.clientY - rect.top - half) / half;
  const length = Math.hypot(x, y);
  if (length > 1) { x /= length; y /= length; }
  stickState.x = x;
  stickState.y = y;
  knob.style.transform = `translate(${x * half * .6}px, ${y * half * .6}px)`;
}
stick.addEventListener('pointerdown', (event) => { stickState.active = true; stickState.id = event.pointerId; stick.setPointerCapture(event.pointerId); stickMove(event); });
stick.addEventListener('pointermove', (event) => { if (stickState.active && event.pointerId === stickState.id) stickMove(event); });
const stickEnd = (event) => {
  if (event.pointerId !== stickState.id) return;
  Object.assign(stickState, { active: false, x: 0, y: 0 });
  knob.style.transform = '';
};
stick.addEventListener('pointerup', stickEnd);
stick.addEventListener('pointercancel', stickEnd);
const sprintButton = document.querySelector('#touch-sprint');
sprintButton.addEventListener('pointerdown', () => { touchSprint.on = true; sprintButton.classList.add('is-on'); });
['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => sprintButton.addEventListener(type, () => { touchSprint.on = false; sprintButton.classList.remove('is-on'); }));
document.querySelector('#touch-view').addEventListener('click', () => setView(rushCamera.toggleMode()));

// ---------- 畫面設定（網址參數） ----------
// Sonic 於 2026-11-17 確認：閃爍處理預設「中」。?flicker=0..3 可以切換比較。
function setFlicker(level) { pixel.setFlicker(level); }
function setView(mode) {
  rushCamera.setMode(mode);
  document.querySelector('#touch-view').classList.toggle('is-on', rushCamera.state.mode === 'first');
}
function setHours(value) { hours = value; applyLighting(); }

// ---------- 隨機名稱（rush-names.js）：走近店家、廟宇、動物、巨大角色與街頭活動時浮現 ----------
const TAG_COUNT = 5;
const tagRoot = document.querySelector('#name-tags');
const tags = Array.from({ length: TAG_COUNT }, () => { const el = document.createElement('span'); el.className = 'name-tag'; tagRoot.append(el); return { el, item: null, text: '', sx: 0, sy: 0, on: false }; });
const nameCache = new Map();
const TONE = { store: 'shop', breakfast: 'shop', claw: 'shop', stall: 'shop', dog: 'life', cat: 'life', dino: 'life', robot: 'life', gorilla: 'life', bus: 'life', emergency: 'life' };
const EVENT_NAME_KIND = { school: 'school2', claw: 'claw2' };
const worldSeed = Number(params.get('seed')) || 537;
const projected = new THREE.Vector3();
let tagTimer = 0;
let tagItems = [];
function nameOf(key, kind, sub, a, b) { let n = nameCache.get(key); if (!n) { n = nameFor(worldSeed, kind, sub, a, b); nameCache.set(key, n); if (nameCache.size > 600) nameCache.delete(nameCache.keys().next().value); } return n; }
const signs = createSigns({ THREE, scene, chunks: chunkManager, nameOf: (l) => nameOf(`p${Math.round(l.x * 10)},${Math.round(l.z * 10)}`, l.kind, l.sub ?? 0, l.x * 10, l.z * 10) });
function scanNames() {
  const list = [];
  const add = (src, y, range, key, kind, sub, a, b, tone, abs = false) => { const d = Math.hypot(src.x - player.x, src.z - player.z); if (d < range) list.push({ src, y, abs, d: d / range, key, kind, sub, a, b, tone: tone ?? TONE[kind] ?? 'place' }); };
  const ci = Math.floor(player.x / CHUNK); const cj = Math.floor(player.z / CHUNK);
  for (let i = ci - 1; i <= ci + 1; i += 1) for (let j = cj - 1; j <= cj + 1; j += 1) {
    const labels = chunkManager.chunks.get(`${i},${j}`)?.labels;
    if (labels) labels.forEach((l) => add(l, l.y, l.kind === 'stall' ? 4.5 : l.kind === 'fantasy' ? 16 : 9, `p${Math.round(l.x * 10)},${Math.round(l.z * 10)}`, l.kind, l.sub ?? 0, l.x * 10, l.z * 10, undefined, true));
  }
  traffic.vehicles.forEach((v, n) => { if (!v.active) return; if (v.giant) add(v, v.type === 'robot' ? 6.6 : v.type === 'gorilla' ? 4.8 : 3.4, 16, `v${n}`, v.type, 0, n * 31 + 5, 77); else if (v.type === 'bus') add(v, 1.1, 7, `v${n}`, 'bus', 0, n * 31 + 5, 78); });
  life.pets.forEach((a, n) => { if (a.active) add(a, .75, 4.5, `a${n}`, a.dog ? 'dog' : 'cat', 0, n * 17 + 3, 79); });
  streetEvents.slots.forEach((slot) => { if (slot.event) add(slot, 2.3, 11, `e${slot.event.i},${slot.event.j}`, EVENT_NAME_KIND[slot.event.kind] ?? slot.event.kind, 0, slot.event.i * 7 + 1, slot.event.j * 7 + 2, 'event'); });
  list.sort((p, q) => p.d - q.d);
  return list.slice(0, TAG_COUNT);
}
function updateNameTags(delta, playing) {
  tagTimer -= delta;
  if (tagTimer <= 0) {
    tagTimer = .2;
    tagItems = playing && display.names ? scanNames() : [];
    // 已經顯示的名稱留在原本的標籤上，新的名稱用空的標籤
    tags.forEach((tag) => { if (tag.item && !tagItems.some((item) => item.key === tag.item.key)) tag.item = null; else if (tag.item) tag.item = tagItems.find((item) => item.key === tag.item.key); });
    tagItems.forEach((item) => { if (tags.some((tag) => tag.item?.key === item.key)) return; const free = tags.find((tag) => !tag.item); if (free) free.item = item; });
  }
  camera.updateMatrixWorld();
  const rect = canvas.getBoundingClientRect(); const rootRect = tagRoot.getBoundingClientRect();
  tags.forEach((tag) => {
    let on = false;
    if (tag.item) {
      const { src, y } = tag.item;
      projected.set(src.x, y + (tag.item.abs ? 0 : groundAt(src.x, src.z)), src.z).project(camera);
      if (projected.z < 1 && Math.abs(projected.x) < .96 && Math.abs(projected.y) < .94) {
        on = true;
        tag.sx = rect.left - rootRect.left + (projected.x * .5 + .5) * rect.width; tag.sy = rect.top - rootRect.top + (1 - (projected.y * .5 + .5)) * rect.height;
        const text = nameOf(tag.item.key, tag.item.kind, tag.item.sub, tag.item.a, tag.item.b);
        if (text !== tag.text) { tag.text = text; tag.el.textContent = text; tag.el.dataset.tone = tag.item.tone; }
        if (!tag.on) collectName(text, tag.item.tone);
        tag.el.style.transform = `translate(${Math.round(tag.sx)}px, ${Math.round(tag.sy)}px) translate(-50%, -100%)`;
      }
    }
    if (on !== tag.on) { tag.on = on; tag.el.classList.toggle('is-on', on); }
  });
}

// ---------- 日夜變化（細節提升 D1） ----------
// 自動：計時模式依上課時間（上午、下午或夜間班），自由探索時時間會流動（現實 30 秒是遊戲裡的 1 小時）。也可以在設定固定為白天、黃昏或夜晚。
const FIXED_HOURS = { day: 10.1, dusk: 17.9, night: 21 };
let exploreHours = 9;
let daylightTimer = 0;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function updateDaylight(delta, force = false) {
  const phase = game.state.phase;
  if (phase === 'explore' && display.time === 'auto') exploreHours = (exploreHours + delta / 30) % 24;
  daylightTimer -= delta;
  if (daylightTimer > 0 && !force) return;
  daylightTimer = .5;
  let target = hours;
  if (params.has('hours')) target = Number(params.get('hours'));
  else if (display.time !== 'auto') target = FIXED_HOURS[display.time];
  else if (phase === 'explore') target = exploreHours;
  else if (phase === 'play' && game.state.round) target = game.state.round.classHour - Math.max(0, game.state.round.limit - game.state.elapsed) / 3600;
  else if (phase === 'title') target = 10.1;
  if (Math.abs(target - hours) > .004 || force) { hours = target; applyLighting(); }
  const h = ((hours % 24) + 24) % 24;
  chunkManager.setNight(Math.max(smooth(17.2, 19, h), 1 - smooth(5, 6.6, h)));
}

// ---------- 拍照模式（細節提升 D5）：暫停、隱藏介面，鏡頭繞著主角轉 ----------
const photo = { on: false, yaw: 0, pitch: .35, dist: 4.2 };
const photoTarget = new THREE.Vector3();
function setPhoto(on) {
  if (on === photo.on) return;
  if (on && !['play', 'explore'].includes(game.state.phase)) { game.toast('開始遊戲或自由探索之後才能使用拍照模式'); return; }
  photo.on = on;
  document.querySelector('#rush').dataset.photo = on ? 'on' : 'off';
  document.querySelector('#photo-button').setAttribute('aria-pressed', String(on));
  document.querySelector('#photo-hint').hidden = !on;
  if (on) { Object.assign(photo, { yaw: player.yaw + Math.PI, pitch: .3, dist: 4.2 }); student.setVisible(true); } else { last = performance.now(); pixel.resetHistory(); }
}
function photoFrame(delta) {
  const y = groundAt(player.x, player.z);
  photoTarget.set(player.x, y + .7, player.z);
  const flat = Math.cos(photo.pitch) * photo.dist;
  camera.position.set(player.x + Math.sin(photo.yaw) * flat, Math.max(y + .25, y + .7 + Math.sin(photo.pitch) * photo.dist), player.z + Math.cos(photo.yaw) * flat);
  camera.lookAt(photoTarget);
  updateNameTags(delta, true);
  pixel.render(delta, 0);
}
canvas.addEventListener('wheel', (event) => { if (!photo.on) return; photo.dist = Math.max(1.4, Math.min(14, photo.dist * (event.deltaY > 0 ? 1.12 : .89))); event.preventDefault(); }, { passive: false });
document.querySelector('#photo-button').addEventListener('click', () => setPhoto(!photo.on));
window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement) return;
  if (event.code === 'KeyO' && !event.repeat) setPhoto(!photo.on);
  if (event.code === 'Escape' && photo.on) setPhoto(false);
});

// ---------- 名稱圖鑑（細節提升 D6）：記錄看過的隨機名稱 ----------
const album = (() => { try { return JSON.parse(window.localStorage.getItem('campusRushAlbum') || '[]'); } catch (error) { return []; } })();
const albumSet = new Set(album.map((item) => item.name));
let roundNames = [];
function showAlbumCount() { document.querySelector('#album-button').textContent = `名稱圖鑑（已收集 ${album.length} 個）`; }
function collectName(name, tone) {
  if (!roundNames.includes(name)) roundNames.push(name);
  if (albumSet.has(name)) return;
  albumSet.add(name); album.push({ name, tone });
  if (album.length > 400) albumSet.delete(album.shift().name);
  try { window.localStorage.setItem('campusRushAlbum', JSON.stringify(album)); } catch (error) { /* 無法儲存時略過 */ }
  showAlbumCount();
}
const albumDialog = document.querySelector('#album-dialog');
function openAlbum() {
  document.querySelector('#album-summary').textContent = album.length ? `走近店家、廟宇、動物與角色時浮現的名稱，目前收集了 ${album.length} 個。` : '還沒有收集到名稱。開始遊戲或自由探索，走近店家、廟宇、動物與角色，名稱浮現後就會記在這裡。';
  const list = document.querySelector('#album-list');
  list.replaceChildren(...album.slice().reverse().map((item) => { const li = document.createElement('li'); li.textContent = item.name; li.dataset.tone = item.tone; return li; }));
  albumDialog.hidden = false; document.querySelector('#rush').dataset.settings = 'open';
  document.querySelector('#album-close').focus();
}
function closeAlbum() { albumDialog.hidden = true; delete document.querySelector('#rush').dataset.settings; }
document.querySelector('#album-button').addEventListener('click', openAlbum);
document.querySelector('#album-close').addEventListener('click', closeAlbum);
document.querySelector('#album-clear').addEventListener('click', () => { album.length = 0; albumSet.clear(); try { window.localStorage.removeItem('campusRushAlbum'); } catch (error) { /* 略過 */ } showAlbumCount(); openAlbum(); });
albumDialog.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeAlbum(); if (event.key !== 'Tab') event.stopPropagation(); });
showAlbumCount();

// ---------- 第一次遊玩的操作提示（細節提升 D4）：三則，之後不再出現 ----------
function showHints() {
  let seen = false;
  try { seen = window.localStorage.getItem('campusRushHints') === 'done'; window.localStorage.setItem('campusRushHints', 'done'); } catch (error) { seen = true; }
  if (seen || manual) return;
  const hints = coarse
    ? ['用左下角的搖桿移動，右下角的按鈕可以衝刺', '右上角的手機有教室代號：第一碼是館別，接著是樓層', '小地圖邊緣閃爍的房子圖示，指向學校的方向']
    : ['方向鍵或 WASD 移動，按住 Shift 衝刺，拖曳畫面轉動視角', '右上角的手機有教室代號：第一碼是館別，接著是樓層', '小地圖邊緣閃爍的房子圖示，指向學校的方向'];
  hints.forEach((text, k) => window.setTimeout(() => { if (game.state.phase === 'play') game.toast(text, 4.6); }, 5200 + k * 5200));
}

// ---------- 截圖：畫面加上當下浮現的名稱與遊戲名稱，存成 PNG ----------
function takeScreenshot() {
  pixel.render(0, 0); // 同一個工作階段內重畫一次，才能從 WebGL 畫布讀到畫面
  const scale = Math.max(1, Math.ceil(1280 / canvas.width));
  const out = document.createElement('canvas');
  out.width = canvas.width * scale; out.height = canvas.height * scale;
  const g = out.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(canvas, 0, 0, out.width, out.height);
  const rect = canvas.getBoundingClientRect(); const rootRect = tagRoot.getBoundingClientRect();
  const k = out.width / rect.width;
  const font = (size) => `${size}px "Fusion Pixel 12px Proportional zh_hant", sans-serif`;
  const plate = (text, cx, bottom, size, fill) => {
    g.font = font(size);
    const w = Math.ceil(g.measureText(text).width) + size; const h = Math.round(size * 1.5);
    const x = Math.round(Math.max(4, Math.min(out.width - w - 4, cx - w / 2))); const y = Math.round(bottom - h);
    g.fillStyle = '#0d1220'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle = fill; g.fillRect(x, y, w, h);
    g.fillStyle = '#0d1220'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(text, x + size / 2, y + h / 2 + 1);
  };
  const tagSize = Math.max(12, Math.round(12 * k / 12) * 12);
  const TONE_FILL = { shop: '#f8e060', life: '#bfe4fb', event: '#f8c8d8', place: '#f6f3e8' };
  tags.forEach((tag) => { if (tag.on) plate(tag.text, (tag.sx - (rect.left - rootRect.left)) * k, (tag.sy - (rect.top - rootRect.top)) * k, tagSize, TONE_FILL[tag.item.tone] ?? '#f6f3e8'); });
  g.font = font(24);
  const mark = '同學，上課啦！　537sonic.cc';
  const mw = Math.ceil(g.measureText(mark).width) + 20;
  g.fillStyle = '#0d1220'; g.fillRect(12, out.height - 48, mw, 36);
  g.fillStyle = '#f6f3e8'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(mark, 22, out.height - 29);
  const flash = document.querySelector('#flash');
  flash.classList.remove('is-on'); void flash.offsetWidth; flash.classList.add('is-on');
  audio.sfx('tick');
  const d = new Date(); const pad = (n) => String(n).padStart(2, '0');
  const name = `同學上課啦_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.png`;
  out.toBlob(async (blob) => {
    if (!blob) { game.toast('截圖失敗，請再試一次'); return; }
    const file = new File([blob], name, { type: 'image/png' });
    // 手機：用系統的分享選單存到相簿；桌機：直接下載
    if (coarse && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: '同學，上課啦！' }); return; } catch (error) { if (error.name === 'AbortError') return; } }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = name; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    game.toast('已截圖，圖片存到下載資料夾', 2.4);
  }, 'image/png');
  return out;
}
document.querySelector('#shot-button').addEventListener('click', () => takeScreenshot());

// ---------- 遊戲設定表單 ----------
const settingsDialog = document.querySelector('#settings-dialog');
const saved = (() => { try { return JSON.parse(window.localStorage.getItem('campusRushSettings') || '{}'); } catch (error) { return {}; } })();
const display = { flicker: 2, view: 'chase', names: true, time: 'auto', quality, ...saved };
const saveDisplay = () => { try { window.localStorage.setItem('campusRushSettings', JSON.stringify(display)); } catch (error) { /* 無法儲存時略過 */ } };
const settingsPaused = () => !settingsDialog.hidden && game.state.phase === 'play';
const AUDIO_FIELDS = [['master', 'enabled'], ['music', 'musicOn'], ['sfx', 'sfxOn'], ['ambience', 'ambienceOn']];
function showSettings() {
  AUDIO_FIELDS.forEach(([name, flag]) => {
    document.querySelector(`#set-${name}`).value = audio.settings[name];
    document.querySelector(`#out-${name}`).textContent = audio.settings[name];
    document.querySelector(name === 'master' ? '#set-enabled' : `#set-${name}-on`).checked = name === 'master' ? audio.enabled : audio.settings[flag];
  });
  document.querySelectorAll('#flicker-seg button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.flicker) === pixel.state.flicker)));
  document.querySelectorAll('#view-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === rushCamera.state.mode)));
  document.querySelector('#set-names').checked = display.names;
  document.querySelectorAll('#quality-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.quality === display.quality)));
  document.querySelectorAll('#time-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.time === display.time)));
  showSound();
}
document.querySelector('#set-names').addEventListener('change', (event) => { display.names = event.target.checked; saveDisplay(); });
const PREVIEW = { master: () => audio.sfx('tick'), music: () => { if (!audio.song) audio.sfx('start'); }, sfx: () => audio.sfx('pet'), ambience: () => audio.cue('cheer', 1) };
AUDIO_FIELDS.forEach(([name, flag]) => {
  const slider = document.querySelector(`#set-${name}`);
  slider.addEventListener('input', () => { audio.set({ [name]: Number(slider.value) }); document.querySelector(`#out-${name}`).textContent = slider.value; });
  slider.addEventListener('change', () => PREVIEW[name]());
  const box = document.querySelector(name === 'master' ? '#set-enabled' : `#set-${name}-on`);
  box.addEventListener('change', () => { if (name === 'master') audio.setEnabled(box.checked); else audio.set({ [flag]: box.checked }); showSettings(); if (box.checked) PREVIEW[name](); });
});
document.querySelector('#flicker-seg').addEventListener('click', (event) => { const b = event.target.closest('button'); if (!b) return; display.flicker = Number(b.dataset.flicker); setFlicker(display.flicker); saveDisplay(); showSettings(); });
document.querySelector('#quality-seg').addEventListener('click', (event) => { const b = event.target.closest('button'); if (!b) return; display.quality = b.dataset.quality; saveDisplay(); showSettings(); if (display.quality !== quality) game.toast('畫質設定會在重新整理頁面後生效', 4); });
document.querySelector('#time-seg').addEventListener('click', (event) => { const b = event.target.closest('button'); if (!b) return; display.time = b.dataset.time; saveDisplay(); showSettings(); updateDaylight(0, true); });
document.querySelector('#view-seg').addEventListener('click', (event) => { const b = event.target.closest('button'); if (!b) return; display.view = b.dataset.view; setView(display.view); saveDisplay(); showSettings(); });
let settingsReturn = null;
function openSettings() { settingsReturn = document.activeElement; showSettings(); settingsDialog.hidden = false; document.querySelector('#rush').dataset.settings = 'open'; document.querySelector('#set-master').focus(); }
function closeSettings() { settingsDialog.hidden = true; delete document.querySelector('#rush').dataset.settings; last = performance.now(); (settingsReturn ?? canvas).focus?.(); }
document.querySelector('#settings-button').addEventListener('click', () => (settingsDialog.hidden ? openSettings() : closeSettings()));
document.querySelector('#settings-close').addEventListener('click', closeSettings);
document.querySelector('#settings-reset').addEventListener('click', () => {
  audio.setEnabled(true); audio.set({ ...audio.defaults });
  Object.assign(display, { flicker: 2, view: 'chase', names: true, time: 'auto' }); setFlicker(2); setView('chase'); saveDisplay(); showSettings();
});
settingsDialog.addEventListener('keydown', (event) => { if (event.key === 'Escape') { closeSettings(); event.stopPropagation(); } else if (event.key !== 'Tab') event.stopPropagation(); });
setFlicker(window.__lighter?0:params.has('flicker') ? Number(params.get('flicker')) : display.flicker);
setView(params.get('view') === 'first' ? 'first' : display.view);
setHours(hours);
if (params.has('dither')) pixel.state.dither = Number(params.get('dither'));
if (params.has('outline')) pixel.state.outline = Number(params.get('outline'));
if (params.has('quantize')) pixel.state.quantize = Number(params.get('quantize'));

function resize() {
  pixel.resize(window.innerWidth, window.innerHeight, Number(params.get('scale')) || (window.__lighter?4:0));
}
window.addEventListener('resize', resize);
resize();

// ---------- 主迴圈 ----------
let elapsed = 0;
let shake = 0;
let arrivedZoom = false;
let stepTimer = 0;
let frames = 0;
let fpsTimer = 0;
let fps = 0;
// 陰影跟著角色移動。陰影貼圖的中心對齊到貼圖的像素格（在光源的座標系裡取整數），
// 角色移動時陰影邊緣才不會跟著抖動——這是低解析度畫面閃爍的主要來源之一。
const sunRight = new THREE.Vector3();
const sunUp = new THREE.Vector3();
const sunPoint = new THREE.Vector3();
const WORLD_UP = new THREE.Vector3(0, 1, 0);
function updateSun(x, y, z) {
  const direction = sun.userData.direction;
  sunRight.crossVectors(WORLD_UP, direction).normalize();
  sunUp.crossVectors(direction, sunRight).normalize();
  const texel = (sun.shadow.camera.right - sun.shadow.camera.left) / sun.shadow.mapSize.x;
  sunPoint.set(x, y, z);
  const a = Math.round(sunPoint.dot(sunRight) / texel) * texel;
  const b = Math.round(sunPoint.dot(sunUp) / texel) * texel;
  const c = sunPoint.dot(direction);
  sun.target.position.set(0, 0, 0).addScaledVector(sunRight, a).addScaledVector(sunUp, b).addScaledVector(direction, c);
  sun.position.copy(sun.target.position).addScaledVector(direction, 48);
}
function step(delta, { render = true } = {}) {
  elapsed += delta;
  readInput();
  const phase = game.state.phase;
  const exploring = phase === 'explore';
  const playing = phase === 'play' || exploring;
  if (exploring && game.state.auto) autoWalk(delta);
  else if (autoWasOn) debugInput = null;
  autoWasOn = exploring && game.state.auto;
  // 開局：等起點周圍的區塊生成完，再讓鏡頭從高空俯衝到角色背後；俯衝結束才開始計時
  if (introPending && chunkManager.readyAround(player.x, player.z, 1)) {
    introPending = false;
    introTimer = game.state.auto?.01:(reducedMotion ? .4 : 3.2);
    rushCamera.startIntro(player, introTimer);
    loading.hidden = true;
  } else if (introPending) loading.hidden = false;
  if (phase === 'loading' && !introPending) {
    introTimer -= delta;
    if (introTimer <= 0) game.beginPlay();
  }
  const control = playing && player.down <= 0 && !life.holding;
  if (playing || phase === 'title' || phase === 'result') player.yaw += (control || phase !== 'play' ? input.turn : 0) * TUNING.turnRate * delta;
  const sprinting = control && input.sprint && input.forward > 0 && game.state.stamina > .02;
  // 自由探索預設用走的（跑速的六成），按住 Shift 才跑
  const pace = exploring ? (sprinting ? 1.2 : .6) : (sprinting ? TUNING.sprintFactor : 1);
  player.boostTimer -= delta;
  const speed = control ? RUN_SPEED * pace * input.forward * (player.boostTimer > 0 ? player.boost : 1) : 0;
  let moved = 0;
  const tryMove = (dx, dz) => {
    const result = collisionSystem.stepWithSlide(player.x, player.z, dx, dz, TUNING.playerRadius);
    if (result.moved) {
      moved += Math.hypot(result.x - player.x, result.z - player.z);
      player.x = result.x;
      player.z = result.z;
    }
  };
  if (Math.abs(speed) > .001) tryMove(Math.sin(player.yaw) * speed * delta, Math.cos(player.yaw) * speed * delta);
  // 被車撞到：彈開並短暫倒地
  if (player.down > 0) {
    player.down -= delta;
    tryMove(player.pushX * delta, player.pushZ * delta);
    player.pushX *= Math.exp(-5 * delta);
    player.pushZ *= Math.exp(-5 * delta);
  }
  player.safe -= delta;
  if (playing && player.safe <= 0) {
    const impact = traffic.hit(player.x, player.z, TUNING.playerRadius);
    if (impact) {
      Object.assign(player, { down: 1.3, safe: 2.6, pushX: impact.dx, pushZ: impact.dz });
      shake = .5;
      game.toast({ car: '被車撞到了，小心車子', scooter: '被機車撞到了', bike: '被腳踏車撞到了', dino: '被恐龍撞飛了', robot: '被巨大機器人踢到了', gorilla: '被大猩猩撞開了', bus: '被公車撞到了', delivery: '被外送機車撞到了', emergency: '擋到救護車與消防車的路了，快讓開' }[impact.type]);
      game.state.bumps += 1;
      audio.sfx('hit');
      fx.emit('star', player.x, groundAt(player.x, player.z) + .7, player.z, 16);
    }
  }
  const ground = groundAt(player.x, player.z);
  student.object.position.set(player.x, ground, player.z);
  student.object.rotation.y = smoothTurnYaw(student.object.rotation.y, Math.sin(player.yaw), Math.cos(player.yaw), delta, 16);
  student.update(delta, player.down > 0 ? 0 : moved, { sprint: sprinting, down: player.down > .25 ? 1 : 0 });

  rushCamera.state.yaw = player.yaw;
  const cameraState = rushCamera.update(delta, player);
  // 被撞到時鏡頭短暫震動；準時抵達時鏡頭拉近（細節提升 D2）
  if (shake > 0) { shake = Math.max(0, shake - delta); const k = shake * .22; camera.position.x += (Math.random() - .5) * k; camera.position.y += (Math.random() - .5) * k; camera.position.z += (Math.random() - .5) * k; }
  const fovTarget = phase === 'result' && arrivedZoom ? 40 : 56;
  if (Math.abs(camera.fov - fovTarget) > .05) { camera.fov += (fovTarget - camera.fov) * Math.min(1, delta * 2.5); camera.updateProjectionMatrix(); }
  student.setVisible(!rushCamera.firstPerson);

  chunkManager.update(player.x, player.z);
  campus.update(delta, elapsed, student.object.position);
  crowd.update(delta, elapsed);
  refreshFrustum();
  traffic.update(delta, elapsed * RULES.clockRate, player.x, player.z);
  // 校外的行人、動物與警察
  streetEvents.update(delta, player.x, player.z);
  const oddEvents = oddities.update(delta, player, playing);
  for (let k = 0; k < oddEvents.length; k += 1) {
    const e = oddEvents[k];
    if (e.type === 'beam' && player.down <= 0) {
      Object.assign(player, { down: 1.2, safe: 2.4, pushX: 0, pushZ: 0 });
      game.toast('被飛碟的光束照到，頭昏了一下');
      audio.sfx('whistle');
      audio.cue('scream', .8);
      fx.emit('alert', player.x, ground + 1, player.z, 12);
    } else if (e.type === 'potion') {
      Object.assign(player, { boost: e.fast ? 1.5 : .65, boostTimer: e.fast ? 5 : 3 });
      game.toast(e.fast ? '瘋狂科學家塞給你一瓶藥水：腳步變快了' : '瘋狂科學家塞給你一瓶藥水：腳步變得輕飄飄', 3);
      audio.sfx(e.fast ? 'pet' : 'wrong');
      fx.emit(e.fast ? 'confetti' : 'puff', player.x, ground + .8, player.z, 12);
    }
  }
  const lifeEvents = life.update(delta, player, moved, elapsed * RULES.clockRate, playing, sprinting);
  for (let k = 0; k < lifeEvents.length; k += 1) {
    const e = lifeEvents[k];
    if (e.type === 'pet') {
      game.state.pets += 1;
      game.toast(e.dog ? '摸了摸小狗，牠很開心' : '摸了摸小貓，牠呼嚕了一聲', 2.2);
      audio.sfx('pet');
      fx.emit('heart', e.x, groundAt(e.x, e.z) + .4, e.z, 8);
    } else if (e.type === 'police') {
      game.state.police += 1;
      game.toast(`${e.text}（停留 ${Math.round(e.seconds)} 秒）`, 3.6);
      audio.sfx('whistle');
      fx.emit('alert', player.x, ground + 1.1, player.z, 14);
    }
  }
  // 粒子：跑步揚起的塵土、體力快用完時喘氣的白霧、早餐店的蒸氣
  fxTimer -= delta;
  if (fxTimer <= 0) {
    fxTimer = sprinting ? .07 : .14;
    if (moved > 0 && player.down <= 0) fx.emit('dust', player.x - Math.sin(player.yaw) * .12, ground + .03, player.z - Math.cos(player.yaw) * .12, sprinting ? 2 : 1);
    if (playing && game.state.stamina < .25) fx.emit('puff', player.x + Math.sin(player.yaw) * .18, ground + .82, player.z + Math.cos(player.yaw) * .18, 1);
  }
  steamTimer -= delta;
  if (steamTimer <= 0) {
    steamTimer = .3;
    const ci = Math.floor(player.x / CHUNK); const cj = Math.floor(player.z / CHUNK);
    for (let i = ci - 1; i <= ci + 1; i += 1) {
      for (let j = cj - 1; j <= cj + 1; j += 1) {
        const steams = chunkManager.chunks.get(`${i},${j}`)?.steams;
        if (steams) steams.forEach((s) => { if (Math.hypot(s.x - player.x, s.z - player.z) < 16) fx.emit('steam', s.x, s.y, s.z, 1); });
      }
    }
  }
  // 腳步聲：依腳下的地面材質
  if (playing && moved > 0 && player.down <= 0) {
    stepTimer -= delta;
    if (stepTimer <= 0) { stepTimer = sprinting ? .2 : .3; audio.step(world.inPoly(player.x, player.z) ? 'pave' : chunkManager.surfaceAt(player.x, player.z)); }
  }
  fx.update(delta);
  updateBlobs();
  updateAmbience(delta, playing);
  updateDaylight(delta);
  updateNameTags(delta, playing);
  signs.update(player.x, player.z);
  if (phase === 'play') audio.setUrgent(game.state.round.limit - game.state.elapsed < 180);
  game.update(delta, player, { sprinting, moved });
  game.updateHud(delta, player, player.yaw);

  updateSun(player.x, ground, player.z);
  if (window.__RUSH__?.debugCamera) { const d = window.__RUSH__.debugCamera; camera.position.set(...d.pos); camera.lookAt(...d.target); }
  if (render) pixel.render(delta, cameraState.motion);
}

const manual = params.has('manual');
const statsEl = params.has('debug') || params.has('stats') ? document.querySelector('#stats') : null;
if (statsEl) statsEl.hidden = false;
let last = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const delta = Math.max(0,Math.min(.1, (now - last) / 1000));
  last = now;
  if (photo.on) photoFrame(delta); else if (!manual && !settingsPaused()) step(delta,{render:!introPending});
  frames += 1;
  fpsTimer += delta;
  if (fpsTimer >= 1) {
    fps = frames / fpsTimer;
    frames = 0;
    fpsTimer = 0;
    if (statsEl) statsEl.textContent = `${pixel.state.lowW}×${pixel.state.lowH}・${Math.round(fps)} 格／秒・draw call ${pixel.state.drawCalls}・區塊 ${chunkManager.count}`;
  }
}

chunkManager.update(player.x, player.z);
step(1 / 60,{render:false});
loading.hidden = true;

let viewerPilot = true;
window.arcadeStats=()=>({auto:viewerPilot,x:player.x,z:player.z,mode:game.state.phase});
window.arcadeTake=()=>{viewerPilot=false;game.setAuto(false);return true};
window.arcadeReturn=()=>{viewerPilot=true;if(game.state.phase!=="explore")game.startExplore({auto:true});else game.setAuto(true);return true};
game.startExplore({auto:true});function arcadeCheck(){if(game.state.phase==="explore"&&!introPending&&loading.hidden){window.arcadeReady()}else requestAnimationFrame(arcadeCheck)} requestAnimationFrame(arcadeCheck);
requestAnimationFrame(animate);

if (params.has('debug') || manual) {
  window.__RUSH__ = {
    THREE, scene, camera, pixel, player, rushCamera, campus, collisionSystem, core, crowd, graph, student, TUNING, RULES,
    world, chunkManager, nav, traffic, game, doors, MAIN_GATE, SIDE_GATES, life, fx, audio, streetEvents, auto, oddities,
    step, setFlicker, setView, setHours,
    setInput(value) { debugInput = value; },
    setPose(x, z, yaw) { Object.assign(player, { x, z, yaw }); rushCamera.state.yaw = yaw; rushCamera.snap(); pixel.resetHistory(); },
    get fps() { return fps; },
  };
}
