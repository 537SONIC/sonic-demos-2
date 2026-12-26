// CM108G 3D Drama Engine — Shared Props, Taipei Skyline Backdrop & Dynamic 3D BoardCanvas
import { THREE, toon, addOutline, addInkEdges } from './core.js';

function _seeded(seed) {
  let s = (seed * 9301 + 49297) >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const _towerTexCache = new Map();

// High-detail cel-shaded Taipei building facade texture (day & night variants)
export function makeTowerFacadeTexture({ variant = 0, night = true, cols = 4, rows = 6, seed = 1 } = {}) {
  const key = `fac_${variant}_${night ? 'n' : 'd'}_${cols}_${rows}_${seed}`;
  if (_towerTexCache.has(key)) return _towerTexCache.get(key);
  const STYLES = [
    { wall: night ? '#3c4a66' : '#e6dcc8', trim: night ? '#526280' : '#f2ece0', glassA: night ? '#273552' : '#7ea2ba', glassB: night ? '#1b263d' : '#587890', frame: night ? '#6f809e' : '#c7beb0', kind: 'apt', awning: '#c86a48' },
    { wall: night ? '#484a62' : '#d5b09a', trim: night ? '#5d5f7a' : '#ecd4c2', glassA: night ? '#2c324a' : '#7b99ad', glassB: night ? '#1d2236' : '#567285', frame: night ? '#767a96' : '#b8a898', kind: 'apt', awning: '#3b8c6e' },
    { wall: night ? '#334d5e' : '#a8bab6', trim: night ? '#4a687c' : '#d2e0dc', glassA: night ? '#243c4f' : '#749db2', glassB: night ? '#182b3a' : '#4f768c', frame: night ? '#6a89a0' : '#a2b4b0', kind: 'apt', awning: '#3e6fa0' },
    { wall: night ? '#2f405c' : '#7f9cb5', trim: night ? '#4c658a' : '#a8c0d4', glassA: night ? '#325075' : '#8cb4d0', glassB: night ? '#1e344f' : '#5a83a4', frame: night ? '#6d8cb5' : '#c8dae8', kind: 'office', awning: '#2f5a8a' },
    { wall: night ? '#3a3b52' : '#c6997a', trim: night ? '#52526e' : '#e2c2a8', glassA: night ? '#262b42' : '#7896a8', glassB: night ? '#191e30' : '#536e80', frame: night ? '#707492' : '#b4a08e', kind: 'brick', awning: '#b84a42' },
    { wall: night ? '#2b4754' : '#6c8ea0', trim: night ? '#486c7c' : '#96b4c4', glassA: night ? '#2f5a6e' : '#8fbcd0', glassB: night ? '#1c3b4a' : '#5d8ca2', frame: night ? '#6ca0b4' : '#c0dce8', kind: 'office', awning: '#4a7a88' },
  ];
  const st = STYLES[variant % STYLES.length];
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  const rnd = _seeded(seed * 97 + variant * 31 + cols * 7 + rows);

  const baseGrad = x.createLinearGradient(0, 0, 0, H);
  baseGrad.addColorStop(0, st.trim);
  baseGrad.addColorStop(0.18, st.wall);
  baseGrad.addColorStop(1, st.wall);
  x.fillStyle = baseGrad;
  x.fillRect(0, 0, W, H);

  x.strokeStyle = night ? 'rgba(18,24,38,0.28)' : 'rgba(72,60,50,0.10)';
  x.lineWidth = 1.4;
  if (st.kind === 'brick') {
    for (let y = 0; y < H; y += 16) {
      x.beginPath();
      x.moveTo(0, y);
      x.lineTo(W, y);
      x.stroke();
      for (let bx = ((y / 16) % 2) * 24; bx < W; bx += 48) {
        x.beginPath();
        x.moveTo(bx, y);
        x.lineTo(bx, y + 16);
        x.stroke();
      }
    }
  } else {
    for (let y = 24; y < H; y += 24) {
      x.beginPath();
      x.moveTo(0, y);
      x.lineTo(W, y);
      x.stroke();
    }
  }

  const fh = H / rows;
  const cw = W / cols;
  for (let r = 0; r < rows; r++) {
    const fy = r * fh;
    const stain = x.createLinearGradient(0, fy, 0, fy + 22);
    stain.addColorStop(0, night ? 'rgba(10,14,24,0.34)' : 'rgba(84,70,56,0.14)');
    stain.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = stain;
    x.fillRect(0, fy, W, 22);
    x.fillStyle = st.trim;
    x.fillRect(0, fy - 4, W, st.kind === 'office' ? 9 : 7);
    x.fillStyle = night ? 'rgba(12,18,30,0.45)' : 'rgba(72,60,52,0.25)';
    x.fillRect(0, fy + (st.kind === 'office' ? 5 : 3), W, 2);
  }

  for (let r = 0; r < rows; r++) {
    const fy = r * fh;
    for (let k = 0; k < cols; k++) {
      if (st.kind === 'office') {
        const wx = Math.round(k * cw + 6);
        const ww = Math.round(cw - 12);
        const wy = Math.round(fy + fh * 0.16);
        const wh = Math.round(fh * 0.68);
        const wg = x.createLinearGradient(wx, wy, wx, wy + wh);
        wg.addColorStop(0, st.glassA);
        wg.addColorStop(1, st.glassB);
        x.fillStyle = wg;
        x.fillRect(wx, wy, ww, wh);
        x.fillStyle = night ? 'rgba(180,210,255,0.10)' : 'rgba(255,255,255,0.26)';
        x.beginPath();
        x.moveTo(wx + 8, wy);
        x.lineTo(wx + 28, wy);
        x.lineTo(wx + 8, wy + wh * 0.72);
        x.lineTo(wx, wy + wh * 0.56);
        x.closePath();
        x.fill();
        x.strokeStyle = st.frame;
        x.lineWidth = 2.4;
        x.strokeRect(wx, wy, ww, wh);
        x.beginPath();
        x.moveTo(wx + ww * 0.5, wy);
        x.lineTo(wx + ww * 0.5, wy + wh);
        x.stroke();
      } else {
        const ww = Math.round(cw * 0.58);
        const wh = Math.round(fh * 0.48);
        const wx = Math.round(k * cw + (cw - ww) * 0.5);
        const wy = Math.round(fy + fh * 0.24);
        x.fillStyle = night ? 'rgba(10,14,26,0.58)' : 'rgba(72,62,54,0.34)';
        x.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
        const wg = x.createLinearGradient(wx, wy, wx, wy + wh);
        wg.addColorStop(0, st.glassA);
        wg.addColorStop(1, st.glassB);
        x.fillStyle = wg;
        x.fillRect(wx, wy, ww, wh);
        if (rnd() > 0.35) {
          x.fillStyle = night ? 'rgba(200,210,235,0.18)' : 'rgba(246,238,220,0.38)';
          x.fillRect(wx + 2, wy + 2, ww * 0.26, wh - 4);
        }
        x.fillStyle = night ? 'rgba(210,228,255,0.12)' : 'rgba(255,252,244,0.24)';
        x.beginPath();
        x.moveTo(wx + 10, wy);
        x.lineTo(wx + 26, wy);
        x.lineTo(wx + 6, wy + wh * 0.62);
        x.lineTo(wx + 2, wy + wh * 0.48);
        x.closePath();
        x.fill();
        x.strokeStyle = st.frame;
        x.lineWidth = 2.6;
        x.strokeRect(wx + 1, wy + 1, ww - 2, wh - 2);
        x.beginPath();
        x.moveTo(wx + ww * 0.5, wy);
        x.lineTo(wx + ww * 0.5, wy + wh);
        x.stroke();
        x.strokeStyle = night ? 'rgba(24,28,40,0.7)' : 'rgba(74,64,58,0.6)';
        x.lineWidth = 1.6;
        const ry = wy + wh * 0.68;
        x.beginPath();
        x.moveTo(wx - 2, ry);
        x.lineTo(wx + ww + 2, ry);
        for (let rx = wx + 8; rx < wx + ww - 4; rx += 12) {
          x.moveTo(rx, ry);
          x.lineTo(rx, wy + wh + 2);
        }
        x.stroke();
        x.fillStyle = st.trim;
        x.fillRect(wx - 6, wy + wh + 1, ww + 12, 7);
        if (rnd() < 0.26) {
          const ax = wx + ww + 8;
          if (ax + 22 < (k + 1) * cw) {
            x.fillStyle = night ? '#5d6575' : '#dfd9ce';
            x.fillRect(ax, wy + wh - 16, 20, 16);
            x.strokeStyle = night ? '#2a3040' : '#787066';
            x.lineWidth = 1.5;
            x.strokeRect(ax, wy + wh - 16, 20, 16);
            x.fillStyle = night ? '#2d3340' : '#8d8880';
            x.beginPath();
            x.arc(ax + 7, wy + wh - 8, 5, 0, Math.PI * 2);
            x.fill();
          }
        }
      }
    }
  }

  x.fillStyle = st.trim;
  x.fillRect(0, 0, W, 12);
  x.fillStyle = night ? 'rgba(8,12,24,0.38)' : 'rgba(72,62,52,0.20)';
  x.fillRect(0, 12, W, 6);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  _towerTexCache.set(key, t);
  return t;
}

export function makeTowerEmissiveTexture({ variant = 0, cols = 4, rows = 6, lit = 0.44, seed = 1 } = {}) {
  const key = `em_${variant}_${cols}_${rows}_${lit}_${seed}`;
  if (_towerTexCache.has(key)) return _towerTexCache.get(key);
  const isOffice = variant % 6 === 3 || variant % 6 === 5;
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#000000';
  x.fillRect(0, 0, W, H);
  const rnd = _seeded(seed * 131 + variant * 43 + cols * 11 + rows);
  const fh = H / rows;
  const cw = W / cols;
  const warmPal = ['#ffbe73', '#ffd49c', '#f5a15b', '#ffe6be'];
  const coolPal = ['#b8d8ff', '#cce6ff', '#d8f0ff'];
  for (let r = 0; r < rows; r++) {
    const fy = r * fh;
    const rowBoost = rnd() < 0.16 && isOffice ? 0.35 : 0;
    for (let k = 0; k < cols; k++) {
      if (rnd() > lit + rowBoost) continue;
      const col = (isOffice ? rnd() < 0.62 : rnd() < 0.22)
        ? coolPal[Math.floor(rnd() * coolPal.length)]
        : warmPal[Math.floor(rnd() * warmPal.length)];
      if (isOffice) {
        const wx = Math.round(k * cw + 8);
        const ww = Math.round(cw - 16);
        const wy = Math.round(fy + fh * 0.18);
        const wh = Math.round(fh * 0.64);
        const g = x.createLinearGradient(wx, wy, wx, wy + wh);
        g.addColorStop(0, col);
        g.addColorStop(1, '#3d3028');
        x.fillStyle = g;
        x.fillRect(wx, wy, ww, wh);
        x.fillStyle = '#000000';
        x.fillRect(Math.round(wx + ww * 0.5) - 2, wy, 4, wh);
        if (rnd() > 0.45) {
          x.fillStyle = 'rgba(0,0,0,0.52)';
          x.fillRect(wx, wy, ww, Math.round(wh * 0.35));
        }
      } else {
        const ww = Math.round(cw * 0.58);
        const wh = Math.round(fh * 0.48);
        const wx = Math.round(k * cw + (cw - ww) * 0.5);
        const wy = Math.round(fy + fh * 0.24);
        const g = x.createLinearGradient(wx, wy, wx, wy + wh);
        g.addColorStop(0, col);
        g.addColorStop(1, '#4c321d');
        x.fillStyle = g;
        x.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
        x.fillStyle = '#000000';
        x.fillRect(Math.round(wx + ww * 0.5) - 2, wy, 4, wh);
        if (rnd() > 0.42) {
          x.fillStyle = 'rgba(0,0,0,0.55)';
          x.fillRect(wx + 2, wy + 2, Math.round(ww * 0.28), wh - 4);
        }
        if (rnd() > 0.5) {
          x.fillStyle = 'rgba(0,0,0,0.38)';
          x.fillRect(wx + 2, wy + Math.round(wh * 0.65), ww - 4, Math.round(wh * 0.33));
        }
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  _towerTexCache.set(key, t);
  return t;
}

export function makeNeonSignTexture(text, bg = '#223866', fg = '#fff3d4', accent = '#ff8a5c') {
  const key = `neon_${text}_${bg}_${fg}_${accent}`;
  if (_towerTexCache.has(key)) return _towerTexCache.get(key);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 384;
  const x = c.getContext('2d');
  x.fillStyle = bg;
  x.fillRect(0, 0, 128, 384);
  x.strokeStyle = accent;
  x.lineWidth = 10;
  x.strokeRect(8, 8, 112, 368);
  x.fillStyle = fg;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = '900 58px "Noto Sans TC","PingFang TC",sans-serif';
  const chars = [...text];
  const step = Math.min(78, 300 / Math.max(1, chars.length));
  const y0 = 192 - (chars.length - 1) * step * 0.5;
  chars.forEach((ch, i) => x.fillText(ch, 64, y0 + i * step));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  _towerTexCache.set(key, t);
  return t;
}

export function windowTexture(set, { cols = 4, rows = 6, seed = 1, night = true } = {}) {
  return makeTowerFacadeTexture({ variant: seed % 6, night, cols, rows, seed });
}

export function makeTowerMaterialSet({ count = 6, night = true, seed = 1, lit = 0.42 } = {}) {
  const mats = [];
  for (let k = 0; k < count; k++) {
    const map = makeTowerFacadeTexture({ variant: k, night, cols: 4, rows: 6, seed: seed + k });
    const em = night ? makeTowerEmissiveTexture({ variant: k, cols: 4, rows: 6, lit, seed: seed + k }) : null;
    const m = toon(0xffffff, {
      map,
      emissiveMap: em,
      emissive: night ? 0xffffff : undefined,
      emissiveIntensity: night ? 0.92 : 0,
      noPaint: true,
      noAO: true,
    });
    mats.push(m);
  }
  return mats;
}

// Taipei city skyline backdrop (for office windows, restaurant evening views, arena exterior)
export function cityBackdrop(set, { radius = [18, 70], count = 60, baseY = -14, keep = [], seed = 3, night = true } = {}) {
  const rnd = _seeded(seed * 7919);
  const mats = makeTowerMaterialSet({ count: 6, night, seed, lit: night ? 0.42 : 0.1 });
  const roofMat = toon(night ? 0x3b4458 : 0x9aa3ad, { noPaint: true, noAO: true });
  const trimMat = toon(night ? 0x525d78 : 0xd2cec4, { noPaint: true, noAO: true });
  const tankMat = toon(night ? 0x768599 : 0xc4cdd6, { noPaint: true, noAO: true });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff5a4a, toneMapped: false });
  const signDefs = [
    ['珈琲館', '#3c2a24', '#ffe4b8', '#e69b4e'],
    ['書店', '#234266', '#eef6ff', '#6cb8ff'],
    ['排球', '#4f285e', '#ffe0f2', '#ff70b8'],
    ['茶行', '#234a3c', '#e6ffea', '#6ee098'],
    ['24H', '#5e2c26', '#fff2d8', '#ffb84d'],
    ['設計', '#293c52', '#e8f4ff', '#68d4ff'],
  ];
  const signMats = signDefs.map(([tx, bg, fg, ac]) => new THREE.MeshBasicMaterial({ map: makeNeonSignTexture(tx, bg, fg, ac), toneMapped: false }));
  const beacons = [];
  const grp = new THREE.Group();
  grp.name = 'city_backdrop';
  set.root.add(grp);

  const addTower = (x, z, w, d, h, idx, hero = false) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(0, h / 2, 0);
    const uv = g.attributes.uv;
    const rx = Math.max(1, Math.round(Math.max(w, d) / 6));
    const ry = Math.max(1, Math.round(h / 11));
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * rx, uv.getY(k) * ry);
    const baseMat = mats[idx % mats.length];
    const m = new THREE.Mesh(g, [baseMat, baseMat, roofMat, roofMat, baseMat, baseMat]);
    m.position.set(x, baseY, z);
    m.rotation.y = (Math.round(rnd() * 4) * Math.PI) / 2;
    m.userData.noBake = true;
    m.userData.noAO = true;
    addInkEdges(m, 30, night ? 0x22293e : 0x5c524a, night ? 0.30 : 0.25);
    grp.add(m);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.55, d + 0.35), trimMat);
    cap.position.set(0, h + 0.25, 0);
    cap.userData.noAO = true;
    m.add(cap);

    if (hero || rnd() < 0.52) {
      const pw = w * (0.48 + rnd() * 0.22);
      const pd = d * (0.48 + rnd() * 0.22);
      const ph = 1.8 + rnd() * 3.4;
      const pen = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pd), trimMat);
      pen.position.set((rnd() - 0.5) * (w - pw) * 0.4, h + 0.5 + ph / 2, (rnd() - 0.5) * (d - pd) * 0.4);
      pen.userData.noAO = true;
      m.add(pen);
      if (hero) {
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.55, 8.5, 8), trimMat);
        spire.position.set(0, h + ph + 4.7, 0);
        spire.userData.noAO = true;
        m.add(spire);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), beaconMat);
        b.position.set(0, h + ph + 9.1, 0);
        b.userData.noAO = true;
        m.add(b);
        beacons.push(b);
      }
    }
    if (rnd() < 0.55) {
      const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.35, 10), tankMat);
      tk.position.set(w * 0.24, h + 1.15, d * 0.2);
      tk.userData.noAO = true;
      m.add(tk);
    }
    if (h > 22 && rnd() < 0.65) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 4.2, 6), trimMat);
      ant.position.set(-w * 0.22, h + 2.5, -d * 0.2);
      ant.userData.noAO = true;
      m.add(ant);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), beaconMat);
      b.position.set(-w * 0.22, h + 4.7, -d * 0.2);
      b.userData.noAO = true;
      m.add(b);
      beacons.push(b);
    }
    if (night && !hero && Math.hypot(x, z) < 52 && rnd() < 0.42) {
      const sm = signMats[idx % signMats.length];
      const sw = 0.85;
      const sh = 3.2;
      const sg = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 0.16), [trimMat, trimMat, trimMat, trimMat, sm, sm]);
      sg.position.set(w / 2 + sw * 0.52, Math.max(4, h * (0.48 + rnd() * 0.24)), d * 0.34);
      sg.userData.noAO = true;
      m.add(sg);
    }
  };

  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = radius[0] + rnd() * (radius[1] - radius[0]);
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    if (keep.some((k) => x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1)) continue;
    const w = 5.5 + rnd() * 7.5;
    const d = 5.5 + rnd() * 7.5;
    const h = 11 + rnd() * 24;
    addTower(x, z, w, d, h, i, false);
  }
  if (night && radius[1] >= 65) addTower(-34, -62, 10, 10, 48, 3, true);

  if (beacons.length) {
    set.onFrame((t) => {
      const on = Math.sin(t * 3.1) > 0.1;
      for (let i = 0; i < beacons.length; i++) beacons[i].visible = (i % 2 === 0) ? on : !on;
    });
  }
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: night ? 0x1d2642 : 0x8d959e, fog: true })
  );
  ground.position.y = baseY;
  ground.userData.noAO = true;
  grp.add(ground);
  return grp;
}

