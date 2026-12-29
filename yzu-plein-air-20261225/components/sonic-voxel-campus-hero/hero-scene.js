import { installSceneSigns } from './engine/scene-signs.js';
import { connectLiveActors } from './engine/live-actors.js';
import {SIZES,makeBody,sizeHitBox,nearAvatar,headroom} from './engine/walker-body.js';
import {installSky} from './oil/sky.js';
import {dressActor} from './oil/actors.js';
import {attachNaturalGrass} from './v9/nature-grass.js';
import {paintMaterials} from './oil/pigment.js';
import {attachDrift} from './v9/drift.js';
import {attachPresentation} from './v9/presentation.js';
import {attachAtmosphere} from './v9/atmosphere.js';
import {staticPass} from './v9/static-pass.js';
// 2026-12-24 · 元智公用版 9 · 兩頁共用雙精度場景與 8.1 機位。
import {createExplorer} from './v9/explore.js';
import {fromMetres,pointInPolygon} from './engine/campus-map.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { mapPoint } from './engine/campus-map.js';
import { createCampusCore } from './engine/campus-core.js';
import { smoothTurnYaw } from './engine/campus-collision.js';
import { createSonicAvatar } from './models/sonic-avatar.js';
import { MUSIC_TRACKS, createCampusMusic } from './models/campus-music.js';
import { createWalkerNav } from './engine/walker-nav.js';
import {
  SCENARIOS, WEATHER_PRESETS, buildWalkGraph, campusSchedule, createSky,
  dayKind, describeDay, fetchCampusWeather, lightingAt, taipeiClock,
} from './engine/campus-life.js';

const canvas = document.querySelector('#voxel-canvas');
const status = document.querySelector('#scene-status');
const resetButton = document.querySelector('#reset-view');
const motionButton = document.querySelector('#motion-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio * 1.25, 3));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#0a347d', 46, 112);

const camera = new THREE.PerspectiveCamera(43, 1, .1, 320);
const defaultCamera = new THREE.Vector3(28, 14, 31);
camera.position.copy(defaultCamera);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = .055;
// 2026-10-18：鏡頭改為可自由旋轉、平移（右鍵或雙指）、縮放到游標處，不再固定在一條軸上。
controls.enablePan = true;
controls.screenSpacePanning = false;
controls.panSpeed = .9;
controls.zoomToCursor = true;
controls.minDistance = .85;
controls.maxDistance = 130;
controls.maxPolarAngle = Math.PI * .495;
controls.minPolarAngle = Math.PI * .04;
controls.target.set(10, .6, 8);

// OrbitControls 會在每次指標事件呼叫 update。讓它累積轉角、平移和縮放，
// 每個顯示幀只套用一次，避免觸控採樣率影響阻尼。設定機位時仍立即更新。
const applyOrbit = controls.update.bind(controls);
let orbitInput = false;
controls.addEventListener('start',()=>{orbitInput=true});
controls.addEventListener('end',()=>{orbitInput=false});
controls.update = (...args)=> orbitInput && controls.enableDamping ? false : applyOrbit(...args);
function advanceOrbit(dt) {
  controls.dampingFactor = -Math.expm1(-Math.min(dt,.15)*(orbitInput?16:9));
  applyOrbit();
}

// 追蹤角色平移，轉向與焦點修正另行平滑。傳送、拖曳跨越大段距離時避免鏡頭瞬移。
const followStep = new THREE.Vector3(), previousWalker = new THREE.Vector3();
function syncFollowStep(dt) {
  followStep.subVectors(walker.position,previousWalker);
  previousWalker.copy(walker.position);
  if (followStep.lengthSq() > (3.3*dt+.001)**2) followStep.set(0,0,0);
}


const hemi = new THREE.HemisphereLight('#bfe7ff', '#102b17', 2.4);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d2', 3.6);
sun.position.set(8, 13, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 120 });
scene.add(sun, sun.target);
const rim = new THREE.PointLight('#ff691a', 18, 26, 2);
rim.position.set(-10, 5, -5);
scene.add(rim);

// 配色、館舍配置、工具函式與校園組裝改由 models/campus-core.js 提供（2026-11-17 抽出，首頁、實驗室與趕課遊戲共用）。
let nav = null;
const campusCore = createCampusCore({ THREE, scene, onStaticChange: () => nav?.invalidate() });
const { palette, campusLayout, box, cylinder, makeLabel, campus, collisionSystem } = campusCore;


const PIXEL_GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
};

function drawPixelText(ctx, text, width, height, color) {
  const glyphs = [...text.toUpperCase()].map((letter) => PIXEL_GLYPHS[letter] || (letter === ' ' ? null : PIXEL_GLYPHS.A));
  const columns = glyphs.reduce((total, glyph) => total + (glyph ? 6 : 3), -1);
  const pixel = Math.max(3, Math.floor(Math.min((width - 42) / columns, (height - 36) / 7)));
  const startX = Math.floor((width - columns * pixel) / 2);
  const startY = Math.floor((height - 7 * pixel) / 2);
  let x = startX;
  ctx.fillStyle = color;
  glyphs.forEach((glyph) => {
    if (!glyph) { x += pixel * 3; return; }
    glyph.forEach((row, y) => {
      [...row].forEach((bit, column) => {
        if (bit === '1') ctx.fillRect(x + column * pixel, startY + y * pixel, pixel, pixel);
      });
    });
    x += pixel * 6;
  });
}

function makePixelSignLabel(text, background, foreground, width, height = 180) {
  const canvas2d = document.createElement('canvas');
  canvas2d.width = width;
  canvas2d.height = height;
  const ctx = canvas2d.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = background;
  ctx.fillRect(12, 12, width - 24, height - 24);
  drawPixelText(ctx, text, width, height, foreground);
  const texture = new THREE.CanvasTexture(canvas2d);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width / 170, height / 170),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: .08, side: THREE.FrontSide }),
  );
}

