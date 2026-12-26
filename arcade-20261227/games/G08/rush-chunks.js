// 外圍區塊的載入與釋放（規劃文件第 4.2 節第 6 到 8 點）。
// 只保留角色周圍幾圈的區塊；離開範圍的區塊釋放幾何與貼圖。每個區塊只有兩次繪製：地面（一張點陣貼圖）與建物（頂點色，全部合併）。
import { CHUNK, GRID, TEX, FACADE, STALLS } from 'https://537sonic.cc/works/campus-rush/rush-world.js';

// 牆面貼圖的圖集：寬 32 像素，每一列 32 像素是一種牆面，顏色會再乘上建物的牆色。
// 一格的寬度對應 1 個場景單位，高度對應一層樓。
function drawFacadeAtlas(canvas = document.createElement('canvas')) {
  canvas.width = 32;
  canvas.height = 32 * FACADE.rows;
  const g = canvas.getContext('2d');
  const row = (index, draw) => { g.save(); g.translate(0, index * 32); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 32, 32); draw(); g.restore(); };
  const rect = (hex, x, y, w, h) => { g.fillStyle = hex; g.fillRect(x, y, w, h); };
  const speckle = (hex, count, seed) => { let s = seed; g.fillStyle = hex; for (let k = 0; k < count; k += 1) { s = (s * 16807 + 11) % 2147483647; g.fillRect(s % 32, (s >> 8) % 32, 1, 1); } };
  const windowAt = (x, y, w, h, glass = '#1a5378') => { rect('#8b929c', x - 1, y - 1, w + 2, h + 2); rect(glass, x, y, w, h); rect('#7cc4f2', x + 1, y + 1, Math.max(1, w / 2 - 1), 2); rect('#8b929c', x + Math.floor(w / 2), y, 1, h); rect('#dcdcd4', x - 2, y + h + 1, w + 4, 2); };
  row(FACADE.blank, () => {});
  row(FACADE.house, () => {       // 透天厝：一扇窗、窗台、冷氣機、樓板線
    speckle('#dcdcd4', 40, 7); rect('#b4b8ba', 0, 30, 32, 2);
    windowAt(6, 8, 12, 13); rect('#dcdcd4', 22, 17, 7, 5); rect('#8b929c', 23, 18, 5, 3); rect('#626b7a', 22, 22, 7, 1);
  });
  row(FACADE.apartment, () => {   // 公寓：兩扇窗與陽台欄杆
    speckle('#e2d6b4', 30, 3); rect('#8b929c', 0, 30, 32, 2);
    windowAt(3, 6, 10, 12); windowAt(19, 6, 10, 12);
    rect('#626b7a', 0, 23, 32, 1); for (let x = 1; x < 32; x += 3) rect('#626b7a', x, 23, 1, 7);
  });
  row(FACADE.brick, () => {       // 紅磚牆與一扇窗
    for (let y = 0; y < 32; y += 4) { rect('#b4b8ba', 0, y + 3, 32, 1); for (let x = (y / 4) % 2 ? 0 : 4; x < 32; x += 8) rect('#b4b8ba', x, y, 1, 3); }
    speckle('#e8a57a', 30, 5);
    rect('#ffffff', 8, 6, 16, 18); windowAt(10, 8, 12, 13);
  });
  row(FACADE.glass, () => {       // 玻璃帷幕
    rect('#2478b0', 0, 0, 32, 32);
    for (let x = 0; x < 32; x += 8) { rect('#3f9fe0', x + 1, 2, 6, 12); rect('#7cc4f2', x + 1, 2, 2, 5); rect('#1a5378', x + 1, 17, 6, 12); }
    for (let x = 0; x < 32; x += 8) rect('#dcdcd4', x, 0, 1, 32);
    rect('#dcdcd4', 0, 15, 32, 1); rect('#b4b8ba', 0, 30, 32, 2);
  });
  row(FACADE.tin, () => {         // 鐵皮浪板
    for (let x = 0; x < 32; x += 4) { rect('#dcdcd4', x, 0, 1, 32); rect('#b4b8ba', x + 2, 0, 1, 32); }
    rect('#8b929c', 0, 0, 32, 2); rect('#8b929c', 0, 15, 32, 1);
    rect('#626b7a', 20, 10, 8, 6); rect('#1a5378', 21, 11, 6, 4);
  });
  row(FACADE.concrete, () => {    // 辦公大樓：混凝土板與橫向長窗
    speckle('#dcdcd4', 50, 9); rect('#b4b8ba', 0, 30, 32, 2); rect('#b4b8ba', 15, 0, 1, 32); rect('#b4b8ba', 31, 0, 1, 32);
    rect('#8b929c', 1, 7, 13, 15); rect('#12314a', 2, 8, 11, 13); rect('#2478b0', 3, 9, 4, 4);
    rect('#8b929c', 17, 7, 13, 15); rect('#12314a', 18, 8, 11, 13); rect('#2478b0', 19, 9, 4, 4);
  });
  row(FACADE.band, () => {        // 學校與醫院：連續的帶狀窗
    rect('#dcdcd4', 0, 0, 32, 5); rect('#b4b8ba', 0, 29, 32, 3);
    rect('#1a5378', 0, 8, 32, 14); rect('#3f9fe0', 0, 9, 32, 3);
    for (let x = 0; x < 32; x += 8) rect('#dcdcd4', x, 7, 1, 16);
    rect('#8b929c', 0, 7, 32, 1); rect('#8b929c', 0, 22, 32, 1);
  });
  // 小吃攤的文字招牌（點陣字型）
  STALLS.forEach((name, k) => row(FACADE.sign + k, () => {
    const dark = k % 2 === 0;
    rect(dark ? '#d23c2e' : '#f8e060', 0, 0, 32, 32); rect(dark ? '#f8e060' : '#d23c2e', 0, 0, 32, 2); rect(dark ? '#f8e060' : '#d23c2e', 0, 30, 32, 2);
    g.fillStyle = dark ? '#f6f3e8' : '#1b2233';
    g.font = '12px "Fusion Pixel 12px Proportional zh_hant", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.save(); g.translate(16, 17); g.scale(1.25, 2); g.fillText(name, 0, 0); g.restore();
  }));
  return canvas;
}

