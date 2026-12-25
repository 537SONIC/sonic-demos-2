// 每群共用一個立方體網格。行人、家庭與跑者採同一套頭部、步態和身高基準。
// 局部座標面向 +Z，腳底為 0，頭頂為 1，節慶造型另外疊加。
const SHIRTS = ['#e85d3a','#3979e3','#f2f0ea','#3a8f5c','#f2b632','#7b5bc4','#2b2f36','#d64f7c','#4fb3c9','#bd7952'];
const BAGS = ['#1d2b45','#3a3a3a','#7a1f2b','#2e5b3a','#c78a2a'];
const SKIN = ['#ffcc99','#e9ab74','#f6c29b','#cc8556','#ffcfac','#e8af8c'];
const HAIR = ['#27201e','#3b241b','#211c20','#623620','#201e22','#3b2b2b','#794838'];
const PANTS = ['#304774','#31334b','#3f5a85','#504846'];
const INK = '#271d26';
const SIDES = [-1,1];

export function createPeopleBatch(THREE, scene, name, capacity) {
  // 預留背包、五官、手腳、單車及節慶帽飾。只上傳已使用的實例。
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
    new THREE.MeshLambertMaterial(), capacity * 46);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.name = name;
  mesh.setColorAt(0, new THREE.Color());
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  scene.add(mesh);
  const box = new THREE.Object3D(), colors = new Map();
  box.rotation.order = 'YXZ';
  let ox, oy, oz, yaw, sin, cos, size;
  function frame(x,y,z,angle,s) {
    ox=x; oy=y; oz=z; yaw=angle; size=s;
    sin=Math.sin(angle)*s; cos=Math.cos(angle)*s;
  }
  function block(color, w,h,d, x,y,z, pitch=0, roll=0, turn=0) {
    const index=mesh.count++;
    box.position.set(ox+x*cos+z*sin,oy+y*size,oz-x*sin+z*cos);
    box.rotation.set(pitch,yaw+turn,roll);
    box.scale.set(w*size,h*size,d*size);
    box.updateMatrix();
    if (!colors.has(color)) colors.set(color,new THREE.Color(color));
    mesh.setMatrixAt(index,box.matrix);
    mesh.setColorAt(index,colors.get(color));
  }
  function face(actor, id, x,y,z, angle,s, skin, band, hats) {
    frame(x,y,z,angle,s);
    const hair=HAIR[id%HAIR.length], shape=id%4;
    block(skin, .283,.255,.252, 0,.82,0);
    block(hair, .304,.099,.283, 0,.9505,-.012);
    block(hair, .302,.16,.061, 0,.847,-.106);
    if (shape===0) block(hair,.14,.062,.065,-.076,.896,.111,0,.18);
    if (shape===1) block(hair,.155,.054,.122,0,.87,-.185);
    if (shape===2) block(hair,.29,.19,.092,0,.724,-.13);
    if (band) block(band,.316,.047,.292,0,.937,-.008);
    // 以人物自己的時間控制眨眼、偏頭與說話嘴型，暫停時保持最後一幀。
    const blink=((actor.time+id*.673)%(3.1+id%5*.32))<.13;
    const talking=actor.talking && Math.sin(actor.time*11+id)>0;
    actor.blink=blink;
    actor.speaking=!!talking;
    for(const side of SIDES) {
      block(hair,.028,shape===2?.156:.075,.126,side*.14,shape===2?.834:.875,.055);
      block(INK,.035,blink?.010:.057,.013,side*.068,.829,.13);
      if (!blink) block('#fffaf3',.012,.013,.008,side*.068-.005,.843,.139);
      block('#ee826b',.043,.020,.01,side*.10,.785,.13);
      if (!talking) block('#702f29',.019,.018,.012,side*.036,.773,.132);
    }
    block('#702f29',talking?.052:.064,talking?.041:.016,.014,0,.759,.131);
    for(const item of hats??[]) {
      const {size:[w,h,d],y:py,ox:px=0,oz:pz=0,rot=[],color}=item;
      // 帽子依新版頭圍調整，旗幟及臉飾保持在外側。
      const hat=py>=.98 && Math.abs(px)<.16;
      block(color,w*(hat?1.16:1),h,d*(hat?1.16:1),px,py-(hat?.017:0),pz*1.25,
        rot[0],rot[2],rot[1]);
    }
  }

  function human(actor,id,s,hats) {
    actor.first=mesh.count;
    const {x,z,yaw:angle,ground:y,phase,jogger,walking,talking,time}=actor;
    const skin=SKIN[id%SKIN.length], shirt=SHIRTS[id%SHIRTS.length], pants=PANTS[id%PANTS.length];
    const swing=walking ? Math.sin(phase)*(jogger?.72:.47) : 0;
    // 計入鞋底的前緣。兩腳交替接觸地面時不漂浮。
    const hip=.366*Math.cos(swing)+.098*Math.abs(Math.sin(swing));
    const bob=hip-.366;
    frame(x,y,z,angle,s);
    for(const side of SIDES) {
      const pitch=swing*side, sn=Math.sin(pitch), cs=Math.cos(pitch);
      const legX=.072*side;
      block(pants,.103,.315,.109,legX,hip-.1575*cs,-.1575*sn,pitch);
      block('#262938',.114,.066,.161,legX,hip-.333*cs-.0175*sn,-.333*sn+.0175*cs,pitch);
      block('#fff9df',.115,.021,.16,legX,hip-.35*cs-.0175*sn,-.35*sn+.0175*cs,pitch);
      const gesture=talking&&side>0 ? -.88-.34*Math.sin(time*6+id) : 0;
      const a=-pitch*.92+gesture-(jogger?.32:0);
      block(shirt,.093,.188,.11,.178*side,.642+bob-.094*Math.cos(a),-.094*Math.sin(a),a);
      block(skin,.084,.139,.088,.178*side,.642+bob-.245*Math.cos(a),-.245*Math.sin(a),a);
    }
    block(shirt,.271,.334,.199,0,.529+bob,0);
    block('#fff8ea',.115,.032,.01,0,.676+bob,.102);
    if (!jogger && !actor.parent) {
      const bag=BAGS[id%BAGS.length];
      block(bag,.227,.254,.115,0,.545+bob,-.143);
      block('#e0a351',.108,.034,.014,0,.538+bob,-.201);
      for(const side of SIDES) block(bag,.029,.279,.017,.109*side,.558+bob,.102);
    } else block('#fff7de',.153,.035,.013,0,.557+bob,.101);
    const turn=(talking?.18:.087)*Math.sin(time*(talking?3.6:1.4)+id);
    face(actor,id,x,y+bob*s,z,angle+turn,s,skin,jogger?shirt:null,hats);
    actor.end=mesh.count;
  }

  function bike(actor,id,s) {
    actor.first=mesh.count;
    const {x,ground:y,z,yaw:angle,phase}=actor, shirt=SHIRTS[id%SHIRTS.length], skin=SKIN[id%SKIN.length];
    frame(x,y,z,angle,s);
    for(const side of SIDES) {
      // 八角形輪廓，保留像素風格。輪軸與車架一起移動。
      for(let i=0;i<4;i++) {
        block('#232838',.056,.252,.104,0,.126,.26*side,i*Math.PI/4);
        block('#c7d7ee',.060,.164,.068,0,.126,.26*side,i*Math.PI/4);
      }
      block('#3d4862',.065,.066,.066,0,.126,.26*side);
      const pedal=Math.sin(phase)*side;
      block('#384965',.079,.229,.094,.079*side,.397+.047*pedal,.04,-.52);
      block('#253144',.091,.054,.122,.079*side,.28+.047*pedal,.092);
      block(skin,.062,.066,.221,.106*side,.563,.115,.54);
    }
    block(shirt,.052,.064,.552,0,.284,0);
    block('#636874',.046,.192,.041,0,.383,-.032);
    block('#384456',.126,.04,.126,0,.474,-.032);
    block('#aab7c8',.051,.357,.052,0,.332,.222,-.22);
    block('#40495b',.282,.049,.049,0,.506,.205);
    block(shirt,.213,.239,.158,0,.591,0);
    face(actor,id,x,y,z,angle,s,skin,shirt,null);
    block(shirt,.332,.093,.317,0,.957,-.004);
    block(shirt,.303,.032,.108,0,.932,.174);
    actor.end=mesh.count;
  }
  function finish() {
    mesh.visible=mesh.count>0;
    if (!mesh.visible) return;
    for(const attr of [mesh.instanceColor,mesh.instanceMatrix]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,mesh.count*attr.itemSize);
      attr.needsUpdate=true;
    }
  }
  return {mesh,human,bike,finish,begin(){mesh.count=0;}};
}
