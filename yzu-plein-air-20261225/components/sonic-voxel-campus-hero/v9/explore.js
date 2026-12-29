import * as THREE from 'three';
import {views as baseViews,portraitViews as basePortrait,landscapeViews as baseWide,buildings,walk,ground} from './geo.js';
import {toMetres,toWorld,scale} from '../engine/campus-map.js';
import {b16Site,b16World} from './b16-site.js';
import {constrainCameraSurface} from './camera-surface.js';

// 固定與舊地標相同的索引順序。最後七個項目保留一館的連續街景。
function sportsCameras(list,portrait=false){
  const extra=[
    {id:"b16",label:"半導體及環科中心",eye:b16World(...(portrait?[-60,94,-26]:[-52,74,-20])),target:b16World(5,6,12),fov:portrait?56:50,description:"五館東側環校道路對面的新建工程"},
    {id:"b16Entrance",label:"半導體中心入口",eye:b16World(3.6,2.0,16.4),target:b16World(0,5,1.5),fov:portrait?68:57,description:"清水模入口門廊與施工圍籬"},
    {id:"b16Site",label:"半導體中心基地鳥瞰",eye:b16World(...(portrait?[-20,99,-58]:[-15,76,-42])),target:b16World(0,4,0),fov:portrait?57:49,description:"施工基地、環校道路與鄰近館舍"},
    {id:"pondReflection",label:"戲綠塘倒影",eye:[-172,13,230],target:[-145,1.5,231],fov:48,description:"近水面的樹影、天空倒影與動態水紋"},
    {id:"skyClouds",label:"自然雲景",eye:[90,9,306],target:[100,18,435],fov:60,description:"運動場與自然積雲"},
    {id:"nightStreet",label:"校外民宅街景",eye:[-540,62,22],target:[-635,17,104],fov:52,description:"近距離觀看民宅與街燈"},
    {id:"nightCampus",label:"校園夜景",eye:[-90,24,30],target:[-30,7,-3],fov:51,description:"林蔭大道路燈與館舍窗燈"},
    {id:"nightCity",label:"校外城景",eye:[-330,108,-40],target:[-630,17,-104],fov:53,description:"遠東路與校外建物的時段光影"},
    {id:"platform",label:"五館前入口",eye:[21,14,16],target:[45,.8,0],fov:42,description:"五館前入口及階梯"},
    {id:"pondRipples",label:"戲綠塘水景",eye:[-119,23,207],target:[-151,1.5,238],fov:49,description:"風紋水面與池岸景觀"},
    {id:'chunyuRoof',label:'春雨堂俯瞰',eye:portrait?[-274,40,-7]:[-268,34,-1],target:[-242,10,24],fov:portrait?46:35,description:'春雨堂原有屋面與附近校外街廓'},
    {id:'roots',label:'樹根近景',eye:[-9.921,2.385,47.954],target:[-4.292,.715,42.993],fov:portrait?52:43,description:'校內樹木的連續根頸與地表'},
    {id:'traffic',label:'環校路口車流',eye:portrait?[-226,67,89]:[-211,43,60],target:[-167,3,3],fov:portrait?62:47,description:'林蔭大道斜坡盡頭、環校道路及車輛轉向'},
    {id:'atelier',label:'六館與中央圓環',eye:portrait?[-12,11,56]:[-87,18,53],target:portrait?[-3,24,-52]:[3,25,-24],fov:portrait?53:47,description:'從樹梢望向圓環與塔樓'},
    {id:'tennis',label:'網球場',eye:portrait?[-29,123,145]:[-15,58,222],target:[2,1,303],fov:portrait?64:48,description:'五面網球場與哲學之道'},
    {id:'greenwall',label:'網球場植生牆',eye:portrait?[4,8,240]:[2,5.8,257],target:[.22,3,284.41],fov:portrait?68:49,description:'哲學之道盡頭的植生牆'}
  ];
  return [...list.slice(0,-7),...extra,...list.slice(-7)];
}
const views=sportsCameras(baseViews),portraitViews=sportsCameras(basePortrait,true),landscapeViews=sportsCameras(baseWide);
const destinations=['one','two','three','five','six','courtyard6','seven','activity','gym','fitness','dorm1','dorm2','dorm3','gate','infinity','stone','circle','peony','hut','chunyu','cafe','staff','research','seven','fields','plaza'];
const toView=new Map(buildings.map((b,i)=>[b.label,destinations[i]]));
toView.set(b16Site.label,'b16');
const floorZones=buildings.filter(b=>/^0|^1|^S[12]|^P/.test(b.id));
const layerNames={master:'高精度',lite:'卡通減面'};
const aliases={overview:'all',library:'five',track:'fields',dorms:'eastwing'};
const indexFor=id=>views.findIndex(v=>v.id===id);
const $=s=>document.querySelector(s);


