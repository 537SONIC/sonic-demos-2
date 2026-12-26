/* 麥克雞塊 16:9 動畫引擎：render(t) 是時間的純函數，播放、截圖、輸出 MP4 都用它。 */
(() => {
const $ = s => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const REC = true;
const NOUI = Q.has('noui');
const TL = window.TL, SPEC = window.SPEC, LANES = window.LANES, IMG = window.IMG || {}, AV = window.AVATAR || 'avatar/';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const E = { out: x => 1 - Math.pow(1 - x, 3), io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, lin: x => x,
  back: x => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); } };
const P = (t, t0, d = .5, e = 'out') => E[e](clamp((t - t0) / d));
window.FX = { clamp, E, P };

/* ---------- 時間參照 ---------- */
const SEC = {}; TL.sections.forEach((s, k) => { s.k = k; SEC[s.id] = s; });
const lineOf = (sec, i) => { const s = SEC[sec]; return TL.lines[s.lines[i < 0 ? s.lines.length + i : i]]; };
const capsOf = L => TL.captions.filter(c => c.line === L.i);
const SCL = i => (TL.scale && TL.scale[i]) || 1;          // 其他語言版：句內秒數依句長比例縮放
function R(sec, r) {
  if (r == null) return SEC[sec].start;
  if (typeof r === 'number') return lineOf(sec, r).start;
  if (Array.isArray(r)) {
    const L = lineOf(sec, r[0]);
    if (TL.zhcap) { const f = TL.zhcap[L.i] || [0]; return L.start + f[Math.min(r[1], f.length - 1)] * (L.end - L.start) + (r[2] || 0) * SCL(L.i); }   // 英文、越南語版：依中文版字幕在句中的相對位置
    const cs = capsOf(L); return (cs[r[1]] || cs[cs.length - 1]).t + (r[2] || 0);
  }
  if (r.t != null) return r.t;
  if (r.e != null) return lineOf(sec, r.e).end + (r.d || 0);
  if (r.l != null) { const L = lineOf(sec, r.l); return L.start + (r.d || 0) * SCL(L.i); }
  if (r.c != null) return R(sec, r.c) + (r.d || 0);
  if (r.s != null) return SEC[r.s].start + (r.d || 0);
  if (r.se != null) return SEC[r.se].end + (r.d || 0);
  if (r.h != null) return SEC[sec].hold[0] + (r.d || 0);
  return SEC[sec].start;
}
window.R = R;

