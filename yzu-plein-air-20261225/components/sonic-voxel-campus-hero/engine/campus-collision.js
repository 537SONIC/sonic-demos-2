import {registerPassage} from "./walker-body.js";
// 校園碰撞、模型投影外框推導與平滑貼牆滑行共用模組（首頁與 3D 校園實驗室共用）。
// 規則：
// 1. 第九版套用 GLB 實際剖面。舊版獨立網格可繼續透過 registerBuilding 註冊。
// 2. 靜態障礙物（建物、水池、樹幹、路燈、看板、石碑、雕塑、涼亭、圍網、校門結構、節慶與事件地面道具）納入尋路網格與即時移動檢查。
// 3. 動態障礙物（行駛或停等車輛、移動中的事件角色）僅納入即時移動滑行與避讓，不污染 A* 快取網格。

import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { pointInPolygon, groundHeightAt, fromMetres } from './campus-map.js';
import { walkerRadius, sweepPadding } from './navigation-clearance.js';
import { registerGroundProps } from './navigation-ground.js';
import { osm } from '../v9/geo.js';

function distToSegmentSq(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-8) return (px - ax) * (px - ax) + (pz - az) * (pz - az);
  let t = ((px - ax) * vx + (pz - az) * vz) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = ax + vx * t;
  const cz = az + vz * t;
  return (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
}

function pointNearPolygonEdge(px, pz, polygon, margin) {
  if (margin <= 0) return false;
  const mSq = margin * margin;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [ax, az] = polygon[i];
    const [bx, bz] = polygon[j];
    if (distToSegmentSq(px, pz, ax, az, bx, bz) < mSq) return true;
  }
  return false;
}

function hitBox2D(px, pz, box, rad = 0) {
  let dx = px - box.x;
  let dz = pz - box.z;
  if (box.cos !== undefined) {
    const lx = dx * box.cos - dz * box.sin;
    const lz = dx * box.sin + dz * box.cos;
    dx = lx;
    dz = lz;
  }
  const qx = Math.abs(dx) - box.hw;
  const qz = Math.abs(dz) - box.hd;
  if (qx <= 0 && qz <= 0) return true;
  if (rad <= 0) return false;
  const ox = Math.max(0, qx);
  const oz = Math.max(0, qz);
  return ox * ox + oz * oz < rad * rad;
}

function hitCircle2D(px, pz, circle, rad = 0) {
  const dx = px - circle.x;
  const dz = pz - circle.z;
  const r = circle.r + rad;
  return dx * dx + dz * dz < r * r;
}

// 將獨立建物群組內的靜態 Mesh 依材質與陰影屬性批次合併，保留 Sprite 名牌與群組層級變換，大幅降低全場 Draw calls。
export function mergeBuildingGroup(THREE, group) {
  group.updateMatrixWorld(true);
  const invGroup = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const relMatrix = new THREE.Matrix4();
  const batches = new Map();
  const toRemove = [];

  group.traverse((obj) => {
    if (obj === group || !obj.isMesh || obj.isSprite || obj.isInstancedMesh || obj.userData?.noMerge) return;
    if (!obj.geometry || Array.isArray(obj.material)) return;
    relMatrix.multiplyMatrices(invGroup, obj.matrixWorld);
    const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    g.applyMatrix4(relMatrix);
    Object.keys(g.attributes).forEach((attr) => {
      if (!['position', 'normal', 'uv'].includes(attr)) g.deleteAttribute(attr);
    });
    g.clearGroups();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
    }
    const cast = obj.castShadow ? 1 : 0;
    const receive = obj.receiveShadow ? 1 : 0;
    const key = `${obj.material.uuid}:${cast}:${receive}`;
    if (!batches.has(key)) batches.set(key, { material: obj.material, cast: Boolean(cast), receive: Boolean(receive), geometries: [] });
    batches.get(key).geometries.push(g);
    toRemove.push(obj);
  });

  toRemove.forEach((obj) => {
    obj.parent?.remove(obj);
    obj.geometry?.dispose?.();
  });

  batches.forEach(({ material, cast, receive, geometries }) => {
    const merged = geometries.length === 1 ? geometries[0] : mergeGeometries(geometries, false);
    if (geometries.length > 1) geometries.forEach((g) => g.dispose());
    if (!merged) return;
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    group.add(mesh);
  });

  return group;
}

