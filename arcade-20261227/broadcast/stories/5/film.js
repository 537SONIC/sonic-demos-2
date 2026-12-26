// 走路閒聊談個案｜步行影片引擎（由 works/walking-alone 的步行遊戲改寫：旁白時間軸驅動、迎面物件、紀錄片圖卡）
import * as THREE from 'https://537sonic.cc/works/casewalk-sarvam/lib/three.module.min.js';
import { MODELS, C, buildVox, roundHead, person } from 'https://537sonic.cc/works/casewalk-sarvam/data/models.js';
import { setActorMaterials, disposeActor, personActor, animalActor, vehicleActor, makeFlock, makePlane, makeUFO, ANIMAL_KINDS, X } from 'https://537sonic.cc/works/casewalk-sarvam/data/actors.js';
const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (dt, k) => 1 - Math.exp(-dt * k);
/* ───────────── 四季設定 ───────────── */
const SEASONS = [                    // iPub 集以地點取代四季：0 募資街、1 岔路口、2 董事會大樓、3 平台廣場
  { name: '募資街', paper: '#fcf6f3', ground: '#ece2e4', road: '#a4aed0', leafA: '#ef9f86', leafB: '#f5c9b3', grass: '#97acd6', trunk: '#4a5fa0', far: '#efe6ee', sun: '#f9d0b6', part: '#f0a184', bloom: '#ec8a6e', pine: '#3f6fb0', leaf: 1.0 },
  { name: '岔路口', paper: '#f7fbfb', ground: '#d3e6ee', road: '#8eaad6', leafA: '#2f6fb8', leafB: '#3f93b0', grass: '#4a8fc0', trunk: '#35508f', far: '#d9ebf3', sun: '#fde9b8', part: '#7fc4d8', bloom: '#f0b43a', pine: '#2f66a6', leaf: 1.1 },
  { name: '董事會大樓', paper: '#fbf2e9', ground: '#efdac6', road: '#a39fc2', leafA: '#e6702c', leafB: '#f1a249', grass: '#bf9877', trunk: '#4a4a80', far: '#f2dacb', sun: '#f5ac78', part: '#e6702c', bloom: '#d6522a', pine: '#3d5f96', leaf: 1.0 },
  { name: '平台廣場', paper: '#eceef6', ground: '#d2d7e9', road: '#7a88ba', leafA: '#5468ad', leafB: '#7a8bc2', grass: '#7b8bbe', trunk: '#2e3f78', far: '#dde1f0', sun: '#f2e2a2', part: '#f2e2a2', bloom: '#efc84a', pine: '#2c4c8c', leaf: 1.0 },
  { name: '董事會大樓', paper: '#e3e6f1', ground: '#c9cfe5', road: '#67749f', leafA: '#43559a', leafB: '#6576b2', grass: '#6c7cb2', trunk: '#25366c', far: '#d5daed', sun: '#e8ebf7', part: '#c8d1ee', bloom: '#e6c049', pine: '#24427e', leaf: 1.0 },
  { name: '董事會大樓', paper: '#f8f8f4', ground: '#e3e9e6', road: '#9fb0d4', leafA: '#7fb7a2', leafB: '#f3d1a8', grass: '#8fb4c8', trunk: '#3f5c98', far: '#e8eef0', sun: '#fbe2b4', part: '#f0b98a', bloom: '#e9a35f', pine: '#3a72a8', leaf: 1.05 },
];
const SEASON_LEN = 200;            // 每季公尺數
const SEASON_BLEND = 40;           // 季節交界的漸變公尺數
const KEYS = ['paper', 'ground', 'road', 'leafA', 'leafB', 'grass', 'trunk', 'far', 'sun', 'part', 'bloom', 'pine'];
SEASONS.forEach((s) => KEYS.forEach((k) => { s[k] = new THREE.Color(s[k]); }));
const cur = { leaf: 1 }; KEYS.forEach((k) => { cur[k] = new THREE.Color(); });
let seasonIdx = 0;
function updateSeason(dist) {
  const pos = dist / SEASON_LEN;
  const i = Math.floor(pos) % SEASONS.length, j = (i + 1) % SEASONS.length;
  const t = smooth(SEASON_LEN - SEASON_BLEND, SEASON_LEN, (pos - Math.floor(pos)) * SEASON_LEN);
  KEYS.forEach((k) => cur[k].copy(SEASONS[i][k]).lerp(SEASONS[j][k], t));
  cur.leaf = lerp(SEASONS[i].leaf, SEASONS[j].leaf, t);
  seasonIdx = t > 0.5 ? j : i;
}
const seasonAt = (d) => Math.floor(d / SEASON_LEN + SEASON_BLEND / SEASON_LEN / 2) % SEASONS.length;
function setSeasonIdx(i) { KEYS.forEach((k) => cur[k].copy(SEASONS[i][k])); cur.leaf = SEASONS[i].leaf; seasonIdx = i; }
/* ───────────── 渲染器：3D 世界 → 格狀光點 ───────────── */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.autoClear = false;
const world = new THREE.Scene();          // 所有方塊模型，會被轉成格狀光點
const layer = new THREE.Scene();          // 飄落物與對話光點，直接以圓點畫在上層
const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
const camPos = new THREE.Vector3(0, 2.35, 5.6), camLook = new THREE.Vector3(0, 1.25, -14);
let BASE_FOV = 52;                        // 追隨鏡頭的視野；其他視角用長焦距，畫面接近 v10 的等角投影
world.fog = new THREE.Fog(0xffffff, 26, 150);
layer.fog = new THREE.Fog(0xffffff, 60, 170);
world.add(new THREE.HemisphereLight(0xffffff, 0xd0d9f2, 2.7));
const sunLight = new THREE.DirectionalLight(0xffffff, 1.2); sunLight.position.set(-6, 10, 7); world.add(sunLight);

/* ───────────── 道路的起伏與彎道 ─────────────
   世界其實沿著直線捲動；在頂點著色器裡依「距離主角多遠」把所有東西往左右、上下推移，
   讓路看起來會轉彎、有上下坡。主角腳下永遠在原點、面向正前方。 */
const ROAD_LOOP = 1200;                                   // 起伏與彎道每 1200 公尺循環一次
const bendU = { uDist: { value: 0 }, uBend: { value: 1 } };
const ROAD_GLSL = `
  uniform float uDist; uniform float uBend;
  const float RW = 0.005235988;
  float rX(float s){ return 14.*sin(s*RW*3.) + 6.*sin(s*RW*5.+1.3) + 3.*sin(s*RW*11.+.4); }
  float rDX(float s){ return RW*(42.*cos(s*RW*3.) + 30.*cos(s*RW*5.+1.3) + 33.*cos(s*RW*11.+.4)); }
  float rY(float s){ return 2.4*sin(s*RW*4.+.7) + 1.1*sin(s*RW*9.) + .5*sin(s*RW*17.+2.); }
`;
function bend(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uDist = bendU.uDist; sh.uniforms.uBend = bendU.uBend;
    sh.vertexShader = ROAD_GLSL + sh.vertexShader.replace('#include <project_vertex>', `
      vec4 wp = modelMatrix * vec4(transformed, 1.0);
      float ahead = -wp.z, rs = uDist + ahead;
      wp.x += uBend * (rX(rs) - rX(uDist) - rDX(uDist) * ahead);
      wp.y += uBend * (rY(rs) - rY(uDist));
      vec4 mvPosition = viewMatrix * wp;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  return mat;
}

let rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true });
const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { tScene: { value: null }, res: { value: new THREE.Vector2() }, cell: { value: 6 }, paper: { value: new THREE.Color() }, mood: { value: 0 } },
  vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `
    uniform sampler2D tScene; uniform vec2 res; uniform float cell; uniform vec3 paper; uniform float mood;
    const vec3 W=vec3(.299,.587,.114);
    void main(){
      vec2 px=gl_FragCoord.xy; vec2 ctr=(floor(px/cell)+.5)*cell;
      vec3 c=texture2D(tScene,ctr/res).rgb;
      float lp=dot(paper,W), l=dot(c,W);
      float sat=max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b);
      float dark=clamp((lp-l)/lp*1.5+sat*.4,0.,1.);
      float sad=clamp(-mood,0.,1.), up=clamp(mood,0.,1.);
      vec2 q=ctr/res-.5; float vig=smoothstep(.25,.75,length(q*vec2(1.,1.25)));
      dark=clamp(dark+sad*.34*vig-up*.05,0.,1.);
      float r=sqrt(dark)*.47*cell;
      float m=smoothstep(r+.75,r-.75,length(px-ctr))*step(.015,dark);
      float mx=max(max(c.r,c.g),c.b)+.001; vec3 ink=mix(c,c/mx,.5)*mix(1.,.9,dark);
      ink=mix(ink,vec3(dot(ink,W))*vec3(.82,.9,1.06),sad*.6);
      ink=mix(ink,ink*vec3(1.05,1.,.94),up*.5);
      vec3 pp=mix(paper,paper*vec3(.93,.95,.99),sad*.6);
      gl_FragColor=vec4(mix(pp,ink,m),1.);
    }`,
}));
const postScene = new THREE.Scene(); postScene.add(post);
const postCam = new THREE.Camera();
const depthOnly = bend(new THREE.MeshBasicMaterial({ colorWrite: false }));

function resize() {
  const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  rt.setSize(Math.floor(w * dpr), Math.floor(h * dpr));
  post.material.uniforms.res.value.set(w * dpr, h * dpr);
  post.material.uniforms.cell.value = Math.max(4, Math.round(Math.min(w, h) * dpr / 150));
  camera.aspect = w / h; BASE_FOV = w < h ? 68 : 52; camera.fov = BASE_FOV; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

/* ───────────── 地面、道路、遠景 ───────────── */
function noiseTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(90,120,180,${rand(0.05, 0.2)})`; const w = rand(8, 40), h = rand(6, 18); g.fillRect(rand(0, 256), rand(0, 256), w, h); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 26); return t;
}
function roadTex() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 256);
  g.fillStyle = 'rgba(40,60,120,.5)'; g.fillRect(0, 0, 7, 256); g.fillRect(121, 0, 7, 256);
  g.fillStyle = 'rgba(40,60,120,.55)'; g.fillRect(60, 30, 8, 120);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 50); return t;
}
const GROUND = 320, ROAD_W = 4.6, ROAD_L = 300;
const groundTex = noiseTex(), rdTex = roadTex();
const groundMat = bend(new THREE.MeshBasicMaterial({ map: groundTex }));
const ground = new THREE.Mesh(new THREE.PlaneGeometry(GROUND, GROUND, 1, 90), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.z = -GROUND / 2 + 75;   /* 往身後多鋪一段，正面與後方視角才看得到路 */ world.add(ground);
const roadMat = bend(new THREE.MeshBasicMaterial({ map: rdTex }));
const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, ROAD_L, 1, 150), roadMat); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, -ROAD_L / 2 + 75); world.add(road);
const unit = new THREE.BoxGeometry(1, 1, 1); unit.translate(0, 0.5, 0);      // 底部在原點的單位方塊
const box = (mat, x, y, z, w, h, d) => { const m = new THREE.Mesh(unit, mat); m.position.set(x, y, z); m.scale.set(w, h, d); return m; };
const farMat = bend(new THREE.MeshBasicMaterial({ fog: false }));
for (let i = 0; i < 27; i++) {                                              // 階梯狀的遠山
  const x = -520 + i * 40 + rand(-8, 8), w = rand(40, 70), h = rand(10, 26);
  for (let k = 0; k < 4; k++) world.add(box(farMat, x, k * h / 4, -225, w * (1 - k * 0.22), h / 4, 10));
}
const sunMat = new THREE.MeshBasicMaterial({ fog: false });
const sun = box(sunMat, 38, 44, -232, 22, 22, 1); world.add(sun);

/* ───────────── 循環出現的路邊景物（全部由方塊組成） ───────────── */
const SPAN = 200, NEAR = 42;                 // NEAR：景物走到身後多遠才回收（側面、正面視角看得到身後）
const lam = () => bend(new THREE.MeshLambertMaterial());
const trunkMat = lam(), leafMatA = lam(), leafMatB = lam(), grassMat = lam(), bloomMat = lam(), pineMat = lam();
const poleMat = bend(new THREE.MeshLambertMaterial({ color: C.N })), rockMat = bend(new THREE.MeshLambertMaterial({ color: C.L }));
const movers = [], foliage = [];
/* ───────────── 防穿模：每個靜態景物登記自己的佔地範圍（只看 x、z 平面） ───────────── */
const STATIC = [], _bx = new THREE.Box3();
const LEFT_CLEAR = 4.65, RIGHT_CLEAR = 3.3;                 // 左側留給人行（兩條路線），右側留給同學
function footRel(obj) { obj.updateMatrixWorld(true); _bx.setFromObject(obj); const p = obj.position; return { x0: _bx.min.x - p.x, x1: _bx.max.x - p.x, z0: _bx.min.z - p.z, z1: _bx.max.z - p.z }; }
function footAbs(s) { const p = s.obj.position; return { x0: p.x + s.f.x0, x1: p.x + s.f.x1, z0: p.z + s.f.z0, z1: p.z + s.f.z1 }; }
const hit2 = (a, b, m = 0) => a.x0 - m < b.x1 && a.x1 + m > b.x0 && a.z0 - m < b.z1 && a.z1 + m > b.z0;
function placeStatic(s, min, max) {
  for (let k = 0; k < 14; k++) {
    const side = Math.random() < 0.5 ? -1 : 1; s.obj.position.x = side * rand(min, max);
    const a = footAbs(s);
    if (side < 0 && a.x1 > -LEFT_CLEAR) s.obj.position.x -= a.x1 + LEFT_CLEAR; else if (side > 0 && a.x0 < RIGHT_CLEAR) s.obj.position.x += RIGHT_CLEAR - a.x0;
    if (s.soft) { s.obj.visible = true; return; }
    const b = footAbs(s);
    if (!STATIC.some((o) => o !== s && !o.soft && o.obj.visible && Math.abs(o.obj.position.z - s.obj.position.z) < 16 && hit2(b, footAbs(o), 0.25))) { s.obj.visible = true; return; }
  }
  s.obj.visible = false;
}
const sideX = (min, max) => (Math.random() < 0.5 ? -1 : 1) * rand(min, max);
function addMover(g, min, max, soft) { g.rotation.y = Math.floor(rand(0, 4)) * Math.PI / 2; g.position.z = -rand(0, SPAN); world.add(g); const s = { obj: g, f: footRel(g), soft: !!soft }; STATIC.push(s); placeStatic(s, min, max); movers.push({ obj: g, respawn() { placeStatic(s, min, max); } }); }
for (let i = 0; i < 44; i++) {                                              // 樹：樹幹 + 幾塊樹冠
  const g = new THREE.Group(), h = rand(2.0, 3.6);
  g.add(box(trunkMat, 0, 0, 0, 0.36, h, 0.36));
  g.add(box(trunkMat, 0.3, h * 0.72, 0, 0.9, 0.2, 0.2), box(trunkMat, -0.2, h * 0.85, 0.2, 0.2, 0.9, 0.2), box(trunkMat, 0, h * 0.8, -0.35, 0.2, 0.2, 0.9));
  const n = 3 + Math.floor(rand(0, 3));
  for (let k = 0; k < n; k++) {
    const s = rand(1.1, 2.0), b = box(Math.random() < 0.5 ? leafMatA : leafMatB, rand(-0.8, 0.8), h - 0.3 + rand(0, 1.4), rand(-0.8, 0.8), s, s * 0.8, s);
    b.userData.s = [s, s * 0.8, s]; g.add(b); foliage.push(b);
  }
  addMover(g, i < 14 ? 5.5 : 9, i < 14 ? 12 : 55);
}
for (let i = 0; i < 12; i++) {                                              // 松樹：往上縮小的方塊層
  const g = new THREE.Group(), h = rand(3.5, 5.5); g.add(box(trunkMat, 0, 0, 0, 0.3, h * 0.3, 0.3));
  for (let k = 0; k < 4; k++) g.add(box(pineMat, 0, h * (0.22 + k * 0.2), 0, 2.2 - k * 0.5, h * 0.2, 2.2 - k * 0.5));
  addMover(g, 8, 50);
}
for (let i = 0; i < 26; i++) {                                              // 灌木
  const g = new THREE.Group(); const s = rand(0.6, 1.1);
  [[0, 0, 0, 1.2, 0.8, 1.0], [0.5, 0, 0.2, 0.7, 0.55, 0.7], [-0.4, 0.3, -0.1, 0.7, 0.7, 0.7]].forEach(([x, y, z, w, hh, d], k) => g.add(box(k === 2 ? leafMatB : leafMatA, x * s, y * s, z * s, w * s, hh * s, d * s)));
  addMover(g, 4.2, 26);
}
for (let i = 0; i < 40; i++) {                                              // 花：季節色
  const g = new THREE.Group();
  for (let k = 0; k < 3; k++) { const x = rand(-0.4, 0.4), z = rand(-0.4, 0.4), h = rand(0.3, 0.7); g.add(box(grassMat, x, 0, z, 0.06, h, 0.06), box(bloomMat, x, h, z, 0.2, 0.2, 0.2)); }
  addMover(g, 3.0, 16, true);
}
for (let i = 0; i < 18; i++) { const g = new THREE.Group(), s = rand(0.5, 1.2); g.add(box(rockMat, 0, 0, 0, 1.1 * s, 0.6 * s, 0.9 * s), box(rockMat, 0.2 * s, 0.6 * s, 0, 0.6 * s, 0.3 * s, 0.5 * s)); addMover(g, 3.4, 30); }
for (let i = 0; i < 130; i++) { const g = new THREE.Group(), s = rand(0.5, 1.3); g.add(box(grassMat, 0, 0, 0, 0.12 * s, 0.5 * s, 0.12 * s), box(grassMat, 0.16 * s, 0, 0.05, 0.1 * s, 0.32 * s, 0.1 * s), box(grassMat, -0.14 * s, 0, -0.06, 0.1 * s, 0.38 * s, 0.1 * s)); addMover(g, 2.8, 30, true); }
for (let i = 0; i < 7; i++) {                                               // 電線桿
  const g = new THREE.Group(); g.add(box(poleMat, 0, 0, 0, 0.16, 6.4, 0.16), box(poleMat, 0, 5.85, 0, 1.5, 0.1, 0.1));
  g.position.set(-5.0, 0, -i * (SPAN / 7)); world.add(g); STATIC.push({ obj: g, f: { x0: -0.1, x1: 0.1, z0: -0.1, z1: 0.1 }, pole: true });   /* 只算電線桿的柱身；橫擔在頭頂上 */ movers.push({ obj: g, respawn() { g.visible = true; } });
}
const wireGeo = new THREE.BoxGeometry(0.035, 0.035, SPAN, 1, 1, 64);
[-5.65, -4.35].forEach((x) => { const w = new THREE.Mesh(wireGeo, poleMat); w.position.set(x, 5.88, -SPAN / 2 + NEAR); world.add(w); });

