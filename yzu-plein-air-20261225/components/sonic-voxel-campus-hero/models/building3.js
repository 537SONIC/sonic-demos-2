import { mapPoint } from './campus-map.js';
import { mergeBuildingGroup } from './campus-collision.js';

// 元智三館：取消舊版非等比縮放，以 1:1 世界座標重建七層粗獷主義清水混凝土「雙塔凹門＋雙天井＋懸挑格柵冠部」教學大樓，並補建二樓連通七館空橋。
// 參考依據：
// - round2_20261111/refs_round2/21_20261111_街景_三館面向中央路口雙塔懸挑冠部入口_2011-11.jpg（面向思新石北向正門：左右對稱雙翼前伸、中央深退門廳與寬大階梯、6–7F 兩段式向外懸挑密集直格柵冠部與寬挑簷）
// - round2_20261111/refs_round2/22_20261111_街景_三館西側長立面與雕塑涼亭_2020-11.jpg（面向櫻花巷西側長立面：結構柱跨、退縮水平窗帶、頂部 6–7F 連續外挑格柵冠部）
// - round2_20261111/refs_round2/18_20261111_街景_七館東側正面斜牆鰭片與低翼階梯_2011-11.jpg、19_20261111_街景_七館東北二層白盒與連通三館天橋_2011-11.jpg（東側長立面與東北段跨越步道的二樓有頂玻璃連通天橋，淨高 > 2.0 單位供行人穿行）
// - refs/01_20261014_115-6行政會議p135_環校道路車行方向.png、refs/07_20261018_衛星圖_校園中段.png（日字形雙內天井平面與屋頂銀框光電板陣列）
export function makeBuilding3(deps) {
  const { THREE, scene, palette, box, cylinder, buildingTag } = deps;
  const group = new THREE.Group();
  group.name = 'yuan-ze-building-3';

  const concrete = new THREE.MeshStandardMaterial({ color: '#babbb4', roughness: .89 });
  const concreteDark = new THREE.MeshStandardMaterial({ color: '#92948d', roughness: .92 });
  const roofDeck = new THREE.MeshStandardMaterial({ color: '#cfd1cc', roughness: .82 });
  const bridgeLight = new THREE.MeshStandardMaterial({ color: '#dadad4', roughness: .8 });
  const solarDark = new THREE.MeshStandardMaterial({ color: '#1e3548', roughness: .36, metalness: .28 });
  const glass = palette.window;

  const [x0, zNorth] = mapPoint(708, 724);
  const [x1, zSouth] = mapPoint(793, 886);
  const cx = (x0 + x1) * .5;
  const cz = (zNorth + zSouth) * .5;
  const totalW = x1 - x0; // 約 4.64
  const totalD = zSouth - zNorth; // 約 8.54

  const podiumH = .24;
  const H = 5.62; // 地上七層清水混凝土量體
  const crown6Y = 4.16;
  const crown7Y = 4.86;

  // 完整地面基座盤（封閉平面外框，避免角色進入雙天井內部）
  box(group, [totalW - .06, podiumH, totalD - .24], [cx, podiumH * .5, cz + .12], concreteDark, false);

  // ---------- 1. 北向正門雙前伸塔翼與中央深退門廳（Photo 21 主視覺） ----------
  const headDepth = 1.65;
  const headCz = zNorth + headDepth * .5;
  const wingW = 1.54;
  const recessW = totalW - wingW * 2 + .08;

  [-1, 1].forEach((side) => {
    const wx = cx + side * (totalW * .5 - wingW * .5);
    // 1–5F 雙翼厚實混凝土柱框主體
    box(group, [wingW, crown6Y - podiumH, headDepth], [wx, podiumH + (crown6Y - podiumH) * .5, headCz], concrete);
    // 正面內退窗框（2–5F）
    for (let lv = 1; lv < 5; lv += 1) {
      const wy = .68 + lv * .74;
      box(group, [wingW - .48, .38, .08], [wx, wy, zNorth - .01], glass, false);
      box(group, [wingW - .36, .1, .16], [wx, wy - .22, zNorth - .05], concreteDark, false);
    }
    // 兩側厚轉角巨柱
    [-wingW * .5 + .14, wingW * .5 - .14].forEach((px) => {
      box(group, [.26, crown6Y - podiumH, .24], [wx + px, podiumH + (crown6Y - podiumH) * .5, zNorth - .06], concrete);
    });

    // 6F 第一階懸挑格柵層（Photo 21）
    const c6W = wingW + .28;
    const c6D = headDepth + .32;
    box(group, [c6W, .7, c6D], [wx, crown6Y + .35, headCz - .1], concreteDark);
    box(group, [c6W - .2, .42, .08], [wx, crown6Y + .36, zNorth - .27], glass, false);
    for (let fx = -c6W * .44; fx <= c6W * .45; fx += .22) {
      box(group, [.06, .58, .16], [wx + fx, crown6Y + .36, zNorth - .28], concrete, false);
    }

    // 7F 第二階大懸挑冠部與厚挑簷（Photo 21 最醒目之雙翼宮殿式帽簷）
    const c7W = wingW + .52;
    const c7D = headDepth + .58;
    box(group, [c7W, .76, c7D], [wx, crown7Y + .38, headCz - .2], concrete);
    box(group, [c7W + .16, .16, c7D + .16], [wx, H + .08, headCz - .2], concreteDark);
    box(group, [c7W - .24, .44, .08], [wx, crown7Y + .36, zNorth - .5], glass, false);
    for (let fx = -c7W * .45; fx <= c7W * .46; fx += .2) {
      box(group, [.06, .6, .18], [wx + fx, crown7Y + .36, zNorth - .52], concrete, false);
    }
  });

  // 中央深退六層門廳（Photo 21 中間退縮入口、玻璃大門、寬大前階與兩側修剪植栽）
  const portalZ = zNorth + .98;
  const portalH = H - .42;
  box(group, [recessW, portalH - podiumH, .78], [cx, podiumH + (portalH - podiumH) * .5, portalZ + .32], concreteDark);
  box(group, [recessW + .1, .16, .88], [cx, portalH + .08, portalZ + .32], palette.roof, false);
  box(group, [recessW - .18, 1.35, .08], [cx, podiumH + .68, portalZ - .08], glass, false);
  for (let lv = 2; lv < 6; lv += 1) {
    const wy = .68 + lv * .74;
    box(group, [recessW - .24, .38, .08], [cx, wy, portalZ - .08], glass, false);
    box(group, [recessW - .12, .1, .14], [cx, wy - .22, portalZ - .11], concrete, false);
  }
  [0, 1, 2].forEach((st) => {
    const sh = .06 + (2 - st) * .055;
    box(group, [recessW + .36, sh, .28], [cx, sh * .5, zNorth + .68 - st * .26], palette.path, false);
  });
  [-recessW * .5 - .22, recessW * .5 + .22].forEach((tx) => {
    cylinder(group, .18, .22, .38, 8, [cx + tx, .32, zNorth + .42], palette.leaf);
  });

  // ---------- 2. 日字形雙內天井主體（東西兩側長條教學翼＋中央橫棟＋南端橫棟，refs/01, 07） ----------
  const bodyZ0 = zNorth + headDepth - .12;
  const bodyLen = zSouth - bodyZ0;
  const bodyCz = (bodyZ0 + zSouth) * .5;
  const sideBarW = 1.18;

  // 西翼與東翼（1–5F 柱廊＋6–7F 連續懸挑格柵冠部，Photos 22 & 18 右）
  [-1, 1].forEach((side) => {
    const bx = cx + side * (totalW * .5 - sideBarW * .5);
    const outerFaceX = cx + side * (totalW * .5);
    box(group, [sideBarW, crown6Y - podiumH, bodyLen], [bx, podiumH + (crown6Y - podiumH) * .5, bodyCz], concrete);

    // 1–5F 外立面窗帶與結構直柱
    for (let lv = 0; lv < 5; lv += 1) {
      const wy = .68 + lv * .74;
      box(group, [.07, .38, bodyLen - .4], [outerFaceX + side * .01, wy, bodyCz], glass, false);
      box(group, [.14, .09, bodyLen - .3], [outerFaceX + side * .04, wy - .22, bodyCz], concreteDark, false);
    }
    for (let pz = bodyZ0 + .45; pz <= zSouth - .4; pz += .92) {
      box(group, [.2, crown6Y - podiumH, .18], [outerFaceX + side * .05, podiumH + (crown6Y - podiumH) * .5, pz], concrete, false);
    }

    // 6F–7F 長向連續懸挑格柵冠部（Photos 22 與 18 右側最醒目的水平挑簷與直肋）
    box(group, [sideBarW + .24, .7, bodyLen + .12], [bx + side * .08, crown6Y + .35, bodyCz], concreteDark);
    box(group, [sideBarW + .44, .76, bodyLen + .24], [bx + side * .16, crown7Y + .38, bodyCz], concrete);
    box(group, [sideBarW + .56, .14, bodyLen + .32], [bx + side * .18, H + .07, bodyCz], roofDeck);
    box(group, [.07, .42, bodyLen - .2], [outerFaceX + side * .38, crown7Y + .36, bodyCz], glass, false);
    for (let pz = bodyZ0 + .2; pz <= zSouth - .15; pz += .34) {
      box(group, [.16, .62, .06], [outerFaceX + side * .4, crown7Y + .36, pz], concrete, false);
    }
  });

  // 中央橫棟與南端封閉橫棟（圍塑出南北兩座真實下凹天井）
  const innerSpan = totalW - sideBarW * 2 + .12;
  [
    { z: cz + .25, d: 1.18, h: H - .12 }, // 中央橫向連通棟
    { z: zSouth - .62, d: 1.24, h: H }, // 南端收尾棟
  ].forEach((bar, idx) => {
    box(group, [innerSpan, bar.h - podiumH, bar.d], [cx, podiumH + (bar.h - podiumH) * .5, bar.z], concrete);
    box(group, [innerSpan + .1, .14, bar.d + .14], [cx, bar.h + .07, bar.z], roofDeck);
    if (idx === 1) {
      for (let lv = 0; lv < 6; lv += 1) {
        box(group, [innerSpan + 1.2, .34, .07], [cx, .72 + lv * .74, zSouth + .01], glass, false);
      }
      // 南門小階梯（對應 WALKWAYS_PX 三館南側）
      box(group, [1.55, .14, .42], [cx, .07, zSouth + .22], palette.path, false);
    }
  });

  // 西側面向櫻花巷（v≈805 -> z≈6.76）側門雨棚與台階（Photo 22）
  const [, sakuraZ] = mapPoint(708, 805);
  box(group, [.52, .14, 1.55], [x0 - .24, .07, sakuraZ], palette.path, false);
  box(group, [.65, .12, 1.75], [x0 - .28, 1.62, sakuraZ], concreteDark, false);

  // ---------- 3. 屋頂銀灰鋪面與環天井光電板陣列（refs/07 衛星圖） ----------
  [-1.68, 1.68].forEach((rx) => {
    [bodyZ0 + 1.35, zSouth - 1.95].forEach((rz) => {
      const panel = box(group, [.86, .07, 1.85], [cx + rx, H + .2, rz], solarDark, false);
      panel.rotation.x = -.08;
    });
  });

  // ---------- 4. 二樓連通元智七館之有頂玻璃空橋（Photo 19 中右：跨越 u 793–824 步道，淨高 > 2.02） ----------
  const [bridgeX0, bridgeZ] = mapPoint(793, 755);
  const [bridgeX1] = mapPoint(825, 755);
  const bridgeLen = bridgeX1 - bridgeX0 + .12;
  const bridgeCx = (bridgeX0 + bridgeX1) * .5;
  // 底部 y = 2.04（大於 maxGroundY = 1.85，extractBuildingFootprints 自動略過空橋，下方步道完全暢通）
  box(group, [bridgeLen, .14, .76], [bridgeCx, 2.11, bridgeZ], bridgeLight);
  box(group, [bridgeLen, .26, .74], [bridgeCx, 2.3, bridgeZ], bridgeLight);
  box(group, [bridgeLen - .08, .42, .68], [bridgeCx, 2.64, bridgeZ], glass, false);
  box(group, [bridgeLen + .06, .12, .84], [bridgeCx, 2.91, bridgeZ], concreteDark);
  for (let bx = bridgeX0 + .22; bx <= bridgeX1 - .18; bx += .32) {
    box(group, [.04, .44, .72], [bx, 2.64, bridgeZ], bridgeLight, false);
  }

  buildingTag(group, '元智三館  BUILDING 3', [cx, H + .95, cz - .3]);

  mergeBuildingGroup(THREE, group);
  scene.add(group);
  return group;
}
