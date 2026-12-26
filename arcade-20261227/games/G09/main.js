/**
 * BULDAK Campus Rush — main.js
 * 組裝六個模組：導航、校園、學生、模擬、鏡頭光影、HUD 與音效。
 */
import * as THREE from 'three';
import { GAME_PHASES, SCENARIOS, ANCHORS, COMIC_SHOUT_LINES } from 'https://537sonic.cc/share/campus-noodle-rush-20261122/contract.js';
import { createCampusNavigation } from 'https://537sonic.cc/share/campus-noodle-rush-20261122/map-mutator-nav.js';
import { createCampusWorld } from 'https://537sonic.cc/share/campus-noodle-rush-20261122/campus-world.js';
import { createStudentSystem } from 'https://537sonic.cc/share/campus-noodle-rush-20261122/student-character.js';
import { createSimulationEngine } from 'https://537sonic.cc/share/campus-noodle-rush-20261122/crowd-physics-ai.js';
import { createCinemaRig } from './cinema-shader-fx.js';
import { createHudAndAudio } from 'https://537sonic.cc/share/campus-noodle-rush-20261122/hud-audio-loop.js';

const routeLabels = {
  pavilion_bridge: '半山亭窄橋',
  covered_walkway: '跨棟風雨走廊',
  breezeway_link: '教學連廊',
  track_outer: '運動場外環道',
};
const $ = (id) => document.getElementById(id);
const canvas = $('game-canvas');
const fxCanvas = $('fx-canvas');
const stageWrap = $('stage-wrap') || canvas.parentElement;
const deckAutoplay = true;
if (deckAutoplay) document.documentElement.classList.add('deck-autoplay');

/* ---------------- Three 基礎 ---------------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(window.__lighter?.4:Math.min(window.devicePixelRatio || 1, 1.5));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc8d4e3);
const camera = new THREE.PerspectiveCamera(66, 16 / 9, 0.08, 600);
scene.add(camera);

const hud = createHudAndAudio();
const cinema = createCinemaRig(renderer, scene, camera, fxCanvas);
cinema.attachViewmodel(camera);
let world;
let worldKey;

/* ---------------- 遊戲狀態 ---------------- */
const app = {
  scenarioId: 'standard',
  seed: ($('seed-input') && $('seed-input').value.trim()) || '537-BULDAK',
  nav: null, engine: null, students: null, studentSpecs: null,
  comfort: false, started: false, lastReport: null, time: 0,
  keys: new Set(), mouseYaw: 0, mousePitch: 0, dragPoint: null,
  keyboardOnly: false, sensitivity: 1, lockRequest: null, lockMessage: 'drag',
  fpsAcc: 0, fpsFrames: 0, fps: 60, actionFlags: {},
};

function sceneryPreviewCamera(t) {
  const d = ANCHORS.START_DESK;
  const sway = Math.sin(t * 0.25);
  camera.position.set(d.x + 0.15 + sway * 0.25, d.y + 1.2 + Math.sin(t * 0.4) * 0.03, d.z - 0.1);
  camera.lookAt(ANCHORS.PONYTAIL_SEAT.x + sway * 1.2 - 1.0, d.y + 1.0, ANCHORS.PONYTAIL_SEAT.z + 2.0);
  camera.fov = 62; camera.updateProjectionMatrix();
}

function disposeRound() {
  if (app.engine) app.engine.dispose();
  if (app.students) app.students.dispose();
  app.engine = null; app.students = null;
}