const voxMat = bend(new THREE.MeshLambertMaterial({ vertexColors: true }));

/* ───────────── 隨機生成的佈景物件（不帶語錄、不互動） ───────────── */
const PAL = [C.N, C.B, C.L, C.P, C.W];
function randomProp() {
  const b = [], t = Math.floor(rand(0, 8)), ri = (a, z) => Math.floor(rand(a, z + 1));
  if (t === 0 || t === 1) {                                  // 房屋：寬、深、樓層、窗戶、屋頂都隨機
    const w = rand(3, 7), d = rand(3, 6), fl = ri(1, 4), h = fl * 2.6, wall = pick([C.P, C.W, C.L]), cols = ri(2, 4);
    b.push([0, 0, 0, w, h, d, wall]);
    for (let f = 0; f < fl; f++) for (let c = 0; c < cols; c++) { const x = (c + 0.5) / cols * w - w / 2; if (f === 0 && c === 0) b.push([x, 0, d / 2 + 0.02, 0.8, 1.8, 0.06, pick([C.O, C.N])]); else b.push([x, f * 2.6 + 1.0, d / 2 + 0.02, w / cols * 0.5, 1.0, 0.06, C.B]); }
    if (Math.random() < 0.5) for (let k = 0; k < 3; k++) b.push([0, h + k * 0.45, 0, w + 0.4, 0.45, (d + 0.4) * (1 - k * 0.32), C.N]); else { b.push([0, h, 0, w + 0.2, 0.25, d + 0.2, C.N]); if (Math.random() < 0.5) b.push([rand(-1, 1), h + 0.25, 0, 1, 1.1, 1, C.L]); }
  } else if (t === 2) {                                      // 水塔
    const h = rand(4, 7); [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].forEach(([x, z]) => b.push([x, 0, z, 0.14, h, 0.14, C.N]));
    b.push([0, h, 0, 2, 1.6, 2, pick([C.B, C.L])], [0, h + 1.6, 0, 1.4, 0.3, 1.4, C.N], [0, h * 0.5, 0, 1.6, 0.1, 1.6, C.N]);
  } else if (t === 3) {                                      // 圍籬
    const n = ri(4, 9); for (let i = 0; i < n; i++) b.push([i * 1.2 - n * 0.6, 0, 0, 0.14, rand(0.9, 1.2), 0.14, C.N]);
    b.push([-0.6, 0.45, 0, n * 1.2, 0.1, 0.08, C.B], [-0.6, 0.85, 0, n * 1.2, 0.1, 0.08, C.B]);
  } else if (t === 4) {                                      // 看板
    const w = rand(2.5, 5), h = rand(3, 5); b.push([-w / 2 + 0.2, 0, 0, 0.16, h, 0.16, C.N], [w / 2 - 0.2, 0, 0, 0.16, h, 0.16, C.N], [0, h - 1.8, 0.02, w, 1.8, 0.14, C.P]);
    for (let i = 0; i < ri(2, 5); i++) b.push([rand(-w / 2 + 0.5, w / 2 - 0.5), h - 1.6 + rand(0, 1.0), 0.1, rand(0.3, 1), rand(0.2, 0.5), 0.04, pick([C.O, C.B, C.N])]);
  } else if (t === 5) {                                      // 隨機堆疊的方塊
    let x = 0, y = 0, z = 0; for (let i = 0; i < ri(5, 12); i++) { const sz = rand(0.5, 1.2); b.push([x, y, z, sz, sz, sz, i % 5 === 4 ? C.O : pick(PAL)]); if (Math.random() < 0.6) y += sz; else { x += rand(-0.8, 0.8); z += rand(-0.8, 0.8); y = Math.max(0, y - rand(0, 0.6)); } }
  } else if (t === 6) {                                      // 風車
    const h = rand(5, 8); b.push([0, 0, 0, 1.2, h * 0.5, 1.2, C.P], [0, h * 0.5, 0, 0.9, h * 0.5, 0.9, C.P], [0, h, 0, 1.1, 0.5, 1.1, C.N], [0, h - 0.6, 0.6, 0.3, 0.3, 0.3, C.N]);
    b.push([0, h - 3.2, 0.72, 0.3, 5.6, 0.06, C.B], [0, h - 0.6, 0.72, 5.6, 0.3, 0.06, C.B]);
  } else {                                                   // 乾草堆或拱門
    if (Math.random() < 0.5) for (let k = 0; k < 3; k++) b.push([0, k * 0.7, 0, 2.4 - k * 0.7, 0.7, 2.4 - k * 0.7, k === 2 ? C.P : C.L]);
    else { const h = rand(3, 4.5); b.push([-1.4, 0, 0, 0.35, h, 0.35, C.O], [1.4, 0, 0, 0.35, h, 0.35, C.O], [0, h, 0, 4, 0.35, 0.45, C.O], [0, h - 0.8, 0, 3.2, 0.25, 0.3, C.O]); }
  }
  return b;
}
for (let i = 0; i < 24; i++) {
  const m = new THREE.Mesh(buildVox(randomProp()), voxMat);
  const s = { obj: m, f: null };
  const place = () => { m.rotation.y = Math.floor(rand(0, 4)) * Math.PI / 2; s.f = footRel(m); placeStatic(s, 9, 46); };
  m.position.z = -rand(0, SPAN); world.add(m); STATIC.push(s); place();
  movers.push({ obj: m, respawn() { m.geometry.dispose(); m.geometry = buildVox(randomProp()); m.userData.top = undefined; place(); } });
}

/* ───────────── 方塊像素主角（關節可動，程式產生走路動作） ───────────── */
const vox = (boxes) => new THREE.Mesh(buildVox(boxes), voxMat);
const pivot = (x, y, z, ...kids) => { const g = new THREE.Group(); g.position.set(x, y, z); kids.forEach((k) => g.add(k)); return g; };
const hero = new THREE.Group(); world.add(hero);
function makeLeg(x) {
  const knee = pivot(0, -0.42, 0, vox([[0, -0.4, 0, 0.18, 0.4, 0.2, 0x2f559f], [0, -0.48, 0.05, 0.2, 0.1, 0.32, C.N]]));
  const hip = pivot(x, 0.9, 0, vox([[0, -0.42, 0, 0.2, 0.42, 0.22, 0x2f559f]]), knee); hip.userData.knee = knee; return hip;
}
function makeArm(x, band) {
  const elbow = pivot(0, -0.3, 0, vox([[0, -0.28, 0, 0.14, 0.28, 0.16, C.L], [0, -0.37, 0, 0.13, 0.09, 0.15, C.P]]));
  const boxes = [[0, -0.3, 0, 0.16, 0.3, 0.18, C.L]]; if (band) boxes.push([0, -0.24, 0, 0.19, 0.15, 0.21, C.O]);
  const sh = pivot(x, 0.58, 0, vox(boxes), elbow); sh.userData.elbow = elbow; return sh;
}
const legL = makeLeg(0.13), legR = makeLeg(-0.13);
const armL = makeArm(0.32, false), armR = makeArm(-0.32, true);        // 轉身背對鏡頭後，橘色臂章會在畫面右側
const head = pivot(0, 0.66, 0, vox(roundHead(0, 0, 0, 0.175, C.P, C.N)));
const upper = pivot(0, 0.9, 0, vox([[0, 0, 0, 0.48, 0.6, 0.27, C.B], [0, 0, 0, 0.5, 0.1, 0.29, C.N], [0, 0.57, -0.01, 0.3, 0.07, 0.25, C.N]]), armL, armR, head);
hero.add(legL, legR, upper); hero.position.set(0.55, 0, 0); hero.rotation.y = Math.PI;
const pose = { yaw: Math.PI, lean: 0, head: 0, headYaw: 0, raiseL: 0, raiseR: 0, hip: 0, knee: 0, drop: 0, armF: 0, elbR: 0, restElb: 0 };
// 步態：每一種都是一組目標值，實際數值會平滑地過渡過去
//   amp 腿擺幅、spd 速度倍率、bob 上下起伏、lean 身體前傾、head 低頭、elbow 手肘彎曲、arm 手臂擺幅、
//   knee 抬膝、sway 左右搖晃、chest 手按胸口、hop 每步跳起的高度、step 步幅
const GAITS = {
  broken: { amp: 0.24, spd: 0.48, bob: 0.4, lean: 0.34, head: 0.8, elbow: -0.12, arm: 0.2, knee: 0.9, sway: 0.1, chest: 1, hop: 0, step: 0.66, label: '拖著腳步，手按著胸口' },
  weary: { amp: 0.36, spd: 0.72, bob: 0.7, lean: 0.2, head: 0.45, elbow: -0.15, arm: 0.45, knee: 1.1, sway: 0.045, chest: 0, hop: 0, step: 0.85, label: '垂著肩膀慢慢走' },
  walk: { amp: 0.5, spd: 1, bob: 1, lean: 0, head: 0, elbow: -0.25, arm: 0.85, knee: 1.3, sway: 0, chest: 0, hop: 0, step: 1, label: '' },
  bouncy: { amp: 0.6, spd: 1.2, bob: 2.3, lean: -0.05, head: -0.12, elbow: -0.5, arm: 1.2, knee: 1.4, sway: 0, chest: 0, hop: 0, step: 1.1, label: '腳步輕快' },
  jog: { amp: 0.85, spd: 2.1, bob: 2.6, lean: 0.16, head: -0.05, elbow: -1.5, arm: 0.9, knee: 1.9, sway: 0, chest: 0, hop: 0, step: 1.5, label: '小跑步' },
  skip: { amp: 0.7, spd: 1.6, bob: 1, lean: -0.08, head: -0.2, elbow: -0.7, arm: 1.3, knee: 1.6, sway: 0, chest: 0, hop: 0.3, step: 1.6, label: '蹦蹦跳跳' },
};
const gp = { ...GAITS.walk };
// 累了的姿勢：喘氣、手扶膝蓋、坐下
const RESTS = {
  pant: { lean: 0.26, head: 0.3, hip: 0, knee: 0, drop: 0, armF: 0.1, label: '停下來喘口氣' },
  knees: { lean: 0.95, head: 0.25, hip: -0.28, knee: 0.55, drop: 0.07, armF: 0.65, label: '彎下腰，手扶著膝蓋' },
  sit: { lean: 0.5, head: 0.45, hip: -2.0, knee: 1.3, drop: 0.7, armF: 0.42, elbow: -0.55, label: '坐了下來' },   // 坐在地上：屈膝、腳踩地，手臂搭在膝上
};
function animateHero(dt, phase, moving, meet, glance, rest, time) {
  const s = Math.sin(phase), k = ease(dt, rest || pose.drop > 0.02 ? 2.6 : 5), amp = gp.amp * moving;
  let raiseL = 0, raiseR = gp.chest * 0.75, headT = gp.head, lean = gp.lean, headYaw = -glance * 0.8, hip = 0, knee = 0, drop = 0, armF = 0, elbR = gp.elbow - gp.chest * 1.9, breath = 0, restElb = 0;
  if (rest) { const r = RESTS[rest.type]; lean = r.lean; headT = r.head; hip = r.hip; knee = r.knee; drop = r.drop; armF = r.armF; raiseR = 0; elbR = -0.2; restElb = r.elbow || 0; breath = Math.sin(time * (rest.type === 'sit' ? 3.2 : 6.5)) * 0.045; }
  else if (meet) {
    const e = meet.enc.saying.effect, t = meet.t; elbR = gp.elbow; raiseR = 0;
    if (e === 'lift') raiseR = 2.5 + Math.sin(t * 7) * 0.25;                        // 揮手
    else if (e === 'bold') { raiseL = raiseR = t < 2.2 ? 2.9 : 0.3; headT = -0.2; }  // 舉起雙手
    else if (e === 'hurt') { headT = 0.75; lean = 0.3; raiseR = 0.75; elbR = -2.1; } // 低頭，手按胸口
    else { headT = 0.15 + Math.sin(t * 0.8) * 0.12; headYaw = Math.sin(t * 0.6) * 0.3; } // 停下來看著
  }
  for (const [key, v] of [['raiseL', raiseL], ['raiseR', raiseR], ['head', headT], ['lean', lean], ['headYaw', headYaw], ['hip', hip], ['knee', knee], ['drop', drop], ['armF', armF], ['elbR', elbR], ['restElb', restElb]]) pose[key] = lerp(pose[key], v, k);
  legL.rotation.x = -s * amp + pose.hip; legR.rotation.x = s * amp + pose.hip;
  legL.userData.knee.rotation.x = Math.max(0, Math.cos(phase)) * amp * gp.knee + pose.knee; legR.userData.knee.rotation.x = Math.max(0, -Math.cos(phase)) * amp * gp.knee + pose.knee;
  const swing = amp * gp.arm, bent = 1 - Math.min(1, pose.armF);
  armL.rotation.x = s * swing - pose.raiseL - pose.armF; armR.rotation.x = -s * swing * (1 - gp.chest) - pose.raiseR - pose.armF;
  armL.userData.elbow.rotation.x = gp.elbow * bent - 0.1 + pose.restElb; armR.userData.elbow.rotation.x = pose.elbR * bent - 0.1 + pose.restElb;
  upper.rotation.x = pose.lean + breath; upper.rotation.z = Math.sin(phase) * gp.sway * moving; head.rotation.x = pose.head - breath * 1.5; head.rotation.y = pose.headYaw;
  hero.position.y = Math.abs(Math.cos(phase)) * 0.035 * gp.bob * moving + Math.abs(Math.sin(phase)) * gp.hop * moving - pose.drop;
  hero.rotation.y = pose.yaw; hero.rotation.z = Math.sin(phase) * gp.sway * 0.6 * moving;
}

/* ───────────── 飄落物與對話光點（原生圓點） ───────────── */
const PN = 760, pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(PN * 3), pSeed = new Float32Array(PN);
for (let i = 0; i < PN; i++) { pPos[i * 3] = rand(-22, 22); pPos[i * 3 + 1] = rand(0, 12); pPos[i * 3 + 2] = rand(-60, 20); pSeed[i] = Math.random(); }
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const dotCv = document.createElement('canvas'); dotCv.width = dotCv.height = 32; { const g = dotCv.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fill(); }
const pMat = bend(new THREE.PointsMaterial({ size: 0.16, map: new THREE.CanvasTexture(dotCv), transparent: true, alphaTest: 0.3, depthWrite: false, sizeAttenuation: true }));
const points = new THREE.Points(pGeo, pMat); points.frustumCulled = false; layer.add(points);
const FALL = [{ vy: -0.5, sway: 1.0, n: 0.14 }, { vy: 0.12, sway: 0.5, n: 0.12 }, { vy: -1.1, sway: 1.6, n: 0.3 }, { vy: 0.05, sway: 0.4, n: 0.1 }, { vy: 0.05, sway: 0.3, n: 0.08 }, { vy: -0.5, sway: 1.0, n: 0.12 }];
const dotGeo = new THREE.CircleGeometry(0.06, 16);
const talk = [0, 1, 2].map(() => { const m = new THREE.Mesh(dotGeo, bend(new THREE.MeshBasicMaterial({ color: C.O, transparent: true, depthWrite: false, fog: false }))); m.visible = false; layer.add(m); return m; });

