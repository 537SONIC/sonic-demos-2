import { mapPoint } from './campus-map.js';
import { mergeBuildingGroup } from './campus-collision.js';

// 元智七館（電機通訊學院）：取消舊版非等比壓扁縮放，以 1:1 世界座標重建十層雙量體清水混凝土建築。
// 參考依據：
// - round2_20261111/refs_round2/18_20261111_街景_七館東側正面斜牆鰭片與低翼階梯_2011-11.jpg（雙不等寬十層清水混凝土塔樓、中央深色玻璃槽與高聳斜向混凝土刀片鰭牆、左側二三樓圓弧銀頂懸挑水平翼、深藍結構柱與室外大階梯）
// - round2_20261111/refs_round2/19_20261111_街景_七館東北二層白盒與連通三館天橋_2011-11.jpg（西北角二層淺白混凝土方盒與五扇直窗，銜接往三館之二樓空橋）
// - round2_20261111/refs_round2/15_20261111_街景_七館西南側玻璃凸窗與挑空門廳_2019-05.jpg（南向西段 2–3F 黑框玻璃懸挑凸窗盒、密集窄直窗）
// - round2_20261111/refs_round2/16_20261111_街景_七館南側挑空柱列與二樓空橋_2019-05.jpg、17_20261111_街景_七館西南角轉角帶窗與雙層方洞_2019-05.jpg（東南／南向底層粗方柱挑空柱廊與二樓深色金屬走道、中層 5–6F 轉角連續玻璃帶窗、上層兩處雙層高內凹方形空中露台洞口）
// - refs/01_20261014_115-6行政會議p135_環校道路車行方向.png、refs/07_20261018_衛星圖_校園中段.png（屋頂銀灰鋼構光電棚架）
export function makeBuilding7(deps) {
  const { THREE, scene, palette, box, cylinder, buildingTag } = deps;
  const group = new THREE.Group();
  group.name = 'yuan-ze-building-7';

  const concrete = new THREE.MeshStandardMaterial({ color: '#c6c6be', roughness: .88 });
  const concreteShade = new THREE.MeshStandardMaterial({ color: '#9e9f98', roughness: .92 });
  const annexWhite = new THREE.MeshStandardMaterial({ color: '#dfdfd9', roughness: .82 });
  const silverRoof = new THREE.MeshStandardMaterial({ color: '#a6adb4', roughness: .48, metalness: .32 });
  const accentNavy = new THREE.MeshStandardMaterial({ color: '#182f5c', roughness: .68 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: '#272c33', roughness: .6, metalness: .28 });
  const loggiaVoid = new THREE.MeshStandardMaterial({ color: '#3b3f42', roughness: .92 });
  const solarDark = new THREE.MeshStandardMaterial({ color: '#1f3649', roughness: .35, metalness: .28 });
  const glass = palette.window;

  const podiumH = .22;

  // ---------- 1. 西北角二層淺白混凝土方盒（Photos 18 右、19 中：u 824–856, v 733–772） ----------
  const [ax0, az0] = mapPoint(824, 733);
  const [ax1, az1] = mapPoint(856, 772);
  const aw = ax1 - ax0;
  const ad = az1 - az0;
  const acx = (ax0 + ax1) * .5;
  const acz = (az0 + az1) * .5;
  const annexH = 2.86;

  box(group, [aw, podiumH, ad], [acx, podiumH * .5, acz], concreteShade, false);
  box(group, [aw - .04, annexH - podiumH, ad - .04], [acx, podiumH + (annexH - podiumH) * .5, acz], annexWhite);
  box(group, [aw + .08, .12, ad + .08], [acx, annexH + .06, acz], concreteShade);
  // Photo 19 正面（-Z 側）五扇規律二樓直窗與預鑄分縫線
  for (let i = -2; i <= 2; i += 1) {
    box(group, [.22, .62, .06], [acx + i * .34, 1.98, az0 - .01], glass, false);
  }
  [.98, 1.56, 2.48].forEach((ly) => {
    box(group, [aw + .02, .03, .04], [acx, ly, az0 - .01], concreteShade, false);
  });

  // ---------- 2. 西側較窄十層高樓（u 824–858, v 770–878） ----------
  const [wx0, wz0] = mapPoint(824, 770);
  const [wx1, wz1] = mapPoint(858, 878);
  const ww = wx1 - wx0;
  const wd = wz1 - wz0;
  const wcx = (wx0 + wx1) * .5;
  const wcz = (wz0 + wz1) * .5;
  const westH = 8.42;

  box(group, [ww, podiumH, wd], [wcx, podiumH * .5, wcz], concreteShade, false);
  box(group, [ww, westH - podiumH, wd], [wcx, podiumH + (westH - podiumH) * .5, wcz], concrete);
  box(group, [ww + .16, .2, wd + .16], [wcx, westH + .1, wcz], palette.roof);

  // 西立面（面向三館步道）與北立面（Photo 18 右塔）十層窄直窗
  for (let lv = 0; lv < 10; lv += 1) {
    const wy = .78 + lv * .76;
    if (wy > annexH + .15) {
      [-.46, 0, .46].forEach((dx) => {
        box(group, [.18, .44, .06], [wcx + dx, wy, wz0 - .01], glass, false);
      });
    }
    for (let pz = wz0 + .55; pz <= wz1 - .55; pz += .84) {
      box(group, [.06, .44, .2], [wx0 - .01, wy, pz], glass, false);
    }
    [-.45, .45].forEach((dx) => {
      if (wy > 3.7) box(group, [.2, .44, .06], [wcx + dx, wy, wz1 + .01], glass, false);
    });
  }

  // 南向西段 2–3F 黑框玻璃懸挑凸窗盒（Photo 15 左側顯著特徵）
  const gBoxW = ww + .28;
  const gBoxH = 1.24;
  const gBoxD = .72;
  const gBoxY = 2.86;
  const gBoxZ = wz1 + gBoxD * .42;
  box(group, [gBoxW, .14, gBoxD + .08], [wcx, gBoxY - gBoxH * .5 - .06, gBoxZ], concrete);
  box(group, [gBoxW - .06, gBoxH, gBoxD], [wcx, gBoxY, gBoxZ], glass);
  box(group, [gBoxW + .06, .12, gBoxD + .1], [wcx, gBoxY + gBoxH * .5 + .05, gBoxZ], concreteShade);
  for (let gx = -gBoxW * .42; gx <= gBoxW * .43; gx += .38) {
    box(group, [.04, gBoxH, .05], [wcx + gx, gBoxY, gBoxZ + gBoxD * .5 + .01], darkSteel, false);
  }
  // 1F 南向實牆高帶窗（Photo 15 下方三扇橫短窗）
  [-.55, 0, .55].forEach((dx) => {
    box(group, [.34, .16, .06], [wcx + dx, 1.62, wz1 + .02], glass, false);
    box(group, [.34, .16, .06], [wcx + dx, .78, wz1 + .02], glass, false);
  });

  // ---------- 3. 中央深色玻璃垂直縫與高聳斜向混凝土刀片鰭牆（Photo 18 中央主視覺） ----------
  const [sx0] = mapPoint(858, 770);
  const [sx1] = mapPoint(867, 770);
  const slotW = sx1 - sx0 + .08;
  const slotCx = (sx0 + sx1) * .5;
  const slotD = wz1 - wz0 - .4;
  box(group, [slotW, westH - .2, slotD], [slotCx, (westH - .2) * .5, wcz], darkSteel);
  box(group, [slotW - .06, westH - .5, slotD + .08], [slotCx, (westH - .3) * .5, wcz], glass, false);

  // 高聳外挑斜向混凝土刀片鰭牆（由二樓挑板往上斜切超出屋頂至 9.2 單位）
  const finZ = wz0 - .26;
  const finBlade = box(group, [.16, 7.25, 1.38], [slotCx - .06, 5.55, finZ + .35], annexWhite);
  finBlade.rotation.x = .08;
  const finCurve = box(group, [.18, 1.35, .95], [slotCx - .06, 2.35, finZ - .12], annexWhite);
  finCurve.rotation.x = -.48;

  // ---------- 4. 東側主十層高樓（u 866–921, v 758–880：含底層挑空方柱、二樓走道、轉角帶窗與雙層方洞） ----------
  const [ex0, ez0] = mapPoint(866, 758);
  const [ex1, ez1] = mapPoint(921, 880);
  const ew = ex1 - ex0;
  const ed = ez1 - ez0;
  const ecx = (ex0 + ex1) * .5;
  const ecz = (ez0 + ez1) * .5;
  const eastH = 8.76;
  const pilotiTop = 2.52;

  // 基座盤與退縮一二樓核心門廳（保留四周粗方柱挑空陰影層次，同時地面外框封閉不進人）
  box(group, [ew, podiumH, ed], [ecx, podiumH * .5, ecz], concreteShade, false);
  box(group, [ew - .92, pilotiTop - podiumH, ed - .92], [ecx - .22, podiumH + (pilotiTop - podiumH) * .5, ecz - .22], loggiaVoid);
  box(group, [ew - 1.0, pilotiTop - podiumH - .2, .08], [ecx - .22, podiumH + (pilotiTop - podiumH) * .5, ez1 - .68], glass, false);

  // 東側與南側底層粗壯清水混凝土方柱列（Photos 16, 17）
  [ex0 + .28, ecx, ex1 - .28].forEach((px) => {
    box(group, [.42, pilotiTop - podiumH, .42], [px, podiumH + (pilotiTop - podiumH) * .5, ez1 - .22], concrete);
  });
  [ez0 + 1.8, ecz + .35, ez1 - 1.55].forEach((pz) => {
    box(group, [.42, pilotiTop - podiumH, .42], [ex1 - .22, podiumH + (pilotiTop - podiumH) * .5, pz], concrete);
  });

  // 二樓深色金屬懸挑走道與欄杆（Photos 16, 17 轉角挑空下之黑色空橋走道）
  const catY = 1.86;
  box(group, [ew + .24, .12, .48], [ecx + .08, catY, ez1 + .06], darkSteel);
  box(group, [ew + .26, .24, .04], [ecx + .08, catY + .18, ez1 + .28], darkSteel, false);
  box(group, [.48, .12, 2.8], [ex1 + .06, catY, ez1 - 1.18], darkSteel);
  box(group, [.04, .24, 2.82], [ex1 + .28, catY + .18, ez1 - 1.18], darkSteel, false);

  // 上方 3F–10F 主體實牆（y = pilotiTop..eastH）
  const upperH = eastH - pilotiTop;
  box(group, [ew, upperH, ed], [ecx, pilotiTop + upperH * .5, ecz], concrete);
  box(group, [ew + .18, .22, ed + .18], [ecx, eastH + .11, ecz], palette.roof);

  // 5F–6F 東南轉角連續玻璃帷幕帶窗（Photo 17 轉角橫帶窗）
  const ribbonY = 4.92;
  const ribbonH = .96;
  box(group, [ew * .76, ribbonH, .1], [ex1 - ew * .37, ribbonY, ez1 + .02], glass, false);
  box(group, [.1, ribbonH, ed * .62], [ex1 + .02, ribbonY, ez1 - ed * .3], glass, false);
  [-.24, .24].forEach((ry) => {
    box(group, [ew * .76 + .04, .04, .12], [ex1 - ew * .37, ribbonY + ry, ez1 + .03], darkSteel, false);
    box(group, [.12, .04, ed * .62 + .04], [ex1 + .03, ribbonY + ry, ez1 - ed * .3], darkSteel, false);
  });

  // 上層兩處雙層高內凹方形空中露台方洞（Photos 15, 16, 17：南向與東向各一）
  const holeY = 6.92;
  const holeW = 1.18;
  const holeH = 1.28;
  // 南立面方洞
  box(group, [holeW, holeH, .28], [ecx + .22, holeY, ez1 - .06], loggiaVoid);
  box(group, [holeW + .12, .1, .32], [ecx + .22, holeY - holeH * .5 + .04, ez1 + .02], concreteShade, false);
  box(group, [holeW, .22, .04], [ecx + .22, holeY - holeH * .5 + .2, ez1 + .05], darkSteel, false);
  // 東立面方洞
  box(group, [.28, holeH, holeW], [ex1 - .06, holeY, ecz + .55], loggiaVoid);
  box(group, [.32, .1, holeW + .12], [ex1 + .02, holeY - holeH * .5 + .04, ecz + .55], concreteShade, false);
  box(group, [.04, .22, holeW], [ex1 + .05, holeY - holeH * .5 + .2, ecz + .55], darkSteel, false);

  // 四向立面密集窄直窗列（避開轉角玻璃帶與雙層方洞，徹底消除空白白牆）
  for (let lv = 0; lv < 8; lv += 1) {
    const wy = pilotiTop + .48 + lv * .74;
    const inRibbon = Math.abs(wy - ribbonY) < .58;
    // 北立面（Photo 18 左側高樓 7 列窄直窗）
    for (let c = -3; c <= 3; c += 1) {
      box(group, [.2, .44, .06], [ecx + c * .38, wy, ez0 - .01], glass, false);
    }
    // 南立面（Photos 15–17）
    for (let c = -3; c <= 3; c += 1) {
      const wx = ecx + c * .38;
      if (inRibbon && wx > ex1 - ew * .76) continue;
      if (Math.abs(wy - holeY) < .72 && Math.abs(wx - (ecx + .22)) < .68) continue;
      box(group, [.18, .42, .06], [wx, wy, ez1 + .01], glass, false);
    }
    // 東立面（Photo 17 右側）
    for (let pz = ez0 + .55; pz <= ez1 - .5; pz += .78) {
      if (inRibbon && pz > ez1 - ed * .62) continue;
      if (Math.abs(wy - holeY) < .72 && Math.abs(pz - (ecz + .55)) < .68) continue;
      box(group, [.06, .42, .18], [ex1 + .01, wy, pz], glass, false);
    }
  }

  // ---------- 5. 北／東北廣場二至三層圓弧銀頂懸挑翼、深藍結構柱與室外大階梯（Photo 18 左側） ----------
  const [px0, pz0] = mapPoint(864, 734);
  const [px1, pz1] = mapPoint(936, 762);
  const pw = px1 - px0;
  const pd = pz1 - pz0;
  const pcx = (px0 + px1) * .5;
  const pcz = (pz0 + pz1) * .5;
  const deckY = 1.78;

  // 地面基座與圓柱、標誌性深藍斜撐墩（Photo 18 中左）
  box(group, [pw, podiumH, pd], [pcx, podiumH * .5, pcz], concreteShade, false);
  box(group, [.38, deckY, .52], [px0 + 1.35, deckY * .5, pz0 + .28], accentNavy);
  cylinder(group, .18, .18, deckY, 14, [px0 + .32, deckY * .5, pz0 + .32], concrete);
  cylinder(group, .18, .18, deckY, 14, [px1 - .85, deckY * .5, pz0 + .32], concrete);
  box(group, [pw - 1.1, deckY - podiumH, pd - .45], [pcx - .15, podiumH + (deckY - podiumH) * .5, pcz + .2], loggiaVoid);

  // 懸挑二樓厚混凝土大平台
  box(group, [pw + .28, .24, pd + .24], [pcx + .06, deckY + .12, pcz - .04], concrete);
  // 平台上二樓玻璃廳與圓弧銀灰金屬屋頂（Photo 18 左上與 Photo 17 右遠景）
  const pavW = pw * .76;
  const pavCx = px0 + pavW * .5 + .15;
  box(group, [pavW, .82, pd - .18], [pavCx, deckY + .64, pcz], glass);
  const barrel = cylinder(group, (pd - .06) * .5, (pd - .06) * .5, pavW + .16, 16, [pavCx, deckY + 1.06, pcz], silverRoof);
  barrel.rotation.z = Math.PI / 2;
  barrel.scale.y = .42;

  // 左側（+X 東北角）室外大階梯與深色金屬扶手（Photo 18 最左側）
  const stairX = px1 - .42;
  for (let st = 0; st < 6; st += 1) {
    const sy = podiumH + st * .26;
    const sz = pz0 + .18 + st * .22;
    box(group, [.76, .24, .26], [stairX, sy + .12, sz], concrete);
  }
  const rail = box(group, [.06, .28, 1.55], [stairX + .36, 1.15, pcz], darkSteel, false);
  rail.rotation.x = -.62;

  // ---------- 6. 屋頂銀灰鋼構太陽能光電棚架（refs/07 衛星圖） ----------
  [
    { x: wcx, z: wcz - .4, w: ww - .4, d: wd * .65, y: westH },
    { x: ecx, z: ecz + .2, w: ew - .5, d: ed * .68, y: eastH },
  ].forEach((rack) => {
    for (let rz = rack.z - rack.d * .4; rz <= rack.z + rack.d * .42; rz += 1.25) {
      const panel = box(group, [rack.w, .07, .82], [rack.x, rack.y + .36, rz], solarDark, false);
      panel.rotation.x = -.1;
      [-rack.w * .42, rack.w * .42].forEach((rx) => {
        box(group, [.07, .34, .07], [rack.x + rx, rack.y + .2, rz], silverRoof, false);
      });
    }
  });

  buildingTag(group, '元智七館  BUILDING 7', [ecx - .5, eastH + 1.15, ecz - .3]);

  mergeBuildingGroup(THREE, group);
  scene.add(group);
  return group;
}
