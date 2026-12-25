// 元智 3D 校園實驗室：角色選單與「API 串接」說明面板（純 DOM，不依賴 3D）。
// 面板只讀取場景提供的狀態函式，不自行保存任何金鑰；唯一新增的外部呼叫是 Open-Meteo 的日出日落（免金鑰）。

const CAMPUS = { latitude: 24.9701388, longitude: 121.2674712 };
const WEATHER_URL = `https://api.open-meteo.com/v1/forecast?latitude=${CAMPUS.latitude}&longitude=${CAMPUS.longitude}&current=temperature_2m,weather_code,cloud_cover,precipitation,is_day&timezone=Asia%2FTaipei`;
const SUN_URL = `https://api.open-meteo.com/v1/forecast?latitude=${CAMPUS.latitude}&longitude=${CAMPUS.longitude}&daily=sunrise,sunset&timezone=Asia%2FTaipei&forecast_days=1`;
const MUSIC_MANIFEST = 'https://github.com/537SONIC/SONIC-downloads/releases/tag/campus-music-audio-v1.0.0';

// 角色選單上的代表色（衣服主色＋點綴色）
const SWATCH = {
  sonic: ['#4b4f55', '#17120f'], principal: ['#1d1f26', '#c9a227'], alpaca: ['#efe3cf', '#d9c3a1'],
  egyptian: ['#1f4fa0', '#d4a017'], roman: ['#a51f1f', '#aeb4bb'], palaceMaid: ['#9cc9b4', '#e58fa8'],
  guangong: ['#2e6b3a', '#a8231c'], mazu: ['#b3262d', '#d8b04c'], athena: ['#f5f2ea', '#3b5d9c'],
  zeus: ['#f6f3ec', '#ffd23a'], wukong: ['#e5a32a', '#b3261e'], change: ['#f2b6c6', '#9fd3f0'],
};

const el = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([key, value]) => {
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  });
  children.flat().forEach((child) => child != null && node.append(child));
  return node;
};

const hhmm = (iso) => (iso ? iso.slice(11, 16) : '—');

