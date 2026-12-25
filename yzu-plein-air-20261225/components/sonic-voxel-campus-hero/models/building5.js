import { mapPoint } from './campus-map.js';
import { mergeBuildingGroup } from './campus-collision.js';

// 元智五館（5A 圖書館巨型漏斗方框、右側退縮平頂三層水平長方塊翼樓／5B 彥公廳、後方書庫）。
// 參考依據：
// - round3_20261111/refs_round3/30_20261111_實景_圓環草坪平視五館漏斗與右側三層長翼及二館.jpg
// - round3_20261111/refs_round3/31_20261111_空拍_圓環俯視五館漏斗與右側退縮平頂三層長翼.jpg
// - refs/05, 06, 09（5A 清水混凝土漏斗方框、左側白格柵玻璃盒與雙細柱、中央通頂細柱、左後突出屋頂塊體）
// - refs/01, 07（後方書庫屋頂光電板與東側退縮平頂三層長翼／5B 彥公廳）
// - 嚴守邊界：u < 528（五館與六館四層翼之間）僅有步道與樹，絕不加任何虛構建物。
export const BUILDING5_FOOTPRINTS = (() => {
  const [ax0, az0] = mapPoint(528, 426);
  const [ax1, az1] = mapPoint(638, 540);
  const [bx0, bz0] = mapPoint(638, 442);
  const [bx1, bz1] = mapPoint(689, 502);
  return [
    { x: (ax0 + ax1) / 2, z: (az0 + az1) / 2, width: ax1 - ax0 + .16, depth: az1 - az0 + .16 },
    { x: (bx0 + bx1) / 2, z: (bz0 + bz1) / 2, width: bx1 - bx0 + .16, depth: bz1 - bz0 + .16 },
  ];
})();