/* ───────────── 路上的其他人、動物、外星人、車輛與天空 ───────────── */
const skyVoxMat = bend(new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }));
setActorMaterials(voxMat, skyVoxMat);
const HERO_AT = { x: 0.55, z: 0 };
const amb = { list: [], veh: [], sky: [], vehAt: 4, flockAt: 6, planeAt: 25, ufoAt: 60, seenAnimals: [] };
const SLOTS = { person: 7, animal: 8 };
function spawnActor(cat, first) {
  let a;
  if (cat === 'person') a = personActor({ rain: wx.rain > 0.3 });
  else if (cat === 'animal') { const left = ANIMAL_KINDS.filter((k) => !amb.seenAnimals.includes(k)); if (!left.length) amb.seenAnimals.length = 0; const k = pick(left.length ? left : ANIMAL_KINDS); amb.seenAnimals.push(k); a = animalActor(k); }
  else a = animalActor();
  a.cat = cat; const p = a.obj.position, side = Math.random() < 0.5 ? -1 : 1;
  p.z = first ? rand(-SPAN, NEAR - 6) : -rand(SPAN - 45, SPAN + 10);
  if (a.rig) {                                                   // 人（與大頭外星人）：走路的靠路緣，其餘站在路邊
    if (a.mover) {
      a.dir = Math.random() < 0.5 ? 1 : -1; a.baseYaw = a.yaw = a.dir > 0 ? 0 : Math.PI;
      p.x = side > 0 ? rand(1.5, 2.3) : -rand(2.25, 2.7);
      if (a.dir < 0 && a.speed > 1.35 && !first && Math.random() < 0.6) p.z = rand(8.5, 11);     // 從身後走上來、超過他
    } else { p.x = side * rand(3.3, 8.5); a.baseYaw = a.yaw = (side < 0 ? 1 : -1) * rand(0.5, 1.6); }
  } else p.x = side * rand(a.xmin + 0.3, Math.min(a.xmax, a.kind === 'alien' ? 9 : 15));
  if (cat === 'alien' && !first) p.z = -rand(SPAN - 30, SPAN + 70);
  for (const e of S.encs) if (!a.mover && p.x * e.side > 0 && Math.abs(p.z - e.mesh.position.z) < 6 && Math.abs(p.x) < 9) p.x = e.side * rand(9, 14);
  fixSpawn(a, first); world.add(a.obj); amb.list.push(a); return a;
}
function spawnSky(type) {
  if (type === 'flock') {
    const f = makeFlock(), along = Math.random() < 0.4, sd = Math.random() < 0.5 ? -1 : 1;
    if (along) { f.obj.position.set(rand(-9, 9), rand(7, 13), 10); f.vx = rand(-0.6, 0.6); f.vz = -rand(9, 13); f.obj.rotation.y = Math.PI; }
    else { f.obj.position.set(-sd * 75, rand(9, 24), -rand(30, 95)); f.vx = sd * rand(6, 10); f.vz = -rand(0, 3); f.obj.rotation.y = Math.atan2(f.vx, f.vz); }
    f.type = 'flock'; world.add(f.obj); amb.sky.push(f); return f;
  }
  if (type === 'plane') {
    const f = makePlane(), sd = Math.random() < 0.5 ? -1 : 1; f.type = 'plane'; f.far = true;
    f.obj.position.set(-sd * 250, rand(56, 78), -rand(195, 215)); f.vx = sd * rand(17, 24); f.vz = 0; f.obj.rotation.y = sd * Math.PI / 2; f.obj.rotation.z = -sd * 0.05; f.obj.scale.setScalar(1.7);
    world.add(f.obj); amb.sky.push(f); return f;
  }
  const f = makeUFO(), sd = Math.random() < 0.5 ? -1 : 1; f.type = 'ufo';
  f.obj.position.set(-sd * 70, rand(10, 19), -rand(35, 80)); f.vx = sd * rand(9, 14); f.vz = 0; f.hover = Math.random() < 0.6 ? rand(-14, 14) : null; f.hoverT = 0; f.obj.scale.setScalar(rand(1.2, 1.9));
  world.add(f.obj); amb.sky.push(f); return f;
}
function updateAmbient(dt, dz, active, meet) {
  if (!amb.list.length) for (const cat in SLOTS) for (let i = 0; i < SLOTS[cat]; i++) spawnActor(cat, true);
  const t = S.time;
  for (let i = amb.list.length - 1; i >= 0; i--) {
    const a = amb.list[i], p = a.obj.position; p.z += dz;
    const look = meet && p.z > -17 && p.z < 4 && Math.abs(p.x) < 14 ? HERO_AT : null;     // 有人停下來聽話語時，附近的人與動物會轉過來
    a.update(dt, t, look);
    if (p.z > NEAR || p.z < -(SPAN + 80)) { world.remove(a.obj); disposeActor(a); amb.list.splice(i, 1); spawnActor(a.cat, false); }
  }
  resolveAgents(dz);
  // 車輛：對向來車，或從身後超過他；同一時間只讓一個方向的車使用車道
  if (active && t > amb.vehAt && amb.veh.length < 3) {
    const dir = amb.veh.length ? amb.veh[0].dir : (Math.random() < 0.6 ? 1 : -1);
    const v = vehicleActor(dir < 0 ? pick(['car', 'car', 'taxi', 'scooter']) : undefined), z0 = dir > 0 ? -(SPAN - 50) : NEAR + v.len / 2;
    if (!amb.veh.some((o) => Math.abs(o.obj.position.z - z0) < 24)) { v.dir = dir; v.obj.position.set(v.lane, 0, z0); v.obj.rotation.y = dir > 0 ? 0 : Math.PI; world.add(v.obj); amb.veh.push(v); }
    else disposeActor(v);
    amb.vehAt = t + rand(5, 24);
  }
  for (let i = amb.veh.length - 1; i >= 0; i--) {
    const v = amb.veh[i], p = v.obj.position, before = p.z; p.z += dz; v.update(dt, t);
    for (const o of amb.veh) if (o !== v && o.dir === v.dir && (o.obj.position.z - p.z) * v.dir > 0 && Math.abs(o.obj.position.z - p.z) < (o.len + v.len) / 2 + 3) v.speed = Math.min(v.speed, o.speed);   // 不追撞前車
    if (before * p.z <= 0 && M.on && M.ctx.state === 'running') hit(M.ctx.currentTime, 0.7, v.slow ? 0.03 : 0.09, 'lowpass', v.slow ? 900 : 420);
    if (p.z > NEAR + 2 + v.len || p.z < -(SPAN + 20)) { world.remove(v.obj); disposeActor(v); amb.veh.splice(i, 1); }
  }
  // 天空：鳥群、高空的飛機、飛碟
  if (active) {
    if (t > amb.flockAt) { spawnSky('flock'); amb.flockAt = t + rand(9, 30); }
    if (t > amb.planeAt) { if (wx.cloud < 0.8) spawnSky('plane'); amb.planeAt = t + rand(45, 110); }
    
  }
  for (let i = amb.sky.length - 1; i >= 0; i--) {
    const f = amb.sky[i], p = f.obj.position; if (!f.far) p.z += dz;
    if (f.type === 'ufo') {
      f.disc.rotation.y += dt * 2.2; f.obj.rotation.z = Math.sin(t * 1.7) * 0.08;
      if (f.hover !== null && Math.abs(p.x - f.hover) < 1.5 && f.hoverT < 6) { f.hoverT += dt; f.beam.visible = f.hoverT > 0.8 && f.hoverT < 5.2 && Math.sin(t * 30) > -0.6; f.beam.scale.y = p.y / f.obj.scale.y; p.y += Math.sin(t * 2.5) * 0.01; }
      else { f.beam.visible = false; p.x += f.vx * (f.hoverT >= 6 ? 2.6 : 1) * dt; if (f.hoverT >= 6) p.y += 7 * dt; }
    } else { p.x += f.vx * dt; p.z += f.vz * dt; if (f.update) f.update(t); }
    if (Math.abs(p.x) > (f.far ? 270 : 85) || p.z < -(SPAN + 20) || p.z > 60) { world.remove(f.obj); disposeActor(f); amb.sky.splice(i, 1); }
  }
}

/* ───────────── 天氣：晴、陰、雨、雷雨、霧、風、雪 ───────────── */
const WEATHER = {
  clear: { ch: '晴', cloud: 0.12, dim: 0, rain: 0, snow: 0, wind: 0.25, near: 26, far: 150 },
  cloudy: { ch: '陰', cloud: 0.85, dim: 0.07, rain: 0, snow: 0, wind: 0.4, near: 26, far: 140 },
  rain: { ch: '雨', cloud: 1, dim: 0.12, rain: 0.55, snow: 0, wind: 0.5, near: 20, far: 105 },
  storm: { ch: '雷', cloud: 1, dim: 0.2, rain: 1, snow: 0, wind: 1.5, near: 16, far: 85 },
  fog: { ch: '霧', cloud: 0.5, dim: 0.04, rain: 0, snow: 0, wind: 0.1, near: 4, far: 50 },
  wind: { ch: '風', cloud: 0.35, dim: 0.02, rain: 0, snow: 0, wind: 2.6, near: 26, far: 150 },
  snow: { ch: '雪', cloud: 0.9, dim: 0.05, rain: 0, snow: 1, wind: 0.5, near: 18, far: 95 },
};
// 各季節的天氣機率：春天多雨多霧、夏天午後雷陣雨、秋天起風、冬天下雪
const WX_ODDS = [{ clear: 4, cloudy: 1, fog: 2 }, { clear: 4, cloudy: 2, wind: 1 }, { clear: 3, cloudy: 2, wind: 2 }, { clear: 4, cloudy: 2, fog: 1 }, { clear: 3, cloudy: 1, fog: 2 }, { clear: 4, cloudy: 1, fog: 1 }];
const wx = { name: 'clear', left: rand(18, 30), flash: 0, boltAt: 0, boltT: 0, ...WEATHER.clear };
const _snow = new THREE.Color(0x8fa6d6), _cloud = new THREE.Color(0x7f93c0), _dim = new THREE.Color(0x8a9bc4), _white = new THREE.Color(0xffffff);
function setWeather(name) { wx.name = name; wx.left = rand(40, 85); wx.boltAt = S.time + rand(3, 7); }
function nextWeather() {
  const odds = WX_ODDS[seasonIdx], keys = Object.keys(odds).filter((k) => k !== wx.name); let r = Math.random() * keys.reduce((n, k) => n + odds[k], 0);
  for (const k of keys) { r -= odds[k]; if (r <= 0) return setWeather(k); }
  setWeather(keys[0]);
}
let wxShown = '';
function paintWeather() { if (wxShown === wx.name) return; wxShown = wx.name; dotText($('wx'), WEATHER[wx.name].ch, { size: 15, step: 3, pad: 0 }); $('wx').setAttribute('aria-label', `天氣：${WEATHER[wx.name].ch}`); }
// 雲：扁平的方塊堆，天氣越陰越多、越大
const cloudMat = bend(new THREE.MeshBasicMaterial({ fog: false }));
const clouds = []; for (let i = 0; i < 11; i++) {
  const g = new THREE.Group(), n = 3 + Math.floor(rand(0, 3)); for (let k = 0; k < n; k++) g.add(box(cloudMat, rand(-14, 14), rand(0, 3), rand(-3, 3), rand(16, 34), rand(3, 6), 6));
  g.position.set(rand(-260, 260), rand(38, 74), -rand(150, 222)); if (i === 0) g.position.set(40, 50, -222); g.userData.s = rand(0.8, 1.4); world.add(g); clouds.push(g);
}
// 雨：每一滴由三顆排成斜線的圓點組成
const RN = 540, rPos = new Float32Array(RN * 9), rBase = new Float32Array(RN * 4), rGeo = new THREE.BufferGeometry();
for (let i = 0; i < RN; i++) { rBase[i * 4] = rand(-18, 18); rBase[i * 4 + 1] = rand(0, 13); rBase[i * 4 + 2] = rand(-46, 18); rBase[i * 4 + 3] = Math.random(); }
rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
const rain = new THREE.Points(rGeo, bend(new THREE.PointsMaterial({ size: 0.11, color: 0x4f74c0, map: pMat.map, transparent: true, alphaTest: 0.3, depthWrite: false, sizeAttenuation: true }))); rain.frustumCulled = false; layer.add(rain);
const boltMat = bend(new THREE.MeshBasicMaterial({ color: 0xf0b43a, fog: false })); let bolt = null;
function strike() {
  if (bolt) { world.remove(bolt); bolt.geometry.dispose(); }
  const b = []; let x = 0, y = 70; while (y > 6) { const h = rand(5, 10), nx = x + rand(-7, 7); b.push([(x + nx) / 2, y - h, 0, Math.abs(nx - x) + 1.6, h, 1, 0]); x = nx; y -= h; }
  bolt = new THREE.Mesh(buildVox(b), boltMat); bolt.position.set(rand(-110, 110), 0, -200); world.add(bolt);
  wx.flash = 1; wx.boltT = 0.28;
  if (M.on && M.ctx.state === 'running') { const t0 = M.ctx.currentTime + rand(0.4, 1.6); hit(t0, 2.2, 0.55, 'lowpass', 120); hit(t0 + 0.15, 1.2, 0.2, 'lowpass', 300); }
}
function updateWeather(dt, dz, active) {
  
  const T = WEATHER[wx.name], k = ease(dt, 0.4);
  for (const key of ['cloud', 'dim', 'rain', 'snow', 'wind', 'near', 'far']) wx[key] = lerp(wx[key], T[key], k);
  if (wx.name === 'storm' && wx.rain > 0.8 && active && S.time > wx.boltAt) { strike(); wx.boltAt = S.time + rand(5, 14); }
  wx.flash = lerp(wx.flash, 0, ease(dt, 5)); if (bolt) { wx.boltT -= dt; bolt.visible = wx.boltT > 0 && Math.sin(S.time * 60) > -0.3; }
  cur.paper.lerp(_dim, wx.dim).lerp(_white, wx.flash * 0.9);
  clouds.forEach((g, i) => { g.position.x += (1.5 + wx.wind * 4) * dt; if (g.position.x > 270) g.position.x -= 540; const on = smooth(i / clouds.length - 0.12, i / clouds.length + 0.12, wx.cloud * 1.15); g.scale.setScalar(Math.max(0.001, on * g.userData.s * (0.8 + wx.cloud * 0.5))); g.visible = on > 0.02; });
  const n = Math.floor(RN * wx.rain), slant = wx.wind * 1.7;
  for (let i = 0; i < RN; i++) {
    let x = rBase[i * 4], y = rBase[i * 4 + 1], z = rBase[i * 4 + 2]; const sd = rBase[i * 4 + 3];
    y -= (13 + sd * 6) * dt; x += slant * dt; z += dz;
    if (y < 0) { y = rand(10, 13); x = rand(-18, 18); } if (x > 18) x -= 36; if (z > 18) z -= 64;
    rBase[i * 4] = x; rBase[i * 4 + 1] = y; rBase[i * 4 + 2] = z;
    for (let j = 0; j < 3; j++) { rPos[i * 9 + j * 3] = x - slant * 0.016 * j; rPos[i * 9 + j * 3 + 1] = i < n ? y + j * 0.2 : -9; rPos[i * 9 + j * 3 + 2] = z; }
  }
  rGeo.attributes.position.needsUpdate = true; rain.visible = n > 0;
  if (M.rain) { const g = M.on ? wx.rain * 0.085 + Math.max(0, wx.wind - 1) * 0.015 : 0; if (Math.abs(g - M.rainV) > 0.004) { M.rainV = g; M.rain.gain.setTargetAtTime(g, M.ctx.currentTime, 0.6); } }
}

/* ───────────── 介面的點陣圖示與點陣字（和場景同一種圓點） ───────────── */
const ICONS = {
  home: '....#.......###.....#####...#######.#########.#######..###.###..###.###..###.###.',
  gear: '...###....#.###.#..#######.###...######...######...###.#######..#.###.#....###...',
  pause: '..........##...##..##...##..##...##..##...##..##...##..##...##..##...##..........',
  play: '..........##.......####.....######...########.######...####.....##...............',
  note: '...#####....#####....#...#....#...#....#...#..###.###.####.########.####.##...##.',
  mute: '#..#####..#.#####...##...#....##..#....#.#.#..###.###.####.#.######.###.#.##...##',
  book: '.........####.#####..###..##...#...##...#...##...#...##..###..#####.####.........',
  heart: '..........##...##.####.######################.#######...#####.....###.......#....',
  pen: '......##......####....####....####....####....####....#.##.....##.......###......',
  arrow: '....#.......###.....#####...#######.#########...###......###......###......###...',
};
function icon(name) {
  const b = ICONS[name].padEnd(81, '.'); let c = '';
  for (let i = 0; i < 81; i++) if (b[i] === '#') c += `<circle cx="${(i % 9) + 0.5}" cy="${Math.floor(i / 9) + 0.5}" r=".44"/>`;
  return `<svg viewBox="0 0 9 9" fill="currentColor" aria-hidden="true">${c}</svg>`;
}
function paintIcons(root = document) { root.querySelectorAll('.ic[data-ic]').forEach((el) => { if (el.dataset.done !== el.dataset.ic) { el.innerHTML = icon(el.dataset.ic); el.dataset.done = el.dataset.ic; } }); }
function setKey(id, ic, label) { const b = $(id); b.querySelector('.ic').dataset.ic = ic; const l = b.querySelector('span:not(.num)'); if (l) l.textContent = label; b.setAttribute('aria-label', label); paintIcons(b); }
// 把文字畫成點陣：先以小字級畫到暫存畫布，再把每個像素換成一顆圓點
function dotText(cv, text, { size = 30, step = 4, color = '#22407f', weight = 600, pad = 1 } = {}) {
  const tmp = document.createElement('canvas'), g = tmp.getContext('2d', { willReadFrequently: true }), font = `${weight} ${size}px "Noto Serif TC", "Songti TC", serif`;
  g.font = font; const w = Math.ceil(g.measureText(text).width) + pad * 2, h = Math.ceil(size * 1.25) + pad * 2; tmp.width = w; tmp.height = h;
  g.font = font; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(text, pad, h / 2);
  const d = g.getImageData(0, 0, w, h).data, dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = w * step * dpr; cv.height = h * step * dpr; cv.style.width = `${w * step}px`; cv.style.aspectRatio = `${w} / ${h}`;
  const c = cv.getContext('2d'); c.scale(dpr, dpr); c.fillStyle = color;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = d[(y * w + x) * 4 + 3]; if (a > 70) { c.globalAlpha = a > 150 ? 1 : 0.55; c.beginPath(); c.arc((x + 0.5) * step, (y + 0.5) * step, step * 0.42, 0, 7); c.fill(); } }
}
let seasonShown = -1;
function paintSeason() { if (seasonShown === seasonIdx) return; seasonShown = seasonIdx; dotText($('season'), SEASONS[seasonIdx].name, { size: 15, step: 3, pad: 0 }); }


/* ───────────── 原型的存檔與狀態，在影片裡只保留音樂需要的部分 ───────────── */
const store = { settings: { tone: 'soft', scale: 'bright' } };
function persist() {} function applySettings() {}
function toast(t) { const el = $('toast'); if (!el) return; el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200); }
const S = { time: 0, encs: [], meet: null, paused: true, rest: null, mood: 0.12, moodTarget: 0.12, speed: 0, dist: 0, phase: 0, amp: 0, glance: 0, started: false };