const signs = [];
function makeSign(text, x, z, width, accent, href, rotation = 0) {
  const sign = new THREE.Group();
  const boardMaterial = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: .18, roughness: .67 });
  box(sign, [width, 1.5, .28], [x, 2.25, z], boardMaterial);
  box(sign, [.2, 2.4, .2], [x - width / 2 + .3, 1.2, z], palette.suit);
  box(sign, [.2, 2.4, .2], [x + width / 2 - .3, 1.2, z], palette.suit);
  const frontLabel = makePixelSignLabel(text, accent, '#ffffff', Math.round(width * 135));
  const backLabel = makePixelSignLabel(text, accent, '#ffffff', Math.round(width * 135));
  // 兩面皆以牌面網格嵌入；背面翻轉後只會在牌後方可讀，不會永遠面向鏡頭。
  frontLabel.position.set(x, 2.25, z + .151);
  backLabel.position.set(x, 2.25, z - .151);
  backLabel.rotation.y = Math.PI;
  sign.add(frontLabel, backLabel);
  sign.userData.signHref = href;
  sign.userData.signText = text;
  const cosine = Math.cos(rotation);
  const sine = Math.sin(rotation);
  sign.rotation.y = rotation;
  sign.position.set(x - (x * cosine + z * sine), campus.groundHeightAt(x,z), z - (-x * sine + z * cosine));
  campus.dynamic.add(sign);
  const rotated = Math.abs(Math.sin(rotation)) > .5;
  signs.push({
    text, x, z, href, object: sign,
    width, rotation,
    halfX: rotated ? .55 : width / 2 + .4,
    halfZ: rotated ? width / 2 + .4 : .55,
    material: boardMaterial,
    flash: 0,
  });
}

function makeCharacter() {
  const walker = new THREE.Group();
  // 角色是依吳相勳主任本人頭像（share/sonic-avatar V2）製作的原創體素人物；透明命中框只供拖曳判定。
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 4.1, 1.8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hitProxy.position.y = 2.05;
  walker.add(hitProxy);
  const avatar = createSonicAvatar(THREE);
  dressActor(avatar.object);
  avatar.object.scale.setScalar(SIZES.full.scale);
  sizeHitBox(hitProxy,SIZES.full.scale);
  walker.add(avatar.object);
  walker.userData = { hitProxy, avatar };
  // 角色從七館東側、哲學之道旁的草地出發，往南可走到戲綠塘，往西可沿南側步道走往各館。
  walker.position.copy(characterStart);
  campus.dynamic.add(walker);
  return walker;
}

const { buildingFootprints, insideCampusBounds, insideBuilding, canWalkTo } = collisionSystem;

const characterStart = new THREE.Vector3(14.2,campus.groundHeightAt(14.2,10.4),10.4);
// 看板固定在各館正面前，作為校園中的探索節點，而不是集中在前景。
makeSign('Strategy', campusLayout.building6.x + 2.9, campusLayout.building6.z - 6.15, 4.5, '#ff701f', 'https://537sonic.cc/works/?q=%E7%AD%96%E7%95%A5', Math.PI / 2);
// Impact 立在一館正前方的林蔭大道分隔島上；Case Study 位於三館西側正面、櫻花巷南側。
makeSign('Impact', mapPoint(548.5, 0)[0], campusLayout.building1.z, 3.9, '#0d71ce', 'https://537sonic.cc/works/?l1=%E5%B7%A5%E4%BD%9C%E5%9D%8A%E8%88%87%E4%BC%81%E6%A5%AD%E8%A8%93%E7%B7%B4&l2=%E5%B7%A5%E4%BD%9C%E5%9D%8A%E9%A6%96%E9%A0%81%EF%BC%8F%E8%AC%9B%E7%BE%A9', Math.PI / 2);
makeSign('Case Study', campusLayout.building3.x - 3.55, 9.9, 4.2, '#0d71ce', 'https://537sonic.cc/works/?intent=case', Math.PI / 2);
makeSign('AI', campusLayout.building7.x, campusLayout.building7.z - 5.9, 2.7, '#ff701f', 'https://537sonic.cc/works/?topic=AI');
signs.forEach(s=>dressActor(s.object));
const signDisplay=installSceneSigns(signs,collisionSystem);

const walker = makeCharacter();
const avatar = walker.userData.avatar;
const AVATAR_SCALE = SIZES.full.scale;
const AUTO_SPEED = SIZES.full.speed;
const walkSpeedScale = () => 1;
const KEY_SPEED = SIZES.full.keyboard;
const clock = new THREE.Clock();
const graph = buildWalkGraph(collisionSystem.isClearStatic);
// 主角專用路網：依身寬與全場靜態障礙校正路點、排除穿過建物的路段（見 models/walker-nav.js 與 models/campus-collision.js）
const body = makeBody(collisionSystem,graph);
nav = createWalkerNav({ THREE, graph, canWalkTo, isClearStatic:body.clear, radius:body.size.radius });
const liveActors=connectLiveActors({THREE,campus,collisionSystem,graph,walker,body,decorate:dressActor});
const {crowd,families}=liveActors;
dressActor(campus.dynamic);
const sky = createSky(THREE, scene,{painted:true});
const oilSky = installSky(scene,camera);
const params = new URLSearchParams(window.location.search);
if (params.has('embed')) document.documentElement.classList.add('is-embedded');

