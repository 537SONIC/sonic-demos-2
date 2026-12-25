import { createPeopleBatch } from './life-people.js';
import { fromMetres, groundHeightAt, scale } from './campus-map.js';
import { origin } from '../v9/geo.js';
import { nearestSpace } from './navigation-walk.js';
export { buildWalkGraph } from './navigation-walk.js';

// 校園生活：台北時間、天氣、人潮與車流。
// - 時間一律以 Asia/Taipei 計算，不受訪客電腦時區影響。
// - 天氣使用 Open-Meteo（免金鑰、可跨網域）抓元智大學座標的即時天氣，每 20 分鐘更新；抓不到時維持晴天並在狀態列說明。
// - 人潮依 Sonic 2026-10-18 的描述：平日 9:00–18:00 每小時整點到 10 分是學生換教室時間；12:00–13:00 午休人潮多；
//   週末與國定假日學生少，有家長帶小孩騎腳踏車、有人晨跑；上下班時段車多，上課時間車少。

export const CAMPUS_COORDS = { latitude: origin.lat, longitude: origin.lon };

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

// ---------- 校園人群 ----------
// 校園場景以 9.54 公尺為一個引擎單位。三類行人和親子皆套用相同的 2.6 m 身高。
// 標誌的 2.454 m 高度是行走時的最低標準，帽子和道具不計入。
const personSize=()=>2.60/scale;
const WALK_RADIUS=.16;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const towards=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const turn=(a,b,dt)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*Math.min(1,dt*10);
const ring=['ringN','ringE','ringS','ringW','rN','rNW','rE','rSE'];

