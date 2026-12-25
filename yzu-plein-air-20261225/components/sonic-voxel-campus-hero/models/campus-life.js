import { mapPoint, groundHeightAt } from './campus-map.js';

// 校園生活：台北時間、天氣、人潮與車流。
// - 時間一律以 Asia/Taipei 計算，不受訪客電腦時區影響。
// - 天氣使用 Open-Meteo（免金鑰、可跨網域）抓元智大學座標的即時天氣，每 20 分鐘更新；抓不到時維持晴天並在狀態列說明。
// - 人潮依 Sonic 2026-10-18 的描述：平日 9:00–18:00 每小時整點到 10 分是學生換教室時間；12:00–13:00 午休人潮多；
//   週末與國定假日學生少，有家長帶小孩騎腳踏車、有人晨跑；上下班時段車多，上課時間車少。

export const CAMPUS_COORDS = { latitude: 24.9701, longitude: 121.2663 };

// 國定假日（含補假），取自行政院人事行政總處 115、116 年辦公日曆表的新聞整理。
// 116 年之後尚未公布：屆時只依週末判斷，需要在這裡補上新年度。
export const TAIWAN_HOLIDAYS = new Set([
  // 115 年（2026）10 月以後
  '2026-10-09', '2026-10-10', '2026-10-26', '2026-12-25',
  // 116 年（2027）
  '2027-01-01', '2027-02-04', '2027-02-05', '2027-02-08', '2027-02-09', '2027-02-10', '2027-03-01',
  '2027-04-05', '2027-04-06', '2027-04-30', '2027-06-09', '2027-09-15', '2027-09-28', '2027-10-11',
  '2027-10-25', '2027-12-24', '2027-12-31',
]);

// 寒暑假（2026-10-23 Sonic 指示：寒暑假期間校園不照上課時段變化，平日都是稀疏人潮）。
// 依元智大學 115 學年度行事曆（0617 行政會議修正版）：寒假 2027-01-11 起、第二學期 2027-02-22 開學；暑假 2027-06-28 起。
// 116 學年開學日尚未公布，暫以 2027-09-12 結束暑假；新學年行事曆公布後在這裡更新。
export const VACATIONS = [
  { name: '暑假', from: '2026-06-29', to: '2026-09-06' },
  { name: '寒假', from: '2027-01-11', to: '2027-02-21' },
  { name: '暑假', from: '2027-06-28', to: '2027-09-12' },
];

export function vacationOn(dateKey) {
  return VACATIONS.find((v) => dateKey >= v.from && dateKey <= v.to) ?? null;
}

const WEEKDAY_NAMES = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];

export function taipeiClock(date = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23',
  }).formatToParts(date).map((part) => [part.type, part.value]));
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  const hour = Number(parts.hour) % 24;
  const minute = Number(parts.minute);
  const dateKey = `${parts.year}-${parts.month}-${parts.day}`;
  return { dateKey, weekday, hour, minute, hours: hour + minute / 60 };
}

export function dayKind(clock) {
  if (TAIWAN_HOLIDAYS.has(clock.dateKey)) return 'holiday';
  if (clock.weekday === 0 || clock.weekday === 6) return 'weekend';
  if (vacationOn(clock.dateKey)) return 'vacation';
  return 'workday';
}

// 手動情境：固定一個時刻與日別。
export const SCENARIOS = {
  auto: { label: '依現在時間' },
  morning: { label: '平日早晨上班上學', hours: 8.3, kind: 'workday' },
  classChange: { label: '平日下課換教室', hours: 10.05, kind: 'workday' },
  lunch: { label: '平日中午午休', hours: 12.35, kind: 'workday' },
  inClass: { label: '平日下午上課中', hours: 14.6, kind: 'workday' },
  evening: { label: '平日傍晚下班', hours: 17.65, kind: 'workday' },
  night: { label: '夜晚', hours: 21.3, kind: 'workday' },
  weekendDawn: { label: '週末清晨晨跑', hours: 6.6, kind: 'weekend' },
  weekend: { label: '週末假日午後', hours: 15.2, kind: 'weekend' },
  winterBreak: { label: '寒假平日午後', hours: 14.5, kind: 'vacation', vacation: '寒假' },
  summerBreak: { label: '暑假平日上午', hours: 10.2, kind: 'vacation', vacation: '暑假' },
};

