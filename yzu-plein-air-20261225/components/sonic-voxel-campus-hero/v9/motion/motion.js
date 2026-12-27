// Low-detail map for continuous movement, in the same local metres as campus.js.
import * as THREE from 'three';

const file = name => new URL(name, 'https://537sonic.cc/components/sonic-voxel-campus-hero/v9/motion/').href;
const atlasFiles = ['facade', 'map0', 'map9', 'map10', 'map11', 'map12', 'map43', 'map44'];
async function readModel(){
  const response=await fetch(file('motion.bin'));
  if(!response.ok) throw Error('motion.bin HTTP '+response.status);
  let bytes=await response.arrayBuffer();
  if(new Uint8Array(bytes,0,1)[0]===31) {
    bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  const size=new DataView(bytes).getUint32(0,true);
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)));
  return {meta,bytes,head:4+size};
}
function decode(part,bytes,head){
  const [at,size]=part.data, stride=part.uo?16:12;
  const v=new DataView(bytes,head+at,size), n=size/stride;
  const P=new Float32Array(n*3),N=new Int8Array(n*3),C=new Uint8Array(n*3);
  const U=part.uo?new Float32Array(n*2):null;
  for(let j=0;j<n;j++){
    const p=j*stride;
    for(let k=0;k<3;k++){
      P[j*3+k]=part.origin[k]+part.scale[k]*v.getUint16(p+k*2,true);
      C[j*3+k]=v.getUint8(p+6+k);
      N[j*3+k]=v.getInt8(p+9+k);
    }
    if(U)for(let k=0;k<2;k++)U[j*2+k]=part.uo[k]+part.us[k]*v.getUint16(p+12+k*2,true);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(P,3));
  geometry.setAttribute('normal',new THREE.BufferAttribute(N,3,true));
  geometry.setAttribute('color',new THREE.BufferAttribute(C,3,true));
  if(U)geometry.setAttribute('uv',new THREE.BufferAttribute(U,2));
  const [off,len]=part.indices;
  geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes.slice(head+off,head+off+len)),1));
  geometry.computeBoundingSphere();
  return geometry;
}
export async function createMotion({showFuture=true}={}){
  const root=new THREE.Group();
  root.name='元智大學 · 移動視角';
  const loader=new THREE.TextureLoader();
  const model=readModel();
  const textures={},materials={},zones=new Map();
  const dispose=()=>{
    root.removeFromParent();
    root.traverse(o=>o.geometry?.dispose());
    for(const mat of Object.values(materials))mat.dispose();
    for(const texture of Object.values(textures))texture.dispose();
    root.clear();zones.clear();
  };
  try{
    const [{meta,bytes,head}]=await Promise.all([model,...atlasFiles.map(async name=>{
      const key=name+'.webp';
      const t=await loader.loadAsync(file(key));
      t.colorSpace=THREE.SRGBColorSpace;
      textures[key]=t;
    })]);
    for(const [key,desc] of Object.entries(meta.materials)){
      const map=textures[desc.file]||null;
      if(desc.repeat && map)map.wrapS=map.wrapT=THREE.RepeatWrapping;
      materials[key]=new THREE.MeshLambertMaterial({
        map,vertexColors:true,side:THREE.DoubleSide,alphaTest:desc.alphaTest||0,
        depthWrite:!desc.transparent,transparent:!!desc.transparent,opacity:desc.opacity??1,
        forceSinglePass:true
      });
    }
    for(const part of meta.parts){
      let group=zones.get(part.id);
      if(!group){
        group=new THREE.Group();group.name=part.name;
        group.userData={campusId:part.id,proposal:part.id===56};
        zones.set(part.id,group);
      }
      const mesh=new THREE.Mesh(decode(part,bytes,head),materials[part.key]);
      mesh.name=part.name;mesh.renderOrder=meta.materials[part.key].order||0;
      mesh.matrixAutoUpdate=false;group.add(mesh);
    }
    root.add(...[...zones.values()].sort((a,b)=>a.userData.campusId-b.userData.campusId));
    const future=zones.get(56);
    const setFuture=flag=>{future.visible=!!flag};
    setFuture(showFuture);
    return {root, future, setFuture, dispose, zones};
  }catch(e){dispose();throw e}
}