// 保留趕課遊戲使用的避讓介面與節日帽飾。
export function createCrowd(THREE, scene, graph, max = 72, {isClear=null,avoid=null}={}) {
  const batch=createPeopleBatch(THREE,scene,'校園生活 · 同學與慢跑者',max);
  const people=Array.from({length:max},(_,id)=>({
    id, active:false, x:0,z:0, time:id*.51, phase:id*2.4, scale:1,
    speed:0, yaw:0, t:0, from:null,to:null, length:1, jogger:false,
    lateral:0, leaving:false, partner:null, talking:false, walking:false,
  }));
  let hats=[],targetStudents=0,targetJoggers=0,first=true;
  function setAccessory(variants) { hats=variants??[]; }
  function setTargets(students,joggers) {
    targetJoggers=Math.min(max,8,Math.max(0,Math.round(joggers)));
    targetStudents=Math.min(max-targetJoggers,Math.max(0,Math.round(students)));
  }
  function start(p,from,to) {
    p.from=from;
    p.to=to;
    p.t=0;
    p.length=Math.max(1e-5,distance(to,from));
    p.dx=(to.x-from.x)/p.length;
    p.dz=(to.z-from.z)/p.length;
  }
  function free(x,z) { return !isClear||isClear(x,z,WALK_RADIUS); }
  function spawn(p,jogger,central) {
    const sources=first||jogger||!graph.doors.length ? graph.list : graph.doors;
    // 初次顯示就讓同學分布在校園步道，其中幾人走在圓環周圍。
    for(let i=0;i<24;i++) {
      const a=(central&&i<8&&graph.nodes?.[ring[(p.id+i)%ring.length]]) ||
        sources[Math.floor(Math.random()*sources.length)];
      const b=a && graph.next(a,null);
      if(!b||distance(a,b)<.1)continue;
      const t=first||jogger||central ? .1+Math.random()*.8 : Math.random()*.18;
      const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
      if(!free(x,z)||avoid?.(x,z,WALK_RADIUS,p.id))continue;
      if(people.some(q=>q.active&&(q.x-x)**2+(q.z-z)**2<.21**2))continue;
      start(p,a,b);
      Object.assign(p,{
        jogger, active:true, leaving:false, talking:false, walking:true, wait:0,
        t,x,z, yaw:towards(a,b), ground:groundHeightAt(x,z),
        speed:jogger?.33+Math.random()*.06:.14+Math.random()*.06,
        lateral:(Math.random()<.5?-1:1)*(.09+Math.random()*.09),
        canTalkIn:1+Math.random()*3, yielding:0,
      });
      return true;
    }
    return false;
  }
  function release(p) {
    const other=p.partner;
    p.partner=null;
    p.talking=false;
    p.canTalkIn=7+Math.random()*9;
    if(other&&other.partner===p) {
      other.partner=null;
      other.talking=false;
      other.canTalkIn=p.canTalkIn;
    }
  }
  function schedule(jogger,target) {
    let need=target;
    for(const p of people) {
      if(!p.active||p.jogger!==jogger)continue;
      if(need>0) { p.leaving=false;need--; }
      else if(!p.leaving) {
        release(p);
        p.leaving=true;
        // 切換情境時，優先在入口離場，不能無限期等候下一次經過門口。
        p.exitIn=1+4*Math.random();
      }
    }
    for(const p of people) {
      if(!need)break;
      const central=p.id<2 || (p.id<24 && p.id%5===0);
      if(!p.active&&spawn(p,jogger,central))need--;
    }
  }
  function greet(p) {
    for(let j=p.id+1;j<people.length;j++) {
      const q=people[j];
      if(!q.active||q.jogger||q.leaving||q.partner||q.canTalkIn>0)continue;
      const d=distance(p,q);
      if(d<.165||d>.285|| (graph.clearSegment&&!graph.clearSegment(p,q.x,q.z,.07)))continue;
      p.partner=q;
      q.partner=p;
      p.talking=q.talking=true;
      p.talkLeft=q.talkLeft=2+Math.random()*2;
      break;
    }
  }
  // 同路、迎面及路口匯流都保留 1.43 m 間距。優先往同伴的另一側繞行，
  // 轉角收斂回中心前再次檢查。其餘人物會看到本幀已經更新的位置。
  function neighbor(p,x,z) {
    for(const q of people) {
      if(q===p||!q.active||Math.abs(q.x-x)>=.15)continue;
      if((q.x-x)**2+(q.z-z)**2<.15*.15)return q;
    }
    return null;
  }
  function step(p,dt) {
    if(!free(p.x,p.z)) { release(p);p.active=false;return; }
    p.time+=dt;
    if(p.leaving && (p.exitIn-=dt)<=0) {p.active=false;return;}
    if(!p.jogger&&!p.leaving&&!p.partner&&(p.canTalkIn-=dt)<=0)greet(p);
    if(p.partner) {
      if((p.talkLeft-=dt)>0) {
        p.yaw=turn(p.yaw,towards(p,p.partner),dt);
        p.walking=false;
        return;
      }
      release(p);
    }
    const previousT=p.t;
    p.t=Math.min(1,p.t+p.speed*dt/p.length);
    const bx=p.from.x+(p.to.x-p.from.x)*p.t,bz=p.from.z+(p.to.z-p.from.z)*p.t;
    const shoulder=p.lateral*Math.min(1,2*p.length*Math.min(p.t,1-p.t));
    // 路肩遇阻時向中心收攏，並限制單幀位移，不能跨過牆面。
    const lat0=(p.z-bz)*p.dx-(p.x-bx)*p.dz;
    const lat=lat0+(shoulder-lat0)*Math.min(1,dt*6);
    let x=bx-p.dz*lat,z=bz+p.dx*lat;
    const blocked=avoid?.(x,z,WALK_RADIUS,p.id);
    if(blocked) {
      p.wait+=dt;
      if(blocked==='hard'||p.wait<2.5) {
        p.lateral=lat<0?-.33:.33;
        p.t=Math.max(0,p.t-p.speed*dt/p.length);
        const nx=p.x-p.dz*(lat-lat0),nz=p.z+p.dx*(lat-lat0);
        if(!avoid(nx,nz,WALK_RADIUS,p.id)&&free(nx,nz)){x=nx;z=nz;}
        else {x=p.x;z=p.z;}
      }
    } else p.wait=0;
    if(!free(x,z)) {
      const inset=Math.sign(lat)*Math.max(0,Math.abs(lat)-dt*.21);
      x=bx-p.dz*inset;
      z=bz+p.dx*inset;
      p.lateral*=.85;
    }
    const stride=Math.hypot(x-p.x,z-p.z),limit=dt*p.speed*1.4;
    if(stride>limit) {
      x=p.x+(x-p.x)*limit/stride;
      z=p.z+(z-p.z)*limit/stride;
    }
    if(!free(x,z) || (graph.clearSegment&&!graph.clearSegment(p,x,z,WALK_RADIUS))) {
      start(p,p.to,p.from);
      p.t=Math.max(0,Math.min(1,((p.x-p.from.x)*p.dx+(p.z-p.from.z)*p.dz)/p.length));
      p.lateral=-p.lateral;
      p.walking=false;
      return;
    }
    const other=neighbor(p,x,z);
    if(other) {
      p.t=previousT;
      x=p.x;z=p.z;
      const preferred=(p.z-other.z)*p.dx-(p.x-other.x)*p.dz<-.005?-1:1;
      p.yielding+=dt;
      if(p.yielding>1.2+p.id%6*.11) {
        // 遇到狹窄路口的對向人潮時回頭，之後從岔路重新選擇。
        start(p,p.to,p.from);
        p.t=1-previousT;
        p.lateral=-p.lateral;
        p.yielding=0;
      } else for(const side of [preferred,-preferred]) {
        const ax=x-side*dt*.24*p.dz,az=z+side*dt*.24*p.dx;
        if(Math.abs(lat0+side*dt*.24)>.28||!free(ax,az)||neighbor(p,ax,az)||avoid?.(ax,az,WALK_RADIUS,p.id))continue;
        if(graph.clearSegment&&!graph.clearSegment(p,ax,az,WALK_RADIUS))continue;
        x=ax;z=az;
        p.lateral=side*.21;
        break;
      }
    } else p.yielding=Math.max(0,p.yielding-dt*.4);
    p.yaw=turn(p.yaw,Math.atan2(p.dx,p.dz),dt);
    p.walking=Math.hypot(p.x-x,p.z-z)>.00001;
    if(p.walking)p.phase+=dt*p.speed*(p.jogger?28:39);
    p.x=x;p.z=z;p.ground=groundHeightAt(x,z);
    if(p.t===1) {
      if(p.leaving&&(p.jogger||p.to.door)) {p.active=false;return;}
      const a=p.to;
      start(p,a,graph.next(a,p.from));
    }
  }
  function update(delta) {
    schedule(true,targetJoggers);
    schedule(false,targetStudents);
    batch.begin();
    for(const p of people) {
      if(!p.active)continue;
      if(delta>0)step(p,delta);
      if(p.active)batch.human(p,p.id,personSize(),hats[p.id%hats.length]);
    }
    first=false;
    batch.finish();
  }
  return {
    setTargets,setAccessory,update,people,mesh:batch.mesh,
    get counts(){
      return {students:people.filter(p=>p.active&&!p.jogger).length,
        joggers:people.filter(p=>p.active&&p.jogger).length};
    },
  };
}

