export default {
  id: "ep03",
  number: 3,
  title: "Twelve Weeks, Forty-Four Hours",
  zhTitle: "第 3 集｜12 週目標與 44 小時警報",
  weeks: "Weeks 5–7",
  polc: ["P", "O", "C"],
  pdca: "Plan → Do",
  businessFunc: "HR · Finance · R&D",
  durationEstSec: 202,
  summary:
    "Test Day 1 launches Judy's 12-week Option A trial with a Goal Tree and hard red lines—until a 44-hour peak week and a 7:30 a.m. fever drill expose Mina as a single point of failure.",
  learningGoals: [
    "Build a 12-Week Goal Tree with Learning Goals, Non-Goals, a Pause Right, and Non-Negotiable Red Lines",
    "Test Related Diversification with a Synergy Counterfactual and Peak-Week Bottleneck check",
    "Run an Extreme-Case Walk-Through and evaluate resources in strict VRIO order (V → R → I → O)"
  ],
  realWorldMirror: {
    title: "Shohei Ohtani, Yamaha & Pixar",
    body:
      "Ohtani's Mandala Chart turns ambition into daily habits; Yamaha diversified through real engineering capabilities (not random brand stretch); and Pixar's true VRIO edge lives in organized creative culture, not software."
  },
  chapters: [
    { id: "ch1", title: "1. Test Day 1 & The Goal Tree", beatIndex: 0 },
    { id: "ch2", title: "2. Mina's 44-Hour Peak Week", beatIndex: 5 },
    { id: "ch3", title: "3. Synergy & The Partner Fix", beatIndex: 8 },
    { id: "ch4", title: "4. The 7:30 a.m. Fever Drill", beatIndex: 12 },
    { id: "ch5", title: "5. VRIO & Pixar's Secret", beatIndex: 17 }
  ],
  beats: [
    {
      id: "ep03-b01",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Week 5 · Test Day 1",
        cash: "NT$180K Start",
        minaHours: "≤10h/wk Cap",
        concept: "What 'Test' Means"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "cheer", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Monday, October 5, 2026—Test Day 1 launches the Do step of our PDCA cycle (Plan, Do, Check, Act)! Quick reminder: 'the test' means Judy's 12-week trial of Option A Expansion—one Korean performer at two home volleyball games, never an exam!",
      ttsText: "Monday, October fifth, twenty twenty-six—Test Day one starts the Do step of Plan, Do, Check, Act! <short pause> Remember: the test means Judy's twelve-week Option A trial—one Korean performer at two home games, never an exam!",
      voiceStyle: "bright celebratory launch, energetic brisk cadence, warm clarity",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "TEST DAY 1 · MONDAY, OCT 5, 2026",
        badge: "SEMESTER W5 = TEST W1",
        accent: "#2f5d8a",
        layout: "metrics",
        metrics: [
          { label: "Trial Length", value: "12 Weeks", sub: "Oct 5 – Dec 27, 2026", tone: "info" },
          { label: "Opening Cash", value: "NT$180K", sub: "Floor NT$100K", tone: "ok" },
          { label: "Mina Cap", value: "≤ 10h / wk", sub: "No work after 18:00", tone: "warn" },
          { label: "Review Gates", value: "TW6 & TW12", sub: "Continue / Redesign / Stop", tone: "info" }
        ],
        footer: "Calendar rule: Semester Week = Test Week + 4 (e.g., W5 = Test W1)"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep03-b02",
      scene: "judyOffice",
      mood: "morning",
      hud: {
        week: "Test W1 · Goal Tree",
        cash: "NT$180K",
        minaHours: "3 / 10h Test",
        concept: "Learning Goal vs. Target"
      },
      cast: [
        { id: "judy", mark: "standBoard", pose: "point", expr: "proud", face: "mina", prop: null },
        { id: "mina", mark: "guestL", pose: "sit_listen", expr: "happy", face: "judy", prop: "clipboard" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Here's our 12-Week Goal Tree! Because this service is brand-new, our top goal is a Learning Goal—checking if Taiwan clubs will reliably pay. Mina delivers two home games by Test Week 8, while I hold payment talks with two more teams!",
      ttsText: "Here's our twelve-week Goal Tree! Because this work is brand-new, our top goal is a Learning Goal—checking whether Taiwan clubs will reliably pay. <short pause> Mina delivers two home games by Test Week eight, and I talk payment with two more clubs!",
      voiceStyle: "focused energized leadership, crisp clear delivery, upward optimism",
      cam: { type: "two", target: "judy", other: "mina", side: 1, dist: 2.6 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "WEEK 5 · 12-WEEK GOAL TREE (OPTION A)",
        badge: "LOCKE & LATHAM (2002)",
        accent: "#2d8a68",
        layout: "split",
        left: {
          heading: "What We Pursue (Goals)",
          items: [
            "Learning Goal: Will teams pay reliably?",
            "Op Goal 1 (Mina): Deliver 2 games by TW8",
            "Op Goal 2 (Judy): Payment talks w/ 2 teams",
            "Travel cap: NT$60K · Interpreter: 4h/game"
          ]
        },
        right: {
          heading: "Non-Goals ('Not Now!')",
          items: [
            "Max 2 performers—no giant roster yet",
            "NO Korea branch office",
            "NO new sponsored-video deals during trial",
            "Budget & hours reveal true priorities!"
          ]
        },
        footer: "For novel work, Learning Goals beat rigid stretch targets"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep03-b03",
      scene: "judyOffice",
      mood: "morning",
      hud: {
        week: "Test W1 · Safeguards",
        cash: "Floor NT$100K",
        minaHours: "≤10h/wk Cap",
        concept: "3 Non-Negotiable Red Lines"
      },
      cast: [
        { id: "judy", mark: "standBoard", pose: "pointup", expr: "serious", face: "camera", prop: null },
        { id: "mina", mark: "guestL", pose: "sit_point", expr: "serious", face: "judy", prop: "clipboard" }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "And we lock three non-negotiable Red Lines right onto the wall: bank cash NEVER drops below NT$100,000, NO performer photo or video posts without her written consent, and ALWAYS 12 hours of rest between work sessions—including travel!",
      ttsText: "And we lock three non-negotiable Red Lines right onto the wall! <short pause> Bank cash never drops below one hundred thousand NT dollars, zero photos post without written consent, and always twelve hours of rest including travel!",
      voiceStyle: "firm crisp authority, punchy emphatic beat on each red line",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.1 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      board: {
        title: "THREE NON-NEGOTIABLE RED LINES + PAUSE RIGHT",
        badge: "ZERO EXCEPTIONS",
        accent: "#c83e3b",
        layout: "table",
        headers: ["Red Line", "Hard Boundary", "Pause Right Rule"],
        rows: [
          ["1. Cash Floor", "Cash ≥ NT$100,000", "Bookkeeper flags any breach early"],
          ["2. Photo Consent", "Written approval first", "Anyone closest may pause posting"],
          ["3. 12-Hour Rest", "≥ 12h between sessions", "Travel counts as working time"],
          ["4. Mina's Cap", "≤ 10h test · off at 18:00", "Reviews locked at TW6 & TW12"]
        ],
        footer: "Effectiveness (right things) always precedes Efficiency (doing fast)"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep03-b04",
      scene: "judyOffice",
      mood: "morning",
      hud: {
        week: "Test W1 · Pause Right",
        cash: "NT$180K",
        minaHours: "3 / 10h Test",
        concept: "Pause Right & Effectiveness"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_talk", expr: "happy", face: "mina", prop: null },
        { id: "mina", mark: "guestL", pose: "sit_talk", expr: "proud", face: "judy", prop: "folder" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Most important of all—you get the Pause Right! If a red line is about to break, whoever is closest to the problem can hit pause on the spot without waiting for my text. Doing the right things beats moving fast into a wall!",
      ttsText: "Most important of all—you get the Pause Right! <short pause> If a red line is about to break, whoever is closest can hit pause immediately without waiting for my text. Doing the right things beats rushing into a wall!",
      voiceStyle: "warm empowering conviction, brisk clear rhythm, uplifting pitch",
      cam: { type: "ots", target: "judy", other: "mina", side: 1, dist: 2.3 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep03-b05",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 5 · Real Mirrors",
        cash: "Ohtani & Disney",
        minaHours: "Goal Systems",
        concept: "Mandala Chart & Core Map"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "point", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Great goal systems work across every field! High-school Shohei Ohtani mapped one dream into an 8-by-8 Mandala Chart of daily habits. Walt Disney's 1957 map linked films, parks, and books to one core—and Google reminds us values only matter when tested under pressure!",
      ttsText: "Great goal systems shine everywhere! <short pause> High-school Shohei Ohtani turned one bold dream into an eight-by-eight Mandala Chart of daily habits, while Walt Disney's nineteen fifty-seven map connected films and parks around one core!",
      voiceStyle: "inspiring lively storyteller, expressive melodic inflection, brisk flow",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.1 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "REAL-WORLD MIRRORS · GOALS & VALUES",
        badge: "OHTANI · DISNEY · GOOGLE",
        accent: "#2f5d8a",
        layout: "split",
        left: {
          heading: "Shohei Ohtani (8×8 Mandala)",
          items: [
            "Center: drafted #1 by 8 clubs",
            "8 pillars → 64 concrete daily actions",
            "Connects vision to controllable work"
          ]
        },
        right: {
          heading: "Walt Disney (1957) & Values",
          items: [
            "Films, parks & TV feed one studio core",
            "Real synergy needs a shared mechanism",
            "Values only count under money pressure"
          ]
        },
        footer: "Next week: what happens when 3 lines share one exhausted person?"
      },
      duration: 9.4,
      checkpoint: null
    },
    {
      id: "ep03-b06",
      scene: "minaOffice",
      mood: "dusk",
      hud: {
        week: "Week 6 · Test W2",
        cash: "NT$180K",
        minaHours: "44 / 40h ALERT!",
        concept: "Peak-Week Overload"
      },
      cast: [
        { id: "mina", mark: "opsSeat", pose: "sit_worried", expr: "worried", face: "camera", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Wait a second... let me add up the week before Game 1. Nineteen hours for content, eight for food service, eight for admin—that's already 35 hours! Add all 10 test hours plus switching clashes... I'm at 44 hours in a 40-hour week!",
      ttsText: "Wait a second... let me add up the week before Game one! <short pause> Nineteen hours for content, eight for food service, eight for admin—already thirty-five hours! Add ten test hours and switching clashes... that's forty-four hours in a forty-hour week!",
      voiceStyle: "rising alarm and fatigue, rapid counting cadence, urgent inflection",
      cam: { type: "close", target: "mina", other: null, side: 1, dist: 1.9 },
      sfx: "digital-glitch",
      bgm: "tech-focus",
      board: {
        title: "MINA'S PRE-GAME PEAK WEEK · OVERLOAD!",
        badge: "44 / 40 HOURS",
        accent: "#c83e3b",
        layout: "metrics",
        metrics: [
          { label: "Existing 3 Lines", value: "35 hrs", sub: "19h content · 8h food · 8h admin", tone: "info" },
          { label: "Test + Clashes", value: "+12 hrs", sub: "10h test + 2h switching", tone: "danger" },
          { label: "Sharing Saved", value: "-3 hrs", sub: "Real synergy—still not enough!", tone: "warn" },
          { label: "Peak Total", value: "44 hrs", sub: "-4h deficit · 18:00 hard stop!", tone: "danger" }
        ],
        footer: "Ordinary week = 38h (hides the crash) · Peak week = 44h (breaks!)"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep03-b07",
      scene: "minaOffice",
      mood: "dusk",
      hud: {
        week: "Test W2 · Overload",
        cash: "NT$180K",
        minaHours: "44 / 40h ALERT!",
        concept: "Diseconomies of Scope"
      },
      cast: [
        { id: "mina", mark: "opsSeat", pose: "sit_talk", expr: "worried", face: "judy", prop: "clipboard" },
        { id: "judy", mark: "standDesk", pose: "think", expr: "surprised", face: "mina", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Judy, everyone loves the word 'synergy'—and yes, sharing me across three lines saves three hours! Yet in game week it hits 44 hours, and I cannot work past 6:00 p.m. If I hide four hours of overtime, our company only LOOKS capable!",
      ttsText: "Judy, sharing me across three lines really does save three hours—<short pause> yet in game week it hits forty-four hours, and I must stop at six p.m. If I quietly work unpaid overtime, the company only looks capable!",
      voiceStyle: "earnest candid urgency, crisp heartfelt rhythm, sharp emphasis on looks",
      cam: { type: "two", target: "mina", other: "judy", side: 1, dist: 2.3 },
      sfx: "soft-impact",
      bgm: "reflection",
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep03-b08",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 6 · Strategy",
        cash: "NT$180K",
        minaHours: "44 / 40h ALERT!",
        concept: "Synergy Counterfactual"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "serious", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "That's the dark side of Related Diversification! Sharing resources creates Economies of Scope up to a point—then scarce Managerial Attention triggers Diseconomies of Scope! Never trust a 'synergy' slogan without naming the mechanism AND testing a Counterfactual!",
      ttsText: "Welcome to Related Diversification! Sharing resources creates Economies of Scope—<short pause> until scarce managerial attention flips into Diseconomies of Scope! Never claim synergy without naming the mechanism and testing a counterfactual!",
      voiceStyle: "dynamic analytical energy, brisk rising contrast, memorable vocal punch",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.2 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "SYNERGY TEST & PEAK-WEEK COUNTERFACTUAL",
        badge: "PALICH ET AL. · FARJOUN",
        accent: "#d97706",
        layout: "split",
        left: {
          heading: "The Synergy Test",
          items: [
            "1. Name the exact shared mechanism",
            "2. Compare against a Counterfactual",
            "3. Check PEAK week, never average week!"
          ]
        },
        right: {
          heading: "3 Lines Sharing 1 Mina",
          items: [
            "Moderate related scope = inverted-U peak",
            "Too many lines = attention bottleneck",
            "Sequence before scale + write exit plan"
          ]
        },
        footer: "A plan that fits an ordinary week still fails on game week!"
      },
      duration: 9.4,
      checkpoint: null
    },
    {
      id: "ep03-b09",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 6 · Real Mirror",
        cash: "Yamaha Case",
        minaHours: "Related Scope",
        concept: "Yamaha Diversification"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "pointup", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Look at Yamaha! Reed-organ repair led to pianos, woodworking led to wartime propellers, metalwork launched Yamaha Motor in 1955, then fiberglass boats and Toyota engines! And bust one internet myth: Hatsune Miku belongs to Crypton Future Media—built on Yamaha's VOCALOID engine!",
      ttsText: "Look at Yamaha! Organ repair led to pianos, woodworking led to propellers, metalwork launched Yamaha Motor in nineteen fifty-five, then boats and engines! <short pause> And myth check: Hatsune Miku belongs to Crypton, running on Yamaha's Vocaloid engine!",
      voiceStyle: "enthusiastic rapid storytelling, playful myth-busting grin in voice",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.1 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      board: {
        title: "REAL-WORLD MIRROR · YAMAHA'S CAPABILITY TREE",
        badge: "RELATED DIVERSIFICATION",
        accent: "#2f5d8a",
        layout: "bullets",
        bullets: [
          "1887 Organ repair → Pianos & acoustics → Digital audio & VOCALOID",
          "Woodworking → Propellers → Metallurgy → Yamaha Motor (1955)",
          "Fiberglass hull casting → Boats, pools & precision Toyota engines",
          "Myth-Buster: Hatsune Miku is Crypton's character using Yamaha's engine!"
        ],
        footer: "True diversification extends real capabilities—never random hype"
      },
      duration: 9.6,
      checkpoint: null
    },
    {
      id: "ep03-b10",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Test W2 · Decision Check",
        cash: "NT$180K",
        minaHours: "44 / 40h ALERT!",
        concept: "Portfolio Trade-Off"
      },
      cast: [
        { id: "mina", mark: "northL", pose: "sit_point", expr: "serious", face: "camera", prop: "clipboard" },
        { id: "judy", mark: "headL", pose: "sit_think", expr: "thinking", face: "mina", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Judy, we have four portfolio choices for game week: let me overload at 44 hours, pay the home team's event staff NT$8,000 per game to handle arena logistics, pause food service, or walk away. What's the cleanest trade-off?",
      ttsText: "Judy, we have four choices for peak week! <short pause> Overload me at forty-four hours, pay the home team's staff eight thousand NT dollars per game for logistics, pause food service, or cancel. Which trade-off wins?",
      voiceStyle: "crisp focused inquiry, steady urgent pace, clear option contrast",
      cam: { type: "close", target: "mina", other: null, side: 1, dist: 1.9 },
      sfx: "question-rise",
      bgm: "tech-focus",
      duration: 8.6,
      checkpoint: {
        id: "ep03-cp1",
        kind: "choice",
        badge: "CHECKPOINT · WEEK 6",
        title: "Solving Mina's 44-Hour Peak-Week Bottleneck",
        prompt:
          "In a pre-game peak week, running Content (19h), Food (8h), Admin (8h), and the Option A trial hits 44/40 hours for Mina (who stops at 6:00 p.m.). Compare the portfolio arrangements:",
        options: [
          {
            id: "a",
            label: "Keep all tasks in-house and ask Mina to absorb 4 quiet overtime hours on the two game weeks.",
            isBest: false,
            feedback:
              "Hidden trap! Unrecorded overtime breaks Mina's 6:00 p.m. care limit and makes the company look more capable than it actually is. Overtime is NOT capacity.",
            outcomeTag: "Hidden Overload"
          },
          {
            id: "b",
            label: "Adopt the Partner Arrangement: pay the home team's event staff NT$8,000/game (NT$16,000 total) to run game-day logistics, bringing Mina to 40/40 hours.",
            isBest: true,
            feedback:
              "Smart corporate parenting! Paying NT$8,000/game (approved by Judy and checked against the NT$100K cash floor) keeps Food Service alive and fits Mina's 40h week—just note zero spare hours remain!",
            outcomeTag: "Partner Arrangement"
          },
          {
            id: "c",
            label: "Pause Food Service for 12 weeks so Mina drops to 35 hours with 5 spare hours.",
            isBest: false,
            feedback:
              "It solves hours cleanly, yet carries a heavy hidden cost: you lose Food Service income immediately and risk losing repeat customers and suppliers who may not return.",
            outcomeTag: "Heavy Income Loss"
          }
        ],
        takeaway:
          "Test synergy in peak weeks, never averages—and price the real counterfactual cost of offloading versus pausing an existing business line."
      }
    },
    {
      id: "ep03-b11",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Test W2 · Partner Signed",
        cash: "NT$180K (NT$16K Plan)",
        minaHours: "40 / 40h Peak",
        concept: "NT$8K/Game Partner Deal"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_talk", expr: "proud", face: "manager", prop: "folder" },
        { id: "manager", mark: "headR", pose: "sit_talk", expr: "happy", face: "judy", prop: "folder" },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "happy", face: "judy", prop: "clipboard" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Done! I approve the NT$8,000 per game Partner Arrangement—above Mina's NT$5,000 limit and safely above our NT$100,000 cash floor. Your arena event staff run game-day logistics, and Mina fits cleanly at 40 hours!",
      ttsText: "Deal! I approve the eight thousand NT dollar per game Partner Arrangement—safely above our one hundred thousand cash floor! <short pause> Your arena staff handle game-day logistics, and Mina fits cleanly inside forty hours!",
      voiceStyle: "confident crisp leadership, upbeat relieved pace",
      cam: { type: "two", target: "judy", other: "manager", side: 1, dist: 2.8 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "WEEK 6 · PARTNER ARRANGEMENT APPROVED",
        badge: "40 / 40 HOURS PEAK",
        accent: "#2d8a68",
        layout: "table",
        headers: ["Arrangement", "Peak Hours", "Trade-Off / Cost"],
        rows: [
          ["Mina Does All", "44 / 40h (FAIL)", "4h hidden overload · breaks 18:00"],
          ["Partner Logistics", "40 / 40h (PASS)", "NT$8K/game (NT$16K) · 0 spare hrs"],
          ["Pause Food Line", "35 / 40h (PASS)", "Loses food income & loyal clients"]
        ],
        footer: "Zero spare slack means one surprise can still break game day!"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep03-b12",
      scene: "meetingRoom",
      mood: "morning",
      hud: {
        week: "Week 7 · Test W3",
        cash: "NT$180K · Permit OK",
        minaHours: "10 / 10h Test",
        concept: "Extreme-Case Drill"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "serious", face: "judy", prop: null },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "happy", face: "profWu", prop: null },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "neutral", face: "profWu", prop: null },
        { id: "interpreter", mark: "northR", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Test Week 3! Great news: your adviser just confirmed the performer's Taiwan work permit is clear for Game 1. Before celebrating, let's run an Extreme-Case Walk-Through: what happens if Mina catches a high fever at 7:30 a.m. on game day?",
      ttsText: "Test Week three! Your adviser just confirmed the Taiwan work permit is clear! <short pause> Before celebrating, let's run a tabletop Extreme-Case Walk-Through: what happens if Mina wakes up with a high fever at seven thirty on game morning?",
      voiceStyle: "dramatic playful plot-twist, brisk intriguing dip then rise",
      cam: { type: "wide", target: "profWu", other: "judy", side: 1, dist: 3.3 },
      sfx: "clean-whoosh",
      bgm: "tech-focus",
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep03-b13",
      scene: "minaOffice",
      mood: "morning",
      hud: {
        week: "Test W3 · 07:30 Drill",
        cash: "Tabletop Simulation",
        minaHours: "Mina Out Sick!",
        concept: "Single Point of Failure"
      },
      cast: [
        { id: "mina", mark: "standDesk", pose: "phone", expr: "sad", face: "camera", prop: "phone" }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Drill clock: 7:30 a.m.! I call in with a 39-degree fever and turn off my phone. Judy is locked at a sponsored-video shoot until noon. So our freelance Interpreter steps in to cover game day!",
      ttsText: "Drill clock: seven thirty a.m.! I call in with a high fever and shut off my phone. <short pause> Judy is stuck at a video shoot until noon—so our freelance Interpreter has to cover game day!",
      voiceStyle: "urgent fast-paced simulation countdown, crisp dramatic clarity",
      cam: { type: "medium", target: "mina", other: null, side: 1, dist: 2.2 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      duration: 7.8,
      checkpoint: null
    },
    {
      id: "ep03-b14",
      scene: "volleyballArena",
      mood: "arena",
      hud: {
        week: "Test W3 · 09:30 Drill",
        cash: "Tabletop Simulation",
        minaHours: "40-Min Delay!",
        concept: "Missing Arena Pass"
      },
      cast: [
        { id: "performer", mark: "courtL", pose: "down", expr: "worried", face: "interpreter", prop: null },
        { id: "interpreter", mark: "sidelineL", pose: "phone", expr: "surprised", face: "floorStaff", prop: "phone" },
        { id: "floorStaff", mark: "sidelineR", pose: "shrug", expr: "neutral", face: "interpreter", prop: "clipboard" }
      ],
      speaker: "interpreter",
      speakerLabel: "Interpreter",
      line: "Wait—I have the Korean schedule, yet the arena staff are holding the performer's entry pass waiting ONLY for Mina! Our performer is stuck at the public entrance—rehearsal starts 40 minutes late!",
      ttsText: "Wait—I have the Korean schedule, yet arena staff are holding the entry pass waiting only for Mina! <short pause> Our performer is stranded at the public gate, and rehearsal starts forty minutes late!",
      voiceStyle: "flustered high-tempo crisis voice, rapid sharp pitch climb",
      cam: { type: "wide", target: "interpreter", other: "floorStaff", side: 1, dist: 3.6 },
      sfx: "digital-glitch",
      bgm: "tech-focus",
      board: {
        title: "7:30 A.M. FEVER DRILL · WHAT BROKE?",
        badge: "EXTREME-CASE TEST",
        accent: "#c83e3b",
        layout: "table",
        headers: ["Drill Time", "Event", "What Failed?"],
        rows: [
          ["07:30", "Mina out w/ fever", "Judy at video shoot until 12:00"],
          ["09:30", "Arena entry pass", "Staff wait for Mina → 40-min delay"],
          ["14:00", "Media photo post", "Approved list ONLY in Mina's phone!"],
          ["Verdict", "Single point of failure", "Capability lives in Mina, not firm!"]
        ],
        footer: "A drill that fails before Game 1 is priceless information!"
      },
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep03-b15",
      scene: "volleyballArena",
      mood: "arena",
      hud: {
        week: "Test W3 · 14:00 Drill",
        cash: "Tabletop Simulation",
        minaHours: "Photo Red Line!",
        concept: "Trapped In Private Chat"
      },
      cast: [
        { id: "manager", mark: "sidelineR", pose: "point", expr: "serious", face: "interpreter", prop: "phone" },
        { id: "interpreter", mark: "sidelineL", pose: "shake", expr: "worried", face: "manager", prop: "clipboard" },
        { id: "performer", mark: "courtL", pose: "listen", expr: "worried", face: "interpreter", prop: null }
      ],
      speaker: "manager",
      speakerLabel: "Event Manager",
      line: "It's 2:00 p.m.! Our media team wants to post this rehearsal photo right now. Which photos did the performer approve in writing? Wait—only Mina's private chat has the list?!",
      ttsText: "It's two p.m.! Our media crew wants to post this rehearsal shot right now! <short pause> Which photos did the performer approve in writing? Wait—only Mina's private phone has the record?!",
      voiceStyle: "impatient escalating disbelief, punchy urgent pacing",
      cam: { type: "ots", target: "manager", other: "interpreter", side: 1, dist: 2.8 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      duration: 7.4,
      checkpoint: null
    },
    {
      id: "ep03-b16",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Test W3 · Drill Debrief",
        cash: "NT$180K",
        minaHours: "10 / 10h Test",
        concept: "Mina ≠ Company Capability"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_think", expr: "surprised", face: "mina", prop: null },
        { id: "mina", mark: "northL", pose: "sit_worried", expr: "worried", face: "judy", prop: "phone" },
        { id: "interpreter", mark: "northR", pose: "sit_listen", expr: "serious", face: "judy", prop: "clipboard" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Whoa—thank goodness we ran that tabletop drill before Game 1! The drill didn't show Mina is weak—it showed our entire cross-border coordination lives inside Mina's memory and private chat, NOT inside the company!",
      ttsText: "Whoa—thank goodness we ran that tabletop drill before Game one! <short pause> It didn't show Mina is weak—it showed cross-border coordination lives inside Mina's phone, not inside the company!",
      voiceStyle: "struck realization turning to grateful resolve, crisp expressive emphasis",
      cam: { type: "two", target: "judy", other: "mina", side: 1, dist: 2.5 },
      sfx: "soft-pop",
      bgm: "reflection",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep03-b17",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 7 · VRIO",
        cash: "NT$180K",
        minaHours: "10 / 10h Test",
        concept: "Resource vs. Capability"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "happy", face: "camera", prop: "coffee" },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "neutral", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Think of a bubble tea shop: tea leaves, milk, and pearls are Resources; the repeatable brewing routine is a Capability! Now run Barney's VRIO check in strict order: Valuable, Rare, Inimitable, and Organized!",
      ttsText: "Think of a bubble tea shop: tea, milk, and pearls are resources—the repeatable brewing routine is a capability! <short pause> Now run Barney's V-R-I-O check in strict order: Valuable, Rare, Inimitable, and Organized!",
      voiceStyle: "lively crisp teaching energy, bright bouncy rhythm on V-R-I-O",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.2 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "WEEK 7 · VRIO CHECK (STRICT ORDER: V → R → I → O)",
        badge: "BARNEY (1991)",
        accent: "#2f5d8a",
        layout: "table",
        headers: ["VRIO Step", "Question", "Judy's Coordination Verdict"],
        rows: [
          ["V · Valuable?", "Creates real client value?", "YES — teams need bilingual delivery"],
          ["R · Rare?", "Do few local rivals have it?", "POSSIBLY — bilingual + sports link"],
          ["I · Inimitable?", "Hard for rivals to copy?", "NO — rivals can hire bilingual staff"],
          ["O · Organized?", "Company set up to capture it?", "NO! No sheet, backup, or limits yet!"]
        ],
        footer: "Weakest letter is O—and O is the fastest one managers can fix!"
      },
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep03-b18",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 7 · Dynamic",
        cash: "NT$180K",
        minaHours: "10 / 10h Test",
        concept: "Sensing · Seizing · Transforming"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "talk", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "headL", pose: "sit_think", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "happy", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Catch one more distinction: Ordinary Capabilities run today's game cleanly; Dynamic Capabilities—Sensing, Seizing, and Transforming—reshape routines when conditions shift! A one-time heroic rescue is improvisation, and an AI tool alone is NEVER a VRIO capability!",
      ttsText: "Ordinary capabilities run today's game smoothly; Dynamic Capabilities—Sensing, Seizing, and Transforming—reshape routines as reality shifts! <short pause> One heroic rescue is improvisation, and an AI tool alone is never a V-R-I-O capability!",
      voiceStyle: "authoritative sharp punch, clear cadence across the three dynamic verbs",
      cam: { type: "medium", target: "profWu", other: null, side: -1, dist: 2.4 },
      sfx: "soft-click",
      bgm: "warm-classroom",
      duration: 9.6,
      checkpoint: null
    },
    {
      id: "ep03-b19",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 7 · Real Mirror",
        cash: "Pixar VRIO Case",
        minaHours: "Culture as O",
        concept: "Pixar's Creative Culture"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "pointup", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Look at Pixar! Any studio can buy Pixar's animation software tomorrow—that's just a resource. What rivals cannot copy is Pixar's organized creative culture: candid story reviews, safe-to-fail feedback, and teams built to keep learning together!",
      ttsText: "Look at Pixar! Any rival studio can buy animation software tomorrow—that's just a resource. <short pause> What rivals cannot copy is Pixar's organized culture: candid story reviews and teams that feel safe to catch flaws early!",
      voiceStyle: "warm admiring enthusiasm, vibrant melodic rise, brisk clear flow",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.1 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "REAL-WORLD MIRROR · PIXAR'S VRIO EDGE",
        badge: "CULTURE & ORGANIZATION",
        accent: "#6b46c1",
        layout: "bullets",
        bullets: [
          "Animation tools & computers = Resources (easy to buy or copy)",
          "Braintrust candid feedback + safe-to-fail culture = Inimitable & Organized!",
          "Personal trust works at 2 people; Organizational trust scales past 1 hero",
          "Transparency: shared records let anyone catch and fix an error fast"
        ],
        footer: "Flipping O from No to Yes turns talent into a durable company"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep03-b20",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Test W3 · Decision Check",
        cash: "NT$180K",
        minaHours: "10 / 10h Test",
        concept: "Flipping VRIO 'O' to Yes"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_talk", expr: "thinking", face: "camera", prop: "folder" },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "neutral", face: "judy", prop: "clipboard" },
        { id: "interpreter", mark: "northR", pose: "sit_listen", expr: "neutral", face: "judy", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Game 1 is days away, and our 7:30 a.m. fever drill gave cross-border coordination a 'No' on VRIO Organization. What is the fastest, smartest redesign to turn Mina's personal skill into a company capability?",
      ttsText: "Game one is days away, and our fever drill scored V-R-I-O Organization as No! <short pause> What is the fastest, smartest redesign to turn Mina's personal memory into an organized company capability?",
      voiceStyle: "sharp energetic quiz prompt, clear focused upward lilt",
      cam: { type: "close", target: "judy", other: null, side: 1, dist: 1.9 },
      sfx: "question-rise",
      bgm: "tech-focus",
      duration: 8.2,
      checkpoint: {
        id: "ep03-cp2",
        kind: "choice",
        badge: "CHECKPOINT · WEEK 7",
        title: "Flipping VRIO 'O' From No to Yes",
        prompt:
          "The 7:30 a.m. Fever Drill showed that arena pass contacts and written photo approvals live only in Mina's phone. What fixes VRIO's 'O' (Organization) BEFORE Game 1?",
        options: [
          {
            id: "a",
            label: "Buy a paid AI Korean-message app so anyone can draft bilingual notes faster on game day.",
            isBest: false,
            feedback:
              "An AI tool alone is just a purchasable resource—never an organized capability. It still won't tell the Interpreter who holds the arena pass or which photos have written consent!",
            outcomeTag: "Tool ≠ Capability"
          },
          {
            id: "b",
            label: "Create a shared Game-Day Sheet (contacts, pass pickup, written photo-approval log) and fund 2 hours of paid backup training for the Interpreter.",
            isBest: true,
            feedback:
              "Bullseye! Moving critical contacts and consent records out of private chats into a shared routine with a trained backup is true Transforming—flipping VRIO 'O' toward Yes!",
            outcomeTag: "Organized Capability"
          },
          {
            id: "c",
            label: "Ask Mina to keep her phone on even if she has a fever so she can text instructions from bed.",
            isBest: false,
            feedback:
              "That keeps the single point of failure intact and violates basic care! A real company capability still works when one hero steps away.",
            outcomeTag: "Hero Trap"
          }
        ],
        takeaway:
          "An extreme-case drill that fails before launch is a gift: turn private memory into shared routines, backups, and clear ownership."
      }
    },
    {
      id: "ep03-b21",
      scene: "judyOffice",
      mood: "dusk",
      hud: {
        week: "Test W3 → Test W4",
        cash: "NT$180K",
        minaHours: "10 / 10h Test",
        concept: "Building Real Roles"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_talk", expr: "proud", face: "mina", prop: "folder" },
        { id: "mina", mark: "guestL", pose: "sit_talk", expr: "happy", face: "judy", prop: "clipboard" },
        { id: "interpreter", mark: "guestR", pose: "sit_listen", expr: "happy", face: "judy", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Shared Game-Day Sheet: done! Paid backup training for our Interpreter: funded! And Mina—you shouldn't carry performer welfare AND finance alone anymore. Next week we bring in a Performer Liaison and a Bookkeeper!",
      ttsText: "Shared Game-Day Sheet: done! Paid backup training for our Interpreter: funded! <short pause> And Mina, you shouldn't carry performer care and finance alone anymore. Next week we add a Performer Liaison and a Bookkeeper!",
      voiceStyle: "warm resolute forward drive, bright appreciative cadence",
      cam: { type: "wide", target: "judy", other: "mina", side: 1, dist: 3.1 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep03-b22",
      scene: "judyOffice",
      mood: "dusk",
      hud: {
        week: "Test W4 Looms",
        cash: "Game 1: Sat Oct 31",
        minaHours: "New Org Chart",
        concept: "Cliffhanger: 09:00 Clash"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_phone", expr: "surprised", face: "camera", prop: "phone" },
        { id: "mina", mark: "guestL", pose: "sit_worried", expr: "surprised", face: "judy", prop: "clipboard" }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Game 1 is Saturday, October 31—just days away! Our brand-new six-role organization chart is about to face its very first real-world fire test: a last-minute 9:00 a.m. rehearsal clash!",
      ttsText: "Game one is Saturday, October thirty-first—just days away! <short pause> Our brand-new six-role org chart is about to hit its first real fire test: a sudden nine a.m. rehearsal clash!",
      voiceStyle: "taut dramatic preview, crisp rising suspense, brisk pace",
      cam: { type: "close", target: "mina", other: null, side: -1, dist: 1.9 },
      sfx: "digital-glitch",
      bgm: "tech-focus",
      duration: 7.4,
      checkpoint: null
    },
    {
      id: "ep03-b23",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Episode 3 Recap",
        cash: "Plan → Do Phase",
        minaHours: "40 / 40h Peak",
        concept: "Next: Org Design & RACI"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "point", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "In Episode 3 we launched Test Day 1, beat a 44-hour peak week with a NT$8,000 Partner Arrangement, and exposed a single point of failure through VRIO! Up next in Episode 4: a 9:00 a.m. rest-rule clash, a midterm reality audit, and a leaked 6-second teaser on Sunday night!",
      ttsText: "Episode three launched Test Day one, beat a forty-four-hour peak week with a partner deal, and tested V-R-I-O with a fever drill! <short pause> Up next in Episode four: a nine a.m. clash, a midterm audit, and a leaked six-second teaser!",
      voiceStyle: "energetic thrilling sign-off, lively dynamic pitch, brisk tempo",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "clean-whoosh",
      bgm: "warm-classroom",
      board: {
        title: "EPISODE 3 TAKEAWAYS · WEEKS 5–7",
        badge: "GOALS · SCOPE · VRIO",
        accent: "#2d8a68",
        layout: "bullets",
        bullets: [
          "12-Week Goal Tree: Learning Goals, Non-Goals, Pause Right & Red Lines",
          "Test synergy in peak weeks (44h → 40h via NT$8K/game Partner Deal)",
          "Run Extreme-Case Drills to find where capability lives in one person",
          "Apply VRIO (V → R → I → O): flipping O turns talent into a company"
        ],
        footer: "Up Next · Episode 4: The 9:00 a.m. Clash & The Leaked Teaser"
      },
      duration: 9.8,
      checkpoint: null
    }
  ]
};
