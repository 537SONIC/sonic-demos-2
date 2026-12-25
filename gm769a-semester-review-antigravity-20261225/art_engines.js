/* ==========================================================================
 * 美術館級動態電影繪畫引擎 art_engines.js (V2 Museum Edition)
 * --------------------------------------------------------------------------
 * 結合 21 張 16:9 高解析實體畫作與 MediaAssetLibrary 原生媒材母圖：
 *   - 幾何色塊建築畫（元智五館原色／入夜 5K 母圖＋對角線「切」跨界換色）
 *   - 層與影（Three.js 四燈即時投射真實 3D 雕塑浮雕：出航／街角／對望）
 *   - 絹印拼貼風（Rauschenberg 壓克力乾刷＋網點平版異材質拼貼：深色／淺色／構成主義破框）
 *   - 超現實主義（達利加泰隆尼亞暮光融化油畫、馬格利特比利時靜謐油畫與 X 光港灣）
 *   - 浮世繪版畫 × 現代主義流體（北齋楮皮和紙大浪金箔、包浩斯銀藍流體、加州暮光電網）
 *   - 靜水畫法（原生 1080p 帆船與元智湖畔大樓乾刷油畫）
 *   - 點描筆觸 × 梵谷星夜 × 莫內睡蓮晨霧（元智校園湖景、平安夜星夜五／六館、終章圓弧塔樓晨光）
 *
 * 程式碼引擎負責：
 *   1. 60FPS 電影級運鏡（Ken Burns 緩慢推拉、依樂段快慢動態調整呼吸感）
 *   2. 三階段形變轉場（方塊建築百葉切幕 → 流動顏料斜切溶散 → 圓滑柔光暈開）
 *   3. 細膩活體氛圍層（藝廊聚光燈游移、元智夜間窗光呼吸、X 光掃描光帶、
 *      極簡九國金箔航線、平安夜暖金螢火、終章極細圓滑組織軌道）
 * ========================================================================== */
