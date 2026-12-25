import { mergeBuildingGroup } from './campus-collision.js';
import { groundHeightAt } from './campus-map.js';

// 二館東南側半戶外平頂餐飲亭與林蔭大道東側 28 春雨堂教職員餐廳。
// 參考依據：
// - round2_20261111/refs_round2/20_20261111_街景_二館南向雙圓柱凹入正門與右側餐飲亭_2011-11.jpg
// - round2_20261111/refs_round2/23_20261111_街景_二館南門與思新石及餐飲亭_2011-11.jpg（二館東南角樹蔭下深色細柱平頂半戶外咖啡亭與西側三座白色弧形花園拱架）
// - refs/07_20261018_衛星圖_校園中段.png、refs/01_20261014_115-6行政會議p135_環校道路車行方向.png 與 11504 校園平面圖（林蔭大道東側中段 u≈606, v≈1036 之 28 春雨堂獨立一層坡頂餐廳）
// 供首頁（hero-scene.js）與 3D 校園實驗室（lab-scene.js）共用，並統一納入網格投影碰撞系統。

export function makePavilionCafe(deps, [baseX, baseZ]) {
  const { THREE, scene, palette, box, cylinder, buildingTag } = deps;
  const group = new THREE.Group();
  group.name = 'building2-garden-cafe-pavilion';

  const cx = baseX + .18;
  const cz = baseZ;
  const w = 1.98;
  const d = 1.44;

  const deckStone = new THREE.MeshStandardMaterial({ color: '#aba498', roughness: .9 });
  const roofWarm = new THREE.MeshStandardMaterial({ color: '#6b645c', roughness: .78 });
  const fasciaDark = new THREE.MeshStandardMaterial({ color: '#373634', roughness: .72 });
  const timber = new THREE.MeshStandardMaterial({ color: '#8f623d', roughness: .84 });
  const archWhite = new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: .68 });

  // 石木混搭低基座（高度 0.22 納入碰撞外框，避免角色穿入餐桌區）
  box(group, [w, .22, d], [cx, .11, cz], deckStone, false);
  // 後側服務吧台與半高備餐室（Photos 20, 23 樹蔭下半開放平頂亭）
  box(group, [w * .52, 1.12, d * .56], [cx + w * .2, .78, cz - d * .16], palette.wall);
  box(group, [w * .48, .48, .16], [cx + w * .18, .46, cz + .18], timber);
  box(group, [w * .42, .42, .06], [cx + w * .2, .92, cz + .14], palette.lamp, false);

  // 四角與中跨深色細鋼柱＋大挑簷薄平頂（Photo 20 右下特徵）
  [cx - w * .44, cx, cx + w * .44].forEach((px) => {
    [cz - d * .42, cz + d * .42].forEach((pz) => {
      box(group, [.07, 1.16, .07], [px, .8, pz], fasciaDark);
    });
  });
  box(group, [w + .38, .1, d + .36], [cx, 1.42, cz], roofWarm);
  box(group, [w + .42, .05, d + .4], [cx, 1.46, cz], fasciaDark, false);

  // 半戶外座位區兩組圓桌椅
  [-.32, .28].forEach((dz) => {
    const tx = cx - w * .24;
    const tz = cz + dz;
    cylinder(group, .22, .22, .04, 12, [tx, .58, tz], timber);
    cylinder(group, .04, .05, .36, 8, [tx, .4, tz], fasciaDark);
    [-.24, .24].forEach((sx) => {
      box(group, [.12, .22, .12], [tx + sx, .33, tz], timber, false);
    });
  });

  // 西側步道邊三座白色弧形花園拱門架（Photos 20, 23 餐飲亭前方顯著白色拱架）
  const archX = cx - w * .5 + .04;
  [-.42, 0, .42].forEach((dz) => {
    const az = cz + dz;
    [-.14, .14].forEach((oz) => {
      box(group, [.035, .96, .035], [archX, .68, az + oz], archWhite, false);
    });
    const topArc = cylinder(group, .15, .15, .04, 12, [archX, 1.16, az], archWhite);
    topArc.rotation.z = Math.PI / 2;
    topArc.scale.z = .55;
  });

  buildingTag(group, '二館餐飲亭  CAFE', [cx, 2.22, cz]);

  mergeBuildingGroup(THREE, group);
  scene.add(group);
  return group;
}

export function makeChunYuTang(deps, [baseX, baseZ]) {
  const { THREE, scene, palette, box, buildingTag } = deps;
  const group = new THREE.Group();
  group.name = 'yuan-ze-chun-yu-tang-28';

  const cx = baseX + .04;
  const cz = baseZ + .1;
  const gy = groundHeightAt(cx, cz);
  const w = 1.56;
  const d = 1.46;
  const podiumH = .22;
  const wallH = 1.32;

  const plaster = new THREE.MeshStandardMaterial({ color: '#dfd9cb', roughness: .86 });
  const woodFrame = new THREE.MeshStandardMaterial({ color: '#6b472d', roughness: .82 });
  const slateRoof = new THREE.MeshStandardMaterial({ color: '#4d5359', roughness: .68 });

  // 基座向下延伸 0.14 嵌入緩坡草地，避免北側懸空
  box(group, [w, podiumH + .14, d], [cx, gy + (podiumH - .14) * .5, cz], palette.concrete, false);
  box(group, [w - .08, wallH, d - .08], [cx, gy + podiumH + wallH * .5, cz], plaster);

  // 面向林蔭大道（-X 西向）木框玻璃門廊與暖光窗帶
  box(group, [.06, .88, d * .68], [cx - w * .5 + .03, gy + podiumH + .56, cz], palette.window, false);
  for (let dz = -d * .3; dz <= d * .31; dz += .3) {
    box(group, [.08, .92, .05], [cx - w * .5 + .02, gy + podiumH + .56, cz + dz], woodFrame, false);
  }
  box(group, [.34, .08, .86], [cx - w * .5 - .14, gy + podiumH + 1.06, cz], woodFrame);
  box(group, [.28, .22, .78], [cx - w * .5 - .12, gy + .01, cz], palette.path, false);

  // 四坡深灰瓦簷屋頂
  box(group, [w + .28, .12, d + .28], [cx, gy + podiumH + wallH + .06, cz], slateRoof);
  box(group, [w * .72, .16, d * .72], [cx, gy + podiumH + wallH + .2, cz], slateRoof);
  box(group, [.18, .1, d * .44], [cx, gy + podiumH + wallH + .32, cz], woodFrame, false);

  buildingTag(group, '春雨堂  CHUN YU TANG', [cx, gy + podiumH + wallH + 1.02, cz]);

  mergeBuildingGroup(THREE, group);
  scene.add(group);
  return group;
}
