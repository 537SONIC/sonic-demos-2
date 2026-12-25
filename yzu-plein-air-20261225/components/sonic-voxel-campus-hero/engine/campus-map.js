import {dressActor} from '../oil/actors.js';
import { createTrackRunners } from './campus-life.js';
import {rooflines} from '../v9/roofs.js';
// 共用地理基準。維持角色、看板、釘選等遊戲座標，場景只做一次等比轉換。
import { buildings, ground, osm, origin } from '../v9/geo.js';
import { createCampus } from '../v9/campus.js';
export const scale = 9.54;
const ox = -9.92607687, oz = -.25000136;
export const fromMetres = (x,z) => [ox + z/scale, oz - x/scale];
export const toMetres = (x,z) => [-(z-oz)*scale, (x-ox)*scale];
export const toWorld = ([x,y,z]) => [ox+z/scale,y/scale,oz-x/scale];
export const mapPoint = (u,v) => [u*.05272037-38.86956,v*.05272037-35.67809];
export const groundHeightAt = (x,z) => ground(...toMetres(x,z))/scale;
export const groundSlopeZ = (x,z) => (groundHeightAt(x,z+.02)-groundHeightAt(x,z-.02))/.04;
export const BOULEVARD_SLOPE_TOP = ground(-400,0)/scale;
const shape = ring => ring.map(([x,z])=>fromMetres(x,z));
const road = id => shape(osm[id][1]);
const campusPolygon = road(20216092), lakePolygon = road(388655725);
const buildingPolygons = buildings.flatMap(b=>b.polygons.map(shape));
const blockedPolygons = [lakePolygon,...buildingPolygons];
const staticObstacles = [];
const at = id => {const {center:[x,,z]}=buildings.find(b=>b.id===id); return fromMetres(x,z)};
const cafe=at('P2'),chunYuTang=at('P1');
export const CAMPUS_BOUNDARY_PX=campusPolygon.map(([x,z])=>[(x+38.86956)/.05272037,(z+35.67809)/.05272037]);

