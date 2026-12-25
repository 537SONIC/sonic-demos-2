// 主角與人群共用校園尋路。網格以角色半徑檢查可走範圍，轉折間再逐段驗證。
// 可動車輛和即時活動由移動時的碰撞偵測處理。
import { walkerRadius, sweepPadding } from './navigation-clearance.js';
const DORM_IDS = new Set(['dormGate', 'dorm1', 'dormPlaza', 'dormS', 'dorm2', 'dorm3', 'activity', 'gym', 'fitness']);
export function createWalkerNav({ THREE, graph, canWalkTo, isClearStatic = null, radius = .42, cellSize = .30, bounds = null }) {
  const CELL = cellSize;
  const BOUNDS = bounds || { x0: -35, x1: 51, z0: -26, z1: 49 };
  const COLS = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / CELL);
  const ROWS = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / CELL);

  let r = radius;
  const probe = isClearStatic ? null : new THREE.Vector3();
  function clearAt(x, z, rad = r) {
    if (isClearStatic) return graph.nodes && rad>0 ?
      walkerRadius(isClearStatic,x,z,rad)>0 : isClearStatic(x,z,rad);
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
  const cells = new Int8Array(COLS * ROWS).fill(-1);
  const tight = new Uint8Array(cells.length);
  const cx = (i) => BOUNDS.x0 + (i + .5) * CELL;
  const cz = (j) => BOUNDS.z0 + (j + .5) * CELL;
  const toI = (x) => Math.floor((x - BOUNDS.x0) / CELL);
  const toJ = (z) => Math.floor((z - BOUNDS.z0) / CELL);
  function open(i, j) {
    if (i < 0 || j < 0 || i >= COLS || j >= ROWS) return false;
    const k = j * COLS + i;
    if (cells[k] === -1) {
      const x = cx(i), z = cz(j);
      cells[k] = clearAt(x, z, r+.012) ? 1 : 0;
      tight[k] = cells[k] && !clearAt(x, z, Math.hypot(r,CELL/Math.SQRT2));
    }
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
  function segmentCost(x0,z0,x1,z1) {
    const length=Math.hypot(x1-x0,z1-z0);
    const steps=Math.max(1,Math.ceil(length / .075));
    const padding=sweepPadding(length/steps,r);
    let cost=0;
    for(let i=0; i<=steps; i++) {
      const t=i/steps, x=x0+(x1-x0)*t, z=z0+(z1-z0)*t;
      const radius=(isClearStatic && graph.nodes) ? walkerRadius(isClearStatic,x,z,r,padding)
        : clearAt(x,z,r+padding) ? r : 0;
      if (!radius) return Infinity;
      // 在距離相近的路線間優先選擇足以保留角色原寬的路線。
      cost += 1 + 2*(1-radius/r);
    }
    return cost*length/(steps+1);
  }
  function lineClear(x0,z0,x1,z1) {
    return Number.isFinite(segmentCost(x0,z0,x1,z1));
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
    let nearK = startK;
    let near = Infinity;
    let expansions = 0;
    while (heap.length && expansions < 70000) {
      const [, k] = pop();
      if (k === goalK) break;
      if (closed.has(k)) continue;
      closed.add(k);
      expansions += 1;
      const i = k % COLS;
      const j = (k - i) / COLS;
      const remaining = (gi-i)**2 + (gj-j)**2;
      if (remaining < near) { near=remaining; nearK=k; }
      for (let di = -1; di <= 1; di += 1) {
        for (let dj = -1; dj <= 1; dj += 1) {
          if (!di && !dj) continue;
          const ni = i + di;
          const nj = j + dj;
          if (!open(ni, nj)) continue;
          if (di && dj && (!open(i + di, j) || !open(i, j + dj))) continue;
          const nk = nj * COLS + ni;
          if (closed.has(nk)) continue;
          if ((tight[k] || tight[nk]) && !lineClear(cx(i),cz(j),cx(ni),cz(nj))) continue;
          const cost = g.get(k) + (di && dj ? 1.414 : 1);
          if (cost < (g.get(nk) ?? Infinity)) {
            g.set(nk, cost);
            came.set(nk, k);
            push([cost + Math.hypot(gi - ni, gj - nj), nk]);
          }
        }
      }
    }
    // 入口正好壓在牆邊時，允許停在最靠近該點的可達格。
    const stop = came.has(goalK) ? goalK : nearK;
    if (stop === startK || (stop !== goalK && Math.sqrt(near)*CELL > .9)) return null;
    const cellsPath = [];
    for (let k = stop; k !== undefined && k !== startK; k = came.get(k)) cellsPath.unshift(k);
    return cellsPath.map((k) => ({ x: cx(k % COLS), z: cz(Math.floor(k / COLS)) }));
  }

  // 從目前位置倍增搜尋可直走的最遠點，牆角採短步幅。
  function smooth(ax, az, points) {
    const out = [];
    for (let n = 0; n < points.length;) {
      const clear = i => lineClear(ax, az, points[i].x, points[i].z);
      let far = n;
      if (!clear(far)) return null;
      let limit = n + 1;
      while (limit < points.length && clear(limit)) {
        far = limit;
        limit = n + 2*(limit - n);
      }
      limit = Math.min(limit, points.length);
      while (limit > far + 1) {
        const mid = (far + limit) >> 1;
        if (clear(mid)) far = mid;
        else limit = mid;
      }
      out.push(points[far]);
      ax = points[far].x;
      az = points[far].z;
      n = far + 1;
    }
    return out;
  }

  // 在可抵達的步道路點之間依實際長度與通行淨寬尋路。
  // 路段評估只在當前角色尺寸及靜態障礙不變時重用。
  const costs=new Map();
  function edgeCost(a,b) {
    const k=a.id<b.id ? a.id+'/'+b.id : b.id+'/'+a.id;
    if (!costs.has(k)) costs.set(k,segmentCost(a.x,a.z,b.x,b.z));
    return costs.get(k);
  }
  function streetPath(position,destination) {
    const end = graph.nodes?.[destination.id];
    if (!end) return null;
    const d=p=>(p.x-position.x)**2+(p.z-position.z)**2;
    const dist=new Map(), prev=new Map(), open=new Set();
    for (const p of [...graph.list].sort((a,b)=>d(a)-d(b)).slice(0,12)) {
      const cost=segmentCost(position.x,position.z,p.x,p.z);
      if (!Number.isFinite(cost)) continue;
      open.add(p);
      dist.set(p,cost);
      prev.set(p,null);
    }
    while (open.size) {
      let p=null;
      for (const candidate of open) if (!p||dist.get(candidate)<dist.get(p)) p=candidate;
      open.delete(p);
      if (p===end) {
        const result=[];
        for(let cur=p;cur;cur=prev.get(cur)) result.unshift(cur);
        return result;
      }
      for(const id of p.links) {
        const next=graph.nodes[id];
        const cost=dist.get(p)+edgeCost(p,next);
        if (cost>=(dist.get(next)??Infinity)) continue;
        prev.set(next,p);
        dist.set(next,cost);
        open.add(next);
      }
    }
    return null;
  }

  function findPath(position, destination) {
    if (lineClear(position.x,position.z,destination.x,destination.z)) return [destination];
    const street = streetPath(position,destination);
    if (street) return street;
    const start = nearestOpen(position.x, position.z, 6);
    const goal = nearestOpen(destination.x, destination.z, 8);
    if (!start || !goal) return null;
    const points = astar(start,goal);
    if (!points?.length) return null;
    const end = points[points.length-1];
    if (lineClear(end.x,end.z,destination.x,destination.z)) points.push(destination);
    return smooth(position.x,position.z,points);
  }

  // ---------- 目的地與路線 ----------
  const destinations = graph.list.filter(node => !node.turn).map((node) => ({ id: node.id, x: node.x, z: node.z, dorm: DORM_IDS.has(node.id) }));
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

  // 巨人行走的可用寬度遠大於一般路網。以目前位置放射取樣，在空曠
  // 草地和廣場選出較長的安全路段，每一段都按原本的轉身半徑檢查。
  let lastBearing;
  function openGround(position) {
    const count=24, offset=Math.random()*Math.PI*2;
    let best=null, score=0;
    for (let j=0;j<count;j++) {
      const a=offset+Math.PI*2*j/count, dx=Math.cos(a), dz=Math.sin(a);
      const weight=.8+.2*Math.random()+(lastBearing==null?0:.25*Math.cos(a-lastBearing));
      let x=position.x,z=position.z;
      for(let i=1;i<=24;i++){
        const nx=x+.25*dx,nz=z+.25*dz;
        if(!lineClear(x,z,nx,nz)) break;
        x=nx;z=nz;
        if(i*weight>score) {
          score=i*weight;
          best={x,z,a};
        }
      }
    }
    if (!best) return false;
    lastBearing=best.a;
    route=[{x:best.x,z:best.z}];
    return true;
  }

  // 巨人先接到最近的可走巡迴路段。上個目標未抵達或活動區阻隔時，
  // 從前方的其他路段繞行；最後才在原地附近的空曠區散步。
  let giantIndex=-1;
  function tour(position) {
    const loop=graph.giantLoop;
    if(!loop?.length)return false;
    const dist=p=>Math.hypot(p.x-position.x,p.z-position.z);
    const reachable=i=>lineClear(position.x,position.z,loop[i].x,loop[i].z);
    if(giantIndex<0 || dist(loop[giantIndex])>.1){
      const nearest=loop.map((p,i)=>i).sort((i,j)=>dist(loop[i])-dist(loop[j])).find(reachable);
      if(nearest===undefined)return false;
      giantIndex=nearest;
      if(dist(loop[nearest])>.1) {
        route=[loop[nearest]];
        return true;
      }
    }
    for(let i=1;i<=Math.min(6,loop.length-1);i++){
      const next=(giantIndex+i)%loop.length;
      if(!reachable(next))continue;
      giantIndex=next;
      route=[loop[next]];
      return true;
    }
    return false;
  }

  function plan(position, opts = {}) {
    if (r>1) return tour(position)||openGround(position);
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const destination = pickDestination(position.x, position.z, opts);
      const path = findPath(position,destination);
      if (!path?.length) continue;
      lastDestination = destination;
      route = path;
      return true;
    }
    return openGround(position);
  }

  function nextWaypoint(position, opts) {
    if (!route.length && !plan(position, opts)) {
      const spot = nearestOpen(position.x, position.z, 10);
      return spot ? { x: cx(spot[0]), z: cz(spot[1]) } : { x: position.x, z: position.z };
    }
    // 互動頁以接近轉角為到站。若斜切會撞牆，先走完剩下的一小段。
    if (!lineClear(position.x,position.z,route[0].x,route[0].z)) {
      const fallback = findPath(position,route[0]);
      if (fallback?.length) route.splice(0,1,...fallback);
    }
    return route.shift();
  }

  // ---------- 卡住偵測 ----------
  const checkpoint = { x: 0, z: 0, time: 0, strikes: 0 };
  function inDorm(position) {
    return position.x > 26 || destinations.some((d) => d.dorm && Math.hypot(d.x - position.x, d.z - position.z) < 5.5);
  }
  function invalidate() {
    lastBearing=undefined;
    giantIndex=-1;
    costs.clear();
    cells.fill(-1);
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
    if (!clearAt(position.x, position.z)) {
      checkpoint.inside = (checkpoint.inside ?? 0) + delta;
      if (checkpoint.inside > 1.5) {
        checkpoint.inside = 0;
        route = [];
        const spot = nearestOpen(position.x, position.z, 14);
        if (spot) return { type: 'rescue', to: { x: cx(spot[0]), z: cz(spot[1]) } };
        // 巨人若被外部資料放到無可站立的邊界，從原巡迴路線找最近的合法位置。
        if (r > 1 && graph.giantLoop?.length) {
          let best = null, nearest = Infinity;
          for (const p of graph.giantLoop) {
            const d = Math.hypot(p.x - position.x, p.z - position.z);
            if (d < nearest && clearAt(p.x, p.z)) { best = p; nearest = d; }
          }
          if (best) return { type: 'rescue', to: { x: best.x, z: best.z } };
        }
      }
    } else checkpoint.inside = 0;
    // 在宿舍區待超過 24 秒：主動往西側核心校園規劃路線，確保停留不超過 35 秒
    if (r<=1 && dormTime > 24) {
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
    if (moved > .30) {
      checkpoint.strikes = 0;
      return null;
    }
    checkpoint.strikes += 1;
    route = [];
    if (checkpoint.strikes >= 2) {
      checkpoint.strikes = 0;
      const spot = nearestOpen(position.x, position.z, 10);
      if (spot && lineClear(position.x,position.z,cx(spot[0]),cz(spot[1]))) return { type: 'rescue', to: { x: cx(spot[0]), z: cz(spot[1]) } };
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
    findPath,
    lineClear,
    // 開始散步或抵達路點時：回傳下一個路點
    start(position) { route = []; return nextWaypoint(position); },
    advance(position) { return nextWaypoint(position); },
    // 被看板或其他東西擋住：換一個目的地重新找路
    detour(position) { route = []; return nextWaypoint(position); },
    watch,
    get route() { return route; },
  };
}
