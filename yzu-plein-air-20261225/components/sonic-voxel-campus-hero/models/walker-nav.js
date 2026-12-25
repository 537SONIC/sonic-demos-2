// 主角散步導航（首頁 3D 與 3D 校園實驗室共用）。
// 2026-10-23 Sonic 回報：主角容易卡在宿舍區、身體會局部刷進建物。檢查後發現：
// - 步道網絡的「入口」節點本來就放在建物門內（給學生消失用），主角走過去只會一直撞牆；
// - 宿舍區有幾段步道直線穿過建物（活動中心—宿舍入口 40 個取樣點有 30 個在建物內）。
// 做法：主角改用網格尋路，不再沿著手繪步道直線走。
// 1. 校園切成 0.5 單位的網格；格子是否可走，以主角身體半徑檢查中心與周圍八個方向（不只腳下一點），身體就不會刷進牆。
// 2. 目的地從步道節點挑（宿舍區機率較低），用 A* 找路，再把網格路徑拉直成少數幾個轉折點。
// 3. 卡住偵測：一段時間沒有實際前進就換目的地重新找路；再卡住就移到最近的可走格子重新出發。

const DORM_IDS = new Set(['dormGate', 'dorm1', 'dormPlaza', 'dormS', 'dorm2', 'activity']);
const CELL = .38;
const BOUNDS = { x0: -32, x1: 58, z0: -32, z1: 56 };
const COLS = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / CELL);
const ROWS = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / CELL);

