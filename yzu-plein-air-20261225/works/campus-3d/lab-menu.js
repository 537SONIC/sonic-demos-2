// 元智 3D 校園實驗室：圓點選單（2026-10-23 Sonic 指示）。
// 平常只有一排小圓點，各自代表一項設定；點了圓點，畫面中央才出現那一項的選單。
// 選單直接操作頁面上原本的 <select>／<button>（視覺隱藏），場景程式不需要知道介面換了樣子。

const ICONS = {
  view: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
  follow: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/>',
  size: '<rect x="3" y="8" width="12" height="12" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.5l3.5 2"/>',
  weather: '<path d="M7 18h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 18z"/>',
  festival: '<path d="M12 3l2.4 5.1 5.6.6-4.2 3.8 1.2 5.5L12 15.3 7 18l1.2-5.5L4 8.7l5.6-.6z"/>',
  events: '<circle cx="12" cy="12" r="9"/><path d="M8 14.5s1.5 2.5 4 2.5 4-2.5 4-2.5"/><path d="M8.5 9.5h.01M15.5 9.5h.01" stroke-width="3"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  play: '<path d="M7 4.5l12 7.5-12 7.5z"/>',
  layers: '<path d="M12 3 2 9l10 6 10-6L12 3zM2 13l10 6 10-6M2 17l10 6 10-6"/>',
  hide: '<path d="M5 8l7 7 7-7M4 20h16"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

// 每顆圓點：select＝打開中央選單；button＝直接執行
const DOTS = [
  { id: 'view', label: '視角', type: 'select', target: '#view-select', icon: 'view', title: '切換視角', note: '點選地點後，用左右箭頭換景。點地名可復原原始角度。' },
  { id: 'pin', label: '釘選', type: 'button', target: '#pin-view', icon: 'pin' },
  { id: 'follow', label: '跟拍', type: 'toggle', target: '#follow-toggle', icon: 'follow' },
  { id: 'size', label: '大小', type: 'select', target: '#size-select', icon: 'size', title: '角色大小', note: '縮到小人尺寸時，鏡頭會降到小人的眼睛高度，跟在他背後走。' },
  { id: 'time', label: '時刻', type: 'select', target: '#scenario-select', icon: 'time', title: '時刻與情境', note: '「依現在時間」會跟著台北時間、週末、國定假日與寒暑假自動變化。' },
  { id: 'weather', label: '天氣', type: 'select', target: '#weather-select', icon: 'weather', title: '天氣', note: '「即時天氣」每 20 分鐘向 Open-Meteo 取一次元智大學的天氣。' },
  { id: 'festival', label: '節日', type: 'select', target: '#festival-select', icon: 'festival', title: '節日裝飾', note: '「依日期」會在節日前後自動換上裝飾、建物妝點、小人的帽子與節日配樂。' },
  { id: 'events', label: '事件', type: 'select', target: '#event-select', icon: 'events', title: '爆笑事件', note: '開啟時每隔一兩分鐘會冒出一件怪事；也可以直接點一件，讓它馬上發生。' },
  { id: 'music', label: '音樂', type: 'select', target: '#music-select', icon: 'music', title: '背景音樂', note: '預設關閉。「依時段自動」會依時刻換曲，遇到節日改播節日曲。' },
  { id: 'layers', label: '圖層', type: 'layers', target: '#signs-toggle', icon: 'layers', title: '場景顯示', note: '可關閉校外街廓以釋放模型資源，並個別切換招牌、植被及增補建物。' },
  { id: 'motion', label: '暫停', type: 'toggle', target: '#motion-toggle', icon: 'pause' },
  { id: 'reset', label: '重設', type: 'button', target: '#reset-view', icon: 'reset' },
];

export function createLabMenu() {
  const bar = document.querySelector('#hud-dots');
  const sheet = document.querySelector('#menu-sheet');
  const title = sheet.querySelector('#menu-title');
  const note = sheet.querySelector('.menu-note');
  const icon = sheet.querySelector('.menu-icon');
  const options = sheet.querySelector('.menu-options');
  const dots = new Map();
  let openDot = null;
  let returnFocus = null;
  let layerEntries=[];

  DOTS.forEach((dot) => {
    const control = document.querySelector(dot.target);
    if (!control) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hud-dot';
    button.dataset.id = dot.id;
    button.innerHTML = `<span class="hud-dot-face">${svg(dot.icon)}</span><span class="hud-dot-label">${dot.label}</span>`;
    button.addEventListener('click', () => {
      if (dot.type === 'select'||dot.type === 'layers') open(dot, button);
      else {
        control.click();
        refresh();
      }
    });
    bar.append(button);
    dots.set(dot.id, { dot, button, control });
  });

  const hideButton=document.createElement('button');
  hideButton.type='button';hideButton.className='hud-dot';hideButton.dataset.id='hide';
  hideButton.setAttribute('aria-label','隱藏工具列');
  hideButton.innerHTML=`<span class="hud-dot-face">${svg('hide')}</span><span class="hud-dot-label">隱藏</span>`;
  bar.append(hideButton);
  const restore=document.createElement('button');
  restore.type='button';restore.id='hud-restore';restore.className='hud-restore';restore.textContent='顯示工具列';
  restore.setAttribute('aria-controls',bar.id);restore.setAttribute('aria-expanded','false');restore.hidden=true;
  bar.after(restore);
  function collapse(hidden){
    bar.hidden=hidden;restore.hidden=!hidden;
    bar.closest('.scene-hud').toggleAttribute('data-hud-hidden',hidden);
    restore.setAttribute('aria-expanded',String(!hidden));
    (hidden?restore:hideButton).focus({preventScroll:true});
  }
  hideButton.addEventListener('click',()=>collapse(true));
  restore.addEventListener('click',()=>collapse(false));

  const layerControls=[['#atmosphere-toggle','自然光影與空氣透視'],['#nature-toggle','自然景觀與草風'],['#drift-toggle','自然落葉與花瓣'],['#ripple-toggle','自動波紋轉場'],['#signs-toggle','大招牌'],['#scout-exterior-toggle','完整校外街廓與地形'],
    ['#scout-vegetation-toggle','校外植被'],['#scout-building-toggle','校外建物增補']];
  function updateLayerOptions(){
    for(const {control,item,status} of layerEntries){
      const pressed=control.getAttribute('aria-pressed')==='true';
      item.setAttribute('aria-checked',String(pressed));item.disabled=control.disabled;
      status.textContent=control.dataset.state==='loading'?'載入中':control.dataset.state==='error'?'重試':pressed?'開啟':'關閉';
    }
  }
  function layerOptions(){
    layerEntries=[];
    for(const [selector,label] of layerControls){
      const control=document.querySelector(selector);if(!control)continue;
      const item=document.createElement('button');item.type='button';item.className='menu-option layer-option';
      item.setAttribute('role','switch');item.setAttribute('aria-label',label);
      const name=document.createElement('span');name.textContent=label;
      const status=document.createElement('span');status.className='layer-state';item.append(name,status);
      item.addEventListener('click',()=>{control.click();updateLayerOptions();});
      options.append(item);layerEntries.push({control,item,status});
    }
    const season=document.querySelector('#drift-season');
    if(season){
      const row=document.createElement('label');row.className='menu-option layer-option';
      const name=document.createElement('span');name.textContent='飄落景觀季節';
      const pick=document.createElement('select');pick.setAttribute('aria-label','飄落景觀季節');
      for(const option of season.options)pick.add(new Option(option.textContent,option.value));
      pick.value=season.value;pick.disabled=season.disabled;
      pick.addEventListener('change',()=>{season.value=pick.value;season.dispatchEvent(new Event('change',{bubbles:true}));});
      row.append(name,pick);options.append(row);
    }
    const stage=document.querySelector('#b16-stage');
    if(stage){
      const row=document.createElement('label');row.className='menu-option layer-option';
      const name=document.createElement('span');name.textContent='半導體及環科中心';
      const pick=document.createElement('select');pick.setAttribute('aria-label','半導體及環科中心大樓階段');
      for(const option of stage.options)pick.add(new Option(option.textContent,option.value));
      pick.value=stage.value;pick.addEventListener('change',()=>{stage.value=pick.value;stage.dispatchEvent(new Event('change',{bubbles:true}));});
      row.append(name,pick);options.append(row);
    }
    const replay=document.querySelector('#ripple-replay');
    if(replay){
      const item=document.createElement('button');item.type='button';item.className='menu-option layer-option';
      item.dataset.rippleReplay='true';item.textContent='播放波紋轉場';item.disabled=replay.disabled;
      item.addEventListener('click',()=>{close();replay.click();});options.append(item);
    }
    updateLayerOptions();
  }

  function currentText(control) {
    const option = control.options?.[control.selectedIndex];
    return option && option.value ? option.textContent : '';
  }

  function refresh() {
    dots.forEach(({ dot, button, control }) => {
      if (dot.type === 'select') {
        const value = currentText(control);
        button.setAttribute('aria-label', `${dot.title}${value ? `：${value}` : ''}`);
        button.title = value ? `${dot.title}：${value}` : dot.title;
        button.dataset.active = String(Boolean(control.value) && !['auto', 'on', 'off', 'full', ''].includes(control.value));
      } else if(dot.type==='layers'){
        button.setAttribute('aria-label','場景顯示');button.title='場景顯示與景觀特效';
      } else if (dot.type === 'toggle') {
        const pressed = control.getAttribute('aria-pressed') === 'true';
        const text = control.textContent.trim();
        button.setAttribute('aria-label', text);
        button.title = text;
        if (dot.id === 'motion') {
          button.querySelector('.hud-dot-face').innerHTML = svg(pressed ? 'pause' : 'play');
          button.querySelector('.hud-dot-label').textContent = pressed ? '暫停' : '繼續';
          button.dataset.active = String(!pressed);
        } else {
          button.dataset.active = String(pressed);
          button.querySelector('.hud-dot-label').textContent = pressed ? '停拍' : '跟拍';
        }
      } else {
        button.setAttribute('aria-label', control.textContent.trim());
        button.title = control.textContent.trim();
      }
    });
    updateLayerOptions();
  }

  function open(dot, button) {
    const { control } = dots.get(dot.id);
    openDot = dot;
    returnFocus = button;
    title.textContent = dot.title;
    note.textContent = dot.note ?? '';
    icon.innerHTML = svg(dot.icon);
    options.replaceChildren();layerEntries=[];
    options.setAttribute('role',dot.type==='layers'?'group':'radiogroup');
    if(dot.type==='layers')layerOptions();
    else {
    // 依原本 <select> 的選項與群組組出按鈕
    const addOption = (option, groupLabel) => {
      if (!option.value) return;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'menu-option';
      item.setAttribute('role', 'radio');
      item.setAttribute('aria-checked', String(option.value === control.value));
      item.textContent = option.textContent;
      if(option.value==='theatre')item.dataset.keys='未來劇院 工地';
      if(option.value==='courtyard6')item.dataset.keys='六館';
      if (groupLabel) item.dataset.group = groupLabel;
      item.addEventListener('click', () => {
        control.value = option.value;
        control.dispatchEvent(new Event('change', { bubbles: true }));
        close();
      });
      options.append(item);
    };
    [...control.children].forEach((child) => {
      if (child.tagName === 'OPTGROUP') {
        const heading = document.createElement('p');
        heading.className = 'menu-group';
        heading.textContent = child.label;
        options.append(heading);
        [...child.children].forEach((option) => addOption(option, child.label));
      } else addOption(child);
    });
    }
    sheet.querySelector('.v9-search')?.remove();
    if(dot.id==='view'){
      const input=document.createElement('input');
      input.type='search';input.className='v9-search';input.placeholder='搜尋館舍或地景，例如一館、劇院、草堂';
      input.setAttribute('aria-label','搜尋館舍或地景');
      const compact=s=>s.replaceAll('未來劇院','未來劇院 遠東國際會議中心').replace(/(\d)館/g,(_,d)=>'〇一二三四五六七八九'[d]+'館').replace(/\s/g,'').toLowerCase();
      input.oninput=()=>{
        const q=compact(input.value);
        for(const o of options.children)o.hidden=q!==''&&(o.classList.contains('menu-group')||!compact(o.textContent+' '+(o.dataset.keys||'')).includes(q));
      };
      options.before(input);
    }
    sheet.querySelector('.menu-card').scrollTop=0;
    sheet.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    void sheet.offsetWidth; // 先讓瀏覽器排版，再加上開啟狀態，淡入動畫才會出現（不依賴 3D 畫面的繪製節奏）
    sheet.dataset.open = 'true';
    sheet.querySelector('.menu-card').scrollTop=0;
    (options.querySelector('[aria-checked="true"]') ?? options.querySelector('.menu-option'))?.focus({ preventScroll: true });
  }

  function close() {
    if (!openDot) return;
    delete sheet.dataset.open;
    sheet.hidden = true;
    dots.get(openDot.id)?.button.setAttribute('aria-expanded', 'false');
    openDot = null;layerEntries=[];
    refresh();
    returnFocus?.setAttribute('aria-expanded','false');
    returnFocus?.focus({ preventScroll: true });
  }

  sheet.querySelector('.menu-backdrop').addEventListener('click', close);
  sheet.querySelector('.menu-close').addEventListener('click', close);
  window.addEventListener('keydown', (event) => { if (event.key === 'Escape' && openDot) close(); });
  // 場景程式改了按鈕文字或選單值時，同步圓點的狀態
  dots.forEach(({ control }) => {
    control.addEventListener('change', refresh);
    new MutationObserver(refresh).observe(control, { attributes: true, childList: true, characterData: true, subtree: true });
  });
  for(const [selector] of layerControls){
    const control=document.querySelector(selector);
    if(control)new MutationObserver(updateLayerOptions).observe(control,{attributes:true,childList:true,characterData:true,subtree:true});
  }
  refresh();
  return { refresh, close, openLayers(trigger){const entry=dots.get('layers');if(entry)open(entry.dot,trigger); } };
}
