export default {
  id: "ep04",
  number: 4,
  title: "The 9:00 a.m. Clash & The Leaked Teaser",
  zhTitle: "第 4 集｜九點排練衝突與外流預告",
  weeks: "Weeks 8–10",
  polc: ["O", "L", "C"],
  pdca: "Do (Check → Act)",
  businessFunc: "HR",
  durationEstSec: 206,
  summary:
    "Judy's new 6-role org chart absorbs a 9:00 a.m. rehearsal clash cleanly—until a midterm audit catches scope creep and a Sunday 20:15 sponsor leak tests RACI and the Decision Log while Judy is in Seoul.",
  learningGoals: [
    "Design a 6-role organization chart with structural independence (Performer Liaison reporting to Judy, not Mina)",
    "Run a Midterm Fact Check to expose scope creep, over-claims, and chart-vs.-message-path gaps",
    "Apply RACI (strictly one A per row), Say-Back Checks, and an append-only 5-status Decision Log under cross-border crisis"
  ],
  realWorldMirror: {
    title: "Spain's Urda High-Speed Rail Collision (Oct 28, 2026)",
    body:
      "When automatic LZB protection failed in Spain, confirming words ('normal running') instead of reality and treating emergency calls as 'received' without a decision owner cost 69 lives—showing why 'confirmed' never equals 'understood'."
  },
  chapters: [
    { id: "ch1", title: "1. The 6-Role Org Chart", beatIndex: 0 },
    { id: "ch2", title: "2. The 9:00 a.m. Rehearsal Clash", beatIndex: 4 },
    { id: "ch3", title: "3. Midterm Audit & Seoul Distance", beatIndex: 9 },
    { id: "ch4", title: "4. The 15:00 Typo & Sunday 20:15 Crisis", beatIndex: 13 },
    { id: "ch5", title: "5. RACI, Decision Log & Urda Rail", beatIndex: 17 }
  ],
  beats: [
    {
      id: "ep04-b01",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Week 8 · Test W4",
        cash: "NT$180K",
        minaHours: "40 / 40h Peak",
        concept: "Organization Design"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "talk", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Test Week 4! Game 1 is set for Saturday, October 31, 2026, and the fever drill taught Judy a huge lesson: one coordinator cannot hold everything. Welcome to Organization Design—how a team processes exceptions without breaking!",
      ttsText: "Test Week four! Game one is set for Saturday, October thirty-first, twenty twenty-six! <short pause> After that fever drill, Judy knows one coordinator cannot hold everything. Let's build a real organization chart!",
      voiceStyle: "brisk exciting opener, lively rising pitch, energetic classroom momentum",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "EPISODE 4 · WEEKS 8–10",
        badge: "POLC: O · L · C",
        accent: "#2f5d8a",
        layout: "bullets",
        bullets: [
          "Week 8: 6-role org chart, structural independence & 09:00 clash",
          "Week 9: Midterm audit catching scope creep & direct DMs",
          "Week 10: Thursday say-back check catching a 15:00 typo",
          "Week 10: Sunday 20:15 teaser leak, RACI & Spain's Urda rail mirror"
        ],
        footer: "From informal chat to a communication protocol that holds under fire"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep04-b02",
      scene: "meetingRoom",
      mood: "morning",
      hud: {
        week: "Test W4 · New Team",
        cash: "NT$180K",
        minaHours: "6-Role Chart",
        concept: "3 Direct Reports"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_talk", expr: "proud", face: "liaison", prop: "folder" },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "happy", face: "judy", prop: "clipboard" },
        { id: "liaison", mark: "northC", pose: "sit_listen", expr: "happy", face: "judy", prop: null },
        { id: "bookkeeper", mark: "northR", pose: "sit_listen", expr: "neutral", face: "judy", prop: "ledger" },
        { id: "interpreter", mark: "southL", pose: "sit_listen", expr: "happy", face: "judy", prop: null },
        { id: "performer", mark: "southR", pose: "sit_listen", expr: "happy", face: "judy", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Meet our formal six-role Option A team! Three direct reports answer to me: Mina runs operations, our new Korean-speaking Performer Liaison guards performer welfare, and our part-time Bookkeeper guards cash—alongside our freelance Interpreter and contracted Performer!",
      ttsText: "Meet our six-role team! Three direct reports answer to me: <short pause> Mina runs ops, our Korean-speaking Performer Liaison guards welfare, and our Bookkeeper guards cash—plus our Interpreter and contracted Performer!",
      voiceStyle: "warm confident introductions, upbeat clear rhythm, proud founder tone",
      cam: { type: "establishing", target: "judy", other: null, side: 1, dist: 4.0 },
      sfx: "clean-whoosh",
      bgm: "warm-classroom",
      board: {
        title: "WEEK 8 · 6-ROLE OPTION A ORG CHART",
        badge: "STRUCTURAL INDEPENDENCE",
        accent: "#2d8a68",
        layout: "table",
        headers: ["Role", "Reports To", "Core Responsibility"],
        rows: [
          ["Mina (Coordinator)", "Judy", "Schedules, logistics, ≤NT$5K travel"],
          ["Performer Liaison (PT)", "Judy (NOT Mina!)", "Korean care, rest & consent voice"],
          ["Bookkeeper (PT)", "Judy", "Invoices, bank log, NT$100K floor"],
          ["Interpreter / Performer", "Freelance / Contract", "Bilingual check / NOT an employee"]
        ],
        footer: "Write the work before inventing titles—separate who schedules from who hears concerns!"
      },
      duration: 9.4,
      checkpoint: null
    },
    {
      id: "ep04-b03",
      scene: "meetingRoom",
      mood: "morning",
      hud: {
        week: "Week 8 · Design Rules",
        cash: "NT$180K",
        minaHours: "6 Design Decisions",
        concept: "Why Liaison Reports to Judy"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "liaison", mark: "northC", pose: "sit_listen", expr: "proud", face: "profWu", prop: null },
        { id: "bookkeeper", mark: "northR", pose: "sit_listen", expr: "neutral", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Organization design balances six levers: specialization, departmentalization, chain of command, span of control, centralization, and enabling formalization! That's why our Performer Liaison reports to Judy, not Mina—separating who pushes schedules from who hears safety concerns!",
      ttsText: "Org design balances six levers: specialization, grouping, chain of command, span of control, centralization, and enabling rules! <short pause> That's why the Liaison reports to Judy, not Mina—separating schedules from safety!",
      voiceStyle: "incisive crystal-clear emphasis, energetic teaching precision",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.2 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "SIX ORGANIZATION DESIGN DECISIONS",
        badge: "FLAT ≠ DECENTRALIZED",
        accent: "#2f5d8a",
        layout: "split",
        left: {
          heading: "The 6 Structural Levers",
          items: [
            "Work specialization & departmentalization",
            "Chain of command & span of control",
            "Centralization vs. decentralization",
            "Formalization (enabling, not red tape)"
          ]
        },
        right: {
          heading: "Why Flat ≠ Decentralized",
          items: [
            "3-person flat shop still chokes if 1 boss decides all",
            "Span of control depends on exception load",
            "3-layer subcontracting hides abuse & risk",
            "Real mirrors: Apple, YZU shared offices, Valve"
          ]
        },
        footer: "Good structure creates an organization that can safely say 'no'"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep04-b04",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 8 · Contingency",
        cash: "Structures Compared",
        minaHours: "Mechanistic vs Organic",
        concept: "Contingency Fit"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "talk", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "No single org chart fits every firm! Apple uses a functional structure to fuse hardware and software; Yuan Ze University uses functional central offices; Valve uses fluid project teams. Match your structure to size, strategy, and uncertainty—standardize purpose, adapt method!",
      ttsText: "No single chart fits every company! <short pause> Apple runs a functional structure, universities use functional central offices, and Valve runs project teams. Match structure to size and uncertainty—standardize purpose, adapt the method!",
      voiceStyle: "lively global perspective, crisp rhythmic comparisons, bright cadence",
      cam: { type: "medium", target: "profWu", other: null, side: -1, dist: 2.4 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep04-b05",
      scene: "minaOffice",
      mood: "dusk",
      hud: {
        week: "Test W4 · Thu 16:00",
        cash: "Game 1 in 48h!",
        minaHours: "39 / 40h",
        concept: "09:00 Rehearsal Clash"
      },
      cast: [
        { id: "mina", mark: "opsSeat", pose: "sit_phone", expr: "surprised", face: "camera", prop: "phone" }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Thursday, 4:00 p.m.—48 hours before Game 1! The home team just texted: 'Move Saturday's rehearsal from 1:00 p.m. up to 9:00 a.m.!' Hold everything—our performer lands Friday 10:30 p.m. and reaches her hotel at 11:30 p.m.!",
      ttsText: "Thursday, four p.m.—forty-eight hours before Game one! <short pause> The home team wants to move Saturday rehearsal from one p.m. up to nine a.m.! Wait—our performer reaches her hotel at eleven thirty Friday night!",
      voiceStyle: "sharp alarmed urgency, rapid clock-math stress, dramatic rise",
      cam: { type: "close", target: "mina", other: null, side: 1, dist: 1.9 },
      sfx: "digital-glitch",
      bgm: "tech-focus",
      board: {
        title: "EXCEPTION TRACE · THU 16:00 (09:00 CLASH!)",
        badge: "12-HOUR REST RED LINE",
        accent: "#c83e3b",
        layout: "table",
        headers: ["Time", "Actor", "Protocol Action"],
        rows: [
          ["Thu 16:00", "Mina", "Replies 'received, under review' (NOT 'OK'!)"],
          ["Thu 16:20", "Mina", "09:00 breaks 12h rest (23:30 + 12h = 11:30!)"],
          ["Thu 16:40", "Liaison", "Checks Performer in Korean → safe 'no'"],
          ["Thu 17:15", "Mina → Judy", "Proposes 11:30–12:30; escalates before 18:00"]
        ],
        footer: "Exception trace tests whether the org chart works in real time!"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep04-b06",
      scene: "minaOffice",
      mood: "dusk",
      hud: {
        week: "Test W4 · Thu 16:20",
        cash: "12h Rest Rule",
        minaHours: "Before 18:00 Stop",
        concept: "'Received, Under Review'"
      },
      cast: [
        { id: "mina", mark: "opsSeat", pose: "sit_type", expr: "serious", face: "camera", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Eleven-thirty p.m. plus 12 hours rest means 11:30 a.m. is the earliest legal start—9:00 a.m. cuts two and a half hours into her rest! I do NOT reply 'OK'—I reply 'received, under review', log it, and alert Judy and our Performer Liaison!",
      ttsText: "Eleven thirty at night plus twelve hours rest makes eleven thirty a.m. the earliest start—nine a.m. cuts two and a half hours into her rest! <short pause> I reply 'received, under review'—never okay—and alert Judy and the Liaison!",
      voiceStyle: "cool composed precision under pressure, crisp firm cadence",
      cam: { type: "medium", target: "mina", other: null, side: 1, dist: 2.2 },
      sfx: "soft-click",
      bgm: "tech-focus",
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep04-b07",
      scene: "liaisonOffice",
      mood: "dusk",
      hud: {
        week: "Test W4 · Thu 16:40",
        cash: "12h Rest Rule",
        minaHours: "Liaison Check",
        concept: "Safe Voice in Korean"
      },
      cast: [
        { id: "liaison", mark: "liaisonSeat", pose: "sit_phone", expr: "serious", face: "camera", prop: "phone" }
      ],
      speaker: "liaison",
      speakerLabel: "Performer Liaison",
      line: "I just spoke with our performer directly in Korean. She felt nervous saying no to the club—yet because I report to Judy, not the schedule desk, she told me honestly: 9:00 a.m. after a late flight is unsafe. She can start at 11:30!",
      ttsText: "I just checked with our performer in Korean! <short pause> She was nervous telling the club no—yet because I report to Judy and not the schedule desk, she spoke honestly: nine a.m. is unsafe, eleven thirty works!",
      voiceStyle: "calm steady advocacy, warm clear reassurance, firm resolve",
      cam: { type: "medium", target: "liaison", other: null, side: 1, dist: 2.2 },
      sfx: "soft-pop",
      bgm: "reflection",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep04-b08",
      scene: "meetingRoom",
      mood: "dusk",
      hud: {
        week: "Test W4 · Thu 17:30",
        cash: "Game 1 Rescued!",
        minaHours: "Off at 18:00!",
        concept: "72-Hour Notice Rule"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_talk", expr: "proud", face: "manager", prop: "folder" },
        { id: "manager", mark: "headR", pose: "sit_listen", expr: "neutral", face: "judy", prop: "phone" },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "happy", face: "judy", prop: "clipboard" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Mina passed the exception up before 6:00 p.m. with checked facts! We negotiate cleanly with the home team: a sharp 30-minute walk-through at 11:30 plus a 5:00 p.m. sound check! Game 1 shines—and on Monday we write a new 72-hour notice rule for schedule changes!",
      ttsText: "Mina passed the exception up before six p.m. with checked facts! <short pause> We agree on a tight thirty-minute walk-through at eleven thirty plus a five p.m. sound check! And on Monday we lock in a seventy-two-hour notice rule!",
      voiceStyle: "triumphant crisp leadership, energetic pace, buoyant upward finish",
      cam: { type: "ots", target: "judy", other: "manager", side: 1, dist: 2.6 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep04-b09",
      scene: "meetingRoom",
      mood: "morning",
      hud: {
        week: "Week 8 · Decision Check",
        cash: "Game 1 Complete!",
        minaHours: "72h Rule Proposed",
        concept: "Structural Independence"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_talk", expr: "thinking", face: "camera", prop: null },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "neutral", face: "judy", prop: "clipboard" },
        { id: "liaison", mark: "northC", pose: "sit_listen", expr: "neutral", face: "judy", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Our new org chart just passed its first fire test! Pause and check the design logic: WHY did the Performer Liaison report to Judy instead of Mina, and what turned a one-time rescue into a real system improvement?",
      ttsText: "Our brand-new org chart just passed its very first fire test! <short pause> Pause and check the design logic: why did the Performer Liaison report to Judy instead of Mina, and how did we lock in the lesson?",
      voiceStyle: "engaged thoughtful quiz energy, brisk clear intonation",
      cam: { type: "close", target: "judy", other: null, side: 1, dist: 1.9 },
      sfx: "question-rise",
      bgm: "tech-focus",
      duration: 8.2,
      checkpoint: {
        id: "ep04-cp1",
        kind: "choice",
        badge: "CHECKPOINT · WEEK 8",
        title: "Why Structural Independence & Exception Traces Matter",
        prompt:
          "During the Thursday 16:00 rehearsal clash (09:00 request vs. 12-hour rest rule), what structural design feature kept performer safety from being quietly traded away for client speed?",
        options: [
          {
            id: "a",
            label: "Putting the Performer Liaison under Mina so every scheduling and care decision stays in one streamlined chain.",
            isBest: false,
            feedback:
              "Careful! Putting welfare under the schedule-focused coordinator creates a built-in conflict of interest—making it much harder for concerns about rest or consent to surface.",
            outcomeTag: "Conflict of Interest"
          },
          {
            id: "b",
            label: "Having the Liaison report directly to Judy (separate from Mina), using 'received, under review', and adding a 72-hour notice rule afterward.",
            isBest: true,
            feedback:
              "Exactly right! Separating who pushes the clock from who hears safety concerns creates an organization that can say 'no'—and the Monday review turned a rescue into a repeatable rule.",
            outcomeTag: "Strong Org Design"
          },
          {
            id: "c",
            label: "Letting Mina say 'OK' to 09:00 first and asking the performer to sleep on the bus to keep the home team happy.",
            isBest: false,
            feedback:
              "That breaks a non-negotiable red line (12-hour rest, where travel counts as work!) and destroys procedural and informational justice.",
            outcomeTag: "Red-Line Breach"
          }
        ],
        takeaway:
          "Always separate who hears a safety/care concern from who owns the schedule—and turn every exception rescue into a written rule."
      }
    },
    {
      id: "ep04-b10",
      scene: "accountingOffice",
      mood: "day",
      hud: {
        week: "Week 9 · Test W6 Audit",
        cash: "NT$155K (After G1 Cost)",
        minaHours: "Midterm Fact Check",
        concept: "7-Step Midterm Audit"
      },
      cast: [
        { id: "bookkeeper", mark: "bookSeat", pose: "sit_point", expr: "serious", face: "mina", prop: "ledger" },
        { id: "mina", mark: "guestSeat", pose: "sit_worried", expr: "worried", face: "bookkeeper", prop: "clipboard" }
      ],
      speaker: "bookkeeper",
      speakerLabel: "Bookkeeper",
      line: "Test Week 6 Midterm Fact Check! Let's check our Claim Chain—Facts, Inferences, Open Questions, and Design—and stop over-claiming! Never treat an AI summary as a primary record, and never hide gaps under a clean chart.",
      ttsText: "Test Week six Midterm Fact Check! <short pause> Let's inspect our Claim Chain—facts, inferences, open questions, and design—without over-claiming! And never treat an AI summary as your only record.",
      voiceStyle: "crisp calm auditor tone, precise measured pacing, firm clarity",
      cam: { type: "two", target: "bookkeeper", other: "mina", side: 1, dist: 2.3 },
      sfx: "soft-click",
      bgm: "tech-focus",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep04-b11",
      scene: "accountingOffice",
      mood: "day",
      hud: {
        week: "Test W6 · 3 Gaps Found",
        cash: "NT$155K",
        minaHours: "10 / 10h Used TW3",
        concept: "Scope Creep & Direct DMs"
      },
      cast: [
        { id: "bookkeeper", mark: "standBoard", pose: "point", expr: "serious", face: "camera", prop: null },
        { id: "mina", mark: "guestSeat", pose: "sit_worried", expr: "worried", face: "bookkeeper", prop: null }
      ],
      speaker: "bookkeeper",
      speakerLabel: "Bookkeeper",
      line: "Three uncomfortable audit findings jump off the ledger! First, Scope Creep—Judy accepted one extra sponsored video in Test Week 4 despite our non-goal! Second, backup training stayed on paper. Third, most performer messages still went through Mina—and Judy DM'd the performer twice directly!",
      ttsText: "Three uncomfortable audit findings jump off the page! <short pause> First, Scope Creep—Judy took an extra sponsored video despite our non-goal. Second, backup stayed on paper. Third, Judy messaged the performer privately twice!",
      voiceStyle: "sharp serious revelation, brisk punchy list, dramatic fall on third item",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.1 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      board: {
        title: "WEEK 9 · TEST WEEK 6 MIDTERM AUDIT FINDINGS",
        badge: "CHART ≠ REAL PATH!",
        accent: "#d97706",
        layout: "table",
        headers: ["Written Plan", "What Actually Happened", "Required Fix"],
        rows: [
          ["No new sponsored videos", "1 new video accepted in TW4!", "Written exception sign-off"],
          ["Interpreter backup ready", "Still unpracticed on paper", "Run live handover rehearsal"],
          ["Liaison messages performer", "Mina + 2 direct Judy DMs!", "Build W10 Comm Protocol"]
        ],
        footer: "Catching quiet drift at Week 6 prevents a loud crash at Week 10!"
      },
      duration: 9.6,
      checkpoint: null
    },
    {
      id: "ep04-b12",
      scene: "judyOffice",
      mood: "night",
      hud: {
        week: "Test W6 · Seoul Trip",
        cash: "NT$155K",
        minaHours: "Judy >21:00 Only",
        concept: "Spatial & Time Dispersion"
      },
      cast: [
        { id: "judy", mark: "standCenter", pose: "phone", expr: "worried", face: "camera", prop: "phone" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "And now distance hits: I'm flying to Seoul and can only check Taiwan messages after 9:00 p.m.! Right on cue, a Sports-Drink Sponsor DMs our performer on Instagram for a 15-second mascot video—NT$15,000 income, NT$1,000 extra interpreter hour, 30-day usage cap, 60-day payment lag!",
      ttsText: "Now distance hits! I'm flying to Seoul and can only read Taiwan messages after nine p.m. <short pause> Right then, a sports-drink sponsor messages our performer on Instagram for a fifteen-second video—fifteen thousand NT dollars, sixty-day pay lag!",
      voiceStyle: "fast-paced mounting complexity, brisk urgent cadence, slight tension",
      cam: { type: "medium", target: "judy", other: null, side: 1, dist: 2.3 },
      sfx: "digital-glitch",
      bgm: "reflection",
      duration: 9.6,
      checkpoint: null
    },
    {
      id: "ep04-b13",
      scene: "liaisonOffice",
      mood: "day",
      hud: {
        week: "Week 10 · Test W7",
        cash: "Game 2 → Sun Nov 29",
        minaHours: "Async Protocol",
        concept: "15:00 Typo Caught!"
      },
      cast: [
        { id: "liaison", mark: "liaisonSeat", pose: "sit_talk", expr: "happy", face: "performer", prop: "clipboard" },
        { id: "performer", mark: "guestSeat", pose: "sit_talk", expr: "thinking", face: "liaison", prop: "phone" }
      ],
      speaker: "performer",
      speakerLabel: "Korean Performer",
      line: "Game 2 moved from Saturday to Sunday, November 29! Let me do my Thursday Say-Back Check in my own words: 'Sunday, arrive at 3:00 p.m., approved by Judy.' Wait—why are you both blinking at me?!",
      ttsText: "Game two moved from Saturday to Sunday, November twenty-ninth! <short pause> Let me do my Thursday Say-Back Check in my own words: 'Sunday, arrive at three p.m., approved by Judy.' Wait—why are you blinking at me?!",
      voiceStyle: "curious lively surprise, playful sudden twist on three p.m.",
      cam: { type: "two", target: "performer", other: "liaison", side: 1, dist: 2.4 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep04-b14",
      scene: "liaisonOffice",
      mood: "day",
      hud: {
        week: "Test W7 · Thu Check",
        cash: "16:00 Confirmed!",
        minaHours: "Say-Back Worked",
        concept: "Transfer ≠ Understanding"
      },
      cast: [
        { id: "liaison", mark: "liaisonSeat", pose: "sit_point", expr: "surprised", face: "performer", prop: "clipboard" },
        { id: "performer", mark: "guestSeat", pose: "sit_listen", expr: "happy", face: "liaison", prop: "phone" },
        { id: "interpreter", mark: "standBoard", pose: "point", expr: "proud", face: "liaison", prop: null }
      ],
      speaker: "liaison",
      speakerLabel: "Performer Liaison",
      line: "The agreed call time is 4:00 p.m., NOT 3:00 p.m.! There was a typing error in the Korean schedule! A thumbs-up would NEVER have caught that—only the Say-Back Check did! We fix it to 16:00 and APPEND the correction to the log without erasing!",
      ttsText: "The agreed time is four p.m., not three p.m.! A typo slipped into the Korean schedule! <short pause> A simple thumbs-up would never have caught that—only the Say-Back Check did! We fix it to four p.m. and append the correction without erasing!",
      voiceStyle: "excited relieved breakthrough, sharp celebratory emphasis",
      cam: { type: "wide", target: "liaison", other: "interpreter", side: 1, dist: 3.0 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "COMMUNICATION = TRANSFER + UNDERSTANDING",
        badge: "SAY-BACK CHECK SAVED IT!",
        accent: "#2d8a68",
        layout: "split",
        left: {
          heading: "Transfer Only (Fails!)",
          items: [
            "Korean schedule arrived with '15:00' typo",
            "A 'Confirmed!' or thumbs-up hides error",
            "Performer arrives 1 hour early confused"
          ]
        },
        right: {
          heading: "Say-Back Check (Catches It!)",
          items: [
            "Performer repeats action, time & owner",
            "15:00 vs. 16:00 mismatch caught Thursday!",
            "Mina APPENDS correction—never deletes!"
          ]
        },
        footer: "Robbins & Coulter (2021): 'Confirmed' is NOT the same as 'Understood'"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep04-b15",
      scene: "volleyballArena",
      mood: "night",
      hud: {
        week: "Test W8 · Sun 20:15!",
        cash: "Judy in Seoul (>21:00)",
        minaHours: "3-Front Crisis!",
        concept: "Sunday 20:15 Bombshell"
      },
      cast: [
        { id: "mina", mark: "sidelineL", pose: "phone", expr: "surprised", face: "camera", prop: "phone" },
        { id: "floorStaff", mark: "sidelineR", pose: "idle", expr: "neutral", face: "mina", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Sunday, November 29, 8:15 p.m.! Game 2 just finished—and THREE crisis alerts explode on my phone at once while Judy is still unreachable in Seoul until 9:00 p.m.!",
      ttsText: "Sunday night, eight fifteen p.m.! Game two just wrapped—<short pause> and three crisis alerts explode on my phone at the exact same second while Judy is unreachable in Seoul until nine p.m.!",
      voiceStyle: "high-stakes breathless thriller energy, fast sharp rise",
      cam: { type: "close", target: "mina", other: null, side: 1, dist: 1.9 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      duration: 7.4,
      checkpoint: null
    },
    {
      id: "ep04-b16",
      scene: "loungeHotel",
      mood: "night",
      hud: {
        week: "Sun 20:15 · Alert #1",
        cash: "No Written Consent!",
        minaHours: "Red Line Triggered",
        concept: "3-Second Cut Request"
      },
      cast: [
        { id: "performer", mark: "sofaL", pose: "sit_phone", expr: "worried", face: "liaison", prop: "phone" },
        { id: "liaison", mark: "armchair", pose: "sit_listen", expr: "serious", face: "performer", prop: "clipboard" }
      ],
      speaker: "performer",
      speakerLabel: "Korean Performer",
      line: "Alert number one: I just watched the edited sports-drink video and told the Liaison in Korean—please cut one awkward 3-second clip before posting! I have NOT approved this video in writing!",
      ttsText: "Alert number one! I just watched the edited sports-drink video and asked the Liaison in Korean to cut one three-second clip! <short pause> I have not approved this video in writing!",
      voiceStyle: "firm anxious insistence, clear vocal stress on not approved",
      cam: { type: "two", target: "performer", other: "liaison", side: 1, dist: 2.4 },
      sfx: "digital-glitch",
      bgm: "tech-focus",
      duration: 7.8,
      checkpoint: null
    },
    {
      id: "ep04-b17",
      scene: "volleyballArena",
      mood: "night",
      hud: {
        week: "Sun 20:15 · Alerts #2 & #3",
        cash: "6-Sec Teaser Leaked!",
        minaHours: "Red Line Broken!",
        concept: "'Confirmed' vs. Leaked"
      },
      cast: [
        { id: "sponsor", mark: "sidelineR", pose: "phone", expr: "serious", face: "mina", prop: "phone" },
        { id: "mina", mark: "sidelineL", pose: "surprised", expr: "worried", face: "sponsor", prop: "phone" }
      ],
      speaker: "sponsor",
      speakerLabel: "Sponsor Rep",
      line: "Alert two—my brand's Monday 9:00 a.m. launch is ALREADY CONFIRMED! Send her written OK within the hour! Oh, and alert three—the home team's social media staff ALREADY posted a 6-second teaser on Instagram without asking anyone!",
      ttsText: "Alert two—our Monday nine a.m. post is already confirmed, send her written okay within the hour! <short pause> And alert three—the home team's media crew already leaked a six-second teaser onto Instagram with zero written consent!",
      voiceStyle: "pushy fast corporate pressure flipping into shocking twist, brisk pace",
      cam: { type: "ots", target: "sponsor", other: "mina", side: 1, dist: 2.7 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      board: {
        title: "SUNDAY 20:15 · THREE-HEADED CRISIS",
        badge: "JUDY IN SEOUL >21:00",
        accent: "#c83e3b",
        layout: "bullets",
        bullets: [
          "1. Performer (Korean via Liaison): wants 3-sec cut · NO written approval",
          "2. Sponsor Rep: claims Mon 09:00 post 'confirmed' · demands OK in 1 hr",
          "3. Home Team Media: ALREADY leaked 6-sec Instagram teaser unapproved!",
          "Red Line #2 (Written Photo/Video Consent) has just been breached!"
        ],
        footer: "Who owns the decision right now? Check RACI & Decision Log!"
      },
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep04-b18",
      scene: "meetingRoom",
      mood: "night",
      hud: {
        week: "Week 10 · Protocol",
        cash: "RACI Matrix",
        minaHours: "Strictly ONE 'A'",
        concept: "RACI & Message Labels"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "serious", face: "camera", prop: null },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "serious", face: "profWu", prop: "clipboard" },
        { id: "liaison", mark: "northC", pose: "sit_listen", expr: "serious", face: "profWu", prop: null },
        { id: "bookkeeper", mark: "northR", pose: "sit_listen", expr: "serious", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Crisis discipline starts with RACI—and its iron rule: STRICTLY ONE 'A' (Accountable owner) per row! Multiple 'R's can do the work, 'C's are consulted two-way before, 'I's are informed after—if two people share 'A', nobody owns the stop button!",
      ttsText: "Crisis discipline starts with R-A-C-I—and its iron law: strictly one A, one accountable decision owner, per row! <short pause> Multiple people can share R, C means consulted before, I means informed after. If two share A, nobody owns the stop button!",
      voiceStyle: "commanding crisp precision, rhythmic stress on strictly one A",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.2 },
      sfx: "marker-scratch",
      bgm: "tech-focus",
      board: {
        title: "WEEK 10 · RACI MATRIX (STRICTLY ONE 'A' PER ROW!)",
        badge: "COMM PROTOCOL",
        accent: "#2f5d8a",
        layout: "table",
        headers: ["Task Row", "Judy", "Mina", "Liaison / Interp"],
        rows: [
          ["Approve sponsor video release", "A", "R", "C (Performer OK)"],
          ["Pause / remove unapproved leak", "I", "A / R", "C (Liaison logs)"],
          ["Send Korean schedule + say-back", "A", "I", "R (Liaison) · C (Interp)"],
          ["Track 30-day video takedown", "I", "A / R", "C (Bookkeeper 60d pay)"]
        ],
        footer: "5 Labels: Action needed · Decision needed (≤60w) · Info · Concern · Urgent"
      },
      duration: 9.4,
      checkpoint: null
    },
    {
      id: "ep04-b19",
      scene: "meetingRoom",
      mood: "night",
      hud: {
        week: "Week 10 · Decision Log",
        cash: "5 Log Statuses",
        minaHours: "Append-Only Record",
        concept: "5-Status Decision Log"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "pointup", expr: "serious", face: "camera", prop: null },
        { id: "mina", mark: "northL", pose: "sit_type", expr: "serious", face: "profWu", prop: null },
        { id: "liaison", mark: "northC", pose: "sit_listen", expr: "serious", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Pair RACI with an append-only Meeting Decision Log using five clear statuses: Proposed, Conditional, Approved, Disputed, and Closed! Corrections are ALWAYS added, never erased—and on safety, pay, or consent, silence NEVER equals yes!",
      ttsText: "Pair R-A-C-I with an append-only Decision Log using five statuses: Proposed, Conditional, Approved, Disputed, and Closed! <short pause> Always add corrections—never erase them—and on safety, pay, or consent, silence never means yes!",
      voiceStyle: "firm crisp clarity, rhythmic punch on the five statuses, serious weight",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.2 },
      sfx: "soft-click",
      bgm: "tech-focus",
      board: {
        title: "APPEND-ONLY MEETING DECISION LOG (5 STATUSES)",
        badge: "NEVER ERASE ERRORS",
        accent: "#6b46c1",
        layout: "metrics",
        metrics: [
          { label: "1–2. Open", value: "Proposed / Cond.", sub: "Raised or awaits conditions", tone: "info" },
          { label: "3. Go", value: "Approved", sub: "1 'A' signed + terms met", tone: "ok" },
          { label: "4. Hold!", value: "Disputed", sub: "Red line or cut requested!", tone: "danger" },
          { label: "5. Done", value: "Closed", sub: "Delivered & verified", tone: "ok" }
        ],
        footer: "AI Draft ≠ Official Record · Silence NEVER equals consent"
      },
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep04-b20",
      scene: "yzuClassroom",
      mood: "dusk",
      hud: {
        week: "Week 10 · Real Mirror",
        cash: "Urda Rail · Spain",
        minaHours: "Oct 28, 2026",
        concept: "Confirmed ≠ Understood"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "point", expr: "serious", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Think this only matters for small companies? On October 28, 2026, in Urda, Spain, automatic LZB rail protection failed. A controller told train AVE 2080 'normal running' instead of 40 km/h sight speed—both confirmed the WORDS, not reality—while stopped train Iryo 6076 got 'received' twice with no decision owner. Sixty-nine people died.",
      ttsText: "On October twenty-eighth, twenty twenty-six, in Urda, Spain, automatic rail protection failed. <short pause> Control confirmed 'normal running' words—not reality—while a stopped train got 'received' with no owner. Sixty-nine lives were lost.",
      voiceStyle: "solemn gripping gravity, crisp respectful pace, powerful pause before 69",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.1 },
      sfx: "soft-impact",
      bgm: "reflection",
      board: {
        title: "REAL-WORLD MIRROR · URDA HIGH-SPEED RAIL, SPAIN",
        badge: "OCT 28, 2026 · 69 LIVES LOST",
        accent: "#c83e3b",
        layout: "split",
        left: {
          heading: "What Broke at Urda",
          items: [
            "LZB automatic rail protection failed",
            "08:36 AVE 2080: confirmed words, not reality",
            "08:48 Iryo 6076: 'received' twice, zero owner",
            "Wheel-network overload → 69 killed"
          ]
        },
        right: {
          heading: "Exact Parallel in Judy's Firm",
          items: [
            "Interpreter + say-back = automatic protection",
            "'Confirmed' ≠ understood against real terms",
            "'Received' ≠ handled by one named 'A'",
            "Write fallback rules BEFORE systems fail!"
          ]
        },
        footer: "On safety, pay, or rights: silence is NEVER a yes"
      },
      duration: 10.6,
      checkpoint: null
    },
    {
      id: "ep04-b21",
      scene: "meetingRoom",
      mood: "night",
      hud: {
        week: "Sun 20:15 · Decision Check",
        cash: "Judy >21:00 Seoul",
        minaHours: "Protocol Action",
        concept: "Crisis Protocol Call"
      },
      cast: [
        { id: "mina", mark: "northL", pose: "sit_phone", expr: "serious", face: "camera", prop: "phone" },
        { id: "liaison", mark: "northC", pose: "sit_listen", expr: "worried", face: "mina", prop: "clipboard" },
        { id: "bookkeeper", mark: "northR", pose: "sit_listen", expr: "serious", face: "mina", prop: "ledger" }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Back to Sunday 8:15 p.m.! Judy is unreachable in Seoul until 9:00 p.m., the sponsor insists Monday 9:00 a.m. is 'confirmed', the performer wants a 3-second cut, and a 6-second teaser is already live unapproved. What is our exact protocol move right now?",
      ttsText: "Back to Sunday night, eight fifteen! Judy is in Seoul until nine p.m., the sponsor demands Monday nine a.m., the performer wants a three-second cut, and an unapproved six-second teaser is live! <short pause> What is our exact protocol move right now?",
      voiceStyle: "urgent crisp high-stakes question, tight rhythmic tension",
      cam: { type: "close", target: "mina", other: null, side: 1, dist: 1.9 },
      sfx: "question-rise",
      bgm: "tech-focus",
      duration: 9.2,
      checkpoint: {
        id: "ep04-cp2",
        kind: "choice",
        badge: "CHECKPOINT · WEEK 10",
        title: "Sunday 20:15 Crisis — RACI, Decision Log & Red Line",
        prompt:
          "At 20:15 Sunday, an unapproved 6-second teaser is on Instagram, the performer asks for a 3-second cut (no written approval), the sponsor claims Monday 09:00 is 'confirmed', and Judy is unreachable in Seoul until 21:00. What should Mina do?",
        options: [
          {
            id: "a",
            label: "Approve Monday 09:00 so the sponsor doesn't get upset, and tell the performer we will apologize later.",
            isBest: false,
            feedback:
              "Red-line breach! Written photo/video consent is non-negotiable—and treating sponsor pressure as 'confirmed' repeats the exact mistake of confirming words instead of reality.",
            outcomeTag: "Consent Breach"
          },
          {
            id: "b",
            label: "Use the Pause Right to request immediate teaser takedown, log the video as 'Disputed', pause Monday 09:00 until written approval, and send Judy an under-60-word 'Decision Needed' note.",
            isBest: true,
            feedback:
              "Master-class protocol! Mina acts as 'A' on the immediate leak stop, appends status 'Disputed' (never erasing), holds Monday 09:00 under Red Line #2, and gives Judy one crisp async message with a default hold if no reply.",
            outcomeTag: "Protocol Held!"
          },
          {
            id: "c",
            label: "Wait silently until Judy wakes up Monday morning since Judy is the boss and nobody else should act.",
            isBest: false,
            feedback:
              "Just like 'received' without an owner at Urda! Waiting silently leaves an unapproved clip online all night and lets the sponsor assume silence equals yes.",
            outcomeTag: "Ownerless Delay"
          }
        ],
        takeaway:
          "RACI names strictly ONE 'A', the Decision Log stays append-only across 5 statuses, and a ≤60-word 'Decision Needed' note states the choice, deadline, and default action."
      }
    },
    {
      id: "ep04-b22",
      scene: "meetingRoom",
      mood: "night",
      hud: {
        week: "Sun 20:30 · Protocol Held",
        cash: "Teaser Takedown Sent",
        minaHours: "Status: Disputed",
        concept: "≤60-Word Decision Note"
      },
      cast: [
        { id: "mina", mark: "northL", pose: "sit_type", expr: "proud", face: "liaison", prop: null },
        { id: "liaison", mark: "northC", pose: "sit_talk", expr: "happy", face: "mina", prop: "clipboard" },
        { id: "bookkeeper", mark: "northR", pose: "sit_listen", expr: "happy", face: "mina", prop: "ledger" }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Done! Teaser takedown requested under Red Line #2, Decision Log appended to 'Disputed', Monday 9:00 a.m. held pending the 3-second cut and written approval, and Judy gets a 54-word 'Decision Needed' message ready at 9:00 p.m. in Seoul!",
      ttsText: "Done! Teaser takedown sent under Red Line two, Decision Log marked Disputed, Monday nine a.m. on hold until the three-second cut is approved in writing—<short pause> and Judy gets a crisp fifty-four-word Decision Needed note at nine p.m.!",
      voiceStyle: "crisp triumphant relief, brisk decisive rhythm, bright resolve",
      cam: { type: "two", target: "mina", other: "liaison", side: 1, dist: 2.5 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep04-b23",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Episode 4 Recap",
        cash: "Phases 1–3 Complete!",
        minaHours: "Next: Ops & Crowds",
        concept: "Halfway Milestone"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "cheer", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Halfway through the whole management course! You've mastered Foundation, Direction, and Organization—org charts, midterm audits, RACI, say-back checks, and Decision Logs! Next up in Episode 5: Ms. Kao's post-game photo storm and three clashing fan tribes in the arena stands!",
      ttsText: "Halfway through the course! You've built org charts, midterm audits, R-A-C-I, say-back checks, and Decision Logs! <short pause> Next up in Episode five: Ms. Kao's post-game photo storm and three clashing fan tribes in the stands!",
      voiceStyle: "celebratory electric energy, lively soaring intonation, crisp momentum",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "clean-whoosh",
      bgm: "warm-classroom",
      board: {
        title: "EPISODE 4 TAKEAWAYS · WEEKS 8–10",
        badge: "ORG DESIGN · AUDIT · COMM",
        accent: "#2f5d8a",
        layout: "bullets",
        bullets: [
          "6-Role Org Chart: Liaison reports to Judy (not Mina) for safe voice",
          "Midterm Fact Check exposes scope creep, paper backups & direct DMs",
          "Say-Back Checks catch typos (15:00 → 16:00) that thumbs-up hides",
          "RACI (strictly 1 'A') + append-only 5-status Log (Urda rail lesson!)"
        ],
        footer: "Up Next · Episode 5: Behind the Curtain & Three Crowd Tribes"
      },
      duration: 9.8,
      checkpoint: null
    }
  ]
};