// 角色移動狀態：自動散步（沿步道網絡）、鍵盤、拖曳。手動操作結束 7 秒後自動恢復散步，除非按了「暫停移動」。
// 2026-10-18 16:50：Sonic 回報角色沒有自動行動——Windows「動畫效果」關閉時瀏覽器會回報 prefers-reduced-motion，
// 先前因此一載入就暫停。角色散步、人潮與車流是首頁的主要內容，改為一律自動播放；減少動態偏好只縮短鏡頭轉場。
let moving = true;
let userPaused = false;
let ambientMotion = true;
let manualIdle = 0;
let elapsed = 0;
let hitCount = 0;
let runDelay = 2.8;
let characterDragActive = false;
let dragStart = null;
let walkTarget = null;
let walkPrevious = null;
let blockedTime = 0;
const lastWalkerPosition = walker.position.clone();
let idleActionTimer = 4.5;
let strollActionTimer = 13;
const signVisits = new Map();
const IDLE_ACTIONS = ['crossArms', 'checkWatch', 'look', 'wave', 'stretch'];
const STROLL_ACTIONS = ['look', 'checkWatch', 'stretch'];
const ACTION_STATUS = {
  wave: '角色向你揮手打招呼。',
  crossArms: '角色雙手抱胸，想一想下一步。',
  checkWatch: '角色看一下手錶：快到上課時間了。',
  look: '角色左右張望，看看校園。',
  stretch: '角色伸了個懶腰。',
  cheer: '角色開心歡呼！',
};
const pressedMoveKeys = new Set();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const dragPoint = new THREE.Vector3();
function intersectGround(ray, out) {
  let h = 0;
  for (let i = 0; i < 4; i += 1) {
    groundPlane.constant = -h;
    if (!ray.intersectPlane(groundPlane, out)) return false;
    h = campus.groundHeightAt(out.x, out.z);
  }
  out.y = h;
  return true;
}

let lastSignCollisionAt = -99;
function currentTarget() {
  if (walkTarget?.label) return walkTarget.label;
  const nearest = signs.filter(s=>s.object.visible).reduce((best, sign) => {
    const distance = Math.hypot(sign.x - walker.position.x, sign.z - walker.position.z);
    return distance < best.distance ? { sign, distance } : best;
  }, { sign: null, distance: Infinity });
  return nearest.sign?.text??'校園步道';
}

function collision(next) {
  return signs.find((sign) => sign.object.visible && Math.abs(next.x - sign.x) < sign.halfX && Math.abs(next.z - sign.z) < sign.halfZ);
}

function linkedSignAtPointer() {
  if (!campus.dynamic.visible)return null;
  const hit = raycaster.intersectObjects(signs.filter(s=>s.object.visible).map((sign) => sign.object), true)[0];
  if (!hit) return null;
  let node = hit.object;
  while (node && !node.userData?.signHref) node = node.parent;
  return node?.userData?.signHref ? { text: node.userData.signText, href: node.userData.signHref } : null;
}

function setAutomaticMotion(enabled) {
  moving = enabled;
  motionButton.textContent = enabled ? '暫停移動' : '繼續移動';
  motionButton.setAttribute('aria-pressed', String(enabled));
}

function showCollision(sign) {
  sign.flash = .42;
  hitCount += 1;
  if (!avatar.action) avatar.play('hop');
  status.textContent = `撞上「${sign.text}」嚇了一跳：換條路繼續走`;
}

function faceTowards(x, z) {
  walker.rotation.y = Math.atan2(x - walker.position.x, z - walker.position.z);
}

function turnTowards(dx, dz, delta) {
  walker.rotation.y = smoothTurnYaw(walker.rotation.y, dx, dz, delta, 10);
}

function playAvatarAction(name, message) {
  if (!avatar.play(name)) return false;
  if (message || ACTION_STATUS[name]) status.textContent = message || ACTION_STATUS[name];
  return true;
}

function nearbySignToPoint() {
  return signs.find((sign) => {
    if(!sign.object.visible)return false;
    const distance = Math.hypot(sign.x - walker.position.x, sign.z - walker.position.z);
    return distance < 3.4 && distance > 1.1 && elapsed - (signVisits.get(sign.text) ?? -99) > 30;
  });
}

function scheduleAvatarActions(delta, walking) {
  if (characterDragActive || avatar.action) return;
  if (walking) {
    strollActionTimer -= delta;
    if (strollActionTimer <= 0) {
      strollActionTimer = 14 + Math.random() * 10;
      playAvatarAction(STROLL_ACTIONS[Math.floor(Math.random() * STROLL_ACTIONS.length)]);
    }
    return;
  }
  idleActionTimer -= delta;
  if (idleActionTimer > 0) return;
  idleActionTimer = 6 + Math.random() * 5;
  const name = IDLE_ACTIONS[Math.floor(Math.random() * IDLE_ACTIONS.length)];
  if (name === 'wave') faceTowards(camera.position.x, camera.position.z);
  playAvatarAction(name);
}

function moveCharacterManually(next, activity, delta = .016) {
  const totalDx = next.x - walker.position.x;
  const totalDz = next.z - walker.position.z;
  const dist = Math.hypot(totalDx, totalDz);
  if (dist < .00001) return true;

  const signHit = collision(next);
  if (signHit && elapsed - lastSignCollisionAt > 1.2) {
    lastSignCollisionAt = elapsed;
    showCollision(signHit);
  }

  const steps = Math.min(24, Math.max(1, Math.ceil(dist / .28)));
  let curX = walker.position.x;
  let curZ = walker.position.z;
  let lastDx = 0;
  let lastDz = 0;
  let anyMoved = false;

  for (let i = 0; i < steps; i += 1) {
    const res = body.step(curX, curZ, totalDx / steps, totalDz / steps);
    if (!res.moved) break;
    curX = res.x;
    curZ = res.z;
    lastDx = res.dx;
    lastDz = res.dz;
    anyMoved = true;
  }

  if (!anyMoved) {
    if (!signHit) status.textContent = '這裡有建物、水池、樹木或校園邊界，已擋住穿模，請換個方向探索。';
    return false;
  }

  walker.position.set(curX, campus.groundHeightAt(curX, curZ), curZ);
  if (!characterDragActive) walker.rotation.y = smoothTurnYaw(walker.rotation.y, lastDx, lastDz, delta, 12);
  if (!signHit) status.textContent = `${activity}：角色正在前往 ${currentTarget()}。`;
  return true;
}

function updatePointer(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}

function updateSignFlash(delta) {
  signs.forEach((item) => {
    item.flash = Math.max(0, item.flash - delta);
    item.material.emissiveIntensity = .18 + item.flash * 2.25;
  });
}