export function createChunkManager({ THREE, scene, world, config, radius = 3, useWorker = true, castShadow = true }) {
  const chunks = new Map();   // key → { state: 'pending' | 'ready', ground, mesh, boxes, lights }
  const queue = [];
  let busy = 0;
  let density = 'normal';
  let version = 0;            // 區塊增減時加一，讓紅綠燈等模組知道要重新整理
  const facadeCanvas = drawFacadeAtlas();
  const facade = new THREE.CanvasTexture(facadeCanvas);
  facade.colorSpace = THREE.SRGBColorSpace;
  facade.magFilter = THREE.NearestFilter;
  facade.minFilter = THREE.NearestFilter;
  facade.wrapS = THREE.RepeatWrapping;
  facade.flipY = false;
  facade.generateMipmaps = false;
  // 夜晚發光的部分（細節提升 D1）：窗戶玻璃變成暖黃色的燈光，小吃攤的招牌照原樣發亮
  const glowCanvas = document.createElement('canvas');
  const glow = new THREE.CanvasTexture(glowCanvas);
  glow.magFilter = THREE.NearestFilter; glow.minFilter = THREE.NearestFilter; glow.generateMipmaps = false; glow.colorSpace = THREE.SRGBColorSpace;
  function drawGlow() {
    glowCanvas.width = facadeCanvas.width; glowCanvas.height = facadeCanvas.height;
    const gg = glowCanvas.getContext('2d');
    gg.drawImage(facadeCanvas, 0, 0);
    const image = gg.getImageData(0, 0, glowCanvas.width, glowCanvas.height);
    const d = image.data;
    const signTop = FACADE.sign * 32;
    for (let p = 0; p < d.length; p += 4) {
      const y = Math.floor(p / 4 / glowCanvas.width);
      if (y >= signTop) continue;
      const glass = (d[p] === 0x1a && d[p + 1] === 0x53 && d[p + 2] === 0x78) || (d[p] === 0x3f && d[p + 1] === 0x9f && d[p + 2] === 0xe0) || (d[p] === 0x7c && d[p + 1] === 0xc4 && d[p + 2] === 0xf2);
      if (glass) { d[p] = 0xf8; d[p + 1] = 0xd0; d[p + 2] = 0x6a; } else { d[p] = 0; d[p + 1] = 0; d[p + 2] = 0; }
    }
    gg.putImageData(image, 0, 0);
    glow.needsUpdate = true;
  }
  ['flipY', 'wrapS', 'wrapT'].forEach((key) => { glow[key] = facade[key]; }); // 與牆面貼圖用同樣的方向與重複方式
  drawGlow();
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, map: facade, emissive: '#ffffff', emissiveMap: glow, emissiveIntensity: 0 });
  const groundIndex = [];
  const groundUv = new Float32Array((GRID + 1) * (GRID + 1) * 2);
  for (let gz = 0; gz <= GRID; gz += 1) {
    for (let gx = 0; gx <= GRID; gx += 1) {
      groundUv.set([gx / GRID, gz / GRID], (gz * (GRID + 1) + gx) * 2);
      if (gx < GRID && gz < GRID) {
        const a = gz * (GRID + 1) + gx; const b = a + 1; const c = a + GRID + 1; const d = c + 1;
        groundIndex.push(a, c, b, b, c, d);
      }
    }
  }

  let worker = null;
  if (useWorker && typeof Worker !== 'undefined') {
    try {
      worker = new Worker(new URL('./rush-chunk-worker.js?v=20261117p', import.meta.url), { type: 'module' });
      worker.postMessage({ type: 'init', config });
      worker.onmessage = (event) => { busy -= 1; build(event.data.chunk); pump(); };
      worker.onerror = () => { worker = null; busy = 0; pump(); }; // Worker 無法使用時，改在主執行緒生成
    } catch (error) {
      worker = null;
    }
  }

  function build(data) {
    const key = `${data.i},${data.j}`;
    const entry = chunks.get(key);
    if (!entry || entry.state !== 'pending') return; // 等待期間已經離開載入範圍
    if (data.density !== density) { queue.push({ i: data.i, j: data.j }); return; } // 密度已經改了，重新生成
    const texture = new THREE.DataTexture(data.tex, TEX, TEX, THREE.RGBAFormat);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.needsUpdate = true;
    const groundGeometry = new THREE.BufferGeometry();
    groundGeometry.setAttribute('position', new THREE.BufferAttribute(data.groundPositions, 3));
    groundGeometry.setAttribute('uv', new THREE.BufferAttribute(groundUv, 2));
    groundGeometry.setIndex(groundIndex);
    groundGeometry.computeVertexNormals();
    const ground = new THREE.Mesh(groundGeometry, new THREE.MeshLambertMaterial({ map: texture }));
    ground.receiveShadow = true;
    scene.add(ground);
    let mesh = null;
    if (data.positions.length) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
      geometry.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
      mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    // 遠處新載入的區塊，建物由地面升起（細節提升 A3）；玩家身邊的區塊直接出現
    if (mesh && centreKey) { const [ci, cj] = centreKey.split(',').map(Number); if (Math.max(Math.abs(data.i - ci), Math.abs(data.j - cj)) > 1) { mesh.position.y = -3; rising.push(mesh); } }
    Object.assign(entry, { state: 'ready', ground, mesh, boxes: data.boxes, lights: data.lights, steams: data.steams, labels: data.labels, type: data.type });
    version += 1;
  }

  function pump() {
    while (queue.length && busy < 2) {
      const { i, j } = queue.shift();
      if (chunks.get(`${i},${j}`)?.state !== 'pending') continue;
      if (worker) { busy += 1; worker.postMessage({ type: 'chunk', i, j, density }); } else build(world.generateChunk(i, j, density));
    }
  }

  function release(key) {
    const entry = chunks.get(key);
    if (entry?.ground) {
      scene.remove(entry.ground);
      entry.ground.geometry.dispose();
      entry.ground.material.map.dispose();
      entry.ground.material.dispose();
    }
    if (entry?.mesh) { scene.remove(entry.mesh); entry.mesh.geometry.dispose(); }
    chunks.delete(key);
    version += 1;
  }

  let centreKey = '';
  const rising = [];
  function update(x, z) {
    for (let k = rising.length - 1; k >= 0; k -= 1) { const m = rising[k]; m.position.y = Math.min(0, m.position.y + .14); if (m.position.y >= 0) rising.splice(k, 1); }
    const ci = Math.floor(x / CHUNK); const cj = Math.floor(z / CHUNK);
    const key = `${ci},${cj}`;
    if (key === centreKey) { pump(); return; }
    centreKey = key;
    const wanted = [];
    for (let i = ci - radius; i <= ci + radius; i += 1) {
      for (let j = cj - radius; j <= cj + radius; j += 1) {
        if (!chunks.has(`${i},${j}`)) wanted.push({ i, j, d: Math.hypot(i - ci, j - cj) });
      }
    }
    wanted.sort((a, b) => a.d - b.d).forEach((w) => { chunks.set(`${w.i},${w.j}`, { state: 'pending', i: w.i, j: w.j }); queue.push(w); });
    [...chunks.keys()].forEach((k) => {
      const [i, j] = k.split(',').map(Number);
      if (Math.abs(i - ci) > radius + 1 || Math.abs(j - cj) > radius + 1) release(k);
    });
    queue.sort((a, b) => Math.hypot(a.i - ci, a.j - cj) - Math.hypot(b.i - ci, b.j - cj));
    pump();
  }

  // 校外的碰撞：檢查所在區塊與相鄰區塊的建物外框（格式與校園的碰撞矩形相同：中心與半寬、半深）
  function blocked(x, z, rad = 0) {
    const ci = Math.floor(x / CHUNK); const cj = Math.floor(z / CHUNK);
    for (let i = ci - 1; i <= ci + 1; i += 1) {
      for (let j = cj - 1; j <= cj + 1; j += 1) {
        const boxes = chunks.get(`${i},${j}`)?.boxes;
        if (!boxes) continue;
        for (let k = 0; k < boxes.length; k += 1) {
          const b = boxes[k];
          if (Math.abs(x - b.x) < b.hw + rad && Math.abs(z - b.z) < b.hd + rad) return true;
        }
      }
    }
    return false;
  }

  // 角色周圍一圈的區塊是否都已經生成（開局時用）
  function readyAround(x, z, ring = 1) {
    const ci = Math.floor(x / CHUNK); const cj = Math.floor(z / CHUNK);
    for (let i = ci - ring; i <= ci + ring; i += 1) for (let j = cj - ring; j <= cj + ring; j += 1) if (chunks.get(`${i},${j}`)?.state !== 'ready') return false;
    return true;
  }

  // 換難度時建物密度不同：釋放所有區塊重新生成
  function setDensity(next) {
    if (next === density) return;
    density = next;
    [...chunks.keys()].forEach(release);
    queue.length = 0;
    centreKey = '';
  }

  return {
    update, blocked, readyAround, chunks, setDensity,
    // 點陣字型載入完成後重畫一次圖集，招牌文字才會用到正確的字型
    refreshAtlas() { drawFacadeAtlas(facadeCanvas); facade.needsUpdate = true; drawGlow(); },
    // night：0 是白天、1 是夜晚
    // 玩家腳下的地面材質，腳步聲用：讀地面貼圖的顏色來判斷
    surfaceAt(x, z) {
      const entry = chunks.get(`${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`);
      const data = entry?.ground?.material.map.image.data;
      if (!data) return 'pave';
      const u = Math.min(TEX - 1, Math.floor((x / CHUNK - Math.floor(x / CHUNK)) * TEX)); const v = Math.min(TEX - 1, Math.floor((z / CHUNK - Math.floor(z / CHUNK)) * TEX));
      const p = (v * TEX + u) * 4; const r = data[p]; const g = data[p + 1]; const b = data[p + 2];
      if (g > r + 18 && g > b + 18) return 'grass';
      if (Math.abs(r - 0x45) < 6 && Math.abs(g - 0x4e) < 6) return 'asphalt';
      if (r < 0x40 && g < 0x48) return 'asphalt';
      return r > 0xa0 && Math.abs(r - g) < 30 ? 'pave' : 'grass';
    },
    setNight(night) { material.emissiveIntensity = night * .95; },
    get density() { return density; },
    get version() { return version; },
    get count() { return chunks.size; },
    get usingWorker() { return Boolean(worker); },
  };
}
