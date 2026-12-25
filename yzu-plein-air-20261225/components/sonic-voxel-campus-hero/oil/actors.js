import { DataTexture, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter } from 'three';

// 人物專用。以固定種子在小片無縫底色上疊斜刷、鬃毛刻痕和刮刀亮脊。
// RG 是明度、冷暖，B 是凸起的亮暗，A 是露底。只畫一次，所有人共用。
let pigment;
function brush() {
  if (pigment) return pigment;
  const N = 256, mask = N - 1, pixels = new Uint8Array(4*N*N);
  let seed = 213797;
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  const clamp = n => Math.min(1, Math.max(0, n));
  pixels.fill(128);
  for (let pass=0; pass<3; pass++) {
    const n = [84, 330, 680][pass], scale = [1,.52,.19][pass];
    const strength = [.93,.79,.55][pass];
    for (let i=0; i<n; i++) {
      const cx = random()*N, cy = random()*N;
      const l = (27 + random()*35)*scale, w = (6+random()*10)*scale;
      const slope = (random()-.5)*1.3, bend = random()-.5;
      const value = 46 + random()*163, hue = 12+random()*231, ground = 25+random()*205;
      const bristles = Array.from({length:48},()=>random()-.5);
      for (let x=-Math.ceil(l); x<=l; x++) {
        const t = x/l, taper = 1 - t*t*.32;
        const center = cy + slope*x + bend*w*(1-t*t);
        const row = (cx+x) & mask;
        for (let y=Math.floor(center-w); y<=center+w; y++) {
          const u = (y-center)/(w*taper);
          if (Math.abs(u)>=1) continue;
          const hair = bristles[Math.floor(20+19*u)];
          const load = strength * clamp((1-Math.abs(u))*6 + hair) *
                       clamp((1-Math.abs(t))*6 + hair*1.45);
          const edge = u>.69 ? .98 : u<-.73 ? -.75 : 0;
          const relief = Math.min(244,Math.max(10,128+edge*79+hair*99+(random()-.5)*28));
          const k = 4*(row + (y&mask)*N);
          pixels[k] += (value+hair*43-pixels[k])*load;
          pixels[k+1] += (hue-pixels[k+1])*load;
          pixels[k+2] += (relief-pixels[k+2])*load;
          pixels[k+3] += (ground-pixels[k+3])*load;
        }
      }
    }
  }
  pigment = new DataTexture(pixels,N,N);
  pigment.name = '人物筆觸';
  pigment.wrapS = pigment.wrapT = RepeatWrapping;
  pigment.magFilter = LinearFilter;
  pigment.minFilter = LinearMipmapLinearFilter;
  pigment.generateMipmaps = true;
  pigment.anisotropy = 2;
  pigment.needsUpdate = true;
  return pigment;
}

// 立方體座標取自各關節下的原始頂點，不含攝影機、場景位置、關節旋轉或人物尺寸。
// 人群的整套幾何是單位方塊。取實例三軸長度，還原部件比例，忽略人物的平移和轉身。
// 不能用 gl_InstanceID 當顏料種子，因為眨眼、說話與節慶配件都會改變實例編號。
const localCoords = /* glsl */`
  vec3 pOil = position;
  #ifdef USE_INSTANCING
    pOil *= vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz))*14.0;
  #endif
  vec3 nOil = abs(normal);
  vec2 planeOil = nOil.y>.75 ? pOil.xz : (nOil.x>.75 ? pOil.zy : pOil.xy);
  // 每個方塊不同面的色斑錯開，接縫留一層淺色的乾筆。
  vec2 anchorOil = dot(pOil,normal)*vec2(.61,.87) + normal.xy*vec2(.28,.45);
  // 長袖、褲管順著垂直方向落筆，髮片和皮帶沿著橫向。寬面留斜刷。
  float uprightOil = smoothstep(-.085,.12,abs(planeOil.y)-abs(planeOil.x));
  float angleOil = mix(-.18,1.54,uprightOil) + .41*normal.x - .45*normal.y;
  vec2 dirOil = vec2(cos(angleOil),sin(angleOil));
  vActorPaint.xy = mat2(dirOil,vec2(-dirOil.y,dirOil.x))*planeOil*.68 + anchorOil;
  vActorPaint.zw = uv;
  vActorScale = smoothstep(.08,.40,length(pOil));
`;