// 自動散步：沿步道網絡從一個節點走到下一個節點；靠近看板時停下指向它。
function moveWalker(delta) {
  if (runDelay > 0) {
    if (runDelay === 2.8) {
      faceTowards(camera.position.x, camera.position.z);
      avatar.play('wave');
    }
    runDelay -= delta;
    status.textContent = '角色在七館東側向你揮手，準備出發。';
    return;
  }
  if (avatar.action) return;
  const signNearby = nearbySignToPoint();
  if (signNearby) {
    signVisits.set(signNearby.text, elapsed);
    faceTowards(signNearby.x, signNearby.z);
    avatar.play('point');
    signNearby.flash = .6;
    status.textContent = `角色指向「${signNearby.text}」看板：點看板可開啟相關作品。`;
    return;
  }
  if (!walkTarget) {
    walkTarget = nav.start(walker.position);
    walkPrevious = null;
  }
  const dx = walkTarget.x - walker.position.x;
  const dz = walkTarget.z - walker.position.z;
  const distance = Math.hypot(dx, dz);
  if (distance < .02) {
    const arrived = walkTarget;
    walkTarget = nav.advance(walker.position);
    walkPrevious = arrived;
    return;
  }
  const step = Math.min(distance, delta * AUTO_SPEED * walkSpeedScale());
  const res = body.step(walker.position.x, walker.position.z, dx / distance * step, dz / distance * step);
  if (!res.moved) {
    blockedTime += delta;
    if (blockedTime > .6) {
      walkTarget = nav.detour(walker.position);
      blockedTime = 0;
    }
    return;
  }
  blockedTime = 0;
  walker.position.set(res.x, campus.groundHeightAt(res.x, res.z), res.z);
  turnTowards(res.dx, res.dz, delta);
  status.textContent = `角色沿步道散步，正前往 ${currentTarget()}${hitCount ? ` · 已碰撞 ${hitCount} 次` : ''}`;
}

function moveWithKeyboard(delta) {
  const direction = new THREE.Vector3(
    (pressedMoveKeys.has('ArrowRight') || pressedMoveKeys.has('KeyD') ? 1 : 0) - (pressedMoveKeys.has('ArrowLeft') || pressedMoveKeys.has('KeyA') ? 1 : 0),
    0,
    (pressedMoveKeys.has('ArrowDown') || pressedMoveKeys.has('KeyS') ? 1 : 0) - (pressedMoveKeys.has('ArrowUp') || pressedMoveKeys.has('KeyW') ? 1 : 0),
  );
  if (direction.lengthSq() === 0) return;
  // 方向鍵以目前鏡頭方向為準：「上」永遠是畫面往前。
  const yaw = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
  direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).normalize();
  moveCharacterManually(walker.position.clone().addScaledVector(direction, delta * KEY_SPEED), '鍵盤移動', delta);
}

// ---------- 鏡頭：自由旋轉、平移、縮放到游標處；預設視角與自訂釘選 ----------
const VIEWS = {
  center: { label: '校園中心', position: [28, 14, 31], target: [10, .6, 8] },
  overview: { label: '全校鳥瞰', position: [46, 66, 84], target: [12, 0, 10] },
  gate: { label: '遠東路校門', position: [-5.5, 5.85, 50], target: [-10.5, 4.85, 40.5] },
  boulevard: { label: '林蔭大道', position: [3.2, 9.2, 34], target: [-10, 2.3, 21] },
  library: { label: '圓環與五館圖書館', position: [-2.5, 7, 9], target: [-8, 3.5, -7] },
  axis: { label: '中央大道與三館七館', position: [12, 12, 20], target: [3, 1.5, 4] },
  track: { label: '運動場與球場', position: [34, 15, 2], target: [24, 0, -14] },
  pond: { label: '戲綠塘與哲學之道', position: [24, 9, 27], target: [15, 0, 14] },
  dorms: { label: '宿舍區與體育館', position: [52, 15, 18], target: [39, 2, 0] },
};
const viewSelect = document.querySelector('#view-select');
const pinButton = document.querySelector('#pin-view');
const followButton = document.querySelector('#follow-toggle');
const PIN_KEY = 'sonic-campus-pins-v1';
let pins = [];
try { pins = JSON.parse(localStorage.getItem(PIN_KEY) || '[]').slice(0, 3); } catch { pins = []; }
let tween = null;
let following = false;

let explorer;
function renderViewOptions() {
  if (!viewSelect) return;
  viewSelect.innerHTML = '';
  const placeholder = new Option('選擇視角…', '');
  viewSelect.add(placeholder);
  const presets = document.createElement('optgroup');
  presets.label = '校園地點';
  Object.entries(VIEWS).filter(([key])=>key!=='boulevard').forEach(([key, view]) => presets.append(new Option(view.label, key)));
  viewSelect.add(presets);
  explorer?.addOptions();
  if (pins.length) {
    const mine = document.createElement('optgroup');
    mine.label = '我的釘選';
    pins.forEach((pin, index) => mine.append(new Option(`釘選 ${index + 1}`, `pin:${index}`)));
    mine.append(new Option('清除我的釘選', 'pin:clear'));
    viewSelect.add(mine);
  }
}

function flyTo(position, target, duration = 1.4) {
  explorer?.leave();
  tween = {
    fromPosition: camera.position.clone(), toPosition: new THREE.Vector3(...position),
    fromTarget: controls.target.clone(), toTarget: new THREE.Vector3(...target),
    origin: following ? walker.position.clone() : null,
    time: 0, duration: reducedMotion ? .01 : duration,
  };
}

function setFollowing(enabled) {
  following = enabled;
  followButton?.setAttribute('aria-pressed', String(enabled));
  if (followButton) followButton.textContent = enabled ? '停止跟隨' : '跟著 SONIC';
  if (enabled) {
    explorer?.leave();
    const offset = camera.position.clone().sub(controls.target).setLength(THREE.MathUtils.clamp(camera.position.distanceTo(controls.target),body.size.scale*12,body.size.scale*19));
    const target = walker.position.clone().add(new THREE.Vector3(0, AVATAR_SCALE*3.1, 0));
    flyTo(target.clone().add(offset).toArray(), target.toArray(), .9);
  }
}