function rebuild(scenarioId, seed) {
  clearInput();
  clearLockRequest();
  disposeRound();
  app.scenarioId = scenarioId;
  app.seed = String(seed || '537-BULDAK');
  app.nav = createCampusNavigation(app.seed, scenarioId);
  const m = app.nav.modifiers;
  const nextWorldKey = JSON.stringify([m.seed, m.scenarioId]);
  if (worldKey !== nextWorldKey) {
    const nextWorld = createCampusWorld(scene, m, null, app.nav);
    world?.dispose();
    world = nextWorld;
    worldKey = nextWorldKey;
  }
  world.setActiveWindow(m.activeWindowIdx, m.initialBuldak);
  cinema.applyLighting(m);
  app.students = createStudentSystem(scene, app.seed);
  app.studentSpecs = app.students.buildRosterSpecs(m.npcCount, app.seed, m);
  app.students.spawnStudents(app.studentSpecs);
  app.engine = createSimulationEngine({
    nav: app.nav,
    worldData: { tableColliders: world.tableColliders, propColliders: world.propColliders },
    npcSpecs: app.studentSpecs,
    onEvent: handleEvent,
  });
  const s = app.engine.state;
  s.modifiers = { ...m, label: m.summaryText };
  s.buldakWindow = `${m.activeWindowIdx + 1} 號`;
  s.buldakRemaining = m.initialBuldak;
  s.timeLimitSec = m.timeLimitSec;
  app.started = false;
  updateControls();
  hud.hideScorecard();
  const t = $('tele-routes');
  if (t) t.textContent = app.nav.midRoutes.join(' / ');
}

/* ---------------- 事件 ---------------- */
function adaptReport(r) {
  const won = r.resultType === 'victory';
  const reasonMap = { sold_out: '麻辣牛肉麵已經賣完', sauce_ruined: '熱湯灑滿走廊', time_up: '上課鐘響前沒有回到座位' };
  return {
    victory: won, rank: won ? r.rank : 'LOSE', reason: reasonMap[r.resultType] || '',
    outboundSec: r.outboundTime || null, totalSec: won ? r.totalTime : null,
    bowlsLeftAtPickup: r.bowlsLeftAtPickup, sauceRetention: r.sauceIntegrity,
    elbowCount: r.elbowCount, blastCount: r.shoutCount, bagPullCount: r.brawlCount, prefectStops: r.whistleCount,
    summary: r.title ? `稱號：${r.title}。${r.summaryModifiers || ''}` : '',
  };
}

function handleEvent(name, detail) {
  hud.playEventSfx(name, detail);
  switch (name) {
    case 'sauce_splash': cinema.spawnActionFX('sauce_splash', detail); break;
    case 'elbow_clear': cinema.spawnActionFX('elbow_clear', detail); break;
    case 'verbal_blast':
      cinema.spawnActionFX('verbal_blast', detail);
      hud.showComicShout((detail && detail.line) || COMIC_SHOUT_LINES[0], false);
      break;
    case 'prefect_whistle':
      cinema.spawnActionFX('whistle', { duration: 3 });
      hud.showComicShout('糾察吹哨：停下來！', true, 1800);
      break;
    case 'false_start': hud.showComicShout('搶跑被抓到', true, 1800); break;
    case 'round_end':
      app.lastReport = detail;
      clearInput();
      clearLockRequest();
      releaseLock();
      updateControls();
      hud.showScorecard(adaptReport(detail));
      if (deckAutoplay && app.engine.state.autoPilot) {
        const finished = app.engine;
        window.setTimeout(() => {
          if (viewerPilot && app.engine === finished && finished.state.phase === GAME_PHASES.ENDED) {
            startScenario(app.scenarioId, app.seed, true);
          }
        }, 3500);
      }
      break;
    default: break;
  }
}

/* ---------------- 開局 ---------------- */
function startScenario(scenarioId = app.scenarioId, seed = app.seed, autoPilot = false) {
  hud.unlockAudio();
  rebuild(scenarioId, seed);
  app.engine.startRound({ autoPilot: !!autoPilot });
  app.started = true;
  $('start-modal')?.classList.add('is-hidden');
  hud.hideScorecard();
  app.engine.state.player.yaw = ANCHORS.START_DESK.yaw;
  app.lockMessage = 'drag';
  if (autoPilot || app.keyboardOnly) releaseLock();
  updateControls();
  return getState();
}

