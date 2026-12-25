// 一次性分區。各分區仍沿用原始三角形、仿射矩陣、色彩與材質。
// 不透明物件按位置分區，透明物件不重新排序。每幀只排除視錐外或整批背向相機的區塊。
export function prepareSpatial(stage, T) {
  const point=new T.Vector3(), item=new T.Matrix4(), bound=new T.Box3();
  const piece=(a,b,c)=>a+4096*(b+4096*c);
  for(const group of stage.groups) for(const m of group.children.slice()){
    if(!m.isMesh||m.material.transparent||!m.visible)continue;
    const geo=m.geometry, idx=geo.index?.array, pos=geo.getAttribute('position');
    if(!idx||!pos)continue;
    if(!geo.boundingBox)geo.computeBoundingBox();
    if(m.isInstancedMesh&&!m.boundingBox)m.computeBoundingBox();
    const start=geo.drawRange.start,end=Math.min(idx.length,start+geo.drawRange.count);
    const inst=m.isInstancedMesh, tris=(end-start)/3*(inst?m.count:1);
    const sphere=inst?m.boundingSphere:geo.boundingSphere;
    if(!sphere||tris<2500||sphere.radius<60||(sphere.radius<110&&tris<7000))continue;
    if(/^元智校地 · 內政部|^校界剖面 · plain/.test(m.name))continue;
    const cells=new Map(), side=tris>=12000?56:96;
    function put(i,x,y,z) {
      const k=piece(Math.round(x/side),Math.round(z/side),Math.round(y/80));
      let list=cells.get(k);if(!list)cells.set(k,list=[]);list.push(i);
    }
    if(inst) {
      for(let i=0;i<m.count;i++) {
        m.getMatrixAt(i,item);point.copy(geo.boundingSphere.center).applyMatrix4(item);
        put(i,point.x,point.y,point.z);
      }
    } else {
      for(let i=start;i<end;i+=3){
        const k=idx[i];put(i,pos.getX(k),pos.getY(k),pos.getZ(k));
      }
    }
    if(cells.size<2)continue;
    for(const ids of cells.values()){
      let child;
      const box=new T.Box3();
      if(inst){
        child=new T.InstancedMesh(geo,m.material,ids.length);
        if(m.instanceColor)child.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*ids.length),3);
        for(let j=0;j<ids.length;j++){
          const i=ids[j];m.getMatrixAt(i,item);child.setMatrixAt(j,item);
          if(m.instanceColor)child.instanceColor.copyAt(j,m.instanceColor,i);
          box.union(bound.copy(geo.boundingBox).applyMatrix4(item));
        }
        child.boundingBox=box;
        child.boundingSphere=box.getBoundingSphere(new T.Sphere());
        T.Mesh.prototype.copy.call(child,m,false);
      } else {
        const part=new T.BufferGeometry();
        for(const key in geo.attributes)part.setAttribute(key,geo.attributes[key]);
        const sub=new idx.constructor(ids.length*3);
        let j=0;
        for(const i of ids) for(let k=i;k<i+3;k++){
          sub[j++]=idx[k];box.expandByPoint(point.fromBufferAttribute(pos,idx[k]));
        }
        part.setIndex(new T.BufferAttribute(sub,1));part.setDrawRange(0,j);
        part.boundingBox=box;
        part.boundingSphere=box.getBoundingSphere(new T.Sphere());
        child=m.clone(false);child.geometry=part;
      }
      group.add(child);
    }
    group.remove(m);
  }
  partitionFaces(stage,T);
}

