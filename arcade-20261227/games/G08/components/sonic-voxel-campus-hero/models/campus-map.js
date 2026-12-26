import { mergeGeometries } from 'https://537sonic.cc/components/sonic-voxel-campus-hero/v9/vendor/BufferGeometryUtils.js';

// 校園底圖、道路、景觀與東側宿舍區。
//
// 依據：
// 1. 元智大學 115-6 行政會議資料第 135 頁〈環校道路調整後汽車車行方向〉（2026-10-14 Sonic 提供截圖，1920×1128 px）。
//    道路走向、雙向／單行與「計畫調整路段」都以這張圖為準。
// 2. 總務處〈元智校園平面圖 11504〉：用來辨認設施名稱（運動場、籃球場、壘球場、網球場、戲綠塘、宿舍、體育館等）。
//
// 下方所有座標都以第 1 張截圖的像素 (u, v) 記錄，方便日後對照原圖修改；
// 換算公式由五館前圓環、二館、六館高塔、三館、七館五個既有建物中心擬合（約 19 px＝1 場景單位）：
//   X = u × 0.05272 − 38.87；Z = v × 0.05272 − 35.68
const S = 0.05272037;
const OX = -38.86956;
const OZ = -35.67809;
export const mapPoint = (u, v) => [u * S + OX, v * S + OZ];
const pts = (list) => list.map(([u, v]) => mapPoint(u, v));
const units = (pixels) => pixels * S;

// 林蔭大道緩爬坡地形（2026-11-11 Sonic 指示：「往校門口的大道是緩爬坡段」，對照 round3 圖 33 與真實地形高程）：
// 校內核心區與戲綠塘維持水平 y = 0；自大門內路口南側（v≈992，春雨堂北側路口）往遠東路校門（v≈1448）平滑緩升至 +2.45 單位，
// 校門分隔島、花崗石名牌牆、黑色鋼構塔與遠東路（v 1448–1548）順接於坡頂台地。
const SLOPE_V0 = 992;
const SLOPE_V1 = 1448;
const SLOPE_Z0 = SLOPE_V0 * S + OZ;
const SLOPE_Z1 = SLOPE_V1 * S + OZ;
const SLOPE_NECK_Z = 1120 * S + OZ;
export const BOULEVARD_SLOPE_TOP = 2.45;

export function groundHeightAt(x, z) {
  if (z <= SLOPE_Z0) return 0;
  if (x > 10.5 || (z < SLOPE_NECK_Z && x > 2.0)) return 0;
  const t = Math.min(1, (z - SLOPE_Z0) / (SLOPE_Z1 - SLOPE_Z0));
  return BOULEVARD_SLOPE_TOP * t * t * (3 - 2 * t);
}

export function groundSlopeZ(x, z) {
  if (z <= SLOPE_Z0 || z >= SLOPE_Z1) return 0;
  if (x > 10.5 || (z < SLOPE_NECK_Z && x > 2.0)) return 0;
  const span = SLOPE_Z1 - SLOPE_Z0;
  const t = (z - SLOPE_Z0) / span;
  return (BOULEVARD_SLOPE_TOP * 6 * t * (1 - t)) / span;
}

// 校地外框（黑色虛線）。南端截圖被裁到 v≈1090；2026-10-18 依 Google 地圖把林蔭大道延伸到遠東路大門：
// 以圓環到三館的距離比對，Google 地圖 1 px ≈ 本圖 0.69 px，圓環中心到遠東路約 1205 px → v ≈ 1503。
export const CAMPUS_BOUNDARY_PX = [
  [430, 341], [570, 404], [650, 399], [995, 356], [1000, 325], [1175, 325], [1175, 262], [1200, 262],
  [1200, 222], [1367, 232], [1352, 262], [1352, 325], [1382, 362], [1500, 480], [1667, 605], [1667, 738],
  [1580, 742], [1440, 800], [1287, 700], [1190, 895], [1150, 887], [1110, 880], [1107, 1020], [1100, 1055],
  [1065, 1060], [1000, 1020], [960, 1005], [900, 1020], [880, 935], [720, 940], [650, 997], [628, 1010],
  [642, 1030], [628, 1060], [640, 1140], [626, 1418], [712, 1424], [712, 1548], [388, 1548], [388, 1424],
  [470, 1418], [470, 1140], [457, 1090], [430, 1000], [392, 865], [350, 700],
  [310, 560], [297, 511],
];

// 戲綠塘（30）：由截圖藍色水面逐列量測的外緣。
const LAKE_PX = [
  [930, 951], [940, 943], [958, 943], [975, 947], [995, 950], [1008, 951], [1015, 945], [1030, 939],
  [1048, 935], [1067, 936], [1077, 943], [1083, 955], [1088, 966], [1091, 980], [1092, 996], [1090, 1009],
  [1083, 1017], [1067, 1016], [1057, 1009], [1048, 999], [1043, 988], [1033, 983], [1018, 984], [1000, 985],
  [984, 984], [970, 985], [959, 991], [944, 988], [932, 981], [928, 967],
];

// 道路中心線（白色路面）。two-way＝藍色雙向通行，one-way＝紅色單行道。
const ROADS = {
  // 西側＋北側環校道路：由南側大門路口往北，沿西界、北界繞到運動場南側，再往東到宿舍區。
  ring: {
    type: 'two-way', width: 1.15,
    px: [[505, 995], [470, 975], [443, 945], [425, 900], [412, 850], [395, 800], [378, 750], [371, 700],
      [370, 600], [371, 480], [380, 445], [405, 418], [440, 408], [560, 410], [700, 400], [780, 394],
      [830, 390], [945, 378], [975, 386], [995, 408], [1015, 470], [1030, 500], [1052, 522], [1082, 532],
      [1112, 538], [1200, 536], [1300, 538], [1318, 540]],
  },
  // 宿舍區聯絡道（雙向），終點往東出校。
  dorm: {
    type: 'two-way', width: 1.05,
    px: [[1352, 566], [1356, 600], [1366, 640], [1388, 668], [1425, 690], [1475, 710], [1530, 722], [1600, 730], [1667, 734]],
  },
  // 林蔭大道：西側車道往南（出校）、東側車道往北（進校），兩側皆單行。
  // 校門口（v 1410 以南）兩條單行道向外分開，中間是較寬的分隔島，「元智大學」名牌牆就立在島的南端、面向遠東路（Google 衛星圖與 2025-06 街景）。
  boulevardOut: { type: 'one-way', width: .95, px: [[526, 748], [526, 860], [526, 990], [526, 1200], [526, 1400], [526, 1410], [501, 1442], [500, 1488]] },
  boulevardIn: { type: 'one-way', width: .95, px: [[596, 1488], [595, 1442], [570, 1410], [570, 1400], [570, 1200], [570, 990], [570, 860], [570, 748]] },
  // 遠東路（校外道路，雙向）與林蔭大道中段穿越的華康街 176 巷。
  yuandong: { type: 'two-way', width: 2.3, px: [[388, 1508], [550, 1508], [712, 1508]] },
  huakang: { type: 'plain', width: .9, px: [[470, 1192], [548, 1186], [626, 1180]] },
  // 計畫調整路段：大門路口往東，經三館、七館南側，再沿網球場西側往北接回環校道路，全段單行。
  south: {
    type: 'one-way', width: 1.0,
    px: [[585, 1000], [612, 980], [650, 957], [700, 937], [775, 923], [900, 921], [1045, 920], [1068, 903],
      [1087, 868], [1100, 800], [1106, 715], [1112, 640], [1116, 578], [1114, 550]],
  },
  // 西側出入口（不屬於本次調整，維持一般路面）。
  westGate: { type: 'plain', width: .95, px: [[371, 522], [330, 518], [297, 513]] },
};

const ROUNDABOUT = { center: [549, 672], inner: 56, outer: 80 };
const DORM_LOOP = { center: [1338, 548], inner: 9, outer: 25 }; // 環校道路東端的單行迴車環

// 淺色鋪面（截圖中的白色區塊：廣場、停車場、建物周邊）。
const PLAZAS_PX = [
  [[448, 640], [478, 640], [478, 705], [448, 705]], // 六館高塔前、圓環西側
  [[458, 425], [480, 425], [480, 600], [458, 600]], // 五館、六館之間的南北巷道
  [[390, 437], [445, 437], [445, 490], [390, 490]], // 六館（有庠廳）北側
  [[470, 573], [690, 573], [690, 590], [470, 590]], // 五館南側東西向步道
  [[775, 395], [825, 395], [825, 480], [790, 480]], // 二館東北側停車場
  [[922, 735], [952, 735], [952, 912], [860, 912], [860, 882], [922, 882]], // 七館東側、南側鋪面
  [[798, 740], [815, 740], [815, 915], [798, 915]], // 三館、七館之間
  [[326, 585], [360, 585], [360, 622], [332, 622]], // 西側停車場
];
const OCTAGON_PLAZA = { center: [753, 521], radius: 82 };
const SAKURA_WALK_PX = [[578, 805], [708, 805]]; // 櫻花巷（26）
const DORM_PLAZA_PX = [[1368, 548], [1480, 548], [1530, 572], [1612, 572], [1612, 668], [1490, 668], [1452, 690], [1400, 672], [1365, 640]]; // 樂學廣場（44）
const PARKING_PX = [[1194, 560], [1300, 577], [1335, 600], [1320, 640], [1287, 700], [1227, 820], [1192, 890], [1170, 884], [1182, 700]];
const GATE_JUNCTION_PX = [[500, 982], [600, 982], [600, 1010], [500, 1010]];

// 紅磚色人行步道（截圖中的土黃色帶）。
const WALKWAYS_PX = [
  [[628, 661], [1103, 661], [1103, 680], [628, 680]], // 中央東西大道
  [[734, 410], [770, 410], [770, 446], [734, 446]], // 二館北側
  [[736, 598], [768, 598], [768, 744], [736, 744]], // 二館—三館南北軸線
  [[741, 868], [761, 868], [761, 916], [741, 916]], // 三館南側
  [[845, 680], [898, 680], [898, 737], [845, 737]], // 七館北側廣場
];
// 哲學之道（25）與南側沿路步道：細窄的土黃色小徑。
const TRAILS_PX = [
  [[822, 402], [890, 397], [950, 392], [972, 405], [988, 440], [1000, 470], [1018, 505], [1040, 530], [1065, 546], [1088, 560], [1093, 600], [1090, 640], [1080, 662]],
  [[578, 990], [615, 958], [655, 928], [700, 906], [760, 903], [860, 905], [960, 904], [1027, 893], [1052, 872], [1077, 835], [1083, 790], [1070, 752], [1072, 722]],
];
// 有庠紀念花園（21）的曲折小徑。
const GARDEN_PATHS_PX = [
  [[607, 590], [625, 601], [645, 592], [662, 601], [680, 590], [700, 598]],
  [[612, 648], [628, 628], [642, 616], [655, 632]],
  [[655, 632], [672, 618], [690, 628], [702, 620]],
  [[632, 601], [642, 616]],
];

// 運動場（36）：外緣 u 1025–1374、v 341–516；內圈草皮 u 1043–1356、v 358–499；北側直線跑道 u 1041–1357、v 340–357。
const TRACK = { center: [1199.5, 428.5], outer: [349, 175], inner: [313, 141], straight: [[1041, 340], [1357, 357]] };
// 籃球場（39）四面。
const BASKETBALL_COURTS_PX = [[1245.5, 286], [1310, 286], [1245.5, 320], [1310, 320]];
const BASKETBALL_SIZE_PX = [53, 27];
// 網球場（35）：截圖中偏斜的黃色四邊形，西側有植生牆（43）。
const TENNIS_PX = [[1126, 578], [1186, 582], [1169, 748], [1114, 745]];
// 壘球場（38）：本壘在西南角，向東北展開；西側與南側有圍網。
const SOFTBALL = { home: [848, 634], radius: 82, westFence: [[842, 555], [842, 631]], southFence: [[847, 636], [920, 636]] };

// 東側宿舍區與運動設施（參考依據：round2_20261111/refs_round2/24_20261111 至 29_20261111 街景實拍與 11504 平面圖：
// 24 健康休閒中心與第一宿舍西北紅磚圓塔、25 樂學廣場與第一宿舍灰石基座紅磚樓身及 45 麥味登、
// 26–27 學生活動中心圓弧藍青玻璃帷幕與灰劈裂磚核塔、28–29 體育館雙側粗白圓柱列與第二宿舍十字高塔）。
const EAST_BUILDINGS = [
  // 第一宿舍（11）：北側長條＋斜向連接＋南北向翼樓。
  { name: 'dorm1-north', rect: [[1364, 517], [1480, 535]], height: 6.15, kind: 'dorm' },
  { name: 'dorm1-link', line: [[1468, 524], [1500, 560]], width: 22, height: 6.15, kind: 'dorm' },
  { name: 'dorm1-south', rect: [[1488, 558], [1513, 645]], height: 6.15, kind: 'dorm' },
  // 第二宿舍（12）：9–10 層十字形高塔量體（Photo 28 中景遠端地標）。
  { name: 'dorm2-core', rect: [[1542, 572], [1592, 650]], height: 7.75, kind: 'dorm' },
  { name: 'dorm2-wings', rect: [[1524, 592], [1606, 630]], height: 6.65, kind: 'dorm' },
  // 第三宿舍（13）：沿東南校界的 L 形長樓。
  { name: 'dorm3-east', rect: [[1612, 604], [1660, 712]], height: 6.05, kind: 'dorm' },
  { name: 'dorm3-south', rect: [[1492, 670], [1612, 706]], height: 5.25, kind: 'dorm' },
];

