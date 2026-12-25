// 以方位和仰角讀取畫布。旋轉時顏料留在原方位，平移及跟拍不會把天空拉近。
// 筆觸由 sky-src/paint.py 產生。色料、刷痕及雲層分別寫進 R、G、B 通道。
import * as T from 'three';

const keys = [
  // 時、天際、青色底層、高空、薄雲、乾筆力度
  [0,    0x434664,0x303755,0x201f3e,0x66637f,.37],
  [5.2,  0x75657a,0x4b516e,0x37365c,0x978796,.58],
  [6.3,  0xf3caa3,0xd3a79d,0x888aa9,0xffe2ba,.86],
  [8,    0xddd2bd,0xa5b4b7,0x8d90a4,0xffecd4,1],
  [12,   0xc9c5b9,0x8ca7ac,0x81859b,0xf5e9d4,1],
  [16,   0xd7c3aa,0x98a6ac,0x918a9c,0xf4dcc1,1],
  [17.5, 0xf4bb86,0xc08a83,0x736c8a,0xffdfad,1],
  [18.6, 0xbf8876,0x79607c,0x4f486e,0xd99a90,.77],
  [20,   0x514e69,0x393c5f,0x232844,0x706782,.42],
  [24,   0x434664,0x303755,0x201f3e,0x66637f,.37],
];
function rgb(c) {
  return new T.Vector3(c>>16,(c>>8)&255,c&255).multiplyScalar(1/255);
}
const paint=keys.map(k=>k.slice(1,5).map(rgb));
const rain=[0x9e9794,0x707989,0x5c596d,0xb1aba5].map(rgb);
const mist=rgb(0xd6cfc4);

// 壓在遠裁面上，保留 1.0 深度。不覆蓋建築及校外景物，也不參與光影、選取。
export function installSky(scene,camera) {
  const blocks=scene.children.filter(o=>o.isGroup && Number.isFinite(o.userData.speed)
    && o.children.length>=4 && o.children.every(m=>m.geometry?.type==='BoxGeometry' && m.material?.transparent));
  const colors=paint[4].map(c=>c.clone());
  const map=new T.TextureLoader().load(new URL('sky-brush.webp',import.meta.url).href,
    ()=>{uniforms.ready.value=1},undefined,()=>{console.warn('天空筆觸未載入，保留天光漸層。')});
  map.wrapS=T.RepeatWrapping;
  map.minFilter=T.LinearMipmapLinearFilter;
  const uniforms={
    projectionInv:{value:camera.projectionMatrixInverse},
    brush:{value:map},ready:{value:0},inks:{value:colors},
    strength:{value:1},coverage:{value:0},flash:{value:0}
  };
  const mesh=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({
    uniforms, depthFunc:T.LessEqualDepth,depthTest:true,depthWrite:false,
    blending:T.NoBlending,toneMapped:false,
    vertexShader:`
      uniform mat4 projectionInv;
      varying vec3 ray;
      void main(){
        vec3 v=(projectionInv*vec4(position.xy,1.,1.)).xyz;
        ray=v*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D brush;
      uniform vec3 inks[4];
      uniform float strength,coverage,flash,ready;
      void main() {
        vec3 d=normalize(ray);
        float u=atan(d.z,d.x)*0.15915494;
        float a=asin(clamp(d.y,-1.,1.));
        vec2 p=vec2(u,1.-(.115+a*.88));
        // 讓接縫兩側使用相同的 mip 層級。
        vec2 dx=dFdx(p),dy=dFdy(p);
        dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
        vec3 field=textureGrad(brush,p,dx,dy).rgb-vec3(.486,.467,.086);
        float amount=ready*smoothstep(-.055,.035,a)*(1.-smoothstep(.79,1.,a));
        float lift=amount*(.085*field.x+.029*field.y);
        float h=a+lift;
        vec3 sky=mix(inks[0],inks[1],smoothstep(-.006,.215,h));
        sky=mix(sky,inks[2],smoothstep(.17,.51,h));
        float body=field.b*(.64+.65*coverage);
        sky=mix(sky,inks[3],clamp(body*amount,0.,.94));
        sky+=amount*strength*(field.x*vec3(.142,.013,-.075)+field.y*.412);
        sky+=flash*vec3(.41,.43,.48);
        vec3 c=clamp(sky,0.,1.);
        gl_FragColor=vec4(mix(pow((c+.055)/1.055,vec3(2.4)),c/12.92,lessThanEqual(c,vec3(.04045))),1.);
        #include <colorspace_fragment>
      }`
  }));
  mesh.geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3));
  mesh.name='油彩天光';
  mesh.frustumCulled=false;mesh.renderOrder=10000;mesh.raycast=()=>{};
  scene.add(mesh);
  return {
    update(weather={},hours=12,flash=0) {
      // 原本的下雨與雷電程式仍會運作，方雲改由筆觸取代。
      for(const c of blocks)c.visible=false;
      const h=((hours??12)%24+24)%24;
      let i=0;
      while(i+2<keys.length && h>keys[i+1][0])i++;
      const t=(h-keys[i][0])/(keys[i+1][0]-keys[i][0]);
      const day=T.MathUtils.lerp(keys[i][5],keys[i+1][5],t);
      const wet=Math.min(1,.61*(weather.rain||0)+.44*Math.max(0,(weather.cloud||0)-.20));
      const fog=weather.fog||0;
      for(let k=0;k<4;k++) {
        colors[k].lerpVectors(paint[i][k],paint[i+1][k],t)
          .lerp(rain[k],wet*day).lerp(mist,fog*day*(.7-.1*k));
      }
      uniforms.strength.value=day*(1-fog*.58);
      uniforms.coverage.value=weather.cloud||0;
      uniforms.flash.value=flash;
      const horizon=colors[0];
      scene.fog?.color.setRGB(horizon.x,horizon.y,horizon.z,T.SRGBColorSpace);
    },
    dispose(){
      mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();map.dispose();
    }
  };
}
