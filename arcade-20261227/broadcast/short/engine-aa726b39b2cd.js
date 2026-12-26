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
  const o = p.title ? 1 : 0;                       // 有標題時：標題用 rv[0]，各數字依序用 rv[1]、rv[2]…
  if (p.title) pop(div(`<span class="chip ${p.tc || ''}" style="font-size:52px">${p.title}</span>`, '', A), R(0));
  (p.items).forEach((it, j) => {
    const box = div(`<div class="panel" style="padding:20px 40px;min-width:700px"><div class="sm" style="color:#55525a;font-size:40px">${it.label}</div><div class="mono" style="font-size:${it.s || 150}px;font-weight:700;line-height:1.05;color:${it.c || 'var(--ink)'}">${it.v}</div>${it.sub ? `<div class="sm">${it.sub}</div>` : ''}</div>`, '', A);
    pop(box, R(j + o), null, { from: .5 });
    if (j < p.items.length - 1 && p.arrow) pop(div(`<div style="font-size:70px;line-height:.6">⬇</div>`, '', A), R(j + o + 1) - .1);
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
    b.t0 = j === 0 ? -0.4 : tAt(b.at) - 0.12; b.j = j;   // 第一個畫面在第 0 格就已完整出現（縮圖與 MP4 首格不會空白）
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

// ═════════ 插畫素材包 ILLU  v1.0（2026-10-19）═════════
// 用法：ILLU.<名稱>(opts) 回傳一段 <svg>（寬度 100%，依外框縮放）。
// 風格規則：外框 5px 墨色 #17171B（最外圈輪廓 7px）、一層陰影（深一階的色塊或 rgba(23,23,27,.12)）、白色小高光、細節線 2.5–3px。
// 可動畫的部件一律以 class="i-*" 標示，部件本身不帶 transform 屬性（位置由外層 <g> 負責），可直接交給 engine.js 的 K() 做關鍵影格。
// 部件清單與建議用法見 assets/README.md。
const ILLU = (() => {
  const K = '#17171B', SH = 'rgba(23,23,27,.12)', SHD = 'rgba(23,23,27,.16)', GR = '#8E8A96', LN = '#CFC9BE';
  const C = {
    yel: '#FFD23F', yel2: '#E9B51E', cor: '#FF5D4A', cor2: '#D9412F', teal: '#14B3A2', teal2: '#0C8C7E', blue: '#3D6BFF', blue2: '#2849C9',
    pink: '#FF9DBB', lil: '#A58BFF', lil2: '#8264E3', grn: '#2BB673', grn2: '#1C8D56', sky: '#DDEBFF', sky2: '#B8CFF2', paper: '#F4EFE5',
    paper2: '#E6DDCB', wood: '#D9A86C', wood2: '#B07D45', skin: '#F2C9A0', skin2: '#DDAB7F', dark: '#3A3A44', gray: '#C9C6CF', water: '#7FC8FF',
  };
  const SKINS = ['#F2C9A0', '#E3AE82', '#C98E62', '#F7D9BC'];
  const sw = (w, c = K) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const O = sw(5), OO = sw(7), T = sw(3), T4 = sw(4);
  const FS = 'font-family="Noto Sans TC,Noto Sans CJK TC,PingFang TC,Microsoft JhengHei,sans-serif"';
  const FR = 'font-family="Noto Serif TC,Noto Serif CJK TC,Songti TC,PMingLiU,serif"';
  const FM = 'font-family="Space Grotesk,Noto Sans TC,Noto Sans CJK TC,sans-serif"';
  let N = 0; const uid = p => `il-${p}-${++N}`;
  const f1 = v => Math.round(v * 10) / 10;
  const tx = (x, y, t, s = 24, o = {}) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="${o.a || 'middle'}" fill="${o.c || K}" font-weight="${o.w || 900}" ${o.f || FS}${o.r ? ` transform="rotate(${o.r} ${x} ${y})"` : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.op ? ` opacity="${o.op}"` : ''}>${t}</text>`;
  const sh = (cx, cy, rx, ry = 14) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${SH}"/>`;
  const bar = (x, y, w, h = 9, c = LN) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${c}"/>`;
  const lines = (x, y, ws, g = 22, h = 9, c = LN) => ws.map((w, i) => w ? bar(x, y + i * g, w, h, c) : '').join('');
  const limb = (d, c, w = 16, ow = 5) => `<path d="${d}" fill="none" ${sw(w + ow * 2)}/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hl = (d, w = 5, op = .85) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
  const P = (d, fill, st = O, ex = '') => `<path d="${d}" fill="${fill}" ${st}${ex}/>`;
  const R = (x, y, w, h, rx, fill, st = O, ex = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${st}${ex}/>`;
  const FB = 'style="transform-box:fill-box;transform-origin:50% 50%"', FBB = 'style="transform-box:fill-box;transform-origin:50% 100%"', FBL = 'style="transform-box:fill-box;transform-origin:0% 50%"';
  const star4 = (x, y, r, c = C.yel) => P(`M${x} ${y - r} Q${x + r * .18} ${y - r * .18} ${x + r} ${y} Q${x + r * .18} ${y + r * .18} ${x} ${y + r} Q${x - r * .18} ${y + r * .18} ${x - r} ${y} Q${x - r * .18} ${y - r * .18} ${x} ${y - r}Z`, c, sw(3));
  const star5 = (x, y, r, c = C.yel, st = sw(3.5)) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + f1(x + rr * Math.cos(a)) + ' ' + f1(y + rr * Math.sin(a)); } return P(d + 'Z', c, st); };
  const chip = (x, y, t, s = 18, fill = '#fff', c = K, o = {}) => { const w = Math.round([...t].reduce((a, ch) => a + (/[\x00-\x7F]/.test(ch) ? .58 : 1), 0) * s + s * 1.3); const h = Math.round(s * 1.9); return R(f1(x - w / 2), f1(y - h / 2), w, h, h / 2, fill, o.st || T4) + tx(x, f1(y + s * .36), t, s, { c, f: o.f }); };
  const svg = (name, vb, body, label) => `<svg class="illu illu-${name}" viewBox="${vb}" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}" style="overflow:visible;display:block">${body}</svg>`;
  // 雲朵／煙霧：先畫粗外框再蓋白底，得到聯集輪廓
  const puff = (cs, fill = '#fff', w = 5) => cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + w}" fill="${K}"/>`).join('') + cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
  const arrowHead = (x, y, ang, c, s = 16) => { const a = ang * Math.PI / 180, p = (d, k) => [f1(x + Math.cos(a + d) * k), f1(y + Math.sin(a + d) * k)]; const [x1, y1] = p(Math.PI - .5, s), [x2, y2] = p(Math.PI + .5, s); return P(`M${x} ${y} L${x1} ${y1} L${x2} ${y2}Z`, c, sw(3)); };

  // ───────── 人物零件 ─────────
  function head(cx, cy, r, o = {}) {
    const sk = o.skin || C.skin, h = o.hair || '#2B2422', st = o.style || 'short', lx = (o.look || 0) * r, w = o.w || 5, S = sw(w);
    const X = k => f1(cx + r * k), Y = k => f1(cy + r * k);
    let back = '', front = '';
    if (st === 'long') back = P(`M${X(-1.08)} ${Y(0)} Q${X(-1.2)} ${Y(1.4)} ${X(-.3)} ${Y(1.32)} H${X(.3)} Q${X(1.2)} ${Y(1.4)} ${X(1.08)} ${Y(0)}Z`, h, S);
    if (st === 'bob') back = P(`M${X(-1.1)} ${Y(-.1)} V${Y(.72)} Q${X(-1.1)} ${Y(.95)} ${X(-.8)} ${Y(.95)} H${X(.8)} Q${X(1.1)} ${Y(.95)} ${X(1.1)} ${Y(.72)} V${Y(-.1)}Z`, h, S);
    if (st === 'bun') back = `<circle cx="${X(0)}" cy="${Y(-1.08)}" r="${f1(r * .42)}" fill="${h}" ${S}/>`;
    if (st === 'short' || st === 'bun' || st === 'spiky') {
      front = st === 'spiky'
        ? P(`M${X(-1)} ${Y(.08)} L${X(-1.06)} ${Y(-.62)} L${X(-.62)} ${Y(-.86)} L${X(-.52)} ${Y(-1.28)} L${X(-.08)} ${Y(-1.04)} L${X(.24)} ${Y(-1.36)} L${X(.52)} ${Y(-1)} L${X(.98)} ${Y(-1.08)} L${X(.92)} ${Y(-.6)} L${X(1.06)} ${Y(-.18)} L${X(1)} ${Y(.08)} Q${X(.55)} ${Y(-.48)} ${X(0)} ${Y(-.44)} Q${X(-.6)} ${Y(-.48)} ${X(-1)} ${Y(.08)}Z`, h, S)
        : P(`M${X(-1)} ${Y(.06)} C${X(-1.02)} ${Y(-1.36)} ${X(1.02)} ${Y(-1.36)} ${X(1)} ${Y(.06)} Q${X(.72)} ${Y(-.56)} ${X(.06)} ${Y(-.52)} Q${X(-.62)} ${Y(-.46)} ${X(-1)} ${Y(.06)}Z`, h, S);
    } else if (st === 'long' || st === 'bob') {
      front = P(`M${X(-1.06)} ${Y(.3)} C${X(-1.12)} ${Y(-1.42)} ${X(1.12)} ${Y(-1.42)} ${X(1.06)} ${Y(.3)} Q${X(.84)} ${Y(-.4)} ${X(.06)} ${Y(-.46)} Q${X(-.8)} ${Y(-.4)} ${X(-1.06)} ${Y(.3)}Z`, h, S);
    } else if (st === 'side') {
      front = P(`M${X(-.98)} ${Y(.3)} Q${X(-1.14)} ${Y(-.4)} ${X(-.66)} ${Y(-.66)} Q${X(-.76)} ${Y(-.16)} ${X(-.8)} ${Y(.34)}Z`, h, S) + P(`M${X(.98)} ${Y(.3)} Q${X(1.14)} ${Y(-.4)} ${X(.66)} ${Y(-.66)} Q${X(.76)} ${Y(-.16)} ${X(.8)} ${Y(.34)}Z`, h, S)
        + `<path d="M${X(-.3)} ${Y(-.92)} Q${X(0)} ${Y(-1.12)} ${X(.3)} ${Y(-.92)}" fill="none" ${sw(w * .7, h)}/>`;
    }
    const er = Math.max(2.4, r * .085), ey = Y(.12), ex = r * .36;
    const eyes = [-1, 1].map(s => `<ellipse cx="${f1(cx + s * ex + lx)}" cy="${ey}" rx="${f1(er * .9)}" ry="${f1(er * 1.25)}" fill="${K}"/><circle cx="${f1(cx + s * ex + lx + er * .3)}" cy="${f1(ey - er * .45)}" r="${f1(er * .38)}" fill="#fff"/>`).join('');
    const blush = [-1, 1].map(s => `<ellipse cx="${f1(cx + s * r * .6 + lx * .6)}" cy="${Y(.42)}" rx="${f1(r * .15)}" ry="${f1(r * .085)}" fill="${C.pink}" opacity=".6"/>`).join('');
    const mouth = o.mouth === 'o' ? `<ellipse cx="${f1(cx + lx)}" cy="${Y(.52)}" rx="${f1(r * .12)}" ry="${f1(r * .11)}" fill="#7A1F2B" ${sw(w * .6)}/>`
      : o.mouth === 'flat' ? `<path d="M${f1(cx - r * .16 + lx)} ${Y(.5)} H${f1(cx + r * .16 + lx)}" ${sw(w * .65)}/>`
        : `<path d="M${f1(cx - r * .2 + lx)} ${Y(.42)} Q${f1(cx + lx)} ${Y(.62)} ${f1(cx + r * .2 + lx)} ${Y(.42)}" fill="none" ${sw(w * .65)}/>`;
    const gl = o.glasses ? [-1, 1].map(s => `<circle cx="${f1(cx + s * ex + lx)}" cy="${ey}" r="${f1(r * .22)}" fill="#fff" fill-opacity=".25" ${sw(w * .55)}/>`).join('') + `<path d="M${f1(cx - ex + r * .22 + lx)} ${ey} H${f1(cx + ex - r * .22 + lx)}" ${sw(w * .55)}/>` : '';
    return back + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${sk}" ${S}/>` + front + eyes + blush + mouth + gl;
  }
  // 半身像（正面）：以腳底中點 (x,y) 為基準，s 為縮放；o.raise 舉手、o.shirt 衣色、o.tie 領帶
  function bust(x, y, s, o = {}) {
    const w = f1((o.w || 5) / s), S = sw(w), c = o.shirt || C.blue, sk = o.skin || C.skin;
    let g = '';
    if (o.raise) g += `<g class="i-raise">` + limb('M24 -40 Q50 -70 42 -112', c, 15, w) + `<circle cx="42" cy="-120" r="12" fill="${sk}" ${S}/></g>`;
    g += R(-9, -62, 18, 16, 3, sk, S);
    g += P('M-40 0 V-18 Q-40 -50 -10 -52 H10 Q40 -50 40 -18 V0Z', c, S);
    g += `<path d="M18 -49 Q37 -44 38 -20 V-3 H25 Q27 -30 18 -49Z" fill="${SHD}"/>`;
    g += P('M-11 -51 L0 -36 L11 -51', '#fff', sw(w * .8));
    if (o.tie) g += P('M-4 -40 H4 L7 -14 L0 -6 L-7 -14Z', o.tie, sw(w * .7));
    g += head(0, -84, 27, { ...o, w });
    return `<g transform="translate(${x} ${y}) scale(${s})">${g}</g>`;
  }
  // 背影
  function backBust(x, y, s, o = {}) {
    const w = f1(5 / s), S = sw(w), c = o.shirt || C.blue, sk = o.skin || C.skin, h = o.hair || '#2B2422';
    let g = '';
    if (o.raise) g += limb('M-24 -40 Q-50 -70 -42 -112', c, 15, w) + `<circle cx="-42" cy="-120" r="12" fill="${sk}" ${S}/>`;
    g += P('M-40 0 V-18 Q-40 -50 -10 -52 H10 Q40 -50 40 -18 V0Z', c, S);
    g += `<path d="M18 -49 Q37 -44 38 -20 V-3 H25 Q27 -30 18 -49Z" fill="${SHD}"/>`;
    g += `<ellipse cx="-27" cy="-80" rx="6" ry="9" fill="${sk}" ${S}/><ellipse cx="27" cy="-80" rx="6" ry="9" fill="${sk}" ${S}/>`;
    g += `<circle cx="0" cy="-84" r="27" fill="${h}" ${S}/>` + `<path d="M-14 -100 Q-4 -108 8 -104" fill="none" stroke="#fff" stroke-width="${w * .8}" stroke-linecap="round" opacity=".35"/>`;
    return `<g transform="translate(${x} ${y}) scale(${s})">${g}</g>`;
  }
  // 手：袖口在 (x,y)，掌心朝 ang 方向（度）；o.from 由畫面外伸入的手臂起點
  function hand(x, y, ang, sleeve, o = {}) {
    let g = '';
    if (o.from) g += limb(`M${o.from[0]} ${o.from[1]} ${o.q ? `Q${o.q[0]} ${o.q[1]} ` : 'L'}${x} ${y}`, sleeve, o.aw || 26);
    const sk = o.skin || C.skin;
    g += `<g transform="translate(${x} ${y}) rotate(${ang + 90})"><ellipse cx="-15" cy="-19" rx="6" ry="11" transform="rotate(-32 -15 -19)" fill="${sk}" ${O}/>`
      + P('M-14 0 V-37 A3.25 3.25 0 0 1 -7.5 -37 V-43 A3.25 3.25 0 0 1 -1 -43 V-41 A3.25 3.25 0 0 1 5.5 -41 V-35 A3.25 3.25 0 0 1 12 -35 V-14 Q14 -4 11 0Z', sk)
      + `<path d="M-7.5 -37 V-27 M-1 -41 V-27 M5.5 -35 V-27" fill="none" ${sw(3)}/>` + R(-16, -5, 30, 12, 3, '#fff') + `</g>`;
    return g;
  }
  // 小人（坐在桌前，面向右側）：外包工作室用
  function mini(x, y, shirt, hair, sk = C.skin, flip = false) {
    const S = sw(3.5);
    const g = `<path d="M${x - 13} ${y} V${y - 18} Q${x - 13} ${y - 30} ${x} ${y - 30} Q${x + 13} ${y - 30} ${x + 13} ${y - 18} V${y}Z" fill="${shirt}" ${S}/>`
      + `<circle cx="${x}" cy="${y - 41}" r="12" fill="${sk}" ${S}/><path d="M${x - 12.5} ${y - 41} A12.5 12.5 0 0 1 ${x + 12.5} ${y - 41} Q${x + 4} ${y - 47} ${x - 12.5} ${y - 41}Z" fill="${hair}" ${S}/>`
      + `<circle cx="${x + 6}" cy="${y - 39}" r="2" fill="${K}"/>`
      + `<path d="M${x + 4} ${y - 18} L${x + 22} ${y - 14}" ${sw(7, shirt)}/>`
      + R(x + 14, y - 12, 50, 8, 2, C.wood, S) + `<path d="M${x + 20} ${y - 4} V${y} M${x + 58} ${y - 4} V${y}" ${S}/>`
      + P(`M${x + 24} ${y - 12} L${x + 32} ${y - 40} H${x + 62} L${x + 56} ${y - 12}Z`, '#fff', S) + `<path d="M${x + 36} ${y - 32} H${x + 54} M${x + 34} ${y - 24} H${x + 50}" ${sw(2.5, GR)}/>`;
    return flip ? `<g transform="translate(${2 * x} 0) scale(-1 1)">${g}</g>` : g;
  }
  // 蘋果外形（以 (cx,cy) 為中心）
  const appleD = (cx, cy, s = 1) => { const X = v => f1(cx + v * s), Y = v => f1(cy + v * s); return `M${X(0)} ${Y(-70)} C${X(-40)} ${Y(-100)} ${X(-100)} ${Y(-80)} ${X(-98)} ${Y(-10)} C${X(-96)} ${Y(60)} ${X(-50)} ${Y(110)} ${X(0)} ${Y(95)} C${X(50)} ${Y(110)} ${X(96)} ${Y(60)} ${X(98)} ${Y(-10)} C${X(100)} ${Y(-80)} ${X(40)} ${Y(-100)} ${X(0)} ${Y(-70)}Z`; };
  const leaf = (cx, cy) => limb(`M${cx} ${cy - 68} Q${cx + 2} ${cy - 92} ${cx + 12} ${cy - 106}`, C.wood2, 7) + P(`M${cx + 8} ${cy - 90} Q${cx + 40} ${cy - 120} ${cx + 66} ${cy - 96} Q${cx + 38} ${cy - 74} ${cx + 8} ${cy - 90}Z`, C.grn) + `<path d="M${cx + 14} ${cy - 90} Q${cx + 40} ${cy - 98} ${cx + 58} ${cy - 96}" fill="none" ${sw(2.5)}/>`;
  const gel = (x, y, r, c, hi = true) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${c}" ${sw(3)}/>` + (hi ? `<circle cx="${f1(x - r * .35)}" cy="${f1(y - r * .35)}" r="${f1(r * .28)}" fill="#fff" opacity=".85"/>` : '');
  const fileIcon = (x, y, s = 1, band = C.sky) => `<g transform="translate(${x} ${y}) scale(${s})">` + P('M0 0 H30 L44 14 V56 H0Z', '#fff', sw(4 / s)) + P('M30 0 V14 H44', band, sw(4 / s)) + `<path d="M9 28 H35 M9 38 H35 M9 48 H26" ${sw(3 / s, GR)}/></g>`;

  const I = {};

  // ───────── 1. 商業報紙與雜誌 ─────────
  I.newspaper = (o = {}) => svg('newspaper', '0 0 640 480', [
    sh(330, 450, 270, 16),
    `<g transform="rotate(-10 200 250)">` + R(60, 80, 280, 340, 12, C.blue, OO) + R(80, 100, 150, 70, 8, C.blue2, 'stroke="none"') + tx(155, 150, '月刊', 44, { c: '#fff', f: FR })
      + `<circle cx="140" cy="340" r="44" fill="${C.yel}" ${O}/>` + tx(140, 351, '特刊', 28) + lines(84, 200, [92, 70, 84], 22, 11, 'rgba(255,255,255,.55)') + `</g>`,
    `<g transform="rotate(8 470 240)">` + R(330, 70, 250, 330, 6, C.paper2, OO) + `<path d="M350 112 H560 M350 120 H560" ${sw(3)}/>` + lines(500, 140, [56, 48, 56, 40, 56, 50, 30], 20, 8, '#BDB4A2') + `</g>`,
    `<g class="i-front">` + R(190, 100, 320, 330, 6, '#fff', OO),
    `<rect x="350" y="103" width="157" height="324" fill="${K}" opacity=".045"/>`,
    tx(350, 152, '商業週報', 40, { f: FR }),
    tx(214, 175, '2026．10．19', 14, { a: 'start', c: GR, w: 700, f: FM }), tx(486, 175, '第 512 期', 14, { a: 'end', c: GR, w: 700 }),
    `<path d="M212 186 H488 M212 193 H488" ${sw(3)}/>`,
    R(214, 208, 272, 22, 5, K, 'stroke="none"'), R(214, 238, 196, 22, 5, K, 'stroke="none"'), R(420, 238, 40, 22, 5, C.cor, 'stroke="none"'),
    R(214, 276, 136, 100, 6, C.sky, T4), `<path d="M226 360 L254 334 L280 344 L308 306 L338 318" fill="none" ${sw(5, C.cor)}/>`, `<circle cx="308" cy="306" r="5" fill="${C.cor}" ${sw(3)}/>`,
    `<path d="M226 364 V292" ${sw(2.5, GR)}/>`,
    lines(366, 280, [120, 104, 120, 92, 114], 19, 8), lines(214, 394, [136, 104], 19, 8), lines(366, 394, [120, 82], 19, 8),
    `<path d="M350 104 V428" stroke="${K}" stroke-width="2" stroke-dasharray="6 8" opacity=".3"/>`,
    hl('M204 116 H260', 5, .9) + `</g>`,
    // 咖啡杯
    `<g class="i-cup"><ellipse cx="566" cy="436" rx="62" ry="12" fill="#fff" ${O}/>`,
    limb('M600 364 Q628 364 626 388 Q624 410 596 408', C.cor, 8),
    P('M526 350 H606 L598 420 Q596 430 584 430 H548 Q536 430 534 420Z', C.cor),
    `<path d="M586 354 H604 L597 420 Q595 428 586 428Z" fill="${C.cor2}" opacity=".55"/>`,
    `<ellipse cx="566" cy="352" rx="40" ry="7" fill="#6B4226" ${sw(3)}/>` + hl('M542 368 L546 410', 5, .7) + `</g>`,
    `<path class="i-steam" d="M552 330 Q542 316 552 304 T552 278 M578 330 Q568 316 578 304 T578 282" fill="none" ${sw(4, GR)} opacity=".7"/>`,
  ].join(''), '商業報紙與雜誌');

  // ───────── 2. 長個案（厚裝訂本＋附件頁籤＋附件圖表）─────────
  I.longcase = (o = {}) => {
    const ed = []; for (let k = 1; k <= 4; k++) { const d = f1(k * 4.4); ed.push(`M${470 + d} ${62 + d} V${442 + d} M${150 + d} ${442 + d} H${470 + d}`); }
    return svg('longcase', '0 0 640 500', [
      sh(340, 474, 250, 16),
      P('M470 62 L492 84 V464 H172 L150 442 H470Z', '#fff', O), `<path d="${ed.join(' ')}" ${sw(2, '#B9B2A4')}/>`,
      ...[[104, C.yel, '附件1'], [170, C.teal, '附件2'], [236, C.pink, '附件3']].map(([y, c, t]) => `<g class="i-tab">${R(440, y, 104, 46, 9, c)}${tx(510, y + 30, t, 16, { c: c === C.teal ? '#fff' : K })}</g>`),
      R(150, 62, 320, 380, 8, '#fff', 'stroke="none"'),
      P('M150 70 Q150 62 158 62 H462 Q470 62 470 70 V150 H150Z', C.teal, 'stroke="none"'),
      R(150, 62, 30, 380, 8, C.dark, 'stroke="none"'), `<path d="M165 86 V420" stroke="#fff" stroke-width="3" stroke-dasharray="10 12" opacity=".7"/>`,
      R(150, 62, 320, 380, 8, 'none', OO), `<path d="M180 150 H470 M180 62 V442" ${O}/>`,
      tx(318, 118, '個案研究', 38, { c: '#fff', f: FR }), hl('M196 78 H290', 4, .45),
      `<circle cx="438" cy="150" r="28" fill="${C.cor}" ${O}/>` + tx(438, 150, '28', 20, { c: '#fff', f: FM }) + tx(438, 168, '頁', 12, { c: '#fff' }),
      R(206, 174, 92, 32, 16, C.yel, T) + tx(252, 196, '教學個案', 16),
      R(206, 224, 226, 20, 5, K, 'stroke="none"'), R(206, 254, 164, 20, 5, K, 'stroke="none"'),
      lines(206, 296, [236, 200, 220, 170], 22, 8),
      tx(206, 420, '編號 2026-07', 16, { a: 'start', c: GR, w: 700 }),
      `<g transform="rotate(5 500 364)"><g class="i-exhibit">` + R(420, 302, 180, 140, 8, SHD, 'stroke="none"') + R(410, 292, 180, 140, 8, '#fff', OO)
      + tx(426, 320, '附件 3', 16, { a: 'start' }) + `<circle cx="566" cy="314" r="6" fill="${C.cor}"/>`
      + `<path d="M428 414 H574 M428 414 V334" ${sw(3)}/>`
      + R(440, 380, 20, 34, 2, C.blue, T) + R(468, 362, 20, 52, 2, C.teal, T) + R(496, 346, 20, 68, 2, C.yel, T) + R(524, 368, 20, 46, 2, C.cor, T)
      + `<path d="M450 370 L478 352 L506 336 L534 358" fill="none" ${sw(3)} stroke-dasharray="2 7"/></g></g>`,
    ].join(''), '長個案文件');
  };

  // ───────── 3. 短個案（雜誌跨頁）─────────
  I.shortcase = (o = {}) => svg('shortcase', '0 0 680 460', [
    sh(340, 444, 300, 14),
    P('M56 92 Q200 74 340 100 Q480 74 624 92 V428 Q480 410 340 434 Q200 410 56 428Z', C.paper2),
    P('M60 84 Q200 66 340 92 V424 Q200 400 60 418Z', '#fff', 'stroke="none"'), P('M340 92 Q480 66 620 84 V418 Q480 400 340 424Z', '#fff', 'stroke="none"'),
    `<path d="M292 86 Q320 88 340 92 V424 Q320 420 292 418Z" fill="${SH}"/><path d="M340 92 Q360 88 388 86 V418 Q360 420 340 424Z" fill="${K}" opacity=".05"/>`,
    R(84, 106, 92, 30, 15, C.cor, 'stroke="none"') + tx(130, 127, '封面故事', 16, { c: '#fff' }),
    tx(84, 190, '接班風暴', 50, { a: 'start', f: FR }), R(84, 204, 110, 8, 4, C.cor, 'stroke="none"'),
    lines(84, 222, [196], 18, 7),
    `<g class="i-bubble-1">` + P('M84 250 Q84 240 94 240 H178 Q188 240 188 250 V278 Q188 288 178 288 H146 L134 304 L132 288 H94 Q84 288 84 278Z', C.sky, T4) + tx(136, 272, '我來接', 18) + `</g>`,
    `<g class="i-bubble-2">` + P('M204 254 Q204 244 214 244 H298 Q308 244 308 254 V282 Q308 292 298 292 H268 L258 308 L252 292 H214 Q204 292 204 282Z', '#FFE4DE', T4) + tx(256, 276, '再等等', 18) + `</g>`,
    bust(134, 414, .74, { shirt: C.blue, style: 'short', look: .18 }), bust(258, 414, .74, { shirt: C.dark, style: 'side', hair: '#A9A5AE', glasses: true, look: -.18, tie: C.cor }),
    tx(364, 126, '個案現場', 14, { a: 'start', c: GR }), lines(364, 140, [230, 210, 230, 190, 224, 160], 19, 8),
    `<g class="i-inset">` + R(366, 268, 226, 128, 12, C.paper, T4) + tx(382, 292, '人物關係', 15, { a: 'start' })
    + `<path d="M420 350 L482 314 L548 352 M420 350 L548 352" fill="none" ${sw(3)}/>` + `<path d="M476 344 l8 -6 l-2 7 l8 -5" fill="none" ${sw(3, C.cor)}/>`
    + [[420, 350, C.blue], [482, 314, C.cor], [548, 352, C.teal]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="17" fill="${c}" ${T4}/><circle cx="${x - 5}" cy="${y - 2}" r="2.2" fill="${K}"/><circle cx="${x + 5}" cy="${y - 2}" r="2.2" fill="${K}"/><path d="M${x - 5} ${y + 5} Q${x} ${y + 9} ${x + 5} ${y + 5}" fill="none" ${sw(2.2)}/>`).join('') + `</g>`,
    `<path d="M60 84 Q200 66 340 92 Q480 66 620 84 V418 Q480 400 340 424 Q200 400 60 418Z" fill="none" ${OO}/><path d="M340 92 V424" ${O}/>`,
    tx(80, 408, '12', 12, { c: GR, f: FM, a: 'start' }), tx(600, 408, '13', 12, { c: GR, f: FM, a: 'end' }),
  ].join(''), '短個案雜誌跨頁');

  // ───────── 4. 教學指引 ─────────
  I.teachnote = (o = {}) => {
    const cid = uid('tn'), rows = [0, 1, 2, 3, 4].map(i => { const y = 176 + i * 56, on = i < 3; return R(158, y, 32, 32, 7, on ? C.yel : '#fff', O) + (on ? `<path d="M165 ${y + 16} L172 ${y + 24} L184 ${y + 8}" fill="none" ${sw(5, C.cor)}/>` : '') + bar(206, y + 6, [200, 170, 214, 150, 190][i], 10) + ([120, 90, 140, 0, 0][i] ? bar(206, y + 23, [120, 90, 140][i], 7, '#E5E0D7') : ''); }).join('');
    return svg('teachnote', '0 0 600 520', [
      sh(300, 492, 220, 14),
      `<g transform="rotate(6 300 260)">` + R(150, 60, 300, 400, 10, C.paper2, O) + `</g>`,
      R(130, 44, 320, 420, 12, '#fff', 'stroke="none"'), P('M130 56 Q130 44 142 44 H438 Q450 44 450 56 V112 H130Z', C.teal, 'stroke="none"'),
      R(130, 44, 320, 420, 12, 'none', OO), `<path d="M130 112 H450" ${O}/>`,
      tx(290, 91, '教學指引', 34, { c: '#fff' }), hl('M148 58 H220', 4, .45),
      `<path d="M394 20 V84 Q394 98 406 98 Q418 98 418 84 V34 Q418 26 411 26 Q404 26 404 34 V78" fill="none" ${sw(5, '#6E6A78')}/>`,
      tx(158, 148, '討論問題與板書規劃', 18, { a: 'start', c: GR, w: 700 }), rows,
      `<g class="i-lens"><clipPath id="${cid}"><circle cx="440" cy="380" r="60"/></clipPath>`
      + limb('M486 428 L536 478', C.dark, 20)
      + `<g clip-path="url(#${cid})"><rect x="370" y="310" width="140" height="140" fill="#fff"/>` + bar(352, 392, 220, 20) + star5(456, 352, 26) + `</g>`
      + `<circle cx="440" cy="380" r="62" fill="${C.sky}" fill-opacity=".35" ${OO}/><circle cx="440" cy="380" r="50" fill="none" stroke="#fff" stroke-width="4" opacity=".55"/>`
      + hl('M400 352 Q410 332 430 328', 7, .9) + `</g>`,
    ].join(''), '教學指引文件');
  };

  // ───────── 5. 個案討論教室（U 型座位）─────────
  I.classroom = (o = {}) => {
    const st = [
      [130, 262, { shirt: C.cor, style: 'bob', hair: '#2B2422', look: .25 }], [111, 342, { shirt: C.yel, style: 'short', hair: '#5A3A2A', look: .25, raise: true, skin: SKINS[1] }], [92, 422, { shirt: C.lil, style: 'long', hair: '#3B2A22', look: .25, skin: SKINS[3] }],
      [550, 262, { shirt: C.teal, style: 'spiky', hair: '#2B2422', look: -.25, raise: true, skin: SKINS[2] }], [569, 342, { shirt: C.blue, style: 'bun', hair: '#8A5A3C', look: -.25 }], [588, 422, { shirt: C.grn, style: 'side', hair: '#6E6A78', look: -.25, glasses: true, skin: SKINS[1] }],
    ];
    const tents = [[150, 238, C.cor], [131, 318, C.yel], [113, 398, C.lil], [506, 238, C.teal], [523, 318, C.blue], [541, 398, C.grn]].map(([x, y, c]) => P(`M${x} ${y} L${x + 6} ${y - 18} H${x + 28} L${x + 34} ${y}Z`, '#fff', sw(3)) + `<path d="M${x + 9} ${y - 9} H${x + 25}" ${sw(3, c)}/>`).join('');
    const planks = [140, 230, 320, 410, 500].map((xt, i) => `M${xt} 160 L${[60, 190, 320, 450, 590][i]} 500`).join(' ');
    const prof = `<g transform="translate(340 328)">` + R(-20, -40, 16, 40, 5, C.dark, sw(4)) + R(4, -40, 16, 40, 5, C.dark, sw(4)) + `<ellipse cx="-13" cy="0" rx="12" ry="6" fill="${K}"/><ellipse cx="13" cy="0" rx="12" ry="6" fill="${K}"/></g>`
      + bust(340, 294, .7, { shirt: '#fff', style: 'short', hair: '#3B3B48', tie: C.blue, glasses: true });
    return svg('classroom', '0 0 680 520', [
      P('M110 160 H570 L650 500 H30Z', '#EFE3CC', O), `<path d="${planks}" ${sw(3)} opacity=".08"/>`,
      R(190, 40, 300, 114, 8, '#2F5D50', OO), `<path d="M212 62 H468" stroke="#fff" stroke-width="2" opacity=".15"/>`,
      tx(310, 96, '決策是什麼？', 26, { c: '#fff' }), `<path d="M222 120 H330 M222 136 H296" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>`,
      `<circle cx="428" cy="116" r="17" fill="none" stroke="#fff" stroke-width="3" opacity=".75"/><path d="M445 116 H466 M458 108 L466 116 L458 124" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/>`,
      R(198, 154, 284, 10, 4, C.wood, sw(4)),
      prof,
      ...st.map(([x, y, op], i) => `<g class="i-st${i + 1}">${bust(x, y, .74, op)}</g>`),
      P('M168 175 L108 430 H572 L512 175 H468 L520 386 H160 L212 175Z', C.wood, OO),
      P('M108 430 H572 V448 H108Z', C.wood2, O), hl('M200 186 L156 372', 4, .5), hl('M480 186 L524 372', 4, .5),
      tents,
      `<g class="i-st7">${backBust(250, 512, .72, { shirt: C.pink, hair: '#2B2422' })}</g>`, `<g class="i-st8">${backBust(430, 512, .72, { shirt: C.blue2, hair: '#5A3A2A', raise: true, skin: SKINS[2] })}</g>`,
    ].join(''), 'U 型個案討論教室');
  };

  // ───────── 6. 舉手表決長條 ─────────
  I.votebars = (o = {}) => {
    const v = o.v || [.42, .86, .3], cols = [C.blue, C.cor, C.teal], sl = [C.yel, C.lil, C.grn], ks = ['a', 'b', 'c'];
    const bars = v.map((k, i) => {
      const x = 122 + i * 130, h = Math.max(8, Math.round(k * 200)), y = 370 - h, cx = x + 48;
      return `<g class="i-bar-${ks[i]}" ${FBB}>` + R(x, y, 96, h, 6, cols[i], 'stroke="none"') + `<rect x="${x + 70}" y="${y}" width="26" height="${h}" fill="${SHD}"/>` + (h > 30 ? hl(`M${x + 14} ${y + 14} V${y + Math.min(h - 14, 70)}`, 6, .5) : '') + R(x, y, 96, h, 6, 'none', O) + `</g>`
        + `<g class="i-hand-${ks[i]}">` + hand(cx, y - 26, -90, sl[i], { from: [cx, y + 2], aw: 20 }) + `</g>`
        + `<circle cx="${cx}" cy="402" r="20" fill="${C.paper}" ${T4}/>` + tx(cx, 410, ks[i], 24, { f: FM });
    }).join('');
    return svg('votebars', '0 0 600 470', [
      R(68, 50, 488, 400, 20, SH, 'stroke="none"'), R(56, 38, 488, 400, 20, '#fff', OO),
      tx(300, 84, '舉手表決', 26), `<path d="M100 150 H500 M100 220 H500 M100 290 H500" stroke="#E6E1D8" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>`,
      bars, `<path d="M96 370 H504" ${O}/>`,
    ].join(''), '舉手表決長條圖');
  };

  // ───────── 7. 玻璃基板切割 ─────────
  I.glasscut = (o = {}) => {
    const lay = o.layout || '42', cid = uid('gc'), wid = uid('gw');
    let p42 = '', p36 = '';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) p42 += R(f1(76 + c * 153.3), 66 + r * 170, 141.3, 158, 4, '#fff', sw(4, C.blue2), ' fill-opacity=".22"');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) p36 += R(f1(76 + c * 130.7), 66 + r * 96, 118.7, 84, 4, '#fff', sw(4, C.blue2), ' fill-opacity=".22"');
    let hatch = ''; for (let k = -20; k < 30; k++) hatch += `M${76 + k * 22} 400 L${76 + k * 22 + 340} 60 `;
    const vis = (k) => lay === 'both' || lay === k ? '' : ' style="opacity:0"';
    return svg('glasscut', '0 0 700 500', [
      R(72, 64, 480, 360, 6, SH, 'stroke="none"'),
      P('M540 50 L552 62 V422 H72 L60 410 H540Z', '#9CCBE6', O),
      `<clipPath id="${cid}"><rect x="60" y="50" width="480" height="360" rx="6"/></clipPath>`,
      R(60, 50, 480, 360, 6, '#CDEBFA', 'stroke="none"'),
      `<g clip-path="url(#${cid})"><path d="M150 50 H240 L140 410 H50Z" fill="#fff" opacity=".35"/><path d="M270 50 H300 L200 410 H170Z" fill="#fff" opacity=".25"/><path d="M500 50 H540 V120Z" fill="#fff" opacity=".3"/></g>`,
      `<g class="i-cut42"${vis('42')}>${p42}${chip(130, 452, '42 吋．幾乎沒有廢料', 18, C.blue, '#fff')}</g>`,
      `<g class="i-cut36"${vis('36')}>${p36}<g class="i-waste"><clipPath id="${wid}"><rect x="468" y="66" width="56" height="328"/><rect x="76" y="354" width="380" height="40"/></clipPath>`
      + `<g clip-path="url(#${wid})"><rect x="60" y="60" width="480" height="340" fill="#8E8A96" opacity=".85"/><path d="${hatch}" stroke="#fff" stroke-width="5" opacity=".35"/></g>`
      + `<path d="M468 66 H524 V394 H468Z M76 354 H456 V394 H76Z" fill="none" ${sw(3.5)} stroke-dasharray="8 6"/></g>${chip(lay === 'both' ? 370 : 130, 452, '36 吋．切剩廢料', 18, C.dark, '#fff')}</g>`,
      R(60, 50, 480, 360, 6, 'none', OO), R(70, 60, 460, 340, 3, 'none', sw(3, '#fff'), ' opacity=".7"'),
      `<g class="i-machine">` + sh(624, 456, 58, 8) + limb('M612 372 V318 H566', '#B8BEC9', 12) + `<circle cx="556" cy="318" r="12" fill="${C.gray}" ${O}/><circle cx="556" cy="318" r="3" fill="${K}"/>`
      + R(572, 370, 104, 80, 12, C.yel, O) + `<rect x="652" y="374" width="20" height="72" rx="6" fill="${C.yel2}"/>` + R(572, 370, 104, 80, 12, 'none', O)
      + R(586, 384, 46, 28, 5, C.dark, T4) + `<path d="M592 402 L604 394 L614 400 L626 390" fill="none" ${sw(2.5, '#7CF0B0')}/>`
      + `<circle cx="650" cy="392" r="7" fill="${C.cor}" ${sw(3)}/><circle cx="650" cy="414" r="7" fill="${C.grn}" ${sw(3)}/>` + bar(586, 424, 46, 8, C.yel2)
      + tx(624, 486, '機台', 18) + `</g>`,
    ].join(''), '玻璃基板切割');
  };

  // ───────── 8. 新廠興建 ─────────
  I.fab = (o = {}) => {
    let lat = ''; for (let y = 72; y < 440; y += 28) lat += `M112 ${y} L136 ${y + 14} L112 ${y + 28} `;
    let jl = ''; for (let x = 40; x < 450; x += 24) jl += `M${x} 74 L${x + 12} 56 L${x + 24} 74 `;
    let win = ''; for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) win += `<rect x="${496 + c * 32}" y="${172 + r * 42}" width="20" height="24" rx="3" fill="#fff" opacity=".75"/>`;
    return svg('fab', '0 0 680 500', [
      sh(350, 464, 310, 14),
      R(112, 64, 24, 384, 2, C.yel, O), `<path d="${lat}" fill="none" ${sw(3)}/>`,
      R(40, 56, 420, 18, 2, C.yel, O), `<path d="${jl}" fill="none" ${sw(2.5)}/>`,
      `<path d="M124 22 L112 56 M124 22 L136 56 M124 22 L60 56 M124 22 L440 56" fill="none" ${sw(3)}/>`,
      R(46, 74, 46, 34, 4, C.dark, O), R(138, 74, 36, 30, 4, C.sky, O),
      R(140, 214, 340, 234, 4, '#fff', 'stroke="none"'), R(140, 252, 340, 44, 0, C.blue, 'stroke="none"'),
      `<path d="M180 252 V296 M230 252 V296 M280 252 V296 M330 252 V296 M380 252 V296 M430 252 V296" stroke="#fff" stroke-width="3" opacity=".5"/>`,
      `<rect x="430" y="214" width="50" height="234" fill="${SH}"/>`, R(140, 214, 340, 234, 4, 'none', OO), `<path d="M140 252 H480 M140 296 H480" ${sw(4)}/>`,
      R(290, 372, 64, 76, 4, C.sky, O), `<path d="M322 372 V448" ${sw(3)}/>`,
      R(170, 320, 100, 38, 8, C.yel, T4) + tx(220, 346, '新廠', 20),
      R(176, 190, 64, 24, 4, C.gray, T4), R(256, 196, 44, 18, 4, C.gray, T4), R(410, 166, 18, 48, 3, C.gray, T4),
      puff([[420, 150, 12], [434, 136, 10], [414, 128, 9]]),
      R(480, 150, 124, 298, 4, C.sky, OO), win, `<rect x="580" y="152" width="22" height="294" fill="${SH}"/>`,
      `<path d="M474 150 V310 M520 140 V310 M564 140 V310 M610 150 V310 M470 180 H616 M470 220 H616 M470 260 H616 M470 300 H616 M474 180 L520 220 M520 180 L564 220 M564 180 L610 220 M474 260 L520 300 M564 260 L610 300" fill="none" ${sw(4, C.cor)}/>`,
      `<path d="M470 180 H616 M470 300 H616" ${sw(1.5)} opacity=".4"/>`,
      R(20, 446, 640, 14, 7, C.paper2, O),
      R(350, 74, 28, 12, 3, C.dark, sw(3)), `<path d="M364 86 V140" ${sw(3)}/>`, `<path d="M364 140 Q352 140 352 150 Q352 160 364 160" fill="none" ${sw(4)}/>`,
      `<g class="i-cal">` + R(294, 156, 140, 116, 12, SHD, 'stroke="none"') + R(286, 148, 140, 116, 12, '#fff', 'stroke="none"')
      + P('M286 160 Q286 148 298 148 H414 Q426 148 426 160 V184 H286Z', C.cor, 'stroke="none"') + R(286, 148, 140, 116, 12, 'none', OO) + `<path d="M286 184 H426" ${O}/>`
      + R(318, 138, 10, 24, 5, C.dark, sw(3)) + R(384, 138, 10, 24, 5, C.dark, sw(3)) + tx(356, 234, o.cal || '約兩年', 32)
      + [0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${308 + i * 16}" cy="252" r="3.5" fill="${i < 5 ? GR : C.cor}"/>`).join('') + `</g>`,
    ].join(''), '興建中的新廠與兩年期程');
  };

  // ───────── 9. 鬧鐘 ─────────
  I.clock = (o = {}) => {
    const cid = uid('ck');
    const ticks = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, r1 = i % 3 ? 100 : 92; return `M${f1(260 + Math.sin(a) * r1)} ${f1(290 - Math.cos(a) * r1)} L${f1(260 + Math.sin(a) * 110)} ${f1(290 - Math.cos(a) * 110)}`; }).join(' ');
    const hand2 = (deg, len, w, c = K) => { const a = deg * Math.PI / 180; return `<path d="M260 290 L${f1(260 + Math.sin(a) * len)} ${f1(290 - Math.cos(a) * len)}" ${sw(w, c)}/>`; };
    return svg('clock', '0 0 520 520', [
      sh(260, 482, 160, 14),
      limb('M180 410 L150 466', C.dark, 14), limb('M340 410 L370 466', C.dark, 14),
      `<g class="i-bells" ${FB}>`
      + `<g transform="rotate(-30 150 130)">` + P('M100 158 Q100 92 150 90 Q200 92 200 158Z', C.yel) + `<path d="M162 158 Q180 104 152 94 Q192 98 196 158Z" fill="${C.yel2}"/>` + R(92, 154, 116, 16, 8, C.yel2) + hl('M118 140 Q118 112 138 104', 5, .8) + `</g>`
      + `<g transform="rotate(30 370 130)">` + P('M320 158 Q320 92 370 90 Q420 92 420 158Z', C.yel) + `<path d="M382 158 Q400 104 372 94 Q412 98 416 158Z" fill="${C.yel2}"/>` + R(312, 154, 116, 16, 8, C.yel2) + hl('M338 140 Q338 112 358 104', 5, .8) + `</g>`
      + limb('M260 130 V96', C.dark, 10) + `<circle cx="260" cy="90" r="14" fill="${C.dark}" ${O}/></g>`,
      `<clipPath id="${cid}"><circle cx="260" cy="290" r="160"/></clipPath>`,
      `<circle cx="260" cy="290" r="160" fill="${C.cor2}"/><g clip-path="url(#${cid})"><circle cx="244" cy="274" r="160" fill="${C.cor}"/></g><circle cx="260" cy="290" r="160" fill="none" ${OO}/>`,
      hl('M140 230 A130 130 0 0 1 196 170', 9, .7),
      `<circle cx="260" cy="290" r="120" fill="#fff" ${O}/>`, `<path d="${ticks}" ${sw(5)}/>`,
      `<circle cx="260" cy="290" r="120" fill="none" stroke="${K}" stroke-width="10" opacity=".06"/>`,
      `<g class="i-hour" style="transform-origin:260px 290px">${hand2(-6, 58, 11)}</g>`, `<g class="i-min" style="transform-origin:260px 290px">${hand2(-48, 88, 8)}</g>`,
      `<g class="i-sec" style="transform-origin:260px 290px">${hand2(132, 96, 4, C.cor)}</g>`, `<circle cx="260" cy="290" r="11" fill="${C.cor}" ${T4}/>`,
      `<g class="i-motion" fill="none" ${sw(6)}><path d="M74 250 Q56 290 74 330"/><path d="M46 232 Q20 290 46 348"/><path d="M446 250 Q464 290 446 330"/><path d="M474 232 Q500 290 474 348"/>`
      + `<path d="M96 70 L80 50 M150 56 L148 30 M424 70 L440 50 M370 56 L372 30"/></g>`,
    ].join(''), '急響的鬧鐘');
  };

  // ───────── 10. 分子料理三段式 ─────────
  I.molecular = (o = {}) => {
    const apple = (cx, cy) => P(appleD(cx, cy), C.cor, 'stroke="none"') + `<path d="M${cx + 40} ${cy - 84} C${cx + 90} ${cy - 80} ${cx + 104} ${cy - 30} ${cx + 96} ${cy + 10} C${cx + 90} ${cy + 60} ${cx + 60} ${cy + 96} ${cx + 20} ${cy + 98} C${cx + 70} ${cy + 70} ${cx + 86} ${cy + 10} ${cx + 70} ${cy - 40} C${cx + 62} ${cy - 64} ${cx + 50} ${cy - 78} ${cx + 40} ${cy - 84}Z" fill="${C.cor2}" opacity=".6"/>`
      + P(appleD(cx, cy), 'none', OO) + `<ellipse cx="${cx - 52}" cy="${cy - 30}" rx="12" ry="24" fill="#fff" opacity=".75" transform="rotate(20 ${cx - 52} ${cy - 30})"/>` + leaf(cx, cy);
    const arrow = x => P(`M${x} 166 H${x + 40} V146 L${x + 74} 180 L${x + 40} 214 V194 H${x}Z`, C.yel, O);
    let spoon = ''; const sc = []; for (let r = 0; r < 4; r++) { const n = 9 - 2 * r; for (let i = 0; i < n; i++) sc.push([460 + (i - (n - 1) / 2) * 21 + (r % 2) * 2, 210 - r * 17]); }
    spoon = sc.map(([x, y], i) => gel(x, y, 10.5, i % 5 === 2 ? C.grn : C.cor, i % 2 === 0)).join('') + gel(430, 120, 10.5, C.cor) + gel(476, 96, 10.5, C.cor) + gel(500, 134, 10.5, C.grn);
    const cx3 = 800, cy3 = 186, inn = (x, y) => [[cx3 - 34, cy3 - 10, 56], [cx3 + 34, cy3 - 10, 56], [cx3, cy3 + 30, 56]].some(([a, b, r]) => (x - a) ** 2 + (y - b) ** 2 < r * r);
    let mold = ''; let k = 0; for (let row = -5; row <= 6; row++) for (let col = -6; col <= 6; col++) { const x = cx3 + col * 22 + (row % 2 ? 11 : 0), y = cy3 + row * 19; if (inn(x, y)) mold += gel(x, y, 10.5, (k++ % 7 === 3) ? C.grn : C.cor, k % 2 === 0); }
    const left = o.leftover ? `<g class="i-left">` + R(916, 238, 150, 34, 17, C.paper2, sw(4)) + gel(948, 226, 11, C.cor) + gel(976, 230, 11, C.grn, false) + gel(1004, 224, 11, C.cor) + gel(1034, 229, 11, C.cor, false) + gel(990, 204, 11, C.grn)
      + `<path d="M932 168 Q960 120 1000 150" fill="none" ${sw(3.5)} stroke-dasharray="6 7"/>` + tx(990, 316, typeof o.leftover === 'string' ? o.leftover : '不放進去', 30, { c: C.cor2 }) + `</g>` : '';
    return svg('molecular', o.leftover ? '0 0 1090 360' : '0 0 960 360', [
      left,
      `<g class="i-stage1">` + sh(160, 300, 90, 10) + apple(160, 186) + tx(160, 344, '完整的蘋果', 26) + `</g>`,
      arrow(282),
      `<g class="i-stage2">` + sh(480, 300, 140, 10) + limb('M560 222 Q600 250 626 296', '#C9CED8', 22) + `<ellipse cx="460" cy="214" rx="112" ry="58" fill="#D9DEE6" ${OO}/><ellipse cx="460" cy="210" rx="94" ry="44" fill="#C2C9D3"/>`
      + spoon + hl('M386 232 Q420 258 470 262', 5, .7) + tx(460, 344, '拆成果膠小球', 26) + `</g>`,
      arrow(606),
      `<g class="i-stage3">` + sh(800, 300, 90, 10) + P(appleD(cx3, cy3, 1.06), C.sky, sw(5), ' fill-opacity=".55" stroke-dasharray="14 10"') + mold + leaf(cx3, cy3) + star4(704, 104, 14) + star4(896, 120, 10) + star4(880, 274, 12) + tx(800, 344, '重組成蘋果', 26) + `</g>`,
    ].join(''), '分子料理：蘋果拆解再重組');
  };

  // ───────── 11. 圖書館與公開資料 ─────────
  I.library = (o = {}) => {
    const cols = [C.blue, C.cor, C.teal, C.yel, C.lil, C.grn, '#fff', C.pink, C.dark];
    const row = (y0, h0, ws, seed) => { let x = 76, s = ''; ws.forEach((w, i) => { const h = h0 - ((i * 7 + seed) % 4) * 10, c = cols[(i + seed) % cols.length], y = y0 - h; s += R(x, y, w, h, 3, c, sw(4)) + `<rect x="${x + 4}" y="${y + 12}" width="${w - 8}" height="5" fill="${c === '#fff' ? C.cor : '#fff'}" opacity=".6"/>` + `<rect x="${x + 4}" y="${y + h - 18}" width="${w - 8}" height="5" fill="${c === '#fff' ? C.cor : '#fff'}" opacity=".45"/>`; x += w + 3; }); return s; };
    return svg('library', '0 0 680 500', [
      sh(340, 474, 310, 14),
      R(50, 40, 340, 420, 10, C.wood2, OO), R(70, 60, 300, 380, 4, '#7A4E2C', 'stroke="none"'),
      row(180, 108, [26, 30, 22, 34, 28, 24, 30, 26, 22], 0) + `<g transform="rotate(-14 340 178)">${R(318, 82, 28, 96, 3, C.blue, sw(4))}</g>`,
      R(70, 180, 300, 14, 3, C.wood, sw(4)),
      row(300, 96, [30, 24, 28, 22, 32, 26, 24, 30, 28, 22], 3),
      R(70, 300, 300, 14, 3, C.wood, sw(4)),
      row(420, 96, [24, 34, 26, 22, 30], 5) + `<g transform="translate(240 0)">${R(0, 360, 116, 20, 3, C.cor, sw(4))}${R(6, 340, 108, 20, 3, C.sky, sw(4))}${R(0, 320, 112, 20, 3, C.yel, sw(4))}</g>`,
      R(70, 420, 300, 14, 3, C.wood, sw(4)), `<rect x="352" y="60" width="18" height="380" fill="${SHD}"/>`,
      P('M574 150 L606 146 L620 300 L470 300Z', C.yel, 'stroke="none"', ' opacity=".2"'),
      limb('M636 338 V214 L594 150', C.dark, 7), `<circle cx="636" cy="214" r="7" fill="${C.gray}" ${sw(3)}/>`, P('M566 154 Q568 118 600 112 Q626 112 628 138Z', C.teal) + `<path d="M574 152 Q584 160 604 156" fill="none" ${sw(4, C.yel)}/>`,
      `<ellipse cx="636" cy="344" rx="34" ry="8" fill="${C.dark}" ${O}/>`,
      R(330, 352, 330, 18, 4, C.wood, O), R(352, 370, 14, 90, 3, C.wood2, O), R(624, 370, 14, 90, 3, C.wood2, O),
      `<g class="i-pile">` + `<g transform="rotate(-2 480 340)">${R(392, 330, 190, 18, 3, '#fff', sw(4))}</g>` + `<g transform="rotate(2 480 320)">${R(396, 312, 184, 18, 3, C.paper2, sw(4))}</g>`
      + `<g transform="rotate(-1 480 300)">${R(390, 294, 188, 18, 3, '#fff', sw(4))}</g>`
      + `<g transform="rotate(3 484 278)">${R(398, 262, 176, 30, 4, C.sky, O)}${R(410, 270, 90, 8, 4, C.blue2, 'stroke="none"')}${R(410, 281, 60, 6, 3, '#fff', 'stroke="none"')}</g>`
      + `<g transform="rotate(-6 470 246)">${R(400, 222, 150, 40, 3, '#fff', O)}${R(410, 230, 90, 9, 3, K, 'stroke="none"')}${R(410, 244, 60, 7, 3, LN, 'stroke="none"')}${R(510, 230, 30, 22, 2, C.sky, sw(2.5))}</g></g>`,
      `<path d="M548 228 L566 196" ${sw(3)}/>`, `<g class="i-tag">${chip(588, 186, '公開資料', 18, C.yel)}</g>`,
    ].join(''), '圖書館書架與公開資料');
  };

  // ───────── 12. 授權簽名 ─────────
  I.signature = (o = {}) => svg('signature', '0 0 600 520', [
    sh(300, 494, 220, 14),
    `<g transform="rotate(-5 300 270)">` + R(130, 50, 330, 420, 10, C.paper2, O) + `</g>`,
    R(120, 40, 340, 430, 10, '#fff', OO), hl('M134 54 H220', 4, .5),
    tx(150, 96, o.title || '個案初稿', 30, { a: 'start', f: FR }), R(290, 72, 62, 30, 15, C.lil, 'stroke="none"') + tx(321, 93, o.ver || '第三版', 14, { c: '#fff' }),
    `<path d="M150 116 H430" ${sw(3)}/>`, lines(150, 138, [280, 250, 270, 230, 280, 190], 22, 9), lines(150, 284, [280, 260, 180], 22, 9),
    tx(150, 380, '授權同意', 16, { a: 'start', c: GR }), tx(150, 426, '×', 22, { a: 'start', c: GR, f: FM }),
    `<path d="M150 432 H330" ${sw(3)}/>`,
    o.nosign ? '' : `<path class="i-sign" d="M170 424 C182 396 190 432 200 410 S216 394 224 418 S242 428 252 404" fill="none" ${sw(4, C.blue2)}/>`,
    tx(150, 458, '日期', 15, { a: 'start', c: GR }), `<path d="M190 460 H290" ${sw(2.5, GR)}/>`,
    o.nosign ? '' : `<g transform="translate(252 404) rotate(-52)"><g class="i-pen">` + P('M0 0 L14 -7 L14 7Z', C.dark, sw(3.5)) + R(14, -10, 130, 20, 9, C.blue, O) + `<rect x="100" y="-6" width="40" height="12" rx="5" fill="${C.blue2}"/>` + R(14, -10, 130, 20, 9, 'none', O) + R(40, -13, 8, 26, 3, C.yel, sw(3)) + hl('M54 -4 H96', 3, .7) + `</g></g>`,
    `<g transform="translate(386 418)"><g class="i-stamp" ${FB}><circle cx="0" cy="0" r="48" fill="#fff" fill-opacity=".6" ${sw(5, C.cor)} stroke-dasharray="11 8"/><circle cx="0" cy="0" r="37" fill="none" ${sw(2.5, C.cor)}/>` + tx(0, 7, o.stamp || '待簽核', 20, { c: C.cor, r: -14 }) + `</g></g>`,
  ].join(''), '待簽核的個案授權');

  // ───────── 13. 三片理論透鏡 ─────────
  I.lens = (o = {}) => {
    const hi = o.hi === undefined ? 'b' : o.hi, cid = uid('ls');
    const L = { a: [208, 220, C.blue, 'A'], b: [468, 214, C.cor, 'B'], c: [338, 330, C.teal, 'C'] };
    const lens = k => { const [x, y, c, t] = L[k], r = 96, on = hi === k; return `<g class="i-lens-${k}" ${FB}>` + (on ? `<circle cx="${x}" cy="${y}" r="${r + 22}" fill="none" stroke="${C.yel}" stroke-width="12" stroke-dasharray="1 20" stroke-linecap="round"/>` : '')
      + `<circle cx="${x}" cy="${y}" r="${r - 10}" fill="${c}" fill-opacity="${on ? .2 : .08}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${K}" stroke-width="${on ? 24 : 20}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${on ? 14 : 10}"/>`
      + hl(`M${x - 58} ${y - 40} Q${x - 44} ${y - 64} ${x - 18} ${y - 72}`, 7, .8)
      + `<circle cx="${f1(x - r * .72)}" cy="${f1(y - r * .72)}" r="22" fill="${c}" ${T4}/>` + tx(f1(x - r * .72), f1(y - r * .72 + 9), t, 24, { c: '#fff', f: FM }) + (on ? star4(x + 74, y - 80, 14) : '') + `</g>`; };
    const order = ['a', 'b', 'c'].filter(k => k !== hi).concat(hi && L[hi] ? [hi] : []);
    return svg('lens', '0 0 680 500', [
      `<clipPath id="${cid}"><rect x="40" y="50" width="600" height="400" rx="22"/></clipPath>`,
      R(40, 50, 600, 400, 22, '#FFF3CF', 'stroke="none"'),
      `<g clip-path="url(#${cid})">` + `<rect x="40" y="380" width="600" height="80" fill="#CDEBD9"/>` + `<circle cx="572" cy="112" r="28" fill="${C.yel}" ${O}/>` + puff([[186, 112, 20], [212, 100, 24], [240, 114, 18]], '#fff', 4)
      + R(96, 236, 70, 144, 4, C.blue, O) + lines(110, 256, [42, 42, 42, 42], 26, 10, 'rgba(255,255,255,.55)') + R(176, 196, 80, 184, 4, '#fff', O) + lines(190, 216, [52, 52, 52, 52, 52], 30, 10, C.sky2)
      + `<path d="M470 250 V300" ${sw(6)}/>` + R(412, 150, 116, 96, 8, '#fff', O) + R(428, 206, 18, 28, 2, C.blue, sw(3)) + R(454, 190, 18, 44, 2, C.yel, sw(3)) + R(480, 170, 18, 64, 2, C.cor, sw(3)) + `<path d="M424 234 H514" ${sw(3)}/>`
      + P('M420 380 V300 L460 280 V300 L500 280 V300 L540 280 V250 H580 V380Z', C.teal, O) + R(450, 330, 26, 50, 2, C.yel, sw(4))
      + bust(330, 380, .8, { shirt: C.cor, style: 'bob', hair: '#3B2A22' }) + `<path d="M40 380 H640" ${O}/></g>`,
      R(40, 50, 600, 400, 22, 'none', OO),
      ...order.map(lens),
    ].join(''), '三片理論透鏡');
  };

  // ───────── 14. 記者採訪 ─────────
  I.reporter = (o = {}) => {
    const q = (cls, x, y, w, h, fill, tailX) => `<g class="${cls}" ${FB}>` + P(`M${x + 18} ${y} H${x + w - 18} Q${x + w} ${y} ${x + w} ${y + 18} V${y + h - 18} Q${x + w} ${y + h} ${x + w - 18} ${y + h} H${tailX + 16} L${tailX - 6} ${y + h + 18} L${tailX} ${y + h} H${x + 18} Q${x} ${y + h} ${x} ${y + h - 18} V${y + 18} Q${x} ${y} ${x + 18} ${y}Z`, fill, O)
      + tx(x + 26, y + 44, '「', 30, { a: 'start', f: FR }) + bar(x + 56, y + 26, w - 84, 9) + bar(x + 56, y + 44, w - 110, 9) + (h > 76 ? bar(x + 56, y + 62, w - 96, 9) : '') + `</g>`;
    return svg('reporter', '0 0 640 520', [
      `<path d="M420 128 Q400 180 432 238 M500 222 Q470 236 452 246 M486 382 Q450 330 450 270" fill="none" ${sw(3)} stroke-dasharray="4 9" opacity=".6"/>`,
      q('i-q1', 410, 34, 196, 94, '#fff', 450), q('i-q2', 470, 156, 150, 76, '#FFE4DE', 506), q('i-q3', 470, 390, 150, 86, '#E1ECFF', 520),
      R(210, 276, 40, 44, 6, C.skin2, O),
      P('M84 530 V440 Q84 336 180 314 H280 Q376 336 376 440 V530Z', C.teal), `<path d="M300 318 Q376 336 376 440 V530 H334 Q342 400 300 318Z" fill="${SHD}"/>`, P('M84 530 V440 Q84 336 180 314 H280 Q376 336 376 440 V530', 'none', OO),
      P('M200 314 L230 372 L260 314', '#fff', O), P('M196 316 L214 392 L230 372Z', C.teal2, sw(4)), P('M264 316 L246 392 L230 372Z', C.teal2, sw(4)),
      `<path d="M206 322 L230 410 L254 322" fill="none" ${sw(6, C.yel)}/>`, R(204, 404, 52, 68, 7, '#fff', T4), R(214, 414, 32, 22, 3, C.sky, sw(2.5)) + tx(230, 458, '記者', 14),
      head(230, 214, 64, { style: 'short', hair: '#3B2A22', look: .14 }),
      `<g class="i-note">` + `<g transform="rotate(-10 140 440)">` + R(86, 384, 100, 120, 8, C.yel, O) + `<path d="M98 384 V372 M118 384 V372 M138 384 V372 M158 384 V372 M174 384 V372" ${sw(4)}/>` + lines(100, 406, [70, 58, 70, 46], 18, 7, 'rgba(23,23,27,.25)') + `</g>`
      + R(164, 426, 38, 30, 12, C.skin, O) + `<path d="M172 436 H192 M172 446 H190" ${sw(3)}/>` + `</g>`,
      limb('M346 392 Q380 340 418 300', C.teal, 34),
      `<g class="i-recorder" ${FB}><g transform="rotate(26 448 262)">` + R(426, 196, 44, 92, 10, C.dark, O) + R(434, 206, 28, 36, 6, '#55535F', sw(3)) + `<path d="M440 216 H456 M440 224 H456 M440 232 H456" ${sw(2.5, '#9A96A0')}/>` + `<circle cx="448" cy="262" r="6" fill="${C.cor}" ${sw(2.5)}/>` + hl('M432 210 V250', 3, .4) + `</g></g>`,
      `<circle cx="420" cy="294" r="22" fill="${C.skin}" ${O}/><path d="M408 288 Q418 280 430 286" fill="none" ${sw(3)}/>`,
    ].join(''), '記者手持錄音筆蒐集引述');
  };

  // ───────── 15. 傳統動畫製作桌 ─────────
  I.animation = (o = {}) => svg('animation', '0 0 720 500', [
    P('M50 292 H670 L708 474 H12Z', C.wood, OO), R(12, 472, 696, 18, 4, C.wood2, O),
    `<g class="i-stack">` + `<g transform="rotate(-10 110 320)">${R(40, 270, 130, 96, 4, '#fff', sw(4))}</g><g transform="rotate(-4 110 320)">${R(42, 272, 130, 96, 4, '#fff', sw(4))}</g>` + R(44, 276, 130, 96, 4, '#fff', O)
    + `<circle cx="78" cy="288" r="4" fill="${K}"/><circle cx="110" cy="288" r="4" fill="${K}"/><circle cx="142" cy="288" r="4" fill="${K}"/>` + `<circle cx="110" cy="330" r="22" fill="none" ${sw(3, C.blue)}/><path d="M100 326 V330 M118 326 V330 M102 340 Q110 346 118 340" fill="none" ${sw(3, C.blue)}/></g>`,
    P('M178 106 H542 L590 424 H130Z', '#E8E2D6', OO), P('M202 128 H518 L558 402 H162Z', '#FFF6D8', sw(3)),
    `<ellipse cx="360" cy="262" rx="176" ry="124" fill="#FFFBEA" ${sw(4, '#BDB4A2')}/><ellipse cx="360" cy="262" rx="140" ry="96" fill="${C.yel}" opacity=".22"/>`,
    `<g class="i-cel">` + R(254, 168, 212, 188, 3, '#fff', sw(4), ' fill-opacity=".86"')
    + `<g opacity=".5"><circle cx="330" cy="262" r="40" fill="none" ${sw(3, C.cor)}/><path d="M290 262 H370 M330 222 V302" ${sw(2, C.cor)} stroke-dasharray="4 5"/><path d="M314 304 Q330 336 350 304" fill="none" ${sw(3, C.cor)}/></g>`
    + `<circle cx="378" cy="250" r="40" fill="none" ${sw(3.5, C.blue)}/><path d="M346 228 L340 204 L360 216 M396 214 L414 204 L410 228" fill="none" ${sw(3.5, C.blue)}/><circle cx="366" cy="248" r="4" fill="${C.blue}"/><circle cx="392" cy="248" r="4" fill="${C.blue}"/><path d="M370 264 Q379 272 388 264" fill="none" ${sw(3, C.blue)}/><path d="M360 290 Q380 330 402 290 M346 300 L330 318 M410 300 L428 314" fill="none" ${sw(3.5, C.blue)}/>`
    + `<path d="M330 236 Q350 220 356 232" fill="none" ${sw(2.5, K)} stroke-dasharray="3 5"/>` + `</g>`,
    R(290, 148, 140, 18, 6, C.dark, sw(4)), `<circle cx="314" cy="157" r="5" fill="${C.gray}"/><rect x="352" y="152" width="16" height="10" rx="3" fill="${C.gray}"/><circle cx="406" cy="157" r="5" fill="${C.gray}"/>`,
    hl('M214 140 H300', 4, .7),
    `<g class="i-reel" ${FB}><circle cx="626" cy="128" r="66" fill="${C.dark}" ${OO}/>` + [0, 1, 2, 3, 4].map(i => { const a = i * Math.PI * 2 / 5 - Math.PI / 2; return `<circle cx="${f1(626 + Math.cos(a) * 36)}" cy="${f1(128 + Math.sin(a) * 36)}" r="14" fill="${C.paper}" ${sw(3)}/>`; }).join('') + `<circle cx="626" cy="128" r="9" fill="${C.gray}" ${sw(3)}/></g>`,
    P('M680 160 Q700 230 660 300 L640 290 Q676 230 660 168Z', C.dark, sw(4)), `<path d="M672 186 L668 196 M676 214 L672 224 M674 244 L668 252 M664 270 L656 278" ${sw(3, C.paper)}/>`,
    `<g transform="rotate(-18 190 440)"><g class="i-pencil">` + R(120, 428, 140, 22, 4, C.yel, O) + P('M260 428 L292 439 L260 450Z', C.wood, O) + P('M281 435 L292 439 L281 443Z', K, sw(2)) + R(100, 428, 22, 22, 4, C.pink, O) + `<path d="M126 439 H250" ${sw(2.5, C.yel2)}/></g></g>`,
    `<path d="M178 168 Q220 172 254 196" fill="none" ${sw(3)} stroke-dasharray="4 7"/>`, `<g class="i-tag-1">${chip(130, 160, '構圖', 20, C.blue, '#fff')}</g>`,
    `<path d="M520 334 Q470 330 420 296" fill="none" ${sw(3)} stroke-dasharray="4 7"/>`, `<g class="i-tag-2">${chip(566, 340, '補間', 20, C.cor, '#fff')}</g>`,
  ].join(''), '傳統動畫製作桌');

  // ───────── 16. 外包製作大樓（剖面）─────────
  I.outsourcing = (o = {}) => {
    const tint = ['#E1ECFF', '#FFE4DE', '#E3F5EE', '#ECE6FF'], col = [C.blue, C.cor, C.teal, C.lil], nm = ['客戶甲', '客戶乙', '客戶丙', '客戶丁'];
    const hair = ['#2B2422', '#5A3A2A', '#8A5A3C', '#3B3B48'];
    let fl = '';
    for (let k = 0; k < 4; k++) {
      const y = 124 + k * 92, fy = y + 84;
      let film = ''; for (let i = 0; i < 9; i++) film += `<rect x="${126 + i * 52}" y="${y + 10}" width="36" height="14" rx="2" fill="${col[k]}" opacity="${i % 3 === 1 ? .9 : .45}"/>`;
      fl += `<g class="i-floor-${k + 1}">` + `<rect x="86" y="${y}" width="508" height="92" fill="${tint[k]}"/>` + `<rect x="116" y="${y + 6}" width="474" height="22" rx="4" fill="${K}" opacity=".08"/>` + film
        + mini(136, fy, col[k], hair[k], SKINS[k % 4]) + mini(220, fy, col[(k + 2) % 4], hair[(k + 1) % 4], SKINS[(k + 1) % 4])
        + mini(474, fy, col[(k + 1) % 4], hair[(k + 2) % 4], SKINS[(k + 2) % 4], true) + mini(560, fy, col[k], hair[(k + 3) % 4], SKINS[(k + 3) % 4], true)
        + `<rect x="86" y="${y}" width="22" height="92" fill="${col[k]}"/>` + `</g>`;
    }
    let slabs = ''; for (let k = 1; k < 4; k++) slabs += R(80, 120 + k * 92, 520, 10, 2, C.dark, sw(3));
    const tags = [0, 1, 2, 3].map(k => `<g class="i-client-${k + 1}">${chip(42, 170 + k * 92, nm[k], 15, col[k], '#fff')}</g>`).join('');
    return svg('outsourcing', '0 0 680 540', [
      sh(340, 512, 320, 12),
      fl,
      `<rect x="300" y="124" width="80" height="368" fill="#fff" opacity=".55"/><path d="M300 124 V492 M380 124 V492" ${sw(3)} opacity=".35"/>`,
      [1, 2, 3].map(k => `<path d="M300 ${100 + k * 92} H380 M300 ${110 + k * 92} H380 M312 ${100 + k * 92} V${120 + k * 92} M340 ${100 + k * 92} V${120 + k * 92} M368 ${100 + k * 92} V${120 + k * 92}" ${sw(2.5, '#6E9BD6')}/>`).join(''),
      slabs, R(80, 124, 520, 368, 2, 'none', OO),
      R(60, 96, 560, 30, 4, C.dark, O), `<path d="M260 96 V80 M420 96 V80" ${sw(5)}/>`, R(210, 34, 260, 50, 10, C.yel, O) + tx(340, 68, '動畫製作中心', 24),
      R(20, 492, 640, 16, 7, C.paper2, O), tags,
    ].join(''), '外包動畫製作大樓剖面');
  };

  // ───────── 17. 兩艘旗艦 ─────────
  I.ships = (o = {}) => {
    const ship = (hull, band, label) => `<path d="M-64 -300 L-176 -40 M-64 -300 L170 -40 M58 -250 L170 -40" fill="none" ${sw(2.5)} opacity=".55"/>` + limb('M-64 -300 V-40 M58 -250 V-40', C.wood2, 9, 4)
      + P('M-130 -280 Q-64 -270 2 -280 Q12 -224 2 -168 Q-64 -158 -130 -168 Q-120 -224 -130 -280Z', '#fff') + `<path d="M-20 -276 Q-6 -276 2 -280 Q12 -224 2 -168 Q-8 -168 -20 -166 Q-10 -222 -20 -276Z" fill="${SH}"/>`
      + P('M-124 -152 Q-64 -142 -4 -152 Q6 -106 -4 -60 Q-64 -50 -124 -60 Q-114 -106 -124 -152Z', '#fff') + `<path d="M-20 -150 Q-10 -150 -4 -152 Q6 -106 -4 -60 Q-12 -60 -22 -58 Q-12 -104 -20 -150Z" fill="${SH}"/>`
      + P('M8 -232 Q58 -224 108 -232 Q116 -186 108 -140 Q58 -132 8 -140 Q16 -186 8 -232Z', '#fff') + `<path d="M92 -230 Q100 -230 108 -232 Q116 -186 108 -140 Q100 -140 90 -138 Q98 -184 92 -230Z" fill="${SH}"/>`
      + limb('M-138 -282 H10 M-132 -156 H4 M-2 -234 H118', C.wood2, 7, 4) + P('M66 -126 L150 -50 H66Z', C.paper2) + P('M-64 -296 L-20 -282 L-64 -268Z', C.cor, sw(4)) + P('M58 -246 L98 -234 L58 -222Z', C.yel, sw(4))
      + P('M-180 -40 H180 L150 22 Q140 36 120 36 H-120 Q-140 36 -150 22Z', hull, OO) + P('M-176 -32 H176 L170 -18 H-170Z', band, sw(3))
      + `<circle cx="-110" cy="6" r="7" fill="${C.paper}" ${sw(3)}/><circle cx="110" cy="6" r="7" fill="${C.paper}" ${sw(3)}/>` + tx(0, 16, label, 30, { c: '#fff' }) + hl('M-150 -8 H-130', 4, .3);
    let wb = 'M0 318'; for (let x = 0; x < 720; x += 60) wb += ` Q${x + 30} 300 ${x + 60} 318`;
    let wf = 'M0 372'; for (let x = 0; x < 720; x += 80) wf += ` Q${x + 40} 352 ${x + 80} 372`;
    return svg('ships', '0 0 720 470', [
      `<path d="M120 70 l12 10 l12 -10 M170 50 l10 8 l10 -8 M600 90 l10 8 l10 -8" fill="none" ${sw(4)}/>`,
      P(wb + ' V470 H0Z', '#8FAEFF', O),
      `<g transform="translate(270 340)"><g class="i-ship1" ${FBB}>${ship(C.dark, C.cor, '旗艦一')}</g></g>`,
      `<g transform="translate(570 352) scale(.62)"><g class="i-ship2" ${FBB}>${ship(C.blue2, C.yel, '旗艦二')}</g></g>`,
      P(wf + ' V470 H0Z', C.blue, O), `<path d="M40 404 q20 -10 40 0 M200 420 q20 -10 40 0 M380 400 q20 -10 40 0 M560 424 q20 -10 40 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>`,
    ].join(''), '旗艦一與旗艦二');
  };

  // ───────── 18. 銀行與被扣住的資金 ─────────
  I.bank = (o = {}) => {
    const colm = x => R(x, 214, 36, 172, 3, C.paper, sw(4)) + `<path d="M${x + 12} 222 V378 M${x + 24} 222 V378" ${sw(2.5)} opacity=".25"/>` + R(x - 6, 204, 48, 12, 2, C.paper2, sw(4)) + R(x - 6, 384, 48, 12, 2, C.paper2, sw(4));
    let stripes = ''; for (let x = 156; x + 20 <= 552; x += 40) stripes += `<rect x="${x}" y="352" width="20" height="20" fill="${C.cor}"/>`;
    return svg('bank', '0 0 680 500', [
      sh(340, 470, 300, 14),
      R(130, 190, 420, 212, 2, '#fff', O), `<rect x="500" y="192" width="48" height="208" fill="${SH}"/>`,
      colm(156), colm(226), colm(418), colm(488),
      R(300, 250, 80, 150, 4, C.dark, O), `<path d="M316 254 V398 M332 254 V398 M348 254 V398 M364 254 V398" ${sw(4, C.gray)}/>`, R(300, 250, 80, 150, 4, 'none', O),
      R(116, 166, 448, 30, 3, C.paper2, O), tx(340, 189, o.sign || '銀　行', 22),
      P('M108 166 L340 66 L572 166Z', '#fff', OO), `<path d="M150 154 L340 82 L530 154Z" fill="${C.paper}" ${sw(3)}/>`, `<circle cx="340" cy="126" r="20" fill="${C.yel}" ${T4}/>` + tx(340, 134, '元', 20),
      R(110, 400, 460, 22, 3, '#fff', O), R(90, 420, 500, 22, 3, C.paper2, O),
      `<g class="i-bag"><g transform="translate(-130 0)">` + P('M436 334 Q414 302 450 290 L440 270 H500 L490 290 Q526 302 504 334 Q520 380 470 380 Q420 380 436 334Z', '#E9C87C') + `<path d="M490 296 Q520 310 506 336 Q518 376 474 378 Q500 360 496 330 Q502 310 490 296Z" fill="${SHD}"/>`
      + `<path d="M446 290 H494" ${sw(5)}/>` + tx(462, 338, '＄', 28) + hl('M440 320 Q438 340 446 356', 4, .7)
      + `<path d="M424 344 Q470 368 516 340" fill="none" ${sw(9, C.gray)} stroke-dasharray="12 5"/><path d="M424 344 Q470 368 516 340" fill="none" ${sw(2)} opacity=".5"/>`
      + `<path d="M494 348 V338 Q494 326 506 326 Q518 326 518 338 V348" fill="none" ${sw(5)}/>` + R(488, 346, 36, 28, 5, C.dark, O) + `<circle cx="506" cy="358" r="3.5" fill="${C.yel}"/></g></g>`,
      `<g class="i-barrier">` + R(132, 336, 22, 108, 4, C.dark, O) + R(150, 352, 410, 20, 10, '#fff', 'stroke="none"') + stripes + R(150, 352, 410, 20, 10, 'none', O)
      + `<path d="M288 372 V384 M392 372 V384" ${sw(3)}/>` + (o.label === null ? '' : R(f1(340 - (o.label || '暫停撥款').length * 13 - 22), 382, f1((o.label || '暫停撥款').length * 26 + 44), 44, 8, C.cor, O) + tx(340, 412, o.label || '暫停撥款', 22, { c: '#fff' })) + `</g>`,
      `<path d="M392 318 Q520 270 600 290" fill="none" ${sw(4)} stroke-dasharray="4 9"/>`, `<path d="M604 276 L632 304 M632 276 L604 304" ${sw(7, C.cor)}/>`,
    ].join(''), (o.sign || '銀行') + (o.label === null ? '' : '：' + (o.label || '暫停撥款')));
  };

  // ───────── 19. 現金與產能拉鋸 ─────────
  I.cashflow = (o = {}) => {
    const cid = uid('cf');
    const bucket = (x, c, c2, label) => `<g class="i-bucket-${x < 350 ? 'l' : 'r'}">` + `<path d="M${x - 64} 352 Q${x - 66} 300 ${x - 30} 296" fill="none" ${sw(4)}/><path d="M${x + 64} 352 Q${x + 66} 300 ${x + 30} 296" fill="none" ${sw(4)}/>`
      + P(`M${x - 72} 350 H${x + 72} L${x + 58} 462 Q${x + 56} 472 ${x + 46} 472 H${x - 46} Q${x - 56} 472 ${x - 58} 462Z`, c) + `<path d="M${x + 40} 352 H${x + 72} L${x + 58} 462 Q${x + 56} 472 ${x + 46} 472 H${x + 30}Z" fill="${SHD}"/>`
      + P(`M${x - 72} 350 H${x + 72} L${x + 58} 462 Q${x + 56} 472 ${x + 46} 472 H${x - 46} Q${x - 56} 472 ${x - 58} 462Z`, 'none', O)
      + `<ellipse cx="${x}" cy="350" rx="72" ry="13" fill="${c2}" ${O}/><ellipse cx="${x}" cy="352" rx="58" ry="8" fill="${C.water}"/>` + tx(x, 420, label, 22, { c: '#fff' }) + `</g>`;
    const stream = x => `<g class="i-flow-${x < 350 ? 'l' : 'r'}">` + P(`M${x - 9} 312 Q${x - 13} 330 ${x - 7} 352 H${x + 7} Q${x + 13} 330 ${x + 9} 312Z`, C.water, sw(3)) + `<circle cx="${x - 22}" cy="336" r="5" fill="${C.water}" ${sw(2.5)}/><circle cx="${x + 20}" cy="326" r="4" fill="${C.water}" ${sw(2.5)}/></g>`;
    return svg('cashflow', '0 0 700 500', [
      sh(130, 478, 80, 9), sh(570, 478, 80, 9),
      limb('M350 196 V234 M130 300 V234 H570 V300', '#B8BEC9', 26), `<path d="M130 290 V242 H570 V290" fill="none" stroke="#fff" stroke-width="4" opacity=".5" stroke-linecap="round"/>`,
      R(108, 296, 44, 18, 4, C.gray, O), R(548, 296, 44, 18, 4, C.gray, O),
      stream(130), stream(570),
      `<clipPath id="${cid}"><rect x="270" y="30" width="160" height="150" rx="18"/></clipPath>`,
      R(270, 30, 160, 150, 18, '#fff', 'stroke="none"'), `<g clip-path="url(#${cid})"><g class="i-level"><rect x="270" y="132" width="160" height="60" fill="${C.water}"/><path d="M270 132 H430" ${sw(3)}/></g></g>`,
      `<path d="M282 60 H296 M282 90 H296 M282 120 H296" ${sw(3)} opacity=".5"/>`, R(270, 30, 160, 150, 18, 'none', OO), hl('M410 48 V90', 5, .8),
      tx(358, 92, '現金', 30), R(300, 180, 100, 16, 4, C.dark, O),
      `<g class="i-valve" ${FB}><circle cx="350" cy="234" r="24" fill="${C.cor}" ${O}/><path d="M350 214 V254 M330 234 H370" ${sw(4)}/><circle cx="350" cy="234" r="6" fill="${C.yel}" ${sw(3)}/></g>`,
      `<path d="M318 272 Q260 292 214 274" fill="none" ${sw(6, C.cor)}/>` + arrowHead(208, 272, 200, C.cor, 18),
      `<path d="M382 272 Q440 292 486 274" fill="none" ${sw(6, C.teal)}/>` + arrowHead(492, 272, -20, C.teal, 18),
      bucket(130, C.cor, C.cor2, '代工產能'), bucket(570, C.teal, C.teal2, '自製動畫'),
    ].join(''), '代工產能與自製動畫搶資金');
  };

  // ───────── 20. 頒獎台與空座位 ─────────
  I.trophy = (o = {}) => {
    let fold = ''; [30, 60].forEach(x => fold += `M${x} 40 Q${x - 8} 220 ${x + 6} 470 `); [650, 620].forEach(x => fold += `M${x} 40 Q${x + 8} 220 ${x - 6} 470 `);
    let val = 'M0 0 H680 V44'; for (let x = 680; x > 0; x -= 85) val += ` Q${x - 42} 76 ${x - 85} 44`;
    return svg('trophy', '0 0 680 520', [
      P('M0 0 H96 Q70 140 100 270 Q66 380 86 470 H0Z', C.cor), P('M680 0 H584 Q610 140 580 270 Q614 380 594 470 H680Z', C.cor), `<path d="${fold}" fill="none" ${sw(4, C.cor2)}/>`,
      `<path d="M96 0 Q70 140 100 270 Q66 380 86 470 M584 0 Q610 140 580 270 Q614 380 594 470" fill="none" ${O}/>`,
      `<g class="i-spot"><path d="M232 74 H284 L392 430 H128Z" fill="${C.yel}" opacity=".28"/><ellipse cx="260" cy="430" rx="132" ry="22" fill="${C.yel}" opacity=".5"/></g>`,
      R(20, 410, 640, 36, 4, C.wood, O), R(20, 446, 640, 52, 4, C.wood2, O), `<path d="M120 446 V498 M260 446 V498 M400 446 V498 M540 446 V498" ${sw(3)} opacity=".3"/>`,
      `<g class="i-trophy" ${FBB}>` + R(204, 368, 112, 46, 6, C.dark, O) + R(222, 378, 76, 26, 4, C.yel, sw(3.5)) + tx(260, 397, o.plaque || '年度大獎', 14)
      + P('M244 326 H276 L284 368 H236Z', C.yel) + `<ellipse cx="260" cy="328" rx="22" ry="7" fill="${C.yel2}" ${T4}/>`
      + limb('M196 200 Q150 200 152 240 Q154 274 210 282', C.yel, 12) + limb('M324 200 Q370 200 368 240 Q366 274 310 282', C.yel, 12)
      + P('M188 182 H332 Q332 300 260 322 Q188 300 188 182Z', C.yel, 'stroke="none"') + `<path d="M296 186 H332 Q332 300 260 322 Q312 290 296 186Z" fill="${C.yel2}"/>` + P('M188 182 H332 Q332 300 260 322 Q188 300 188 182Z', 'none', OO)
      + `<ellipse cx="260" cy="182" rx="72" ry="12" fill="${C.yel2}" ${O}/>` + star5(260, 246, 26, '#fff') + hl('M206 204 Q208 262 236 294', 6, .8) + `</g>`,
      star4(170, 160, 14), star4(352, 140, 12), star4(330, 330, 9),
      `<g class="i-seat">` + `<path d="M476 250 m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0 M430 344 Q430 292 476 290 Q522 292 522 344" fill="none" ${sw(3)} stroke-dasharray="6 8" opacity=".55"/>`
      + R(428, 286, 96, 110, 16, C.blue, O) + `<rect x="498" y="290" width="22" height="102" rx="8" fill="${SHD}"/>` + P('M414 360 H538 L548 394 H404Z', C.blue2, O) + `<path d="M420 394 V412 M532 394 V412" ${sw(6)}/>`
      + R(440, 316, 72, 30, 4, '#fff', sw(3.5)) + tx(476, 337, '創辦人', 15) + `</g>`,
      `<g class="i-lamp">` + R(236, 34, 44, 30, 8, C.dark, O) + R(224, 60, 68, 16, 6, C.gray, O) + `</g>`,
      P(val + ' V0Z', C.cor2, O),
    ].join(''), '頒獎台上的獎盃與空座位');
  };

  // ───────── 21. 原創跑車空中翻轉 ─────────
  I.flyingcar = (o = {}) => {
    const rot = o.rot === undefined ? 154 : o.rot;
    const car = P('M-162 18 Q-166 -6 -142 -12 L-76 -24 Q-34 -62 28 -64 Q92 -62 130 -26 L160 -16 Q172 -6 166 18 Q164 34 150 34 H-150 Q-162 34 -162 18Z', C.yel, 'stroke="none"')
      + `<path d="M-160 14 H166 Q164 34 150 34 H-150 Q-162 34 -160 14Z" fill="${C.yel2}"/>` + P('M-162 18 Q-166 -6 -142 -12 L-76 -24 Q-34 -62 28 -64 Q92 -62 130 -26 L160 -16 Q172 -6 166 18 Q164 34 150 34 H-150 Q-162 34 -162 18Z', 'none', OO)
      + P('M-62 -24 Q-26 -54 28 -56 Q78 -54 108 -26Z', C.sky, sw(4)) + `<path d="M24 -56 L18 -24" ${sw(4)}/>` + hl('M-40 -32 Q-20 -46 4 -50', 4, .9)
      + `<path d="M-130 -2 H140" ${sw(3)} opacity=".35"/><path d="M-20 -22 V12" ${sw(3)} opacity=".35"/>`
      + P('M-150 -12 L-164 -32 H-130 L-128 -16', C.dark, sw(4)) + `<ellipse cx="156" cy="-6" rx="8" ry="5" fill="#fff" ${sw(3)}/><rect x="-162" y="-8" width="10" height="10" rx="3" fill="${C.cor}" ${sw(3)}/>`
      + R(-52, 32, 26, 12, 3, C.dark, sw(3.5)) + R(32, 32, 26, 12, 3, C.dark, sw(3.5))
      + [-96, 100].map(x => `<circle cx="${x}" cy="28" r="30" fill="${C.dark}" ${O}/><circle cx="${x}" cy="28" r="13" fill="${C.gray}" ${sw(3.5)}/><path d="M${x - 13} 28 H${x + 13} M${x} 15 V41" ${sw(2.5)}/>`).join('');
    const plume = `<g class="i-plume" style="transform-box:fill-box;transform-origin:50% 0%">` + puff([[-39, 66, 13], [-44, 90, 17], [-34, 118, 20], [-48, 142, 15], [45, 66, 13], [50, 90, 17], [40, 118, 20], [54, 140, 15]], '#fff', 4) + `</g>`;
    return svg('flyingcar', '0 0 720 480', [
      `<path d="M330 344 Q370 210 450 190" fill="none" ${sw(4)} stroke-dasharray="3 14"/>`,
      `<path d="M610 120 A160 160 0 0 1 640 280" fill="none" ${sw(6, C.cor)}/>` + arrowHead(640, 284, 100, C.cor, 20),
      `<path d="M330 120 A160 160 0 0 0 312 250" fill="none" ${sw(6, C.cor)} opacity=".5"/>`,
      `<g transform="translate(480 210) rotate(${rot})"><g class="i-car" ${FB}>${plume}${car}</g></g>`,
      `<path d="M600 300 H680 M620 320 H700 M590 340 H660" ${sw(4)} opacity=".35"/>`,
      R(10, 436, 700, 14, 7, C.paper2, O),
      P('M50 438 H330 V352Z', C.teal, OO), `<path d="M300 361 V438 M250 377 V438 M200 392 V438 M150 408 V438" ${sw(3)} opacity=".25"/>`, `<path d="M96 424 L320 356" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>`,
      puff([[332, 432, 14], [352, 424, 18], [378, 430, 14]], '#fff', 4),
    ].join(''), '原創跑車在空中翻轉');
  };

  // ───────── 22. 安索夫矩陣 ─────────
  I.ansoff = (o = {}) => {
    const cell = (k, x, y, fill, name, icon, on) => `<g class="i-q${k}">` + (on ? R(x - 8, y - 8, 246, 226, 14, 'none', sw(10, C.yel)) : '') + R(x, y, 230, 210, 6, fill, O) + icon + tx(x + 115, y + 160, name, 30, { c: on ? '#fff' : K }) + `</g>`;
    const q = o.hi === undefined ? 4 : o.hi;
    return svg('ansoff', '0 0 640 560', [
      R(152, 122, 460, 420, 8, SH, 'stroke="none"'),
      chip(255, 74, '現有產品', 22, '#fff'), chip(485, 74, '新產品', 22, C.cor, '#fff'),
      R(18, 126, 108, 200, 16, '#fff', T4) + tx(72, 218, '現有', 24) + tx(72, 250, '市場', 24),
      R(18, 336, 108, 200, 16, C.cor, T4) + tx(72, 428, '新', 24, { c: '#fff' }) + tx(72, 460, '市場', 24, { c: '#fff' }),
      cell(1, 140, 120, '#FFF3CF', '市場滲透', `<circle cx="255" cy="196" r="36" fill="#fff" ${O}/><circle cx="255" cy="196" r="22" fill="${C.cor}" ${T4}/><circle cx="255" cy="196" r="8" fill="#fff" ${sw(3)}/>`, q === 1),
      cell(2, 370, 120, '#E1ECFF', '產品開發', R(452, 170, 66, 54, 6, C.yel, O) + `<path d="M452 188 H518 M485 170 V188" ${sw(4)}/>` + star4(530, 162, 12), q === 2),
      cell(3, 140, 330, '#E3F5EE', '市場開發', `<circle cx="255" cy="406" r="36" fill="${C.sky}" ${O}/><path d="M219 406 H291 M255 370 Q232 406 255 442 M255 370 Q278 406 255 442" fill="none" ${sw(3.5)}/>`, q === 3),
      cell(4, 370, 330, q === 4 ? C.cor : '#ECE6FF', '多角化', `<g transform="rotate(35 485 404)">${P('M485 366 Q504 386 504 420 H466 Q466 386 485 366Z', '#fff')}<circle cx="485" cy="396" r="7" fill="${C.sky}" ${sw(3)}/>${P('M466 410 L454 428 H466Z M504 410 L516 428 H504Z', C.yel, sw(3.5))}${P('M474 420 H496 L485 442Z', C.yel, sw(3.5))}</g>`, q === 4),
      R(140, 120, 460, 420, 6, 'none', OO), `<path d="M370 120 V540 M140 330 H600" ${OO}/>`,
    ].join(''), '安索夫成長矩陣');
  };

  // ───────── 23. 主將與副將（棋子）─────────
  I.axes2 = (o = {}) => {
    const piece = (cls, cx, cy, rx, ry, h, ring, t, s) => `<g class="${cls}" ${FBB}>` + `<ellipse cx="${cx + 8}" cy="${cy + h + 8}" rx="${rx}" ry="${ry}" fill="${SHD}"/>`
      + P(`M${cx - rx} ${cy} V${cy + h} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy + h} V${cy}Z`, '#C9A06A') + `<path d="M${cx + rx * .55} ${cy + ry * .82} V${cy + h + ry * .82}" ${sw(3)} opacity=".2"/>`
      + `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#F6E7C8" ${O}/><ellipse cx="${cx}" cy="${cy}" rx="${f1(rx * .8)}" ry="${f1(ry * .8)}" fill="none" ${sw(5, ring)}/>`
      + `<text transform="translate(${cx} ${f1(cy + s * .34 * ry / rx)}) scale(1 ${f1(ry / rx * 1.15)})" font-size="${s}" text-anchor="middle" fill="${ring}" font-weight="900" ${FR}>${t}</text>`
      + `<path d="M${cx - rx * .7} ${cy - ry * .45} Q${cx - rx * .4} ${cy - ry * .82} ${cx} ${cy - ry * .88}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>` + `</g>`;
    const gl = [0, 1, 2, 3].map(i => { const t = (i + 1) / 5, y = f1(230 + 210 * t), x0 = f1(90 - 60 * t), x1 = f1(550 + 60 * t); return `M${x0} ${y} H${x1}`; }).join(' ') + ' ' + [1, 2, 3, 4, 5, 6, 7].map(i => { const t = i / 8; return `M${f1(90 + 460 * t)} 230 L${f1(30 + 580 * t)} 440`; }).join(' ');
    return svg('axes2', '0 0 640 480', [
      P('M90 230 H550 L610 440 H30Z', '#E8C48A', OO), `<path d="${gl}" ${sw(3, C.wood2)} opacity=".7"/>`, P('M30 440 H610 V464 H30Z', C.wood2, O),
      piece('i-sub', 470, 352, 74, 40, 24, C.blue, '副將', 40),
      piece('i-main', 262, 296, 124, 68, 36, C.cor, '主將', 70),
      `<g class="i-crown">${P('M222 210 L230 168 L250 190 L262 158 L274 190 L294 168 L302 210Z', C.yel)}<circle cx="262" cy="158" r="6" fill="${C.cor}" ${sw(3)}/></g>`,
      star4(150, 200, 12), star4(380, 200, 10),
    ].join(''), '主將與副將');
  };

  // ───────── 24. 人物關係圖 ─────────
  I.relmap = (o = {}) => {
    const PPL = o.people || [
      { n: '創辦人', x: 360, y: 100, bg: C.yel, c: C.dark, h: { style: 'side', hair: '#A9A5AE', glasses: true, skin: SKINS[0] }, shirt: C.dark, tie: C.cor },
      { n: '執行長', x: 118, y: 286, bg: C.sky, c: C.blue, h: { style: 'bob', hair: '#2B2422', skin: SKINS[3] }, shirt: C.blue },
      { n: '子公司總經理', x: 602, y: 286, bg: '#E3F5EE', c: C.teal, h: { style: 'spiky', hair: '#5A3A2A', skin: SKINS[1] }, shirt: C.teal, tie: C.yel },
      { n: '客戶代表', x: 360, y: 482, bg: '#ECE6FF', c: C.lil2, h: { style: 'bun', hair: '#8A5A3C', skin: SKINS[2] }, shirt: C.lil },
    ];
    const LK = o.links || [[0, 1, '交棒', K, ''], [0, 2, '力挺', C.cor, ''], [1, 2, '角力', C.cor, 'zig'], [2, 3, '多年交情', C.teal, ''], [1, 3, '重新談約', C.blue, 'dash']];
    const r = 62;
    const link = ([a, b, t, c, kind], i) => {
      const A = PPL[a], B = PPL[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
      const x1 = f1(A.x + ux * (r + 22)), y1 = f1(A.y + uy * (r + 22)), x2 = f1(B.x - ux * (r + 26)), y2 = f1(B.y - uy * (r + 26)), mx = f1((x1 + x2) / 2), my = f1((y1 + y2) / 2);
      const ang = Math.atan2(dy, dx) * 180 / Math.PI;
      let path;
      if (kind === 'zig') { let p = `M${x1} ${y1}`; const n = 8; for (let k = 1; k < n; k++) { const t = k / n; p += ` L${f1(x1 + (x2 - x1) * t + (k % 2 ? -1 : 1) * uy * 12)} ${f1(y1 + (y2 - y1) * t + (k % 2 ? 1 : -1) * ux * 12)}`; } path = `<path d="${p} L${x2} ${y2}" fill="none" ${sw(5, c)}/>` + arrowHead(x2 + ux * 6, y2 + uy * 6, ang, c) + arrowHead(x1 - ux * 6, y1 - uy * 6, ang + 180, c); }
      else path = `<path d="M${x1} ${y1} L${x2} ${y2}" fill="none" ${sw(5, c)}${kind === 'dash' ? ' stroke-dasharray="12 10"' : ''}/>` + arrowHead(f1(x2 + ux * 8), f1(y2 + uy * 8), ang, c);
      return `<g class="i-link-${i + 1}">${path}${chip(mx, my, t, 17, '#fff', c === K ? K : c)}</g>`;
    };
    const por = (p, i) => {
      const cid = uid('rm');
      return `<g class="i-p${i + 1}" ${FB}><clipPath id="${cid}"><circle cx="${p.x}" cy="${p.y}" r="${r}"/></clipPath><circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${p.bg}"/>`
        + `<g clip-path="url(#${cid})">${bust(p.x, p.y + 92, 1, { shirt: p.shirt, tie: p.tie, ...p.h })}</g><circle cx="${p.x}" cy="${p.y}" r="${r}" fill="none" ${sw(6)}/>`
        + chip(p.x, p.y + r + 22, p.n, 18, p.c, '#fff') + `</g>`;
    };
    return svg('relmap', '0 0 720 580', [
      LK.map(link).join(''), `<g class="i-spark">${P('M370 212 L354 238 H368 L358 262 L386 230 H372 L380 212Z', C.yel, sw(4))}</g>`, PPL.map(por).join(''),
    ].join(''), '人物關係圖');
  };

  // ───────── 25. AI 對話視窗 ─────────
  I.aichat = (o = {}) => {
    const user = o.user || '請把逐字稿所教的方法轉成 Skill', file = o.file === undefined ? '逐字稿.md' : o.file, size = o.fsize || '48 KB';
    const bot = o.bot || '好的，技能套件如下：', btns = o.btns || ['SKILL.md', 'references/ 參考資料', 'assets/ 示範稿'];
    const uw = Math.max(...[user].map(t => [...t].reduce((a, ch) => a + (/[\x00-\x7F]/.test(ch) ? .58 : 1), 0))) * 18 + 44, ux = Math.max(140, 548 - Math.max(uw, file ? 258 : 0));
    const ub = file ? 214 : 158, bc = [[C.yel, K], [C.teal, '#fff'], [C.lil, '#fff'], [C.blue, '#fff']];
    const btn = (y, c, fg, t) => `<g class="i-btn">${R(124, y, 304, 34, 17, c, sw(3.5))}${tx(144, y + 23, t, 16, { a: 'start', c: fg })}<path d="M406 ${y + 11} L414 ${y + 17} L406 ${y + 23}" fill="none" ${sw(3.5, fg)}/></g>`;
    return svg('aichat', '0 0 600 560', [
      R(42, 36, 540, 510, 24, SH, 'stroke="none"'),
      R(30, 24, 540, 510, 24, '#fff', 'stroke="none"'), P('M30 48 Q30 24 54 24 H546 Q570 24 570 48 V80 H30Z', C.paper2, 'stroke="none"'),
      R(30, 24, 540, 510, 24, 'none', OO), `<path d="M30 80 H570" ${O}/>`,
      `<circle cx="64" cy="52" r="8" fill="${C.cor}" ${sw(3)}/><circle cx="90" cy="52" r="8" fill="${C.yel}" ${sw(3)}/><circle cx="116" cy="52" r="8" fill="${C.grn}" ${sw(3)}/>`,
      star4(260, 52, 11, C.lil) + tx(318, 61, 'AI 助理', 22),
      `<g class="i-user">` + P(`M${ux + 22} 98 H526 Q548 98 548 120 V${ub - 18} Q548 ${ub - 6} 556 ${ub + 4} Q536 ${ub + 4} 526 ${ub} H${ux + 22} Q${ux} ${ub} ${ux} ${ub - 22} V120 Q${ux} 98 ${ux + 22} 98Z`, C.blue, O)
      + tx(528, 132, user, 18, { a: 'end', c: '#fff' })
      + (file ? `<g class="i-file">${R(320, 148, 214, 50, 12, '#fff', sw(3.5))}${fileIcon(332, 154, .62)}${tx(368, 180, file, 18, { a: 'start', f: FM })}${tx(522, 180, size, 13, { a: 'end', c: GR, f: FM, w: 700 })}</g>` : '') + `</g>`,
      `<g class="i-bot"><circle cx="66" cy="256" r="22" fill="${C.lil}" ${T4}/>` + star4(66, 256, 12, '#fff')
      + P('M122 234 H438 Q460 234 460 256 V392 Q460 414 438 414 H122 Q100 414 100 392 V262 Q100 246 92 238 Q110 236 122 234Z', C.paper, O)
      + tx(124, 266, bot, 18, { a: 'start' }) + btns.slice(0, 3).map((t, i) => btn(282 + i * 42, bc[i][0], bc[i][1], t)).join('') + `</g>`,
      `<g class="i-typing">${R(100, 428, 92, 36, 18, C.paper, sw(3.5))}<circle class="i-dot1" ${FB} cx="124" cy="446" r="6" fill="${GR}"/><circle class="i-dot2" ${FB} cx="146" cy="446" r="6" fill="${GR}"/><circle class="i-dot3" ${FB} cx="168" cy="446" r="6" fill="${GR}"/></g>`,
      R(50, 478, 500, 40, 20, '#fff', sw(3.5)) + tx(74, 504, '輸入訊息……', 16, { a: 'start', c: GR, w: 700 }) + `<circle cx="528" cy="498" r="15" fill="${C.blue}" ${sw(3)}/><path d="M521 498 H535 M529 492 L535 498 L529 504" fill="none" ${sw(3, '#fff')}/>`,
    ].join(''), 'AI 對話視窗');
  };

  // ───────── 26. 技能資料夾樹狀圖 ─────────
  I.skilltree = (o = {}) => {
    const rows = [[0, 'd', o.root || 'dba-long-case-writing-coach/'], [1, 'f', 'SKILL.md', 1], [1, 'd', 'references/'], [2, 'f', 'methodology.md'], [2, 'f', 'transcript-map.md'], [1, 'd', 'assets/'], [2, 'f', 'sample-opening-two-pages.md']];
    const Y = i => 116 + i * 42, X = l => 66 + l * 38;
    const fold = (x, y) => `<path d="M${x} ${y - 9} Q${x} ${y - 13} ${x + 4} ${y - 13} H${x + 10} L${x + 13} ${y - 9} H${x + 24} Q${x + 28} ${y - 9} ${x + 28} ${y - 5} V${y + 9} Q${x + 28} ${y + 13} ${x + 24} ${y + 13} H${x + 4} Q${x} ${y + 13} ${x} ${y + 9}Z" fill="${C.yel}"/>`;
    const file = (x, y, c = '#F4EFE5') => `<path d="M${x + 3} ${y - 13} H${x + 17} L${x + 24} ${y - 6} V${y + 13} H${x + 3}Z" fill="${c}"/><path d="M${x + 7} ${y + 1} H${x + 19} M${x + 7} ${y + 7} H${x + 17}" stroke="#23232B" stroke-width="2"/>`;
    const tree = `M${X(0) + 14} ${Y(0) + 16} V${Y(5)} M${X(0) + 14} ${Y(1)} H${X(1) - 4} M${X(0) + 14} ${Y(2)} H${X(1) - 4} M${X(0) + 14} ${Y(5)} H${X(1) - 4} M${X(1) + 14} ${Y(2) + 16} V${Y(4)} M${X(1) + 14} ${Y(3)} H${X(2) - 4} M${X(1) + 14} ${Y(4)} H${X(2) - 4} M${X(1) + 14} ${Y(5) + 16} V${Y(6)} H${X(2) - 4}`;
    return svg('skilltree', '0 0 640 440', [
      R(42, 42, 580, 380, 20, SH, 'stroke="none"'), R(30, 30, 580, 380, 20, '#23232B', OO),
      `<circle cx="62" cy="62" r="7" fill="${C.cor}"/><circle cx="84" cy="62" r="7" fill="${C.yel}"/><circle cx="106" cy="62" r="7" fill="${C.grn}"/>`, tx(320, 68, '技能資料夾', 16, { c: '#8E8A96', w: 700 }),
      `<path d="M30 86 H610" stroke="#3A3A44" stroke-width="3"/>`,
      `<rect x="${X(1) - 10}" y="${Y(1) - 19}" width="360" height="38" rx="9" fill="${C.yel}" opacity=".16"/>`,
      `<path d="${tree}" fill="none" stroke="#6B6772" stroke-width="2.5" stroke-linecap="round"/>`,
      rows.map(([l, k, t, hi], i) => `<g class="i-row-${i + 1}">` + (k === 'd' ? fold(X(l), Y(i)) : file(X(l), Y(i), hi ? C.yel : '#F4EFE5')) + tx(X(l) + 38, Y(i) + 7, t, 20, { a: 'start', c: hi ? C.yel : (k === 'd' ? '#fff' : '#D9D4CB'), f: FM, w: 700 }) + (hi ? chip(X(l) + 176, Y(i), '主檔', 14, C.cor, '#fff', { st: 'stroke="none"' }) : '') + `</g>`).join(''),
    ].join(''), '技能資料夾結構');
  };

  // ───────── 27. 三步漏斗：逐字稿→提示詞→SKILL.md ─────────
  I.pipeline = (o = {}) => {
    const band = (k, d, c, sd, label, fg, ly, nx, f) => `<g class="i-step${k}">` + P(d, c, 'stroke="none"') + `<path d="${sd}" fill="${SHD}"/>` + P(d, 'none', O)
      + `<circle cx="${nx}" cy="${ly - 10}" r="22" fill="#fff" ${T4}/>` + tx(nx, ly - 1, k, 24, { f: FM }) + tx(320, ly, label, 34, { c: fg, f }) + `</g>`;
    const chev = y => P(`M302 ${y} H338 L320 ${y + 18}Z`, K, sw(3));
    return svg('pipeline', '0 0 640 620', [
      `<g class="i-input">` + [[-12, 230], [4, 300], [14, 370]].map(([r, x]) => `<g transform="rotate(${r} ${x + 30} 40)">${R(x, 8, 62, 74, 5, '#fff', sw(4))}${lines(x + 10, 24, [42, 34, 42, 28], 12, 5)}</g>`).join('') + `</g>`,
      band('1', 'M60 96 H580 L530 206 H110Z', C.yel, 'M520 96 H580 L530 206 H476Z', '課堂逐字稿', K, 162, 48, FS),
      chev(210),
      band('2', 'M110 234 H530 L480 344 H160Z', C.teal, 'M474 234 H530 L480 344 H430Z', '提示詞', '#fff', 300, 98, FS),
      chev(348),
      band('3', 'M160 372 H480 L430 482 H210Z', C.cor, 'M426 372 H480 L430 482 H384Z', 'SKILL.md', '#fff', 438, 148, FM),
      hl('M78 106 H180', 5, .55), hl('M128 244 H210', 5, .5), hl('M178 382 H240', 5, .5),
      R(290, 482, 60, 26, 4, C.dark, O), `<path d="M320 512 V530" ${sw(5)}/>` + arrowHead(320, 540, 90, K, 14),
      `<g class="i-output">${fileIcon(296, 548, 1, C.cor)}${chip(450, 576, '可重複使用', 18, C.yel)}</g>`,
    ].join(''), '逐字稿到 SKILL.md 的三步漏斗');
  };

  // ───────── 28. 手寫筆記與逐字稿對照 ─────────
  I.notes = (o = {}) => {
    const sq = (x, y, w, c = C.blue2, a = 5) => { let d = `M${x} ${y}`; for (let i = 0; i < w; i += 14) d += ` q7 ${(i / 14) % 2 ? a : -a} 14 0`; return `<path d="${d}" fill="none" ${sw(3, c)}/>`; };
    let ruled = ''; for (let y = 110; y < 440; y += 32) ruled += `M48 ${y} H332 `;
    let rings = ''; for (let x = 72; x < 330; x += 32) rings += `<ellipse cx="${x}" cy="52" rx="6" ry="14" fill="none" ${sw(4)}/>`;
    const trows = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const y = 136 + i * 38, mk = { 1: C.yel, 4: C.pink, 6: '#9FE3D9' }[i]; return (mk ? `<rect class="i-mark-${i}" x="440" y="${y - 6}" width="${[0, 170, 0, 0, 150, 0, 160, 0][i]}" height="20" rx="4" fill="${mk}" opacity=".85"/>` : '') + tx(398, y + 8, `00:${12 + i}`, 11, { a: 'start', c: GR, f: FM, w: 700 }) + bar(444, y, [180, 160, 190, 140, 170, 186, 150, 120][i], 8, '#B9B2A4'); }).join('');
    return svg('notes', '0 0 700 500', [
      sh(350, 478, 320, 12),
      `<g class="i-notebook"><g transform="rotate(-4 190 260)">` + R(40, 52, 300, 400, 10, '#fff', OO) + `<path d="${ruled}" stroke="#BFD5F5" stroke-width="2"/><path d="M84 60 V448" stroke="${C.cor}" stroke-width="2" opacity=".5"/>` + rings
      + sq(96, 104, 190) + sq(96, 136, 150) + sq(96, 168, 210) + sq(96, 232, 170) + sq(96, 264, 120) + sq(96, 328, 196) + sq(96, 360, 140) + sq(96, 392, 80)
      + `<path d="M88 156 Q94 146 180 150 Q262 154 262 168 Q262 186 180 186 Q100 186 92 172" fill="none" ${sw(4, C.cor)}/>` + star5(64, 236, 14, C.yel, sw(3))
      + `<path d="M96 280 H232 M100 288 H220" ${sw(3.5, C.teal)}/>` + `<path d="M300 336 Q322 324 316 304" fill="none" ${sw(3, C.blue2)}/>` + arrowHead(316, 300, -90, C.blue2, 10)
      + `<path d="M246 392 L256 402 L276 380" fill="none" ${sw(4, C.grn)}/>` + `</g></g>`,
      `<g class="i-transcript"><g transform="rotate(3 520 270)">` + R(380, 66, 284, 390, 8, '#fff', OO) + R(383, 69, 278, 44, 6, C.paper2, 'stroke="none"') + `<path d="M380 113 H664" ${sw(4)}/>`
      + tx(400, 98, '逐字稿', 20, { a: 'start' }) + tx(644, 98, '第 3 堂', 14, { a: 'end', c: GR, w: 700 }) + trows + `</g></g>`,
      `<g class="i-links" fill="none" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 9">`
      + `<path d="M266 160 Q350 140 440 178" stroke="${C.cor}"/><path d="M234 276 Q340 300 444 300" stroke="${C.teal}"/><path d="M76 238 Q200 470 446 376" stroke="${C.yel2}"/></g>`
      + [[266, 160, C.cor], [440, 178, C.cor], [234, 276, C.teal], [444, 300, C.teal], [76, 238, C.yel2], [446, 376, C.yel2]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="6" fill="${c}" ${sw(3)}/>`).join(''),
    ].join(''), '手寫筆記與逐字稿對照');
  };

  // ───────── 29. 場記板與劇本 ─────────
  I.clapper = (o = {}) => {
    const stick = (y, cid) => `<clipPath id="${cid}"><rect x="60" y="${y}" width="320" height="40" rx="6"/></clipPath>` + R(60, y, 320, 40, 6, '#fff', 'stroke="none"')
      + `<g clip-path="url(#${cid})">${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${50 + i * 56} ${y} H${80 + i * 56} L${60 + i * 56} ${y + 40} H${30 + i * 56}Z" fill="${K}"/>`).join('')}</g>` + R(60, y, 320, 40, 6, 'none', OO);
    return svg('clapper', '0 0 640 500', [
      sh(330, 470, 280, 14),
      `<g class="i-script"><g transform="rotate(7 450 250)">` + R(338, 74, 240, 320, 6, C.paper2, O) + R(322, 90, 240, 320, 6, '#fff', O) + tx(442, 136, '劇本', 26, { f: FR })
      + lines(346, 160, [190, 170, 190, 150, 180, 160, 190, 120, 170, 140], 22, 8)
      + `<ellipse cx="420" cy="230" rx="84" ry="18" fill="none" ${sw(4, C.cor)}/><path d="M346 296 H500" ${sw(4, C.cor)}/><path d="M520 358 L530 368 L550 344" fill="none" ${sw(4, C.cor)}/>` + `</g></g>`,
      `<g transform="translate(560 170) rotate(130)"><g class="i-pen">${P('M0 0 L14 -7 L14 7Z', C.dark, sw(3.5))}${R(14, -10, 130, 20, 9, C.cor, O)}<rect x="100" y="-6" width="40" height="12" rx="5" fill="${C.cor2}"/>${R(14, -10, 130, 20, 9, 'none', O)}${R(40, -13, 8, 26, 3, C.dark, sw(3))}</g></g>`,
      R(60, 210, 320, 230, 12, '#2B2B33', OO), `<path d="M80 290 H360 M80 350 H360 M220 290 V350" stroke="#fff" stroke-width="3" opacity=".3"/>`,
      tx(88, 270, '選題', 50, { a: 'start', c: '#fff' }), R(222, 240, 128, 30, 15, C.yel, 'stroke="none"') + tx(286, 261, o.ep || '第 1 集', 16),
      tx(88, 328, '場次', 18, { a: 'start', c: '#C9C6CF' }) + tx(150, 330, '01', 26, { a: 'start', c: '#fff', f: FM }) + tx(236, 328, '鏡次', 18, { a: 'start', c: '#C9C6CF' }) + tx(298, 330, '03', 26, { a: 'start', c: '#fff', f: FM }),
      tx(88, 392, '導演', 18, { a: 'start', c: '#C9C6CF' }), `<path d="M150 392 Q170 372 186 392 T222 390 T260 388" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
      stick(170, uid('cl')),
      `<g transform="rotate(-16 64 170)"><g class="i-clap" style="transform-box:fill-box;transform-origin:0% 100%">${stick(130, uid('cl'))}</g></g>`,
      `<circle cx="72" cy="170" r="9" fill="${C.gray}" ${T4}/>`,
    ].join(''), '場記板與劇本');
  };

  // ───────── 30. 拉鋸：作者與個案公司 ─────────
  I.handshake = (o = {}) => {
    const fist = (x) => R(x, 204, 46, 56, 16, C.skin, O) + `<path d="M${x + 8} 220 H${x + 38} M${x + 8} 234 H${x + 38} M${x + 8} 248 H${x + 36}" ${sw(3)}/>`;
    return svg('handshake', '0 0 720 440', [
      `<g class="i-doc" ${FB}><g transform="rotate(-3 360 230)">` + R(286, 120, 148, 196, 6, '#fff', OO) + tx(360, 160, '個案稿', 22, { f: FR }) + lines(306, 180, [108, 96, 108, 80, 100, 70], 20, 8)
      + `<path d="M360 176 L352 198 L366 220 L354 244 L364 266" fill="none" ${sw(3)}/><path d="M300 210 L312 214 M300 240 L312 236 M420 210 L408 214 M420 240 L408 236" ${sw(3)} opacity=".5"/>` + `</g></g>`,
      `<g class="i-left">` + limb('M-20 300 Q120 290 266 236', C.blue, 40) + R(242, 210, 14, 50, 4, '#fff', O) + fist(254) + `</g>`,
      `<g class="i-right">` + limb('M740 300 Q600 290 454 236', C.cor, 40) + R(464, 210, 14, 50, 4, '#fff', O) + fist(420) + `</g>`,
      `<path d="M250 180 L238 166 M268 172 L264 154 M470 180 L482 166 M452 172 L456 154" ${sw(4)}/>`,
      `<path d="M220 368 H70" fill="none" ${sw(7, C.blue)}/>` + arrowHead(60, 368, 180, C.blue, 20), `<path d="M500 368 H650" fill="none" ${sw(7, C.cor)}/>` + arrowHead(660, 368, 0, C.cor, 20),
      `<g class="i-tag-l">${chip(110, 200, '作者', 24, '#fff', C.blue2)}</g>`, `<g class="i-tag-r">${chip(600, 200, '個案公司', 24, '#fff', C.cor2)}</g>`,
      `<path d="M152 168 Q158 180 152 186 Q146 180 152 168Z" fill="${C.water}" ${sw(3)}/>`,
    ].join(''), '作者與個案公司拉鋸');
  };

  // ───────── 31. 股價走勢（示意）─────────
  I.stock = (o = {}) => {
    const pts = [[80, 330], [128, 302], [170, 312], [214, 252], [256, 264], [296, 204], [330, 178], [362, 296], [392, 330], [432, 300], [472, 318], [520, 290]];
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join(' ');
    return svg('stock', '0 0 600 460', [
      R(52, 52, 520, 360, 22, SH, 'stroke="none"'), R(40, 40, 520, 360, 22, '#fff', OO),
      tx(70, 90, '股價走勢', 24, { a: 'start' }), chip(212, 82, '示意圖', 14, C.paper2),
      `<path d="M70 160 H530 M70 220 H530 M70 280 H530 M70 340 H530" stroke="#E6E1D8" stroke-width="3"/>`,
      `<path d="${d} L520 370 H80Z" fill="${C.sky}" opacity=".7"/>`,
      `<path class="i-line" d="${d}" fill="none" ${sw(7, C.blue)}/>`, `<path class="i-dip" d="M330 178 L362 296 L392 330" fill="none" ${sw(8, C.cor)}/>`,
      `<path d="M70 370 H530" ${sw(4)}/>`, `<circle cx="330" cy="178" r="8" fill="#fff" ${T4}/><circle cx="392" cy="330" r="8" fill="${C.cor}" ${T4}/>`,
      `<g class="i-down">${R(400, 196, 56, 56, 14, C.cor, O)}${P('M418 208 H438 V226 H448 L428 244 L408 226 H418Z', '#fff', sw(3))}</g>`,
      `<g class="i-q" ${FB}><path d="M490 104 L478 128 L506 112Z" fill="${C.yel}" ${O}/><circle cx="520" cy="72" r="48" fill="${C.yel}" ${OO}/>` + tx(520, 94, '？', 60) + `</g>`,
    ].join(''), '股價下跌示意圖');
  };

  // ───────── 32. 瞎子摸象 ─────────
  I.elephant = (o = {}) => {
    const E1 = '#B4BFD4', E2 = '#9AA6BE', cid = uid('el');
    return svg('elephant', '0 0 720 560', [
      `<clipPath id="${cid}"><rect x="0" y="0" width="720" height="560" rx="26"/></clipPath>`, R(0, 0, 720, 560, 26, '#FFF7E6', 'stroke="none"'),
      `<g clip-path="url(#${cid})"><rect x="0" y="470" width="720" height="90" fill="#E8DEC8"/>`,
      sh(390, 500, 260, 16),
      R(470, 330, 58, 148, 24, E2, O), R(278, 330, 58, 148, 24, E2, O),
      limb('M590 262 Q634 296 624 352', E2, 9), P('M612 348 Q620 380 628 350 Q640 360 636 340 Z', C.dark, sw(4)),
      P('M240 206 Q300 130 420 134 Q562 138 604 234 Q632 322 560 370 Q460 404 330 384 Q238 364 228 300Z', E1, OO), `<path d="M300 370 Q450 400 560 366 Q610 340 618 290 Q600 360 470 372 Q380 380 300 370Z" fill="${SHD}"/>`, hl('M330 160 Q400 146 470 156', 6, .6),
      R(304, 344, 62, 150, 24, E1, O), R(500, 344, 62, 150, 24, E1, O),
      [320, 336, 352, 516, 532, 548].map(x => `<ellipse cx="${x}" cy="484" rx="6" ry="4" fill="#fff" ${sw(2.5)}/>`).join(''),
      `<circle cx="210" cy="214" r="104" fill="${E1}" ${OO}/>`,
      P('M150 272 Q124 336 136 398 Q142 436 112 446 Q86 452 80 432 Q76 414 96 412 Q112 412 114 396 Q104 334 128 262Z', E1, O), `<path d="M118 330 h16 M116 350 h16 M118 370 h16" ${sw(3)} opacity=".5"/>`,
      `<g class="i-ear" style="transform-box:fill-box;transform-origin:20% 50%">` + P('M246 140 Q352 110 364 224 Q370 320 284 312 Q238 304 246 230Z', E1, O) + P('M262 160 Q336 144 342 226 Q344 290 288 288 Q258 284 262 230Z', C.pink, 'stroke="none"', ' opacity=".6"') + `</g>`,
      `<ellipse cx="178" cy="196" rx="10" ry="13" fill="${K}"/><circle cx="182" cy="190" r="4" fill="#fff"/><path d="M160 168 Q176 158 192 166" fill="none" ${sw(4)}/>`,
      `<ellipse cx="166" cy="236" rx="17" ry="9" fill="${C.pink}" opacity=".6"/>`, P('M168 282 Q150 300 160 312 Q172 300 180 286Z', '#fff', sw(4)), `<path d="M190 268 Q206 276 220 266" fill="none" ${sw(4)}/>`,
      `<g class="i-hand-1">${hand(30, 432, -4, C.cor, { from: [-40, 446] })}</g>`,
      `<g class="i-hand-2">${hand(326, 92, 88, C.blue, { from: [322, -40] })}</g>`,
      `<g class="i-hand-3">${hand(250, 462, -24, C.teal, { from: [176, 580] })}</g>`,
      `<g class="i-hand-4">${hand(686, 352, 180, C.yel, { from: [770, 360] })}</g>`,
      `<g class="i-hand-5">${hand(494, 86, 96, C.lil, { from: [508, -40] })}</g>`,
      `<g class="i-tags">${chip(74, 378, '像水管', 18)}${chip(240, 40, '像扇子', 18)}${chip(150, 520, '像柱子', 18)}${chip(660, 426, '像繩子', 18)}${chip(590, 46, '像牆壁', 18)}</g></g>`, R(0, 0, 720, 560, 26, 'none', OO),
    ].join(''), '瞎子摸象');
  };

  // ───────── 33. 燈泡（加碼）─────────
  I.lightbulb = (o = {}) => svg('lightbulb', '0 0 400 480', [
    `<g class="i-rays" ${FB}><path d="M200 22 V-6 M318 66 L338 46 M82 66 L62 46 M360 180 H388 M40 180 H12 M330 290 L350 306 M70 290 L50 306" fill="none" ${sw(7, C.yel2)}/></g>`,
    P('M200 62 C120 62 82 120 86 180 C90 232 130 252 140 300 H260 C270 252 310 232 314 180 C318 120 280 62 200 62Z', C.yel, 'stroke="none"'),
    `<path d="M250 76 C300 100 318 150 312 190 C306 236 270 256 260 300 H232 C246 250 286 228 290 182 C294 140 276 100 250 76Z" fill="${C.yel2}"/>`,
    P('M200 62 C120 62 82 120 86 180 C90 232 130 252 140 300 H260 C270 252 310 232 314 180 C318 120 280 62 200 62Z', 'none', OO),
    hl('M126 160 Q128 112 168 94', 9, .85),
    `<path d="M172 300 V240 Q186 210 200 240 Q214 210 228 240 V300" fill="none" ${sw(5)}/>`,
    R(138, 300, 124, 26, 8, C.gray, O), R(146, 326, 108, 24, 8, '#AEB0BA', O), R(156, 350, 88, 22, 8, C.gray, O), P('M176 372 H224 Q218 396 200 396 Q182 396 176 372Z', C.dark, O),
  ].join(''), '靈感燈泡');

  // ───────── 34. 問號泡泡（加碼）─────────
  I.question = (o = {}) => svg('question', '0 0 400 400', [
    sh(200, 384, 120, 12),
    P('M200 30 C300 30 360 92 360 180 C360 268 300 326 210 328 L150 372 L160 320 C86 304 40 250 40 180 C40 92 100 30 200 30Z', C.cor, OO),
    `<path d="M300 60 C350 96 362 160 350 210 C330 280 270 316 214 324 C300 290 336 230 330 170 C326 120 312 86 300 60Z" fill="${C.cor2}" opacity=".6"/>`,
    hl('M86 150 Q96 92 150 70', 9, .7),
    `<g class="i-mark" ${FB}>${tx(200, 252, '？', 190, { c: '#fff', f: FR })}</g>`,
    star4(352, 52, 18), star4(54, 300, 12),
  ].join(''), '問號泡泡');

  // ───────── 36. 桌上待處理的文件堆 ─────────
  I.deskdocs = (o = {}) => {
    const docs = o.docs || ['銀行貸款文件', '人力調整計畫', '政府補助計畫書'];
    const W = 210, H = 270;
    const doc = (x, y, r, t, band, i) => `<g class="i-doc-${i + 1}" transform="rotate(${r} ${x + W / 2} ${y + H / 2})">` + R(x + 8, y + 8, W, H, 8, SH, 'stroke="none"') + R(x, y, W, H, 8, '#fff', OO)
      + `<rect x="${x}" y="${y}" width="${W}" height="54" rx="8" fill="${band}"/><rect x="${x}" y="${y + 40}" width="${W}" height="14" fill="${band}"/>` + R(x, y, W, H, 8, 'none', OO) + `<path d="M${x} ${y + 54} H${x + W}" ${T4}/>`
      + tx(x + W / 2, y + 36, t, 21, { c: band === C.yel ? K : '#fff' }) + lines(x + 22, y + 82, [166, 150, 160, 100, 0, 158, 130, 150], 22, 9) + `</g>`;
    return svg('deskdocs', '0 0 880 500', [
      sh(440, 478, 410, 16),
      R(24, 370, 832, 40, 8, C.wood, OO), `<rect x="30" y="396" width="820" height="10" fill="${C.wood2}" opacity=".7"/>`, R(70, 408, 26, 70, 4, C.wood2, O), R(784, 408, 26, 70, 4, C.wood2, O),
      `<g class="i-tv">` + R(660, 196, 180, 122, 10, C.dark, OO) + R(674, 210, 152, 94, 5, '#23232B', sw(3)) + `<path d="M688 224 L716 224 M688 236 L704 236" ${sw(4, '#4A4A56')}/>` + `<path d="M726 318 L714 352 H786 L774 318" fill="${C.gray}" ${O}/>` + R(704, 350, 92, 18, 5, C.dark, O)
      + `<circle cx="822" cy="304" r="5" fill="${C.cor}"/>` + tx(750, 270, 'OFF', 24, { c: '#5C5C68', f: FM }) + tx(750, 172, '頒獎直播已關掉', 18, { c: GR }) + `</g>`,
      doc(40, 92, -6, docs[0], C.blue, 0), doc(232, 66, 2, docs[1], C.teal, 1), doc(422, 96, 7, docs[2], C.yel, 2),
      `<g transform="translate(520 360) rotate(-18)">` + R(0, -8, 120, 16, 7, C.cor, O) + P('M120 -8 L140 0 L120 8Z', C.paper2, sw(4)) + `</g>`,
    ].join(''), '桌上待處理的文件：' + docs.join('、'));
  };

  // ───────── 37. 零散、沒有順序的對話 ─────────
  I.scatter = (o = {}) => {
    const bub = (x, y, w, h, r, c, ws, tail, i) => `<g class="i-bub-${i}" transform="rotate(${r} ${x + w / 2} ${y + h / 2})">` + R(x + 6, y + 6, w, h, 18, SH, 'stroke="none"')
      + P(`M${x + 18} ${y} H${x + w - 18} Q${x + w} ${y} ${x + w} ${y + 18} V${y + h - 18} Q${x + w} ${y + h} ${x + w - 18} ${y + h} H${x + (tail ? w * .3 : w * .7) + 14} L${x + (tail ? w * .3 : w * .7) - 6} ${y + h + 22} L${x + (tail ? w * .3 : w * .7) - 2} ${y + h} H${x + 18} Q${x} ${y + h} ${x} ${y + h - 18} V${y + 18} Q${x} ${y} ${x + 18} ${y}Z`, c, O)
      + lines(x + 20, y + 22, ws, 20, 8, c === '#fff' ? LN : 'rgba(255,255,255,.75)') + `</g>`;
    return svg('scatter', '0 0 660 500', [
      bub(40, 40, 230, 92, -8, '#fff', [170, 120, 150], 1, 1), bub(330, 26, 200, 74, 7, C.sky, [150, 100], 0, 2),
      bub(120, 176, 180, 70, 11, C.paper2, [130, 90], 1, 3), bub(370, 150, 250, 100, -5, '#fff', [200, 160, 110], 0, 4),
      bub(40, 300, 200, 84, 6, C.sky, [150, 120, 70], 1, 5), bub(300, 300, 160, 66, -12, C.paper2, [110, 70], 0, 6), bub(480, 320, 150, 72, 9, '#fff', [100, 80], 1, 7),
      `<path d="M262 140 Q300 170 280 200 Q260 230 300 260" fill="none" ${sw(3.5, GR)} stroke-dasharray="6 8"/>` + `<path d="M520 270 Q470 290 500 330" fill="none" ${sw(3.5, GR)} stroke-dasharray="6 8"/>`,
      `<g class="i-q">` + tx(588, 120, '？', 64, { c: C.cor, r: 12 }) + tx(70, 470, '？', 48, { c: C.lil, r: -10 }) + tx(470, 470, '…', 48, { c: GR }) + `</g>`,
    ].join(''), '零散、沒有順序的對話');
  };
  I.funnel = I.pipeline;
  return I;
})();
if (typeof module !== 'undefined') module.exports = ILLU;

// ═════════ 媒材元件 media.js  v1.0（2026-10-19）═════════
// 載入順序：engine.js → chars.js → components.js → illustrations.js → media.js（之後才是 SPEC 與 frame.js）。
// 新增元件：B.illu（插畫）、B.scene（插畫＋周圍標籤）、B.photo（照片相框）、B.news（新聞剪報）、B.pair（兩張並排）、B.casedoc（個案本文段落依序亮起）。
// 照片與截圖統一從 IMG 取：build 時注入 const IMG_DATA = { key: 'data:image/...' }；沒有注入時 p.img 也可以直接給網址。
const IMG = (typeof IMG_DATA !== 'undefined') ? IMG_DATA : {};
const imgSrc = k => (k && IMG[k]) || k || '';

(function () {
  if (document.getElementById('media-css')) return;
  const st = document.createElement('style'); st.id = 'media-css';
  st.textContent = `
.m-ill{position:relative}
.m-ill .m-idle{position:relative;width:100%;will-change:transform;transform-origin:50% 60%}
.m-anchor{position:absolute;width:0;height:0;z-index:3}
.m-anchor>.r{position:absolute;left:0;top:0;transform-origin:50% 50%}
.m-anchor .chip{position:absolute;left:0;top:0;translate:-50% -50%}
.m-photo{position:relative;background:#fff;border:6px solid var(--ink);border-radius:10px;box-shadow:12px 12px 0 var(--ink);padding:18px 18px 0;text-align:left}
.m-photo .m-img{position:relative;overflow:hidden;border:4px solid var(--ink);border-radius:4px;background:#d9d3c8}
.m-photo .m-img img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;transform-origin:50% 50%;will-change:transform;display:block}
.m-photo .m-img:after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 0 2px rgba(255,255,255,.35);pointer-events:none}
.m-foot{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:16px 4px 16px}
.m-foot .chip{font-size:38px}
.m-src{font-family:"Space Grotesk","Noto Sans TC",sans-serif;font-size:23px;font-weight:700;color:#6b6772;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;line-height:1.3}
.m-tape{position:absolute;top:-20px;width:150px;height:42px;z-index:3;background:rgba(255,224,130,.86);
  background-image:repeating-linear-gradient(90deg,rgba(255,255,255,.18) 0 6px,transparent 6px 14px);
  clip-path:polygon(0 12%,6% 0,12% 14%,18% 2%,24% 12%,30% 0,36% 10%,42% 0,50% 12%,58% 0,64% 12%,70% 0,78% 12%,84% 2%,90% 14%,96% 0,100% 10%,100% 88%,95% 100%,89% 86%,83% 100%,77% 88%,70% 100%,63% 88%,56% 100%,49% 88%,42% 100%,35% 88%,28% 100%,21% 88%,14% 100%,7% 88%,0 100%)}
.m-tape.l{left:-34px;transform:rotate(-26deg)}.m-tape.r{right:-34px;transform:rotate(24deg)}
.m-news{position:relative;background:#fff;border:6px solid var(--ink);border-radius:18px;box-shadow:12px 12px 0 var(--ink);overflow:hidden;text-align:left}
.m-nbar{display:flex;align-items:center;gap:16px;height:66px;padding:0 24px;background:#EDE8DE;border-bottom:5px solid var(--ink)}
.m-nbar .m-dots{display:flex;gap:8px;flex:none}.m-nbar .m-dots i{width:17px;height:17px;border-radius:50%;border:3px solid var(--ink)}
.m-nbar .m-dots i:nth-child(1){background:#FF5D4A}.m-nbar .m-dots i:nth-child(2){background:#FFD23F}.m-nbar .m-dots i:nth-child(3){background:#2BB673}
.m-outlet{font-weight:900;font-size:30px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:"Noto Serif TC","Noto Serif CJK TC",serif}
.m-date{margin-left:auto;font-size:24px;font-weight:700;color:#6b6772;white-space:nowrap;font-family:"Space Grotesk","Noto Sans TC",sans-serif}
.m-shot{position:relative;overflow:hidden;background:#fff;border-bottom:5px solid var(--ink)}
.m-shot .m-pan{position:absolute;inset:0;transform-origin:30% 30%;will-change:transform}
.m-shot img{position:absolute;left:0;top:0;max-width:none;display:block}
.m-shot .m-fade{position:absolute;left:0;right:0;bottom:0;height:70px;background:linear-gradient(rgba(255,255,255,0),#fff);pointer-events:none}
.m-ul{position:absolute;height:10px;border-radius:5px;background:#FF5D4A;transform-origin:0 50%;mix-blend-mode:multiply}
.m-box{position:absolute;border:7px solid #FF5D4A;border-radius:14px;box-shadow:0 0 0 4px rgba(255,255,255,.7)}
.m-head{padding:20px 30px 4px;font-weight:900;font-size:44px;line-height:1.32}
.m-hl{background-image:linear-gradient(#FF5D4A,#FF5D4A);background-repeat:no-repeat;background-position:0 94%;background-size:0% 9px;padding-bottom:2px}
.m-news .m-src{padding:8px 30px 20px}
.m-case{position:relative}
.m-page{position:absolute;left:0;top:0;bottom:0;background:#fff;border:6px solid var(--ink);border-radius:14px;box-shadow:12px 12px 0 var(--ink)}
.m-page:before{content:"";position:absolute;right:-6px;top:24px;bottom:24px;width:12px;background:repeating-linear-gradient(#fff 0 4px,#cfc9be 4px 6px);border:4px solid var(--ink);border-left:0;border-radius:0 6px 6px 0;transform:translateX(100%)}
.m-ph{position:absolute;left:30px;top:26px;display:flex;align-items:center;gap:14px;border-bottom:5px solid var(--ink);padding-bottom:14px;text-align:left}
.m-ph .t{font-weight:900;font-size:40px;line-height:1.1;white-space:nowrap;font-family:"Noto Serif TC","Noto Serif CJK TC",serif}
.m-ph .m{margin-left:auto;font-size:22px;font-weight:700;color:#6b6772;white-space:nowrap}
.m-row{position:absolute;left:30px;display:flex;align-items:center}
.m-blk{position:relative;padding:8px 14px;border-radius:8px}
.m-blk .m-mk{position:absolute;left:-4px;right:-4px;top:2px;bottom:2px;background:#FFD23F;border-radius:8px;transform-origin:0 50%;mix-blend-mode:multiply}
.m-blk .m-ln{position:relative;height:12px;border-radius:6px;background:#CFC9BE;margin:10px 0}
.m-blk .m-no{position:absolute;left:-26px;top:50%;width:16px;height:16px;margin-top:-8px;border-radius:50%;background:#CFC9BE}
.m-lab{position:absolute;display:flex;align-items:center;gap:12px;white-space:nowrap;font-weight:900;line-height:1.15}
.m-lab b{flex:none;width:52px;height:52px;border-radius:50%;border:5px solid var(--ink);display:flex;align-items:center;justify-content:center;font-family:"Space Grotesk",sans-serif;font-size:28px;background:#fff}
.m-lab.on b{background:var(--accent,#FF5D4A);color:#fff}
.m-arrow{position:absolute;height:8px;border-radius:4px;background:var(--ink);transform-origin:0 50%}
`;
  document.head.appendChild(st);
})();

// ───────── 共用：輕微待機動作、插畫部件動畫 ─────────
function mIdle(node, mode, t0, amp = 1) {
  if (!node || mode === 'none') return;
  const ph = (t0 * 1.7) % 6.283;
  tick(t => {
    const d = Math.max(0, t - t0);
    const y = mode === 'bob' ? Math.sin(d * 2.2 + ph) * 7 * amp : Math.sin(d * 1.3 + ph) * 6 * amp;
    const r = mode === 'bob' ? Math.sin(d * 1.1 + ph) * 1.0 * amp : Math.sin(d * .8 + ph) * .6 * amp;
    node.style.transform = `translateY(${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg)`;
  }, t0, t0 + 90);
}
const PART_FX = {
  pop: [[-ε, { o: 0, s: .3 }], [0, { o: 0, s: .3 }], [.34, { o: 1, s: 1 }, 'back']],
  show: [[-ε, { o: 0 }], [0, { o: 0 }], [.3, { o: 1 }]],
  hide: [[0, { o: 1 }], [.3, { o: 0 }]],
  pulse: [[0, { s: 1 }], [.18, { s: 1.16 }, 'out'], [.5, { s: 1 }, 'io']],
  focus: [[0, { s: 1, o: 1 }], [.4, { s: 1.12 }, 'back']],
  dim: [[0, { o: 1 }], [.35, { o: .28 }]],
  grow: [[-ε, { sy: 0 }], [0, { sy: 0 }], [.7, { sy: 1 }, 'out']],
  drop: [[-ε, { o: 0, y: -70 }], [0, { o: 0, y: -70 }], [.45, { o: 1, y: 0 }, 'back']],
  shake: [[0, { r: 0 }], [.06, { r: -7 }], [.12, { r: 7 }], [.18, { r: -5 }], [.24, { r: 4 }], [.32, { r: 0 }]],
  wipe: [[-ε, { o: 0, cl: 100 }], [0, { o: 1, cl: 100 }], [.6, { cl: 0 }, 'io']],
};
// 持續型：spin（自轉）、bob（上下浮動）、ring（鬧鈴抖動）、blink（打字點點，依序閃）
const PART_LOOP = {
  spin: (n, t0) => tick(t => { n.style.transform = `rotate(${((t - t0) * 120).toFixed(1)}deg)`; }, t0, t0 + 60),
  bob: (n, t0) => tick(t => { n.style.transform = `translateY(${(Math.sin((t - t0) * 2.6) * 6).toFixed(2)}px) rotate(${(Math.sin((t - t0) * 1.6) * 1.5).toFixed(2)}deg)`; }, t0, t0 + 60),
  ring: (n, t0) => tick(t => { const d = t - t0; n.style.transform = `rotate(${(Math.sin(d * 48) * 5 * (0.6 + 0.4 * Math.abs(Math.sin(d * 1.5)))).toFixed(2)}deg)`; }, t0, t0 + 60),
  blink: (n, t0, i = 0) => tick(t => { const k = ((t - t0) * 2.2 - i * .28) % 1; n.style.opacity = (k > 0 && k < .4 ? 1 : .35).toFixed(2); n.style.transform = `translateY(${k > 0 && k < .4 ? -4 : 0}px)`; }, t0, t0 + 60),
};
function partAnim(n, t, kf, i = 0) {
  if (n instanceof SVGElement && !n.style.transformBox) { n.style.transformBox = 'fill-box'; if (!n.style.transformOrigin) n.style.transformOrigin = '50% 50%'; }
  if (typeof kf === 'string') {
    if (PART_LOOP[kf]) return PART_LOOP[kf](n, t, i);
    kf = PART_FX[kf]; if (!kf) return;
  }
  if (Array.isArray(kf)) K(n, kf.map(([dt, p, e]) => [t + dt, p, e]));
  else { const { d = .4, e = 'out', ...to } = kf; K(n, [[t, {}], [t + d, to, e]]); }
}
function mParts(root, parts) {
  (parts || []).forEach(([sel, at, kf]) => root.querySelectorAll(sel).forEach((n, i) => partAnim(n, tAt(at), kf, i)));
}
const mAR = svg => { const m = /viewBox="\s*([-\d.]+)[ ,]+([-\d.]+)[ ,]+([-\d.]+)[ ,]+([-\d.]+)/.exec(svg); return m ? +m[4] / +m[3] : .75; };
function mIlluBox(A, p, reserve) {
  const svg = ILLU[p.name] ? ILLU[p.name](p.opts || {}) : `<div class="chip cor">找不到插畫：${p.name}</div>`;
  const ar = mAR(svg), w = Math.round(Math.min(p.w || 760, 980, (p.maxh || (1000 - reserve)) / ar));
  const box = div(`<div class="m-ill" style="width:${w}px"><div class="m-idle">${svg}</div></div>`, '', A, `width:${w}px`);
  return { box, w, h: w * ar };
}

// ───────── B.illu：插畫＋可選大字、副標、補充說明 ─────────
// {name, opts, w, t, ts, sub, subc, note, anim:'float'|'bob'|'none', parts:[[selector, at, fx]]}
B.illu = (A, p, R) => {
  const reserve = (p.t ? (p.ts || 92) * 1.25 + 34 : 0) + (p.sub ? 100 : 0) + (p.note ? 150 : 0);
  if (p.sub) pop(div(`<span class="chip ${p.subc || ''}" style="font-size:${p.subs || 42}px">${p.sub}</span>`, '', A), R(0));
  const { box } = mIlluBox(A, p, reserve);
  const t0 = p.sub ? R(0) + .15 : R(0);
  pop(box, t0, null, { from: .72, d: .5 });
  mIdle(box.querySelector('.m-idle'), p.anim || 'float', t0 + .5);
  mParts(box, p.parts);
  if (p.t) pop(div(`<div class="big serif" style="font-size:${FITW(p.t, p.ts || 92)}px">${p.t}</div>`, '', A), Math.min(R(1), t0 + .6), null, { from: .5 });   // 短句只有一段字幕時，標題不要等到句子結束才出現
  if (p.note) fly(div(`<div class="note">${p.note}</div>`, '', A, 'max-width:900px'), R(p.t ? 2 : 1), null, { dy: 40 });
};

// ───────── B.scene：插畫＋周圍依序跳出的標籤 ─────────
// {name, opts, w, chips:[[文字, x%, y%, 色]], t, ts, note, anim, parts}；x、y 是插畫寬高的百分比（0–100），色為 chip 類別：''(黃) teal cor blue lil grn white ink
B.scene = (A, p, R) => {
  const reserve = (p.t ? (p.ts || 88) * 1.25 + 34 : 0) + (p.note ? 150 : 0);
  const { box } = mIlluBox(A, p, reserve);
  pop(box, R(0), null, { from: .72, d: .5 });
  mIdle(box.querySelector('.m-idle'), p.anim || 'float', R(0) + .5);
  mParts(box, p.parts);
  const ill = box.querySelector('.m-ill');
  (p.chips || []).forEach(([t, x, y, c], i) => {
    const an = div('', 'm-anchor', ill, `left:${x}%;top:${y}%`);
    const ch = div(`<span class="chip ${c || ''}" style="font-size:${p.cs || 40}px">${t}</span>`, '', an);
    pop(ch, R(i + 1), null, { from: .3, r: (i % 2 ? 3 : -3) });
  });
  const n = (p.chips || []).length;
  if (p.t) pop(div(`<div class="big serif" style="font-size:${FITW(p.t, p.ts || 88)}px">${p.t}</div>`, '', A), R(n + 1), null, { from: .5 });
  if (p.note) fly(div(`<div class="note">${p.note}</div>`, '', A, 'max-width:900px'), R(n + (p.t ? 2 : 1)), null, { dy: 40 });
};

// ───────── B.photo：裱框照片（白邊、墨線、硬陰影、膠帶、說明與來源）─────────
// {img, cap, capc, src, w, h, pos(object-position), kb:'in'|'out'|'left'|'right'|'none', dur, tape, tilt, t, note}
B.photo = (A, p, R) => {
  const reserve = (p.t ? 130 : 0) + (p.note ? 140 : 0);
  const W = Math.min(p.w || 820, 900);
  const foot = (p.cap ? 72 : 0) + (p.src ? 34 : 0) + 32;
  let H = p.h || Math.round(W * .68);
  const extra = 18 + foot + 12 + 26;
  if (H + extra > 1000 - reserve) H = 1000 - reserve - extra;
  const tilt = p.tilt ?? -1.6;
  const fr = div(`<div class="m-photo" style="width:${W + 48}px;transform:rotate(${tilt}deg)">${p.tape === false ? '' : '<i class="m-tape l"></i><i class="m-tape r"></i>'}
    <div class="m-img" style="height:${H}px"><img src="${imgSrc(p.img)}" alt="" style="object-position:${p.pos || '50% 50%'}"></div>
    <div class="m-foot">${p.cap ? `<span class="chip ${p.capc || ''}">${p.cap}</span>` : ''}${p.src ? `<span class="m-src">${p.src}</span>` : ''}</div></div>`, '', A);
  const t0 = R(0);
  pop(fr, t0, null, { from: .82, d: .45, r: 0 });
  const img = fr.querySelector('img'), kb = p.kb || 'in', dur = p.dur || 7;
  if (kb !== 'none') tick(t => {
    const k = EASE.io(prog(t, t0, t0 + dur));
    const s = kb === 'out' ? lerp(1.14, 1.02, k) : kb === 'in' ? lerp(1.02, 1.14, k) : 1.12;
    const x = kb === 'left' ? lerp(3, -3, k) : kb === 'right' ? lerp(-3, 3, k) : 0;
    img.style.transform = `scale(${s.toFixed(4)}) translateX(${x.toFixed(2)}%)`;
  }, t0 - .2, t0 + dur + 30);
  if (p.t) pop(div(`<div class="big serif" style="font-size:${FITW(p.t, p.ts || 84)}px">${p.t}</div>`, '', A), R(1), null, { from: .5 });
  if (p.note) fly(div(`<div class="note">${p.note}</div>`, '', A, 'max-width:900px'), R(p.t ? 2 : 1), null, { dy: 40 });
};

// ───────── B.news：新聞剪報版面（媒體列＋截圖裁切＋標題紅線）─────────
// {img, outlet, date, head, src, crop:[x,y,w,h](原圖像素), w, maxh, ul:[x,y,w](原圖像素，截圖內畫紅線), box:[x,y,w,h](原圖像素，紅框), tilt, t, note}
B.news = (A, p, R) => {
  const reserve = (p.t ? 130 : 0) + (p.note ? 140 : 0);
  const W = Math.min(p.w || 900, 940), inner = W - 12;
  const [cx, cy, cw, ch] = p.crop || [0, 0, p.iw || 1600, Math.round((p.iw || 1600) * .6)];
  const k = inner / cw;
  const headH = p.head ? Math.ceil([...p.head].length * 44 / (inner - 60)) * 58 + 26 : 0;
  const maxH = Math.min(p.maxh || 560, 1000 - reserve - 66 - headH - (p.src ? 60 : 24) - 30);
  const H = Math.min(Math.round(ch * k), maxH);
  const card = div(`<div class="m-news" style="width:${W}px;transform:rotate(${p.tilt ?? 1}deg)">
    <div class="m-nbar"><span class="m-dots"><i></i><i></i><i></i></span><span class="m-outlet">${p.outlet || ''}</span><span class="m-date">${p.date || ''}</span></div>
    <div class="m-shot" style="height:${H}px"><div class="m-pan"><img src="${imgSrc(p.img)}" alt="" style="left:${(-cx * k).toFixed(1)}px;top:${(-cy * k).toFixed(1)}px;visibility:hidden">
      ${p.ul ? `<i class="m-ul" style="left:${((p.ul[0] - cx) * k).toFixed(1)}px;top:${((p.ul[1] - cy) * k).toFixed(1)}px;width:${(p.ul[2] * k).toFixed(1)}px"></i>` : ''}
      ${p.box ? `<i class="m-box" style="left:${((p.box[0] - cx) * k - 10).toFixed(1)}px;top:${((p.box[1] - cy) * k - 10).toFixed(1)}px;width:${(p.box[2] * k + 20).toFixed(1)}px;height:${(p.box[3] * k + 20).toFixed(1)}px"></i>` : ''}</div>
      ${Math.round(ch * k) > H ? '<i class="m-fade"></i>' : ''}</div>
    ${p.head ? `<div class="m-head"><span class="m-hl">${p.head}</span></div>` : ''}${p.src ? `<div class="m-src">${p.src}</div>` : ''}</div>`, '', A);
  const img = card.querySelector('img');
  const size = () => { if (img.naturalWidth) { img.style.width = (img.naturalWidth * k).toFixed(1) + 'px'; img.style.visibility = 'visible'; } };
  if (img.complete) size(); else img.addEventListener('load', size);
  const t0 = R(0), t1 = R(1);
  pop(card, t0, null, { from: .82, d: .45 });
  const pan = card.querySelector('.m-pan');
  tick(t => { pan.style.transform = `scale(${lerp(1, 1.045, EASE.io(prog(t, t0, t0 + 8))).toFixed(4)})`; }, t0 - .2, t0 + 40);
  const ul = card.querySelector('.m-ul'); if (ul) K(ul, [[t1 - ε, { sx: 0 }], [t1, { sx: 0 }], [t1 + .5, { sx: 1 }, 'io']]);
  const bx = card.querySelector('.m-box'); if (bx) pop(bx, t1, null, { from: 1.3, d: .3, ease: 'out' });
  const hlt = card.querySelector('.m-hl');
  if (hlt) tick(t => { hlt.style.backgroundSize = `${(100 * EASE.io(prog(t, t1 + .1, t1 + .9))).toFixed(1)}% 9px`; }, t1 - .2, t1 + 40);
  if (p.t) pop(div(`<div class="big serif" style="font-size:${FITW(p.t, p.ts || 80)}px">${p.t}</div>`, '', A), R(2), null, { from: .5 });
  if (p.note) fly(div(`<div class="note">${p.note}</div>`, '', A, 'max-width:900px'), R(p.t ? 3 : 2), null, { dy: 40 });
};

// ───────── B.pair：兩張照片或剪報依序進場 ─────────
// {items:[{type:'photo'|'news', ...該元件參數}, {...}], dir:'row'|'col', labels:['之前','之後'], lc:['blue','cor']}
B.pair = (A, p, R) => {
  const row = (p.dir || 'row') === 'row';
  const wrap = div('', '', A, `display:flex;flex-direction:${row ? 'row' : 'column'};gap:${row ? 30 : 26}px;align-items:center;justify-content:center`);
  const lab = p.labels ? 76 : 0;
  p.items.slice(0, 2).forEach((it, i) => {
    const col = div('', '', wrap, `display:flex;flex-direction:column;align-items:center;gap:${row ? 22 : 12}px`);
    if (p.labels && p.labels[i]) pop(div(`<span class="chip ${(p.lc || [])[i] || ['blue', 'cor'][i]}" style="font-size:36px">${p.labels[i]}</span>`, '', col), R(i));
    const type = it.type || 'photo', q = { ...it };
    if (row) { q.w = q.w || 410; if (type === 'photo') q.h = q.h || 520; else q.maxh = q.maxh || 520; }
    else { q.w = q.w || 760; const room = 480 - lab - (type === 'photo' ? (q.cap ? 72 : 0) + (q.src ? 34 : 0) + 88 : 66 + (q.src ? 60 : 24) + (q.head ? 84 : 0) + 30); if (type === 'photo') q.h = q.h || room; else q.maxh = q.maxh || room; }
    q.tilt = q.tilt ?? (i ? 1.4 : -1.4);
    const Ri = j => (j === 0 ? R(i) + (p.labels ? .12 : 0) : R(i) + .55 * j);
    B[type](col, q, Ri);
  });
};

// ───────── B.casedoc：個案本文頁，段落依序以黃色螢光筆亮起，右側標出段落名稱 ─────────
// {items:['開場','產業',...], title, meta, pw(頁寬), single(只亮目前段落), hideLabels(段落名稱到點才出現)}；第 j 段在 R(j) 亮起
B.casedoc = (A, p, R) => {
  const n = p.items.length, PW = p.pw || 560, top = 120;
  const rowH = Math.min(140, Math.floor((930 - top) / n)), nl = rowH >= 118 ? 3 : 2, H = top + n * rowH + 22;
  const labW = 980 - PW - 46;
  const box = div(`<div class="m-case" style="width:980px;height:${H}px">
    <div class="m-page" style="width:${PW}px"></div>
    <div class="m-ph" style="width:${PW - 60}px"><span class="t">${p.title || '個案本文'}</span><span class="m">${p.meta || '教學個案．約 28 頁'}</span></div>
    ${p.items.map((t, j) => {
      const fs = Math.min(38, Math.floor((labW - 70) / Math.max(1, [...t].length)));
      const ws = [[96, 88, 60], [94, 98, 72], [90, 84, 52], [98, 92, 66], [88, 96, 58], [95, 90, 70]][j % 6];
      return `<div class="m-row" style="top:${top + j * rowH}px;height:${rowH}px;width:${PW - 60}px"><div class="m-blk" style="width:${PW - 60}px"><i class="m-mk"></i>${ws.slice(0, nl).map(w => `<div class="m-ln" style="width:${w}%"></div>`).join('')}</div></div>
      <i class="m-arrow" style="left:${PW - 10}px;top:${top + j * rowH + rowH / 2 - 4}px;width:44px"></i>
      <div class="m-lab" style="left:${PW + 46}px;top:${top + j * rowH + rowH / 2 - 30}px;font-size:${fs}px"><b>${j + 1}</b><span>${t}</span></div>`;
    }).join('')}</div>`, '', A);
  pop(box, R(0), null, { from: .85, d: .45 });
  const mks = box.querySelectorAll('.m-mk'), labs = box.querySelectorAll('.m-lab'), arr = box.querySelectorAll('.m-arrow');
  const T = p.items.map((_, j) => j === 0 ? R(0) + .5 : R(j));
  p.items.forEach((_, j) => {
    const t = T[j];
    K(mks[j], [[t - ε, { sx: 0, o: .9 }], [t, { sx: 0, o: .9 }], [t + .45, { sx: 1 }, 'io']]);
    K(arr[j], [[t - ε, { sx: 0 }], [t + .25, { sx: 0 }], [t + .5, { sx: 1 }, 'out']]);
    if (p.hideLabels) K(labs[j], [[t - ε, { o: 0, x: -30 }], [t + .2, { o: 0, x: -30 }], [t + .5, { o: 1, x: 0 }, 'back']]);
    else K(labs[j], [[t - ε, { o: .32, s: .94 }], [t + .2, { o: .32, s: .94 }], [t + .5, { o: 1, s: 1.06 }, 'back'], [t + .8, { s: 1 }]]);
    tick(tt => labs[j].classList.toggle('on', tt >= t + .2), t - .3, 1e9);
    if (p.single && j + 1 < n) { const t2 = T[j + 1]; K(mks[j], [[t2, { o: .9 }], [t2 + .3, { o: .3 }]]); K(arr[j], [[t2, { o: 1 }], [t2 + .3, { o: 0 }]]); }
  });
};
if (typeof SEQ !== 'undefined') SEQ.add('casedoc');

