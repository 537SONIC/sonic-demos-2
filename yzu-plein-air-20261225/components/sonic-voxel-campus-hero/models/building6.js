import { mergeBuildingGroup } from './campus-collision.js';

// 元智六館：十四層三段式高塔（含預鑄溝縫、橫長條窗與懸挑小陽台）、四層長翼、一樓深色玻璃門廳盒、長條淺水池與北端 6A 有庠廳。
// 參考依據：
// - refs/03_20261018_街景_圓環旁六館高塔_2011-11.png（高塔預鑄石材分縫、四格橫長條窗、右側成列懸挑小陽台與深色護欄）
// - refs/06_20261018_街景_圓環草坪看五館圖書館B_2011-11.png、refs/09_20261018_空拍_五館圖書館與圓環草坪.png（四層長翼立面雙併方窗、一樓外凸深色玻璃門廳盒、前方長條形淺水池與矮牆石凳）
// - refs/08_20261018_照片_六館高塔與五館圖書館.png、refs/11_20261018_照片_六館與五館同角度對照.png（高塔三段構成、頂部黑色厚挑簷與後方白色圓柱）
// - refs/01_20261014_115-6行政會議p135_環校道路車行方向.png、refs/07_20261018_衛星圖_校園中段.png（長翼北端相連之 6A 有庠廳階梯演講廳與北向廣場入口）
export function makeBuilding6(deps) {
  const { THREE, scene, palette, layout, box, cylinder, buildingTag } = deps;
  const group = new THREE.Group();
  group.name = 'yuan-ze-building-6';
  const { x, z, rotation = 0 } = layout.building6;

  const wall = palette.wall;
  const concrete = palette.concrete;
  const roof = palette.roof;
  const windowMat = palette.window;
  const path = palette.path;
  const darkMetal = palette.stone ?? palette.roof;
  const water = palette.water ?? windowMat;

  const charcoal = new THREE.MeshStandardMaterial({ color: '#2d3137', roughness: .7 });
  const stone = new THREE.MeshStandardMaterial({ color: '#d8d7d1', roughness: .84 });
  const stoneSeam = new THREE.MeshStandardMaterial({ color: '#b7b6af', roughness: .9 });
  const darkGlass = new THREE.MeshStandardMaterial({ color: '#1d2936', roughness: .28, metalness: .32, emissive: '#0b1422', emissiveIntensity: .25 });
  const smallWindow = new THREE.MeshStandardMaterial({ color: '#3b4a5a', roughness: .38 });
  const capBlack = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: .7 });
  const audRoof = new THREE.MeshStandardMaterial({ color: '#8f969d', roughness: .6, metalness: .22 });

  // ---------- 1. 十四層三段式高塔（保留既有核心結構，細化朝圓環面長條窗、溝縫與懸挑陽台） ----------
  const floors = 14;
  const rise = .8;
  const towerHeight = floors * rise + .3;

  // 中段淺灰預鑄石材主體
  box(group, [3.0, towerHeight - .3, 3.4], [.1, (towerHeight - .3) / 2, 0], stone);
  // 南側（本地 -X）深炭灰板樓
  box(group, [1.35, towerHeight + .2, 3.7], [-2.05, (towerHeight + .2) / 2, .05], charcoal);

  for (let f = 0; f < floors; f += 1) {
    const y = .72 + f * rise;
    // 預鑄混凝土水平分縫線（refs/03 右側清晰可見）
    box(group, [2.98, .035, .04], [.1, y + .38, 1.71], stoneSeam, false);

    // 南面與炭灰段小方窗
    [-.5, .55].forEach((dz) => box(group, [.05, .26, .26], [-2.74, y, dz], smallWindow, false));
    [-2.4, -1.75].forEach((dx) => box(group, [.24, .26, .05], [dx, y, 1.92], smallWindow, false));

    // 朝圓環石材面：左側四格橫長條窄窗（refs/03 右側實景）
    box(group, [.96, .22, .05], [-.72, y, 1.72], smallWindow, false);
    [-.96, -.72, -.48].forEach((mx) => box(group, [.035, .24, .06], [mx, y, 1.73], stoneSeam, false));

    // 右側成列懸挑小陽台與深色金屬細護欄（refs/03 右側最具辨識度的立體陰影序列，2F 以上）
    if (f >= 1 && f < floors - 1) {
      const bx = .24;
      box(group, [.54, .06, .38], [bx, y - .22, 1.88], stone);
      box(group, [.56, .03, .03], [bx, y - .02, 2.06], capBlack, false);
      [-.26, .26].forEach((sd) => {
        box(group, [.03, .2, .38], [bx + sd, y - .11, 1.88], capBlack, false);
      });
      box(group, [.34, .34, .05], [bx, y, 1.72], smallWindow, false);
    }
  }
  // 垂直預鑄分縫
  [-1.25, -.18].forEach((vx) => {
    box(group, [.035, towerHeight - .6, .04], [vx, (towerHeight - .3) / 2, 1.71], stoneSeam, false);
  });

  // 內凹深色玻璃窄帶與北側白色收邊
  box(group, [.68, towerHeight - 1.0, .12], [.82, (towerHeight - 1.0) / 2 + .3, 1.66], darkGlass, false);
  for (let f = 1; f < floors; f += 1) box(group, [.7, .04, .05], [.82, .3 + f * rise, 1.73], stone, false);
  box(group, [.45, towerHeight - .3, 3.5], [1.38, (towerHeight - .3) / 2, 0], stone);

  // 頂部黑色厚帽簷與後方突出白色圓柱
  box(group, [2.3, .75, 4.2], [.95, towerHeight + .15, .35], capBlack);
  box(group, [2.1, .1, 3.9], [.95, towerHeight - .27, .35], darkGlass, false);
  cylinder(group, .95, .95, 2.2, 20, [-.6, towerHeight + .4, -1.0], stone);
  box(group, [.6, .3, .06], [-.6, towerHeight + 1.1, -.04], smallWindow, false);

  // 一樓門廳與寬深色雨遮
  box(group, [2.4, .9, .1], [0, .45, 1.76], windowMat, false);
  box(group, [2.8, .1, .82], [0, 1.02, 2.06], capBlack, false);

  // ---------- 2. 四層長翼（本地 +X 延伸）＋一樓深色玻璃門廳盒＋前方長條淺水池（refs/06, 09） ----------
  const wingLength = 7.4;
  const wingDepth = 4.35;
  const wingX = 5.1;
  const wingZ = .38;
  const wingFloorCount = 4;
  const wingFloorRise = 1.02;
  const wingFrontZ = wingZ + wingDepth / 2;

  box(group, [wingLength, 4.34, wingDepth], [wingX, 2.17, wingZ], stone);
  box(group, [wingLength + .34, .3, wingDepth + .32], [wingX, 4.49, wingZ], roof);

  // 正立面：一樓柱廊深退＋二至四樓規律雙併格窗與混凝土立柱（refs/06 左側）
  box(group, [wingLength - .5, .86, .1], [wingX, .52, wingFrontZ - .16], darkGlass, false);
  for (let floor = 1; floor < wingFloorCount; floor += 1) {
    const wy = .86 + floor * wingFloorRise;
    box(group, [wingLength - .44, .62, .08], [wingX, wy, wingFrontZ + .02], windowMat, false);
    box(group, [wingLength - .24, .14, .16], [wingX, wy - .38, wingFrontZ + .08], stoneSeam, false);
  }
  for (let col = -wingLength / 2 + .45; col <= wingLength / 2 - .4; col += .88) {
    box(group, [.16, 4.22, .22], [wingX + col, 2.15, wingFrontZ + .08], stone, false);
  }

  // 一樓外凸深色玻璃入口方盒（refs/06 左下角樹後特徵）
  box(group, [1.55, 1.08, .56], [2.95, .58, wingFrontZ + .28], darkGlass);
  box(group, [1.65, .1, .64], [2.95, 1.15, wingFrontZ + .28], stoneSeam, false);

  // 背立面（面向西側環校道路）窗帶
  for (let floor = 0; floor < wingFloorCount; floor += 1) {
    const wy = .86 + floor * wingFloorRise;
    box(group, [wingLength - .5, .52, .08], [wingX, wy, wingZ - wingDepth / 2 - .02], windowMat, false);
    box(group, [wingLength - .3, .12, .14], [wingX, wy - .34, wingZ - wingDepth / 2 - .07], stoneSeam, false);
  }

  // 塔與長翼交接處之玻璃入口脊
  box(group, [1.05, 4.42, 4.52], [1.72, 2.21, wingZ], wall);
  box(group, [.66, 3.68, 4.58], [1.9, 1.84, wingZ + .02], windowMat, false);
  box(group, [1.38, .16, 4.78], [1.92, 2.32, wingZ], roof, false);

  // 長翼前方長條形淺反射水池與石材池緣、矮石凳（refs/06 左下、refs/09 左下，避開北段 Strategy 看板）
  const poolX = 3.08;
  const poolLen = 2.45;
  const poolW = .76;
  const poolZ = wingFrontZ + .58; // lz ≈ 3.14 -> wx ≈ -14.33，位於圓環西北綠帶內
  box(group, [poolLen, .22, poolW], [poolX, .11, poolZ], stoneSeam);
  box(group, [poolLen - .18, .08, poolW - .18], [poolX, .21, poolZ], water, false);
  [-poolLen * .5 + .06, poolLen * .5 - .06].forEach((px) => {
    box(group, [.12, .26, poolW], [poolX + px, .13, poolZ], stone, false);
  });
  [-poolW * .5 + .06, poolW * .5 - .06].forEach((pz) => {
    box(group, [poolLen, .26, .12], [poolX, .13, poolZ + pz], stone, false);
  });
  // 池畔兩座矮石長凳（refs/03 右下與 refs/06 左下）
  [-.68, .68].forEach((bx) => {
    box(group, [.52, .22, .22], [poolX + bx, .11, poolZ + .52], stoneSeam);
  });

  // ---------- 3. 北端相連之 6A 有庠廳（lx 8.6..11.45 -> v≈493..548，階梯演講廳與北向門廊，refs/01, 07） ----------
  const audX0 = 8.55;
  const audX1 = 11.42;
  const audLen = audX1 - audX0;
  const audCx = (audX0 + audX1) * .5;
  const audZ0 = -1.92;
  const audZ1 = 2.66; // 東緣對齊長翼正立面，完全不侵入五六館間巷道與 Strategy 看板
  const audDepth = audZ1 - audZ0;
  const audCz = (audZ0 + audZ1) * .5;
  const audH = 3.56;

  box(group, [audLen, .26, audDepth], [audCx, .13, audCz], stoneSeam, false);
  box(group, [audLen - .08, audH - .26, audDepth - .08], [audCx, .26 + (audH - .26) * .5, audCz], stone);
  // 演講廳微斜金屬聲學屋頂與天窗光電帶（refs/07 北側銀白斜頂）
  const audSlope = box(group, [audLen + .2, .22, audDepth + .2], [audCx, audH + .12, audCz], audRoof);
  audSlope.rotation.z = -.04;
  [-.75, .75].forEach((dz) => {
    box(group, [audLen - .7, .08, .68], [audCx, audH + .26, audCz + dz], darkGlass, false);
  });
  // 東向與西向折板高窗與實牆節奏
  for (let i = 0; i < 3; i += 1) {
    const ax = audX0 + .58 + i * .86;
    box(group, [.34, 1.85, .07], [ax, 1.92, audZ1 + .01], windowMat, false);
    box(group, [.34, 1.65, .07], [ax, 1.92, audZ0 - .01], windowMat, false);
  }
  // 北向（本地 +X，面向 PLAZAS_PX 有庠廳北廣場）門廳柱列與雨棚
  box(group, [.1, 1.65, 2.4], [audX1 + .01, 1.08, audCz + .2], darkGlass, false);
  box(group, [.56, .14, 2.85], [audX1 + .24, 1.98, audCz + .2], capBlack, false);
  [-1.1, 0, 1.1].forEach((dz) => {
    box(group, [.16, 1.92, .16], [audX1 + .38, .96, audCz + .2 + dz], stone);
  });
  box(group, [.46, .14, 2.7], [audX1 + .22, .07, audCz + .2], path, false);

  buildingTag(group, '元智六館  BUILDING 6', [.15, 14.2, .15]);
  buildingTag(group, '有庠廳  6A', [audCx + .2, audH + .95, audCz]);

  mergeBuildingGroup(THREE, group);
  group.position.set(x, 0, z);
  group.rotation.y = rotation;
  scene.add(group);
  return group;
}
