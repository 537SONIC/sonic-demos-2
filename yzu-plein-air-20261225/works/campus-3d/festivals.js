// 元智 3D 校園實驗室：節日系統（2026-10-23 Sonic 指示）。
// 依台北日期自動換上節日裝飾、建物妝點、小人妝點（帽子等）與節日配樂；也可以在「節日」選單手動切換。
// 日期：116 年國定假日依行政院人事行政總處公布的辦公日曆（媒體整理），元智校慶與畢業典禮依 115 學年度行事曆。
// 節日曲以 Google Gemini API（Lyria 3.5）預先生成，放在 SONIC-downloads Release；網頁只播放檔案。

import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { extractPropObstacles } from '../../components/sonic-voxel-campus-hero/engine/campus-collision.js';
import { groundHeightAt } from '../../components/sonic-voxel-campus-hero/engine/campus-map.js';

const FESTIVAL_RELEASE = 'https://github.com/537SONIC/SONIC-downloads/releases/download/campus-music-festivals-v1.0.0/';

// 依序比對：排在前面的優先（例如春節期間的情人節當天顯示情人節）
export const FESTIVALS = [
  { id: 'valentine', name: '情人節', windows: [['02-12', '02-14']], music: { title: '粉紅散步', note: '小號與鋼琴爵士' } },
  { id: 'lunarNewYear', name: '春節', windows: [['2027-01-29', '2027-02-20'], ['2028-01-18', '2028-02-09']], music: { title: '新春鑼鼓', note: '嗩吶、二胡與鑼鼓' } },
  { id: 'newYear', name: '跨年', windows: [['12-28', '12-31'], ['01-01', '01-02']], music: { title: '倒數煙火', note: '電子合成器與鼓' } },
  { id: 'christmas', name: '耶誕節', windows: [['12-14', '12-27']], music: { title: '雪夜校園', note: '雪橇鈴與鋼片琴' } },
  { id: 'halloween', name: '萬聖節', windows: [['10-17', '10-31']], music: { title: '南瓜派對', note: '撥弦、木琴與低音管' } },
  { id: 'nationalDay', name: '國慶日', windows: [['10-01', '10-12']], music: { title: '國慶遊行', note: '銅管與小鼓' } },
  { id: 'anniversary', name: '元智校慶', windows: [['2027-04-06', '2027-04-13']], music: { title: '校慶運動會', note: '管弦樂' } },
  { id: 'dragonBoat', name: '端午節', windows: [['2027-06-03', '2027-06-09'], ['2028-05-23', '2028-05-28']], music: { title: '龍舟競渡', note: '大鼓、笛子與鑼' } },
  { id: 'graduation', name: '畢業季', windows: [['2027-06-14', '2027-07-05']], music: { title: '拋帽之後', note: '鋼琴與弦樂' } },
  { id: 'midAutumn', name: '中秋節', windows: [['2027-09-08', '2027-09-15'], ['2028-09-27', '2028-10-03']], music: { title: '月下校園', note: '古箏與洞簫' } },
].map((f) => ({
  ...f,
  music: { id: `festival-${f.id}`, url: `${FESTIVAL_RELEASE}campus-music-festival-${f.id.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}.mp3`, ...f.music },
}));

export function festivalOn(dateKey) {
  const md = dateKey.slice(5);
  return FESTIVALS.find((f) => f.windows.some(([from, to]) => (from.length === 5 ? md >= from && md <= to : dateKey >= from && dateKey <= to))) ?? null;
}

