export default {
  id: "ep05",
  number: 5,
  title: "Behind the Curtain & Three Crowd Tribes",
  zhTitle: "第 5 集｜幕後藍圖與看台三族群",
  weeks: "Weeks 11–12",
  polc: ["C", "P", "O"],
  pdca: "Do → Check",
  businessFunc: "Operations · Marketing",
  durationEstSec: 176,
  summary: "A third team pushes Mina past her 10-hour cap before Game 2, then a post-game photo delay exposes hidden backstage fail points—just as three clashing crowd tribes and an unsigned 45-day offer test real Willingness to Pay.",
  learningGoals: [
    "Apply Theory of Constraints and the Three Levers when a person is the bottleneck (overtime is not capacity)",
    "Map frontstage promises to backstage handoffs and fail points with a 6-stage Service Blueprint",
    "Protect all Four Levels of Quality with mistake-proofing (Poka-Yoke) without averaging away Protection",
    "Separate Eight Exchange Roles, segment real audience needs, and rank deals across Four Levels of Willingness to Pay"
  ],
  realWorldMirror: {
    title: "IKEA Car Park, HSBC Hong Kong & Inditex",
    body: "A twenty-minute car-park jam ruins an IKEA store visit before the doors even open; HSBC Hong Kong found low Journey NPS came from tangled account setup, not rude staff; and Zara shows attention is never revenue until value fits the buyer."
  },
  chapters: [
    { id: "ch1", title: "1. Mina at 11 Hours & Three Levers", beatIndex: 0 },
    { id: "ch2", title: "2. Thursday's Photo Storm & Blueprint", beatIndex: 4 },
    { id: "ch3", title: "3. Quality, Poka-Yoke & Mirrors", beatIndex: 8 },
    { id: "ch4", title: "4. NPS 7 & Three Crowd Tribes", beatIndex: 11 },
    { id: "ch5", title: "5. Eight Roles & 45-Day Terms", beatIndex: 16 }
  ],
  beats: [
    {
      id: "ep05-b01",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Week 11 · Test W7–W8",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "Operations as a Chain of Promises"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "talk", expr: "happy", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "seat2", pose: "sit_listen", expr: "neutral", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Inside our 12-week trial of Option A expansion—what we call the test—Game 2 is nearly here. Two hidden operations traps are about to strike: a human bottleneck and a backstage handoff failure!",
      ttsText: "Inside our twelve-week trial of Option A expansion, what this course calls the test, <short pause> Game Two is nearly here. Two operations traps are about to strike: a human bottleneck and a backstage fail point!",
      voiceStyle: "energetic brisk storytelling, bright rising pitch, lively American English professor",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "clean-whoosh",
      bgm: "warm-classroom",
      board: {
        title: "EPISODE 5 · OPERATIONS & MARKETING",
        badge: "WEEKS 11–12 · POLC: C · P · O",
        accent: "#2f5d8a",
        layout: "split",
        left: {
          heading: "Week 11 · Operations",
          items: [
            "Bottleneck & 3 Levers (TW7)",
            "6-Stage Service Blueprint",
            "4 Quality Levels & Poka-Yoke",
            "Service Recovery & Mirrors"
          ]
        },
        right: {
          heading: "Week 12 · Marketing",
          items: [
            "NPS 7 & B2B Reality Check",
            "3 Arena Crowd Segments",
            "8 Exchange Roles & Co-Creation",
            "4 Levels of Willingness to Pay"
          ]
        },
        footer: "Practice Scenario · 12-Week Option A Trial (Test Weeks 7–8)"
      },
      duration: 7.8,
      checkpoint: null
    },
    {
      id: "ep05-b02",
      scene: "minaOffice",
      mood: "dusk",
      hud: {
        week: "Week 11 · Test W7 Capacity Wall",
        cash: "NT$130K Bank",
        minaHours: "11 / 10h OVER!",
        concept: "Bottleneck Alert (Pre-Game 2)"
      },
      cast: [
        { id: "mina", mark: "opsSeat", pose: "sit_worried", expr: "worried", face: "judy", prop: "clipboard" },
        { id: "judy", mark: "standDesk", pose: "point", expr: "surprised", face: "mina", prop: "phone" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Good news, Mina—a third pro team wants an appearance on Saturday of Test Week 8, the day right before our Sunday Game 2! That's NT$60,000 in extra income!",
      ttsText: "Good news, Mina! <short pause> A third pro team wants a show on Saturday of Test Week Eight, the day right before our Sunday Game Two! That's sixty thousand NT dollars in extra income!",
      voiceStyle: "excited optimistic rush, bright upward inflection, brisk pace",
      cam: { type: "two", target: "judy", other: "mina", side: 1, dist: 2.3 },
      sfx: "soft-pop",
      bgm: "tech-focus",
      board: {
        title: "MINA'S TEST WEEK 7 CAPACITY CHECK",
        badge: "BOTTLENECK · 11 / 10 HOURS",
        accent: "#c83e3b",
        layout: "metrics",
        metrics: [
          { label: "Reserved Cap", value: "10.0 h", sub: "Hard limit for test line", tone: "info" },
          { label: "Game 2 Prep", value: "7.0 h", sub: "Schedule, permit & checks", tone: "ok" },
          { label: "+ 3rd Team", value: "11.0 h", sub: "Breaches cap + 12h rest!", tone: "danger" },
          { label: "Overtime?", value: "NOT Cap!", sub: "Hides failure, burns Mina", tone: "warn" }
        ],
        footer: "Overtime is an emergency buffer — never permanent capacity"
      },
      duration: 7.4,
      checkpoint: null
    },
    {
      id: "ep05-b03",
      scene: "minaOffice",
      mood: "dusk",
      hud: {
        week: "Week 11 · Test W7 Capacity Wall",
        cash: "NT$130K Bank",
        minaHours: "11 / 10h OVER!",
        concept: "Overtime Is Not Capacity"
      },
      cast: [
        { id: "mina", mark: "opsSeat", pose: "sit_talk", expr: "serious", face: "judy", prop: "clipboard" },
        { id: "judy", mark: "standDesk", pose: "listen", expr: "worried", face: "mina", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina (Operations)",
      line: "Look at my board, Judy. Adding a third team pushes me to 11 of 10 hours in Test Week 7—and back-to-back Saturday-Sunday games threaten the performer's 12-hour rest rule!",
      ttsText: "Look at my board, Judy. Adding a third team pushes me to eleven out of ten hours, <short pause> and back-to-back games break the performer's twelve-hour rest rule!",
      voiceStyle: "firm grounded urgency, clear steady tone, sharp emphasis on eleven out of ten",
      cam: { type: "ots", target: "mina", other: "judy", side: -1, dist: 2.0 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      duration: 7.6,
      checkpoint: null
    },
    {
      id: "ep05-b04",
      scene: "minaOffice",
      mood: "dusk",
      hud: {
        week: "Week 11 · Theory of Constraints",
        cash: "NT$130K Bank",
        minaHours: "10 / 10h Protected",
        concept: "3 Levers for a Human Bottleneck"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "happy", face: "camera", prop: null },
        { id: "mina", mark: "opsSeat", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "judy", mark: "visitorSeat", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Theory of Constraints! When a person is your bottleneck, pull Three Levers in order: reassign routine tasks, template what remains, and adjust incoming demand—so Judy offers the third team a date AFTER Game 2. Overtime is never capacity!",
      ttsText: "Theory of Constraints! When a person is your bottleneck, pull Three Levers in order: <short pause> reassign tasks, template the rest, and shift demand past Game Two. Never call overtime capacity!",
      voiceStyle: "punchy brisk lecture peak, sharp rhythmic emphasis on all three levers",
      cam: { type: "board", target: "profWu", other: null, side: 1, dist: 2.8 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "THREE LEVERS WHEN A PERSON IS THE BOTTLENECK",
        badge: "THEORY OF CONSTRAINTS",
        accent: "#2d8a68",
        layout: "timeline",
        bullets: [
          "Lever 1 · Reassign: Bookkeeper logs dates; Liaison sends Korean briefs",
          "Lever 2 · Speed Up: One-page contact card & photo checklist template",
          "Lever 3 · Shape Demand: Offer Third Team a date AFTER Game 2",
          "Rule: Overtime ≠ Capacity — protect Mina's 10h cap & 6 p.m. limit"
        ],
        footer: "Goldratt & Cox (1984): Identify → Exploit → Subordinate → Elevate"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep05-b05",
      scene: "judyOffice",
      mood: "day",
      hud: {
        week: "Week 11 · Post-Game 2 Thu",
        cash: "NT$130K Bank",
        minaHours: "8 / 10h Test",
        concept: "Backstage Handoff Failure"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_phone", expr: "worried", face: "camera", prop: "phone" },
        { id: "kao", mark: "guestL", pose: "sit_point", expr: "serious", face: "judy", prop: "folder" },
        { id: "mina", mark: "guestR", pose: "sit_worried", expr: "worried", face: "kao", prop: "clipboard" }
      ],
      speaker: "kao",
      speakerLabel: "Ms. Kao (Home Team)",
      line: "Fast-forward to Thursday after Sunday's Game 2! Judy, your photos arrived Wednesday afternoon instead of Monday—my sponsor chased me 3 times before I had a single picture to send!",
      ttsText: "Fast-forward to Thursday after Sunday's Game Two! <short pause> Judy, your photos arrived Wednesday afternoon instead of Monday. My sponsor chased me three times before I had a single picture!",
      voiceStyle: "sharp urgent frustration, crisp fast tempo, rising stress on Wednesday afternoon",
      cam: { type: "two", target: "kao", other: "judy", side: 1, dist: 2.2 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      board: {
        title: "MS. KAO'S THURSDAY COMPLAINT",
        badge: "POST-GAME 2 · FAIL POINTS",
        accent: "#c83e3b",
        layout: "bullets",
        bullets: [
          "Photos promised Monday → arrived Wednesday afternoon",
          "Sponsor chased Ms. Kao 3 times with zero update",
          "Set-break show moved 10 minutes earlier mid-game",
          "Arena floor staff did not know whom to call on court"
        ],
        footer: "Frontstage cheer succeeded — backstage handoffs failed"
      },
      duration: 7.6,
      checkpoint: null
    },
    {
      id: "ep05-b06",
      scene: "judyOffice",
      mood: "day",
      hud: {
        week: "Week 11 · Post-Game 2 Thu",
        cash: "NT$130K Bank",
        minaHours: "8 / 10h Test",
        concept: "Line of Visibility"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_listen", expr: "serious", face: "kao", prop: null },
        { id: "kao", mark: "guestL", pose: "sit_talk", expr: "serious", face: "judy", prop: "folder" },
        { id: "mina", mark: "guestR", pose: "sit_worried", expr: "sad", face: "judy", prop: "clipboard" }
      ],
      speaker: "kao",
      speakerLabel: "Ms. Kao (Home Team)",
      line: "And during the match, our arena crew moved the set-break performance 10 minutes earlier—but floor staff had no idea which number to call!",
      ttsText: "And during the match, our arena crew moved the set-break performance ten minutes earlier! <short pause> Floor staff had no idea which number to call!",
      voiceStyle: "brisk exasperated report, sharp emphasis on ten minutes earlier, lively inflection",
      cam: { type: "close", target: "kao", other: null, side: -1, dist: 1.8 },
      sfx: null,
      bgm: "tech-focus",
      duration: 6.8,
      checkpoint: null
    },
    {
      id: "ep05-b07",
      scene: "judyOffice",
      mood: "day",
      hud: {
        week: "Week 11 · Post-Game 2 Thu",
        cash: "NT$130K Bank",
        minaHours: "8 / 10h Test",
        concept: "Root Cause vs. Blame"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_think", expr: "thinking", face: "mina", prop: null },
        { id: "kao", mark: "guestL", pose: "sit_listen", expr: "neutral", face: "mina", prop: "folder" },
        { id: "mina", mark: "guestR", pose: "sit_talk", expr: "worried", face: "judy", prop: "clipboard" }
      ],
      speaker: "mina",
      speakerLabel: "Mina (Operations)",
      line: "I received the photographer's batch Monday at 2:00 p.m., then got pulled into a sponsor video edit—so I didn't send them to our liaison until Tuesday morning.",
      ttsText: "I got the photographer's batch Monday at two p.m., then got pulled into a video edit. <short pause> So I didn't send them to our liaison until Tuesday morning.",
      voiceStyle: "candid apologetic honesty, slightly quickened pace, downward regretful cadence",
      cam: { type: "medium", target: "mina", other: null, side: 1, dist: 2.0 },
      sfx: "soft-pop",
      bgm: "tech-focus",
      duration: 7.4,
      checkpoint: null
    },
    {
      id: "ep05-b08",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 11 · Operations Clinic",
        cash: "NT$130K Bank",
        minaHours: "8 / 10h Test",
        concept: "6-Stage Service Blueprint"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "northL", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "northC", pose: "sit_listen", expr: "thinking", face: "profWu", prop: "clipboard" },
        { id: "liaison", mark: "northR", pose: "sit_listen", expr: "neutral", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "That's why operations is a chain of promises! A 6-stage Service Blueprint splits every appearance into Frontstage, Backstage, and Support—exposing exact handoff fail points.",
      ttsText: "That's why operations is a chain of promises! <short pause> A six-stage Service Blueprint splits every show into Frontstage, Backstage, and Support, <short pause> exposing exact fail points.",
      voiceStyle: "energetic teaching breakthrough, crisp rhythmic pacing, rising emphasis on fail points",
      cam: { type: "board", target: "profWu", other: null, side: 1, dist: 3.1 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "6-STAGE GAME-DAY SERVICE BLUEPRINT",
        badge: "OPERATIONS · LINE OF VISIBILITY",
        accent: "#2f5d8a",
        layout: "table",
        headers: ["Stage", "Frontstage (Seen)", "Backstage (Hidden)", "Fail Point"],
        rows: [
          ["1–2. Book & Prep", "Confirm date & plan", "Work permit & rest check", "Late brief"],
          ["3–4. Arrive & Warm", "Greet team & cue", "Floor-staff contact card", "10-min shift!"],
          ["5. Performance", "Cheer & fan clips", "12h rest & safety watch", "Consent leak"],
          ["6. Follow-Up", "Send approved photos", "Mina → Liaison → Performer", "Mon→Tue gap!"]
        ],
        footer: "Shostack (1984) · Bitner et al. (2008) — Make backstage handoffs visible"
      },
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep05-b09",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 11 · Quality & Recovery",
        cash: "NT$130K Bank",
        minaHours: "8 / 10h Test",
        concept: "4 Quality Levels & Poka-Yoke"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "pointup", expr: "happy", face: "camera", prop: null },
        { id: "judy", mark: "northL", pose: "sit_talk", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "northC", pose: "sit_listen", expr: "neutral", face: "profWu", prop: "clipboard" },
        { id: "liaison", mark: "northR", pose: "sit_listen", expr: "serious", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Track Four Quality Levels: Outcome, Process, Protection, and Learning—never average Protection with applause! Then lock in mistake-proofing, or Poka-Yoke, like a floor contact card so handoffs cannot slip again!",
      ttsText: "Track Four Quality Levels: Outcome, Process, Protection, and Learning. Never average Protection with applause! <short pause> Then add mistake-proofing, or Poka-Yoke, like a contact card so handoffs cannot slip!",
      voiceStyle: "firm lively clarity, crisp pauses between levels, punchy pitch drop on Poka-Yoke",
      cam: { type: "medium", target: "profWu", other: null, side: -1, dist: 2.3 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "FOUR LEVELS OF QUALITY + POKA-YOKE",
        badge: "NEVER AVERAGE PROTECTION",
        accent: "#2d8a68",
        layout: "metrics",
        metrics: [
          { label: "1. Outcome", value: "Great Show", sub: "Crowd & sponsor pleased", tone: "ok" },
          { label: "2. Process", value: "On Time", sub: "48h photo clock + contact card", tone: "warn" },
          { label: "3. Protection", value: "ZERO Breach", sub: "Written consent + 12h rest", tone: "danger" },
          { label: "4. Learning", value: "Fix Rule", sub: "Service recovery → Poka-Yoke", tone: "info" }
        ],
        footer: "Poka-Yoke (Shingo): mistake-proof the handoff so it cannot slip again"
      },
      duration: 8.4,
      checkpoint: null
    },
    {
      id: "ep05-b10",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 11 · Real-World Mirror",
        cash: "NT$130K Bank",
        minaHours: "8 / 10h Test",
        concept: "IKEA Car Park & HSBC Journey NPS"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "talk", expr: "happy", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "surprised", face: "profWu", prop: null },
        { id: "mina", mark: "seat2", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Look at IKEA's car park: a 20-minute hunt for parking ruins the store visit before shoppers walk in! HSBC Hong Kong found the same—process friction, not staff attitude, sank Journey NPS scores.",
      ttsText: "Look at IKEA's car park! A twenty-minute hunt for parking ruins the visit before you walk in. <short pause> HSBC Hong Kong found the same: tangled steps, not rude staff, sank scores.",
      voiceStyle: "animated storyteller energy, vivid quick contrasts, enthusiastic rising pitch",
      cam: { type: "wide", target: "profWu", other: null, side: 1, dist: 3.2 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      board: {
        title: "REAL-WORLD MIRROR · JOURNEY FRICTION",
        badge: "IKEA & HSBC HONG KONG",
        accent: "#d97706",
        layout: "split",
        left: {
          heading: "IKEA Car Park Lesson",
          items: [
            "Marketing draws huge crowds",
            "20-min parking hunt ruins mood",
            "Failure hits BEFORE frontstage",
            "Customer feels one whole journey"
          ]
        },
        right: {
          heading: "HSBC Hong Kong (Shi, 2024)",
          items: [
            "Tracked Journey NPS by step",
            "Staff were polite and helpful",
            "Convoluted onboarding caused drops",
            "Fix the handoff, not just smiles"
          ]
        },
        footer: "Four A's Journey (Kotler): Aware → Ask → Act → Advocate"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep05-b11",
      scene: "judyOffice",
      mood: "day",
      hud: {
        week: "Week 11 · Decision Checkpoint",
        cash: "NT$130K Bank",
        minaHours: "10 / 10h Cap",
        concept: "Capacity & Service Recovery"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_think", expr: "thinking", face: "camera", prop: "folder" },
        { id: "mina", mark: "guestR", pose: "sit_listen", expr: "worried", face: "judy", prop: "clipboard" }
      ],
      speaker: "narrator",
      speakerLabel: "Decision Pause",
      line: "Review both Week 11 operations challenges: the Third Team's Test Week 8 Saturday request (pushing Mina to 11/10h) AND Ms. Kao's post-Game-2 photo complaint. Which playbook fits Operations best?",
      ttsText: "Review both Week Eleven operations challenges: the Third Team pushing Mina to eleven hours, <short pause> and Ms. Kao's post-game photo complaint. Which playbook fits Operations best?",
      voiceStyle: "intriguing suspenseful pause, rising question intonation, crisp tempo",
      cam: { type: "medium", target: "judy", other: null, side: 1, dist: 2.2 },
      sfx: "question-rise",
      bgm: "reflection",
      duration: 6.8,
      checkpoint: {
        id: "ep05-cp1",
        kind: "choice",
        badge: "CHECKPOINT 1 · WEEK 11 OPERATIONS",
        title: "The 11-Hour Bottleneck & The Post-Game Photo Storm",
        prompt: "Across Week 11's two operations tests—handling the Third Team's Saturday request (11/10h) AND answering Ms. Kao's post-Game-2 photo complaint—which combined playbook fits Operations best?",
        options: [
          {
            id: "a",
            label: "Ask Mina to work 2 hours of overtime Saturday so we don't miss NT$60,000, and promise Ms. Kao same-day photos next game.",
            isBest: false,
            feedback: "Double trap! Treating Mina's overtime as capacity breaks both her 10-hour cap and the 12-hour rest rule, and promising same-day photos ignores written photo consent (a Protection red line).",
            outcomeTag: "Over-Promise Trap"
          },
          {
            id: "b",
            label: "Pull Lever 3 to offer the Third Team a date after Game 2, then give Ms. Kao a written 24-hour approval timeline plus one floor-staff contact card (Poka-Yoke).",
            isBest: true,
            feedback: "Spot on! You protected Mina's cap and the 12-hour rest rule by shaping demand, and solved Ms. Kao's complaint with honest service recovery plus mistake-proofing (Poka-Yoke) at the backstage fail point.",
            outcomeTag: "Operations Fit"
          },
          {
            id: "c",
            label: "Send Ms. Kao a one-question NPS survey right away so you have a score to show the sponsor before fixing the workflow.",
            isBest: false,
            feedback: "Sending an NPS survey to one upset B2B client right after a handoff failure feels tone-deaf—and NPS is statistically noisy with only 2–3 teams. Fix the root process first!",
            outcomeTag: "Wrong Metric"
          }
        ],
        takeaway: "Overtime is never capacity, and Protection quality is never traded for speed. Fix backstage fail points with Poka-Yoke and match demand to real capacity."
      }
    },
    {
      id: "ep05-b12",
      scene: "volleyballArena",
      mood: "arena",
      hud: {
        week: "Week 12 · Test W8 Arena",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "NPS 7 & 'We'll See'"
      },
      cast: [
        { id: "manager", mark: "sidelineL", pose: "cross", expr: "neutral", face: "judy", prop: "clipboard" },
        { id: "judy", mark: "courtL", pose: "talk", expr: "thinking", face: "manager", prop: null },
        { id: "floorStaff", mark: "sidelineR", pose: "idle", expr: "neutral", face: "courtL", prop: null }
      ],
      speaker: "manager",
      speakerLabel: "Event Manager (Home Team)",
      line: "If you want a score from 1 to 10? I'd give you a 7. The fans cheered—but about booking next season? Let's just say... we'll see.",
      ttsText: "If you want a score from one to ten? <short pause> I'd give you a seven. The fans cheered, sure... <short pause> but next season? Let's just say, we'll see.",
      voiceStyle: "cool guarded business tone, measured pause before we'll see, wry slight downward drop",
      cam: { type: "two", target: "manager", other: "judy", side: 1, dist: 2.5 },
      sfx: "clean-whoosh",
      bgm: "tech-focus",
      board: {
        title: "ARENA SCOREBOARD · POST-GAME REALITY",
        badge: "WEEK 12 · MARKETING",
        accent: "#d97706",
        layout: "metrics",
        metrics: [
          { label: "Home Team Score", value: "7 / 10", sub: "NPS = Passive ('We'll see')", tone: "warn" },
          { label: "Sample Size", value: "1 Team", sub: "NPS useless on 2–3 B2B clients", tone: "danger" },
          { label: "Better Check", value: "CSAT + Why", sub: "Ask specific friction & rebook terms", tone: "ok" },
          { label: "Core Question", value: "Who Pays?", sub: "Crowd applause ≠ automatic renewal", tone: "info" }
        ],
        footer: "Keiningham et al. (2007): A single number hides WHY a client hesitates"
      },
      duration: 7.4,
      checkpoint: null
    },
    {
      id: "ep05-b13",
      scene: "volleyballArena",
      mood: "arena",
      hud: {
        week: "Week 12 · Arena Stands",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "Three Crowd Tribes"
      },
      cast: [
        { id: "fanBlue", mark: "standBlue", pose: "sit_cross", expr: "serious", face: "courtCenter", prop: null },
        { id: "fanPink", mark: "standPink", pose: "sit_phone", expr: "happy", face: "courtCenter", prop: "phone" },
        { id: "fanGrey", mark: "standGrey", pose: "sit_listen", expr: "neutral", face: "courtCenter", prop: "hotdog" },
        { id: "performer", mark: "courtCenter", pose: "cheer", expr: "happy", face: "standPink", prop: "pompom" }
      ],
      speaker: "narrator",
      speakerLabel: "Prof. Sonic Wu (VO)",
      line: "Why did the Event Manager say 'we'll see'? Look up into the bleachers! 3 completely different crowd tribes are watching the exact same arena floor.",
      ttsText: "Why did the Event Manager say 'we'll see'? <short pause> Look up into the bleachers! Three totally different crowd tribes are watching the very same court.",
      voiceStyle: "lively cinematic discovery, brisk pace, bright upward lift on bleachers",
      cam: { type: "establishing", target: null, other: null, side: 1, dist: 4.5 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      duration: 7.0,
      checkpoint: null
    },
    {
      id: "ep05-b14",
      scene: "volleyballArena",
      mood: "arena",
      hud: {
        week: "Week 12 · Segmentation",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "Blue · Pink · Grey Segments"
      },
      cast: [
        { id: "fanBlue", mark: "standBlue", pose: "sit_point", expr: "serious", face: "camera", prop: null },
        { id: "fanPink", mark: "standPink", pose: "sit_phone", expr: "happy", face: "camera", prop: "phone" },
        { id: "fanGrey", mark: "standGrey", pose: "sit_talk", expr: "neutral", face: "camera", prop: "hotdog" }
      ],
      speaker: "fanBlue",
      speakerLabel: "Volleyball Fan (Blue Section)",
      line: "I paid for pro volleyball! Stop blasting loud music and spotlighting the sideline while the rally is still live!",
      ttsText: "Hey, I paid for pro volleyball! <short pause> Stop blasting loud music and spotlighting the sideline while the rally is still live!",
      voiceStyle: "annoyed passionate sports fan, punchy fast delivery, sharp vocal rise",
      cam: { type: "close", target: "fanBlue", other: null, side: 1, dist: 1.9 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      board: {
        title: "THREE ARENA FAN SEGMENTS",
        badge: "MECHANISM-BASED SEGMENTATION",
        accent: "#2f5d8a",
        layout: "table",
        headers: ["Tribe", "Why They Came", "What Wins Them", "Friction Risk"],
        rows: [
          ["Blue (Game)", "Live volleyball rallies", "Clean sightlines; set-break only", "Mid-play music/lights"],
          ["Pink (Cheer)", "Korean performer & clips", "Clear photo moments & charm", "No meet/photo plan"],
          ["Grey (Casual)", "Family outing & snacks", "Warm family-friendly vibe", "Overly edgy staging"]
        ],
        footer: "Good segmentation changes operations — not just labels on a slide"
      },
      duration: 6.2,
      checkpoint: null
    },
    {
      id: "ep05-b15",
      scene: "volleyballArena",
      mood: "arena",
      hud: {
        week: "Week 12 · Segmentation",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "Pink & Grey Crowd Voices"
      },
      cast: [
        { id: "fanBlue", mark: "standBlue", pose: "sit_cross", expr: "serious", face: "courtCenter", prop: null },
        { id: "fanPink", mark: "standPink", pose: "sit_talk", expr: "happy", face: "camera", prop: "phone" },
        { id: "fanGrey", mark: "standGrey", pose: "sit_listen", expr: "happy", face: "fanPink", prop: "hotdog" }
      ],
      speaker: "fanPink",
      speakerLabel: "Cheer Fan (Pink Section)",
      line: "Are you kidding? I drove across town just to film the Korean cheerleader! Give us a bright set-break wave—and keep it fun for the families sitting right next to us!",
      ttsText: "Are you kidding? I drove across town just to film the Korean cheerleader! <short pause> Give us a bright set-break wave, and keep it fun for the families next to us!",
      voiceStyle: "bright upbeat fan enthusiasm, lively expressive pitch jump, brisk pace",
      cam: { type: "medium", target: "fanPink", other: null, side: -1, dist: 2.0 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      duration: 7.4,
      checkpoint: null
    },
    {
      id: "ep05-b16",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 12 · Marketing Architecture",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "8 Exchange Roles"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "pointup", expr: "happy", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "liaison", mark: "seat3", pose: "sit_listen", expr: "neutral", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "In B2B entertainment, 'the customer' isn't one person! 8 Exchange Roles circle one game—from Fans who use it, to the Team who buys, to the Sponsor who pays, to Workers carrying the risk.",
      ttsText: "In business-to-business entertainment, the customer isn't one person! <short pause> Eight Exchange Roles circle one game: fans enjoy it, teams buy it, sponsors fund it, and staff carry the risk.",
      voiceStyle: "crisp animated professor cadence, clear lively rhythmic listing, warm energy",
      cam: { type: "board", target: "profWu", other: null, side: 1, dist: 3.0 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "EIGHT EXCHANGE ROLES AROUND ONE GAME",
        badge: "VALUE CO-CREATION IN USE",
        accent: "#6b46c1",
        layout: "table",
        headers: ["Role", "Who Holds It", "Role", "Who Holds It"],
        rows: [
          ["1. User", "Blue, Pink & Grey Fans", "5. Partner", "Arena crew & media team"],
          ["2. Buyer", "Home Team Event Mgr", "6. Worker", "Performer, Interp., Mina"],
          ["3. Payer", "Home Team + Sponsor", "7. Beneficiary", "Sponsor brand & club"],
          ["4. Influencer", "Social clips & families", "8. Risk Bearer", "Judy's cash & Performer"]
        ],
        footer: "Judy runs a Direct Service firm inside a wider Ecosystem (Adner, 2017)"
      },
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep05-b17",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 12 · Arena Meeting Room",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "4-Party Value Collision"
      },
      cast: [
        { id: "sponsor", mark: "northL", pose: "sit_point", expr: "proud", face: "judy", prop: "folder" },
        { id: "manager", mark: "northR", pose: "sit_cross", expr: "serious", face: "judy", prop: "clipboard" },
        { id: "judy", mark: "southL", pose: "sit_listen", expr: "worried", face: "sponsor", prop: null },
        { id: "liaison", mark: "southR", pose: "sit_listen", expr: "serious", face: "sponsor", prop: "clipboard" }
      ],
      speaker: "sponsor",
      speakerLabel: "Sponsor Rep (Sports Drink)",
      line: "Here's what makes my budget move: put our sports-drink logo inside every performer photo and send the clips Monday morning for our campaign!",
      ttsText: "Here's what makes my budget move! <short pause> Put our sports-drink logo inside every performer photo, and send those clips Monday morning for our campaign!",
      voiceStyle: "confident demanding corporate tone, brisk punchy emphasis on every photo",
      cam: { type: "two", target: "sponsor", other: "manager", side: 1, dist: 2.3 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      board: {
        title: "4-PARTY ARENA MEETING ROOM CLASH",
        badge: "TRADE-OFFS ARE REAL",
        accent: "#c83e3b",
        layout: "bullets",
        bullets: [
          "Sponsor: Logo in every shot + fast Monday social assets",
          "Home Team: Packed stands + ZERO extra load on floor staff",
          "Liaison: Written photo consent + strict 12-hour rest floor",
          "Judy: Pays NT$25K upfront, waits 30–45 days for bank cash"
        ],
        footer: "A real value proposition names BOTH what you deliver AND the trade-off"
      },
      duration: 7.0,
      checkpoint: null
    },
    {
      id: "ep05-b18",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 12 · Arena Meeting Room",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "Protecting Consent & Brand Safety"
      },
      cast: [
        { id: "sponsor", mark: "northL", pose: "sit_listen", expr: "neutral", face: "liaison", prop: "folder" },
        { id: "manager", mark: "northR", pose: "sit_talk", expr: "serious", face: "judy", prop: "clipboard" },
        { id: "judy", mark: "southL", pose: "sit_think", expr: "thinking", face: "liaison", prop: null },
        { id: "liaison", mark: "southR", pose: "sit_point", expr: "serious", face: "sponsor", prop: "clipboard" }
      ],
      speaker: "liaison",
      speakerLabel: "Performer Liaison",
      line: "Our performer is happy to shoot sponsor frames during the agreed set break—only if the shot list is shared beforehand and every image has her written approval before posting.",
      ttsText: "Our performer is happy to shoot sponsor frames during the agreed set break, <short pause> only if the shot list is shared early and every image has her written approval first.",
      voiceStyle: "calm firm boundary-setting tone, clear articulate cadence, steady pitch",
      cam: { type: "ots", target: "liaison", other: "sponsor", side: -1, dist: 2.1 },
      sfx: "positive-chime",
      bgm: "tech-focus",
      duration: 7.8,
      checkpoint: null
    },
    {
      id: "ep05-b19",
      scene: "judyOffice",
      mood: "dusk",
      hud: {
        week: "Week 12 · Test W8 Office",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "Unsigned 45-Day Offer"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_talk", expr: "happy", face: "bookkeeper", prop: "folder" },
        { id: "bookkeeper", mark: "guestL", pose: "sit_point", expr: "worried", face: "judy", prop: "ledger" },
        { id: "mina", mark: "guestR", pose: "sit_listen", expr: "thinking", face: "bookkeeper", prop: "clipboard" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Big breakthrough! The second team just sent a written offer at our full NT$60,000 price for Dec 5—nothing is signed yet—and the third team is waiting on sponsor budget sign-off!",
      ttsText: "Big breakthrough! <short pause> The second team just sent a written offer at our full sixty thousand NT dollar price for December fifth. Nothing is signed yet, and the third team waits on sponsor budget!",
      voiceStyle: "bright triumphant excitement, brisk upbeat pitch rise",
      cam: { type: "medium", target: "judy", other: null, side: 1, dist: 2.1 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "FOUR LEVELS OF WILLINGNESS TO PAY (WTP)",
        badge: "0 NEW TEAMS SIGNED YET",
        accent: "#d97706",
        layout: "timeline",
        bullets: [
          "Level 1 · Say It: 'Looks great!' (3rd team waiting on sponsor)",
          "Level 2 · Sign It: Written terms (2nd team offers NT$60K at 45d — unsigned!)",
          "Level 3 · Pay It: Cash actually verified in the bank account!",
          "Level 4 · Come Back: Repeat booking on clear, sustainable terms"
        ],
        footer: "Payment timing IS part of the price — 45 days shifts financing risk to Judy"
      },
      duration: 7.8,
      checkpoint: null
    },
    {
      id: "ep05-b20",
      scene: "judyOffice",
      mood: "dusk",
      hud: {
        week: "Week 12 · Test W8 Office",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "4 Levels of Willingness to Pay"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_listen", expr: "surprised", face: "bookkeeper", prop: "folder" },
        { id: "bookkeeper", mark: "guestL", pose: "sit_talk", expr: "serious", face: "judy", prop: "ledger" },
        { id: "mina", mark: "guestR", pose: "sit_worried", expr: "worried", face: "bookkeeper", prop: "clipboard" }
      ],
      speaker: "bookkeeper",
      speakerLabel: "Bookkeeper (Finance)",
      line: "Read the fine print, Judy: they only pay 45 days after the game—Jan 19! Remember all Four Levels of Willingness to Pay: Say it, Sign it, Pay it, and Come back. An unsigned 45-day offer isn't even Level 2—and Level 3 is cash in our bank!",
      ttsText: "Read the fine print, Judy: they pay forty-five days later, January nineteenth! <short pause> Remember the Four Levels of Willingness to Pay: Say it, Sign it, Pay it, and Come back. An unsigned offer isn't cash in our bank!",
      voiceStyle: "sharp analytical warning, crisp deliberate pacing, dramatic pause before January nineteenth",
      cam: { type: "close", target: "bookkeeper", other: null, side: -1, dist: 1.8 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep05-b21",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 12 · Marketing Lens",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "Direct Service in an Ecosystem"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "talk", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "bookkeeper", mark: "seat4", pose: "sit_listen", expr: "neutral", face: "profWu", prop: "ledger" }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Remember: Judy is NOT a giant two-sided platform yet—she runs a direct service firm depending on an ecosystem. And payment timing is always part of the price!",
      ttsText: "Remember: Judy isn't a giant two-sided platform yet. <short pause> She runs a direct service firm inside an ecosystem, and payment timing is always part of the price!",
      voiceStyle: "clear emphatic mentor tone, brisk rhythm, strong rising stress on part of the price",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      duration: 7.4,
      checkpoint: null
    },
    {
      id: "ep05-b22",
      scene: "meetingRoom",
      mood: "dusk",
      hud: {
        week: "Week 12 · Decision Checkpoint",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "Value Proposition & WTP Check"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_think", expr: "thinking", face: "camera", prop: "folder" },
        { id: "bookkeeper", mark: "northL", pose: "sit_listen", expr: "serious", face: "judy", prop: "ledger" },
        { id: "liaison", mark: "southL", pose: "sit_listen", expr: "neutral", face: "judy", prop: "clipboard" }
      ],
      speaker: "narrator",
      speakerLabel: "Decision Pause",
      line: "3 crowd tribes want different experiences, 4 partners clash, and the second team put an unsigned NT$60,000 / 45-day offer on the table. What does Marketing tell Judy right now?",
      ttsText: "Three crowd tribes clash, four partners pull apart, and the second team sends an unsigned sixty thousand NT dollar offer with forty-five-day terms. <short pause> What does Marketing tell Judy right now?",
      voiceStyle: "focused dramatic build, brisk clear question rise",
      cam: { type: "wide", target: "judy", other: null, side: 1, dist: 3.1 },
      sfx: "question-rise",
      bgm: "reflection",
      duration: 7.6,
      checkpoint: {
        id: "ep05-cp2",
        kind: "choice",
        badge: "CHECKPOINT 2 · WEEK 12 MARKETING",
        title: "Three Crowd Tribes & The Unsigned 45-Day Offer",
        prompt: "How should Judy position her value proposition for the arena AND classify the Second Team's written (still unsigned) NT$60,000 / 45-day offer?",
        options: [
          {
            id: "a",
            label: "Treat the Second Team's written offer as Level 3 WTP (cash confirmed) and stage cheer spots during live volleyball rallies to maximize Pink-fan clips.",
            isBest: false,
            feedback: "Two costly errors! Staging during live rallies alienates Blue volleyball fans (hurting the Home Team buyer), and an unsigned 45-day offer hasn't even cleared Level 2 (Sign It)—never mind Level 3 cash in the bank!",
            outcomeTag: "Segment & WTP Trap"
          },
          {
            id: "b",
            label: "Focus cheer moments cleanly on set breaks (serving Pink fans & Grey families without disturbing Blue rallies), keep written consent, and treat the unsigned 45-day offer as still short of Level 2–3 until terms fit our cash calendar.",
            isBest: true,
            feedback: "Exactly right! Good segmentation changes operations to reduce crowd clash across all 8 exchange roles—and even if signed (Level 2), 45-day terms shift financing risk onto Judy until Level 3 (Pay It) clears the bank.",
            outcomeTag: "Marketing Mastery"
          },
          {
            id: "c",
            label: "Claim Judy's company is a two-sided platform and cut the price to NT$30,000 so the Third Team signs immediately without waiting for its sponsor.",
            isBest: false,
            feedback: "Cutting price below NT$35,000 variable cost loses money on every appearance—and calling a small direct-service firm a platform doesn't magically attract self-serve buyers.",
            outcomeTag: "Margin & Model Error"
          }
        ],
        takeaway: "Every deal involves 8 exchange roles. Real value propositions respect trade-offs across segments—and payment timing is part of the price until cash reaches the bank."
      }
    },
    {
      id: "ep05-b23",
      scene: "judyOffice",
      mood: "night",
      hud: {
        week: "Next Up · Week 13 Cash Crisis",
        cash: "NT$130K Bank · NT$120K AR",
        minaHours: "7 / 10h Test",
        concept: "Cliffhanger: Monday Nov 30"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_worried", expr: "worried", face: "camera", prop: "phone" },
        { id: "bookkeeper", mark: "doorway", pose: "talk", expr: "serious", face: "judy", prop: "ledger" }
      ],
      speaker: "bookkeeper",
      speakerLabel: "Bookkeeper (Finance)",
      line: "Judy—Monday morning check. Game 1's NT$60,000 payment was due today. I just refreshed our bank statement... and nothing came in.",
      ttsText: "Judy, Monday morning check. <short pause> Game One's sixty thousand NT dollar payment was due today. I just refreshed the bank statement... <short pause> and nothing came in.",
      voiceStyle: "hushed dramatic cliffhanger, crisp pacing with tense slow drop on nothing came in",
      cam: { type: "two", target: "bookkeeper", other: "judy", side: -1, dist: 2.5 },
      sfx: "digital-glitch",
      bgm: "reflection",
      duration: 7.4,
      checkpoint: null
    }
  ]
};