export function pointInPolygon(x, z, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, zi] = polygon[i];
    const [xj, zj] = polygon[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// 不限制環繞時的眼睛位置，平移時只准將焦點留在地界內。
const insideCampus = p => pointInPolygon(p.x,p.z,campusPolygon);
function limitPan(camera,t,x,z){
  if((x===t.x&&z===t.z)||insideCampus(t))return;
  let best=Infinity,px=x,pz=z;
  for(let i=0,j=campusPolygon.length-1;i<campusPolygon.length;j=i++){
    const [a,b]=campusPolygon[j],[c,d]=campusPolygon[i],u=c-a,v=d-b;
    const f=Math.min(1,Math.max(0,((t.x-a)*u+(t.z-b)*v)/(u*u+v*v||1)));
    const gx=a+f*u,gz=b+f*v,dist=(t.x-gx)**2+(t.z-gz)**2;
    if(dist<best){best=dist;px=gx;pz=gz}
  }
  // Boundary tips that coincide with the polygon can be just outside due to floating point.
  if(!pointInPolygon(px,pz,campusPolygon)){
    for(let k=0;k<8;k++){
      const a=px+.0001*Math.cos(k*Math.PI/4),b=pz+.0001*Math.sin(k*Math.PI/4);
      if(pointInPolygon(a,b,campusPolygon)){px=a;pz=b;break}
    }
  }
  camera.position.x+=px-t.x;camera.position.z+=pz-t.z;
  t.x=px;t.z=pz;
}
function roundedRectPoints(cx, cz, width, depth, radius, angle = 0, segments = 8) {
  const r = Math.min(radius, width / 2, depth / 2);
  const hx = width / 2 - r;
  const hz = depth / 2 - r;
  const corners = [[hx, hz, 0], [-hx, hz, Math.PI / 2], [-hx, -hz, Math.PI], [hx, -hz, Math.PI * 1.5]];
  const out = [];
  corners.forEach(([x, z, start]) => {
    for (let i = 0; i <= segments; i += 1) {
      const a = start + (i / segments) * Math.PI / 2;
      out.push([x + Math.cos(a) * r, z + Math.sin(a) * r]);
    }
  });
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return out.map(([x, z]) => [cx + x * cos - z * sin, cz + x * sin + z * cos]);
}


export function buildCampusMap({THREE,scene,palette,buildingTag}) {
  const params=new URLSearchParams(location.search);
  const loading=document.createElement('div');
  loading.className='v9-loading';loading.role='status';
  document.querySelector('.voxel-hero').append(loading);
  const v9=createCampus({showFuture:params.get('future')!=='0',onProgress:(n,total)=>{
    loading.textContent='元智大學　'+(v9.loading==='master'?'高精度':'3D 校園')+'　'+Math.round(100*n/total)+'%';
  }});
  v9.root.rotation.y=Math.PI/2;
  v9.root.scale.setScalar(1/scale);
  v9.root.position.set(ox,0,oz);
  v9.district.position.copy(v9.root.position);
  v9.district.scale.copy(v9.root.scale);
  v9.district.quaternion.copy(v9.root.quaternion);
  scene.add(v9.root,v9.district);
  let ticket=0;
  async function switchQuality(next) {
    const job=++ticket;
    loading.onclick=null;
    loading.hidden=false;loading.textContent=next==='master'?'載入高精度模型…':'載入 3D 校園…';
    try {
      await v9.load(next);
      if(job!==ticket)return;
      loading.hidden=true;
      v9.root.updateMatrixWorld(true);
      document.documentElement.dataset.model=v9.quality;
      window.dispatchEvent(new Event('campus-loaded'));
    } catch(e) {
      if(job!==ticket)return;
      loading.textContent=v9.quality?'切換失敗，保留原畫面。點此重試':'模型讀取失敗，點此重新載入';
      loading.onclick=()=>v9.quality?switchQuality(next):location.reload();
      if(!v9.quality)throw e;
    }
  }
  const initial=params.get('quality')==='master'||params.get('model')==='master'?'master':'lite';
  const ready=switchQuality(initial);
  const dynamic=new THREE.Group();
  dynamic.name='公用地圖 · 角色與校園動態';
  scene.add(dynamic);
  // 舊版名牌的配色與字體不變。定位取自同一份 GLB 的最高點。
  const tags=new THREE.Group();dynamic.add(tags);
  for (const b of buildings.filter(b=>/^0[1-9]|^1[0-3]/.test(b.id))) {
    const [x,,z]=b.center;
    const label=b.id==='06A'?'有庠廳  6A':b.label.split(' ·')[0]+(Number(b.id)<=7?'  BUILDING '+Number(b.id):'');
    buildingTag(tags,label,toWorld([b.id==='06'?-10:x,b.bounds[1][1]+6,b.id==='06A'?-52:z]));
    tags.children.at(-1).userData.hall=b.id;
  }
  const mat={glass:palette.window,asphalt:new THREE.MeshStandardMaterial({color:0x59616d})};
  function sampleCurve(points, { closed = false, step = .3 } = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal');
    const length = curve.getLength();
    const count = Math.max(2, Math.ceil(length / step));
    const samples = [];
    for (let i = 0; i <= count; i += 1) {
      const t = i / count;
      const p = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      samples.push({ x: p.x, z: p.z, tx: tangent.x, tz: tangent.z, s: t * length });
    }
    return { samples, length };
  }

  // 原校園行車方向，路線取自第八版 OSM 道路。操場長軸沿 Z。
  const loop=sampleCurve([6175949,1095159359,307857184,578586078,307857186].flatMap((id,i)=>road(id).slice(i?1:0)).slice(0,-1),{closed:true,step:.15});
  const arc=[];
  for(let a=19;a<=341;a+=7){const r=a*Math.PI/180;arc.push(fromMetres(-33*Math.cos(r),33*Math.sin(r)))}
  const boulevard=sampleCurve([fromMetres(-424,12),...road(6175947),...road(307857185).slice(1,-1),...arc,...road(542021074).slice(1),...road(307857187).slice(1,-1),fromMetres(-403,-8),fromMetres(-424,-8)],{step:.15});
  for(const p of boulevard.samples)p.visible=p.s>.5 && p.s<boulevard.length-.5;
  const routes={loop,boulevard};
  const vehicles = [];
  // 依時段啟用前 N 輛：同一路線的車依序間隔排列，尖峰時段車多、上課時間與夜晚車少。
  const vehicleSpecs = [
    { route: 'loop', offset: 0, color: '#f4f1e8', kind: 'car', speed: 2.3 },
    { route: 'loop', offset: .5, color: '#ff701f', kind: 'bus', speed: 1.8 },
    { route: 'loop', offset: .25, color: '#0875d1', kind: 'car', speed: 2.3 },
    { route: 'loop', offset: .75, color: '#3d4148', kind: 'car', speed: 2.3 },
    { route: 'loop', offset: .12, color: '#c9ced6', kind: 'car', speed: 2.3 },
    { route: 'loop', offset: .62, color: '#7a2a2a', kind: 'car', speed: 2.3 },
    { route: 'boulevard', offset: 0, color: '#3a3f47', kind: 'car', speed: 2.4 },
    { route: 'boulevard', offset: .5, color: '#d8463a', kind: 'car', speed: 2.4 },
    { route: 'boulevard', offset: .25, color: '#f2f0ea', kind: 'car', speed: 2.4 },
    { route: 'boulevard', offset: .75, color: '#2c5aa0', kind: 'car', speed: 2.4 },
  ];
  vehicleSpecs.forEach((spec) => {
    const group = makeVehicle(THREE, palette, mat, spec);
    group.scale.setScalar(.60);
    dressActor(group);
    dynamic.add(group);
    vehicles.push({ ...spec, group, distance: spec.offset * routes[spec.route].length, wait: 0, active: true });
  });
  function setTraffic(loopCount, boulevardCount) {
    let loop = 0;
    let boulevard = 0;
    vehicles.forEach((vehicle) => {
      if (vehicle.route === 'loop') { vehicle.active = loop < loopCount; loop += 1; } else { vehicle.active = boulevard < boulevardCount; boulevard += 1; }
      if (!vehicle.active) vehicle.group.visible = false;
    });
  }

  // ---------- 操場慢跑者 ----------
  const [cx,cz]=fromMetres(121,326);
  const lane=sampleCurve(roundedRectPoints(cx,cz,169/scale,85/scale,42.5/scale,0,14),{closed:true,step:.2});
  const track=createTrackRunners(THREE,dynamic,lane,sampleAt);
  const {runners,setTrackJoggers}=track;

  // 臨時路障（3D 校園實驗室的爆笑事件：巨獸坐在校門口、草泥馬過馬路）：車子開到這些圓圈前會停下來
  let obstacles = [];
  function setObstacles(list) { obstacles = list ?? []; }
  function update(delta, elapsed, walkerPosition) {

    vehicles.forEach((vehicle) => {
      if (!vehicle.active) return;
      const route = routes[vehicle.route];
      const ahead = sampleAt(route, vehicle.distance + 1.25);
      const blocked = (walkerPosition && Math.hypot(ahead.x - walkerPosition.x, ahead.z - walkerPosition.z) < 1.55)
        || obstacles.some((o) => Math.hypot(ahead.x - o.x, ahead.z - o.z) < o.r)
        || (obstacles.length && vehicles.some((other) => other !== vehicle && other.active && other.stopped && other.route === vehicle.route && Math.hypot(ahead.x - other.group.position.x, ahead.z - other.group.position.z) < 1.4));
      vehicle.stopped = Boolean(blocked);
      if (!blocked) vehicle.distance = (vehicle.distance + delta * vehicle.speed) % route.length;
      const here = sampleAt(route, vehicle.distance);
      const gy = groundHeightAt(here.x, here.z);
      const gyAhead = groundHeightAt(here.x + here.tx * .4, here.z + here.tz * .4);
      vehicle.group.position.set(here.x, gy, here.z);
      vehicle.group.rotation.order = 'YXZ';
      vehicle.group.rotation.set(0, Math.atan2(-here.tz, here.tx), Math.atan2(gyAhead - gy, .4));
      vehicle.group.visible = here.visible !== false;
      const brake = vehicle.group.userData.brakeLights;
      if (brake) brake.material.emissiveIntensity = blocked ? 1.6 : .25;
    });
    track.update(delta);
  }
  update(0, 0, null);
  function getVehicleObstacles() {
    const out = [];
    for (let i = 0; i < vehicles.length; i += 1) {
      const v = vehicles[i];
      if (!v.active || !v.group.visible) continue;
      const isBus = v.kind === 'bus';
      const ry = v.group.rotation.y;
      out.push({
        x: v.group.position.x,
        z: v.group.position.z,
        hw: (isBus ? 1.82 : 1.08) * .3,
        hd: (isBus ? .7 : .58) * .3,
        cos: Math.cos(ry),
        sin: Math.sin(ry),
      });
    }
    for (let i = 0; i < runners.length; i += 1) {
      const runner = runners[i];
      if (!runner.active || !runner.group.visible) continue;
      out.push({ x: runner.group.position.x, z: runner.group.position.z, r: .07 });
    }
    return out;
  }

  return {
    v9,insideCampus,limitPan,origin,ready,switchQuality,dynamic,tags,get readyState(){return v9.detailed&&!v9.loading},
    campusPolygon,blockedPolygons,buildingPolygons,lakePolygon,staticObstacles,getVehicleObstacles,
    cafe,chunYuTang,groundHeightAt,update,setTraffic,setTrackJoggers,setObstacles,materials:mat,
    roofs:buildings.filter(b=>/^(0[1-9]|1[0-3]|S1|S2)$/.test(b.id)).map(b=>{
      const [lo,hi]=b.bounds,[x,z]=at(b.id);
      return {line:rooflines[b.id]?.map(toWorld),x,z,y:hi[1]/scale,gy:groundHeightAt(x,z),w:(hi[2]-lo[2])*.85/scale,d:(hi[0]-lo[0])*.85/scale};
    }),
  };
}
function sampleAt(path, distance) {
  const { samples, length } = path;
  const d = ((distance % length) + length) % length;
  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].s <= d) lo = mid; else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const t = b.s === a.s ? 0 : (d - a.s) / (b.s - a.s);
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    tx: a.tx + (b.tx - a.tx) * t,
    tz: a.tz + (b.tz - a.tz) * t,
    visible: a.visible,
  };
}

