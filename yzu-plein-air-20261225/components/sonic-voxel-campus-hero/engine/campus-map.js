import { createVehicleTraffic } from './traffic-routes.js';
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
  v9.water.position.copy(v9.root.position);
  v9.water.scale.copy(v9.root.scale);
  v9.water.quaternion.copy(v9.root.quaternion);
  for(const lightGroup of [v9.night,v9.exteriorNight]){
    lightGroup.position.copy(v9.root.position);lightGroup.scale.copy(v9.root.scale);lightGroup.quaternion.copy(v9.root.quaternion);
  }
  scene.add(v9.root,v9.district,v9.water,v9.night,v9.exteriorNight);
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
    curve.arcLengthDivisions=Math.max(200,points.length*8);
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

  // 動態車流沿校門及環校道路，行人圓環不包含在任何車輛路線內。
  const [cx,cz]=fromMetres(121,326);
  const lane=sampleCurve(roundedRectPoints(cx,cz,169/scale,85/scale,42.5/scale,0,14),{closed:true,step:.2});
  const track=createTrackRunners(THREE,dynamic,lane,sampleAt);
  let pedestrianProvider=()=>[];
  function setPedestrianProvider(provider){pedestrianProvider=provider??(()=>[]);}
  const traffic=createVehicleTraffic({THREE,dynamic,scale,groundHeightAt,fromMetres,toMetres,road,
    sampleCurve,sampleAt,pedestrianBodies:()=>pedestrianProvider(),runnerBodies:track.getBodies,decorate:dressActor});
  const getTrafficBodies=traffic.getBodies,getRunnerBodies=track.getBodies;
  function getVehicleObstacles(){return [...getTrafficBodies(),...getRunnerBodies()];}
  function update(delta){
    v9.updateWater(delta);
    traffic.update(delta);
    track.update(delta,[...pedestrianProvider(),...getTrafficBodies()]);
  }

  return {
    v9,insideCampus,limitPan,origin,ready,switchQuality,dynamic,tags,get readyState(){return v9.detailed&&!v9.loading},
    campusPolygon,blockedPolygons,buildingPolygons,lakePolygon,staticObstacles,getVehicleObstacles,
    cafe,chunYuTang,groundHeightAt,update,setTraffic:traffic.setTraffic,setTrackJoggers:track.setTrackJoggers,
    setObstacles:traffic.setObstacles,getTrafficBodies,getRunnerBodies,setPedestrianProvider,
    trafficState:traffic.state,trafficReady:traffic.ready,materials:mat,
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
