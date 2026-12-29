import { naturalTreeRoots } from './tree-roots.js';
import { removeEntrancePlatform, prepareLake } from './lake.js';
import {clearTreeIntersections} from './clearance.js';
import { roundLandscape } from './rounded-landscape.js';
import { createCampusNight } from './campus-night.js';
import { nightProfile } from './night-lights.js';
import {paintMaterials} from '../oil/pigment.js';
import {horizon} from './horizon.js';
import {prepareSpatial} from './spatial.js';
import {prepareLighting} from './lighting.js';
import {repair} from './repair.js';
import {prepareNaturalCanopies} from './nature-canopy.js';
import {b16Phases,b16Phase} from './b16-site.js';
import {createB16} from './b16-model.js';
/**
 * Shared public scene. The local coordinate system is in metres, relative to
 * the roundabout. Do not apply a building's GLB translation a second time.
 */
import * as THREE from 'three';
import { MeshoptDecoder } from './decoder.js';

// 讓模型清單與分區沿用載入器的版本，避免重訪時混用舊快取。
const version = new URL(import.meta.url).search;
const asset = name => name.endsWith('.bin')
  ? new URL(name,'https://537sonic.cc/components/sonic-voxel-campus-hero/v9/data/')
  : new URL('./data/' + name + version, import.meta.url);
