// CM108G 3D Drama Engine — 10-Point Automated QA Suite
// Checks: camera-inside-collider, speaker-off-frame / occluded / back, camera-near-actor,
// actor-overlap, actor-collider, stray-big / foreground / edge-cut, face-dark,
// dialog-covers-face (#subBox / #thDialog / #cpPanel), speaker-tiny, frame-dark, seatScan, clipScan.
import { THREE as CoreTHREE } from './core.js';

function _elVisibleRect(el) {
  if (!el || el.hidden) return null;
  const st = typeof getComputedStyle === 'function' ? getComputedStyle(el) : null;
  if (st && (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity || '1') < 0.05)) return null;
  const r = el.getBoundingClientRect();
  if (!r || r.width < 4 || r.height < 4) return null;
  return r;
}

function _fallbackCameraBlocked(stage, pos) {
  for (const c of stage.colliders || []) {
    if (c.kind === 'opening' || c.kind === 'decor') continue;
    const b = c.box;
    if (!b) continue;
    if (
      pos.x >= b.min.x - 0.12 && pos.x <= b.max.x + 0.12 &&
      pos.y >= b.min.y - 0.12 && pos.y <= b.max.y + 0.12 &&
      pos.z >= b.min.z - 0.12 && pos.z <= b.max.z + 0.12
    ) {
      return true;
    }
  }
  return false;
}

function _fallbackHeadVisibility(THREE, stage, actors, camPos, id, fg = []) {
  const a = actors[id];
  if (!a || !a.root.visible) return 0;
  const head = a.headWorld(new THREE.Vector3());
  const r = a.headR * 0.7;
  const pts = [
    head,
    head.clone().add(new THREE.Vector3(r, 0, 0)),
    head.clone().add(new THREE.Vector3(-r, 0, 0)),
    head.clone().add(new THREE.Vector3(0, r, 0)),
    head.clone().add(new THREE.Vector3(0, -r, 0)),
    head.clone().add(new THREE.Vector3(0, 0, r)),
    head.clone().add(new THREE.Vector3(0, 0, -r)),
  ];
  const rc = new THREE.Raycaster();
  const occ = stage.occluders || [];
  let clear = 0;
  for (const pt of pts) {
    const dir = pt.clone().sub(camPos);
    const dist = dir.length();
    if (dist < 1e-4) { clear++; continue; }
    rc.set(camPos, dir.normalize());
    rc.far = Math.max(0.05, dist - 0.08);
    let blocked = false;
    if (occ.length && rc.intersectObjects(occ, false).length > 0) blocked = true;
    if (!blocked) {
      for (const [oid, oa] of Object.entries(actors)) {
        if (oid === id || fg.includes(oid) || !oa.root.visible) continue;
        const ob = new THREE.Box3().setFromObject(oa.model);
        if (rc.ray.intersectsBox(ob)) {
          const hit = new THREE.Vector3();
          if (rc.ray.intersectBox(ob, hit) && hit.distanceTo(camPos) < dist - 0.15) {
            blocked = true;
            break;
          }
        }
      }
    }
    if (!blocked) clear++;
  }
  return clear / pts.length;
}

