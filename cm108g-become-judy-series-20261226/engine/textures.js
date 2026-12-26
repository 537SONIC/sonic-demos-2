// CM108G 3D Drama Engine — Procedural Hand-Painted Canvas Textures (zero external images)
import { THREE } from './core.js';

const _cache = new Map();

function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function makeTex(key, w, h, draw, rx = 1, ry = 1) {
  const full = `${key}|${rx}|${ry}`;
  if (_cache.has(full)) return _cache.get(full);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  _cache.set(full, t);
  return t;
}

export function grassTexture(rx = 6, ry = 3) {
  return makeTex('grass_v1', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#849c5a';
    ctx.fillRect(0, 0, w, h);
    const rnd = seeded(901);
    const washes = ['#94ad64', '#758e4c', '#a0b56d', '#6d8445'];
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = washes[Math.floor(rnd() * washes.length)];
      ctx.globalAlpha = 0.36;
      const x = rnd() * w;
      const y = rnd() * h;
      const rw = 22 + rnd() * 54;
      const rh = 14 + rnd() * 34;
      const a = rnd() * Math.PI;
      for (const ox of [-w, 0, w]) {
        for (const oy of [-h, 0, h]) {
          ctx.beginPath();
          ctx.ellipse(x + ox, y + oy, rw, rh, a, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 140; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      ctx.strokeStyle = rnd() > 0.38 ? '#587035' : '#a9be70';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y - 9 - rnd() * 4);
      ctx.moveTo(x + 2, y);
      ctx.lineTo(x + 5, y - 8 - rnd() * 3);
      ctx.stroke();
      if (rnd() < 0.08) {
        ctx.fillStyle = rnd() > 0.35 ? '#f6efd8' : '#ecd078';
        ctx.beginPath();
        ctx.arc(x, y - 10, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, rx, ry);
}

export function stoneTileTexture(rx = 8, ry = 1) {
  return makeTex('stone_tile_v1', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#aba396';
    ctx.fillRect(0, 0, w, h);
    const n = 4;
    const s = w / n;
    const tones = ['#cbc2b4', '#c2b9aa', '#d1c9bc', '#bbb2a3'];
    const rnd = seeded(213);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const x = c * s;
        const y = r * s;
        ctx.fillStyle = tones[(r * 3 + c * 5 + Math.floor(rnd() * 2)) % tones.length];
        ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
        ctx.fillStyle = 'rgba(255,250,240,0.22)';
        ctx.fillRect(x + 3, y + 3, s - 6, 5);
        ctx.fillStyle = 'rgba(84,74,64,0.12)';
        ctx.fillRect(x + 3, y + s - 7, s - 6, 4);
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,248,236,0.10)' : 'rgba(90,82,70,0.09)';
          ctx.fillRect(x + 8 + rnd() * (s - 28), y + 8 + rnd() * (s - 28), 16 + rnd() * 28, 10 + rnd() * 20);
        }
        ctx.strokeStyle = '#8b8276';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
      }
    }
  }, rx, ry);
}

export function rooftopConcreteTexture(rx = 4, ry = 3) {
  return makeTex('rooftop_concrete_v1', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#928c86';
    ctx.fillRect(0, 0, w, h);
    const n = 4;
    const s = w / n;
    const rnd = seeded(404);
    const tones = ['#a39d96', '#9b958f', '#aaa49d', '#969089'];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        ctx.fillStyle = tones[(r * 2 + c * 3) % tones.length];
        ctx.fillRect(c * s + 2, r * s + 2, s - 4, s - 4);
        ctx.fillStyle = 'rgba(255,250,242,0.14)';
        ctx.fillRect(c * s + 3, r * s + 3, s - 6, 4);
        if (rnd() < 0.45) {
          ctx.fillStyle = 'rgba(72,68,66,0.08)';
          ctx.beginPath();
          ctx.ellipse(c * s + s * (0.3 + rnd() * 0.4), r * s + s * (0.3 + rnd() * 0.4), 24 + rnd() * 24, 16 + rnd() * 18, rnd() * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = '#736d67';
        ctx.lineWidth = 2;
        ctx.strokeRect(c * s + 1, r * s + 1, s - 2, s - 2);
      }
    }
  }, rx, ry);
}