export function orangeCat(set, pos, facing = 0) {
  const g = new THREE.Group();
  const fur = toon(0xf08a2c);
  const cream = toon(0xffe2bf);
  const ink = toon(0x2a2024);
  const add = (geo, mat, p, sc = [1, 1, 1], rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...p);
    m.scale.set(...sc);
    m.rotation.set(...rot);
    m.castShadow = true;
    g.add(m);
    addOutline(m, 0.012);
    return m;
  };
  add(new THREE.SphereGeometry(0.2, 18, 12), fur, [0, 0.13, 0], [1, 0.62, 1.55]);
  const head = new THREE.Group();
  head.position.set(0, 0.2, 0.3);
  g.add(head);
  const hm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 12), fur);
  hm.scale.set(1.1, 0.92, 1);
  hm.castShadow = true;
  head.add(hm);
  addOutline(hm, 0.012);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.09, 4), fur);
    ear.position.set(sx * 0.075, 0.12, 0);
    ear.rotation.z = -sx * 0.25;
    head.add(ear);
    addOutline(ear, 0.01);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), ink);
    eye.position.set(sx * 0.05, 0.02, 0.118);
    head.add(eye);
  }
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), cream);
  muzzle.position.set(0, -0.035, 0.1);
  muzzle.scale.set(1.3, 0.8, 0.8);
  head.add(muzzle);
  for (const sx of [-1, 1]) add(new THREE.SphereGeometry(0.05, 10, 8), fur, [sx * 0.1, 0.04, 0.22], [1, 0.7, 1.6]);
  const tail = add(new THREE.CylinderGeometry(0.03, 0.04, 0.42, 8), fur, [0.12, 0.06, -0.38], [1, 1, 1], [Math.PI / 2.2, 0, 0.5]);
  g.position.set(...pos);
  g.rotation.y = THREE.MathUtils.degToRad(facing);
  set.root.add(g);
  const cat = { group: g, head, up: 0, target: 0 };
  set.onFrame((t, dt) => {
    cat.up += (cat.target - cat.up) * Math.min(1, dt * 3);
    head.position.y = 0.2 + cat.up * 0.12;
    head.rotation.x = -0.25 * cat.up + (cat.target ? 0 : 0.15);
    tail.rotation.z = 0.5 + Math.sin(performance.now() / 600) * 0.25;
  });
  return cat;
}