export function createLabPanels({ characters, onPick, onAction, weatherState, momentState, musicState }) {
  // ---------- 角色選單 ----------
  const castPanel = document.querySelector('#cast-panel');
  const grid = castPanel.querySelector('.cast-grid');
  const card = castPanel.querySelector('.cast-card');
  const buttons = new Map();
  characters.forEach((c) => {
    const [a, b] = SWATCH[c.id] ?? ['#888', '#444'];
    const button = el('button', { type: 'button', class: 'cast-pick', 'data-id': c.id, 'aria-pressed': 'false', title: c.title, onclick: () => onPick(c.id) },
      el('span', { class: 'cast-swatch', 'aria-hidden': 'true', style: `--a:${a};--b:${b}` }),
      el('span', { class: 'cast-name', text: c.short ?? c.name }));
    buttons.set(c.id, button);
    grid.append(button);
  });

  let currentId = null;
  function setCharacter(avatar) {
    currentId = avatar.id;
    buttons.forEach((button, id) => button.setAttribute('aria-pressed', String(id === avatar.id)));
    dots?.forEach((dot, id) => dot.setAttribute('aria-pressed', String(id === avatar.id)));
    if (face) {
      const [a, b] = SWATCH[avatar.id] ?? ['#888', '#444'];
      face.style.setProperty('--a', a);
      face.style.setProperty('--b', b);
      face.textContent = avatar.short === 'SONIC' ? 'S' : [...(avatar.short ?? avatar.name)][0];
      centerName.textContent = avatar.short ?? avatar.name;
    }
    card.replaceChildren(
      el('h2', { class: 'cast-title', text: avatar.name }),
      el('p', { class: 'cast-sub', text: avatar.title }),
      el('p', { class: 'cast-intro', text: avatar.intro }),
      el('div', { class: 'cast-actions', role: 'group', 'aria-label': `${avatar.name}的招牌動作` },
        avatar.signature.filter((name) => avatar.actions[name]).map((name) => el('button', { type: 'button', onclick: () => onAction(name), text: avatar.actions[name].label }))),
    );
  }

  // ---------- 角色轉盤（收合版，適合小螢幕） ----------
  // 狀態：closed＝只剩大圓；ring＝大圓移到畫面中央、12 個小圓點排成一圈；panel＝完整角色面板。
  const dial = document.querySelector('#cast-dial');
  const ring = dial.querySelector('.dial-ring');
  const center = dial.querySelector('.dial-center');
  const face = dial.querySelector('.dial-face');
  const centerName = dial.querySelector('.dial-name');
  const dots = new Map();
  characters.forEach((c, i) => {
    const [a, b] = SWATCH[c.id] ?? ['#888', '#444'];
    const angle = -Math.PI / 2 + (i / characters.length) * Math.PI * 2;
    const label = c.short ?? c.name;
    const dot = el('button', {
      type: 'button', class: 'dial-dot', 'data-id': c.id, 'aria-pressed': 'false', 'aria-label': c.name,
      style: `--a:${a};--b:${b};--x:${Math.cos(angle).toFixed(3)};--y:${Math.sin(angle).toFixed(3)};--i:${i}`,
      onclick: () => { onPick(c.id); setCastState('closed'); },
    }, el('span', { class: 'dial-glyph', 'aria-hidden': 'true', text: label === 'SONIC' ? 'S' : [...label][0] }), el('span', { class: 'dial-label', 'aria-hidden': 'true', text: label }));
    dots.set(c.id, dot);
    ring.append(dot);
  });

  let castState = 'closed';
  function setCastState(next) {
    castState = next;
    dial.dataset.state = next;
    castPanel.toggleAttribute('data-open', next === 'panel');
    center.setAttribute('aria-expanded', String(next === 'ring'));
    center.setAttribute('aria-label', next === 'ring' ? '打開完整角色面板' : '打開角色轉盤');
    if (next === 'ring') (dots.get(currentId) ?? ring.firstElementChild)?.focus({ preventScroll: true });
  }
  center.addEventListener('click', () => setCastState(castState === 'ring' ? 'panel' : 'ring'));
  dial.querySelector('.dial-backdrop').addEventListener('click', () => setCastState('closed'));
  castPanel.querySelector('.cast-collapse')?.addEventListener('click', () => setCastState('closed'));
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && castState !== 'closed') setCastState('closed');
  });
  // 寬螢幕預設展開完整面板，小螢幕預設收成轉盤
  setCastState(window.matchMedia('(min-width: 901px)').matches ? 'panel' : 'closed');

  // ---------- API 串接面板 ----------
  const apiPanel = document.querySelector('#api-panel');
  const apiToggle = document.querySelector('#api-toggle');
  const setApiOpen = (open) => {
    apiPanel.toggleAttribute('data-open', open);
    apiToggle?.setAttribute('aria-expanded', String(open));
  };
  setApiOpen(window.matchMedia('(min-width: 1180px)').matches);
  apiToggle?.addEventListener('click', () => setApiOpen(!apiPanel.hasAttribute('data-open')));
  apiPanel.querySelector('.api-close')?.addEventListener('click', () => setApiOpen(false));

  const list = apiPanel.querySelector('.api-list');
  const rows = {};
  const addCard = (key, { name, provider, role, link, linkText }) => {
    const statusNode = el('span', { class: 'api-status', 'data-state': 'wait', text: '讀取中' });
    const valueNode = el('p', { class: 'api-value', text: '—' });
    list.append(el('li', { class: 'api-card' },
      el('div', { class: 'api-head' }, el('h3', { text: name }), statusNode),
      el('p', { class: 'api-provider', text: provider }),
      valueNode,
      el('p', { class: 'api-role', text: role }),
      link ? el('a', { href: link, target: '_blank', rel: 'noopener', class: 'api-link', text: linkText }) : null));
    rows[key] = { statusNode, valueNode };
  };
  const setRow = (key, state, label, value) => {
    const row = rows[key];
    row.statusNode.dataset.state = state;
    row.statusNode.textContent = label;
    row.valueNode.textContent = value;
  };

  addCard('weather', {
    name: '即時天氣', provider: 'Open-Meteo Forecast API・免金鑰',
    role: '每 20 分鐘取一次元智大學的天氣代碼、氣溫、雲量與降雨，決定校園上空的雲、雨絲、霧和雷雨閃光，下雨時路面變深。',
    link: WEATHER_URL, linkText: '看這次請求的原始資料',
  });
  addCard('sun', {
    name: '日出與日落', provider: 'Open-Meteo Forecast API（daily）',
    role: '取得今天元智的日出、日落時間，對照場景裡清晨、傍晚的天光變化。',
    link: SUN_URL, linkText: '看原始資料',
  });
  addCard('clock', {
    name: '台北時間與國定假日', provider: '瀏覽器內建 Intl 時區 API＋網頁內的國定假日表',
    role: '依台北時間切換早晨、午休、傍晚與夜晚；平日整點到 10 分是下課換教室，週末與國定假日改成家庭騎車和晨跑。',
  });
  addCard('music', {
    name: '背景配樂', provider: 'Google Gemini API（Lyria 3.5）・預先生成',
    role: '五首無歌詞純音樂事先用 Gemini 生成，放在 GitHub Release；網頁只播放檔案，不含任何金鑰。可在下方「音樂」選單開啟，預設關閉。',
    link: MUSIC_MANIFEST, linkText: '看曲目清單與檢查碼',
  });
  addCard('engine', {
    name: '3D 繪圖引擎', provider: 'Three.js 0.165・由 jsDelivr CDN 載入',
    role: '校園建物、人潮、車流與角色都是程式即時組出的體素模型，沒有預先算好的影片或圖片。',
    link: 'https://threejs.org/', linkText: 'Three.js 官網',
  });

  let sunData = null;
  let sunError = '';
  async function refreshSun() {
    try {
      const response = await fetch(SUN_URL, { cache: 'no-store' });
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      sunData = { sunrise: data.daily?.sunrise?.[0], sunset: data.daily?.sunset?.[0] };
      sunError = '';
    } catch {
      sunError = '暫時無法取得';
      window.setTimeout(refreshSun, 60 * 1000);
    }
    render();
  }

  function render() {
    const w = weatherState();
    if (w.live) setRow('weather', 'ok', w.key === 'auto' ? '連線中' : '已取得（目前手動）', `${Math.round(w.live.temperature)}°C・${w.live.label}・資料時間 ${hhmm(w.live.time)}`);
    else if (w.error) setRow('weather', 'error', '暫時失敗', `${w.error}；45 秒後自動重試`);
    else setRow('weather', 'wait', '讀取中', '正在向 Open-Meteo 取得元智大學的天氣');

    if (sunData) setRow('sun', 'ok', '已取得', `日出 ${hhmm(sunData.sunrise)}・日落 ${hhmm(sunData.sunset)}`);
    else if (sunError) setRow('sun', 'error', '暫時失敗', `${sunError}；1 分鐘後重試`);

    const m = momentState();
    const hours = m.hours;
    const time = `${String(Math.floor(hours) % 24).padStart(2, '0')}:${String(Math.floor((hours % 1) * 60)).padStart(2, '0')}`;
    const kind = { workday: '平日', weekend: '週末', holiday: '國定假日', vacation: m.vacation ?? '寒暑假' }[m.kind] ?? m.kind;
    setRow('clock', 'ok', m.clock ? '即時' : '手動情境', `${kind} ${time}${m.clock ? '' : '（「情境」選單指定）'}`);

    const music = musicState();
    if (music.track) setRow('music', 'ok', '播放中', `「${music.track.title}」${music.track.note}${music.mode === 'auto' ? '・依時段自動' : ''}`);
    else setRow('music', 'idle', '關閉', '五首曲子：晨光、上課鐘聲、午休廣場、林蔭夕照、夜讀燈光');

    setRow('engine', 'ok', '運作中', 'WebGL 即時繪製');
  }

  refreshSun();
  render();
  window.setInterval(render, 2000);

  return { setCharacter, render };
}