const MUSIC_GAIN = 0.16;
/* ───────────── 音樂：以程式即時合成、隨機生成 ───────────── */
const M = { on: false, ctx: null };
const MAJOR = [0, 2, 4, 7, 9], MINOR = [0, 3, 5, 7, 10];
// 音色：決定合成器的波形、殘響、節奏樂器的多寡與速度範圍
const TONES = {
  soft: { pad: 'sawtooth', padVol: 0.05, arp: ['triangle', 'sine'], arpVol: 0.1, arpLen: 0.5, bass: 'triangle', wet: 0.5, hat: 0.6, kick: 0.6, bpm: [64, 78] },
  synth: { pad: 'sawtooth', padVol: 0.07, arp: ['sawtooth', 'square'], arpVol: 0.05, arpLen: 0.35, bass: 'sawtooth', wet: 0.35, hat: 1, kick: 1, bpm: [84, 104] },
  chip: { pad: 'square', padVol: 0.018, arp: ['square'], arpVol: 0.05, arpLen: 0.22, bass: 'square', wet: 0.12, hat: 1, kick: 0.8, bpm: [92, 120] },
  bell: { pad: 'sine', padVol: 0.07, arp: ['sine'], arpVol: 0.16, arpLen: 1.6, bass: 'sine', wet: 0.7, hat: 0, kick: 0, bpm: [52, 66] },
};
// 調式：mood 跟著心情在大小調之間切換，其餘固定一種色彩
const SCALES = { bright: [0, 2, 4, 7, 9], dark: [0, 1, 5, 7, 8], air: [0, 2, 5, 7, 10] };
const tone$ = () => TONES[store.settings.tone] || TONES.soft;
// 重新編曲：速度、主音、和弦與所有節奏型全部重來；all 為真時連音色與調式也隨機
function remix(all) {
  if (all) { store.settings.tone = pick(Object.keys(TONES)); store.settings.scale = pick(['mood', 'bright', 'dark', 'air']); persist(); applySettings(); }
  if (!M.ctx) return;
  const T = tone$(); M.bpm = Math.round(rand(T.bpm[0], T.bpm[1])); M.root = pick([43, 45, 47, 48, 50, 52, 53]);
  M.delay.delayTime.setTargetAtTime(60 / M.bpm * pick([0.5, 0.75, 0.75, 1]), M.ctx.currentTime, 0.05);
  M.oct = pick([12, 24, 24]); M.step = 0; newSection();
}
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
function newSection() {
  M.prog = [0, pick([2, 3, 4]), pick([1, 3]), pick([2, 4, 0])];                  // 四小節的和弦級數
  let n = Math.floor(rand(2, 6)); M.arp = Array.from({ length: 16 }, (_, i) => { n = clamp(n + Math.round(rand(-2.4, 2.4)), 0, 9); return Math.random() < (i % 2 ? 0.35 : 0.7) ? n : null; });
  M.bass = Array.from({ length: 16 }, (_, i) => i === 0 || (i % 4 === 2 && Math.random() < 0.4) || Math.random() < 0.12);
  M.hat = Array.from({ length: 16 }, (_, i) => (i % 4 === 2) || Math.random() < 0.25);
  M.wave = pick(tone$().arp);
}
function initMusic() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)(); M.ctx = ctx;
  M.master = ctx.createGain(); M.master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor(); M.master.connect(comp); comp.connect(ctx.destination);
  const T0 = tone$(); M.bpm = Math.round(rand(T0.bpm[0], T0.bpm[1])); M.root = pick([45, 47, 48, 50, 52]); M.oct = 24; const beat = 60 / M.bpm;
  M.delay = ctx.createDelay(1.5); M.delay.delayTime.value = beat * 0.75; const fb = ctx.createGain(); fb.gain.value = 0.38;
  const dl = ctx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2200;
  M.delay.connect(dl); dl.connect(fb); fb.connect(M.delay); dl.connect(M.master);
  const len = ctx.sampleRate * 0.2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; M.noise = buf;
  const rb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), rd = rb.getChannelData(0); for (let i = 0; i < rd.length; i++) rd[i] = Math.random() * 2 - 1;
  const rs = ctx.createBufferSource(), rf = ctx.createBiquadFilter(); rs.buffer = rb; rs.loop = true; rf.type = 'bandpass'; rf.frequency.value = 1900; rf.Q.value = 0.4;
  M.rain = ctx.createGain(); M.rain.gain.value = 0; M.rainV = 0; rs.connect(rf); rf.connect(M.rain); M.rain.connect(M.master); rs.start();
  M.step = 0; M.next = ctx.currentTime + 0.15; newSection();
  setInterval(schedule, 60);
}
function tone(t, midi, type, dur, vol, { attack = 0.005, cutoff = 4000, wet = 0, detune = 0 } = {}) {
  const ctx = M.ctx, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = type; o.frequency.value = hz(midi); o.detune.value = detune; f.type = 'lowpass'; f.frequency.value = cutoff;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); g.connect(M.master); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(M.delay); }
  o.start(t); o.stop(t + dur + 0.05);
}
function hit(t, dur, vol, type, freq) {
  const ctx = M.ctx, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = M.noise; s.loop = true;
  f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(M.master); s.start(t); s.stop(t + dur + 0.02);
}
function playStep(i, t) {
  const bar = Math.floor(i / 16) % 4, s = i % 16, mood = S.mood, T = tone$(), still = !!S.meet || S.paused || !!S.rest;
  const scale = SCALES[store.settings.scale] || (mood < -0.2 ? MINOR : MAJOR);
  const deg = (n) => scale[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5), base = M.prog[bar], beat = 60 / M.bpm;
  const bright = 700 + (mood + 1) * 900;
  if (s === 0) [0, 2, 4].forEach((k, j) => { tone(t, M.root + 12 + deg(base + k), T.pad, beat * 4.2, T.padVol, { attack: beat * 1.2, cutoff: bright * 0.8, detune: j * 7 - 7 }); });
  if (M.bass[s] && !(still && s)) tone(t, M.root - 12 + deg(base), T.bass, beat * 0.9, T.bass === 'triangle' || T.bass === 'sine' ? 0.2 : 0.09, { cutoff: 500 });
  const n = M.arp[s];
  if (n !== null && !(still && s % 4) && (mood > -0.3 || s % 2 === 0)) tone(t, M.root + M.oct + deg(base + n), M.wave, beat * T.arpLen, M.wave === 'triangle' || M.wave === 'sine' ? T.arpVol : T.arpVol * 0.8, { cutoff: bright * 1.6, wet: T.wet });
  if (!still && T.hat && mood > -0.25 && M.hat[s]) hit(t, 0.04, (0.035 + Math.max(0, mood) * 0.03) * T.hat, 'highpass', 7000);
  if (!still && T.kick && mood > 0.3 && s % 8 === 0) { const o = M.ctx.createOscillator(), g = M.ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18); g.gain.setValueAtTime(0.3 * T.kick, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(g); g.connect(M.master); o.start(t); o.stop(t + 0.3); }
}
function schedule() {
  if (!M.on || M.ctx.state !== 'running') { if (M.ctx) M.next = Math.max(M.next, M.ctx.currentTime + 0.1); return; }
  if (M.next < M.ctx.currentTime) M.next = M.ctx.currentTime + 0.05;
  while (M.next < M.ctx.currentTime + 0.3) {
    playStep(M.step, M.next); M.next += 60 / M.bpm / 4; M.step++;
    if (M.step % 64 === 0) { if (Math.random() < 0.7) newSection(); if (Math.random() < 0.3) M.root = clamp(M.root + pick([-5, -2, 2, 5]), 43, 54); }
    else if (M.step % 16 === 0) M.arp[Math.floor(rand(0, 16))] = Math.random() < 0.6 ? Math.floor(rand(0, 10)) : null;
  }
}
function chime(effect) {                                                        // 遇見時的一小段隨機琶音
  if (!M.on) return; const t = M.ctx.currentTime + 0.05, scale = effect === 'hurt' || effect === 'halt' ? MINOR : MAJOR;
  const up = effect === 'hurt' ? -1 : 1; let n = effect === 'hurt' ? 9 : Math.floor(rand(3, 6));
  for (let i = 0; i < 4; i++) { tone(t + i * 0.16, M.root + 24 + scale[n % 5] + 12 * Math.floor(n / 5), 'sine', 1.2, 0.14, { wet: 0.6 }); n = clamp(n + up * Math.ceil(rand(0, 2)), 0, 11); }
}
function footstep() { if (M.on && M.ctx.state === 'running') hit(M.ctx.currentTime, 0.07, 0.12, 'bandpass', seasonIdx === 3 ? 450 : 800); }
function setMusic(on) {
  try { if (!M.ctx) initMusic(); M.ctx.resume(); M.on = on; M.master.gain.setTargetAtTime(on ? MUSIC_GAIN : 0, M.ctx.currentTime, 0.3); }
  catch (e) { M.on = false; toast('這個環境無法播放聲音'); }
  if (window.__onMusic) window.__onMusic(M.on);
}



/* ═════════════════════ 個案影片核心：旁白時間軸驅動 ═════════════════════
   每一段旁白是一個 mp3；畫面所有事件都以「目前播到第幾秒」決定，可以暫停、拖曳、單段分享。
   - 走路：依停頓表算出的距離函數 dist(t)；物件在指定的那一句話開始時走到主角身邊。
   - 同學：說話前從前方走來，走在主角旁邊，說話時舉手；說完一陣子後停下，主角繼續往前。
   - 圖卡：真實照片與資料圖以紀錄片的方式跳出來，附上出處。 */
Object.assign(ICONS, {
  prev: '..........#....#...#...##...#..###...#.####...#..###...#...##...#....#...........',
  next: '...........#....#...##...#...###..#...####.#...###..#...##...#...#....#..........',
  list: '.........#.#######.........#.#######.........#.#######.........#.#######.........',
  cc: '.........##########.......##.##.##.##.#..#..##.##.##.##.......##########.........',
  auto: '...........####....#....#..#......#.#....###.#.....#...#.........####............',
  cam: '..................#####...##...#..###...#.####...#..###...#...######...#.........',
});
const SERIES = window.SERIES, CUES = window.CUES, TL = window.TL, MEDIA = window.MEDIA || {}, CARDS = window.CARDS;
const SEASON_WX = ['clear', 'clear', 'cloudy', 'clear', 'clear', 'clear'];
const STU = {                                                     // 三位同學的固定造型（去識別，只用顏色區分）
  A: { type: 'adult', female: true, s: 0.98, w: 0.95, shirt: X.teal, pants: C.N, skin: C.P, hair: C.N, style: 'long' },
  B: { type: 'adult', female: false, s: 1.04, w: 1.05, shirt: X.gold, pants: X.slate, skin: X.tan, hair: C.N, style: 'short' },
  C: { type: 'adult', female: true, s: 0.95, w: 0.95, shirt: X.plum, pants: C.B, skin: C.P, hair: X.slate, style: 'bun' },
  D: { type: 'adult', female: true, s: 0.97, w: 0.96, shirt: C.N, pants: C.N, skin: C.P, hair: C.N, style: 'bun' },        // C 銀行主管 A：深色套裝
  E: { type: 'adult', female: false, s: 1.05, w: 1.04, shirt: X.slate, pants: C.N, skin: X.tan, hair: C.N, style: 'short' },  // C 銀行主管 B：深灰西裝
};
const WHO_NAME = { A: '同學', B: '同學', C: '同學', D: '主管', E: '主管' };
const P = { i: 0, id: null, tl: null, cues: [], T: 0, lastT: 0, playing: false, ended: false, cc: true, auto: true, rec: true,
  prof: null, props: [], walkers: [], cards: [], fx: [], stops: [], glanceT: [], countdown: 0 };
try { const s = JSON.parse(localStorage.getItem('casewalk.v1') || '{}'); if (s.cc === false) P.cc = false; if (s.auto === false) P.auto = false; } catch (e) { /* 無法儲存時用預設值 */ }
function saveSet() { try { localStorage.setItem('casewalk.v1', JSON.stringify({ cc: P.cc, auto: P.auto, cam: CAM.mode })); } catch (e) { /* 忽略 */ } }
const audio = new Audio(); audio.preload = 'auto';
const lineAt = (i) => P.tl.lines[Math.max(0, Math.min(P.tl.lines.length - 1, i))];

/* ───────────── 走路的距離函數：遇到「停下來」的句子就停 ───────────── */
function buildProfile() {
  const dt = 0.05, n = Math.ceil((P.tl.dur + 30) / dt), d = new Float32Array(n + 1), v = new Float32Array(n + 1);
  const win = P.stops;
  for (let k = 0; k <= n; k++) {
    const t = k * dt; let f = smooth(0.2, 2.2, t);                                 // 開場先站一下再起步
    for (const [a, b] of win) f = Math.min(f, 1 - smooth(a - 1.0, a, t) * (1 - smooth(b, b + 1.1, t)));
    v[k] = BASE * f; if (k) d[k] = d[k - 1] + (v[k] + v[k - 1]) / 2 * dt;
  }
  P.prof = { dt, d, v, n };
}
const distAt = (t) => { const p = P.prof, x = clamp(t / p.dt, 0, p.n), k = Math.floor(x), f = x - k; return k >= p.n ? p.d[p.n] + (t - p.n * p.dt) * BASE : p.d[k] * (1 - f) + p.d[k + 1] * f; };
const speedAt = (t) => { const p = P.prof, k = clamp(Math.round(t / p.dt), 0, p.n); return p.v[k]; };