viewSelect?.addEventListener('change', () => {
  const value = viewSelect.value;
  viewSelect.value = '';
  if (!value) return;
  if (explorer.choose(value)) return;
  if (value === 'pin:clear') {
    pins = [];
    try { localStorage.removeItem(PIN_KEY); } catch { /* 瀏覽器不允許儲存時略過 */ }
    renderViewOptions();
    status.textContent = '已清除你的釘選視角。';
    return;
  }
  setFollowing(false);
  const view = value.startsWith('pin:') ? pins[Number(value.slice(4))] : VIEWS[value];
  if (!view) return;
  if(view.calibrated){explorer.restore(view);return}
  flyTo(view.position, view.target);
  status.textContent = `視角移到「${view.label ?? '我的釘選'}」。`;
});

pinButton?.addEventListener('click', () => {
  pins = [{ calibrated:explorer.current, fov:camera.fov, label: `釘選 ${Math.min(3, pins.length + 1)}`, position: camera.position.toArray(), target: controls.target.toArray() }, ...pins].slice(0, 3);
  try { localStorage.setItem(PIN_KEY, JSON.stringify(pins)); } catch { /* 無法儲存時仍可在本次瀏覽使用 */ }
  renderViewOptions();
  status.textContent = '已釘選目前視角，可從「視角」選單回到這裡。';
});

followButton?.addEventListener('click', () => {
  setFollowing(!following);
  status.textContent = following ? '鏡頭跟著角色移動；拖曳畫面仍可繞著角色旋轉。' : '已停止跟隨角色。';
});

controls.addEventListener('start', () => { tween = null; });

canvas.addEventListener('dblclick', (event) => {
  updatePointer(event);
  if (!intersectGround(raycaster.ray, dragPoint) || !campus.insideCampus(dragPoint)) return;
  setFollowing(false);
  const offset = camera.position.clone().sub(controls.target);
  offset.setLength(Math.min(Math.max(offset.length(), 9), 26));
  const target = new THREE.Vector3(dragPoint.x, dragPoint.y + 1, dragPoint.z);
  flyTo(target.clone().add(offset).toArray(), target.toArray(), .9);
  status.textContent = '鏡頭移到你雙擊的位置。';
});

function updateCamera(delta) {
  if(explorer.current || explorer.walking)return;
  if (tween) {
    tween.time += delta;
    const t = Math.min(1, tween.time / tween.duration);
    const e = t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
    camera.position.lerpVectors(tween.fromPosition, tween.toPosition, e);
    camera.position.y+=Math.min(10,tween.fromPosition.distanceTo(tween.toPosition)*.28)*4*e*(1-e);
    controls.target.lerpVectors(tween.fromTarget, tween.toTarget, e);
    if (following && tween.origin) {
      const travel=followStep.subVectors(walker.position,tween.origin);
      camera.position.addScaledVector(travel,e);
      controls.target.addScaledVector(travel,e);
    }
    if (t >= 1) tween = null;
  } else if (following) {
    camera.position.add(followStep);
    controls.target.add(followStep);
    const desired = walker.position.clone().add(new THREE.Vector3(0, AVATAR_SCALE*3.1, 0));
    const shift = desired.sub(controls.target).multiplyScalar(1 - Math.exp(-delta * 5.5));
    controls.target.add(shift);
    camera.position.add(shift);
  }
  // 鏡頭焦點限制在校園範圍內，避免平移到空無一物的地方。
  const t = controls.target;
  const clampedX = Math.min(52, Math.max(-26, t.x));
  const clampedZ = Math.min(50, Math.max(-26, t.z));
  const clampedY = Math.min(11, Math.max(0, t.y));
  if (clampedX !== t.x || clampedZ !== t.z || clampedY !== t.y) {
    camera.position.x += clampedX - t.x;
    camera.position.z += clampedZ - t.z;
    camera.position.y += clampedY - t.y;
    t.set(clampedX, clampedY, clampedZ);
  }
}

// ---------- 時間、天氣與校園生活 ----------
const scenarioSelect = document.querySelector('#scenario-select');
const weatherSelect = document.querySelector('#weather-select');
const clockBadge = document.querySelector('#scene-clock');
const heroElement = document.querySelector('.voxel-hero');
let scenarioKey = params.get('scene') && SCENARIOS[params.get('scene')] ? params.get('scene') : 'auto';
let weatherKey = params.get('weather') && WEATHER_PRESETS[params.get('weather')] ? params.get('weather') : 'auto';
let liveWeather = null;
let weatherError = '';
let displayedHours = null;
let environmentTimer = 0;
let scheduleTimer = 0;
const weatherNow = { cloud: .12, rain: 0, fog: 0, storm: false };
const baseWindowEmissive = new THREE.Color('#163745');
const warmWindow = new THREE.Color('#ffcb73');
const dryAsphalt = new THREE.Color('#59616d');
const wetAsphalt = new THREE.Color('#3b424d');
const greyFog = new THREE.Color('#9aa3ad');

if (scenarioSelect) {
  Object.entries(SCENARIOS).forEach(([key, value]) => scenarioSelect.add(new Option(value.label, key)));
  scenarioSelect.value = scenarioKey;
  scenarioSelect.addEventListener('change', () => {
    scenarioKey = scenarioSelect.value;
    scheduleTimer = 0;
    status.textContent = scenarioKey === 'auto' ? '情境改回依現在的台北時間。' : `情境切換為「${SCENARIOS[scenarioKey].label}」。`;
  });
}
if (weatherSelect) {
  Object.entries(WEATHER_PRESETS).forEach(([key, value]) => weatherSelect.add(new Option(value.label, key)));
  weatherSelect.value = weatherKey;
  weatherSelect.addEventListener('change', () => {
    weatherKey = weatherSelect.value;
    scheduleTimer = 0;
    status.textContent = weatherKey === 'auto' ? '天氣改回元智大學即時天氣。' : `天氣切換為「${WEATHER_PRESETS[weatherKey].label}」。`;
  });
}

