// ───────── timeline helpers ─────────
const DUR = TL.duration;
const L = i => TL.lines[i].start, E = i => TL.lines[i].end;
const CAPS = TL.captions;
const capOf = {}; CAPS.forEach(c => (capOf[c.line] = capOf[c.line] || []).push(c));
const C = (i, k) => { const a = capOf[i]; return a[Math.min(k, a.length - 1)].t; };
const SEC = {}; TL.sections.forEach(s => SEC[s.id] = s);
const ENV = TL.env30;
const env = t => { const i = Math.floor(t * 30); if (i < 1 || i >= ENV.length - 1) return 0; return (ENV[i - 1] + 2 * ENV[i] + ENV[i + 1]) / 4; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a));

// ───────── DOM helpers ─────────
const $ = (s, r = document) => r.querySelector(s);
const WORLD = $('#world');
function el(html, o = {}) {
  const d = document.createElement('div');
  d.className = 'e ' + (o.cls || '');
  d.innerHTML = html;
  const st = d.style;
  if (o.x != null) st.left = o.x + 'px';
  if (o.y != null) st.top = o.y + 'px';
  if (o.w != null) st.width = o.w + 'px';
  if (o.h != null) st.height = o.h + 'px';
  if (o.z != null) st.zIndex = o.z;
  if (o.origin) st.transformOrigin = o.origin;
  if (o.style) st.cssText += o.style;
  (o.parent || WORLD).appendChild(d);
  return d;
}