/* ───────────── 迎面而來的方塊物件 ───────────── */
const { N, B: BL, L: LB, P: PK, W: WH, O: OR } = C;
const ROADX = (side, half) => side * (ROAD_W / 2 + (side < 0 ? 2.4 : 1.0) + half);   // 左側先讓出兩條人行路線
function arrow(x, y, w, dir, col) { const b = [[x, y, 0, w, 0.36, 0.08, col]]; b.push([x + dir * (w / 2 + 0.1), y + 0.06, 0, 0.2, 0.24, 0.08, col]); return b; }
const PROPS = {
  billboard: () => ({ boxes: [[-1.9, 0, 0, 0.18, 4.2, 0.18, N], [1.9, 0, 0, 0.18, 4.2, 0.18, N], [0, 2.3, 0.02, 4.6, 1.9, 0.16, WH], [0, 2.22, 0, 4.8, 0.08, 0.2, N], [0, 4.2, 0, 4.8, 0.08, 0.2, N], [-2.1, 4.25, 0, 0.3, 0.3, 0.2, OR]], half: 0.3, along: true, hx: 2.5, labels: [[0, 3.25, 0.2]] }),
  fork2: () => ({ boxes: [[0, 0, 0, 0.4, 0.1, 0.4, N], [0, 0, 0, 0.14, 3.6, 0.14, N], ...arrow(-0.9, 3.0, 1.6, -1, BL), ...arrow(0.9, 2.4, 1.6, 1, OR)], half: 0.3, along: true, hx: 1.9, labels: [[-0.9, 3.55, 0.1], [0.9, 2.95, 0.1]] }),
  fork3: () => ({ boxes: [[0, 0, 0, 0.4, 0.1, 0.4, N], [0, 0, 0, 0.14, 4.2, 0.14, N], ...arrow(-0.9, 3.6, 1.6, -1, N), ...arrow(0.9, 3.0, 1.6, 1, BL), ...arrow(-0.9, 2.4, 1.6, -1, OR)], half: 0.3, along: true, hx: 1.9, labels: [[-0.9, 4.1, 0.1], [0.9, 3.5, 0.1], [-0.9, 2.9, 0.1]] }),
  intercom: () => ({ boxes: [[0, 0, 0, 0.16, 1.15, 0.16, N], [0, 1.15, 0, 0.7, 1.0, 0.24, LB], [0, 1.72, 0.13, 0.42, 0.3, 0.02, N], ...[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => [-0.14 + c * 0.14, 1.28 + r * 0.12, 0.13, 0.08, 0.06, 0.02, r === 0 && c === 1 ? OR : BL])), [0.26, 1.2, 0.13, 0.06, 0.6, 0.02, N]], half: 0.2, along: true, hx: 0.5 }),
  bubble: () => ({ boxes: [[0, 1.6, 0, 2.4, 1.3, 0.3, X.mint], [0, 1.45, 0, 2.6, 1.0, 0.3, X.mint], [-0.6, 1.1, 0, 0.5, 0.5, 0.3, X.mint], [-0.85, 0.8, 0, 0.3, 0.35, 0.3, X.mint], [-0.6, 1.95, 0.16, 1.2, 0.12, 0.02, WH], [0.1, 1.7, 0.16, 1.6, 0.12, 0.02, WH], [-0.1, 1.45, 0.16, 1.2, 0.12, 0.02, WH]], half: 0.2, along: true, hx: 1.5, float: 1, labels: [[0, 3.2, 0.2]] }),
  tower: () => ({ boxes: [[0, 0, 0, 3.0, 1.2, 2.4, N], [0, 1.2, 0, 2.7, 1.1, 2.2, BL], [0, 2.3, 0, 2.4, 1.0, 2.0, LB], [0, 3.3, 0, 2.0, 0.9, 1.8, OR], ...[0, 1, 2, 3].map((k) => [0, 0.45 + k * 1.08, 1.12 - k * 0.1, 2.4 - k * 0.35, 0.12, 0.04, WH])], half: 1.3, layers: 4 }),
  gantry: () => ({ boxes: [[-4.2, 0, 0, 0.3, 6.0, 0.3, N], [4.2, 0, 0, 0.3, 6.0, 0.3, N], [0, 5.4, 0, 9.0, 0.35, 0.4, N], [0, 5.05, 0, 8.6, 0.12, 0.3, BL], ...[-2.2, -0.8, 0.8, 2.2].map((x) => [x, 4.65, 0.12, 0.5, 0.4, 0.3, LB]), ...[-1.5, 1.5].map((x) => [x, 4.75, 0.2, 0.26, 0.2, 0.14, OR])], half: 0, center: true }),
  rope: () => ({ boxes: [...[-2.2, -1.6, -1.0].flatMap((x, k) => person({ shirt: BL, pants: N }).map(([a, b, c, ...r]) => [a + x, b, c, ...r])), ...[1.0, 1.6, 2.2].flatMap((x) => person({ shirt: OR, pants: N }).map(([a, b, c, ...r]) => [a + x, b, c, ...r])), [0, 1.05, 0.12, 4.8, 0.06, 0.06, X.tan], [0, 0.9, 0.12, 0.08, 0.3, 0.08, OR]], half: 0.5, along: true, hx: 2.7, labels: [[-1.6, 2.3, 0.2], [1.6, 2.3, 0.2]] }),
  hospital: () => { const b = [[0, 0, 0, 6.4, 5.4, 3.2, WH], [0, 5.4, 0, 6.6, 0.25, 3.4, N], [0, 5.65, 0, 1.4, 0.9, 0.3, OR], [0, 5.95, 0.16, 0.9, 0.3, 0.04, WH], [0, 5.83, 0.16, 0.3, 0.55, 0.04, WH], [0, 0, 1.62, 1.2, 1.6, 0.06, BL]];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { if (r === 0 && (c === 3 || c === 4)) continue; b.push([-2.8 + c * 0.8, 1.2 + r * 1.0, 1.62, 0.5, 0.6, 0.04, (r === 2 && c === 1) || (r === 1 && c === 6) ? OR : PK]); }
    return { boxes: b, half: 1.7, lit: true }; },
  stall: () => ({ boxes: [[0, 0, 0, 3.0, 1.0, 1.2, BL], [0, 1.0, 0, 3.2, 0.08, 1.4, N], [-1.45, 1.0, 0.5, 0.1, 1.5, 0.1, N], [1.45, 1.0, 0.5, 0.1, 1.5, 0.1, N], ...[0, 1, 2, 3, 4, 5].map((k) => [-1.35 + k * 0.54, 2.5, 0.55, 0.54, 0.35, 1.0, k % 2 ? WH : OR]), [0, 2.9, -0.3, 1.8, 0.8, 0.1, N], [0, 3.0, -0.24, 1.5, 0.6, 0.04, WH], [-0.8, 1.08, 0.2, 0.4, 0.2, 0.4, LB], [0.7, 1.08, 0.2, 0.5, 0.25, 0.4, PK]], half: 0.7, book: true, labels: [[0, 3.75, 0]] }),
  datacenter: () => { const b = [[0, 0, 0, 11, 4.0, 7, PK], [0, 4.0, 0, 11.2, 0.2, 7.2, N], ...[-4, -2, 0, 2, 4].map((x) => [x, 4.2, 0, 1.4, 0.9, 1.4, LB]), ...[-4, -2, 0, 2, 4].map((x) => [x, 5.1, 0, 1.0, 0.1, 1.0, N])];
    for (let c = 0; c < 9; c++) b.push([-4.4 + c * 1.1, 1.4, 3.52, 0.5, 1.6, 0.04, c % 3 === 1 ? BL : WH]); b.push([4.9, 0, 3.52, 0.9, 2.2, 0.06, N]); return { boxes: b, half: 3.6 }; },
  cable: () => { const reel = (x, col) => [[x, 0, 0, 0.2, 1.6, 1.6, N], [x + 0.9, 0, 0, 0.2, 1.6, 1.6, N], [x + 0.45, 0.3, 0, 0.75, 1.0, 1.0, col], [x + 0.45, 0.4, 0, 0.75, 0.8, 1.2, col], [x + 0.45, 0.2, 0, 0.75, 1.2, 0.8, col]];
    return { boxes: [...reel(-2.0, OR), ...reel(-0.4, BL), ...reel(1.2, N), [3.0, 0, 0, 0.2, 2.6, 0.2, N], [3.0, 2.6, 0, 0.9, 0.5, 0.1, OR]], half: 0.8, along: true, hx: 3.3 }; },
  glasses: () => ({ boxes: [[0, 0, 0, 0.5, 0.15, 0.5, N], [0, 0, 0, 0.12, 2.2, 0.12, N], [-0.75, 2.2, 0, 1.2, 0.12, 0.12, N], [-0.75, 2.98, 0, 1.2, 0.12, 0.12, N], [-1.32, 2.2, 0, 0.12, 0.9, 0.12, N], [-0.18, 2.2, 0, 0.12, 0.9, 0.12, N], [0.75, 2.2, 0, 1.2, 0.12, 0.12, N], [0.75, 2.98, 0, 1.2, 0.12, 0.12, N], [1.32, 2.2, 0, 0.12, 0.9, 0.12, N], [0.18, 2.2, 0, 0.12, 0.9, 0.12, N], [0, 2.75, 0, 0.36, 0.1, 0.1, N], [-0.75, 2.32, 0, 1.0, 0.66, 0.04, LB], [0.75, 2.32, 0, 1.0, 0.66, 0.04, LB], [-1.32, 2.9, -0.8, 0.1, 0.1, 1.6, N], [1.32, 2.9, -0.8, 0.1, 0.1, 1.6, N], [-1.45, 2.85, 0.1, 0.16, 0.16, 0.1, OR]], half: 0.4, along: true, hx: 1.6 }),
  finale: () => ({ boxes: [[-4.2, 0, 0, 0.22, 5.8, 0.22, N], [4.2, 0, 0, 0.22, 5.8, 0.22, N], [0, 3.2, 0.02, 8.0, 2.4, 0.16, WH], [0, 3.1, 0, 8.4, 0.1, 0.2, N], [0, 5.6, 0, 8.4, 0.1, 0.2, N], [4.5, 5.6, 0, 0.36, 0.36, 0.2, OR]], half: 0.3, along: true, center: true, hx: 0, labels: [[0, 4.4, 0.2]], big: true }),
  flags: () => ({ boxes: [[-1.4, 0, 0, 0.12, 4.0, 0.12, N], [-0.75, 3.0, 0, 1.2, 0.8, 0.06, BL], [1.4, 0, 0, 0.12, 4.0, 0.12, N], [2.05, 3.0, 0, 1.2, 0.8, 0.06, OR], [-0.6, 3.3, 0.04, 0.5, 0.2, 0.02, WH], [2.2, 3.3, 0.04, 0.5, 0.2, 0.02, WH]], half: 0.3, along: true, hx: 2.4, wave: true }),
  // ── BMW 集的物件 ──
  plate: () => {                                                                   // 真實人物：深色剪影＋名牌，不做肖像
    const fig = person({ shirt: N, pants: N, hair: N, skin: N }).map(([a, b, c, ...r]) => [a - 0.75, b, c, ...r]);
    return { boxes: [...fig, [0.55, 0, 0, 0.1, 1.5, 0.1, N], [0.55, 1.5, 0.02, 1.9, 0.95, 0.1, WH], [0.55, 1.5, 0, 1.98, 0.06, 0.12, N], [0.55, 2.45, 0, 1.98, 0.06, 0.12, N], [-0.45, 2.42, 0, 0.14, 0.14, 0.14, OR]], half: 0.3, along: true, hx: 1.6, labels: [[0.55, 2.2, 0.15], [0.55, 1.82, 0.15]], small: true };
  },
  islands: () => { const b = []; [[-1.9, 0, BL], [0, 0.6, LB], [1.9, -0.2, X.mint]].forEach(([x, z, col]) => { b.push([x, 0, z, 1.5, 0.35, 1.3, col], [x, 0.35, z, 1.1, 0.2, 0.9, col], [x - 0.2, 0.55, z, 0.4, 0.7, 0.4, WH], [x + 0.25, 0.55, z, 0.3, 0.45, 0.3, OR]); }); return { boxes: b, half: 0.8, along: true, hx: 2.8, labels: [[0, 2.0, 0.3]] }; },
  gates3: () => { const b = []; [0, -7, -14].forEach((z, k) => { const col = [N, BL, OR][k]; b.push([-3.6, 0, z, 0.3, 5.2, 0.3, col], [3.6, 0, z, 0.3, 5.2, 0.3, col], [0, 4.7, z, 7.6, 0.6, 0.35, col], [0, 4.85, z + 0.2, 2.2, 0.36, 0.04, WH]); }); return { boxes: b, half: 0, center: true, labels: [[0, 5.9, 0], [0, 5.9, -7], [0, 5.9, -14]] }; },
  queue: () => { const b = [[0, 0, 0, 1.6, 2.2, 1.4, BL], [0, 2.2, 0, 1.8, 0.12, 1.6, N], [0, 1.0, 0.71, 0.9, 0.6, 0.04, WH]];
    for (let k = 0; k < 9; k++) b.push(...person({ shirt: [LB, PK, X.tan, X.grey][k % 4], pants: N }).map(([a, y, c, ...r]) => [a + 1.6 + k * 0.9, y, c, ...r]));
    return { boxes: b, half: 0.9, labels: [[0, 3.0, 0], [5.2, 2.6, 0]] }; },
  workshop: () => ({ boxes: [[0, 0, 0, 4.0, 0.9, 1.2, N], [0, 0.9, 0, 4.2, 0.08, 1.4, LB], ...[-1.5, -0.7, 0.1, 0.9].map((x) => [x, 0.98, 0, 0.5, 0.35, 0.5, WH]), [1.6, 0.98, 0, 0.6, 0.6, 0.6, OR], [-1.9, 0, 0.9, 0.5, 1.9, 0.5, BL], [-1.9, 1.9, 0.9, 0.7, 0.5, 0.6, LB], ...person({ shirt: X.teal, pants: N }).map(([a, y, c, ...r]) => [a + 1.2, y, c + 1.0, ...r])], half: 1.0, labels: [[-1.0, 2.9, 0], [1.2, 2.9, 0]] }),
  carbox: () => { const b = [[0, 0.35, 0, 4.2, 0.7, 1.8, WH], [0.1, 1.05, 0, 2.4, 0.65, 1.6, LB], ...[-1.4, 1.4].flatMap((x) => [[x, 0, 0.9, 0.7, 0.7, 0.2, N], [x, 0, -0.9, 0.7, 0.7, 0.2, N]])];
    const cols = [OR, BL, X.mint, X.gold, X.plum, PK];
    for (let k = 0; k < 12; k++) b.push([-1.6 + (k % 6) * 0.62, 1.25 + Math.floor(k / 6) * 0.42, 0.95, 0.34, 0.3, 0.06, cols[k % 6]]);
    for (let k = 0; k < 6; k++) b.push([-1.3 + k * 0.5, 2.4 + (k % 2) * 0.25, 0.9, 0.06, 0.06, 0.06, N]);
    return { boxes: b, half: 0.3, along: true, hx: 2.4, labels: [[0, 3.4, 0.2], [0, 3.0, 0.2]] }; },
  balance: () => ({ boxes: [[-3.4, 0, 0, 0.26, 5.6, 0.26, N], [3.4, 0, 0, 0.26, 5.6, 0.26, N], [0, 5.6, 0, 7.2, 0.24, 0.3, N], [0, 5.3, 0, 0.5, 0.5, 0.5, OR], [-2.1, 4.1, 0, 0.06, 1.5, 0.06, N], [2.1, 4.5, 0, 0.06, 1.1, 0.06, N], [-2.1, 3.9, 0, 1.6, 0.14, 1.0, BL], [2.1, 4.3, 0, 1.6, 0.14, 1.0, OR]], half: 0, center: true, labels: [[-2.1, 3.4, 0], [2.1, 3.8, 0]] }),
  stations4: () => { const b = []; [0, 3.2, 6.4, 9.6].forEach((x, k) => b.push([x, 0, 0, 0.14, 2.6, 0.14, N], [x, 2.6, 0, 2.4, 1.0, 0.12, k === 1 ? OR : WH], [x, 2.55, 0, 2.5, 0.06, 0.16, N])); return { boxes: b, half: 0.3, labels: [[0, 3.1, 0], [3.2, 3.1, 0], [6.4, 3.1, 0], [9.6, 3.1, 0]] }; },
  stampdoor: () => { const b = [[-3.2, 0, 0, 0.4, 5.0, 0.4, N], [3.2, 0, 0, 0.4, 5.0, 0.4, N], [0, 4.6, 0, 6.8, 0.8, 0.4, N]];
    [[-2.4, 3.2], [-1.6, 3.7], [1.8, 3.5], [2.5, 2.8], [-2.6, 2.3], [2.3, 4.0]].forEach(([x, y], k) => b.push([x, y, 0.22, 0.5, 0.5, 0.04, k % 2 ? OR : X.pink]));
    for (let k = 0; k < 6; k++) b.push(...person({ shirt: [LB, PK, X.tan][k % 3], pants: N }).map(([a, y, c, ...r]) => [a + (k % 2 ? 0.5 : -0.5), y, c + 1.4 + Math.floor(k / 2) * 0.9, ...r]));
    return { boxes: b, half: 0, center: true, labels: [[0, 5.7, 0]] }; },
  committee: () => { const b = [[0, 0.75, 0, 4.2, 0.1, 1.4, WH], ...[-1.9, 1.9].flatMap((x) => [[x, 0, 0.6, 0.1, 0.75, 0.1, N], [x, 0, -0.6, 0.1, 0.75, 0.1, N]])];
    for (let k = 0; k < 4; k++) { b.push([-1.5 + k, 0.85, 0.35, 0.5, 0.12, 0.35, OR], [-1.5 + k, 0.85, -0.35, 0.5, 0.12, 0.35, OR]); b.push(...person({ shirt: [N, BL, X.slate, X.plum][k], pants: N, pose: 'sit' }).map(([a, y, c, ...r]) => [a - 1.5 + k, y, c - 1.1, ...r])); }
    return { boxes: b, half: 1.2, labels: [[0, 2.6, 0]] }; },
  subway: () => ({ boxes: [[-3.8, 0, 0, 0.4, 4.6, 1.2, N], [3.8, 0, 0, 0.4, 4.6, 1.2, N], [0, 4.2, 0, 8.0, 0.7, 1.2, N], [-2.2, 4.2, 0.62, 1.0, 0.7, 0.04, BL], [0.0, 4.2, 0.62, 1.0, 0.7, 0.04, OR], [2.2, 4.2, 0.62, 1.0, 0.7, 0.04, X.mint], [3.8, 4.9, 0, 1.0, 1.0, 0.3, BL], [3.8, 5.15, 0.16, 0.5, 0.5, 0.04, WH]], half: 0, center: true }),
  stairs3: () => ({ boxes: [[-1.6, 0, 0, 1.5, 0.7, 1.6, LB], [0, 0, 0, 1.5, 1.4, 1.6, BL], [1.6, 0, 0, 1.5, 2.1, 1.6, OR], [1.6, 2.1, 0, 0.08, 1.2, 0.08, N], [1.85, 3.0, 0, 0.5, 0.3, 0.04, OR]], half: 0.8, along: true, hx: 2.4, labels: [[-1.6, 1.2, 0.9], [0, 1.9, 0.9], [1.6, 2.6, 0.9]] }),
  shelf: () => { const b = [[-1.6, 0, 0, 0.12, 3.0, 0.8, N], [1.6, 0, 0, 0.12, 3.0, 0.8, N], [0, 1.0, 0, 3.3, 0.1, 0.8, N], [0, 2.0, 0, 3.3, 0.1, 0.8, N], [0, 3.0, 0, 3.3, 0.1, 0.8, N]];
    for (let k = 0; k < 8; k++) b.push([-1.3 + k * 0.37, 1.1, 0, 0.3, 0.75, 0.6, k % 2 ? BL : N]);
    [[-1.0, 2.1, 0.3, 0.6], [-0.2, 2.1, 0.45, 0.3], [0.6, 2.1, 0.35, 0.5], [1.2, 2.1, 0.3, 0.7]].forEach(([x, y, w, h], k) => b.push([x, y, 0, w + 0.2, h, 0.6, [WH, X.gold, PK, X.mint][k]]));
    return { boxes: b, half: 0.5, along: true, hx: 1.8, labels: [[0, 0.65, 0.5], [0, 2.95, 0.5]] }; },
  signal: () => ({ boxes: [[0, 0, 0, 0.16, 3.2, 0.16, N], [0, 3.2, 0, 0.6, 1.6, 0.4, N], [0, 4.25, 0.21, 0.36, 0.36, 0.04, PK], [0, 3.75, 0.21, 0.36, 0.36, 0.04, PK], [0, 3.3, 0.21, 0.36, 0.36, 0.04, X.mint]], half: 0.3, along: true, hx: 0.6, labels: [[0, 5.2, 0.2]] }),
  scale: () => PROPS.balance(),
  // ── Altana 集的物件 ──
  container: () => { const b = [[0, 0, 0, 3.6, 1.7, 1.6, BL], [0, 1.7, 0, 3.7, 0.08, 1.7, N]];
    for (let k = 0; k < 9; k++) b.push([-1.6 + k * 0.4, 0.15, 0.81, 0.08, 1.4, 0.04, N]);
    b.push([1.2, 0.5, 0.83, 0.7, 0.5, 0.03, WH], [1.2, 0.62, 0.85, 0.4, 0.22, 0.02, OR]);
    return { boxes: b, half: 0.3, along: true, hx: 2.0, labels: [[0, 2.5, 0.2], [0, 2.1, 0.2]] }; },
  container6: () => { const b = [[0, 0, 0, 3.6, 1.7, 1.6, LB], [0, 1.7, 0, 3.7, 0.08, 1.7, N]];
    for (let k = 0; k < 6; k++) b.push([-1.25 + k * 0.5, 2.0 + (k % 2) * 0.12, 0, 0.42, 0.42, 0.42, k < 4 ? X.mint : X.grey], [-1.25 + k * 0.5, 0.7, 0.81, 0.36, 0.36, 0.04, k < 4 ? X.mint : X.grey]);
    return { boxes: b, half: 0.3, along: true, hx: 2.0, labels: [[-0.5, 3.0, 0.2], [0.9, 2.7, 0.2]] }; },
  scope: () => ({ boxes: [[0, 0, 0, 0.12, 2.2, 0.12, N], [-0.5, 0, 0.3, 0.1, 2.0, 0.1, N], [0.5, 0, 0.3, 0.1, 2.0, 0.1, N], [0, 2.2, 0.2, 0.5, 0.5, 2.2, BL], [0, 2.25, 1.35, 0.7, 0.7, 0.2, N], [0, 2.3, 1.46, 0.5, 0.5, 0.02, LB], [0, 2.3, -0.95, 0.3, 0.3, 0.3, N]], half: 0.4, along: true, hx: 0.8, labels: [[0, 3.3, 0.2]] }),
  stack: () => { const b = []; const cols = [BL, OR, LB, N, X.mint, BL];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) b.push([c * 1.7 - 0.85, r * 1.3, 0, 1.6, 1.25, 3.4, cols[(r * 2 + c) % 6]]);
    b.push([0, 3.9, 0, 0.2, 2.6, 0.2, N], [0.9, 6.3, 0, 2.0, 0.2, 0.2, N], [1.7, 5.4, 0, 0.08, 0.9, 0.08, N]);
    return { boxes: b, half: 1.8, labels: [[0, 7.0, 0]] }; },
  passport: () => ({ boxes: [[0, 0, 0, 0.14, 1.8, 0.14, N], [0, 1.8, 0, 1.6, 2.1, 0.16, N], [0, 1.95, 0.09, 1.4, 1.8, 0.02, BL], [0, 3.0, 0.11, 0.6, 0.6, 0.02, X.gold], [0, 2.3, 0.11, 1.0, 0.08, 0.02, WH], [0, 2.15, 0.11, 0.8, 0.08, 0.02, WH]], half: 0.3, along: true, hx: 1.0, float: 1, labels: [[0, 4.4, 0.2]] }),
  scanner: () => ({ boxes: [[-3.0, 0, 0, 0.5, 4.6, 1.6, N], [3.0, 0, 0, 0.5, 4.6, 1.6, N], [0, 4.2, 0, 6.5, 0.6, 1.6, N], [0, 4.05, 0, 5.5, 0.12, 1.2, X.mint], [-2.72, 1.0, 0, 0.06, 2.6, 1.0, X.mint], [2.72, 1.0, 0, 0.06, 2.6, 1.0, X.mint], [0, 4.25, 0.82, 1.6, 0.4, 0.04, WH]], half: 0, center: true, labels: [[0, 5.3, 0]] }),
  rings: () => { const b = []; const ring = (r, h, col, th) => { const n = Math.max(12, Math.round(r * 5)); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; b.push([Math.cos(a) * r, 0, Math.sin(a) * r, th, h, th, col]); } };
    ring(7.5, 0.6, LB, 0.9); ring(5.0, 1.6, BL, 0.9); b.push([0, 0, 0, 2.4, 4.6, 2.4, N], [0, 4.6, 0, 1.2, 1.4, 1.2, OR]);
    return { boxes: b, half: 0.3, along: true, hx: 8.2, labels: [[0, 6.6, 0], [-5.0, 2.4, 0.5], [-7.5, 1.4, 0.5]] }; },
};
const propLayer = document.createElement('div'); propLayer.className = 'plabels'; document.body.appendChild(propLayer);
function makeProp(cue, line) {
  const spec = PROPS[cue.model](), side = cue.side === 0 ? 0 : (cue.side || 1);
  const g = new THREE.Group(), m = new THREE.Mesh(buildVox(spec.boxes), voxMat); g.add(m);
  if (!spec.center && !spec.along) m.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;   // 正面朝向道路；along 的物件正面朝向走來的人
  let book = null; if (spec.book) { book = new THREE.Mesh(buildVox([[-0.32, 0, 0, 0.6, 0.08, 0.8, OR], [0.32, 0, 0, 0.6, 0.08, 0.8, OR], [-0.3, 0.08, 0, 0.54, 0.04, 0.72, WH], [0.3, 0.08, 0, 0.54, 0.04, 0.72, WH], [0, 0.02, 0, 0.06, 0.12, 0.8, N]]), voxMat); g.add(book); }
  const x = spec.center ? 0 : ROADX(side, spec.along ? spec.hx : spec.half);
  const t0 = line.t0, t1 = lineAt(cue.i + (cue.until || 0)).t1;
  const arrive = t0 + Math.min(2.6, (line.t1 - line.t0) * 0.35) + (cue.lead || 0);
  const labels = (spec.labels || []).map((p, k) => { const el = document.createElement('div'); el.className = 'plabel' + (spec.big ? ' big' : '') + (spec.small ? ' sm' : ''); el.textContent = (cue.label || '').split('｜')[k] || ''; propLayer.appendChild(el); return { el, p }; }).filter((o) => o.el.textContent);
  return { cue, spec, g, mesh: m, book, side, x, D: distAt(arrive), arrive, t0, t1: Math.max(t1, arrive + 3), labels, shown: false };
}
function updateProp(pr, T) {
  const z = -(pr.D - distAt(T)), vis = z > -46 && z < NEAR;
  if (vis && !pr.shown) { world.add(pr.g); pr.shown = true; pr.g.position.set(pr.x, 0, z); pr.ob = addObst(pr.g); } else if (!vis && pr.shown) { world.remove(pr.g); pr.shown = false; dropObst(pr.ob); }
  const fl = 0;                                                                          // 會飄的物件只在原地上下浮動，不橫掃、不穿過電線
  const rise = smooth(-46, -30, z);
  pr.g.position.set(pr.x, (pr.spec.float ? 0.6 + Math.sin(T * 1.6) * 0.15 + fl : 0), z);
  pr.g.scale.set(1, Math.max(0.02, rise), 1);
  if (pr.book) { pr.book.position.set(0, 4.3 + Math.sin(T * 2) * 0.2, 0.4); pr.book.rotation.y = T * 0.8; pr.book.rotation.z = Math.sin(T * 1.3) * 0.2; }
  const on = T > pr.t0 - 0.4 && T < pr.t1 + 1.5 && z > -30 && z < 9;
  for (const o of pr.labels) {
    if (!on) { o.el.classList.remove('show'); continue; }
    const gy = o.p[1] * rise + pr.g.position.y, gz = pr.g.position.z;
    const lp = pr.spec.center || pr.spec.along ? _v.set(pr.x + o.p[0], gy, gz + o.p[2]) : _v.set(pr.x + (pr.side < 0 ? o.p[2] : -o.p[2]), gy, gz + o.p[0] * (pr.side < 0 ? -1 : 1));
    worldToScreen(lp, o.el); o.el.classList.add('show');
  }
}
// 世界座標轉螢幕位置（含道路彎曲的位移）
function bendPos(v) {
  const RW = 0.005235988, rX = (s) => 14 * Math.sin(s * RW * 3) + 6 * Math.sin(s * RW * 5 + 1.3) + 3 * Math.sin(s * RW * 11 + 0.4);
  const rDX = (s) => RW * (42 * Math.cos(s * RW * 3) + 30 * Math.cos(s * RW * 5 + 1.3) + 33 * Math.cos(s * RW * 11 + 0.4));
  const rY = (s) => 2.4 * Math.sin(s * RW * 4 + 0.7) + 1.1 * Math.sin(s * RW * 9) + 0.5 * Math.sin(s * RW * 17 + 2);
  const u = bendU.uDist.value, ahead = -v.z, rs = u + ahead;
  v.x += rX(rs) - rX(u) - rDX(u) * ahead; v.y += rY(rs) - rY(u); return v;
}
function worldToScreen(v, el, dy = 0) {
  bendPos(v); v.project(camera); const W = innerWidth, H = innerHeight;
  el.style.left = `${(v.x * 0.5 + 0.5) * W}px`; el.style.top = `${(-v.y * 0.5 + 0.5) * H + dy}px`; el.style.opacity = v.z < 1 ? '' : '0';
}