// 背景音樂：預設關閉；「依時段」會跟著目前情境的時間換曲（淡入淡出）。
const musicSelect = document.querySelector('#music-select');
const music = createCampusMusic({
  onChange(event) {
    scheduleTimer = 0;
    if (event.type === 'track') {
      status.textContent = `正在播放「${event.track.title}」（${event.track.note}${event.mode === 'auto' ? '，依時段自動選曲' : ''}）。`;
    } else if (event.type === 'blocked') {
      status.textContent = `瀏覽器需要先點一下畫面，才能播放「${event.track.title}」。`;
    } else if (event.type === 'error') {
      status.textContent = `「${event.track.title}」暫時無法載入，請稍後再試。`;
    }
  },
});
if (musicSelect) {
  musicSelect.add(new Option('關閉', 'off'));
  musicSelect.add(new Option('依時段自動', 'auto'));
  MUSIC_TRACKS.forEach((track) => musicSelect.add(new Option(`${track.title}・${track.note}`, track.id)));
  musicSelect.value = 'off';
  musicSelect.addEventListener('change', () => {
    music.setMode(musicSelect.value);
    if (musicSelect.value === 'off') status.textContent = '背景音樂已關閉。';
  });
}

async function refreshWeather() {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  try {
    liveWeather = await fetchCampusWeather(controller.signal);
    weatherError = '';
  } catch {
    weatherError = '即時天氣暫時無法取得，先以晴天顯示';
    window.setTimeout(refreshWeather, liveWeather ? 5 * 60 * 1000 : 45 * 1000);
  } finally {
    window.clearTimeout(timer);
    scheduleTimer = 0;
  }
}
refreshWeather();
window.setInterval(refreshWeather, 20 * 60 * 1000);

function currentMoment() {
  if (scenarioKey === 'auto') {
    const now = taipeiClock();
    return { hours: now.hours, kind: dayKind(now), clock: now };
  }
  const preset = SCENARIOS[scenarioKey];
  return { hours: preset.hours, kind: preset.kind, clock: null, vacation: preset.vacation };
}

function targetWeather() {
  if (weatherKey !== 'auto') return WEATHER_PRESETS[weatherKey];
  return liveWeather ?? WEATHER_PRESETS.clear;
}

function formatTime(hours) {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function refreshSchedule() {
  const moment = currentMoment();
  const plan = campusSchedule(moment.hours, moment.kind);
  music.setHours(moment.hours);
  crowd.setTargets(plan.students, plan.joggersTrail);
  families.setTarget(plan.families);
  campus.setTraffic(plan.loopCars, plan.boulevardCars);
  campus.setTrackJoggers(plan.joggersTrack);
  const weather = targetWeather();
  let weatherText;
  if (weatherKey === 'auto') {
    weatherText = liveWeather ? `${Math.round(liveWeather.temperature)}°C ${liveWeather.label}（即時）` : (weatherError || '讀取天氣中');
  } else {
    weatherText = `${weather.label}（手動）`;
  }
  const dayText = moment.clock ? describeDay(moment.kind, moment.clock) : (moment.vacation ?? (moment.kind === 'workday' ? '平日' : '週末'));
  const musicText = music.track ? `・♪ ${music.track.title}` : '';
  if (clockBadge) clockBadge.textContent = `${dayText} ${formatTime(moment.hours)}・${plan.label}・${weatherText}${musicText}`;
  return moment;
}

function updateEnvironment(delta) {
  scheduleTimer -= delta;
  if (scheduleTimer <= 0) {
    scheduleTimer = 20;
    const moment = refreshSchedule();
    if (displayedHours === null) displayedHours = moment.hours;
    updateEnvironment.targetHours = moment.hours;
  }
  // 時間轉換以「順時鐘」最短路徑平滑過渡
  const targetHours = updateEnvironment.targetHours ?? 12;
  let diff = targetHours - displayedHours;
  if (diff > 12) diff -= 24;
  if (diff < -12) diff += 24;
  displayedHours = (displayedHours + diff * Math.min(1, delta * 1.6) + 24) % 24;
  const weather = targetWeather();
  ['cloud', 'rain', 'fog'].forEach((key) => { weatherNow[key] += ((weather[key] ?? 0) - weatherNow[key]) * Math.min(1, delta * 1.2); });
  weatherNow.storm = Boolean(weather.storm);

  environmentTimer -= delta;
  if (environmentTimer > 0 && Math.abs(diff) < .01) return;
  environmentTimer = .12;
  const light = lightingAt(THREE, displayedHours);
  atmosphere.tuneLight(light,displayedHours,weatherNow);
  const overcast = Math.max(weatherNow.cloud - .3, 0) / .7;
  const gloom = Math.min(1, overcast * .55 + weatherNow.rain * .35 + weatherNow.fog * .3);
  hemi.color.copy(light.hemiSky);
  hemi.groundColor.copy(light.hemiGround);
  hemi.intensity = light.hemi * (1 - gloom * .25) + sky.flash * 3;
  sun.color.copy(light.sunColor);
  sun.intensity = light.sun * (1 - gloom * .75);
  sun.position.copy(controls.target).addScaledVector(light.sunDirection, 40);
  sun.target.position.copy(controls.target);
  rim.intensity = light.isNight ? 4 : 18 * (1 - gloom);
  const fogColor = light.fog.clone().lerp(greyFog, Math.min(.7, weatherNow.fog * .6 + weatherNow.rain * .35) * (light.isNight ? .3 : 1));
  scene.fog.color.copy(fogColor);
  // 霧的距離跟著鏡頭遠近調整：拉遠看全校時不會被霧蓋住；起霧或下雨時再往前收。
  const cameraDistance = camera.position.distanceTo(controls.target);
  const nearBase = cameraDistance * .8 + 20;
  const farBase = cameraDistance * 1.25 + 95;
  scene.fog.near = Math.max(4, nearBase - weatherNow.fog * (nearBase - 6) - weatherNow.rain * 10);
  scene.fog.far = Math.max(scene.fog.near + 20, farBase - weatherNow.fog * (farBase - cameraDistance - 30) - weatherNow.rain * 30);
  const top = light.top.clone().lerp(greyFog, gloom * .45 * (light.isNight ? .2 : 1));
  const mid = light.mid.clone().lerp(greyFog, gloom * .55 * (light.isNight ? .2 : 1));
  const bottom = light.bottom.clone().lerp(greyFog, gloom * .6 * (light.isNight ? .2 : 1));
  sky.setLighting(top,mid,bottom,light);
  campus.v9.setNight(displayedHours,scenarioKey==='auto'?dayKind(taipeiClock()):(SCENARIOS[scenarioKey]?.kind||'workday'));
  heroElement?.style.setProperty('--sky-top', `#${top.getHexString()}`);
  heroElement?.style.setProperty('--sky-mid', `#${mid.getHexString()}`);
  heroElement?.style.setProperty('--sky-bottom', `#${bottom.getHexString()}`);
  const glow = Math.max(light.windows, gloom * .35);
  [palette.window, campus.materials.glass].forEach((material) => {
    material.emissive.copy(baseWindowEmissive).lerp(warmWindow, glow);
    material.emissiveIntensity = .3 + glow * .9;
  });
  palette.lamp.emissiveIntensity = .55 + Math.max(light.lamps, gloom * .5) * 2.2;
  campus.materials.asphalt.color.copy(dryAsphalt).lerp(wetAsphalt, weatherNow.rain);
  heroElement?.setAttribute('data-daylight', light.isNight ? 'night' : displayedHours < 9 ? 'morning' : displayedHours < 16.5 ? 'day' : 'evening');
}
updateEnvironment.targetHours = null;

// 首幀依裝置決定像素密度與陰影，縮放和跟拍不變更渲染設定。
const gl=renderer.getContext(),engineName=gl.getExtension('WEBGL_debug_renderer_info');
const softwareGraphics=!!engineName && /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(engineName.UNMASKED_RENDERER_WEBGL)));
const QUALITY_LEVELS = [
  { pixelRatio: Math.min(window.devicePixelRatio * 1.25, 2.5), shadows: true },
  { pixelRatio: Math.min(window.devicePixelRatio, 1.5), shadows: true },
  { pixelRatio: 1, shadows: false },
  { pixelRatio: .75, shadows: false },
];
const quality = { level: 0, warmupUntil: performance.now() + 1500, startedAt: 0, frames: 0, done: /^[0-3]$/.test(params.get('quality')) };
function applyQuality(level) {
  quality.level = level;
  const setting = QUALITY_LEVELS[level];
  renderer.setPixelRatio(setting.pixelRatio);
  renderer.shadowMap.enabled = setting.shadows;
  sun.castShadow = setting.shadows;
  resize();
}
applyQuality(/^[0-3]$/.test(params.get('quality')) ? +params.get('quality') : softwareGraphics&&innerWidth*innerHeight>900000?3:innerWidth<870||softwareGraphics?2:1);