const NAMED_SPOTS = {
  innovationRock: [751, 672], // 思新石（23）：南北軸線與東西大道交會處
  sculpture: [612, 759], // 無限延續（24）
  helipad: [612, 840],
  yuanzeHut: [589.5, 898], // 元智草堂（42）
  cafe: [800, 622], // 二館餐飲亭（半戶外平頂咖啡座，Photos 20, 23）
  chunYuTang: [606, 1036], // 春雨堂（28，林蔭大道中段東側教職員餐廳，refs/07 與 11504 平面圖）
  myWarmDay: [1450, 537], // 麥味登（45，第一宿舍一樓面向 44 樂學廣場店面，11504 平面圖）
  memorialGarden: [655, 632], // 有庠紀念花園（21）
  restOval: [1075, 700], // 哲學之道旁的橢圓休憩平台
  enlightenmentRock: [1108, 810], // 明理石（33）
  laurelGarden: [1105, 833], // 桂冠園（41）
  peonyPavilion: [1104, 858], // 牡丹亭（34）
  starlightTheater: [1132, 843], // 星空劇場（32）
  theaterStage: [1133, 868],
  verticalGarden: [[1110, 655], [1118, 692]], // 植生牆（43）
  fitnessCenter: [[1380, 375], [1475, 470], [1475, 505], [1357, 505], [1380, 472]], // 健康休閒中心（10）
  fitnessUpper: [[1382, 387], [1432, 485]],
  activityCenter: [[1372, 570], [1442, 645]], // 學生活動中心（8）
  gym: { center: [1386, 715], length: 176, width: 58, angle: Math.atan2(.54, .84) }, // 體育館（9）
  rink: [[1279, 235], [1337, 259]], // 籃球場北側的圓角場地
  courtSheds: [[[1184, 266], [1209, 284]], [[1184, 316], [1209, 334]]],
};

// 樹木：林蔭大道分隔島、櫻花巷兩側，以及各片草地。
const TREES_PX = [
  [455, 368], [500, 382], [540, 394], [425, 770], [434, 825], [672, 720], [860, 445], [960, 455], [1045, 598], [1000, 640], [905, 600], [975, 760], [1010, 830],
  [1040, 765], [1093, 960], [1098, 1035], [912, 985], [1028, 1030], [1075, 1045], [1455, 615], [1342, 655],
  [1010, 340], [633, 960], [604, 1076], [480, 1060], [482, 1110],
  // 五館與六館長翼之間的步道樹（街景：兩棟之間只有樹與路燈，沒有建物）
  [500, 468], [504, 505],
];
// 805–865 留給一館前的 Impact 看板。
const MEDIAN_TREES_V = [775, 895, 925, 955, 1025, 1055, 1085, 1115, 1150, 1225, 1255, 1285, 1315, 1345, 1375, 1405];
// 大道兩側的行道樹（街景照片中的高大松柏）。
const VERGE_TREES_V = [1150, 1215, 1250, 1290, 1330, 1370, 1405];
const CHERRY_TREES_PX = [[598, 793], [628, 793], [658, 793], [688, 793], [598, 818], [628, 818], [658, 818], [688, 818]];