/* ───────────── 同學：從前方走來，走在旁邊，說話時舉手 ───────────── */
function planWalkers() {
  const L = P.tl.lines, groups = [];
  L.forEach((l) => { if (l.who === 'S') return; const g = groups.find((x) => x.who === l.who && l.t0 - x.last < 22); if (g) { g.lines.push(l); g.last = l.t1; } else groups.push({ who: l.who, lines: [l], first: l.t0, last: l.t1 }); });
  const used = [[], []];
  return groups.map((g) => {
    const side = 1, ta = g.first - 2.2, tl = g.last + 3.5;                          // 走到身邊、離開的時間
    const lane = used[0].some(([a, b]) => ta < b + 3 && tl > a - 3) ? 1 : 0; used[lane].push([ta, tl]);
    const x = HERO_AT.x + (lane ? 2.15 : 1.1);                                          // 兩條同學路線都在車道右邊
    const a = personActor({ spec: { ...STU[g.who] }, act: 'walk', fixed: false });
    a.fixed = false; a.mover = true; a.act = 'walk'; a.dir = 1;
    const bub = document.createElement('div'); bub.className = 'bubble'; bub.innerHTML = `<b>${WHO_NAME[g.who] || '同學'}</b><span></span>`; propLayer.appendChild(bub);
    return { ...g, side, x, ta, tl, a, bub, D: distAt(ta) + 0.6, shown: false };
  });
}
function updateWalker(w, T, dt) {
  const hz = distAt(T); let z;
  if (T < w.ta) z = -(w.D - hz) - (w.ta - T) * 0.9;                                       // 迎面走來
  else if (T < w.tl) z = -0.6;                                                           // 走在旁邊
  else z = -0.6 + (hz - distAt(w.tl));                                                   // 停下來，主角繼續往前
  const vis = z > -40 && z < NEAR;
  if (vis && !w.shown) { world.add(w.a.obj); w.shown = true; } else if (!vis && w.shown) { world.remove(w.a.obj); w.shown = false; }
  if (!vis) { w.bub.classList.remove('show'); return; }
  const speaking = w.lines.find((l) => T >= l.t0 - 0.3 && T <= l.t1 + 0.4);
  const moving = T < w.ta ? 1 : T < w.tl ? speedAt(T) : 0;
  w.a.speed = Math.max(0.01, T < w.ta ? 0.9 : moving); w.a.mover = moving > 0.05 && !speaking;
  w.a.dir = T < w.ta ? 1 : -1; w.a.baseYaw = T < w.ta ? 0 : Math.PI;
  w.a.update(dt, T, speaking ? HERO_AT : null);
  w.a.obj.position.set(w.x, 0, z);
  if (speaking) { setWords(w.bub.querySelector('span'), speaking.text); worldToScreen(_v.set(w.x, (w.a.top || 1.9) + 0.55, z), w.bub, -8); { const bw = w.bub.offsetWidth, bx = parseFloat(w.bub.style.left) || 0; w.bub.style.left = `${clamp(bx, bw / 2 + 8, innerWidth - bw / 2 - 8)}px`; avoidCards(w.bub); } w.bub.classList.add('show'); }
  else w.bub.classList.remove('show');
}


/* ───────────── 防穿模：路人、動物、同學、車輛與個案物件之間保持距離 ───────────── */
const LANE_IN = 2.45, LANE_OUT = 3.55, SIDE_MIN = { '-1': 4.75, 1: 3.45 };   // 人行路線（左側）與路邊站立的最小距離
const OBST = [];                                                                // 在場的個案物件、投票人群
function addObst(ref, rel) {
  const o = { ref, rel: rel || footRel(ref) }; OBST.push(o);
  const b = obstAbs(o);                                                         // 被物件蓋住的景物先藏起來，下一輪循環再出現
  for (const s of STATIC) if (s.obj.visible && Math.abs(s.obj.position.z - ref.position.z) < 30 && hit2(b, footAbs(s), 0.25)) s.obj.visible = false;
  return o;
}
function dropObst(o) { const k = OBST.indexOf(o); if (k >= 0) OBST.splice(k, 1); }
const obstAbs = (o) => { const p = o.ref.position; return { x0: p.x + o.rel.x0, x1: p.x + o.rel.x1, z0: p.z + o.rel.z0, z1: p.z + o.rel.z1 }; };
const sq = (a, r = a.r || 0.4) => { const p = a.obj.position; return { x0: p.x - r, x1: p.x + r, z0: p.z - r, z1: p.z + r }; };
function agentBlocked(a, m = 0.15) {
  const b = sq(a), z = a.obj.position.z;
  for (const s of STATIC) if (!s.soft && s.obj.visible && Math.abs(s.obj.position.z - z) < 16 && hit2(b, footAbs(s), m)) return true;
  for (const o of OBST) if (hit2(b, obstAbs(o), m)) return true;
  for (const o of amb.list) if (o !== a && !o.lane && o.r && hit2(b, sq(o), m)) return true;
  return false;
}
function fixSpawn(a) {
  const p = a.obj.position, rot = a.obj.rotation.y; a.obj.rotation.y = 0;
  const f = footRel(a.obj); a.obj.rotation.y = rot; a.r = Math.max(-f.x0, f.x1, -f.z0, f.z1, 0.2);
  if (a.rig && a.mover && a.r > 0.52) { a.mover = false; a.act = a.rig.daxian ? 'sway' : pick(['wave', 'look', 'phone', 'stretch', 'dance']); }   // 大體型的人改成站在路邊
  if (a.rig && a.mover) { a.lane = true; p.x = a.dir > 0 ? -(LANE_IN + a.r) : -(LANE_OUT + a.r); return; }
  const side = p.x < 0 ? -1 : 1, base = SIDE_MIN[side] + a.r;
  if (!a.rig) { a.xmin = Math.max(a.xmin || 0, base); a.xmax = Math.max(a.xmax || 0, a.xmin + 4); }
  for (let k = 0; k < 18; k++) { p.x = side * (base + rand(0, k < 9 ? 5 : 12)); if (k) p.z += rand(-2, 2); if (!agentBlocked(a)) break; }
  if (a.rig) a.baseYaw = a.yaw = (side < 0 ? 1 : -1) * rand(0.5, 1.6);
}
function resolveAgents(dz) {
  // 走路的人：守住自己的路線；同方向的人保持距離，不互相穿過
  const lanes = { 1: [], '-1': [] };
  for (const a of amb.list) if (a.lane) { a.obj.position.x = a.dir > 0 ? -(LANE_IN + a.r) : -(LANE_OUT + a.r); lanes[a.dir].push(a); }
  for (const d of [1, -1]) {
    const L = lanes[d].sort((u, v) => (v.obj.position.z - u.obj.position.z) * d);
    for (let i = 1; i < L.length; i++) {
      const lead = L[i - 1], f = L[i], need = lead.r + f.r + 0.3;
      if ((lead.obj.position.z - f.obj.position.z) * d < need) { f.obj.position.z = lead.obj.position.z - d * need; f.speed = Math.min(f.speed, lead.speed); }
    }
  }
  // 站著的人與動物：碰到景物、個案物件或彼此，就退回原處、轉身走開
  for (const a of amb.list) {
    if (a.lane) continue;
    const p = a.obj.position, side = p.x < 0 ? -1 : 1;
    if (a.px !== undefined && agentBlocked(a, 0.05)) {
      if (!a.rig) { p.x = a.px; p.z = a.pz + dz; a.yawT = a.yaw + Math.PI; a.state = 'go'; a.timer = rand(1, 2.5); }
      for (let k = 0; k < 24 && agentBlocked(a, 0.05); k++) p.x += side * 0.5;
    }
    a.px = p.x; a.pz = p.z;
  }
}
// 檢查用：列出這一格畫面裡互相穿過的東西（測試時呼叫 window.__clip()）
function clipReport() {
  const out = [], vis = (o) => o.obj.visible !== false && o.obj.parent;
  const peeps = amb.list.filter(vis).map((a) => ({ n: a.lane ? 'walker' : a.rig ? 'person' : 'animal:' + a.name, b: sq(a), a }));
  for (const w of P.walkers) if (w.shown) peeps.push({ n: 'student', b: sq({ obj: w.a.obj }, 0.42) });
  peeps.push({ n: 'hero', b: { x0: HERO_AT.x - 0.42, x1: HERO_AT.x + 0.42, z0: -0.3, z1: 0.3 } });
  for (const v of amb.veh) { if (!v.f) { const r = v.obj.rotation.y; v.f = footRel(v.obj); } const p = v.obj.position; const b = { x0: p.x + v.f.x0, x1: p.x + v.f.x1, z0: p.z + v.f.z0, z1: p.z + v.f.z1 }; for (const q of peeps) if (hit2(b, q.b)) out.push('vehicle×' + q.n); }
  for (let i = 0; i < peeps.length; i++) for (let j = i + 1; j < peeps.length; j++) if (hit2(peeps[i].b, peeps[j].b, -0.05)) out.push(peeps[i].n + '×' + peeps[j].n);
  for (const q of peeps) { for (const s of STATIC) if (!s.soft && s.obj.visible && hit2(q.b, footAbs(s), -0.05)) out.push(q.n + '×scenery' + (s.pole ? '(pole)' : '')); for (const o of OBST) if (q.n !== 'student' && q.n !== 'hero' && q.n !== 'walker' && hit2(q.b, obstAbs(o), -0.05)) out.push(q.n + '×prop'); }
  for (const o of OBST) for (const s of STATIC) if (s.obj.visible && hit2(obstAbs(o), footAbs(s), -0.05)) out.push('prop×scenery' + (s.pole ? '(pole)' : ''));
  return out;
}
window.__clip = clipReport;

// 對話框不要被紀錄片圖卡蓋住：撞到就往旁邊讓
function avoidCards(el) {
  const bw = el.offsetWidth, bh = el.offsetHeight, x = parseFloat(el.style.left) || 0, y = parseFloat(el.style.top) || 0;
  const box = { l: x - bw / 2, r: x + bw / 2, t: y - bh, b: y }; el.style.visibility = '';
  for (const c of P.cards) {
    if (!c.shown) continue;
    const r = c.el.getBoundingClientRect();
    if (box.r < r.left - 8 || box.l > r.right + 8 || box.b < r.top - 8 || box.t > r.bottom + 8) continue;
    if (innerWidth < 760) { el.style.visibility = 'hidden'; break; }                   // 手機上圖卡占滿寬度：字幕已經有同一句話，對話框先收起來
    const toLeft = r.left - 12 - bw / 2, toRight = r.right + 12 + bw / 2;
    const nx = toLeft >= bw / 2 + 8 && (Math.abs(toLeft - x) <= Math.abs(toRight - x) || toRight > innerWidth - bw / 2 - 8) ? toLeft : toRight;
    if (nx >= bw / 2 + 8 && nx <= innerWidth - bw / 2 - 8) el.style.left = `${nx}px`;
    else el.style.top = `${r.bottom + 12 + bh}px`;
    break;
  }
}
/* ───────────── 特效：資料流出去、智慧流回來；切詞；投票的人群 ───────────── */
const FXN = 160, fxGeo = new THREE.BufferGeometry(), fxPos = new Float32Array(FXN * 3), fxCol = new Float32Array(FXN * 3);
fxGeo.setAttribute('position', new THREE.BufferAttribute(fxPos, 3)); fxGeo.setAttribute('color', new THREE.BufferAttribute(fxCol, 3));
const fxPts = new THREE.Points(fxGeo, bend(new THREE.PointsMaterial({ size: 0.22, map: pMat.map, transparent: true, alphaTest: 0.3, depthWrite: false, vertexColors: true, sizeAttenuation: true })));
fxPts.frustumCulled = false; fxPts.visible = false; layer.add(fxPts);
const cBlue = new THREE.Color(C.B), cOr = new THREE.Color(C.O);
const sliceMesh = []; const sliceGroup = new THREE.Group(); world.add(sliceGroup);
for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(unit, bend(new THREE.MeshLambertMaterial({ color: k % 6 === 5 ? C.O : C.B }))); m.scale.set(0.22, 0.4, 0.3); sliceGroup.add(m); sliceMesh.push(m); }
sliceGroup.visible = false;
function updateFx(T) {
  let ex = null, sl = null;
  for (const f of P.fx) { const on = T >= f.t0 - 0.3 && T <= f.t1 + 1.0; if (!on) continue; if (f.kind === 'export') ex = f; if (f.kind === 'slice') sl = f; }
  fxPts.visible = !!ex;
  if (ex) {
    const u = (T - ex.t0);
    for (let i = 0; i < FXN; i++) {
      const out = i % 2 === 0, ph = ((u * 0.35 + i * 0.6180339) % 1 + 1) % 1, s = out ? ph : 1 - ph;
      const z = -2 - s * 70, x = HERO_AT.x + Math.sin(i * 1.7) * (0.4 + s * 3) + (out ? -0.6 : 0.6), y = 1.6 + Math.sin(i * 2.3 + u) * 0.4 + s * 6;
      fxPos[i * 3] = x; fxPos[i * 3 + 1] = y; fxPos[i * 3 + 2] = z; (out ? cBlue : cOr).toArray(fxCol, i * 3);
    }
    fxGeo.attributes.position.needsUpdate = true; fxGeo.attributes.color.needsUpdate = true;
  }
  sliceGroup.visible = !!sl;
  if (sl) {
    const u = clamp((T - sl.t0) / Math.max(2, sl.t1 - sl.t0), 0, 1), cuts = u < 0.3 ? 1 : u < 0.6 ? 4 : 8;
    sliceMesh.forEach((m, k) => { const piece = Math.floor(k * cuts / 18), gap = (cuts > 1 ? 0.17 : 0); m.position.set(-2.75 + k * 0.24 + piece * gap, 3.3 + Math.sin(T * 2 + piece) * 0.08 * (cuts > 1), 0); });
    sliceGroup.position.set(HERO_AT.x, 0, -5.5);
  }
}
const crowd = [];
function makeCrowd(f) {
  for (let k = 0; k < 12; k++) { const a = personActor({ type: pick(['adult', 'adult', 'teen', 'tall', 'short']), act: 'look', fixed: true }); a.k = k; crowd.push(a); }
  f.crowd = crowd.slice(-12); f.D = distAt(f.t0 + 1.2); f.ref = new THREE.Object3D();
}
function updateCrowd(f, T, dt) {
  const z0 = -(f.D - distAt(T)), vis = z0 > -45 && z0 < NEAR;
  f.ref.position.z = z0;
  if (vis && !f.ob) f.ob = addObst(f.ref, { x0: ROAD_W / 2 + 1.0, x1: ROAD_W / 2 + 3.2, z0: -3.1, z1: 2.7 }); else if (!vis && f.ob) { dropObst(f.ob); f.ob = null; }
  f.crowd.forEach((a, k) => {
    if (vis && !a.on) { world.add(a.obj); a.on = true; } else if (!vis && a.on) { world.remove(a.obj); a.on = false; }
    if (!vis) return;
    const row = Math.floor(k / 6), col = k % 6, x = ROAD_W / 2 + 1.6 + row * 1.0, z = z0 - 2.5 + col * 0.95;
    a.obj.position.set(x, 0, z); a.yaw = a.baseYaw = -1.4;
    const raise = T >= f.t0 && T <= f.t1 + 1.5 && k < f.n;
    a.act = raise ? 'wave' : 'look'; a.update(dt, T, null);
  });
}