function playScenario({ seed = readSeed(), keyboardOnly = app.keyboardOnly } = {}) {
  app.keyboardOnly = keyboardOnly;
  startScenario(app.scenarioId, seed);
  canvas.focus({ preventScroll: true });
  if (!keyboardOnly) requestLock();
}

/* ---------------- 輸入 ---------------- */
const KEY_ACTIONS = { KeyE: 'E', KeyQ: 'Q', KeyF: 'F', Space: 'jump' };
const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyI', 'KeyJ', 'KeyK', 'KeyL', 'ShiftLeft', 'ShiftRight', ...Object.keys(KEY_ACTIONS),
]);
const LOCK_STATUS = {
  drag: '拖曳模式：按住滑鼠左鍵拖曳轉向。',
  requesting: '正在鎖定滑鼠。也可以拖曳或用鍵盤轉向。',
  failed: '滑鼠未能鎖定。按住滑鼠左鍵拖曳轉向。',
};
const controls = $('look-controls');
const controlStatus = $('look-status');
const lockButton = $('btn-pointer-lock');
const keyboardButton = $('btn-keyboard-only');
const sensitivitySelect = $('mouse-sensitivity');

function hasManualControl() {
  return app.started && app.engine && !app.engine.state.autoPilot && app.engine.state.phase !== GAME_PHASES.ENDED;
}

function hasPointerLock() {
  return document.pointerLockElement === canvas;
}

function updateControls() {
  const active = hasManualControl();
  const locked = hasPointerLock();
  controls.hidden = !active;
  lockButton.hidden = window.origin==="null" || locked || app.keyboardOnly || typeof canvas.requestPointerLock !== 'function';
  lockButton.disabled = !!app.lockRequest;
  keyboardButton.setAttribute('aria-pressed', String(app.keyboardOnly));
  keyboardButton.textContent = app.keyboardOnly ? '純鍵盤：開' : '純鍵盤：關';
  sensitivitySelect.disabled = app.keyboardOnly;
  controlStatus.textContent = app.keyboardOnly ? '純鍵盤模式：↑↓ 前進後退，←→ 轉向。'
    : locked ? '滑鼠已鎖定。按 Esc 釋放游標。' : LOCK_STATUS[app.lockMessage];
}

function clearInput() {
  app.keys.clear();
  app.mouseYaw = 0;
  app.mousePitch = 0;
  app.dragPoint = null;
}

function clearLockRequest() {
  if (!app.lockRequest) return;
  window.clearTimeout(app.lockRequest.timer);
  app.lockRequest = null;
}

function releaseLock() {
  if (hasPointerLock()) document.exitPointerLock();
}

function handleLockFailure(request) {
  if (app.lockRequest !== request) return;
  clearLockRequest();
  app.lockMessage = 'failed';
  updateControls();
}

function requestLock() {
  if (!hasManualControl() || app.keyboardOnly || hasPointerLock() || app.lockRequest) return;
  if (typeof canvas.requestPointerLock !== 'function') {
    app.lockMessage = 'failed';
    updateControls();
    return;
  }
  const request = { timer: window.setTimeout(() => handleLockFailure(request), 1500) };
  app.lockRequest = request;
  app.lockMessage = 'requesting';
  updateControls();
  try {
    canvas.requestPointerLock()?.catch(() => handleLockFailure(request));
  } catch {
    handleLockFailure(request);
  }
}

document.addEventListener('pointerlockchange', () => {
  clearInput();
  clearLockRequest();
  app.lockMessage = 'drag';
  if (!hasManualControl() || app.keyboardOnly) releaseLock();
  updateControls();
});
document.addEventListener('pointerlockerror', () => {
  if (app.lockRequest) handleLockFailure(app.lockRequest);
});

