// CM108G Complete Course Interactive 3D Drama Series — Episode Manifest & Dynamic Loader
// Lightweight static metadata for fast Hub rendering (index.html) + on-demand ES module import for watch.html.

export const SERIES_META = {
  id: 'cm108g-become-judy',
  title: 'Become Judy: From One Person to a Company',
  subtitle: 'An 8-Episode Interactive 3D Drama Covering Weeks 1–18 of CM108G Management',
  course: 'CM108G Management (AY 115-1)',
  institution: 'College of Management, Yuan Ze University',
  instructor: 'Prof. Hsiang-Hsun (Sonic) Wu',
  totalEpisodes: 8,
  totalBeats: 190,
  totalCheckpoints: 17,
  weeks: 'Weeks 1–18',
};

export const EPISODES = [
  {
    id: 'ep01',
    number: 1,
    title: 'The Viral Mirage',
    zhTitle: '第 1 集｜爆紅不等於公司',
    weeks: 'Weeks 1–2',
    polc: ['P', 'O', 'L'],
    pdca: 'Plan',
    businessFunc: 'Whole Business · HR',
    durationEstSec: 247,
    beatCount: 22,
    checkpointCount: 2,
    checkpointKinds: ['choice'],
    summary:
      "Judy's YouTube fame sparks three companies and four flattering offers in a single week—until a midnight group-chat message exposes the founder switchboard bottleneck.",
    learningGoals: [
      'Separate Facts, Inferences, and Open Questions before making any business commitment',
      'Distinguish registered capital, revenue, and actual cash in the bank',
      "Apply the Four Promise Questions, Mintzberg's 10 managerial roles, and the 5-Step Delegation Ladder",
    ],
    realWorldMirror: {
      title: 'MOEA Taiwan Filings & Starlight Talent',
      body: 'Public company registrations show legal capital—never cash in the bank. Even an 8-person agency like Starlight Talent avoids founder burnout only by writing clear spending limits and decision lanes.',
    },
    chapters: [
      { id: 'ch1', title: '1. Four Flattering Offers', beatIndex: 0 },
      { id: 'ch2', title: '2. Facts vs. Inferences', beatIndex: 5 },
      { id: 'ch3', title: '3. The Midnight Group Chat', beatIndex: 9 },
      { id: 'ch4', title: '4. Mintzberg & Delegation', beatIndex: 14 },
      { id: 'ch5', title: '5. The 24-Hour Knock', beatIndex: 20 },
    ],
    modulePath: './ep01.js',
  },
  {
    id: 'ep02',
    number: 2,
    title: 'The 24-Hour Clock & Across the Strait',
    zhTitle: '第 2 集｜24 小時倒數與跨海線',
    weeks: 'Weeks 3–4',
    polc: ['P'],
    pdca: 'Plan',
    businessFunc: 'Finance · Marketing',
    durationEstSec: 271,
    beatCount: 23,
    checkpointCount: 2,
    checkpointKinds: ['choice'],
    summary:
      "When the pro volleyball home team demands an answer by tomorrow, Judy's staff reframe the deadline, survive a NT$240K Decision Clock, and catch a cross-language breakdown and Taiwan work-permit gap before signing.",
    learningGoals: [
      'Apply Bounded Rationality, Satisficing, Decision Framing, and Sunk-Cost discipline under deadlines',
      'Check non-averaging Red-Line Thresholds BEFORE computing a Weighted Decision Matrix and Sensitivity Check',
      "Separate Milliken's Three Uncertainties (State, Effect, Response) and diagnose cross-border friction through mechanisms—not stereotypes",
    ],
    realWorldMirror: {
      title: 'DKSH Taiwan & CPBL vs. KBO Markets',
      body: "Satisficing works when minimum requirements are written upfront—just like DKSH Taiwan backing a bounded three-year service test. Across borders, comparing Taiwan's CPBL and Korea's KBO reveals rules, networks, and language routing—never nationality stereotypes.",
    },
    chapters: [
      { id: 'ch1', title: '1. Answer By Tomorrow', beatIndex: 0 },
      { id: 'ch2', title: '2. The Decision Clock & Margins', beatIndex: 5 },
      { id: 'ch3', title: '3. Red Lines Before Weights', beatIndex: 9 },
      { id: 'ch4', title: "4. 'Please Confirm Friday'", beatIndex: 12 },
      { id: 'ch5', title: '5. Across the Strait', beatIndex: 16 },
    ],
    modulePath: './ep02.js',
  },
  {
    id: 'ep03',
    number: 3,
    title: 'Twelve Weeks, Forty-Four Hours',
    zhTitle: '第 3 集｜12 週目標與 44 小時警報',
    weeks: 'Weeks 5–7',
    polc: ['P', 'O', 'C'],
    pdca: 'Plan → Do',
    businessFunc: 'HR · Finance · R&D',
    durationEstSec: 298,
    beatCount: 23,
    checkpointCount: 2,
    checkpointKinds: ['choice'],
    summary:
      "Test Day 1 launches Judy's 12-week Option A trial with a Goal Tree and hard red lines—until a 44-hour peak week and a 7:30 a.m. fever drill expose Mina as a single point of failure.",
    learningGoals: [
      'Build a 12-Week Goal Tree with Learning Goals, Non-Goals, a Pause Right, and Non-Negotiable Red Lines',
      'Test Related Diversification with a Synergy Counterfactual and Peak-Week Bottleneck check',
      'Run an Extreme-Case Walk-Through and evaluate resources in strict VRIO order (V → R → I → O)',
    ],
    realWorldMirror: {
      title: 'Shohei Ohtani, Yamaha & Pixar',
      body: "Ohtani's Mandala Chart turns ambition into daily habits; Yamaha diversified through real engineering capabilities (not random brand stretch); and Pixar's true VRIO edge lives in organized creative culture, not software.",
    },
    chapters: [
      { id: 'ch1', title: '1. Test Day 1 & The Goal Tree', beatIndex: 0 },
      { id: 'ch2', title: "2. Mina's 44-Hour Peak Week", beatIndex: 5 },
      { id: 'ch3', title: '3. Synergy & The Partner Fix', beatIndex: 8 },
      { id: 'ch4', title: '4. The 7:30 a.m. Fever Drill', beatIndex: 12 },
      { id: 'ch5', title: "5. VRIO & Pixar's Secret", beatIndex: 17 },
    ],
    modulePath: './ep03.js',
  },
  {
    id: 'ep04',
    number: 4,
    title: 'The 9:00 a.m. Clash & The Leaked Teaser',
    zhTitle: '第 4 集｜九點排練衝突與外流預告',
    weeks: 'Weeks 8–10',
    polc: ['O', 'L', 'C'],
    pdca: 'Do (Check → Act)',
    businessFunc: 'HR',
    durationEstSec: 307,
    beatCount: 23,
    checkpointCount: 2,
    checkpointKinds: ['choice'],
    summary:
      "Judy's new 6-role org chart absorbs a 9:00 a.m. rehearsal clash cleanly—until a midterm audit catches scope creep and a Sunday 20:15 sponsor leak tests RACI and the Decision Log while Judy is in Seoul.",
    learningGoals: [
      'Design a 6-role organization chart with structural independence (Performer Liaison reporting to Judy, not Mina)',
      'Run a Midterm Fact Check to expose scope creep, over-claims, and chart-vs.-message-path gaps',
      'Apply RACI (strictly one A per row), Say-Back Checks, and an append-only 5-status Decision Log under cross-border crisis',
    ],
    realWorldMirror: {
      title: "Spain's Urda High-Speed Rail Collision (Oct 28, 2026)",
      body: "When automatic LZB protection failed in Spain, confirming words ('normal running') instead of reality and treating emergency calls as 'received' without a decision owner cost 69 lives—showing why 'confirmed' never equals 'understood'.",
    },
    chapters: [
      { id: 'ch1', title: '1. The 6-Role Org Chart', beatIndex: 0 },
      { id: 'ch2', title: '2. The 9:00 a.m. Rehearsal Clash', beatIndex: 4 },
      { id: 'ch3', title: '3. Midterm Audit & Seoul Distance', beatIndex: 9 },
      { id: 'ch4', title: '4. The 15:00 Typo & Sunday 20:15 Crisis', beatIndex: 13 },
      { id: 'ch5', title: '5. RACI, Decision Log & Urda Rail', beatIndex: 17 },
    ],
    modulePath: './ep04.js',
  },
  {
    id: 'ep05',
    number: 5,
    title: 'Behind the Curtain & Three Crowd Tribes',
    zhTitle: '第 5 集｜幕後藍圖與看台三族群',
    weeks: 'Weeks 11–12',
    polc: ['C', 'P', 'O'],
    pdca: 'Do → Check',
    businessFunc: 'Operations · Marketing',
    durationEstSec: 225,
    beatCount: 23,
    checkpointCount: 2,
    checkpointKinds: ['choice'],
    summary:
      'A third team pushes Mina past her 10-hour cap before Game 2, then a post-game photo delay exposes hidden backstage fail points—just as three clashing crowd tribes and an unsigned 45-day offer test real Willingness to Pay.',
    learningGoals: [
      'Apply Theory of Constraints and the Three Levers when a person is the bottleneck (overtime is not capacity)',
      'Map frontstage promises to backstage handoffs and fail points with a 6-stage Service Blueprint',
      'Protect all Four Levels of Quality with mistake-proofing (Poka-Yoke) without averaging away Protection',
      'Separate Eight Exchange Roles, segment real audience needs, and rank deals across Four Levels of Willingness to Pay',
    ],
    realWorldMirror: {
      title: 'IKEA Car Park, HSBC Hong Kong & Inditex',
      body: 'A twenty-minute car-park jam ruins an IKEA store visit before the doors even open; HSBC Hong Kong found low Journey NPS came from tangled account setup, not rude staff; and Zara shows attention is never revenue until value fits the buyer.',
    },
    chapters: [
      { id: 'ch1', title: '1. Mina at 11 Hours & Three Levers', beatIndex: 0 },
      { id: 'ch2', title: "2. Thursday's Photo Storm & Blueprint", beatIndex: 4 },
      { id: 'ch3', title: '3. Quality, Poka-Yoke & Mirrors', beatIndex: 8 },
      { id: 'ch4', title: '4. NPS 7 & Three Crowd Tribes', beatIndex: 11 },
      { id: 'ch5', title: '5. Eight Roles & 45-Day Terms', beatIndex: 16 },
    ],
    modulePath: './ep05.js',
  },
  {
    id: 'ep06',
    number: 6,
    title: 'Profitable on Paper, Squeezed in the Bank',
    zhTitle: '第 6 集｜帳面賺錢，銀行見底',
    weeks: 'Week 13',
    polc: ['C', 'P'],
    pdca: 'Do → Check',
    businessFunc: 'Finance',
    durationEstSec: 225,
    beatCount: 23,
    checkpointCount: 2,
    checkpointKinds: ['choice', 'cashSim'],
    summary:
      "When Home Game 1's NT$60,000 payment arrives eight days late, a booming third booking lifts net profit thirteen-fold while crashing bank cash below the NT$100,000 floor—sparking a Performers' Lounge showdown.",
    learningGoals: [
      'Separate Four Money Events (Contract, Receivable, Bank Cash, Customer Deposit) and reconcile against actual bank statements',
      'Calculate variable cost, contribution margin, fixed test cost, and break-even appearances',
      "Build a 4-week Cash Calendar to prevent the 'profitable on paper, bankrupt in cash' trap",
      'Distinguish a non-negotiable cash floor (NT$100K) from a comfort cushion (NT$130K) and negotiate deposits instead of shifting risk onto freelancers',
    ],
    realWorldMirror: {
      title: 'Home Lifestyle Organizer, BYD & Carillion UK',
      body: "Home Lifestyle Organizer discovered 'the records said paid, but the bank had no money' after two years of uncollected receivables; BYD's extended supplier terms sparked a 2025 60-day payment reform; and Carillion UK collapsed with £7B in debt and only £29M in cash.",
    },
    chapters: [
      { id: 'ch1', title: '1. Monday Nov 30: Eight Days Late', beatIndex: 0 },
      { id: 'ch2', title: '2. Unit Economics & The Cash Trap', beatIndex: 5 },
      { id: 'ch3', title: "3. 'Are We Financing the Home Team?'", beatIndex: 9 },
      { id: 'ch4', title: '4. Negotiating Four Cash Options', beatIndex: 14 },
      { id: 'ch5', title: '5. Payment Priority & Real-World Mirrors', beatIndex: 19 },
    ],
    modulePath: './ep06.js',
  },
  {
    id: 'ep07',
    number: 7,
    title: 'The Relapse — Judy Made a Promise',
    zhTitle: '第 7 集｜高壓回彈：Judy 答應了一件事',
    weeks: 'Week 14 + Dec 7 Climax',
    polc: ['L', 'O'],
    pdca: 'Do → Act',
    businessFunc: 'HR · Finance',
    durationEstSec: 308,
    beatCount: 28,
    checkpointCount: 3,
    checkpointKinds: ['choice', 'judyCompare', 'faceOff'],
    summary:
      'Four Monday-morning fires expose why warm praise cannot fix broken pay or burnout—then a candle-lit dinner and an 11:40 p.m. secret message trigger a five-person chain reaction ending at the Face-Off Table.',
    learningGoals: [
      "Apply Herzberg's Two-Factor Theory, Vroom's Expectancy, Adams's Equity, Self-Determination Theory, and Colquitt's Four Justices",
      'Match all four Situational Leadership styles (Directing, Coaching, Supporting, Delegating) to task-specific readiness',
      'Design a written Late-Payment Clause and distinguish genuine consent from exhausted silence',
      'Recognize Outcome Bias at the Face-Off Table: lucky acceptance never turns bad leadership into good judgment',
    ],
    realWorldMirror: {
      title: 'Five Korean Cheerleaders (2025–26), Fukushima Daini & Market Basket',
      body: "Real 2025–2026 Korean cheerleader cases show why written boundaries protect people better than charm; Fukushima Daini's transparent whiteboard and Market Basket's loyal staff show how fairness and admitting errors hold teams together in crisis.",
    },
    chapters: [
      { id: 'ch1', title: '1. Monday Dec 7: Four Fires at Once', beatIndex: 0 },
      { id: 'ch2', title: '2. Motivation, Fairness & Four Styles', beatIndex: 5 },
      { id: 'ch3', title: '3. Dinner & The 11:40 p.m. Secret Message', beatIndex: 12 },
      { id: 'ch4', title: '4. The Five-Person Chain Reaction', beatIndex: 16 },
      { id: 'ch5', title: '5. The Mirror & The Face-Off Table', beatIndex: 22 },
    ],
    modulePath: './ep07.js',
  },
  {
    id: 'ep08',
    number: 8,
    title: 'The Inheritance Test',
    zhTitle: '第 8 集｜交棒測試：沒有老闆也能運轉',
    weeks: 'Weeks 15–18',
    polc: ['C', 'P', 'O', 'L'],
    pdca: 'Check → Act → Next Plan',
    businessFunc: 'All 5 Functions',
    durationEstSec: 278,
    beatCount: 25,
    checkpointCount: 2,
    checkpointKinds: ['choice'],
    summary:
      "Judy's team builds a 6-row Risk Register, back-tests a 9-line Management Dashboard, debates Staged Option A versus Option C at the final crossroads, and steps away so an incoming manager can run the Inheritance Test.",
    learningGoals: [
      'Build a Risk Register with Severity-5 mandatory stop rules, Missing Voices, a Listening Record, and a bilingual 7-part Change Message',
      'Convert risk triggers into a 9-line Management Dashboard with leading/lagging indicators, data labels, and 5-Move Blameless Reviews',
      'Defend a final strategic option across Five Criteria with a Sensitivity Check, honest Dissent Box, and Four Staged Gates',
      'Assemble a 6-Part Company Blueprint with 4-Line Strips and expose hidden founder dependencies via the Inheritance Test',
    ],
    realWorldMirror: {
      title: 'From One Person to an Inheritable Company',
      body: 'Across all eighteen weeks of CM108G—spanning POLC, PDCA, and all five business functions—sustainable organizations outgrow hero founders by turning hard-won lessons into enabling rules, transparent dashboards, and written blueprints another manager can run tomorrow.',
    },
    chapters: [
      { id: 'ch1', title: '1. Risk Register & Listening to Resistance', beatIndex: 0 },
      { id: 'ch2', title: '2. The 9-Line Dashboard Back-Test', beatIndex: 6 },
      { id: 'ch3', title: '3. Final Crossroads: Option A vs. Option C', beatIndex: 10 },
      { id: 'ch4', title: '4. The 6-Part Blueprint & Inheritance Test', beatIndex: 15 },
      { id: 'ch5', title: '5. Complete Course Synthesis', beatIndex: 23 },
    ],
    modulePath: './ep08.js',
  },
];

