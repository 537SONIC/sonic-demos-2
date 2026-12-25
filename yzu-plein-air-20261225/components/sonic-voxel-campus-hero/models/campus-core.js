// 校園共用組裝（首頁 3D、3D 校園實驗室、像素校園趕課遊戲共用）。
// 2026-11-17 自 hero-scene.js 與 lab-scene.js 兩份逐字相同的段落抽出：配色、館舍配置、box／cylinder／標籤工具、
// 底圖與各館模型的建立順序、碰撞註冊、二館—三館軸線路燈。抽出前後首頁與實驗室頁的行為相同。
// 選項（都不給時與原本兩頁完全一致）：
// - buildingTag：自訂建物名牌的做法（趕課遊戲用自己的像素門牌，不放永遠面向鏡頭的名牌）。
// - collisionOptions：轉交給 createCampusCollision 的額外選項（趕課遊戲用來接上校外街區的碰撞）。
import { makeBuilding1 } from './building1.js';
import { makeBuilding2 } from './building2.js';
import { makeBuilding3 } from './building3.js';
import { makeBuilding5 } from './building5.js';
import { makeBuilding6 } from './building6.js';
import { makeBuilding7 } from './building7.js';
import { buildCampusMap, mapPoint } from './campus-map.js';
import { createCampusCollision } from './campus-collision.js';
import { makePavilionCafe, makeChunYuTang } from './campus-pavilions.js';