export function createExplorer({camera,controls,renderer,canvas,scene,campus,status,viewSelect,stop,flyTo,params}){
  const {v9}=campus;
  const stage=$('.voxel-hero');
  const hud=document.createElement('div');
  hud.className='v9-route';
  hud.innerHTML='<button data-back aria-label="前一站">‹</button><button data-title></button><button data-next aria-label="下一站">›</button><button data-b16-stage hidden>施工 ▸ 完工</button><button data-exit>回地圖</button>';
  stage.append(hud);hud.hidden=true;
  const stageButton=hud.querySelector('[data-b16-stage]');
  const credit=document.createElement('a');
  credit.className='v9-credit';credit.href='https://537sonic.cc/components/sonic-voxel-campus-hero/v9/source-attribution.html';credit.target='_blank';credit.rel='noopener';
  credit.textContent=['off','old'].includes(params.get('surround'))
      ? '© OpenStreetMap contributors · 內政部 DTM'
      : '建物：Overture Maps（ODbL）· © OpenStreetMap contributors / © OpenMapTiles · 內政部國土測繪中心 / Terrain Tiles';
  stage.append(credit);
  const tour=document.createElement('div');tour.className='v9-tour';
  tour.innerHTML='<button data-pause>暫停</button><input type="range" min="0" step="0.1" aria-label="校門至圓環的步行進度"><button data-speed>1×</button><button data-exit>結束步行</button>';
  stage.append(tour);tour.hidden=true;
  const slider=tour.querySelector('input');slider.max=walk.length-1;
  let current='',progress=0,speed=1,walking=false,hold=false,tap=null,timer=0,setting=false,adjusted=false;
  function refreshStageButton(){
    stageButton.hidden=!['b16','b16Site','b16Entrance'].includes(current);
    const complete=v9.b16Phase==='completed';stageButton.textContent=complete?'完工 ▸ 施工':'施工 ▸ 完工';
    stageButton.setAttribute('aria-label',complete?'切換為施工現況':'切換為完工預覽');
  }
  stageButton.onclick=()=>{v9.setB16Phase(v9.b16Phase==='completed'?'construction':'completed');status.textContent=v9.b16Phase==='completed'?'2027 完工規格預覽':'2026 年 12 月施工階段與規劃外皮';};
  window.addEventListener('b16-stage-change',refreshStageButton);
  const lookup=id=>(innerWidth<innerHeight?portraitViews:innerHeight<540?landscapeViews:views)[indexFor(id)];
  function setExploring(on){
    stage.classList.toggle('exploring',on);
    // 探索機位只收起館名，行人、交通、節慶與角色仍照常活動。
    campus.tags.visible=!on;
    camera.near=on?.012:.045;
    controls.maxDistance=250;
    controls.minDistance=on?.28:4;
    controls.maxPolarAngle=on?Math.PI*.89:Math.PI*.495;
    if(!on){camera.fov=43;camera.updateProjectionMatrix()}
  }
  function guardSurface(closeView=false){
    constrainCameraSurface(camera,controls.target,campus,(!current&&!walking)||adjusted,closeView);
  }
  function pose(eye,target,fov){
    setting=true;
    const was=controls.enableDamping;
    controls.enableDamping=false;controls.update();
    camera.position.set(...toWorld(eye));controls.target.set(...toWorld(target));
    camera.fov=fov;camera.updateProjectionMatrix();
    controls.update();controls.enableDamping=was;
    guardSurface();setting=false;
  }
  function leave(){
    if(!current&&!walking)return;
    adjusted=false;
    walking=false;current='';window.dispatchEvent(new CustomEvent('paint-view',{detail:{id:'',label:'自由取景'}}));tour.hidden=hud.hidden=true;
    setExploring(false);
  }
  function home(){
    leave();stop();
    flyTo([28,14,31],[10,.6,8],1);
    status.textContent='校園中心';
  }
  function go(id){
    if(id==='walk'){begin();return true}
    const v=lookup(aliases[id]||id);if(!v)return false;
    stop();walking=false;tour.hidden=true;current=v.id;adjusted=false;
    window.dispatchEvent(new CustomEvent('paint-view',{detail:{id,label:v.label}}));
    setExploring(true);

    pose(v.eye,v.target,v.fov);
    hud.hidden=false;hud.querySelector('[data-title]').textContent=v.label;refreshStageButton();
    status.textContent=v.description;
    return true;
  }
  function restore(view){
    if(!go(view.calibrated))return;
    adjusted=true;
    controls.target.set(...view.target);
    camera.position.set(...view.position);
    camera.fov=view.fov||43;camera.updateProjectionMatrix();controls.update();guardSurface();
  }
  function step(inc){
    const route=current.startsWith('sv')?views.slice(-7):views;
    go(route[(route.findIndex(v=>v.id===current)+inc+route.length)%route.length].id);
  }
  hud.querySelector('[data-title]').onclick=()=>go(current);
  hud.querySelector('[data-back]').onclick=()=>step(-1);
  hud.querySelector('[data-next]').onclick=()=>step(1);
  hud.querySelector('[data-exit]').onclick=tour.querySelector('[data-exit]').onclick=home;
  function sample(s){
    const i=Math.min(walk.length-2,Math.floor(s)),a=walk[i],b=walk[i+1];
    return a.map((v,n)=>v+(b[n]-v)*(s-i));
  }
  function walkPose(){
    const eye=sample(progress),target=progress>walk.length-22?[0,2,1.79]:sample(progress+21);
    pose(eye,target,innerWidth<innerHeight?78:69);slider.value=progress;
  }
  function pause(flag){
    hold=flag;tour.querySelector('[data-pause]').textContent=flag?'繼續':'暫停';
  }
  function begin(){
    stop();current='';adjusted=false;walking=true;progress=0;pause(false);
    setExploring(true);hud.hidden=true;tour.hidden=false;walkPose();
    status.textContent='校門 → 林蔭大道 → 中央圓環';
  }
  slider.oninput=()=>{pause(true);progress=+slider.value;walkPose()};
  tour.querySelector('[data-speed]').onclick=e=>{speed=speed===1?4:speed===4?10:1;e.target.textContent=speed+'×'};
  tour.querySelector('[data-pause]').onclick=()=>{if(progress>=walk.length-1)progress=0;pause(!hold)};
  controls.addEventListener('start',()=>{if(!setting){adjusted=true;if(walking)pause(true)}});
  window.addEventListener('resize',()=>{if(current&&!adjusted)go(current)});
  async function shot(){
    if(!v9.detailed){
      try { await campus.ready }
      catch { status.textContent='細節載入失敗，請重試';return }
    }
    v9.renderPainting ? v9.renderPainting() : renderer.render(scene,camera);
    const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;
    const ctx=out.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,out.height);
    const css=getComputedStyle(stage);
    ['--sky-top','--sky-mid','--sky-bottom'].forEach((key,i)=>gradient.addColorStop(i*.5,css.getPropertyValue(key).trim()||'#addaf9'));
    ctx.fillStyle=gradient;ctx.fillRect(0,0,out.width,out.height);ctx.drawImage(canvas,0,0);
    const font=Math.max(10,Math.min(out.width/28,out.height/38));
    ctx.font=font+'px sans-serif';ctx.textAlign='right';ctx.fillStyle='#fff';ctx.shadowBlur=4;ctx.shadowColor='#000';
    ctx.fillText(credit.textContent,out.width-10,out.height-10);
    out.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='YZU-Oil-'+(current||'campus')+'-'+v9.quality+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)});
  }
  function refresh(){
    const option=id=>[...viewSelect.options].find(o=>o.value===id);
    if(!option('@quality'))return;
    option('@quality').textContent=v9.loading&&v9.detailed?'切換中…':'切換為'+layerNames[v9.quality==='lite'?'master':'lite'];
    option('@future').textContent=v9.future.visible?'隱藏未來劇院':'顯示未來劇院';
  }
  window.addEventListener('campus-loaded',refresh);
  function addOptions(){
    const group=document.createElement('optgroup');group.label='地圖工具';
    for(const [key,label] of [['walk','從校門步行至圓環'],['@quality','模型精度'],['@future','未來劇院'],['@shot','下載畫面 PNG']])group.append(new Option(label,key));
    viewSelect.insertBefore(group,viewSelect.children[1]);
    const more=document.createElement('optgroup');more.label='館舍與地景';
    for(const v of views)if(!['all','gate','pond'].includes(v.id))more.append(new Option(v.label,v.id));
    viewSelect.append(more);refresh();
  }
  function choose(value){
    if(value==='@quality'){if(!v9.loading||!v9.detailed)campus.switchQuality(v9.quality==='lite'?'master':'lite').then(refresh);refresh();return true}
    if(value==='@future'){v9.setFuture(!v9.future.visible);refresh();status.textContent=v9.future.visible?'已顯示未來劇院':'僅顯示施工現況';return true}
    if(value==='@shot'){shot();return true}
    if(go(value)){refresh();return true}
    return false;
  }
  const picker=new THREE.Raycaster();
  canvas.addEventListener('pointerdown',e=>{tap=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null});
  canvas.addEventListener('pointercancel',()=>{tap=null});
  canvas.addEventListener('dblclick',()=>clearTimeout(timer));
  canvas.addEventListener('pointerup',e=>{
    if(e.defaultPrevented||!tap||walking||!e.isPrimary||Math.hypot(tap[0]-e.clientX,tap[1]-e.clientY)>4)return;
    tap=null;const box=canvas.getBoundingClientRect();
    picker.setFromCamera({x:2*(e.clientX-box.left)/box.width-1,y:1-2*(e.clientY-box.top)/box.height},camera);
    const zones=v9.root.children.filter(o=>o.visible&&(toView.has(o.name)||o.userData.proposal||/停車場|劇院基地|戲綠塘|球場設施/.test(o.name)));
    const hit=picker.intersectObjects(zones,true)[0];
    if(!hit)return;let o=hit.object;while(o.parent&&o.parent!==v9.root)o=o.parent;
    const id=o.name==='球場設施'&&toMetres(hit.point.x,hit.point.z)[0]<55?'tennis':toView.get(o.name)||(/停車場/.test(o.name)?(/機車/.test(o.name)?'scooters':'carpark'):o.name==='戲綠塘'?'pond':o.name==='球場設施'?'fields':'theatre');
    if(id!==current){clearTimeout(timer);timer=setTimeout(()=>go(id),240)}
  });
  window.addEventListener('keydown',e=>{
    if(e.target.matches('input,select,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='Escape'&&(current||walking)&&!$('#menu-sheet:not([hidden])'))home();
    if(e.key==='PageDown'&&current)step(1);
    if(e.key==='PageUp'&&current)step(-1);
  });
  const previous=new THREE.Vector3();
  function update(dt){
    if(walking&&!hold){
      progress=Math.min(walk.length-1,progress+dt*1.6*speed);
      walkPose();if(progress>=walk.length-1){pause(true);status.textContent='已抵達中央圓環'}
    }
    // 固定機位保留 8.1 的實測仰角。自由旋轉時限制眼高，避免穿過主要館舍。
    if(!current&&!walking||adjusted){
      const p=camera.position,[x,z]=toMetres(p.x,p.z);
      let y=ground(x,z)+1.25;
      for(const b of floorZones){
        const [lo,hi]=b.bounds,top=b.id===b16Site.id&&v9.b16Phase!=='completed'?b16Site.y+b16Site.constructionHeight:hi[1];
        if(x<lo[0]||x>hi[0]||z<lo[2]||z>hi[2]||p.y*scale>=top+.35)continue;
        if(b.polygons.some(r=>{
          let inside=false;
          for(let i=0,j=r.length-1;i<r.length;j=i++){
            const [a,c]=r[i],[d,f]=r[j];if((c>z)!==(f>z)&&x<(d-a)*(z-c)/(f-c)+a)inside=!inside;
          }return inside;
        })){if(adjusted&&previous.lengthSq()>0)p.copy(previous);else y=Math.max(y,top+.35);break}
      }
      if(p.y<y/scale)p.y=y/scale;
      camera.lookAt(controls.target);
    }
    guardSurface();
    previous.copy(camera.position);
    if (campus.tags.visible) {
      // 避免近距離名牌壓住角色、屋頂和文字介面。
      const boxes=[];
      for(const t of campus.tags.children){
        const v=t.position.clone().project(camera), w=camera.position.distanceTo(t.position);
        const px=innerHeight*t.scale.x/Math.max(1,w)/(2*Math.tan(camera.fov*Math.PI/360));
        const x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2;
        t.visible=v.z<1&&v.z>-1&&px>25&&px<Math.min(innerWidth*.26,165)&&x>px/2&&x<innerWidth-px/2&&y>95&&y<innerHeight-120&&!boxes.some(([a,b,h])=>Math.abs(x-a)<(px+h)/2+4&&Math.abs(y-b)<20);
        if(t.visible)boxes.push([x,y,px]);
      }
    }
  }
  return {update,guardSurface,restore,choose,go,addOptions,leave,shot,begin,get current(){return current},get walking(){return walking},get progress(){return progress}};
}