export function campusSchedule(hours, kind) {
  const h = ((hours % 24) + 24) % 24;
  const minute = Math.round((h % 1) * 60);
  const s = { students: 2, joggersTrack: 0, joggersTrail: 0, families: 0, loopCars: 1, boulevardCars: 1, label: '' };
  if (kind === 'workday') {
    if (h < 6) Object.assign(s, { students: 0, loopCars: 1, boulevardCars: 0, label: '深夜校園' });
    else if (h < 7.5) Object.assign(s, { students: 3, joggersTrack: 2, loopCars: 1, boulevardCars: 1, label: '清晨' });
    else if (h < 9) Object.assign(s, { students: 16, loopCars: 5, boulevardCars: 3, label: '上班上學尖峰' });
    else if (h < 18) {
      const lunch = h >= 12 && h < 13;
      const change = minute < 10;
      if (lunch) Object.assign(s, { students: 52, loopCars: 2, boulevardCars: 1, label: '午休時間' });
      else if (change) Object.assign(s, { students: 46, loopCars: 2, boulevardCars: 1, label: '下課換教室' });
      else Object.assign(s, { students: 7, loopCars: 2, boulevardCars: 1, label: '上課中' });
      if (h >= 17) Object.assign(s, { loopCars: 5, boulevardCars: 3, label: change ? '下課換教室・下班尖峰' : '下班尖峰' });
    } else if (h < 18.5) Object.assign(s, { students: 18, loopCars: 5, boulevardCars: 3, joggersTrack: 2, label: '下班尖峰' });
    else if (h < 22) Object.assign(s, { students: 12, loopCars: 2, boulevardCars: 1, joggersTrack: 3, joggersTrail: 1, label: '夜間部與晚間運動' });
    else Object.assign(s, { students: 3, loopCars: 1, boulevardCars: 0, label: '夜晚' });
  } else if (kind === 'vacation') {
    // 寒暑假平日：不分上下課，整天都是零星的人，偶爾有人運動，車也少
    if (h < 6) Object.assign(s, { students: 0, loopCars: 0, boulevardCars: 0, label: '假期深夜' });
    else if (h < 9) Object.assign(s, { students: 2, joggersTrack: 2, joggersTrail: 1, loopCars: 1, boulevardCars: 1, label: '假期清晨・人潮稀疏' });
    else if (h < 18) Object.assign(s, { students: 5, joggersTrack: 1, families: 1, loopCars: 1, boulevardCars: 1, label: '假期・人潮稀疏' });
    else if (h < 21) Object.assign(s, { students: 3, joggersTrack: 2, joggersTrail: 1, loopCars: 1, boulevardCars: 0, label: '假期傍晚・人潮稀疏' });
    else Object.assign(s, { students: 1, loopCars: 0, boulevardCars: 0, label: '假期夜晚' });
  } else {
    const holidayLabel = kind === 'holiday' ? '國定假日' : '週末';
    if (h < 5.5) Object.assign(s, { students: 0, loopCars: 0, boulevardCars: 0, label: `${holidayLabel}深夜` });
    else if (h < 9) Object.assign(s, { students: 1, joggersTrack: 4, joggersTrail: 3, families: 1, loopCars: 1, boulevardCars: 0, label: `${holidayLabel}晨跑` });
    else if (h < 17) Object.assign(s, { students: 4, joggersTrack: 1, joggersTrail: 1, families: 4, loopCars: 1, boulevardCars: 1, label: `${holidayLabel}親子散步` });
    else if (h < 19) Object.assign(s, { students: 3, joggersTrack: 3, joggersTrail: 2, families: 2, loopCars: 1, boulevardCars: 1, label: `${holidayLabel}傍晚運動` });
    else Object.assign(s, { students: 2, joggersTrack: 1, families: 0, loopCars: 1, boulevardCars: 0, label: `${holidayLabel}夜晚` });
  }
  return s;
}

export function describeDay(kind, clock) {
  if (kind === 'holiday') return '國定假日';
  if (kind === 'weekend') return WEEKDAY_NAMES[clock?.weekday ?? 6];
  if (kind === 'vacation') return `${vacationOn(clock?.dateKey ?? '')?.name ?? '寒暑假'}${clock ? WEEKDAY_NAMES[clock.weekday] : ''}`;
  return clock ? WEEKDAY_NAMES[clock.weekday] : '平日';
}

