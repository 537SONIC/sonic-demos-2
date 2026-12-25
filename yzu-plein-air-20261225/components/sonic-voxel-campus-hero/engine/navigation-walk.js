// 各館入口、步道和宿舍區，以中央圓環為原點，單位為公尺。
// 校地與水域依 8.1 檢視器 © OpenStreetMap contributors，轉角和出入口按一樓切面調整。
import { fromMetres } from './campus-map.js';
import { indexWalkways } from './navigation-clearance.js';
import { createWalkerNav } from './walker-nav.js';

const points = {
  rN:[34.64,1.43], rNW:[20.45,-25.5], rW2:[.45,-31.58], rW:[-9,-46,1],
  rE:[3.12,35.62], rSE:[-19.95,26.3], ringE:[28.36,21.17], ringW:[-25.93,-18.63],
  ringS:[-31.72,11.75], ringN:[-32.46,-8.54],
  m5:[38,-14], lib:[43,29,1], g5E:[34,71],
  octS:[23.25,101,1], octS2:[37,121], octSE:[50,141], octE:[83,141], octNE:[129,133], octN:[127,100,1],
  cafe:[21,113,1], cafeW:[14,100], crossW:[2,90], cross:[-7,99.45],
  b3N:[-22,100,1], b3W:[-69,67,1], skyN:[-14,131], skyM:[-57,131], skyS:[-123.5,131],
  sak:[-69,47], sakW:[-68.64,11.33], b1E:[-60,-8.6,1], b1Hall:[-106,-8.6,1],
  sculp:[-30,44], hpad:[-101,48], b3S:[-123.4,105,1],
  sb:[-4,176], b7NE:[-1,204], ewE:[0,227], ewEnd:[1.93,279.71],
  trA:[-28,266], trB:[-64,268], trC:[-107,246], peony:[-82,282,1],
  sw1:[-123.8,210.46], sw2:[-123.56,149], sw3:[-128,79], sw4:[-145,46],
  b7E:[-58,207,1], b7SE:[-123.7,190.23], b7S:[-123.61,163.23,1],
  nt1:[139,165], nt2:[137,220], nt3:[77,250], t1:[44,278],
  trackW:[67,287], trackE:[67,390], trackMid:[67,337],
  dormGate:[55,404], dorm1:[41,405,1], gym:[22,406,1], fitness:[99,395,1],
  dormPlaza:[12,429], activity:[10,437,1], dormS:[0,451], dorm3:[-5,458,1], dorm2:[8,472,1],
  gate:[-391,1.45,1], park:[-329,-8.9], trees:[-327,1.5], chunyu:[-242,12,1],
  theatre:[-268,1.75], slope:[-171,1.96], crossing:[-161.15,2.04], grove:[-114,1.87],
};

const lines = [
  'rN rNW rW2 ringW ringN ringS rSE rE ringE rN',
  'rW2 rW ringW', 'rN m5 rNW', 'rN lib g5E octS', 'ringE lib',
  'octS octS2 octSE octE octNE octN', 'octS cafe cafeW octS', 'cafeW crossW cross b3N',
  'rE crossW', 'cross skyN skyM skyS', 'rSE sculp sak sakW b1E b1Hall',
  'sak b3W', 'b1E ringN', 'sakW ringS', 'sak hpad sw4 sw3 b3S skyS sw2 b7S b7SE sw1 trC',
  'skyN sb b7NE ewE ewEnd trA trB trC', 'trB peony', 'b7SE b7E b7NE',
  'octNE nt1 nt2 nt3 trackW t1 ewEnd', 'trackW trackMid trackE dormGate dorm1 gym dormPlaza activity dormS dorm3 dorm2',
  'sw1 ewE', 'ewEnd trackW', 'trackE fitness', 'gate trees theatre slope crossing grove ringS', 'trees park', 'theatre chunyu slope', 'crossing sw4',
];