export function pointInPolygon(x, z, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, zi] = polygon[i];
    const [xj, zj] = polygon[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function rectFromCorners([[u0, v0], [u1, v1]]) {
  return pts([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
}

function roundedRectPoints(cx, cz, width, depth, radius, angle = 0, segments = 8) {
  const r = Math.min(radius, width / 2, depth / 2);
  const hx = width / 2 - r;
  const hz = depth / 2 - r;
  const corners = [[hx, hz, 0], [-hx, hz, Math.PI / 2], [-hx, -hz, Math.PI], [hx, -hz, Math.PI * 1.5]];
  const out = [];
  corners.forEach(([x, z, start]) => {
    for (let i = 0; i <= segments; i += 1) {
      const a = start + (i / segments) * Math.PI / 2;
      out.push([x + Math.cos(a) * r, z + Math.sin(a) * r]);
    }
  });
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return out.map(([x, z]) => [cx + x * cos - z * sin, cz + x * sin + z * cos]);
}

function scalePolygon(polygon, factor) {
  const cx = polygon.reduce((sum, [x]) => sum + x, 0) / polygon.length;
  const cz = polygon.reduce((sum, [, z]) => sum + z, 0) / polygon.length;
  return polygon.map(([x, z]) => [cx + (x - cx) * factor, cz + (z - cz) * factor]);
}

export function buildCampusMap(deps) {
  const { THREE, scene, palette, buildingTag } = deps;

  const mat = {
    soil: new THREE.MeshStandardMaterial({ color: '#4a3527', roughness: .95 }),
    asphalt: new THREE.MeshStandardMaterial({ color: '#59616d', roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    plaza: new THREE.MeshStandardMaterial({ color: '#d6d1c2', roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    brickWalk: new THREE.MeshStandardMaterial({ color: '#c4915a', roughness: .95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    trail: new THREE.MeshStandardMaterial({ color: '#b98654', roughness: .95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    lineWhite: new THREE.MeshStandardMaterial({ color: '#f4f1e8', roughness: .7, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }),
    lineYellow: new THREE.MeshStandardMaterial({ color: '#f2c94c', roughness: .7, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }),
    arrowTwoWay: new THREE.MeshStandardMaterial({ color: '#2f6bff', emissive: '#1b46c9', emissiveIntensity: .35, roughness: .6, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }),
    arrowOneWay: new THREE.MeshStandardMaterial({ color: '#ff3a2e', emissive: '#d11f15', emissiveIntensity: .35, roughness: .6, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }),
    track: new THREE.MeshStandardMaterial({ color: '#c0654a', roughness: .92, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    turf: new THREE.MeshStandardMaterial({ color: '#4f9a4a', roughness: .95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    dirt: new THREE.MeshStandardMaterial({ color: '#c99358', roughness: .96, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    courtBlue: new THREE.MeshStandardMaterial({ color: '#5aa6e0', roughness: .7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    courtYellow: new THREE.MeshStandardMaterial({ color: '#f0b21c', roughness: .75, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    parking: new THREE.MeshStandardMaterial({ color: '#8d939b', roughness: .92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    dormPlaza: new THREE.MeshStandardMaterial({ color: '#d9dce8', roughness: .92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    medianGreen: new THREE.MeshStandardMaterial({ color: '#4c8f4b', roughness: .95 }),
    gardenGreen: new THREE.MeshStandardMaterial({ color: '#7cc04f', roughness: .92, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    dormWall: new THREE.MeshStandardMaterial({ color: '#bd5e48', roughness: .86 }),
    dormPodium: new THREE.MeshStandardMaterial({ color: '#6d7178', roughness: .9 }),
    dormTrim: new THREE.MeshStandardMaterial({ color: '#eae1d3', roughness: .84 }),
    lightWall: new THREE.MeshStandardMaterial({ color: '#d9d4c6', roughness: .86 }),
    gymCream: new THREE.MeshStandardMaterial({ color: '#e5dfd2', roughness: .84 }),
    gymRoof: new THREE.MeshStandardMaterial({ color: '#aeb8bf', roughness: .56, metalness: .28 }),
    curtainCyan: new THREE.MeshStandardMaterial({ color: '#2b6e8d', emissive: '#12394c', emissiveIntensity: .3, roughness: .24, metalness: .36 }),
    splitBrickGrey: new THREE.MeshStandardMaterial({ color: '#8a8d92', roughness: .9 }),
    fitnessConcrete: new THREE.MeshStandardMaterial({ color: '#c4c6c2', roughness: .88 }),
    silverMetal: new THREE.MeshStandardMaterial({ color: '#c2c8ce', roughness: .48, metalness: .32 }),
    walkCurb: new THREE.MeshStandardMaterial({ color: '#e7e1d3', roughness: .88, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    fence: new THREE.MeshStandardMaterial({ color: '#2c3138', roughness: .7, metalness: .2 }),
    cherry: new THREE.MeshStandardMaterial({ color: '#f2a7c3', roughness: .9 }),
    cherryDeep: new THREE.MeshStandardMaterial({ color: '#e77fa6', roughness: .9 }),
    leafLight: new THREE.MeshStandardMaterial({ color: '#2f7a46', roughness: .9 }),
    hedge: new THREE.MeshStandardMaterial({ color: '#2d6b3b', roughness: .92 }),
    redHut: new THREE.MeshStandardMaterial({ color: '#8a2a22', roughness: .85 }),
    sculptureRed: new THREE.MeshStandardMaterial({ color: '#e0352b', emissive: '#a3160f', emissiveIntensity: .2, roughness: .45, metalness: .2 }),
    signBlue: new THREE.MeshStandardMaterial({ color: '#1f5fd1', roughness: .6 }),
    glass: new THREE.MeshStandardMaterial({ color: '#244a5a', emissive: '#12313f', emissiveIntensity: .35, roughness: .35 }),
  };

  const tmp = new THREE.Object3D();
  const batches = new Map();
  function addGeometry(geometry, material, { position = [0, 0, 0], rotationY = 0, rotationZ = 0, cast = false } = {}) {
    tmp.position.set(...position);
    tmp.rotation.order = 'YXZ';
    tmp.rotation.set(0, rotationY, rotationZ);
    tmp.updateMatrix();
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    geometry.dispose();
    g.applyMatrix4(tmp.matrix);
    Object.keys(g.attributes).forEach((name) => { if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name); });
    g.clearGroups();
    const key = `${material.uuid}:${cast ? 1 : 0}`;
    if (!batches.has(key)) batches.set(key, { material, cast, geometries: [] });
    batches.get(key).geometries.push(g);
  }
  const staticObstacles = { boxes: [], circles: [] };
  let recordObstacle = true;
  function isCanopyMaterial(material) {
    return material === palette.leaf || material === mat.leafLight || material === mat.cherry || material === mat.cherryDeep;
  }
  function addBox(size, position, material, rotationY = 0, cast = true, rotationZ = 0) {
    if (recordObstacle) {
      const gy = groundHeightAt(position[0], position[2]);
      const minY = position[1] - size[1] / 2 - gy;
      const maxY = position[1] + size[1] / 2 - gy;
      if (!(minY > .42 && isCanopyMaterial(material)) && minY < 1.05 && maxY > .21) {
        staticObstacles.boxes.push({ x: position[0], z: position[2], width: size[0], depth: size[2], rotationY });
      }
    }
    addGeometry(new THREE.BoxGeometry(...size), material, { position, rotationY, rotationZ, cast });
  }
  function addCylinder(radiusTop, radiusBottom, height, segments, position, material, cast = true) {
    if (recordObstacle) {
      const gy = groundHeightAt(position[0], position[2]);
      const minY = position[1] - height / 2 - gy;
      const maxY = position[1] + height / 2 - gy;
      if (minY < 1.05 && maxY > .21) {
        staticObstacles.circles.push({ x: position[0], z: position[2], r: Math.max(radiusTop, radiusBottom) });
      }
    }
    addGeometry(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material, { position, cast });
  }

  // 沿單調遞增 v 邊界鏈建立平滑緩坡帶狀網格（頂面平滑法線＋側面垂直路堤牆面，避免大跨度耳切三角網產生斜向折痕）
  function interpChainU(chainPx, v) {
    if (v <= chainPx[0][1]) return chainPx[0][0];
    const last = chainPx[chainPx.length - 1];
    if (v >= last[1]) return last[0];
    for (let i = 0; i < chainPx.length - 1; i += 1) {
      const [u0, v0] = chainPx[i];
      const [u1, v1] = chainPx[i + 1];
      if (v <= v1) {
        const span = v1 - v0;
        return span < 1e-6 ? u1 : u0 + (u1 - u0) * ((v - v0) / span);
      }
    }
    return last[0];
  }
  function addSlopedStrip(westChainPx, eastChainPx, {
    topOffset = 0,
    bottomFixed = null,
    bottomOffset = null,
    stepPx = 6,
    topMat = null,
    sideMat = null,
    northCap = false,
    southCap = true,
    cast = false,
  } = {}) {
    const vMin = Math.max(westChainPx[0][1], eastChainPx[0][1]);
    const vMax = Math.min(westChainPx[westChainPx.length - 1][1], eastChainPx[eastChainPx.length - 1][1]);
    const knotSet = new Set([vMin, vMax]);
    westChainPx.forEach(([, v]) => { if (v > vMin && v < vMax) knotSet.add(v); });
    eastChainPx.forEach(([, v]) => { if (v > vMin && v < vMax) knotSet.add(v); });
    const knots = [...knotSet].sort((a, b) => a - b);
    const vRows = [knots[0]];
    for (let i = 0; i < knots.length - 1; i += 1) {
      const a = knots[i];
      const b = knots[i + 1];
      const sub = Math.max(1, Math.ceil((b - a) / stepPx));
      for (let k = 1; k <= sub; k += 1) vRows.push(a + (b - a) * (k / sub));
    }
    const rows = vRows.map((v) => {
      const [xw, z] = mapPoint(interpChainU(westChainPx, v), v);
      const [xe] = mapPoint(interpChainU(eastChainPx, v), v);
      const gy = groundHeightAt((xw + xe) * .5, z);
      const yt = gy + topOffset;
      const yb = bottomFixed !== null ? bottomFixed : (bottomOffset !== null ? gy + bottomOffset : yt);
      return { v, z, xw, xe, yt, yb };
    });

    if (topMat && rows.length >= 2) {
      const topPos = [];
      const topUv = [];
      const topIdx = [];
      rows.forEach((r, idx) => {
        topPos.push(r.xw, r.yt, r.z, r.xe, r.yt, r.z);
        topUv.push(0, idx / (rows.length - 1), 1, idx / (rows.length - 1));
        if (idx < rows.length - 1) {
          const base = idx * 2;
          const next = base + 2;
          if (Math.abs(r.xe - r.xw) > 1e-5 || Math.abs(rows[idx + 1].xe - rows[idx + 1].xw) > 1e-5) {
            topIdx.push(base, next, next + 1, base, next + 1, base + 1);
          }
        }
      });
      const topGeo = new THREE.BufferGeometry();
      topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
      topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUv, 2));
      topGeo.setIndex(topIdx);
      topGeo.computeVertexNormals();
      addGeometry(topGeo, topMat, { cast });
    }

    if (sideMat && (bottomFixed !== null || bottomOffset !== null) && rows.length >= 2) {
      const sidePos = [];
      const sideUv = [];
      const pushQuad = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) => {
        const pushTri = (x0, y0, z0, x1, y1, z1, x2, y2, z2) => {
          const ux = x1 - x0; const uy = y1 - y0; const uz = z1 - z0;
          const vx = x2 - x0; const vy = y2 - y0; const vz = z2 - z0;
          const nx = uy * vz - uz * vy;
          const ny = uz * vx - ux * vz;
          const nz = ux * vy - uy * vx;
          if (nx * nx + ny * ny + nz * nz < 1e-10) return;
          sidePos.push(x0, y0, z0, x1, y1, z1, x2, y2, z2);
          sideUv.push(0, 0, 1, 0, 1, 1);
        };
        pushTri(ax, ay, az, bx, by, bz, cx, cy, cz);
        pushTri(ax, ay, az, cx, cy, cz, dx, dy, dz);
      };
      for (let i = 0; i < rows.length - 1; i += 1) {
        const r0 = rows[i];
        const r1 = rows[i + 1];
        // 西側牆面（外法線朝 -X）
        pushQuad(r0.xw, r0.yt, r0.z, r0.xw, r0.yb, r0.z, r1.xw, r1.yb, r1.z, r1.xw, r1.yt, r1.z);
        // 東側牆面（外法線朝 +X）
        pushQuad(r0.xe, r0.yt, r0.z, r1.xe, r1.yt, r1.z, r1.xe, r1.yb, r1.z, r0.xe, r0.yb, r0.z);
      }
      if (northCap) {
        const rf = rows[0];
        pushQuad(rf.xw, rf.yt, rf.z, rf.xe, rf.yt, rf.z, rf.xe, rf.yb, rf.z, rf.xw, rf.yb, rf.z);
      }
      if (southCap) {
        const rl = rows[rows.length - 1];
        pushQuad(rl.xw, rl.yt, rl.z, rl.xw, rl.yb, rl.z, rl.xe, rl.yb, rl.z, rl.xe, rl.yt, rl.z);
      }
      if (sidePos.length > 0) {
        const sideGeo = new THREE.BufferGeometry();
        sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePos, 3));
        sideGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sideUv, 2));
        sideGeo.computeVertexNormals();
        addGeometry(sideGeo, sideMat, { cast });
      }
    }
  }
  function flushBatches() {
    batches.forEach(({ material, cast, geometries }) => {
      const merged = mergeGeometries(geometries, false);
      geometries.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      scene.add(mesh);
    });
    batches.clear();
  }

  function shapeFrom(polygon, holes = []) {
    const shape = new THREE.Shape(polygon.map(([x, z]) => new THREE.Vector2(x, -z)));
    holes.forEach((hole) => shape.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z)))));
    return shape;
  }
  function addFlat(polygon, material, y, holes = []) {
    const geometry = new THREE.ShapeGeometry(shapeFrom(polygon, holes), 8);
    geometry.rotateX(-Math.PI / 2);
    addGeometry(geometry, material, { position: [0, y, 0] });
  }
  function addPrism(polygon, height, material, y = 0, cast = true, holes = []) {
    const geometry = new THREE.ExtrudeGeometry(shapeFrom(polygon, holes), { depth: height, bevelEnabled: false, curveSegments: 8 });
    geometry.rotateX(-Math.PI / 2);
    addGeometry(geometry, material, { position: [0, y, 0], cast });
  }
  function circlePolygon(cx, cz, radius, segments = 40, start = 0, sweep = Math.PI * 2) {
    return Array.from({ length: segments }, (_, i) => {
      const a = start + sweep * i / segments;
      return [cx + Math.cos(a) * radius, cz + Math.sin(a) * radius];
    });
  }

  function sampleCurve(points, { closed = false, step = .3 } = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal');
    const length = curve.getLength();
    const count = Math.max(2, Math.ceil(length / step));
    const samples = [];
    for (let i = 0; i <= count; i += 1) {
      const t = i / count;
      const p = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      samples.push({ x: p.x, z: p.z, tx: tangent.x, tz: tangent.z, s: t * length });
    }
    return { samples, length };
  }
  function addRibbon(samples, width, material, y, offset = 0) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    samples.forEach(({ x, z, tx, tz, s }, i) => {
      const rx = -tz;
      const rz = tx;
      const cx = x + rx * offset;
      const cz = z + rz * offset;
      const lx = cx - rx * width / 2;
      const lz = cz - rz * width / 2;
      const rpx = cx + rx * width / 2;
      const rpz = cz + rz * width / 2;
      const sl = groundSlopeZ(cx, cz);
      const nLen = Math.hypot(1, sl);
      positions.push(lx, groundHeightAt(lx, lz), lz, rpx, groundHeightAt(rpx, rpz), rpz);
      normals.push(0, 1 / nLen, -sl / nLen, 0, 1 / nLen, -sl / nLen);
      uvs.push(s, 0, s, 1);
      if (i < samples.length - 1) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    addGeometry(geometry, material, { position: [0, y, 0] });
  }

  function arrowGeometry(length, halfWidth) {
    const head = length * .42;
    const shaft = halfWidth * .38;
    const shape = new THREE.Shape([
      new THREE.Vector2(-length / 2, -shaft), new THREE.Vector2(length / 2 - head, -shaft), new THREE.Vector2(length / 2 - head, -halfWidth),
      new THREE.Vector2(length / 2, 0), new THREE.Vector2(length / 2 - head, halfWidth), new THREE.Vector2(length / 2 - head, shaft),
      new THREE.Vector2(-length / 2, shaft),
    ]);
    const geometry = new THREE.ShapeGeometry(shape);
    geometry.rotateX(-Math.PI / 2);
    return geometry;
  }
  function addArrow(sample, material, lateral = 0, reverse = false, length = .78, halfWidth = .2) {
    const sign = reverse ? -1 : 1;
    const tx = sample.tx * sign;
    const tz = sample.tz * sign;
    const px = sample.x + -sample.tz * lateral;
    const pz = sample.z + sample.tx * lateral;
    const g = arrowGeometry(length, halfWidth);
    g.rotateY(Math.atan2(-tz, tx));
    g.translate(px, 0, pz);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      pos.setY(i, .056 + groundHeightAt(pos.getX(i), pos.getZ(i)));
    }
    g.computeVertexNormals();
    addGeometry(g, material);
  }
  function samplesEvery(samples, spacing, startAt = spacing / 2) {
    const picked = [];
    let next = startAt;
    samples.forEach((sample) => {
      if (sample.s >= next) { picked.push(sample); next += spacing; }
    });
    return picked;
  }

  // ---------- 地形（核心校區平面＋往遠東路大門之林蔭大道緩爬坡路堤） ----------
  const campusPolygon = pts(CAMPUS_BOUNDARY_PX);
  const flatBoundaryPx = [
    ...CAMPUS_BOUNDARY_PX.slice(0, 30),
    [656.1404, 992],
    [427.7481, 992],
    ...CAMPUS_BOUNDARY_PX.slice(44),
  ];
  const groundGeometry = new THREE.ExtrudeGeometry(shapeFrom(pts(flatBoundaryPx)), { depth: .5, bevelEnabled: false });
  groundGeometry.rotateX(-Math.PI / 2);
  groundGeometry.translate(0, -.525, 0);
  const ground = new THREE.Mesh(groundGeometry, [palette.grass, mat.soil]);
  ground.receiveShadow = true;
  scene.add(ground);

  const BOULEVARD_WEST_CHAIN_PX = [
    [427.7481, 992], [430, 1000], [457, 1090], [470, 1140], [470, 1418], [388, 1424], [388, 1548],
  ];
  const BOULEVARD_EAST_CHAIN_PX = [
    [656.1404, 992], [650, 997], [628, 1010], [642, 1030], [628, 1060], [640, 1140], [626, 1418], [712, 1424], [712, 1548],
  ];
  addSlopedStrip(BOULEVARD_WEST_CHAIN_PX, BOULEVARD_EAST_CHAIN_PX, {
    topOffset: -.025,
    bottomFixed: -.525,
    stepPx: 5,
    topMat: palette.grass,
    sideMat: mat.soil,
    northCap: false,
    southCap: true,
  });

  const grid = new THREE.GridHelper(150, 75, '#3f7fd0', '#2a5ea8');
  grid.position.set(13, -1.4, 0);
  grid.material.opacity = .28;
  grid.material.transparent = true;
  scene.add(grid);

  // ---------- 鋪面與自然低調的可走區域邊緣提示（淺暖石材路緣收邊） ----------
  function addPolygonCurb(polygon, borderWidth = .068, y = .012) {
    const prev = recordObstacle;
    recordObstacle = false;
    for (let i = 0; i < polygon.length; i += 1) {
      const [ax, az] = polygon[i];
      const [bx, bz] = polygon[(i + 1) % polygon.length];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < .08) continue;
      const rot = Math.atan2(-(bz - az), bx - ax);
      addBox([len + borderWidth * .5, .018, borderWidth], [(ax + bx) * .5, y, (az + bz) * .5], mat.walkCurb, rot, false);
    }
    recordObstacle = prev;
  }

  PLAZAS_PX.forEach((polygon) => {
    const poly = pts(polygon);
    addFlat(poly, mat.plaza, .004);
    addPolygonCurb(poly, .058, .01);
  });
  const octagonPoly = circlePolygon(...mapPoint(...OCTAGON_PLAZA.center), units(OCTAGON_PLAZA.radius), 8, Math.PI / 8);
  addFlat(octagonPoly, mat.plaza, .004);
  addPolygonCurb(octagonPoly, .068, .011);
  const dormPlazaPoly = pts(DORM_PLAZA_PX);
  addFlat(dormPlazaPoly, mat.dormPlaza, .004);
  addPolygonCurb(dormPlazaPoly, .068, .011);
  addFlat(pts(PARKING_PX), mat.parking, .004);
  // 停車格白線
  {
    const [x0, z0] = mapPoint(1232, 600);
    for (let row = 0; row < 4; row += 1) {
      for (let slot = 0; slot < 6; slot += 1) {
        const x = x0 - row * 1.15 + slot * .62 - row * .25;
        const z = z0 + row * 2.1;
        if (!pointInPolygon(x, z, pts(PARKING_PX))) continue;
        addBox([.05, .012, .9], [x, .026, z], mat.lineWhite, -.18, false);
      }
    }
  }
  {
    // 櫻花巷（Photo 22：紅磚步道鑲淺灰石材雙路緣）
    const sakSamples = sampleCurve(pts(SAKURA_WALK_PX)).samples;
    addRibbon(sakSamples, .68, mat.walkCurb, .009);
    addRibbon(sakSamples, .52, mat.brickWalk, .014);
  }
  addSlopedStrip([[500, 982], [500, 1010]], [[600, 982], [600, 1010]], {
    topOffset: .012,
    stepPx: 5,
    topMat: mat.asphalt,
  });
  WALKWAYS_PX.forEach((polygon) => {
    const poly = pts(polygon);
    addFlat(poly, mat.brickWalk, .02);
    addPolygonCurb(poly, .076, .024);
  });
  TRAILS_PX.forEach((trail) => {
    const tSamples = sampleCurve(pts(trail)).samples;
    addRibbon(tSamples, .45, mat.walkCurb, .017);
    addRibbon(tSamples, .34, mat.trail, .022);
  });
  GARDEN_PATHS_PX.forEach((path) => {
    const gSamples = sampleCurve(pts(path), { step: .15 }).samples;
    addRibbon(gSamples, .24, mat.walkCurb, .025);
    addRibbon(gSamples, .16, mat.trail, .03);
  });

  // ---------- 道路與車行方向 ----------
  const roadPaths = {};
  Object.entries(ROADS).forEach(([name, road]) => {
    const curve = sampleCurve(pts(road.px), { step: .24 });
    roadPaths[name] = curve;
    addRibbon(curve.samples, road.width, mat.asphalt, .014);
    if (road.type === 'two-way') {
      samplesEvery(curve.samples, .9).forEach((sample, index) => {
        if (index % 2) return;
        const gy = groundHeightAt(sample.x, sample.z);
        const sl = groundSlopeZ(sample.x, sample.z);
        addBox([.36, .012, .06], [sample.x, gy + .045, sample.z], mat.lineYellow, Math.atan2(-sample.tz, sample.tx), false, Math.atan(sl * sample.tz));
      });
      samplesEvery(curve.samples, 6.2, 2.4).forEach((sample) => {
        addArrow(sample, mat.arrowTwoWay, road.width * .25, false);
        addArrow(sample, mat.arrowTwoWay, -road.width * .25, true);
      });
    } else if (road.type === 'one-way') {
      samplesEvery(curve.samples, 5.2, 1.6).forEach((sample) => addArrow(sample, mat.arrowOneWay, 0, false, .92, .27));
    }
  });
  // 圓環與宿舍區迴車環。
  [ROUNDABOUT, DORM_LOOP].forEach(({ center, inner, outer }, index) => {
    const [cx, cz] = mapPoint(...center);
    addFlat(circlePolygon(cx, cz, units(outer), 56), mat.asphalt, .013, [circlePolygon(cx, cz, units(inner), 40)]);
    if (index === 1) {
      // 單行迴車環：紅色箭頭沿逆時針方向繞行三角島。
      [0, 2.1, 4.2].forEach((a) => {
        const r = units((inner + outer) / 2);
        addArrow({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, tx: Math.sin(a), tz: -Math.cos(a) }, mat.arrowOneWay, 0, false, .55, .2);
      });
      addPrism([[-.38, .3], [.4, .22], [.02, -.42]].map(([x, z]) => [cx + x, cz + z]), .1, mat.medianGreen, 0, false);
    }
  });
  {
    // 圓環中央綠地：草皮、路緣與五瓣花圃。
    const [cx, cz] = mapPoint(...ROUNDABOUT.center);
    addPrism(circlePolygon(cx, cz, units(ROUNDABOUT.inner), 48), .07, palette.turf ?? mat.turf, 0, false);
    addPrism(circlePolygon(cx, cz, units(ROUNDABOUT.inner) + .06, 48), .09, palette.concrete, 0, false, [circlePolygon(cx, cz, units(ROUNDABOUT.inner) - .04, 48)]);
    addFlat(circlePolygon(cx, cz, 1.69, 40), mat.gardenGreen, .075);
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
      addBox([1.6, .02, .05], [cx + Math.cos(a) * .8, .085, cz + Math.sin(a) * .8], palette.path, -a, false);
    }
    addCylinder(.32, .38, .45, 10, [cx, .25, cz], palette.concrete);
    addCylinder(.18, .18, .5, 8, [cx, .65, cz], mat.cherryDeep, false);
  }
  {
    // 林蔭大道分隔島（北段、南段緩爬坡段）與路口標誌。
    [[757, 965], [1012, 1172], [1202, 1408]].forEach(([v0, v1]) => {
      addSlopedStrip([[537, v0], [537, v1]], [[560, v0], [560, v1]], {
        topOffset: .08,
        bottomOffset: -.018,
        stepPx: 5,
        topMat: mat.medianGreen,
        sideMat: mat.medianGreen,
        northCap: true,
        southCap: true,
      });
      addSlopedStrip([[543, v0 + 4], [543, v1 - 4]], [[554, v0 + 4], [554, v1 - 4]], {
        topOffset: .085,
        stepPx: 5,
        topMat: mat.brickWalk,
      });
    });
    const oneWaySign = (u, v, rotationY) => {
      const [x, z] = mapPoint(u, v);
      const gy = groundHeightAt(x, z);
      addBox([.07, 1.38, .07], [x, gy + .61, z], mat.fence);
      addBox([.62, .3, .05], [x, gy + 1.25, z], mat.signBlue, rotationY);
      addBox([.42, .07, .055], [x, gy + 1.25, z], mat.lineWhite, rotationY, false);
    };
    oneWaySign(590, 760, 0);
    oneWaySign(508, 760, 0);
    oneWaySign(600, 1012, -.5);
    oneWaySign(586, 1398, 0);
    oneWaySign(510, 1398, 0);
    oneWaySign(1128, 560, Math.PI / 2);
  }

  // ---------- 運動場、球場 ----------
  {
    const [cx, cz] = mapPoint(...TRACK.center);
    const outer = roundedRectPoints(cx, cz, units(TRACK.outer[0]), units(TRACK.outer[1]), units(TRACK.outer[1]) / 2, 0, 14);
    const inner = roundedRectPoints(cx, cz, units(TRACK.inner[0]), units(TRACK.inner[1]), units(TRACK.inner[1]) / 2, 0, 14);
    addFlat(outer, mat.track, .02, [inner]);
    addFlat(rectFromCorners(TRACK.straight), mat.track, .021);
    addFlat(inner, mat.turf, .018);
    // 跑道分道線
    [.3, .6].forEach((inset) => {
      const lane = roundedRectPoints(cx, cz, units(TRACK.outer[0]) - inset * 2, units(TRACK.outer[1]) - inset * 2, units(TRACK.outer[1]) / 2 - inset, 0, 14);
      const laneInner = roundedRectPoints(cx, cz, units(TRACK.outer[0]) - inset * 2 - .07, units(TRACK.outer[1]) - inset * 2 - .07, units(TRACK.outer[1]) / 2 - inset - .035, 0, 14);
      addFlat(lane, mat.lineWhite, .03, [laneInner]);
    });
    // 草皮上的足球場線
    const fw = units(TRACK.inner[0]) * .72;
    const fd = units(TRACK.inner[1]) * .78;
    addFlat(roundedRectPoints(cx, cz, fw, fd, .01, 0, 1), mat.lineWhite, .026, [roundedRectPoints(cx, cz, fw - .1, fd - .1, .01, 0, 1)]);
    addBox([.05, .01, fd], [cx, .03, cz], mat.lineWhite, 0, false);
    addFlat(circlePolygon(cx, cz, .9, 36), mat.lineWhite, .026, [circlePolygon(cx, cz, .85, 36)]);
    [-1, 1].forEach((side) => {
      // 兩端球門：門柱＋橫樑
      [-.55, .55].forEach((dz) => addBox([.06, .62, .06], [cx + side * fw / 2, .31, cz + dz], mat.lineWhite));
      addBox([.06, .06, 1.16], [cx + side * fw / 2, .62, cz], mat.lineWhite);
    });
    buildingTag(scene, '運動場  SPORTS GROUND', [cx, 2.4, cz]);
  }
  BASKETBALL_COURTS_PX.forEach(([u, v]) => {
    const [x, z] = mapPoint(u, v);
    const w = units(BASKETBALL_SIZE_PX[0]);
    const d = units(BASKETBALL_SIZE_PX[1]);
    addFlat(roundedRectPoints(x, z, w, d, .02, 0, 1), mat.courtBlue, .02);
    addFlat(roundedRectPoints(x, z, w - .12, d - .12, .01, 0, 1), mat.lineWhite, .024, [roundedRectPoints(x, z, w - .18, d - .18, .01, 0, 1)]);
    addBox([.04, .01, d - .12], [x, .03, z], mat.lineWhite, 0, false);
    addFlat(circlePolygon(x, z, .24, 24), mat.lineWhite, .028, [circlePolygon(x, z, .2, 24)]);
    [-1, 1].forEach((side) => {
      // 三分線弧：以細帶繪製，避免半圓面被整片填滿。
      const arc = circlePolygon(x + side * (w / 2 - .06), z, .4, 16, side > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI);
      arc.push([x + side * (w / 2 - .06), z - .4]);
      addRibbon(arc.map(([ax, az], i) => {
        const [nx, nz] = arc[Math.min(i + 1, arc.length - 1)];
        const [px0, pz0] = arc[Math.max(i - 1, 0)];
        const l = Math.hypot(nx - px0, nz - pz0) || 1;
        return { x: ax, z: az, tx: (nx - px0) / l, tz: (nz - pz0) / l, s: i };
      }), .045, mat.lineWhite, .028);
      addBox([.05, .72, .05], [x + side * (w / 2 + .05), .36, z], mat.fence);
      addBox([.04, .22, .34], [x + side * (w / 2 - .02), .74, z], mat.lineWhite);
      addBox([.1, .02, .1], [x + side * (w / 2 - .1), .62, z], palette.orange);
    });
  });
  NAMED_SPOTS.courtSheds.forEach((corners, index) => {
    const [[u0, v0], [u1, v1]] = corners;
    const [x, z] = mapPoint((u0 + u1) / 2, (v0 + v1) / 2);
    addBox([units(u1 - u0), .75, units(v1 - v0)], [x, .375, z], index === 0 ? mat.leafLight : palette.concrete);
    addBox([units(u1 - u0) + .1, .08, units(v1 - v0) + .1], [x, .79, z], palette.roof);
  });
  {
    const [[u0, v0], [u1, v1]] = NAMED_SPOTS.rink;
    const [x, z] = mapPoint((u0 + u1) / 2, (v0 + v1) / 2);
    const rw = units(u1 - u0);
    const rd = units(v1 - v0);
    const outer = roundedRectPoints(x, z, rw, rd, .45, 0, 6);
    addFlat(outer, mat.plaza, .02);
    addPrism(outer, .22, palette.concrete, 0, true, [roundedRectPoints(x, z, rw - .12, rd - .12, .4, 0, 6)]);
    staticObstacles.boxes.push(
      { x, z: z - rd / 2 + .06, width: rw - .2, depth: .14, rotationY: 0 },
      { x, z: z + rd / 2 - .06, width: rw - .2, depth: .14, rotationY: 0 },
      { x: x - rw / 2 + .06, z, width: .14, depth: rd - .2, rotationY: 0 },
      { x: x + rw / 2 - .06, z, width: .14, depth: rd - .2, rotationY: 0 },
    );
  }
  {
    // 網球場（35）與植生牆（43）。
    const court = pts(TENNIS_PX);
    addFlat(court, mat.courtYellow, .02);
    const [cx, cz] = mapPoint(1149, 663);
    const angle = Math.atan2(units(1141 - 1157.5), units(746.5 - 577.5));
    const along = [Math.sin(angle), Math.cos(angle)];
    const across = [Math.cos(angle), -Math.sin(angle)];
    [-1, 1].forEach((half) => {
      const ox = cx + along[0] * half * 2.2;
      const oz = cz + along[1] * half * 2.2;
      addFlat(roundedRectPoints(ox, oz, 1.9, 3.7, .01, -angle, 1), mat.lineWhite, .026, [roundedRectPoints(ox, oz, 1.8, 3.6, .01, -angle, 1)]);
      addBox([1.95, .55, .04], [ox, .28, oz], mat.fence, angle, false);
      addBox([.04, .01, 3.6], [ox, .03, oz], mat.lineWhite, angle, false);
    });
    for (let step = -4; step <= 4; step += 1) {
      [-1, 1].forEach((side) => {
        const px = cx + along[0] * step * 1.02 + across[0] * side * 1.48;
        const pz = cz + along[1] * step * 1.02 + across[1] * side * 1.48;
        addBox([.05, 1.1, .05], [px, .55, pz], mat.fence);
      });
    }
    [-1, 1].forEach((side) => {
      addBox([.03, .06, 8.4], [cx + across[0] * side * 1.48, 1.08, cz + across[1] * side * 1.48], mat.fence, angle, false);
    });
    const [[gu0, gv0], [gu1, gv1]] = NAMED_SPOTS.verticalGarden;
    const [gx, gz] = mapPoint((gu0 + gu1) / 2, (gv0 + gv1) / 2);
    addBox([.3, 1.25, units(gv1 - gv0)], [gx, .62, gz], mat.leafLight);
    for (let i = 0; i < 5; i += 1) addBox([.34, .14, .3], [gx, .25 + i * .22, gz - .7 + i * .34], palette.leaf);
  }
  {
    // 壘球場（38）：扇形紅土內野、壘包、投手丘與兩側圍網。
    const [hx, hz] = mapPoint(...SOFTBALL.home);
    const r = units(SOFTBALL.radius);
    const fan = [[hx, hz], ...circlePolygon(hx, hz, r, 24, -Math.PI / 2 - .14, Math.PI / 2 + .28)];
    addFlat(fan, mat.dirt, .02);
    const base = 1.75;
    [[base, 0], [base, -base], [0, -base]].forEach(([dx, dz]) => addBox([.18, .05, .18], [hx + dx, .05, hz + dz], mat.lineWhite, Math.PI / 4, false));
    addBox([.16, .04, .16], [hx + .1, .05, hz - .1], mat.lineWhite, Math.PI / 4, false);
    addCylinder(.2, .26, .08, 12, [hx + .88, .06, hz - .88], mat.dirt, false);
    addBox([r, .01, .04], [hx + r / 2, .032, hz], mat.lineWhite, 0, false);
    addBox([.04, .01, r], [hx, .032, hz - r / 2], mat.lineWhite, 0, false);
    const fenceLine = ([[u0, v0], [u1, v1]]) => {
      const [x0, z0] = mapPoint(u0, v0);
      const [x1, z1] = mapPoint(u1, v1);
      const length = Math.hypot(x1 - x0, z1 - z0);
      const rotationY = Math.atan2(-(z1 - z0), x1 - x0);
      addBox([length, .05, .04], [(x0 + x1) / 2, .95, (z0 + z1) / 2], mat.fence, rotationY, false);
      addBox([length, .6, .015], [(x0 + x1) / 2, .55, (z0 + z1) / 2], mat.fence, rotationY, false);
      const count = Math.ceil(length / .9);
      for (let i = 0; i <= count; i += 1) {
        addBox([.06, 1.0, .06], [x0 + (x1 - x0) * i / count, .5, z0 + (z1 - z0) * i / count], mat.fence);
      }
    };
    fenceLine(SOFTBALL.westFence);
    fenceLine(SOFTBALL.southFence);
    // 本壘後方的弧形擋網
    const back = [...circlePolygon(hx, hz, .75, 6, Math.PI / 2, Math.PI / 2), [hx - .75, hz]];
    back.forEach(([x, z], index) => {
      addBox([.05, 1.5, .05], [x, .75, z], mat.fence);
      if (index === 0) return;
      const [px0, pz0] = back[index - 1];
      const length = Math.hypot(x - px0, z - pz0);
      addBox([length, 1.2, .015], [(x + px0) / 2, .78, (z + pz0) / 2], mat.fence, Math.atan2(-(z - pz0), x - px0), false);
    });
    [[-1.1, -.55], [-.55, .55]].forEach(([dx, dz], index) => {
      addBox(index ? [1.3, .22, .35] : [.35, .22, 1.3], [hx + dx - .2, .12, hz + dz], palette.concrete);
    });
  }

  // ---------- 水景與小型地標 ----------
  const lakePolygon = (() => {
    const smoothed = sampleCurve(pts(LAKE_PX), { closed: true, step: .25 }).samples.map(({ x, z }) => [x, z]);
    return smoothed;
  })();
  addPrism(scalePolygon(lakePolygon, 1.055), .07, palette.concrete, 0, false, [lakePolygon]);
  const water = new THREE.Mesh((() => {
    const g = new THREE.ShapeGeometry(shapeFrom(lakePolygon), 8);
    g.rotateX(-Math.PI / 2);
    return g;
  })(), palette.water);
  water.position.y = .035;
  water.receiveShadow = true;
  scene.add(water);
  [[960, 962, .26], [975, 970, .2], [1062, 962, .3], [1072, 990, .24], [1050, 950, .18], [1075, 1005, .2]].forEach(([u, v, r]) => {
    const [x, z] = mapPoint(u, v);
    addCylinder(r, r, .025, 10, [x, .05, z], mat.gardenGreen, false);
  });
  {
    const [x, z] = mapPoint(1012, 966);
    buildingTag(scene, '戲綠塘  POND', [x, 1.25, z]);
  }

  // 有庠紀念花園（21）：四瓣花圃與低矮花叢（小花草維持可走過）。
  {
    recordObstacle = false;
    const [x, z] = mapPoint(...NAMED_SPOTS.memorialGarden);
    for (let i = 0; i < 4; i += 1) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      addCylinder(.38, .42, .12, 10, [x + Math.cos(a) * .42, .07, z + Math.sin(a) * .42], mat.dirt, false);
      addCylinder(.18, .22, .26, 7, [x + Math.cos(a) * .44, .2, z + Math.sin(a) * .44], i % 2 ? palette.orange : mat.cherry, false);
    }
    addCylinder(.22, .26, .2, 10, [x, .1, z], palette.orange, false);
    recordObstacle = true;
  }
  // 思新石（23）
  {
    const [x, z] = mapPoint(...NAMED_SPOTS.innovationRock);
    addCylinder(.62, .68, .1, 18, [x, .06, z], palette.concrete, false);
    addBox([.28, .95, .78], [x, .58, z], palette.stone, .25);
    addBox([.06, .5, .5], [x - .15, .62, z - .04], palette.wall, .25, false);
  }
  // 無限延續（24）：圓形基座上兩個交錯的紅色方框，緩慢旋轉。
  const sculpture = new THREE.Group();
  {
    const [x, z] = mapPoint(...NAMED_SPOTS.sculpture);
    addCylinder(.82, .86, .12, 24, [x, .06, z], palette.concrete, false);
    addCylinder(.25, .3, .5, 8, [x, .36, z], palette.wall);
    staticObstacles.circles.push({ x, z, r: .64 });
    const frame = (rotationZ, rotationY) => {
      const ring = new THREE.Group();
      [[0, .46, 0, .82, .12], [0, -.46, 0, .82, .12], [.41, 0, 0, .12, .8], [-.41, 0, 0, .12, .8]].forEach(([fx, fy, , w, h]) => {
        const piece = new THREE.Mesh(new THREE.BoxGeometry(w, h, .12), mat.sculptureRed);
        piece.position.set(fx, fy, 0);
        piece.castShadow = true;
        ring.add(piece);
      });
      ring.rotation.set(0, rotationY, rotationZ);
      return ring;
    };
    sculpture.add(frame(Math.PI / 4, 0), frame(Math.PI / 4, Math.PI / 2));
    const bar = new THREE.Mesh(new THREE.BoxGeometry(.08, .9, .08), mat.lineWhite);
    bar.rotation.z = -Math.PI / 4;
    sculpture.add(bar);
    sculpture.position.set(x, 1.15, z);
    scene.add(sculpture);
  }
  // 直升機停機坪
  {
    const [x, z] = mapPoint(...NAMED_SPOTS.helipad);
    addFlat(circlePolygon(x, z, 1.08, 32), palette.concrete, .02);
    addFlat(circlePolygon(x, z, .98, 32), mat.lineWhite, .024, [circlePolygon(x, z, .9, 32)]);
    addBox([.12, .012, .62], [x - .2, .03, z], mat.lineYellow, 0, false);
    addBox([.12, .012, .62], [x + .2, .03, z], mat.lineYellow, 0, false);
    addBox([.4, .012, .1], [x, .03, z], mat.lineYellow, 0, false);
  }
  // 元智草堂（42）
  {
    const [x, z] = mapPoint(...NAMED_SPOTS.yuanzeHut);
    addBox([.62, .7, 1.25], [x, .35, z], mat.redHut);
    addBox([.86, .08, 1.45], [x, .74, z], palette.roof);
    addBox([.5, .1, 1.5], [x, .83, z], palette.roof);
    addBox([.14, .08, 1.52], [x, .92, z], palette.roof);
    addBox([.12, .5, .02], [x + .32, .3, z + .1], palette.window, 0, false);
  }
  // 七館東側到湖畔：明理石（33）、桂冠園（41）、牡丹亭（34）、星空劇場（32）。
  {
    const [rx, rz] = mapPoint(...NAMED_SPOTS.enlightenmentRock);
    addCylinder(.36, .38, .12, 6, [rx, .07, rz], palette.concrete, false);
    addBox([.36, .55, .3], [rx, .4, rz], palette.stone, .4);
    const [lx, lz] = mapPoint(...NAMED_SPOTS.laurelGarden);
    addCylinder(.22, .3, .55, 7, [lx, .28, lz], mat.leafLight);
    const [px2, pz2] = mapPoint(...NAMED_SPOTS.peonyPavilion);
    addCylinder(.55, .58, .1, 12, [px2, .05, pz2], palette.concrete, false);
    staticObstacles.circles.push({ x: px2, z: pz2, r: .54 });
    for (let i = 0; i < 6; i += 1) {
      const a = i * Math.PI / 3;
      addBox([.07, .8, .07], [px2 + Math.cos(a) * .44, .5, pz2 + Math.sin(a) * .44], mat.redHut);
    }
    addCylinder(.08, .7, .42, 6, [px2, 1.1, pz2], palette.roof);
    const [sx, sz] = mapPoint(...NAMED_SPOTS.starlightTheater);
    for (let i = 0; i < 4; i += 1) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      addBox([.95, .06, .38], [sx + Math.cos(a) * .32, .04, sz + Math.sin(a) * .32], palette.concrete, -a, false);
    }
    const [tx, tz] = mapPoint(...NAMED_SPOTS.theaterStage);
    addBox([.72, .22, .62], [tx, .11, tz], mat.plaza);
  }
  // 哲學之道旁的橢圓休憩平台
  {
    const [x, z] = mapPoint(...NAMED_SPOTS.restOval);
    addFlat(circlePolygon(0, 0, 1, 28).map(([a, b]) => [x + a * .95 - b * .3, z + b * 1.15 + a * .2]), mat.trail, .024);
    [[-.2, -.5], [.25, -.55], [0, .6]].forEach(([dx, dz]) => addCylinder(.13, .13, .28, 8, [x + dx, .14, z + dz], palette.concrete));
  }
  // 東西大道北側的矮樹籬
  {
    const [x0, z0] = mapPoint(765, 653);
    const [x1] = mapPoint(1093, 653);
    addBox([x1 - x0, .36, .3], [(x0 + x1) / 2, .18, z0], mat.hedge);
  }

  // ---------- 遠東路大門 ----------
  function textPanel(text, width, height, { background = '#1a1a1a', color = '#d9b45a', vertical = false, font = 'serif', sub = '' } = {}) {
    const canvas2d = document.createElement('canvas');
    canvas2d.width = Math.round(width * 128);
    canvas2d.height = Math.round(height * 128);
    const ctx = canvas2d.getContext('2d');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas2d.width, canvas2d.height);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (vertical) {
      const chars = [...text];
      const size = Math.min(canvas2d.width * .78, canvas2d.height / (chars.length + .6));
      ctx.font = `700 ${size}px "Noto Serif TC", "PMingLiU", ${font}`;
      chars.forEach((ch, i) => ctx.fillText(ch, canvas2d.width / 2, (i + .8) * canvas2d.height / (chars.length + .6)));
    } else {
      const size = canvas2d.height * (sub ? .46 : .6);
      ctx.font = `700 ${size}px "Noto Serif TC", "PMingLiU", ${font}`;
      ctx.fillText(text, canvas2d.width * (sub ? .32 : .5), canvas2d.height * .52);
      if (sub) {
        ctx.font = `600 ${size * .38}px Georgia, serif`;
        ctx.fillText(sub, canvas2d.width * .74, canvas2d.height * .55);
      }
    }
    const texture = new THREE.CanvasTexture(canvas2d);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: texture, roughness: .7 }));
    return mesh;
  }
  {
    // 2026-10-18 12:28 依 Sonic 指正與 Google 衛星圖重畫：林蔭大道的兩條單行道一路延伸到遠東路，
    // 在校門口向外分開，中間是較寬的分隔島，「元智大學」紅色花崗石名牌牆立在分隔島南端、面向遠東路，
    // 進校（東側）與出校（西側）車道分別從名牌左右兩邊經過。
    // 出校車道西側轉角：沿遠東路的紅色花崗石矮牆，後方是細高的黑色鋼構塔，上段四面直書金色「元智大學」。
    // 進校車道東側：條紋雨遮的崗亭、一列鏽色鋼柱與工地圍籬。
    const granite = new THREE.MeshStandardMaterial({ color: '#6e3328', roughness: .55, metalness: .05 });
    const graniteCap = new THREE.MeshStandardMaterial({ color: '#58261e', roughness: .5 });
    const steel = new THREE.MeshStandardMaterial({ color: '#1d1e21', roughness: .55, metalness: .45 });
    const rust = new THREE.MeshStandardMaterial({ color: '#7a4a2c', roughness: .85, metalness: .2 });
    const shrub = new THREE.MeshStandardMaterial({ color: '#4d7f3a', roughness: .95 });
    const bikeGreen = new THREE.MeshStandardMaterial({ color: '#7fbf3a', roughness: .6 });
    const fenceGreen = new THREE.MeshStandardMaterial({ color: '#4f7d52', roughness: .9 });

    // 校門分隔島：北段接回林蔭大道分隔島並逐漸變寬，南端是圓角的草坪島（順接緩坡頂端台地）
    addSlopedStrip([[536, 1406], [512, 1440]], [[560, 1406], [584, 1440]], {
      topOffset: .08,
      bottomOffset: -.02,
      stepPx: 5,
      topMat: mat.medianGreen,
      sideMat: mat.medianGreen,
      northCap: true,
      southCap: true,
    });
    const [ix, iz] = mapPoint(548, 1462);
    const igy = groundHeightAt(ix, iz);
    const islandW = units(74);
    const islandD = units(46);
    addPrism(roundedRectPoints(ix, iz, islandW + .2, islandD + .2, 1.3, 0, 10), .18, palette.concrete, igy - .06, false);
    addPrism(roundedRectPoints(ix, iz, islandW, islandD, 1.2, 0, 10), .21, palette.turf, igy - .06, false);
    for (let i = 0; i < 6; i += 1) {
      const [lx, lz] = mapPoint(520 + i * 11.2, 1484);
      addBox([.08, .08, .08], [lx, groundHeightAt(lx, lz) + .2, lz], mat.lineWhite, 0, false);
    }
    // 名牌牆
    const [nx, nz] = mapPoint(546, 1472);
    const ngy = groundHeightAt(nx, nz);
    addBox([3.1, .62, .34], [nx, ngy + .46, nz], granite);
    addBox([3.16, .06, .4], [nx, ngy + .8, nz], graniteCap, 0, false);
    const nameplate = textPanel('元智大學', 2.9, .5, { background: '#6e3328', color: '#e3c46f', sub: 'YUAN ZE UNIVERSITY' });
    nameplate.position.set(nx, ngy + .47, nz + .175);
    scene.add(nameplate);
    // 名牌後方一排圓柱形灌木
    for (let i = 0; i < 7; i += 1) {
      const [sx, sz] = mapPoint(518 + i * 9.6, 1458 + (i % 2) * 2);
      const sgy = groundHeightAt(sx, sz);
      addBox([.36, .7, .36], [sx, sgy + .5, sz], shrub, i * .2);
      addBox([.44, .45, .44], [sx, sgy + .75, sz], shrub, i * .2 + .4);
      addBox([.28, .22, .28], [sx, sgy + 1.08, sz], shrub, i * .2 + .8);
    }
    // 島上的白色旗桿與公告牌
    {
      const [fx, fz] = mapPoint(578, 1450);
      const fgy = groundHeightAt(fx, fz);
      addBox([.05, 2.66, .05], [fx, fgy + 1.27, fz], mat.lineWhite);
      const [bx2, bz2] = mapPoint(566, 1446);
      const bgy = groundHeightAt(bx2, bz2);
      addBox([.04, .76, .04], [bx2 - .25, bgy + .32, bz2], mat.fence, 0, false);
      addBox([.04, .76, .04], [bx2 + .25, bgy + .32, bz2], mat.fence, 0, false);
      addBox([.6, .42, .04], [bx2, bgy + .72, bz2], mat.lineWhite, -.4);
      addBox([.52, .1, .045], [bx2, bgy + .82, bz2], mat.signBlue, -.4, false);
    }

    // 出校車道西側：紅色花崗石矮牆＋黑色鋼構塔
    const [w0x, wallZ] = mapPoint(420, 1479);
    const [w1x] = mapPoint(489, 1479);
    const wgy = groundHeightAt((w0x + w1x) / 2, wallZ);
    addBox([w1x - w0x, .6, .32], [(w0x + w1x) / 2, wgy + .25, wallZ], granite);
    addBox([w1x - w0x + .06, .06, .38], [(w0x + w1x) / 2, wgy + .58, wallZ], graniteCap, 0, false);
    const [tx, tz] = mapPoint(474, 1468);
    const tgy = groundHeightAt(tx, tz);
    const tower = new THREE.Group();
    tower.position.set(tx, tgy, tz);
    const towerBox = (size, pos, material = steel, cast = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      m.position.set(...pos);
      m.castShadow = cast;
      tower.add(m);
    };
    const TOWER_H = 9.4;
    const half = .4;
    [[-half, -half], [half, -half], [-half, half], [half, half]].forEach(([px2, pz2]) => towerBox([.11, TOWER_H, .11], [px2, TOWER_H / 2, pz2]));
    for (let y = .9; y < 5.4; y += .75) {
      towerBox([half * 2, .06, .06], [0, y, half]);
      towerBox([half * 2, .06, .06], [0, y, -half]);
      towerBox([.06, .06, half * 2], [half, y, 0]);
      towerBox([.06, .06, half * 2], [-half, y, 0]);
    }
    [5.55, TOWER_H - .25].forEach((y) => towerBox([half * 2 + .1, .12, half * 2 + .1], [0, y, 0]));
    towerBox([half * 2 + .14, .08, half * 2 + .14], [0, TOWER_H + .02, 0]);
    towerBox([.34, 5.5, .34], [0, 2.75, 0], steel, false);
    const panelH = TOWER_H - .45 - 5.75;
    const panelY = 5.75 + panelH / 2;
    [[0, half + .01, 0], [Math.PI / 2, 0, half + .01], [Math.PI, -(half + .01), 0], [-Math.PI / 2, 0, -(half + .01)]].forEach(([ry, dz, dx]) => {
      const panel = textPanel('元智大學', .62, panelH, { vertical: true, background: '#141416' });
      panel.position.set(dx, panelY, dz);
      panel.rotation.y = ry;
      tower.add(panel);
    });
    const towerBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, .38, 1.15), granite);
    towerBase.position.y = .11;
    tower.add(towerBase);
    scene.add(tower);
    staticObstacles.boxes.push({ x: tx, z: tz, width: 1.18, depth: 1.18, rotationY: 0 });
    [[452, 1452], [462, 1432], [440, 1440]].forEach(([u, v], i) => {
      const [x, z] = mapPoint(u, v);
      const gy = groundHeightAt(x, z);
      addBox([.3, 2.16, .3], [x, gy + .92, z], palette.trunk);
      [[1.5, 2.2], [1.15, 3.0], [.7, 3.7]].forEach(([size, y]) => addBox([size, .8, size], [x, gy + y, z], i % 2 ? palette.leaf : mat.leafLight, i * .5));
    });
    // 塔後方人行道上的公共自行車
    for (let i = 0; i < 6; i += 1) {
      const [x, z] = mapPoint(482, 1418 + i * 4.5);
      const gy = groundHeightAt(x, z);
      addBox([.5, .2, .05], [x, gy + .22, z], bikeGreen, 0, false);
      addBox([.05, .14, .05], [x - .18, gy + .38, z], mat.fence, 0, false);
    }
    // 出校車道口的禁止進入標誌（面向遠東路）
    {
      const [x, z] = mapPoint(488, 1452);
      const gy = groundHeightAt(x, z);
      addBox([.06, 1.18, .06], [x, gy + .51, z], mat.fence);
      const disc = new THREE.CylinderGeometry(.2, .2, .04, 16);
      disc.rotateX(Math.PI / 2);
      addGeometry(disc, mat.sculptureRed, { position: [x, gy + 1.15, z + .04] });
      addBox([.26, .06, .045], [x, gy + 1.15, z + .07], mat.lineWhite, 0, false);
    }
    buildingTag(scene, '元智大學 大門  MAIN GATE', [tx, tgy + TOWER_H + .9, tz]);

    // 進校車道東側：條紋雨遮崗亭、鏽色鋼柱與工地圍籬
    {
      const [kx, kz] = mapPoint(622, 1468);
      const kgy = groundHeightAt(kx, kz);
      addBox([1.0, .96, .8], [kx, kgy + .42, kz], palette.wall);
      addBox([.04, .4, .6], [kx - .51, kgy + .55, kz], palette.window, 0, false);
      for (let i = 0; i < 6; i += 1) addBox([.2, .06, 1.1], [kx - .5 + i * .2, kgy + 1.0, kz + .1], i % 2 ? mat.lineWhite : mat.signBlue, 0, false);
    }
    for (let i = 0; i < 16; i += 1) {
      const [px2, pz2] = mapPoint(640 + i * 4.5, 1446 + (i % 3) * 1.5);
      const pgy = groundHeightAt(px2, pz2);
      const h = 1.0 + ((i * 7) % 5) * .22;
      addBox([.14, h + .08, .14], [px2, pgy + h / 2 - .04, pz2], rust);
    }
    {
      const [gx0, gz] = mapPoint(612, 1432);
      const [gx1] = mapPoint(712, 1432);
      const ggy = groundHeightAt((gx0 + gx1) / 2, gz);
      addBox([gx1 - gx0, .98, .05], [(gx0 + gx1) / 2, ggy + .41, gz], fenceGreen, 0, false);
    }
  }
  // ---------- 大道兩側的校外鄰地（淡色、較低，隨緩爬坡地形抬升，不能走進去） ----------
  recordObstacle = false;
  {
    const neighbourGround = new THREE.MeshStandardMaterial({ color: '#53695a', roughness: .95 });
    const neighbourLot = new THREE.MeshStandardMaterial({ color: '#7c8288', roughness: .95 });
    const siteDirt = new THREE.MeshStandardMaterial({ color: '#a88a62', roughness: .97 });
    const siteSteel = new THREE.MeshStandardMaterial({ color: '#c9cdd1', roughness: .5, metalness: .4 });
    // 西側：華康街 176 巷旁的停車場與樹林
    addSlopedStrip([[330, 1146], [330, 1416], [330, 1422]], [[468, 1146], [468, 1416], [386, 1422]], {
      topOffset: -.1,
      bottomFixed: -.525,
      stepPx: 5,
      topMat: neighbourGround,
      sideMat: mat.soil,
      northCap: true,
      southCap: true,
    });
    addSlopedStrip([[345, 1240], [345, 1400]], [[455, 1240], [455, 1400]], {
      topOffset: -.092,
      stepPx: 5,
      topMat: neighbourLot,
    });
    for (let v = 1255; v < 1395; v += 22) {
      const [plx, plz] = mapPoint(400, v);
      addBox([5.0, .012, .05], [plx, groundHeightAt(plx, plz) - .084, plz], mat.lineWhite, 0, false);
    }
    [[360, 1170], [400, 1180], [440, 1165], [350, 1210], [425, 1215]].forEach(([u, v], i) => {
      const [x, z] = mapPoint(u, v);
      const gy = groundHeightAt(x, z);
      addBox([.3, 1.44, .3], [x, gy + .48, z], palette.trunk);
      addBox([1.2, 1.0, 1.2], [x, gy + 1.6, z], i % 2 ? palette.leaf : mat.leafLight, i);
    });
    // 東側：遠東國際會議中心新建工程（截至 Google 衛星影像為工地，橢圓形屋頂鋼構）
    addSlopedStrip([[628, 1146], [628, 1416], [714, 1422]], [[900, 1146], [900, 1416], [714, 1422]], {
      topOffset: -.1,
      bottomFixed: -.525,
      stepPx: 5,
      topMat: neighbourGround,
      sideMat: mat.soil,
      northCap: true,
      southCap: true,
    });
    addSlopedStrip([[650, 1160], [650, 1400]], [[880, 1160], [880, 1400]], {
      topOffset: -.092,
      stepPx: 5,
      topMat: siteDirt,
    });
    const [ox, oz] = mapPoint(739, 1210);
    const ogy = groundHeightAt(ox, oz);
    const oval = roundedRectPoints(ox, oz, 8.2, 3.3, 1.6, 0, 10);
    addPrism(oval, 1.38, palette.concrete, ogy - .38, true, [scalePolygon(oval, .88)]);
    for (let i = -6; i <= 6; i += 1) addBox([.08, .08, 3.0 * Math.cos(i / 7.5)], [ox + i * .58, ogy + 1.2 + .5 * Math.cos(i / 4), oz], siteSteel, 0);
    addBox([8.0, .08, .08], [ox, ogy + 1.75, oz], siteSteel, 0);
    // 塔式起重機
    const [cx2, cz2] = mapPoint(820, 1330);
    const crgy = groundHeightAt(cx2, cz2);
    const craneYellow = new THREE.MeshStandardMaterial({ color: '#c9a640', roughness: .7 });
    addBox([.24, 6.0, .24], [cx2, crgy + 2.7, cz2], craneYellow);
    addBox([5.2, .2, .2], [cx2 - 1.8, crgy + 5.7, cz2], craneYellow);
    addBox([.5, .5, .5], [cx2 + .7, crgy + 5.45, cz2], palette.concrete);
    buildingTag(scene, '遠東國際會議中心（興建中）', [ox, ogy + 3.0, oz]);
  }

  // ---------- 東側建築（依 2020-11 街景實拍 Photos 24–29 與 11504 平面圖重建） ----------
  const blockedPolygons = [lakePolygon];
  function dormFacades(cx, cz, width, depth, height, rotationY) {
    const cos = Math.cos(rotationY);
    const sin = Math.sin(rotationY);
    const local = (lx, lz) => [cx + lx * cos + lz * sin, cz - lx * sin + lz * cos];
    const podiumTop = 1.52;
    const floorRise = .72;
    // 1–2F 灰石基座窗帶
    [.58, 1.16].forEach((py) => {
      [-1, 1].forEach((side) => {
        const [fx, fz] = local(0, side * (depth / 2 + .025));
        addBox([width * .84, .24, .03], [fx, py, fz], mat.glass, rotationY, false);
      });
    });
    // 3F 以上橘紅磚樓身：白框格窗與深色冷氣百葉節奏（Photos 25, 29）
    for (let y = podiumTop + .48; y < height - .32; y += floorRise) {
      [-1, 1].forEach((side) => {
        const [fx, fz] = local(0, side * (depth / 2 + .018));
        addBox([width * .88, .3, .03], [fx, y, fz], mat.glass, rotationY, false);
        const [tx, tz] = local(0, side * (depth / 2 + .03));
        addBox([width * .9, .05, .05], [tx, y - .19, tz], mat.dormTrim, rotationY, false);
        const [sx, sz] = local(side * (width / 2 + .018), 0);
        addBox([.03, .28, depth * .76], [sx, y, sz], mat.glass, rotationY, false);
      });
    }
    const bayStep = .82;
    for (let lx = -width * .42; lx <= width * .43; lx += bayStep) {
      [-1, 1].forEach((side) => {
        const [px, pz] = local(lx, side * (depth / 2 + .03));
        addBox([.09, height - podiumTop - .2, .06], [px, podiumTop + (height - podiumTop) * .5, pz], mat.dormTrim, rotationY, false);
      });
    }
  }

  EAST_BUILDINGS.forEach((building) => {
    let cx;
    let cz;
    let width;
    let depth;
    let rotationY = 0;
    if (building.rect) {
      const [[u0, v0], [u1, v1]] = building.rect;
      [cx, cz] = mapPoint((u0 + u1) / 2, (v0 + v1) / 2);
      width = units(u1 - u0);
      depth = units(v1 - v0);
    } else {
      const [[u0, v0], [u1, v1]] = building.line;
      [cx, cz] = mapPoint((u0 + u1) / 2, (v0 + v1) / 2);
      width = units(Math.hypot(u1 - u0, v1 - v0)) + .3;
      depth = units(building.width);
      rotationY = -Math.atan2(v1 - v0, u1 - u0);
    }
    const podiumTop = 1.52;
    // 1–2F 深灰石磚基座＋3F 以上橘紅磚樓身（Photo 25 實景）
    addBox([width + .04, podiumTop, depth + .04], [cx, podiumTop * .5, cz], mat.dormPodium, rotationY);
    addBox([width + .1, .09, depth + .1], [cx, podiumTop + .04, cz], mat.dormTrim, rotationY, false);
    addBox([width, building.height - podiumTop, depth], [cx, podiumTop + (building.height - podiumTop) * .5, cz], mat.dormWall, rotationY);
    addBox([width + .14, .16, depth + .14], [cx, building.height + .08, cz], palette.roof, rotationY);
    addBox([width + .08, .1, depth + .08], [cx, building.height - .08, cz], mat.dormTrim, rotationY, false);
    dormFacades(cx, cz, width, depth, building.height, rotationY);
    const cos = Math.cos(rotationY);
    const sin = Math.sin(rotationY);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
      const lx = a * (width / 2 + .12);
      const lz = b * (depth / 2 + .12);
      return [cx + lx * cos + lz * sin, cz - lx * sin + lz * cos];
    });
    blockedPolygons.push(corners);
  });

  // 第一宿舍西北端標誌性 8 層紅磚圓柱轉角塔（Photo 24 右側跑道旁實景）
  {
    const [tx, tz] = mapPoint(1364, 526);
    const towerR = .54;
    const towerH = 6.58;
    addCylinder(towerR + .03, towerR + .03, 1.52, 18, [tx, .76, tz], mat.dormPodium);
    addCylinder(towerR, towerR, towerH - 1.52, 18, [tx, 1.52 + (towerH - 1.52) * .5, tz], mat.dormWall);
    addCylinder(towerR + .06, towerR + .06, .16, 18, [tx, towerH + .08, tz], palette.roof);
    for (let y = 1.95; y < towerH - .25; y += .72) {
      addCylinder(towerR + .018, towerR + .018, .28, 18, [tx, y, tz], mat.glass, false);
    }
    blockedPolygons.push(circlePolygon(tx, tz, towerR + .12, 12));
  }

  // 第二宿舍高層懸挑玻璃帷幕轉角盒、屋頂水塔與一樓斜向入口雨棚（Photo 28 中景遠端地標）
  {
    const [gx, gz] = mapPoint(1543, 626);
    addBox([1.36, 2.75, 1.48], [gx, 5.95, gz], mat.curtainCyan);
    for (let gy = 4.95; gy <= 7.15; gy += .72) {
      addBox([1.4, .05, 1.52], [gx, gy, gz], mat.silverMetal, 0, false);
    }
    const [canX, canZ] = mapPoint(1539, 643);
    addBox([1.35, .1, .88], [canX, 1.52, canZ], mat.dormWall, .16);
    addBox([1.1, .16, .62], [canX, .08, canZ], mat.walkCurb, 0, false);

    const [x, z] = mapPoint(1566, 604);
    addBox([.76, .62, .76], [x, 8.15, z], palette.concrete);
    const [x2, z2] = mapPoint(1422, 526);
    [-2, 0, 2].forEach((dx) => {
      const panel = new THREE.BoxGeometry(1.4, .06, .7);
      panel.rotateX(-.2);
      addGeometry(panel, palette.window, { position: [x2 + dx, 6.38, z2], cast: false });
    });
    buildingTag(scene, '學生宿舍  DORMITORIES', [x, 9.0, z]);
  }

  // 45 麥味登：依 11504 校園平面圖移至第一宿舍一樓面向 44 樂學廣場店面
  {
    const [mwx, mwz] = mapPoint(...NAMED_SPOTS.myWarmDay);
    addBox([1.68, .88, .18], [mwx, .54, mwz], mat.dormTrim);
    addBox([1.48, .66, .06], [mwx, .52, mwz + .1], palette.lamp, 0, false);
    addBox([1.78, .22, .38], [mwx, 1.12, mwz + .14], palette.orange);
    buildingTag(scene, '麥味登  MY WARM DAY', [mwx, 2.05, mwz + .18]);
  }

  // 8 學生活動中心：圓弧藍青反射玻璃帷幕主體＋東南高聳灰劈裂磚核塔＋西北二層灰磚翼＋雙圓柱 W 形雨棚（Photos 25–29）
  {
    const [[u0, v0], [u1, v1]] = NAMED_SPOTS.activityCenter;
    const [x, z] = mapPoint((u0 + u1) / 2, (v0 + v1) / 2);
    const w = units(u1 - u0);
    const d = units(v1 - v0);
    const actH = 4.78;
    const outline = roundedRectPoints(x, z, w, d, 1.38, 0, 12);

    // 底部灰石基座與圓弧藍青玻璃帷幕五至六層主體
    addPrism(scalePolygon(outline, 1.01), .32, mat.splitBrickGrey);
    addPrism(outline, actH - .32, mat.curtainCyan, .32);
    addPrism(scalePolygon(outline, 1.02), .16, mat.silverMetal, actH);
    // 水平銀白金屬帷幕橫樑環帶（Photos 26, 27）
    [1.12, 1.98, 2.84, 3.7, 4.46].forEach((ry) => {
      addPrism(scalePolygon(outline, 1.012), .05, mat.silverMetal, ry, false);
    });

    // 西北角二層圓弧灰劈裂磚裙樓（Photo 25 前景左側）
    const [nwx, nwz] = mapPoint(1386, 584);
    const nwWing = roundedRectPoints(nwx, nwz, 1.45, 1.35, .58, 0, 8);
    addPrism(nwWing, 2.16, mat.splitBrickGrey);
    addPrism(scalePolygon(nwWing, 1.02), .08, mat.silverMetal, 2.16, false);
    [.72, 1.56].forEach((wy) => addPrism(scalePolygon(nwWing, 1.015), .32, mat.glass, wy, false));

    // 東南角高聳灰劈裂磚斜角核塔（Photo 29 正中央地標，高於玻璃帷幕頂）
    const [coreX, coreZ] = mapPoint(1430, 631);
    const coreH = 5.64;
    addBox([1.12, coreH, 1.48], [coreX, coreH * .5, coreZ], mat.splitBrickGrey, -.16);
    addBox([1.2, .12, 1.56], [coreX, coreH + .06, coreZ], mat.silverMetal, -.16);
    [1.8, 3.0, 4.2].forEach((sy) => {
      addBox([.06, .16, .72], [coreX + .56, sy, coreZ], mat.glass, -.16, false);
    });

    // 西南向凹入露台與兩支粗圓柱＋W 形銀色雨棚（Photo 27 仰視入口）
    const [entX, entZ] = mapPoint(1396, 637);
    [-.46, .46].forEach((dx) => {
      addCylinder(.16, .17, 2.08, 14, [entX + dx * .86, 1.04, entZ + dx * .42], mat.silverMetal);
    });
    addBox([1.82, .12, .62], [entX, 2.14, entZ + .12], mat.silverMetal, -.45);
    addBox([1.15, .14, .48], [entX, 3.28, entZ - .06], mat.silverMetal, -.45);

    buildingTag(scene, '學生活動中心  ACTIVITY CENTER', [x + .1, coreH + .82, z]);
    blockedPolygons.push(scalePolygon(outline, 1.06));
  }

  // 9 體育館：古典暖白粗圓柱列、雙層橫帶高窗與寬挑簷金屬斜頂（Photos 26, 28, 29）
  {
    const { center, length, width, angle } = NAMED_SPOTS.gym;
    const [x, z] = mapPoint(...center);
    const l = units(length);
    const w = units(width);
    const gymWallH = 3.16;
    const outline = roundedRectPoints(x, z, l - .16, w - .22, (w - .22) / 2, angle, 10);
    const outerRoof = roundedRectPoints(x, z, l + .26, w + .28, (w + .28) / 2, angle, 10);

    // 退縮暖白牆身與雙層高窗帶
    addPrism(scalePolygon(outerRoof, .98), .22, palette.concrete);
    addPrism(outline, gymWallH - .22, mat.gymCream, .22);
    [1.46, 2.28].forEach((wy) => {
      addPrism(scalePolygon(outline, 1.012), .36, mat.glass, wy, false);
    });

    // 兩長側成列粗壯暖白古典圓柱（Photo 28 右側與 Photo 26 右側最具辨識度結構）
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const colHalfSpan = l * .38;
    for (let s = -4; s <= 4; s += 1) {
      const along = (s / 4) * colHalfSpan;
      [-1, 1].forEach((side) => {
        const across = side * (w * .5 - .04);
        const colX = x + along * cosA - across * sinA;
        const colZ = z + along * sinA + across * cosA;
        addCylinder(.17, .19, gymWallH - .24, 14, [colX, .22 + (gymWallH - .24) * .5, colZ], mat.gymCream);
      });
    }
    // 東北側面向宿舍聯絡道之兩處玻璃門廳雨棚（Photo 28 右下）
    [-1.4, 1.4].forEach((along) => {
      const across = -(w * .5 + .18);
      const cx2 = x + along * cosA - across * sinA;
      const cz2 = z + along * sinA + across * cosA;
      addBox([1.18, .08, .48], [cx2, 1.38, cz2], mat.silverMetal, -angle, false);
    });

    // 上方橫樑簷口與寬挑簷雙層斜坡金屬屋頂
    addPrism(outerRoof, .22, mat.gymCream, gymWallH);
    addPrism(scalePolygon(outerRoof, .96), .28, mat.gymRoof, gymWallH + .22);
    addPrism(scalePolygon(outerRoof, .78), .24, mat.gymRoof, gymWallH + .5);

    buildingTag(scene, '體育館  GYMNASIUM', [x, gymWallH + 1.35, z]);
    blockedPolygons.push(scalePolygon(outerRoof, 1.03));
  }

  // 10 健康休閒中心：面向跑道之大片深色落地玻璃帷幕長翼＋南側斜頂女兒牆高段入口量體（Photo 24 中左）
  {
    const outline = pts(NAMED_SPOTS.fitnessCenter);
    const lowH = 2.42;
    addPrism(outline, lowH, mat.fitnessConcrete);
    addPrism(scalePolygon(outline, 1.015), .14, palette.roof, lowH);

    // 面向運動場彎道之大片深色玻璃帷幕與細金屬直欞（Photo 24 跑道旁泳池／健身館立面）
    const [gx0, gz0] = mapPoint(1378, 392);
    const [gx1, gz1] = mapPoint(1372, 464);
    const gLen = Math.hypot(gx1 - gx0, gz1 - gz0);
    const gRot = Math.atan2(-(gz1 - gz0), gx1 - gx0);
    const gmx = (gx0 + gx1) * .5;
    const gmz = (gz0 + gz1) * .5;
    addBox([gLen, 1.78, .12], [gmx, 1.08, gmz], mat.glass, gRot, false);
    for (let t = -3; t <= 3; t += 1) {
      const ratio = .5 + t * .13;
      addBox([.06, 1.82, .16], [gx0 + (gx1 - gx0) * ratio, 1.08, gz0 + (gz1 - gz0) * ratio], mat.silverMetal, gRot, false);
    }

    // 南段較高之斜頂女兒牆入口量體與門廳雨遮（Photo 24 中央）
    const [sx0, sz0] = mapPoint(1362, 468);
    const [sx1, sz1] = mapPoint(1456, 503);
    const sw = sx1 - sx0;
    const sd = sz1 - sz0;
    const scx = (sx0 + sx1) * .5;
    const scz = (sz0 + sz1) * .5;
    const highH = 3.24;
    addBox([sw, highH, sd], [scx, highH * .5, scz], mat.fitnessConcrete);
    // 斜向升高之頂部冠牆（Photo 24 特色斜切天際線）
    const crown = new THREE.BoxGeometry(sw * .68, .42, sd + .04);
    crown.rotateZ(.07);
    addGeometry(crown, mat.fitnessConcrete, { position: [scx - sw * .1, highH + .14, scz], cast: true });
    // 西南向凹入入口大門與雨棚
    const [doorX, doorZ] = mapPoint(1378, 498);
    addBox([1.28, 1.68, .12], [doorX, .96, doorZ + .08], mat.glass, 0, false);
    addBox([1.56, .12, .56], [doorX, 1.88, doorZ + .22], palette.roof);

    buildingTag(scene, '健康休閒中心  FITNESS CENTER', [scx, highH + 1.05, scz - .6]);
    blockedPolygons.push(scalePolygon(outline, 1.04));
  }

  const cafe = mapPoint(...NAMED_SPOTS.cafe);
  const chunYuTang = mapPoint(...NAMED_SPOTS.chunYuTang);

  // ---------- 樹木（底部附加低平石材樹穴環，讓靜態障礙物邊界更易辨識） ----------
  recordObstacle = true;
  function tree(x, z, scale, leafMaterial, rotationY = 0) {
    const gy = groundHeightAt(x, z);
    if (gy < .005) {
      recordObstacle = false;
      addBox([.52 * scale, .08, .52 * scale], [x, gy - .012, z], mat.walkCurb, rotationY, false);
      recordObstacle = true;
    }
    addBox([.32 * scale, 1.6 * scale + .12, .32 * scale], [x, gy + .8 * scale - .06, z], palette.trunk, rotationY);
    addBox([1.3 * scale, 1.05 * scale, 1.3 * scale], [x, gy + 1.85 * scale, z], leafMaterial, rotationY);
    addBox([.86 * scale, .66 * scale, .86 * scale], [x + .18 * scale, gy + 2.55 * scale, z - .06 * scale], leafMaterial, rotationY);
  }
  TREES_PX.forEach(([u, v], index) => {
    const [x, z] = mapPoint(u, v);
    tree(x, z, .72 + (index % 4) * .07, index % 3 ? palette.leaf : mat.leafLight, index * .37);
  });
  MEDIAN_TREES_V.forEach((v, index) => {
    const [x, z] = mapPoint(548.5, v);
    tree(x, z, .5, index % 2 ? palette.leaf : mat.leafLight, index * .5);
  });
  VERGE_TREES_V.forEach((v, index) => {
    [490, 607].forEach((u, side) => {
      const [x, z] = mapPoint(u + (index % 2 ? 4 : -4), v);
      const gy = groundHeightAt(x, z);
      // 松柏：細高的層疊樹冠
      addBox([.26, 1.74, .26], [x, gy + .73, z], palette.trunk);
      [[1.1, 1.5], [.85, 2.25], [.55, 2.9]].forEach(([size, y]) => addBox([size, .62, size], [x, gy + y, z], side ? palette.leaf : mat.leafLight, index * .4));
    });
  });
  CHERRY_TREES_PX.forEach(([u, v], index) => {
    const [x, z] = mapPoint(u, v);
    tree(x, z, .55, index % 2 ? mat.cherry : mat.cherryDeep, index * .6);
  });

  flushBatches();

  // ---------- 車流（依單行與雙向規則行駛） ----------
  const routes = buildRoutes(THREE, roadPaths, sampleCurve);
  const vehicles = [];
  // 依時段啟用前 N 輛：同一路線的車依序間隔排列，尖峰時段車多、上課時間與夜晚車少。
  const vehicleSpecs = [
    { route: 'loop', offset: 0, color: '#f4f1e8', kind: 'car', speed: 2.3 },
    { route: 'loop', offset: .5, color: '#ff701f', kind: 'bus', speed: 1.8 },
    { route: 'loop', offset: .25, color: '#0875d1', kind: 'car', speed: 2.3 },
    { route: 'loop', offset: .75, color: '#3d4148', kind: 'car', speed: 2.3 },
    { route: 'loop', offset: .12, color: '#c9ced6', kind: 'car', speed: 2.3 },
    { route: 'loop', offset: .62, color: '#7a2a2a', kind: 'car', speed: 2.3 },
    { route: 'boulevard', offset: 0, color: '#3a3f47', kind: 'car', speed: 2.4 },
    { route: 'boulevard', offset: .5, color: '#d8463a', kind: 'car', speed: 2.4 },
    { route: 'boulevard', offset: .25, color: '#f2f0ea', kind: 'car', speed: 2.4 },
    { route: 'boulevard', offset: .75, color: '#2c5aa0', kind: 'car', speed: 2.4 },
  ];
  vehicleSpecs.forEach((spec) => {
    const group = makeVehicle(THREE, palette, mat, spec);
    scene.add(group);
    vehicles.push({ ...spec, group, distance: spec.offset * routes[spec.route].length, wait: 0, active: true });
  });
  function setTraffic(loopCount, boulevardCount) {
    let loop = 0;
    let boulevard = 0;
    vehicles.forEach((vehicle) => {
      if (vehicle.route === 'loop') { vehicle.active = loop < loopCount; loop += 1; } else { vehicle.active = boulevard < boulevardCount; boulevard += 1; }
      if (!vehicle.active) vehicle.group.visible = false;
    });
  }

  // ---------- 操場慢跑者 ----------
  const runners = [];
  {
    const [cx, cz] = mapPoint(...TRACK.center);
    const lane = sampleCurve(roundedRectPoints(cx, cz, units(TRACK.outer[0]) - .45, units(TRACK.outer[1]) - .45, units(TRACK.outer[1]) / 2 - .22, 0, 14), { closed: true, step: .2 });
    ['#ff701f', '#0875d1', '#f4f1e8', '#3a8f5c', '#d64f7c'].forEach((color, index) => {
      const runner = makeRunner(THREE, palette, color);
      scene.add(runner);
      runners.push({ group: runner, path: lane, distance: index * lane.length / 5, speed: 1.1 + index * .1, active: true });
    });
  }

  // 湖面漣漪
  const ripples = [];
  const rippleMaterial = new THREE.MeshBasicMaterial({ color: '#d8f2ff', transparent: true, opacity: .5, depthWrite: false });
  [[1000, 962], [1065, 975], [955, 968]].forEach(([u, v], index) => {
    const [x, z] = mapPoint(u, v);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 32), rippleMaterial.clone());
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, .045, z);
    scene.add(ring);
    ripples.push({ ring, phase: index * 1.3 });
  });

  // 臨時路障（3D 校園實驗室的爆笑事件：巨獸坐在校門口、草泥馬過馬路）：車子開到這些圓圈前會停下來
  let obstacles = [];
  function setObstacles(list) { obstacles = list ?? []; }
  function update(delta, elapsed, walkerPosition) {
    sculpture.rotation.y += delta * .35;
    vehicles.forEach((vehicle) => {
      if (!vehicle.active) return;
      const route = routes[vehicle.route];
      const ahead = sampleAt(route, vehicle.distance + 1.25);
      const blocked = (walkerPosition && Math.hypot(ahead.x - walkerPosition.x, ahead.z - walkerPosition.z) < 1.55)
        || obstacles.some((o) => Math.hypot(ahead.x - o.x, ahead.z - o.z) < o.r)
        || (obstacles.length && vehicles.some((other) => other !== vehicle && other.active && other.stopped && other.route === vehicle.route && Math.hypot(ahead.x - other.group.position.x, ahead.z - other.group.position.z) < 1.4));
      vehicle.stopped = Boolean(blocked);
      if (!blocked) vehicle.distance = (vehicle.distance + delta * vehicle.speed) % route.length;
      const here = sampleAt(route, vehicle.distance);
      const gy = groundHeightAt(here.x, here.z);
      const gyAhead = groundHeightAt(here.x + here.tx * .4, here.z + here.tz * .4);
      vehicle.group.position.set(here.x, gy, here.z);
      vehicle.group.rotation.order = 'YXZ';
      vehicle.group.rotation.set(0, Math.atan2(-here.tz, here.tx), Math.atan2(gyAhead - gy, .4));
      vehicle.group.visible = here.visible !== false;
      const brake = vehicle.group.userData.brakeLights;
      if (brake) brake.material.emissiveIntensity = blocked ? 1.6 : .25;
    });
    runners.forEach((runner) => {
      runner.group.visible = runner.active;
      if (!runner.active) return;
      runner.distance = (runner.distance + delta * runner.speed) % runner.path.length;
      const here = sampleAt(runner.path, runner.distance);
      runner.group.position.set(here.x, Math.abs(Math.sin(elapsed * 9 + runner.speed * 7)) * .05, here.z);
      runner.group.rotation.y = Math.atan2(-here.tz, here.tx);
      const swing = Math.sin(elapsed * 9 + runner.speed * 7) * .7;
      runner.group.userData.legs[0].rotation.z = swing;
      runner.group.userData.legs[1].rotation.z = -swing;
    });
    ripples.forEach(({ ring, phase }) => {
      const t = ((elapsed * .35 + phase) % 1.6) / 1.6;
      ring.scale.setScalar(.2 + t * .9);
      ring.material.opacity = (1 - t) * .45;
    });
  }

  // 先放到起始位置；減少動態模式下不會再呼叫 update，車輛與慢跑者仍停在路面上。
  update(0, 0, null);
  function setTrackJoggers(count) {
    runners.forEach((runner, index) => { runner.active = index < count; runner.group.visible = runner.active; });
  }
  function getVehicleObstacles() {
    const out = [];
    for (let i = 0; i < vehicles.length; i += 1) {
      const v = vehicles[i];
      if (!v.active || !v.group.visible) continue;
      const isBus = v.kind === 'bus';
      const ry = v.group.rotation.y;
      out.push({
        x: v.group.position.x,
        z: v.group.position.z,
        hw: (isBus ? 1.82 : 1.08) * .5,
        hd: (isBus ? .7 : .58) * .5,
        cos: Math.cos(ry),
        sin: Math.sin(ry),
      });
    }
    for (let i = 0; i < runners.length; i += 1) {
      const runner = runners[i];
      if (!runner.active || !runner.group.visible) continue;
      out.push({ x: runner.group.position.x, z: runner.group.position.z, r: .2 });
    }
    return out;
  }
  const buildingPolygons = blockedPolygons.slice(1);
  return {
    campusPolygon, blockedPolygons, buildingPolygons, lakePolygon, staticObstacles, getVehicleObstacles,
    cafe, chunYuTang, groundHeightAt, update, setTraffic, setTrackJoggers, setObstacles,
    materials: { glass: mat.glass, asphalt: mat.asphalt, arrowTwoWay: mat.arrowTwoWay, arrowOneWay: mat.arrowOneWay },
  };
}

function sampleAt(path, distance) {
  const { samples, length } = path;
  const d = ((distance % length) + length) % length;
  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].s <= d) lo = mid; else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const t = b.s === a.s ? 0 : (d - a.s) / (b.s - a.s);
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    tx: a.tx + (b.tx - a.tx) * t,
    tz: a.tz + (b.tz - a.tz) * t,
    visible: a.visible,
  };
}