function segmentTouchesRect(x1, z1, x2, z2, rx0, rz0, rx1, rz1) {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dz = z2 - z1;
  const p = [-dx, dx, -dz, dz];
  const q = [x1 - rx0, rx1 - x1, z1 - rz0, rz1 - z1];
  for (let i = 0; i < 4; i += 1) {
    if (Math.abs(p[i]) < 1e-8) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

// 由 Three.js 群組實際網格三角形投影切出緊貼輪廓的平面碰撞矩形組：
// - 自動排除貼地步道（頂面低於 minHeight）與浮動名牌 Sprite
// - 自動排除淨高超過 maxGroundY 的二樓連通空橋與高空挑簷，讓角色可從空橋下方自然通行
export function extractBuildingFootprints(THREE, group, {
  cellSize = .14,
  minHeight = .18,
  maxGroundY = 1.85,
  fillInterior = true,
} = {}) {
  group.updateMatrixWorld(true);
  const tris = [];
  let minXAll = Infinity;
  let maxXAll = -Infinity;
  let minZAll = Infinity;
  let maxZAll = -Infinity;
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();

  group.traverse((obj) => {
    if (!obj.isMesh || obj.isSprite || !obj.visible || obj.userData?.noCollision) return;
    const pos = obj.geometry?.attributes?.position;
    if (!pos) return;
    const idx = obj.geometry.index;
    const triCount = idx ? idx.count / 3 : pos.count / 3;
    for (let t = 0; t < triCount; t += 1) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      va.fromBufferAttribute(pos, i0).applyMatrix4(obj.matrixWorld);
      vb.fromBufferAttribute(pos, i1).applyMatrix4(obj.matrixWorld);
      vc.fromBufferAttribute(pos, i2).applyMatrix4(obj.matrixWorld);
      const gya = groundHeightAt(va.x, va.z);
      const gyb = groundHeightAt(vb.x, vb.z);
      const gyc = groundHeightAt(vc.x, vc.z);
      const triMinY = Math.min(va.y - gya, vb.y - gyb, vc.y - gyc);
      const triMaxY = Math.max(va.y - gya, vb.y - gyb, vc.y - gyc);
      if (triMaxY < minHeight || triMinY > maxGroundY) continue;
      const tMinX = Math.min(va.x, vb.x, vc.x);
      const tMaxX = Math.max(va.x, vb.x, vc.x);
      const tMinZ = Math.min(va.z, vb.z, vc.z);
      const tMaxZ = Math.max(va.z, vb.z, vc.z);
      if (tMinX < minXAll) minXAll = tMinX;
      if (tMaxX > maxXAll) maxXAll = tMaxX;
      if (tMinZ < minZAll) minZAll = tMinZ;
      if (tMaxZ > maxZAll) maxZAll = tMaxZ;
      tris.push(va.x, va.z, vb.x, vb.z, vc.x, vc.z, tMinX, tMaxX, tMinZ, tMaxZ);
    }
  });

  if (!tris.length) return [];

  const pad = cellSize * 2;
  const x0 = minXAll - pad;
  const z0 = minZAll - pad;
  const cols = Math.max(3, Math.ceil((maxXAll - minXAll + pad * 2) / cellSize));
  const rows = Math.max(3, Math.ceil((maxZAll - minZAll + pad * 2) / cellSize));
  const grid = new Uint8Array(cols * rows);

  for (let t = 0; t < tris.length; t += 10) {
    const ax = tris[t];
    const az = tris[t + 1];
    const bx = tris[t + 2];
    const bz = tris[t + 3];
    const cx = tris[t + 4];
    const cz = tris[t + 5];
    const tMinX = tris[t + 6];
    const tMaxX = tris[t + 7];
    const tMinZ = tris[t + 8];
    const tMaxZ = tris[t + 9];
    const area2 = Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax));
    const hasArea = area2 > 1e-5;
    const c0 = Math.max(0, Math.floor((tMinX - x0) / cellSize));
    const c1 = Math.min(cols - 1, Math.floor((tMaxX - x0) / cellSize));
    const r0 = Math.max(0, Math.floor((tMinZ - z0) / cellSize));
    const r1 = Math.min(rows - 1, Math.floor((tMaxZ - z0) / cellSize));
    for (let r = r0; r <= r1; r += 1) {
      const rz0 = z0 + r * cellSize;
      const rz1 = rz0 + cellSize;
      const pz = rz0 + cellSize * .5;
      const rowOffset = r * cols;
      for (let c = c0; c <= c1; c += 1) {
        const cellIdx = rowOffset + c;
        if (grid[cellIdx]) continue;
        const rx0 = x0 + c * cellSize;
        const rx1 = rx0 + cellSize;
        const px = rx0 + cellSize * .5;
        if (hasArea) {
          const d1 = (px - bx) * (az - bz) - (ax - bx) * (pz - bz);
          const d2 = (px - cx) * (bz - cz) - (bx - cx) * (pz - cz);
          const d3 = (px - ax) * (cz - az) - (cx - ax) * (pz - az);
          if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) {
            grid[cellIdx] = 1;
            continue;
          }
        }
        if (
          segmentTouchesRect(ax, az, bx, bz, rx0, rz0, rx1, rz1)
          || segmentTouchesRect(bx, bz, cx, cz, rx0, rz0, rx1, rz1)
          || segmentTouchesRect(cx, cz, ax, az, rx0, rz0, rx1, rz1)
        ) {
          grid[cellIdx] = 1;
        }
      }
    }
  }

  // 將外圈可達的空白格標記為外部，封閉內院或柱間縫隙自動補實，避免角色卡進建物天井
  if (fillInterior) {
    const outside = new Uint8Array(cols * rows);
    const queue = new Int32Array(cols * rows);
    let head = 0;
    let tail = 0;
    const enqueue = (idx) => {
      if (outside[idx] || grid[idx]) return;
      outside[idx] = 1;
      queue[tail++] = idx;
    };
    for (let c = 0; c < cols; c += 1) {
      enqueue(c);
      enqueue((rows - 1) * cols + c);
    }
    for (let r = 0; r < rows; r += 1) {
      enqueue(r * cols);
      enqueue(r * cols + (cols - 1));
    }
    while (head < tail) {
      const idx = queue[head++];
      const c = idx % cols;
      const r = (idx - c) / cols;
      if (c > 0) enqueue(idx - 1);
      if (c + 1 < cols) enqueue(idx + 1);
      if (r > 0) enqueue(idx - cols);
      if (r + 1 < rows) enqueue(idx + cols);
    }
    for (let i = 0; i < grid.length; i += 1) {
      if (!outside[i]) grid[i] = 1;
    }
  }

  // 先做水平區段合併，再把上下相鄰且同寬的區段合併為精簡矩形
  let activeRuns = new Map();
  const rects = [];
  for (let r = 0; r <= rows; r += 1) {
    const nextRuns = new Map();
    if (r < rows) {
      let c = 0;
      while (c < cols) {
        while (c < cols && !grid[r * cols + c]) c += 1;
        if (c >= cols) break;
        const startC = c;
        while (c < cols && grid[r * cols + c]) c += 1;
        const key = `${startC}:${c}`;
        const prev = activeRuns.get(key);
        if (prev) {
          prev.r1 = r + 1;
          nextRuns.set(key, prev);
          activeRuns.delete(key);
        } else {
          nextRuns.set(key, { c0: startC, c1: c, r0: r, r1: r + 1 });
        }
      }
    }
    for (const finished of activeRuns.values()) {
      const minX = x0 + finished.c0 * cellSize;
      const maxX = x0 + finished.c1 * cellSize;
      const minZ = z0 + finished.r0 * cellSize;
      const maxZ = z0 + finished.r1 * cellSize;
      const width = maxX - minX;
      const depth = maxZ - minZ;
      rects.push({
        x: (minX + maxX) * .5,
        z: (minZ + maxZ) * .5,
        width,
        depth,
        hw: width * .5,
        hd: depth * .5,
        minX,
        maxX,
        minZ,
        maxZ,
      });
    }
    activeRuns = nextRuns;
  }
  return rects;
}