export function createCampusCore({ THREE, scene, onStaticChange = null, buildingTag: customBuildingTag = null, collisionOptions = {} }) {
  const palette = {
    grass: new THREE.MeshStandardMaterial({ color: '#397c47', roughness: .92 }),
    path: new THREE.MeshStandardMaterial({ color: '#c5b99d', roughness: .98 }),
    water: new THREE.MeshStandardMaterial({ color: '#167ba7', emissive: '#0b3e6b', emissiveIntensity: .28, roughness: .28, metalness: .12 }),
    track: new THREE.MeshStandardMaterial({ color: '#b9634b', roughness: .92 }),
    turf: new THREE.MeshStandardMaterial({ color: '#4c9148', roughness: .95 }),
    dirt: new THREE.MeshStandardMaterial({ color: '#bb8750', roughness: .94 }),
    stone: new THREE.MeshStandardMaterial({ color: '#465159', roughness: .7, metalness: .16 }),
    lamp: new THREE.MeshStandardMaterial({ color: '#ffe6a2', emissive: '#e6a94d', emissiveIntensity: .55, roughness: .5 }),
    wall: new THREE.MeshStandardMaterial({ color: '#c5c4bd', roughness: .86 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#a9aaa5', roughness: .94 }),
    window: new THREE.MeshStandardMaterial({ color: '#284d5c', emissive: '#163745', emissiveIntensity: .3, roughness: .38 }),
    roof: new THREE.MeshStandardMaterial({ color: '#545854', roughness: .78 }),
    trunk: new THREE.MeshStandardMaterial({ color: '#68412d', roughness: .95 }),
    leaf: new THREE.MeshStandardMaterial({ color: '#23643d', roughness: .9 }),
    skin: new THREE.MeshStandardMaterial({ color: '#f5bd7b', roughness: .76 }),
    skinShadow: new THREE.MeshStandardMaterial({ color: '#d89157', roughness: .81 }),
    hair: new THREE.MeshStandardMaterial({ color: '#1f1714', roughness: .92 }),
    hairWarm: new THREE.MeshStandardMaterial({ color: '#38241b', roughness: .9 }),
    hairLight: new THREE.MeshStandardMaterial({ color: '#63402c', roughness: .88 }),
    brick: new THREE.MeshStandardMaterial({ color: '#9a5a42', roughness: .9 }),
    suit: new THREE.MeshStandardMaterial({ color: '#15191f', roughness: .88 }),
    shirt: new THREE.MeshStandardMaterial({ color: '#303946', roughness: .85 }),
    eyeWhite: new THREE.MeshStandardMaterial({ color: '#fff8eb', roughness: .65 }),
    eyeDark: new THREE.MeshStandardMaterial({ color: '#191719', roughness: .72 }),
    mouth: new THREE.MeshStandardMaterial({ color: '#6e3b2c', roughness: .8 }),
    orange: new THREE.MeshStandardMaterial({ color: '#ff701f', emissive: '#ff5b16', emissiveIntensity: .18, roughness: .62 }),
    blue: new THREE.MeshStandardMaterial({ color: '#0875d1', emissive: '#005bb6', emissiveIntensity: .13, roughness: .65 }),
  };

  // 依元智大學總務處 2026-04 現行校園平面圖量測：以六館前圓環中心
  // (-10, 0) 為基準，約每 16 個地圖像素換算 1 個場景單位。
  const campusLayout = {
    building5: { x: -8.9, z: -8.2, rotation: 0 },                   // 圓環北側，5A／5B 東西向展開
    building2: { x: 0.8, z: -8.2, rotation: 0 },                    // 五館東側，中央入口軸線朝南
    building6: { x: -17.0, z: 0.0, rotation: Math.PI / 2 },         // 圓環正西，高塔與四層翼縮回官方圖占地
    building1: { x: -13.5, z: 8.4, rotation: Math.PI / 2 },         // 圓環西南側，主立面朝東、面向三館
    // 三館長軸為南北向；local +Z 旋至西側，使正面隔著中央空間朝向一館。
    building3: { x: 0.8, z: 7.8, rotation: -Math.PI / 2 },
    building7: { x: 7.9, z: 7.8, rotation: 0 },                     // 三館東側近鄰，南北長軸、前廣場朝北
  };

  function box(parent, size, position, material, cast = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function cylinder(parent, radiusTop, radiusBottom, height, segments, position, material) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function buildingTag(parent, name, position) {
    if (customBuildingTag) { customBuildingTag(parent, name, position); return; }
    const width = Math.max(500, Math.round(name.length * 22 + 88));
    const label = makeLabel(name, '#071a3e', '#f5eee0', width, 82, 31);
    label.position.set(...position);
    parent.add(label);
  }

  function makeArrivalFurniture(collisionObj = null) {
    // 路燈沿二館—三館南北軸線兩側排列；中央交會處的思新石周邊不設路燈。
    const [axisX] = mapPoint(752, 0);
    [-3.4, -2.0, 1.5, 2.9].forEach((z) => {
      [-1.12, 1.12].forEach((offset) => {
        box(scene, [.09, 1.72, .09], [axisX + offset, .86, z], palette.suit, false);
        box(scene, [.34, .16, .34], [axisX + offset, 1.73, z], palette.lamp, false);
        collisionObj?.addStaticCircle({ x: axisX + offset, z, r: .2, tag: 'lamp' });
      });
    });
  }

  function makeLabel(text, background, foreground, width = 512, height = 160, fontSize = 64) {
    const canvas2d = document.createElement('canvas');
    canvas2d.width = width;
    canvas2d.height = height;
    const ctx = canvas2d.getContext('2d');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, width - 10, height - 10);
    ctx.fillStyle = foreground;
    ctx.font = `800 ${fontSize}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2 + 3, width - 38);
    const texture = new THREE.CanvasTexture(canvas2d);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(width / 170, height / 170, 1);
    sprite.renderOrder = 3;
    return sprite;
  }

  // 各館模型各自置於 models/，只透過這組穩定依賴接入主場景。
  const buildingDeps = {
    THREE,
    scene,
    palette,
    layout: campusLayout,
    box,
    cylinder,
    buildingTag,
  };

  const campus = buildCampusMap({ THREE, scene, palette, box, cylinder, buildingTag });
  const collisionSystem = createCampusCollision({ THREE, campus, onStaticChange, ...collisionOptions });

  const building6Model = makeBuilding6(buildingDeps);
  building6Model.scale.set(.85, 1, .85);
  const building5Model = makeBuilding5(buildingDeps);
  const building1Model = makeBuilding1(buildingDeps);
  const building2Model = makeBuilding2(buildingDeps);
  const building3Model = makeBuilding3(buildingDeps);
  const building7Model = makeBuilding7(buildingDeps);
  // 二館東南側半戶外餐飲亭（Photos 20, 23）與林蔭大道東側 28 春雨堂（11504 平面圖）。
  const cafeModel = makePavilionCafe(buildingDeps, campus.cafe);
  const chunYuTangModel = makeChunYuTang(buildingDeps, campus.chunYuTang);
  const buildingGroups = [building6Model, building5Model, building1Model, building2Model, building3Model, building7Model, cafeModel, chunYuTangModel];
  buildingGroups.forEach((grp) => collisionSystem.registerBuilding(grp));

  makeArrivalFurniture(collisionSystem);

  return {
    palette, campusLayout, box, cylinder, makeLabel, buildingTag, buildingDeps, campus, collisionSystem, buildingGroups,
    models: { building1Model, building2Model, building3Model, building5Model, building6Model, building7Model, cafeModel, chunYuTangModel },
  };
}
