export default {
  id: "ep08",
  number: 8,
  title: "The Inheritance Test",
  zhTitle: "第 8 集｜交棒測試：沒有老闆也能運轉",
  weeks: "Weeks 15–18",
  polc: ["C", "P", "O", "L"],
  pdca: "Check → Act → Next Plan",
  businessFunc: "All 5 Functions",
  durationEstSec: 211,
  summary: "Judy's team builds a 6-row Risk Register, back-tests a 9-line Management Dashboard, debates Staged Option A versus Option C at the final crossroads, and steps away so an incoming manager can run the Inheritance Test.",
  learningGoals: [
    "Build a Risk Register with Severity-5 mandatory stop rules, Missing Voices, a Listening Record, and a bilingual 7-part Change Message",
    "Convert risk triggers into a 9-line Management Dashboard with leading/lagging indicators, data labels, and 5-Move Blameless Reviews",
    "Defend a final strategic option across Five Criteria with a Sensitivity Check, honest Dissent Box, and Four Staged Gates",
    "Assemble a 6-Part Company Blueprint with 4-Line Strips and expose hidden founder dependencies via the Inheritance Test"
  ],
  realWorldMirror: {
    title: "From One Person to an Inheritable Company",
    body: "Across all eighteen weeks of CM108G—spanning POLC, PDCA, and all five business functions—sustainable organizations outgrow hero founders by turning hard-won lessons into enabling rules, transparent dashboards, and written blueprints another manager can run tomorrow."
  },
  chapters: [
    { id: "ch1", title: "1. Risk Register & Listening to Resistance", beatIndex: 0 },
    { id: "ch2", title: "2. The 9-Line Dashboard Back-Test", beatIndex: 6 },
    { id: "ch3", title: "3. Final Crossroads: Option A vs. Option C", beatIndex: 10 },
    { id: "ch4", title: "4. The 6-Part Blueprint & Inheritance Test", beatIndex: 15 },
    { id: "ch5", title: "5. Complete Course Synthesis", beatIndex: 23 }
  ],
  beats: [
    {
      id: "ep08-b01",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Weeks 15–18 · Series Finale",
        cash: "NT$120K → NT$230K End",
        minaHours: "10 / 10h Protected",
        concept: "Risk · Control · Blueprint"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "talk", expr: "happy", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "proud", face: "profWu", prop: null },
        { id: "newMgr", mark: "seat2", pose: "sit_listen", expr: "happy", face: "profWu", prop: "folder" }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Welcome to our Grand Finale! Over Weeks 15–18, we finish our 12-week Option A trial, control risks early, face the final strategic crossroads—and ask if another manager can inherit this company tomorrow!",
      ttsText: "Welcome to our Grand Finale! <short pause> Over Weeks Fifteen through Eighteen, we control risks early, face the final strategic crossroads, <short pause> and ask if another manager can inherit this company tomorrow!",
      voiceStyle: "bright celebratory finale energy, brisk engaging cadence, inspiring upward lift",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "clean-whoosh",
      bgm: "warm-classroom",
      board: {
        title: "EPISODE 8 · GRAND FINALE (WEEKS 15–18)",
        badge: "CHECK → ACT → NEXT PLAN",
        accent: "#2d8a68",
        layout: "timeline",
        bullets: [
          "Week 15: 6-Row Risk Register (Sev-5 Stops) + 7-Part Change Message",
          "Week 16: 9-Line Management Dashboard + TW8 Monday Back-Test",
          "Week 17: Final Crossroads — Staged Option A vs. Option C (5 Criteria)",
          "Week 18: 6-Part Company Blueprint + The Inheritance Test!"
        ],
        footer: "From Episode 1's viral mirage to a real company that runs without Judy"
      },
      duration: 8.4,
      checkpoint: null
    },
    {
      id: "ep08-b02",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 15 · Ethics & Missing Voices",
        cash: "NT$120K Bank",
        minaHours: "10 / 10h Cap",
        concept: "Trust Review & Missing Voices"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "thinking", face: "liaison", prop: null },
        { id: "liaison", mark: "northL", pose: "sit_talk", expr: "serious", face: "judy", prop: "clipboard" },
        { id: "bookkeeper", mark: "northR", pose: "sit_listen", expr: "neutral", face: "liaison", prop: "ledger" },
        { id: "mina", mark: "southL", pose: "sit_listen", expr: "thinking", face: "liaison", prop: "clipboard" }
      ],
      speaker: "liaison",
      speakerLabel: "Performer Liaison",
      line: "Before we score risks, check our Missing Voices! Our performer isn't sitting in this room—and she told me something we missed: a reliable pay date matters even more to her than being paid early.",
      ttsText: "Before we score risks, check our Missing Voices! <short pause> Our performer isn't in this room, and she told me something crucial: a reliable pay date matters even more than early pay.",
      voiceStyle: "clear principled insight, steady brisk rhythm, thoughtful emphasis on Missing Voices",
      cam: { type: "two", target: "liaison", other: "judy", side: 1, dist: 2.3 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      duration: 8.0,
      checkpoint: null
    },
    {
      id: "ep08-b03",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 15 · Risk Register",
        cash: "NT$120K Bank",
        minaHours: "10 / 10h Cap",
        concept: "Severity-5 Mandatory Stops"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "serious", face: "profWu", prop: null },
        { id: "mina", mark: "southL", pose: "sit_listen", expr: "thinking", face: "profWu", prop: "clipboard" },
        { id: "bookkeeper", mark: "northR", pose: "sit_listen", expr: "serious", face: "profWu", prop: "ledger" }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Look at all 6 rows of our Risk Register! Late payment scores highest at 16 (4×4). Yet unapproved photos and work-permit gaps score 10 and STILL carry Severity-5 Mandatory Stop Rules, because one breach causes lasting harm!",
      ttsText: "Look at all six rows of our Risk Register! Late payment scores highest at sixteen. <short pause> Yet unapproved photos and work-permit gaps carry Severity-Five Mandatory Stop Rules, because one breach causes lasting harm!",
      voiceStyle: "sharp analytical emphasis, crisp energetic pacing, forceful punch on Severity-Five",
      cam: { type: "board", target: "profWu", other: null, side: 1, dist: 3.1 },
      sfx: "marker-scratch",
      bgm: "tech-focus",
      board: {
        title: "WEEK 15 · 6-ROW SCORED RISK REGISTER",
        badge: "LIKELIHOOD × SEVERITY (1–25)",
        accent: "#c83e3b",
        layout: "table",
        headers: ["Risk Event", "L × S", "Early Trigger", "Stop Condition"],
        rows: [
          ["1. Late team payment", "4×4=16", "No confirm Day 25", ">7d overdue → pause new deals"],
          ["2. Rest < 12 hours", "3×4=12", "Change <72h pre-game", "Performer may refuse"],
          ["3. Untrained backup", "3×4=12", "Mina reaches 9/10h", "No new deal until trained"],
          ["4. Unapproved photo", "2×5=10 ★", "No plan 48h pre-game", "SEV-5 STOP: zero posting!"],
          ["5. Work permit gap", "2×5=10 ★", "Missing 21d pre-game", "SEV-5 STOP: no paid show!"],
          ["6. Mina over 10h cap", "3×3=9", "Projected >10h/wk", "Defer or reassign tasks"]
        ],
        footer: "★ Severity-5 Mandatory Stop Rule: NEVER multiply away catastrophic legal or consent harm"
      },
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep08-b04",
      scene: "minaOffice",
      mood: "day",
      hud: {
        week: "Week 15 · Leading Change",
        cash: "NT$120K Bank",
        minaHours: "10 / 10h Cap",
        concept: "Resistance as Information"
      },
      cast: [
        { id: "mina", mark: "opsSeat", pose: "sit_talk", expr: "worried", face: "judy", prop: "clipboard" },
        { id: "judy", mark: "visitorSeat", pose: "sit_listen", expr: "thinking", face: "mina", prop: "folder" }
      ],
      speaker: "mina",
      speakerLabel: "Mina (Operations)",
      line: "Judy, moving photo approvals, schedules, and pay dates out of chat into 1 written log sounds cleaner—but if people still text me in chat AND I have to copy it twice, won't that add hours to my week?",
      ttsText: "Moving approvals out of chat into one written log sounds cleaner... <short pause> but if people still message me in chat and I copy it twice, won't that add hours to my week?",
      voiceStyle: "practical candid pushback, brisk realistic concern, natural questioning lift",
      cam: { type: "two", target: "mina", other: "judy", side: 1, dist: 2.2 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep08-b05",
      scene: "minaOffice",
      mood: "day",
      hud: {
        week: "Week 15 · Listening Record",
        cash: "NT$120K Bank",
        minaHours: "10 / 10h Protected",
        concept: "Redesign Before Pushing"
      },
      cast: [
        { id: "mina", mark: "opsSeat", pose: "sit_listen", expr: "happy", face: "judy", prop: "clipboard" },
        { id: "judy", mark: "visitorSeat", pose: "sit_talk", expr: "happy", face: "mina", prop: "folder" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Thank you for telling me—that's not stubbornness, that's vital workload feedback! Let's make the shared log REPLACE chat approvals completely, keep the format open for your ideas by Friday, and stop to redesign if it adds even 1 hour a week.",
      ttsText: "Thank you for telling me! That's not stubbornness, that's vital feedback. <short pause> Let's make the shared log replace chat completely, and redesign it if it adds even one hour a week!",
      voiceStyle: "warm appreciative leadership, brisk constructive energy, bright reassuring lift",
      cam: { type: "ots", target: "judy", other: "mina", side: -1, dist: 2.0 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep08-b06",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 15 · Bilingual Change Message",
        cash: "NT$120K Bank",
        minaHours: "10 / 10h Protected",
        concept: "7-Part Change Message"
      },
      cast: [
        { id: "judy", mark: "standBoard", pose: "point", expr: "proud", face: "camera", prop: "folder" },
        { id: "liaison", mark: "northL", pose: "sit_talk", expr: "happy", face: "judy", prop: null },
        { id: "mina", mark: "northC", pose: "sit_listen", expr: "happy", face: "judy", prop: null },
        { id: "bookkeeper", mark: "northR", pose: "sit_listen", expr: "happy", face: "judy", prop: "ledger" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Our bilingual 7-Part Change Message goes out in Chinese and Korean: what broke, what's decided, what's still open, who sees the log—deleted 3 months after the test—what we don't know yet, how to raise concerns safely, and our 1-hour review stop!",
      ttsText: "Our bilingual Seven-Part Change Message goes out in Chinese and Korean! <short pause> What broke, what's fixed, what's open, strict privacy limits, unknowns, safe concern routes, and our one-hour review stop!",
      voiceStyle: "crisp energetic rollout, lively rhythmic cadence, confident upbeat landing",
      cam: { type: "board", target: "judy", other: null, side: 1, dist: 3.0 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "SEVEN-PART BILINGUAL CHANGE MESSAGE",
        badge: "PRIVACY ≠ SECRECY · BILINGUAL LOG",
        accent: "#2f5d8a",
        layout: "bullets",
        bullets: [
          "1–2. Problem & Decided: 1 shared log replaces chat; paid on payday",
          "3. Still Open: Log layout open for Mina & team feedback by Friday",
          "4. Privacy: Dates/approvals only; test team only; deleted 3 mo after",
          "5–7. Unknowns, Zero-Retaliation Voice Route & +1h/wk Redesign Stop"
        ],
        footer: "Oreg et al. (2011): Treat resistance as design data — separate fixed from open"
      },
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep08-b07",
      scene: "accountingOffice",
      mood: "morning",
      hud: {
        week: "Week 16 · Control Dashboard",
        cash: "9-Line Management Dashboard",
        minaHours: "7 / 10h Leading",
        concept: "Leading vs. Lagging Lines"
      },
      cast: [
        { id: "bookkeeper", mark: "standBoard", pose: "point", expr: "happy", face: "camera", prop: "ledger" },
        { id: "judy", mark: "guestSeat", pose: "sit_listen", expr: "surprised", face: "bookkeeper", prop: null },
        { id: "profWu", mark: "standSide", pose: "listen", expr: "happy", face: "bookkeeper", prop: null }
      ],
      speaker: "bookkeeper",
      speakerLabel: "Bookkeeper (Finance)",
      line: "Week 16 turns every Risk Register row into our 9-Line Management Dashboard! Triggers become Action Thresholds, Stop Conditions become Stop Lines—and every number is tagged Known, Invented, or Unknown!",
      ttsText: "Week Sixteen turns every Risk Register row into our Nine-Line Management Dashboard! <short pause> Triggers become Action Thresholds, Stop Conditions become Stop Lines, and every number is tagged Known, Invented, or Unknown!",
      voiceStyle: "crisp analytical pride, brisk energetic cadence, sharp clarity on data tags",
      cam: { type: "board", target: "bookkeeper", other: null, side: 1, dist: 2.9 },
      sfx: "positive-chime",
      bgm: "tech-focus",
      board: {
        title: "WEEK 16 · 9-LINE DASHBOARD (BACK-TEST TW8 MON)",
        badge: "CAUGHT CRISIS 1 WEEK EARLY!",
        accent: "#d97706",
        layout: "table",
        headers: ["Dashboard Line", "Type", "TW8 Monday", "Action / Stop Line"],
        rows: [
          ["Cash if 1 wk late", "Leading", "NT$110K (<130K!)", "ACT NOW! Stop <NT$100K"],
          ["Days no pay confirm", "Leading", "Day 23 since G1", "Day 25 call; >7d late stop"],
          ["Photo plan / Permit", "Leading", "Due 48h / Confirmed", "Sev-5 STOP if missing!"],
          ["Mina / Backup / Talks", "Lead+Learn", "7/10h · Backup 0 · 2 talks (0 signed)", "Run backup at 9h; >10h cap"]
        ],
        footer: "6-Step Control Loop: Promise → Decision → Data → Owner → Action → Review"
      },
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep08-b08",
      scene: "accountingOffice",
      mood: "morning",
      hud: {
        week: "Week 16 · TW8 Monday Back-Test",
        cash: "NT$110K Forecast < NT$130K!",
        minaHours: "7 / 10h Test",
        concept: "Preventing Crisis Early"
      },
      cast: [
        { id: "bookkeeper", mark: "bookSeat", pose: "sit_talk", expr: "proud", face: "judy", prop: "ledger" },
        { id: "judy", mark: "guestSeat", pose: "sit_talk", expr: "surprised", face: "bookkeeper", prop: null },
        { id: "profWu", mark: "standSide", pose: "nod", expr: "happy", face: "judy", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Wait—rewind to Monday of Test Week 8! If we had checked this dashboard 1 week BEFORE Game 1 payment was due, the NT$110,000 late-cash forecast would have flashed yellow a full week early—preventing the whole payday crisis!",
      ttsText: "Wait, rewind to Monday of Test Week Eight! <short pause> Checking this dashboard a week early would have flashed yellow at one hundred ten thousand, preventing our whole payday crisis!",
      voiceStyle: "electric eureka realization, brisk rising wonder, sharp joyful discovery",
      cam: { type: "two", target: "judy", other: "bookkeeper", side: -1, dist: 2.2 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep08-b09",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 16 · Blameless Control",
        cash: "Enabling Formalization",
        minaHours: "Check Silence Too!",
        concept: "5-Move Review & No AI Stops"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "pointup", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "seat2", pose: "sit_listen", expr: "happy", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Run every Monday review as a 5-Move Blameless Conversation—and ALWAYS ask what a 'clean' green dashboard might hide: silence and metric gaming! And remember: AI may draft summaries, but a human ALWAYS owns a stop line!",
      ttsText: "Run every Monday review as a Five-Move Blameless Conversation, <short pause> and always ask what a green dashboard hides: silence and gaming! Remember: a human always owns a stop line!",
      voiceStyle: "emphatic brisk mentor wisdom, lively dynamic stress on silence, gaming, and human",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep08-b10",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Weeks 15–16 · Checkpoint 1",
        cash: "Risk & Control Check",
        minaHours: "7 / 10h Test",
        concept: "Severity-5 & Dashboard Control"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_think", expr: "thinking", face: "camera", prop: "folder" },
        { id: "bookkeeper", mark: "northR", pose: "sit_listen", expr: "serious", face: "judy", prop: "ledger" },
        { id: "mina", mark: "southL", pose: "sit_listen", expr: "neutral", face: "judy", prop: "clipboard" }
      ],
      speaker: "narrator",
      speakerLabel: "Decision Pause",
      line: "2 subtle traps appear in Risk & Control: low-likelihood Severity-5 risks and 'all-green' dashboards. How should Judy's team use the Risk Register and Monday Dashboard?",
      ttsText: "Two subtle traps appear in Risk and Control: rare Severity-Five events and all-green dashboards. <short pause> How should Judy's team run their Risk Register and Monday Dashboard?",
      voiceStyle: "engaged Socratic prompt, brisk clear rise",
      cam: { type: "wide", target: "judy", other: null, side: 1, dist: 3.1 },
      sfx: "question-rise",
      bgm: "reflection",
      duration: 7.4,
      checkpoint: {
        id: "ep08-cp1",
        kind: "choice",
        badge: "CHECKPOINT 1 · WEEKS 15–16 RISK & CONTROL",
        title: "Severity-5 Stop Rules & The TW8 Monday Back-Test",
        prompt: "Unapproved photo posting scores 2 × 5 = 10 (lower than late payment's 16), and on TW8 Monday bank cash is still NT$130K—yet the 1-week-late forecast shows NT$110K. What is the right control response?",
        options: [
          {
            id: "a",
            label: "Wait to worry about photos because 10 is lower than 16, and ignore the NT$110K forecast since today's bank balance is still NT$130K.",
            isBest: false,
            feedback: "Double failure! Ignoring Severity-5 risks invites irreversible legal or consent harm, and waiting until lagging bank cash crashes destroys the whole purpose of a leading dashboard!",
            outcomeTag: "Lagging Blindness"
          },
          {
            id: "b",
            label: "Keep a mandatory Severity-5 stop rule on unapproved photos regardless of score, act on the leading NT$110K forecast a week early (call the Home Team & test deposits), and check for silent concerns in Monday's blameless review.",
            isBest: true,
            feedback: "Text-book control mastery! Severity-5 events always carry hard stop rules, leading indicators buy precious time before payday, and blameless reviews surface hidden silence before it turns into burnout or gaming.",
            outcomeTag: "Control Mastery"
          },
          {
            id: "c",
            label: "Let an automated AI dashboard monitor emails and freeze all company bookings whenever any line turns yellow.",
            isBest: false,
            feedback: "Never hand a stop line to automation! AI can summarize inputs, but a named human owner must verify real bank records, weigh context, and bear accountability for pausing work.",
            outcomeTag: "AI Governance Trap"
          }
        ],
        takeaway: "Severity-5 risks never get averaged away, leading lines catch cash crunches a full week early, and human owners—never AI—hold the stop line."
      }
    },
    {
      id: "ep08-b11",
      scene: "meetingRoom",
      mood: "morning",
      hud: {
        week: "Week 17 · End of 12-Week Test",
        cash: "NT$230K → NT$150K Base",
        minaHours: "14/14 Photos Approved",
        concept: "TW12 Dashboard Results"
      },
      cast: [
        { id: "judy", mark: "standBoard", pose: "point", expr: "proud", face: "camera", prop: null },
        { id: "bookkeeper", mark: "northL", pose: "sit_listen", expr: "happy", face: "judy", prop: "ledger" },
        { id: "mina", mark: "northC", pose: "sit_listen", expr: "happy", face: "judy", prop: "clipboard" },
        { id: "liaison", mark: "northR", pose: "sit_listen", expr: "proud", face: "judy", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Test Week 12 is complete! Game 1 paid on Day 65, Game 2 paid 1 day early on Day 85, 14 of 14 photos had written approval, our performer will return if rules hold—and ending cash is NT$230,000, giving us a NT$150,000 planning base!",
      ttsText: "Test Week Twelve is complete! <short pause> Game Two paid a day early, fourteen of fourteen photos had written approval, our performer will return if rules hold, and cash sits at two hundred thirty thousand!",
      voiceStyle: "celebratory crisp milestone recap, bright energetic lift, warm satisfaction",
      cam: { type: "board", target: "judy", other: null, side: 1, dist: 3.1 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "WEEK 17 · END-OF-TEST DASHBOARD (DAY 84)",
        badge: "12-WEEK OPTION A TRIAL COMPLETE",
        accent: "#2d8a68",
        layout: "metrics",
        metrics: [
          { label: "Ending Cash", value: "NT$230K", sub: "NT$150K planning base (Floor 100K)", tone: "ok" },
          { label: "Payments", value: "G1 d65 · G2 d85", sub: "G1 8d late; G2 1d early!", tone: "info" },
          { label: "Photo Consent", value: "14 / 14", sub: "100% written approval kept", tone: "ok" },
          { label: "Performer & Teams", value: "Return OK", sub: "2nd team 45d; 3rd waits sponsor", tone: "warn" }
        ],
        footer: "Now comes the big strategic choice: Option A, Option B, or Option C?"
      },
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep08-b12",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 17 · Advisory Showdown",
        cash: "NT$150K Planning Base",
        minaHours: "Same Facts · 2 Choices",
        concept: "5 Criteria & Whole Systems"
      },
      cast: [
        { id: "profWu", mark: "standCorner", pose: "talk", expr: "happy", face: "judy", prop: null },
        { id: "judy", mark: "headL", pose: "sit_talk", expr: "proud", face: "bookkeeper", prop: "folder" },
        { id: "bookkeeper", mark: "headR", pose: "sit_talk", expr: "serious", face: "judy", prop: "ledger" },
        { id: "mina", mark: "southC", pose: "sit_listen", expr: "thinking", face: "judy", prop: "clipboard" }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Here is the true beauty of strategic management! Reading the EXACT same dashboard across all 5 Criteria—Target, Value, Capability, Revenue Model, and People & Risk—2 smart teams reach opposite answers!",
      ttsText: "Here is the beauty of strategy! <short pause> Reading the exact same dashboard across all Five Criteria: Target, Value, Capability, Revenue Model, and People and Risk, two smart teams reach opposite answers!",
      voiceStyle: "animated intellectually excited professor, brisk emphatic rhythm",
      cam: { type: "wide", target: "profWu", other: null, side: 1, dist: 3.4 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      board: {
        title: "ONE DASHBOARD · TWO DEFENSIBLE CHOICES",
        badge: "5 CRITERIA · 4 STAGED GATES",
        accent: "#6b46c1",
        layout: "split",
        left: {
          heading: "Staged Option A (Expansion)",
          items: [
            "Cap at 3 teams + 50% deposit (NT$30K)",
            "Train 2nd coordinator in 8 weeks",
            "4 Gates: Customer, Capacity, Cash, Learning",
            "Dissent: 2 late payers could breach!"
          ]
        },
        right: {
          heading: "Option C (Content Return)",
          items: [
            "Pause appearances for 6 months",
            "Assume 45-day terms stay normal",
            "Return Mina's hours to content/ads",
            "Zero cash-gap squeeze; steady ROE"
          ]
        },
        footer: "Option B (Boutique Advisory) lacks a verified client — Sensitivity Check tests 1 assumption at a time!"
      },
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep08-b13",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 17 · Staged Option A",
        cash: "50% Deposit · Cap 3 Teams",
        minaHours: "Train 2nd Coordinator",
        concept: "4 Staged Gates + Dissent Box"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_point", expr: "proud", face: "bookkeeper", prop: "folder" },
        { id: "bookkeeper", mark: "headR", pose: "sit_listen", expr: "thinking", face: "judy", prop: "ledger" },
        { id: "mina", mark: "southC", pose: "sit_listen", expr: "happy", face: "judy", prop: "clipboard" }
      ],
      speaker: "judy",
      speakerLabel: "Judy (Advocating Staged Option A)",
      line: "If we choose Staged Option A, we never leap blindly! Cap at 3 teams with 50% deposits, train a 2nd coordinator in 8 weeks, enforce 4 Staged Gates—Customer, Capacity, Cash & Quality, and Learning—plus an honest Dissent Box!",
      ttsText: "If we pick Staged Option A, we cap at three teams with fifty-percent deposits and a second coordinator, <short pause> gated on Customer, Capacity, Cash and Quality, and Learning, plus an honest Dissent Box!",
      voiceStyle: "confident disciplined executive conviction, crisp brisk listing, strong clear finish",
      cam: { type: "ots", target: "judy", other: "bookkeeper", side: 1, dist: 2.3 },
      sfx: "positive-chime",
      bgm: "tech-focus",
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep08-b14",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 17 · Option C & Sensitivity",
        cash: "Vary 1 Assumption at a Time",
        minaHours: "Return to Content?",
        concept: "Option C & Sensitivity Check"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "thinking", face: "bookkeeper", prop: "folder" },
        { id: "bookkeeper", mark: "headR", pose: "sit_point", expr: "serious", face: "judy", prop: "ledger" },
        { id: "mina", mark: "southC", pose: "sit_listen", expr: "thinking", face: "bookkeeper", prop: "clipboard" }
      ],
      speaker: "bookkeeper",
      speakerLabel: "Bookkeeper (Testing Option C)",
      line: "And if 45-day terms become normal and we can't train a 2nd coordinator this year, Option C wins: pause appearances for 6 months, avoid the cash trap, and return Mina's hours to content. One Sensitivity Check flips the whole recommendation!",
      ttsText: "And if forty-five-day terms stay normal and no second coordinator is trained, Option C wins! <short pause> Pause shows for six months and avoid the cash trap. One Sensitivity Check flips the whole choice!",
      voiceStyle: "sharp balanced counterfactual reasoning, crisp tempo, clean vocal stress on Sensitivity Check",
      cam: { type: "ots", target: "bookkeeper", other: "judy", side: -1, dist: 2.3 },
      sfx: "soft-pop",
      bgm: "tech-focus",
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep08-b15",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 17 · Checkpoint 2",
        cash: "NT$150K Planning Base",
        minaHours: "4 Staged Gates",
        concept: "Defend the Final Crossroads"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_think", expr: "thinking", face: "camera", prop: "folder" },
        { id: "bookkeeper", mark: "headR", pose: "sit_listen", expr: "serious", face: "judy", prop: "ledger" },
        { id: "mina", mark: "southC", pose: "sit_listen", expr: "thinking", face: "judy", prop: "clipboard" }
      ],
      speaker: "narrator",
      speakerLabel: "Advisory Board Vote",
      line: "2 thoughtful teams read identical End-of-Test facts and disagree on Option A versus Option C. What separates a rigorous Final Decision Memo from wishful thinking?",
      ttsText: "Two smart teams read the exact same facts and disagree on Option A versus Option C. <short pause> What separates a rigorous Final Decision Memo from wishful thinking?",
      voiceStyle: "focused capstone challenge, crisp rising pitch",
      cam: { type: "wide", target: "judy", other: null, side: 1, dist: 3.2 },
      sfx: "question-rise",
      bgm: "reflection",
      duration: 7.4,
      checkpoint: {
        id: "ep08-cp2",
        kind: "choice",
        badge: "CHECKPOINT 2 · WEEK 17 FINAL CROSSROADS",
        title: "Staged Option A vs. Option C — How Do You Defend a Choice?",
        prompt: "You must write a 7-Part Final Decision Memo comparing Options A, B, and C across all Five Criteria. Which defense meets Week 17's executive standard?",
        options: [
          {
            id: "a",
            label: "Hide the counterarguments so the board feels confident, and commit to 10 pro teams immediately to maximize top-line growth.",
            isBest: false,
            feedback: "Dangerous escalation! Hiding risks eliminates the Dissent Box, and leaping straight to 10 teams without deposits or a 2nd coordinator shatters both Mina's cap and the NT$100K cash floor.",
            outcomeTag: "Wishful Leap"
          },
          {
            id: "b",
            label: "State the choice with explicit conditions (e.g., Staged Option A capped at 3 teams, 50% deposit, 8-week backup training), test one assumption at a time (Sensitivity Check), include an honest Dissent Box, and set 4 Staged Gates & Stop Signals.",
            isBest: true,
            feedback: "Executive gold standard! A recommendation is never a slogan—it is a whole-system choice with conditions, clear assumptions, an honest Dissent Box, and pre-agreed stop signals so the firm adapts cleanly.",
            outcomeTag: "Capstone Mastery"
          },
          {
            id: "c",
            label: "Pick Option B (Boutique Advisory) because it scored highest back in Week 3's initial matrix before the 12-week test started.",
            isBest: false,
            feedback: "Watch out for outdated assumptions! By Week 17, the team still has zero verified advisory buyers for Option B—ignoring 12 weeks of real test data breaks the PDCA loop.",
            outcomeTag: "Stale Data Trap"
          }
        ],
        takeaway: "Good strategy never pretends uncertainty is gone: state your conditions, compare all Five Criteria, write an honest Dissent Box, and commit in stages."
      }
    },
    {
      id: "ep08-b16",
      scene: "accountingOffice",
      mood: "day",
      hud: {
        week: "Week 18 · Company Blueprint",
        cash: "6 Parts + Data Appendix",
        minaHours: "4-Line Strips",
        concept: "3 Kinds of Enabling Rules"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "happy", face: "camera", prop: null },
        { id: "bookkeeper", mark: "bookSeat", pose: "sit_listen", expr: "proud", face: "profWu", prop: "ledger" },
        { id: "judy", mark: "guestSeat", pose: "sit_listen", expr: "proud", face: "profWu", prop: "folder" }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Week 18 puts all 17 weekly artifacts into ONE 6-Part Company Blueprint plus a Data Appendix! Every part uses a 4-line strip—and clearly divides Non-Negotiable Safeguards, Discretion Within a Range, and Escalation!",
      ttsText: "Week Eighteen unites every artifact into one Six-Part Company Blueprint plus a Data Appendix! <short pause> Each part divides Non-Negotiable Safeguards, Discretion Within a Range, and Escalation!",
      voiceStyle: "crisp clear capstone structure, energetic upbeat pace, proud vocal polish",
      cam: { type: "board", target: "profWu", other: null, side: 1, dist: 2.9 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "WEEK 18 · SIX-PART COMPANY BLUEPRINT",
        badge: "EACH PART = 4-LINE STRIP",
        accent: "#2f5d8a",
        layout: "table",
        headers: ["Blueprint Part", "Enabling Rule Example", "Rule Tier"],
        rows: [
          ["1–2. Core & Customers", "Staged Option A (3 teams) + local checks", "Core vs. Edge"],
          ["3. Capability & Ops", "Mina moves rehearsal inside game dates", "Discretion"],
          ["4. Revenue & Cash", "≥130K approve · 100–130K ask · <100K stop", "3-Tier Check"],
          ["5–6. People & Risk", "Written photo consent · 12h rest · 100K floor", "SAFEGUARD!"]
        ],
        footer: "4-Line Strip: Decision/Rule · Owner · Facts & Assumptions · Review Trigger (+ Data Appendix)"
      },
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep08-b17",
      scene: "accountingOffice",
      mood: "day",
      hud: {
        week: "Week 18 · Bookkeeper Cash Check",
        cash: "145K OK · 110K Ask · 75K Stop",
        minaHours: "Zero Founder Bottleneck!",
        concept: "3-Tier Booking Rule"
      },
      cast: [
        { id: "bookkeeper", mark: "bookSeat", pose: "sit_point", expr: "proud", face: "judy", prop: "ledger" },
        { id: "judy", mark: "guestSeat", pose: "sit_talk", expr: "happy", face: "bookkeeper", prop: "folder" }
      ],
      speaker: "bookkeeper",
      speakerLabel: "Bookkeeper (Finance)",
      line: "Watch our 3-tier cash check handle 3 bookings in 1 week! Monday leaves NT$145,000—I approve it alone. Wednesday leaves NT$110,000—I escalate to Judy. Friday drops to NT$75,000 without a deposit—I decline automatically!",
      ttsText: "Watch our three-tier cash check handle three bookings in one week! <short pause> Monday leaves one hundred forty-five thousand, I approve alone! Wednesday leaves one hundred ten, I ask Judy! Friday hits seventy-five, auto-declined!",
      voiceStyle: "snappy joyful efficiency, lively brisk tempo across Monday Wednesday Friday",
      cam: { type: "medium", target: "bookkeeper", other: null, side: 1, dist: 2.0 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep08-b18",
      scene: "judyOffice",
      mood: "morning",
      hud: {
        week: "Week 18 · The Inheritance Test",
        cash: "Judy Steps Away!",
        minaHours: "Incoming Manager Steps In",
        concept: "Can Someone Else Run It?"
      },
      cast: [
        { id: "newMgr", mark: "deskSeat", pose: "sit_talk", expr: "happy", face: "judy", prop: "folder" },
        { id: "judy", mark: "doorway", pose: "raise", expr: "proud", face: "newMgr", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy (Stepping Away)",
      line: "Now for the ultimate moment—the Inheritance Test! I'm turning off my phone and walking out the door. You've never run this company before: take our 6-Part Blueprint and handle a Normal Day and a Difficult Day without calling me!",
      ttsText: "Now for the ultimate moment, the Inheritance Test! <short pause> I'm turning off my phone and walking out the door. Take our Six-Part Blueprint and run a Normal Day and a Difficult Day without calling me!",
      voiceStyle: "warm proud passing-the-torch energy, brisk playful challenge, uplifting pitch",
      cam: { type: "two", target: "judy", other: "newMgr", side: 1, dist: 2.6 },
      sfx: "clean-whoosh",
      bgm: "warm-classroom",
      board: {
        title: "THE INHERITANCE TEST · JUDY STEPS AWAY",
        badge: "ZERO CALLS TO FOUNDER!",
        accent: "#2d8a68",
        layout: "split",
        left: {
          heading: "Normal Day Test",
          items: [
            "Team confirms game time",
            "Requests 2 extra sponsor photos",
            "Checks Part 3 & Part 6 Safeguard",
            "Asks Performer first — PASS!"
          ]
        },
        right: {
          heading: "Difficult Day Test",
          items: [
            "Promo breaks 12-hour rest rule!",
            "Home Team payment 9 days late!",
            "Refuses promo + pauses bookings",
            "Catches 1 hidden gap in Mina's phone!"
          ]
        },
        footer: "Result of an Inheritance Test = a list of gaps to fix, NEVER a vanity score!"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep08-b19",
      scene: "judyOffice",
      mood: "day",
      hud: {
        week: "Week 18 · Normal Day Test",
        cash: "NT$150K Base",
        minaHours: "Zero Calls to Judy!",
        concept: "Safeguard Applied Cleanly"
      },
      cast: [
        { id: "newMgr", mark: "deskSeat", pose: "sit_point", expr: "proud", face: "liaison", prop: "folder" },
        { id: "liaison", mark: "guestL", pose: "sit_listen", expr: "happy", face: "newMgr", prop: "clipboard" }
      ],
      speaker: "newMgr",
      speakerLabel: "Incoming Manager",
      line: "Normal Day check: a club emailed confirming game time and asking for 2 extra sponsor photos. Part 3 covers confirmation, and Part 6 says written photo approval is non-negotiable—so Liaison, please check with our performer in Korean first! Zero calls to Judy!",
      ttsText: "Normal Day check! A club asks for two extra sponsor photos. <short pause> Part Six says written photo approval is non-negotiable, so Liaison, please check with our performer first! Zero calls to Judy!",
      voiceStyle: "calm crisp executive mastery, brisk confident flow, upbeat victorious finish",
      cam: { type: "two", target: "newMgr", other: "liaison", side: -1, dist: 2.2 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep08-b20",
      scene: "meetingRoom",
      mood: "dusk",
      hud: {
        week: "Week 18 · Difficult Day Test",
        cash: "Payment 9 Days Overdue!",
        minaHours: "12h Rest Violated!",
        concept: "Twin Crisis Stress Test"
      },
      cast: [
        { id: "newMgr", mark: "headL", pose: "sit_listen", expr: "serious", face: "liaison", prop: "folder" },
        { id: "liaison", mark: "northL", pose: "sit_point", expr: "worried", face: "newMgr", prop: "phone" },
        { id: "bookkeeper", mark: "northR", pose: "sit_point", expr: "serious", face: "newMgr", prop: "ledger" },
        { id: "mina", mark: "southL", pose: "sit_listen", expr: "worried", face: "newMgr", prop: "clipboard" }
      ],
      speaker: "liaison",
      speakerLabel: "Performer Liaison",
      line: "Difficult Day alert! 2 crises just landed together: the Home Team scheduled a promo event leaving less than 12 hours of rest before game day—AND Bookkeeper confirms their payment is 9 days overdue!",
      ttsText: "Difficult Day alert! Two crises just landed together: <short pause> the Home Team scheduled a promo breaking twelve-hour rest, and their payment is nine days overdue!",
      voiceStyle: "urgent crisp stress-test alarm, quickened tempo, sharp vocal lift on nine days overdue",
      cam: { type: "two", target: "liaison", other: "bookkeeper", side: 1, dist: 2.5 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      duration: 7.8,
      checkpoint: null
    },
    {
      id: "ep08-b21",
      scene: "meetingRoom",
      mood: "dusk",
      hud: {
        week: "Week 18 · Blueprint In Action",
        cash: "Stop Signal Triggered!",
        minaHours: "Logged as 'disputed'",
        concept: "Rules Hold Under Fire"
      },
      cast: [
        { id: "newMgr", mark: "headL", pose: "sit_point", expr: "proud", face: "northL", prop: "folder" },
        { id: "liaison", mark: "northL", pose: "sit_listen", expr: "happy", face: "newMgr", prop: "phone" },
        { id: "bookkeeper", mark: "northR", pose: "sit_listen", expr: "happy", face: "newMgr", prop: "ledger" },
        { id: "mina", mark: "southL", pose: "sit_listen", expr: "happy", face: "newMgr", prop: "clipboard" }
      ],
      speaker: "newMgr",
      speakerLabel: "Incoming Manager",
      line: "No panic—the blueprint answers both! Part 5 protects the performer's refusal on 12-hour rest, Part 4 triggers an automatic booking stop past 7 days overdue, I log both as 'disputed' in the Decision Log, and escalate ONLY the long-term client relationship to Judy!",
      ttsText: "No panic! Part Five protects the performer's refusal on rest. <short pause> Part Four stops new bookings past seven days overdue. I log both as disputed and escalate only the relationship shift to Judy!",
      voiceStyle: "cool composed command, brisk crisp authority, triumphant certainty",
      cam: { type: "medium", target: "newMgr", other: null, side: 1, dist: 2.1 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep08-b22",
      scene: "meetingRoom",
      mood: "dusk",
      hud: {
        week: "Week 18 · Hidden Gap Found!",
        cash: "1 Dependency Caught",
        minaHours: "In Mina's Phone!",
        concept: "Gaps, Not Vanity Scores"
      },
      cast: [
        { id: "newMgr", mark: "headL", pose: "sit_talk", expr: "surprised", face: "mina", prop: "folder" },
        { id: "mina", mark: "southL", pose: "sit_worried", expr: "surprised", face: "newMgr", prop: "phone" },
        { id: "liaison", mark: "northL", pose: "sit_listen", expr: "thinking", face: "mina", prop: null },
        { id: "bookkeeper", mark: "northR", pose: "sit_listen", expr: "thinking", face: "mina", prop: "ledger" }
      ],
      speaker: "newMgr",
      speakerLabel: "Incoming Manager",
      line: "Wait—I hit 1 snag! Who at the Home Team has final authority to approve schedule changes? I searched all 6 parts of the blueprint, and that contact still lives ONLY inside Mina's phone!",
      ttsText: "Hold on, I hit one real snag! <short pause> Who at the Home Team approves schedule changes? I searched all six parts of the blueprint... <short pause> and that contact still lives only inside Mina's phone!",
      voiceStyle: "sharp detective discovery, brisk playful surprise, punchy reveal on Mina's phone",
      cam: { type: "two", target: "newMgr", other: "mina", side: -1, dist: 2.3 },
      sfx: "digital-glitch",
      bgm: "tech-focus",
      duration: 8.0,
      checkpoint: null
    },
    {
      id: "ep08-b23",
      scene: "meetingRoom",
      mood: "morning",
      hud: {
        week: "Week 18 · Gap Fixed & Re-Tested",
        cash: "Partner Approver List Added",
        minaHours: "Inheritance Test PASSED!",
        concept: "True Organizational Capability"
      },
      cast: [
        { id: "judy", mark: "headR", pose: "sit_talk", expr: "happy", face: "newMgr", prop: null },
        { id: "newMgr", mark: "headL", pose: "sit_talk", expr: "proud", face: "judy", prop: "folder" },
        { id: "mina", mark: "southL", pose: "sit_point", expr: "happy", face: "judy", prop: "clipboard" },
        { id: "liaison", mark: "northL", pose: "sit_listen", expr: "proud", face: "judy", prop: null },
        { id: "bookkeeper", mark: "northR", pose: "sit_listen", expr: "proud", face: "judy", prop: "ledger" }
      ],
      speaker: "mina",
      speakerLabel: "Mina (Operations)",
      line: "Caught it! We just added a written Partner Approver List to Part 5—owned by me and updated every season—and re-ran the test cleanly. That's the secret: an inheritance test returns a list of gaps to fix, never a vanity score!",
      ttsText: "Caught it! We added a written Partner Approver List to Part Five and re-ran the test cleanly! <short pause> An inheritance test gives you a list of gaps to fix, never a vanity score!",
      voiceStyle: "warm triumphant teamwork, bright upbeat energy, crisp memorable finish",
      cam: { type: "wide", target: "mina", other: null, side: 1, dist: 3.3 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep08-b24",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "CM108G Complete · W01–W18",
        cash: "POLC × PDCA × 5 Functions",
        minaHours: "One Person → A Company",
        concept: "Complete Management Arc"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "raise", expr: "proud", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "happy", face: "profWu", prop: null },
        { id: "mina", mark: "seat2", pose: "sit_listen", expr: "happy", face: "profWu", prop: null },
        { id: "liaison", mark: "seat3", pose: "sit_listen", expr: "happy", face: "profWu", prop: null },
        { id: "bookkeeper", mark: "seat4", pose: "sit_listen", expr: "happy", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "18 weeks across POLC (Planning, Organizing, Leading, Controlling), PDCA (Plan, Do, Check, Act), and all 5 functions—Operations, Marketing, HR, R&D, and Finance! A real company isn't one hero who knows everything—it's clear promises, fair rules, and systems anyone can inherit! Go build something worth inheriting!",
      ttsText: "Eighteen weeks across Planning, Organizing, Leading, Controlling, Plan-Do-Check-Act, and Operations, Marketing, H-R, R-and-D, and Finance! <short pause> A real company runs on clear promises, fair rules, and systems anyone can inherit!",
      voiceStyle: "stirring grand finale synthesis, lively joyful warmth, strong resonant cadence",
      cam: { type: "board", target: "profWu", other: null, side: 1, dist: 3.2 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "CM108G COMPLETE · ONE PERSON TO A COMPANY",
        badge: "POLC · PDCA · OPS · MKT · HR · R&D · FIN",
        accent: "#2d8a68",
        layout: "table",
        headers: ["Phase", "Episodes", "POLC · PDCA", "Core Transformation"],
        rows: [
          ["Foundation & Plan", "Ep 1–3 (W01–07)", "P · O · Plan→Do", "Facts → Goals → 44h Peak → VRIO"],
          ["Org & Protocols", "Ep 4 (W08–10)", "O · L · Do→Check", "6-Role Chart → RACI → Decision Log"],
          ["Ops, Mkt & Cash", "Ep 5–6 (W11–13)", "C · P · Do→Check", "Blueprint → 8 Roles → Cash Calendar"],
          ["People & Blueprint", "Ep 7–8 (W14–18)", "L · C · Check→Act", "Face-Off → Dashboard → Inheritance!"]
        ],
        footer: "Practice scenario invented for teaching around public records — never judging real individuals"
      },
      duration: 9.6,
      checkpoint: null
    },
    {
      id: "ep08-b25",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "CM108G · Series Complete!",
        cash: "Export Your Study Notes",
        minaHours: "Thank You for Watching!",
        concept: "From One Person to a Company"
      },
      cast: [
        { id: "profWu", mark: "frontL", pose: "cheer", expr: "happy", face: "camera", prop: null },
        { id: "judy", mark: "frontR", pose: "cheer", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "I'm Professor Sonic Wu from Yuan Ze University—thank you for joining Become Judy!",
      ttsText: "I'm Professor Sonic Wu from Yuan Ze University. <short pause> Thank you for joining Become Judy!",
      voiceStyle: "warm proud heartfelt farewell, bright smiling pitch lift at the end",
      cam: { type: "two", target: "profWu", other: "judy", side: 1, dist: 2.5 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 5.4,
      checkpoint: null
    }
  ]
};
