(() => {
const $ = s => document.querySelector(s);
const Q = new URLSearchParams(window.slotSearch||location.search);
const REC = Q.has('rec') || location.hash === '#rec', RENDER = Q.has('render') || location.hash === '#render';
const NAMES = {"QIAN": "錢總", "ZHENG": "鄭精算", "PAN": "潘主任", "LIU": "劉董", "LIN": "林經理", "CHUANG": "阿創", "YUE": "月娥姐", "KEVIN": "Kevin", "KAI": "阿凱", "YAN": "嚴副理", "WEN": "溫經理", "JASON": "Jason", "ZHU": "阿珠姨", "WU": "吳老師", "BOT": "AI 客服", "GROUP": "大家"};
const COLORS = {"QIAN": "#1e5bb8", "ZHENG": "#5d6b2f", "PAN": "#e07a00", "LIU": "#00796b", "LIN": "#d62839", "CHUANG": "#f4511e", "YUE": "#8e44ad", "KEVIN": "#455a64", "KAI": "#1e88e5", "YAN": "#6d4c41", "WEN": "#c2185b", "JASON": "#7e57c2", "ZHU": "#ef6c00", "WU": "#2e7d32", "BOT": "#90a4ae", "GROUP": "#d62839"};
const SCALE = {"QIAN": 1.0, "ZHENG": 0.98, "PAN": 0.98, "LIU": 0.94, "LIN": 0.95, "CHUANG": 0.96, "YUE": 0.92, "KEVIN": 0.98, "KAI": 0.97, "YAN": 0.98, "WEN": 0.95, "JASON": 1.03, "ZHU": 0.93, "WU": 1.0};
const SLOT = { L3: 0.12, L2: 0.25, L1: 0.375, C: 0.5, R1: 0.625, R2: 0.75, R3: 0.88 };
const MOUTHABLE = new Set(['neutral', 'talk', 'point', 'cross', 'side', 'think']);
const CARD_BG = ['#f2b134', '#1b998b', '#e4572e', '#2e86ab', '#9b5de5', '#f15bb5', '#00bbf9', '#43aa8b', '#ef476f', '#118ab2', '#ffb703'];
let TL, RIG, offsets = [], TOTAL = 0;
let act = 0, audio = null, playing = false, subsOn = true;
const imgCache = {};

const W = 1920, H = 1080, BASE_Y = 1046;

function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  $('#stage').style.transform = `scale(${s})`;
}
addEventListener('resize', fit);

async function load() {
  TL = await (await fetch('https://537sonic.cc/share/ruyi-bank-ai-ledger-20261020/assets/timeline.json')).json();
  RIG = await (await fetch('https://537sonic.cc/share/ruyi-bank-ai-ledger-20261020/assets/rig.json')).json();
  let o = 0; TL.forEach(a => { offsets.push(o); o += a.dur; }); TOTAL = o;
  // precompute scene end times for ken burns
  TL.forEach(a => { const sc = a.events.filter(e => e.k === 'scene'); sc.forEach((s, i) => s.end = i + 1 < sc.length ? sc[i + 1].t : a.dur); });
  const sel = $('#chap'); TL.forEach((a, i) => { const op = document.createElement('option'); op.value = i; op.textContent = a.title.replace('　', '｜'); sel.appendChild(op); });
  // preload
  const urls = new Set();
  Object.keys(RIG).forEach(k => urls.add(`https://537sonic.cc/share/ruyi-bank-ai-ledger-20261020/assets/ch/${k}.webp`));
  [TL[+(Q.get('part')||1)-1]].forEach(a => a.events.forEach(e => { if (e.k === 'scene') urls.add(`https://537sonic.cc/share/ruyi-bank-ai-ledger-20261020/assets/bg/${e.bg}.webp`); }));
  urls.add('https://537sonic.cc/share/ruyi-bank-ai-ledger-20261020/assets/bg/title.webp'); urls.add('https://537sonic.cc/share/ruyi-bank-ai-ledger-20261020/assets/bg/ops_dusk.webp');
  let n = 0; const tot = urls.size;
  await Promise.all([...urls].map(u => new Promise(r => { const im = new Image(); im.onload = im.onerror = () => { n++; const l = $('#start .load'); if (l) l.textContent = `素材載入 ${n}/${tot}`; r(); }; im.src = u; imgCache[u] = im; })));
  buildTitle(); buildCredits();
}

// ---------- state from events ----------
function stateAt(A, t) {
  let lastSp = null;
  const S = { blackHold: false, recent: [], bg: null, sceneT: -99, sceneEnd: 0, cast: {}, ov: null, ovOff: null, step: null, card: null, special: null, line: null, lastLine: null, ovLines: [], nextScene: null };
  for (const e of A.events) {
    if (e.t > t) { if (e.k === 'scene' && S.nextScene === null) S.nextScene = e.t; continue; }
    switch (e.k) {
      case 'scene': lastSp = null; S.recent = []; S.bg = e.bg; S.sceneT = e.t; S.sceneEnd = e.end; S.cast = {}; if (S.ov) S.ovOff = { id: S.ov.id, t: e.t, instant: true }; S.ov = null; break;
      case 'cast': S.cast = {}; e.items.forEach((it, i) => S.cast[it.who] = { slot: it.slot, pose: it.pose, poseT: e.t, order: i }); break;
      case 'enter': S.cast[e.who] = { slot: e.slot, pose: e.pose, poseT: e.t, enterT: e.t, order: Object.keys(S.cast).length }; break;
      case 'exit': if (S.cast[e.who]) S.cast[e.who].exitT = e.t; break;
      case 'all': Object.entries(S.cast).forEach(([w, c]) => { if (c.exitT === undefined) { if (e.pose === 'nod') c.nodT = e.t; else { c.pose = e.pose; c.poseT = e.t; } } }); break;
      case 'line':
        if (e.pose && S.cast[e.spk]) { S.cast[e.spk].pose = e.pose; S.cast[e.spk].poseT = e.t; }
        S.lastLine = e; if (t < e.t + e.d) S.line = e;
        S.recent = S.recent.filter(x => x !== e.spk); S.recent.push(e.spk);
        if (S.ov) S.ovLines.push(e.t - S.ov.t);
        break;
      case 'ov': if (e.id === 'off') { if (S.ov) S.ovOff = { id: S.ov.id, t: e.t }; S.ov = null; } else { S.ov = { id: e.id, t: e.t }; S.ovLines = []; S.ovOff = null; } break;
      case 'step': S.step = { text: e.text, t: e.t }; break;
      case 'card': S.step = null; if (t < e.t + e.d) S.card = e; break;
      case 'title': case 'credits': lastSp = e; if (e.k === 'credits') S.step = null; if (t < e.t + e.d) S.special = e; break;
      case 'end': S.step = null; S.special = e; break;
    }
  }
  if (lastSp && (!S.special || S.special === lastSp) && t >= lastSp.t + lastSp.d - 1.5) S.blackHold = true;
  return S;
}

// ---------- characters ----------
const chEls = {};
function charEl(who) {
  if (chEls[who]) return chEls[who];
  const d = document.createElement('div'); d.className = 'ch';
  d.innerHTML = `<img alt=""><svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"><g class="blink"></g><g class="mouth"></g></svg>`;
  $('#chars').appendChild(d); chEls[who] = { el: d, img: d.querySelector('img'), svg: d.querySelector('svg'), pose: null };
  return chEls[who];
}
function setupPose(ce, who, pose) {
  const key = `${who}_${pose}`, r = RIG[key]; if (!r) return;
  ce.pose = pose; ce.r = r; ce.img.src = `https://537sonic.cc/share/ruyi-bank-ai-ledger-20261020/assets/ch/${key}.webp`;
  ce.svg.setAttribute('viewBox', `0 0 ${r.w} ${r.h}`);
  const m = r.mouth, sk = r.skin;
  const prx = m.w * 0.5 + 7, pry = m.h * 0.5 + 7;
  ce.svg.querySelector('.mouth').innerHTML = (MOUTHABLE.has(pose) && !m.hidden) ? `<mask id="mk-${who}" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${r.w}" height="${r.h}"><image href="https://537sonic.cc/share/ruyi-bank-ai-ledger-20261020/assets/ch/${key}.webp" x="0" y="0" width="${r.w}" height="${r.h}" preserveAspectRatio="none"/></mask><ellipse cx="${m.x}" cy="${m.y}" rx="${prx}" ry="${pry}" fill="${sk}" mask="url(#mk-${who})"/><g class="o" mask="url(#mk-${who})"><ellipse class="om" cx="${m.x}" cy="${m.y}" rx="${m.w * 0.4}" ry="10" fill="#4a1d1d" stroke="#1d1b19" stroke-width="${Math.max(3, m.w * 0.05)}"/><ellipse class="tg" cx="${m.x}" cy="${m.y + 6}" rx="${m.w * 0.22}" ry="6" fill="#e56b6f"/></g>` : '';
  ce.svg.querySelector('.blink').innerHTML = (r.eyes.length >= 1 && pose !== 'cross') ? r.eyes.map(e => `<ellipse cx="${e.x}" cy="${e.y}" rx="${e.w / 2 + 4}" ry="${e.h / 2 + 4}" fill="${sk}" stroke="#1d1b19" stroke-width="${Math.max(3, e.w * 0.05)}"/><path d="M${e.x - e.w * 0.42} ${e.y + e.h * 0.05}q${e.w * 0.42} ${e.h * 0.22} ${e.w * 0.84} 0" stroke="#1d1b19" stroke-width="${Math.max(4, e.w * 0.07)}" fill="none" stroke-linecap="round"/>`).join('') : '';
  ce.mouthG = ce.svg.querySelector('.mouth'); ce.om = ce.svg.querySelector('.om'); ce.tg = ce.svg.querySelector('.tg'); ce.blinkG = ce.svg.querySelector('.blink');
}
function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; }

