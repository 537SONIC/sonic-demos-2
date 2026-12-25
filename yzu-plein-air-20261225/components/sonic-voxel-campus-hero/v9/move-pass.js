import {interactiveTarget} from './interactive-target.js';
import * as T from 'three';

// An independent 3-D level carries the distant campus during continuous motion.
// Original near buildings and the dynamic world share its depth buffer. No
// geometry is destroyed, displaced or substituted in the detailed scene.
export function movingPass(renderer,scene,camera,campus){
  const blit=interactiveTarget(renderer,scene,camera);
  const v9=campus.v9,root=v9.root, eye=new T.Vector3();
  const lastPos=new T.Vector3(),lastRot=new T.Quaternion();
  let started=false, lastFov=0, lastDynamic=false;
  let joined, twins, near=[],prevNear=new Set();
  const selected=new Set([3,4,6,14,26,27,28,29,30,31,32,33,34,35,36,39,40,41,42,43,44,45,46,47,48,55,56,57]);
  function setup(m){
    const group=m.root;
    if(group.parent!==scene){
      group.position.copy(root.position);
      group.rotation.copy(root.rotation);
      group.scale.copy(root.scale);
      group.visible=false;
      scene.add(group);
    }
    const byId=new Map(group.children.map(o=>[o.userData.campusId,o]));
    twins=root.children.map(full=>{
      const id=full.userData.campusId;
      const [a,b]=full.userData.bounds;
      return {id,full,proxy:byId.get(id),box:new T.Box3(new T.Vector3(...a),new T.Vector3(...b))};
    });
    joined=root.children[0];
  }
  function drawMoving(m,draw){
    if(joined!==root.children[0])setup(m);
    const group=m.root,shadow=renderer.shadowMap.enabled;
    root.worldToLocal(camera.getWorldPosition(eye));
    near.length=0;
    for(const t of twins){
      if(!t.proxy||!selected.has(t.id)||!t.full.visible)continue;
      const dist=t.box.distanceToPoint(eye);
      if(dist<(prevNear.has(t.id)?83:70))near.push({id:t.id,dist});
    }
    near.sort((a,b)=>a.dist-b.dist);
    prevNear=new Set(near.slice(0,3).map(k=>k.id));
    if(prevNear.has(39)||prevNear.has(57)){prevNear.add(39);prevNear.add(57)}
    // Visible flags are restored even when WebGL loses its context mid-frame.
    try{
      for(const item of twins){
        const {id,proxy,full}=item;
        item.wasFull=full.visible;
        if(!proxy)continue;
        item.wasProxy=proxy.visible;
        if(prevNear.has(id))proxy.visible=false;
        else full.visible=false;
      }
      group.visible=true;
      renderer.shadowMap.enabled=false;
      draw();
    }finally{
      renderer.shadowMap.enabled=shadow;
      group.visible=false;
      for(const t of twins){
        t.full.visible=t.wasFull;
        if(t.proxy)t.proxy.visible=t.wasProxy;
      }
    }
  }
  return draw=>{
    const dynamic=campus.dynamic.visible, full=v9.detailed;
    const d=lastPos.distanceToSquared(camera.position), r=1-Math.abs(lastRot.dot(camera.quaternion));
    const changing=started && (d>1e-7||r>1e-10||Math.abs(lastFov-camera.fov)>.0001);
    const use=changing && full && v9.motion && dynamic && lastDynamic;
    started=true;lastDynamic=dynamic;
    lastPos.copy(camera.position);lastRot.copy(camera.quaternion);lastFov=camera.fov;
    v9.phase=full?'detail':'initial';
    if(!full&&dynamic) {
      const shadow=renderer.shadowMap.enabled;
      try { renderer.shadowMap.enabled=false;blit() }
      finally { renderer.shadowMap.enabled=shadow }
      return true;
    }
    if(!use)return false;
    v9.phase='motion';
    drawMoving(v9.motion,blit);
    return true;
  };
}