/* ───────────── 斷行：用瀏覽器內建的中文斷詞，把詞包成不可拆開的片段 ───────────── */
const SEG = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter('zh-Hant', { granularity: 'word' }) : null;
function wordsHTML(t) { t = String(t || '').replace(/([0-9%])\s+(?=[年月日億萬元塊個次名歲週天])/g, '$1\u00a0').replace(/([年月])\s+(?=[0-9])/g, '$1\u00a0'); if (!SEG) return esc(t); let h = ''; for (const s of SEG.segment(t)) { const w = s.segment; h += (w.length > 1 && /[\u3400-\u9fffA-Za-z0-9]/.test(w)) ? `<span class="w">${esc(w)}</span>` : esc(w); } return h; }
function wrapWords(root) { const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const ns = []; while (tw.nextNode()) ns.push(tw.currentNode); for (const n of ns) { if (!n.nodeValue.trim() || !n.parentElement || n.parentElement.closest('.w,svg,style')) continue; const sp = document.createElement('span'); sp.innerHTML = wordsHTML(n.nodeValue); n.replaceWith(...sp.childNodes); } }
function setWords(el, t) { if (el.dataset.t === t) return; el.dataset.t = t; el.innerHTML = wordsHTML(t); }
window.wrapWords = wrapWords;
/* ───────────── 圖卡：真實照片與資料圖 ───────────── */
const deck = document.getElementById('deck');
function makeCard(cue, line) {
  const el = document.createElement('figure'); el.className = `card side-${cue.side || 'r'}`;
  const t0 = Math.max(line.t0 - 0.2, 4.9), t1 = lineAt(cue.i + (cue.until || 0)).t1 + 0.6;
  if (cue.k === 'doc') {
    const m = MEDIA[cue.img] || { src: `img/${cue.img}.jpg` };
    const fit = cue.fit === 'contain' ? 'contain' : 'cover';
    let style = `object-fit:${fit};`;
    if (cue.focus) { const [x0, y0, x1, y1] = cue.focus; el.dataset.focus = cue.focus.join(','); style = `object-fit:cover;object-position:${((x0 + x1) / 2 * 100).toFixed(0)}% ${((y0 + y1) / 2 * 100).toFixed(0)}%;`; }
    el.classList.add('doc'); if (m.wide) el.classList.add('wide');
    el.innerHTML = `<div class="ph"><img src="${m.src}" alt="${esc(cue.cap)}" style="${style}" loading="eager"></div><figcaption><span class="cap">${esc(cue.cap)}</span><span class="src">${esc(cue.src)}</span></figcaption>`;
  } else {
    el.classList.add('info', `k-${cue.kind}`);
    el.innerHTML = CARDS[cue.kind] ? CARDS[cue.kind](cue) : `<div class="ct">${esc(cue.kind)}</div>`;
  }
  wrapWords(el); deck.appendChild(el);
  return { cue, el, t0, t1, shown: false };
}
function updateCard(c, T) {
  const on = T >= c.t0 && T <= c.t1;
  if (on !== c.shown) { c.el.classList.toggle('show', on); c.shown = on; }
  if (on) {
    const u = (T - c.t0) / Math.max(1, c.t1 - c.t0);
    c.el.style.setProperty('--u', u.toFixed(3));
    const steps = c.el.querySelectorAll('[data-at]');
    steps.forEach((s) => s.classList.toggle('on', u >= +s.dataset.at));
  }
}
function esc(t) { return String(t || '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }

/* ───────────── 載入一段 ───────────── */
function clearEp() {
  for (const pr of P.props) { if (pr.shown) world.remove(pr.g); pr.mesh.geometry.dispose(); pr.labels.forEach((o) => o.el.remove()); }
  for (const w of P.walkers) { if (w.shown) world.remove(w.a.obj); disposeActor(w.a); w.bub.remove(); }
  for (const f of P.fx) if (f.crowd) f.crowd.forEach((a) => { if (a.on) world.remove(a.obj); disposeActor(a); });
  crowd.length = 0; OBST.length = 0; deck.innerHTML = ''; P.props = []; P.walkers = []; P.cards = []; P.fx = []; P.stops = []; P.fixShots = [];
}
function loadEp(i, t = 0, play = true) {
  clearEp(); P.i = (i + SERIES.length) % SERIES.length; const ep = SERIES[P.i]; P.id = ep.id; P.tl = TL[ep.id]; P.ended = false; P.countdown = 0;
  P.cues = (CUES[ep.id] || []).map(([i2, c]) => ({ ...c, i: i2 }));
  for (const c of P.cues) if (c.k === 'stop') P.stops.push([lineAt(c.i).t0 - 0.4, lineAt(c.i + (c.n || 1) - 1).t1 + 0.2]);
  // 同學開口時，兩個人一起停下來；說完才再往前走。相隔不到 4 秒的對話併成一次停步，避免走走停停
  for (const l of P.tl.lines) if (l.who !== 'S') P.stops.push([l.t0 - 0.6, l.t1 + 0.5]);
  P.stops.sort((a, b) => a[0] - b[0]);
  P.stops = P.stops.reduce((out, w) => { const last = out[out.length - 1]; if (last && w[0] - last[1] < 4) last[1] = Math.max(last[1], w[1]); else out.push([w[0], w[1]]); return out; }, []);
  buildProfile();
  for (const c of P.cues) {
    const line = lineAt(c.i);
    if (c.k === 'prop') P.props.push(makeProp(c, line));
    else if (c.k === 'doc' || c.k === 'card') P.cards.push(makeCard(c, line));
    else if (c.k === 'shot') P.fixShots.push({ shot: c.shot, t0: line.t0 + (c.at || 0), t1: lineAt(c.i + (c.until || 0)).t1 });
    else if (c.k === 'fx') {
      const f = { kind: c.kind, t0: line.t0, t1: lineAt(c.i + (c.until || 0)).t1, n: c.n };
      if (c.kind === 'align') P.props.push(makeProp({ ...c, model: 'flags', side: -1 }, line));
      else if (c.kind === 'vote') { const prev = P.fx.find((x) => x.kind === 'vote' && x.crowd); if (prev) { f.crowd = prev.crowd; f.D = prev.D; f.ref = prev.ref; } else makeCrowd(f); P.fx.push(f); }
      else P.fx.push(f);
    }
  }
  P.walkers = planWalkers();
  planShots();
  setSeasonIdx(ep.season); setWeather(SEASON_WX[ep.season]); for (const k of ['cloud', 'dim', 'rain', 'snow', 'wind', 'near', 'far']) wx[k] = WEATHER[wx.name][k];
  seasonShown = -1; paintSeason(); paintWeather();
   P.T = P.lastT = t; S.dist = distAt(t);
  try { audio.currentTime = t; } catch (e) { /* 尚未載入時，等 loadedmetadata 再設定 */ }
  audio.onloadedmetadata = () => { if (Math.abs(audio.currentTime - P.T) > 0.3) audio.currentTime = P.T; };
  document.title = `${ep.title}｜走路閒聊談個案：iPub 該換營運方向嗎？`;
  $('epNo').textContent = `${ep.id.slice(1)}｜${SEASONS[ep.season].name}`; $('epTitle').innerHTML = wordsHTML(ep.title);
  showTitle(ep); renderList();
  if (!P.rec) { try { history.replaceState(null, '', `${location.pathname}${location.search}#${ep.id}`); } catch (e) { /* 沙盒內可能不允許 */ } }
  if (play) playAudio(); else setPlayIcon();
}
function showTitle(ep) {
  const el = $('chapter'); $('chSeason').textContent = `${SEASONS[ep.season].name}　第 ${+ep.id.slice(1)} 段／共 ${SERIES.length} 段`;
  dotText($('chTitle'), ep.title.split('：')[0], { size: innerWidth < 700 ? 20 : 30, step: innerWidth < 700 ? 2.6 : 3.6 });
  $('chSub').innerHTML = wordsHTML(ep.title.split('：')[1] || ''); el.classList.add('show');
}
function playAudio() {
  S.started = true; if (!M.ctx || !M.on) setMusic(musicWanted);
  const p = audio.play(); if (p && p.catch) p.catch(() => { P.playing = false; setPlayIcon(); });
  P.playing = true; S.paused = false; setPlayIcon(); $('vStart').classList.remove('show');
}
function pauseAudio() { audio.pause(); P.playing = false; S.paused = true; setPlayIcon(); }
function setPlayIcon() { setKey('bPlay', P.playing ? 'pause' : 'play', P.playing ? '暫停' : '播放'); }
audio.addEventListener('ended', () => { P.playing = false; P.ended = true; setPlayIcon(); if (P.auto && P.i < SERIES.length - 1) P.countdown = 6; else if (P.i === SERIES.length - 1) $('endNote').classList.add('show'); });

/* ═════════════════════ 多視角運鏡（參考《四季漫遊 v10》的斜角、後方、側面） ═════════════════════
   追隨：原本貼在身後的鏡頭，看得到遠方的路與天空。
   其他視角：從 25～45 公尺外以長焦距拍攝，畫面接近 v10 的等角投影；鏡頭在一個鏡位裡會慢慢環繞或推近。
   自動運鏡依旁白決定鏡位：開場的大全景、同學迎面走來、兩人停下來對話的正面雙人鏡頭、
   路邊物件出現時從另一側拍過去，其餘的獨白段落在幾種鏡位之間輪替。
   換鏡位時以 1.45 秒在球面座標上平順過渡（和 v10 相同的時間），不會穿過主角。 */
const SHOTS = {
  chase: { name: '追隨', chase: true },
  rear: { name: '後方', az: 0, el: 27, D: 40, fov: 16, look: [0, 0.95, -2.4], drift: 0.25, push: 0.004 },
  obR: { name: '斜角', az: 45, el: 34, D: 42, fov: 16, look: [0, 0.9, -1.4], drift: 0.45 },
  obL: { name: '斜角', az: -45, el: 34, D: 42, fov: 16, look: [0, 0.9, -1.4], drift: -0.45 },
  sideL: { name: '側面', az: -90, el: 19, D: 38, fov: 15, look: [0, 1.0, -0.9], drift: 0.35 },
  sideR: { name: '側面', az: 90, el: 19, D: 38, fov: 15, look: [0, 1.0, -0.9], drift: -0.35 },
  front: { name: '正面', az: 196, el: 15, D: 30, fov: 15, look: [0.3, 1.1, -0.4], drift: -0.3, push: 0.006 },
  top: { name: '俯瞰', az: 12, el: 58, D: 46, fov: 17, look: [0, 0.6, -2.2], drift: 0.6 },
  twoS: { name: '雙人', az: 199, el: 12, D: 24, fov: 15, look: [0, 1.2, -0.45], drift: -0.12, push: 0.006 },   // 同學說話：從主角這一側的前方拍，同學面向鏡頭
  twoP: { name: '雙人', az: 163, el: 12, D: 24, fov: 15, look: [0, 1.2, -0.45], drift: 0.12, push: 0.006 },    // 主角回應：從同學這一側的前方拍
  prop: { name: '斜角', az: 40, el: 30, D: 44, fov: 16, look: [0, 1.2, -1.0], drift: 0.3 },
};
const MANUAL = ['auto', 'chase', 'obR', 'rear', 'sideL', 'front', 'top'];
const CAM = { mode: 'auto', seg: null, from: null, k: 1, shots: [], fogAdd: 0, ptK: 1, cut: new Set(), toastT: 0 };
try { const s = JSON.parse(localStorage.getItem('casewalk.v1') || '{}'); if (MANUAL.includes(s.cam)) CAM.mode = s.cam; } catch (e) { /* 用預設值 */ }
const D2R = Math.PI / 180;
function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// 規劃這一段的鏡位：先以 0.1 秒為單位標上優先順序最高的鏡位，再壓成區段
function planShots() {
  const dur = P.tl.dur, STEP = 0.1, n = Math.ceil(dur / STEP) + 1, slot = new Array(n).fill(null), pri = new Float32Array(n);
  const put = (t0, t1, p, shot, opt) => { for (let k = Math.max(0, Math.floor(t0 / STEP)); k <= Math.min(n - 1, Math.ceil(t1 / STEP)); k++) if (p > pri[k]) { pri[k] = p; slot[k] = { shot, ...opt }; } };
  const epN = P.i;
  put(0, 6.5, 2, epN % 2 ? 'sideR' : 'top', { key: 'open' });                                      // 開場的大全景
  put(dur - 6, dur, 2, 'top', { key: 'end' });                                                     // 收尾拉高
  for (const f of P.fx) {
    if (f.kind === 'export' || f.kind === 'slice') put(f.t0 - 0.5, f.t1 + 0.8, 3, 'chase', { key: 'fx' + f.t0 });
    if (f.kind === 'vote') put(f.t0 - 2, f.t1 + 1.5, 3, 'obL', { key: 'vote' + f.t0, D: 46, look: [1.6, 1.0, -0.6] });
  }
  for (const pr of P.props) {
    const sd = pr.spec.center ? 0 : pr.side, half = pr.spec.along ? pr.spec.hx : pr.spec.half;
    const end = Math.min(pr.t1, Math.max(pr.arrive + 7, ...P.stops.filter(([a]) => a > pr.arrive - 3 && a < pr.arrive + 6).map(([, b]) => b)));
    const opt = sd === 0 ? { shot: 'rear', D: 46 + half * 2, look: [-0.3, 1.6, -3.5] }
      : { shot: 'prop', az: sd > 0 ? -38 : 38, drift: sd > 0 ? -0.3 : 0.3, D: 42 + half * 3.2, look: [(pr.x - HERO_AT.x) * 0.5, 1.3, -0.8] };
    put(pr.arrive - 4.5, end, 4, opt.shot, { key: 'prop' + pr.arrive, ...opt });
  }
  // 腳本指定的鏡位（時間線俯瞰、路線圖正面）：優先順序在同學對話之後、個案物件之前
  for (const f of P.fixShots || []) put(f.t0, f.t1, 4.5, f.shot, { key: 'fix' + f.t0, ...(f.shot === 'top' ? { D: 58, el: 64 } : {}) });
  for (const w of P.walkers) {
    const lane = w.x - HERO_AT.x;
    put(w.ta - 4.5, w.first - 0.4, 5, 'obL', { key: 'meet' + w.ta, look: [lane * 0.5, 1.0, -2.5], D: 40 });   // 同學從前方走來
    for (const l of P.tl.lines) {
      if (l.t1 < w.first - 0.1 || l.t0 > w.tl - 1) continue;                               // 同學還在身邊時，主角的回應也用雙人鏡頭
      const stu = l.who !== 'S';
      if (!stu && l.t0 > w.last && (P.tl.lines.some((m) => m.who !== 'S' && m.who !== w.who && m.t0 > w.last && m.t0 < l.t1))) continue;
      put(l.t0 - 0.55, Math.min(l.t1 + 0.25, stu ? 1e9 : w.tl), 6, stu ? 'twoS' : 'twoP',{ key: (stu ? 's' : 'p') + l.t0, look: [lane * 0.5, 1.2, -0.45], D: 22 + lane * 2 });
    }
  }
  // 壓成區段；太短的區段併入前一段，避免跳來跳去
  let segs = [];
  for (let k = 0; k < n; k++) { const s = slot[k], key = s ? s.key : null, last = segs[segs.length - 1]; if (last && last.key === key) last.t1 = (k + 1) * STEP; else segs.push({ t0: k * STEP, t1: (k + 1) * STEP, key, ...(s || {}) }); }
  segs = segs.reduce((acc, s) => { const last = acc[acc.length - 1]; if (s.key && s.t1 - s.t0 < 1.6 && last) last.t1 = s.t1; else acc.push(s); return acc; }, []);
  // 空白的獨白段落：在幾種鏡位之間輪替，每個鏡位 9～15 秒
  const rnd = mulberry(1234 + epN * 97), POOL = ['chase', 'rear', 'sideL', 'chase', 'obR', 'sideR', 'chase', 'obL', 'front', 'top'];
  let pi = (epN * 3) % POOL.length, prev = null; const out = [];
  for (const s of segs) {
    if (s.key) { out.push(s); prev = s.shot; continue; }
    let t = s.t0; const len = s.t1 - s.t0;
    if (len < 4.5) { if (out.length) out[out.length - 1].t1 = s.t1; else out.push({ ...s, key: 'f0', shot: 'chase' }); continue; }
    const parts = Math.max(1, Math.round(len / (9 + rnd() * 6)));
    for (let j = 0; j < parts; j++) {
      let shot = POOL[pi++ % POOL.length]; if (shot === prev) shot = POOL[pi++ % POOL.length];
      const t1 = j === parts - 1 ? s.t1 : t + len / parts;
      out.push({ t0: t, t1, key: `f${s.t0.toFixed(1)}-${j}`, shot }); prev = shot; t = t1;
    }
  }
  CAM.shots = out;
}
const shotAt = (T) => { const L = CAM.shots; for (let i = 0; i < L.length; i++) if (T < L[i].t1) return L[i]; return L[L.length - 1] || null; };

// 一個鏡位在時間 T 的鏡頭姿態：look 目標點、相對位移（球面座標）與視野
function shotPose(seg, T, out) {
  const base = SHOTS[seg.shot];
  if (base.chase) {
    out.look.copy(camLook); out.off.copy(camPos).sub(camLook); out.fov = BASE_FOV; return out;
  }
  const u = Math.max(0, T - seg.t0), az = (seg.az ?? base.az) + (seg.drift ?? base.drift ?? 0) * u, el = base.el;
  const D = (seg.D ?? base.D) * (1 - Math.min(0.14, (base.push || 0) * u)), lk = seg.look || base.look;
  out.look.set(HERO_AT.x + lk[0], lk[1], lk[2]);
  out.off.set(Math.sin(az * D2R) * Math.cos(el * D2R), Math.sin(el * D2R), Math.cos(az * D2R) * Math.cos(el * D2R)).multiplyScalar(D);
  let th = Math.tan(base.fov * D2R / 2); if (camera.aspect < 1) th *= 0.8 / camera.aspect;      // 直式螢幕：左右至少看得到同樣寬度
  out.fov = 2 * Math.atan(th) / D2R; return out;
}
const mkPose = () => ({ look: new THREE.Vector3(), off: new THREE.Vector3(), fov: 52 });
const _pa = mkPose(), _pb = mkPose(), _sa = new THREE.Spherical(), _sb = new THREE.Spherical();
function blendPose(a, b, t, out) {
  out.look.copy(a.look).lerp(b.look, t);
  _sa.setFromVector3(a.off); _sb.setFromVector3(b.off);
  let dth = _sb.theta - _sa.theta; dth = ((dth + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;   // 走最短的那一側
  const r = Math.exp(lerp(Math.log(_sa.radius), Math.log(_sb.radius), t));
  out.off.setFromSphericalCoords(r, lerp(_sa.phi, _sb.phi, t), _sa.theta + dth * t);
  out.fov = 2 * Math.atan(Math.exp(lerp(Math.log(Math.tan(a.fov * D2R / 2)), Math.log(Math.tan(b.fov * D2R / 2)), t))) / D2R;
  return out;
}
const CUR = mkPose();
function updateCam(T, dtWall) {
  let seg = CAM.mode === 'auto' ? shotAt(T) : null;
  if (!seg) seg = { t0: 0, t1: 1e9, key: 'm-' + CAM.mode, shot: CAM.mode === 'auto' ? 'chase' : CAM.mode };
  if (!CAM.seg || CAM.seg.key !== seg.key || CAM.seg.shot !== seg.shot) {
    if (CAM.seg) { CAM.from = { look: CUR.look.clone(), off: CUR.off.clone(), fov: CUR.fov }; CAM.k = 0; } else CAM.k = 1;
    CAM.seg = seg;
  }
  shotPose(seg, T, _pb);
  if (CAM.k < 1) { CAM.k = Math.min(1, CAM.k + (dtWall || 0.016) / 1.45); const t = CAM.k, e = t * t * t * (t * (t * 6 - 15) + 10); blendPose(CAM.from, _pb, e, CUR); }
  else { CUR.look.copy(_pb.look); CUR.off.copy(_pb.off); CUR.fov = _pb.fov; }
  camera.position.copy(CUR.look).add(CUR.off); camera.lookAt(CUR.look);
  const dist = camera.position.distanceTo(_v.set(HERO_AT.x, 1, 0));                      // 鏡頭到主角的距離
  camera.fov = CUR.fov; camera.near = dist > 14 ? dist * 0.45 : 0.1; camera.far = dist + 330; camera.updateProjectionMatrix();
  CAM.fogAdd = Math.max(0, dist - 6); CAM.ptK = Math.tan(BASE_FOV * D2R / 2) / Math.tan(CUR.fov * D2R / 2);
  cutaway(dist);
}
// 擋在鏡頭與主角之間的樹、房子、路人先藏起來（只在遠距的視角）
const _hv = new THREE.Vector3(), _bb = new THREE.Box3();
function topOf(o) { if (o.userData.top === undefined) { _bb.setFromObject(o); o.userData.top = _bb.max.y; o.userData.r = Math.max(_bb.max.x - o.position.x, o.position.x - _bb.min.x, _bb.max.z - o.position.z, o.position.z - _bb.min.z, 0.3); } return o.userData; }
function setCut(o, on) { if (!!o.userData.cut === on) return; o.userData.cut = on; o.traverse((c) => c.layers.set(on ? 1 : 0)); if (on) CAM.cut.add(o); else CAM.cut.delete(o); }
function cutaway(dist) {
  for (const o of CAM.cut) if (!o.parent) CAM.cut.delete(o);
  if (dist < 14) { for (const o of [...CAM.cut]) setCut(o, false); return; }
  _hv.set(camera.position.x - HERO_AT.x, 0, camera.position.z); const hl = _hv.length() || 1; _hv.divideScalar(hl);
  const tanEl = (camera.position.y - 1.1) / hl;
  const test = (o) => {
    if (!o || !o.parent) return;
    const rx = o.position.x - HERO_AT.x, rz = o.position.z, a = rx * _hv.x + rz * _hv.z;
    if (a < 0.5 || a > 40) { setCut(o, false); return; }
    const u = topOf(o), lat = Math.abs(rx * _hv.z - rz * _hv.x);
    setCut(o, lat < 1.3 + u.r && u.top + o.position.y > 1.1 + a * tanEl - u.r * tanEl);
  };
  for (const s of STATIC) if (!s.soft) test(s.obj);
  for (const a of amb.list) test(a.obj);
  for (const pr of P.props) if (pr.shown) test(pr.g);
  for (const f of P.fx) if (f.crowd) for (const a of f.crowd) if (a.on) test(a.obj);
}
function showViewName(txt) { const el = $('viewName'); if (!el || P.rec) return; el.textContent = txt; el.classList.add('show'); clearTimeout(showViewName.t); showViewName.t = setTimeout(() => el.classList.remove('show'), 1500); }
function setCamMode(m) {
  CAM.mode = m; const label = m === 'auto' ? '自動運鏡' : `視角：${SHOTS[m].name}`;
  setKey('bView', 'cam', label); showViewName(m === 'auto' ? '自動運鏡' : `${SHOTS[m].name}視角`);
  try { const s = JSON.parse(localStorage.getItem('casewalk.v1') || '{}'); s.cam = m; localStorage.setItem('casewalk.v1', JSON.stringify(s)); } catch (e) { /* 忽略 */ }
}
function cycleCam() { setCamMode(MANUAL[(MANUAL.indexOf(CAM.mode) + 1) % MANUAL.length]); }

/* ───────────── 主迴圈：時間來自旁白音軌 ───────────── */
const BASE = 1.0, STEP_LEN = 0.62; let lastStep = 0, tickWall = performance.now();
function tick(dtWall) {
  const T = P.rec ? P.T : (P.playing || !audio.paused ? audio.currentTime : P.T);
  const dt = clamp(T - P.lastT, 0, 0.1); P.T = T; P.lastT = T;
  S.time += dt;
  const dist = distAt(T), dz = dist - S.dist; S.dist = dist; S.speed = speedAt(T);
  bendU.uDist.value = S.dist % ROAD_LOOP;
  groundTex.offset.y = (S.dist / (GROUND / 26)) % 1; rdTex.offset.y = (S.dist / (ROAD_L / 50)) % 1;
  for (const m of movers) { m.obj.position.z += dz; if (m.obj.position.z > NEAR) { m.obj.position.z -= SPAN; m.respawn(); } if (m.obj.position.z < NEAR - SPAN - 1) { m.obj.position.z += SPAN; } }
  const active = dt > 0;
  for (const pr of P.props) updateProp(pr, T);
  for (const w of P.walkers) updateWalker(w, T, dt);
  for (const c of P.cards) updateCard(c, T);
  for (const f of P.fx) if (f.crowd && f.kind === 'vote') updateCrowd(f, T, dt);
  updateFx(T);
  updateAmbient(dt, dz, active, null);
  updateWeather(dt, dz, active);
  // 主角：說話的同學或圖卡在哪一邊，就轉頭看那一邊
  let side = 0; const sp = P.walkers.find((w) => w.lines.some((l) => T >= l.t0 - 0.3 && T <= l.t1));
  if (sp) side = sp.side * 0.55; else { const cd = P.cards.find((c) => c.shown && c.cue.k === 'doc'); if (cd) S.glance = cd.cue.side === 'l' ? -0.35 : 0.35; else S.glance = 0; }
  const stopNow = S.speed < 0.3;
  pose.yaw = lerp(pose.yaw, Math.PI - side * 1.1, ease(dt || 0.016, 3));
  S.amp = lerp(S.amp, S.speed > 0.05 ? 1 : 0, ease(dt || 0.016, 6));
  S.phase += dz / (STEP_LEN * gp.step) * Math.PI;
  const G = GAITS.walk; for (const key in gp) if (key !== 'label') gp[key] = lerp(gp[key], G[key], ease(dt || 0.016, 2.5));
  const meet = stopNow && (sp || P.props.some((pr) => T > pr.t0 && T < pr.t1)) ? { enc: { saying: { effect: 'look' } }, t: T } : null;
  animateHero(dt, S.phase, S.amp, meet, S.glance, null, S.time);
  const stepIdx = Math.floor(S.phase / Math.PI); if (stepIdx !== lastStep) { lastStep = stepIdx; if (P.playing) footstep(); }
  // 鏡頭：追隨鏡頭照舊計算；實際畫面由運鏡系統決定（自動運鏡或手動視角）
  const k = ease(dt || 0.016, 1.8);
  camPos.lerp(_v.set(-side * 0.9, 2.35 - Math.abs(side) * 0.2, 5.6 - Math.abs(side) * 0.8), k);
  camLook.lerp(_v.set(side * (camera.aspect < 1 ? 2.6 : 1.3), 1.25, side ? -9 : -14), k);
  updateCam(T, dtWall);
  // 飄落物
  const f = FALL[seasonIdx], count = Math.floor(PN * clamp(f.n * 0.8 + wx.snow * 0.85 + Math.max(0, wx.wind - 0.6) * 0.12, 0, 1)), blow = wx.wind * 2.4 * dt, vy = wx.snow > 0.3 ? -1.5 : f.vy;
  for (let i = 0; i < PN; i++) {
    const s = pSeed[i]; let x = pPos[i * 3], y = pPos[i * 3 + 1], z = pPos[i * 3 + 2];
    if (y < 0) y = rand(0, 12);
    y += vy * (0.6 + s) * dt; x += Math.sin(S.time * (0.5 + s) + s * 40) * f.sway * dt + blow * (0.5 + s); z += dz;
    if (y < 0) y = 12; if (y > 12.5) y = 0.2; if (z > 20) { z -= 80; x = rand(-22, 22); } if (x > 23) x -= 46;
    pPos[i * 3] = x; pPos[i * 3 + 1] = i < count ? y : -5; pPos[i * 3 + 2] = z;
  }
  pGeo.attributes.position.needsUpdate = true; pMat.size = 0.16 * CAM.ptK; rain.material.size = 0.11 * CAM.ptK; fxPts.material.size = 0.22 * CAM.ptK; pMat.color.copy(cur.part); if (wx.snow > 0.3) pMat.color.lerp(_snow, wx.snow * 0.7);
  setSeasonIdx(SERIES[P.i].season);
  renderer.setClearColor(cur.paper); world.fog.color.copy(cur.paper); layer.fog.color.copy(cur.paper);
  groundMat.color.copy(cur.ground); roadMat.color.copy(cur.road).lerp(cur.paper, 0.3); farMat.color.copy(cur.far); sunMat.color.copy(cur.sun).lerp(cur.paper, clamp(wx.cloud * 1.1 - 0.1, 0, 1));
  cloudMat.color.copy(cur.paper).lerp(_cloud, 0.2 + wx.cloud * 0.22 + wx.dim * 1.2); world.fog.near = wx.near + CAM.fogAdd; world.fog.far = wx.far + CAM.fogAdd; layer.fog.near = 60 + CAM.fogAdd; layer.fog.far = wx.far + 20 + CAM.fogAdd;
  trunkMat.color.copy(cur.trunk); leafMatA.color.copy(cur.leafA); leafMatB.color.copy(cur.leafB); grassMat.color.copy(cur.grass); bloomMat.color.copy(cur.bloom); pineMat.color.copy(cur.pine);
  for (const b of foliage) { const s = b.userData.s; b.scale.set(s[0] * cur.leaf, s[1] * cur.leaf, s[2] * cur.leaf); }
  post.material.uniforms.paper.value.copy(cur.paper); post.material.uniforms.mood.value = 0.12;
  // 介面：字幕、章名、進度、名牌
  const cap = P.cc ? P.tl.caps.find((c) => T >= c.t0 && T <= c.t1 + 0.12) : null;
  const ce = $('cc'); if (cap) { if (ce.dataset.t !== cap.text) { ce.dataset.t = cap.text; ce.querySelector('span').innerHTML = wordsHTML(cap.text); ce.classList.toggle('stu', cap.who !== 'S'); } ce.classList.add('show'); } else ce.classList.remove('show');
  $('chapter').classList.toggle('show', T < 4.6);
  $('bar').style.width = `${clamp(T / P.tl.dur, 0, 1) * 100}%`;
  $('clock').textContent = `${fmt(T)} / ${fmt(P.tl.dur)}`;
  const tag = $('nametag'); if (T > 1.2 && T < 7.5) { worldToScreen(_v.set(HERO_AT.x, 2.25, 0.2), tag); tag.classList.add('show'); } else tag.classList.remove('show');
  if (P.countdown > 0) {
    P.countdown -= dtWall; const n = SERIES[P.i + 1];
    $('nextNote').classList.add('show'); $('nextTitle').textContent = n.title; $('nextSec').textContent = Math.ceil(Math.max(0, P.countdown));
    if (P.countdown <= 0) { $('nextNote').classList.remove('show'); loadEp(P.i + 1, 0, true); }
  } else $('nextNote').classList.remove('show');
  paintSeason(); paintWeather();
}
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const _v = new THREE.Vector3();
function render() {
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(world, camera);
  renderer.setRenderTarget(null); renderer.clear();
  post.material.uniforms.tScene.value = rt.texture; renderer.render(postScene, postCam);
  world.overrideMaterial = depthOnly; renderer.render(world, camera); world.overrideMaterial = null;
  renderer.render(layer, camera);
}
function loop(now) { const d = Math.min(0.1, (now - tickWall) / 1000); tickWall = now; tick(d); render(); requestAnimationFrame(loop); }

/* ───────────── 播放器操作 ───────────── */
let musicWanted = true;
window.__onMusic = (on) => setKey('bMusic', on ? 'note' : 'mute', on ? '配樂開' : '配樂關');
$('bPlay').onclick = () => (P.playing ? pauseAudio() : (P.ended ? (loadEp(P.i < SERIES.length - 1 ? P.i + 1 : 0, 0, true)) : playAudio()));
$('bPrev').onclick = () => loadEp(P.i - 1, 0, P.playing || S.started);
$('bNext').onclick = () => loadEp(P.i + 1, 0, P.playing || S.started);
$('bCC').onclick = () => { P.cc = !P.cc; saveSet(); $('bCC').classList.toggle('off', !P.cc); };
$('bMusic').onclick = () => { musicWanted = !(M.on); setMusic(musicWanted); };
$('bList').onclick = () => $('vList').classList.toggle('show');
$('listClose').onclick = () => $('vList').classList.remove('show');
$('bAuto').onclick = () => { P.auto = !P.auto; saveSet(); $('bAuto').classList.toggle('off', !P.auto); toast(P.auto ? '播完會接著播下一段' : '播完會停在這一段'); };
$('bView').onclick = cycleCam;
$('nextCancel').onclick = () => { P.countdown = 0; $('nextNote').classList.remove('show'); };
$('endAgain').onclick = () => { $('endNote').classList.remove('show'); loadEp(0, 0, true); };
$('track').addEventListener('click', (e) => { const r = e.currentTarget.getBoundingClientRect(), t = clamp((e.clientX - r.left) / r.width, 0, 1) * P.tl.dur; seek(t); });
function seek(t) { t = clamp(t, 0, P.tl.dur - 0.2); P.countdown = 0; P.ended = false; try { audio.currentTime = t; } catch (e) { /* 忽略 */ } P.T = P.lastT = t; S.dist = distAt(t); for (const m of movers) { /* 景物不需重排 */ } }
$('bStart').onclick = () => { $('vStart').classList.remove('show'); loadEp(P.startI || 0, P.startT || 0, true); };
window.addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); if ($('vStart').classList.contains('show')) $('bStart').click(); else $('bPlay').click(); }
  else if (e.key === 'ArrowRight') seek(P.T + 5); else if (e.key === 'ArrowLeft') seek(P.T - 5);
  else if (e.key === 'n' || e.key === 'N') $('bNext').click(); else if (e.key === 'p' || e.key === 'P') $('bPrev').click();
  else if (e.key === 'c' || e.key === 'C') $('bCC').click(); else if (e.key === 'v' || e.key === 'V') cycleCam(); else if (e.key === 'Escape') $('vList').classList.remove('show');
});
window.addEventListener('hashchange', () => { const k = SERIES.findIndex((e) => e.id === location.hash.slice(1)); if (k >= 0 && k !== P.i) { $('vStart').classList.remove('show'); loadEp(k, 0, true); } });
canvas.addEventListener('click', () => { if (!$('vStart').classList.contains('show')) $('bPlay').click(); });
function renderList() {
  const box = $('listBody'); box.innerHTML = SERIES.map((ep, k) => `<button class="li${k === P.i ? ' on' : ''}" data-k="${k}"><span class="no num">${ep.id.slice(1)}</span><span class="se">${SEASONS[ep.season].name}</span><span class="tt">${esc(ep.title)}<small>${esc(ep.short)}</small></span><span class="du num">${fmt(TL[ep.id].dur)}</span></button>`).join('');
  wrapWords(box);
  box.querySelectorAll('.li').forEach((b) => { b.onclick = () => { $('vList').classList.remove('show'); $('vStart').classList.remove('show'); loadEp(+b.dataset.k, 0, true); }; });
  const st = $('startList'); if (st && !st.dataset.done) { st.dataset.done = 1; st.innerHTML = SERIES.map((ep, k) => `<button class="li" data-k="${k}"><span class="no num">${ep.id.slice(1)}</span><span class="se">${SEASONS[ep.season].name}</span><span class="tt">${esc(ep.title)}</span><span class="du num">${fmt(TL[ep.id].dur)}</span></button>`).join(''); wrapWords(st); st.querySelectorAll('.li').forEach((b) => { b.onclick = () => { $('vStart').classList.remove('show'); loadEp(+b.dataset.k, 0, true); }; }); }
}