function renderChars(S, t, A) {
  const present = Object.entries(S.cast);
  const n = present.filter(([w, c]) => c.exitT === undefined).length;
  const car = S.bg === 'car';
  // overlay layout mix (0 normal, 1 compressed left)
  let mixv = 0;
  if (S.ov) mixv = Math.min(1, (t - S.ov.t) / 0.5);
  else if (S.ovOff && !S.ovOff.instant) mixv = Math.max(0, 1 - (t - S.ovOff.t) / 0.5);
  const ease = x => x * x * (3 - 2 * x); mixv = ease(mixv);
  const seen = new Set();
  const line = S.line;
  present.sort((a, b) => SLOT[a[1].slot] - SLOT[b[1].slot]);
  let keep = null;
  const live = present.filter(([w, c]) => c.exitT === undefined).map(([w]) => w);
  if (live.length > 3) {
    const rec = S.recent.filter(w => live.includes(w)).slice(-3);
    for (const w of live) { if (rec.length >= 3) break; if (!rec.includes(w)) rec.push(w); }
    keep = new Set(rec);
  }
  const keptOrder = keep ? present.filter(([w]) => keep.has(w)).map(([w]) => w) : present.map(([w]) => w);
  present.forEach(([who, c], idx) => {
    seen.add(who);
    const ce = charEl(who);
    if (ce.pose !== c.pose || ce.who !== who) { ce.who = who; setupPose(ce, who, c.pose); }
    const r = ce.r; if (!r) return;
    let base = (n >= 6 ? 520 : 590) * (SCALE[who] || 1);
    let baseY = BASE_Y;
    if (car) { base = 1000; baseY = 1330; }
    let x = SLOT[c.slot] * W;
    const ki = keptOrder.indexOf(who), kn = keptOrder.length;
    const xc = ki >= 0 ? 150 + (kn === 1 ? 250 : ki * 500 / (kn - 1)) : x;
    x = x * (1 - mixv) + xc * mixv;
    ce.el.style.opacity = (keep && !keep.has(who)) ? 1 - mixv : 1;
    const sc = base / (r.foot - r.top) * (1 - (n >= 6 ? 0.02 : 0.12) * mixv);
    let y = 0, rot = 0, sx = 1, sy = 1;
    // enter / exit
    if (c.enterT !== undefined && t - c.enterT < 0.85) {
      const p = (t - c.enterT) / 0.85, from = SLOT[c.slot] > 0.5 ? W + 300 : -300;
      x = from + (x - from) * (1 - Math.pow(1 - p, 2)); y = -Math.abs(Math.sin(p * Math.PI * 4)) * 22;
    }
    if (c.exitT !== undefined) {
      const p = (t - c.exitT) / 0.7; if (p >= 1) { ce.el.style.display = 'none'; return; }
      const to = SLOT[c.slot] > 0.5 ? W + 300 : -300; x = x + (to - x) * p * p; y = -Math.abs(Math.sin(p * Math.PI * 4)) * 22;
    }
    ce.el.style.display = 'block';
    const ph = hash(who);
    // idle breathing
    sy *= 1 + 0.008 * Math.sin(t * 2.1 + ph);
    // pose pop
    const dp = t - c.poseT; if (dp >= 0 && dp < 0.18) { const k = Math.sin(dp / 0.18 * Math.PI); sx *= 1 + 0.05 * k; sy *= 1 - 0.035 * k; }
    // nod
    if (c.nodT !== undefined && t - c.nodT < 0.6) { const k = (t - c.nodT) / 0.6; y += Math.sin(k * Math.PI * 2) * 8; }
    // speaking
    let lvl = 0;
    if (line && line.spk === who) {
      const i = Math.floor((t - line.t) * 30); lvl = +(line.env[i] || 0);
      y -= lvl * 2.2; rot = Math.sin((t - line.t) * 3 + ph) * 0.8;
      if (!MOUTHABLE.has(c.pose)) { sy *= 1 + lvl * 0.012; }
    }
    const wpx = r.w * sc, hpx = r.h * sc;
    ce.el.style.width = wpx + 'px'; ce.el.style.height = hpx + 'px';
    ce.el.style.left = (x - r.cx * sc) + 'px'; ce.el.style.top = (baseY - r.foot * sc) + 'px';
    ce.el.style.transformOrigin = `${r.cx * sc}px ${r.foot * sc}px`;
    let flip = 1;
    if (c.pose === 'side') { const others = present.filter(([w2, c2]) => w2 !== who && c2.exitT === undefined); if (others.length) { const mx = others.reduce((t2, [, c2]) => t2 + SLOT[c2.slot], 0) / others.length; if (mx < SLOT[c.slot]) flip = -1; } }
    ce.el.style.transform = `translateY(${y}px) rotate(${rot}deg) scale(${sx * flip},${sy})`;
    ce.el.style.zIndex = 10 + idx;
    // mouth
    if (ce.om) {
      if (lvl > 0) {
        ce.mouthG.style.display = 'block';
        const m = r.mouth; const ry = [0, 0.1, 0.19, 0.28][lvl] * m.w + 4, rx = m.w * (0.3 + 0.05 * lvl);
        ce.om.setAttribute('ry', ry); ce.om.setAttribute('rx', rx);
        ce.tg.setAttribute('cy', m.y + ry * 0.5); ce.tg.setAttribute('ry', ry * 0.4); ce.tg.setAttribute('rx', rx * 0.55);
      } else ce.mouthG.style.display = 'none';
    }
    // blink
    if (ce.blinkG) { const bt = (t + ph * 0.37) % (3.2 + (ph % 17) / 10); ce.blinkG.style.display = bt < 0.13 ? 'block' : 'none'; }
  });
  Object.entries(chEls).forEach(([w, ce]) => { if (!seen.has(w)) ce.el.style.display = 'none'; });
}