lockButton.addEventListener('click', () => {
  canvas.focus({ preventScroll: true });
  requestLock();
});
keyboardButton.addEventListener('click', () => {
  clearInput();
  clearLockRequest();
  app.keyboardOnly = !app.keyboardOnly;
  app.lockMessage = 'drag';
  if (app.keyboardOnly) releaseLock();
  updateControls();
  canvas.focus({ preventScroll: true });
});
sensitivitySelect.addEventListener('change', () => {
  app.sensitivity = Number(sensitivitySelect.value) / 100;
});

window.addEventListener('keydown', (e) => {
  if (!hasManualControl() || !GAME_KEYS.has(e.code) || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  if (e.target?.closest?.('input, select, textarea, [contenteditable]:not([contenteditable="false"])')) return;
  if (e.code === 'Space' && e.target?.closest?.('button, a, summary')) return;
  e.preventDefault();
  app.keys.add(e.code);
  const act = KEY_ACTIONS[e.code];
  if (act && !e.repeat) app.engine.triggerAction(act);
});
window.addEventListener('keyup', (e) => app.keys.delete(e.code));
window.addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearInput(); });
document.addEventListener('focusin', (e) => { if (e.target !== canvas) clearInput(); });

function applyMouseMotion(x, y) {
  app.mouseYaw -= x * 0.0022 * app.sensitivity;
  app.mousePitch -= y * 0.002 * app.sensitivity;
}

document.addEventListener('mousemove', (e) => {
  if (!hasManualControl() || app.keyboardOnly) return;
  if (hasPointerLock()) {
    applyMouseMotion(e.movementX || 0, e.movementY || 0);
  } else if (app.dragPoint && (e.buttons & 1)) {
    applyMouseMotion(e.clientX - app.dragPoint.x, e.clientY - app.dragPoint.y);
    app.dragPoint = { x: e.clientX, y: e.clientY };
  } else {
    app.dragPoint = null;
  }
});
canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || !hasManualControl()) return;
  canvas.focus({ preventScroll: true });
  if (!app.keyboardOnly && !hasPointerLock()) app.dragPoint = { x: e.clientX, y: e.clientY };
});
window.addEventListener('mouseup', (e) => { if (e.button === 0) app.dragPoint = null; });

function buildInput(dt) {
  if (!hasManualControl()) return undefined;
  const k = app.keys;
  const arrowTurn = app.keyboardOnly;
  const turnLeft = k.has('KeyJ') || (arrowTurn && k.has('ArrowLeft'));
  const turnRight = k.has('KeyL') || (arrowTurn && k.has('ArrowRight'));
  const inp = {
    forward: k.has('KeyW') || k.has('ArrowUp'),
    backward: k.has('KeyS') || k.has('ArrowDown'),
    left: k.has('KeyA') || (!arrowTurn && k.has('ArrowLeft')),
    right: k.has('KeyD') || (!arrowTurn && k.has('ArrowRight')),
    sprint: k.has('ShiftLeft') || k.has('ShiftRight'),
    yawDelta: app.mouseYaw + (Number(turnLeft) - Number(turnRight)) * 1.95 * dt,
    pitchDelta: app.mousePitch + (Number(k.has('KeyI')) - Number(k.has('KeyK'))) * 0.95 * dt,
  };
  app.mouseYaw = 0;
  app.mousePitch = 0;
  return inp;
}

/* ---------------- 主迴圈 ---------------- */
function resize() {
  const r = (stageWrap.getBoundingClientRect && stageWrap.getBoundingClientRect()) || { width: innerWidth, height: innerHeight };
  const w = Math.max(320, Math.floor(r.width || innerWidth));
  const h = Math.max(200, Math.floor(r.height || innerHeight));
  renderer.setSize(w, h, false);
  canvas.style.width = '100%'; canvas.style.height = '100%';
  cinema.resize(w, h);
}
window.addEventListener('resize', resize);
document.addEventListener('fullscreenchange', () => setTimeout(resize, 50));

