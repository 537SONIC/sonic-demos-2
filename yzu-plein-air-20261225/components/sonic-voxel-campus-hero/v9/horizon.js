import {paintMaterials} from '../oil/pigment.js';
import * as T from 'three';
import {createRimGeometry,rimHeight} from './rim.js';

// 校外只供觀看。校地、導覽、角色碰撞、點選與路徑搜尋只使用原有的校內資料。
// Map data © OpenStreetMap contributors, ODbL. https://www.openstreetmap.org/copyright
const asset = file => file === 'district.webp'
  ? new URL(file, 'https://537sonic.cc/components/sonic-voxel-campus-hero/v9/')
  : new URL(file + new URL(import.meta.url).search, import.meta.url);
function town(blocks) {
 const xyz=[],rgb=[];
 const point=(v,h,c)=>{xyz.push(v.x,h,v.y);rgb.push(c.r,c.g,c.b)};
 const palette=[0xdad4c4,0xd6c5b5,0xbacbd1,0xd4d6d3,0xcebeaf,0xc2cecd];
 for(const [height,shade,...coords] of blocks){
   if(!height){
     // Fixed faceted foliage in the same buffer as the roofs, no extra material or animation.
     const [x,z,r]=coords,base=rimHeight(x,z);
     const c=new T.Color([0x779752,0x779e62,0x88a85d][shade]);
     const ring=a=>new T.Vector2(x+Math.cos(a)*r,z+Math.sin(a)*r);
     const apex=new T.Vector2(x,z);
     for(let i=0;i<5;i++){
       const a=i*Math.PI*.4,b=ring(a),d=ring(a+Math.PI*.4);
       const leaf=c.clone().multiplyScalar(.88+.24*Math.cos(a));
       point(apex,base+1.86*r,c);point(d,base+.81*r,leaf);point(b,base+.81*r,leaf);
       leaf.multiplyScalar(.62);
       point(apex,base-1.8,leaf);point(b,base+.81*r,leaf);point(d,base+.81*r,leaf);
     }
     continue;
   }
   const shape=[];
   for(let i=0;i<coords.length;i+=2)shape.push(new T.Vector2(coords[i],coords[i+1]));
   if(!T.ShapeUtils.isClockWise(shape))shape.reverse();
   const roof=new T.Color(palette[shade]);
   const levels=shape.map(p=>rimHeight(p.x,p.y));
   const top=Math.max(...levels)+height,bottom=Math.min(...levels)-4;
   for(const [a,b,c] of T.ShapeUtils.triangulateShape(shape,[])){
     point(shape[c],top,roof);point(shape[b],top,roof);point(shape[a],top,roof);
   }
   for(let i=0;i<shape.length;i++){
     const a=shape[i],b=shape[(i+1)%shape.length],len=a.distanceTo(b);
     if(!len)continue;
     const wall=roof.clone().multiplyScalar(.69+.16*(.8*(b.y-a.y)+.6*(b.x-a.x))/len);
     point(a,bottom,wall);point(b,bottom,wall);point(b,top,wall);
     point(a,bottom,wall);point(b,top,wall);point(a,top,wall);
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 return geo;
}
export function horizon(){
 const district=new T.Group();
 district.name='校界外 · 中壢與內壢周邊示意';
 district.renderOrder=10;
 const controller=new AbortController();
 let closed=false;
 function add(name,geometry,params,order){
   const material=new T.MeshBasicMaterial(params);
   paintMaterials([material]);
   const model=new T.Mesh(geometry,material);
   model.name=name;model.renderOrder=order;model.raycast=()=>{};
   const tint=material.color.clone();
   let hemi,sun;
   model.onBeforeRender=(_,scene)=>{
     hemi ||= scene.children.find(x=>x.isHemisphereLight);
     sun ||= scene.children.find(x=>x.isDirectionalLight);
     const sky=(hemi?.intensity??2.2)*.25+(sun?.intensity??3.5)*.13;
     material.color.copy(tint).multiplyScalar(Math.min(1.13,Math.max(.08,sky)));
     if(hemi)material.color.multiply(hemi.color);
   };
   district.add(model);
 }
 async function init(){
   if(typeof document==='undefined'||new URLSearchParams(location.search).get('surround')==='off')return;
   const timer=setTimeout(()=>controller.abort(),6000);
   const data=async(name,method)=>{
     const r=await fetch(asset(name),{signal:controller.signal});
     if(!r.ok)throw Error(name+' '+r.status);
     return r[method]();
   };
   try{
     const [image,blocks]=await Promise.allSettled([
       data('district.webp','blob').then(blob=>createImageBitmap(blob,{imageOrientation:'flipY',colorSpaceConversion:'none'})),
       data('blocks.json','json')
     ]);
     if(closed){image.value?.close();return}
     const map=image.value?new T.Texture(image.value):null;
     if(map){map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true}
     add('校外道路、水域與綠地',createRimGeometry(T),map?{map}:{color:0xaabc91},2);
     if(blocks.value)add('校外街廓',town(blocks.value),{vertexColors:true},1);
     if(!image.value||!blocks.value)console.warn('校外景觀部分資源未載入',image.reason,blocks.reason);
   } finally {clearTimeout(timer)}
 }
 function dispose(){
   closed=true;controller.abort();
   for(const m of district.children){
     m.geometry.dispose();m.material.map?.image?.close();m.material.map?.dispose();m.material.dispose();
   }
   district.clear();district.removeFromParent();
 }
 return {district,ready:init().catch(e=>console.warn('校外景觀暫時無法使用',e)),dispose};
}