export function metrics(T) {
  const THREE = T.THREE || CoreTHREE;
  const { stage, actors } = T;
  const dir = T.dir || T.director || {};
  const cam = stage.camera;
  cam.updateMatrixWorld(true);

  const beatIdx = dir.i ?? dir.beatIndex ?? 0;
  const beat = (typeof dir.currentBeat === 'function' ? dir.currentBeat() : null) || dir.beats?.[beatIdx] || {};
  const beatT = dir.beatT ?? dir.t ?? 0;
  const beatDur = beat.duration ?? beat.dur ?? 4;
  const shot = beat.cam || beat.shot || null;
  const out = { beat: beat.id || `b${beatIdx}`, i: beatIdx, issues: [] };

  const W = stage.renderer.domElement.width;
  const H = stage.renderer.domElement.height;
  const vis = Object.entries(actors || {}).filter(([, a]) => a?.root?.visible);

  // 1. Camera inside collider
  const camBlocked = typeof dir.cameraBlocked === 'function'
    ? dir.cameraBlocked(cam.position)
    : _fallbackCameraBlocked(stage, cam.position);
  if (camBlocked) out.issues.push('camera-inside-collider');

  // 2. Speaker / focus head visibility & framing
  const proj = (v) => {
    const p = v.clone().project(cam);
    return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H, z: p.z };
  };

  const isBoardShot = shot?.type === 'board';
  const isNarrator = !beat.speaker || beat.speaker === 'narrator' || !actors?.[beat.speaker];
  const focus = beat.qaFocus
    ? [...beat.qaFocus]
    : (!isNarrator && !isBoardShot ? [beat.speaker] : []);
  const otsActor = shot?.type === 'ots' ? (shot.other || shot.from || null) : null;
  const fg = [...(beat.qaFg || []), ...(otsActor ? [otsActor] : [])];

  out.focus = {};
  for (const id of focus) {
    const a = actors[id];
    if (!a || !a.root.visible) continue;
    const hv = typeof dir.headVisibility === 'function'
      ? dir.headVisibility(cam.position, id, fg)
      : _fallbackHeadVisibility(THREE, stage, actors, cam.position, id, fg);
    const hp = proj(a.headWorld(new THREE.Vector3()));
    const inFrame = hp.z < 1 && hp.x > W * 0.04 && hp.x < W * 0.96 && hp.y > H * 0.04 && hp.y < H * 0.96;
    out.focus[id] = { vis: +hv.toFixed(2), inFrame, x: Math.round(hp.x), y: Math.round(hp.y) };
    const early = (beat.offscreenUntil && beatT / beatDur < beat.offscreenUntil) || (beat.offscreenAfter && beatT / beatDur > beat.offscreenAfter);
    if (!beat.offscreenOk && !early) {
      if (!inFrame) out.issues.push(`speaker-off-frame:${id}`);
      else if (hv < 0.9) out.issues.push(`speaker-occluded:${id}:${hv.toFixed(2)}`);
      if (inFrame && id === beat.speaker && !beat.backOk && !a.path) {
        const hw = a.headWorld(new THREE.Vector3());
        const yaw = a.root.rotation.y;
        const dx = cam.position.x - hw.x;
        const dz = cam.position.z - hw.z;
        const dl = Math.hypot(dx, dz) || 1;
        const dot = (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / dl;
        if (dot < -0.25) out.issues.push(`speaker-back:${id}:${dot.toFixed(2)}`);
      }
    }
  }

  // 2b. Camera too close to any actor
  for (const [id, a] of vis) {
    if (fg.includes(id)) continue;
    const p = a.root.position;
    const dx = cam.position.x - p.x;
    const dz = cam.position.z - p.z;
    const inBody = cam.position.y > p.y - 0.1 && cam.position.y < p.y + a.height + 0.2;
    if (inBody && Math.hypot(dx, dz) < 0.85) {
      out.issues.push(`camera-near-actor:${id}:${Math.hypot(dx, dz).toFixed(2)}`);
    }
  }

  // 3. Actor-actor overlap
  for (let i = 0; i < vis.length; i++) {
    for (let j = i + 1; j < vis.length; j++) {
      const [ia, a] = vis[i];
      const [ib, b] = vis[j];
      const d = Math.hypot(a.root.position.x - b.root.position.x, a.root.position.z - b.root.position.z);
      if (d < (a.radius + b.radius) * 0.92) out.issues.push(`actor-overlap:${ia}/${ib}:${d.toFixed(2)}`);
    }
  }

  // 4. Actor-collider cylinder check
  for (const [id, a] of vis) {
    const p = a.root.position;
    const r = a.radius * 0.85;
    for (const c of stage.colliders || []) {
      if (c.kind === 'opening' || c.kind === 'decor' || c.kind === 'seat') continue;
      const b = c.box;
      if (!b || b.max.y < p.y + 0.12 || b.min.y > p.y + a.height) continue;
      const cx = Math.max(b.min.x, Math.min(p.x, b.max.x));
      const cz = Math.max(b.min.z, Math.min(p.z, b.max.z));
      if (Math.hypot(cx - p.x, cz - p.z) < r) {
        out.issues.push(`actor-collider:${id}:${c.name || c.kind}`);
        break;
      }
    }
  }

  // 5. Stray foreground big-head / screen edge-cut check
  out.frameShare = {};
  for (const [id, a] of vis) {
    if (focus.includes(id) || fg.includes(id)) continue;
    const bb = new THREE.Box3().setFromObject(a.model);
    const cs = [];
    for (const x of [bb.min.x, bb.max.x]) {
      for (const y of [bb.min.y, bb.max.y]) {
        for (const z of [bb.min.z, bb.max.z]) {
          cs.push(proj(new THREE.Vector3(x, y, z)));
        }
      }
    }
    if (cs.some((c) => c.z >= 1)) {
      const dist = cam.position.distanceTo(a.root.position);
      if (dist < 1.2) out.issues.push(`stray-near-camera:${id}`);
      continue;
    }
    const rawMinx = Math.min(...cs.map((c) => c.x));
    const rawMaxx = Math.max(...cs.map((c) => c.x));
    const rawMiny = Math.min(...cs.map((c) => c.y));
    const rawMaxy = Math.max(...cs.map((c) => c.y));
    const minx = Math.max(0, rawMinx);
    const maxx = Math.min(W, rawMaxx);
    const miny = Math.max(0, rawMiny);
    const maxy = Math.min(H, rawMaxy);
    if (maxx <= minx || maxy <= miny) continue;
    const share = ((maxx - minx) * (maxy - miny)) / (W * H);
    out.frameShare[id] = +share.toFixed(3);
    if (share > (beat.strayMax ?? 0.22)) out.issues.push(`stray-big:${id}:${share.toFixed(2)}`);
    const spk = focus[0] && actors[focus[0]];
    if (spk && !beat.fgOk) {
      const dA = cam.position.distanceTo(a.root.position);
      const dS = cam.position.distanceTo(spk.root.position);
      if (dA < dS - 0.3 && share > 0.07) out.issues.push(`foreground:${id}:${share.toFixed(2)}`);
    }
    const fullW = rawMaxx - rawMinx;
    const cut = fullW > 0 ? 1 - (maxx - minx) / fullW : 0;
    const hp2 = proj(a.headWorld(new THREE.Vector3()));
    const headIn = hp2.x > 0 && hp2.x < W && hp2.y > 0 && hp2.y < H;
    if (!beat.edgeOk && headIn && cut > 0.25 && cut < 0.95 && (rawMaxy - rawMiny) > H * 0.25) {
      out.issues.push(`edge-cut:${id}:${cut.toFixed(2)}`);
    }
  }

  // 6. Face luminance via WebGL gl.readPixels (6x6 sample at speaker face)
  const gl = stage.renderer.getContext();
  out.faceLum = {};
  for (const id of focus) {
    const f = out.focus[id];
    if (!f || !f.inFrame) continue;
    if (beat.offscreenUntil && beatT / beatDur < beat.offscreenUntil) continue;
    if (beat.offscreenAfter && beatT / beatDur > beat.offscreenAfter) continue;
    const a = actors[id];
    const hp = proj(a.headWorld(new THREE.Vector3()).add(new THREE.Vector3(0, -a.headR * 0.5, 0)));
    const sz = 6;
    const px = new Uint8Array(sz * sz * 4);
    const x = Math.round(hp.x - sz / 2);
    const y = Math.round(H - hp.y - sz / 2);
    if (x < 0 || y < 0 || x + sz > W || y + sz > H) continue;
    gl.readPixels(x, y, sz, sz, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let s = 0;
    for (let k = 0; k < px.length; k += 4) s += 0.2126 * px[k] + 0.7152 * px[k + 1] + 0.0722 * px[k + 2];
    const lum = s / (sz * sz);
    out.faceLum[id] = Math.round(lum);
    if (lum < (beat.minLum ?? 70) && !a.path) out.issues.push(`face-dark:${id}:${Math.round(lum)}`);
  }

  // 7. Subtitle / Checkpoint UI overlapping speaker's face (#subBox, #thDialog, #cpPanel)
  if (typeof document !== 'undefined' && !isNarrator && out.focus[beat.speaker]?.inFrame) {
    const sx = W / Math.max(1, stage.renderer.domElement.clientWidth);
    const sy = H / Math.max(1, stage.renderer.domElement.clientHeight);
    const f = out.focus[beat.speaker];
    const hx = f.x / sx;
    const hy = f.y / sy;

    const subEl = document.getElementById('subBox') || document.getElementById('thDialog');
    const subRect = _elVisibleRect(subEl);
    if (subRect) {
      if (hx > subRect.left && hx < subRect.right && hy > subRect.top - 10 && hy < subRect.bottom) {
        out.issues.push('dialog-covers-face');
      } else if (
        hx > subRect.left - 40 &&
        hx < subRect.right + 40 &&
        hy > subRect.top - (window.innerHeight * 0.14) &&
        hy < subRect.bottom &&
        !beat.lowOk
      ) {
        out.issues.push('speaker-low');
      }
    }

    const cpEl = document.getElementById('cpPanel');
    const cpRect = _elVisibleRect(cpEl);
    if (cpRect) {
      if (hx > cpRect.left && hx < cpRect.right && hy > cpRect.top - 10 && hy < cpRect.bottom) {
        out.issues.push('dialog-covers-face:cpPanel');
      }
    }
  }

  // 8. Speaker head height too small
  if (!isNarrator && out.focus[beat.speaker]?.inFrame && !beat.wideOk) {
    const a = actors[beat.speaker];
    const hc = a.headWorld(new THREE.Vector3());
    const top = proj(hc.clone().add(new THREE.Vector3(0, a.headR, 0)));
    const bot = proj(hc.clone().add(new THREE.Vector3(0, -a.headR, 0)));
    const hh = Math.abs(bot.y - top.y) / H;
    out.headH = +hh.toFixed(3);
    if (hh < 0.05) out.issues.push(`speaker-tiny:${hh.toFixed(3)}`);
  }

  // 9. Whole-frame blackout check (16x16 grid luma)
  {
    const n = 16;
    const px = new Uint8Array(4);
    let s = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        gl.readPixels(Math.round(((i + 0.5) / n) * W), Math.round(((j + 0.5) / n) * H), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        s += 0.2126 * px[0] + 0.7152 * px[1] + 0.0722 * px[2];
      }
    }
    const avg = s / (n * n);
    out.frameLum = Math.round(avg);
    if (avg < 18) out.issues.push(`frame-dark:${Math.round(avg)}`);
  }

  // 10. Mesh-level penetration (clipScan) & seat height verification (seatScan)
  for (const w of seatScan(T)) out.issues.push(`seat-miss:${w.who}:${w.top}`);
  if (!beat.clipOk) {
    for (const s of clipScan(T)) out.issues.push(`clip:${s.who}>${s.what}:${s.n}:${s.depth}cm`);
  }
  return out;
}