export function floatingBars(set, pos, { bars, maxH = 1.5, width = 0.32, gap = 0.55, rotY = 0 }) {
  const g = new THREE.Group();
  g.position.set(...pos);
  g.rotation.y = THREE.MathUtils.degToRad(rotY);
  set.root.add(g);
  const maxV = Math.max(1e-6, ...bars.map((b) => b.value));
  const items = bars.map((b, i) => {
    const h = Math.max(0.04, (b.value / maxV) * maxH);
    const geo = new THREE.BoxGeometry(width, 1, width);
    geo.translate(0, 0.5, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: b.color, toneMapped: false }));
    const x = (i - (bars.length - 1) / 2) * gap;
    m.position.set(x, 0, 0);
    m.scale.y = 0.001;
    m.userData.noAO = true;
    g.add(m);
    addOutline(m, 0.015);
    const tex = set.textTexture([b.label, b.text], { w: 512, h: 256, size: 80, bg: '#ffffff', border: '#241c20' });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }));
    lab.position.set(x, h + 0.25, 0);
    lab.userData.noAO = true;
    g.add(lab);
    return { m, h, lab };
  });
  g.visible = false;
  const st = { group: g, k: 0, target: 0 };
  st.show = (v, instant) => {
    st.target = v ? 1 : 0;
    g.visible = true;
    if (instant) st.k = st.target;
  };
  set.onFrame((t, dt) => {
    st.k += (st.target - st.k) * Math.min(1, dt * 3);
    g.visible = st.k > 0.01;
    items.forEach((it, i) => {
      const kk = Math.max(0, Math.min(1, st.k * 1.4 - i * 0.3));
      it.m.scale.y = it.h * kk + 0.001;
      it.lab.position.y = it.h * kk + 0.25;
      it.lab.material.opacity = kk;
    });
    g.position.y = pos[1] + Math.sin(performance.now() / 900) * 0.03;
  });
  return st;
}