function stepSim(dt, input) {
  if (!app.engine) return;
  app.engine.step(dt, input);
}

function renderFrame(dt) {
  app.time += dt;
  const eng = app.engine;
  const s = eng.state;
  const menuLike = !app.started || s.phase === GAME_PHASES.MENU;
  if (menuLike) sceneryPreviewCamera(app.time);
  else cinema.updateCameraAndHands(s, dt, app.comfort);
  app.students.syncStudents(eng.npcStates, menuLike ? ANCHORS.START_DESK : s.player, app.time, dt, s.phase, camera);
  world.update(app.time, dt);
  if (s.phase === GAME_PHASES.COUNTDOWN || s.phase === GAME_PHASES.OUTBOUND) {
    world.updateClassroomScreen?.(s.countdownLeft);
  }
  hud.updateAudioLoop(s, dt);
  hud.updateHUD(s, {
    zoneLabel: s.zoneLabel, surface: s.surface && s.surface.isStairs ? '樓梯' : '',
    transferTargets: app.nav.getTransferTargets(s.player, s.phase),
  }, {
    fps: app.fps, npcCount: eng.npcStates.length, speed: s.player.speed, routes: app.nav.midRoutes.map((id) => routeLabels[id] ?? id).join('／'), stats: s.stats,
  });
  if (typeof cinema.renderFrame === 'function') cinema.renderFrame(scene, camera);
  else renderer.render(scene, camera);
}

let last = performance.now();
function loop(now) {
  const dt = Math.max(0,Math.min(0.1, (now - last) / 1000));
  last = now;
  app.fpsAcc += dt; app.fpsFrames++;
  if (app.fpsAcc >= 0.5) { app.fps = app.fpsFrames / app.fpsAcc; app.fpsAcc = 0; app.fpsFrames = 0; }
  if (app.engine) {
    if (app.started) stepSim(dt, buildInput(dt));
    renderFrame(dt);
  }
  requestAnimationFrame(loop);
}

/* ---------------- 按鈕 ---------------- */
function selectScenario(id) {
  document.querySelectorAll('.scenario-opt').forEach((b) => b.classList.toggle('is-selected', b.dataset.scenario === id));
  app.scenarioId = id;
}
document.querySelectorAll('.scenario-opt').forEach((b) => b.addEventListener('click', () => {
  selectScenario(b.dataset.scenario);
  rebuild(app.scenarioId, readSeed());
}));
function readSeed() { return ($('seed-input')?.value || '').trim() || '537-BULDAK'; }
$('seed-input')?.addEventListener('change', () => { if (!app.started) rebuild(app.scenarioId, readSeed()); });
$('btn-reroll-seed')?.addEventListener('click', () => {
  const seed = 'S' + Math.floor(Math.random() * 1e6).toString(36).toUpperCase();
  if ($('seed-input')) $('seed-input').value = seed;
  if (!app.started) rebuild(app.scenarioId, seed);
});
$('btn-restart')?.addEventListener('click', () => {
  if (app.engine?.state.autoPilot) startScenario(app.scenarioId, readSeed(), true);
  else playScenario();
});
$('btn-autodemo')?.addEventListener('click', () => startScenario(app.scenarioId, readSeed(), true));
$('btn-comfort')?.addEventListener('click', (e) => {
  app.comfort = !app.comfort;
  e.currentTarget.setAttribute('aria-pressed', String(app.comfort));
  e.currentTarget.classList.toggle('is-on', app.comfort);
});
$('btn-audio')?.addEventListener('click', (e) => {
  hud.unlockAudio();
  hud.setMuted(!hud.isMuted());
  e.currentTarget.setAttribute('aria-pressed', String(!hud.isMuted()));
  e.currentTarget.classList.toggle('is-on', !hud.isMuted());
});
$('btn-render-style')?.addEventListener('click', (e) => {
  const isWatercolor = !stageWrap.classList.contains('style-cel');
  const nextStyle = isWatercolor ? 'cel' : 'watercolor';
  stageWrap.classList.toggle('style-cel', nextStyle === 'cel');
  cinema.setRenderStyle?.(nextStyle);
  e.currentTarget.setAttribute('aria-pressed', String(nextStyle === 'watercolor'));
  e.currentTarget.textContent = nextStyle === 'watercolor' ? '畫風：手繪水彩墨線' : '畫風：賽璐璐';
});
$('btn-wayfinder')?.addEventListener('click', (e) => {
  const next = !hud.isWayfinderEnabled?.();
  hud.setWayfinderEnabled?.(next);
  e.currentTarget.setAttribute('aria-pressed', String(next));
  e.currentTarget.classList.toggle('is-on', next);
  e.currentTarget.textContent = next ? '方向導引：開' : '方向導引：關（自由）';
});
$('btn-fullscreen')?.addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else (stageWrap.requestFullscreen?.() || Promise.resolve()).catch(() => {});
});
$('btn-start-play')?.addEventListener('click', () => playScenario({ keyboardOnly: false }));
$('btn-start-keyboard')?.addEventListener('click', () => playScenario({ keyboardOnly: true }));
$('btn-start-demo')?.addEventListener('click', () => startScenario(app.scenarioId, readSeed(), true));
$('btn-play-again')?.addEventListener('click', () => playScenario({ seed: app.seed }));
$('btn-next-seed')?.addEventListener('click', () => {
  const seed = 'S' + Math.floor(Math.random() * 1e6).toString(36).toUpperCase();
  if ($('seed-input')) $('seed-input').value = seed;
  playScenario({ seed });
});

