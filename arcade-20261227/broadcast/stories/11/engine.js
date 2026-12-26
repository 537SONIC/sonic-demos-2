/* 演算法自畫像 16:9 動畫引擎：render(t) 是時間的純函數，播放、拖曳、截圖、輸出 MP4 都用它。 */
(() => {
const $ = s => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const LANG = window.LANG = (Q.get('lang') === 'en') ? 'en' : 'zh';
document.documentElement.lang = LANG === 'en' ? 'en' : 'zh-Hant-TW';
const REC = true;
const NOUI = Q.has('noui');
const TL = window.TL, IMGBASE = window.IMGBASE || 'img/', AV = window.AVATAR || 'avatar/';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const E = { out: x => 1 - Math.pow(1 - x, 3), io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, lin: x => x, in: x => x * x * x,
  back: x => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); } };
const P = (t, t0, d = .5, e = 'out') => E[e](clamp((t - t0) / d));
const T = o => o == null ? '' : (typeof o === 'string' ? o : (o[LANG] != null ? o[LANG] : o.zh));
window.FX = { clamp, E, P, T };

/* ---------- 時間參照 ---------- */
const SEC = {}; TL.sections.forEach((s, k) => { s.k = k; SEC[s.id] = s; });
const HOLD = {}; (TL.holds || []).forEach(h => HOLD[h.id] = h);
const lineOf = (sec, i) => { const s = SEC[sec]; if (!s) throw new Error('no sec ' + sec); return TL.lines[s.lines[i < 0 ? s.lines.length + i : Math.min(i, s.lines.length - 1)]]; };
function R(sec, r) {
  if (r == null) return SEC[sec].start;
  if (typeof r === 'number') return lineOf(sec, r).start;
  if (r.t != null) return r.t;
  if (r.l != null) { const L = lineOf(r.sec || sec, r.l); return L.start + (r.f || 0) * (L.end - L.start) + (r.d || 0); }
  if (r.e != null) { const L = lineOf(r.sec || sec, r.e); return L.end + (r.d || 0); }
  if (r.h != null) return HOLD[r.h].t0 + (r.d || 0);
  if (r.s != null) return SEC[r.s].start + (r.d || 0);
  if (r.se != null) return SEC[r.se].end + (r.d || 0);
  return SEC[sec].start;
}
window.R = R;

