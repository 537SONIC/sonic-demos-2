/* 影片引擎（16:9，無底部時間線）：render(t) 是時間的純函數，播放、截圖、輸出 MP4 都用它。
   一個頁面載入整個系列（window.EPDATA），每段可以單獨播放；播放清單接續播放時，同一個 <audio> 換音軌、換分鏡。 */
(() => {
const $ = s => document.querySelector(s);
const Q = new URLSearchParams(window.slotSearch||location.search);
const REC = true;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const E = { out: x => 1 - Math.pow(1 - x, 3), io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, lin: x => x,
  back: x => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); } };
const P = (t, t0, d = .5, e = 'out') => E[e](clamp((t - t0) / d));
window.FX = { clamp, E, P };
const ABS = p => new URL(p, document.baseURI).href;          // 換段落時網址會改變，素材一律先轉成絕對網址
const AV = ABS(window.AVATAR || '../sonic-avatar/');
window.IMGBASE = ABS(window.IMGBASE || 'film/img/');
const AUDIO_BASES = (window.AUDIO_BASES || ['audio/']).map(b => /^https?:/.test(b) ? b : ABS(b));
const ROOT = ABS(window.ROOT || './');
const LIST = window.PLAYLIST, EPDATA = window.EPDATA, SERIES = window.SERIES || {};