const _DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

function nameOf(o) {
  for (let p = o; p; p = p.parent) if (p.name) return p.name;
  return 'mesh';
}

function solid(o) {
  if (!o.isMesh || o.userData?.isOutline || o.userData?.noClip || !o.visible || o.isSprite) return false;
  const m = Array.isArray(o.material) ? o.material[0] : o.material;
  if (!m || (m.transparent && m.opacity < 0.6) || m.depthWrite === false || m.side === 1) return false;
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

// 6-axis backface raycast penetration scan on sampled puppet vertices (>= 1.2cm depth)
export function clipScan(T, opt = {}) {
  const THREE = T.THREE || CoreTHREE;
  const { stage, actors } = T;
  const scene = stage.scene;
  scene.updateMatrixWorld(true);
  const owner = new Map();
  for (const [id, a] of Object.entries(actors || {})) {
    if (a?.root?.visible) a.root.traverse((o) => owner.set(o, id));
  }
  const targets = [];
  scene.traverse((o) => {
    if (!solid(o)) return;
    o.geometry.computeBoundingBox?.();
    const bb = o.geometry.boundingBox;
    if (!bb) return;
    const wb = bb.clone().applyMatrix4(o.matrixWorld);
    const sz = wb.getSize(new THREE.Vector3());
    if (Math.min(sz.x, sz.y, sz.z) < 0.004) return;
    if (/rug|carpet|mat/i.test(nameOf(o))) return;
    targets.push({ o, wb, who: owner.get(o) || null });
  });

  const rc = new THREE.Raycaster();
  const v = new THREE.Vector3();
  const dirs = _DIRS.map((d) => new THREE.Vector3(...d));
  const hits = new Map();
  const saved = [];
  for (const t of targets) {
    const m = Array.isArray(t.o.material) ? t.o.material[0] : t.o.material;
    saved.push([m, m.side]);
    m.side = THREE.DoubleSide;
  }
  const minY = opt.minY ?? 0.035;
  try {
    for (const [id, a] of Object.entries(actors || {})) {
      if (!a?.root?.visible) continue;
      const meshes = [];
      a.root.traverse((o) => {
        if (solid(o) && o.geometry?.attributes?.position) meshes.push(o);
      });
      for (const m of meshes) {
        const pa = m.geometry.attributes.position;
        const step = Math.max(1, Math.floor(pa.count / (opt.per ?? 40)));
        for (let k = 0; k < pa.count; k += step) {
          v.fromBufferAttribute(pa, k).applyMatrix4(m.matrixWorld);
          if (v.y < minY) continue;
          const cand = targets.filter((t) => t.who !== id && t.wb.containsPoint(v));
          if (!cand.length) continue;
          for (const t of cand) {
            let back = 0;
            let depth = Infinity;
            let any = 0;
            for (const d of dirs) {
              rc.set(v, d);
              rc.far = 5;
              const h = rc.intersectObject(t.o, false)[0];
              if (!h) continue;
              any++;
              const n = h.face.normal.clone().transformDirection(t.o.matrixWorld);
              if (n.dot(d) > 0) {
                back++;
                depth = Math.min(depth, h.distance);
              }
            }
            if (any >= 5 && back >= 5 && depth >= (opt.tol ?? 0.012)) {
              const what = t.who ? `actor:${t.who}` : nameOf(t.o);
              const key = `${id}>${what}`;
              const e = hits.get(key) || { who: id, what, n: 0, depth: 0 };
              e.n++;
              e.depth = Math.max(e.depth, Math.round(depth * 100));
              hits.set(key, e);
              if (opt.detail) {
                e.at ||= t.wb.getCenter(new THREE.Vector3()).toArray().map((q) => +q.toFixed(2));
                const l = a.root.worldToLocal(v.clone());
                (e.pts ||= []).push([+l.x.toFixed(2), +l.y.toFixed(2), +l.z.toFixed(2), +(depth * 100).toFixed(0)]);
              }
            }
          }
        }
      }
    }
  } finally {
    for (const [m, s] of saved) m.side = s;
  }
  return [...hits.values()].filter((e) => e.n >= (opt.minN ?? 2));
}

// Verify every visible seated puppet rests on a valid surface >= 0.30m high
export function seatScan(T) {
  const out = [];
  for (const [who, a] of Object.entries(T.actors || {})) {
    if (!a?.root?.visible || !(a.pose || '').startsWith('sit') || a._sitT || a._rise || a.path) continue;
    a._seatHip(true);
    const top = a._seatTop;
    if (top === null || top < 0.3) out.push({ who, top: top === null ? 'none' : top.toFixed(2) });
  }
  return out;
}

// Attach QA helpers onto window.__THEATRE__ cleanly without clobbering Director's methods
export function attachQA(ctx) {
  const getCtx = () => (typeof ctx === 'function' ? ctx() : ctx);
  const api = {
    metrics: () => metrics({ THREE: CoreTHREE, ...getCtx() }),
    clipScan: (opt) => clipScan({ THREE: CoreTHREE, ...getCtx() }, opt),
    seatScan: () => seatScan({ THREE: CoreTHREE, ...getCtx() }),
  };
  if (typeof window !== 'undefined') {
    window.__THEATRE__ = Object.assign(window.__THEATRE__ || {}, api);
  }
  return api;
}
