// 首頁與 3D 校園實驗室的共用入口。獨立的趕課遊戲仍使用原版 models/。
import { buildings } from '../v9/geo.js';
import { buildCampusMap,fromMetres } from './campus-map.js';
import { createCampusCollision } from './campus-collision.js';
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


  const campusLayout={};
  for(const b of buildings.filter(b=>/^0[1-7]$/.test(b.id))){
    const [x,z]=fromMetres(b.center[0],b.center[2]);
    campusLayout['building'+Number(b.id)]={x,z};
  }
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


  const campus=buildCampusMap({THREE,scene,palette,box,cylinder,buildingTag});
  const collisionSystem=createCampusCollision({THREE,campus,onStaticChange,...collisionOptions});
  return {palette,campusLayout,box,cylinder,makeLabel,buildingTag,campus,collisionSystem};
}
