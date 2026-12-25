// Render the moving perspective at screen resolution without multisample overhead.
// The DOM, still view, exported PNGs and calibrated cameras keep full resolution.
import * as T from 'three';
export function interactiveTarget(renderer,scene,camera){
  let surface;
  const stage=new T.Scene(),fixed=new T.Camera();
  const mat=new T.ShaderMaterial({
    uniforms:{image:{value:null}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D image;
      void main(){
        gl_FragColor=texture2D(image,v);
        #include <colorspace_fragment>
      }`,
    depthWrite:false,depthTest:false,toneMapped:false,blending:T.NoBlending
  });
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);
  quad.frustumCulled=false;stage.add(quad);
  const release=()=>{surface?.dispose();surface=null;mat.uniforms.image.value=null};
  window.addEventListener('pagehide',release);
  renderer.domElement.addEventListener('webglcontextrestored',release);
  return ()=>{
    const canvas=renderer.domElement;
    const scale=Math.min(1,1.1/renderer.getPixelRatio(),Math.sqrt(720000/(canvas.width*canvas.height)));
    const w=Math.max(1,Math.round(canvas.width*scale)),h=Math.max(1,Math.round(canvas.height*scale));
    if(surface&&(surface.width!==w||surface.height!==h))release();
    if(!surface){
      surface=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,colorSpace:T.SRGBColorSpace});
      mat.uniforms.image.value=surface.texture;
    }
    const target=renderer.getRenderTarget(),reset=renderer.info.autoReset;
    try{
      renderer.setRenderTarget(surface);renderer.render(scene,camera);
      renderer.setRenderTarget(target);renderer.info.autoReset=false;
      renderer.render(stage,fixed);
    }finally{
      renderer.info.autoReset=reset;renderer.setRenderTarget(target);
    }
  }
}