export function textPanel(set, w, h, pos, rotY, lines, opts = {}) {
  const tex = set.textTexture(lines, { w: 1024, h: Math.round((1024 * h) / w), ...opts });
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    toneMapped: false,
    side: opts.double ? THREE.DoubleSide : THREE.FrontSide,
    transparent: !!opts.transparent,
  });
  mat.userData.noPaint = true;
  mat.userData.noAO = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(...pos);
  m.rotation.y = THREE.MathUtils.degToRad(rotY);
  m.userData.noPaint = true;
  m.userData.noAO = true;
  set.root.add(m);
  m.userData.tex = tex;
  return m;
}

export function cartridgeRows(set, { from, to, y, rot = 0, w = 0.16, h = 0.22, d = 0.04, seed = 1, palette = [0xe0533d, 0x2f6f8f, 0xf2c14e, 0x5a9e4b, 0x8a4fbf, 0xe07a2f, 0x1f1a1c] }) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const count = Math.max(1, Math.floor(len / (w + 0.03)));
  const geo = new THREE.BoxGeometry(w, h, d);
  geo.translate(0, h / 2, 0);
  const mesh = new THREE.InstancedMesh(geo, toon(0xffffff), count);
  let s = seed * 7717 + 13;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(rot));
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const p = new THREE.Vector3(from[0] + (to[0] - from[0]) * t, y, from[1] + (to[1] - from[1]) * t);
    m4.compose(p, q, new THREE.Vector3(1, 0.85 + rnd() * 0.3, 1));
    mesh.setMatrixAt(i, m4);
    mesh.setColorAt(i, c.set(palette[Math.floor(rnd() * palette.length)]));
  }
  mesh.castShadow = false;
  set.root.add(mesh);
  return mesh;
}

// =========================================================================
// BoardCanvas — 1024x512 Crisp Dynamic In-World 3D Whiteboard / TV / Scoreboard
// Supports ALL 6 contract layouts: bullets | table | metrics | split | timeline | matrix
// =========================================================================

const BOARD_FONT = '"Inter","Segoe UI","Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif';

const BOARD_THEMES = {
  whiteboard: {
    bg: '#faf8f3',
    card: '#ffffff',
    cardAlt: '#f2efe7',
    border: '#dcd6c8',
    ink: '#1d2430',
    muted: '#5c6675',
    dot: 'rgba(60, 72, 92, 0.07)',
    headerInk: '#ffffff',
    dark: false,
  },
  tv: {
    bg: '#131c2e',
    card: '#1c2942',
    cardAlt: '#172238',
    border: '#2d4063',
    ink: '#f3f6fb',
    muted: '#9db1cf',
    dot: 'rgba(180, 210, 255, 0.05)',
    headerInk: '#ffffff',
    dark: true,
  },
  scoreboard: {
    bg: '#0d1526',
    card: '#16223a',
    cardAlt: '#111b2f',
    border: '#2a3d61',
    ink: '#f8fafc',
    muted: '#a4b7d4',
    dot: 'rgba(255, 210, 120, 0.05)',
    headerInk: '#ffffff',
    dark: true,
  },
  chalkboard: {
    bg: '#1f3b2e',
    card: '#264738',
    cardAlt: '#213f31',
    border: '#3a6250',
    ink: '#f5f2e6',
    muted: '#b8ccb8',
    dot: 'rgba(255, 255, 240, 0.04)',
    headerInk: '#ffffff',
    dark: true,
  },
};

const TONE_COLORS = {
  good: { fg: '#15803d', fgDark: '#4ade80', bg: '#e9f8ef', bgDark: '#163529', bar: '#22a06b' },
  ok: { fg: '#15803d', fgDark: '#4ade80', bg: '#e9f8ef', bgDark: '#163529', bar: '#22a06b' },
  safe: { fg: '#15803d', fgDark: '#4ade80', bg: '#e9f8ef', bgDark: '#163529', bar: '#22a06b' },
  warn: { fg: '#b45309', fgDark: '#fbbf24', bg: '#fef5e7', bgDark: '#3c2b14', bar: '#d97706' },
  caution: { fg: '#b45309', fgDark: '#fbbf24', bg: '#fef5e7', bgDark: '#3c2b14', bar: '#d97706' },
  danger: { fg: '#b91c1c', fgDark: '#f87171', bg: '#fdecec', bgDark: '#3d1920', bar: '#c83e3b' },
  bad: { fg: '#b91c1c', fgDark: '#f87171', bg: '#fdecec', bgDark: '#3d1920', bar: '#c83e3b' },
  breach: { fg: '#b91c1c', fgDark: '#f87171', bg: '#fdecec', bgDark: '#3d1920', bar: '#c83e3b' },
  alert: { fg: '#b91c1c', fgDark: '#f87171', bg: '#fdecec', bgDark: '#3d1920', bar: '#c83e3b' },
  info: { fg: '#1d4ed8', fgDark: '#60a5fa', bg: '#eaf2fe', bgDark: '#172b4a', bar: '#2f5d8a' },
  purple: { fg: '#6b21a8', fgDark: '#c084fc', bg: '#f4ecfe', bgDark: '#2c1c42', bar: '#6b46c1' },
};

