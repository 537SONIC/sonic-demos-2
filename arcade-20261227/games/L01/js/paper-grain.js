/* 紙張與畫材質感：以 canvas 即時產生紋理點陣，再以 CSS 疊在每一頁畫面上。
   不使用任何圖檔；每種紋理只產生一次並快取。 */
(function () {
  'use strict';

  var cache = {};

  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // 雙線性內插的格點雜訊（value noise）
  function makeNoise(w, h, cell, rand) {
    var gw = Math.ceil(w / cell) + 2;
    var gh = Math.ceil(h / cell) + 2;
    var grid = new Float32Array(gw * gh);
    for (var i = 0; i < grid.length; i += 1) grid[i] = rand();
    return function (x, y) {
      var gx = x / cell;
      var gy = y / cell;
      var x0 = Math.floor(gx);
      var y0 = Math.floor(gy);
      var fx = gx - x0;
      var fy = gy - y0;
      fx = fx * fx * (3 - 2 * fx);
      fy = fy * fy * (3 - 2 * fy);
      var a = grid[y0 * gw + x0];
      var b = grid[y0 * gw + x0 + 1];
      var c = grid[(y0 + 1) * gw + x0];
      var d = grid[(y0 + 1) * gw + x0 + 1];
      return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
    };
  }

  function baseGrain(ctx, w, h, rand, strength, dark) {
    var img = ctx.getImageData(0, 0, w, h);
    var px = img.data;
    var nLarge = makeNoise(w, h, 96, rand);
    var nMid = makeNoise(w, h, 18, rand);
    var nFine = makeNoise(w, h, 3, rand);
    var cx = w / 2;
    var cy = h / 2;
    var maxR = Math.sqrt(cx * cx + cy * cy);
    for (var y = 0; y < h; y += 1) {
      for (var x = 0; x < w; x += 1) {
        var i = (y * w + x) * 4;
        var v = nLarge(x, y) * 0.45 + nMid(x, y) * 0.35 + nFine(x, y) * 0.2;
        var speck = rand();
        var dx = x - cx;
        var dy = y - cy;
        var edge = Math.pow(Math.sqrt(dx * dx + dy * dy) / maxR, 3.2);
        if (dark) {
          // 深色紙：以 screen 疊加，越亮代表越明顯的紙纖維亮點
          var lv = (v - 0.5) * 70 * strength + (speck > 0.985 ? 60 : 0);
          lv = Math.max(0, lv);
          px[i] = px[i + 1] = px[i + 2] = lv;
          px[i + 3] = 255;
        } else {
          // 淺色紙：以 multiply 疊加，255 為不改變
          var dv = 255 - ((1 - v) * 34 * strength) - (speck > 0.992 ? 38 : 0) - edge * 46;
          px[i] = dv;
          px[i + 1] = dv - 2;
          px[i + 2] = dv - 6;
          px[i + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function watercolor(ctx, w, h, rand) {
    var tints = ['rgba(120,150,170,', 'rgba(190,150,110,', 'rgba(140,170,140,', 'rgba(200,170,150,'];
    for (var i = 0; i < 26; i += 1) {
      var x = rand() * w;
      var y = rand() * h;
      var r = 40 + rand() * 170;
      var tint = tints[i % tints.length];
      var g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
      g.addColorStop(0, tint + '0.00)');
      g.addColorStop(0.72, tint + (0.03 + rand() * 0.03).toFixed(3) + ')');
      g.addColorStop(0.9, tint + (0.06 + rand() * 0.05).toFixed(3) + ')');
      g.addColorStop(1, tint + '0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      // 不規則水痕邊緣（花椰菜狀擴散）
      var steps = 26;
      for (var k = 0; k <= steps; k += 1) {
        var a = (k / steps) * Math.PI * 2;
        var rr = r * (0.82 + rand() * 0.22);
        var px = x + Math.cos(a) * rr;
        var py = y + Math.sin(a) * rr * 0.8;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    // 顏料沉澱顆粒
    for (var j = 0; j < 5200; j += 1) {
      ctx.fillStyle = 'rgba(90,80,70,' + (0.05 + rand() * 0.12).toFixed(3) + ')';
      ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 1.3, 1 + rand() * 1.3);
    }
  }

  function hatchPatch(ctx, x, y, size, angle, gap, alpha, color, rand) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    for (var s = -size; s < size; s += gap * (0.8 + rand() * 0.5)) {
      var len = size * (0.5 + rand() * 0.6);
      ctx.globalAlpha = alpha * (0.6 + rand() * 0.6);
      ctx.lineWidth = 0.7 + rand() * 0.8;
      ctx.beginPath();
      ctx.moveTo(-len / 2, s);
      ctx.quadraticCurveTo(0, s + (rand() - 0.5) * 2.5, len / 2, s + (rand() - 0.5) * 3);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function pencil(ctx, w, h, rand) {
    // 紙張紋理的斜向齒痕
    ctx.strokeStyle = 'rgba(60,58,54,0.05)';
    ctx.lineWidth = 1;
    for (var i = 0; i < 2600; i += 1) {
      var x = rand() * w;
      var y = rand() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 6 + rand() * 6, y - 3 - rand() * 3);
      ctx.stroke();
    }
    for (var p = 0; p < 34; p += 1) {
      hatchPatch(ctx, rand() * w, rand() * h, 30 + rand() * 70, -0.7 + rand() * 0.35, 5, 0.09, '#3a3834', rand);
    }
    // 角落的試筆線與擦痕
    for (var e = 0; e < 7; e += 1) {
      ctx.globalAlpha = 0.07;
      ctx.strokeStyle = '#4a4740';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      var sx = rand() * w;
      var sy = rand() * h;
      ctx.moveTo(sx, sy);
      for (var k = 0; k < 6; k += 1) {
        ctx.quadraticCurveTo(sx + rand() * 60, sy + (rand() - 0.5) * 30, sx + 40 + rand() * 60, sy + (rand() - 0.5) * 20);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function ink(ctx, w, h, rand) {
    // 宣紙長纖維
    for (var i = 0; i < 900; i += 1) {
      var x = rand() * w;
      var y = rand() * h;
      var len = 10 + rand() * 46;
      var a = rand() * Math.PI;
      ctx.strokeStyle = 'rgba(110,104,92,' + (0.05 + rand() * 0.09).toFixed(3) + ')';
      ctx.lineWidth = 0.4 + rand() * 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + (rand() - 0.5) * 8, y + Math.sin(a) * len * 0.5 + (rand() - 0.5) * 8, x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
    // 淡墨暈染
    for (var b = 0; b < 12; b += 1) {
      var bx = rand() * w;
      var by = rand() * h;
      var br = 30 + rand() * 120;
      var g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      g.addColorStop(0, 'rgba(60,62,58,' + (0.04 + rand() * 0.05).toFixed(3) + ')');
      g.addColorStop(0.8, 'rgba(60,62,58,0.02)');
      g.addColorStop(1, 'rgba(60,62,58,0)');
      ctx.fillStyle = g;
      ctx.fillRect(bx - br, by - br, br * 2, br * 2);
    }
  }

  function marker(ctx, w, h, rand) {
    var cols = ['rgba(120,180,220,', 'rgba(250,200,90,', 'rgba(140,200,140,', 'rgba(240,150,140,'];
    for (var i = 0; i < 22; i += 1) {
      var y = rand() * h;
      var x = rand() * w;
      var len = 120 + rand() * 260;
      var col = cols[i % cols.length];
      ctx.strokeStyle = col + '0.06)';
      ctx.lineCap = 'round';
      for (var k = 0; k < 3; k += 1) {
        ctx.lineWidth = 12 + rand() * 6;
        ctx.beginPath();
        ctx.moveTo(x, y + k * 11);
        ctx.lineTo(x + len, y + k * 11 + (rand() - 0.5) * 6);
        ctx.stroke();
      }
    }
    // 方格紙淡藍格線
    ctx.strokeStyle = 'rgba(110,150,190,0.10)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx < w; gx += 24) {
      ctx.beginPath(); ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, h); ctx.stroke();
    }
    for (var gy = 0; gy < h; gy += 24) {
      ctx.beginPath(); ctx.moveTo(0, gy + 0.5); ctx.lineTo(w, gy + 0.5); ctx.stroke();
    }
  }

  function crayon(ctx, w, h, rand) {
    // 深色紙上的蠟筆顆粒：沿筆劃方向散布的亮點
    for (var i = 0; i < 260; i += 1) {
      var x = rand() * w;
      var y = rand() * h;
      var len = 30 + rand() * 120;
      var a = -0.15 + rand() * 0.3;
      var bright = 120 + Math.floor(rand() * 90);
      for (var k = 0; k < len; k += 1.6) {
        if (rand() > 0.55) continue;
        ctx.fillStyle = 'rgba(' + bright + ',' + (bright - 10) + ',' + (bright - 30) + ',' + (0.10 + rand() * 0.22).toFixed(3) + ')';
        ctx.fillRect(x + Math.cos(a) * k, y + Math.sin(a) * k + (rand() - 0.5) * 6, 1.2, 1.2);
      }
    }
  }

  function gouache(ctx, w, h, rand) {
    // 不透明水粉：乾刷筆痕與畫布紋理
    for (var i = 0; i < 160; i += 1) {
      var x = rand() * w;
      var y = rand() * h;
      var len = 40 + rand() * 120;
      var a = -0.4 + rand() * 0.8;
      for (var b = 0; b < 7; b += 1) {
        ctx.strokeStyle = 'rgba(40,36,40,' + (0.03 + rand() * 0.05).toFixed(3) + ')';
        ctx.lineWidth = 0.6 + rand() * 1.1;
        ctx.beginPath();
        var ox = Math.sin(a) * b * 2.4;
        var oy = -Math.cos(a) * b * 2.4;
        ctx.moveTo(x + ox, y + oy);
        ctx.lineTo(x + ox + Math.cos(a) * len * (0.6 + rand() * 0.4), y + oy + Math.sin(a) * len * (0.6 + rand() * 0.4));
        ctx.stroke();
      }
    }
  }

  function colorPencil(ctx, w, h, rand) {
    var cols = ['#7d93b8', '#c48a5c', '#8aa77a', '#b08aa8'];
    for (var p = 0; p < 30; p += 1) {
      hatchPatch(ctx, rand() * w, rand() * h, 24 + rand() * 60, -0.9 + rand() * 0.5, 4, 0.08, cols[p % cols.length], rand);
    }
  }

  var PAINTERS = {
    watercolor: watercolor,
    pencil: pencil,
    ink: ink,
    marker: marker,
    crayon: crayon,
    gouache: gouache,
    colorpencil: colorPencil
  };

  function make(kind, seed) {
    var key = kind + ':' + (seed || 0);
    if (cache[key]) return cache[key];
    var w = window.__lighter ? 300 : 768;
    var h = window.__lighter ? 169 : 432;
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    if (!ctx) return '';
    var rand = rng(9301 + (seed || 0) * 131 + kind.length * 7);
    var dark = kind === 'crayon';
    baseGrain(ctx, w, h, rand, dark ? 1.4 : 1, dark);
    var painter = PAINTERS[kind];
    if (painter) painter(ctx, w, h, rand);
    // 轉成一般透明圖層，疊上去不需要 blend mode，捲動時合成成本較低
    var img = ctx.getImageData(0, 0, w, h);
    var px = img.data;
    for (var i = 0; i < px.length; i += 4) {
      var r = px[i];
      var g = px[i + 1];
      var b = px[i + 2];
      var a;
      if (dark) {
        a = Math.max(r, g, b) / 255;
        if (a > 0.004) {
          px[i] = Math.min(255, r / a);
          px[i + 1] = Math.min(255, g / a);
          px[i + 2] = Math.min(255, b / a);
        }
      } else {
        a = 1 - Math.min(r, g, b) / 255;
        if (a > 0.004) {
          px[i] = Math.max(0, (r - 255 * (1 - a)) / a);
          px[i + 1] = Math.max(0, (g - 255 * (1 - a)) / a);
          px[i + 2] = Math.max(0, (b - 255 * (1 - a)) / a);
        }
      }
      px[i + 3] = Math.round(a * 255);
    }
    ctx.putImageData(img, 0, 0);
    var url = '';
    try {
      url = canvas.toDataURL('image/png');
    } catch (err) {
      url = '';
    }
    cache[key] = url;
    return url;
  }

  // 在指定容器內加一層紋理；blend 預設為 multiply（深色紙改用 screen）
  function overlay(container, kind, seed, opacity) {
    if (!container) return null;
    var url = make(kind, seed);
    if (!url) return null;
    var el = document.createElement('div');
    el.className = 'pg-overlay';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:absolute;inset:0;pointer-events:none;background-size:100% 100%;z-index:3;' +
      'opacity:' + (opacity == null ? 1 : opacity) + ';background-image:url(' + url + ')';
    container.appendChild(el);
    return el;
  }

  window.PaperGrain = { make: make, overlay: overlay };
})();