function monitorPerformance() {
  if (quality.done || document.visibilityState !== 'visible') return;
  const now = performance.now();
  if (now < quality.warmupUntil) return;
  if (!quality.startedAt) quality.startedAt = now;
  quality.frames += 1;
  const duration = now - quality.startedAt;
  if (duration < 2500) return;
  const fps = quality.frames * 1000 / duration;
  quality.done = true;
  postHeroMessage('performance', { fps, low: fps < 15, level: quality.level });
}

// 與下一幀一起調整，避免改變畫布尺寸後，瀏覽器先顯示空白的一幀。
function resize() {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width||!height)return;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

const natureGrass=attachNaturalGrass({scene,campus,camera,controls,sun,reducedMotion,softwareGraphics,paintMaterials});
const atmosphere=attachAtmosphere({campus,sky,camera,controls,softwareGraphics,painted:true});
const drift=attachDrift({scene,campus,camera,controls,pointInPolygon,reducedMotion,softwareGraphics,paintMaterials});
const presentation=attachPresentation({campus,renderer,camera,controls,reducedMotion});
const renderCampus=staticPass(renderer,scene,camera,campus,controls,atmosphere);
campus.v9.renderPainting=renderCampus;
let readyPosted = false, resizePending = false;
function animate() {
  requestAnimationFrame(animate);
  if(resizePending){resizePending=false;resize()}
  const frameDelta = clock.getDelta();
  const delta = Math.min(frameDelta, .1);
  elapsed += delta;
  if (pressedMoveKeys.size) moveWithKeyboard(delta);
  else if (moving) moveWalker(delta);
  else if (!characterDragActive && !userPaused) {
    manualIdle += delta;
    if (manualIdle > 7) {
      setAutomaticMotion(true);
      walkTarget = null;
      status.textContent = '角色繼續沿步道散步。';
    }
  }
  if (pressedMoveKeys.size || characterDragActive) manualIdle = 0;
  // 卡住偵測：自動散步一段時間沒有前進，就改走較遠的路線；再卡住就回到最近的可走路點
  const stuck = nav.watch(walker.position, delta, moving && runDelay <= 0 && !avatar.action && !characterDragActive && !pressedMoveKeys.size);
  if (stuck) {
    if (stuck.type === 'rescue'&&!collisionSystem.blockedDynamicAt(stuck.to.x,stuck.to.z,body.size.radius)) {
      walker.position.set(stuck.to.x, campus.groundHeightAt(stuck.to.x, stuck.to.z), stuck.to.z);
      avatar.play(avatar.actions?.hop ? 'hop' : 'look');
      status.textContent = '剛剛走進死角了：回到步道上重新出發。';
    }
    walkTarget = stuck.to;
    walkPrevious = null;
  }
  walker.position.y = campus.groundHeightAt(walker.position.x, walker.position.z);

  const moved = Math.hypot(walker.position.x - lastWalkerPosition.x, walker.position.z - lastWalkerPosition.z);
  lastWalkerPosition.copy(walker.position);
  const speed = delta > 0 ? moved / delta : 0;
  const walking = !characterDragActive && speed > .05;
  if (characterDragActive) avatar.setMode('drag');
  else if (walking) {
    avatar.setMode('walk', speed);
    avatar.locomote(moved, AVATAR_SCALE);
  } else avatar.setMode('idle');
  scheduleAvatarActions(delta, walking);
  avatar.update(delta);
  body.fit(avatar,walker,characterDragActive||!!avatar.action||speed>2.2,delta);

  const ambientDelta = ambientMotion ? delta : 0;
  updateSignFlash(delta);
  campus.update(ambientDelta);
  crowd.update(ambientDelta, elapsed);
  families.update(ambientDelta);
  updateEnvironment(delta);
  sky.update(ambientDelta, weatherNow, controls.target, 0);
  oilSky.update(weatherNow,displayedHours,sky.flash);
  syncFollowStep(delta);
  updateCamera(delta);
  const beforeX=controls.target.x,beforeZ=controls.target.z;
  advanceOrbit(frameDelta);
  if(!explorer.current&&!explorer.walking&&!tween)campus.limitPan(camera,controls.target,beforeX,beforeZ);
  explorer.update(delta);
  const paintingOnly = document.documentElement.classList.contains('on-easel');
  for(const s of signs)s.object.visible=!paintingOnly;
  if(paintingOnly)campus.tags.visible=false;
  natureGrass.update({quality:quality.level,delta:ambientDelta,weather:weatherNow,walker:walker.position,walking:walking||characterDragActive,hours:displayedHours});
  atmosphere.update({hours:displayedHours,weather:weatherNow,quality:quality.level,fogColor:scene.fog.color});
  drift.update({quality:quality.level,delta:ambientDelta,weather:weatherNow,hours:displayedHours});
  presentation.update({quality:quality.level,view:explorer.current});
  renderCampus();
  monitorPerformance();
  if (!readyPosted) {
    readyPosted = true;
    quality.warmupUntil=performance.now()+1500;
    postHeroMessage('ready');
  }
}