// 由動態群組（例如節慶裝飾 root）擷取地面層級障礙物
export function extractPropObstacles(THREE, root, { ignorePolygon = null } = {}) {
  root.updateMatrixWorld(true);
  const boxes = [];
  const childBox = new THREE.Box3();
  root.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSprite || obj.isPoints || !obj.visible) return;
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    childBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
    const width = childBox.max.x - childBox.min.x;
    const depth = childBox.max.z - childBox.min.z;
    if (width > 18 || depth > 18) return;
    const x = (childBox.min.x + childBox.max.x) * .5;
    const z = (childBox.min.z + childBox.max.z) * .5;
    const gy = groundHeightAt(x, z);
    // 僅擷取相對地面高度到腰胸高度（0.22..1.25）的實體道具，排除高空燈串、旗串與屋頂燈飾
    if (childBox.min.y - gy > 1.25 || childBox.max.y - gy < .22) return;
    if (ignorePolygon && pointInPolygon(x, z, ignorePolygon)) return;
    boxes.push({ x, z, hw: width * .5, hd: depth * .5 });
  });
  return boxes;
}

const HASH_CELL = 1.4;
function hashKey(ix, iz) {
  return ix * 65536 + iz;
}

// world（選用，像素校園趕課遊戲使用）：{ blockedOutside(x, z, rad), isGate(x, z) }。
// 給了 world 時，校地外的點交給 blockedOutside 判斷（校外街區的建物與圍籬），校地邊界只有 isGate 回傳 true 的開口可以通過。
// 不給 world 時行為與原本相同：校地外一律不可走。
export function createCampusCollision({ THREE, campus, onStaticChange, world = null }) {
  const buildingFootprints = [];
  const buildingPolygons = (campus.buildingPolygons ?? campus.blockedPolygons.slice(1)).filter(p => p.length >= 3);
  const lakePolygon = campus.lakePolygon;
  const campusPolygon = campus.campusPolygon;

  const staticBoxes = [];
  const staticCircles = [];
  const spatialHash = new Map();

  function indexItem(item, minX, maxX, minZ, maxZ) {
    const ix0 = Math.floor(minX / HASH_CELL);
    const ix1 = Math.floor(maxX / HASH_CELL);
    const iz0 = Math.floor(minZ / HASH_CELL);
    const iz1 = Math.floor(maxZ / HASH_CELL);
    for (let ix = ix0; ix <= ix1; ix += 1) {
      for (let iz = iz0; iz <= iz1; iz += 1) {
        const key = hashKey(ix, iz);
        let bucket = spatialHash.get(key);
        if (!bucket) {
          bucket = [];
          spatialHash.set(key, bucket);
        }
        bucket.push(item);
      }
    }
  }

  function addStaticBox({ x, z, width, depth, rotationY = 0, tag = 'prop' }) {
    const hw = width * .5;
    const hd = depth * .5;
    const box = { kind: 'box', x, z, hw, hd, tag };
    if (Math.abs(rotationY) > 1e-4) {
      box.cos = Math.cos(rotationY);
      box.sin = Math.sin(rotationY);
      const bound = Math.hypot(hw, hd);
      indexItem(box, x - bound, x + bound, z - bound, z + bound);
    } else {
      indexItem(box, x - hw, x + hw, z - hd, z + hd);
    }
    staticBoxes.push(box);
  }

  function addStaticCircle({ x, z, r, tag = 'prop' }) {
    const circle = { kind: 'circle', x, z, r, tag };
    staticCircles.push(circle);
    indexItem(circle, x - r, x + r, z - r, z + r);
  }

  // 以一樓的水平剖面檢查凹入入口、轉角及中庭，不把突出屋簷當成牆。
  for (const polygon of buildingPolygons) {
    const xs = polygon.map(p => p[0]);
    const zs = polygon.map(p => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minZ = Math.min(...zs), maxZ = Math.max(...zs);
    const item = { kind: 'outline', polygon, minX, minZ, maxX, maxZ,
      x: (minX + maxX)/2, z: (minZ + maxZ)/2, width: maxX-minX, depth: maxZ-minZ,
      hw: (maxX-minX)/2, hd: (maxZ-minZ)/2 };
    buildingFootprints.push(item);
    indexItem(item, minX, maxX, minZ, maxZ);
  }
  registerGroundProps(fromMetres, addStaticBox);
  registerPassage(addStaticBox);

  if (campus.staticObstacles) {
    campus.staticObstacles.boxes?.forEach((b) => addStaticBox(b));
    campus.staticObstacles.circles?.forEach((c) => addStaticCircle(c));
  }

  function registerBuilding(group, options = {}) {
    const rects = extractBuildingFootprints(THREE, group, options);
    rects.forEach((rect) => {
      buildingFootprints.push(rect);
      const box = { kind: 'building', x: rect.x, z: rect.z, hw: rect.hw, hd: rect.hd, tag: 'building' };
      indexItem(box, rect.minX, rect.maxX, rect.minZ, rect.maxZ);
    });
    onStaticChange?.();
    return rects;
  }

  let festivalItems = [];
  let eventStaticItems = [];
  const dynamicProviders = [];

  if (campus.getVehicleObstacles) {
    dynamicProviders.push(() => campus.getVehicleObstacles());
  }

  function setFestivalObstacles(items = []) {
    festivalItems = items;
    onStaticChange?.();
  }

  function setEventObstacles(items = []) {
    eventStaticItems = items;
    onStaticChange?.();
  }

  function addDynamicProvider(fn) {
    dynamicProviders.push(fn);
  }

  // 校界與池邊有許多短邊，依 Z 分帶，逐幀只檢查角色相鄰的線段。
  function perimeter(polygon) {
    const bands = new Map();
    for (let i=0, j=polygon.length - 1; i < polygon.length; j=i++) {
      const [ax,az]=polygon[j], [bx,bz]=polygon[i];
      const edge = { ax, az, bx, bz };
      const first = Math.floor((Math.min(az,bz) - 1) / HASH_CELL);
      const last = Math.floor((Math.max(az,bz) + 1) / HASH_CELL);
      for (let k = first; k <= last; k++) {
        if (!bands.has(k)) bands.set(k, []);
        bands.get(k).push(edge);
      }
    }
    return (x,z,margin,edgeIsInside) => {
      if (margin > 1) return pointNearPolygonEdge(x,z,polygon,margin) ? edgeIsInside : pointInPolygon(x,z,polygon);
      const band = bands.get(Math.floor(z / HASH_CELL));
      if (!band) return false;
      let inside = false;
      for (const { ax, az, bx, bz } of band) {
        if ((az>z)!==(bz>z) && x < ax + (bx-ax) * (z-az)/(bz-az)) inside = !inside;
        if (margin > 0 && distToSegmentSq(x,z,ax,az,bx,bz) < margin*margin) return edgeIsInside;
      }
      return inside;
    };
  }
  const onGround = perimeter(campusPolygon);
  const inLake = perimeter(lakePolygon);
  const onRoundabout = perimeter(osm[430458233][1].map(([x,z]) => fromMetres(x,z)));
  function insideCampusBounds(x,z,margin=0) {
    return onGround(x,z,margin,false);
  }

  function insideBuildingXY(x,z,rad=0) {
    return hitIndexed(x,z,rad,true);
  }

  function insideBuilding(point, rad = 0) {
    return insideBuildingXY(point.x, point.z, rad);
  }

  function hitExtraItem(x, z, item, rad) {
    if (item.r !== undefined) return hitCircle2D(x, z, item, rad);
    return hitBox2D(x, z, item, rad);
  }

  function blockedStaticAt(x, z, rad = 0, groundRadius = rad) {
    if (world) {
      if (!pointInPolygon(x, z, campusPolygon)) return world.blockedOutside(x, z, rad);
      if (pointNearPolygonEdge(x, z, campusPolygon, Math.max(.25, rad)) && !world.isGate(x, z)) return true;
    } else if (!insideCampusBounds(x, z, rad)) return true;
    // 水池邊緣預留 0.1 緩衝，避免腳尖踏入水面
    if (onRoundabout(x,z,rad,true) || inLake(x,z,rad+.1,true) || hitIndexed(x,z,rad,false,groundRadius)) return true;
    for (let i = 0; i < festivalItems.length; i += 1) {
      if (hitExtraItem(x, z, festivalItems[i], rad)) return true;
    }
    for (let i = 0; i < eventStaticItems.length; i += 1) {
      if (hitExtraItem(x, z, eventStaticItems[i], rad)) return true;
    }
    return false;
  }

  function hitIndexed(x,z,rad,buildingsOnly,groundRadius = rad) {
    const ix0 = Math.floor((x - rad) / HASH_CELL);
    const ix1 = Math.floor((x + rad) / HASH_CELL);
    const iz0 = Math.floor((z - rad) / HASH_CELL);
    const iz1 = Math.floor((z + rad) / HASH_CELL);
    for (let ix = ix0; ix <= ix1; ix += 1) {
      for (let iz = iz0; iz <= iz1; iz += 1) {
        const bucket = spatialHash.get(hashKey(ix, iz));
        if (!bucket) continue;
        for (let k = 0; k < bucket.length; k += 1) {
          const item = bucket[k];
          if (item.kind === 'outline') {
            if (x + rad < item.minX || x - rad > item.maxX || z + rad < item.minZ || z - rad > item.maxZ) continue;
            if (pointInPolygon(x,z,item.polygon) || pointNearPolygonEdge(x,z,item.polygon,rad)) return true;
          } else if (buildingsOnly && item.kind !== 'building') {
            continue;
          } else if (item.kind === 'circle') {
            if (hitCircle2D(x, z, item, rad)) return true;
          } else if (hitBox2D(x, z, item, item.tag === 'v8-ground' ? groundRadius : rad)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  function blockedDynamicAt(x, z, rad = 0) {
    for (let p = 0; p < dynamicProviders.length; p += 1) {
      const list = dynamicProviders[p]();
      if (!list) continue;
      for (let i = 0; i < list.length; i += 1) {
        if (hitExtraItem(x, z, list[i], rad)) return true;
      }
    }
    return false;
  }

  function isClearStatic(x, z, rad = 0, groundRadius = rad) {
    return !blockedStaticAt(x, z, rad, groundRadius);
  }

  function isClearLive(x, z, rad = 0) {
    return !blockedStaticAt(x, z, rad) && !blockedDynamicAt(x, z, rad);
  }

  function canWalkTo(point) {
    return !blockedStaticAt(point.x, point.z, 0);
  }

  // 平滑貼牆滑行：目標點受阻時，沿切線角度掃描最小偏轉的可行方向並按餘弦衰減步幅，避免急停或左右抖動
  let preferredSlideSign = 1;
  const SLIDE_DEG = [18, 36, 54, 72, 84];

  function stepWithSlide(curX, curZ, dx, dz, rad, clear = isClearStatic) {
    const stepLen = Math.hypot(dx, dz);
    if (stepLen < 1e-5) return { moved: false, x: curX, z: curZ, dx: 0, dz: 0, slid: false };

    const nx = curX + dx;
    const nz = curZ + dz;
    // 一次拖曳可跨越很長的距離。全段分割檢查，不用縮小半徑的脫困捷徑。
    const contact = (x,z,pad=0) => walkerRadius(clear,x,z,rad,pad);
    function canReach(x,z) {
      const length = Math.hypot(x-curX,z-curZ);
      let n = Math.max(1,Math.ceil(length / .055));
      // 轉身時步幅改變，第一次掃描的保守邊距可能比上一幀更寬。
      // 只在腳下仍安全時縮短取樣間距，角色保護範圍始終有效。
      for (let refinement=0; refinement<4; refinement++,n*=2) {
        const pad = sweepPadding(length/n,rad);
        let radius = 0;
        for (let i = 0; i <= n; i++) {
          const px = curX + (x-curX)*i/n;
          const pz = curZ + (z-curZ)*i/n;
          radius = contact(px,pz,pad);
          if (!radius) {
            if (!contact(px,pz)) return 0;
            break;
          }
          if (blockedDynamicAt(px,pz,radius+pad)) return 0;
        }
        if (radius) return radius;
      }
      return 0;
    }
    const direct = canReach(nx,nz);
    if (direct) return { moved:true,x:nx,z:nz,dx,dz,slid:false,contactRadius:direct };

    const baseAngle = Math.atan2(dx, dz);
    for (let i = 0; i < SLIDE_DEG.length; i += 1) {
      const offset = (SLIDE_DEG[i] * Math.PI) / 180;
      const scale = Math.max(.32, Math.cos(offset));
      const signs = [preferredSlideSign, -preferredSlideSign];
      for (let s = 0; s < 2; s += 1) {
        const sign = signs[s];
        const ang = baseAngle + sign * offset;
        const sdx = Math.sin(ang) * stepLen * scale;
        const sdz = Math.cos(ang) * stepLen * scale;
        const tx = curX + sdx;
        const tz = curZ + sdz;
        const clearance = canReach(tx,tz);
        if (clearance) {
          preferredSlideSign = sign;
          return { moved: true, x: tx, z: tz, dx: sdx, dz: sdz, slid: true, contactRadius:clearance };
        }
      }
    }

    return { moved: false, x: curX, z: curZ, dx: 0, dz: 0, slid: false };
  }

  return {
    buildingFootprints,
    registerBuilding,
    addStaticBox,
    addStaticCircle,
    setFestivalObstacles,
    setEventObstacles,
    addDynamicProvider,
    insideCampusBounds: (point) => insideCampusBounds(point.x, point.z, 0),
    insideBuilding,
    insideBuildingXY,
    blockedStaticAt,
    blockedDynamicAt,
    isClearStatic,
    isClearLive,
    canWalkTo,
    walkerRadiusAt: (x,z,rad) => walkerRadius(isClearStatic,x,z,rad),
    stepWithSlide,
  };
}

export function smoothTurnYaw(currentYaw, dx, dz, delta, speed = 10) {
  if (dx * dx + dz * dz < 1e-6) return currentYaw;
  const desired = Math.atan2(dx, dz);
  const diff = Math.atan2(Math.sin(desired - currentYaw), Math.cos(desired - currentYaw));
  const factor = 1 - Math.exp(-speed * delta);
  return currentYaw + diff * factor;
}