// ---------- 天光：依小時插值 ----------
const LIGHT_KEYS = [
  [0, { top: '#020617', mid: '#07123a', bottom: '#0b1f4d', fog: '#071534', hemiSky: '#3d5a9e', hemiGround: '#0b1220', hemi: .55, sunColor: '#9fb8ff', sun: .35, windows: 1, lamps: 1 }],
  [5.2, { top: '#0b1736', mid: '#1c2c5c', bottom: '#3a4a7a', fog: '#1d2b55', hemiSky: '#6577b4', hemiGround: '#1a1a2a', hemi: .8, sunColor: '#b7c3ff', sun: .5, windows: .85, lamps: .9 }],
  [6.3, { top: '#3a6fb8', mid: '#e79b74', bottom: '#ffd29a', fog: '#c99a83', hemiSky: '#ffd6b0', hemiGround: '#2a2a22', hemi: 1.5, sunColor: '#ffb27a', sun: 2.2, windows: .45, lamps: .4 }],
  [8, { top: '#2d7fe0', mid: '#5aa3ec', bottom: '#bfe2ff', fog: '#7fb2e6', hemiSky: '#cfeaff', hemiGround: '#20351f', hemi: 2.2, sunColor: '#fff0d2', sun: 3.2, windows: .05, lamps: 0 }],
  [12, { top: '#1f74e0', mid: '#2c80dd', bottom: '#8fc7ff', fog: '#2f6dc0', hemiSky: '#bfe7ff', hemiGround: '#102b17', hemi: 2.4, sunColor: '#fffaf0', sun: 3.8, windows: 0, lamps: 0 }],
  [16, { top: '#2468c4', mid: '#4f8fd6', bottom: '#f3d6a2', fog: '#5e86b8', hemiSky: '#ffe7c2', hemiGround: '#1c2a17', hemi: 2.1, sunColor: '#ffe0a8', sun: 3.3, windows: .05, lamps: 0 }],
  [17.5, { top: '#304d9a', mid: '#e0784f', bottom: '#ffb36a', fog: '#b5735a', hemiSky: '#ffb98c', hemiGround: '#2a1f1a', hemi: 1.55, sunColor: '#ff9a55', sun: 2.3, windows: .45, lamps: .35 }],
  [18.6, { top: '#141f4a', mid: '#4a3b74', bottom: '#c46a5a', fog: '#3a2e58', hemiSky: '#8e86c9', hemiGround: '#17141f', hemi: 1.0, sunColor: '#c59cff', sun: .9, windows: .85, lamps: .9 }],
  [20, { top: '#040a24', mid: '#0a1840', bottom: '#14275a', fog: '#0a1840', hemiSky: '#4964ad', hemiGround: '#0b1220', hemi: .65, sunColor: '#a9c0ff', sun: .4, windows: 1, lamps: 1 }],
  [24, null],
];
LIGHT_KEYS[LIGHT_KEYS.length - 1][1] = LIGHT_KEYS[0][1];

export function lightingAt(THREE, hours) {
  const h = ((hours % 24) + 24) % 24;
  let i = 0;
  while (i < LIGHT_KEYS.length - 2 && LIGHT_KEYS[i + 1][0] <= h) i += 1;
  const [h0, a] = LIGHT_KEYS[i];
  const [h1, b] = LIGHT_KEYS[i + 1];
  const t = (h - h0) / (h1 - h0);
  const out = {};
  Object.keys(a).forEach((key) => {
    if (typeof a[key] === 'number') out[key] = a[key] + (b[key] - a[key]) * t;
    else out[key] = new THREE.Color(a[key]).lerp(new THREE.Color(b[key]), t);
  });
  // 太陽方位：日出在場景 -Z（實際的東方），中午偏 +X（南方），日落在 +Z（西方，遠東路方向）。
  const dayT = Math.min(1, Math.max(0, (h - 5.8) / 12.6));
  const arc = dayT * Math.PI;
  out.sunDirection = new THREE.Vector3(Math.sin(arc) * .55, Math.max(.12, Math.sin(arc)), -Math.cos(arc)).normalize();
  out.isNight = h < 5.6 || h > 18.9;
  if (out.isNight) out.sunDirection = new THREE.Vector3(-.3, .8, .4).normalize(); // 月光
  return out;
}

// ---------- 天氣 ----------
export const WEATHER_PRESETS = {
  auto: { label: '即時天氣' },
  clear: { label: '晴天', kind: 'clear', cloud: .12, rain: 0, fog: 0, storm: false },
  cloudy: { label: '多雲', kind: 'cloudy', cloud: .75, rain: 0, fog: 0, storm: false },
  rain: { label: '下雨', kind: 'rain', cloud: .95, rain: .75, fog: .2, storm: false },
  fog: { label: '起霧', kind: 'fog', cloud: .6, rain: 0, fog: 1, storm: false },
  storm: { label: '雷雨', kind: 'storm', cloud: 1, rain: 1, fog: .3, storm: true },
};

export function weatherFromCode(code, cloudCover = 0) {
  const cloud = Math.max(0, Math.min(1, cloudCover / 100));
  if (code === 0) return { kind: 'clear', label: '晴', cloud: Math.min(cloud, .15), rain: 0, fog: 0, storm: false };
  if (code === 1) return { kind: 'clear', label: '晴時多雲', cloud: Math.max(cloud, .25), rain: 0, fog: 0, storm: false };
  if (code === 2) return { kind: 'cloudy', label: '多雲', cloud: Math.max(cloud, .55), rain: 0, fog: 0, storm: false };
  if (code === 3) return { kind: 'cloudy', label: '陰天', cloud: Math.max(cloud, .9), rain: 0, fog: .1, storm: false };
  if (code === 45 || code === 48) return { kind: 'fog', label: '起霧', cloud: Math.max(cloud, .6), rain: 0, fog: 1, storm: false };
  if (code >= 51 && code <= 57) return { kind: 'rain', label: '毛毛雨', cloud: .9, rain: .3, fog: .2, storm: false };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    const heavy = code === 65 || code === 67 || code === 82;
    const light = code === 61 || code === 80;
    return { kind: 'rain', label: heavy ? '大雨' : light ? '小雨' : '下雨', cloud: .95, rain: heavy ? 1 : light ? .45 : .7, fog: .2, storm: false };
  }
  if (code >= 95) return { kind: 'storm', label: '雷雨', cloud: 1, rain: 1, fog: .3, storm: true };
  return { kind: 'cloudy', label: '多雲', cloud: Math.max(cloud, .5), rain: 0, fog: 0, storm: false };
}