const shade = /* glsl */`
  vec3 tintOil = diffuseColor.rgb;
  float hueSeedOil = dot(tintOil, vec3(.11,.84,.56));
  vec2 stOil = vActorPaint.xy + vec2(hueSeedOil,hueSeedOil*.47);
  vec4 paintOil = texture2D(actorImpasto,stOil)-.5;
  vec4 grainOil = texture2D(actorImpasto,mat2(1.18,-1.86,1.86,1.18)*stOil)-.5;
  float lightOil = dot(tintOil,vec3(.32,.50,.18));
  float skinOil = smoothstep(.05,.5,tintOil.g)*smoothstep(.01,.19,tintOil.r-tintOil.b);
  float inkOil = 1.-smoothstep(.015,.13,lightOil);
  float toothOil = paintOil.b+.67*grainOil.b;
  float dabOil = paintOil.r+.30*grainOil.r;
  float warmOil = paintOil.g+.45*grainOil.g;
  vec2 distOil = abs(vActorPaint.zw-.5);
  float seamOil = smoothstep(.413,.496,max(distOil.x,distOil.y));
  float dryOil = seamOil*(paintOil.a+.35*grainOil.a);
  float bodyOil = mix(.22,1.,vActorScale);
  // 色相沿用原角色，罩染靛紫、赭紅，膚色以粉赭和淡黃疊色。
  vec3 washOil = mix(tintOil,vec3(lightOil),.085);
  washOil *= vec3(1.04,.95,.90);
  washOil += inkOil*vec3(.013,.008,.024);
  washOil += warmOil*mix(vec3(.16,.035,-.13),vec3(.08,-.08,-.13),skinOil)
                     *(.105+sqrt(lightOil))*bodyOil;
  washOil *= 1.+bodyOil*(.79*dabOil+.65*toothOil+.58*dryOil);
  vec3 liftOil = mix(vec3(.53,.51,.88),vec3(1.,.57,.39),smoothstep(-.15,.36,warmOil));
  washOil += liftOil*bodyOil*max(0.,.28*dabOil+.19*dryOil+.13*toothOil-.018)*(.47+.45*lightOil);
  // 邊角間歇透出赭色底漆，帶幾筆淺色刮痕。細小五官保留原先明暗。
  float chipsOil = smoothstep(.13,.34,paintOil.a+.38*grainOil.r)*bodyOil;
  float glintsOil = chipsOil*smoothstep(.025,.24,toothOil);
  washOil += seamOil*chipsOil*vec3(.118,.041,.023);
  washOil += glintsOil*vec3(.22,.17,.13);
  diffuseColor.rgb = max(vec3(.002), washOil);
`;

const varyings = 'varying vec4 vActorPaint;\nvarying float vActorScale;\n';
const patched = new WeakSet();
function finish(mat) {
  if (!mat || patched.has(mat) || !(mat.isMeshStandardMaterial || mat.isMeshLambertMaterial)) return;
  patched.add(mat);
  const prior = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  const map = brush();
  mat.userData.oilActor = true;
  mat.customProgramCacheKey = () => key + '/actor-oil-1';
  mat.onBeforeCompile = function(shader, renderer) {
    prior.call(this,shader,renderer);
    shader.uniforms.actorImpasto = { value: map };
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n'+localCoords);
    shader.fragmentShader = varyings + 'uniform sampler2D actorImpasto;\n' +
        shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n'+shade);
  };
  mat.needsUpdate = true;
}

// 只在建立角色、建立人群之後呼叫一次。場景中的車流、透明影子及命中框維持原狀。
export function dressActor(root) {
  if (!root) return;
  const crowd = root.name==='公用地圖 · 角色與校園動態' || root.isInstancedMesh || root.children.some(c=>c.isInstancedMesh && c.name.startsWith('校園生活 ·'));
  root.traverse(mesh => {
    if (!mesh.isMesh || (crowd && mesh!==root && (!mesh.isInstancedMesh || !mesh.name.startsWith('校園生活 ·')))) return;
    if (Array.isArray(mesh.material)) mesh.material.forEach(finish);
    else finish(mesh.material);
  });
}