// ---------- overlays ----------
let ovBuilt = null;
function renderOv(S, t) {
  const box = $('#ov');
  let cur = S.ov, off = S.ovOff, alpha = 0, p = 0, id = null;
  if (cur) { id = cur.id; p = t - cur.t; alpha = Math.min(1, p / 0.35); }
  else if (off && !off.instant && t - off.t < 0.35) { id = off.id; alpha = 1 - (t - off.t) / 0.35; p = 99; }
  if (!id || !OV[id]) { box.style.display = 'none'; ovBuilt = null; return; }
  if (ovBuilt !== id + (cur ? cur.t : '')) { box.innerHTML = OV[id](); ovBuilt = id + (cur ? cur.t : ''); }
  box.style.display = 'block'; box.style.opacity = alpha;
  box.style.transform = `translateY(${(1 - alpha) * 40}px) rotate(${-0.6 + (1 - alpha) * 2}deg)`;
  animate(box, p, S.ovLines);
}

// ---------- main render ----------
let lastBg = null;
function renderAct(ai, t) {
  const A = TL[ai]; const S = stateAt(A, t);
  // special layers
  const sp = S.special;
  ['title', 'credits', 'endcard'].forEach(id => $('#' + id).style.display = 'none');
  if (sp && sp.k === 'title') { $('#title').style.display = 'block'; renderTitle(t - sp.t, sp.d); }
  if (sp && sp.k === 'credits') { $('#credits').style.display = 'block'; renderCredits(t - sp.t, sp.d); }
  const ec = $('#endcard');
  if (sp && sp.k === 'end') { ec.style.display = 'flex'; ec.style.zIndex = 46; $('#endcard div').textContent = sp.text; ec.style.opacity = Math.min(1, (t - sp.t) / 0.6); }
  else if (S.blackHold) { ec.style.display = 'flex'; ec.style.zIndex = 44; $('#endcard div').textContent = ''; ec.style.opacity = 1; }
  // card
  const cd = $('#card');
  if (S.card) {
    const p = t - S.card.t; cd.style.display = 'flex';
    cd.style.background = CARD_BG[ai % CARD_BG.length];
    const [no, tt] = S.card.text.split('｜');
    cd.querySelector('.no').textContent = no; cd.querySelector('.tt').textContent = tt || '';
    const k = Math.min(1, p / 0.35), out = Math.max(0, (p - (S.card.d - 0.4)) / 0.4);
    cd.querySelector('.no').style.transform = `rotate(-3deg) scale(${1.6 - 0.6 * easeOutBack(k)})`;
    cd.querySelector('.tt').style.transform = `translateY(${(1 - easeOutBack(Math.min(1, Math.max(0, (p - 0.25) / 0.4)))) * 60}px)`;
    cd.querySelector('.tt').style.opacity = Math.min(1, Math.max(0, (p - 0.25) / 0.3));
    cd.style.opacity = 1 - out;
    cd.querySelector('.deco').style.transform = `rotate(${p * 6}deg) scale(1.6)`;
  } else cd.style.display = 'none';
  // background
  const bg = $('#bg');
  if (S.bg) {
    if (lastBg !== S.bg) { bg.style.backgroundImage = `url(https://537sonic.cc/share/ruyi-bank-ai-ledger-20261020/assets/bg/${S.bg}.webp)`; lastBg = S.bg; $('#signtext').style.display = 'none'; }
    const k = Math.min(1, (t - S.sceneT) / Math.max(4, S.sceneEnd - S.sceneT));
    bg.style.transform = `scale(${1.0 + 0.04 * k})`;
  }
  // wipe
  const wp = $('#wipe'); let wx = null;
  if (t - S.sceneT < 0.55 && t >= S.sceneT) { const p = (t - S.sceneT) / 0.55; wx = -5 + 175 * p * p; }
  if (S.nextScene !== null && S.nextScene - t < 0.3) { const p = 1 - (S.nextScene - t) / 0.3; wx = -170 + 165 * (1 - Math.pow(1 - p, 2)); }
  wp.style.display = wx === null ? 'none' : 'block'; if (wx !== null) wp.style.left = wx + '%';
  renderChars(S, t, A);
  renderOv(S, t);
  // camera punch-in on shock lines
  let z = 1, zx = 50;
  const L = S.line;
  if (L && (L.pose === 'shock') && S.cast[L.spk]) { const k = Math.min(1, (t - L.t) / 0.2); z = 1 + 0.07 * k; zx = SLOT[S.cast[L.spk].slot] * 100; }
  $('#world').style.transformOrigin = `${zx}% 55%`; $('#world').style.transform = `scale(${z})`;
  // subtitles
  const sb = $('#subs'), ln = S.line || (S.lastLine && t < S.lastLine.t + S.lastLine.d + 0.3 ? S.lastLine : null);
  if (ln && subsOn && !S.card && !(sp && sp.k !== 'end')) {
    sb.style.opacity = 1;
    if (sb.dataset.id !== ln.id) { sb.dataset.id = ln.id; sb.innerHTML = `<span class="who" style="background:${COLORS[ln.spk]}">${NAMES[ln.spk]}</span><span>${ln.text}</span>`; }
  } else sb.style.opacity = 0;
  // step badge
  const st = $('#step');
  if (S.step && !S.card) {
    const p = t - S.step.t; st.style.opacity = Math.min(1, p / 0.3);
    if (st.dataset.t != S.step.t) { st.dataset.t = S.step.t; const [a, b] = S.step.text.split('｜'); st.innerHTML = `<b>${a}</b>${b || ''}`; }
    const small = Math.min(1, Math.max(0, (p - 6) / 0.5));
    st.style.transform = `scale(${1 - 0.42 * small}) translateX(${(1 - Math.min(1, p / 0.3)) * -40}px)`;
  } else st.style.opacity = 0;
}