export async function fetchCampusWeather(signal) {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', CAMPUS_COORDS.latitude);
  url.searchParams.set('longitude', CAMPUS_COORDS.longitude);
  url.searchParams.set('current', 'temperature_2m,weather_code,cloud_cover,precipitation,is_day');
  url.searchParams.set('timezone', 'Asia/Taipei');
  const response = await fetch(url, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error(`Open-Meteo ${response.status}`);
  const data = await response.json();
  const current = data.current ?? {};
  return { ...weatherFromCode(current.weather_code, current.cloud_cover), temperature: current.temperature_2m, time: current.time };
}

// ---------- 步行網絡（截圖像素座標；所有 door 入口節點均設於建物實際外框外 0.5–1.2 單位，邊線避開建物與靜態障礙） ----------
const NODES_PX = {
  rN: [549, 590], rNW: [498, 632], rW2: [484, 672], rW: [468, 692, true],
  rE: [632, 672], rSE: [596, 745],
  m5: [520, 586], lib: [606, 578, true], g5E: [706, 594],
  octS: [752, 611, true], octS2: [792, 586], octSE: [834, 580], octE: [836, 520], octNE: [822, 430], octN: [752, 430, true],
  cafe: [770, 630, true], cafeW: [752, 644],
  crossW: [728, 666], cross: [735, 686], b3N: [752, 710, true], b3W: [682, 805, true],
  skyN: [809, 696], skyM: [809, 755], skyS: [809, 916],
  sak: [643, 805], sakW: [586, 805], b1E: [536, 790, true],
  sculp: [636, 732], hpad: [643, 860], b3S: [752, 918, true],
  sb: [900, 682], b7NE: [955, 678], ewE: [1000, 674], ewEnd: [1101, 672],
  trA: [1078, 728], trB: [1082, 800], trC: [1036, 886],
  sw1: [962, 912], sw2: [820, 918], sw3: [700, 918], sw4: [643, 946],
  b7E: [958, 790, true], b7SE: [962, 912], b7S: [880, 914, true],
  nt1: [880, 398], nt2: [984, 440], nt3: [1046, 532], t1: [1101, 585],
  trackW: [1062, 526], trackE: [1336, 526],
  dormGate: [1356, 552], dorm1: [1452, 552, true], dormPlaza: [1474, 594], dormS: [1474, 656],
  dorm2: [1526, 656, true], activity: [1458, 594, true],
};
const EDGES = [
  ['rN', 'm5'], ['m5', 'lib'], ['lib', 'g5E'], ['g5E', 'octS'],
  ['rN', 'rNW'], ['rNW', 'rW2'], ['rW2', 'rW'],
  ['rN', 'rE'], ['rE', 'rSE'], ['rE', 'crossW'], ['rSE', 'sculp'], ['rSE', 'sakW'],
  ['octS', 'cafe'], ['octS', 'cafeW'], ['cafe', 'cafeW'], ['cafeW', 'crossW'], ['crossW', 'cross'],
  ['octS', 'octS2'], ['octS2', 'octSE'], ['octSE', 'octE'], ['octE', 'octNE'], ['octNE', 'octN'],
  ['cross', 'b3N'], ['cross', 'skyN'], ['skyN', 'sb'], ['skyN', 'skyM'], ['skyM', 'skyS'],
  ['sb', 'b7NE'], ['b7NE', 'ewE'], ['ewE', 'ewEnd'],
  ['ewEnd', 'trA'], ['trA', 'trB'], ['trB', 'trC'], ['trC', 'sw1'],
  ['sw1', 'b7SE'], ['b7SE', 'b7E'], ['b7E', 'b7NE'], ['b7SE', 'b7S'], ['b7S', 'sw2'],
  ['sw2', 'skyS'], ['skyS', 'b3S'], ['b3S', 'sw3'], ['sw3', 'sw4'],
  ['sw4', 'hpad'], ['hpad', 'sak'], ['sak', 'sakW'], ['sakW', 'b1E'], ['sak', 'b3W'], ['sculp', 'sak'],
  ['octN', 'nt1'], ['nt1', 'nt2'], ['nt2', 'nt3'], ['nt3', 't1'], ['t1', 'ewEnd'], ['nt3', 'trackW'], ['trackW', 'trackE'],
  ['trackE', 'dormGate'], ['dormGate', 'dorm1'], ['dorm1', 'dormPlaza'], ['dormPlaza', 'activity'],
  ['dormPlaza', 'dormS'], ['dormS', 'dorm2'],
];

export function buildWalkGraph() {
  const nodes = {};
  Object.entries(NODES_PX).forEach(([id, [u, v, door]]) => {
    const [x, z] = mapPoint(u, v);
    nodes[id] = { id, x, z, door: Boolean(door), links: [] };
  });
  EDGES.forEach(([a, b]) => { nodes[a].links.push(b); nodes[b].links.push(a); });
  const list = Object.values(nodes);
  return {
    nodes,
    list,
    doors: list.filter((node) => node.door),
    nearest(x, z) {
      return list.reduce((best, node) => {
        const d = Math.hypot(node.x - x, node.z - z);
        return d < best.d ? { node, d } : best;
      }, { node: list[0], d: Infinity }).node;
    },
    next(current, previous) {
      const options = current.links.filter((id) => id !== previous?.id);
      const pick = (options.length ? options : current.links)[Math.floor(Math.random() * (options.length || current.links.length))];
      return nodes[pick];
    },
  };
}

// ---------- 行人（學生、慢跑者）：InstancedMesh 一次畫出 ----------
const SHIRTS = ['#e85d3a', '#2f6fd1', '#f2f0ea', '#3a8f5c', '#f2b632', '#7b5bc4', '#2b2f36', '#d64f7c', '#4fb3c9', '#9a6b43'];
const BAGS = ['#1d2b45', '#3a3a3a', '#7a1f2b', '#2e5b3a', '#c78a2a'];

// avoid（選用，像素校園趕課遊戲使用）：(x, z, radius, index) => 是否被其他人物擋住；回傳 'hard' 表示不能硬擠過去（例如玩家）。
// 給了 avoid 時，小人會平順地往旁邊讓開；讓不開就先停下來等，被其他小人擋住時最多等 2.5 秒。不給時行為與原本相同。
export function createCrowd(THREE, scene, graph, max = 72, { isClear = null, avoid = null } = {}) {
  const parts = {};
  const geometry = {
    torso: new THREE.BoxGeometry(.3, .36, .2),
    head: new THREE.BoxGeometry(.22, .22, .22),
    hair: new THREE.BoxGeometry(.24, .09, .24),
    bag: new THREE.BoxGeometry(.24, .26, .1),
    leg: new THREE.BoxGeometry(.1, .34, .11).translate(0, -.17, 0),
    arm: new THREE.BoxGeometry(.08, .3, .09).translate(0, -.15, 0),
  };
  const materials = {
    torso: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .8 }),
    head: new THREE.MeshStandardMaterial({ color: '#e9b88a', roughness: .8 }),
    hair: new THREE.MeshStandardMaterial({ color: '#1d1714', roughness: .9 }),
    bag: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .85 }),
    leg: new THREE.MeshStandardMaterial({ color: '#27324a', roughness: .85 }),
    arm: new THREE.MeshStandardMaterial({ color: '#e9b88a', roughness: .8 }),
  };
  const names = ['torso', 'head', 'hair', 'bag', 'legL', 'legR', 'armL', 'armR'];
  names.forEach((name) => {
    const base = name.startsWith('leg') ? 'leg' : name.startsWith('arm') ? 'arm' : name;
    const mesh = new THREE.InstancedMesh(geometry[base], materials[base], max);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    mesh.count = max;
    scene.add(mesh);
    parts[name] = mesh;
  });
  const color = new THREE.Color();
  const people = Array.from({ length: max }, (_, i) => {
    parts.torso.setColorAt(i, color.set(SHIRTS[i % SHIRTS.length]));
    parts.bag.setColorAt(i, color.set(BAGS[(i * 3) % BAGS.length]));
    return { active: false, scale: 0, from: null, to: null, t: 0, length: 1, speed: 1, lateral: 0, phase: Math.random() * 6, leaving: false, jogger: false, x: 0, z: 0, yaw: 0 };
  });
  parts.torso.instanceColor.needsUpdate = true;
  parts.bag.instanceColor.needsUpdate = true;

  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';
  // 小人妝點（3D 校園實驗室的節日系統）：variants 是幾種造型，第 i 個人用第 i % n 種；
  // 每個零件 { size:[w,h,d], y, ox, oz, color, emissive, rot:[x,y,z] }，位置以小人腳底為原點。
  let accessory = [];
  function setAccessory(variants) {
    accessory.forEach(({ name }) => {
      scene.remove(parts[name]);
      parts[name].geometry.dispose();
      parts[name].material.dispose();
      delete parts[name];
      names.splice(names.indexOf(name), 1);
    });
    accessory = [];
    (variants ?? []).forEach((partsList, variant) => {
      partsList.forEach((part, n) => {
        const name = `acc${variant}_${n}`;
        const geometry = new THREE.BoxGeometry(...part.size);
        if (part.rot) geometry.rotateX(part.rot[0] ?? 0).rotateY(part.rot[1] ?? 0).rotateZ(part.rot[2] ?? 0);
        const material = new THREE.MeshStandardMaterial({ color: part.color, roughness: .7, emissive: part.emissive ?? '#000000', emissiveIntensity: part.emissive ? .6 : 0 });
        const mesh = new THREE.InstancedMesh(geometry, material, max);
        mesh.castShadow = true;
        mesh.frustumCulled = false;
        scene.add(mesh);
        parts[name] = mesh;
        names.push(name);
        accessory.push({ name, variant, part, count: variants.length });
      });
    });
    people.forEach((p, i) => { if (!p.active) hide(i); });
  }
  let targetStudents = 0;
  let targetJoggers = 0;

  function startEdge(person, from, to) {
    person.from = from;
    person.to = to;
    person.t = 0;
    person.length = Math.max(.1, Math.hypot(to.x - from.x, to.z - from.z));
  }
  function spawn(person, jogger) {
    const start = jogger ? graph.list[Math.floor(Math.random() * graph.list.length)] : graph.doors[Math.floor(Math.random() * graph.doors.length)];
    person.active = true;
    person.leaving = false;
    person.jogger = jogger;
    person.scale = 0;
    person.speed = jogger ? 1.9 + Math.random() * .4 : .75 + Math.random() * .4;
    person.lateral = (Math.random() - .5) * .8;
    startEdge(person, start, graph.next(start, null));
    person.t = jogger ? Math.random() : 0;
  }

  function setTargets(students, joggers) {
    targetStudents = Math.min(max - 8, Math.round(students));
    targetJoggers = Math.min(8, Math.round(joggers));
  }

  function hide(i) {
    dummy.position.set(0, -50, 0);
    dummy.scale.setScalar(0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    names.forEach((name) => parts[name].setMatrixAt(i, dummy.matrix));
  }

  function place(i, name, x, y, z, yaw, pitch = 0, scale = 1, ox = 0, oz = 0) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const gy = scale > 0 && y > -10 ? groundHeightAt(x, z) : 0;
    dummy.position.set(x + (ox * cos + oz * sin) * scale, gy + y * scale, z + (-ox * sin + oz * cos) * scale);
    dummy.rotation.set(pitch, yaw, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    parts[name].setMatrixAt(i, dummy.matrix);
  }

  function update(delta, elapsed) {
    // 依目標人數增減：多出來的人走到建物入口才離開，不足時從入口走出來。
    const activeStudents = people.filter((p) => p.active && !p.jogger && !p.leaving).length;
    const activeJoggers = people.filter((p) => p.active && p.jogger && !p.leaving).length;
    let needStudents = targetStudents - activeStudents;
    let needJoggers = targetJoggers - activeJoggers;
    people.forEach((p) => {
      if (needStudents < 0 && p.active && !p.jogger && !p.leaving) { p.leaving = true; needStudents += 1; }
      if (needJoggers < 0 && p.active && p.jogger && !p.leaving) { p.leaving = true; needJoggers += 1; }
    });
    for (let i = 0; i < people.length && (needStudents > 0 || needJoggers > 0); i += 1) {
      if (people[i].active) continue;
      if (needJoggers > 0) { spawn(people[i], true); needJoggers -= 1; } else { spawn(people[i], false); needStudents -= 1; }
    }

    people.forEach((p, i) => {
      if (!p.active) { hide(i); return; }
      p.scale = Math.min(1, p.scale + delta * 2.5);
      if (p.leaving && (p.jogger || p.to.door) && p.t > .92) p.scale -= delta * 6;
      if (p.scale <= 0 && p.leaving) { p.active = false; hide(i); return; }
      p.t += (delta * p.speed) / p.length;
      if (p.t >= 1) {
        const arrived = p.to;
        if (p.leaving && (p.jogger || arrived.door)) { p.active = false; hide(i); return; }
        startEdge(p, arrived, graph.next(arrived, p.from));
      }
      const dx = (p.to.x - p.from.x) / p.length;
      const dz = (p.to.z - p.from.z) / p.length;
      const baseX = p.from.x + (p.to.x - p.from.x) * p.t;
      const baseZ = p.from.z + (p.to.z - p.from.z) * p.t;
      let lat = p.lateral;
      let x = baseX + -dz * lat;
      let z = baseZ + dx * lat;
      if (isClear && !isClear(x, z, .16)) {
        const candidates = [0, -lat, .48, -.48, .78, -.78, 1.08, -1.08];
        for (let c = 0; c < candidates.length; c += 1) {
          const cand = candidates[c];
          const tx = baseX + -dz * cand;
          const tz = baseZ + dx * cand;
          if (isClear(tx, tz, .15)) {
            lat = cand;
            p.lateral += (cand - p.lateral) * Math.min(1, delta * 8);
            x = tx;
            z = tz;
            break;
          }
        }
      }
      if (avoid) {
        const hit = avoid(x, z, .16, i);
        if (hit) {
          const shifts = [.34, -.34, .62, -.62, .9, -.9];
          let target = null;
          for (let c = 0; c < shifts.length; c += 1) {
            const cand = Math.max(-1.15, Math.min(1.15, lat + shifts[c]));
            const tx = baseX + -dz * cand;
            const tz = baseZ + dx * cand;
            if (!avoid(tx, tz, .16, i) && (!isClear || isClear(tx, tz, .15))) { target = cand; break; }
          }
          if (target !== null) p.lateral += (target - p.lateral) * Math.min(1, delta * 6);
          p.waited = hit === 'hard' ? 0 : (p.waited ?? 0) + delta;
          if (p.waited < 2.5) {
            // 還沒讓開之前不往前走，留在上一格的位置（只做側向移動）
            p.t = Math.max(0, p.t - (delta * p.speed) / p.length);
            const bx = p.from.x + (p.to.x - p.from.x) * p.t;
            const bz = p.from.z + (p.to.z - p.from.z) * p.t;
            const nx = bx + -dz * p.lateral;
            const nz = bz + dx * p.lateral;
            if (!avoid(nx, nz, .13, i)) { x = nx; z = nz; } else if (p.scale >= 1 && p.x !== 0) { x = p.x; z = p.z; }
          }
        } else {
          p.waited = Math.max(0, (p.waited ?? 0) - delta * 2);
        }
      }
      p.x = x;
      p.z = z;
      const yaw = Math.atan2(dx, dz);
      p.yaw = yaw;
      p.phase += delta * p.speed * (p.jogger ? 6.5 : 7.5);
      const swing = Math.sin(p.phase) * (p.jogger ? .75 : .5);
      const bob = Math.abs(Math.cos(p.phase)) * (p.jogger ? .06 : .025);
      const s = p.scale;
      const lean = p.jogger ? .15 : 0;
      place(i, 'legL', x, .36 + bob, z, yaw, -swing, s, .07, 0);
      place(i, 'legR', x, .36 + bob, z, yaw, swing, s, -.07, 0);
      place(i, 'torso', x, .55 + bob, z, yaw, lean, s, 0, 0);
      place(i, 'armL', x, .7 + bob, z, yaw, swing * .9, s, .2, 0);
      place(i, 'armR', x, .7 + bob, z, yaw, -swing * .9, s, -.2, 0);
      place(i, 'head', x, .86 + bob, z, yaw, 0, s, 0, lean * .2);
      place(i, 'hair', x, .99 + bob, z, yaw, 0, s, 0, lean * .2 - .01);
      if (p.jogger) place(i, 'bag', x, -50, z, yaw, 0, 0); else place(i, 'bag', x, .56 + bob, z, yaw, 0, s, 0, -.15);
      accessory.forEach(({ name, variant, part, count }) => {
        if (i % count === variant) place(i, name, x, part.y + bob, z, yaw, 0, s, part.ox ?? 0, part.oz ?? 0);
        else place(i, name, x, -50, z, yaw, 0, 0);
      });
    });
    names.forEach((name) => { parts[name].instanceMatrix.needsUpdate = true; });
  }

  return {
    setTargets,
    setAccessory,
    update,
    people,
    get counts() {
      return { students: people.filter((p) => p.active && !p.jogger).length, joggers: people.filter((p) => p.active && p.jogger).length };
    },
  };
}