// ---------- 小人妝點：每個節日的帽子（可多種造型輪流） ----------
const HATS = {
  nationalDay: [[
    { size: [.018, .34, .018], y: .86, ox: -.24, color: '#f2f2f2' },
    { size: [.16, .11, .01], y: 1.0, ox: -.32, color: '#d6232b' },
    { size: [.08, .055, .012], y: 1.03, ox: -.28, color: '#1c3f9e' },
  ]],
  halloween: [
    [{ size: [.36, .03, .36], y: 1.03, color: '#1b1420' }, { size: [.2, .16, .2], y: 1.12, color: '#2a1c33' }, { size: [.12, .12, .12], y: 1.24, color: '#2a1c33', rot: [.3, 0, .3] }],
    [{ size: [.27, .25, .27], y: .87, color: '#ef7a1a', emissive: '#a34a00' }, { size: [.04, .07, .04], y: 1.02, color: '#3f7a2c' }],
  ],
  christmas: [
    [{ size: [.27, .06, .27], y: 1.03, color: '#ffffff' }, { size: [.2, .16, .2], y: 1.13, color: '#d4202e' }, { size: [.07, .07, .07], y: 1.22, ox: .06, color: '#ffffff' }],
    [{ size: [.03, .16, .03], y: 1.08, ox: .09, color: '#7a4a24', rot: [0, 0, -.4] }, { size: [.03, .16, .03], y: 1.08, ox: -.09, color: '#7a4a24', rot: [0, 0, .4] }, { size: [.05, .05, .05], y: .85, oz: .13, color: '#e8202e', emissive: '#a00010' }],
  ],
  newYear: [[{ size: [.14, .22, .14], y: 1.14, color: '#f2c94c', rot: [0, .7, 0] }, { size: [.06, .06, .06], y: 1.27, color: '#ff5a9a' }]],
  lunarNewYear: [
    [{ size: [.26, .11, .26], y: 1.04, color: '#c8161d' }, { size: [.27, .03, .27], y: 1.0, color: '#e7b53a' }],
    [{ size: [.3, .04, .3], y: 1.02, color: '#1a1a1a' }, { size: [.18, .09, .18], y: 1.07, color: '#c8161d' }, { size: [.06, .06, .02], y: 1.06, oz: .1, color: '#e7b53a' }],
  ],
  valentine: [
    [{ size: [.09, .09, .03], y: 1.28, ox: -.035, color: '#ff4f86', emissive: '#ff2f6a', rot: [0, 0, .78] }, { size: [.09, .09, .03], y: 1.28, ox: .035, color: '#ff4f86', emissive: '#ff2f6a', rot: [0, 0, -.78] }],
    [],
  ],
  anniversary: [[{ size: [.14, .22, .14], y: 1.14, color: '#1f5fd1', rot: [0, .7, 0] }, { size: [.06, .06, .06], y: 1.27, color: '#ff8a2a' }]],
  dragonBoat: [[{ size: [.25, .05, .25], y: .93, color: '#d6232b' }, { size: [.03, .1, .02], y: .9, oz: -.14, color: '#d6232b' }]],
  graduation: [[{ size: [.26, .06, .26], y: 1.04, color: '#141414' }, { size: [.36, .025, .36], y: 1.08, color: '#141414' }, { size: [.02, .1, .02], y: 1.03, ox: .16, color: '#e2b93b' }]],
  midAutumn: [[{ size: [.04, .17, .04], y: 1.13, ox: -.06, color: '#ffffff' }, { size: [.04, .17, .04], y: 1.13, ox: .06, color: '#ffffff' }, { size: [.02, .1, .02], y: 1.12, ox: .06, oz: .015, color: '#f6a5b5' }]],
};

