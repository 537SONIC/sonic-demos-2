// 兩頁共用。遊戲座標的 1 單位 = 9.54 m。模型轉身半徑含手、衣物及裝飾。
// 由 measure-avatars.mjs 擷取 12 位角色的網格頂點，分為站立步行及含特殊動作兩種。
import {fromMetres,groundHeightAt,scale as metres} from './campus-map.js';

export const envelopes =
{"sonic":{"walk":[1.258,4.429],"all":[2.16,5.312]},"principal":{"walk":[1.475,4.162],"all":[2.278,5.089]},"alpaca":{"walk":[1.703,4.237],"all":[2.243,5.138]},"egyptian":{"walk":[1.311,4.111],"all":[2.208,5.046]},"roman":{"walk":[1.797,4.517],"all":[2.621,5.409]},"palaceMaid":{"walk":[1.162,4.841],"all":[2.247,5.719]},"guangong":{"walk":[1.467,4.691],"all":[3.305,5.474]},"mazu":{"walk":[1.377,4.564],"all":[2.28,5.455]},"athena":{"walk":[1.705,4.627],"all":[3.291,5.564]},"zeus":{"walk":[1.492,4.091],"all":[2.597,5.029]},"wukong":{"walk":[1.768,4.09],"all":[3.491,6.495]},"change":{"walk":[1.643,4.834],"all":[2.586,7.471]}}
;
// 三種外觀由玩家決定。以全員步行姿勢的轉身半徑及最高點加緩衝，
// 保留換角空間。小人不含飾品的頭頂也須達到圓環 YZU 的 2.454 m。
export const SIZES = {
  full:{scale:.90,radius:1.645,foot:.30,height:4.39,label:'巨人模式',speed:1.35,keyboard:3.1},
  half:{scale:.132,radius:.247,foot:.17,height:.650,label:'一般模式',speed:.43,keyboard:.83},
  mini:{scale:.070,radius:.135,foot:.135,height:.348,label:'小人模式・小人視角',speed:.205,keyboard:.40}
};

// 8.1 兩種模型實際三角面，公尺座標 [西、北、東、南、最低板底絕對高]。
// 只取通行範圍上的板底。物件外框整體投影到地面會封死橋下。
export const soffits = [
  [-59.59,120.93,-54.41,139.07,5.455,'三館－七館空橋']
];
const ceilings=soffits.map(([w,n,e,s,y,label])=>{
  const [x0,z0]=fromMetres(e,n),[x1,z1]=fromMetres(w,s);
  return {x0,x1,z0,z1,y:y/metres,label};
});
export function headroom(x,z,r) {
  let top=Infinity;
  for(const b of ceilings){
    const dx=Math.max(b.x0-x,0,x-b.x1),dz=Math.max(b.z0-z,0,z-b.z1);
    if(dx*dx+dz*dz<=r*r)top=Math.min(top,b.y);
  }
  return Number.isFinite(top)?top-groundHeightAt(x,z):Infinity;
}
// 補上三館主牆與凸柱，以及七館北牆在原有一樓剖面外的部分。
export function registerPassage(add){
  function wall(w,n,e,s,tag){
    const [x,z]=fromMetres((w+e)/2,(n+s)/2);
    add({x,z,width:(s-n)/metres,depth:(e-w)/metres,tag});
  }
  wall(-67,121.48,-47,122.155,'三館南牆');
  for(const x of [-66.75,-59.25,-51.75])wall(x-.31,122.14,x+.31,122.385,'三館凸柱');
  wall(-65,137.5,-47,137.85,'七館北牆');
}

// 只有伸手、拖曳或跳躍可能碰到障礙時才量當幀的姿勢。
// 用可見零件的包圍盒八角點，包含帽飾和手持物，排除貼地的圓形影子。
function posedBounds(root, origin) {
  let radius2=0, height=0;
  root.updateWorldMatrix(true,true);
  root.traverseVisible(mesh=>{
    if (!mesh.isMesh || mesh.geometry.type==='CircleGeometry' ||
        !mesh.material.visible || mesh.material.opacity<=0) return;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const {min,max}=mesh.geometry.boundingBox;
    const e=mesh.matrixWorld.elements;
    for(let i=0;i<8;i++){
      const u=i&1?min.x:max.x, v=i&2?min.y:max.y, w=i&4?min.z:max.z;
      const x=e[0]*u+e[4]*v+e[8]*w+e[12]-origin.x;
      const z=e[2]*u+e[6]*v+e[10]*w+e[14]-origin.z;
      radius2=Math.max(radius2,x*x+z*z);
      height=Math.max(height,e[1]*u+e[5]*v+e[9]*w+e[13]-origin.y);
    }
  });
  return [Math.sqrt(radius2),height];
}

export function makeBody(c,graph,initial='full'){
  let size=SIZES[initial];
  // 角色的轉身外框固定，不能沿用行人系統「靠近步道即縮窄碰撞範圍」的例外。
  // 建築、橋、標誌、球網、圍欄、水域及活動區都用完整轉身半徑。
  // 只有原始地景切片（樹腳、花台等）按固定足部中心檢查，保留掃掠邊距。
  const clear=(x,z,r)=>size.height<=headroom(x,z,r)&&
    c.isClearStatic(x,z,r,size.foot+Math.max(0,r-size.radius));
  let amplitude=1;
  return {
    clear,
    get size(){return size},
    canSet(mode,{x,z}){
      const next=SIZES[mode];
      return !!next && next.height<=headroom(x,z,next.radius) && c.isClearStatic(x,z,next.radius,next.foot);
    },
    set(mode,nav){
      size=SIZES[mode];
      amplitude=1;
      nav.setRadius(size.radius);
    },
    step(x,z,dx,dz){return c.stepWithSlide(x,z,dx,dz,size.radius,clear)},
    fit(avatar,walker,extended,dt){
      const {x,z}=walker.position;
      const bounds=envelopes[avatar.id]||envelopes.sonic;
      const k=size.scale;
      avatar.object.scale.setScalar(k);
      const fits=(r,h)=>h+.005<=headroom(x,z,r+.004)&&c.isClearStatic(x,z,r+.004,size.foot);
      const [r,h]=bounds.all;
      // 收手後緩慢恢復原動作。不能因揮手／跳躍、牆距或鏡頭改變整個角色的大小。
      amplitude=Math.min(1,amplitude+dt*4);
      if (amplitude<1) avatar.reduceGesture(amplitude);
      if (!fits(r*k,h*k) && !fits(...posedBounds(avatar.object,walker.position))) {
        do {
          amplitude=Math.max(0,amplitude-.2);
          avatar.reduceGesture(amplitude);
        } while (amplitude>0 && !fits(...posedBounds(avatar.object,walker.position)));
      }
      return k;
    }
  };
}
// 透明的點按區與物理碰撞分開。輪廓極小時仍能從遠處點選。
export function sizeHitBox(proxy,k,id='sonic'){
  const [r,h]=(envelopes[id]||envelopes.sonic).walk;
  const width=2*r*k+.02,height=h*k+.02;
  proxy.scale.set(width/2,height/4.1,width/1.8);
  proxy.position.y=height*.5;
}
export function nearAvatar(pointer,walker,camera,canvas){
  const p=walker.position.clone();
  p.y+=walker.userData.hitProxy.position.y;
  p.project(camera);
  if(Math.abs(p.z)>1)return false;
  return Math.hypot((pointer.x-p.x)*canvas.clientWidth/2,(pointer.y-p.y)*canvas.clientHeight/2)<14;
}