// ---------- 週末親子：家長陪小孩在小區域騎腳踏車繞圈 ----------
const FAMILY_SPOTS_PX = [[870, 682, .75], [1466, 650, .75], [612, 840, 1.0], [1010, 730, 1.05]];

export function createFamilies(THREE, scene) {
  const families = FAMILY_SPOTS_PX.map(([u, v, radius], index) => {
    const [cx, cz] = mapPoint(u, v);
    const group = new THREE.Group();
    const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: .8 });
    const add = (parent, size, pos, material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      mesh.position.set(...pos);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };
    // 小孩與腳踏車
    const kid = new THREE.Group();
    const wheel = mat('#1b1c1f');
    add(kid, [.05, .26, .26], [0, .13, .26], wheel);
    add(kid, [.05, .26, .26], [0, .13, -.26], wheel);
    add(kid, [.05, .05, .55], [0, .3, 0], mat(['#e63b2e', '#2f6fd1', '#f2b632', '#3a8f5c'][index]));
    add(kid, [.05, .2, .05], [0, .4, .22], mat('#c9ccd1'));
    add(kid, [.22, .05, .05], [0, .5, .22], mat('#c9ccd1'));
    add(kid, [.2, .24, .14], [0, .55, -.04], mat(['#ffd166', '#9be564', '#f78fb3', '#7ec8e3'][index]));
    add(kid, [.17, .17, .17], [0, .76, -.02], mat('#e9b88a'));
    add(kid, [.2, .1, .2], [0, .86, -.02], mat(['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c'][index])); // 安全帽
    group.add(kid);
    // 家長
    const parent = new THREE.Group();
    add(parent, [.1, .42, .12], [.08, .21, 0], mat('#33415c'));
    add(parent, [.1, .42, .12], [-.08, .21, 0], mat('#33415c'));
    add(parent, [.34, .44, .22], [0, .64, 0], mat(['#f2f0ea', '#e07a5f', '#81b29a', '#f2cc8f'][index]));
    add(parent, [.24, .24, .24], [0, .98, 0], mat('#e9b88a'));
    add(parent, [.26, .1, .26], [0, 1.12, 0], mat('#211a16'));
    group.add(parent);
    group.visible = false;
    scene.add(group);
    return { group, kid, parent, cx, cz, radius, angle: index * 1.7, active: false, fade: 0 };
  });
  let target = 0;
  return {
    setTarget(n) { target = Math.min(families.length, n); },
    update(delta) {
      families.forEach((f, index) => {
        f.active = index < target;
        f.fade = Math.max(0, Math.min(1, f.fade + (f.active ? delta : -delta) * 1.5));
        f.group.visible = f.fade > 0;
        if (!f.group.visible) return;
        f.angle += delta * .55;
        const kx = f.cx + Math.cos(f.angle) * f.radius;
        const kz = f.cz + Math.sin(f.angle) * f.radius * .7;
        f.kid.position.set(kx, 0, kz);
        f.kid.rotation.y = Math.atan2(-Math.sin(f.angle), Math.cos(f.angle) * .7);
        const pa = f.angle - .9;
        f.parent.position.set(f.cx + Math.cos(pa) * f.radius * .55, Math.abs(Math.sin(f.angle * 6)) * .02, f.cz + Math.sin(pa) * f.radius * .4);
        f.parent.rotation.y = Math.atan2(-Math.sin(pa), Math.cos(pa) * .7);
        f.group.scale.setScalar(f.fade);
        f.group.position.set(f.cx * (1 - f.fade), 0, f.cz * (1 - f.fade));
      });
    },
  };
}