/* ---------------- 測試介面 ---------------- */
function getState() {
  const s = app.engine.state; const p = s.player;
  return {
    phase: s.phase, clockSec: s.clockSec, countdownLeft: s.countdownLeft, buldakRemaining: s.buldakRemaining,
    scenarioId: app.scenarioId, seed: app.seed, autoPilot: s.autoPilot,
    player: { x: p.x, y: p.y, z: p.z, yaw: p.yaw, speed: p.speed, hasBuldak: p.hasBuldak, stamina: p.stamina, sauceIntegrity: p.sauceIntegrity, deckId: p.deckId },
    zone: s.zoneLabel, resultType: s.stats.resultType, fps: app.fps,
    modifiers: s.modifiers && s.modifiers.summaryText,
  };
}

function stepFrames(n = 1, dt = 1 / 60) {
  for (let i = 0; i < n; i++) {
    if (app.started) stepSim(dt, buildInput(dt));
  }
  renderFrame(dt);
  return getState();
}

const ZONE_POINTS = {
  desk: ANCHORS.START_DESK, corridor: { x: -2, y: 22.8, z: 0.3 }, stairwell: ANCHORS.EAST_STAIR_4F, courtyard: ANCHORS.COURTYARD_CENTER,
  pavilion: ANCHORS.PAVILION_CENTER, bridge: ANCHORS.NARROW_BRIDGE_MID, walkway: ANCHORS.WALKWAY_MID, track: ANCHORS.TRACK_OUTER_MID,
  hub: ANCHORS.HUB_PLAZA, shops: ANCHORS.SHOP_BAKERY, slope: ANCHORS.SLOPE_BOTTOM, forecourt: ANCHORS.CAFE_FORECOURT,
  cafe: ANCHORS.CAFE_HALL_CENTER,
};
function jumpToZone(zoneKey) {
  const a = ZONE_POINTS[zoneKey] || ANCHORS[zoneKey];
  if (!a) return null;
  if (!app.started) startScenario(app.scenarioId, app.seed, false);
  const p = app.engine.state.player;
  p.x = a.x; p.z = a.z; p.y = a.y; p.groundY = a.y; p.vx = 0; p.vz = 0;
  p.yaw = a.z > -100 && zoneKey !== 'desk' ? Math.PI : (zoneKey === 'desk' ? ANCHORS.START_DESK.yaw : Math.PI);
  if (app.engine.state.phase === GAME_PHASES.COUNTDOWN) { app.engine.state.countdownLeft = 0; app.engine.step(0.05); }
  renderFrame(1 / 60);
  return getState();
}

