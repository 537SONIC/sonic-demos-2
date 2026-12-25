// 元智 3D 校園實驗室：爆笑事件系統（2026-10-23 Sonic 指示）。
// 開啟時每隔一兩分鐘，校園某處會冒出一件莫名其妙的事；也可以在「事件」選單直接觸發。
// 一次只發生一件，每件約半分鐘，結束後道具會收回。所有角色與道具都是原創的體素造型。
import { createAlpaca } from './rig.js';

export const EVENTS = [
  { id: 'aliens', name: '外星人來訪', blurb: '運動場上空出現飛碟，三個外星人沿著光束下來打招呼。', duration: 34 },
  { id: 'monster', name: '巨獸在校門口喝茶', blurb: '一隻紫色巨獸坐在校門口的名牌旁慢慢喝茶，林蔭大道整個塞住了。', duration: 38 },
  { id: 'rock', name: '屋頂搖滾演唱會', blurb: '有樂團爬上屋頂開唱，探照燈亂掃，樓下的人跟著跳。', duration: 38 },
  { id: 'dance', name: '學生快閃跳舞', blurb: '一群學生突然在廣場圍成一圈跳起整齊的舞，頭上還飄著一顆迪斯可球。', duration: 32 },
  { id: 'onsen', name: '猴子泡溫泉', blurb: '戲綠塘冒出熱氣，一群獼猴頂著毛巾泡溫泉。', duration: 38 },
  { id: 'proposal', name: '告白成功', blurb: '圓環邊有人單膝下跪告白，對方答應了，兩人頭上冒出愛心，旁邊同學一起鼓掌。', duration: 26 },
  { id: 'alpacas', name: '草泥馬大隊過馬路', blurb: '八隻草泥馬排隊慢慢穿過林蔭大道，車子只好停下來等。', duration: 32 },
];

