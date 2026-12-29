const scenes=[
 ['atelier','六館與中央圓環'],['gate','遠東路校門'],['avenue','林蔭大道'],['traffic','環校路口車流'],['sv3','一館的光與影'],
 ['peony','牡丹亭'],['blossom','櫻花巷'],['plaza','樂學廣場'],['six','弧形塔樓'],
 ['hut','元智草堂'],['pondRipples','戲綠塘水景'],['pondReflection','戲綠塘倒影'],['skyClouds','自然雲景'],['nightCity','校外城景'],['nightStreet','校外民宅街景'],['nightCampus','校園夜景'],['platform','五館前入口'],['b16','半導體及環科中心'],['b16Entrance','半導體中心入口'],['b16Site','半導體中心基地鳥瞰'],['chunyuRoof','春雨堂俯瞰'],['roots','樹根近景'],['all','全校鳥瞰'],['portrait','人物寫生']
];
const times=[['morning','早晨'],['classChange','上午'],['inClass','午後'],['evening','黃昏'],['night','晚上九點'],['lateNight','凌晨一點'],['auto','即時時間']];
const icon=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const back=icon('<path d="M15 5l-7 7 7 7"/>');
const next=icon('<path d="M9 5l7 7-7 7"/>');
const eye=icon('<path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3"/>');
const layersIcon=icon('<path d="M12 3 2 9l10 6 10-6L12 3zM2 13l10 6 10-6M2 17l10 6 10-6"/>');
const toolsIcon=icon('<path d="M4 6h16M4 12h16M4 18h16"/>');
const photo=icon('<path d="M3 6h5l2-3h4l2 3h5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>');
const light=icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19"/>');
export function easel({params,explorer,camera,controls,scenarioSelect,campus,portrait,menu}){
 if(!params.has('atelier'))return;
 const root=document.documentElement;
 const nav=document.createElement('div');nav.id='atelier';
 nav.innerHTML=`
 <header><div class="signature"><span class="seal">元<br>智</span><span>元智寫生<small>YUAN ZE &nbsp; / &nbsp; EN PLEIN AIR</small></span></div>
 <div class="versions"><a class="to-classic" href="https://537sonic.cc/works/campus-3d/" target="_top" aria-label="切換至原版 3D 校園">原版 3D</a>
 <button id="play-map" type="button">探索校園 ${next}</button></div></header>
 <div class="print-tools">
  <div class="tour-pick">
   <button id="before" aria-label="上一景">${back}</button>
   <div class="painting-title"><span id="folio"></span><span id="site-name" aria-live="polite"></span><span class="drop">⌄</span>
    <select aria-label="選擇寫生地點">${scenes.map(([k,label])=>'<option value="'+k+'">'+label+'</option>').join('')}</select></div>
   <button id="after" aria-label="下一景">${next}</button>
   <button id="b16-phase-paint" type="button" hidden>施工 ▸ 完工</button>
  </div>
  <div class="gestures"></div>
  <div class="tools">
   <button id="light" title="切換時段" aria-label="切換時段">${light}<span></span></button>
   <i></i><button id="save-paint" title="下載畫面" aria-label="下載畫面">${photo}</button>
   <i></i><button id="show-layers" type="button" aria-label="場景顯示" title="場景顯示" aria-expanded="false">${layersIcon}<span>圖層</span></button>
   <i></i><button id="show-lab-tools" type="button" aria-label="顯示工具列" title="顯示工具列" aria-expanded="false">${toolsIcon}<span>工具列</span></button>
   <i></i><button id="hide-easel" title="隱藏介面" aria-label="隱藏介面">${eye}<span>隱藏</span></button>
  </div>
 </div>`;
 const resume=document.createElement('button');resume.id='resume-paint';resume.textContent='回到寫生';
 const show=document.createElement('button');show.id='reveal';show.innerHTML=eye+'<span>顯示工具列</span>';show.setAttribute('aria-label','顯示介面');
 document.body.append(nav,resume,show);
 const $=q=>nav.querySelector(q),list=$('select');
 let index=0,live=true;
 function refreshB16(id=explorer.current){
    const button=$('#b16-phase-paint'),complete=campus.v9.b16Phase==='completed';
    button.hidden=!['b16','b16Entrance','b16Site'].includes(id);
    button.textContent=complete?'完工 ▸ 施工':'施工 ▸ 完工';
    button.setAttribute('aria-label',complete?'切換為施工現況':'切換為完工預覽');
 }
 $('#b16-phase-paint').onclick=()=>campus.v9.setB16Phase(campus.v9.b16Phase==='completed'?'construction':'completed');
 window.addEventListener('b16-stage-change',()=>refreshB16());
 function note(id,label){
    const shared=id && id!=='atelier' && id!=='portrait';
    for(const a of document.querySelectorAll('a.to-classic'))a.search=shared?'?view='+encodeURIComponent(id):'';
    const found=scenes.findIndex(s=>s[0]===id);
    if(found>=0)index=found;
    list.value=id;
    $('#site-name').textContent=found<0?label:scenes[found][1];
    $('#folio').textContent=found<0?'·':String(found+1).padStart(2,'0');refreshB16(id);
 }
 function choose(id){
    if(id==='portrait'){portrait();note(id)}
    else explorer.go(id);
 }
 function step(n){choose(scenes[(index+n+scenes.length)%scenes.length][0])}
 window.addEventListener('paint-view',e=>note(e.detail.id,e.detail.label));
 list.onchange=()=>choose(list.value);
 $('#before').onclick=()=>step(-1);$('#after').onclick=()=>step(1);
 const selectTime=()=>$('#light span').textContent=times.find(x=>x[0]===scenarioSelect.value)?.[1]||'時段';
 selectTime();
 $('#light').onclick=()=>{
   const index=times.findIndex(x=>x[0]===scenarioSelect.value);
   scenarioSelect.value=times[(index+1)%times.length][0];
   scenarioSelect.dispatchEvent(new Event('change',{bubbles:true}));selectTime();
 };
 $('#save-paint').onclick=()=>explorer.shot();
 $('#show-layers').onclick=()=>menu.openLayers($('#show-layers'));
 $('#show-lab-tools').onclick=()=>{
   const showBar=root.classList.toggle('easel-toolbar');
   $('#show-lab-tools').setAttribute('aria-expanded',String(showBar));
   if(showBar&&document.querySelector('#hud-dots').hidden)document.querySelector('#hud-restore').click();
 };
 const hide=flag=>root.classList.toggle('bare',flag);
 $('#hide-easel').onclick=()=>hide(true);show.onclick=()=>hide(false);
 function mode(paint){
   hide(false);live=paint;root.classList.toggle('on-easel',paint);
   campus.tags.visible=!paint&&!explorer.current&&!explorer.walking;
   if(!paint){portrait()}
   else {selectTime();if(explorer.walking)explorer.leave();choose(scenes[index][0])}
 }
 $('#play-map').onclick=()=>{const keep=index;mode(false);index=keep};
 resume.onclick=()=>mode(true);
 window.addEventListener('keydown',e=>{
   if(!live||document.querySelector('#menu-sheet:not([hidden])')||e.target.matches('input,textarea,select')||e.ctrlKey||e.altKey||e.metaKey)return;
   if(e.key==='Escape'||e.key==='PageDown'||e.key==='PageUp'){
    e.stopImmediatePropagation();e.preventDefault();
    if(e.key==='Escape')hide(!root.classList.contains('bare'));else step(e.key==='PageDown'?1:-1);
   }
 },true);
 $('.gestures').textContent=matchMedia('(pointer:coarse)').matches?'單指旋轉　雙指縮放與平移':'拖曳旋轉　滾輪縮放　右鍵平移';
 note(explorer.current,document.querySelector('.v9-route [data-title]')?.textContent||'自由取景');
 if(params.get('view')==='portrait'||params.has('character'))choose('portrait');
}