function getVerificationReport() {
  const nav = app.nav.verifyConnectivity();
  const s = app.engine.state; const p = s.player;
  const surf = app.nav.layout.sampleSurface(p.x, p.z, p.groundY ?? p.y, 1.6, 2.6);
  const ms = app.students.getMeshStats();
  return {
    connectivity: nav, onDeck: !!surf, phase: s.phase, rescues: app.engine.getReport().autopilotRescues,
    generation: app.nav.layout.spaces.map(({ deck }) => ({ id: deck.id, label: deck.zoneId,
      x: (deck.x0 + deck.x1) / 2, z: (deck.z0 + deck.z1) / 2, width: deck.axis === 'x' ? deck.z1 - deck.z0 : deck.x1 - deck.x0,
      y: (deck.y0 + deck.y1) / 2 })),
    meshStats: ms, drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
    fps: app.fps, state: getState(),
  };
}

window.__BULDAK_API__ = { getState, startScenario, stepFrames, jumpToZone, getVerificationReport };

/* ---------------- 啟動 ---------------- */
resize();
if (deckAutoplay){startScenario(app.scenarioId,app.seed,true);if(window.__lighter){for(let step=0;step<54;++step)stepSim(.1);}}
else rebuild(app.scenarioId, app.seed);
requestAnimationFrame(loop);

let viewerPilot = true;
window.arcadeStats=()=>({auto:viewerPilot,x:app.engine.state.player.x,z:app.engine.state.player.z,phase:app.engine.state.phase,countdown:app.engine.state.countdownLeft,t:app.engine.state.clockSec});
window.arcadeTake=()=>{viewerPilot=false;clearInput();app.engine.setAutoPilot(false);document.documentElement.classList.remove("deck-autoplay");updateControls();resize();return true};
window.arcadeReturn=()=>{viewerPilot=true;clearInput();if(app.engine.state.phase===GAME_PHASES.ENDED)startScenario(app.scenarioId,app.seed,true);else app.engine.setAutoPilot(true);document.documentElement.classList.add("deck-autoplay");updateControls();resize();return true};

const viewerDrag=new Map();
canvas.addEventListener("pointerdown",event=>{
 if(event.pointerType==="mouse"||!hasManualControl())return;
 event.preventDefault();canvas.setPointerCapture(event.pointerId);
 viewerDrag.set(event.pointerId,[event.clientX,event.clientY]);
});
canvas.addEventListener("pointermove",event=>{
 const last=viewerDrag.get(event.pointerId);if(!last||!hasManualControl())return;
 applyMouseMotion(2*(event.clientX-last[0]),2*(event.clientY-last[1]));
 viewerDrag.set(event.pointerId,[event.clientX,event.clientY]);
});
canvas.addEventListener("lostpointercapture",event=>viewerDrag.delete(event.pointerId));
canvas.style.touchAction="none";
const panel=document.createElement('div');panel.className='play-touch';document.body.append(panel);
for(const [text,key] of [['↺','KeyJ'],['↑','KeyW'],['↻','KeyL'],['跑','ShiftLeft'],['↓','KeyS'],['跳','Space'],['喊','KeyQ'],['肘','KeyE'],['拉','KeyF']]){
 const b=document.createElement('button');b.textContent=text;panel.append(b);
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);window.dispatchEvent(new KeyboardEvent('keydown',{code:key,bubbles:true}))};
 b.onlostpointercapture=()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:key,bubbles:true}));
}
requestAnimationFrame(()=>window.arcadeReady());