/* ---------- 小工具 ---------- */
function el(tag, cls, parent, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
function css(e, o) { for (const k in o) e.style[k] = typeof o[k] === 'number' && !/opacity|zIndex|flex/.test(k) ? o[k] + 'px' : o[k]; return e; }
const seg = (() => { try { return new Intl.Segmenter('zh-Hant', { granularity: 'word' }); } catch (e) { return null; } })();
const KEEP = window.KEEPWORDS || [];
function nobreak(text) {          // 詞不跨行：把每個詞包成 nowrap
  if (!seg) return text;
  let s = text, out = '', i = 0;
  const marks = [];
  KEEP.forEach(w => { let p = s.indexOf(w); while (p >= 0) { marks.push([p, p + w.length]); p = s.indexOf(w, p + 1); } });
  const words = [...seg.segment(s)].map(x => [x.index, x.index + x.segment.length]);
  const units = [];
  for (const [a, b] of words) {
    const m = marks.find(([x, y]) => a < y && b > x);
    if (m) { if (!units.length || units[units.length - 1][1] <= m[0]) units.push([Math.min(a, m[0]), Math.max(b, m[1])]); else units[units.length - 1][1] = Math.max(units[units.length - 1][1], b, m[1]); }
    else if (units.length && units[units.length - 1][1] > a) units[units.length - 1][1] = Math.max(units[units.length - 1][1], b);
    else units.push([a, b]);
  }
  for (const [a, b] of units) { const w = s.slice(a, b); out += /^[，。、：；！？「」『』（）\s]+$/.test(w) ? w : `<span class="nw">${w}</span>`; }
  return out;
}
window.nobreak = nobreak;
function txt(s) { return nobreak(s).replace(/\*\*(.+?)\*\*/g, '<mark>$1</mark>').replace(/\[\[(.+?)\]\]/g, '<span class="hl">$1</span>'); }
// 後處理：把 nobreak 的 span 放進 mark 裡面時保持結構（** 標記先處理）
function rich(s) {
  if (/<br\s*\/?>/.test(s)) return s.split(/<br\s*\/?>/).map(rich).join('<br>');
  const parts = s.split(/(\*\*.+?\*\*|\[\[.+?\]\])/g);
  return parts.map(p => p.startsWith('**') ? `<mark>${nobreak(p.slice(2, -2))}</mark>` : p.startsWith('[[') ? `<span class="hl">${nobreak(p.slice(2, -2))}</span>` : nobreak(p)).join('');
}
window.rich = rich;
function photo(parent, o) {
  const f = el('div', 'ph', parent); const meta = IMG[o.src] || {};
  css(f, { left: o.x, top: o.y, width: o.w, transform: `rotate(${o.r || 0}deg)` });
  const im = el('div', 'im', f); css(im, { height: o.h });
  const img = el('img', '', im); img.src = (window.IMGBASE || 'img/') + o.src + '.webp'; img.alt = meta.alt || o.cap || '';
  if (o.pos) img.style.objectPosition = o.pos;
  if (o.tape !== false) el('div', 'tape', f);
  if (o.cap) el('div', 'cap', f, rich(o.cap));
  el('div', 'cr', f, meta.credit || o.credit || '');
  return { f, img };
}
window.photo = photo;
/* 數字跳動 */
function fmt(n, dec = 0) { return n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
window.fmt = fmt;

function main() {
window.CLASSPAUSES = (window.CLASSPAUSE_REFS || []).map(([s, r]) => R(s, r));
/* ---------- 建立分鏡 ---------- */
const scenesEl = $('#scenes'); const BEATS = [];
const yearKeys = [];
SPEC.forEach(S => {
  const sec = S.sec; const st = SEC[sec];
  S.beats.forEach((b, k) => {
    const t0 = Math.max(st.start - (k === 0 ? 0.0 : 0), R(sec, b.at)) - (b.lead != null ? b.lead : 0.15);
    const nb = S.beats[k + 1];
    const t1 = nb ? R(sec, nb.at) - (nb.lead != null ? nb.lead : 0.15) : (b.until != null ? R(sec, b.until) : st.end - 0.2);
    const root = el('div', 'beat', scenesEl);
    const ctx = { sec, R: r => R(sec, r), t0, t1 };
    const fn = (window.BUILD[b.type] || window.BUILD.title)(root, b, ctx) || (() => {});
    BEATS.push({ root, fn, t0, t1, b, sec });
    if (b.year != null || b.win) yearKeys.push({ t: t0 + (b.yd || 0), year: b.year, win: b.win || null });
  });
});
yearKeys.sort((a, b) => a.t - b.t);
window.PIPHIDE = (window.PIPHIDE || []).concat(BEATS.filter(B => B.b.type === 'classroom' || B.b.type === 'refs').map(B => [B.t0 - 0.2, B.t1 + 0.3]));

/* ---------- 年份與視窗 ---------- */
const FOLLOW = 34, PHF = 0.72;
function winOf(k) { return k.win ? k.win : [k.year - FOLLOW * PHF, k.year + FOLLOW * (1 - PHF)]; }
function yearState(t) {
  let i = -1; for (let k = 0; k < yearKeys.length; k++) if (yearKeys[k].t <= t) i = k;
  if (i < 0) { const k = yearKeys[0]; return { year: k.year, win: winOf(k) }; }
  const cur = yearKeys[i], prev = yearKeys[i - 1] || cur;
  const p = P(t, cur.t, 1.4, 'io');
  const y0 = prev.year != null ? prev.year : cur.year, y1 = cur.year != null ? cur.year : y0;
  const w0 = winOf(Object.assign({}, prev, { year: y0 })), w1 = winOf(Object.assign({}, cur, { year: y1 }));
  return { year: y0 + (y1 - y0) * p, win: [w0[0] + (w1[0] - w0[0]) * p, w0[1] + (w1[1] - w0[1]) * p] };
}

/* ---------- 五條線 ---------- */
const lanesEl = $('#lanes'); const axisEl = el('div', '', lanesEl); axisEl.id = 'axis';
const TRACKW = 1920 - 206 - 24;
const LDEF = [
  { id: 'people', name: '人', en: 'PEOPLE', h: 56 }, { id: 'food', name: '食物', en: 'FOOD · 主角', h: 74 },
  { id: 'mgmt', name: '經營重點', en: 'MANAGEMENT', h: 56 }, { id: 'stock', name: '股價', en: 'MCD · 還原', h: 56 }, { id: 'stores', name: '家數', en: 'RESTAURANTS', h: 56 }];
let ly = 26; const LN = {};
LDEF.forEach(d => {
  const ln = el('div', 'lane ' + d.id, lanesEl); css(ln, { top: ly, height: d.h }); ly += d.h;
  el('div', 'lab', ln, `<div class="lw"><span>${d.name}</span><em>${d.en}</em></div>`);
  const trk = el('div', 'trk', ln); LN[d.id] = { ln, trk, items: [] };
  if (d.id === 'stock' || d.id === 'stores') {
    trk.innerHTML = `<svg class="ch" viewBox="0 0 ${TRACKW} ${d.h}" preserveAspectRatio="none"><path class="ar" fill="${d.id === 'stock' ? 'rgba(20,179,162,.28)' : 'rgba(255,210,63,.22)'}"/><path class="ln" fill="none" stroke="${d.id === 'stock' ? '#14b3a2' : '#ffd23f'}" stroke-width="3"/></svg>`;
    LN[d.id].val = el('div', 'val', ln);
  } else {
    (LANES[d.id] || []).forEach(it => {
      const e = el('div', 'it', trk);
      e.innerHTML = (it.icon && window.ICON[it.icon] ? window.ICON[it.icon](d.id === 'food' ? 40 : 26) : '<span class="d"></span>') + `<span class="t"><b>${it.y}</b>${it.t}</span>`;
      LN[d.id].items.push({ it, e, w: 0 });
    });
  }
});
const phEl = el('div', '', lanesEl); phEl.id = 'ph';
const ticks = []; for (let y = 1930; y <= 2040; y += 10) { const i = el('i', '', axisEl, String(y)); ticks.push([y, i]); }
function xOf(y, win) { return (y - win[0]) / (win[1] - win[0]) * TRACKW; }
function drawLanes(t) {
  const { year, win } = yearState(t);
  ticks.forEach(([y, i]) => { const x = xOf(y, win); i.style.left = x + 'px'; i.style.opacity = x < 10 || x > TRACKW - 10 ? 0 : 1; });
  phEl.style.left = (206 + xOf(year, win)) + 'px';
  ['people', 'food', 'mgmt'].forEach(id => {
    const L = LN[id]; const placed = [];
    const vis = L.items.filter(o => o.it.y <= year + 0.05).sort((a, b) => b.it.y - a.it.y);
    L.items.forEach(o => { if (o.it.y > year + 0.05) o.e.style.opacity = 0; });
    vis.forEach((o, rank) => {
      const x = xOf(o.it.y, win); if (!o.w) o.w = o.e.getBoundingClientRect().width / (window.SCALE || 1) || 160;
      const fade = clamp((year - o.it.y) / 0.6 + 0.2);
      const x0 = x - 6, x1 = x0 + o.w + 14;
      const clash = placed.some(([a, b]) => x0 < b && x1 > a);
      o.e.classList.toggle('dot', clash); o.e.classList.toggle('cur', rank === 0 && year - o.it.y < 6);
      if (!clash) placed.push([x0, x1]); else placed.push([x - 8, x + 8]);
      o.e.style.opacity = x < -40 ? 0 : fade; const tx = clash ? x - 6 : Math.min(x - 6, TRACKW - o.w - 6); o.e.style.transform = `translate(${tx}px,-50%)`;
    });
  });
  ['stock', 'stores'].forEach(id => {
    const L = LN[id], D = LANES[id], H = id === 'stock' ? 56 : 56;
    const pts = D.filter(p => p.y <= year);
    if (pts.length < 1) { L.trk.querySelector('.ln').setAttribute('d', ''); L.trk.querySelector('.ar').setAttribute('d', ''); L.val.innerHTML = id === 'stock' ? '<small>1965 年才上市</small>' : ''; return; }
    let last = pts[pts.length - 1]; const nx = D.find(p => p.y > year);
    let endv = last.v; if (nx) endv = last.v + (nx.v - last.v) * ((year - last.y) / (nx.y - last.y));
    const seen = pts.filter(p => p.y >= win[0] - 4).map(p => p.v).concat([endv]);
    const vmax = Math.max(...seen) * 1.15 || 1;
    const yy = v => H - 6 - (v / vmax) * (H - 14);
    let d = ''; pts.forEach((p, k) => { d += (k ? 'L' : 'M') + xOf(p.y, win).toFixed(1) + ' ' + yy(p.v).toFixed(1); });
    d += 'L' + xOf(year, win).toFixed(1) + ' ' + yy(endv).toFixed(1);
    L.trk.querySelector('.ln').setAttribute('d', d);
    L.trk.querySelector('.ar').setAttribute('d', d + `L${xOf(year, win).toFixed(1)} ${H}L${xOf(pts[0].y, win).toFixed(1)} ${H}Z`);
    L.val.innerHTML = id === 'stock' ? `$${fmt(endv, endv < 10 ? 2 : 0)}<small>${window.STOCKNOTE || '分割還原後股價'}</small>` : `${fmt(Math.round(endv))}<small>家（全球）</small>`;
  });
  return year;
}

/* ---------- 字幕、頭像、章節 ---------- */
const subsBox = el('div', 'box', $('#subs'));
const KW = window.SUBKW || [];
let lastCap = null;
function drawSubs(t) {
  const c = TL.captions.find(c => t >= c.t - 0.05 && t < c.e + 0.12);
  if (c === lastCap) return; lastCap = c;
  if (!c) { subsBox.innerHTML = ''; return; }
  let s = c.text; KW.forEach(k => { s = s.split(k).join(`**${k}**`); });
  subsBox.innerHTML = rich(s.replace(/\*\*\*\*/g, ''));
}
const pip = $('#pip'); const heads = ['closed', 'mid', 'open'].map(m => { const i = el('img', '', pip); i.src = AV + 'head_' + m + '.webp'; i.alt = ''; return i; });
function drawPip(t) {
  const hide = (window.PIPHIDE || []).some(([a, b]) => t >= a && t < b) || t > TL.duration - 6;
  pip.style.opacity = hide ? 0 : 1;
  const v = TL.env30[Math.floor(t * 30)] || 0;
  const m = v < 0.14 ? 0 : v < 0.5 ? 1 : 2; heads.forEach((h, k) => h.classList.toggle('on', k === m));
  pip.style.transform = `translateY(${Math.sin(t * 2.1) * 2}px) rotate(${Math.sin(t * 1.3) * 1.5}deg)`;
}
const hdr = $('#hdr'), chapEl = hdr.querySelector('.chap'), eraEl = hdr.querySelector('.era'), yrEl = hdr.querySelector('.yr');
const cc = $('#chapcard'), tc = $('#titlecard'), hold = $('#hold');
const CHAP = window.CHAPTERS || {};
function secAt(t) { let s = TL.sections[0]; TL.sections.forEach(x => { if (t >= x.start - 0.2) s = x; }); return s; }
function drawChrome(t, year) {
  const s = secAt(t); const ch = CHAP[s.id] || {};
  const label = `${ch.no ? '<b>' + ch.no + '</b>' : ''}${ch.short || s.name}`;
  if (chapEl._l !== label) { chapEl.innerHTML = label; chapEl._l = label; }
  eraEl.textContent = ch.era || '';
  const yv = ch.yr || (year != null ? String(Math.round(year)) : '');
  yrEl.innerHTML = `<small>${ch.yrlab || 'YEAR'}</small>${yv}`;
  $('#prog').style.width = (t / TL.duration * 100) + '%';
  const bgy = $('#bgyear'); const by = ch.yr ? '' : (year != null ? String(Math.round(year)) : ''); if (bgy._v !== by) { bgy.textContent = by; bgy._v = by; }
  // 章節轉場卡：段落開始前 1.25 秒蓋上，開始後 0.55 秒收起
  let o = 0, cur = null;
  TL.sections.forEach((x, k) => { if (k < 1 || !CHAP[x.id] || CHAP[x.id].nocard) return; const a = x.start - 1.3, b = x.start + 0.45;
    if (t >= a - .3 && t < b + .35) { cur = x; o = Math.min(P(t, a, .3), 1 - P(t, b, .32)); } });
  cc.style.opacity = o;
  if (cur && cc._id !== cur.id) { const c = CHAP[cur.id]; cc._id = cur.id; cc.innerHTML = `<div class="no">${c.no || ''}</div><div><div class="er">${c.era || ''}</div><div class="tt">${rich(c.title || cur.name)}</div></div>`; }
  if (cur) { const k = P(t, cur.start - 1.3, 1.6, 'lin'); cc.querySelector('.tt').style.transform = `translateX(${(1 - k) * 40}px)`; }
  // 片名卡
  const h = SEC.hook, nx = TL.sections[1]; const ta = lineOf('hook', -1).end + 0.25, tb = nx.start - 0.2;
  tc.style.opacity = Math.min(P(t, ta, .35), 1 - P(t, tb, .35));
  if (tc.style.opacity > 0) { const k = P(t, ta, 2.6, 'lin'); tc.querySelector('.a').style.transform = `scale(${0.96 + 0.04 * k})`; }
  // 暫停討論
  let ho = 0; TL.sections.forEach(x => { if (x.hold) { ho = Math.max(ho, Math.min(P(t, x.hold[0] - 0.1, .4), 1 - P(t, x.hold[1] - 0.3, .35))); if (t >= x.hold[0] - .2 && t < x.hold[1]) { const r = hold.querySelector('circle.p'); if (r) r.style.strokeDashoffset = 440 * P(t, x.hold[0], x.hold[1] - x.hold[0] - 0.3, 'lin'); const n = hold.querySelector('.n'); if (n) n.textContent = Math.max(0, Math.ceil(x.hold[1] - 0.3 - t)); } } });
  hold.style.opacity = ho;
}

/* ---------- 主繪製 ---------- */
let lastT = -1;
function render(t) {
  lastT = t;
  BEATS.forEach(B => {
    const on = t >= B.t0 - 0.05 && t < B.t1 + 0.4;
    if (!on) { if (B.root.style.opacity !== '0') B.root.style.opacity = 0; B.root.style.visibility = 'hidden'; return; }
    B.root.style.visibility = 'visible';
    const o = Math.min(P(t, B.t0, .42), 1 - P(t, B.t1 - 0.05, .4));
    B.root.style.opacity = o;
    try { B.fn(t, t - B.t0, B.t1 - B.t0); } catch (e) { console.error(e); }
  });
  const year = drawLanes(t);
  drawSubs(t); drawPip(t); drawChrome(t, year);
}
window.render = render;

/* ---------- 顆粒 ---------- */
(function grain() {
  const c = document.createElement('canvas'); c.width = c.height = 420; const g = c.getContext('2d'); const im = g.createImageData(420, 420);
  let s = 12345; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < im.data.length; i += 4) { const v = 200 + rnd() * 55; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 40; }
  g.putImageData(im, 0, 0); $('#grain').style.backgroundImage = `url(${c.toDataURL()})`;
})();

/* ---------- 播放器 ---------- */
function fit() { const s = Math.min(innerWidth / 1920, innerHeight / 1080); window.SCALE = s; $('#stage').style.transform = `scale(${s})`; }
addEventListener('resize', fit); fit();
if (REC) document.body.classList.add('rec'); if (NOUI) document.body.classList.add('noui');
follow537(render); } document.addEventListener("DOMContentLoaded",main);})();