// ---------- 雲與雨 ----------
export function createSky(THREE, scene) {
  const cloudMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: .92 });
  const clouds = Array.from({ length: 14 }, (_, i) => {
    const group = new THREE.Group();
    const blocks = 4 + (i % 3);
    for (let b = 0; b < blocks; b += 1) {
      const size = [3 + Math.random() * 3, .7 + Math.random() * .6, 2 + Math.random() * 2.2];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), cloudMaterial);
      mesh.position.set((b - blocks / 2) * 2.1, Math.random() * .7, (Math.random() - .5) * 2);
      group.add(mesh);
    }
    group.position.set(-40 + Math.random() * 110, 31 + Math.random() * 7, -35 + Math.random() * 90);
    group.userData.speed = .6 + Math.random() * .6;
    group.visible = false;
    scene.add(group);
    return group;
  });

  const DROPS = 1800;
  const positions = new Float32Array(DROPS * 6);
  const speeds = new Float32Array(DROPS);
  const rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const rain = new THREE.LineSegments(rainGeometry, new THREE.LineBasicMaterial({ color: '#cfe3ff', transparent: true, opacity: .55 }));
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);
  const center = new THREE.Vector3();
  function resetDrop(i, randomHeight) {
    const x = center.x + (Math.random() - .5) * 70;
    const z = center.z + (Math.random() - .5) * 70;
    const y = randomHeight ? Math.random() * 28 : 26 + Math.random() * 4;
    positions.set([x, y, z, x - .12, y - .9, z], i * 6);
    speeds[i] = 24 + Math.random() * 10;
  }
  for (let i = 0; i < DROPS; i += 1) resetDrop(i, true);

  let flash = 0;
  return {
    get flash() { return flash; },
    // 由場景主動觸發一道閃電（3D 校園實驗室：宙斯的「召喚雷電」）
    strike() { flash = 1; },
    update(delta, weather, focus, nightFactor) {
      const cloudCount = Math.round(weather.cloud * clouds.length);
      const dark = weather.rain > 0 || weather.storm;
      cloudMaterial.color.set(dark ? '#8d96a3' : nightFactor > .5 ? '#5a6782' : '#ffffff');
      cloudMaterial.opacity = dark ? .95 : .85;
      clouds.forEach((cloud, i) => {
        cloud.visible = i < cloudCount;
        if (!cloud.visible) return;
        cloud.position.x += delta * cloud.userData.speed;
        if (cloud.position.x > 75) cloud.position.x = -45;
      });
      rain.visible = weather.rain > 0.01;
      if (rain.visible) {
        center.set(focus.x, 0, focus.z);
        const count = Math.round(DROPS * Math.min(1, weather.rain));
        for (let i = 0; i < count; i += 1) {
          const k = i * 6;
          const fall = speeds[i] * delta;
          positions[k + 1] -= fall;
          positions[k + 4] -= fall;
          if (positions[k + 4] < 0) resetDrop(i, false);
        }
        rainGeometry.setDrawRange(0, count * 2);
        rainGeometry.attributes.position.needsUpdate = true;
      }
      flash = Math.max(0, flash - delta * 4);
      if (weather.storm && Math.random() < delta * .12) flash = 1;
    },
  };
}