// 操場與步道慢跑者共用五官、步態。保留 group.position 供車輛與主角避讓。
export function createTrackRunners(THREE,scene,lane,sampleAt) {
  const batch=createPeopleBatch(THREE,scene,'校園生活 · 操場晨跑',5);
  const runners=Array.from({length:5},(_,i)=>({
    group:new THREE.Group(), path:lane, distance:lane.length*i/5,
    active:true, speed:.30+i*.02, time:i*.43, phase:i*1.9, walking:true,jogger:true,
  }));
  function update(delta) {
    batch.begin();
    runners.forEach((p,i)=>{
      if(!p.active)return;
      p.time+=delta;
      p.phase+=delta*p.speed*28;
      p.distance=(p.distance+delta*p.speed)%lane.length;
      const {x,z,tx,tz}=sampleAt(lane,p.distance);
      p.x=x;p.z=z;p.yaw=Math.atan2(tx,tz);
      p.ground=groundHeightAt(x,z);
      p.group.position.set(x,p.ground,z);
      batch.human(p,i+10,personSize());
    });
    batch.finish();
  }
  function setTrackJoggers(count) {
    runners.forEach((p,i)=>{p.active=p.group.visible=i<count;});
    update(0);
  }
  return {runners,update,setTrackJoggers,mesh:batch.mesh};
}

// ---------- 週末親子：孩子騎車，家長陪走 ----------
const FAMILY_SPOTS=[[19,168,.65],[88,380,.7],[-117,36,.68],[-48,230,.8]];
export function createFamilies(THREE,scene,isClear=null) {
  const families=FAMILY_SPOTS.map(([mx,mz,radius],i)=>{
    const center=nearestSpace(...fromMetres(mx,mz),radius+.39,isClear);
    if(!center)return null;
    const [cx,cz]=center;
    return {cx,cz,radius,angle:i*1.7,active:false,
      kid:{time:i,phase:0},parent:{time:i,phase:i,walking:true,parent:true}};
  }).filter(Boolean);
  const batch=createPeopleBatch(THREE,scene,'校園生活 · 親子散步',8);
  let target=0;
  function setTarget(n){target=Math.min(families.length,n);}
  function update(delta) {
    batch.begin();
    families.forEach((f,i)=>{
      f.active=i<target;
      if(!f.active)return;
      const {kid,parent,radius,cx,cz}=f;
      f.angle+=delta*.51;
      for(const actor of [kid,parent]) {
        const a=f.angle-(actor.parent?.9:0);
        const rx=radius*(actor.parent?.55:1),rz=radius*(actor.parent?.4:.7);
        actor.x=cx+Math.cos(a)*rx;
        actor.z=cz+Math.sin(a)*rz;
        actor.ground=groundHeightAt(actor.x,actor.z);
        actor.yaw=Math.atan2(-Math.sin(a)*rx,Math.cos(a)*rz);
        actor.time+=delta;
        actor.phase+=delta*(actor.parent?6.1:8.3);
      }
      batch.bike(kid,i+4,personSize());
      batch.human(parent,i+1,personSize());
    });
    batch.finish();
  }
  return {setTarget,update,families,mesh:batch.mesh};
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
