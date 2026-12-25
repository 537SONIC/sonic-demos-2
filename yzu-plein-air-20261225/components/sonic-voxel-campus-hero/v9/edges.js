// 開場一次選定。畫面先以輸出寬高各 1.2 倍渲染，再用雙線性取樣縮回原生畫布。
// 逐幀使用同一緩衝區，停止、旋轉、跟拍和縮放不會更換 AA 策略。
import * as T from 'three';
export function edgePass(renderer,campus) {
  const {width,height}=renderer.domElement;
  const option=new URLSearchParams(location.search).get('aa');
  // 大畫布及手動最高設定沿用原生 MSAA，避免再配置大型緩衝區。
  const enable=option!=='msaa' && width*height<=2500000 && new URLSearchParams(location.search).get('quality')!=='0';
  const state=campus.v9;
  state.aa='msaa';
  if(!enable||!renderer.capabilities.isWebGL2||renderer.xr.isPresenting)return null;
  const pass=new T.Scene(),lens=new T.Camera();
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const filter=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
    uniforms:{source:{value:null}},
    vertexShader:'varying vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position,1.);}',
    fragmentShader:`
    varying vec2 uv0;uniform sampler2D source;
    void main(){
      vec4 mid=texture2D(source,uv0);
      gl_FragColor=mid;
      #include <colorspace_fragment>
    }`
  });
  const tri=new T.Mesh(shape,filter);tri.frustumCulled=false;pass.add(tri);
  let buffer=null;
  function release(){buffer?.dispose();buffer=null;filter.uniforms.source.value=null}
  renderer.domElement.addEventListener('webglcontextrestored',release);
  window.addEventListener('pagehide',release);
  state.aa='super1.2';
  const info=renderer.info,gl=renderer.getContext();
  const limit=Math.min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  return function paint(render){
    const dw=renderer.domElement.width,dh=renderer.domElement.height;
    const w=Math.min(limit,Math.round(dw*1.2)),h=Math.min(limit,Math.round(dh*1.2));
    if(!w||!h||!campus.v9.detailed)return render();
    if(!buffer||buffer.width!==w||buffer.height!==h){
      release();
      buffer=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
      filter.uniforms.source.value=buffer.texture;
    }
    const old=renderer.getRenderTarget(),auto=info.autoReset;
    if(auto){info.reset();info.autoReset=false}
    try{
      renderer.setRenderTarget(buffer);
      render();
      renderer.setRenderTarget(old);
      renderer.render(pass,lens);
    }finally{
      info.autoReset=auto;
      if(renderer.getRenderTarget()!==old)renderer.setRenderTarget(old);
    }
  };
}