// 按校舍、樹幹與四面互動看板預先繞行，避免手機啟動時重跑全校尋路。
const via = {
  'rN-rNW':[[38.16,1.68],[35.298,-18.354],[23.85,-21.216]],
  'rNW-rW2':[[16.218,-35.526],[13.356,-36.48],[5.724,-34.572]],
  'rW2-ringW':[[-3.816,-33.618],[-20.034,-27.894],[-23.85,-23.124]],
  'ringW-ringN':[[-29.574,-17.4]],
  'ringN-ringS':[[-33.39,2.634]],
  'ringS-rSE':[[-23.85,24.576]],
  'rSE-rE':[[-9.54,35.07],[-8.586,38.886],[-2.862,38.886]],
  'rE-ringE':[[4.77,38.886],[8.586,38.886],[14.31,28.392],[20.034,27.438],[24.804,20.76]],
  'ringE-rN':[[30.528,10.266]],
  'rW2-rW':[[-10.494,-36.48],[-15.264,-37.434],[-15.264,-43.158]],
  'rW-ringW':[[-15.264,-42.204]],
  'rN-m5':[[38.16,1.68]],
  'm5-rNW':[[33.39,-19.308],[23.85,-21.216]],
  'rN-lib':[[41.976,29.346]],
  'lib-g5E':[[38.16,67.506]],
  'g5E-octS':[[24.804,75.138],[18.126,82.77],[18.126,88.494]],
  'octS-octS2':[[11.448,118.068],[12.402,131.424],[19.08,132.378],[24.804,133.332],[31.482,133.332]],
  'octNE-octN':[[128.79,103.758]],
  'rE-crossW':[[4.77,83.724],[1.908,87.54]],
  'cross-skyN':[[-12.402,114.252]],
  'sculp-sak':[[-64.872,62.736],[-67.734,61.782]],
  'sakW-b1E':[[-59.148,1.68],[-59.148,-6.906]],
  'sak-hpad':[[-80.136,50.334]],
  'skyN-sb':[[-3.816,161.952]],
  'sb-b7NE':[[-0.954,195.342]],
  'b7NE-ewE':[[3.816,217.284]],
  'ewE-ewEnd':[[-5.724,235.41],[-7.632,237.318],[-29.574,265.938],[-29.574,278.34],[-24.804,279.294]],
  'ewEnd-trA':[[-28.62,279.294],[-29.574,275.478]],
  'trB-trC':[[-90.63,249.72]],
  'trB-peony':[[-81.09,275.478]],
  'b7SE-b7E':[[-82.998,201.066],[-58.194,206.79]],
  'b7E-b7NE':[[-50.562,203.928],[-2.862,202.02]],
  'nt1-nt2':[[136.422,206.79]],
  't1-ewEnd':[[29.574,279.294]],
  'trackE-dormGate':[[59.148,398.544]],
  'gym-dormPlaza':[[12.6882,420.772]],
  'dorm3-dorm2':[[-2.862,462.462]],
  'trees-theatre':[[-269.982,0.726]],
  'theatre-slope':[[-225.144,2.634],[-220.374,0.726],[-204.156,2.634]],
  'grove-ringS':[[-106.848,6.45],[-103.986,9.312],[-42.93,10.266]],
  'trees-park':[[-328.176,-6.906]],
  'theatre-chunyu':[[-255.672,12.174]],
  'chunyu-slope':[[-198.432,9.312],[-192.708,3.588]],
};

export function nearestSpace(x,z,rad,isClear) {
  if (!isClear || isClear(x,z,rad)) return [x,z];
  for (let ring = 1; ring <= 16; ++ring) {
    const n = ring * 8;
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n;
      const tx = x + .115 * ring * Math.cos(a), tz = z + .115 * ring * Math.sin(a);
      if (isClear(tx,tz,rad)) return [tx,tz];
    }
  }
  return null;
}

