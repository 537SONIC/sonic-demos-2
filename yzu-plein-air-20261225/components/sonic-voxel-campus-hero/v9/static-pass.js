import {paintPass} from '../oil/finish.js';
import {primed as readyForPaint} from '../oil/pigment.js';
import {cullSpatial} from './spatial.js';
import {pondReflectionPass} from './pond-reflection.js';
import {streetLightField} from './street-light-field.js';
// 當遊戲鏡頭停住時，重用已著色的校園和深度，角色、車流與突發事件每幀照常繪製。
// 只在不開即時陰影時啟用。旋轉、變焦、光照或精度改變時重畫場景。
import * as T from 'three';
export function staticPass(renderer,scene,camera,campus,controls,atmosphere){
 const {root,district}=campus.v9;
 const streetLights=streetLightField(scene,campus);
 campus.v9.streetLighting=streetLights;
 const reflectPond=pondReflectionPass(renderer,scene,camera,campus);
 const compose=paintPass(renderer,campus,atmosphere);
 const lights=scene.children.filter(o=>o.isLight);
 const fixed=new Set([root,district,...lights,...lights.map(o=>o.target)]);
 const material=new T.ShaderMaterial({
   uniforms:{colorMap:{value:null},depthMap:{value:null}},
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 vUv;
   uniform sampler2D colorMap,depthMap;
   void main(){
     gl_FragColor=texture2D(colorMap,vUv);
     gl_FragDepth=texture2D(depthMap,vUv).r;
     #include <colorspace_fragment>
   }`,
   depthFunc:T.AlwaysDepth,depthWrite:true,blending:T.NoBlending,toneMapped:false
 });
 const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),material);
 backdrop.name='靜態校景深度';backdrop.frustumCulled=false;backdrop.renderOrder=-Infinity;
 backdrop.raycast=()=>{};backdrop.visible=false;scene.add(backdrop);
 // 初次顯示前準備這一版校園用到的著色程式。Three r165 會在第一次取 uniform
 // 時讀回編譯紀錄，延到手勢途中才做會讓 CPU 等候前幾幀的 GPU 指令。
 let primed;
 renderer.domElement.addEventListener('webglcontextrestored',()=>{primed=null});
 const direct=()=>{
   if(root.children.length&&root.children[0]!==primed){
     primed=root.children[0];
     renderer.compile(root,camera,scene);
     for(const program of renderer.info.programs||[])program.getUniforms?.();
   }
   const restore=cullSpatial(root,camera,renderer,T);
   try {renderer.render(scene,camera)} finally {restore?.()}
 };
 let previous='',buffer,ready=false;
 function release(){
   buffer?.dispose();buffer=null;ready=false;
   material.uniforms.colorMap.value=material.uniforms.depthMap.value=null;
 }
 renderer.domElement.addEventListener('webglcontextrestored',release);
 window.addEventListener('pagehide',release);
 function renderFrame(){
   campus.v9.updateExterior?.(camera,controls?.target);
   streetLights.update();
   reflectPond();
   const {width:w,height:h}=renderer.getRenderTarget()||renderer.domElement;
   campus.v9.phase='detail';
   if(!campus.v9.detailed){previous='';ready=false;return direct()}
   if(renderer.shadowMap.enabled||!campus.dynamic.visible||!w||!h||w*h>3200000||!renderer.capabilities.isWebGL2){
     if(buffer)release();
     previous='';return direct();
   }
   if(buffer&&(buffer.width!==w||buffer.height!==h))release();
   const key=[w,h,readyForPaint(),camera.position.toArray(),camera.quaternion.toArray(),camera.projectionMatrix.elements,
     streetLights.key,district.visible,district.userData.revision,district.children.length,district.children[0]?.uuid,district.userData.vegetation,district.userData.buildings,root.children[0]?.uuid,root.userData.natureRevision,root.userData.natureGroundRevision,root.userData.b16Revision,campus.v9.quality,campus.v9.future.visible,scene.fog.near,scene.fog.far,scene.fog.color.getHex(),
     ...lights.map(l=>[l.position.toArray(),l.target?.position.toArray(),l.intensity,l.color.getHex(),l.groundColor?.getHex()])
   ].flat(4).map(n=>typeof n==='number'?Math.round(n*1e5):n).join(',');
   if(key!==previous){ready=false;previous=key;return direct()}
   if(!ready){
     if(!buffer){
       buffer=new T.WebGLRenderTarget(w,h,{samples:compose?0:Math.min(4,renderer.capabilities.maxSamples),depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType),
         minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false,colorSpace:T.SRGBColorSpace});
       material.uniforms.colorMap.value=buffer.texture;material.uniforms.depthMap.value=buffer.depthTexture;
     }
     const passTarget=renderer.getRenderTarget();
     const hidden=scene.children.filter(o=>o.visible&&!fixed.has(o));
     for(const item of hidden)item.visible=false;
     try{
       renderer.setRenderTarget(buffer);direct();ready=true;
     }finally{
       renderer.setRenderTarget(passTarget);
       for(const item of hidden)item.visible=true;
     }
   }
   campus.v9.phase="cached";
   const outside=district.visible;
   district.visible=root.visible=false;backdrop.visible=true;
   try{direct()}finally{district.visible=outside;root.visible=true;backdrop.visible=false}
 };
 return compose ? ()=>compose(renderFrame) : renderFrame;
}