resetButton.addEventListener('click', () => {
  setFollowing(false);
  flyTo(VIEWS.center.position, VIEWS.center.target, 1.0);
  status.textContent = '視角已重設，可再次拖曳探索校園。';
});

motionButton.addEventListener('click', () => {
  userPaused = moving;
  setAutomaticMotion(!moving);
  ambientMotion = moving;
  manualIdle = 0;
  if (moving) walkTarget = null;
  status.textContent = moving ? `角色再次出發，前往 ${currentTarget()}` : '角色、人潮與車流都已暫停；場景仍可自由拖曳。';
});

canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || !campus.dynamic.visible) return;
  updatePointer(event);
  const linkedSign = linkedSignAtPointer();
  if (linkedSign) {
    status.textContent = `前往 ${linkedSign.text} 相關作品。`;
    const destination = new URL(linkedSign.href, window.location.href).href;
    if (window.top !== window) window.top.location.assign(destination);
    else window.location.assign(destination);
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  if (!raycaster.intersectObject(walker, true).length && !nearAvatar(pointer,walker,camera,canvas)) return;
  dragStart = { x: event.clientX, y: event.clientY, time: performance.now(), moved: false };
  characterDragActive = true;
  controls.enabled = false;
  runDelay = 0;
  setAutomaticMotion(false);
  canvas.setPointerCapture(event.pointerId);
  status.textContent = '拖曳角色到校園內的任何位置。';
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);

canvas.addEventListener('pointermove', (event) => {
  updatePointer(event);
  if (!characterDragActive) {
    canvas.style.cursor = linkedSignAtPointer() ? 'pointer' : 'grab';
    return;
  }
  if (dragStart && Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) > 6) dragStart.moved = true;
  if (dragStart?.moved && intersectGround(raycaster.ray, dragPoint)) {
    const next = new THREE.Vector3(dragPoint.x, dragPoint.y, dragPoint.z);
    moveCharacterManually(next, '拖曳移動');
  }
  event.preventDefault();
}, true);

function finishCharacterDrag(event) {
  if (!characterDragActive) return;
  characterDragActive = false;
  controls.enabled = true;
  manualIdle = 0;
  walkTarget = null;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  if (dragStart && !dragStart.moved && performance.now() - dragStart.time < 450) {
    faceTowards(camera.position.x, camera.position.z);
    if (!playAvatarAction('cheer')) status.textContent = '角色在這裡；可拖曳移動，或用方向鍵走動。';
  } else {
    status.textContent = '角色已就位；7 秒後會自己繼續散步。';
    idleActionTimer = 2.5;
  }
  dragStart = null;
}

canvas.addEventListener('pointerup', finishCharacterDrag, true);
canvas.addEventListener('pointercancel', finishCharacterDrag, true);

window.addEventListener('keydown', (event) => {
  if (event.target.matches('input,textarea,select'))return;
  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) return;
  if (event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement) return;
  if(explorer.current||explorer.walking)resetButton.click();
  pressedMoveKeys.add(event.code);
  runDelay = 0;
  setAutomaticMotion(false);
  event.preventDefault();
});

window.addEventListener('keyup', (event) => {
  pressedMoveKeys.delete(event.code);
});

window.addEventListener('resize', () => { resizePending=true; });

function postHeroMessage(type, detail = {}) {
  if (window.top === window) return;
  window.parent.postMessage({ source: 'sonic-voxel-campus', type, ...detail }, '*');
}

canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  postHeroMessage('failure', { reason: '3D 繪圖環境中斷' });
}, false);
await campus.ready;
explorer = createExplorer({camera,controls,renderer,canvas,scene,campus,status,viewSelect,flyTo,params,
  stop(){tween=null;setFollowing(false);}});
if (params.has('debug')) window.__SONIC_CAMPUS__ = { presentation, drift, atmosphere, natureGrass, trafficSnapshot:liveActors.snapshot, signs, signDisplay, explorer, THREE, scene, camera, controls, walker, renderer, crowd, families, sky, flyTo, VIEWS, quality, music, canWalkTo, graph, insideBuilding, nav, campus, collisionSystem, buildingFootprints };
renderViewOptions();
setAutomaticMotion(moving);
resize();
if(params.has("view"))explorer.choose(params.get("view"));
presentation.restorePose(explorer);
presentation.bindVersionLinks(explorer,()=>quality.level);
animate();