export function createFestivals({ THREE, scene, mapPoint, roofs, spots, crowd, lakePolygon = null, onObstacleChange = null }) {
  const root = new THREE.Group();
  root.name = 'festival-decor';
  scene.add(root);
  const mats = new Map();
  const mat = (color, glow = 0, opts = {}) => {
    const key = `${color}|${glow}|${opts.basic ? 1 : 0}|${opts.opacity ?? 1}`;
    if (!mats.has(key)) {
      mats.set(key, opts.basic
        ? new THREE.MeshBasicMaterial({ color, transparent: (opts.opacity ?? 1) < 1, opacity: opts.opacity ?? 1 })
        : new THREE.MeshStandardMaterial({ color, roughness: .7, emissive: glow ? color : '#000000', emissiveIntensity: glow, transparent: (opts.opacity ?? 1) < 1, opacity: opts.opacity ?? 1 }));
    }
    return mats.get(key);
  };
  // 夜裡會亮起來的零件共用一個材質，只調整發光強度（合併幾何後仍能控制）
  let glowMats = [];
  const glow = (color, base = .2, gain = 1.4) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: .6, emissive: color, emissiveIntensity: base });
    m.userData.glow = { base, gain };
    glowMats.push(m);
    return m;
  };
  const dynamic = (g) => { g.userData.dynamic = true; return g; };
  const geoCache = new Map();
  const box = (parent, size, pos, color, glow = 0, opts = {}) => {
    const key = size.join(',');
    if (!geoCache.has(key)) geoCache.set(key, new THREE.BoxGeometry(...size));
    const mesh = new THREE.Mesh(geoCache.get(key), typeof color === 'string' ? mat(color, glow, opts) : color);
    mesh.position.set(...pos);
    mesh.castShadow = opts.cast ?? false;
    parent.add(mesh);
    return mesh;
  };
  const group = (parent = root, pos = [0, 0, 0]) => {
    const g = new THREE.Group();
    g.position.set(...pos);
    parent.add(g);
    return g;
  };
  function textPlane(parent, text, width, height, { bg = '#c8161d', fg = '#f6d36b', font = '"Noto Sans TC", sans-serif', weight = 800, pos = [0, 0, 0], rotY = 0 } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * 96);
    canvas.height = Math.round(height * 96);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const size = Math.min(canvas.height * .62, (canvas.width * .92) / Math.max(1, [...text].length * .95));
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillText(text, canvas.width / 2, canvas.height * .54);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: .6, emissive: '#ffffff', emissiveMap: texture, emissiveIntensity: .25 }));
    mesh.position.set(...pos);
    mesh.rotation.y = rotY;
    parent.add(mesh);
    return mesh;
  }
  // 彩燈：一條條沿屋頂邊緣排列的小方塊，以 InstancedMesh 一次畫出，閃爍時只改顏色
  function lights(points, palette, size = .16) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshBasicMaterial({ color: '#ffffff' }), points.length);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    points.forEach(([x, y, z], i) => {
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(palette[i % palette.length]));
    });
    mesh.frustumCulled = false;
    root.add(mesh);
    let timer = 0;
    let phase = 0;
    return {
      mesh,
      update(delta, night) {
        timer += delta;
        if (timer < .45) return;
        timer = 0;
        phase += 1;
        points.forEach((_, i) => {
          const on = (i + phase) % 3 !== 0;
          color.set(palette[(i + phase) % palette.length]).multiplyScalar(on ? (.55 + night * .45) : .18);
          mesh.setColorAt(i, color);
        });
        mesh.instanceColor.needsUpdate = true;
      },
    };
  }
  function roofline(roof, spacing = .7, inset = .05) {
    if(roof.line)return roof.line;
    const pts = [];
    const { x, z, w, d, y } = roof;
    const x0 = x - w / 2 + inset;
    const x1 = x + w / 2 - inset;
    const z0 = z - d / 2 + inset;
    const z1 = z + d / 2 - inset;
    for (let t = x0; t <= x1; t += spacing) { pts.push([t, y + .1, z0], [t, y + .1, z1]); }
    for (let t = z0; t <= z1; t += spacing) { pts.push([x0, y + .1, t], [x1, y + .1, t]); }
    return pts;
  }
  // 建物面向校園中心的那一面（裝飾掛在這一面）
  function facing(roof) {
    const dx = -roof.x;
    const dz = -roof.z;
    if (Math.abs(dx) > Math.abs(dz)) return { nx: Math.sign(dx), nz: 0, fx: roof.x + Math.sign(dx) * roof.w / 2, fz: roof.z, span: roof.d, rotY: Math.sign(dx) * Math.PI / 2 };
    return { nx: 0, nz: Math.sign(dz) || 1, fx: roof.x, fz: roof.z + (Math.sign(dz) || 1) * roof.d / 2, span: roof.w, rotY: (Math.sign(dz) || 1) > 0 ? 0 : Math.PI };
  }
  function flagROC(parent, pos, s = 1) {
    const g = group(parent, pos);
    box(g, [.06 * s, 2.2 * s, .06 * s], [0, 1.1 * s, 0], '#e8e8e8', 0, { cast: true });
    const cloth = dynamic(group(g, [0, 1.95 * s, 0]));
    box(cloth, [1.2 * s, .8 * s, .03], [.62 * s, 0, 0], '#d6232b');
    box(cloth, [.6 * s, .4 * s, .035], [.32 * s, .2 * s, 0], '#1c3f9e');
    box(cloth, [.17 * s, .17 * s, .04], [.32 * s, .2 * s, 0], '#ffffff');
    return cloth;
  }
  let lanternGlow = null;
  function lantern(parent, pos, s = 1, color = '#d4161d') {
    const g = group(parent, pos);
    box(g, [.02, .4 * s, .02], [0, .25 * s, 0], '#3a2a1a');
    const body = box(g, [.5 * s, .56 * s, .5 * s], [0, -.2 * s, 0], lanternGlow ?? color, .4);
    box(g, [.36 * s, .08 * s, .36 * s], [0, .1 * s, 0], '#e7b53a');
    box(g, [.36 * s, .08 * s, .36 * s], [0, -.5 * s, 0], '#e7b53a');
    box(g, [.05 * s, .3 * s, .05 * s], [0, -.7 * s, 0], '#e7b53a');
    return { g, body };
  }
  let pumpkinGlow = null;
  function pumpkin(parent, pos, s = 1) {
    const g = group(parent, pos);
    box(g, [.8 * s, .6 * s, .8 * s], [0, .3 * s, 0], '#ef7a1a', 0, { cast: true });
    box(g, [.9 * s, .5 * s, .5 * s], [0, .3 * s, 0], '#e06a10');
    box(g, [.5 * s, .5 * s, .9 * s], [0, .3 * s, 0], '#e06a10');
    box(g, [.1 * s, .18 * s, .1 * s], [0, .68 * s, 0], '#3f7a2c');
    const face = [];
    [[-.18, .4, .12], [.18, .4, .12], [0, .2, .28]].forEach(([x, y, w], i) => face.push(box(g, [i < 2 ? .14 * s : w * 2 * s, .1 * s, .02], [x * s, y * s, .46 * s], pumpkinGlow ?? '#ffcf4a', .2)));
    return { g, face };
  }
  function balloon(parent, pos, color, s = 1) {
    const g = group(parent, pos);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.32 * s, 10, 8), mat(color, .1));
    ball.scale.y = 1.15;
    g.add(ball);
    box(g, [.015, 1.2 * s, .015], [0, -.95 * s, 0], '#f4f4f4');
    return g;
  }
  function heart(parent, pos, s = 1, color = '#ff4f86') {
    const g = group(parent, pos);
    const a = box(g, [.6 * s, .6 * s, .2 * s], [-.22 * s, 0, 0], color, .4);
    a.rotation.z = .78;
    const b = box(g, [.6 * s, .6 * s, .2 * s], [.22 * s, 0, 0], color, .4);
    b.rotation.z = -.78;
    return g;
  }

  // ---------- 煙火、雪、飄起的彩帶等粒子 ----------
  function fireworks(center, spread = 26) {
    const MAX = 6;
    const N = 90;
    const bursts = [];
    for (let b = 0; b < MAX; b += 1) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      const material = new THREE.PointsMaterial({ size: .55, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const points = new THREE.Points(geometry, material);
      points.frustumCulled = false;
      root.add(points);
      bursts.push({ points, velocities: new Float32Array(N * 3), life: 0, origin: new THREE.Vector3() });
    }
    const colors = ['#ff5a5a', '#ffd23a', '#5ad1ff', '#b07aff', '#7dff8a', '#ff8ad8', '#ffffff'];
    let timer = 0;
    return {
      update(delta, night) {
        timer -= delta;
        if (timer <= 0 && night > .35) {
          timer = .5 + Math.random() * 1.1;
          const burst = bursts.find((b) => b.life <= 0);
          if (burst) {
            burst.life = 1.8;
            burst.origin.set(center.x + (Math.random() - .5) * spread, 14 + Math.random() * 9, center.z + (Math.random() - .5) * spread);
            burst.points.material.color.set(colors[Math.floor(Math.random() * colors.length)]);
            const pos = burst.points.geometry.attributes.position.array;
            for (let i = 0; i < N; i += 1) {
              const u = Math.random() * 2 - 1;
              const a = Math.random() * Math.PI * 2;
              const r = Math.sqrt(1 - u * u);
              const speed = 5 + Math.random() * 2;
              burst.velocities.set([r * Math.cos(a) * speed, u * speed, r * Math.sin(a) * speed], i * 3);
              pos.set([burst.origin.x, burst.origin.y, burst.origin.z], i * 3);
            }
          }
        }
        bursts.forEach((b) => {
          if (b.life <= 0) { b.points.material.opacity = 0; return; }
          b.life -= delta;
          const pos = b.points.geometry.attributes.position.array;
          for (let i = 0; i < N; i += 1) {
            b.velocities[i * 3 + 1] -= 4 * delta;
            b.velocities[i * 3] *= 1 - delta * .9;
            b.velocities[i * 3 + 2] *= 1 - delta * .9;
            pos[i * 3] += b.velocities[i * 3] * delta;
            pos[i * 3 + 1] += b.velocities[i * 3 + 1] * delta;
            pos[i * 3 + 2] += b.velocities[i * 3 + 2] * delta;
          }
          b.points.geometry.attributes.position.needsUpdate = true;
          b.points.material.opacity = Math.max(0, Math.min(1, b.life / 1.2)) * (.4 + night * .6);
        });
      },
    };
  }
  function snow(center) {
    const N = 900;
    const geometry = new THREE.BufferGeometry();
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i += 1) pos.set([center.x + (Math.random() - .5) * 70, Math.random() * 26, center.z + (Math.random() - .5) * 70], i * 3);
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color: '#ffffff', size: .22, transparent: true, opacity: .85, depthWrite: false }));
    points.frustumCulled = false;
    root.add(points);
    return {
      update(delta, night, t) {
        for (let i = 0; i < N; i += 1) {
          pos[i * 3 + 1] -= delta * (1.1 + (i % 5) * .15);
          pos[i * 3] += Math.sin(t * .8 + i) * delta * .3;
          if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 24 + Math.random() * 3;
        }
        geometry.attributes.position.needsUpdate = true;
      },
    };
  }

  // ---------- 各節日的裝飾 ----------
  const { roundabout, pond, gate, boulevard, plaza, dormPlaza, track } = spots;
  const BUILD = {
    nationalDay() {
      const updates = [];
      const cloths = [];
      roofs.forEach((roof) => {
        const f = facing(roof);
        [-.38, .38].forEach((k) => {
          const px = f.nx ? f.fx - f.nx * .5 : roof.x + k * roof.w;
          const pz = f.nz ? f.fz - f.nz * .5 : roof.z + k * roof.d;
          const cloth = flagROC(root, [px, roof.y, pz], .9);
          cloth.parent.rotation.y = f.rotY + Math.PI / 2;
          cloths.push(cloth);
        });
      });
      const big = flagROC(root, [roundabout.x, 0, roundabout.z], 2.4);
      cloths.push(big);
      // 林蔭大道兩側的三角旗串
      const pennants = [];
      for (let z = boulevard.z0; z < boulevard.z1; z += .9) {
        [boulevard.x - 1.9, boulevard.x + 1.9].forEach((x, side) => {
          const p = box(root, [.32, .32, .02], [x, groundHeightAt(x, z) + 3.0 + Math.sin(z * 1.3) * .12, z], ['#d6232b', '#ffffff', '#1c3f9e'][Math.floor(z * 1.1 + side) % 3 >= 0 ? Math.floor(z * 1.1 + side) % 3 : 0]);
          p.rotation.set(0, Math.PI / 2, Math.PI / 4);
          pennants.push(p);
        });
      }
      updates.push((delta, night, t) => { cloths.forEach((c, i) => { c.rotation.y = Math.sin(t * 2.4 + i) * .22; }); });
      return updates;
    },
    halloween() {
      const updates = [];
      pumpkinGlow = glow('#ffcf4a', .3, 1.8);
      const faces = [];
      const spotsList = [...roofs.map((roof) => { const f = facing(roof); return [f.fx + f.nx * .9 + (f.nz ? 1.2 : 0), f.fz + f.nz * .9 + (f.nx ? 1.2 : 0)]; }),
        [roundabout.x + 2.6, roundabout.z], [roundabout.x - 2.6, roundabout.z + .5], [gate.x + 1.5, gate.z - 1], [plaza.x + 2.5, plaza.z + 3], [pond.x + 3, pond.z - 2.5]];
      spotsList.forEach(([x, z], i) => { const p = pumpkin(root, [x, groundHeightAt(x, z), z], .8 + (i % 3) * .2); faces.push(...p.face); });
      // 圓環上的巨型充氣南瓜
      const giant = pumpkin(root, [roundabout.x, 0, roundabout.z], 3.2);
      faces.push(...giant.face);
      // 繞著六館高塔飛的蝙蝠
      const tower = roofs.reduce((a, b) => (b.y > a.y ? b : a), roofs[0]);
      const bats = Array.from({ length: 9 }, (_, i) => {
        const g = dynamic(group(root));
        box(g, [.18, .12, .22], [0, 0, 0], '#141018');
        const wings = [-1, 1].map((s) => { const w = box(g, [.36, .03, .2], [s * .26, 0, 0], '#141018'); return w; });
        return { g, wings, r: 2.6 + (i % 3) * 1.1, h: tower.y * (.55 + (i % 4) * .12), speed: .7 + (i % 3) * .25, phase: i * .7 };
      });
      const purple = lights(roofs.flatMap((roof) => roofline(roof, .9)), ['#a24bff', '#ff8a1a', '#7dff5a']);
      updates.push((delta, night, t) => {
        bats.forEach((b) => {
          const a = t * b.speed + b.phase;
          b.g.position.set(tower.x + Math.cos(a) * b.r, b.h + Math.sin(t * 2 + b.phase) * .4, tower.z + Math.sin(a) * b.r);
          b.g.rotation.y = -a;
          b.wings.forEach((w, s) => { w.rotation.z = (s ? -1 : 1) * Math.sin(t * 14 + b.phase) * .7; });
        });
        purple.update(delta, night);
      });
      return updates;
    },
    christmas() {
      const updates = [];
      // 樹冠與禮物都留在圓環中央花圃。燈泡與樹共用縮放，避免飄在樹外。
      const k=.46;
      const tree = group(root, [roundabout.x, .085, roundabout.z]);
      tree.scale.setScalar(k);
      box(tree, [.5, 1.0, .5], [0, .5, 0], '#6a4524', 0, { cast: true });
      const tiers = [[3.4, 1.2], [2.8, 2.1], [2.2, 3.0], [1.6, 3.9], [1.0, 4.7]];
      tiers.forEach(([w, y]) => box(tree, [w, .95, w], [0, y, 0], '#1f6b3a', 0, { cast: true }));
      box(tree, [.5, .5, .5], [0, 5.5, 0], '#ffd23a', 1.2).rotation.set(.6, .6, 0);
      const ornaments = [];
      tiers.forEach(([w, y], k) => {
        for (let i = 0; i < 6 + k; i += 1) {
          const a = (i / (6 + k)) * Math.PI * 2 + k;
          ornaments.push([Math.cos(a) * w / 2, y - .2 + (i % 2) * .3, Math.sin(a) * w / 2]);
        }
      });
      const ornamentLights = lights(ornaments.map(([x, y, z]) => [roundabout.x + k*x, .085+k*y, roundabout.z + k*z]), ['#ff3b3b', '#ffd23a', '#5ad1ff', '#ffffff'], .22*k);
      [[1.6, 1.2, '#d4202e'], [-1.4, 1.5, '#1f5fd1'], [.4, -1.8, '#e7b53a'], [-1.2, -1.4, '#2e9b54']].forEach(([dx, dz, c]) => {
        box(tree, [.6, .5, .6], [dx, .25, dz], c, 0, { cast: true });
        box(tree, [.62, .08, .14], [dx, .5, dz], '#ffffff');
      });
      const roofLights = lights(roofs.flatMap((roof) => roofline(roof, .75)), ['#ff3b3b', '#3bff6a', '#ffd23a', '#5ad1ff']);
      const flakes = snow(roundabout);
      updates.push((delta, night, t) => { ornamentLights.update(delta, night); roofLights.update(delta, night); flakes.update(delta, night, t); });
      return updates;
    },
    newYear() {
      const updates = [];
      const year = String(new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear());
      const bz = boulevard.z0 + 6;
      const banner = group(root, [boulevard.x, groundHeightAt(boulevard.x, bz), bz]);
      [-2.6, 2.6].forEach((x) => box(banner, [.12, 4.4, .12], [x, 2.2, 0], '#d8d8d8', 0, { cast: true }));
      textPlane(banner, `HAPPY NEW YEAR ${year}`, 5.4, 1.0, { bg: '#10183a', fg: '#ffd23a', pos: [0, 3.8, 0], rotY: 0 });
      const show = fireworks(roundabout, 34);
      const roofLights = lights(roofs.flatMap((roof) => roofline(roof, .8)), ['#ffd23a', '#ffffff', '#ff5a9a']);
      updates.push((delta, night) => { show.update(delta, Math.max(night, .45)); roofLights.update(delta, night); });
      return updates;
    },
    lunarNewYear() {
      const updates = [];
      lanternGlow = glow('#d4161d', .2, 1.4);
      const bodies = [];
      roofs.forEach((roof) => {
        const f = facing(roof);
        const count = Math.max(2, Math.floor(f.span / 2.2));
        for (let i = 0; i < count; i += 1) {
          const k = (i + .5) / count - .5;
          const x = f.nz ? roof.x + k * roof.w : f.fx + f.nx * .35;
          const z = f.nx ? roof.z + k * roof.d : f.fz + f.nz * .35;
          bodies.push(lantern(root, [x, Math.min(roof.y - .4, groundHeightAt(x, z) + 3.4), z], .9).body);
        }
        // 春聯：入口兩側紅底金字
        const side = f.nz ? [1, 0] : [0, 1];
        [['春', -1], ['福', 1]].forEach(([ch, s]) => {
          const cx = f.fx + f.nx * .06 + side[0] * s * 1.1;
          const cz = f.fz + f.nz * .06 + side[1] * s * 1.1;
          textPlane(root, ch, .7, 1.4, { bg: '#c8161d', fg: '#f6d36b', pos: [cx, groundHeightAt(cx, cz) + 1.3, cz], rotY: f.rotY });
        });
      });
      // 大道上的燈籠串
      for (let z = boulevard.z0; z < boulevard.z1; z += 2.4) [boulevard.x - 1.9, boulevard.x + 1.9].forEach((x) => bodies.push(lantern(root, [x, groundHeightAt(x, z) + 3.2, z], .7).body));
      const show = fireworks(roundabout, 30);
      updates.push((delta, night) => {
        show.update(delta, night);
      });
      return updates;
    },
    valentine() {
      const updates = [];
      const hearts = Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const center = i % 2 ? plaza : roundabout;
        const g = dynamic(heart(root, [center.x + Math.cos(a) * 3.5, 3 + (i % 4), center.z + Math.sin(a) * 3.5], .55 + (i % 3) * .2, i % 3 ? '#ff4f86' : '#ff8ab4'));
        return { g, base: g.position.y, phase: i };
      });
      const roofLights = lights(roofs.flatMap((roof) => roofline(roof, .8)), ['#ff4f86', '#ffffff', '#ff8ab4']);
      updates.push((delta, night, t) => {
        hearts.forEach((h) => { h.g.position.y = h.base + Math.sin(t * 1.2 + h.phase) * .5; h.g.rotation.y = t * .6 + h.phase; });
        roofLights.update(delta, night);
      });
      return updates;
    },
    anniversary() {
      const updates = [];
      const colors = ['#1f5fd1', '#ff8a2a', '#ffffff', '#ffd23a'];
      // 校門與圓環的氣球拱門
      [[gate.x, gate.z - 2.2, 0], [roundabout.x, roundabout.z + 4.6, 0]].forEach(([x, z]) => {
        const gy = groundHeightAt(x, z);
        for (let i = 0; i <= 16; i += 1) {
          const a = Math.PI * (i / 16);
          balloon(root, [x + Math.cos(a) * 3.4, gy + .6 + Math.sin(a) * 3.6, z], colors[i % 4], .8);
        }
      });
      const year = 2027 - 1989;
      const bz = boulevard.z0 + 5;
      const banner = group(root, [boulevard.x, groundHeightAt(boulevard.x, bz), bz]);
      [-2.8, 2.8].forEach((x) => box(banner, [.12, 4.2, .12], [x, 2.1, 0], '#d8d8d8', 0, { cast: true }));
      textPlane(banner, `元智大學 ${year} 週年校慶`, 5.8, 1.0, { bg: '#1f5fd1', fg: '#ffffff', pos: [0, 3.7, 0] });
      const floaters = Array.from({ length: 10 }, (_, i) => dynamic(balloon(root, [plaza.x + (i - 5) * .8, 2 + (i % 3), plaza.z + Math.sin(i) * 2], colors[i % 4], .7)));
      updates.push((delta, night, t) => { floaters.forEach((b, i) => { b.position.y = 2 + (i % 3) + Math.sin(t + i) * .3; }); });
      return updates;
    },
    dragonBoat() {
      const updates = [];
      // 龍舟沿水池較長的一邊來回划；尺寸依水池大小縮放
      const along = pond.spanX >= pond.spanZ ? 'x' : 'z';
      const span = Math.max(pond.spanX, pond.spanZ);
      const narrow = Math.min(pond.spanX, pond.spanZ);
      const L = Math.min(3.0, span * .32);
      const boats = [0, 1].map((k) => {
        const g = dynamic(group(root, [pond.x, .05, pond.z]));
        const hull = k ? '#c8161d' : '#1f8a4c';
        const body = group(g);
        if (along === 'z') body.rotation.y = Math.PI / 2;
        box(body, [L, .22, .42], [0, .11, 0], hull, 0, { cast: true });
        box(body, [.3, .45, .3], [L / 2 + .1, .3, 0], hull);
        box(body, [.28, .2, .32], [L / 2 + .26, .46, 0], '#e7b53a');
        box(body, [.05, .07, .05], [L / 2 + .32, .54, .1], '#111');
        box(body, [.05, .07, .05], [L / 2 + .32, .54, -.1], '#111');
        box(body, [.28, .32, .2], [-L / 2 - .1, .28, 0], hull);
        box(body, [.22, .22, .22], [0, .32, 0], '#7a4a24');
        const rowers = [];
        const n = Math.max(3, Math.floor(L / .45));
        for (let i = 0; i < n; i += 1) {
          if (Math.abs(-L / 2 + .3 + i * ((L - .6) / (n - 1))) < .2) continue;
          const r = group(body, [-L / 2 + .3 + i * ((L - .6) / (n - 1)), .22, 0]);
          box(r, [.16, .2, .14], [0, .1, 0], k ? '#ffd23a' : '#ffffff');
          box(r, [.12, .12, .12], [0, .26, 0], '#e9b88a');
          rowers.push(box(r, [.03, .02, .62], [0, .1, 0], '#7a4a24'));
        }
        return { g, body, rowers, k, offset: (k ? 1 : -1) * Math.min(.45, narrow * .12) };
      });
      const range = Math.max(.5, span / 2 - L / 2 - .8);
      updates.push((delta, night, t) => {
        boats.forEach((b) => {
          const u = Math.sin(t * .22 + b.k * .8) * range;
          const dir = Math.cos(t * .22 + b.k * .8) > 0 ? 1 : -1;
          if (along === 'x') { b.g.position.set(pond.x + u, .05, pond.z + b.offset); b.g.rotation.y = dir > 0 ? 0 : Math.PI; } else { b.g.position.set(pond.x + b.offset, .05, pond.z + u); b.g.rotation.y = dir > 0 ? Math.PI : 0; }
          b.rowers.forEach((oar, i) => { oar.rotation.x = Math.sin(t * 6 + i * .2) * .5; });
        });
      });
      // 粽子堆
      [[plaza.x + 2, plaza.z], [roundabout.x + 2.4, roundabout.z - 1]].forEach(([x, z]) => {
        for (let i = 0; i < 5; i += 1) { const zz = box(root, [.36, .36, .36], [x + (i % 3) * .4, .2 + Math.floor(i / 3) * .35, z + (i % 2) * .3], '#4f8a3a'); zz.rotation.set(.6, .4 * i, .6); }
      });
      return updates;
    },
    graduation() {
      const updates = [];
      const banner = group(root, [roundabout.x, 0, roundabout.z + 4.8]);
      [-2.6, 2.6].forEach((x) => box(banner, [.12, 4.0, .12], [x, 2.0, 0], '#d8d8d8', 0, { cast: true }));
      textPlane(banner, '畢業快樂・前程似錦', 5.2, .95, { bg: '#141414', fg: '#e2b93b', pos: [0, 3.5, 0] });
      // 圓環上不定時有一群學士帽被拋到空中
      const caps = Array.from({ length: 14 }, () => {
        const g = dynamic(group(root));
        box(g, [.36, .03, .36], [0, 0, 0], '#141414');
        box(g, [.2, .08, .2], [0, -.05, 0], '#141414');
        return { g, v: new THREE.Vector3(), spin: 0 };
      });
      let timer = 2;
      updates.push((delta) => {
        timer -= delta;
        if (timer <= 0) {
          timer = 9 + Math.random() * 6;
          caps.forEach((c) => {
            c.g.position.set(roundabout.x + (Math.random() - .5) * 3, 1, roundabout.z + (Math.random() - .5) * 3);
            c.v.set((Math.random() - .5) * 2, 7 + Math.random() * 3, (Math.random() - .5) * 2);
            c.spin = (Math.random() - .5) * 12;
          });
        }
        caps.forEach((c) => {
          if (c.g.position.y <= .05 && c.v.y <= 0) return;
          c.v.y -= 9 * delta;
          c.g.position.addScaledVector(c.v, delta);
          c.g.rotation.x += c.spin * delta;
          c.g.rotation.z += c.spin * .7 * delta;
          if (c.g.position.y < .05) { c.g.position.y = .05; c.v.set(0, 0, 0); c.g.rotation.set(0, c.g.rotation.y, 0); }
        });
      });
      return updates;
    },
    midAutumn() {
      const updates = [];
      const rabbitGlow = glow('#ffffff', .2, 1.2);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(4.5, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0, fog: false }));
      moon.position.set(-42, 38, -48); // 從預設視角看得到的方向（西北方天空）
      root.add(moon);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: 0, depthWrite: false, fog: false }));
      halo.position.copy(moon.position);
      root.add(halo);
      // 草地上的烤肉架（台灣的中秋烤肉），冒著煙
      const smokes = [];
      [[dormPlaza.x, dormPlaza.z], [plaza.x + 3, plaza.z + 3.5], [track.x - 6, track.z + 6], [pond.x + 4, pond.z + 2]].forEach(([x, z]) => {
        const g = dynamic(group(root, [x, groundHeightAt(x, z), z]));
        [[-.3, -.2], [.3, -.2], [-.3, .2], [.3, .2]].forEach(([lx, lz]) => box(g, [.05, .5, .05], [lx, .25, lz], '#222'));
        box(g, [.8, .12, .5], [0, .55, 0], '#2a2a2a', 0, { cast: true });
        box(g, [.7, .04, .4], [0, .62, 0], '#ff5a1a', .9);
        for (let i = 0; i < 4; i += 1) {
          const puff = box(g, [.22, .22, .22], [0, .8, 0], '#e6e6e6', 0, { opacity: .55 });
          smokes.push({ puff, phase: i / 4 });
        }
      });
      // 兔子燈籠
      const rabbits = [];
      [[roundabout.x + 2.2, roundabout.z + 2], [roundabout.x - 2.2, roundabout.z + 2], [gate.x + 1.5, gate.z - 1.5], [plaza.x - 2, plaza.z + 2]].forEach(([x, z]) => {
        const g = group(root, [x, groundHeightAt(x, z), z]);
        box(g, [.02, .9, .02], [0, .45, 0], '#7a4a24');
        rabbits.push(box(g, [.4, .3, .5], [0, 1.0, 0], rabbitGlow));
        box(g, [.08, .26, .06], [-.08, 1.27, .15], rabbitGlow);
        box(g, [.08, .26, .06], [.08, 1.27, .15], rabbitGlow);
        box(g, [.06, .06, .02], [0, 1.02, .26], '#f06a8a');
      });
      updates.push((delta, night, t) => {
        moon.material.opacity = night;
        halo.material.opacity = night * .18;
        smokes.forEach((s) => {
          const k = (t * .35 + s.phase) % 1;
          s.puff.position.set(Math.sin(k * 6) * .15, .8 + k * 2.2, 0);
          s.puff.scale.setScalar(.6 + k * 1.6);
          s.puff.material = mat('#e6e6e6', 0, { opacity: Math.round((1 - k) * 10) / 20 + .05 });
        });
      });
      return updates;
    },
  };

  let current = null;
  let updates = [];
  let obstacleBoxes = [];
  let mode = 'auto';
  let lastDateKey = '';
  // 不會動的裝飾依材質合併成少數幾個網格，減少每格的繪製次數
  function mergeStatic() {
    root.updateMatrixWorld(true);
    const buckets = new Map();
    const remove = [];
    root.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isPoints) return;
      for (let p = o.parent; p && p !== root; p = p.parent) if (p.userData.dynamic) return;
      if (o.material.map) return;
      const geometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      Object.keys(geometry.attributes).forEach((name) => { if (!['position', 'normal', 'uv'].includes(name)) geometry.deleteAttribute(name); });
      geometry.applyMatrix4(o.matrixWorld);
      if (!buckets.has(o.material)) buckets.set(o.material, []);
      buckets.get(o.material).push(geometry);
      remove.push(o);
    });
    remove.forEach((o) => o.parent.remove(o));
    buckets.forEach((geometries, material) => {
      const merged = mergeGeometries(geometries, false);
      geometries.forEach((g) => g.dispose());
      if (!merged) return;
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = true;
      root.add(mesh);
    });
  }
  function clear() {
    root.children.slice().forEach((child) => {
      root.remove(child);
      child.traverse?.((o) => { if (o.geometry && !o.geometry.parameters?.width) o.geometry.dispose?.(); });
    });
    updates = [];
    obstacleBoxes = [];
  }
  function apply(festival) {
    if (festival?.id === current?.id) return false;
    clear();
    current = festival;
    glowMats = [];
    lanternGlow = null;
    pumpkinGlow = null;
    if (festival) {
      updates = BUILD[festival.id]?.() ?? [];
      obstacleBoxes = extractPropObstacles(THREE, root, { ignorePolygon: lakePolygon });
      mergeStatic();
      const mats = glowMats;
      updates.push((delta, night) => mats.forEach((m) => { m.emissiveIntensity = m.userData.glow.base + night * m.userData.glow.gain; }));
    }
    crowd?.setAccessory?.(festival ? HATS[festival.id] : null);
    onObstacleChange?.(obstacleBoxes);
    return true;
  }

  return {
    get current() { return current; },
    get mode() { return mode; },
    getObstacles() { return obstacleBoxes; },
    setMode(next, dateKey) {
      mode = next;
      return apply(next === 'auto' ? festivalOn(dateKey ?? lastDateKey) : FESTIVALS.find((f) => f.id === next) ?? null);
    },
    // 依日期自動判斷；回傳 true 表示節日換了
    sync(dateKey) {
      lastDateKey = dateKey;
      if (mode !== 'auto') return false;
      return apply(festivalOn(dateKey));
    },
    update(delta, t, night) { updates.forEach((fn) => fn(delta, night, t)); },
  };
}