// ---------- title sequence ----------
const CAST_INTRO = [["QIAN", "錢立遠", "總經理，要一個數字"], ["ZHENG", "鄭立恆", "財務長，小數點算到第四位"], ["PAN", "潘浩大", "AI 轉型辦公室主任，使用次數破萬"], ["LIU", "劉董", "外部董事，開了一輩子店"], ["LIN", "林家欣", "作業服務處經理，本片主角"], ["CHUANG", "陳以創", "作業專員，做了七個工具"], ["YUE", "王月娥", "資深襄理，年資二十八年"], ["KEVIN", "黃凱文", "資訊處工程師，嚴格來說"], ["KAI", "張凱翔", "客服中心專員，會聽客人講完"], ["YAN", "嚴守正", "法遵部副理，先送法遵審"], ["WEN", "溫雅婷", "人資經理，拿著離職面談紀錄"], ["JASON", "Jason", "AI 廠商業務，理論上"], ["ZHU", "阿珠姨", "早餐店老闆娘，交了三次文件"], ["WU", "吳老師", "主持人，帶大家把效益算清楚"]];
let LYR = [];
function buildTitle() {
  const T = $('#title');
  T.innerHTML = `<div class="tbg" style="position:absolute;inset:-3%;background:url(https://537sonic.cc/share/ruyi-bank-ai-ledger-20261020/assets/bg/title.webp) center/cover"><div class="tsign" style="position:absolute;left:42.8%;top:6.8%;width:14.5%;height:11.3%;display:flex;align-items:center;justify-content:center;font-size:52px;font-weight:900;letter-spacing:.12em;color:#1e5bb8">如意銀行</div></div>
   <div class="tsun" style="position:absolute;left:50%;top:560px;width:420px;height:420px;margin-left:-210px;border-radius:50%;background:radial-gradient(#fff6c2,#ffd166 60%,rgba(255,209,102,0) 70%)"></div>
   <div class="tcast"></div>
   <div class="bigtitle"><div class="t1">如意銀行的 AI 效益評估</div><div class="t2">省下的時間，去了哪裡</div></div>
   <div class="tsmall" style="position:absolute;left:0;right:0;top:470px;text-align:center;font-size:30px;font-weight:900;color:#fff;-webkit-text-stroke:6px #1d1b19;paint-order:stroke fill">生產力觀點參考經濟學家阿西莫格魯（Daron Acemoglu）2026 年 10 月的訪談</div>
   <div class="tplace" style="position:absolute;left:70px;top:70px;font-size:44px;font-weight:900;color:#fff;-webkit-text-stroke:7px #1d1b19;paint-order:stroke fill">台北．如意商業銀行</div>
   <div class="lyric"></div>`;
  const tc = T.querySelector('.tcast');
  CAST_INTRO.forEach(([who, nm, role], i) => {
    const d = document.createElement('div'); d.className = 'tc'; d.style.position = 'absolute';
    d.innerHTML = `<img src="https://537sonic.cc/share/ruyi-bank-ai-ledger-20261020/assets/ch/${who}_neutral.webp" style="position:absolute;left:0;bottom:0;width:100%"><div class="nametag" style="left:50%;bottom:-10px">${nm}<small>${role}</small></div>`;
    tc.appendChild(d);
  });
  fetch('https://537sonic.cc/share/ruyi-bank-ai-ledger-20261020/assets/lyrics.json').then(r => r.json()).then(j => LYR = j).catch(() => {});
}
function renderTitle(p, d) {
  const T = $('#title');
  T.style.opacity = Math.min(1, p / 0.8) * (1 - Math.max(0, (p - (d - 1.5)) / 1.5));
  T.querySelector('.tbg').style.transform = `scale(${1.08 - 0.06 * Math.min(1, p / 30)}) translateY(${-10 + p * 0.3}px)`;
  T.querySelector('.tsun').style.transform = `translateY(${-Math.min(1, p / 12) * 380}px)`;
  T.querySelector('.tplace').style.opacity = p < 8 ? Math.min(1, p / 0.8) : Math.max(0, 1 - (p - 8) / 0.6);
  // cast parade 8.8s .. 34s
  const tcs = T.querySelectorAll('.tc'); const beat = 60 / 116; const N = CAST_INTRO.length, T0 = 6.5, DT = 2.0, TSLAM = 35.1;
  tcs.forEach((el, i) => {
    const [who] = CAST_INTRO[i]; const r = RIG[`${who}_neutral`];
    const t0 = T0 + i * DT; const k = Math.min(1, Math.max(0, (p - t0) / 0.45));
    const hgt = p < TSLAM ? 560 : 270; const sc = hgt / (r.foot - r.top);
    const w = r.w * sc, h = r.h * sc;
    let x, y;
    if (p < TSLAM) { // spotlight: current big, previous small row
      const cur = i === Math.min(N - 1, Math.floor((p - T0) / DT));
      if (cur) { x = 960; y = 1020; } else { x = 75 + i * 128; y = 1100; }
      el.style.display = p >= t0 ? 'block' : 'none';
      const s2 = cur ? 1 : 0.5;
      el.style.width = w * s2 + 'px'; el.style.height = h * s2 + 'px';
      el.style.left = (x - r.cx * sc * s2) + 'px'; el.style.top = (y - r.foot * sc * s2) + 'px';
      el.style.transform = `translateY(${(1 - easeOutBack(k)) * 300}px)`;
      el.querySelector('.nametag').style.display = cur ? 'block' : 'none';
    } else { // lineup, bounce on beat
      el.style.display = 'block';
      x = 85 + i * 135; y = 1060;
      el.style.width = w + 'px'; el.style.height = h + 'px';
      el.style.left = (x - r.cx * sc) + 'px'; el.style.top = (y - r.foot * sc) + 'px';
      const b = Math.abs(Math.sin((p - TSLAM) / beat * Math.PI + i * 0.5));
      el.style.transform = `translateY(${-b * 14}px)`;
      el.querySelector('.nametag').style.display = 'none';
    }
  });
  const bt = T.querySelector('.bigtitle'); const kt = Math.min(1, Math.max(0, (p - TSLAM) / 0.5));
  bt.style.opacity = kt; bt.querySelector('.t1').style.transform = `scale(${2 - easeOutBack(kt)})`;
  bt.style.top = '110px';
  T.querySelector('.tsmall').style.opacity = Math.min(1, Math.max(0, (p - 50) / 1));
  const ly = LYR.find(l => p >= l.s && p < l.e + 0.2 && l.s < 62);
  const le = T.querySelector('.lyric'); le.textContent = ly ? ly.text : ''; le.style.bottom = (p < TSLAM ? 810 : 40) + 'px';
}

