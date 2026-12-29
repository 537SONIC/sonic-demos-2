import * as T from 'three';
import {linenTexture,bristle,primed} from './pigment.js';
import {atmosphereVertex,atmosphereFragment} from '../v9/atmosphere.js';
import {rippleFragment} from '../v9/presentation.js';
// The alpha channel of opaque scenery carries a registered pressure field, never
// a screen-space random number. A sky or character pixel has no displacement.
export function paintPass(renderer,campus,atmosphere) {
 const presentation=campus.v9.presentation;
 const pass=new T.Scene(),lens=new T.Camera();
 const shape=new T.BufferGeometry();
 shape.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const cloth=linenTexture('linen.png');
 bristle();
 const filter=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
    uniforms:{source:{value:null},linen:{value:cloth},pixel:{value:new T.Vector2()},spacing:{value:1},...atmosphere.uniforms,...presentation.uniforms},
    vertexShader:`varying vec2 uv0;${atmosphereVertex}
      void main(){uv0=position.xy*.5+.5;atmosphereRay();gl_Position=vec4(position,1.);}`,
    fragmentShader:`
    varying vec2 uv0;
    uniform sampler2D source,linen;
    uniform vec2 pixel;
    uniform float spacing;
    ${atmosphereFragment}
    ${rippleFragment}
    vec3 ink(vec2 p){return sqrt(max(vec3(0.),texture2D(source,p).rgb));}
    void main(){
      vec2 waveUV=waveSourceUV(uv0);
      vec4 buf=texture2D(source,waveUV);
      vec2 d=pixel*spacing;
      float a=(buf.a-.5)*(1.-smoothstep(.907,1.,buf.a));
      vec2 pick=waveUV+vec2(a*6.2,-a*4.4)*d;
      vec3 c=ink(pick);
      vec3 u=ink(pick+d*vec2(.85,1.75));
      vec3 v=ink(pick-d*vec2(.85,1.75));
      vec3 l=ink(pick+d*vec2(-1.12,.58));
      vec3 r=ink(pick+d*vec2(1.12,-.58));
      vec3 edge=(u-v)*.65+(l-r);
      vec3 mean=(u+v+l+r)*.25;
      float grit=texture2D(linen,gl_FragCoord.xy/(256.*max(.98,spacing*.77))).r-.5;
      vec3 paint=mix(c,mean,.35);
      // Gaps in dry brushwork leave a little sienna ground at contrasts.
      float rim=length(edge)*.62;
      paint+=edge*.096+clamp(rim,0.,.42)*(vec3(.073,-.039,-.052)+a*.27);
      paint+=grit*(.031+.087*paint);
      paint=clamp(paint,0.,1.);
      gl_FragColor=vec4(rippleReveal(naturalAtmosphere(paint*paint,uv0),uv0),1.);
      #include <colorspace_fragment>
    }`
 });
 const tri=new T.Mesh(shape,filter);tri.frustumCulled=false;pass.add(tri);
 let buffer=null;
 function release(){buffer?.dispose();buffer=null;filter.uniforms.source.value=null;atmosphere.uniforms.atmDepth.value=null}
 renderer.domElement.addEventListener('webglcontextrestored',release);
 window.addEventListener('pagehide',release);
 campus.v9.aa='paint';
 const info=renderer.info,gl=renderer.getContext();
 const limit=Math.min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
 return function paint(render){
   const dw=renderer.domElement.width,dh=renderer.domElement.height;
   const scale=Math.min(atmosphere.scaleLimit,Math.sqrt(3500000/(dw*dh)),limit/Math.max(dw,dh));
   const w=Math.round(dw*scale),h=Math.round(dh*scale);
   if(!w||!h||!campus.v9.detailed)return render();
   if(!buffer||buffer.width!==w||buffer.height!==h){
     release();
     buffer=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType),
       colorSpace:T.SRGBColorSpace,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
     filter.uniforms.source.value=buffer.texture;
     filter.uniforms.pixel.value.set(1/w,1/h);
     filter.uniforms.spacing.value=Math.max(.85,Math.min(2.3,w/1150));
   }
   const old=renderer.getRenderTarget(),auto=info.autoReset;
   if(auto){info.reset();info.autoReset=false}
   try{
     renderer.setRenderTarget(buffer);render();
     renderer.setRenderTarget(old);
     atmosphere.setDepth(buffer.depthTexture);
     renderer.render(pass,lens);
     if(primed())document.documentElement.dataset.paint='ready';
   }finally{
     info.autoReset=auto;
     if(renderer.getRenderTarget()!==old)renderer.setRenderTarget(old);
   }
 };
}
