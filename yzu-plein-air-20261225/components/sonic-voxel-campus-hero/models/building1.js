import { mapPoint } from './campus-map.js';
import { mergeBuildingGroup } from './campus-collision.js';

// 元智一館：依實景照片與官方平面圖重建為地上六層長向教學樓。
// 參考依據：
// - refs/03_20261018_街景_圓環旁六館高塔_2011-11.png（2011-11 街景：左側可見一館朝圓環北端之暖灰褐磁磚懸挑方盒、下方巨型微斜灰圓柱筒、右側退縮玻璃門廳與白色弧形階梯基座，總高約為六館高塔一半以下）
// - refs/01_20261014_115-6行政會議p135_環校道路車行方向.png（2026-10-14 平面輪廓：u≈456–508、v≈744–946 長條量體與西側凹凸轉折）
// - refs/07_20261018_衛星圖_校園中段.png（屋頂淺灰金屬斜脊與中央天窗帶）
export function makeBuilding1(deps) {
  const {
    THREE, scene, palette, box, cylinder, buildingTag,
  } = deps;
  const group = new THREE.Group();
  group.name = 'yuan-ze-building-1';

  const tileWall = new THREE.MeshStandardMaterial({ color: '#9c9286', roughness: .88 });
  const tileDark = new THREE.MeshStandardMaterial({ color: '#82786d', roughness: .9 });
  const drumConcrete = new THREE.MeshStandardMaterial({ color: '#9c9e9e', roughness: .86 });
  const trimLight = new THREE.MeshStandardMaterial({ color: '#d8d4ca', roughness: .86 });
  const metalRoof = new THREE.MeshStandardMaterial({ color: '#8e959c', roughness: .62, metalness: .22 });
  const glass = palette.window;

  const [xWest, zNorth] = mapPoint(456, 744);
  const [xEast, zSouth] = mapPoint(508, 946);
  const cx = (xWest + xEast) * .5;
  const totalW = xEast - xWest;
  const podiumH = .24;
  const floorCount = 6;
  const floorRise = .76;
  const H = podiumH + floorCount * floorRise + .25; // 約 5.05 單位（6 層）

  // ---------- 1. 朝圓環北端：弧形白色台階、巨型微斜圓柱筒與 4–6F 懸挑磁磚方盒（refs/03 左） ----------
  const headZ0 = zNorth;
  const headZ1 = zNorth + 2.35;
  const headCz = (headZ0 + headZ1) * .5;
  const cantBottom = 2.82;

  // 白色半圓弧形三階入口平台（外兩階低於 0.18 可貼近行走，內層基座 0.24 承接柱體與門廳）
  [
    { r: 1.78, h: .06, y: .03, dz: .18 },
    { r: 1.56, h: .11, y: .055, dz: .24 },
    { r: 1.34, h: .16, y: .08, dz: .3 },
  ].forEach((step) => {
    const stepMesh = cylinder(group, step.r, step.r + .05, step.h, 20, [cx + .22, step.y, headZ0 + step.dz], trimLight);
    stepMesh.castShadow = false;
  });
  box(group, [totalW - .12, podiumH, 1.85], [cx, podiumH * .5, headZ0 + 1.18], trimLight, false);

  // 左側（東側靠林蔭大道）巨型微斜圓柱支撐筒
  const drumX = xEast - .76;
  const drumZ = headZ0 + .72;
  const drum = cylinder(group, .68, .84, cantBottom - .1, 22, [drumX, (cantBottom + .14) * .5, drumZ], drumConcrete);
  drum.rotation.z = .055;
  drum.rotation.x = -.065;

  // 右側（西側）1–3F 磁磚實牆墩與退縮玻璃門廳
  const westPierW = .92;
  box(group, [westPierW, cantBottom - podiumH, 1.75], [xWest + westPierW * .5, podiumH + (cantBottom - podiumH) * .5, headZ0 + 1.12], tileWall);
  // 西側墩 1F 橫縫窄窗（refs/03 可見樹後低層橫長窗縫）
  box(group, [.62, .16, .06], [xWest + westPierW * .5, 1.18, headZ0 + .23], glass, false);

  // 退縮三層玻璃門廳（介於圓柱筒與西側墩之間）
  const lobbyX0 = xWest + westPierW - .05;
  const lobbyX1 = drumX - .35;
  const lobbyW = lobbyX1 - lobbyX0;
  const lobbyCx = (lobbyX0 + lobbyX1) * .5;
  box(group, [lobbyW, cantBottom - podiumH, 1.25], [lobbyCx, podiumH + (cantBottom - podiumH) * .5, headZ0 + 1.52], tileDark);
  box(group, [lobbyW - .08, cantBottom - podiumH - .18, .08], [lobbyCx, podiumH + (cantBottom - podiumH) * .5, headZ0 + .88], glass, false);
  [.95, 1.82].forEach((ly) => {
    box(group, [lobbyW, .08, .12], [lobbyCx, ly, headZ0 + .86], trimLight, false);
  });
  [-.32, .32].forEach((dx) => {
    box(group, [.06, cantBottom - podiumH, .1], [lobbyCx + dx, podiumH + (cantBottom - podiumH) * .5, headZ0 + .86], trimLight, false);
  });

  // 上方 4–6F 完整寬度懸挑磁磚方盒（refs/03 左上主視覺）
  const cantH = H - cantBottom;
  box(group, [totalW, cantH, headZ1 - headZ0], [cx, cantBottom + cantH * .5, headCz], tileWall);
  box(group, [totalW + .08, .12, headZ1 - headZ0 + .08], [cx, H + .06, headCz], palette.roof);
  // 懸挑底板陰影收邊
  box(group, [totalW - .08, .08, headZ1 - headZ0 - .08], [cx, cantBottom + .02, headCz], tileDark, false);
  // 朝圓環立面右上側兩列雙橫縫窄窗（refs/03 特徵）
  [cantBottom + .95, cantBottom + 1.55].forEach((wy) => {
    [-.42, .22].forEach((dx) => {
      box(group, [.48, .13, .06], [xWest + .82 + dx, wy, headZ0 - .01], glass, false);
    });
  });

  // ---------- 2. 中南段六層長向教學樓主體（z = headZ1..zSouth） ----------
  const bodyZ0 = headZ1 - .12;
  const bodyLen = zSouth - bodyZ0;
  const bodyCz = (bodyZ0 + zSouth) * .5;
  const mainW = totalW - .22;
  const mainCx = xEast - mainW * .5;

  box(group, [mainW + .16, podiumH, bodyLen], [mainCx, podiumH * .5, bodyCz], palette.concrete, false);
  box(group, [mainW, H - podiumH, bodyLen], [mainCx, podiumH + (H - podiumH) * .5, bodyCz], tileWall);

  // 西側凹凸附屬服務核（對應 refs/01 西側兩處外凸階梯／電梯核）
  [bodyZ0 + 2.1, zSouth - 1.65].forEach((coreZ) => {
    box(group, [.46, H - .12, 1.65], [xWest + .16, (H - .12) * .5, coreZ], tileDark);
    for (let lv = 0; lv < floorCount; lv += 1) {
      box(group, [.06, .24, .52], [xWest - .08, .72 + lv * floorRise, coreZ], glass, false);
    }
  });

  // 東立面（面向林蔭大道與櫻花巷）與西立面六層水平窗帶＋混凝土遮陽腰線
  for (let lv = 0; lv < floorCount; lv += 1) {
    const wy = .68 + lv * floorRise;
    // 東立面水平窗帶與遮陽板
    box(group, [.07, .38, bodyLen - .55], [xEast + .01, wy, bodyCz], glass, false);
    box(group, [.16, .08, bodyLen - .35], [xEast + .05, wy + .23, bodyCz], trimLight, false);
    // 西立面收斂窗帶
    box(group, [.07, .32, bodyLen - .9], [mainCx - mainW * .5 - .01, wy, bodyCz], glass, false);
    box(group, [.13, .07, bodyLen - .75], [mainCx - mainW * .5 - .04, wy + .2, bodyCz], trimLight, false);
  }

  // 東立面結構直柱節奏（8 跨）
  for (let pz = bodyZ0 + .65; pz <= zSouth - .55; pz += 1.05) {
    box(group, [.15, H - podiumH - .15, .14], [xEast + .04, podiumH + (H - podiumH) * .5, pz], tileDark, false);
  }

  // 東側面向林蔭大道／櫻花巷之主入口雨棚與台階（對應 b1E 節點 v≈790 -> z≈5.97）
  const [, eastDoorZ] = mapPoint(508, 790);
  box(group, [.48, .16, 2.1], [xEast + .22, .08, eastDoorZ], palette.path, false);
  box(group, [.68, .12, 2.35], [xEast + .3, 1.52, eastDoorZ], palette.roof, false);
  [-.92, .92].forEach((dz) => {
    box(group, [.12, 1.48, .12], [xEast + .48, .76, eastDoorZ + dz], trimLight);
  });

  // 南端收尾女兒牆與窗縫
  box(group, [mainW + .12, .16, .22], [mainCx, H + .06, zSouth - .08], palette.roof);
  for (let lv = 1; lv < floorCount; lv += 1) {
    box(group, [1.15, .22, .06], [mainCx, .68 + lv * floorRise, zSouth + .01], glass, false);
  }

  // ---------- 3. 屋頂雙坡淺灰金屬面板與中央採光脊（refs/07 衛星圖） ----------
  const fullLen = zSouth - headZ0 - .3;
  const fullCz = (headZ0 + zSouth) * .5;
  [-1, 1].forEach((side) => {
    const slope = box(group, [totalW * .46, .1, fullLen], [cx + side * (totalW * .22), H + .2, fullCz], metalRoof, false);
    slope.rotation.z = -side * .12;
  });
  box(group, [.46, .16, fullLen - .4], [cx, H + .32, fullCz], glass, false);
  box(group, [totalW + .1, .14, fullLen + .28], [cx, H + .06, fullCz], palette.roof, false);

  buildingTag(group, '元智一館  BUILDING 1', [cx, H + 1.05, bodyCz - 1.2]);

  mergeBuildingGroup(THREE, group);
  scene.add(group);
  return group;
}