// 只處理固定、不透明、單面的大塊面。每個三角形依幾何繞序計算法向，
// 量化只用於分組；剔除以原始浮點法向的保守上界判斷，不使用量化值。
const planes=new WeakMap();
function partitionFaces(stage,T){
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
  for(const group of stage.groups)for(const m of group.children.slice()){
    const mat=m.material;
    if(!m.visible||!m.isMesh||m.isInstancedMesh||m.isSkinnedMesh||m.morphTargetInfluences||
       mat.side!==T.FrontSide||mat.wireframe||mat.transparent||mat.displacementMap)continue;
    if(/^元智校地 · 內政部|^校界剖面 · plain/.test(m.name))continue;
    const geo=m.geometry,idx=geo.index?.array,pos=geo.attributes.position;
    if(!idx||!pos)continue;
    const start=geo.drawRange.start,end=Math.min(idx.length,start+geo.drawRange.count);
    if(end-start<7500)continue;
    const buckets=new Map(),extra={items:[]};
    for(let i=start;i<end;i+=3){
      a.fromBufferAttribute(pos,idx[i]);b.fromBufferAttribute(pos,idx[i+1]);c.fromBufferAttribute(pos,idx[i+2]);
      n.crossVectors(b.sub(a),c.sub(a));
      if(n.lengthSq()<1e-14){extra.items.push(i);continue}
      n.normalize();
      const key=Math.round(n.x*5)+16*(Math.round(n.y*5)+16*Math.round(n.z*5));
      let bucket=buckets.get(key);
      if(!bucket)buckets.set(key,bucket={lo:new T.Vector3(Infinity,Infinity,Infinity),hi:new T.Vector3(-Infinity,-Infinity,-Infinity),d:Infinity,items:[]});
      bucket.lo.min(n);bucket.hi.max(n);bucket.d=Math.min(bucket.d,n.dot(a));bucket.items.push(i);
    }
    const batches=[];
    for(const block of buckets.values()){
      if(block.items.length>=380)batches.push(block);
      else for(const i of block.items)extra.items.push(i);
    }
    if(!batches.length)continue;
    if(extra.items.length)batches.push(extra);
    for(const batch of batches){
      const part=new T.BufferGeometry(),box=new T.Box3(),sub=new idx.constructor(batch.items.length*3);
      for(const k in geo.attributes)part.setAttribute(k,geo.attributes[k]);
      let j=0;
      for(const i of batch.items)for(let k=i;k<i+3;k++){
        sub[j++]=idx[k];box.expandByPoint(a.fromBufferAttribute(pos,idx[k]));
      }
      part.setIndex(new T.BufferAttribute(sub,1));part.setDrawRange(0,j);
      part.boundingBox=box;part.boundingSphere=box.getBoundingSphere(new T.Sphere());
      const child=m.clone(false);child.geometry=part;
      if(batch!==extra)planes.set(child,{lo:batch.lo,hi:batch.hi,d:batch.d});
      group.add(child);
    }
    group.remove(m);
  }
}

// 物件座標中的面可見條件為 dot(n,eye)-dot(n,a) >= 0。
// 每個分量依 eye 正負取 n 的最大值或最小值，並減去最小的 dot(n,a)。
// 上界仍嚴格小於零時，所有三角形皆背向相機。保留 1 公分容差。
function allBack(m,cam,data,T){
  const section=planes.get(m);
  if(!section||m.material.side!==T.FrontSide||m.material.wireframe)return false;
  const local=data.inv.multiplyMatrices(data.groupWorld,m.matrix);
  if(Math.abs(local.determinant())<1e-14)return false;
  const {x,y,z}=data.eye.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(local.invert());
  const {lo,hi,d}=section;
  return x*(x>=0?hi.x:lo.x)+y*(y>=0?hi.y:lo.y)+z*(z>=0?hi.z:lo.z)-d < -.01;
}

// 局部座標的精確平面測試。固定物件只在建立時算一次外框。
// 先在相機空間取六個齊次裁切平面，再直接與外框的正向支撐點比對。
const scratch=new WeakMap();
export function cullSpatial(root,camera,renderer,T){
  if(renderer.xr?.isPresenting || camera.isArrayCamera || !root.visible)return;
  let data=scratch.get(root);
  if(!data){
    data={vp:new T.Matrix4(),matrix:new T.Matrix4(),groupWorld:new T.Matrix4(),inv:new T.Matrix4(),eye:new T.Vector3(),hidden:[],masks:[]};
    data.restore=()=>{
      for(let i=0;i<data.hidden.length;i++)data.hidden[i].layers.mask=data.masks[i];
      data.hidden.length=data.masks.length=0;
    };
    scratch.set(root,data);
  }
  camera.updateWorldMatrix(true,false);root.updateWorldMatrix(true,false);
  const {vp,matrix,hidden,masks}=data;
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const checkBack=camera.isPerspectiveCamera&&camera.matrixWorld.determinant()>0&&camera.projectionMatrix.elements[0]>0&&camera.projectionMatrix.elements[5]>0;
  for (const group of root.children) {
    if(!group.visible)continue;
    data.groupWorld.multiplyMatrices(root.matrixWorld,group.matrix);
    for(const m of group.children){
      if(!m.isMesh||!m.visible||!m.layers.test(camera.layers))continue;
      // 影響光源投影的物件，即使不在鏡頭內，仍交由原生陰影流程。
      if(renderer.shadowMap.enabled && (m.castShadow || renderer.shadowMap.type===T.VSMShadowMap)) continue;
      const bounds=m.isInstancedMesh?m.boundingBox:m.geometry.boundingBox;
      if(!bounds)continue;
      matrix.multiplyMatrices(vp,data.groupWorld).multiply(m.matrix);
      let outside=false;
      const e=matrix.elements,lo=bounds.min,hi=bounds.max;
      for(let k=0;k<6;k++){
        const j=k>>1,s=k&1?-1:1;
        const a=e[3]+s*e[j],b=e[7]+s*e[j+4],c=e[11]+s*e[j+8],d=e[15]+s*e[j+12];
        if(a*(a>0?hi.x:lo.x)+b*(b>0?hi.y:lo.y)+c*(c>0?hi.z:lo.z)+d < -0.0005){
          outside=true;break;
        }
      }
      if(outside||(checkBack&&allBack(m,camera,data,T))){
        hidden.push(m);masks.push(m.layers.mask);m.layers.mask=0;
      }
    }
  }
  return data.restore;
}