/* ---------- 時間參照 ---------- */
let TL = null, SEC = {}, SPEC = null, CUR = null;
const lineOf = (sec, i) => { const s = SEC[sec]; return TL.lines[s.lines[i < 0 ? s.lines.length + i : i]]; };
const capsOf = L => TL.captions.filter(c => c.line === L.i);
function R(sec, r) {
  if (r == null) return SEC[sec].start;
  if (typeof r === 'number') return lineOf(sec, r).start;
  if (Array.isArray(r)) { const L = lineOf(sec, r[0]); const cs = capsOf(L); return (cs[r[1]] || cs[cs.length - 1]).t + (r[2] || 0); }
  if (r.k != null) {                                  // {l: 句號, k: '關鍵字'}：關鍵字在這句旁白裡開始念的時間（依字幕段落內插）
    const L = lineOf(sec, r.l != null ? r.l : 0), cs = capsOf(L), strip = x => x.replace(/[\s，。、：；！？「」『』（）〈〉《》,.!?:;"'…—\-]/g, '');
    const pos = strip(L.text).indexOf(strip(r.k)); if (pos < 0) { console.warn('找不到關鍵字', sec, r.l, r.k); return L.start + (r.d || 0); }
    let acc = 0; for (const c of cs) { const n = strip(c.text).length; if (pos < acc + n) return c.t + (pos - acc) / Math.max(1, n) * (c.e - c.t) + (r.d || 0); acc += n; }
    return L.start + (r.d || 0);
  }
  if (r.t != null) return r.t;
  if (r.e != null) return lineOf(sec, r.e).end + (r.d || 0);
  if (r.l != null) return lineOf(sec, r.l).start + (r.d || 0);
  if (r.s != null) return SEC[r.s].start + (r.d || 0);
  if (r.se != null) return SEC[r.se].end + (r.d || 0);
  return SEC[sec].start;
}
window.R = R;

/* ---------- 小工具 ---------- */
function el(tag, cls, parent, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
const seg = (() => { try { return new Intl.Segmenter('zh-Hant', { granularity: 'word' }); } catch (e) { return null; } })();
function nobreak(s) {
  if (!seg) return s;
  const KEEP = window.KEEPWORDS || []; const marks = [];
  KEEP.forEach(w => { let p = s.indexOf(w); while (p >= 0) { marks.push([p, p + w.length]); p = s.indexOf(w, p + 1); } });
  const units = [];
  for (const x of seg.segment(s)) { const a = x.index, b = a + x.segment.length; const m = marks.find(([u, v]) => a < v && b > u);
    if (m) { if (!units.length || units[units.length - 1][1] <= m[0]) units.push([Math.min(a, m[0]), Math.max(b, m[1])]); else units[units.length - 1][1] = Math.max(units[units.length - 1][1], b, m[1]); }
    else if (units.length && units[units.length - 1][1] > a) units[units.length - 1][1] = Math.max(units[units.length - 1][1], b);
    else units.push([a, b]); }
  return units.map(([a, b]) => { const w = s.slice(a, b); return /^[，。、：；！？「」『』（）\s]+$/.test(w) ? w : `<span class="nw">${w}</span>`; }).join('');
}
function rich(s) {
  if (s == null) return '';
  if (/<br\s*\/?>/.test(s)) return s.split(/<br\s*\/?>/).map(rich).join('<br>');
  return s.split(/(\*\*.+?\*\*|\[\[.+?\]\])/g).map(p => p.startsWith('**') ? `<mark>${nobreak(p.slice(2, -2))}</mark>` : p.startsWith('[[') ? `<span class="hl">${nobreak(p.slice(2, -2))}</span>` : nobreak(p)).join('');
}
window.rich = rich; window.nobreak = nobreak;
window.fmt = (n, dec = 0) => n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const fmtT = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
const idxOf = id => LIST.findIndex(x => x.id === id);
const clauses = s => s.split(/(?<=[，、｜：])/).map(x => x.length > 13 ? rich(x) : `<span class="nw">${x}</span>`).join('');   // 片名優先在標點後換行

/* ---------- 舞台元素 ---------- */
const stage = $('#stage');
const hdr = el('div', '', stage); hdr.id = 'hdr'; hdr.innerHTML = '<div class="ep"></div><div class="sec"></div><div class="ser"></div>';
const scenesEl = el('div', '', stage); scenesEl.id = 'scenes';
const subs = el('div', '', stage); subs.id = 'subs'; const subsBox = el('div', 'box', subs);
const pip = el('div', '', stage); pip.id = 'pip';
const heads = ['closed', 'mid', 'open'].map(m => { const i = el('img', '', pip); i.src = AV + 'head_' + m + '.webp'; i.alt = ''; return i; });
const tc = el('div', '', stage); tc.id = 'titlecard';
const ec = el('div', '', stage); ec.id = 'endcard';
hdr.querySelector('.ser').textContent = SERIES.short || SERIES.title || '';
let BEATS = [], PIPHIDE = [], lastCap = null;

function buildEpisode(id) {
  CUR = id; const D = EPDATA[id]; TL = window.TL = D.tl; SPEC = D.spec; SEC = {};
  TL.sections.forEach((s, k) => { s.k = k; SEC[s.id] = s; });
  scenesEl.innerHTML = ''; BEATS = []; lastCap = null; subsBox.innerHTML = '';
  window.KEEPWORDS = (SERIES.keep || []).concat(D.keep || []);
  SPEC.forEach(S => {
    const sec = S.sec, st = SEC[sec];
    S.beats.forEach((b, k) => {
      const t0 = Math.max(k === 0 ? st.start - 0.35 : -1, R(sec, b.at)) - (b.lead != null ? b.lead : 0.15);
      const nb = S.beats[k + 1];
      const t1 = nb ? R(sec, nb.at) - (nb.lead != null ? nb.lead : 0.15) : (b.until != null ? R(sec, b.until) : st.end - 0.25);
      const root = el('div', 'beat', scenesEl);
      const ctx = { sec, R: r => R(sec, r), t0, t1 };
      const fn = (window.BUILD[b.type] || window.BUILD.title)(root, b, ctx) || (() => {});
      BEATS.push({ root, fn, t0, t1, b, sec });
    });
  });
  fitAll();
  PIPHIDE = BEATS.filter(B => B.b.type === 'talk' || B.b.nopip).map(B => [B.t0 - 0.2, B.t1 + 0.3]);
  const M = LIST[idxOf(id)], nx = LIST[idxOf(id) + 1];
  hdr.querySelector('.ep').innerHTML = `<b>${M.no}</b>${M.tag}`;
  tc.innerHTML = `<div class="ser">${SERIES.title || ''}</div><div class="no">${M.no}<span style="font-size:60px;-webkit-text-stroke:2px var(--ink)"> / ${String(LIST.length).padStart(2, '0')}</span></div><div class="tg">${M.tag}</div><div class="a">${clauses(M.title)}</div><div class="by">${SERIES.by || ''}</div>`;
  ec.innerHTML = nx
    ? `<div class="k">NEXT・下一段</div><div class="a"><b>${nx.no}</b>${clauses(nx.tag + '｜' + nx.short)}</div><div class="r">${SERIES.refs || ''}</div><div class="g">${SERIES.gen || ''}</div>`
    : `<div class="k">THE END・全系列完</div><div class="a">${clauses(SERIES.title || '')}</div><div class="r">${SERIES.refs || ''}</div><div class="g">${SERIES.gen || ''}</div>`;
}

/* ---------- 版面自動放大置中：量出每個畫面實際有字、有框的範圍，放大到場景區（最多 1.28 倍）並置中 ---------- */
function fitBeat(B) {
  const root = B.root, b = B.b; root.style.transform = '';
  if (b.nofit || root.dataset.nofit) return;
  const R0 = root.getBoundingClientRect(), sc = window.SCALE || 1; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const add = r => { if (!r.width || !r.height) return; x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); };
  const walk = n => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { if (c.textContent.trim()) { const rg = document.createRange(); rg.selectNodeContents(c); add(rg.getBoundingClientRect()); } continue; }
      if (c.nodeType !== 1) continue;
      if (c instanceof SVGElement || c.tagName === 'IMG') { add(c.getBoundingClientRect()); continue; }
      const cs = getComputedStyle(c);
      if (parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0 || (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent')) add(c.getBoundingClientRect());
      walk(c);
    }
  };
  walk(root); if (x1 <= x0) return;
  const W = (x1 - x0) / sc, H = (y1 - y0) / sc, L = (x0 - R0.left) / sc, T = (y0 - R0.top) / sc;
  const k = Math.max(1, Math.min(b.fit || 1.28, 1700 / W, 780 / H));
  const tx = 960 - (L + W / 2) * k, ty = (b.cy || 432) - (T + H / 2) * k;
  root.style.transformOrigin = '0 0'; root.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${k.toFixed(3)})`;
}
function fitAll() { BEATS.forEach(fitBeat); }
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fitAll(); if (window.render && TL) render(window.__t || 0); });

/* ---------- 繪製 ---------- */
function secAt(t) { let s = TL.sections[0]; TL.sections.forEach(x => { if (t >= x.start - 0.3) s = x; }); return s; }
function render(t) {
  window.__t = t;
  BEATS.forEach(B => {
    const on = t >= B.t0 - 0.05 && t < B.t1 + 0.4;
    if (!on) { if (B.root.style.visibility !== 'hidden') { B.root.style.opacity = 0; B.root.style.visibility = 'hidden'; } return; }
    B.root.style.visibility = 'visible';
    B.root.style.opacity = Math.min(P(t, B.t0, .42), 1 - P(t, B.t1 - 0.05, .4));
    try { B.fn(t, t - B.t0, B.t1 - B.t0); } catch (e) { console.error(e); }
  });
  // 字幕
  const c = TL.captions.find(c => t >= c.t - 0.05 && t < c.e + 0.12);
  if (c !== lastCap) { lastCap = c; subsBox.innerHTML = c ? rich(c.text) : ''; }
  // 頭像
  const L0 = TL.sections[0].start, LE = TL.lines[TL.lines.length - 1].end;
  const hide = PIPHIDE.some(([a, b]) => t >= a && t < b) || t < L0 - 0.3 || t > LE + 0.5;
  pip.style.opacity = hide ? 0 : 1;
  const v = TL.env30[Math.floor(t * 30)] || 0; const m = v < 0.14 ? 0 : v < 0.5 ? 1 : 2; heads.forEach((h, k) => h.classList.toggle('on', k === m));
  pip.style.transform = `translateY(${Math.sin(t * 2.1) * 2}px) rotate(${Math.sin(t * 1.3) * 1.5}deg)`;
  // 頁首段落名稱
  const s = secAt(t); const se = hdr.querySelector('.sec');
  if (se._v !== s.id) { se._v = s.id; se._t = t; se.textContent = s.name; }
  const k = P(t, s.start - 0.3, .5); se.style.opacity = k; se.style.transform = `translateX(${(1 - k) * 24}px)`;
  // 片名畫面：旁白開始前；片尾畫面：最後一句結束後
  tc.style.opacity = 1 - P(t, L0 - 0.55, .4);
  if (+tc.style.opacity > 0) { const a = tc.querySelector('.a'); if (a) a.style.transform = `translateY(${(1 - P(t, 0.05, .7)) * 30}px)`; }
  ec.style.opacity = P(t, LE + 0.45, .45);
  if (+ec.style.opacity > 0) { const a = ec.querySelector('.a'); if (a) a.style.transform = `translateX(${(1 - P(t, LE + 0.45, .8)) * 40}px)`; }
}
window.render = render;
window.__BT = () => BEATS.map(B => [B.t0, B.t1]);

/* ---------- 錄影模式（輸出 MP4）：只有舞台 ---------- */
function fit() {
  const box = REC ? { w: innerWidth, h: innerHeight } : { w: $('#player').clientWidth, h: $('#player').clientHeight };
  const s = Math.min(box.w / 1920, box.h / 1080); window.SCALE = s;
  stage.style.transform = `translate(${(box.w - 1920 * s) / 2}px,${(box.h - 1080 * s) / 2}px) scale(${s})`;
}
addEventListener('resize', fit);
if (REC) document.body.classList.add('rec');
fit();
const HASH = window.ROUTE === 'hash', hashId = () => { const h = location.hash.slice(1); return EPDATA[h] ? h : null; };
const first = (Q.get('ep') && EPDATA[Q.get('ep')]) ? Q.get('ep') : (HASH && hashId()) || (window.START || LIST[0].id);
buildEpisode(first);
const t0 = Q.has('t') ? parseFloat(Q.get('t')) : 0;
render(t0);
window.loadEpisode = id => { buildEpisode(id); render(0); };
if (REC) return;

/* ---------- 播放器 ---------- */
})();