/* ───────────── 開始 ───────────── */
(function boot() {
  const q = new URLSearchParams(window.slotSearch||location.search); let id = (location.hash || '').replace('#', '') || q.get('ep');
  let k = SERIES.findIndex((e) => e.id === id); if (k < 0) k = 0; P.startI = k; P.startT = +(q.get('t') || 0);
  $('bCC').classList.toggle('off', !P.cc); $('bAuto').classList.toggle('off', !P.auto); setKey('bView', 'cam', CAM.mode === 'auto' ? '自動運鏡' : `視角：${SHOTS[CAM.mode].name}`);
  setSeasonIdx(SERIES[k].season); paintIcons(); dotText($('title'), '走路閒聊談個案', { size: innerWidth < 700 ? 22 : 32, step: innerWidth < 700 ? 2.6 : 3.8 });
  P.tl = TL[SERIES[k].id]; P.i = k; renderList(); P.cues = []; buildProfile();
  if (P.rec) { document.body.classList.add('rec'); $('vStart').classList.remove('show'); loadEp(k, P.startT, false); window.__render = (t) => { P.T = t; tick(1 / 30); render(); }; }
  else if (q.has('autoplay')) { $('vStart').classList.remove('show'); loadEp(k, P.startT, true); }
  else { loadEp(k, P.startT, false); $('vStart').classList.add('show'); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { seasonShown = -1; paintSeason(); dotText($('title'), '走路閒聊談個案', { size: innerWidth < 700 ? 22 : 32, step: innerWidth < 700 ? 2.6 : 3.8 }); });
  window.__f = { P, S, audio, loadEp, seek, tick, render, world, camera, CAM, setCamMode };
  follow537(window.__render);
})();
