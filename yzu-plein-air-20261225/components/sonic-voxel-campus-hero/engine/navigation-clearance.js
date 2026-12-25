// 地圖角色為誇大的遊戲比例。一般區域使用角色原半徑，只有在已測過的步道
// 中心線附近才准依現場淨寬調整。查詢保持獨立，不改動建築與障礙的實際範圍。
export const FOOT_RADIUS = .16; // 沿用小人模式腳下的保護範圍
const BAND = .13;
const paths = new WeakMap();
const key = (ix,iz) => ix * 65536 + iz;
export function indexWalkways(clear, nodes, list) {
  if (!clear) return;
  const cells = new Map();
  for (const a of list) for (const id of a.links) {
    if (id < a.id) continue;
    const b = nodes[id], dx = b.x-a.x, dz = b.z-a.z;
    const segment={x:a.x,z:a.z,dx,dz,n:dx*dx+dz*dz||1};
    for (let i=Math.floor(Math.min(a.x,b.x)-BAND);i<=Math.max(a.x,b.x)+BAND;i++) {
      for (let j=Math.floor(Math.min(a.z,b.z)-BAND);j<=Math.max(a.z,b.z)+BAND;j++) {
        const k=key(i,j);
        if (!cells.has(k)) cells.set(k,[]);
        cells.get(k).push(segment);
      }
    }
  }
  paths.set(clear,cells);
}
export function nearWalkway(clear,x,z) {
  const group=paths.get(clear)?.get(key(Math.floor(x),Math.floor(z)));
  if (!group) return false;
  for (const s of group) {
    const dx=x-s.x, dz=z-s.z;
    const t=Math.max(0,Math.min(1,(s.dx*dx+s.dz*dz)/s.n));
    if ((dx-t*s.dx)**2+(dz-t*s.dz)**2 <= BAND*BAND) return true;
  }
  return false;
}

// 每個位置選擇容得下的最大一檔半徑。回傳 0 代表無法通行。
// padding 補足相鄰取樣點之間的距離，不能利用兩個安全端點穿過牆角。
export function walkerRadius(clear,x,z,r,padding=0) {
  if (clear(x,z,r+padding)) return r;
  if (r<=FOOT_RADIUS || !nearWalkway(clear,x,z)) return 0;
  for (const q of [.36,.30,.25,.21,.19,.175,FOOT_RADIUS]) {
    if (q<r && clear(x,z,q+padding)) return q;
  }
  return 0;
}
export function sweepPadding(length,radius) {
  const foot=Math.min(FOOT_RADIUS,radius);
  return Math.hypot(foot,length*.5)-foot;
}