export function createWalkerNav({ THREE, graph, canWalkTo, isClearStatic = null, radius = .42 }) {
  let r = radius;
  const probe = new THREE.Vector3();
  function clearAt(x, z, rad = r) {
    if (isClearStatic) return isClearStatic(x, z, rad);
    probe.set(x, 0, z);
    if (!canWalkTo(probe)) return false;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      probe.set(x + Math.cos(a) * rad, 0, z + Math.sin(a) * rad);
      if (!canWalkTo(probe)) return false;
    }
    return true;
  }

  // ---------- 網格（延遲計算並快取） ----------
  let cells = new Int8Array(COLS * ROWS).fill(-1);
  const cx = (i) => BOUNDS.x0 + (i + .5) * CELL;
  const cz = (j) => BOUNDS.z0 + (j + .5) * CELL;
  const toI = (x) => Math.floor((x - BOUNDS.x0) / CELL);
  const toJ = (z) => Math.floor((z - BOUNDS.z0) / CELL);
  function open(i, j) {
    if (i < 0 || j < 0 || i >= COLS || j >= ROWS) return false;
    const k = j * COLS + i;
    if (cells[k] === -1) cells[k] = clearAt(cx(i), cz(j)) ? 1 : 0;
    return cells[k] === 1;
  }
  function nearestOpen(x, z, maxRing = 10) {
    const i0 = toI(x);
    const j0 = toJ(z);
    if (open(i0, j0)) return [i0, j0];
    for (let ring = 1; ring <= maxRing; ring += 1) {
      let best = null;
      for (let di = -ring; di <= ring; di += 1) {
        for (let dj = -ring; dj <= ring; dj += 1) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== ring) continue;
          if (!open(i0 + di, j0 + dj)) continue;
          const d = Math.hypot(cx(i0 + di) - x, cz(j0 + dj) - z);
          if (!best || d < best.d) best = { i: i0 + di, j: j0 + dj, d };
        }
      }
      if (best) return [best.i, best.j];
    }
    return null;
  }
  function lineClear(x0, z0, x1, z1) {
    const length = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(2, Math.ceil(length / (CELL * .5)));
    for (let s = 1; s <= steps; s += 1) {
      const t = s / steps;
      if (!open(toI(x0 + (x1 - x0) * t), toJ(z0 + (z1 - z0) * t))) return false;
    }
    return true;
  }

  // ---------- A* ----------
  function astar(start, goal) {
    const [si, sj] = start;
    const [gi, gj] = goal;
    const startK = sj * COLS + si;
    const goalK = gj * COLS + gi;
    const g = new Map([[startK, 0]]);
    const came = new Map();
    const heap = [[Math.hypot(gi - si, gj - sj), startK]];
    const push = (item) => {
      heap.push(item);
      let n = heap.length - 1;
      while (n > 0) {
        const p = (n - 1) >> 1;
        if (heap[p][0] <= heap[n][0]) break;
        [heap[p], heap[n]] = [heap[n], heap[p]];
        n = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let n = 0;
        for (;;) {
          const a = n * 2 + 1;
          const b = a + 1;
          let m = n;
          if (a < heap.length && heap[a][0] < heap[m][0]) m = a;
          if (b < heap.length && heap[b][0] < heap[m][0]) m = b;
          if (m === n) break;
          [heap[m], heap[n]] = [heap[n], heap[m]];
          n = m;
        }
      }
      return top;
    };
    const closed = new Set();
    let expansions = 0;
    while (heap.length && expansions < 70000) {
      const [, k] = pop();
      if (k === goalK) break;
      if (closed.has(k)) continue;
      closed.add(k);
      expansions += 1;
      const i = k % COLS;
      const j = (k - i) / COLS;
      for (let di = -1; di <= 1; di += 1) {
        for (let dj = -1; dj <= 1; dj += 1) {
          if (!di && !dj) continue;
          const ni = i + di;
          const nj = j + dj;
          if (!open(ni, nj)) continue;
          if (di && dj && (!open(i + di, j) || !open(i, j + dj))) continue;
          const nk = nj * COLS + ni;
          const cost = g.get(k) + (di && dj ? 1.414 : 1);
          if (cost < (g.get(nk) ?? Infinity)) {
            g.set(nk, cost);
            came.set(nk, k);
            push([cost + Math.hypot(gi - ni, gj - nj), nk]);
          }
        }
      }
    }
    if (!came.has(goalK) && goalK !== startK) return null;
    const cellsPath = [];
    for (let k = goalK; k !== undefined && k !== startK; k = came.get(k)) cellsPath.unshift(k);
    return cellsPath.map((k) => ({ x: cx(k % COLS), z: cz(Math.floor(k / COLS)) }));
  }

  // 把網格路徑拉直：從目前位置一路找最遠、中間沒有障礙的格子
  function smooth(fromX, fromZ, points) {
    const out = [];
    let ax = fromX;
    let az = fromZ;
    let n = 0;
    while (n < points.length) {
      let far = n;
      for (let m = points.length - 1; m > n; m -= 1) {
        if (lineClear(ax, az, points[m].x, points[m].z)) { far = m; break; }
      }
      out.push(points[far]);
      ax = points[far].x;
      az = points[far].z;
      n = far + 1;
    }
    return out;
  }

  // ---------- 目的地與路線 ----------
  const destinations = graph.list.map((node) => ({ id: node.id, x: node.x, z: node.z, dorm: DORM_IDS.has(node.id) }));
  let route = [];
  let dormTime = 0;
  let lastDestination = null;

  function pickDestination(x, z, { avoidDorm = false } = {}) {
    const pool = destinations.filter((d) => d !== lastDestination && Math.hypot(d.x - x, d.z - z) > 5 && !(avoidDorm && d.dorm));
    const weights = pool.map((d) => (d.dorm ? .15 : 1));
    let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let n = 0; n < pool.length; n += 1) {
      roll -= weights[n];
      if (roll <= 0) return pool[n];
    }
    return pool[0] ?? destinations[0];
  }

  function plan(position, opts = {}) {
    const start = nearestOpen(position.x, position.z, 6);
    if (!start) return false;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const destination = pickDestination(position.x, position.z, opts);
      const goal = nearestOpen(destination.x, destination.z, 8);
      if (!goal) continue;
      const cellsPath = astar(start, goal);
      if (!cellsPath || cellsPath.length < 2) continue;
      lastDestination = destination;
      route = smooth(position.x, position.z, cellsPath);
      return true;
    }
    return false;
  }

  function nextWaypoint(position, opts) {
    if (!route.length && !plan(position, opts)) {
      const spot = nearestOpen(position.x, position.z, 10);
      return spot ? { x: cx(spot[0]), z: cz(spot[1]) } : { x: position.x, z: position.z };
    }
    return route.shift();
  }

  // ---------- 卡住偵測 ----------
  const checkpoint = { x: 0, z: 0, time: 0, strikes: 0 };
  function inDorm(position) {
    return position.x > 26 || destinations.some((d) => d.dorm && Math.hypot(d.x - position.x, d.z - position.z) < 5.5);
  }
  function invalidate() {
    cells = new Int8Array(COLS * ROWS).fill(-1);
    route = [];
  }
  function watch(position, delta, active) {
    dormTime = inDorm(position) ? dormTime + delta : 0;
    if (!active) {
      checkpoint.time = 0;
      checkpoint.x = position.x;
      checkpoint.z = position.z;
      return null;
    }
    checkpoint.time += delta;
    // 身體卡在建物或水池裡（例如剛被放到牆邊）：1.5 秒內就移到最近的可走格子
    if (!clearAt(position.x, position.z, r * .6)) {
      checkpoint.inside = (checkpoint.inside ?? 0) + delta;
      if (checkpoint.inside > 1.5) {
        checkpoint.inside = 0;
        route = [];
        const spot = nearestOpen(position.x, position.z, 14);
        if (spot) return { type: 'rescue', to: { x: cx(spot[0]), z: cz(spot[1]) } };
      }
    } else checkpoint.inside = 0;
    // 在宿舍區待超過 24 秒：主動往西側核心校園規劃路線，確保停留不超過 35 秒
    if (dormTime > 24) {
      dormTime = 0;
      route = [];
      plan(position, { avoidDorm: true });
      return { type: 'replan', to: route.shift() ?? nextWaypoint(position, { avoidDorm: true }) };
    }
    if (checkpoint.time < 4.5) return null;
    const moved = Math.hypot(position.x - checkpoint.x, position.z - checkpoint.z);
    checkpoint.time = 0;
    checkpoint.x = position.x;
    checkpoint.z = position.z;
    if (moved > 1.2) {
      checkpoint.strikes = 0;
      return null;
    }
    checkpoint.strikes += 1;
    route = [];
    if (checkpoint.strikes >= 2) {
      checkpoint.strikes = 0;
      const spot = nearestOpen(position.x, position.z, 10);
      if (spot) return { type: 'rescue', to: { x: cx(spot[0]), z: cz(spot[1]) } };
    }
    return { type: 'replan', to: nextWaypoint(position, { avoidDorm: inDorm(position) }) };
  }

  return {
    get radius() { return r; },
    setRadius(next) {
      if (Math.abs(next - r) < 1e-3) return;
      r = next;
      invalidate();
    },
    invalidate,
    clearAt,
    // 開始散步或抵達路點時：回傳下一個路點
    start(position) { route = []; return nextWaypoint(position); },
    advance(position) { return nextWaypoint(position); },
    // 被看板或其他東西擋住：換一個目的地重新找路
    detour(position) { route = []; return nextWaypoint(position); },
    watch,
    get route() { return route; },
  };
}
