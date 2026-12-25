import { mapPoint } from './campus-map.js';
import { mergeBuildingGroup } from './campus-collision.js';

// 元智二館：暖米灰石材磁磚八角環狀七層教學樓、南北雙圓柱凹入式正門與多角凸窗、東西突出服務核、內院 45 度旋轉方核與屋頂光電板。
// 參考依據：
// - round2_20261111/refs_round2/20_20261111_街景_二館南向雙圓柱凹入正門與右側餐飲亭_2011-11.jpg
// - round2_20261111_街景_二館南門與思新石及餐飲亭（23_20261111）：七樓頂層一排小方窗、1–3F 雙圓柱挑空凹門廳、4–5F 多角形凸窗、寬大階梯與兩側矮花台植栽
// - refs/09_20261018_空拍_五館圖書館與圓環草坪.png（右上角可見二館暖米灰色外牆、頂層小方窗帶與屋頂突出電梯核）
// - refs/01_20261014_115-6行政會議p135_環校道路車行方向.png、refs/07_20261018_衛星圖_校園中段.png（中庭 45 度旋轉方形核心、十字連廊與八角屋頂太陽能板）
export function makeBuilding2(deps) {
  const { THREE, scene, palette, box, cylinder, buildingTag } = deps;
  const group = new THREE.Group();
  group.name = 'yuan-ze-building-2-octagonal-courtyard';

  const [cx, cz] = mapPoint(753, 521);
  const beigeWall = new THREE.MeshStandardMaterial({ color: '#cdc5b6', roughness: .86 });
  const beigeShade = new THREE.MeshStandardMaterial({ color: '#aba293', roughness: .9 });
  const frameWarm = new THREE.MeshStandardMaterial({ color: '#6b6358', roughness: .78 });
  const solarDark = new THREE.MeshStandardMaterial({ color: '#1d3244', roughness: .35, metalness: .28 });
  const glass = palette.window;

  const podiumH = .26;
  const H = 5.72; // 地上七層（與三館 5.6、一館 5.05 比例協調）
  const floorRise = .74;
  const ringR = 2.24; // 八角各段中心半徑（外緣約 2.66）
  const segLen = 2.18;
  const segDepth = .84;

  // 底部八角基座盤（封閉地面外框，確保尋路與碰撞緊貼八角本體）
  const basePlate = cylinder(group, 2.74, 2.78, podiumH, 8, [cx, podiumH * .5, cz], beigeShade);
  basePlate.rotation.y = Math.PI / 8;

  // ---------- 1. 八角環體：區分南北正背門凹入面（i = 2 南、i = 6 北）與其餘六段標準教學立面 ----------
  for (let i = 0; i < 8; i += 1) {
    const angle = i * (Math.PI / 4); // 0=東(+X), 2=南(+Z), 4=西(-X), 6=北(-Z)
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const rotY = -angle + Math.PI / 2;
    const isPortal = (i === 2 || i === 6);

    const localToWorld = (lx, lz) => [
      cx + cos * lz - sin * lx,
      cz + sin * lz + cos * lx,
    ];

    if (!isPortal) {
      // 標準八角段（1–6F 退縮窗帶＋7F 頂層整排小方窗）
      const [sx, sz] = localToWorld(0, ringR);
      box(group, [segLen, H - podiumH, segDepth], [sx, podiumH + (H - podiumH) * .5, sz], beigeWall).rotation.y = rotY;
      box(group, [segLen + .14, .18, segDepth + .14], [sx, H + .09, sz], palette.roof, false).rotation.y = rotY;

      for (let lv = 0; lv < 6; lv += 1) {
        const wy = podiumH + .44 + lv * floorRise;
        const [wx, wz] = localToWorld(0, ringR + segDepth * .5 + .01);
        box(group, [1.56, .42, .06], [wx, wy, wz], glass, false).rotation.y = rotY;
        const [bx, bz] = localToWorld(0, ringR + segDepth * .5 + .04);
        box(group, [1.66, .08, .1], [bx, wy - .23, bz], beigeShade, false).rotation.y = rotY;
        // 內院側走廊窗
        const [ix, iz] = localToWorld(0, ringR - segDepth * .5 - .01);
        box(group, [1.44, .32, .06], [ix, wy, iz], glass, false).rotation.y = rotY;
      }
      // 兩道垂直結構肋
      [-.52, .52].forEach((mx) => {
        const [px, pz] = localToWorld(mx, ringR + segDepth * .5 + .03);
        box(group, [.1, 4.4, .1], [px, podiumH + 2.25, pz], beigeWall, false).rotation.y = rotY;
      });
    } else {
      // 南／北凹入式入口門面（Photos 20, 23）：左右厚斜翼牆＋頂層 7F 橫跨冠樑＋1–3F 雙圓柱＋4–5F 多角凸窗
      [-.84, .84].forEach((sideX) => {
        const [px, pz] = localToWorld(sideX, ringR + .02);
        box(group, [.54, H - podiumH, segDepth + .1], [px, podiumH + (H - podiumH) * .5, pz], beigeWall).rotation.y = rotY;
        // 向內收斜的門框翼牆
        const [cheekX, cheekZ] = localToWorld(sideX * .74, ringR + .12);
        const cheek = box(group, [.16, H - podiumH - .92, .72], [cheekX, podiumH + (H - podiumH - .92) * .5, cheekZ], beigeShade);
        cheek.rotation.y = rotY + (sideX < 0 ? -.28 : .28);
      });

      // 頂層 7F 橫跨門洞之冠部實牆樑與內凹挑簷底板
      const topBarH = .96;
      const [tx, tz] = localToWorld(0, ringR + .04);
      box(group, [segLen + .04, topBarH, segDepth + .06], [tx, H - topBarH * .5, tz], beigeWall).rotation.y = rotY;
      box(group, [segLen + .14, .18, segDepth + .14], [tx, H + .09, tz], palette.roof, false).rotation.y = rotY;

      // 內退背牆（封閉 1–6F 門廳背面）
      const recessR = ringR - .32;
      const [rx, rz] = localToWorld(0, recessR);
      box(group, [1.42, H - podiumH - topBarH, .34], [rx, podiumH + (H - podiumH - topBarH) * .5, rz], beigeShade).rotation.y = rotY;
      // 1–3F 玻璃大門與高窗
      const [dx, dz] = localToWorld(0, recessR + .19);
      box(group, [1.14, 2.25, .07], [dx, podiumH + 1.15, dz], glass, false).rotation.y = rotY;

      // 1–3F 雙支高大暖米灰圓柱（Photos 20, 23 最具辨識度結構）
      const colH = 2.52;
      [-.38, .38].forEach((colX) => {
        const [cx2, cz2] = localToWorld(colX, ringR + .16);
        cylinder(group, .15, .16, colH, 14, [cx2, podiumH + colH * .5, cz2], beigeWall);
      });

      // 4–5F 三面折角多角形凸窗（承托於雙圓柱上方、退入 7F 大挑簷下）
      const bayBottom = podiumH + colH;
      const bayH = 1.68;
      const [bcx, bcz] = localToWorld(0, ringR + .12);
      box(group, [.82, bayH, .38], [bcx, bayBottom + bayH * .5, bcz], beigeWall).rotation.y = rotY;
      [-1, 1].forEach((s) => {
        const [fpx, fpz] = localToWorld(s * .5, ringR + .02);
        const facet = box(group, [.42, bayH, .34], [fpx, bayBottom + bayH * .5, fpz], beigeWall);
        facet.rotation.y = rotY - s * .42;
        const [fwx, fwz] = localToWorld(s * .52, ringR + .19);
        const fWin = box(group, [.32, .42, .05], [fwx, bayBottom + .46, fwz], glass, false);
        fWin.rotation.y = rotY - s * .42;
        const fWin2 = box(group, [.32, .42, .05], [fwx, bayBottom + 1.2, fwz], glass, false);
        fWin2.rotation.y = rotY - s * .42;
      });
      [bayBottom + .46, bayBottom + 1.2].forEach((wy) => {
        const [bwx, bwz] = localToWorld(0, ringR + .32);
        box(group, [.72, .42, .05], [bwx, wy, bwz], glass, false).rotation.y = rotY;
      });
      box(group, [1.34, .1, .46], [bcx, bayBottom + .04, bcz], beigeShade, false).rotation.y = rotY;

      // 寬大三階梯與左右矮石花台（Photos 20, 23 入口前景）
      [0, 1, 2].forEach((st) => {
        const stepH = .06 + (2 - st) * .055;
        const [stx, stz] = localToWorld(0, ringR + .52 + st * .24);
        box(group, [1.72 - st * .1, stepH, .26], [stx, stepH * .5, stz], palette.path, false).rotation.y = rotY;
      });
      [-.98, .98].forEach((pxOff) => {
        const [plx, plz] = localToWorld(pxOff, ringR + .62);
        box(group, [.42, .34, .42], [plx, .17, plz], beigeShade).rotation.y = rotY;
        cylinder(group, .16, .2, .34, 8, [plx, .48, plz], palette.leaf);
      });
    }

    // 每一面 7F 頂層皆有一排 7 顆規律小方窗（Photos 20, 23, refs/09 共同特徵）
    const topWinY = H - .48;
    for (let wIdx = -3; wIdx <= 3; wIdx += 1) {
      const [twx, twz] = localToWorld(wIdx * .26, ringR + (isPortal ? .48 : segDepth * .5 + .02));
      box(group, [.13, .24, .06], [twx, topWinY, twz], frameWarm, false).rotation.y = rotY;
    }

    // 斜向四面屋頂鋪設深藍太陽能光電板（refs/07 衛星圖：NE, SE, SW, NW 四段）
    if (i % 2 === 1) {
      const [sx2, sz2] = localToWorld(0, ringR);
      const solar = box(group, [1.62, .07, .64], [sx2, H + .24, sz2], solarDark, false);
      solar.rotation.y = rotY;
    }
  }

  // ---------- 2. 東西兩側外凸電梯／樓梯核與四向屋頂突出塔頭（refs/01, refs/09） ----------
  [0, Math.PI].forEach((ang) => {
    const dir = Math.cos(ang);
    const coreX = cx + dir * (ringR + .54);
    box(group, [.62, H + .48, 1.36], [coreX, (H + .48) * .5, cz], beigeShade);
    box(group, [.72, .14, 1.46], [coreX, H + .55, cz], palette.roof);
    for (let lv = 0; lv < 7; lv += 1) {
      box(group, [.06, .28, .44], [coreX + dir * .32, .68 + lv * floorRise, cz], glass, false);
    }
  });
  [-1, 1].forEach((dirZ) => {
    box(group, [1.18, .46, .58], [cx, H + .32, cz + dirZ * (ringR - .12)], beigeShade);
    box(group, [1.26, .1, .66], [cx, H + .58, cz + dirZ * (ringR - .12)], palette.roof, false);
  });

  // ---------- 3. 中庭 45 度旋轉方形核心講堂與十字連廊（refs/01, refs/07, 11504 平面圖） ----------
  const coreH = 5.05;
  const centerCore = box(group, [1.62, coreH, 1.62], [cx, coreH * .5, cz], beigeWall);
  centerCore.rotation.y = Math.PI / 4;
  const centerCap = box(group, [1.74, .18, 1.74], [cx, coreH + .09, cz], palette.roof);
  centerCap.rotation.y = Math.PI / 4;
  const skylight = cylinder(group, .08, .72, .38, 4, [cx, coreH + .36, cz], glass);
  skylight.rotation.y = Math.PI / 4;

  // 十字連廊連接中庭方核與東西南北環
  [1.65, 3.15, 4.45].forEach((by) => {
    box(group, [3.2, .16, .42], [cx, by, cz], beigeShade, false);
    box(group, [.42, .16, 3.2], [cx, by, cz], beigeShade, false);
  });

  buildingTag(group, '元智二館  BUILDING 2', [cx, H + 1.15, cz]);

  mergeBuildingGroup(THREE, group);
  scene.add(group);
  return group;
}