// 車輛路線：
// loop：大門路口 → 計畫調整路段（單行往東）→ 網球場西側往北 → 環校道路往西（靠右）→ 西側環校道路往南 → 回到路口。
// boulevard：由南端進校（東側車道往北）→ 圓環逆時針繞行 → 西側車道往南出校。
function buildRoutes(THREE, roadPaths, sampleCurve) {
  const lane = .29;
  const offsetSamples = (samples, offset, reverse = false) => {
    const list = reverse ? [...samples].reverse() : samples;
    return list.map(({ x, z, tx, tz }) => {
      const dx = reverse ? -tx : tx;
      const dz = reverse ? -tz : tz;
      return [x + -dz * offset, z + dx * offset];
    });
  };
  const thin = (list, every = 3) => list.filter((_, i) => i % every === 0 || i === list.length - 1);
  const loopPoints = [
    ...thin(offsetSamples(roadPaths.south.samples, 0)),
    ...thin(offsetSamples(roadPaths.ring.samples.filter((s) => s.x < 19.8), lane, true)).slice(1),
  ];
  const loop = sampleCurve(loopPoints, { closed: true, step: .2 });

  const [rx, rz] = mapPoint(...ROUNDABOUT.center);
  const ringRadius = units((ROUNDABOUT.inner + ROUNDABOUT.outer) / 2);
  const arc = [];
  for (let a = 72; a >= -252; a -= 12) {
    const rad = a * Math.PI / 180;
    arc.push([rx + Math.cos(rad) * ringRadius, rz + Math.sin(rad) * ringRadius]);
  }
  const boulevardPoints = [...pts([[596, 1500], [595, 1442], [570, 1410], [570, 1200], [570, 980], [570, 820]]), ...arc, ...pts([[526, 820], [526, 980], [526, 1200], [526, 1410], [501, 1442], [500, 1500]])];
  const boulevard = sampleCurve(boulevardPoints, { step: .2 });
  // 終點（南端校界）瞬間回到起點：最後一小段隱藏，避免在畫面中看到車輛跳動。
  boulevard.samples.forEach((sample) => { sample.visible = sample.s > .4 && sample.s < boulevard.length - .4; });
  return { loop, boulevard };
}

