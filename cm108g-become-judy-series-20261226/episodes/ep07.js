export default {
  id: "ep07",
  number: 7,
  title: "The Relapse — Judy Made a Promise",
  zhTitle: "第 7 集｜高壓回彈：Judy 答應了一件事",
  weeks: "Week 14 + Dec 7 Climax",
  polc: ["L", "O"],
  pdca: "Do → Act",
  businessFunc: "HR · Finance",
  durationEstSec: 233,
  summary: "Four Monday-morning fires expose why warm praise cannot fix broken pay or burnout—then a candle-lit dinner and an 11:40 p.m. secret message trigger a five-person chain reaction ending at the Face-Off Table.",
  learningGoals: [
    "Apply Herzberg's Two-Factor Theory, Vroom's Expectancy, Adams's Equity, Self-Determination Theory, and Colquitt's Four Justices",
    "Match all four Situational Leadership styles (Directing, Coaching, Supporting, Delegating) to task-specific readiness",
    "Design a written Late-Payment Clause and distinguish genuine consent from exhausted silence",
    "Recognize Outcome Bias at the Face-Off Table: lucky acceptance never turns bad leadership into good judgment"
  ],
  realWorldMirror: {
    title: "Five Korean Cheerleaders (2025–26), Fukushima Daini & Market Basket",
    body: "Real 2025–2026 Korean cheerleader cases show why written boundaries protect people better than charm; Fukushima Daini's transparent whiteboard and Market Basket's loyal staff show how fairness and admitting errors hold teams together in crisis."
  },
  chapters: [
    { id: "ch1", title: "1. Monday Dec 7: Four Fires at Once", beatIndex: 0 },
    { id: "ch2", title: "2. Motivation, Fairness & Four Styles", beatIndex: 5 },
    { id: "ch3", title: "3. Dinner & The 11:40 p.m. Secret Message", beatIndex: 12 },
    { id: "ch4", title: "4. The Five-Person Chain Reaction", beatIndex: 16 },
    { id: "ch5", title: "5. The Mirror & The Face-Off Table", beatIndex: 22 }
  ],
  beats: [
    {
      id: "ep07-b01",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Week 14 · Test W10 Mon Dec 7",
        cash: "NT$120K · NT$2K Profit",
        minaHours: "14 / 10h BURNOUT!",
        concept: "Motivation & Leadership"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "talk", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "worried", face: "profWu", prop: null },
        { id: "mina", mark: "seat2", pose: "sit_listen", expr: "sad", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Monday, Dec 7—Test Week 10 of our 12-week trial. 4 people crises erupt at once, followed by our course's famous Dec 7 crisis simulation: the night Judy relapses under dinner pressure!",
      ttsText: "Monday, December seventh, Test Week Ten of our twelve-week trial! <short pause> Four people crises erupt at once, followed by our famous crisis simulation: the night Judy relapses under dinner pressure!",
      voiceStyle: "dramatic energized opening, brisk pace, bright suspenseful rise on relapses",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "clean-whoosh",
      bgm: "warm-classroom",
      board: {
        title: "EPISODE 7 · MOTIVATION & LEADERSHIP CLIMAX",
        badge: "WEEK 14 + DEC 7 CRISIS SIM",
        accent: "#c83e3b",
        layout: "split",
        left: {
          heading: "Part A · Mon Dec 7 (4 Fires)",
          items: [
            "1. Only NT$2K net test profit",
            "2. Performer's Korean Jan offer",
            "3. Mina at 14/10h past 11 p.m.",
            "4. 4-way team split on next game"
          ]
        },
        right: {
          heading: "Part B · Dec 9–14 Side Story",
          items: [
            "GM dinner → impulsive 'yes'",
            "11:40 p.m. secret NT$3K DM",
            "5-person chain reaction",
            "Mirror + Face-Off Table!"
          ]
        },
        footer: "Part B is our Dec 7 teaching simulation — showing how pressure tests written rules"
      },
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep07-b02",
      scene: "accountingOffice",
      mood: "morning",
      hud: {
        week: "Week 14 · Pressure 1 of 4",
        cash: "NT$120K · NT$2K Profit",
        minaHours: "14 / 10h",
        concept: "Thin Profit Warning"
      },
      cast: [
        { id: "bookkeeper", mark: "bookSeat", pose: "sit_talk", expr: "serious", face: "judy", prop: "ledger" },
        { id: "judy", mark: "guestSeat", pose: "sit_listen", expr: "worried", face: "bookkeeper", prop: null }
      ],
      speaker: "bookkeeper",
      speakerLabel: "Bookkeeper (Finance)",
      line: "Pressure 1: after 10 exhausting weeks, our bank sits at NT$120,000 while we wait for tomorrow's transfer—and net test profit is only NT$2,000. Honestly, Judy, we should consider pausing after December.",
      ttsText: "Pressure one! After ten exhausting weeks, our net test profit is only two thousand NT dollars. <short pause> Honestly, Judy, we should consider pausing after December.",
      voiceStyle: "calm blunt realism, brisk clear rhythm, firm drop on two thousand NT dollars",
      cam: { type: "two", target: "bookkeeper", other: "judy", side: 1, dist: 2.2 },
      sfx: "soft-pop",
      bgm: "tech-focus",
      duration: 7.8,
      checkpoint: null
    },
    {
      id: "ep07-b03",
      scene: "liaisonOffice",
      mood: "morning",
      hud: {
        week: "Week 14 · Pressure 2 of 4",
        cash: "NT$120K · NT$2K Profit",
        minaHours: "14 / 10h",
        concept: "Expectancy Breakdown"
      },
      cast: [
        { id: "liaison", mark: "liaisonSeat", pose: "sit_phone", expr: "worried", face: "judy", prop: "phone" },
        { id: "judy", mark: "guestSeat", pose: "sit_worried", expr: "surprised", face: "liaison", prop: null }
      ],
      speaker: "liaison",
      speakerLabel: "Performer Liaison",
      line: "Pressure 2: our performer sent a candid Korean message. She wants to know if pay will stay reliable, what happens after December—and whether she should accept a Korean team's January offer!",
      ttsText: "Pressure two! Our performer sent a candid Korean message. <short pause> She asks if pay will stay reliable, what happens after December, and whether to take a Korean team's January offer!",
      voiceStyle: "urgent earnest briefing, crisp fast tempo, elevated worry on January offer",
      cam: { type: "two", target: "liaison", other: "judy", side: -1, dist: 2.2 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep07-b04",
      scene: "minaOffice",
      mood: "night",
      hud: {
        week: "Week 14 · Pressure 3 of 4",
        cash: "NT$120K · NT$2K Profit",
        minaHours: "14 / 10h · Past 11 p.m.!",
        concept: "Equity & Silent Overload"
      },
      cast: [
        { id: "mina", mark: "opsSeat", pose: "sit_worried", expr: "sad", face: "judy", prop: "clipboard" },
        { id: "judy", mark: "standDesk", pose: "listen", expr: "worried", face: "mina", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina (Operations)",
      line: "Pressure 3: my sheet hit 14 of 10 hours last week, answering messages past 11:00 p.m. Judy... I can't keep doing this, but I don't want to let you down.",
      ttsText: "Pressure three! My sheet hit fourteen out of ten hours last week, answering messages past eleven p.m. <short pause> Judy, I can't keep doing this, but I don't want to let you down.",
      voiceStyle: "quiet drained vulnerability, heartfelt pause before I can't keep doing this",
      cam: { type: "ots", target: "mina", other: "judy", side: 1, dist: 2.0 },
      sfx: "soft-impact",
      bgm: "reflection",
      duration: 7.8,
      checkpoint: null
    },
    {
      id: "ep07-b05",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 14 · Pressure 4 of 4",
        cash: "NT$120K · 4-Way Split",
        minaHours: "14 / 10h",
        concept: "4-Way Team Deadlock"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_think", expr: "worried", face: "northC", prop: null },
        { id: "bookkeeper", mark: "northL", pose: "sit_point", expr: "serious", face: "judy", prop: "ledger" },
        { id: "mina", mark: "northC", pose: "sit_worried", expr: "sad", face: "judy", prop: "clipboard" },
        { id: "liaison", mark: "southL", pose: "sit_talk", expr: "serious", face: "judy", prop: null },
        { id: "interpreter", mark: "southR", pose: "sit_cross", expr: "serious", face: "judy", prop: null }
      ],
      speaker: "narrator",
      speakerLabel: "Prof. Sonic Wu (VO)",
      line: "Pressure 4: around the meeting table, everyone splits 4 ways—Bookkeeper wants to pause, Mina is exhausted, Interpreter demands clear pay rules, and Liaison needs straight answers in Korean!",
      ttsText: "Pressure four! Around the table, everyone splits four ways: <short pause> Bookkeeper says pause, Mina is exhausted, Interpreter demands fair pay rules, and Liaison needs straight answers in Korean!",
      voiceStyle: "brisk escalating drama, rapid clear beats for each team member",
      cam: { type: "wide", target: "judy", other: null, side: 1, dist: 3.3 },
      sfx: "soft-pop",
      bgm: "tech-focus",
      duration: 8.4,
      checkpoint: null
    },
    {
      id: "ep07-b06",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 14 · Motivation Theories",
        cash: "Hygiene · Expectancy · Equity",
        minaHours: "14 / 10h",
        concept: "Herzberg · Vroom · Adams"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "northC", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "liaison", mark: "southL", pose: "sit_listen", expr: "neutral", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Start with 3 motivation lenses! Herzberg warns warm praise can never fix a hygiene failure like late pay or 14-hour weeks. Vroom's Expectancy (Expectancy × Instrumentality × Valence) breaks when late pay shatters reliability, and Adams's Equity explains silent withdrawal when effort feels lopsided!",
      ttsText: "Start with three motivation lenses! Herzberg warns warm praise can never fix late pay or burnout. <short pause> Vroom's Expectancy breaks when late pay ruins reliability, and Adams's Equity explains silent withdrawal when effort feels lopsided!",
      voiceStyle: "sharp energetic teaching breakthrough, dynamic pitch contrast across Herzberg, Vroom, and Adams",
      cam: { type: "board", target: "profWu", other: null, side: 1, dist: 3.1 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "THREE WORK-MOTIVATION LENSES",
        badge: "HERZBERG · VROOM · ADAMS",
        accent: "#2f5d8a",
        layout: "table",
        headers: ["Theory", "Core Mechanism", "Who It Explains Today"],
        rows: [
          ["Herzberg Two-Factor", "Motivators ≠ Hygiene fix", "Warm praise can't cure late pay or 14h!"],
          ["Vroom Expectancy", "Expectancy × Instrumentality × Valence", "Late pay breaks reliability (Instrumentality↓)"],
          ["Adams Equity", "My Effort/Reward vs. Others", "Mina & Interpreter feel unseen drain"]
        ],
        footer: "Fix hygiene factors (pay, hours, fair rules) BEFORE expecting praise to motivate"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep07-b07",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 14 · Needs & Fairness",
        cash: "SDT + 4 Justices",
        minaHours: "14 / 10h",
        concept: "SDT & Colquitt's 4 Justices"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "pointup", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "surprised", face: "profWu", prop: null },
        { id: "mina", mark: "northC", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "interpreter", mark: "southR", pose: "sit_listen", expr: "serious", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Now add Self-Determination Theory—every person needs Autonomy, Competence, and Relatedness—plus Colquitt's Four Justices: Distributive (how much), Procedural (how decided), Interpersonal (respect), and Informational (honest updates). Warm politeness never hides broken procedure!",
      ttsText: "Now add Self-Determination Theory: people need Autonomy, Competence, and Relatedness. <short pause> Plus Colquitt's Four Justices: Distributive, Procedural, Interpersonal, and Informational. Warm smiles never hide broken procedure!",
      voiceStyle: "clear emphatic cadence, brisk rhythmic delivery across the three needs and four justices",
      cam: { type: "board", target: "profWu", other: null, side: -1, dist: 3.1 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      board: {
        title: "SELF-DETERMINATION THEORY & FOUR JUSTICES",
        badge: "NEEDS + FAIRNESS ARCHITECTURE",
        accent: "#6b46c1",
        layout: "split",
        left: {
          heading: "Self-Determination (SDT)",
          items: [
            "Autonomy: real voice & room to say no",
            "Competence: clear scope to succeed",
            "Relatedness: genuine mutual respect",
            "Threats push staff to controlled compliance"
          ]
        },
        right: {
          heading: "Colquitt's 4 Justices (2001)",
          items: [
            "Distributive: fair pay & hours share",
            "Procedural: transparent decision rules",
            "Interpersonal: polite daily treatment",
            "Informational: honest, timely facts"
          ]
        },
        footer: "High interpersonal warmth can mask low procedural fairness — until trust snaps!"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep07-b08",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 14 · Leadership Shift",
        cash: "Closeness vs. Authority",
        minaHours: "14 / 10h",
        concept: "Big Sister vs. Boss"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "talk", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "surprised", face: "profWu", prop: null },
        { id: "performer", mark: "seat3", pose: "sit_listen", expr: "serious", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Remember Soyeon's unforgettable line from our companion short case: 'You can't keep being their big sister. A big sister comforts people. A boss assigns work, talks money, and says no.'",
      ttsText: "Remember Soyeon's unforgettable line from our companion short case: <short pause> You can't keep being their big sister. A big sister comforts people. <short pause> A boss assigns work, talks money, and says no.",
      voiceStyle: "resonant memorable storytelling, deliberate brisk rhythm, crisp dramatic drop on says no",
      cam: { type: "medium", target: "profWu", other: null, side: -1, dist: 2.2 },
      sfx: "soft-impact",
      bgm: "reflection",
      board: {
        title: "FROM FOUNDER CLOSENESS TO WRITTEN AUTHORITY",
        badge: "SOYEON'S QUOTE · COMPANION CASE",
        accent: "#6b46c1",
        layout: "bullets",
        bullets: [
          "\"You can't keep being their big sister.\"",
          "\"A big sister comforts people.\"",
          "\"A boss assigns work, talks money, and says no.\"",
          "Real care = clear pay dates, fair hours & room to refuse!"
        ],
        footer: "From 'Who Pays for the Next Dance?' (separate synthetic companion case)"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep07-b09",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 14 · Situational Leadership",
        cash: "Match Style to Task",
        minaHours: "Offload Mina's Tasks!",
        concept: "4 Situational Styles"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "pointup", expr: "happy", face: "camera", prop: null },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "northC", pose: "sit_listen", expr: "neutral", face: "profWu", prop: null },
        { id: "bookkeeper", mark: "northL", pose: "sit_listen", expr: "happy", face: "profWu", prop: "ledger" }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "One leadership style never fits every task! Situational Leadership matches 4 styles—Directing, Coaching, Supporting, Delegating—to each person's task-specific competence and commitment.",
      ttsText: "One leadership style never fits every task! <short pause> Situational Leadership matches four styles, Directing, Coaching, Supporting, and Delegating, to each person's task readiness!",
      voiceStyle: "lively clear professor cadence, energetic emphasis across all four styles",
      cam: { type: "board", target: "profWu", other: null, side: 1, dist: 3.1 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "SITUATIONAL LEADERSHIP · FOUR STYLES",
        badge: "MATCH STYLE TO TASK READINESS",
        accent: "#2d8a68",
        layout: "matrix",
        headers: ["Style", "Competence", "Commitment", "Who Needs It Here?"],
        rows: [
          ["Directing", "Low", "High", "Day-1 temp matching invoices"],
          ["Coaching", "Growing", "Building", "Liaison's 1st tough Korean reply"],
          ["Supporting", "High", "Falling!", "Mina at 14h — listen & offload!"],
          ["Delegating", "High", "High", "Bookkeeper enforcing cash rules"]
        ],
        footer: "Hersey & Blanchard · Blanchard et al. (1985) — checklist, not rigid label"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep07-b10",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 14 · Checkpoint 1",
        cash: "NT$120K · 4-Front Crisis",
        minaHours: "14 / 10h Burnout",
        concept: "Situational Leadership Match"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_think", expr: "thinking", face: "camera", prop: "folder" },
        { id: "mina", mark: "northC", pose: "sit_worried", expr: "worried", face: "judy", prop: "clipboard" },
        { id: "liaison", mark: "southL", pose: "sit_listen", expr: "serious", face: "judy", prop: "phone" }
      ],
      speaker: "narrator",
      speakerLabel: "Decision Pause",
      line: "Mina has high skill but falling energy at 14 hours a week, while the Performer Liaison is sending her very first difficult pay message in Korean. Which leadership styles match each person?",
      ttsText: "Mina has high skill but crashing energy at fourteen hours, while the Liaison is sending her first tough pay message in Korean. <short pause> Which leadership styles match each person?",
      voiceStyle: "curious crisp quiz setup, rising pitch at the end",
      cam: { type: "wide", target: "judy", other: null, side: 1, dist: 3.2 },
      sfx: "question-rise",
      bgm: "reflection",
      duration: 7.8,
      checkpoint: {
        id: "ep07-cp1",
        kind: "choice",
        badge: "CHECKPOINT 1 · SITUATIONAL LEADERSHIP",
        title: "Match Style to Task Readiness (Mina & Liaison)",
        prompt: "Mina is highly competent but burning out at 14/10h; Performer Liaison is committed but still building skill on tough bad-news replies in Korean. What is the right pairing?",
        options: [
          {
            id: "a",
            label: "Give Mina warm praise ('you're my rock!') and tell the Liaison to handle the Korean reply completely alone (Delegating).",
            isBest: false,
            feedback: "Double mismatch! Praise is a motivator that cannot fix Mina's hygiene overload (14h), and delegating a first-time tough negotiation without coaching leaves the Liaison unsupported.",
            outcomeTag: "Style Mismatch"
          },
          {
            id: "b",
            label: "Use Supporting for Mina (listen first, offload invoice matching & payment terms to restore her 10h cap) and Coaching for the Liaison (explain the facts, draft the candid Korean reply together, let her deliver it).",
            isBest: true,
            feedback: "Spot on! High competence + falling commitment calls for Supporting (fixing workload hygiene + listening), while growing competence + high commitment thrives with Coaching!",
            outcomeTag: "Leadership Fit"
          },
          {
            id: "c",
            label: "Use Directing on both—write a strict step-by-step order telling Mina to stay till 10 p.m. and take over the Korean message yourself.",
            isBest: false,
            feedback: "Directing a veteran like Mina micromanages her while breaking her 6 p.m. family limit, and taking over the Korean message bypasses the Liaison's role!",
            outcomeTag: "Micromanage Trap"
          }
        ],
        takeaway: "Fix hygiene problems (pay, hours, fair rules) BEFORE offering praise—and match Directing, Coaching, Supporting, or Delegating to each person's task readiness."
      }
    },
    {
      id: "ep07-b11",
      scene: "judyOffice",
      mood: "day",
      hud: {
        week: "Week 14 · New Written Rule",
        cash: "Late-Payment Clause!",
        minaHours: "10 / 10h Restored",
        concept: "NT$500/wk + Right to Say No"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_point", expr: "proud", face: "liaison", prop: "folder" },
        { id: "liaison", mark: "guestL", pose: "sit_talk", expr: "happy", face: "judy", prop: "clipboard" },
        { id: "mina", mark: "guestR", pose: "sit_listen", expr: "happy", face: "judy", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "We're writing a permanent Late-Payment Clause today: freelancers get paid on time, period. If cash dips near NT$100,000, I arrange a loan within 2 days—and any delay needs written consent, a NT$500/week late fee, and zero penalty for saying no!",
      ttsText: "We're writing a permanent Late-Payment Clause today! <short pause> Freelancers get paid on time, period. Any delay requires written consent, five hundred NT dollars a week extra, and zero penalty for saying no!",
      voiceStyle: "strong resolute reform energy, crisp brisk cadence, warm uplifting peak",
      cam: { type: "medium", target: "judy", other: null, side: 1, dist: 2.2 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "WRITTEN LATE-PAYMENT CLAUSE",
        badge: "HYGIENE + PROCEDURAL JUSTICE",
        accent: "#2d8a68",
        layout: "bullets",
        bullets: [
          "1. Performer & Interpreter paid on payday even if client is late",
          "2. If bank < NT$100K: Judy arranges owner loan within 2 days",
          "3. Any delay needs written consent + NT$500/week late fee",
          "4. Explicit right to say NO — zero retaliation on future work"
        ],
        footer: "Liaison delivers candid Korean reply; Performer knows exact January timeline"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep07-b12",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 14 · Real-World Mirror",
        cash: "Written Rights > Charm",
        minaHours: "10 / 10h Restored",
        concept: "5 Korean Cheerleaders (2025–26)"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "talk", expr: "serious", face: "camera", prop: null },
        { id: "performer", mark: "seat3", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "liaison", mark: "seat4", pose: "sit_listen", expr: "serious", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Look at 5 real Korean cheerleaders in 2025–2026: Lee Da-hye grew her career in Taiwan, while Jung Ga-ye spoke up after verbal abuse in front of 9 silent staff. Written rules protect people when silence won't!",
      ttsText: "Look at five real Korean cheerleaders in twenty twenty-five and twenty twenty-six! <short pause> Lee Da-hye grew her career in Taiwan, while Jung Ga-ye spoke out after abuse in front of nine silent staff. Written rules protect people!",
      voiceStyle: "earnest compelling real-world tone, brisk pace with sober emphasis on nine silent staff",
      cam: { type: "board", target: "profWu", other: null, side: 1, dist: 2.9 },
      sfx: "soft-pop",
      bgm: "reflection",
      board: {
        title: "REAL-WORLD MIRROR · 5 KOREAN CHEERLEADERS",
        badge: "TAIWAN & KOREA · 2025–2026",
        accent: "#6b46c1",
        layout: "bullets",
        bullets: [
          "Lee Da-hye: NT$400K over 4 yrs in Korea → career leap in Taiwan",
          "Nam Min-jeong & An Ji-hyun: Clear agency roles & public respect",
          "Jung Ga-ye (Apr 2026): Verbal abuse before 9 silent staff → spoke up",
          "Lee So-young: Reported past pressure to perform injured — hygiene fails!"
        ],
        footer: "Psychological safety means raising a concern never costs anyone their career"
      },
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep07-b13",
      scene: "yzuClassroom",
      mood: "dusk",
      hud: {
        week: "Dec 7 Climax · Branching Sim",
        cash: "Tue Dec 8: Game 1 Arrives!",
        minaHours: "10 / 10h → Warning!",
        concept: "Part B: Judy Made a Promise"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "point", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "worried", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Tuesday Dec 8, Game 1's NT$60,000 finally lands in our bank (raising cash to NT$170K after paying the held NT$10K)! Now enter our Dec 7 crisis simulation: even AFTER writing fair rules, what happens when dinner pressure hits a tired founder?",
      ttsText: "Tuesday December eighth, Game One's sixty thousand finally lands in our bank! <short pause> Now enter our crisis simulation: even after writing fair rules, what happens when dinner pressure hits a tired founder?",
      voiceStyle: "cinematic thrilling shift, lowered dramatic build rising into sharp curiosity",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.2 },
      sfx: "clean-whoosh",
      bgm: "reflection",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep07-b14",
      scene: "restaurant",
      mood: "warmDinner",
      hud: {
        week: "Side Story · Wed Dec 9 Dinner",
        cash: "Game 1 Paid Yesterday (Dec 8)",
        minaHours: "10 / 10h",
        concept: "Client Pressure at Dinner"
      },
      cast: [
        { id: "judy", mark: "dinnerL", pose: "sit_listen", expr: "surprised", face: "gm", prop: null },
        { id: "gm", mark: "dinnerR", pose: "sit_talk", expr: "happy", face: "judy", prop: null }
      ],
      speaker: "gm",
      speakerLabel: "Home Team GM",
      line: "Judy, tonight's dinner is on us! Listen—we're hosting a Dec 20 year-end fan event with sponsor photos. If this goes well, next year's contract renewal will be easy to agree. Can we count you in?",
      ttsText: "Judy, tonight's dinner is on us! <short pause> We're hosting a December twentieth fan event with sponsor photos. If this goes well, next year's renewal will be easy! Can we count you in?",
      voiceStyle: "smooth charismatic executive warmth, subtle pressure lurking underneath, brisk confident smile",
      cam: { type: "two", target: "gm", other: "judy", side: 1, dist: 2.3 },
      sfx: "soft-pop",
      bgm: "reflection",
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep07-b15",
      scene: "judyOffice",
      mood: "night",
      hud: {
        week: "Side Story · Wed Dec 9 · 11:40 p.m.",
        cash: "Secret NT$3,000 Offer",
        minaHours: "Nobody Consulted!",
        concept: "Bypassing the Protocol"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_phone", expr: "worried", face: "camera", prop: "phone" }
      ],
      speaker: "judy",
      speakerLabel: "Judy (11:40 p.m. Private Korean DM)",
      line: "I already said yes to the GM... and the performer has to push her flight home! I'll message her privately in Korean right now: NT$3,000 extra, first choice next year—and please don't tell anyone yet.",
      ttsText: "I already said yes to the G-M... and the performer has to move her flight! <short pause> I'll message her privately in Korean: three thousand NT dollars extra, first choice next year... <short pause> and please don't tell anyone yet.",
      voiceStyle: "rushed midnight whisper-urgency, nervous quick tempo, fateful drop on don't tell anyone",
      cam: { type: "close", target: "judy", other: null, side: 1, dist: 1.85 },
      sfx: "digital-glitch",
      bgm: "reflection",
      board: {
        title: "WEDNESDAY DEC 9 · TWO IMPULSIVE MOVES",
        badge: "11:40 P.M. · PROTOCOL BYPASSED",
        accent: "#c83e3b",
        layout: "bullets",
        bullets: [
          "Dinner: Judy says YES on the spot to Dec 20 + sponsor photos",
          "Midnight DM: Skips Liaison, texts performer directly in Korean",
          "Secret deal: NT$3,000 extra + 'first choice next year'",
          "Secrecy trap: 'Please don't tell anyone yet' — zero record!"
        ],
        footer: "Under pressure, 'fastest' in the moment creates the biggest explosion"
      },
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep07-b16",
      scene: "judyOffice",
      mood: "night",
      hud: {
        week: "Side Story · Checkpoint 2",
        cash: "Your Choice vs. Judy's Choice",
        minaHours: "11:40 p.m. Pause",
        concept: "Judy Compare Decision"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_think", expr: "worried", face: "camera", prop: "phone" }
      ],
      speaker: "narrator",
      speakerLabel: "Pause Before Send!",
      line: "Freeze the frame at 11:40 p.m.! Before Judy hits Send on that secret Korean DM, what would YOU have done at the dinner table and at midnight?",
      ttsText: "Freeze the frame at eleven forty p.m.! <short pause> Before Judy hits Send on that secret Korean message, what would you have done?",
      voiceStyle: "sharp suspenseful freeze-frame, crisp intriguing rise",
      cam: { type: "medium", target: "judy", other: null, side: -1, dist: 2.1 },
      sfx: "question-rise",
      bgm: "tech-focus",
      duration: 6.2,
      checkpoint: {
        id: "ep07-cp2",
        kind: "judyCompare",
        badge: "CHECKPOINT 2 · YOUR CHOICE VS. JUDY'S CHOICE",
        title: "11:40 p.m. — How Do You Ask the Performer to Delay Her Flight?",
        prompt: "You already face pressure to deliver December 20, and the performer would have to delay her flight home. How would you handle asking her?",
        judyChoiceId: "c",
        judyWhy: "Because Judy shared Korean with the performer and feared losing next year's renewal, handling it privately felt 'fastest' at 11:40 p.m.—but skipping the Liaison, Bookkeeper, and written log triggered a five-person trust meltdown!",
        options: [
          {
            id: "a",
            label: "Pause dinner first ('I will check with my team by noon tomorrow'), then have the Performer Liaison ask formally in Korean, put flight costs in writing under a public rule, and log it with the Bookkeeper.",
            isBest: true,
            feedback: "Takes one extra step—and protects all five people! Keeping the Liaison in her role, putting extra pay under a transparent rule, and letting Mina check her hours prevents the entire five-person fallout.",
            outcomeTag: "System Discipline"
          },
          {
            id: "b",
            label: "Message her myself in Korean tonight, but copy the Liaison and Bookkeeper immediately and log the terms in writing.",
            isBest: false,
            feedback: "Much better than secrecy, since records stay open! Still, messaging first before consulting the Liaison weakens the formal channel you built in Week 8.",
            outcomeTag: "Partial Safeguard"
          },
          {
            id: "c",
            label: "Ask her privately myself in Korean, offer NT$3,000 extra plus 'first choice next year', and ask her not to tell anyone yet.",
            isBest: false,
            feedback: "You chose the exact same move Judy made under pressure! That's completely human—now watch who pays the real price for 'say yes now, handle it privately'!",
            outcomeTag: "Judy's Relapse"
          }
        ],
        takeaway: "At midnight, bypassing written roles looks 'fastest'—but 'say yes now, sort it out later' pushes hidden costs onto every single person who wasn't asked."
      }
    },
    {
      id: "ep07-b17",
      scene: "minaOffice",
      mood: "night",
      hud: {
        week: "Side Story · Fallout 1 of 5",
        cash: "Mina: 13 / 10 Hours",
        minaHours: "13 / 10h · '...OK'",
        concept: "Silence Is Not Consent"
      },
      cast: [
        { id: "mina", mark: "opsSeat", pose: "sit_type", expr: "sad", face: "camera", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina (13 / 10 Hours)",
      line: "Sunday's fan event pushes my week to 13 hours—and Sunday evening is my family-care shift. Nobody asked me first. I'll just type... '...OK'.",
      ttsText: "Sunday's fan event pushes my week to thirteen hours, right on my family-care evening! <short pause> Nobody asked me first. I'll just type... <short pause> okay.",
      voiceStyle: "quiet defeated resignation, soft slow drop on okay",
      cam: { type: "close", target: "mina", other: null, side: 1, dist: 1.85 },
      sfx: "soft-impact",
      bgm: "reflection",
      board: {
        title: "FIVE-PERSON CHAIN REACTION",
        badge: "WHO PAID FOR 'FASTEST'?",
        accent: "#c83e3b",
        layout: "bullets",
        bullets: [
          "1. Mina: Hits 13/10h on family Sunday — types '...OK'",
          "2. Bookkeeper: Refuses 'miscellaneous NT$3,000' — healthy refusal!",
          "3. Performer: Unapproved photo leaked + trapped in secrecy",
          "4. Interpreter: Scheduled unasked + sees secret NT$3K",
          "5. Liaison: 'What is my role here?' → total chat silence"
        ],
        footer: "One private promise fractured an entire company in 72 hours"
      },
      duration: 7.4,
      checkpoint: null
    },
    {
      id: "ep07-b18",
      scene: "accountingOffice",
      mood: "day",
      hud: {
        week: "Side Story · Fallout 2 of 5",
        cash: "NT$3,000: Explanation Pending",
        minaHours: "13 / 10h",
        concept: "Healthy Refusal"
      },
      cast: [
        { id: "bookkeeper", mark: "bookSeat", pose: "sit_point", expr: "serious", face: "camera", prop: "ledger" }
      ],
      speaker: "bookkeeper",
      speakerLabel: "Bookkeeper (Finance)",
      line: "Judy told me to pay NT$3,000 from the company account and book it as 'miscellaneous'. Without a real explanation, I cannot record it! I'm writing 'explanation pending' in ink.",
      ttsText: "Judy told me to pay three thousand NT dollars from the company account as miscellaneous! <short pause> Without a real explanation, I cannot record it! I'm writing explanation pending.",
      voiceStyle: "firm unshakable integrity, brisk crisp diction, sharp emphasis on cannot record it",
      cam: { type: "medium", target: "bookkeeper", other: null, side: -1, dist: 2.0 },
      sfx: "marker-scratch",
      bgm: "tech-focus",
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep07-b19",
      scene: "volleyballArena",
      mood: "arena",
      hud: {
        week: "Side Story · Fallout 3 of 5",
        cash: "Unapproved Photo Posted!",
        minaHours: "13 / 10h",
        concept: "Protection Red Line Broken"
      },
      cast: [
        { id: "manager", mark: "mediaDesk", pose: "sit_phone", expr: "happy", face: "camera", prop: "phone" },
        { id: "floorStaff", mark: "sidelineR", pose: "point", expr: "surprised", face: "mediaDesk", prop: null }
      ],
      speaker: "narrator",
      speakerLabel: "Prof. Sonic Wu (VO)",
      line: "Friday afternoon! Because Judy never sent a written photo schedule, the Home Team's social account announces Dec 20—using an unapproved Game 2 photo!",
      ttsText: "Friday afternoon! Because Judy never sent a written photo schedule, <short pause> the Home Team's social page announces December twentieth using an unapproved Game Two photo!",
      voiceStyle: "rapid breaking-news alarm, sharp brisk pace, rising shock on unapproved",
      cam: { type: "medium", target: "manager", other: null, side: 1, dist: 2.3 },
      sfx: "digital-glitch",
      bgm: "tech-focus",
      duration: 7.4,
      checkpoint: null
    },
    {
      id: "ep07-b20",
      scene: "loungeHotel",
      mood: "dusk",
      hud: {
        week: "Side Story · Fallout 4 of 5",
        cash: "Performer Refuses Shoot",
        minaHours: "13 / 10h",
        concept: "Secrecy Breeds Unease"
      },
      cast: [
        { id: "performer", mark: "sofaL", pose: "sit_phone", expr: "worried", face: "liaison", prop: "phone" },
        { id: "liaison", mark: "sofaR", pose: "sit_listen", expr: "surprised", face: "performer", prop: "clipboard" }
      ],
      speaker: "performer",
      speakerLabel: "Korean Performer",
      line: "My photo is already posted online without my approval! I'm grateful to Judy, but keeping her NT$3,000 secret makes me feel awful in front of everyone. I won't do the shoot without written terms!",
      ttsText: "My photo is already online without my approval! <short pause> Keeping Judy's secret makes me feel awful in front of everyone. I won't do the photo shoot without written terms!",
      voiceStyle: "anxious firm self-respect, brisk urgent cadence, clear decisive drop at end",
      cam: { type: "two", target: "performer", other: "liaison", side: 1, dist: 2.2 },
      sfx: "soft-impact",
      bgm: "reflection",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep07-b21",
      scene: "liaisonOffice",
      mood: "dusk",
      hud: {
        week: "Side Story · Fallout 5 of 5",
        cash: "Distributive + Procedural Unfairness",
        minaHours: "13 / 10h",
        concept: "Interpreter Outraged"
      },
      cast: [
        { id: "interpreter", mark: "guestSeat", pose: "sit_point", expr: "serious", face: "liaison", prop: "phone" },
        { id: "liaison", mark: "liaisonSeat", pose: "sit_worried", expr: "sad", face: "interpreter", prop: null }
      ],
      speaker: "interpreter",
      speakerLabel: "Interpreter (Freelancer)",
      line: "Last week I waited a full week for my NT$4,000! This week nobody even asked if I was free Sunday—I already took another job! And now someone gets NT$3,000 in secret?!",
      ttsText: "Last week I waited a full week for my pay! <short pause> This week nobody even asked if I was free Sunday. I already took another job, and now someone gets three thousand in secret?!",
      voiceStyle: "sharp burning outrage, brisk staccato emphasis, intense upward climb on in secret",
      cam: { type: "close", target: "interpreter", other: null, side: -1, dist: 1.85 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep07-b22",
      scene: "liaisonOffice",
      mood: "night",
      hud: {
        week: "Side Story · Sat Night Group Chat",
        cash: "Total Chat Silence",
        minaHours: "13 / 10h",
        concept: "'What Is My Role Here?'"
      },
      cast: [
        { id: "liaison", mark: "standWindow", pose: "phone", expr: "sad", face: "camera", prop: "phone" }
      ],
      speaker: "liaison",
      speakerLabel: "Performer Liaison (Group Chat)",
      line: "Judy, I am not angry. I just want to know: if contacting the performer does not need to go through me... what is my role here?",
      ttsText: "Judy, I am not angry. <short pause> I just want to know: if contacting the performer does not need to go through me... <short pause> what is my role here?",
      voiceStyle: "quiet devastating calm, slow crystal-clear pause before what is my role here",
      cam: { type: "close", target: "liaison", other: null, side: 1, dist: 1.9 },
      sfx: "soft-impact",
      bgm: "reflection",
      duration: 7.4,
      checkpoint: null
    },
    {
      id: "ep07-b23",
      scene: "judyOffice",
      mood: "morning",
      hud: {
        week: "Side Story · Mon Dec 14 · 9:00 a.m.",
        cash: "The Mirror Reckoning",
        minaHours: "5 People Hurt",
        concept: "Self-Awareness Before Repair"
      },
      cast: [
        { id: "judy", mark: "standMirror", pose: "think", expr: "sad", face: "camera", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy (At the Mirror)",
      line: "Nobody has written a word in the group chat since Saturday. Look in the mirror, Judy: under pressure, I bypassed everyone because I was afraid of hearing 'no' and losing renewal. Before I face anyone, I have to admit my mistake openly first.",
      ttsText: "Nobody has written a word since Saturday. <short pause> Look in the mirror, Judy: under pressure, I bypassed everyone because I was afraid of hearing no. <short pause> I have to admit my mistake openly first.",
      voiceStyle: "deep honest self-reckoning, measured reflective weight turning into quiet resolve",
      cam: { type: "medium", target: "judy", other: null, side: 1, dist: 2.1 },
      sfx: "clean-whoosh",
      bgm: "reflection",
      board: {
        title: "THE MIRROR RECKONING · MONDAY 9:00 A.M.",
        badge: "ROUND 0 · ADMIT FIRST",
        accent: "#6b46c1",
        layout: "bullets",
        bullets: [
          "Real fear: Losing renewal & hearing colleagues say 'no'",
          "Old habit: Holding both R & A + 'big sister' deciding for others",
          "First step: Admit bypassing everyone openly in the group chat",
          "Next step: Face each colleague 1-on-1 at the Face-Off Table"
        ],
        footer: "Admitting first opens ears; making excuses makes every later talk harder"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep07-b24",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Side Story · The Face-Off Table",
        cash: "Repairing Procedural Fairness",
        minaHours: "Offloading Mina's 13h",
        concept: "1-on-1 Repair Rounds"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_talk", expr: "serious", face: "liaison", prop: null },
        { id: "liaison", mark: "northL", pose: "sit_listen", expr: "serious", face: "judy", prop: "clipboard" },
        { id: "mina", mark: "northC", pose: "sit_listen", expr: "worried", face: "judy", prop: "clipboard" },
        { id: "bookkeeper", mark: "northR", pose: "sit_listen", expr: "serious", face: "judy", prop: "ledger" },
        { id: "performer", mark: "southL", pose: "sit_listen", expr: "worried", face: "judy", prop: null },
        { id: "interpreter", mark: "southR", pose: "sit_cross", expr: "serious", face: "judy", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy (Face-Off Table)",
      line: "I bypassed all 5 of you, and I'm taking responsibility in writing. Liaison, performer communication is back under your R. Bookkeeper, your refusal was right—I'm withdrawing the secret NT$3,000. Mina, let's cut your week back to 10 hours!",
      ttsText: "I bypassed all five of you, and I'm putting my apology in writing. <short pause> Liaison, performer contact is back under your R. Bookkeeper, your refusal was right, and I'm withdrawing the secret three thousand!",
      voiceStyle: "clear accountable courage, crisp steady pacing, sincere rising determination",
      cam: { type: "wide", target: "judy", other: null, side: 1, dist: 3.4 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep07-b25",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Side Story · Face-Off Round 2",
        cash: "Interpreter Confrontation",
        minaHours: "10 / 10h Cap",
        concept: "Distributive + Procedural Repair"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "serious", face: "interpreter", prop: null },
        { id: "interpreter", mark: "headR", pose: "sit_point", expr: "serious", face: "judy", prop: null }
      ],
      speaker: "interpreter",
      speakerLabel: "Interpreter (Across the Table)",
      line: "So what exactly was that secret NT$3,000 about, Judy? I waited a week for my pay, nobody asked me about Sunday—does whoever charms you best get paid more?",
      ttsText: "So what exactly was that secret three thousand about, Judy? <short pause> I waited a week for my pay, nobody asked me about Sunday... <short pause> does whoever charms you best get paid more?",
      voiceStyle: "piercing courtroom directness, brisk sharp cadence, intense sting on charms you best",
      cam: { type: "two", target: "interpreter", other: "judy", side: -1, dist: 2.5 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep07-b26",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Side Story · Checkpoint 3",
        cash: "Face-Off Table · Outcome Bias",
        minaHours: "Hidden Probabilities!",
        concept: "Interactive Face-Off"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_think", expr: "thinking", face: "interpreter", prop: null },
        { id: "interpreter", mark: "headR", pose: "sit_cross", expr: "serious", face: "judy", prop: null }
      ],
      speaker: "narrator",
      speakerLabel: "The Face-Off Table",
      line: "You're sitting across from the Interpreter right now. Pick Judy's exact words—then uncover the hidden acceptance probability, leadership style, and Outcome Bias lesson behind them!",
      ttsText: "You're sitting across from the Interpreter right now! <short pause> Pick Judy's reply, then uncover the hidden acceptance odds and the Outcome Bias lesson behind it!",
      voiceStyle: "high-stakes interactive game energy, brisk lively rise",
      cam: { type: "ots", target: "judy", other: "interpreter", side: 1, dist: 2.3 },
      sfx: "question-rise",
      bgm: "reflection",
      duration: 7.2,
      checkpoint: {
        id: "ep07-cp3",
        kind: "faceOff",
        badge: "CHECKPOINT 3 · THE FACE-OFF TABLE (OUTCOME BIAS)",
        title: "Facing the Interpreter: 'Nobody Asked Me!'",
        prompt: "The Interpreter waited a week for NT$4,000, was scheduled on Dec 20 without being asked, and saw the secret NT$3,000 offer. How should Judy answer first?",
        options: [
          {
            id: "a",
            label: "“You waited for your pay last week, and this week you were scheduled without being asked. That is unfair, and it is my fault. I am withdrawing the private offer—I want to hear your view first before we talk about Sunday.”",
            isBest: true,
            styleTag: "Supporting",
            probAccept: [55, 35, 10],
            outcomeTag: "55% Direct Accept · Best Process",
            feedback: "Strongest leadership move (Supporting)! It owns both distributive and procedural unfairness directly, withdraws secrecy, and restores her right to be heard and to refuse Sunday without retaliation.",
            outcomeBiasNote: "Even the best line only wins instant acceptance 55% of the time (plus 35% conditional) because real trust takes repair—don't judge a good process harshly if a colleague still needs conditions!"
          },
          {
            id: "b",
            label: "“Let me explain why we added this event for next year's renewal, and I would like to hear what Sunday schedule could work for you.”",
            isBest: false,
            styleTag: "Coaching",
            probAccept: [35, 45, 20],
            outcomeTag: "35% Accept · Skips Fault",
            feedback: "Polite and structured (Coaching), yet explaining business reasons BEFORE acknowledging unfairness makes her feel her hygiene grievance is being talked past.",
            outcomeBiasNote: "Coaching fits growing skill, not an already-skilled colleague whose trust was broken—35% direct acceptance shows why owning the mistake must come first."
          },
          {
            id: "c",
            label: "“You must be there on Sunday—this event is part of the job and the Home Team already announced it.”",
            isBest: false,
            styleTag: "Directing",
            probAccept: [15, 25, 60],
            outcomeTag: "15% Accept · 60% Reject!",
            feedback: "Harsh Directing commands a freelancer who already booked another job—destroying autonomy, procedural justice, and any willingness to work with Judy again!",
            outcomeBiasNote: "Outcome Bias alert (Baron & Hershey, 1988): even this harsh line has a 15% chance someone swallows their anger and complies once—getting lucky does NOT make bullying good leadership!"
          },
          {
            id: "d",
            label: "“That NT$3,000 was just a small personal thank-you—we're like family, please don't take it to heart!”",
            isBest: false,
            styleTag: "Warm Avoidance",
            probAccept: [5, 20, 75],
            outcomeTag: "5% Accept · 75% Reject!",
            feedback: "Judy's old 'big sister' Warm Avoidance habit at its worst! Calling company cash a 'family token' denies reality and tells everyone fairness depends on favoritism.",
            outcomeBiasNote: "Outcome Bias alert: a 5% lucky pass never makes warm avoidance sound management. Judge decisions by process fairness and odds—never by a single lucky outcome!"
          }
        ],
        takeaway: "Beware Outcome Bias (Baron & Hershey, 1988): a bad line that gets lucky at 5% or 15% is still bad leadership, and a fair line that earns a tough condition is still real repair."
      }
    },
    {
      id: "ep07-b27",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 14 · Crisis Leadership Mirrors",
        cash: "Transparency Under Fire",
        minaHours: "Trust Earned in Rules",
        concept: "Fukushima Daini & Market Basket"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "point", expr: "happy", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "proud", face: "profWu", prop: null },
        { id: "liaison", mark: "seat4", pose: "sit_listen", expr: "happy", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Real crises confirm this! At Fukushima Daini in 2011, Superintendent Masuda admitted errors openly on a shared whiteboard—and 200 exhausted workers laid 9 km of cable in 30 hours. At Market Basket in 2014, workers rallied to bring back a boss who kept faith with them!",
      ttsText: "At Fukushima Daini in twenty eleven, Superintendent Masuda admitted errors on a whiteboard, and two hundred crew laid nine kilometers of cable in thirty hours! <short pause> And Market Basket staff rallied for a boss who kept faith!",
      voiceStyle: "inspiring brisk storytelling crescendo, vivid expressive inflection, triumphant warmth",
      cam: { type: "board", target: "profWu", other: null, side: 1, dist: 3.1 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "CRISIS LEADERSHIP REAL-WORLD MIRRORS",
        badge: "FUKUSHIMA DAINI · MARKET BASKET",
        accent: "#2d8a68",
        layout: "split",
        left: {
          heading: "Fukushima Daini (2011)",
          items: [
            "Supt. Masuda used transparent whiteboard",
            "Admitted wrong guesses immediately",
            "Used say-back checks in the dark",
            "200 crew laid 9 km cable in 30h!"
          ]
        },
        right: {
          heading: "Market Basket (2014)",
          items: [
            "68 of 71 managers + drivers stood up",
            "Defended CEO Arthur T. Demoulas",
            "Built on decades of fair pay & respect",
            "Trust is earned BEFORE the crisis!"
          ]
        },
        footer: "Crisis Sensemaking (Weick, 1993): Admit → Repair → Write the Public Rule"
      },
      duration: 9.4,
      checkpoint: null
    },
    {
      id: "ep07-b28",
      scene: "yzuClassroom",
      mood: "dusk",
      hud: {
        week: "Next · Episode 8 Series Finale",
        cash: "Risk · Dashboard · Blueprint",
        minaHours: "Can It Run Without Judy?",
        concept: "The Inheritance Test"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "talk", expr: "proud", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "happy", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Now we know: good intentions relapse under pressure unless systems catch us first! Up next—our Grand Finale, Episode 8: Risk Registers, Management Dashboards, the Strategic Crossroads, and the Inheritance Test!",
      ttsText: "Good intentions relapse under pressure unless systems catch us first! <short pause> Up next in our Grand Finale, Episode Eight: Risk Registers, Dashboards, the Strategic Crossroads, and the Inheritance Test!",
      voiceStyle: "grand finale excitement, rising energetic momentum, lively professor sparkle",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "clean-whoosh",
      bgm: "warm-classroom",
      duration: 8.6,
      checkpoint: null
    }
  ]
};