// ───────── keyframe engine ─────────
const EASE = {
  lin: x => x,
  out: x => 1 - Math.pow(1 - x, 3),
  in: x => x * x * x,
  io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  back: x => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  el: x => x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - .75) * (2 * Math.PI / 3)) + 1,
  step: x => x < 1 ? 0 : 1,
};
const DEF = { o: 1, x: 0, y: 0, s: 1, sx: 1, sy: 1, r: 0, cl: 0, cb: 0, ct: 0, bl: 0 };
const FR = new Map();
function K(el, frames) { if (!FR.has(el)) FR.set(el, []); FR.get(el).push(...frames); return el; }
let TRACKS = [];
function buildTracks() {
  TRACKS = [];
  for (const [el, frames] of FR) {
    frames.sort((a, b) => a[0] - b[0]);
    let prev = { ...DEF };
    const f = frames.map(([t, p, e]) => { prev = { ...prev, ...p }; return { t, p: prev, e: EASE[e || 'out'] }; });
    TRACKS.push({ el, f, last: '' });
  }
}
function applyTrack(tr, t) {
  const f = tr.f; let p;
  if (t <= f[0].t) p = f[0].p;
  else if (t >= f[f.length - 1].t) p = f[f.length - 1].p;
  else {
    let i = 1; while (f[i].t < t) i++;
    const a = f[i - 1], b = f[i], d = b.t - a.t, k = d <= 0 ? 1 : b.e((t - a.t) / d);
    p = {}; for (const key in b.p) p[key] = a.p[key] + (b.p[key] - a.p[key]) * k;
  }
  const st = tr.el.style;
  const vis = p.o > 0.004;
  st.opacity = p.o.toFixed(3);
  st.visibility = vis ? 'visible' : 'hidden';
  if (!vis) return;
  st.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.r.toFixed(2)}deg) scale(${(p.s * p.sx).toFixed(4)},${(p.s * p.sy).toFixed(4)})`;
  const clip = (p.cl > 0.01 || p.cb > 0.01 || p.ct > 0.01) ? `inset(${p.ct}% ${p.cl}% ${p.cb}% 0)` : '';
  if (st.clipPath !== clip) st.clipPath = clip;
  const fl = p.bl > 0.05 ? `blur(${p.bl.toFixed(1)}px)` : '';
  if (st.filter !== fl) st.filter = fl;
}
const ε = 0.001;
function pop(e, t0, t1 = null, o = {}) {
  const from = o.from ?? 0.4, d = o.d ?? 0.34, r = o.r ?? 0, ease = o.ease || 'back';
  K(e, [[t0 - ε, { o: 0, s: from, r: r - 8 * Math.sign(r || 1) }], [t0, { o: 0, s: from }], [t0 + d * .45, { o: 1 }, 'out'], [t0 + d, { s: 1, r }, ease]]);
  if (t1 != null) out(e, t1, o);
  return e;
}
function out(e, t1, o = {}) {
  const d = o.od ?? 0.22;
  const end = { o: 0, s: o.os ?? 0.8 };
  if (o.ox != null) end.x = o.ox;
  if (o.oy != null) end.y = o.oy;
  K(e, [[t1, { o: 1 }], [t1 + d, end, 'in']]);
  return e;
}
function fly(e, t0, t1 = null, o = {}) {
  const dx = o.dx ?? 0, dy = o.dy ?? 90, d = o.d ?? 0.42, r = o.r ?? 0;
  K(e, [[t0 - ε, { o: 0, x: dx, y: dy, r: r + (o.rr ?? 0) }], [t0, { o: 0, x: dx, y: dy }], [t0 + d * .5, { o: 1 }, 'out'], [t0 + d, { x: 0, y: 0, r }, o.ease || 'out']]);
  if (t1 != null) out(e, t1, o);
  return e;
}
function wipeIn(e, t0, t1 = null, o = {}) {
  const d = o.d ?? 0.5;
  K(e, [[t0 - ε, { o: 0, cl: 100 }], [t0, { o: 1, cl: 100 }], [t0 + d, { cl: 0 }, 'io']]);
  if (t1 != null) out(e, t1, o);
  return e;
}
function win(e, t0, t1) { K(e, [[t0 - ε, { o: 0 }], [t0, { o: 1 }, 'step']]); if (t1 != null) K(e, [[t1 - ε, { o: 1 }], [t1, { o: 0 }, 'step']]); return e; }
function scene(t0, t1) { const s = el('', { cls: 'scene' }); win(s, t0, t1); return s; }
const TICKS = [];
function tick(fn, t0 = -1, t1 = 1e9) { TICKS.push({ fn, t0, t1 }); }
const SHAKES = [];
function shake(t, amp = 18) { SHAKES.push([t, amp]); }
let lastT = -1;
function render(t) {
  for (const tr of TRACKS) applyTrack(tr, t);
  for (const k of TICKS) if (t >= k.t0 - 0.3 && t <= k.t1 + 0.3) k.fn(t);
  let sx = 0, sy = 0;
  for (const [ts, a] of SHAKES) { const d = t - ts; if (d >= 0 && d < 0.6) { const m = a * Math.exp(-d * 7); sx += Math.sin(d * 85) * m; sy += Math.cos(d * 63) * m * .7; } }
  WORLD.style.transform = (sx || sy) ? `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)` : '';
  lastT = t;
}
const STAGE = $('#stage');
function fit() {
  const s = Math.min(innerWidth / 1080, innerHeight / 1920);
  STAGE.style.transform = `scale(${s})`;
}
addEventListener('resize', fit);


const INK = '#17171B', SKIN = '#F2C9A0', SKIN2 = '#EDBE95';
const S8 = `stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"`;
const S6 = `stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
const S5 = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
function profSVG(o = {}) {
  const vb = o.head ? '28 36 304 304' : '0 0 360 520';
  return `<svg viewBox="${vb}" width="100%">
  <g class="pf-body">
    <rect x="150" y="290" width="60" height="72" rx="12" fill="${SKIN2}" ${S8}/>
    <path d="M40 520 Q46 395 96 360 Q140 338 180 352 Q220 338 264 360 Q314 395 320 520 Z" fill="#2E4A7D" ${S8}/>
    <path d="M146 348 L180 440 L214 348 Q180 362 146 348 Z" fill="#fff" ${S6}/>
    <path d="M171 368 L189 368 L196 436 L180 456 L164 436 Z" fill="#FF5D4A" ${S5}/>
    <path d="M146 348 L118 384 L150 394 L172 432 M214 348 L242 384 L210 394 L188 432" fill="none" ${S6}/>
  </g>
  <g class="pf-head" style="transform-origin:180px 320px">
    <circle cx="74" cy="206" r="24" fill="${SKIN2}" ${S8}/><circle cx="286" cy="206" r="24" fill="${SKIN2}" ${S8}/>
    <rect x="72" y="66" width="216" height="258" rx="100" fill="${SKIN}" ${S8}/>
    <path d="M70 178 C58 92 112 50 186 52 C258 54 300 96 292 176 C276 140 246 118 214 122 C200 102 168 98 140 112 C110 124 86 146 70 178 Z" fill="#2B2422" ${S8}/>
    <g class="pf-brows" style="transform-origin:180px 150px"><path d="M104 154 Q132 140 160 152" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M200 152 Q228 140 256 154" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/></g>
    <circle cx="132" cy="202" r="33" fill="#DDEBFF" ${S8}/><circle cx="228" cy="202" r="33" fill="#DDEBFF" ${S8}/>
    <path d="M166 199 Q180 191 194 199" fill="none" stroke="${INK}" stroke-width="7"/>
    <g class="pf-eyes"><ellipse cx="132" cy="205" rx="9" ry="11" fill="${INK}"/><ellipse cx="228" cy="205" rx="9" ry="11" fill="${INK}"/>
      <circle cx="135" cy="200" r="3" fill="#fff"/><circle cx="231" cy="200" r="3" fill="#fff"/></g>
    <g class="pf-lids" style="opacity:0"><path d="M101 204 A31 31 0 0 1 163 204 Z" fill="${SKIN}" ${S6}/><path d="M197 204 A31 31 0 0 1 259 204 Z" fill="${SKIN}" ${S6}/></g>
    <path d="M184 216 Q173 242 190 248" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="102" cy="254" rx="16" ry="9" fill="#FF9DBB" opacity=".6"/><ellipse cx="258" cy="254" rx="16" ry="9" fill="#FF9DBB" opacity=".6"/>
    <ellipse class="pf-mouth" cx="182" cy="282" rx="26" ry="6" fill="#7A1F2B" ${S6}/>
    <path d="M78 238 Q92 294 150 298" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><circle cx="152" cy="298" r="9" fill="${INK}"/>
    <g class="pf-sweat" style="opacity:0"><path d="M296 112 Q310 136 296 148 Q282 136 296 112 Z" fill="#7FC8FF" ${S5}/><path d="M60 128 Q70 146 60 154 Q50 146 60 128 Z" fill="#7FC8FF" ${S5}/></g>
  </g></svg>`;
}
function profRefs(root) {
  return { root, head: $('.pf-head', root), eyes: $('.pf-eyes', root), lids: $('.pf-lids', root), mouth: $('.pf-mouth', root), brows: $('.pf-brows', root), sweat: $('.pf-sweat', root) };
}
function profPose(P, t, o = {}) {
  const e = o.talk === false ? 0 : env(t);
  P.mouth.setAttribute('ry', (5 + 22 * e).toFixed(1));
  P.mouth.setAttribute('rx', (24 + 6 * e).toFixed(1));
  const bob = Math.sin(t * 2.3) * 1.6 + e * 2.2;
  P.head.style.transform = `rotate(${(Math.sin(t * 1.7) * 1.8 + (o.tilt || 0)).toFixed(2)}deg) translateY(${bob.toFixed(1)}px)`;
  const blink = (t % 3.7) < 0.12 && !o.lids;
  const [lx, ly] = o.look || [0, 0];
  P.eyes.style.transform = `translate(${lx}px,${ly}px) scaleY(${blink ? 0.12 : 1})`;
  P.eyes.style.transformOrigin = '180px 205px';
  P.lids.style.opacity = o.lids ? 1 : 0;
  P.sweat.style.opacity = o.tired ? 1 : 0;
  P.brows.style.transform = `translateY(${o.brow || 0}px)`;
}

// ───────── 講者本人頭像（點陣版，依照片以影像模型生成；三種嘴形 closed／mid／open 依旁白音量切換）─────────
// 由 build.py 在 META.avatar === 'sonic' 時注入 SONIC_IMG = {full:{closed,mid,open}, head:{closed,mid,open}}（data URI）
function sonicHTML(o = {}) {
  const set = o.head ? SONIC_IMG.head : SONIC_IMG.full;
  return `<div class="sn-wrap" style="position:relative;width:100%;transform-origin:50% 90%">${['closed', 'mid', 'open'].map((k, i) =>
    `<img class="sn-${k}" src="${set[k]}" style="display:block;width:100%;${i ? 'position:absolute;left:0;top:0;' : ''}visibility:${k === 'closed' ? 'visible' : 'hidden'}" alt="">`).join('')}</div>`;
}
function sonicRefs(root) { return { wrap: $('.sn-wrap', root), m: { closed: $('.sn-closed', root), mid: $('.sn-mid', root), open: $('.sn-open', root) }, cur: 'closed' }; }
function sonicPose(P, t, o = {}) {
  const e = o.talk === false ? 0 : env(t);
  const k = e < 0.14 ? 'closed' : e < 0.5 ? 'mid' : 'open';
  if (k !== P.cur) { P.m[P.cur].style.visibility = 'hidden'; P.m[k].style.visibility = 'visible'; P.cur = k; }
  const bob = Math.sin(t * 2.3) * 0.6 + e * 0.8;
  P.wrap.style.transform = `rotate(${(Math.sin(t * 1.7) * 1.2 + (o.tilt || 0)).toFixed(2)}deg) translateY(${bob.toFixed(1)}px)`;
}
// 頭像切換：第三人稱講述用原創講師；講者本人出場（META.avatar === 'sonic'）用講者頭像
const USE_SONIC = () => typeof META !== 'undefined' && META.avatar === 'sonic' && typeof SONIC_IMG !== 'undefined';
function avatarHTML(o = {}) { return USE_SONIC() ? sonicHTML(o) : profSVG(o); }
function avatarRefs(root) { return USE_SONIC() ? sonicRefs(root) : profRefs(root); }
function avatarPose(P, t, o = {}) { return USE_SONIC() ? sonicPose(P, t, o) : profPose(P, t, o); }

// ═════════ 資料驅動的畫面元件：每個 beat 佔滿主畫面，一次一個視覺焦點 ═════════
function div(html, cls = '', parent = null, style = '') {
  const d = document.createElement('div'); d.className = 'r ' + cls; d.innerHTML = html;
  if (style) d.style.cssText += style; if (parent) parent.appendChild(d); return d;
}
const SVGNS = 'http://www.w3.org/2000/svg';
function tAt(a) {
  if (typeof a === 'number') return L(a);
  if (Array.isArray(a)) return C(a[0], a[1]);
  if (a && a.t != null) return a.t;
  if (a && a.l != null) return L(a.l) + (a.d || 0);
  if (a && a.c != null) return C(a.c[0], a.c[1]) + (a.d || 0);
  if (a && a.e != null) return E(a.e);
  return 0;
}
const ICONS = {
  mail: `<svg viewBox="0 0 220 160" width="260"><rect x="8" y="8" width="204" height="144" rx="14" fill="#fff" ${S8}/><path d="M12 14 L110 92 L208 14" fill="none" ${S8}/><circle cx="170" cy="118" r="22" fill="#FF5D4A" ${S6}/></svg>`,
  door: `<svg viewBox="0 0 220 220" width="250"><circle cx="110" cy="110" r="96" fill="#fff" ${S8}/><path d="M110 14 V206 M14 110 H206" ${S8}/><path d="M110 110 L178 42" stroke="#3D6BFF" stroke-width="12" stroke-linecap="round"/><path d="M150 26 A96 96 0 0 1 194 70" fill="none" stroke="#FF5D4A" stroke-width="10" stroke-linecap="round"/><path d="M188 52 L196 74 L174 70" fill="#FF5D4A" ${S5}/></svg>`,
  chip: `<svg viewBox="0 0 220 220" width="220"><rect x="46" y="46" width="128" height="128" rx="14" fill="#2E4A7D" ${S8}/><rect x="78" y="78" width="64" height="64" rx="6" fill="#FFD23F" ${S6}/>${[70,98,126,154].map(v=>`<path d="M${v} 20 V46 M${v} 174 V200 M20 ${v} H46 M174 ${v} H200" ${S6}/>`).join('')}</svg>`,
  factory: `<svg viewBox="0 0 260 200" width="280"><path d="M14 186 V90 L74 120 V90 L134 120 V90 L194 120 V40 H240 V186 Z" fill="#fff" ${S8}/><rect x="40" y="140" width="34" height="46" fill="#3D6BFF" ${S6}/><rect x="110" y="140" width="34" height="46" fill="#FFD23F" ${S6}/><rect x="180" y="140" width="34" height="46" fill="#14B3A2" ${S6}/></svg>`,
  book: `<svg viewBox="0 0 240 180" width="270"><path d="M120 34 Q70 10 14 22 V162 Q70 150 120 172 Q170 150 226 162 V22 Q170 10 120 34 Z" fill="#fff" ${S8}/><path d="M120 34 V172" ${S8}/><path d="M40 60 H96 M40 90 H96 M40 120 H90 M144 60 H200 M144 90 H200 M144 120 H194" stroke="#9a96a0" stroke-width="7" stroke-linecap="round"/></svg>`,
  lens: `<svg viewBox="0 0 300 140" width="330"><circle cx="72" cy="80" r="56" fill="#DDEBFF" ${S8}/><circle cx="228" cy="80" r="56" fill="#3A3A44" ${S8}/><path d="M128 74 Q150 56 172 74" fill="none" ${S8}/><path d="M16 66 L4 40 M284 66 L296 40" ${S8}/><path d="M44 60 L60 50 M200 60 L216 50" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg>`,
  money: `<svg viewBox="0 0 220 160" width="250"><rect x="10" y="20" width="200" height="120" rx="16" fill="#2BB673" ${S8}/><circle cx="110" cy="80" r="34" fill="#fff" ${S6}/><text x="110" y="96" text-anchor="middle" font-size="46" font-weight="700" font-family="Space Grotesk" fill="#17171B">$</text></svg>`,
  school: `<svg viewBox="0 0 240 200" width="260"><path d="M20 80 L120 24 L220 80 Z" fill="#FF5D4A" ${S8}/><rect x="36" y="80" width="168" height="104" fill="#fff" ${S8}/><rect x="98" y="120" width="44" height="64" fill="#FFD23F" ${S6}/><rect x="52" y="104" width="30" height="30" fill="#DDEBFF" ${S5}/><rect x="158" y="104" width="30" height="30" fill="#DDEBFF" ${S5}/></svg>`,
  search: `<svg viewBox="0 0 220 220" width="220"><circle cx="92" cy="92" r="64" fill="#fff" ${S8}/><path d="M140 140 L200 200" stroke="#17171B" stroke-width="22" stroke-linecap="round"/></svg>`,
  brush: `<svg viewBox="0 0 220 220" width="220"><path d="M150 20 L200 70 L110 160 L60 110 Z" fill="#A58BFF" ${S8}/><path d="M60 110 Q20 120 22 196 Q96 200 110 160 Z" fill="#FF9DBB" ${S8}/></svg>`,
};
function stampOn(area, p, t1) {
  const s = p.stamp; if (!s) return;
  const st = el(`<div class="stamp ${s.c || ''}" style="font-size:${s.size || 100}px">${s.t}</div>`, { parent: area.parentNode, x: 0, y: s.y || 560, w: 1080, style: 'display:flex;justify-content:center;pointer-events:none', z: 5 });
  const t = tAt(s.at) + (s.d || 0.2);
  pop(st, t, null, { r: s.r ?? -8, from: 2.3, ease: 'out', d: .24 }); shake(t + .2, 12);
}
const FITW = (t, s, extra = 0) => { const n = [...String(t).replace(/<[^>]+>/g, '')].reduce((a, c) => a + (/[\x00-\x7F]/.test(c) ? 0.55 : 1), 0) + extra; return Math.min(s, Math.floor(930 / Math.max(1, n))); };
const B = {};
B.big = (A, p, R) => {
  if (p.pre) pop(div(`<span class="chip ${p.prec || 'white'}" style="font-size:40px">${p.pre}</span>`, '', A), R(0));
  if (p.icon) pop(div(ICONS[p.icon], '', A), R(0), null, { from: .3 });
  const b = div(`<div class="big ${p.sans ? '' : 'serif'}" style="font-size:${FITW(p.t, p.s || 132)}px;color:${p.c || 'var(--ink)'}">${p.t}</div>`, '', A, 'position:relative');
  pop(b, (p.icon || p.pre) ? R(0) + .3 : R(0), null, { from: .35 });
  if (p.strike != null) { const x = div('', 'x-strike', b); x.style.position = 'absolute'; K(x, [[tAt(p.strike) - ε, { sx: 0, o: 1 }], [tAt(p.strike) + .45, { sx: 1 }, 'io']]); }
  if (p.sub) pop(div(`<span class="chip ${p.subc || ''}" style="font-size:${p.subs || 44}px">${p.sub}</span>`, '', A), R(1));
  if (p.note) fly(div(`<div class="note">${p.note}</div>`, '', A, 'max-width:900px'), R(p.sub ? 2 : 1), null, { dy: 40 });
};
B.q = (A, p, R) => {
  if (p.pre) pop(div(`<span class="chip ${p.prec || 'white'}" style="font-size:40px">${p.pre}</span>`, '', A), R(0));
  pop(div(`<div class="big serif" style="font-size:${FITW(p.t, p.s || 124, 1)}px">${p.t}<span style="color:var(--cor)">？</span></div>`, '', A), p.pre ? R(0) + .3 : R(0), null, { from: .3 });
  if (p.sub) pop(div(`<span class="chip ${p.subc || 'white'}" style="font-size:42px">${p.sub}</span>`, '', A), R(1));
};
B.num = (A, p, R) => {
  if (p.pre) pop(div(`<span class="chip ${p.prec || 'white'}" style="font-size:40px">${p.pre}</span>`, '', A), R(0));
  const n = div(`<div class="mono" style="font-weight:700;font-size:${p.s || 250}px;line-height:1;color:${p.c || 'var(--ink)'}"><span class="v">0</span><span style="font-size:${Math.round((p.s || 250) * .4)}px">${p.unit || ''}</span></div>`, '', A);
  const t = p.pre ? R(0) + .3 : R(0); pop(n, t, null, { from: .4 });
  const from = p.from ?? 0, dec = p.dec || 0;
  tick(tt => { $('.v', n).textContent = (from + (p.n - from) * EASE.out(prog(tt, t, t + .9))).toFixed(dec); }, t - .1, 1e9);
  if (p.label) fly(div(`<div class="h2" style="font-size:${p.ls || 54}px">${p.label}</div>`, '', A, 'max-width:940px'), R(1), null, { dy: 50 });
  if (p.note) fly(div(`<div class="note">${p.note}</div>`, '', A, 'max-width:900px'), R(2), null, { dy: 40 });
};
B.nums = (A, p, R) => {
  (p.items).forEach((it, j) => {
    const box = div(`<div class="panel" style="padding:20px 40px;min-width:700px"><div class="sm" style="color:#55525a;font-size:40px">${it.label}</div><div class="mono" style="font-size:${it.s || 150}px;font-weight:700;line-height:1.05;color:${it.c || 'var(--ink)'}">${it.v}</div>${it.sub ? `<div class="sm">${it.sub}</div>` : ''}</div>`, '', A);
    pop(box, R(j), null, { from: .5 });
    if (j < p.items.length - 1 && p.arrow) pop(div(`<div style="font-size:70px;line-height:.6">⬇</div>`, '', A), R(j + 1) - .1);
  });
};
B.cite = (A, p, R) => {
  pop(div(`<div class="cite" style="max-width:940px"><div class="tag">${p.tag}</div><div class="tape"></div><div class="who">${p.who}</div><div class="src mono">${p.src}</div></div>`, '', A), R(0), null, { r: -2 });
  if (p.t) pop(div(`<div class="big serif" style="font-size:${p.s || 96}px">${p.t}</div>`, '', A), R(1));
  if (p.note) fly(div(`<div class="note">${p.note}</div>`, '', A, 'max-width:880px'), R(p.t ? 2 : 1), null, { dy: 40 });
};
B.list = (A, p, R) => {
  if (p.title) pop(div(`<span class="chip ${p.tc || ''}" style="font-size:54px">${p.title}</span>`, '', A, 'margin-bottom:6px'), R(0));
  const off = p.title ? 1 : 0;
  A.style.gap = (p.gap || 24) + 'px';
  p.items.forEach((it, j) => {
    const [txt, sub] = Array.isArray(it) ? it : [it, ''];
    const row = div(`${p.num === false ? '' : `<span class="n">${p.marks ? p.marks[j] : j + 1}</span>`}<span>${txt}${sub ? `<span class="sub">${sub}</span>` : ''}</span>`, 'item', A, `font-size:${p.size || 54}px`);
    fly(row, R(j + off), null, { dx: -80, dy: 0 });
    if (p.dim && p.dim[j] != null) K(row, [[tAt(p.dim[j]), { o: 1 }], [tAt(p.dim[j]) + .3, { o: .35 }]]);
  });
};
B.vs = (A, p, R) => {
  A.style.gap = '30px';
  const off = p.title ? 1 : 0;
  if (p.title) pop(div(`<span class="chip ${p.tc || ''}" style="font-size:52px">${p.title}</span>`, '', A), R(0));
  [['a', p.ca || 'var(--blue)'], ['b', p.cb || 'var(--cor)']].forEach(([k, c], j) => {
    const [lab, body] = p[k];
    const box = div(`<div class="panel" style="width:900px;padding:26px 34px;text-align:left;border-left:26px solid ${c}"><div class="lbl" style="color:${c};font-size:46px">${lab}</div><div style="font-size:${p.size || 58}px;font-weight:900;line-height:1.3;margin-top:8px">${body}</div></div>`, '', A);
    fly(box, R(j + off), null, { dx: j ? 120 : -120, dy: 0 });
  });
};
B.tl = (A, p, R) => {
  A.style.gap = '30px'; A.style.alignItems = 'flex-start'; A.style.paddingLeft = '0px';
  p.items.forEach(([y, txt], j) => {
    const hi = p.hi === j || (p.hi === 'last' && j === p.items.length - 1);
    const row = div(`<div style="display:flex;align-items:center;gap:26px"><span class="mono" style="flex:none;width:${p.yw || 250}px;white-space:nowrap;text-align:right;font-size:${p.ys || 66}px;font-weight:700;color:${hi ? 'var(--cor)' : 'var(--ink)'}">${y}</span><span style="flex:none;width:34px;height:34px;border-radius:50%;background:${hi ? 'var(--cor)' : 'var(--yel)'};border:6px solid var(--ink)"></span><span style="font-size:${p.size || 56}px;font-weight:900;text-align:left;max-width:${p.tw || 640}px;line-height:1.25">${txt}</span></div>`, '', A);
    fly(row, R(j), null, { dx: -60, dy: 0 });
  });
};
B.chart = (A, p, R) => {
  const W = 920, H = 600, x0 = 100, x1 = 830, y0 = 520, y1 = 70;
  const xs = p.pts.map(q => q[0]), xmin = Math.min(...xs), xmax = Math.max(...xs);
  const X = v => x0 + (v - xmin) / (xmax - xmin) * (x1 - x0), Y = v => y0 - v / p.ymax * (y0 - y1);
  const d = p.pts.map((q, j) => `${j ? 'L' : 'M'}${X(q[0]).toFixed(1)} ${Y(q[1]).toFixed(1)}`).join(' ');
  const labs = (p.lab || []).map(j => { const first = j === 0; return `<text x="${X(p.pts[j][0]) + (first ? 26 : -10)}" y="${Y(p.pts[j][1]) + (first ? 14 : -26)}" text-anchor="${first ? 'start' : 'end'}" font-size="44" font-weight="700" font-family="Space Grotesk" fill="#FF5D4A">${p.pts[j][1]}${p.unit || ''}</text>`; }).join('');
  const ticks = (p.xt || [xmin, xmax]).map(v => `<text x="${X(v)}" y="${y0 + 54}" text-anchor="middle" font-size="36" font-family="Space Grotesk, Noto Sans TC" font-weight="700">${(p.xtl || {})[v] ?? v}</text>`).join('');
  if (p.yl) pop(div(`<span class="chip white" style="font-size:44px">${p.yl}</span>`, '', A), R(0));
  const box = div(`<div class="panel" style="width:${W}px;height:${H}px;position:relative"><svg viewBox="0 0 ${W} ${H}" width="${W}" style="position:absolute;left:0;top:0"><path d="M${x0} ${y0} H${x1 + 30} M${x0} ${y0} V${y1 - 30}" stroke="#17171B" stroke-width="7" stroke-linecap="round"/>${ticks}<path class="ln" d="${d}" fill="none" stroke="#FF5D4A" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" pathLength="1000" stroke-dasharray="1000" stroke-dashoffset="1000"/><g class="labs" style="opacity:0">${labs}</g></svg></div>`, '', A);
  const t = R(0) + .15; pop(box, t, null, { from: .7 });
  const t2 = p.draw != null ? tAt(p.draw) : t + .4;
  tick(tt => { $('.ln', box).setAttribute('stroke-dashoffset', (1000 * (1 - EASE.io(prog(tt, t2, t2 + 2.2)))).toFixed(1)); $('.labs', box).style.opacity = prog(tt, t2 + 1.8, t2 + 2.3); }, t, 1e9);
  if (p.note) fly(div(`<div class="note">${p.note}</div>`, '', A, 'max-width:880px'), R(1), null, { dy: 40 });
};
B.quote = (A, p, R) => {
  const who = div(`<div style="display:flex;align-items:center;gap:20px"><span style="width:110px;height:110px;border-radius:50%;background:${p.c || 'var(--blue)'};color:#fff;border:6px solid var(--ink);display:flex;align-items:center;justify-content:center;font-size:56px;font-weight:900">${p.init || p.who[0]}</span><span style="text-align:left"><span class="lbl" style="font-size:46px;display:block">${p.who}</span><span class="sm" style="color:#55525a">${p.role || ''}</span></span></div>`, '', A, 'align-self:flex-start;margin-left:40px');
  pop(who, R(0));
  const bub = div(`<div class="bubble" style="max-width:940px;font-size:${p.size || 54}px">「${p.t}」</div>`, '', A);
  pop(bub, R(p.tAt ?? 0) + .15, null, { from: .6 });
  if (p.note) fly(div(`<div class="note">${p.note}</div>`, '', A, 'max-width:880px'), R(1), null, { dy: 40 });
};
B.axes = (A, p, R) => {
  const box = div(`<div class="panel" style="width:900px;height:760px;position:relative"><svg viewBox="0 0 900 760" width="900" style="position:absolute;left:0;top:0">
    <path d="M450 60 V700 M80 380 H820" stroke="#17171B" stroke-width="7" stroke-linecap="round"/>
    <path d="M440 70 L450 50 L460 70 M810 370 L830 380 L810 390" fill="#17171B" stroke="#17171B" stroke-width="5"/>
    <g class="d" style="opacity:0"><circle cx="${p.dx || 560}" cy="${p.dy || 300}" r="30" fill="#FF5D4A" ${S6}/><text x="${(p.dx || 560) + 44}" y="${(p.dy || 300) + 14}" font-size="42" font-weight="900" fill="#FF5D4A">${p.dl || '策略'}</text></g></svg>
    <div class="lbl" style="position:absolute;left:0;width:900px;top:10px;font-size:34px">${p.y[1]}</div><div class="lbl" style="position:absolute;left:0;width:900px;top:706px;font-size:34px">${p.y[0]}</div>
    <div class="lbl" style="position:absolute;left:20px;top:396px;font-size:34px;text-align:left">${p.x[0]}</div><div class="lbl" style="position:absolute;right:20px;top:396px;font-size:34px;text-align:right">${p.x[1]}</div></div>`, '', A);
  pop(box, R(0), null, { from: .6 });
  if (p.dot != null) { const t = tAt(p.dot); tick(tt => { box.querySelector('.d').style.opacity = prog(tt, t, t + .3); }, t - .1, 1e9); }
};
B.steps = (A, p, R) => {
  A.style.gap = '18px';
  p.items.forEach(([h, d], j) => {
    const row = div(`<div class="panel" style="width:${640 + j * 120}px;padding:20px 30px;text-align:left;background:${['#FFF3CF', '#E1ECFF', '#FFE4DE'][j % 3]}"><div class="lbl" style="font-size:${[...h].length > 13 ? 40 : [...h].length > 9 ? 46 : 52}px;white-space:normal">${j + 1}｜${h}</div>${d ? `<div class="sm" style="margin-top:6px;font-size:38px">${d}</div>` : ''}</div>`, '', A);
    fly(row, R(j), null, { dy: 80 });
  });
};
B.cycle = (A, p, R) => {
  const n = p.nodes.length, cx = 450, cy = 400, r = 290;
  const pos = p.nodes.map((_, j) => [cx + r * Math.sin(2 * Math.PI * j / n), cy - r * Math.cos(2 * Math.PI * j / n)]);
  const box = div(`<div style="width:900px;height:800px;position:relative"><svg viewBox="0 0 900 800" width="900" style="position:absolute;left:0;top:0"><circle class="ring" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#17171B" stroke-width="8" stroke-dasharray="20 18" pathLength="1000"/></svg>${p.nodes.map((t, j) => `<div class="nd" style="position:absolute;left:${pos[j][0] - 160}px;top:${pos[j][1] - 60}px;width:320px;opacity:0"><span class="chip ${['', 'teal', 'cor', 'blue', 'lil'][j % 5]}" style="font-size:40px">${t}</span></div>`).join('')}${p.center ? `<div class="big serif" style="position:absolute;left:250px;top:350px;width:400px;font-size:58px">${p.center}</div>` : ''}</div>`, '', A);
  pop(box, R(0), null, { from: .8 });
  const nds = box.querySelectorAll('.nd');
  nds.forEach((nd, j) => K(nd, [[R(j) - ε, { o: 0, s: .4 }], [R(j), { o: 0, s: .4 }], [R(j) + .3, { o: 1, s: 1 }, 'back']]));
};
B.doc = (A, p, R) => {
  const box = div(`<div class="panel" style="width:820px;padding:34px 40px;text-align:left;background:#fff"><div class="lbl" style="font-size:48px;border-bottom:6px solid var(--ink);padding-bottom:12px">${p.title}</div>${p.items.map((t, j) => `<div class="li" style="display:flex;gap:18px;align-items:center;font-size:${p.size || 50}px;font-weight:900;margin-top:22px;opacity:0"><span style="flex:none;width:44px;height:44px;border:6px solid var(--ink);border-radius:10px;background:var(--yel);display:flex;align-items:center;justify-content:center;font-size:30px">✓</span>${t}</div>`).join('')}</div>`, '', A);
  pop(box, R(0), null, { from: .7 });
  box.querySelectorAll('.li').forEach((li, j) => K(li, [[R(j + 1) - ε, { o: 0, x: -40 }], [R(j + 1), { o: 0, x: -40 }], [R(j + 1) + .3, { o: 1, x: 0 }]]));
};
B.chips = (A, p, R) => {
  const box = div('', '', A, `display:flex;flex-wrap:wrap;gap:24px;justify-content:center;max-width:960px`);
  p.items.forEach((t, j) => pop(div(`<span class="chip ${(p.cs || [])[j] || ['', 'teal', 'cor', 'blue', 'lil', 'grn'][j % 6]}" style="font-size:${p.size || 58}px">${t}</span>`, '', box), R(j)));
  if (p.t) pop(div(`<div class="big serif" style="font-size:${p.s || 92}px">${p.t}</div>`, '', A), R(p.items.length));
};
B.prof = (A, p, R) => {
  if (p.bubble) pop(div(`<div class="bubble" style="font-size:${p.size || 50}px;max-width:860px">${p.bubble}</div>`, '', A), R(0), null, { from: .6 });
  const pr = div(avatarHTML(), '', A, 'width:' + (USE_SONIC() ? 460 : 380) + 'px'); fly(pr, R(0), null, { dy: 200 });
  const P = avatarRefs(pr); const t0 = R(0); tick(tt => avatarPose(P, tt, { tired: p.tired, brow: p.brow || 0 }), t0, 1e9);
  if (p.icon) pop(div(ICONS[p.icon], '', A, 'position:absolute;right:60px;top:430px'), R(1), null, { r: 10 });
};
// ───────── 依 SPEC 組裝整集 ─────────
const SEQ = new Set(['list', 'tl', 'steps', 'cycle', 'doc', 'locks', 'nums']);
function runSpec(SPEC) {
  const beats = SPEC.beats.map(b => ({ at: b[0], type: b[1], p: b[2] || {}, line: Array.isArray(b[0]) ? b[0][0] : (typeof b[0] === 'number' ? b[0] : 0) }));
  const secOfLine = i => TL.lines[i].sec;
  const SWs = id => SEC[id].start - 0.45;
  beats.forEach((b, j) => {
    b.t0 = j === 0 ? 0.25 : tAt(b.at) - 0.12; b.j = j;
    b.secStart = j > 0 && b.line === SEC[secOfLine(b.line)].lines[0] && beats[j - 1].line !== b.line;
  });
  beats.forEach((b, j) => {
    const nx = beats[j + 1];
    if (!nx) { b.t1 = CFG.tEnd + 0.6; b.nextLine = TL.lines.length; return; }
    b.nextLine = nx.line;
    b.t1 = secOfLine(nx.line) !== secOfLine(b.line) && nx.line === SEC[secOfLine(nx.line)].lines[0] ? SWs(secOfLine(nx.line)) : nx.t0 - 0.06;
  });
  beats.forEach(b => {
    const s = scene(b.t0, b.t1);
    const A = el('', { parent: s, cls: 'area' });
    const R = j => {
      if (b.p.rv) { const v = b.p.rv[Math.min(j, b.p.rv.length - 1)]; return v === 0 && b.t0 < 0.5 ? b.t0 : tAt(v) - 0.08; }
      if (j === 0) return b.t0 + 0.02;
      const span = b.nextLine - b.line;
      if (span > 1 && SEQ.has(b.type) && b.p.byLine !== false) return b.line + j < b.nextLine ? L(b.line + j) - 0.08 : L(b.nextLine - 1) + 0.6 + 0.4 * j;
      const caps = capOf[b.line] || [];
      return j < caps.length ? C(b.line, j) - 0.04 : (caps.length ? Math.min(E(b.line) - 0.2, C(b.line, caps.length - 1) + 0.55 * (j - caps.length + 1)) : b.t0 + .5 * j);
    };
    B[b.type](A, b.p, R);
    stampOn(A, b.p, b.t1);
    if (typeof META !== 'undefined' && META.montage && b.j > 0 && !b.secStart && !['cuts', 'grid'].includes(b.type)) {
      mFlash(s, b.t0 + .02, { x: 0, y: 0, a: .55, d: .12 });                  // 蒙太奇：同段落內換 beat 時白閃＋推近
      K(s, [[b.t0 + .02, { s: 1.045 }], [b.t0 + .34, { s: 1 }, 'out']]);
    }
  });
}

