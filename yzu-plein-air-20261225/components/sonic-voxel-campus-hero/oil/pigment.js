// Pigment follows the campus coordinates in metres, including instance transforms.
import * as T from 'three';
let shared, loaded=false;
export function linenTexture(file) {
 const t=new T.TextureLoader().load(new URL(file,import.meta.url).href);
 t.wrapS=t.wrapT=T.RepeatWrapping;
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
 t.colorSpace=T.NoColorSpace;return t;
}
export function primed(){return loaded}
export function bristle(){
 if(!shared){
  shared=linenTexture('bristle.png');
  if(shared.image)loaded=true;
  else shared.onUpdate=()=>{loaded=true};
 }
 return shared;
}
const world=/*glsl*/`
 vec4 physicalPoint=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 physicalPoint=instanceMatrix*physicalPoint;
 #endif
 vPaintCoord=(modelMatrix*physicalPoint).xyz*9.54;
`;
const shader=/*glsl*/`
uniform sampler2D strokeSheet;
varying vec3 vPaintCoord;

// Warm limewash, violet slate, green ochre. Keep the comparative values of
// the Lambert lighting, and the local markings on the existing architecture.
vec3 onPanel(vec3 shaded,vec3 albedo,out float pressure){
 vec3 loc=vPaintCoord;
 vec3 Dx=dFdx(loc),Dy=dFdy(loc);
 vec3 N=abs(cross(Dx,Dy));N*=inversesqrt(max(dot(N,N),1.e-20));
 vec3 orig=sqrt(clamp(albedo,0.,1.));
 vec3 col=sqrt(clamp(shaded,0.,1.));
 float light=dot(col,vec3(.265,.60,.135));
 float green=smoothstep(.016,.088,orig.g-orig.b)*smoothstep(-.015,.04,orig.g-orig.r);
 float pane=smoothstep(.012,.109,orig.b-orig.r);
 float up=step(.75,N.y);
 // World-space patches. Vertical walls have upright strokes, paved and grass areas
 // more horizontal broken marks. Separate neighbouring walls by their plane offsets.
 vec2 uv=N.x>N.z?loc.zy+.67*loc.x:loc.xy+.67*loc.z;
 uv=mix(uv.yx,loc.xz+.12*loc.y,up);
 uv=mat2(.981,.193,-.193,.981)*uv;
 // Small bends in long runs of paint, expressed in metres.
 uv+=.22*sin(uv.yx*.64+uv.xy*.24)+.82*sin(uv.yx*.157+uv.xy*.094);
 vec2 uv2=mat2(.63,-.776,.776,.63)*uv;
 // Keep the longer brush axis near the horizon on lawns.
 uv2=mix(uv2,mat2(.983,-.185,.185,.983)*uv,up*.60);
 // Fixed, nested scales. Crossfade overlapping scales rather than moving a
 // projected texture when zooming. Explicit LOD avoids derivatives across faces.
 float footprint=max(.00025,length(loc-cameraPosition*9.54)*.00093);
 float layer=log2(footprint*45.)*.43;
 float lo=smoothstep(-.95,.22,layer), hi=smoothstep(.07,1.29,layer), farMix=smoothstep(1.18,2.31,layer);
 float lod=log2(footprint*154.);
 vec4 fine=textureLod(strokeSheet,uv/4.4,max(0.,lod-.6))-.5;
 vec4 mid=textureLod(strokeSheet,uv2/18.,max(0.,lod-2.9))-.5;
 vec4 wide=textureLod(strokeSheet,uv/81.,max(0.,lod-4.8))-.5;
 vec4 broad=textureLod(strokeSheet,uv2/286.,max(0.,lod-6.9))-.5;
 vec4 brush=fine*(1.-lo)+mid*(lo-hi)+wide*(hi-farMix)+broad*farMix;
 vec4 under=mid*(1.-lo)+wide*(lo-hi)+broad*hi;
 vec4 grain=fine*lo+mid*hi+wide*farMix;
 float temperature=brush.g+.48*under.g+.17*grain.g;
 float body=brush.r+.46*under.r+.35*grain.r;
 float relief=brush.b+.31*under.b+.66*grain.b;
 pressure=clamp(.5+.79*brush.a+.4*under.a,.05,.95);
 float roof=up*(1.-green)*smoothstep(3.5,10.,loc.y);
 float masonry=(1.-up)*(1.-green)*(1.-pane);
 float shade=1.-smoothstep(.20,.83,light);
 float plants=green*(1.-smoothstep(.56,.80,orig.g));
 float landscape=up*(1.-plants);
 vec3 slate=mix(vec3(.112,.078,.142),vec3(.498,.472,.596),light);
 vec3 wall=mix(vec3(.19,.12,.21),vec3(1.145,.902,.64),light);
 float rose=smoothstep(.12,.42,temperature+under.a*.48);
 wall+=vec3(.07,-.041,-.054)*rose;
 vec3 tint=mix(wall,slate,pane);
 vec3 ground=mix(vec3(.164,.125,.174),vec3(.994,.901,.743),light);
 vec3 leaves=mix(vec3(.03,.137,.114),vec3(.57,.655,.29),smoothstep(.15,.818,light));
 vec3 color=mix(col,tint,.64);
 color=mix(color,ground,up*.61);
 color=mix(color,slate,.78*roof);
 color=mix(color,leaves,green*.83);
 color+=vec3(.028,-.006,.038)*shade;
 float sun=smoothstep(.02,.55,light);

 vec3 ochre=mix(vec3(.195,.041,-.144),vec3(.168,.161,-.12),green);
 // scumble smaller leaf accents across the large structural strokes
 float leavesLight=smoothstep(.17,.55,grain.r+.36*brush.a+.16*under.a);
 color+=plants*(vec3(.015,.067,-.014)+leavesLight*vec3(.16,.135,.016));
 // Fan brush. Leaf lights break across the faces of the tree canopy.
 if(plants>.005){
   vec2 crossSt=vec2(loc.x+loc.z*.414,loc.y+.69*loc.z);
   vec4 dap=textureLod(strokeSheet,mat2(.62,.81,-.83,.61)*crossSt/7.8,max(0.,lod-1.4))-.5;
   float slash=smoothstep(.13,.42,dap.x+under.g*.25+.25*dap.b);
   vec3 chrome=mix(vec3(.152,.22,.126),vec3(.46,.34,.09),smoothstep(-.22,.36,dap.g+.28*under.r));
   color+=plants*(.9+.25*under.g)*(chrome*slash-.044+dap.b*.124+vec3(.012,.029,.007));
   pressure=clamp(pressure+.55*dap.a*plants,.04,.95);
 }
 float reach=1.-.66*smoothstep(.2,1.52,footprint);
 float textureAmount=(.99-.29*landscape+.11*plants)*reach;
 color+=textureAmount*(body*.195+relief*.166+temperature*ochre)*(.45+.62*sun);
 color+=textureAmount*max(0.,relief-.17)*vec3(.29,.23,.18);
 color+=smoothstep(.20,.46,brush.g-.32*brush.r)*masonry*vec3(.11,-.059,-.089);
 color=mix(col*.65+vec3(.026,.015,.047),color,.30+.7*smoothstep(.016,.29,light));
 color=mix(color,vec3(.552,.598,.632)*(.52+.48*sun),smoothstep(.25,3.,footprint)*.29);
 pressure=mix(.50,pressure,reach*(1.-.22*landscape));
 return pow(clamp(color,.016,1.1),vec3(2.));
}
`;
export function paintMaterials(materials) {
 const texture=bristle();
 for(const m of materials){
  if(!m||m.userData.pigment||m.userData.oilActor)continue;
  const prior=m.onBeforeCompile, key=m.customProgramCacheKey();
  m.userData.pigment=true;
  m.customProgramCacheKey=()=>key+'-plein-air-v1';
  m.onBeforeCompile=function(s,r){
   prior.call(this,s,r);
   s.uniforms.strokeSheet={value:texture};
   s.vertexShader='varying vec3 vPaintCoord;\n'+s.vertexShader.replace('#include <project_vertex>',world+'\n#include <project_vertex>');
   s.fragmentShader=s.fragmentShader.replace('void main() {',shader+'\nvoid main() {')
     .replace('#include <opaque_fragment>',`
       float dabPressure;
       vec3 originalLight=outgoingLight;
       outgoingLight=onPanel(outgoingLight,diffuseColor.rgb,dabPressure);
       ${m.userData.pondWater ? "outgoingLight=mix(outgoingLight,originalLight,.66);" : ""}
       #include <opaque_fragment>
       #ifdef OPAQUE
         gl_FragColor.a=dabPressure;
       #endif
     `);
  };
  m.needsUpdate=true;
 }
}