export function createEvents({ THREE, scene, spots, roofs, campus, onStart, onEnd, onObstacleChange = null }) {
  const gyAt = (x, z) => campus?.groundHeightAt?.(x, z) ?? 0;
  const mats = new Map();
  const mat = (color, glow = 0, opacity = 1) => {
    const key = `${color}|${glow}|${opacity}`;
    if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: .7, emissive: glow ? color : '#000000', emissiveIntensity: glow, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
    return mats.get(key);
  };
  const geo = new Map();
  const box = (parent, size, pos, color, glow = 0, opacity = 1) => {
    const key = size.join(',');
    if (!geo.has(key)) geo.set(key, new THREE.BoxGeometry(...size));
    const m = new THREE.Mesh(geo.get(key), typeof color === 'string' ? mat(color, glow, opacity) : color);
    m.position.set(...pos);
    m.castShadow = opacity >= 1;
    parent.add(m);
    return m;
  };
  const group = (parent, pos = [0, 0, 0]) => {
    const g = new THREE.Group();
    g.position.set(...pos);
    parent.add(g);
    return g;
  };
  // 和校園學生一樣大小的小人，手腳可以擺動
  function person(parent, pos, { shirt = '#2f6fd1', pants = '#27324a', skin = '#e9b88a', hair = '#1d1714', scale = 1 } = {}) {
    const g = group(parent, pos);
    g.scale.setScalar(scale);
    const legs = [-1, 1].map((s) => { const p = group(g, [s * .07, .36, 0]); box(p, [.1, .34, .11], [0, -.17, 0], pants); return p; });
    const body = group(g, [0, .36, 0]);
    box(body, [.3, .36, .2], [0, .19, 0], shirt);
    const arms = [-1, 1].map((s) => { const p = group(body, [s * .2, .34, 0]); box(p, [.08, .3, .09], [0, -.15, 0], skin); return p; });
    const head = group(body, [0, .5, 0]);
    box(head, [.22, .22, .22], [0, 0, 0], skin);
    box(head, [.24, .09, .24], [0, .13, -.01], hair);
    box(head, [.03, .04, .01], [-.05, .02, .115], '#1d1714');
    box(head, [.03, .04, .01], [.05, .02, .115], '#1d1714');
    return { g, legs, arms, body, head };
  }
  function heart(parent, pos, s = 1) {
    const g = group(parent, pos);
    const a = box(g, [.6 * s, .6 * s, .2 * s], [-.22 * s, 0, 0], '#ff4f86', .6);
    a.rotation.z = .78;
    const b = box(g, [.6 * s, .6 * s, .2 * s], [.22 * s, 0, 0], '#ff4f86', .6);
    b.rotation.z = -.78;
    return g;
  }
  const SHIRTS = ['#e85d3a', '#2f6fd1', '#f2f0ea', '#3a8f5c', '#f2b632', '#7b5bc4', '#d64f7c', '#4fb3c9'];

  // ---------- 各事件的劇本：build() 建立道具，回傳 { update(t, k), focus, obstacles? }；t＝經過秒數，k＝0–1 進度 ----------
  const SCRIPTS = {
    aliens(root) {
      const c = spots.track;
      const ufo = group(root, [c.x, 30, c.z]);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, .6, 20), mat('#b8c0cc', .05));
      ufo.add(disc);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#8fffc0', .6, .7));
      dome.position.y = .3;
      ufo.add(dome);
      const lightsRing = Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return box(ufo, [.3, .2, .3], [Math.cos(a) * 3.3, -.1, Math.sin(a) * 3.3], i % 2 ? '#ffe14a' : '#5affc8', 1.4);
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.9, 3.0, 1, 18, 1, true), new THREE.MeshBasicMaterial({ color: '#9effc8', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
      root.add(beam);
      const aliens = [0, 1, 2].map((i) => {
        const g = group(root, [c.x + (i - 1) * .9, 0, c.z]);
        g.visible = false;
        const legs = [-1, 1].map((s) => box(g, [.1, .28, .1], [s * .08, .14, 0], '#5ccf5a'));
        box(g, [.32, .34, .22], [0, .45, 0], '#5ccf5a');
        const arms = [-1, 1].map((s) => { const p = group(g, [s * .2, .58, 0]); box(p, [.07, .3, .07], [0, -.15, 0], '#5ccf5a'); return p; });
        const head = group(g, [0, .86, 0]);
        box(head, [.46, .38, .38], [0, 0, 0], '#6ee06a');
        [-1, 1].forEach((s) => { box(head, [.14, .16, .02], [s * .11, .02, .2], '#111'); box(head, [.04, .04, .01], [s * .09, .06, .212], '#fff'); });
        box(head, [.03, .22, .03], [0, .3, 0], '#5ccf5a');
        box(head, [.08, .08, .08], [0, .43, 0], '#ffe14a', 1.2);
        return { g, legs, arms, phase: i * 1.3 };
      });
      return {
        focus: { x: c.x, y: 4.5, z: c.z, span: 20 },
        dynamicObstacles: () => aliens.filter((a) => a.g.visible && a.g.position.y < 1.2).map((a) => ({ x: a.g.position.x, z: a.g.position.z, r: .42 })),
        update(t, k) {
          const hover = t < 4 ? 30 - t * 5.2 : t > 30 ? 9.2 + (t - 30) * 8 : 9.2 + Math.sin(t * 1.4) * .3;
          ufo.position.set(c.x + (t > 30 ? (t - 30) * 6 : 0), hover, c.z);
          ufo.rotation.y = t * 1.6;
          lightsRing.forEach((l, i) => { l.visible = Math.floor(t * 6 + i) % 2 === 0; });
          const beamOn = t > 4.5 && t < 29;
          beam.material.opacity = beamOn ? .22 + Math.sin(t * 6) * .06 : 0;
          beam.scale.y = hover - .3;
          beam.position.set(ufo.position.x, (hover - .3) / 2, c.z);
          aliens.forEach((a, i) => {
            const down = Math.min(1, Math.max(0, (t - 5 - i * .8) / 2.5));
            const up = Math.min(1, Math.max(0, (t - 25 + i * .5) / 2.5));
            a.g.visible = t > 5 + i * .8 && up < 1;
            const y = (1 - down) * 8 + up * 8;
            const walk = t > 8 && t < 25;
            a.g.position.set(c.x + (i - 1) * 1.2 + (walk ? Math.sin(t * .6 + a.phase) * 2.2 : 0), y, c.z + 1.4 + (walk ? Math.cos(t * .5 + a.phase) * 1.6 : 0));
            a.g.rotation.y = walk ? Math.sin(t * .6 + a.phase) : 0;
            a.legs.forEach((l, s) => { l.rotation.x = walk ? Math.sin(t * 9 + s * Math.PI) * .5 : 0; });
            a.arms[1].rotation.z = Math.sin(t * 8 + a.phase) * .6 - 2.4; // 揮手
            a.arms[0].rotation.x = walk ? Math.sin(t * 9) * .5 : 0;
          });
        },
      };
    },
    monster(root) {
      const c = spots.gate;
      const mgy = gyAt(c.x + .2, c.z - 1.6);
      const m = group(root, [c.x + .2, mgy, c.z - 1.6]);
      const purple = '#7b4fc4';
      const belly = '#c9b2f0';
      box(m, [3.4, 2.6, 2.8], [0, 1.3, 0], purple);
      box(m, [2.2, 2.0, .2], [0, 1.2, 1.42], belly);
      [-1, 1].forEach((s) => { box(m, [1.0, .8, 1.6], [s * 1.2, .4, 1.3], purple); box(m, [.9, .2, .5], [s * 1.2, .1, 2.2], '#f2f0ea'); });
      const head = group(m, [0, 3.0, .3]);
      box(head, [2.4, 1.8, 2.0], [0, .8, 0], purple);
      box(head, [1.6, .6, .8], [0, .4, 1.1], '#9a72d8');
      [-1, 1].forEach((s) => { box(head, [.42, .5, .1], [s * .55, 1.15, 1.02], '#ffffff'); box(head, [.2, .28, .11], [s * .55, 1.1, 1.06], '#1a1030'); });
      const cheeks = [-1, 1].map((s) => box(head, [.3, .16, .05], [s * .85, .7, 1.03], '#ff8ab4'));
      for (let i = 0; i < 5; i += 1) box(m, [.4, .55, .4], [0, 2.5 - i * .5, -1.5 - i * .05], '#ff8a2a').rotation.x = .5;
      const tail = group(m, [0, .4, -1.4]);
      box(tail, [.9, .7, 2.4], [0, 0, -1.1], purple);
      const arm = group(m, [1.7, 2.1, .6]);
      box(arm, [.7, 1.4, .7], [0, -.5, .3], purple);
      const cup = group(arm, [0, -1.0, 1.0]);
      box(cup, [.7, .55, .7], [0, 0, 0], '#ffffff');
      box(cup, [.6, .05, .6], [0, .26, 0], '#7a4a24');
      box(cup, [.18, .3, .1], [.42, 0, 0], '#ffffff');
      const steam = Array.from({ length: 4 }, (_, i) => box(cup, [.16, .16, .16], [0, .5, 0], '#ffffff', 0, .55));
      const leftArm = group(m, [-1.7, 2.1, .6]);
      box(leftArm, [.7, 1.4, .7], [0, -.5, .2], purple);
      const saucer = box(leftArm, [.9, .08, .9], [0, -1.15, .7], '#ffffff');
      const honks = Array.from({ length: 4 }, (_, i) => {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 128, 64);
        ctx.fillStyle = '#d4202e';
        ctx.font = '800 40px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('叭叭！', 64, 34);
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
        sprite.scale.set(1.4, .7, 1);
        root.add(sprite);
        return { sprite, z: c.z - 4 - i * 3.2, side: i % 2 ? 1 : -1 };
      });
      const rise = (t) => Math.min(1, t / 2.5);
      return {
        focus: { x: c.x, y: mgy + 3, z: c.z - 1, span: 16 },
        obstacles: [{ x: c.x, z: c.z - 1.6, r: 3.6 }],
        walkerObstacles: [{ x: c.x + .2, z: c.z - 1.4, hw: 1.85, hd: 1.95 }],
        traffic: true,
        update(t) {
          const k = rise(t) * (t > 34 ? Math.max(0, 1 - (t - 34) / 3) : 1);
          m.scale.setScalar(Math.max(.01, k));
          const sip = (t % 6) < 1.6;
          arm.rotation.x = sip ? -1.3 : -.2;
          arm.rotation.z = sip ? .5 : 0;
          head.rotation.x = sip ? -.15 : Math.sin(t * .6) * .05;
          head.rotation.z = Math.sin(t * .5) * .06;
          cheeks.forEach((ch) => { ch.visible = sip; });
          steam.forEach((s, i) => { const q = (t * .6 + i / 4) % 1; s.position.set(Math.sin(q * 7) * .1, .4 + q * 1.4, 0); s.scale.setScalar(.5 + q); });
          saucer.rotation.y = t * .3;
          tail.rotation.y = Math.sin(t * 1.3) * .35;
          honks.forEach((h, i) => {
            const hx = c.x + h.side * 1.2;
            h.sprite.visible = t > 3 && t < 33 && Math.floor(t * 1.5 + i) % 3 === 0;
            h.sprite.position.set(hx, gyAt(hx, h.z) + 1.6 + Math.sin(t * 8 + i) * .1, h.z);
          });
        },
      };
    },
    rock(root) {
      // 找一塊夠平、不是玻璃的屋頂：在舞台四角與中心往下打射線，高度差要小於 0.3
      const caster = new THREE.Raycaster();
      caster.camera = new THREE.PerspectiveCamera(); // 建物名牌是 Sprite，射線檢查需要一台相機
      const down = new THREE.Vector3(0, -1, 0);
      const solids = [campus.v9.root];
      const probe = (x, z, top) => {
        caster.set(new THREE.Vector3(x, top, z), down); // 從屋頂上方一點點往下打，避開天上的雲
        const hit = caster.intersectObjects(solids, true).find((h) => !h.object.isSprite && h.object.visible);
        return hit && !hit.object.material?.transparent ? hit.point.y : null;
      };
      const placeOn = (roof) => {
        // 舞台朝向最接近「面向校園中心」的正方位，放在屋頂中央；舞台寬 3.6 要放得下
        const raw = Math.atan2(-roof.x, -roof.z);
        const face = Math.round(raw / (Math.PI / 2)) * (Math.PI / 2);
        const along = Math.abs(Math.sin(face)) > .5 ? roof.d : roof.w; // 舞台寬度方向的屋頂長度
        if (along < 3.9) return null;
        // 屋頂不一定是完整矩形：中心放不下就往四個方向挪一公尺再試
        for (const [ox, oz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const x = roof.x + ox;
          const z = roof.z + oz;
          const ys = [[0, 0], [1.7, .9], [-1.7, .9], [1.7, -.9], [-1.7, -.9]].map(([dx, dz]) => probe(x + Math.cos(face) * dx + Math.sin(face) * dz, z - Math.sin(face) * dx + Math.cos(face) * dz, roof.y + 1.5));
          if (ys.every((y) => y !== null) && Math.max(...ys) - Math.min(...ys) <= .3) return { roof, face, edge: 0, x, z, y: Math.max(...ys) };
        }
        return null;
      };
      const spot = roofs.filter((r) => r.y > 3.5 && r.y < 8.5)
        .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))
        .reduce((found, r) => found ?? placeOn(r), null)
        ?? { roof: roofs[0], face: 0, edge: 0, x: roofs[0].x, z: roofs[0].z, y: roofs[0].y };
      const { roof, edge } = spot;
      const faceAngle = spot.face;
      const stage = group(root, [spot.x, spot.y, spot.z]);
      // 演唱會期間先收起這棟樓的名牌，免得擋住樂團
      const hiddenTags = [];
      const world = new THREE.Vector3();
      scene.traverse((o) => { if (o.isSprite && o.visible && o.getWorldPosition(world) && Math.hypot(world.x - roof.x, world.z - roof.z) < 7) { o.visible = false; hiddenTags.push(o); } });
      stage.rotation.y = faceAngle;
      box(stage, [3.6, .25, 2.2], [0, .12, 0], '#1d1d22');
      box(stage, [3.6, 1.6, .12], [0, .9, -1.05], '#2a1240');
      [-1.6, 1.6].forEach((x) => { box(stage, [.5, .8, .4], [x, .65, -.7], '#111'); box(stage, [.36, .36, .02], [x, .7, -.49], '#444'); });
      const players = [
        person(stage, [-.9, .25, 0], { shirt: '#111111', hair: '#e2342b', scale: 1.4 }),
        person(stage, [0, .25, .3], { shirt: '#f2f0ea', hair: '#f2c94c', scale: 1.4 }),
        person(stage, [.9, .25, 0], { shirt: '#3a8f5c', hair: '#1d1714', scale: 1.4 }),
      ];
      [players[0], players[2]].forEach((p, i) => {
        const guitar = group(p.body, [0, .2, .14]);
        box(guitar, [.32, .18, .05], [0, 0, 0], i ? '#2f6fd1' : '#d4202e');
        box(guitar, [.5, .04, .03], [.3, .08, 0], '#7a4a24').rotation.z = .3;
      });
      const drum = group(stage, [0, .25, -.55]);
      box(drum, [.5, .35, .5], [0, .18, 0], '#e2342b');
      box(drum, [.3, .2, .3], [.45, .4, 0], '#d8d8d8');
      const spots = [0, 1, 2, 3].map((i) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: ['#ff3b9a', '#3bd1ff', '#ffe14a', '#8a5aff'][i], transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false }));
        cone.geometry.translate(0, -4.5, 0);
        const holder = group(stage, [-1.5 + i, 1.6, -.9]);
        holder.add(cone);
        return holder;
      });
      const notes = Array.from({ length: 8 }, (_, i) => box(root, [.18, .3, .05], [0, 0, 0], ['#ffe14a', '#ff3b9a', '#3bd1ff'][i % 3], .9));
      const fans = Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI - Math.PI / 2;
        const dist = Math.max(roof.w, roof.d) / 2 + 2.2;
        const fx = roof.x + Math.sin(faceAngle) * dist + Math.cos(a) * 1.8;
        const fz = roof.z + Math.cos(faceAngle) * dist + Math.sin(a) * 1.8;
        const fgy = gyAt(fx, fz);
        const p = person(root, [fx, fgy, fz], { shirt: SHIRTS[i % SHIRTS.length] });
        p.g.rotation.y = faceAngle + Math.PI;
        return { ...p, fgy };
      });
      return {
        dispose() { hiddenTags.forEach((o) => { o.visible = true; }); },
        focus: { x: spot.x + Math.sin(faceAngle) * 2, y: spot.y + .6, z: spot.z + Math.cos(faceAngle) * 2, face: faceAngle, span: 13, lift: .35 },
        walkerObstacles: fans.map((f) => ({ x: f.g.position.x, z: f.g.position.z, r: .34 })),
        update(t) {
          players.forEach((p, i) => {
            p.g.position.y = .25 + Math.abs(Math.sin(t * 7 + i)) * .2;
            p.head.rotation.x = Math.sin(t * 14 + i) * .35;
            p.arms[1].rotation.x = -1.2 + Math.sin(t * 16 + i) * .5;
            p.arms[0].rotation.x = -.9;
          });
          spots.forEach((s, i) => { s.rotation.set(Math.sin(t * 1.3 + i) * .7 + .4, 0, Math.cos(t * 1.1 + i * 2) * .7); });
          notes.forEach((n, i) => {
            const q = (t * .4 + i / 8) % 1;
            const a = i * .8;
            n.position.set(spot.x + Math.cos(a) * (1 + q * 2), spot.y + 1 + q * 4, spot.z + Math.sin(a) * (1 + q * 2));
            n.rotation.z = Math.sin(t * 3 + i) * .4;
            n.visible = q < .9;
          });
          fans.forEach((f, i) => {
            f.g.position.y = f.fgy + Math.abs(Math.sin(t * 6 + i * .7)) * .25;
            f.arms.forEach((arm) => { arm.rotation.x = Math.PI + Math.sin(t * 6 + i) * .3; });
          });
        },
      };
    },
    dance(root) {
      const c = { x: spots.plaza.x + 4.2, z: spots.plaza.z - .6 }; // 廣場中央有招牌，舞圈挪到旁邊的草地
      const dancers = Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const p = person(root, [c.x + Math.cos(a) * 2.4, 0, c.z + Math.sin(a) * 2.4], { shirt: SHIRTS[i % SHIRTS.length], hair: i % 3 ? '#1d1714' : '#7a4a24' });
        p.g.rotation.y = -a - Math.PI / 2;
        return { ...p, a };
      });
      const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 1), new THREE.MeshStandardMaterial({ color: '#d8dde6', metalness: .9, roughness: .15, flatShading: true, emissive: '#666b7a', emissiveIntensity: .4 }));
      ball.position.set(c.x, 4, c.z);
      root.add(ball);
      const sparkles = Array.from({ length: 16 }, (_, i) => box(root, [.08, .08, .08], [0, 0, 0], ['#ff3b9a', '#3bd1ff', '#ffe14a', '#7dff8a'][i % 4], 1.6));
      return {
        focus: { x: c.x, y: 1, z: c.z },
        walkerObstacles: [{ x: c.x, z: c.z, r: 2.85 }],
        update(t) {
          const beat = t * 4;
          const move = Math.floor(t / 4) % 4; // 每 4 秒換一個動作
          dancers.forEach((d, i) => {
            const k = Math.sin(beat * Math.PI);
            const ring = 2.4 + (move === 3 ? Math.sin(t * 2) * .6 : 0);
            const a = d.a + (move === 2 ? t * .6 : 0);
            d.g.position.set(c.x + Math.cos(a) * ring, move === 1 ? Math.abs(k) * .35 : 0, c.z + Math.sin(a) * ring);
            d.g.rotation.y = -a - Math.PI / 2 + (move === 0 ? Math.sin(t * 3) * .8 : 0);
            d.arms[0].rotation.x = move === 1 ? Math.PI : Math.PI * .6 + k * .6;
            d.arms[1].rotation.x = move === 1 ? Math.PI : Math.PI * .6 - k * .6;
            d.arms[0].rotation.z = move === 3 ? -1.2 : 0;
            d.arms[1].rotation.z = move === 3 ? 1.2 : 0;
            d.legs[0].rotation.x = move === 0 ? k * .4 : 0;
            d.legs[1].rotation.x = move === 0 ? -k * .4 : 0;
            d.body.rotation.z = move === 2 ? Math.sin(t * 4 + i) * .2 : 0;
          });
          ball.rotation.y = t * 1.5;
          sparkles.forEach((s, i) => {
            const a = t * 1.2 + i * .4;
            s.position.set(c.x + Math.cos(a) * (1 + (i % 4) * .9), 1.5 + ((t * .7 + i * .3) % 3), c.z + Math.sin(a) * (1 + (i % 4) * .9));
          });
        },
      };
    },
    onsen(root) {
      const c = spots.pond;
      const monkeys = Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2;
        const rx = Math.min(1.6, c.spanX * .28);
        const rz = Math.min(1.2, c.spanZ * .28);
        const g = group(root, [c.x + Math.cos(a) * rx, -.05, c.z + Math.sin(a) * rz]);
        g.rotation.y = -a + Math.PI / 2;
        box(g, [.5, .4, .45], [0, .2, 0], '#8a6a4a');
        const head = group(g, [0, .55, .05]);
        box(head, [.38, .34, .34], [0, 0, 0], '#9a7856');
        box(head, [.26, .22, .05], [0, -.02, .17], '#e07a6a');
        [-1, 1].forEach((s) => box(head, [.07, .03, .02], [s * .06, .02, .2], '#2a1a12'));
        box(head, [.36, .08, .3], [0, .21, 0], '#ffffff');
        box(head, [.24, .06, .22], [0, .27, 0], '#ffffff');
        return { g, head, phase: i * .9 };
      });
      const bucket = group(root, [c.x, .1, c.z]);
      box(bucket, [.3, .22, .3], [0, 0, 0], '#b07a46');
      box(bucket, [.04, .3, .04], [.17, .1, 0], '#b07a46');
      const steam = Array.from({ length: 16 }, (_, i) => box(root, [.3, .3, .3], [0, 0, 0], '#ffffff', 0, .2));
      const signCanvas = document.createElement('canvas');
      signCanvas.width = 256;
      signCanvas.height = 96;
      const sctx = signCanvas.getContext('2d');
      sctx.fillStyle = '#f4ead2';
      sctx.fillRect(0, 0, 256, 96);
      sctx.fillStyle = '#b3261e';
      sctx.font = '800 54px "Noto Sans TC", sans-serif';
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      sctx.fillText('♨ 溫泉', 128, 52);
      const tex = new THREE.CanvasTexture(signCanvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .6), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide }));
      sign.position.set(c.x + c.spanX / 2 + .4, 1.4, c.z);
      sign.rotation.y = -Math.PI / 2;
      root.add(sign);
      box(root, [.08, 1.2, .08], [c.x + c.spanX / 2 + .4, .6, c.z], '#7a4a24');
      return {
        focus: { x: c.x, y: .5, z: c.z },
        walkerObstacles: [{ x: c.x + c.spanX / 2 + .4, z: c.z, r: .28 }],
        update(t) {
          monkeys.forEach((m) => { m.g.position.y = -.05 + Math.sin(t * 1.2 + m.phase) * .03; m.head.rotation.z = Math.sin(t * .7 + m.phase) * .15; });
          bucket.position.x = c.x + Math.sin(t * .3) * .5;
          bucket.rotation.y = t * .4;
          steam.forEach((s, i) => {
            const q = (t * .25 + i / 16) % 1;
            const a = i * 2.4;
            s.position.set(c.x + Math.cos(a) * (c.spanX * .3) * (1 - q * .3), .2 + q * 2.6, c.z + Math.sin(a) * (c.spanZ * .3));
            s.scale.setScalar((.5 + q * 1.2) * (1 - q * .6));
          });
        },
      };
    },
    proposal(root) {
      const c = spots.roundabout;
      const base = { x: c.x + 3.6, z: c.z + 1.6 };
      const a = person(root, [base.x - .5, 0, base.z], { shirt: '#2f6fd1' });
      const b = person(root, [base.x + .5, 0, base.z], { shirt: '#f2b6c6', hair: '#3a2416' });
      a.g.rotation.y = Math.PI / 2;
      b.g.rotation.y = -Math.PI / 2;
      const ring = group(a.arms[1], [0, -.32, .08]);
      box(ring, [.12, .1, .12], [0, 0, 0], '#d4202e');
      box(ring, [.05, .05, .05], [0, .08, 0], '#ffe14a', 1.2);
      const friends = Array.from({ length: 7 }, (_, i) => {
        const ang = (i / 7) * Math.PI * 2;
        const p = person(root, [base.x + Math.cos(ang) * 2.1, 0, base.z + Math.sin(ang) * 2.1], { shirt: SHIRTS[i % SHIRTS.length] });
        p.g.rotation.y = -ang - Math.PI / 2;
        return p;
      });
      const hearts = Array.from({ length: 9 }, (_, i) => heart(root, [0, -9, 0], .28 + (i % 3) * .08));
      return {
        focus: { x: base.x, y: .8, z: base.z },
        walkerObstacles: [{ x: base.x, z: base.z, r: 2.45 }],
        update(t) {
          // 0–6 秒：走近；6–11 秒：單膝下跪遞戒指；11 秒後：答應、跳起來、冒愛心、大家鼓掌
          const kneel = t > 6;
          const yes = t > 11;
          a.legs[0].rotation.x = kneel ? -1.4 : 0;
          a.legs[1].rotation.x = kneel ? .2 : 0;
          a.g.position.y = kneel ? -.14 : 0;
          a.arms[1].rotation.x = kneel ? -1.4 : 0;
          ring.visible = kneel;
          b.arms[0].rotation.x = t > 6 && !yes ? -2.4 : 0;
          b.arms[1].rotation.x = t > 6 && !yes ? -2.4 : 0;
          b.head.rotation.x = t > 6 && !yes ? .3 : 0;
          if (yes) {
            const hop = Math.abs(Math.sin((t - 11) * 6)) * .3;
            b.g.position.y = hop;
            b.arms[0].rotation.x = Math.PI;
            b.arms[1].rotation.x = Math.PI;
            if (t > 13) { a.legs.forEach((l) => { l.rotation.x = 0; }); a.g.position.y = Math.abs(Math.sin((t - 13) * 6)) * .25; }
          }
          friends.forEach((f, i) => {
            const clap = yes ? Math.sin(t * 16 + i) * .35 : 0;
            f.arms[0].rotation.set(-1.2, 0, -.4 + clap);
            f.arms[1].rotation.set(-1.2, 0, .4 - clap);
            f.g.position.y = yes ? Math.abs(Math.sin(t * 5 + i)) * .12 : 0;
          });
          hearts.forEach((h, i) => {
            if (!yes) { h.visible = false; return; }
            const q = ((t - 11) * .35 + i / 9) % 1;
            h.visible = true;
            h.position.set(base.x + Math.sin(i * 2.1) * .6, 1.4 + q * 3, base.z + Math.cos(i * 2.1) * .3);
            h.scale.setScalar(1 - q * .5);
            h.rotation.y = t + i;
          });
        },
      };
    },
    alpacas(root) {
      const b = spots.boulevard;
      const z = (b.z0 + b.z1) / 2;
      const herd = Array.from({ length: 8 }, (_, i) => {
        const al = createAlpaca(THREE, { id: 'alpaca-herd', name: '草泥馬' });
        al.object.scale.setScalar(.55);
        al.object.rotation.y = Math.PI / 2;
        root.add(al.object);
        al.setMode('walk', 1);
        return { al, offset: i * 1.25 };
      });
      const startX = b.x - 7;
      return {
        focus: { x: b.x, y: gyAt(b.x, z) + 1, z },
        obstacles: [{ x: b.x - .9, z, r: 2.4 }, { x: b.x + .9, z, r: 2.4 }],
        dynamicObstacles: () => herd.filter((h) => h.al.object.visible).map((h) => ({ x: h.al.object.position.x, z: h.al.object.position.z, r: .48 })),
        traffic: true,
        update(t, k, delta) {
          herd.forEach(({ al, offset }) => {
            const x = startX + t * .45 - offset;
            const az = z + Math.sin(offset * 3) * .3;
            al.object.position.set(x, gyAt(x, az), az);
            al.locomote(delta * .45, .55);
            al.update(delta);
            al.object.visible = x > startX - .5;
          });
        },
      };
    },
  };

  const root = new THREE.Group();
  root.name = 'campus-events';
  scene.add(root);
  let active = null;
  let enabled = true;
  let timer = 22;
  function stop() {
    if (!active) return;
    active.script.dispose?.();
    root.clear();
    campus.setObstacles?.([]);
    const ended = active.event;
    active = null;
    onObstacleChange?.([]);
    onEnd?.(ended);
  }
  function trigger(id) {
    stop();
    const event = EVENTS.find((e) => e.id === id) ?? EVENTS[Math.floor(Math.random() * EVENTS.length)];
    const script = SCRIPTS[event.id](root);
    active = { event, script, t: 0 };
    campus.setObstacles?.(script.obstacles ?? []);
    onObstacleChange?.(script.walkerObstacles ?? []);
    onStart?.(event, script);
    return event;
  }
  return {
    list: EVENTS,
    get current() { return active?.event ?? null; },
    get focus() { return active?.script.focus ?? null; },
    get wantsTraffic() { return Boolean(active?.script.traffic); },
    get enabled() { return enabled; },
    getStaticObstacles() { return active?.script.walkerObstacles ?? []; },
    getDynamicObstacles() { return active?.script.dynamicObstacles?.() ?? []; },
    setEnabled(on) { enabled = on; timer = on ? 15 : timer; },
    trigger,
    stop,
    update(delta) {
      if (active) {
        active.t += delta;
        active.script.update(active.t, active.t / active.event.duration, delta);
        if (active.t >= active.event.duration) {
          stop();
          timer = 55 + Math.random() * 55;
        }
        return;
      }
      if (!enabled) return;
      timer -= delta;
      if (timer <= 0) trigger();
    },
  };
}