export function steleStoneTexture(rx = 1, ry = 1) {
  return makeTex('stele_stone_v1', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9d978c';
    ctx.fillRect(0, 0, w, h);
    const rnd = seeded(512);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = rnd() > 0.48 ? 'rgba(235,228,214,0.12)' : 'rgba(66,60,54,0.13)';
      ctx.beginPath();
      ctx.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 26, 6 + rnd() * 16, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    const gBot = ctx.createLinearGradient(0, h * 0.72, 0, h);
    gBot.addColorStop(0, 'rgba(84,96,64,0)');
    gBot.addColorStop(1, 'rgba(74,88,54,0.28)');
    ctx.fillStyle = gBot;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    const gTop = ctx.createLinearGradient(0, 0, 0, h * 0.14);
    gTop.addColorStop(0, 'rgba(255,250,236,0.16)');
    gTop.addColorStop(1, 'rgba(255,250,236,0)');
    ctx.fillStyle = gTop;
    ctx.fillRect(0, 0, w, h * 0.14);
  }, rx, ry);
}

export function woodPlankTexture(rx = 3, ry = 3, baseHex = '#b9895a') {
  return makeTex(`wood_${baseHex}`, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const rh = h / rows;
    const rnd = seeded(baseHex.charCodeAt(1) * 97 + 13);
    const cBase = new THREE.Color(baseHex);
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const shift = (rnd() - 0.5) * 0.08;
      const c = cBase.clone().offsetHSL(0, shift * 0.4, shift);
      ctx.fillStyle = `#${c.getHexString()}`;
      ctx.fillRect(0, y + 1, w, rh - 2);
      ctx.strokeStyle = 'rgba(72,44,24,0.14)';
      ctx.lineWidth = 1.6;
      for (let g = 0; g < 4; g++) {
        const gy = y + 8 + (g + rnd() * 0.6) * (rh / 4.8);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(w * 0.33, gy + (rnd() - 0.5) * 5, w * 0.66, gy + (rnd() - 0.5) * 5, w, gy);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,244,224,0.14)';
      ctx.fillRect(0, y + 2, w, 3);
      const seam = (r * 173 + 60) % w;
      ctx.strokeStyle = 'rgba(66,42,26,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.moveTo(seam, y);
      ctx.lineTo(seam, y + rh);
      ctx.stroke();
    }
  }, rx, ry);
}