// ═════════ 蒙太奇剪輯元件（2026-10-17 加入）：快切鏡頭 cuts、分割畫面 grid、底片條 strip ═════════
// series.json 設 "montage": true 時，frame.js／layers.js 另外開啟：beat 之間白閃＋推近、底片顆粒、段落轉場改成連續硬切。
ICONS.folder = `<svg viewBox="0 0 240 190" width="250"><path d="M12 40 Q12 22 30 22 H92 L112 44 H210 Q228 44 228 62 V160 Q228 178 210 178 H30 Q12 178 12 160 Z" fill="#FFD23F" ${S8}/><path d="M12 72 H228" ${S6}/></svg>`;
ICONS.file = `<svg viewBox="0 0 200 240" width="200"><path d="M20 14 H130 L182 66 V226 H20 Z" fill="#fff" ${S8}/><path d="M130 14 V66 H182" fill="#DDEBFF" ${S8}/><path d="M48 112 H152 M48 146 H152 M48 180 H120" stroke="#9a96a0" stroke-width="9" stroke-linecap="round"/></svg>`;
const MCOL = ['#FFD23F', '#3D6BFF', '#FF5D4A', '#14B3A2', '#A58BFF', '#2BB673', '#FFFFFF', '#17171B'];
const mFg = c => ['#3D6BFF', '#FF5D4A', '#14B3A2', '#A58BFF', '#2BB673', '#17171B', '#3A3A44'].includes(String(c).toUpperCase()) ? '#fff' : '#17171B';
function mFlash(parent, t, o = {}) {                 // 白閃：切鏡頭的那一格
  const f = el('', { parent, x: o.x ?? -50, y: o.y ?? -236, w: o.w ?? 1080, h: o.h ?? 1920, z: o.z ?? 8, style: `background:${o.c || '#fff'};pointer-events:none` });
  K(f, [[t - ε, { o: 0 }], [t, { o: o.a ?? .85 }], [t + (o.d ?? .14), { o: 0 }, 'out']]);
  return f;
}
function mShot(it, j, n, o = {}) {                   // 一格鏡頭：色塊底、底片孔、鏡號、圖示、大字、副標
  const c = it.c || MCOL[(j + (o.off || 0)) % MCOL.length], fg = it.fg || mFg(c);
  return `<div class="mframe${o.holes === false ? ' nh' : ''}" style="width:${o.w}px;height:${o.h}px;background:${c};color:${fg}">${o.holes === false ? '' : '<i class="mholes t"></i><i class="mholes b"></i>'}
    ${n > 1 && o.tc !== false ? `<span class="mtc mono">SHOT ${String(j + 1).padStart(2, '0')}／${String(n).padStart(2, '0')}</span>` : ''}
    ${it.pre ? `<span class="chip ${fg === '#fff' ? 'white' : 'ink'}" style="font-size:${it.ps || o.ps || 38}px">${it.pre}</span>` : ''}
    ${it.icon ? `<div class="mico">${ICONS[it.icon]}</div>` : ''}
    <div class="big ${it.sans || o.sans ? 'mono' : 'serif'}" style="font-size:${it.s || o.s || 120}px;line-height:1.15">${it.t}</div>
    ${it.sub ? `<div class="msub" style="font-size:${it.ss || o.ss || 46}px">${it.sub}</div>` : ''}</div>`;
}
B.cuts = (A, p, R) => {                               // 快切：每個 item 一格鏡頭，甩鏡進場、慢慢推近，下一格硬切
  const n = p.items.length, W = p.w || 940, H = p.h || 900;
  p.items.forEach((it, j) => {
    const sh = div(mShot(it, j, n, { w: W, h: H, s: p.s, ss: p.ss, off: p.off || 0, tc: p.tc, sans: p.sans }), '', A, `position:absolute;left:${(980 - W) / 2}px;top:${(1010 - H) / 2}px;width:${W}px;height:${H}px`);
    const t0 = R(j), dir = j % 2 ? -1 : 1, rr = (p.tilt ?? 1.2) * (j % 2 ? 1 : -1);
    K(sh, [[t0 - ε, { o: 0, x: dir * 260, bl: 18, s: 1.12, r: rr * 2 }], [t0, { o: 1, x: dir * 260, bl: 18, s: 1.12, r: rr * 2 }],
           [t0 + .16, { x: 0, bl: 0, s: 1.05, r: rr }, 'out'], [t0 + 2.4, { s: 1.0 }, 'lin']]);
    if (j + 1 < n) { const t1 = R(j + 1); K(sh, [[t1 - ε, { o: 1 }], [t1, { o: 0 }, 'step']]); }
    if (j) mFlash(A, t0, { a: .7, d: .12 });
  });
};
B.grid = (A, p, R) => {                               // 分割畫面：2–4 格依序蓋上，可在 fat 時聚焦其中一格（其他變暗）
  const n = p.items.length;
  const lay = n === 2 ? [[0, 0, 980, 490], [0, 520, 980, 490]] : n === 3 ? [[0, 0, 980, 490], [0, 520, 480, 490], [500, 520, 480, 490]]
    : [[0, 0, 480, 490], [500, 0, 480, 490], [0, 520, 480, 490], [500, 520, 480, 490]];
  const tiles = p.items.map((it, j) => {
    const [x, y, w, h] = lay[j];
    const tl = div(mShot(it, j, n, { w, h, s: it.s || p.s || (w > 600 ? 104 : 84), ss: p.ss || 36, off: p.off || 0, holes: false, tc: false, sans: p.sans, ps: 32 }), '', A,
      `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px`);
    const t0 = R(j), rr = j % 2 ? 3 : -3;
    K(tl, [[t0 - ε, { o: 0, s: 1.3, r: rr }], [t0, { o: 1, s: 1.3, r: rr }], [t0 + .14, { s: 1, r: 0 }, 'out']]);
    mFlash(A, t0, { x, y, w, h, a: .8, d: .12, z: 9 });
    return tl;
  });
  const tl0 = R(Math.max(0, n - 1)) + .25;
  if (p.focus != null) {
    const tf = tAt(p.fat);
    tiles.forEach((tl, j) => { if (j === p.focus) K(tl, [[tf, { s: 1 }], [tf + .25, { s: 1.06 }, 'back']]); else K(tl, [[tf, { o: 1, s: 1 }], [tf + .25, { o: .22, s: .94 }]]); });
    const fr = tiles[p.focus].firstChild; tiles[p.focus].style.zIndex = 4;
    tick(tt => { fr.style.outline = tt >= tf ? '12px solid #FF5D4A' : 'none'; fr.style.outlineOffset = '6px'; }, tf - .2, 1e9);
  }
  if (p.label) pop(div(`<span class="chip cor" style="font-size:${p.lsz || 46}px">${p.label}</span>`, '', A, `position:absolute;left:0;width:980px;top:${p.ly ?? 472}px;z-index:10`),
    p.focus != null ? tAt(p.fat) + .15 : (p.lat != null ? tAt(p.lat) : tl0), null, { from: .4 });
};
B.strip = (A, p, R) => {                              // 底片條：一格一格滑到中央，目前那一格放大、加黃框
  const n = p.items.length, FW = p.fw || 300, GAP = 36, Y = p.y ?? 150;
  const col = j => p.items[j].c || MCOL[(j + (p.off || 0)) % 6];
  const band = div(`<div class="mstrip"><i class="mholes t"></i><i class="mholes b"></i><div class="mrow">${p.items.map((it, j) => `<div class="msf" style="width:${FW}px;background:${col(j)};color:${mFg(col(j))}"><span class="mtc mono">${String(j + 1).padStart(2, '0')}</span><div class="big ${it.sans || p.sans ? 'mono' : 'serif'}" style="font-size:${it.s || p.s || 64}px;line-height:1.15">${it.t}</div></div>`).join('')}</div></div>`, '', A,
    `position:absolute;left:-50px;top:${Y}px;width:1080px;height:460px`);
  const row = band.querySelector('.mrow'), frames = row.querySelectorAll('.msf');
  const T = p.items.map((_, j) => R(j)), cx = j => 120 + j * (FW + GAP) + FW / 2;
  const off = t => {
    if (t <= T[0]) return 540 - cx(0) + (T[0] - t) * 80;
    for (let j = 0; j < n - 1; j++) if (t <= T[j + 1]) return 540 - lerp(cx(j), cx(j + 1), EASE.io(prog(t, T[j + 1] - .32, T[j + 1])));
    return 540 - cx(n - 1) - (t - T[n - 1]) * 18;
  };
  pop(band, T[0], null, { from: .85 });
  let cur = -2;
  tick(tt => {
    row.style.transform = `translateX(${off(tt).toFixed(1)}px)`;
    let c = -1; T.forEach((t, j) => { if (tt >= t - .05) c = j; });
    if (c !== cur) { cur = c; frames.forEach((f, j) => f.classList.toggle('on', j === c)); }
  }, T[0] - .4, 1e9);
  if (p.bt) pop(div(`<div class="big serif" style="font-size:${p.bs || 96}px">${p.bt}</div>`, '', A, `position:absolute;left:0;width:980px;top:${Y + 560}px`), p.bat != null ? tAt(p.bat) : T[0] + .3, null, { from: .5 });
};
SEQ.add('cuts'); SEQ.add('grid'); SEQ.add('strip');

