(function () {
  "use strict";
  const { Application, Container, MeshPlane, Texture } = window.PIXI;

/**
 * 多層共享世界座標的彈性與液化網格變形引擎
 *
 * - 黏土模式（clay）：細步長差分位移，允許在多個部位連續雕塑定型並支援還原。
 * - Q 彈模式（jelly）：真實物理有限彈性模型。按下時鎖定當下捏住的皮膚區域，
 *   以雙曲正切（tanh）阻力曲線限制最大拉扯距離並搭配泊松收縮效應，
 *   無論怎麼繞圈移動皆不會無限累積或旋轉扭結，放手後以阻尼彈簧回彈。
 */

const WORLD_WIDTH = 576;
const WORLD_HEIGHT = 1024;

/**
 * 緊支撐 C2 平滑衰減核（r = 0 為 1，r >= R 為 0）
 */
function falloffKernel(distSq, radiusSq) {
  if (distSq >= radiusSq) return 0;
  const t = 1 - distSq / radiusSq;
  return t * t * t;
}

/**
 * 外框安全錨定係數：防止將畫布最外緣拉進來露出背景黑邊
 */
function boundaryAnchor(worldX, worldY) {
  const margin = 12;
  const fx = Math.min(worldX / margin, (WORLD_WIDTH - worldX) / margin, 1);
  const fy = Math.min(worldY / margin, (WORLD_HEIGHT - worldY) / margin, 1);
  const f = Math.max(0, Math.min(fx, fy));
  return f * f * (3 - 2 * f);
}

/**
 * 單一網格圖層包裝器
 */
class DeformableLayer {
  constructor(meshPlane, worldRect) {
    this.mesh = meshPlane;
    this.rect = worldRect;
    this.attr = meshPlane.geometry.getAttribute('aPosition');
    this.buffer = this.attr.buffer;
    this.data = this.buffer.data;
    this.vertexCount = this.data.length / 2;

    this.restLocal = new Float32Array(this.data);
    this.worldPos = new Float32Array(this.data.length);
    this.restWorld = new Float32Array(this.data.length);
    this.targetWorld = new Float32Array(this.data.length);
    this.vel = new Float32Array(this.data.length);
    this.anchor = new Float32Array(this.vertexCount);

    // Q 彈模式單次抓取鎖定權重（記錄按下瞬間各頂點與捏點的關聯度）
    this.grabWeights = new Float32Array(this.vertexCount);

    const { x: ox, y: oy, scale } = this.rect;
    for (let i = 0; i < this.vertexCount; i++) {
      const ix = i * 2;
      const wx = ox + this.restLocal[ix] * scale;
      const wy = oy + this.restLocal[ix + 1] * scale;
      this.restWorld[ix] = wx;
      this.restWorld[ix + 1] = wy;
      this.worldPos[ix] = wx;
      this.worldPos[ix + 1] = wy;
      this.targetWorld[ix] = wx;
      this.targetWorld[ix + 1] = wy;
      this.anchor[i] = boundaryAnchor(wx, wy);
    }

    this.dirty = false;
  }

  commitToGPU() {
    if (!this.dirty) return;
    const { x: ox, y: oy, scale } = this.rect;
    const invScale = 1 / scale;
    const data = this.data;
    const wp = this.worldPos;
    for (let i = 0; i < data.length; i += 2) {
      data[i] = (wp[i] - ox) * invScale;
      data[i + 1] = (wp[i + 1] - oy) * invScale;
    }
    this.buffer.update();
    this.dirty = false;
  }

  captureSnapshot() {
    return new Float32Array(this.targetWorld);
  }

  restoreSnapshot(snapshot, animate = false) {
    this.targetWorld.set(snapshot);
    if (!animate) {
      this.worldPos.set(snapshot);
      this.vel.fill(0);
      this.dirty = true;
    }
  }
}

class WarpMeshEngine {
  constructor() {
    this.layers = [];
    this.mode = 'clay'; // 'clay' | 'jelly'
    this.undoStack = [];
    this.maxUndo = 24;

    this.isDragging = false;
    this.lastWorldX = 0;
    this.lastWorldY = 0;
    this.hasMovedDuringDrag = false;
    this.isSpringAnimating = false;
    this.onHistoryChange = null;

    // Q 彈模式單次捏取狀態（鎖定原點與最大拉伸極限）
    this.jellyGrab = null;

    this.maxDisplacement = 0;
  }

  addLayer(meshPlane, worldRect) {
    const layer = new DeformableLayer(meshPlane, worldRect);
    this.layers.push(layer);
    return layer;
  }

  setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.jellyGrab = null;
    if (mode === 'jelly') {
      this.undoStack.length = 0;
      this.triggerElasticReturn();
      this._emitHistory();
    }
  }

  /**
   * 開始一次捏臉拉扯
   */
  beginDrag(worldX, worldY, worldRadius = 30) {
    this.isDragging = true;
    this.lastWorldX = worldX;
    this.lastWorldY = worldY;
    this.hasMovedDuringDrag = false;

    if (this.mode === 'clay') {
      this._pendingSnapshot = this.layers.map((l) => l.captureSnapshot());
      this.jellyGrab = null;
      return;
    }

    // Q 彈模式：按下瞬間鎖定該捏點的原始網格權重與物理拉扯上限
    const grabRadius = worldRadius * 1.15;
    const grabRadiusSq = grabRadius * grabRadius;
    // 最大真實彈性拉伸極限（約為筆刷半徑的 1.05 倍，隨拉力增加阻力平滑遞增）
    const maxStretch = worldRadius * 1.05;

    this.jellyGrab = {
      grabX: worldX,
      grabY: worldY,
      maxStretch,
      effWorldX: worldX,
      effWorldY: worldY,
      tension: 0,
    };

    for (let li = 0; li < this.layers.length; li++) {
      const layer = this.layers[li];
      const rw = layer.restWorld;
      const gw = layer.grabWeights;
      const anchor = layer.anchor;
      const n = layer.vertexCount;
      for (let i = 0; i < n; i++) {
        const ix = i * 2;
        const rx = rw[ix] - worldX;
        const ry = rw[ix + 1] - worldY;
        const dSq = rx * rx + ry * ry;
        gw[i] = dSq < grabRadiusSq ? falloffKernel(dSq, grabRadiusSq) * anchor[i] : 0;
      }
    }
  }

  /**
   * 持續拖曳拉扯
   * 回傳有效抓取點（Q 彈模式會套用彈性張力上限，供手指游標呈現真實拉扯阻力）
   */
  dragTo(worldX, worldY, worldRadius) {
    if (!this.isDragging) return { worldX, worldY, tension: 0 };

    if (this.mode === 'jelly' && this.jellyGrab) {
      return this._dragJelly(worldX, worldY);
    }

    this._dragClay(worldX, worldY, worldRadius);
    return { worldX, worldY, tension: 0 };
  }

  /**
   * Q 彈模式：基於原始靜止座標與雙曲正切飽和曲線的有限彈性拉扯
   * 無論如何繞圈或拉遠，永遠不會累積旋轉或突破彈性極限。
   */
  _dragJelly(worldX, worldY) {
    const g = this.jellyGrab;
    const rawDx = worldX - g.grabX;
    const rawDy = worldY - g.grabY;
    const rawLen = Math.hypot(rawDx, rawDy);

    if (rawLen > 0.1) {
      this.hasMovedDuringDrag = true;
    }

    // 雙曲正切阻力曲線：近距離跟手，越接近極限阻力越高，永不超過 maxStretch
    const maxStretch = g.maxStretch;
    const effLen = rawLen > 1e-4 ? maxStretch * Math.tanh(rawLen / maxStretch) : 0;
    const scale = rawLen > 1e-4 ? effLen / rawLen : 0;
    const effDx = rawDx * scale;
    const effDy = rawDy * scale;
    const stretchRatio = effLen / maxStretch;

    // 單位拉扯向量與垂直方向（用於真實皮膚的泊松收縮）
    const ux = rawLen > 1e-4 ? rawDx / rawLen : 0;
    const uy = rawLen > 1e-4 ? rawDy / rawLen : 0;
    const nx = -uy;
    const ny = ux;

    for (let li = 0; li < this.layers.length; li++) {
      const layer = this.layers[li];
      const rw = layer.restWorld;
      const tw = layer.targetWorld;
      const gw = layer.grabWeights;
      const n = layer.vertexCount;

      for (let i = 0; i < n; i++) {
        const w = gw[i];
        const ix = i * 2;
        if (w <= 0.0001) {
          tw[ix] = rw[ix];
          tw[ix + 1] = rw[ix + 1];
          continue;
        }
        const rx = rw[ix] - g.grabX;
        const ry = rw[ix + 1] - g.grabY;
        const perp = rx * nx + ry * ny;
        // 拉長時垂直方向微幅內縮，模擬真實彈性組織體積守恆
        const squeeze = -0.14 * stretchRatio * perp * w;

        tw[ix] = rw[ix] + effDx * w + nx * squeeze;
        tw[ix + 1] = rw[ix + 1] + effDy * w + ny * squeeze;
      }
    }

    g.effWorldX = g.grabX + effDx;
    g.effWorldY = g.grabY + effDy;
    g.tension = stretchRatio;
    this.isSpringAnimating = true;
    this.lastWorldX = worldX;
    this.lastWorldY = worldY;

    return {
      worldX: g.effWorldX,
      worldY: g.effWorldY,
      tension: stretchRatio,
    };
  }

  /**
   * 黏土模式：細步長差分位移，允許在多處疊加雕塑誇張表情
   */
  _dragClay(worldX, worldY, worldRadius) {
    const totalDx = worldX - this.lastWorldX;
    const totalDy = worldY - this.lastWorldY;
    const dist = Math.hypot(totalDx, totalDy);
    if (dist < 0.05) return;

    this.hasMovedDuringDrag = true;

    const maxStep = Math.max(1.5, worldRadius * 0.12);
    const steps = Math.min(28, Math.max(1, Math.ceil(dist / maxStep)));
    const stepDx = totalDx / steps;
    const stepDy = totalDy / steps;
    const radiusSq = worldRadius * worldRadius;
    const strength = 0.94;

    let px = this.lastWorldX;
    let py = this.lastWorldY;

    for (let s = 0; s < steps; s++) {
      for (let li = 0; li < this.layers.length; li++) {
        const layer = this.layers[li];
        const wp = layer.worldPos;
        const tw = layer.targetWorld;
        const vel = layer.vel;
        const anchor = layer.anchor;
        const n = layer.vertexCount;

        for (let i = 0; i < n; i++) {
          const ix = i * 2;
          const vx = wp[ix];
          const vy = wp[ix + 1];
          const rx = vx - px;
          const ry = vy - py;
          const dSq = rx * rx + ry * ry;
          if (dSq >= radiusSq) continue;

          const w = falloffKernel(dSq, radiusSq) * strength * anchor[i];
          if (w <= 0.0001) continue;

          const moveX = stepDx * w;
          const moveY = stepDy * w;
          const nx = vx + moveX;
          const ny = vy + moveY;

          wp[ix] = nx;
          wp[ix + 1] = ny;
          tw[ix] = nx;
          tw[ix + 1] = ny;
          vel[ix] = moveX * 0.35;
          vel[ix + 1] = moveY * 0.35;
          layer.dirty = true;
        }
      }
      px += stepDx;
      py += stepDy;
    }

    this.lastWorldX = worldX;
    this.lastWorldY = worldY;
    this.isSpringAnimating = true;
    this._updateMaxDisplacement();
  }

  /**
   * 結束一次捏臉拉扯
   */
  endDrag() {
    if (!this.isDragging) return;
    this.isDragging = false;

    if (this.mode === 'clay' && this.hasMovedDuringDrag && this._pendingSnapshot) {
      this.undoStack.push(this._pendingSnapshot);
      if (this.undoStack.length > this.maxUndo) {
        this.undoStack.shift();
      }
      this._emitHistory();
    }
    this._pendingSnapshot = null;

    if (this.mode === 'jelly') {
      this.jellyGrab = null;
      this.triggerElasticReturn();
    } else if (this.hasMovedDuringDrag) {
      this.isSpringAnimating = true;
    }
  }

  triggerElasticReturn() {
    for (let li = 0; li < this.layers.length; li++) {
      const layer = this.layers[li];
      layer.targetWorld.set(layer.restWorld);
    }
    this.isSpringAnimating = true;
  }

  undo() {
    if (this.undoStack.length === 0) return false;
    const prev = this.undoStack.pop();
    for (let li = 0; li < this.layers.length; li++) {
      this.layers[li].restoreSnapshot(prev[li], true);
    }
    this.isSpringAnimating = true;
    this._emitHistory();
    return true;
  }

  reset(animate = true) {
    this.undoStack.length = 0;
    this.jellyGrab = null;
    for (let li = 0; li < this.layers.length; li++) {
      const layer = this.layers[li];
      layer.targetWorld.set(layer.restWorld);
      if (!animate) {
        layer.worldPos.set(layer.restWorld);
        layer.vel.fill(0);
        layer.dirty = true;
      }
    }
    this.isSpringAnimating = animate;
    if (!animate) {
      this.commitAll();
      this.maxDisplacement = 0;
    }
    this._emitHistory();
  }

  get canUndo() {
    return this.undoStack.length > 0;
  }

  get isDeformed() {
    return this.maxDisplacement > 0.35 || this.undoStack.length > 0;
  }

  /**
   * 每幀物理步進
   */
  tick(dtSeconds) {
    const dt = Math.min(0.033, Math.max(0.004, dtSeconds));

    const runJellyFollow = this.isDragging && this.mode === 'jelly' && this.jellyGrab;
    const runFreeSpring = this.isSpringAnimating && !this.isDragging;

    if (runJellyFollow || runFreeSpring) {
      // Q 彈拖曳中：高剛性、適度阻尼緊密跟手並保留微幅慣性抖動
      // Q 彈放手後：中等阻尼讓臉頰產生真實彈性回彈震盪
      // 黏土還原／復原：俐落收斂不拖泥帶水
      let stiffness = 210;
      let damping = 22.0;
      if (runJellyFollow) {
        stiffness = 540;
        damping = 30.0;
      } else if (this.mode === 'jelly') {
        stiffness = 260;
        damping = 9.8;
      }

      let maxTargetErr = 0;
      let maxSpeed = 0;

      for (let li = 0; li < this.layers.length; li++) {
        const layer = this.layers[li];
        const wp = layer.worldPos;
        const tw = layer.targetWorld;
        const vel = layer.vel;
        const len = wp.length;

        for (let i = 0; i < len; i++) {
          const disp = wp[i] - tw[i];
          const v = vel[i];
          const absDisp = Math.abs(disp);
          const absV = Math.abs(v);
          if (absDisp < 0.02 && absV < 0.08) {
            if (disp !== 0) {
              wp[i] = tw[i];
              vel[i] = 0;
              layer.dirty = true;
            }
            continue;
          }

          const acc = -stiffness * disp - damping * v;
          const nv = v + acc * dt;
          const np = wp[i] + nv * dt;
          vel[i] = nv;
          wp[i] = np;
          layer.dirty = true;

          const errAfter = Math.abs(np - tw[i]);
          const spdAfter = Math.abs(nv);
          if (errAfter > maxTargetErr) maxTargetErr = errAfter;
          if (spdAfter > maxSpeed) maxSpeed = spdAfter;
        }
      }

      this._updateMaxDisplacement();

      if (runFreeSpring && maxTargetErr < 0.06 && maxSpeed < 0.3) {
        for (let li = 0; li < this.layers.length; li++) {
          const layer = this.layers[li];
          layer.worldPos.set(layer.targetWorld);
          layer.vel.fill(0);
          layer.dirty = true;
        }
        this.isSpringAnimating = false;
        this._updateMaxDisplacement();
        this._emitHistory();
      }
    }

    this.commitAll();
  }

  commitAll() {
    for (let li = 0; li < this.layers.length; li++) {
      this.layers[li].commitToGPU();
    }
  }

  _updateMaxDisplacement() {
    let maxD = 0;
    const primary = this.layers[this.layers.length - 1];
    if (primary) {
      const wp = primary.worldPos;
      const rw = primary.restWorld;
      for (let i = 0; i < wp.length; i += 2) {
        const d = Math.hypot(wp[i] - rw[i], wp[i + 1] - rw[i + 1]);
        if (d > maxD) maxD = d;
      }
    }
    this.maxDisplacement = maxD;
  }

  _emitHistory() {
    if (typeof this.onHistoryChange === 'function') {
      this.onHistoryChange({
        canUndo: this.canUndo,
        isDeformed: this.isDeformed,
      });
    }
  }
}


/**
 * 三景別多倍率對齊與平滑融合模組
 *
 * 透過預先計算的特徵點匹配參數，將「遠景（zoom-out）」、「中景（zoom-mid）」
 * 與「臉部大特寫（zoom-in）」對齊於同一世界座標系（576 x 1024），
 * 並以柔和邊緣羽化與亮度微調消除跨層接縫。
 */


/**
 * 經次像素範本比對取得的精準對位參數（以 zoom-out.webp 576x1024 為基準）
 */
const LAYER_SPECS = {
  out: {
    url: 'https://537sonic.cc/share/terracotta-face-pinch-lab-20261127/play/assets/zoom-out.webp',
    x: 0,
    y: 0,
    scale: 1.0,
    verticesX: 40,
    verticesY: 70,
  },
  mid: {
    url: 'https://537sonic.cc/share/terracotta-face-pinch-lab-20261127/play/assets/zoom-mid.webp',
    x: 144.57,
    y: 258.19,
    scale: 0.49899,
    verticesX: 48,
    verticesY: 84,
    featherRatio: 0.1,
    colorGain: [1.032, 1.048, 1.048],
  },
  in: {
    url: 'https://537sonic.cc/share/terracotta-face-pinch-lab-20261127/play/assets/zoom-in.webp',
    x: 235.16,
    y: 421.09,
    scale: 0.2006,
    verticesX: 74,
    verticesY: 130,
    featherRatio: 0.15,
    colorGain: [1.076, 1.076, 1.076],
  },
};

/**
 * 光學縮放焦點（確保 t=0 精準框住 zoom-out，t=1 精準框住 zoom-in）
 */
const MAX_CAM_SCALE = 1 / LAYER_SPECS.in.scale; // ~4.98504
const FOCUS_X = LAYER_SPECS.in.x / (WORLD_WIDTH - WORLD_WIDTH * LAYER_SPECS.in.scale);
const FOCUS_Y = LAYER_SPECS.in.y / (WORLD_HEIGHT - WORLD_HEIGHT * LAYER_SPECS.in.scale);

/**
 * 計算指定縮放進度 t（0 = 遠景全身，1 = 臉部大特寫）的世界鏡頭框
 */
function computeCameraView(zoomT) {
  const t = Math.max(0, Math.min(1, zoomT));
  const camScale = Math.pow(MAX_CAM_SCALE, t);
  const viewW = WORLD_WIDTH / camScale;
  const viewH = WORLD_HEIGHT / camScale;
  const viewX = (WORLD_WIDTH - viewW) * FOCUS_X;
  const viewY = (WORLD_HEIGHT - viewH) * FOCUS_Y;
  return { camScale, viewX, viewY, viewW, viewH };
}

/**
 * 載入 HTMLImageElement
 */
function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error(`圖片載入失敗: ${url}`));
    img.src = url;
  });
}