function _roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function _wrapLines(ctx, text, maxW, maxLines = 4) {
  const str = String(text ?? '').trim();
  if (!str) return [];
  const paragraphs = str.split(/\r?\n/);
  const lines = [];
  for (const para of paragraphs) {
    // Tokenize keeping spaces and splitting CJK chars cleanly if mixed
    const tokens = para.match(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]|[^\s\u4e00-\u9fff]+|\s+/g) || [para];
    let cur = '';
    for (const tok of tokens) {
      const test = cur + tok;
      if (cur && ctx.measureText(test.trimEnd()).width > maxW) {
        lines.push(cur.trimEnd());
        cur = tok.trimStart();
        if (lines.length >= maxLines) break;
      } else {
        cur = test;
      }
    }
    if (cur.trim() && lines.length < maxLines) lines.push(cur.trimEnd());
    if (lines.length >= maxLines) break;
  }
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    if (ctx.measureText(last).width > maxW) {
      while (last.length > 1 && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = `${last}…`;
    }
  }
  return lines;
}

function _fitFontText(ctx, text, maxW, maxSize, minSize, weight = 800) {
  let s = maxSize;
  const str = String(text ?? '');
  while (s > minSize) {
    ctx.font = `${weight} ${s}px ${BOARD_FONT}`;
    if (ctx.measureText(str).width <= maxW) break;
    s -= 2;
  }
  ctx.font = `${weight} ${s}px ${BOARD_FONT}`;
  return s;
}

function _statusTone(val) {
  const s = String(val ?? '').trim().toUpperCase();
  if (/^(SAFE|PASS|GO|YES|OK|KEEP|A\b|ACCOUNTABLE)/.test(s)) return s === 'A' ? 'danger' : 'good';
  if (/^(BREACH|FAIL|STOP|NO|OVER|RISK|HIGH)/.test(s)) return 'danger';
  if (/^(WARN|HOLD|WAIT|CHECK|TIGHT|MEDIUM|R\b)/.test(s)) return s === 'R' ? 'info' : 'warn';
  if (/^(C\b|I\b)/.test(s)) return 'purple';
  return null;
}

export class BoardCanvas {
  constructor(opts = {}) {
    this.width = opts.width || 1024;
    this.height = opts.height || 512;
    this.themeName = opts.theme || 'whiteboard';
    this.defaultAccent = opts.accent || '#2f5d8a';
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.material = new THREE.MeshBasicMaterial({
      map: this.texture,
      toneMapped: false,
    });
    this.material.userData.noPaint = true;
    this.material.userData.noAO = true;
    this.mesh = null;
    this.group = null;
    this.lastSpec = null;
    if (opts.initial) this.update(opts.initial);
    else this.update({ title: 'CM108G · MANAGEMENT CASE BOARD', badge: 'SERIES', layout: 'bullets', bullets: ['Become Judy: From One Person to a Company'] });
  }

  attach(mesh, group = null) {
    this.mesh = mesh;
    this.group = group || mesh;
    if (mesh) {
      mesh.userData.noPaint = true;
      mesh.userData.noAO = true;
    }
    return this;
  }

  // Returns ideal camera pos + look point facing perpendicular to this 3D board
  getCameraFocus(dist = 2.4) {
    if (!this.mesh) return null;
    this.mesh.updateMatrixWorld(true);
    const look = new THREE.Vector3();
    this.mesh.getWorldPosition(look);
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(this.mesh.matrixWorld).normalize();
    const pos = look.clone().addScaledVector(normal, dist);
    return { pos: [pos.x, pos.y, pos.z], look: [look.x, look.y, look.z] };
  }

  render(spec) {
    return this.update(spec);
  }

  setContent(spec) {
    return this.update(spec);
  }