export function makeBuilding5(deps) {
  const { THREE, scene, palette, box, buildingTag } = deps;
  const group = new THREE.Group();
  group.name = 'yuan-ze-building-5-library';

  // 偏冷灰清水混凝土與右側三層長翼中灰立面色調（對齊 refs/05, 06, 09 與 round3 30, 31 實景）
  const concrete = new THREE.MeshStandardMaterial({ color: '#c4c5bf', roughness: .92 });
  const concreteShade = new THREE.MeshStandardMaterial({ color: '#a5a6a0', roughness: .95, emissive: '#666762', emissiveIntensity: .5 });
  const wingConcrete = new THREE.MeshStandardMaterial({ color: '#9ea19c', roughness: .88 });
  const wingParapet = new THREE.MeshStandardMaterial({ color: '#d4d5cf', roughness: .84 });
  const voidDark = new THREE.MeshStandardMaterial({ color: '#2f3338', roughness: .92 });
  const gridLight = new THREE.MeshStandardMaterial({ color: '#dfdfd9', roughness: .58 });
  const louverWhite = new THREE.MeshStandardMaterial({ color: '#e5e7e9', roughness: .46, metalness: .16 });
  const roofDeck = new THREE.MeshStandardMaterial({ color: '#585c60', roughness: .86 });
  const solarDark = new THREE.MeshStandardMaterial({ color: '#1e3344', roughness: .36, metalness: .28 });
  const glass = palette.window;

  // ---------- 1. 5A 圖書館正面：清水混凝土「漏斗」巨型方框（u 528–638, v 446–540） ----------
  const [x0, zBack] = mapPoint(528, 446);
  const [x1, zFront] = mapPoint(638, 540);
  const w = x1 - x0;
  const d = zFront - zBack;
  const cx = (x0 + x1) / 2;
  const cz = (zBack + zFront) / 2;
  const H = 4.64;
  const podium = .28;
  const wallT = .64;
  const lip = .78;

  box(group, [w, podium, d], [cx, podium / 2, cz], concrete, false);
  [x0 + wallT / 2, x1 - wallT / 2].forEach((wx) => box(group, [wallT, H - podium, d], [wx, podium + (H - podium) / 2, cz], concrete));
  box(group, [w + .08, lip, d + .2], [cx, H - lip / 2, cz + .1], concrete);

  // 斜向底板：由前緣往內下降
  const soffitDrop = 1.06;
  const soffitLength = Math.hypot(d * .85, soffitDrop);
  const soffit = box(group, [w - wallT * 2, .14, soffitLength], [cx, H - lip - soffitDrop / 2, cz + d * .05], concreteShade, false);
  soffit.rotation.x = -Math.atan2(soffitDrop, d * .85);

  // 兩側牆內面向內收的斜板
  [-1, 1].forEach((side) => {
    const panel = box(group, [.12, H - lip - podium, d * .85], [cx + side * (w / 2 - wallT - .24), podium + (H - lip - podium) / 2, cz + d * .05], concreteShade, false);
    panel.rotation.y = side * .15;
  });

  const backTop = H - lip - soffitDrop;
  box(group, [w - wallT * 2, backTop - podium, .3], [cx, podium + (backTop - podium) / 2, zBack + .9], voidDark, false);

  // 方框前緣與側壁模板縫與明暗分節
  for (let y = 1.0; y < H - .2; y += .78) {
    [x0 + wallT / 2, x1 - wallT / 2].forEach((wx) => box(group, [wallT + .02, .025, .03], [wx, y, zFront + .01], concreteShade, false));
  }
  for (let i = 0; i < 3; i += 1) {
    box(group, [.05, 2.2, .24], [x0 - .01, 2.18, zBack + 1.15 + i * 1.25], glass, false);
  }

  // 框內左側：白色細格柵玻璃盒與下方兩支細柱（保留既有核心特徵）
  const innerLeft = x0 + wallT + .2;
  const boxWidth = w * .46;
  const gbx = innerLeft + boxWidth / 2;
  const gbBottom = podium + 1.3;
  const gbHeight = .98;
  const gbz = zFront - 1.0;
  box(group, [boxWidth, gbHeight, 1.08], [gbx, gbBottom + gbHeight / 2, gbz], glass, false);
  box(group, [boxWidth + .06, .1, 1.14], [gbx, gbBottom, gbz], gridLight, false);
  box(group, [boxWidth + .06, .08, 1.14], [gbx, gbBottom + gbHeight, gbz], gridLight, false);
  [.33, .66].forEach((t) => box(group, [boxWidth + .04, .035, .04], [gbx, gbBottom + gbHeight * t, gbz + .56], gridLight, false));
  for (let i = 0; i <= 10; i += 1) box(group, [.032, gbHeight, .04], [innerLeft + i * boxWidth / 10, gbBottom + gbHeight / 2, gbz + .56], gridLight, false);

  // 玻璃盒下方：深色門廳與兩支細柱
  box(group, [boxWidth, gbBottom - podium, .1], [gbx, podium + (gbBottom - podium) / 2, gbz - .3], glass, false);
  [innerLeft + .32, innerLeft + boxWidth - .32].forEach((px) => box(group, [.12, gbBottom - podium, .12], [px, podium + (gbBottom - podium) / 2, gbz + .4], gridLight));

  // 中央細柱直通頂板
  const columnX = gbx + boxWidth / 2 + .46;
  box(group, [.13, H - lip - podium - .1, .13], [columnX, podium + (H - lip - podium) / 2, zFront - .55], gridLight);

  // 右側框內：退縮白盒、挑出薄雨遮與室外階梯（refs/09 與 31 空拍圖中右）
  const rbx = x1 - wallT - .82;
  box(group, [1.22, .66, .88], [rbx, podium + 1.68, zFront - 1.38], gridLight);
  box(group, [1.04, .3, .05], [rbx, podium + 1.7, zFront - .92], glass, false);
  box(group, [1.28, 1.16, .1], [rbx, podium + .58, zFront - 1.56], glass, false);
  box(group, [1.02, .055, .66], [rbx - .04, podium + 1.08, zFront - .94], louverWhite, false);
  for (let step = 0; step < 5; step += 1) box(group, [.78, .095, .21], [rbx + .16, podium + .048 + step * .19, zFront - .3 - step * .21], palette.path, false);

  // 前方寬大台階與平台（外階低平，貼合廣場）
  for (let step = 0; step < 3; step += 1) {
    box(group, [w - .36 - step * .28, .075 + (2 - step) * .055, .34], [cx, (.075 + (2 - step) * .055) / 2, zFront + .17 + step * .3], palette.path, false);
  }

  // ---------- 2. 左後突出屋頂機電／電梯核與後方書庫（u 528–638, v 426–446，refs/07 & 31 左上） ----------
  const [, zRear] = mapPoint(528, 426);
  const rearD = zBack - zRear;
  const rearCz = (zRear + zBack) * .5;
  const rearH = 4.22;
  box(group, [w, rearH, rearD + .12], [cx, rearH * .5, rearCz], concrete);
  box(group, [w + .06, .15, rearD + .18], [cx, rearH + .075, rearCz], palette.roof);
  // 左上角高出主頂板的清水混凝土塊體（refs/09 與 31 左上）
  const [topLeftX1] = mapPoint(566, 446);
  const tlW = topLeftX1 - x0;
  box(group, [tlW, .6, 1.42], [x0 + tlW * .5, H + .3, zBack + .55], concrete);
  for (let lv = 0; lv < 4; lv += 1) {
    box(group, [w - .85, .25, .06], [cx, .86 + lv * .88, zRear - .01], glass, false);
  }
  // 5A 屋頂太陽能板陣列（refs/07 衛星圖）
  for (let row = 0; row < 3; row += 1) {
    const sz = zRear + .65 + row * 1.32;
    [-1.45, .25, 1.85].forEach((dx) => {
      const panel = box(group, [1.32, .07, .8], [cx + dx, (sz < zBack ? rearH : H) + .14, sz], solarDark, false);
      panel.rotation.x = .12;
    });
  }

  // ---------- 3. 右側退縮低矮平頂三層水平長方塊翼樓（含 5B 彥公廳，u 638–689, v 442–502） ----------
  // 依 round3 圖 30（平視）與圖 31（空拍）：
  // - 正面較 5A 右側混凝土翼牆明顯向北退縮約 2.0 單位，前方銜接淺色鋪面廣場
  // - 總高度僅三層（約 2.18，低於 5A 半高、對齊二館三樓頂），全棟平屋頂且四周有淺灰混凝土女兒牆壓頂，後方無高凸塊體
  // - 一樓為深色退縮騎樓柱列（五跨淺灰方柱與局部矮牆），二、三樓為五跨深色橫向帶狀窗配連續白色水平遮陽百葉條
  const [wx0, wzRear] = mapPoint(638, 442);
  const [wx1, wzFront] = mapPoint(689, 502);
  const wingW = wx1 - wx0;
  const wingD = wzFront - wzRear;
  const wingCx = (wx0 + wx1) * .5;
  const wingCz = (wzRear + wzFront) * .5;
  const arcadeH = .68;
  const wingH = 2.08;
  const parapetH = .1;

  // 翼樓前方退縮廣場鋪面（頂高 0.04 < minHeight 0.18，可自由行走）
  const [, apronZ1] = mapPoint(689, 536);
  const apronD = apronZ1 - wzFront;
  box(group, [wingW - .06, .04, apronD], [wingCx - .03, .02, wzFront + apronD * .5], palette.path, false);

  // 一樓退縮深色騎樓核體與五跨淺灰混凝土方柱列（圖 30 一樓陰影柱廊與白色矮台）
  box(group, [wingW - .08, arcadeH, wingD - .26], [wingCx - .04, arcadeH * .5, wingCz - .11], voidDark);
  box(group, [wingW - .24, arcadeH - .14, .06], [wingCx - .04, arcadeH * .5, wzFront - .22], glass, false);
  const bayCount = 5;
  for (let i = 0; i <= bayCount; i += 1) {
    const colX = wx0 + .06 + (wingW - .14) * (i / bayCount);
    box(group, [.11, arcadeH, .13], [colX, arcadeH * .5, wzFront - .06], wingParapet);
  }
  // 一樓柱間兩處淺色矮牆／花台（圖 30 底部細節）
  [1, 3].forEach((bayIdx) => {
    const bx = wx0 + .06 + (wingW - .14) * ((bayIdx + .5) / bayCount);
    box(group, [(wingW - .14) / bayCount - .16, .2, .14], [bx, .1, wzFront - .06], gridLight, false);
  });

  // 二、三樓水平長方塊主體、帶狀玻璃窗與五跨直欞分格（圖 30、31）
  const upperH = wingH - arcadeH;
  box(group, [wingW, upperH, wingD], [wingCx, arcadeH + upperH * .5, wingCz], wingConcrete);

  // 南向正面與東向側面二、三樓深色橫向長窗帶
  [[.82, .48], [1.46, .48]].forEach(([wy0, wh]) => {
    const wy = wy0 + wh * .5;
    box(group, [wingW - .18, wh, .06], [wingCx, wy, wzFront + .01], glass, false);
    box(group, [.06, wh, wingD - .24], [wx1 + .01, wy, wingCz], glass, false);
    box(group, [wingW - .24, wh * .75, .05], [wingCx, wy, wzRear - .01], glass, false);
  });

  // 五跨垂直混凝土結構柱肋與細直欞（圖 30 二、三樓窗格分節）
  for (let i = 0; i <= bayCount; i += 1) {
    const px = wx0 + .06 + (wingW - .14) * (i / bayCount);
    box(group, [.075, upperH, .07], [px, arcadeH + upperH * .5, wzFront + .015], wingConcrete, false);
    if (i < bayCount) {
      const midX = px + ((wingW - .14) / bayCount) * .5;
      box(group, [.03, upperH - .16, .05], [midX, arcadeH + upperH * .5, wzFront + .02], wingConcrete, false);
    }
  }
  // 樓層水平腰帶（2F 底樑、3F 樓板帶）
  [.75, 1.39].forEach((by) => {
    box(group, [wingW + .03, .12, wingD + .03], [wingCx, by, wingCz], wingConcrete, false);
  });

  // 連續細白水平遮陽百葉條（圖 31 空拍最醒目的橫向白色細線，包覆正面並轉折至東側前段）
  [.9, 1.08, 1.24, 1.54, 1.72, 1.88].forEach((ly) => {
    box(group, [wingW + .05, .028, .08], [wingCx, ly, wzFront + .035], louverWhite, false);
    box(group, [.08, .028, wingD * .55], [wx1 + .035, ly, wzFront - wingD * .275], louverWhite, false);
  });

  // 平屋頂深灰防水層與四周淺灰混凝土女兒牆框（圖 31 空拍平屋頂特徵）
  box(group, [wingW - .16, .05, wingD - .16], [wingCx, wingH + .025, wingCz], roofDeck, false);
  box(group, [wingW + .08, parapetH, .12], [wingCx, wingH + parapetH * .5, wzFront - .02], wingParapet);
  box(group, [wingW + .08, parapetH, .12], [wingCx, wingH + parapetH * .5, wzRear + .02], wingParapet);
  box(group, [.12, parapetH, wingD + .04], [wx1 - .02, wingH + parapetH * .5, wingCz], wingParapet);
  box(group, [.12, parapetH, wingD + .04], [wx0 + .04, wingH + parapetH * .5, wingCz], wingParapet);

  // 5A 右側混凝土翼牆與長翼交界處的細高柏樹（圖 30、31 轉角綠樹點綴，不遮擋長翼立面）
  const treeX = x1 + .22;
  const treeZ = zFront - .62;
  box(group, [.16, .52, .16], [treeX, .26, treeZ], palette.trunk);
  [[.46, .68, .78], [.36, .62, 1.32], [.24, .5, 1.78]].forEach(([tw, th, ty]) => {
    box(group, [tw, th, tw], [treeX, ty, treeZ], palette.leaf);
  });

  buildingTag(group, '元智五館 圖書館  LIBRARY', [cx + .2, H + .72, cz]);

  mergeBuildingGroup(THREE, group);
  scene.add(group);
  return group;
}