(function (root) {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a || 1e-6), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const easeOutCubic = t => 1 - Math.pow(1 - clamp(t), 3);

  function makeRng(seed) {
    let s = (seed | 0) || 1;
    return () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Morphing shape helper (morph=0 sharp square -> morph=1 perfect circle)
  function drawMorphShape(ctx, cx, cy, w, h, morph, rot = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    const r = Math.min(w, h) * 0.5 * clamp(morph, 0, 1);
    const hw = w * 0.5, hh = h * 0.5;
    ctx.beginPath();
    if (r <= 0.4) {
      ctx.rect(-hw, -hh, w, h);
    } else if (morph >= 0.99 && Math.abs(w - h) < 1) {
      ctx.arc(0, 0, hw, 0, TAU);
    } else {
      ctx.moveTo(-hw + r, -hh);
      ctx.lineTo(hw - r, -hh);
      ctx.quadraticCurveTo(hw, -hh, hw, -hh + r);
      ctx.lineTo(hw, hh - r);
      ctx.quadraticCurveTo(hw, hh, hw - r, hh);
      ctx.lineTo(-hw + r, hh);
      ctx.quadraticCurveTo(-hw, hh, -hw, hh - r);
      ctx.lineTo(-hw, -hh + r);
      ctx.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
      ctx.closePath();
    }
    ctx.restore();
  }

  const PLATE_NAMES = [
    '01_mondrian.jpg',
    '02_yzu_day.jpg',
    '03_yzu_night.jpg',
    '04_relief_w01.jpg',
    '05_relief_w02.jpg',
    '06_sp_w03.jpg',
    '07_relief_w04.jpg',
    '08_sp_w05.jpg',
    '09_dali_w06.jpg',
    '10_sp_w07.jpg',
    '11_magritte_w08.jpg',
    '12_construct_w09.jpg',
    '13_hokusai_w10.jpg',
    '14_bauhaus_w11.jpg',
    '15_magritte_w12.jpg',
    '16_still_sail_w13.jpg',
    '17_still_lake_w13.jpg',
    '18_grid_w14.jpg',
    '19_point_w15.jpg',
    '20_starry_w16.jpg',
    '21_monet_finale.jpg'
  ];

  function createArtEngine() {
    const plates = {};
    let loadedCount = 0;
    let preloadPromise = null;

    // Subtle atmospheric firefly/dust seeds
    const rng = makeRng(20261225);
    const MOTES = Array.from({ length: 64 }, () => ({
      u: rng(),
      v: rng(),
      ang: rng() * TAU,
      rad: 0.12 + rng() * 0.55,
      sp: (0.12 + rng() * 0.25) * (rng() < 0.5 ? 1 : -1),
      sz: 1.4 + rng() * 2.4,
      ph: rng() * TAU
    }));

    function loadOne(name) {
      return new Promise(resolve => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          plates[name] = img;
          loadedCount++;
          resolve(img);
        };
        img.onerror = () => resolve(null);
        const embedded = window.EMBEDDED_PLATES && window.EMBEDDED_PLATES[name];
        img.src = embedded || (`plates/${name}`);
      });
    }

    function preloadAll() {
      if (!preloadPromise) {
        preloadPromise = Promise.all(PLATE_NAMES.map(loadOne));
      }
      return preloadPromise;
    }

    function init() {
      preloadAll();
    }

    // Object-cover draw helper with smooth Ken Burns camera pan/zoom
    function drawCover(ctx, img, W, H, zoom = 1.0, panX = 0, panY = 0, alpha = 1.0) {
      if (!img || !img.naturalWidth) return;
      const iw = img.naturalWidth, ih = img.naturalHeight;
      const baseScale = Math.max(W / iw, H / ih);
      const sc = baseScale * zoom;
      const dw = iw * sc, dh = ih * sc;
      const dx = (W - dw) * 0.5 + panX * W;
      const dy = (H - dh) * 0.5 + panY * H;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
    }

    // Subtle gallery directional light breath (keeps genuine fine-art plates alive!)
    function drawGalleryLight(ctx, W, H, cx, cy, r, col, alpha) {
      if (alpha <= 0.004) return;
      ctx.save();
      const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
      g.addColorStop(0, col.replace('ALPHA', alpha.toFixed(3)));
      g.addColorStop(1, col.replace('ALPHA', '0'));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    /* --------------------------------------------------------------------
     * ACT I: 序幕・方塊 — 蒙德里安厚塗油畫 → 元智五館日景 → 對角線「切」入夜
     * -------------------------------------------------------------------- */
    function drawAct1Intro(ctx, W, H, localT, dur, rms, isCover = false) {
      ctx.fillStyle = '#0c111e';
      ctx.fillRect(0, 0, W, H);

      const p = clamp(localT / dur);
      const imgMon = plates['01_mondrian.jpg'];
      const imgDay = plates['02_yzu_day.jpg'];
      const imgNight = plates['03_yzu_night.jpg'];

      if (isCover) {
        drawCover(ctx, imgNight, W, H, 1.04, 0, 0, 0.92);
        drawGalleryLight(ctx, W, H, W * 0.42, H * 0.65, W * 0.34, 'rgba(255,214,126,ALPHA)', 0.22);
        return;
      }

      const zoom = lerp(1.07, 1.01, easeOutCubic(p));
      const panX = lerp(-0.012, 0.008, p);

      // 1) Opening De Stijl Impasto oil painting (0% -> 28%)
      drawCover(ctx, imgMon, W, H, zoom, panX, 0, 1.0);

      // 2) Orthogonal architectural shutter opening into Sonic's real 5K YZU Building 5 Day (18% -> 46%)
      const dayReveal = smoothstep(0.18, 0.46, p);
      if (dayReveal > 0.005 && imgDay) {
        ctx.save();
        const strips = 5;
        ctx.beginPath();
        for (let i = 0; i < strips; i++) {
          const sx = (i / strips) * W;
          const sw = (W / strips) + 2;
          const localOpen = smoothstep(i * 0.08, 0.65 + i * 0.08, dayReveal);
          ctx.rect(sx, 0, sw * localOpen, H);
        }
        ctx.clip();
        drawCover(ctx, imgDay, W, H, zoom, panX, 0, 1.0);
        ctx.restore();
      }

      // 3) Signature diagonal cross-boundary color shift (《幾何色塊建築畫》「切」) into YZU Night! (44% -> 90%)
      const nightWipe = smoothstep(0.44, 0.90, p);
      if (nightWipe > 0.005 && imgNight) {
        const cutX = lerp(W * 1.24, -W * 0.24, nightWipe);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cutX + W * 0.30, 0);
        ctx.lineTo(W + 40, 0);
        ctx.lineTo(W + 40, H);
        ctx.lineTo(cutX - W * 0.26, H);
        ctx.closePath();
        ctx.clip();
        drawCover(ctx, imgNight, W, H, zoom, panX, 0, 1.0);
        ctx.restore();

        // Hairline antique gold diagonal edge glow
        const edgeA = (1 - Math.abs(nightWipe - 0.5) * 2) * 0.72;
        ctx.save();
        ctx.strokeStyle = `rgba(246,210,130,${edgeA.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cutX + W * 0.30, 0);
        ctx.lineTo(cutX - W * 0.26, H);
        ctx.stroke();
        ctx.restore();
      }

      // Warm Thursday-night classroom lantern breath on Building 5 atrium
      if (nightWipe > 0.45) {
        const glowA = smoothstep(0.45, 0.92, nightWipe) * (0.14 + rms * 0.14);
        drawGalleryLight(ctx, W, H, W * 0.42, H * 0.64, W * 0.26, 'rgba(255,216,124,ALPHA)', glowA);
      }
    }

    /* --------------------------------------------------------------------
     * GENERIC MUSEUM PLATE RENDERER + BESPOKE LIVING CINEMA EFFECTS PER WEEK
     * -------------------------------------------------------------------- */
    function drawWeekPlate(ctx, W, H, wk, sc, localT, dur, morph, rms, globalT) {
      const p = clamp(localT / dur);
      const isLight = !!wk.lightPlate;
      ctx.fillStyle = isLight ? '#dedad0' : '#0a0e18';
      ctx.fillRect(0, 0, W, H);

      const img = plates[wk.plate];
      // Tempo-calibrated Ken Burns camera motion:
      //   fast/accelerated acts = crisp directional zoom; contemplative acts = ultra-slow serene drift
      const fast = sc.act === 2 || sc.act === 4;
      const slow = !!sc.heroPause;
      const z0 = fast ? 1.055 : (slow ? 1.015 : 1.035);
      const z1 = fast ? 1.005 : (slow ? 1.045 : 1.005);
      const zoom = lerp(z0, z1, easeOutCubic(p));
      const panDir = (sc.weekIdx % 2 === 0) ? 1 : -1;
      const panX = lerp(-0.008 * panDir, 0.008 * panDir, p);
      const panY = lerp(0.004, -0.004, p);

      // Phase-matched cinematic entrance mask (Square shutter -> Constructivist blade -> Soft liquid reveal!)
      ctx.save();
      if (sc.act === 4) {
        // W09 Midterm: sharp Constructivist diagonal blade unveil
        const reveal = smoothstep(0.0, 0.16, p);
        if (reveal < 0.995) {
          const cut = lerp(-W * 0.3, W * 1.35, reveal);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(cut, 0);
          ctx.lineTo(cut - W * 0.28, H);
          ctx.lineTo(0, H);
          ctx.closePath();
          ctx.clip();
        }
      }
      drawCover(ctx, img, W, H, zoom, panX, panY, 1.0);
      ctx.restore();

      // --- SCENE-SPECIFIC TASTEFUL LIVE CINEMA ATMOSPHERE (NEVER CARTOON!) ---

      // Act II Relief Sculptures (W01, W02, W04): living museum track-spotlight drift across 3D wood & crimson edges
      if (wk.plate.includes('relief')) {
        const lx = W * (0.68 + Math.cos(globalT * 0.55) * 0.08);
        const ly = H * (0.34 + Math.sin(globalT * 0.42) * 0.07);
        drawGalleryLight(ctx, W, H, lx, ly, W * 0.36, 'rgba(255,244,216,ALPHA)', 0.09 + rms * 0.06);
      }

      // W08 Pernod Ricard (Magritte): soft inner golden breath on the floating emerald glass sphere
      if (wk.w === 'W08') {
        const pulse = 0.10 + Math.sin(globalT * 1.4) * 0.04 + rms * 0.09;
        drawGalleryLight(ctx, W, H, W * 0.655, H * 0.525, Math.min(W, H) * 0.16, 'rgba(176,244,196,ALPHA)', pulse);
      }

      // W10 Sarvam AI (Hokusai Woodblock): ultra-refined hairline gold-leaf constellation linking Taiwan to 9 countries!
      if (wk.w === 'W10') {
        drawSubtleConstellation(ctx, W, H, globalT, morph, 'IN');
      }

      // W12 Altana (Magritte Nocturnal X-Ray Pier): gentle translucent vertical X-ray light breath across the framed ship
      if (wk.w === 'W12') {
        const fx = W * 0.535, fw = W * 0.265, fy = H * 0.24, fh = H * 0.38;
        const scanX = fx + ((localT * 52) % fw);
        ctx.save();
        ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip();
        const sg = ctx.createLinearGradient(scanX - 48, 0, scanX + 48, 0);
        sg.addColorStop(0, 'rgba(128,218,248,0)');
        sg.addColorStop(0.5, `rgba(128,218,248,${(0.11 + rms * 0.08).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(128,218,248,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(scanX - 48, fy, 96, fh);
        ctx.restore();
      }

      // W13 Helfende Wände (Still Water): ethereal cross-dissolve between Solitary Crimson Sail -> YZU Lakeside Building!
      if (wk.w === 'W13' && wk.plateAlt && plates[wk.plateAlt]) {
        const blendAlt = smoothstep(0.42, 0.78, p);
        if (blendAlt > 0.005) {
          drawCover(ctx, plates[wk.plateAlt], W, H, lerp(1.03, 1.0, blendAlt), -panX * 0.6, 0, blendAlt);
        }
        // Subtle mirror-water glint lines along lower 22%
        ctx.save();
        for (let i = 0; i < 10; i++) {
          const gy = H * (0.80 + i * 0.019);
          const gx = W * (0.48 + ((i * 23) % 42) * 0.01) + Math.sin(globalT * 0.4 + i) * 14;
          ctx.fillStyle = `rgba(220,224,218,${(0.04 + (Math.sin(globalT * 0.8 + i) * 0.5 + 0.5) * 0.06).toFixed(3)})`;
          ctx.fillRect(gx, gy, 32 + (i % 3) * 24, 1.2);
        }
        ctx.restore();
      }

      // W15 Workfabric AI (Pointillist YZU Campus Lake): warm sunlight drift over the campus foliage & lake
      if (wk.w === 'W15') {
        drawGalleryLight(ctx, W, H, W * (0.64 + Math.sin(globalT * 0.3) * 0.05), H * 0.32, W * 0.42, 'rgba(255,244,200,ALPHA)', 0.10 + rms * 0.05);
      }

      // W16 Christmas Eve (Van Gogh Starry Night × Monet Water Lilies × Yuan Ze University):
      // Warm breathing Christmas Eve golden classroom glow + delicate drifting starry embers!
      if (wk.w === 'W16') {
        drawGalleryLight(ctx, W, H, W * 0.62, H * 0.56, W * 0.25, 'rgba(255,214,116,ALPHA)', 0.14 + rms * 0.14);
        drawGalleryLight(ctx, W, H, W * 0.64, H * 0.15, W * 0.22, 'rgba(255,232,148,ALPHA)', 0.10 + rms * 0.10);
        ctx.save();
        for (let i = 0; i < 32; i++) {
          const m = MOTES[i];
          const x = W * (0.42 + ((m.u + globalT * 0.006 * (m.sp > 0 ? 1 : -1)) % 1 + 1) % 1 * 0.56);
          const y = H * (0.08 + ((m.v - globalT * 0.008) % 1 + 1) % 1 * 0.84);
          const a = (0.20 + Math.sin(globalT * 1.8 + m.ph) * 0.16) * (0.8 + rms * 0.4);
          ctx.fillStyle = i % 3 ? `rgba(255,226,144,${a.toFixed(3)})` : `rgba(156,216,248,${a.toFixed(3)})`;
          ctx.beginPath(); ctx.arc(x, y, m.sz, 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
    }

    // Ultra-refined hairline antique-gold 9-country constellation over W10 Hokusai upper sky
    function drawSubtleConstellation(ctx, W, H, globalT, morph, activeId) {
      const countries = (window.COURSE_DATA && window.COURSE_DATA.countries) || [];
      if (!countries.length) return;
      ctx.save();
      const mapX = W * 0.46, mapY = H * 0.055, mapW = W * 0.48, mapH = H * 0.29;
      const tw = countries[0];
      const tx = mapX + tw.x * mapW, ty = mapY + tw.y * mapH;
      countries.slice(1).forEach((c, idx) => {
        const cx = mapX + c.x * mapW, cy = mapY + c.y * mapH;
        const active = c.id === activeId;
        const midX = (tx + cx) * 0.5, midY = Math.min(ty, cy) - 26 - (idx % 3) * 12;
        ctx.strokeStyle = active ? 'rgba(252,218,132,0.86)' : 'rgba(232,218,182,0.28)';
        ctx.lineWidth = active ? 1.9 : 0.95;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(midX, midY, cx, cy); ctx.stroke();
        if (active) {
          const u = (globalT * 0.45) % 1;
          const px = (1 - u) * (1 - u) * tx + 2 * (1 - u) * u * midX + u * u * cx;
          const py = (1 - u) * (1 - u) * ty + 2 * (1 - u) * u * midY + u * u * cy;
          ctx.fillStyle = '#fff3c4';
          ctx.beginPath(); ctx.arc(px, py, 3.8, 0, TAU); ctx.fill();
        }
      });
      countries.forEach(c => {
        const cx = mapX + c.x * mapW, cy = mapY + c.y * mapH;
        const isTarget = c.id === activeId;
        const isTW = c.id === 'TW';
        const sz = (isTarget || isTW) ? 9.5 : 5.8;
        ctx.shadowColor = 'rgba(5, 10, 20, 0.92)';
        ctx.shadowBlur = 7;
        drawMorphShape(ctx, cx, cy, sz, sz, clamp(morph, 0.5, 0.96));
        ctx.fillStyle = isTarget ? '#ffdc85' : (isTW ? '#eb6e56' : 'rgba(240,232,212,0.78)');
        ctx.fill();
        ctx.fillStyle = (isTarget || isTW) ? 'rgba(255,250,236,0.98)' : 'rgba(240,234,218,0.74)';
        ctx.font = (isTarget || isTW) ? '700 12.5px "Noto Sans CJK TC","Noto Sans TC",sans-serif' : '500 11px "Noto Sans CJK TC","Noto Sans TC",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(c.name, cx, cy - 11);
      });
      ctx.restore();
    }

    /* --------------------------------------------------------------------
     * ACT VII: 終章・圓滑 — 莫內元智圓弧塔樓晨光湖畔 × 極細圓融組織之輪
     * -------------------------------------------------------------------- */
    function drawAct7Finale(ctx, W, H, localT, dur, rms) {
      ctx.fillStyle = '#0d1522';
      ctx.fillRect(0, 0, W, H);

      const p = clamp(localT / dur);
      const img = plates['21_monet_finale.jpg'];
      const zoom = lerp(1.06, 1.0, easeOutCubic(p));
      drawCover(ctx, img, W, H, zoom, lerp(-0.008, 0.004, p), 0, 1.0);

      // Soft warm golden-dawn mist veil that deepens slightly toward Outro for poetic stillness
      const finalCenter = smoothstep(0.62, 0.72, p);
      const veilAlpha = lerp(0.24, 0.42, finalCenter);
      ctx.fillStyle = `rgba(11, 18, 30, ${veilAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);

      // Ultra-refined museum hairline Living Organization Orbit (subtle, transparent, letting Monet dawn shine!)
      const cx = lerp(W * 0.70, W * 0.50, finalCenter);
      const cy = lerp(H * 0.50, H * 0.48, finalCenter);
      const R = Math.min(W, H) * lerp(0.29, 0.40, finalCenter);
      const roundness = smoothstep(0.0, 0.25, p) * 0.35 + 0.65;

      ctx.save();
      // 3 gossamer-thin golden/pearl organic ripples
      ['rgba(255,232,166,0.46)', 'rgba(176,228,220,0.36)', 'rgba(255,214,162,0.28)'].forEach((col, k) => {
        const rr = R * (0.50 + k * 0.25);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.4 - k * 0.2;
        ctx.beginPath();
        for (let i = 0; i <= 96; i++) {
          const a = (i / 96) * TAU;
          const wob = Math.sin(a * 3 + localT * 0.55 + k) * (3 + rms * 3.5) * (1 - finalCenter * 0.5);
          const px = cx + Math.cos(a) * (rr + wob);
          const py = cy + Math.sin(a) * (rr + wob);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      });

      // 16 luminous week pearls orbiting effortlessly (square -> 100% smooth pearl!)
      const weeks = (window.COURSE_DATA && window.COURSE_DATA.weeks) || [];
      weeks.forEach((wk, i) => {
        const ring = i % 2 === 0 ? R : R * 0.75;
        const sp = i % 2 === 0 ? 0.095 : -0.115;
        const a = (i / weeks.length) * TAU + localT * sp;
        const nx = cx + Math.cos(a) * ring;
        const ny = cy + Math.sin(a) * ring;
        const sz = 9.5 + (i % 3) * 1.6 + rms * 2.2;

        drawMorphShape(ctx, nx, ny, sz, sz, roundness, a * (1 - roundness));
        ctx.fillStyle = i < 4 ? 'rgba(242,168,144,0.90)' : (i < 9 ? 'rgba(250,214,132,0.92)' : (i < 14 ? 'rgba(156,222,216,0.90)' : 'rgba(255,242,196,0.96)'));
        ctx.fill();

        if (finalCenter < 0.72) {
          ctx.fillStyle = `rgba(255,250,238,${((1 - finalCenter / 0.72) * 0.85).toFixed(3)})`;
          ctx.font = '600 10.5px "Noto Sans CJK TC","Noto Sans TC",sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(wk.w, nx, ny - sz * 0.95);
        }
      });

      // Gentle drifting dawn pollen/light motes
      for (let i = 0; i < 36; i++) {
        const m = MOTES[i];
        const a = m.ang + localT * 0.14 * (i % 2 ? 1 : -1);
        const rad = R * (0.4 + m.rad * 1.35);
        const fx = cx + Math.cos(a) * rad * 1.3;
        const fy = cy + Math.sin(a) * rad * 0.85;
        ctx.fillStyle = i % 2 ? 'rgba(255,236,174,0.44)' : 'rgba(172,226,220,0.34)';
        ctx.beginPath(); ctx.arc(fx, fy, m.sz, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    return {
      init,
      preloadAll,
      isReady: () => loadedCount >= PLATE_NAMES.length,
      drawAct1Intro,
      drawWeekPlate,
      drawAct7Finale,
      drawMorphShape
    };
  }

  root.ArtEngine = createArtEngine();
})(window);