// Bright maple hardwood court strips for the Volleyball Arena
export function courtWoodTexture(rx = 4, ry = 3, baseHex = '#d9b27c') {
  return makeTex(`court_${baseHex}`, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const rows = 16;
    const rh = h / rows;
    const rnd = seeded(1087);
    const cBase = new THREE.Color(baseHex);
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const segs = 3;
      const off = (r % 2) * (w / 6);
      for (let k = -1; k <= segs; k++) {
        const x = k * (w / segs) + off;
        const shift = (rnd() - 0.5) * 0.065;
        const col = cBase.clone().offsetHSL(0, shift * 0.3, shift);
        ctx.fillStyle = `#${col.getHexString()}`;
        ctx.fillRect(x + 1, y + 1, w / segs - 2, rh - 2);
      }
      ctx.fillStyle = 'rgba(255,250,238,0.18)';
      ctx.fillRect(0, y + 1, w, 2);
      ctx.strokeStyle = 'rgba(110,74,40,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }, rx, ry);
}

// Woven soft carpet for conference room / backstage hotel lounge
export function carpetTexture(rx = 6, ry = 6, baseHex = '#8d96a6') {
  return makeTex(`carpet_${baseHex}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const rnd = seeded(baseHex.charCodeAt(2) * 41 + 9);
    for (let y = 0; y < h; y += 4) {
      for (let x = 0; x < w; x += 4) {
        const v = rnd();
        if (v > 0.52) {
          ctx.fillStyle = 'rgba(255,252,246,0.06)';
          ctx.fillRect(x, y, 2, 2);
        } else if (v < 0.25) {
          ctx.fillStyle = 'rgba(30,34,46,0.07)';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let i = 0; i < w; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
  }, rx, ry);
}

export function indoorTileTexture(rx = 6, ry = 6, baseHex = '#d9d4c8', groutHex = '#bab3a4') {
  return makeTex(`tile_${baseHex}_${groutHex}`, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = groutHex;
    ctx.fillRect(0, 0, w, h);
    const n = 4;
    const s = w / n;
    const rnd = seeded(baseHex.charCodeAt(2) * 53 + 17);
    const cBase = new THREE.Color(baseHex);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const shift = (rnd() - 0.5) * 0.045;
        const col = cBase.clone().offsetHSL(0, 0, shift);
        ctx.fillStyle = `#${col.getHexString()}`;
        ctx.fillRect(c * s + 2, r * s + 2, s - 4, s - 4);
        ctx.fillStyle = 'rgba(255,252,245,0.16)';
        ctx.fillRect(c * s + 3, r * s + 3, s - 6, 4);
        if (rnd() < 0.4) {
          ctx.fillStyle = 'rgba(90,82,74,0.045)';
          ctx.beginPath();
          ctx.ellipse(c * s + s * (0.25 + rnd() * 0.5), r * s + s * (0.25 + rnd() * 0.5), 24 + rnd() * 24, 14 + rnd() * 18, rnd() * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }, rx, ry);
}

export function plasterWallTexture(rx = 3, ry = 2, baseHex = '#e6e0cf') {
  return makeTex(`plaster_${baseHex}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const rnd = seeded(baseHex.charCodeAt(3) * 31 + 7);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,252,244,0.032)' : 'rgba(72,62,52,0.025)';
      ctx.beginPath();
      ctx.ellipse(rnd() * w, rnd() * h, 18 + rnd() * 32, 10 + rnd() * 18, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    const g = ctx.createLinearGradient(0, h * 0.8, 0, h);
    g.addColorStop(0, 'rgba(60,50,40,0)');
    g.addColorStop(1, 'rgba(60,50,40,0.09)');
    ctx.fillStyle = g;
    ctx.fillRect(0, h * 0.8, w, h * 0.2);
  }, rx, ry);
}

export function asphaltTexture(rx = 4, ry = 4, baseHex = '#484a54') {
  return makeTex(`asphalt_${baseHex}`, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const rnd = seeded(42);
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(245,240,232,0.045)' : 'rgba(24,22,28,0.08)';
      ctx.fillRect(rnd() * w, rnd() * h, 24 + rnd() * 72, 8 + rnd() * 18);
    }
    for (let i = 0; i < 380; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(220,215,205,0.08)' : 'rgba(20,18,22,0.12)';
      ctx.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
  }, rx, ry);
}

export function desertSandTexture(rx = 16, ry = 16) {
  return makeTex('desert_sand_v1', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d9a46a';
    ctx.fillRect(0, 0, w, h);
    const rnd = seeded(1983);
    for (let i = 0; i < 40; i++) {
      const y = (i / 40) * h;
      ctx.strokeStyle = i % 2 ? 'rgba(255,228,184,0.18)' : 'rgba(148,92,48,0.14)';
      ctx.lineWidth = 6 + rnd() * 6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + 10, w * 0.7, y - 10, w, y);
      ctx.stroke();
    }
  }, rx, ry);
}

export function plazaStoneTexture(rx = 12, ry = 12, baseHex = '#d8cbb6') {
  return makeTex(`plaza_${baseHex}`, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#a89a84';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const cols = 4;
    const bw = w / cols;
    const bh = h / rows;
    const rnd = seeded(303);
    const cBase = new THREE.Color(baseHex);
    for (let r = 0; r < rows; r++) {
      for (let c = -1; c <= cols; c++) {
        const x = c * bw + (r % 2) * (bw * 0.5);
        const y = r * bh;
        const col = cBase.clone().offsetHSL(0, (rnd() - 0.5) * 0.04, (rnd() - 0.5) * 0.06);
        ctx.fillStyle = `#${col.getHexString()}`;
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        ctx.fillStyle = 'rgba(255,250,240,0.14)';
        ctx.fillRect(x + 3, y + 3, bw - 6, 4);
      }
    }
  }, rx, ry);
}