// ---------- credits ----------
function buildCredits() {
  const C = $('#credits');
  const rows = [["課程企劃・監製", "元智大學終身教育部 吳相勲主任"], ["生產力觀點", "經濟學家阿西莫格魯（Daron Acemoglu）訪談"], ["劇本・分鏡・動畫程式", "Claude（Anthropic）"], ["角色設計・場景美術", "Gemini 圖像模型"], ["配音", "Gemini 語音模型（十四個聲線）"], ["主持人聲音", "吳相勲主任本人授權的 AI 複製聲音"], ["主題曲・配樂", "Lyria 音樂模型（詞：本片劇組）"], ["音效", "程式合成"]];
  const cast = [["錢立遠（總經理）", "Achird"], ["鄭立恆（財務長）", "Iapetus"], ["潘浩大（AI 轉型辦公室主任）", "Puck"], ["劉董（外部董事）", "Algenib"], ["林家欣（作業服務處經理）", "Erinome"], ["陳以創（作業專員）", "Fenrir"], ["王月娥（資深襄理）", "Sulafat"], ["黃凱文（資訊處工程師）", "Schedar"], ["張凱翔（客服中心專員）", "Enceladus"], ["嚴守正（法遵部副理）", "Algieba"], ["溫雅婷（人資經理）", "Gacrux"], ["Jason（AI 廠商業務）", "Rasalgethi"], ["阿珠姨（早餐店老闆娘，銀行客戶）", "Autonoe"], ["AI 客服", "Zephyr"], ["吳老師（主持人）", "吳相勲授權 AI 複製聲音"]];
  C.innerHTML = `<div style="position:absolute;inset:0;background:url(https://537sonic.cc/share/ruyi-bank-ai-ledger-20261020/assets/bg/ops_dusk.webp) center/cover;filter:brightness(.55)"></div>
  <div class="roll"><h2>如意銀行的 AI 效益評估</h2><div class="r" style="font-size:36px;font-weight:900">省下的時間，去了哪裡</div><div class="gap"></div>
  ${rows.map(r => `<div class="r"><b>${r[0]}</b>${r[1]}</div>`).join('')}<div class="gap"></div><h2 style="font-size:48px">聲線演出</h2>
  ${cast.map(r => `<div class="r"><b>${r[0]}</b>${r[1]}</div>`).join('')}<div class="gap"></div>
  <div class="quote">省下的時間，去了哪裡？</div><div class="quote" style="color:#f2b134">答得出來，就知道怎麼跟老闆溝通。</div><div class="gap"></div>
  <div class="r" style="font-size:26px;opacity:.85">本片人物、公司、工具與情節皆為虛構，數字皆為示意，如有雷同純屬巧合。</div></div>`;
}
function renderCredits(p, d) {
  const C = $('#credits'); C.style.opacity = Math.min(1, p / 1) * (1 - Math.max(0, (p - (d - 1.2)) / 1.2));
  const roll = C.querySelector('.roll'); const hgt = roll.scrollHeight || 2600;
  const travel = hgt + 540; const y = -Math.min(1, p / (d - 6)) * travel;
  roll.style.transform = `translateY(${y}px)`;
}