function makeVehicle(THREE, palette, mat, { color, kind }) {
  const group = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: .15 });
  const isBus = kind === 'bus';
  const length = isBus ? 1.75 : 1.0;
  const width = isBus ? .62 : .5;
  const add = (size, position, material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  add([length, isBus ? .52 : .26, width], [0, isBus ? .4 : .26, 0], body);
  if (isBus) {
    add([length - .1, .2, width + .01], [0, .5, 0], mat.glass);
    add([length + .01, .06, width + .02], [0, .22, 0], palette.blue);
    add([.02, .3, width * .7], [length / 2 + .005, .46, 0], mat.glass);
  } else {
    add([.52, .22, width - .06], [-.06, .5, 0], body);
    add([.54, .15, width - .04], [-.06, .5, 0], mat.glass);
  }
  const tire = new THREE.MeshStandardMaterial({ color: '#15171b', roughness: .9 });
  [-1, 1].forEach((fx) => [-1, 1].forEach((fz) => {
    add([.24, .24, .1], [fx * length * .32, .13, fz * (width / 2)], tire);
  }));
  add([.03, .07, .1], [length / 2 + .01, isBus ? .3 : .3, width * .3], palette.lamp);
  add([.03, .07, .1], [length / 2 + .01, isBus ? .3 : .3, -width * .3], palette.lamp);
  const brakeMaterial = new THREE.MeshStandardMaterial({ color: '#ff2a1d', emissive: '#ff2a1d', emissiveIntensity: .25 });
  const brake = add([.03, .07, width * .8], [-length / 2 - .01, .32, 0], brakeMaterial);
  group.userData.brakeLights = brake;
  return group;
}