function makeVehicle(THREE, palette, mat, { color, kind }) {
  const group = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: .15 });
  const isBus = kind === 'bus';
  const length = isBus ? 1.75 : 1.0;
  const width = isBus ? .62 : .5;
  const add = (size, position, material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  add([length, isBus ? .52 : .26, width], [0, isBus ? .4 : .26, 0], body);
  if (isBus) {
    add([length - .1, .2, width + .01], [0, .5, 0], mat.glass);
    add([length + .01, .06, width + .02], [0, .22, 0], palette.blue);
    add([.02, .3, width * .7], [length / 2 + .005, .46, 0], mat.glass);
  } else {
    add([.52, .22, width - .06], [-.06, .5, 0], body);
    add([.54, .15, width - .04], [-.06, .5, 0], mat.glass);
  }
  const tire = new THREE.MeshStandardMaterial({ color: '#15171b', roughness: .9 });
  [-1, 1].forEach((fx) => [-1, 1].forEach((fz) => {
    add([.24, .24, .1], [fx * length * .32, .13, fz * (width / 2)], tire);
  }));
  add([.03, .07, .1], [length / 2 + .01, isBus ? .3 : .3, width * .3], palette.lamp);
  add([.03, .07, .1], [length / 2 + .01, isBus ? .3 : .3, -width * .3], palette.lamp);
  const brakeMaterial = new THREE.MeshStandardMaterial({ color: '#ff2a1d', emissive: '#ff2a1d', emissiveIntensity: .25 });
  const brake = add([.03, .07, width * .8], [-length / 2 - .01, .32, 0], brakeMaterial);
  group.userData.brakeLights = brake;
  return group;
}

function makeRunner(THREE, palette, color) {
  const group = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color, roughness: .8 });
  const add = (size, position, material, parent = group) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  add([.14, .22, .16], [0, .5, 0], shirt);
  add([.13, .13, .13], [0, .69, 0], palette.skin);
  add([.14, .05, .14], [0, .76, 0], palette.hair);
  const legs = [-1, 1].map((side) => {
    const hip = new THREE.Group();
    hip.position.set(0, .39, side * .04);
    add([.06, .26, .06], [0, -.13, 0], palette.suit, hip);
    group.add(hip);
    return hip;
  });
  group.userData.legs = legs;
  return group;
}