// ---------- playback ----------
function globalToLocal(g) { let i = 0; while (i + 1 < TL.length && g >= offsets[i + 1]) i++; return [i, g - offsets[i]]; }
const blobs = {};
function audioURL(u) {
  if (!blobs[u]) blobs[u] = fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(b)).catch(() => u);
  return blobs[u];
}
let pendingT = 0;
function setAct(i, t = 0, autoplay = true) {
  act = i; pendingT = t; if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
  const a = audio = new Audio(); a.preload = 'auto';
  a.addEventListener('ended', () => { if (act + 1 < TL.length) setAct(act + 1, 0, true); else { playing = false; window.dispatchEvent(new Event('lesson-ended')); } });
  a.addEventListener('loadedmetadata', () => { a.currentTime = t; if (autoplay) a.play(); }, { once: true });
  audioURL(TL[i].audio).then(u => { if (audio !== a) return; a.src = u; if (i + 1 < TL.length) audioURL(TL[i + 1].audio); });
  $('#chap').value = i;
}
function fmt(s) { s = Math.max(0, s); return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }
function loop() {
  if (audio) {
    const t = audio.readyState >= 1 && !audio.seeking ? audio.currentTime : pendingT; renderAct(act, t);
    const g = offsets[act] + t; $('#bar i').style.width = (g / TOTAL * 100) + '%'; $('#time').textContent = `${fmt(g)} / ${fmt(TOTAL)}`;
    $('#pp').textContent = audio.paused ? '▶ 播放' : '❚❚ 暫停';
  }
  requestAnimationFrame(loop);
}
window.__frame = g => { const [i, t] = globalToLocal(g); renderAct(i, t); };
window.__total = () => TOTAL;