// 不和小人、行人共用靠牆的入口標記。下列公尺座標由巨人淨寬尋路後記錄。
// 穿越空曠區，每一段使用前仍要重查碰撞（包含臨時活動和節慶）。
function giantLoop() {
  const legs = [
    ['七館南側',[-62.01,214.422]],
    ['哲學之道',[-33.39,223.008],[-1.908,225.87]],
    ['壘球場',[-10.494,225.87],[-10.494,208.698],[.954,208.698],[6.678,200.112],
      [15.264,200.112],[15.264,182.94],[9.54,177.216]],
    ['校園東側空地',[89.676,217.284],[137,220]],
    ['操場北側',[77,250]],
    ['健康休閒中心旁',[89.676,371.832],[101.124,394.728]],
    ['操場南側',[95.4,383.28],[72.504,380.418],[66.78,383.28]],
    ['操場西側',[81.09,357.522],[78.228,303.144],[69.642,285.972]],
    ['網球場外圍',[12.402,208.698],[-10.494,208.698],[-21.942,254.49]],
    ['七館西南側',[-36.252,245.904],[-107,246]],
    ['七館草地',[-101.601,230.163]]
  ];
  return legs.flatMap(([label,...pts])=>pts.map(([mx,mz],i)=>{
    const [x,z]=fromMetres(mx,mz);
    return {x,z,label,stop:i===pts.length-1};
  }));
}

export function buildWalkGraph(isClear = null) {
  const nodes = {};
  const nav = isClear ? createWalkerNav({graph:{list:[]},isClearStatic:isClear,radius:.17,cellSize:.1}) : null;
  for (const [id,[mx,mz,door]] of Object.entries(points)) {
    const free = nearestSpace(...fromMetres(mx,mz),.19,isClear);
    if (free) nodes[id] = {id, x:free[0], z:free[1], door:!!door, links:[]};
  }
  function link(a,b) {
    if (a === b || a.links.includes(b.id)) return;
    a.links.push(b.id);
    b.links.push(a.id);
  }
  let seq=0;
  for (const line of lines) {
    const stops=line.split(' ').map(id=>nodes[id]).filter(Boolean);
    for (let j=1; j<stops.length; j++) {
      const a=stops[j-1], b=stops[j];
      let route = (via[a.id+'-'+b.id] || []).map(([mx,mz]) => {
        const [x,z] = fromMetres(mx,mz);
        return {x,z};
      });
      route.push(b);
      if (nav && !route.every((p,i) => {
        const prev=i ? route[i-1] : a;
        return nav.lineClear(prev.x,prev.z,p.x,p.z);
      })) route=nav.findPath(a,b);
      if (!route || route.at(-1) !== b) continue;
      let prev=a;
      for (const pt of route) {
        const next=pt===b?b:{...pt,id:'turn'+seq++,links:[],door:false,turn:true};
        nodes[next.id]=next;
        link(prev,next);
        prev=next;
      }
    }
  }
  // 只保留能抵達中央圓環的路段，避免人物在封閉角落原地來回。
  const seen = new Set([nodes.rN ? 'rN' : Object.keys(nodes)[0]]);
  for (const id of seen) for (const next of nodes[id].links) seen.add(next);
  for (const id of Object.keys(nodes)) if (!seen.has(id)) delete nodes[id];
  const list=Object.values(nodes);
  indexWalkways(isClear,nodes,list);
  return {
    nodes, list, doors: list.filter(node=>node.door), giantLoop:giantLoop(),
    clearSegment(a,x,z,radius) {
      if (!isClear) return true;
      const n=Math.ceil(Math.hypot(x-a.x,z-a.z)/.075);
      for (let i=1; i<n; i++) {
        if (!isClear(a.x+(x-a.x)*i/n,a.z+(z-a.z)*i/n,radius)) return false;
      }
      return true;
    },
    nearest(x,z) {
      let best=list[0], min=Infinity;
      for (const node of list) {
        const d=(node.x-x)**2+(node.z-z)**2;
        if (d<min) { best=node; min=d; }
      }
      return best;
    },
    next(current, previous) {
      const choices=current.links.filter(id=>id!==previous?.id);
      const choicesOrBack=choices.length?choices:current.links;
      return nodes[choicesOrBack[Math.floor(Math.random()*choicesOrBack.length)]];
    },
  };
}
