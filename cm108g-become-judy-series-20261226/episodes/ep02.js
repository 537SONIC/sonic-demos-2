export default {
  id: "ep02",
  number: 2,
  title: "The 24-Hour Clock & Across the Strait",
  zhTitle: "第 2 集｜24 小時倒數與跨海線",
  weeks: "Weeks 3–4",
  polc: ["P"],
  pdca: "Plan",
  businessFunc: "Finance · Marketing",
  durationEstSec: 194,
  summary:
    "When the pro volleyball home team demands an answer by tomorrow, Judy's staff reframe the deadline, survive a NT$240K Decision Clock, and catch a cross-language breakdown and Taiwan work-permit gap before signing.",
  learningGoals: [
    "Apply Bounded Rationality, Satisficing, Decision Framing, and Sunk-Cost discipline under deadlines",
    "Check non-averaging Red-Line Thresholds BEFORE computing a Weighted Decision Matrix and Sensitivity Check",
    "Separate Milliken's Three Uncertainties (State, Effect, Response) and diagnose cross-border friction through mechanisms—not stereotypes"
  ],
  realWorldMirror: {
    title: "DKSH Taiwan & CPBL vs. KBO Markets",
    body:
      "Satisficing works when minimum requirements are written upfront—just like DKSH Taiwan backing a bounded three-year service test. Across borders, comparing Taiwan's CPBL and Korea's KBO reveals rules, networks, and language routing—never nationality stereotypes."
  },
  chapters: [
    { id: "ch1", title: "1. Answer By Tomorrow", beatIndex: 0 },
    { id: "ch2", title: "2. The Decision Clock & Margins", beatIndex: 5 },
    { id: "ch3", title: "3. Red Lines Before Weights", beatIndex: 9 },
    { id: "ch4", title: "4. 'Please Confirm Friday'", beatIndex: 12 },
    { id: "ch5", title: "5. Across the Strait", beatIndex: 16 }
  ],
  beats: [
    {
      id: "ep02-b01",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Week 3 · Decision Making",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "Deciding Under Incomplete Facts"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "talk", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Welcome back to Episode 2! Last time Judy built her first Role and Decision Map—just as a pro volleyball club dropped a 24-hour ultimatum. How do smart managers decide when facts are still incomplete?",
      ttsText: "Welcome back to Episode two! <short pause> Judy just built her Role and Decision Map—and boom, a pro volleyball club drops a twenty-four-hour deadline. How do managers decide when facts are still missing?",
      voiceStyle: "brisk engaging opener, bright rising pitch, energetic fast-paced storyteller",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "EPISODE 2 · WEEKS 3–4",
        badge: "POLC: PLAN",
        accent: "#2f5d8a",
        layout: "bullets",
        bullets: [
          "Week 3: Bounded rationality, red-line thresholds & sunk costs",
          "Week 3: Top line vs. gross margin vs. bottom-line profit",
          "Week 4: 'Please confirm Friday' cross-language breakdown",
          "Week 4: Milliken's 3 uncertainties & Taiwan work-permit check"
        ],
        footer: "Decide fast—without locking yourself into an irreversible mistake"
      },
      duration: 7.8,
      checkpoint: null
    },
    {
      id: "ep02-b02",
      scene: "meetingRoom",
      mood: "morning",
      hud: {
        week: "Week 3 · 24h Deadline",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "Pressure Framing"
      },
      cast: [
        { id: "manager", mark: "headR", pose: "sit_point", expr: "serious", face: "judy", prop: "folder" },
        { id: "judy", mark: "headL", pose: "sit_worried", expr: "worried", face: "manager", prop: null },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "thinking", face: "manager", prop: "clipboard" }
      ],
      speaker: "manager",
      speakerLabel: "Event Manager",
      line: "Judy, our opening schedule locks this week. We need a clear answer by tomorrow: will your company bring Korean cheer performers to our home volleyball games, or should we call another agency?",
      ttsText: "Judy, our season schedule locks this week! <short pause> We need your answer by tomorrow: can your company bring Korean cheer performers to our home volleyball games, or should we call someone else?",
      voiceStyle: "firm business urgency, crisp decisive cadence, slight edge of pressure",
      cam: { type: "ots", target: "manager", other: "judy", side: 1, dist: 2.5 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      duration: 7.6,
      checkpoint: null
    },
    {
      id: "ep02-b03",
      scene: "meetingRoom",
      mood: "morning",
      hud: {
        week: "Week 3 · Reframing",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "Decision Framing"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_worried", expr: "worried", face: "mina", prop: null },
        { id: "mina", mark: "northL", pose: "sit_talk", expr: "serious", face: "judy", prop: "clipboard" },
        { id: "interpreter", mark: "northR", pose: "sit_listen", expr: "thinking", face: "mina", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Wait—don't get trapped inside their 'yes or no to the whole season' frame! Reframe tomorrow's question: should you authorize a conditional one-day negotiation to check terms, costs, and work rules first?",
      ttsText: "Hold on—don't get trapped in an all-or-nothing yes or no! <short pause> Let's reframe tomorrow's decision: should we authorize a conditional one-day negotiation to check terms, costs, and legal rules first?",
      voiceStyle: "sharp calm breakthrough, energetic upward inflection on reframe",
      cam: { type: "two", target: "mina", other: "judy", side: 1, dist: 2.4 },
      sfx: "soft-pop",
      bgm: "tech-focus",
      board: {
        title: "DECISION FRAMING CHANGES EVERYTHING",
        badge: "MINA'S REFRAME",
        accent: "#2d8a68",
        layout: "split",
        left: {
          heading: "Trapped Frame (All-or-Nothing)",
          items: [
            "'Say yes or no to the full season now'",
            "Zero time to check costs or permits",
            "High regret if hidden traps appear"
          ]
        },
        right: {
          heading: "Mina's Conditional Reframe",
          items: [
            "'Authorize a 1-day conditional talk'",
            "Names deadline, scope & exit rule",
            "Buys facts without losing the club"
          ]
        },
        footer: "Always check what a question quietly excludes before answering"
      },
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep02-b04",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 3 · Theory",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "Bounded Rationality & Satisficing"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "happy", face: "camera", prop: null },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "happy", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Nobel laureate Herbert Simon called this Bounded Rationality: managers never have complete facts or infinite time. So we use Satisficing—write clear minimum standards upfront and choose the first sound path that clears them, just like DKSH Taiwan backing a three-year service trial!",
      ttsText: "Herbert Simon called this Bounded Rationality—real managers never have perfect facts! <short pause> So we use Satisficing: write clear minimum standards upfront and pick a solid option that clears them, just like D-K-S-H Taiwan.",
      voiceStyle: "lively authoritative clarity, bright pitch shifts, brisk professorial flow",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.2 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "BOUNDED RATIONALITY & SATISFICING",
        badge: "SIMON (1955)",
        accent: "#2f5d8a",
        layout: "split",
        left: {
          heading: "Risk vs. Uncertainty",
          items: [
            "Risk: odds can be estimated (car insurance)",
            "Uncertainty: no reliable odds exist yet",
            "Cross-border cheer trial = Uncertainty!"
          ]
        },
        right: {
          heading: "Responsible Satisficing",
          items: [
            "NOT lazy settling or guessing",
            "Write minimum thresholds BEFORE comparing",
            "Mirror: DKSH Taiwan 3-year service trial"
          ]
        },
        footer: "Fast, sound decisions separate Risk from Uncertainty"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep02-b05",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 3 · Decision Clock",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "4-Game NT$240K Offer"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_talk", expr: "surprised", face: "mina", prop: "folder" },
        { id: "mina", mark: "northL", pose: "sit_think", expr: "serious", face: "judy", prop: "clipboard" },
        { id: "interpreter", mark: "northR", pose: "sit_listen", expr: "thinking", face: "judy", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Look at this pressure test—our Decision Clock! Another club offers NT$240,000 total for four games, with a 40% deposit on signing and NT$160,000 in direct expenses. Only two performers are confirmed so far!",
      ttsText: "Look at this Decision Clock pressure test! <short pause> A club offers two hundred forty thousand NT dollars for four games, forty percent deposit upfront, and one hundred sixty thousand in direct costs—with only two performers confirmed!",
      voiceStyle: "fast dramatic pitch rise, high-stakes numbers delivered crisply",
      cam: { type: "two", target: "judy", other: "mina", side: -1, dist: 2.5 },
      sfx: "clean-whoosh",
      bgm: "tech-focus",
      board: {
        title: "THE DECISION CLOCK · 4-GAME OFFER",
        badge: "DAY 0 PRESSURE TEST",
        accent: "#d97706",
        layout: "table",
        headers: ["Day 0 Choice", "Upfront Move", "Reversibility & Risk"],
        rows: [
          ["1. Wait", "Spend NT$0, gather facts", "High reversibility · may lose club"],
          ["2. Conditional Prep", "Spend NT$10K holding slots", "Sunk NT$10K if we walk away"],
          ["3. Commit Now", "Sign all 4 games (NT$240K)", "Low reversibility · own all shocks"]
        ],
        footer: "Direct costs NT$160K exclude coordinator hours & surprises!"
      },
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep02-b06",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 3 · Day 3 Shock",
        cash: "NT$10K Spent",
        minaHours: "35 / 40h",
        concept: "Sunk Cost & Escalation"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_worried", expr: "worried", face: "mina", prop: null },
        { id: "mina", mark: "northL", pose: "sit_point", expr: "serious", face: "judy", prop: "clipboard" },
        { id: "interpreter", mark: "northR", pose: "sit_worried", expr: "worried", face: "judy", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "We chose conditional prep and spent NT$10,000 holding rehearsal slots. Now on Day 3, flights jump and a performer wobbles! We already spent NT$10,000—shouldn't we push forward so we don't waste it?",
      ttsText: "We spent ten thousand NT dollars on conditional prep—and on Day three, flights spike and a performer wobbles! <short pause> We already paid ten thousand—shouldn't we push ahead so that money isn't wasted?",
      voiceStyle: "anxious conflicted tension, persuasive emotional tug, brisk pace",
      cam: { type: "close", target: "judy", other: null, side: 1, dist: 1.9 },
      sfx: "digital-glitch",
      bgm: "tech-focus",
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep02-b07",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 3 · Trap Exposed",
        cash: "NT$10K Sunk",
        minaHours: "35 / 40h",
        concept: "Sunk Cost Fallacy"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "shake", expr: "serious", face: "judy", prop: null },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "surprised", face: "profWu", prop: null },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "happy", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Stop right there—that's the Sunk Cost Trap leading straight to Escalation of Commitment! Like clinging to phone apps you already bought even when a better system exists, that NT$10,000 is GONE whether you sign or walk. Judge only future costs and benefits!",
      ttsText: "Stop right there—that's the Sunk Cost Trap and Escalation of Commitment! <short pause> That ten thousand NT dollars is gone whether you sign or walk away. Smart managers look forward, never backward!",
      voiceStyle: "sharp energetic wake-up call, punchy emphatic stress, crisp rhythm",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.4 },
      sfx: "soft-impact",
      bgm: "warm-classroom",
      board: {
        title: "SUNK COST & ESCALATION OF COMMITMENT",
        badge: "DECISION DISCIPLINE",
        accent: "#c83e3b",
        layout: "bullets",
        bullets: [
          "Sunk cost: NT$10,000 already spent—cannot be recovered either way",
          "Escalation trap: pouring bigger money after a bad start to 'save face'",
          "Opportunity cost: what else your hours & cash could build instead",
          "Rule: Size your first step by how cleanly you can undo it"
        ],
        footer: "Only future cash, hours, and risk belong in today's decision"
      },
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep02-b08",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 3 · Profit Basics",
        cash: "NT$100 Coffee Lens",
        minaHours: "35 / 40h",
        concept: "Top / Gross / Bottom Line"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "pointup", expr: "happy", face: "camera", prop: "coffee" }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "And never let a shiny NT$240,000 price tag fool you! Picture a NT$100 cup of coffee: NT$100 is your Top Line revenue, NT$40 left after beans and cup is Gross Margin, and after rent and wages, maybe just NT$10 reaches the Bottom Line!",
      ttsText: "And never let a big price tag fool you! Picture a one hundred NT dollar cup of coffee: <short pause> one hundred is top-line revenue, forty is gross margin after ingredients, and only ten NT dollars hits bottom-line profit!",
      voiceStyle: "playful crystal-clear teaching rhythm, bright descending contrast on numbers",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.1 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "TOP LINE ≠ GROSS MARGIN ≠ BOTTOM LINE",
        badge: "NT$100 COFFEE LENS",
        accent: "#2d8a68",
        layout: "metrics",
        metrics: [
          { label: "Top Line", value: "NT$100", sub: "Total sales / payment", tone: "info" },
          { label: "Direct Costs", value: "-NT$60", sub: "Beans, milk, cup", tone: "warn" },
          { label: "Gross Margin", value: "NT$40", sub: "Before rent & staff", tone: "ok" },
          { label: "Bottom Line", value: "NT$10", sub: "True net profit!", tone: "ok" }
        ],
        footer: "Always check what stays after direct costs AND hidden staff hours"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep02-b09",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 3 · Matrix",
        cash: "Options A · B · C",
        minaHours: "35 / 40h",
        concept: "Red-Line Thresholds First"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "headL", pose: "sit_think", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "serious", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Now score a full commitment to Options A, B, and C from 1 to 4. Weighted totals read: Option B 3.45, Option C 3.10, Option A 2.70. Watch the hidden danger: Option A scores only 2 on Care & Rights Clarity—below our red-line threshold of 3!",
      ttsText: "Score full commitment across Options A, B, and C: Option B leads at three point four five, C gets three point one zero, and A gets two point seven zero. <short pause> Watch out—A scores just two on Care and Rights Clarity, failing our red line of three!",
      voiceStyle: "incisive analytical pacing, crisp numerical emphasis, dramatic pause on red line",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.2 },
      sfx: "marker-scratch",
      bgm: "tech-focus",
      board: {
        title: "WEIGHTED MATRIX + RED-LINE THRESHOLD",
        badge: "CHECK THRESHOLDS FIRST!",
        accent: "#c83e3b",
        layout: "table",
        headers: ["Criterion (Weight)", "A · Expand", "B · Boutique", "C · Content"],
        rows: [
          ["Learning (25%) / Fit (10%)", "4 / 4", "3 / 3", "2 / 4"],
          ["Delivery (25%) / Cash (20%)", "2 / 2", "4 / 3", "4 / 3"],
          ["Care & Rights (20%) [Min ≥ 3]", "2 (FAIL!)", "4 (PASS)", "3 (PASS)"],
          ["Weighted Total (Base)", "2.70", "3.45", "3.10"]
        ],
        footer: "A weighted average can hide a broken safety or consent red line!"
      },
      duration: 9.6,
      checkpoint: null
    },
    {
      id: "ep02-b10",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 3 · Sensitivity",
        cash: "Options A · B · C",
        minaHours: "35 / 40h",
        concept: "Sensitivity Check"
      },
      cast: [
        { id: "mina", mark: "northL", pose: "sit_point", expr: "happy", face: "judy", prop: "clipboard" },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "surprised", face: "mina", prop: null },
        { id: "profWu", mark: "standBoard", pose: "listen", expr: "happy", face: "mina", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "And run a Sensitivity Check! If we raise Learning Value from 25% to 40%, Option A jumps to 3.00 and flips ahead of Option C at 2.90! Numbers aren't pure 'objective truth'—weights reflect what we value most!",
      ttsText: "Now run a Sensitivity Check! Raise Learning Value from twenty-five to forty percent—<short pause> suddenly Option A jumps to three point zero and flips ahead of Option C at two point nine! Weights always reflect human priorities.",
      voiceStyle: "bright aha-moment energy, lively ascending pitch, brisk clarity",
      cam: { type: "two", target: "mina", other: "judy", side: 1, dist: 2.5 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep02-b11",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 3 · Decision Check",
        cash: "Decision Matrix",
        minaHours: "35 / 40h",
        concept: "Thresholds & Sunk Cost"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_think", expr: "thinking", face: "camera", prop: "folder" },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "neutral", face: "judy", prop: "clipboard" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Let's test our decision discipline right now! Before I draft my One-Page Decision Memo, how do Red-Line Thresholds and Sunk Costs protect us from making an irreversible mistake?",
      ttsText: "Let's put our decision discipline to the test! <short pause> Before I write my One-Page Decision Memo, how do red-line thresholds and sunk-cost rules keep us from locking into a bad deal?",
      voiceStyle: "thoughtful focused question, engaging brisk cadence",
      cam: { type: "close", target: "judy", other: null, side: 1, dist: 1.9 },
      sfx: "question-rise",
      bgm: "tech-focus",
      duration: 7.4,
      checkpoint: {
        id: "ep02-cp1",
        kind: "choice",
        badge: "CHECKPOINT · WEEK 3",
        title: "Thresholds First & Escaping the Sunk-Cost Trap",
        prompt:
          "Option A scores 2/4 on Care & Rights Clarity (below the required threshold of 3), and you already spent NT$10,000 on conditional prep for a shaky 4-game offer. What is the sound management move?",
        options: [
          {
            id: "a",
            label: "Average Option A's high Learning score with Care & Rights, and sign the 4-game deal so the NT$10,000 isn't wasted.",
            isBest: false,
            feedback:
              "Double trap! In math, a 4 in Learning hides a 2 in Care & Rights—in real life, it cannot. And chasing the NT$10,000 already spent is classic escalation of commitment.",
            outcomeTag: "Double Trap"
          },
          {
            id: "b",
            label: "Check thresholds BEFORE averaging (so full expansion waits until consent/rest rules exist) and treat the NT$10,000 as sunk when judging future options.",
            isBest: true,
            feedback:
              "Spot on! Thresholds are non-negotiable filters, not averages. Treat past prep money as sunk, and either redesign into a small, reversible trial or walk away cleanly.",
            outcomeTag: "Sound Decision"
          },
          {
            id: "c",
            label: "Pick whichever option has the highest weighted score because weighted matrices are completely objective.",
            isBest: false,
            feedback:
              "Careful! Our Sensitivity Check showed that shifting weights flips A and C—weights represent human values, and weighted totals can silently hide a failed red line.",
            outcomeTag: "Matrix Myth"
          }
        ],
        takeaway:
          "Always filter options through Red-Line Thresholds BEFORE weighting, run a Sensitivity Check, and treat spent money as sunk."
      }
    },
    {
      id: "ep02-b12",
      scene: "judyOffice",
      mood: "day",
      hud: {
        week: "Week 4 · Cross-Border",
        cash: "2-Game Proposal",
        minaHours: "35 / 40h",
        concept: "Small Bounded Proposal"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_talk", expr: "happy", face: "mina", prop: "phone" },
        { id: "mina", mark: "guestL", pose: "sit_listen", expr: "happy", face: "judy", prop: "clipboard" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Mina, your reframing worked! Instead of a risky four-game lock-in, the home team narrowed their ask to a small, reversible start: one Korean performer at two home volleyball games next season!",
      ttsText: "Mina, your reframing actually worked! <short pause> Instead of a giant four-game lock-in, the home team narrowed the offer to a small, reversible trial: one Korean performer at two home volleyball games!",
      voiceStyle: "excited bright relief, brisk celebratory intonation",
      cam: { type: "two", target: "judy", other: "mina", side: 1, dist: 2.4 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 7.8,
      checkpoint: null
    },
    {
      id: "ep02-b13",
      scene: "minaOffice",
      mood: "day",
      hud: {
        week: "Week 4 · Language Gap",
        cash: "2-Game Proposal",
        minaHours: "35 / 40h",
        concept: "'Please Confirm Friday'"
      },
      cast: [
        { id: "mina", mark: "opsSeat", pose: "sit_type", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Awesome—let me save time by sending one crisp message to both the home team's event staff and our Korean performer: 'Please confirm Friday.' Short, polite, efficient—what could possibly go wrong?",
      ttsText: "Awesome—I'll save time with one short message to both the home team and our Korean performer: <short pause> 'Please confirm Friday.' Short, polite, efficient—what could possibly go wrong?",
      voiceStyle: "breezy ironic cheerfulness, playful rising eyebrow tone, brisk pace",
      cam: { type: "medium", target: "mina", other: null, side: 1, dist: 2.2 },
      sfx: "soft-pop",
      bgm: "tech-focus",
      board: {
        title: "ONE MESSAGE · THREE REALITIES",
        badge: "WEEK 4 VIGNETTE",
        accent: "#d97706",
        layout: "bullets",
        bullets: [
          "Mina sends: 'Please confirm Friday.'",
          "Mina meant: 'Tell me you reviewed the draft schedule.'",
          "What did the Home Team hear? What did the Performer hear?",
          "Watch how one vague verb fractures across languages!"
        ],
        footer: "Efficiency in typing can create chaos in meaning"
      },
      duration: 7.6,
      checkpoint: null
    },
    {
      id: "ep02-b14",
      scene: "volleyballArena",
      mood: "arena",
      hud: {
        week: "Week 4 · Misread #1",
        cash: "2-Game Proposal",
        minaHours: "35 / 40h",
        concept: "Home Team Reading"
      },
      cast: [
        { id: "manager", mark: "sidelineL", pose: "phone", expr: "happy", face: "camera", prop: "phone" },
        { id: "floorStaff", mark: "sidelineR", pose: "nod", expr: "happy", face: "manager", prop: "clipboard" }
      ],
      speaker: "manager",
      speakerLabel: "Event Manager",
      line: "'Please confirm Friday'—great! That means Friday is officially booked! Crew, lock the arena lights and print the rehearsal banners for Friday!",
      ttsText: "Please confirm Friday—great, Friday is locked in! <short pause> Crew, book the arena lights and print the rehearsal banners right away!",
      voiceStyle: "brisk booming certainty, fast decisive action tone",
      cam: { type: "two", target: "manager", other: "floorStaff", side: 1, dist: 2.8 },
      sfx: "soft-click",
      bgm: "tech-focus",
      duration: 6.4,
      checkpoint: null
    },
    {
      id: "ep02-b15",
      scene: "loungeHotel",
      mood: "day",
      hud: {
        week: "Week 4 · Misread #2",
        cash: "2-Game Proposal",
        minaHours: "35 / 40h",
        concept: "Performer Reading"
      },
      cast: [
        { id: "performer", mark: "sofaL", pose: "sit_phone", expr: "thinking", face: "camera", prop: "phone" },
        { id: "interpreter", mark: "armchair", pose: "sit_listen", expr: "worried", face: "performer", prop: "clipboard" }
      ],
      speaker: "performer",
      speakerLabel: "Korean Performer",
      line: "'Please confirm Friday'? Oh, I'll reply 'Confirmed!'—meaning I read the draft! Surely Judy still has to approve the final flight and payment terms before anything is locked, right?",
      ttsText: "Please confirm Friday? Oh, I'll reply 'confirmed'—just meaning I read the draft! <short pause> Surely Judy still has to approve the final schedule before anything is officially booked, right?",
      voiceStyle: "polite hesitant assumption, gentle upward questioning lilt",
      cam: { type: "two", target: "performer", other: "interpreter", side: 1, dist: 2.5 },
      sfx: "digital-glitch",
      bgm: "reflection",
      duration: 7.8,
      checkpoint: null
    },
    {
      id: "ep02-b16",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 4 · Diagnosis",
        cash: "2-Game Proposal",
        minaHours: "35 / 40h",
        concept: "Mechanisms, Not Stereotypes"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "surprised", face: "profWu", prop: null },
        { id: "mina", mark: "northL", pose: "sit_worried", expr: "worried", face: "profWu", prop: null },
        { id: "interpreter", mark: "northR", pose: "sit_listen", expr: "serious", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Catch the real culprit! That collision had NOTHING to do with Korean versus Taiwanese nationality stereotypes. It was a vague verb, missing language routing, and an unclear approval path—never blame culture when the management mechanism broke!",
      ttsText: "Catch the real culprit! That mess had nothing to do with Korean versus Taiwanese stereotypes. <short pause> It came from a vague verb, missing language routing, and an unclear approval path. Always compare mechanisms, never nationality!",
      voiceStyle: "sharp incisive emphasis, commanding clarity, brisk energetic cadence",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.2 },
      sfx: "soft-impact",
      bgm: "warm-classroom",
      board: {
        title: "LANGUAGE & AUTHORITY · NOT STEREOTYPES",
        badge: "BRANNEN ET AL. (2014)",
        accent: "#6b46c1",
        layout: "split",
        left: {
          heading: "Lazy Explanation (Avoid!)",
          items: [
            "'Korean style vs. Taiwan style'",
            "Blaming personality or culture",
            "Fixes nothing for next Friday"
          ]
        },
        right: {
          heading: "Mechanism Fix (Actionable!)",
          items: [
            "Separate 'received' from 'approved'",
            "Name who decides in every note",
            "Interpreter checks Korean + read-back"
          ]
        },
        footer: "Language routing quietly determines who feels safe to object"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep02-b17",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 4 · Uncertainty",
        cash: "2-Game Proposal",
        minaHours: "35 / 40h",
        concept: "Milliken's 3 Uncertainties"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "pointup", expr: "happy", face: "camera", prop: null },
        { id: "judy", mark: "headL", pose: "sit_think", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "serious", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Now look outside the office! Managers say 'it's uncertain' when they mean three totally different things—Frances Milliken's Three Uncertainties: State, Effect, and Response. Each one demands a different next step!",
      ttsText: "Now look outside the office! Managers say 'it's uncertain' when they mean three distinct things: <short pause> State uncertainty, Effect uncertainty, and Response uncertainty! Each one points to a different next move.",
      voiceStyle: "bright structured teaching energy, lively rhythm on the three terms",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.2 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "MILLIKEN'S 3 ENVIRONMENTAL UNCERTAINTIES",
        badge: "TAIWAN WORK-PERMIT EXAMPLE",
        accent: "#2f5d8a",
        layout: "table",
        headers: ["Type", "Core Question", "Judy's Work-Permit Check"],
        rows: [
          ["1. State", "What IS the outside rule?", "Which Taiwan permit allows paid games?"],
          ["2. Effect", "What will it DO to our plan?", "Will processing delay Game 1 or block it?"],
          ["3. Response", "Which RESPONSE works legally?", "File early, use partner, or shift date?"]
        ],
        footer: "Source: Milliken (1987) — Anchor every map to 1 activity & 1 period"
      },
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep02-b18",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 4 · Borders",
        cash: "2-Game Proposal",
        minaHours: "35 / 40h",
        concept: "Foreignness & Outsidership"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_talk", expr: "thinking", face: "interpreter", prop: null },
        { id: "interpreter", mark: "northR", pose: "sit_talk", expr: "serious", face: "judy", prop: "folder" },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "serious", face: "interpreter", prop: null }
      ],
      speaker: "interpreter",
      speakerLabel: "Interpreter",
      line: "YouTube reaches fans everywhere, yet borders still bite! Paying a Korean performer in Taiwan brings the Liability of Foreignness—extra legal permits and bilingual work—plus Liability of Outsidership outside local club networks.",
      ttsText: "YouTube crosses borders in one click, yet real borders still bite! <short pause> Paying a Korean performer in Taiwan brings the Liability of Foreignness—extra permits and bilingual checks—plus Liability of Outsidership!",
      voiceStyle: "crisp analytical urgency, clear emphasis on both cross-border terms",
      cam: { type: "two", target: "interpreter", other: "judy", side: 1, dist: 2.5 },
      sfx: "soft-click",
      bgm: "tech-focus",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep02-b19",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 4 · Real Mirror",
        cash: "CPBL vs. KBO",
        minaHours: "35 / 40h",
        concept: "6 Market Mechanisms"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "point", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Look at real pro sports across the strait! Korea's KBO drew over 10.89 to 12.31 million fans through layered outsourcing chains; Taiwan's CPBL jumped from 2.77 to 3.73 million fans with direct club ties and family crowds. Compare mechanisms—never stereotypes!",
      ttsText: "Look at real pro sports across the strait! <short pause> Korea's K-B-O topped twelve million fans via layered agencies, while Taiwan's C-P-B-L surged past three point seven million with direct club ties. Compare mechanisms, never stereotypes!",
      voiceStyle: "energetic vivid storytelling, sharp comparative punch, lively pitch",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.1 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "REAL-WORLD MIRROR · CPBL VS. KBO",
        badge: "MECHANISMS ≠ NATIONALITY",
        accent: "#2d8a68",
        layout: "split",
        left: {
          heading: "Korea · KBO Ecosystem",
          items: [
            "Attendance: 10.89M → 12.31M fans",
            "Layered cheer outsourcing chain",
            "Dense local talent pool & routines"
          ]
        },
        right: {
          heading: "Taiwan · CPBL & Pro Sports",
          items: [
            "Attendance: 2.77M → 3.73M fans",
            "Direct team & sponsor relationships",
            "Work-permit & family-crowd rules"
          ]
        },
        footer: "6 Mechanisms: Permission · Language · Network · Platform · Value · Work"
      },
      duration: 9.4,
      checkpoint: null
    },
    {
      id: "ep02-b20",
      scene: "judyOffice",
      mood: "day",
      hud: {
        week: "Week 4 · Local Check",
        cash: "2-Game Proposal",
        minaHours: "35 / 40h",
        concept: "5-Step Local Check Brief"
      },
      cast: [
        { id: "mina", mark: "guestL", pose: "sit_point", expr: "proud", face: "judy", prop: "folder" },
        { id: "judy", mark: "deskSeat", pose: "sit_listen", expr: "happy", face: "mina", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Here's our 5-Step Local Check Brief before signing: ask our outside adviser to confirm Taiwan work-permit legality, verify who at the home team may sign, and choose the lightest entry mode—one bounded partner trial, NOT a Seoul office!",
      ttsText: "Here's our five-step Local Check Brief before we sign anything! <short pause> Confirm Taiwan work-permit rules with an adviser, check who at the home team can legally sign, and pick one bounded partner trial—not a Seoul office!",
      voiceStyle: "confident structured clarity, upbeat brisk cadence",
      cam: { type: "ots", target: "mina", other: "judy", side: 1, dist: 2.3 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep02-b21",
      scene: "judyOffice",
      mood: "day",
      hud: {
        week: "Week 4 · Decision Check",
        cash: "2-Game Proposal",
        minaHours: "35 / 40h",
        concept: "Milliken & Local Check"
      },
      cast: [
        { id: "mina", mark: "guestL", pose: "sit_talk", expr: "thinking", face: "camera", prop: "folder" },
        { id: "judy", mark: "deskSeat", pose: "sit_think", expr: "thinking", face: "mina", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Before Judy signs the two-game volleyball trial, we still don't know WHICH Taiwan work permit allows paying our Korean performer. Which of Milliken's uncertainties is this—and what must happen first?",
      ttsText: "Before Judy signs the two-game trial, we still don't know which Taiwan work permit allows paying our Korean performer! <short pause> Which of Milliken's three uncertainties is this, and what happens first?",
      voiceStyle: "crisp quiz energy, clear engaging rise at the end",
      cam: { type: "close", target: "mina", other: null, side: 1, dist: 1.9 },
      sfx: "question-rise",
      bgm: "tech-focus",
      duration: 7.8,
      checkpoint: {
        id: "ep02-cp2",
        kind: "choice",
        badge: "CHECKPOINT · WEEK 4",
        title: "Cross-Border Work Permit — Diagnose & Act",
        prompt:
          "Judy's team does not yet know which Taiwan work permit covers paying a Korean cheerleader for two volleyball home games. How do you classify and handle this?",
        options: [
          {
            id: "a",
            label: "Ignore it for now—Judy's YouTube audience is already huge in Taiwan, so online reach removes local legal borders.",
            isBest: false,
            feedback:
              "Dangerous myth! Online visibility never erases legal borders or Liability of Foreignness. Paying a foreign performer without the right permit is a severe legal stop risk.",
            outcomeTag: "Border Myth"
          },
          {
            id: "b",
            label: "State Uncertainty: verify the exact permit rule with a qualified adviser in the 5-Step Local Check BEFORE making a binding commitment.",
            isBest: true,
            feedback:
              "Nailed it! Not knowing what the external rule IS equals State Uncertainty—and the exact right action is fact-checking with a local adviser before signing.",
            outcomeTag: "State Uncertainty"
          },
          {
            id: "c",
            label: "Response Uncertainty: rent a permanent Seoul branch office immediately to fix cross-border culture gaps.",
            isBest: false,
            feedback:
              "Way too heavy and misdiagnosed! Opening a foreign office locks in huge irreversible fixed costs before you even know the local rule (State Uncertainty) or demand.",
            outcomeTag: "Over-Entry"
          }
        ],
        takeaway:
          "Classify State, Effect, and Response uncertainty cleanly, run a local check before committing, and match cross-border entry mode to what you actually know."
      }
    },
    {
      id: "ep02-b22",
      scene: "judyOffice",
      mood: "dusk",
      hud: {
        week: "Week 4 · Memo Signed",
        cash: "NT$180K Ready",
        minaHours: "35 / 40h",
        concept: "12-Week Option A Trial"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_talk", expr: "proud", face: "mina", prop: "folder" },
        { id: "mina", mark: "guestL", pose: "sit_listen", expr: "happy", face: "judy", prop: "clipboard" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Decision Memo signed! We won't gamble the whole company on full expansion—we'll run a small, bounded 12-week trial of Option A: one Korean performer, two home games, starting Monday, October 5, 2026!",
      ttsText: "Our One-Page Decision Memo is signed! <short pause> No all-or-nothing gamble—we'll run a bounded twelve-week trial of Option A: one Korean performer, two home games, starting Monday, October fifth, twenty twenty-six!",
      voiceStyle: "confident triumphant resolve, crisp rising cadence, warm energy",
      cam: { type: "medium", target: "judy", other: null, side: 1, dist: 2.3 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "ONE-PAGE DECISION MEMO · APPROVED",
        badge: "BOUNDED TRIAL",
        accent: "#2d8a68",
        layout: "metrics",
        metrics: [
          { label: "Start Date", value: "Oct 5, 2026", sub: "Test Day 1 (Week 5)", tone: "info" },
          { label: "Scope", value: "1 Performer", sub: "2 Home Volleyball Games", tone: "ok" },
          { label: "Local Check", value: "Work Permit", sub: "Adviser check required", tone: "warn" },
          { label: "Review Gates", value: "TW6 & TW12", sub: "Reversible stop rules", tone: "ok" }
        ],
        footer: "Next: turn the memo into a 12-week Goal Tree!"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep02-b23",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Episode 2 Recap",
        cash: "Plan → Test Launch",
        minaHours: "35 / 40h",
        concept: "Next: Goals & 44h Overload"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "point", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "From reframing a 24-hour ultimatum to checking red lines before weights and clearing cross-border permits—the groundwork is set! In Episode 3, Test Day 1 launches, Mina's week explodes to 44 hours, and a 7:30 a.m. fever drill exposes a huge hidden flaw!",
      ttsText: "From reframing a twenty-four-hour deadline to checking red lines and cross-border permits, the groundwork is set! <short pause> In Episode three, Test Day one launches—Mina hits forty-four hours, and a seven thirty fever drill shocks everyone!",
      voiceStyle: "energetic thrilling preview, lively pitch rise, brisk closing rhythm",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "clean-whoosh",
      bgm: "warm-classroom",
      board: {
        title: "EPISODE 2 TAKEAWAYS · WEEKS 3–4",
        badge: "DECIDE + CROSS-BORDER",
        accent: "#2f5d8a",
        layout: "bullets",
        bullets: [
          "Reframe rushed 'all-or-nothing' choices into bounded reversible steps",
          "Check Red-Line Thresholds BEFORE weighting; ignore Sunk Costs",
          "Separate Top Line, Gross Margin, and Bottom-Line profit",
          "Diagnose cross-border gaps via Milliken's 3 Uncertainties & mechanisms"
        ],
        footer: "Up Next · Episode 3: Twelve Weeks, Forty-Four Hours"
      },
      duration: 9.4,
      checkpoint: null
    }
  ]
};