/* ---------- 文字工具：詞不跨行 ---------- */
const seg = (() => { try { return new Intl.Segmenter('zh-Hant', { granularity: 'word' }); } catch (e) { return null; } })();
const KEEP = window.KEEPWORDS || [];
function nobreak(s) {
  if (!s) return '';
  if (LANG === 'en' || !seg) return s.replace(/(\S+)( [—–] )/g, '$1$2');
  const marks = [];
  KEEP.forEach(w => { let p = s.indexOf(w); while (p >= 0) { marks.push([p, p + w.length]); p = s.indexOf(w, p + 1); } });
  const units = [];
  for (const x of seg.segment(s)) {
    let a = x.index, b = a + x.segment.length;
    const m = marks.find(([p, q]) => a < q && b > p); if (m) { a = Math.min(a, m[0]); b = Math.max(b, m[1]); }
    if (units.length && units[units.length - 1][1] > a) units[units.length - 1][1] = Math.max(units[units.length - 1][1], b); else units.push([a, b]);
  }
  let out = '';
  for (const [a, b] of units) { const w = s.slice(a, b); out += /^[，。、：；！？「」『』（）〈〉《》\s]+$/.test(w) || w.length < 2 ? w : `<span class="nw">${w}</span>`; }
  return out;
}
function rich(o) {
  const s = T(o);
  if (/<br\s*\/?>/.test(s)) return s.split(/<br\s*\/?>/).map(rich).join('<br>');
  return s.split(/(\*\*.+?\*\*|\[\[.+?\]\]|<[^>]+>)/g).map(p => p.startsWith('**') ? `<mark>${nobreak(p.slice(2, -2))}</mark>` : p.startsWith('[[') ? `<span class="hl">${nobreak(p.slice(2, -2))}</span>` : p.startsWith('<') ? p : nobreak(p)).join('');
}
window.nobreak = nobreak; window.rich = rich;
function el(tag, cls, parent, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
function css(e, o) { for (const k in o) e.style[k] = typeof o[k] === 'number' && !/opacity|zIndex|flex|fontWeight|lineHeight/.test(k) ? o[k] + 'px' : o[k]; return e; }
window.el = el; window.css = css;
window.imgURL = k => IMGBASE + ({'12B':'13B','13A':'14A'}[k] || k) + '.webp';

function main() {
/* ---------- 建立分鏡 ---------- */
const scenesEl = $('#scenes'), fullEl = $('#full'); const BEATS = []; const FLASH = [];
(window.SPEC || []).forEach(S => {
  const sec = S.sec, st = SEC[sec]; if (!st) return;
  S.beats.forEach((b, k) => {
    const lead = b.lead != null ? b.lead : 0.12;
    const t0 = k === 0 ? Math.min(R(sec, b.at), st.start) - 0.05 : R(sec, b.at) - lead;
    const nb = S.beats[k + 1];
    const t1 = b.until != null ? R(sec, b.until) : nb ? R(sec, nb.at) - (nb.lead != null ? nb.lead : 0.12) : st.end + 0.4;
    const root = el('div', 'beat', b.full ? fullEl : scenesEl);
    const ctx = { sec, R: r => R(sec, r), t0, t1, b };
    let fn = () => {};
    try { fn = (window.BUILD[b.type] || window.BUILD.title)(root, b, ctx) || (() => {}); } catch (e) { console.error('build', sec, k, b.type, e); }
    const tr = b.tr || 'rise';
    BEATS.push({ root, fn, t0, t1, b, sec, tr });
    if (tr === 'flash' || tr === 'cut+') FLASH.push(t0);
  });
});
window.PIPHIDE = (window.PIPHIDE || []);

/* ---------- 轉場 ---------- */
const fxbars = $('#fxbars');
const BL = []; for (let i = 0; i < 8; i++) { const b = el('i', '', fxbars); b.style.left = (i * 12.5) + '%'; b.style.width = '12.6%'; BL.push(b); }
const SL = []; ['--yel', '--ink', '--coral'].forEach((c, i) => { const s = el('i', '', fxbars); s.style.background = `var(${c})`; s.style.width = ['58%', '34%', '22%'][i]; s.style.top = '-25%'; s.style.bottom = '-25%'; SL.push(s); });
function enter(B, t) {
  const lt = t - B.t0, r = B.root.style;
  let tf = '', op = 1, clip = '', fl = '';
  const tr = B.tr;
  if (tr === 'rise') { const p = P(t, B.t0, .45); op = p; tf = `translateY(${(1 - p) * 34}px)`; }
  else if (tr === 'fade') { op = P(t, B.t0, .6, 'io'); }
  else if (tr === 'flash' || tr === 'cut+') { const p = P(t, B.t0, .5); tf = `scale(${1.07 - .07 * p})`; }
  else if (tr === 'whip') { const p = P(t, B.t0, .46, 'io'); tf = `translateX(${(1 - p) * 100}%) skewX(${(1 - p) * -12}deg)`; fl = p < 1 ? `blur(${(1 - p) * 24}px)` : ''; }
  else if (tr === 'push') { const p = P(t, B.t0, .5, 'io'); tf = `translateY(${(1 - p) * 100}%)`; }
  else if (tr === 'zoom') { const p = P(t, B.t0, .6); tf = `scale(${.72 + .28 * p})`; op = p; }
  else if (tr === 'iris') { const p = P(t, B.t0, .8, 'io'); clip = p < 1 ? `circle(${p * 1400}px at 50% 50%)` : ''; }
  else if (tr === 'blur') { const p = P(t, B.t0, .9, 'io'); op = p; fl = p < 1 ? `blur(${(1 - p) * 30}px)` : ''; tf = `scale(${1.08 - .08 * p})`; }
  else if (tr === 'glitch') {
    if (lt < .5) { const k = Math.floor(lt / .045); const cs = ['inset(0 0 100% 0)', 'inset(35% 0 40% 0)', 'inset(8% 0 72% 0)', 'inset(62% 0 4% 0)', 'inset(0 0 55% 0)', 'inset(44% 0 0 0)', 'inset(0)', 'inset(0)', 'inset(0)', 'inset(0)', 'inset(0)', 'inset(0)'];
      const dx = [-70, 46, -34, 22, -14, 10, -5, 3, 0, 0, 0, 0]; clip = cs[Math.min(k, cs.length - 1)]; tf = `translateX(${dx[Math.min(k, dx.length - 1)]}px)`; fl = k === 6 ? 'hue-rotate(110deg) saturate(3)' : ''; }
  }
  else if (tr === 'blinds' || tr === 'slash') { op = lt < .36 ? 0 : 1; }
  r.opacity = op; r.transform = tf; r.clipPath = clip; r.filter = fl;
}
function drawFX(t) {
  // 白閃
  let f = 0; for (const t0 of FLASH) { const d = t - t0; if (d >= -0.02 && d < .2) f = Math.max(f, 1 - d / .2); }
  $('#flash').style.opacity = f * .92;
  // 百葉窗、斜切
  let bl = null, sl = null;
  for (const B of BEATS) { const d = t - B.t0; if (d > -.05 && d < .85) { if (B.tr === 'blinds') bl = d; if (B.tr === 'slash') sl = d; } }
  BL.forEach((b, i) => { if (bl == null) { b.style.display = 'none'; return; } b.style.display = 'block'; const p = clamp((bl - i * .025) / .8);
    const s = p < .45 ? p / .45 : p < .55 ? 1 : 1 - (p - .55) / .45; b.style.background = 'var(--ink)'; b.style.transformOrigin = p < .5 ? 'top' : 'bottom'; b.style.transform = `scaleY(${s})`; });
  SL.forEach((s, i) => { if (sl == null) { s.style.display = 'none'; return; } s.style.display = 'block'; const p = E.io(clamp((sl - i * .07) / .72)); s.style.left = '0'; s.style.transform = `translateX(${-160 + 490 * p}%) skewX(-18deg)`; });
}

/* ---------- 概念軌道 ---------- */
const lanesEl = $('#lanes'); const axisEl = el('div', '', lanesEl); axisEl.id = 'axis';
const TRACKW = 1920 - 206 - 24, WIN = window.LANEWIN || 360, PHF = .72;
const LD = window.LANEDEF;
let ly = 30; const LN = {};
LD.forEach(d => {
  const ln = el('div', 'lane ' + d.id, lanesEl); css(ln, { top: ly, height: d.h }); ly += d.h;
  el('div', 'lab', ln, `<div>${T(d.name)}<em>${T(d.en)}</em></div>`);
  const trk = el('div', 'trk', ln); LN[d.id] = { ln, trk, items: [] };
});
const L2T = (r) => R(r[0], typeof r[1] === 'object' ? r[1] : { l: r[1], f: r[2] || 0 });
['human', 'ai', 'concept'].forEach(id => {
  (window.LANES[id] || []).forEach(it => {
    const e = el('div', 'it', LN[id].trk, `<span class="d"></span><span class="t">${nobreak(T(it.t))}</span>`);
    LN[id].items.push({ T: L2T(it.at), e, w: 0, it });
  });
});
LN.room.items = (window.LANES.room || []).map(it => { const e = el('div', 'th', LN.room.trk); e.style.backgroundImage = `url(${window.imgURL(it.img)})`; return { T: L2T(it.at), e }; });
const CV = window.LANES.curves || {}; const cvKeys = Object.keys(CV);
const curveTrk = LN.curve.trk; const CH = LD.find(d => d.id === 'curve').h;
curveTrk.innerHTML = `<svg class="ch" viewBox="0 0 ${TRACKW} ${CH}" preserveAspectRatio="none">${cvKeys.map(k => `<path class="a-${k}" fill="${CV[k].fill}"/><path class="l-${k}" fill="none" stroke="${CV[k].color}" stroke-width="3"/>`).join('')}</svg>`;
el('div', 'lg', LN.curve.ln, cvKeys.map(k => `<div><b style="background:${CV[k].color}"></b>${T(CV[k].name)}</div>`).join(''));
const CVP = {}; cvKeys.forEach(k => CVP[k] = CV[k].pts.map(p => [L2T(p), p[p.length - 1]]).sort((a, b) => a[0] - b[0]));
const ZONES = (window.FACETS || []).map(f => { const z = el('div', 'zone', axisEl, `${f.no}　${T(f.name)}`); z.style.background = f.color; return { a: SEC[f.from].start - 1, b: f.to === 'END' ? TL.duration : SEC[f.to].start - 1, z }; });
const phEl = el('div', '', lanesEl); phEl.id = 'ph';
const xOf = (T0, w0) => (T0 - w0) / WIN * TRACKW;
function drawLanes(t) {
  const w0 = t - WIN * PHF;
  phEl.style.left = (206 + xOf(t, w0)) + 'px';
  ZONES.forEach(Z => { const a = Math.max(0, xOf(Z.a, w0)), b = Math.min(TRACKW, xOf(Z.b, w0)); if (b <= a + 2) { Z.z.style.display = 'none'; return; } Z.z.style.display = 'block'; Z.z.style.left = a + 'px'; Z.z.style.width = (b - a - 4) + 'px'; });
  ['human', 'ai', 'concept'].forEach(id => {
    const L = LN[id]; const placed = [];
    const vis = L.items.filter(o => o.T <= t).sort((a, b) => b.T - a.T);
    L.items.forEach(o => { if (o.T > t) o.e.style.opacity = 0; });
    vis.forEach((o, rank) => {
      const x = xOf(o.T, w0); if (!o.w) o.w = o.e.getBoundingClientRect().width / (window.SCALE || 1) || 140;
      const fade = clamp((t - o.T) / .5);
      const x0 = x - 6, x1 = x0 + o.w + 12; const clash = placed.some(([a, b]) => x0 < b && x1 > a);
      o.e.classList.toggle('dot', clash); o.e.classList.toggle('cur', rank === 0 && t - o.T < 40);
      placed.push(clash ? [x - 8, x + 8] : [x0, x1]);
      o.e.style.opacity = x < -60 ? 0 : fade; o.e.style.transform = `translate(${clash ? x - 6 : Math.min(x - 6, TRACKW - o.w - 6)}px,-50%)`;
    });
  });
  const rv = LN.room.items.filter(o => o.T <= t); let lastX = 1e9;
  LN.room.items.forEach(o => { if (o.T > t) o.e.style.opacity = 0; });
  for (let k = rv.length - 1; k >= 0; k--) { const o = rv[k]; let x = xOf(o.T, w0) - 4; x = Math.min(x, lastX - 22); lastX = x; o.e.style.opacity = x < -70 ? 0 : clamp((t - o.T) / .4); o.e.style.transform = `translateX(${x}px) scale(${.85 + .15 * P(t, o.T, .4, 'back')})`; o.e.style.zIndex = k; o.e.classList.toggle('cur', k === rv.length - 1 && t - o.T < 30); }
  cvKeys.forEach(k => {
    const pts = CVP[k], yy = v => CH - 6 - v * (CH - 14);
    const past = pts.filter(p => p[0] <= t); if (!past.length) return;
    const nx = pts.find(p => p[0] > t), last = past[past.length - 1];
    const endv = nx ? last[1] + (nx[1] - last[1]) * E.io(clamp((t - last[0]) / (nx[0] - last[0]))) : last[1];
    let d = ''; past.forEach((p, i) => { d += (i ? 'L' : 'M') + xOf(p[0], w0).toFixed(1) + ' ' + yy(p[1]).toFixed(1); });
    d += 'L' + xOf(t, w0).toFixed(1) + ' ' + yy(endv).toFixed(1);
    curveTrk.querySelector('.l-' + k).setAttribute('d', d);
    curveTrk.querySelector('.a-' + k).setAttribute('d', d + `L${xOf(t, w0).toFixed(1)} ${CH}L${xOf(past[0][0], w0).toFixed(1)} ${CH}Z`);
  });
}

/* ---------- 字幕 ---------- */
const subsBox = el('div', 'box', $('#subs')); let lastCap = null;
const KW = window.SUBKW ? (window.SUBKW[LANG] || []) : [];
function drawSubs(t, hideSubs) {
  let c = hideSubs ? null : TL.captions.find(c => t >= c.t - .05 && t < c.e + .15);
  if (c === lastCap) return; lastCap = c;
  if (!c) { subsBox.innerHTML = ''; return; }
  let s = c.text.replace(/\s+(?=「)|(?<=「)\s+|\s+(?=」)|(?<=」)\s+(?=[\u3400-\u9fff，。、：；！？])/g, ''); KW.forEach(k => { if (s.includes(k)) s = s.split(k).join(`**${k}**`); });
  subsBox.innerHTML = rich(s.replace(/\*\*\*\*/g, ''));
}
/* ---------- 頭像 ---------- */
const pip = $('#pip'); pip.innerHTML = '<div class="ring"></div><div class="ring"></div><div class="badge"></div><div class="tag">SONIC</div>';
const heads = ['closed', 'mid', 'open'].map(m => { const i = el('img', '', pip.querySelector('.badge')); i.src = AV + 'full_' + m + '.webp'; i.alt = ''; return i; });
const rings = pip.querySelectorAll('.ring');
function drawPip(t, hidden) {
  const hide = hidden || window.PIPHIDE.some(([a, b]) => t >= a && t < b);
  pip.style.opacity = hide ? 0 : 1; if (hide) return;
  const v = TL.env30[Math.floor(t * 30)] || 0;
  const m = v < 0.14 ? 0 : v < 0.5 ? 1 : 2; heads.forEach((h, k) => h.classList.toggle('on', k === m));
  pip.style.transform = `translateY(${Math.sin(t * 2.1) * 3}px) rotate(${Math.sin(t * 1.3) * 2}deg)`;
  const talk = (TL.env30[Math.floor(t * 30) - 4] || 0) + v > .25;
  rings.forEach((r, i) => { const ph = (t * 1.1 + i * .5) % 1; r.style.opacity = talk ? (.85 * (1 - ph)).toFixed(2) : 0; r.style.transform = `scale(${1 + .4 * ph})`; });
}
/* ---------- 頁首、章節卡、片名卡、停格 ---------- */
const hdr = $('#hdr'); hdr.innerHTML = '<div class="chap"></div><div class="facet"><i></i><span></span></div><div class="rt"></div>';
const chapEl = hdr.querySelector('.chap'), facetEl = hdr.querySelector('.facet'), rtEl = hdr.querySelector('.rt');
const CHAP = window.CHAPTERS || {};
const facetOf = id => (window.FACETS || []).find(f => { const ids = TL.sections.map(s => s.id); const a = ids.indexOf(f.from), b = f.to === 'END' ? ids.length : ids.indexOf(f.to); const k = ids.indexOf(id); return k >= a && k < b; });
function secAt(t) { let s = TL.sections[0]; TL.sections.forEach(x => { if (t >= x.start - .3) s = x; }); return s; }
const cc = $('#chapcard'), tc = $('#titlecard'), hold = $('#hold');
const CONC = (LN.concept.items || []).slice().sort((a, b) => a.T - b.T);
function drawChrome(t) {
  const s = secAt(t); const ch = CHAP[s.id] || {}; const fc = facetOf(s.id);
  const label = `${ch.no ? '<b>' + ch.no + '</b>' : ''}${nobreak(T(ch.short) || s.name)}`;
  if (chapEl._l !== label) { chapEl.innerHTML = label; chapEl._l = label; }
  const fl = fc ? `${fc.no}　${T(fc.name)}　${T(fc.en)}` : T({ zh: '序章　PROLOGUE', en: 'PROLOGUE' });
  if (facetEl._l !== fl) { facetEl.querySelector('span').textContent = fl; facetEl.style.setProperty('--fc', fc ? fc.color : '#15151c'); facetEl._l = fl; }
  let cur = null; for (const o of CONC) if (o.T <= t) cur = o; const rt = cur ? `${T({ zh: '觀念', en: 'IDEA' })}<b>${nobreak(T(cur.it.t))}</b>` : '';
  if (rtEl._l !== rt) { rtEl.innerHTML = rt; rtEl._l = rt; }
  $('#prog').style.width = (t / TL.duration * 100) + '%';
  // 章節卡
  let o = 0, curS = null, kind = '';
  TL.sections.forEach((x, k) => { if (k < 1) return; const c = CHAP[x.id] || {}; const big = !!c.facet; const a = x.start - (big ? 2.05 : 1.0), b = x.start + .3;
    if (t >= a - .05 && t < b + .3) { curS = x; kind = big ? 'big' : 'small'; o = Math.min(clamp((t - a) / .08), 1 - P(t, b, .28)); } });
  cc.style.opacity = o;
  if (curS) {
    const c = CHAP[curS.id], fcc = facetOf(curS.id); cc.style.setProperty('--fc', fcc ? fcc.color : '#15151c');
    if (cc._id !== curS.id) { cc._id = curS.id; cc.innerHTML = `<div class="cutimg"></div><div class="bar" style="top:0"></div><div class="bar" style="bottom:0"></div><div class="no">${c.no || ''}</div><div><div class="er">${T(c.era) || ''}</div><div class="tt">${rich(c.title || curS.name)}</div></div>`; cc._img = -1; }
    const a = curS.start - (kind === 'big' ? 2.05 : 1.0), lt = t - a; const ci = cc.querySelector('.cutimg');
    if (kind === 'big' && lt < 1.05) { const k = Math.floor(lt / .21); const ims = c.cuts || []; if (ims.length) { if (cc._img !== k) { ci.style.backgroundImage = `url(${window.imgURL(ims[k % ims.length])})`; cc._img = k; } ci.style.opacity = 1; ci.style.transform = `scale(${1.12 - (lt % .21) * .4})`; } }
    else ci.style.opacity = 0;
    const tx = kind === 'big' && lt < 1.05 ? 0 : 1; cc.querySelector('.no').style.opacity = tx; cc.querySelector('.tt').parentNode.style.opacity = tx;
    const st = kind === 'big' ? a + 1.05 : a; const p = P(t, st, .35, 'back');
    cc.querySelector('.tt').style.transform = `translateX(${(1 - p) * 80}px)`; cc.querySelector('.no').style.transform = `scale(${.6 + .4 * p})`;
    cc.querySelectorAll('.bar').forEach((b, i) => { b.style.transform = `scaleX(${P(t, st, .5, 'io')})`; b.style.transformOrigin = i ? 'right' : 'left'; });
  }
  // 片名卡
  const h = SEC.hook, nx = TL.sections[1]; const ta = h.end - .6, tb = nx.start - 2.15;
  const to = Math.min(P(t, ta, .35), 1 - P(t, tb, .3)); tc.style.opacity = to;
  if (to > 0) { const k = P(t, ta, 3, 'lin'); tc.querySelector('.a').style.transform = `scale(${.95 + .05 * k})`; }
  // 停格
  let ho = 0, hq = null;
  (TL.holds || []).forEach(x => { const L = TL.lines[x.line]; const a = L.start - .2, b = x.t1 - .25; const v = Math.min(P(t, a, .4), 1 - P(t, b, .35)); if (v > ho) { ho = v; hq = x; } });
  hold.style.opacity = ho;
  if (hq) {
    if (hold._id !== hq.id) { hold._id = hq.id; const hs = window.HOLDS[hq.id] || {}; hold.querySelector('.q').innerHTML = rich(hs.q || hq.text); }
    const r = hold.querySelector('circle.p'); r.style.strokeDashoffset = 440 * P(t, hq.t0, hq.t1 - hq.t0 - .3, 'lin');
    hold.querySelector('.n').textContent = Math.max(0, Math.ceil(hq.t1 - .3 - t));
  }
  return { cards: o > .5 || to > .5, hold: ho > .5 };
}
hold.querySelector('.k').textContent = T({ zh: '暫停一下・換你想想', en: 'PAUSE · YOUR TURN' });
tc.innerHTML = `<div class="bgim"></div><div class="c">${T(window.TITLE.c)}</div><div class="a">${rich(window.TITLE.a)}</div><div class="b">${rich(window.TITLE.b)}</div>`;
if (window.TITLE.img) tc.querySelector('.bgim').style.backgroundImage = `url(${window.imgURL(window.TITLE.img)})`;

/* ---------- 主繪製 ---------- */
let lastT = -1;
function render(t) {
  lastT = t;
  let fullOn = false, gridOn = false;
  for (const B of BEATS) {
    const on = t >= B.t0 && t < B.t1;
    if (!on) { if (B.root.style.visibility !== 'hidden') B.root.style.visibility = 'hidden'; continue; }
    B.root.style.visibility = 'visible'; if (B.b.full) fullOn = true; if (B.b.type === 'grid') gridOn = true;
    enter(B, t);
    try { B.fn(t, t - B.t0, B.t1 - B.t0); } catch (e) { console.error(e); }
  }
  document.body.classList.toggle('fullmode', fullOn);
  drawFX(t);
  drawLanes(t);
  const st = drawChrome(t);
  drawSubs(t, st.hold || st.cards); drawPip(t, st.cards || st.hold || fullOn || gridOn);
  $('#grain').style.transform = `translate(${(Math.floor(t * 12) * 37) % 40 - 20}px,${(Math.floor(t * 12) * 53) % 40 - 20}px)`;
}
window.render = render;

/* ---------- 顆粒 ---------- */
(function grain() {
  const c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); const im = g.createImageData(300, 300);
  let s = 4242; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < im.data.length; i += 4) { const v = 90 + rnd() * 165; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); $('#grain').style.backgroundImage = `url(${c.toDataURL()})`;
})();

/* ---------- 播放器 ---------- */
function fit() { const s = Math.min(innerWidth / 1920, innerHeight / 1080); window.SCALE = s; $('#stage').style.transform = `scale(${s})`; }
addEventListener('resize', fit); fit();
if (REC) document.body.classList.add('rec'); if (NOUI) document.body.classList.add('noui');
follow537(render); } document.addEventListener("DOMContentLoaded",main);})();