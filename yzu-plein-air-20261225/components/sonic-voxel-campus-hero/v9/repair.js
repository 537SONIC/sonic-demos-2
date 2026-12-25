// 第八版一館西北角有兩段 0.60 × 3.57 × 1.22 m 的磚柱超出樓板，
// 西側窗框背面離牆約 0.15 m。以下修正只適用 8.1 還原後的館內座標。
// 不變更原始 GLB、柱列節距、南牆、門廊及根節點地理位置。
export function repair(root) {
 const hall=root.children.find(o=>o.name==='元智一館');
 if(!hall || hall.userData.westFit)return hall?.userData.westFit;
 const brick=hall.children.find(o=>o.name.endsWith(' · brick')&&!o.isInstancedMesh);
 if(!brick || Math.abs(brick.matrix.elements[12]+84)>.001 ||
    Math.abs(brick.matrix.elements[14]+33)>.001)return;
 const p=brick.geometry.getAttribute('position'), select=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(x < -47.98 && x > -48.60 && y > 18.52 && y < 25.68 && z > -13.39 && z < -12.15)select.push(i);
 }
 if(select.length!==48)return;
 // 令柱外緣 X = −129.50，與其下北翼外牆平齊。
 for(const i of select)p.setX(i,p.getX(i)+3.09);
 p.needsUpdate=true;brick.geometry.computeBoundingBox();brick.geometry.computeBoundingSphere();
 // 以整組平移保留玻璃、分格及外框的相對位置，讓框背進入磚面約 1 cm。
 const frames=hall.children.find(o=>o.name.endsWith(' · plain')&&!o.isInstancedMesh);
 const glass=hall.children.find(o=>o.name.endsWith(' · glass')&&o.isInstancedMesh);
 const f=frames?.geometry.getAttribute('position'),m=glass?.instanceMatrix,edge=[],panes=[];
 if(f&&m){
  for(let i=0;i<f.count;i++){
   const x=f.getX(i)+frames.matrix.elements[12],z=f.getZ(i)+frames.matrix.elements[14];
   if(x<-129.62&&x>-129.94&&z>-43.49&&z<-32.55&&f.getY(i)<25.4&&f.getY(i)>1.25)edge.push(i);
  }
  for(let i=0;i<m.count;i++){
   const j=i*16+12,x=m.array[j]+glass.matrix.elements[12],z=m.array[j+2]+glass.matrix.elements[14];
   if(z>=-43.48&&z<=-32.565&&[-129.84,-129.882].some(v=>Math.abs(x-v)<.0002))panes.push(j);
  }
 }
 const all=(edge.length===504||edge.length===1512)&&panes.length===28;
 if(all){
  for(const i of edge)f.setX(i,f.getX(i)+.16);
  for(const j of panes)m.array[j]+=.16;
  f.needsUpdate=m.needsUpdate=true;
  frames.geometry.computeBoundingBox();frames.geometry.computeBoundingSphere();
  glass.computeBoundingBox();glass.computeBoundingSphere();
 }
 const fit={vertices:select.length,windowParts:all?panes.length+edge.length/24:0};
 hall.userData.westFit=fit;
 return fit;
}