function hookUI() {
  $('#pp').onclick = () => { if (!audio) return; if (audio.ended && act === TL.length - 1) { setAct(0, 0, true); return; } audio.paused ? audio.play() : audio.pause(); };
  $('#chap').onchange = e => setAct(+e.target.value, 0, true);
  $('#bar').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); const g = (e.clientX - r.left) / r.width * TOTAL; const [i, t] = globalToLocal(g); if (i !== act) setAct(i, t, !audio.paused); else { pendingT = t; audio.currentTime = t; } };
  $('#cc').onclick = () => { subsOn = !subsOn; $('#cc').textContent = subsOn ? '字幕：開' : '字幕：關'; };
  $('#fs').onclick = () => { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
  $('#hide').onclick = () => document.body.classList.add('hideui');
  addEventListener('keydown', e => {
    if (!audio) return;
    if (e.key === ' ') { e.preventDefault(); $('#pp').click(); }
    if (e.key === 'ArrowRight') audio.currentTime = Math.min(TL[act].dur - 0.1, audio.currentTime + 10);
    if (e.key === 'ArrowLeft') audio.currentTime = Math.max(0, audio.currentTime - 10);
    if (e.key === ']' && act + 1 < TL.length) setAct(act + 1);
    if (e.key === '[' && act > 0) setAct(act - 1);
    if (e.key.toLowerCase() === 'h') document.body.classList.toggle('hideui');
    if (e.key.toLowerCase() === 'c') $('#cc').click();
    if (e.key.toLowerCase() === 'f') $('#fs').click();
  });
}

fit();
load().catch(() => { const l = $('#start .load'); if (l) l.innerHTML = '無法讀取素材。請在資料夾內執行 <code>python -m http.server 8000</code>，再用瀏覽器開啟 http://localhost:8000/player.html（詳見離線播放說明）。'; throw new Error('load failed'); }).then(() => {
  const part=+(Q.get('part')||1)-1;
  follow537(t=>renderAct(part,t));
});
})();