const decoder = new TextDecoder();
const arrayTypes = { Float32Array, Uint8Array, Uint16Array, Uint32Array, Int8Array, Int16Array };
const materialTypes = {
  MeshLambertMaterial: THREE.MeshLambertMaterial,
  MeshBasicMaterial: THREE.MeshBasicMaterial,
  MeshStandardMaterial: THREE.MeshStandardMaterial,
};
async function request(name, signal) {
  const r = await fetch(asset(name), { signal });
  if (!r.ok) throw new Error(name + ' HTTP ' + r.status);
  return r;
}
async function readZone(name, signal) {
  let data = await (await request(name, signal)).arrayBuffer();
  if (new Uint8Array(data, 0, 1)[0] === 31) {
    const decoded = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
    data = await new Response(decoded).arrayBuffer();
  }
  const n = new DataView(data).getUint32(0,true);
  const parts = JSON.parse(decoder.decode(new Uint8Array(data,4,n)));
  function read([at,bytes,type,width,count,normalized,mode]) {
    const src = new Uint8Array(data,4+n+at,bytes);
    const Type = arrayTypes[type];
    const array = new Type(width*count), dst = new Uint8Array(array.buffer);
    if (mode === 'RAW') dst.set(src);
    else MeshoptDecoder.decodeGltfBuffer(dst, count, Type.BYTES_PER_ELEMENT*width, src, mode);
    return new THREE.BufferAttribute(array, width, normalized);
  }
  return {parts, read};
}
function release(state) {
  for (const g of state.groups) g.traverse(o=>{
    if (!o.isMesh) return;
    o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
  if(state.lake){state.lake.geometry.dispose();state.lake.material.dispose();}
  state.b16?.dispose();
  state.nature?.dispose();
  state.night?.dispose();
  for (const m of state.materials) m?.dispose();
  for (const t of state.textures) t?.dispose();
}
async function makeTexture(desc, state, source, signal) {
  const blob = (await source).slice(desc.offset, desc.offset + desc.length, 'image/webp');
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding='async';
    img.src = url;
    await img.decode();
    signal.throwIfAborted();
    const t = new THREE.Texture(img);
    for (const [key,value] of Object.entries(desc)) {
      if (['width','height','file','offset','length'].includes(key)) continue;
      if (Array.isArray(value)) t[key].fromArray(value);
      else t[key] = value;
    }
    t.needsUpdate = true;
    state.textures.push(t);
    return t;
  } finally { URL.revokeObjectURL(url); }
}
function makeMaterial({type, ...desc}, maps) {
  const m = new materialTypes[type]();
  for (const [key,value] of Object.entries(desc)) {
    if (Array.isArray(value)) m[key].fromArray(value);
    else m[key] = /map$/i.test(key) ? maps[value] : value;
  }
  return m;
}
function populate({parts,read}, state) {
  for (const part of parts) {
    const g = new THREE.Group();
    g.name = part.name;
    g.userData = {...part.metadata, campusId:part.id, proposal:part.proposal, bounds:part.bounds};
    if (part.proposal) state.future = g;
    state.groups.push(g);
    for (const desc of part.meshes) {
      const geo = new THREE.BufferGeometry();
      for (const [key,stream] of Object.entries(desc.attrs)) geo.setAttribute(key,read(stream));
      geo.setIndex(read(desc.index));
      geo.setDrawRange(...desc.ranges[0]);
      const m = state.materials[desc.material];
      let mesh;
      if (desc.instances) {
        mesh = new THREE.InstancedMesh(geo,m,desc.levels[0]);
        mesh.instanceMatrix.array.set(read(desc.instances.matrix).array);
        mesh.instanceColor = new THREE.InstancedBufferAttribute(read(desc.instances.color).array,3);
      } else {
        mesh = new THREE.Mesh(geo,m);
      }
      mesh.name = desc.name;
      mesh.matrix.fromArray(desc.matrix);
      mesh.matrix.decompose(mesh.position,mesh.quaternion,mesh.scale);
      mesh.matrixAutoUpdate = false;
      mesh.castShadow = desc.castShadow;
      mesh.receiveShadow = desc.receiveShadow;
      mesh.renderOrder = desc.renderOrder;
      mesh.visible = desc.visible;
      g.add(mesh);
      geo.computeBoundingSphere();
      if (mesh.isInstancedMesh) mesh.computeBoundingSphere();
    }
  }
}
// 保留全部原始三角形與頂點，僅將跨校地的地表索引固定分區。
// 每塊使用相同材質與緩衝區，Three.js 可略過視野外的土地及剖面。
function partitionGround(stage) {
  for (const group of stage.groups) for (const m of group.children.slice()) {
    if (m.isInstancedMesh || !/^元智校地 · 內政部|^校界剖面 · plain/.test(m.name)) continue;
    const geo=m.geometry, a=geo.getAttribute('position'), idx=geo.index.array;
    const cells=new Map(), {start,count}=geo.drawRange;
    for (let i=start; i<Math.min(idx.length,start+count); i+=3) {
      const id=Math.floor(a.getX(idx[i])/128)+1024*Math.floor(a.getZ(idx[i])/128);
      if (!cells.has(id))cells.set(id,[]);
      cells.get(id).push(idx[i],idx[i+1],idx[i+2]);
    }
    if (cells.size<2)continue;
    const point=new THREE.Vector3();
    for(const indices of cells.values()){
      const part=new THREE.BufferGeometry();
      for (const [key,value] of Object.entries(geo.attributes))part.setAttribute(key,value);
      part.setIndex(indices);part.setDrawRange(0,indices.length);
      const box=part.boundingBox=new THREE.Box3();
      for (const n of indices) box.expandByPoint(point.fromBufferAttribute(a,n));
      part.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
      const tile=m.clone();
      tile.geometry=part;
      group.add(tile);
    }
    group.remove(m);
  }
}

function empty() {
  return {groups:[], materials:[], textures:[], future:null, quality:null};
}
export function createCampus({showFuture=true, onProgress=null}={}) {
  const exterior=horizon();
  const root = new THREE.Group();
  root.name = '元智大學 · 9.4';
  const water=new THREE.Group(), waterClock={value:0};
  water.name='戲綠塘 · 動態水面';
  const night=new THREE.Group();night.name='校內 · 夜景';night.userData.pondReflectable=true;
  let profile=nightProfile(12);
  let current=empty(), active=null, disposed=false;
  let natureEnabled=new URLSearchParams(location.search).get('nature')!=='off',natureRevision=0,natureSurface=true;
  let b16Stage=b16Phase(new URLSearchParams(location.search).get('b16')),b16Revision=0;
  const b16Select=document.createElement('select');b16Select.id='b16-stage';b16Select.hidden=true;b16Select.tabIndex=-1;
  b16Select.setAttribute('aria-label','半導體及環科中心大樓階段');
  for(const [value,label] of b16Phases)b16Select.add(new Option(label,value));
  (document.querySelector('.hud-native')??document.body).append(b16Select);
  function syncB16(){
    b16Select.value=b16Stage;document.documentElement.dataset.b16Stage=b16Stage;
    if(current.b16)root.userData.b16=current.b16.report;
    root.userData.b16Revision=++b16Revision;window.dispatchEvent(new Event('b16-stage-change'));
  }
  function setB16Phase(next){next=b16Phase(next);if(next===b16Stage)return;b16Stage=next;current.b16?.apply(next);syncB16();}
  b16Select.addEventListener('change',()=>setB16Phase(b16Select.value));syncB16();
  const natureButton=document.createElement('button');
  natureButton.id='nature-toggle';natureButton.type='button';natureButton.hidden=true;natureButton.tabIndex=-1;
  natureButton.setAttribute('aria-label','切換校內自然景觀');
  (document.querySelector('.hud-native')??document.body).append(natureButton);
  function syncNature(){
    natureButton.setAttribute('aria-pressed',String(natureEnabled));
    document.documentElement.dataset.nature=natureEnabled?'on':'off';
    if(current.nature)root.userData.nature={...current.nature.report,enabled:natureEnabled,surfaceEnabled:natureEnabled&&natureSurface};
    root.userData.natureRevision=++natureRevision;
  }
  function setNature(next){
    next=Boolean(next);if(next===natureEnabled)return;
    natureEnabled=next;current.nature?.apply(next);syncNature();
  }
  function setNatureSurface(next){
    next=Boolean(next);if(next===natureSurface)return;
    natureSurface=next;current.nature?.setSurface(next);syncNature();
  }
  natureButton.addEventListener('click',()=>setNature(!natureEnabled));
  syncNature();
  // 每個版本僅組裝一次，鏡頭距離不參與版本、繪製範圍或實例數量的選擇。
  async function prepare(quality, signal) {
    const stage=empty();
    try {
      const manifest = await (await request(quality+'.json',signal)).json();
      if (manifest.quality!==quality) throw Error('版本清單不符');
      await MeshoptDecoder.ready;
      const textures = new Map(), bundles = new Map();
      const files=Object.values(manifest.files);
      const zones = files.map(entry=>readZone(entry.file,signal));
      // Start geometry fetches while the shared texture bundle is decoding.
      const decoded = Promise.all(zones);
      decoded.catch(()=>{});
      const maps = await Promise.all(manifest.maps.map(desc=>{
        const key=JSON.stringify(desc);
        if (!bundles.has(desc.file)) bundles.set(desc.file,request(desc.file,signal).then(r=>r.blob()));
        if (!textures.has(key)) textures.set(key,makeTexture(desc,stage,bundles.get(desc.file),signal));
        return textures.get(key);
      }));
      stage.materials=manifest.materials.map(m=>makeMaterial(m,maps));
      let next=0, done=0;
      async function loadNext() {
        while(next<files.length) {
          const index=next++, entry=files[index];
          const zone=await zones[index];
          if (signal.aborted) return;
          populate(zone,stage);
          done++;
          onProgress?.(done,files.length,entry.file);
        }
      }
      await Promise.all([decoded,loadNext(),loadNext(),loadNext()]);
      if (signal.aborted||disposed) return;
      if (stage.groups.length!==57 || !stage.future) throw Error('分區缺漏');
      stage.groups.sort((a,b)=>a.userData.campusId-b.userData.campusId);
      stage.future.visible=showFuture;
      stage.quality=quality;
      // 在場景外完成修正，失敗時保留上一版、鏡頭、時間及動態物件。
      const candidate=new THREE.Group();
      candidate.add(...stage.groups);
      repair(candidate);
      const rootRepair=naturalTreeRoots(stage.groups,quality);
      const treeClearance=clearTreeIntersections(stage.groups,quality);
      const removedPlatformTriangles=removeEntrancePlatform(stage.groups);
      stage.lake=prepareLake(stage.groups,waterClock);
      const roundness=roundLandscape(stage.groups,quality);
      stage.b16=createB16({quality,phase:b16Stage,painted:true});stage.b16.updateNight(profile);
      stage.groups.push(stage.b16.group);stage.materials.push(...stage.b16.materials);stage.textures.push(...stage.b16.textures);
      stage.night=createCampusNight(stage.groups);stage.night.update(profile);
      partitionGround(stage);
      prepareSpatial(stage,THREE);
      prepareLighting(stage);
      stage.nature=prepareNaturalCanopies(stage,natureEnabled,natureSurface);
      paintMaterials([...stage.materials,stage.lake.material]);
      // The former schematic landscape is part of the original model. Only the
      // aligned test layer hides those outside-only placeholders, without editing
      // the geometry or manifests of any self-made campus group.
      if (exterior.district.userData.scoutMode||exterior.district.userData.scoutReady) {
        for (const group of stage.groups) {
          if (group.name.startsWith('校界外')) group.visible = false;
        }
      }
      signal.throwIfAborted();
      if(disposed)return;
      root.clear();
      root.add(...stage.groups);
      water.clear();water.add(stage.lake);
      night.clear();night.add(stage.night.group);
      root.userData={...manifest.meta,location:manifest.location,quality,rootRepair,treeClearance,removedPlatformTriangles,roundness,waterSurface:stage.lake.userData};
      root.updateMatrixWorld(true);
      const old=current;
      current=stage;current.b16.apply(b16Stage);syncB16();
      current.nature.apply(natureEnabled);current.nature.setSurface(natureSurface);syncNature();
      // These transforms are fixed in the source, including the repairs.
      for(const g of stage.groups)g.traverse(o=>{if(o.matrixAutoUpdate)o.updateMatrix();o.matrixAutoUpdate=false});
      release(old);
    } finally {
      if (current!==stage) release(stage);
    }
  }
  function load(quality='lite') {
    if(disposed || !['lite','master'].includes(quality)) return Promise.reject(Error('無效的精度或地圖已關閉'));
    if(active?.quality===quality) return active.promise;
    active?.controller.abort();
    active=null;
    if(current.quality===quality) return Promise.resolve(root);
    const controller=new AbortController();
    const promise=prepare(quality,controller.signal).then(()=>root).catch(e=>{
      if(controller.signal.aborted) return root;
      controller.abort();
      throw e;
    }).finally(()=>{if(active?.controller===controller)active=null});
    active={controller,promise,quality};
    return promise;
  }
  function setFuture(flag) {
    showFuture=Boolean(flag);
    if(current.future)current.future.visible=showFuture;
  }
  function dispose(){
    disposed=true;
    active?.controller.abort();
    exterior.dispose();natureButton.remove();b16Select.remove();
    root.clear();root.removeFromParent();
    water.clear();water.removeFromParent();
    night.clear();night.removeFromParent();
    release(current);current=empty();
  }
  return {root,district:exterior.district,water,night,exteriorNight:exterior.night,load,setFuture,dispose,
    setNight(hours,kind){profile=nightProfile(hours,kind);current.night?.update(profile);current.b16?.updateNight(profile);exterior.setNight(profile);},
    updateExterior(camera,target){if(current.quality)exterior.update?.(camera,target);},
    updateWater(delta){waterClock.value+=Math.max(0,delta);},
    setB16Phase,get b16Phase(){return b16Stage},get b16(){return current.b16},
    setNature,setNatureSurface,get natureEnabled(){return natureEnabled},get natureSurface(){return natureSurface},
    get detailed(){return !!current.quality},
    get quality(){return current.quality},
    get future(){return current.future},get loading(){return active?.quality||null}};
}