  update(spec) {
    if (!spec) return this;
    this.lastSpec = spec;
    const W = this.width;
    const H = this.height;
    const ctx = this.ctx;
    const theme = BOARD_THEMES[spec.theme || this.themeName] || BOARD_THEMES.whiteboard;
    const accent = spec.accent || this.defaultAccent;

    ctx.save();
    // 1. Base surface + subtle editorial grid dots
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = theme.dot;
    for (let gx = 28; gx < W; gx += 32) {
      for (let gy = 96; gy < H - 40; gy += 32) {
        ctx.fillRect(gx, gy, 3, 3);
      }
    }

    // 2. Top header bar
    const headerH = 82;
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, W, headerH);
    // Crisp highlight edge under header
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, headerH - 4, W, 4);

    // Optional top-right badge pill
    let badgeW = 0;
    if (spec.badge) {
      const bText = String(spec.badge).toUpperCase();
      ctx.font = `800 18px ${BOARD_FONT}`;
      const tw = ctx.measureText(bText).width;
      badgeW = Math.min(300, tw + 34);
      const bx = W - 28 - badgeW;
      const by = 22;
      _roundRect(ctx, bx, by, badgeW, 38, 19);
      ctx.fillStyle = 'rgba(255,255,255,0.20)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.48)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bText, bx + badgeW / 2, by + 19, badgeW - 18);
    }

    // Title text (auto-fit so it never collides with badge)
    const titleMaxW = W - 64 - (badgeW ? badgeW + 24 : 0);
    const titleText = spec.title || 'CM108G MANAGEMENT BOARD';
    _fitFontText(ctx, titleText, titleMaxW, 34, 20, 900);
    ctx.fillStyle = theme.headerInk;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(titleText, 32, headerH / 2, titleMaxW);

    // 3. Body region
    const padX = 32;
    const bodyTop = headerH + 20;
    const footerH = spec.footer ? 42 : 16;
    const bodyH = H - bodyTop - footerH - 12;
    const bodyW = W - padX * 2;

    const layout = spec.layout || this._inferLayout(spec);
    switch (layout) {
      case 'metrics':
        this._drawMetrics(ctx, spec, theme, accent, padX, bodyTop, bodyW, bodyH);
        break;
      case 'table':
        this._drawTable(ctx, spec, theme, accent, padX, bodyTop, bodyW, bodyH);
        break;
      case 'split':
        this._drawSplit(ctx, spec, theme, accent, padX, bodyTop, bodyW, bodyH);
        break;
      case 'timeline':
        this._drawTimeline(ctx, spec, theme, accent, padX, bodyTop, bodyW, bodyH);
        break;
      case 'matrix':
        this._drawMatrix(ctx, spec, theme, accent, padX, bodyTop, bodyW, bodyH);
        break;
      case 'bullets':
      default:
        this._drawBullets(ctx, spec, theme, accent, padX, bodyTop, bodyW, bodyH);
        break;
    }

    // 4. Footer strip
    if (spec.footer) {
      const fy = H - 40;
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX, fy);
      ctx.lineTo(W - padX, fy);
      ctx.stroke();
      ctx.font = `600 16px ${BOARD_FONT}`;
      ctx.fillStyle = theme.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(spec.footer), padX, fy + 21, bodyW - 110);
      ctx.textAlign = 'right';
      ctx.fillStyle = accent;
      ctx.font = `800 15px ${BOARD_FONT}`;
      ctx.fillText('CM108G', W - padX, fy + 21);
    }

    // Outer crisp frame border
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);
    ctx.restore();

    this.texture.needsUpdate = true;
    return this;
  }

  _inferLayout(spec) {
    if (Array.isArray(spec.metrics) && spec.metrics.length) return 'metrics';
    if (spec.left || spec.right) return 'split';
    if (Array.isArray(spec.steps) || Array.isArray(spec.events)) return 'timeline';
    if (Array.isArray(spec.quadrants) || Array.isArray(spec.cells)) return 'matrix';
    if (Array.isArray(spec.headers) || Array.isArray(spec.rows)) return 'table';
    return 'bullets';
  }

  _toneStyle(tone, theme, accent) {
    const t = TONE_COLORS[String(tone || '').toLowerCase()];
    if (!t) {
      return {
        fg: theme.ink,
        bg: theme.card,
        bar: accent,
      };
    }
    return {
      fg: theme.dark ? t.fgDark : t.fg,
      bg: theme.dark ? t.bgDark : t.bg,
      bar: t.bar,
    };
  }

  _drawBullets(ctx, spec, theme, accent, x, y, w, h) {
    let curY = y;
    let availH = h;
    if (spec.subtitle) {
      ctx.font = `700 20px ${BOARD_FONT}`;
      ctx.fillStyle = theme.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(String(spec.subtitle), x, curY, w);
      curY += 32;
      availH -= 32;
    }
    const items = (Array.isArray(spec.bullets) && spec.bullets.length)
      ? spec.bullets
      : (Array.isArray(spec.items) ? spec.items : []);
    if (!items.length) return;
    const count = Math.min(items.length, 6);
    const gap = count <= 3 ? 16 : 11;
    const cardH = Math.floor((availH - gap * (count - 1)) / count);
    const fontSize = count <= 3 ? 25 : count === 4 ? 22 : 19;
    const lineH = Math.round(fontSize * 1.28);

    for (let i = 0; i < count; i++) {
      const cy = curY + i * (cardH + gap);
      _roundRect(ctx, x, cy, w, cardH, 12);
      ctx.fillStyle = theme.card;
      ctx.fill();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Left numbered pill
      const badgeSize = Math.min(38, cardH - 16);
      const bx = x + 16;
      const by = cy + (cardH - badgeSize) / 2;
      _roundRect(ctx, bx, by, badgeSize, badgeSize, 9);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.min(20, Math.round(badgeSize * 0.54))}px ${BOARD_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), bx + badgeSize / 2, by + badgeSize / 2 + 1);

      // Wrapped text
      const textX = bx + badgeSize + 18;
      const textW = w - (textX - x) - 18;
      ctx.font = `700 ${fontSize}px ${BOARD_FONT}`;
      ctx.fillStyle = theme.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const maxL = Math.max(1, Math.floor((cardH - 12) / lineH));
      const lines = _wrapLines(ctx, items[i], textW, maxL);
      const blockH = lines.length * lineH;
      const ty0 = cy + (cardH - blockH) / 2 + lineH / 2;
      lines.forEach((ln, li) => ctx.fillText(ln, textX, ty0 + li * lineH));
    }
  }

  _drawMetrics(ctx, spec, theme, accent, x, y, w, h) {
    const metrics = Array.isArray(spec.metrics) ? spec.metrics.slice(0, 6) : [];
    const bullets = Array.isArray(spec.bullets) ? spec.bullets.slice(0, 2) : [];
    const hasNotes = bullets.length > 0;
    const gridH = hasNotes ? Math.round(h * 0.66) : h;
    const cols = metrics.length <= 4 ? Math.max(1, metrics.length) : 3;
    const rows = Math.ceil(metrics.length / cols);
    const gap = 18;
    const cw = (w - gap * (cols - 1)) / cols;
    const ch = (gridH - gap * (rows - 1)) / rows;

    metrics.forEach((m, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const cx = x + c * (cw + gap);
      const cy = y + r * (ch + gap);
      const ts = this._toneStyle(m.tone, theme, accent);

      _roundRect(ctx, cx, cy, cw, ch, 14);
      ctx.fillStyle = ts.bg;
      ctx.fill();
      ctx.strokeStyle = ts.bar;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Top colored accent strip
      ctx.save();
      _roundRect(ctx, cx, cy, cw, ch, 14);
      ctx.clip();
      ctx.fillStyle = ts.bar;
      ctx.fillRect(cx, cy, cw, 10);
      ctx.restore();

      // Label
      ctx.font = `800 18px ${BOARD_FONT}`;
      ctx.fillStyle = theme.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const labelLines = _wrapLines(ctx, String(m.label || '').toUpperCase(), cw - 32, 2);
      labelLines.forEach((ln, li) => ctx.fillText(ln, cx + 18, cy + 22 + li * 22));

      // Big metric value
      const valStr = String(m.value ?? '');
      const valSize = _fitFontText(ctx, valStr, cw - 32, rows === 1 ? 54 : 38, 22, 900);
      ctx.fillStyle = ts.fg;
      ctx.textBaseline = 'middle';
      ctx.fillText(valStr, cx + 18, cy + ch * 0.56);

      // Sub text
      if (m.sub) {
        ctx.font = `600 ${Math.min(18, Math.max(14, Math.round(valSize * 0.42)))}px ${BOARD_FONT}`;
        ctx.fillStyle = theme.muted;
        ctx.textBaseline = 'bottom';
        const subLines = _wrapLines(ctx, m.sub, cw - 32, 2);
        const baseY = cy + ch - 16 - (subLines.length - 1) * 20;
        subLines.forEach((ln, li) => ctx.fillText(ln, cx + 18, baseY + li * 20));
      }
    });

    if (hasNotes) {
      const ny = y + gridH + 16;
      const nh = h - gridH - 16;
      _roundRect(ctx, x, ny, w, nh, 12);
      ctx.fillStyle = theme.card;
      ctx.fill();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = `700 20px ${BOARD_FONT}`;
      ctx.fillStyle = theme.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const rowH = nh / bullets.length;
      bullets.forEach((b, i) => {
        const by = ny + rowH * (i + 0.5);
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(x + 24, by, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme.ink;
        ctx.fillText(String(b), x + 42, by, w - 58);
      });
    }
  }

  _drawTable(ctx, spec, theme, accent, x, y, w, h) {
    const headers = Array.isArray(spec.headers) ? spec.headers : [];
    const rows = Array.isArray(spec.rows) ? spec.rows : [];
    const colCount = Math.max(headers.length, ...rows.map((r) => (Array.isArray(r) ? r.length : 0)), 1);

    // Weighted column widths based on content length
    const weights = new Array(colCount).fill(1);
    for (let c = 0; c < colCount; c++) {
      let maxLen = String(headers[c] || '').length;
      for (const r of rows) maxLen = Math.max(maxLen, String(r?.[c] ?? '').length);
      weights[c] = Math.max(6, Math.min(28, maxLen));
    }
    const wSum = weights.reduce((a, b) => a + b, 0);
    const colW = weights.map((wt) => (wt / wSum) * w);
    const colX = [];
    let accX = x;
    for (let c = 0; c < colCount; c++) {
      colX.push(accX);
      accX += colW[c];
    }

    _roundRect(ctx, x, y, w, h, 12);
    ctx.fillStyle = theme.card;
    ctx.fill();
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    const headH = headers.length ? 48 : 0;
    if (headH) {
      ctx.save();
      _roundRect(ctx, x, y, w, h, 12);
      ctx.clip();
      ctx.fillStyle = theme.dark ? '#233452' : '#eae4d7';
      ctx.fillRect(x, y, w, headH);
      ctx.fillStyle = accent;
      ctx.fillRect(x, y + headH - 3, w, 3);
      ctx.restore();

      ctx.font = `800 18px ${BOARD_FONT}`;
      ctx.fillStyle = theme.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      headers.forEach((hd, c) => {
        ctx.fillText(String(hd), colX[c] + 14, y + headH / 2, colW[c] - 24);
      });
    }

    const bodyY = y + headH;
    const bodyH = h - headH;
    const rowCount = Math.min(rows.length, 7);
    if (!rowCount) return;
    const rowH = bodyH / rowCount;
    const fontSize = rowCount <= 4 ? 20 : rowCount === 5 ? 18 : 16;
    const lineH = Math.round(fontSize * 1.24);

    for (let r = 0; r < rowCount; r++) {
      const ry = bodyY + r * rowH;
      if (r % 2 === 1) {
        ctx.fillStyle = theme.cardAlt;
        ctx.fillRect(x + 2, ry, w - 4, rowH);
      }
      if (r > 0) {
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 2, ry);
        ctx.lineTo(x + w - 2, ry);
        ctx.stroke();
      }
      const row = rows[r] || [];
      for (let c = 0; c < colCount; c++) {
        const val = String(row[c] ?? '');
        const tone = c > 0 ? _statusTone(val) : null;
        if (tone && val.length <= 14) {
          const ts = this._toneStyle(tone, theme, accent);
          ctx.font = `800 ${Math.min(18, fontSize)}px ${BOARD_FONT}`;
          const tw = Math.min(colW[c] - 24, ctx.measureText(val).width + 20);
          const ph = Math.min(30, rowH - 10);
          _roundRect(ctx, colX[c] + 12, ry + (rowH - ph) / 2, tw, ph, 8);
          ctx.fillStyle = ts.bg;
          ctx.fill();
          ctx.strokeStyle = ts.bar;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = ts.fg;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(val, colX[c] + 12 + tw / 2, ry + rowH / 2 + 1, tw - 10);
        } else {
          ctx.font = `${c === 0 ? 800 : 600} ${fontSize}px ${BOARD_FONT}`;
          ctx.fillStyle = c === 0 ? theme.ink : theme.muted;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          const maxL = Math.max(1, Math.floor((rowH - 8) / lineH));
          const lines = _wrapLines(ctx, val, colW[c] - 24, maxL);
          const bh = lines.length * lineH;
          const y0 = ry + (rowH - bh) / 2 + lineH / 2;
          lines.forEach((ln, li) => ctx.fillText(ln, colX[c] + 14, y0 + li * lineH));
        }
      }
    }
  }

  _drawSplit(ctx, spec, theme, accent, x, y, w, h) {
    const gap = 22;
    const cw = (w - gap) / 2;
    const cols = [
      { data: spec.left || { heading: 'Left', items: [] }, bar: spec.left?.accent || accent },
      { data: spec.right || { heading: 'Right', items: [] }, bar: spec.right?.accent || '#2d8a68' },
    ];
    cols.forEach((col, idx) => {
      const cx = x + idx * (cw + gap);
      const ts = col.data.tone ? this._toneStyle(col.data.tone, theme, col.bar) : { bar: col.bar, bg: theme.card, fg: theme.ink };

      _roundRect(ctx, cx, y, cw, h, 14);
      ctx.fillStyle = theme.card;
      ctx.fill();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Column header
      const chH = 52;
      ctx.save();
      _roundRect(ctx, cx, y, cw, h, 14);
      ctx.clip();
      ctx.fillStyle = ts.bar;
      ctx.fillRect(cx, y, cw, chH);
      ctx.restore();

      const headTxt = String(col.data.heading || col.data.title || '');
      _fitFontText(ctx, headTxt, cw - 32, 23, 16, 800);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(headTxt, cx + 18, y + chH / 2, cw - 36);

      // Items
      const items = Array.isArray(col.data.items) ? col.data.items.slice(0, 6) : [];
      if (!items.length) return;
      const listY = y + chH + 14;
      const listH = h - chH - 24;
      const slotH = listH / items.length;
      const fSize = items.length <= 3 ? 21 : items.length === 4 ? 19 : 17;
      const lH = Math.round(fSize * 1.26);

      items.forEach((it, i) => {
        const iy = listY + i * slotH;
        if (i > 0) {
          ctx.strokeStyle = theme.border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx + 16, iy);
          ctx.lineTo(cx + cw - 16, iy);
          ctx.stroke();
        }
        ctx.fillStyle = ts.bar;
        ctx.beginPath();
        ctx.arc(cx + 24, iy + slotH / 2, 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = `600 ${fSize}px ${BOARD_FONT}`;
        ctx.fillStyle = theme.ink;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const maxL = Math.max(1, Math.floor((slotH - 6) / lH));
        const lines = _wrapLines(ctx, it, cw - 52, maxL);
        const bh = lines.length * lH;
        const ty0 = iy + (slotH - bh) / 2 + lH / 2;
        lines.forEach((ln, li) => ctx.fillText(ln, cx + 40, ty0 + li * lH));
      });
    });
  }

  _drawTimeline(ctx, spec, theme, accent, x, y, w, h) {
    let raw = spec.steps || spec.events || spec.items || [];
    if (!raw.length && Array.isArray(spec.rows)) {
      raw = spec.rows.map((r) => ({ time: r[0], title: r[1], desc: r[2] || '' }));
    }
    if (!raw.length && Array.isArray(spec.bullets)) {
      raw = spec.bullets.map((b, i) => ({ time: `STEP ${i + 1}`, title: b }));
    }
    const steps = raw.slice(0, 5).map((s, i) => (
      typeof s === 'string'
        ? { time: `STEP ${i + 1}`, title: s, desc: '' }
        : { time: s.time || s.week || s.label || `STEP ${i + 1}`, title: s.title || s.text || '', desc: s.desc || s.sub || '', tone: s.tone }
    ));
    if (!steps.length) return;

    const count = steps.length;
    const gap = 14;
    const cw = (w - gap * (count - 1)) / count;
    const trackY = y + 36;

    // Horizontal connecting line
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + cw / 2, trackY);
    ctx.lineTo(x + w - cw / 2, trackY);
    ctx.stroke();

    steps.forEach((st, i) => {
      const cx = x + i * (cw + gap);
      const midX = cx + cw / 2;
      const ts = this._toneStyle(st.tone, theme, accent);

      // Node circle
      ctx.fillStyle = ts.bar;
      ctx.beginPath();
      ctx.arc(midX, trackY, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = theme.bg;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `900 18px ${BOARD_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), midX, trackY + 1);

      // Card below node
      const cardY = trackY + 38;
      const cardH = h - (cardY - y);
      _roundRect(ctx, cx, cardY, cw, cardH, 12);
      ctx.fillStyle = theme.card;
      ctx.fill();
      ctx.strokeStyle = st.tone ? ts.bar : theme.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Time / stage label pill
      ctx.font = `800 15px ${BOARD_FONT}`;
      ctx.fillStyle = ts.bar;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(String(st.time).toUpperCase(), midX, cardY + 14, cw - 16);

      // Milestone title
      const tFont = count <= 3 ? 21 : count === 4 ? 19 : 17;
      ctx.font = `800 ${tFont}px ${BOARD_FONT}`;
      ctx.fillStyle = theme.ink;
      const tLines = _wrapLines(ctx, st.title, cw - 20, 4);
      const tLH = Math.round(tFont * 1.24);
      tLines.forEach((ln, li) => ctx.fillText(ln, midX, cardY + 42 + li * tLH));

      // Optional detail
      if (st.desc) {
        const dY = cardY + 48 + tLines.length * tLH + 6;
        if (dY < cardY + cardH - 22) {
          ctx.font = `600 15px ${BOARD_FONT}`;
          ctx.fillStyle = theme.muted;
          const maxDL = Math.max(1, Math.floor((cardY + cardH - 12 - dY) / 20));
          const dLines = _wrapLines(ctx, st.desc, cw - 20, maxDL);
          dLines.forEach((ln, li) => ctx.fillText(ln, midX, dY + li * 20));
        }
      }
    });
  }

  _drawMatrix(ctx, spec, theme, accent, x, y, w, h) {
    // If headers + rows are supplied, render a rich color-coded grid (RACI, VRIO, Weighted Matrix)
    if (Array.isArray(spec.headers) && Array.isArray(spec.rows) && spec.rows.length) {
      this._drawTable(ctx, spec, theme, accent, x, y, w, h);
      return;
    }
    // Otherwise render a crisp 2x2 strategic quadrant matrix
    let cells = spec.quadrants || spec.cells || [];
    if (!cells.length && Array.isArray(spec.bullets)) {
      cells = spec.bullets.slice(0, 4).map((b, i) => ({ heading: `Q${i + 1}`, body: b }));
    }
    const list = cells.slice(0, 4);
    const gap = 16;
    const cw = (w - gap) / 2;
    const ch = (h - gap) / 2;
    const palette = [accent, '#2d8a68', '#d97706', '#6b46c1'];

    list.forEach((cell, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = x + col * (cw + gap);
      const cy = y + row * (ch + gap);
      const cObj = typeof cell === 'string' ? { heading: `Quadrant ${i + 1}`, body: cell } : cell;
      const bar = cObj.accent || this._toneStyle(cObj.tone, theme, palette[i % 4]).bar;

      _roundRect(ctx, cx, cy, cw, ch, 12);
      ctx.fillStyle = theme.card;
      ctx.fill();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Left vertical accent stripe
      ctx.save();
      _roundRect(ctx, cx, cy, cw, ch, 12);
      ctx.clip();
      ctx.fillStyle = bar;
      ctx.fillRect(cx, cy, 10, ch);
      ctx.restore();

      const head = String(cObj.heading || cObj.title || cObj.label || '');
      _fitFontText(ctx, head, cw - 34, 21, 15, 800);
      ctx.fillStyle = bar;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(head, cx + 22, cy + 16, cw - 34);

      const body = Array.isArray(cObj.items) ? cObj.items.join(' • ') : String(cObj.body || cObj.desc || cObj.text || '');
      ctx.font = `600 18px ${BOARD_FONT}`;
      ctx.fillStyle = theme.ink;
      const lines = _wrapLines(ctx, body, cw - 34, 4);
      lines.forEach((ln, li) => ctx.fillText(ln, cx + 22, cy + 48 + li * 24));
    });
  }

  dispose() {
    this.texture?.dispose?.();
    this.material?.dispose?.();
  }
}

// Convenience builder: mounts a crisp framed 3D Whiteboard / TV / Scoreboard into a SetBuilder
export function createBoard(set, opts = {}) {
  const w = opts.w ?? 2.6;
  const h = opts.h ?? 1.3;
  const pos = opts.pos || [0, 1.55, -3.1];
  const rotY = opts.rotY ?? opts.rot ?? 0;
  const theme = opts.theme || 'whiteboard';
  const stand = !!opts.stand;
  const board = new BoardCanvas({
    theme,
    accent: opts.accent,
    initial: opts.initial,
    width: opts.canvasW || 1024,
    height: opts.canvasH || 512,
  });

  const grp = new THREE.Group();
  grp.name = opts.name || `board_${theme}`;
  const centerY = stand && pos[1] <= 0.3 ? pos[1] + h / 2 + 0.78 : pos[1];
  grp.position.set(pos[0], centerY, pos[2]);
  grp.rotation.y = THREE.MathUtils.degToRad(rotY);
  (opts.parent || set.root).add(grp);

  // Frame backing
  const frameHex = opts.frame ?? (theme === 'tv' || theme === 'scoreboard' ? 0x1e2430 : theme === 'chalkboard' ? 0x6e4e34 : 0xcbd2dc);
  const frameDepth = 0.06;
  const padF = theme === 'tv' ? 0.08 : 0.1;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + padF, h + padF, frameDepth), toon(frameHex, { noPaint: true }));
  back.castShadow = false;
  back.receiveShadow = true;
  addOutline(back, 0.01);
  grp.add(back);

  // Crisp display surface (noPaint + noAO + toneMapped:false)
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), board.material);
  face.position.set(0, 0, frameDepth / 2 + 0.008);
  face.castShadow = false;
  face.receiveShadow = false;
  face.userData.noPaint = true;
  face.userData.noAO = true;
  grp.add(face);

  // Marker tray for whiteboards / chalkboards
  if (opts.tray !== false && (theme === 'whiteboard' || theme === 'chalkboard')) {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.035, 0.09), toon(theme === 'chalkboard' ? 0x5c3e26 : 0xa5aeb9, { noPaint: true }));
    tray.position.set(0, -h / 2 - 0.035, 0.055);
    grp.add(tray);
  }

  // Optional freestanding legs (keeps board grounded when wall-cutaway or open space)
  if (stand) {
    const legH = Math.max(0.3, centerY - h / 2 - pos[1]);
    const legMat = toon(0x4a5260, { noPaint: true });
    for (const sx of [-w * 0.36, w * 0.36]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, legH, 0.055), legMat);
      leg.position.set(sx, -h / 2 - legH / 2, 0);
      grp.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.42), legMat);
      foot.position.set(sx, -h / 2 - legH + 0.018, 0);
      grp.add(foot);
    }
  }

  if (opts.collide) set.collider(grp, typeof opts.collide === 'string' ? opts.collide : 'solid', grp.name);
  if (opts.occlude) set.stage.occluders.push(back);

  board.attach(face, grp);
  return board;
}