/**
 * 將圖片繪製至離屏 Canvas，選擇性進行色彩微調與四邊餘弦羽化遮罩，
 * 使高解析內層圖在縮遠檢視時與外層自然融為一體。
 */
function buildProcessedCanvas(img, { featherRatio = 0, colorGain = null } = {}) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);

  if (!colorGain && featherRatio <= 0) {
    return canvas;
  }

  const imageData = ctx.getImageData(0, 0, w, h);
  const px = imageData.data;
  const gr = colorGain ? colorGain[0] : 1;
  const gg = colorGain ? colorGain[1] : 1;
  const gb = colorGain ? colorGain[2] : 1;
  const fxMax = w * featherRatio;
  const fyMax = h * featherRatio;

  for (let y = 0; y < h; y++) {
    let ay = 1;
    if (fyMax > 0) {
      const dy = Math.min(y, h - 1 - y);
      if (dy < fyMax) {
        const u = dy / fyMax;
        ay = 0.5 - 0.5 * Math.cos(Math.PI * u);
      }
    }

    const rowOffset = y * w * 4;
    for (let x = 0; x < w; x++) {
      let ax = 1;
      if (fxMax > 0) {
        const dx = Math.min(x, w - 1 - x);
        if (dx < fxMax) {
          const u = dx / fxMax;
          ax = 0.5 - 0.5 * Math.cos(Math.PI * u);
        }
      }

      const idx = rowOffset + x * 4;
      if (colorGain) {
        px[idx] = Math.min(255, Math.round(px[idx] * gr));
        px[idx + 1] = Math.min(255, Math.round(px[idx + 1] * gg));
        px[idx + 2] = Math.min(255, Math.round(px[idx + 2] * gb));
      }
      if (featherRatio > 0) {
        const a = ax * ay;
        px[idx + 3] = Math.round(px[idx + 3] * a);
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

/**
 * 依據目前縮放進度更新各層透明度：
 * - 遠景至中景階段：使用羽化調色後的內層，避免出現矩形接縫與亮度落差
 * - 接近大特寫階段（t > 0.72）：平滑淡入 100% 原始無裁切的大特寫圖層
 */
function updateLayerBlend(planes, zoomT) {
  const { inSharp, inFeathered, mid } = planes;
  const sharpAlpha = Math.max(0, Math.min(1, (zoomT - 0.72) / 0.24));
  inSharp.alpha = sharpAlpha;
  inFeathered.alpha = 1 - sharpAlpha * 0.92;
  mid.alpha = 1;
}





// 筆刷大小（佔目前畫面可見寬度的比例）
const BRUSH_RATIOS = {
  sm: 0.145,
  md: 0.24,
  lg: 0.37,
};

async function init() {
  const stageFrame = document.getElementById('stage-frame');
  const canvasMount = document.getElementById('canvas-mount');
  const loadingOverlay = document.getElementById('loading-overlay');
  const pinchHand = document.getElementById('pinch-hand');
  const handImgOpen = document.getElementById('hand-img-open');
  const handImgPinch = document.getElementById('hand-img-pinch');
  const brushRing = document.getElementById('brush-ring');

  // 若為離線版本，將手部雙態圖片切換為內嵌 Data URI
  if (window.__TERRACOTTA_ASSETS__) {
    if (window.__TERRACOTTA_ASSETS__.handOpen && handImgOpen) {
      handImgOpen.src = window.__TERRACOTTA_ASSETS__.handOpen;
    }
    if (window.__TERRACOTTA_ASSETS__.handPinch && handImgPinch) {
      handImgPinch.src = window.__TERRACOTTA_ASSETS__.handPinch;
    }
  }

  const zoomSlider = document.getElementById('zoom-slider');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnUndo = document.getElementById('btn-undo');
  const btnReset = document.getElementById('btn-reset');
  const btnExport = document.getElementById('btn-export');
  const sizeButtons = document.querySelectorAll('[data-size]');
  const modeButtons = document.querySelectorAll('[data-mode]');

  // 初始化 PixiJS v8 應用程式（內部固定 576x1024，由 CSS 滿版等比呈現）
  const app = new Application();
  await app.init({
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    resolution: window.__lighter?.6:Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: false,
    antialias: !window.__lighter,
    backgroundColor: 0xd5cfc5,
    preserveDrawingBuffer: true,
  });

  canvasMount.appendChild(app.canvas);

  // 載入三張附圖並建立無縫多倍率紋理
  const [imgOut, imgMid, imgIn] = await Promise.all([
    loadImage(LAYER_SPECS.out.url),
    loadImage(LAYER_SPECS.mid.url),
    loadImage(LAYER_SPECS.in.url),
  ]);

  const texOut = Texture.from(buildProcessedCanvas(imgOut));
  const texMid = Texture.from(
    buildProcessedCanvas(imgMid, {
      featherRatio: LAYER_SPECS.mid.featherRatio,
      colorGain: LAYER_SPECS.mid.colorGain,
    }),
  );
  const texInFeathered = Texture.from(
    buildProcessedCanvas(imgIn, {
      featherRatio: LAYER_SPECS.in.featherRatio,
      colorGain: LAYER_SPECS.in.colorGain,
    }),
  );
  const texInSharp = Texture.from(buildProcessedCanvas(imgIn));

  const worldContainer = new Container();
  app.stage.addChild(worldContainer);

  // 建立三層對齊的世界座標 MeshPlane
  const planeOut = new MeshPlane({
    texture: texOut,
    verticesX: LAYER_SPECS.out.verticesX,
    verticesY: LAYER_SPECS.out.verticesY,
  });
  planeOut.position.set(LAYER_SPECS.out.x, LAYER_SPECS.out.y);
  planeOut.scale.set(LAYER_SPECS.out.scale);

  const planeMid = new MeshPlane({
    texture: texMid,
    verticesX: LAYER_SPECS.mid.verticesX,
    verticesY: LAYER_SPECS.mid.verticesY,
  });
  planeMid.position.set(LAYER_SPECS.mid.x, LAYER_SPECS.mid.y);
  planeMid.scale.set(LAYER_SPECS.mid.scale);

  const planeInFeathered = new MeshPlane({
    texture: texInFeathered,
    verticesX: LAYER_SPECS.in.verticesX,
    verticesY: LAYER_SPECS.in.verticesY,
  });
  planeInFeathered.position.set(LAYER_SPECS.in.x, LAYER_SPECS.in.y);
  planeInFeathered.scale.set(LAYER_SPECS.in.scale);

  // 原始清晰特寫層共用羽化層的幾何頂點緩衝，確保零額外運算且完全同步變形
  const planeInSharp = new MeshPlane({
    texture: texInSharp,
    verticesX: LAYER_SPECS.in.verticesX,
    verticesY: LAYER_SPECS.in.verticesY,
  });
  planeInSharp.geometry = planeInFeathered.geometry;
  planeInSharp.position.set(LAYER_SPECS.in.x, LAYER_SPECS.in.y);
  planeInSharp.scale.set(LAYER_SPECS.in.scale);

  worldContainer.addChild(planeOut, planeMid, planeInFeathered, planeInSharp);

  const planes = {
    out: planeOut,
    mid: planeMid,
    inFeathered: planeInFeathered,
    inSharp: planeInSharp,
  };

  // 初始化共享世界座標變形引擎
  const warpEngine = new WarpMeshEngine();
  warpEngine.addLayer(planeOut, LAYER_SPECS.out);
  warpEngine.addLayer(planeMid, LAYER_SPECS.mid);
  warpEngine.addLayer(planeInFeathered, LAYER_SPECS.in);

  // 狀態變數（預設開啟於最 Zoom in 臉部大特寫，立即可捏臉）
  let currentZoom = 1.0;
  let targetZoom = 1.0;
  let brushKey = 'md';
  let handTilt = 0;
  let targetHandTilt = 0;
  let lastPointerClientX = -200;
  let lastPointerClientY = -200;
  let isPointerInside = false;

  // 多指觸控縮放追蹤
  const activePointers = new Map();
  let pinchZoomStartDist = 0;
  let pinchZoomStartVal = 1;
  let isTwoFingerZoom = false;

  function applyCamera(zoomT) {
    const { camScale, viewX, viewY } = computeCameraView(zoomT);
    worldContainer.scale.set(camScale);
    worldContainer.position.set(-viewX * camScale, -viewY * camScale);
    updateLayerBlend(planes, zoomT);

    // 同步控制列狀態
    zoomSlider.value = String(Math.round(zoomT * 1000));
    btnZoomOut.classList.toggle('is-active', zoomT < 0.15);
    btnZoomIn.classList.toggle('is-active', zoomT > 0.85);
  }

  function clientToWorld(clientX, clientY) {
    const rect = stageFrame.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    const { viewX, viewY, viewW, viewH } = computeCameraView(currentZoom);
    return {
      worldX: viewX + nx * viewW,
      worldY: viewY + ny * viewH,
      localX: clientX - rect.left,
      localY: clientY - rect.top,
      stageWidth: rect.width,
      viewW,
    };
  }

  function worldToClient(worldX, worldY) {
    const rect = stageFrame.getBoundingClientRect();
    const { viewX, viewY, viewW, viewH } = computeCameraView(currentZoom);
    const localX = ((worldX - viewX) / viewW) * rect.width;
    const localY = ((worldY - viewY) / viewH) * rect.height;
    return {
      clientX: rect.left + localX,
      clientY: rect.top + localY,
      localX,
      localY,
    };
  }

  function updateHandVisual(clientX, clientY, isTouch = false) {
    // 熱點對齊擬真手指圖片的指尖捏合接觸點（214px 圖寬的 x=48, y=94）
    const offsetX = isTouch ? 18 : 0;
    const offsetY = isTouch ? 14 : 0;
    const tx = clientX - 48 + offsetX;
    const ty = clientY - 94 + offsetY;
    pinchHand.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${handTilt.toFixed(1)}deg)`;
  }

  function updateBrushRing(localX, localY, stageWidth) {
    const diameter = stageWidth * BRUSH_RATIOS[brushKey] * 2;
    brushRing.style.width = `${diameter.toFixed(1)}px`;
    brushRing.style.height = `${diameter.toFixed(1)}px`;
    brushRing.style.transform = `translate3d(${(localX - diameter / 2).toFixed(1)}px, ${(localY - diameter / 2).toFixed(1)}px, 0)`;
  }

  function syncActionButtons({ canUndo, isDeformed }) {
    btnUndo.disabled = !canUndo;
    btnReset.disabled = !isDeformed;
  }
  warpEngine.onHistoryChange = syncActionButtons;

  // 指標與觸控互動事件
  stageFrame.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch') return;
    isPointerInside = true;
    lastPointerClientX = e.clientX;
    lastPointerClientY = e.clientY;
    const { localX, localY, stageWidth } = clientToWorld(e.clientX, e.clientY);
    pinchHand.classList.add('is-visible');
    brushRing.classList.add('is-visible');
    updateHandVisual(e.clientX, e.clientY, false);
    updateBrushRing(localX, localY, stageWidth);
  });

  stageFrame.addEventListener('pointerleave', (e) => {
    if (warpEngine.isDragging) return;
    isPointerInside = false;
    pinchHand.classList.remove('is-visible', 'is-pinching');
    brushRing.classList.remove('is-visible', 'is-pinching');
    targetHandTilt = 0;
  });

  stageFrame.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    stageFrame.setPointerCapture(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // 雙指觸控進入鏡頭縮放模式
    if (activePointers.size === 2) {
      if (warpEngine.isDragging) {
        warpEngine.endDrag();
        pinchHand.classList.remove('is-pinching');
        brushRing.classList.remove('is-pinching');
      }
      const pts = Array.from(activePointers.values());
      pinchZoomStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchZoomStartVal = targetZoom;
      isTwoFingerZoom = true;
      return;
    }

    if (activePointers.size > 2) return;

    const isTouch = e.pointerType === 'touch';
    isPointerInside = true;
    lastPointerClientX = e.clientX;
    lastPointerClientY = e.clientY;
    const { worldX, worldY, localX, localY, stageWidth, viewW } = clientToWorld(e.clientX, e.clientY);
    const worldRadius = viewW * BRUSH_RATIOS[brushKey];

    warpEngine.beginDrag(worldX, worldY, worldRadius);
    pinchHand.classList.add('is-visible', 'is-pinching');
    brushRing.classList.add('is-visible', 'is-pinching');
    updateHandVisual(e.clientX, e.clientY, isTouch);
    updateBrushRing(localX, localY, stageWidth);
  });

  stageFrame.addEventListener('pointermove', (e) => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // 雙指縮放鏡頭
    if (isTwoFingerZoom && activePointers.size >= 2) {
      const pts = Array.from(activePointers.values());
      const curDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (pinchZoomStartDist > 10) {
        const delta = (curDist - pinchZoomStartDist) / 260;
        targetZoom = Math.max(0, Math.min(1, pinchZoomStartVal + delta));
      }
      return;
    }

    const isTouch = e.pointerType === 'touch';
    const dx = e.clientX - lastPointerClientX;
    lastPointerClientX = e.clientX;
    lastPointerClientY = e.clientY;

    const { worldX, worldY, localX, localY, stageWidth, viewW } = clientToWorld(e.clientX, e.clientY);

    let handClientX = e.clientX;
    let handClientY = e.clientY;
    let ringLocalX = localX;
    let ringLocalY = localY;

    if (warpEngine.isDragging) {
      // 拖曳時依水平速度自然微傾手腕
      targetHandTilt = Math.max(-18, Math.min(18, dx * 0.75));
      const worldRadius = viewW * BRUSH_RATIOS[brushKey];
      const dragRes = warpEngine.dragTo(worldX, worldY, worldRadius);
      btnReset.disabled = false;

      // Q 彈模式套用物理張力限幅：指尖始終緊貼於受拉扯的實際皮膚點，避免拉遠時脫手懸空
      if (warpEngine.mode === 'jelly' && dragRes) {
        const clamped = worldToClient(dragRes.worldX, dragRes.worldY);
        handClientX = clamped.clientX;
        handClientY = clamped.clientY;
        ringLocalX = clamped.localX;
        ringLocalY = clamped.localY;
      }
    } else if (isPointerInside) {
      targetHandTilt = 0;
    }

    if (isPointerInside || warpEngine.isDragging) {
      updateHandVisual(handClientX, handClientY, isTouch);
      updateBrushRing(ringLocalX, ringLocalY, stageWidth);
    }
  });

  function finishPointer(e) {
    activePointers.delete(e.pointerId);
    if (stageFrame.hasPointerCapture(e.pointerId)) {
      stageFrame.releasePointerCapture(e.pointerId);
    }

    if (isTwoFingerZoom) {
      if (activePointers.size < 2) {
        isTwoFingerZoom = false;
      }
      return;
    }

    if (warpEngine.isDragging) {
      warpEngine.endDrag();
    }

    pinchHand.classList.remove('is-pinching');
    brushRing.classList.remove('is-pinching');
    targetHandTilt = 0;

    if (e.pointerType === 'touch') {
      isPointerInside = false;
      pinchHand.classList.remove('is-visible');
      brushRing.classList.remove('is-visible');
    } else if (isPointerInside) {
      // 放開後手指回到實際游標位置
      const { localX, localY, stageWidth } = clientToWorld(e.clientX, e.clientY);
      updateHandVisual(e.clientX, e.clientY, false);
      updateBrushRing(localX, localY, stageWidth);
    }
  }

  stageFrame.addEventListener('pointerup', finishPointer);
  stageFrame.addEventListener('pointercancel', finishPointer);

  // 滑鼠滾輪控制遠近縮放
  stageFrame.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const step = -e.deltaY * 0.0009;
      targetZoom = Math.max(0, Math.min(1, targetZoom + step));
    },
    { passive: false },
  );

  // 底部控制列事件
  zoomSlider.addEventListener('input', () => {
    targetZoom = Number(zoomSlider.value) / 1000;
  });

  btnZoomOut.addEventListener('click', () => {
    targetZoom = 0;
  });

  btnZoomIn.addEventListener('click', () => {
    targetZoom = 1;
  });

  sizeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      brushKey = btn.dataset.size;
      sizeButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mode;
      warpEngine.setMode(mode);
      modeButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  btnUndo.addEventListener('click', () => {
    warpEngine.undo();
  });

  btnReset.addEventListener('click', () => {
    warpEngine.reset(true);
  });

  btnExport.addEventListener('click', () => {
    app.renderer.render(app.stage);
    const dataUrl = app.canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `terracotta-face-${Date.now()}.png`;
    a.click();
  });

  // 鍵盤快捷鍵（Ctrl+Z 還原、R 復原、空白鍵切換遠景／特寫）
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      warpEngine.undo();
    } else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
      warpEngine.reset(true);
    } else if (e.code === 'Space') {
      e.preventDefault();
      targetZoom = targetZoom > 0.5 ? 0 : 1;
    }
  });

  // 初始畫面套用並關閉載入遮罩
  applyCamera(currentZoom);
  loadingOverlay.classList.add('is-hidden');

  // 主渲染迴圈
  app.ticker.add((ticker) => {
    const dt = ticker.deltaMS / 1000;

    // 平滑鏡頭緩動
    const zoomDiff = targetZoom - currentZoom;
    if (Math.abs(zoomDiff) > 0.0005) {
      currentZoom += zoomDiff * Math.min(1, dt * 11);
      applyCamera(currentZoom);
    } else if (currentZoom !== targetZoom) {
      currentZoom = targetZoom;
      applyCamera(currentZoom);
    }

    // 手腕旋轉角度平滑跟隨
    const tiltDiff = targetHandTilt - handTilt;
    if (Math.abs(tiltDiff) > 0.05) {
      handTilt += tiltDiff * Math.min(1, dt * 14);
      if (isPointerInside || warpEngine.isDragging) {
        updateHandVisual(lastPointerClientX, lastPointerClientY, false);
      }
    }

    // 更新變形網格物理與 GPU 緩衝
    warpEngine.tick(dt);
  });

  // 暴露輕量除錯檢驗介面供自動化驗證使用
  let demoHand=true, start=null, step=0;
  function dropDemoHand(){
    if(warpEngine.isDragging)warpEngine.endDrag();
    pinchHand.classList.remove('is-visible','is-pinching');brushRing.classList.remove('is-visible','is-pinching');
    start=null;
  }
  const gestures=[[.32,.48,-.11,-.04],[.69,.51,.12,.03],[.45,.57,.01,.09],[.58,.42,.07,-.05],[.37,.46,-.04,.06]];
  function pinch(t){
    requestAnimationFrame(pinch);
    if(!demoHand)return;
    const [x,y,dx,dy]=gestures[step%gestures.length],rect=stageFrame.getBoundingClientRect();
    if(start===null)start=t;
    const phase=(t-start)/2580;
    if(phase>1){dropDemoHand();step++;if(step%gestures.length===0)btnReset.click();return}
    if(phase>.8){dropDemoHand();start=t-phase*2580;return}
    const pull=Math.sin(phase*Math.PI*.94);
    const cx=rect.left+rect.width*(x+dx*pull),cy=rect.top+rect.height*(y+dy*pull);
    const {worldX,worldY,localX,localY,stageWidth,viewW}=clientToWorld(cx,cy);
    const radius=viewW*BRUSH_RATIOS[brushKey];
    if(!warpEngine.isDragging)warpEngine.beginDrag(worldX,worldY,radius);
    else warpEngine.dragTo(worldX,worldY,radius);
    pinchHand.classList.add('is-visible','is-pinching');
    updateHandVisual(cx,cy);
    updateBrushRing(localX,localY,stageWidth);
  }
  window.arcadeTake=()=>{demoHand=false;dropDemoHand();return true};
  window.arcadeReturn=()=>{dropDemoHand();demoHand=true;return true};
  window.arcadeStats=()=>({demoHand,step,zoom:currentZoom,displacement:warpEngine.maxDisplacement});
  requestAnimationFrame(pinch);
  requestAnimationFrame(()=>requestAnimationFrame(()=>window.arcadeReady()));
  window.__terracottaApp = {
    setZoom(val) {
      targetZoom = Math.max(0, Math.min(1, val));
      currentZoom = targetZoom;
      applyCamera(currentZoom);
    },
    getZoom: () => currentZoom,
    getMaxDisplacement: () => warpEngine.maxDisplacement,
    getMode: () => warpEngine.mode,
  };
}

init().catch((err) => {
  console.error('初始化失敗:', err);
});

})();