const LOADERS = {
  ep01: () => import('./ep01.js'),
  ep02: () => import('./ep02.js'),
  ep03: () => import('./ep03.js'),
  ep04: () => import('./ep04.js'),
  ep05: () => import('./ep05.js'),
  ep06: () => import('./ep06.js'),
  ep07: () => import('./ep07.js'),
  ep08: () => import('./ep08.js'),
};

export function normalizeEpisodeId(idOrNum) {
  if (typeof idOrNum === 'number' && Number.isFinite(idOrNum)) {
    const n = Math.max(1, Math.min(8, Math.round(idOrNum)));
    return `ep${String(n).padStart(2, '0')}`;
  }
  const s = String(idOrNum || '').trim().toLowerCase();
  const m = s.match(/(\d+)/);
  if (m) {
    const n = Math.max(1, Math.min(8, parseInt(m[1], 10)));
    return `ep${String(n).padStart(2, '0')}`;
  }
  return 'ep01';
}

export function getEpisodeMeta(idOrNum) {
  const epId = normalizeEpisodeId(idOrNum);
  return EPISODES.find((ep) => ep.id === epId) || EPISODES[0];
}

export async function loadEpisode(idOrNum) {
  const epId = normalizeEpisodeId(idOrNum);
  const loader = LOADERS[epId];
  if (!loader) throw new Error(`Unknown episode: ${idOrNum}`);
  const mod = await loader();
  const episode = mod.default || mod[epId] || mod.episode;
  if (!episode || !Array.isArray(episode.beats)) {
    throw new Error(`Invalid episode module: ${epId}`);
  }
  return episode;
}

export default EPISODES;
