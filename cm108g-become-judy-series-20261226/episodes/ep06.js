export default {
  id: "ep06",
  number: 6,
  title: "Profitable on Paper, Squeezed in the Bank",
  zhTitle: "第 6 集｜帳面賺錢，銀行見底",
  weeks: "Week 13",
  polc: ["C", "P"],
  pdca: "Do → Check",
  businessFunc: "Finance",
  durationEstSec: 187,
  summary: "When Home Game 1's NT$60,000 payment arrives eight days late, a booming third booking lifts net profit thirteen-fold while crashing bank cash below the NT$100,000 floor—sparking a Performers' Lounge showdown.",
  learningGoals: [
    "Separate Four Money Events (Contract, Receivable, Bank Cash, Customer Deposit) and reconcile against actual bank statements",
    "Calculate variable cost, contribution margin, fixed test cost, and break-even appearances",
    "Build a 4-week Cash Calendar to prevent the 'profitable on paper, bankrupt in cash' trap",
    "Distinguish a non-negotiable cash floor (NT$100K) from a comfort cushion (NT$130K) and negotiate deposits instead of shifting risk onto freelancers"
  ],
  realWorldMirror: {
    title: "Home Lifestyle Organizer, BYD & Carillion UK",
    body: "Home Lifestyle Organizer discovered 'the records said paid, but the bank had no money' after two years of uncollected receivables; BYD's extended supplier terms sparked a 2025 60-day payment reform; and Carillion UK collapsed with £7B in debt and only £29M in cash."
  },
  chapters: [
    { id: "ch1", title: "1. Monday Nov 30: Eight Days Late", beatIndex: 0 },
    { id: "ch2", title: "2. Unit Economics & The Cash Trap", beatIndex: 5 },
    { id: "ch3", title: "3. 'Are We Financing the Home Team?'", beatIndex: 9 },
    { id: "ch4", title: "4. Negotiating Four Cash Options", beatIndex: 14 },
    { id: "ch5", title: "5. Payment Priority & Real-World Mirrors", beatIndex: 19 }
  ],
  beats: [
    {
      id: "ep06-b01",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Week 13 · Test W9 Mon Nov 30",
        cash: "NT$130K Bank · NT$120K AR",
        minaHours: "7 / 10h Test",
        concept: "Profit vs. Cash Flow"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "talk", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "worried", face: "profWu", prop: null },
        { id: "bookkeeper", mark: "seat4", pose: "sit_listen", expr: "serious", face: "profWu", prop: "ledger" }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Can a company make record profit and run out of cash in the very same week? Welcome to Test Week 9 of our 12-week Option A trial—where bank timing strikes hard!",
      ttsText: "Can a company make record profit and run out of cash in the very same week? <short pause> Welcome to Test Week Nine of our twelve-week trial, where bank timing strikes hard!",
      voiceStyle: "dramatic energetic hook, brisk rising pitch, crisp emphasis on very same week",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "clean-whoosh",
      bgm: "warm-classroom",
      board: {
        title: "EPISODE 6 · CASH MANAGEMENT",
        badge: "WEEK 13 · FINANCE · POLC: C · P",
        accent: "#c83e3b",
        layout: "metrics",
        metrics: [
          { label: "Bank Cash", value: "NT$130K", sub: "Opened Oct 5 at NT$180K", tone: "warn" },
          { label: "Receivables (AR)", value: "NT$120K", sub: "2 games owed by Home Team", tone: "info" },
          { label: "Cash Floor", value: "NT$100K", sub: "Non-negotiable red line", tone: "danger" },
          { label: "Comfort Cushion", value: "NT$130K", sub: "Judy's action trigger", tone: "ok" }
        ],
        footer: "Monday Nov 30, 2026 (Day 57) — Game 1 NT$60K payment is missing!"
      },
      duration: 7.8,
      checkpoint: null
    },
    {
      id: "ep06-b02",
      scene: "accountingOffice",
      mood: "morning",
      hud: {
        week: "Week 13 · Mon Nov 30 (Day 57)",
        cash: "NT$130K Bank · NT$120K AR",
        minaHours: "7 / 10h Test",
        concept: "Game 1 Payment 8 Days Late"
      },
      cast: [
        { id: "bookkeeper", mark: "bookSeat", pose: "sit_point", expr: "serious", face: "judy", prop: "ledger" },
        { id: "judy", mark: "guestSeat", pose: "sit_worried", expr: "surprised", face: "bookkeeper", prop: "phone" }
      ],
      speaker: "bookkeeper",
      speakerLabel: "Bookkeeper (Finance)",
      line: "Game 1 was Oct 31, so 30 days later is today—Monday, Nov 30. The Home Team's accounting office says our NT$60,000 transfer won't clear until Tuesday, Dec 8—8 days late!",
      ttsText: "Game One was October thirty-first, so payment was due today, November thirtieth. <short pause> Now the Home Team says our sixty thousand NT dollar transfer won't clear until December eighth!",
      voiceStyle: "crisp urgent financial report, brisk pace, sharp drop on December eighth",
      cam: { type: "two", target: "bookkeeper", other: "judy", side: 1, dist: 2.2 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      board: {
        title: "FOUR MONEY EVENTS ON ONE TIMELINE",
        badge: "BANK STATEMENT IS TRUTH",
        accent: "#2f5d8a",
        layout: "timeline",
        bullets: [
          "1. Contract Signed: Promise made — ZERO cash moved",
          "2. Invoice / Receivable (AR): Earned NT$120K — still unpaid",
          "3. Cash Received: Verified deposit in the bank (Dec 8, 8d late!)",
          "4. Customer Deposit: Cash in early — liability until delivered"
        ],
        footer: "Rule: Never let an AI inbox tool auto-mark an email 'paid' without bank reconciliation!"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep06-b03",
      scene: "accountingOffice",
      mood: "morning",
      hud: {
        week: "Week 13 · Bank Reconciliation",
        cash: "NT$130K Bank · NT$120K AR",
        minaHours: "7 / 10h Test",
        concept: "4 Money Events & AI Check"
      },
      cast: [
        { id: "bookkeeper", mark: "bookSeat", pose: "sit_talk", expr: "serious", face: "judy", prop: "ledger" },
        { id: "judy", mark: "guestSeat", pose: "sit_talk", expr: "worried", face: "bookkeeper", prop: "phone" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Wait—my inbox summary said 'payment processed'! Why does our ledger still show NT$0 received?",
      ttsText: "Wait a second! My inbox summary said payment processed! <short pause> Why does our ledger still show zero received?",
      voiceStyle: "startled questioning pitch jump, quick urgent disbelief",
      cam: { type: "close", target: "judy", other: null, side: -1, dist: 1.8 },
      sfx: "digital-glitch",
      bgm: "tech-focus",
      duration: 5.8,
      checkpoint: null
    },
    {
      id: "ep06-b04",
      scene: "accountingOffice",
      mood: "morning",
      hud: {
        week: "Week 13 · Bank Reconciliation",
        cash: "NT$130K Bank · NT$120K AR",
        minaHours: "7 / 10h Test",
        concept: "Bank Reconciliation Rule"
      },
      cast: [
        { id: "bookkeeper", mark: "bookSeat", pose: "sit_talk", expr: "serious", face: "judy", prop: "ledger" },
        { id: "judy", mark: "guestSeat", pose: "sit_listen", expr: "thinking", face: "bookkeeper", prop: null }
      ],
      speaker: "bookkeeper",
      speakerLabel: "Bookkeeper (Finance)",
      line: "Because an email saying 'processed' is NOT cash! Only bank reconciliation—matching the invoice line-by-line to the actual bank statement—turns a receivable into money you can pay people with.",
      ttsText: "Because an email saying processed is not cash! <short pause> Only bank reconciliation, matching the invoice against the real bank statement, gives you money you can actually spend.",
      voiceStyle: "steady authoritative clarity, brisk rhythm, crisp emphasis on real bank statement",
      cam: { type: "medium", target: "bookkeeper", other: null, side: 1, dist: 2.0 },
      sfx: "positive-chime",
      bgm: "tech-focus",
      duration: 8.4,
      checkpoint: null
    },
    {
      id: "ep06-b05",
      scene: "accountingOffice",
      mood: "day",
      hud: {
        week: "Week 13 · Unit Economics",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "Contribution Margin & Break-Even"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "happy", face: "camera", prop: null },
        { id: "bookkeeper", mark: "bookSeat", pose: "sit_listen", expr: "neutral", face: "profWu", prop: "ledger" },
        { id: "judy", mark: "guestSeat", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Let's check the math! Each full appearance brings NT$60,000 minus NT$35,000 in variable costs—leaving NT$25,000 in contribution margin (~42%).",
      ttsText: "Let's check the math! <short pause> Each full appearance brings sixty thousand NT dollars minus thirty-five thousand in variable costs, <short pause> leaving twenty-five thousand in contribution margin.",
      voiceStyle: "brisk energetic math breakdown, bright engaging pitch rises on key numbers",
      cam: { type: "board", target: "profWu", other: null, side: 1, dist: 2.9 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "UNIT ECONOMICS & BREAK-EVEN POINT",
        badge: "PER FULL APPEARANCE",
        accent: "#2d8a68",
        layout: "table",
        headers: ["Line Item", "Amount (NT$)", "Timing / Breakdown"],
        rows: [
          ["Payment (Revenue)", "+60,000", "30d (Home Team) or 45d (2nd Team)"],
          ["Pre-Game Variable", "−25,000", "Performer 1st half 6K + Travel 11K + Ops 8K"],
          ["Post-Game Payday", "−10,000", "Performer 2nd half 6K + Interpreter 4K"],
          ["Contribution Margin", "+25,000", "~42% margin · Fixed test cost = 48K (4K×12w)"]
        ],
        footer: "Break-Even = 48,000 ÷ 25,000 = 1.92 → 2 games (NT$2K profit); 3 games = NT$27K profit!"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep06-b06",
      scene: "accountingOffice",
      mood: "day",
      hud: {
        week: "Week 13 · Break-Even Math",
        cash: "NT$130K Bank",
        minaHours: "7 / 10h Test",
        concept: "2 Games Break Even · 3 Games = NT$27K"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "pointup", expr: "happy", face: "camera", prop: null },
        { id: "bookkeeper", mark: "bookSeat", pose: "sit_listen", expr: "neutral", face: "profWu", prop: "ledger" },
        { id: "judy", mark: "guestSeat", pose: "sit_talk", expr: "happy", face: "profWu", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Hold on! With NT$48,000 in fixed test costs, 2 games earn just NT$2,000—but adding the second team on Dec 5 jumps our net profit to NT$27,000!",
      ttsText: "Hold on! With forty-eight thousand in fixed costs, two games earn just two thousand NT dollars! <short pause> Adding the second team on December fifth jumps our profit to twenty-seven thousand!",
      voiceStyle: "excited sudden realization, quick bright climb on twenty-seven thousand",
      cam: { type: "medium", target: "judy", other: null, side: 1, dist: 2.1 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep06-b07",
      scene: "accountingOffice",
      mood: "dusk",
      hud: {
        week: "Week 13 · Profitable-but-Bankrupt Trap",
        cash: "NT$85K BREACH! (< NT$100K)",
        minaHours: "7 / 10h Test",
        concept: "Profit Up, Bank Crashing!"
      },
      cast: [
        { id: "bookkeeper", mark: "standBoard", pose: "point", expr: "serious", face: "judy", prop: "ledger" },
        { id: "judy", mark: "guestSeat", pose: "sit_worried", expr: "surprised", face: "bookkeeper", prop: null }
      ],
      speaker: "bookkeeper",
      speakerLabel: "Bookkeeper (Finance)",
      line: "Look at the Cash Calendar, Judy! Profit rises 13×—from NT$2,000 to NT$27,000—while paying Dec 1 payday (NT$20K) PLUS NT$25K upfront crashes our bank to NT$85,000!",
      ttsText: "Look at the Cash Calendar, Judy! Profit jumps from two thousand to twenty-seven thousand... <short pause> while payday plus twenty-five thousand upfront crashes our bank to eighty-five thousand!",
      voiceStyle: "sharp alarming revelation, brisk pace with heavy dramatic punch on eighty-five thousand",
      cam: { type: "board", target: "bookkeeper", other: null, side: -1, dist: 2.8 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      board: {
        title: "THE 'PROFITABLE BUT BANKRUPT' TRAP",
        badge: "TEST WEEK 9 CASH CALENDAR",
        accent: "#c83e3b",
        layout: "table",
        headers: ["Scenario (Tue Dec 1)", "Net Profit", "Lowest Bank Cash", "vs. NT$100K Floor"],
        rows: [
          ["2 Games · Pay Everyone", "NT$2,000", "NT$110,000", "SAFE (+10K headroom)"],
          ["2 Games · Hold 10K Pay", "NT$2,000", "NT$120,000", "Protects cushion ONLY"],
          ["+2nd Team · Pay All", "NT$27,000", "NT$85,000", "BREACH (−15K below!)"],
          ["+2nd Team · Hold 10K", "NT$27,000", "NT$95,000", "STILL BREACH (−5K!)"]
        ],
        footer: "Profit ≠ Cash! 2nd Team's 45-day payment does not land until Jan 19 (Day 107)!"
      },
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep06-b08",
      scene: "accountingOffice",
      mood: "dusk",
      hud: {
        week: "Week 13 · Four-Measure Bridge",
        cash: "NT$85K if 2nd Team As-Is",
        minaHours: "7 / 10h Test",
        concept: "Liquidity vs. Solvency"
      },
      cast: [
        { id: "profWu", mark: "standSide", pose: "talk", expr: "serious", face: "camera", prop: null },
        { id: "bookkeeper", mark: "bookSeat", pose: "sit_listen", expr: "neutral", face: "profWu", prop: "ledger" },
        { id: "judy", mark: "guestSeat", pose: "sit_think", expr: "worried", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "That's the classic profitable-but-bankrupt trap! Solvency asks if you're profitable over the whole season; Liquidity asks if you can pay Tuesday's bills without breaching the NT$100,000 cash floor.",
      ttsText: "That's the classic profitable-but-bankrupt trap! <short pause> Solvency asks if you earn profit over the season. Liquidity asks if you can pay Tuesday's bills!",
      voiceStyle: "crisp memorable professor contrast, energetic pitch lift on Solvency vs Liquidity",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.2 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep06-b09",
      scene: "loungeHotel",
      mood: "dusk",
      hud: {
        week: "Week 13 · Tue Dec 1 Payday",
        cash: "NT$120K (Held NT$10K)",
        minaHours: "7 / 10h Test",
        concept: "Who Waits When Clients Pay Late?"
      },
      cast: [
        { id: "judy", mark: "armchair", pose: "sit_talk", expr: "worried", face: "interpreter", prop: null },
        { id: "performer", mark: "sofaL", pose: "sit_listen", expr: "worried", face: "judy", prop: null },
        { id: "interpreter", mark: "sofaR", pose: "sit_listen", expr: "serious", face: "judy", prop: "folder" },
        { id: "liaison", mark: "standSide", pose: "listen", expr: "worried", face: "judy", prop: "clipboard" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "I'm so sorry—the Home Team's payment is 8 days late. Could you wait 1 week for Game 1's NT$6,000 and NT$4,000? I want to keep our bank account safely at NT$120,000.",
      ttsText: "I'm so sorry, the Home Team's payment is eight days late. <short pause> Could you wait just one week for your six thousand and four thousand? I want our bank to stay at one hundred twenty thousand.",
      voiceStyle: "hesitant apologetic founder plea, quickened nervous rhythm, warm trying-to-smooth tone",
      cam: { type: "medium", target: "judy", other: null, side: 1, dist: 2.2 },
      sfx: "clean-whoosh",
      bgm: "reflection",
      board: {
        title: "PERFORMERS' LOUNGE · TUE DEC 1 PAYDAY",
        badge: "FLOOR (100K) VS. CUSHION (130K)",
        accent: "#d97706",
        layout: "split",
        left: {
          heading: "What Judy Said",
          items: [
            "Game 1 transfer delayed 8 days",
            "Ask Performer (6K) & Interp. (4K) to wait",
            "Keeps bank balance at NT$120K",
            "Interpreter initially gave thumbs-up"
          ]
        },
        right: {
          heading: "What the Numbers Show",
          items: [
            "Paying ALL NT$20K leaves NT$110K!",
            "NT$110K is ABOVE NT$100K floor!",
            "Holding NT$10K only guarded comfort",
            "Unpaid workers funded the client!"
          ]
        },
        footer: "Working Capital Reality: When accounts receivable slip, someone finances the gap"
      },
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep06-b10",
      scene: "loungeHotel",
      mood: "dusk",
      hud: {
        week: "Week 13 · Performers' Lounge",
        cash: "NT$120K vs. NT$110K",
        minaHours: "7 / 10h Test",
        concept: "Working Capital & Power"
      },
      cast: [
        { id: "judy", mark: "armchair", pose: "sit_listen", expr: "surprised", face: "interpreter", prop: null },
        { id: "performer", mark: "sofaL", pose: "sit_worried", expr: "sad", face: "interpreter", prop: null },
        { id: "interpreter", mark: "sofaR", pose: "sit_point", expr: "serious", face: "judy", prop: "folder" },
        { id: "liaison", mark: "standSide", pose: "listen", expr: "serious", face: "interpreter", prop: "clipboard" }
      ],
      speaker: "interpreter",
      speakerLabel: "Interpreter (Freelancer)",
      line: "Judy, I gave a polite thumbs-up earlier because I didn't want to make it awkward. But let me ask honestly: if you still have NT$110,000 after paying us... are we financing the home team?",
      ttsText: "Judy, I gave a polite thumbs-up earlier so things wouldn't feel awkward. <short pause> But honestly, if you still have one hundred ten thousand left... <short pause> are we financing the home team?",
      voiceStyle: "calm piercing emotional truth, steady build with sharp unforgettable landing on financing the home team",
      cam: { type: "close", target: "interpreter", other: null, side: -1, dist: 1.85 },
      sfx: "soft-impact",
      bgm: "reflection",
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep06-b11",
      scene: "loungeHotel",
      mood: "dusk",
      hud: {
        week: "Week 13 · Floor vs. Cushion",
        cash: "NT$110K > NT$100K Floor!",
        minaHours: "7 / 10h Test",
        concept: "Miller-Orr Trigger vs. Floor"
      },
      cast: [
        { id: "judy", mark: "armchair", pose: "sit_worried", expr: "sad", face: "interpreter", prop: null },
        { id: "performer", mark: "sofaL", pose: "sit_listen", expr: "worried", face: "judy", prop: null },
        { id: "interpreter", mark: "sofaR", pose: "sit_cross", expr: "serious", face: "judy", prop: null },
        { id: "liaison", mark: "standCenter", pose: "talk", expr: "serious", face: "judy", prop: "clipboard" }
      ],
      speaker: "liaison",
      speakerLabel: "Performer Liaison",
      line: "She's right, Judy. Our performer has zero bargaining power with the Home Team. Holding NT$10,000 didn't save the NT$100,000 floor—it protected your NT$130,000 comfort cushion by turning freelancers into lenders.",
      ttsText: "She's right, Judy. Our performer has zero leverage with the Home Team. <short pause> Holding ten thousand didn't protect the floor. It protected your comfort cushion by turning freelancers into lenders.",
      voiceStyle: "clear principled candor, measured crisp delivery, firm stress on freelancers into lenders",
      cam: { type: "two", target: "liaison", other: "judy", side: 1, dist: 2.3 },
      sfx: "soft-pop",
      bgm: "reflection",
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep06-b12",
      scene: "loungeHotel",
      mood: "dusk",
      hud: {
        week: "Week 13 · Checkpoint 1",
        cash: "NT$130K Cushion vs NT$100K Floor",
        minaHours: "7 / 10h Test",
        concept: "Who Finances Whom?"
      },
      cast: [
        { id: "judy", mark: "armchair", pose: "sit_think", expr: "thinking", face: "camera", prop: null },
        { id: "interpreter", mark: "sofaR", pose: "sit_listen", expr: "serious", face: "judy", prop: null },
        { id: "performer", mark: "sofaL", pose: "sit_listen", expr: "worried", face: "judy", prop: null }
      ],
      speaker: "narrator",
      speakerLabel: "Decision Pause",
      line: "Pause right here in the Performers' Lounge! On the 2-game baseline, paying everyone leaves NT$110,000. What did Judy confuse when she asked freelancers to wait?",
      ttsText: "Pause right here in the Performers' Lounge! <short pause> Paying everyone still leaves one hundred ten thousand NT dollars. What did Judy confuse when she asked freelancers to wait?",
      voiceStyle: "engaged Socratic pause, bright rising question inflection",
      cam: { type: "wide", target: "judy", other: null, side: 1, dist: 3.1 },
      sfx: "question-rise",
      bgm: "reflection",
      duration: 7.4,
      checkpoint: {
        id: "ep06-cp1",
        kind: "choice",
        badge: "CHECKPOINT 1 · WEEK 13 WORKING CAPITAL",
        title: "Floor vs. Cushion — Who Is Financing Whom?",
        prompt: "On Tue Dec 1 (2-game baseline, NT$130K bank cash), paying all NT$20K post-game pay leaves NT$110K. Why was asking the Performer (NT$6K) and Interpreter (NT$4K) to wait a week a management mistake?",
        options: [
          {
            id: "a",
            label: "Because NT$110,000 was already above the NT$100,000 cash floor—holding NT$10,000 only protected Judy's NT$130,000 comfort cushion by forcing the lowest-power workers to finance the Home Team's late payment.",
            isBest: true,
            feedback: "Nail on the head! A comfort cushion (NT$130K) is an action trigger to talk to clients or arrange financing—never a reason to delay promised wages when headroom above the NT$100K floor still exists.",
            outcomeTag: "Finance & Fairness Fit"
          },
          {
            id: "b",
            label: "Because the Interpreter gave a thumbs-up, meaning she genuinely consented and only changed her mind later.",
            isBest: false,
            feedback: "Careful! Polite compliance from a freelancer with less power is not free consent—as you'll see in Week 14, silent frustration erodes trust and willingness to return.",
            outcomeTag: "Silence Misread"
          },
          {
            id: "c",
            label: "Because Judy should have spent down to NT$0—cash floors only matter to giant corporations.",
            isBest: false,
            feedback: "Never break a non-negotiable cash floor! The point is distinguishing the real floor (NT$100K) from a personal cushion (NT$130K) and funding gaps via deposits or owner loans, not unpaid workers.",
            outcomeTag: "Liquidity Hazard"
          }
        ],
        takeaway: "Know the difference between your hard Cash Floor (NT$100K) and your Action Cushion (NT$130K). Never silently pass a client's late payment onto the people with the least power."
      }
    },
    {
      id: "ep06-b13",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 13 · Second Team's Office",
        cash: "NT$130K Bank · Floor NT$100K",
        minaHours: "7 / 10h Test",
        concept: "45-Day Terms Negotiation"
      },
      cast: [
        { id: "finance2", mark: "headR", pose: "sit_cross", expr: "serious", face: "judy", prop: "folder" },
        { id: "judy", mark: "headL", pose: "sit_talk", expr: "serious", face: "finance2", prop: "folder" },
        { id: "bookkeeper", mark: "northL", pose: "sit_listen", expr: "thinking", face: "finance2", prop: "ledger" }
      ],
      speaker: "finance2",
      speakerLabel: "Second Team Finance",
      line: "Our standard supplier contract pays NT$60,000 45 days after Dec 5. That's club policy—can you deliver this Saturday or not?",
      ttsText: "Our standard supplier contract pays sixty thousand NT dollars forty-five days after December fifth. <short pause> That's club policy. Can you deliver this Saturday or not?",
      voiceStyle: "crisp formal corporate finance tone, measured brisk challenge at the end",
      cam: { type: "two", target: "finance2", other: "judy", side: 1, dist: 2.6 },
      sfx: "clean-whoosh",
      bgm: "tech-focus",
      board: {
        title: "SECOND TEAM DEC 5 OFFER · FOUR OPTIONS",
        badge: "OPENING CASH: NT$130K · FLOOR: NT$100K",
        accent: "#2f5d8a",
        layout: "table",
        headers: ["Option", "Lowest Cash", "Test Profit", "Floor Check"],
        rows: [
          ["A. Accept As-Is (no loan)", "NT$85,000", "NT$27,000", "BREACH (−15K!)"],
          ["B. 50% Deposit (NT$30K)", "NT$115,000", "NT$27,000", "SAFE (+15K!)"],
          ["C. Move to Test Wk 10", "NT$110,000", "NT$27,000", "SAFE (+10K)"],
          ["D. Decline Dec 5 Game", "NT$110,000", "NT$2,000", "SAFE (low profit)"]
        ],
        footer: "Adding Judy's ≥NT$15K owner loan also saves Option A — but shifts financing onto founder"
      },
      duration: 7.4,
      checkpoint: null
    },
    {
      id: "ep06-b14",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 13 · Second Team's Office",
        cash: "NT$130K Opening",
        minaHours: "7 / 10h Test",
        concept: "Payment Terms & Deposits"
      },
      cast: [
        { id: "finance2", mark: "headR", pose: "sit_listen", expr: "thinking", face: "judy", prop: "folder" },
        { id: "judy", mark: "headL", pose: "sit_point", expr: "proud", face: "finance2", prop: "folder" },
        { id: "bookkeeper", mark: "northL", pose: "sit_point", expr: "happy", face: "finance2", prop: "ledger" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "We want this game to shine for your arena! Because we pay flights and performer retainers upfront, we can keep Saturday with a 50% deposit (NT$30,000 before game day)—or shift to Test Week 10.",
      ttsText: "We want this game to shine for your arena! <short pause> Because we pay flights and retainers upfront, we can do Saturday with a fifty-percent deposit of thirty thousand, or shift to Test Week Ten.",
      voiceStyle: "confident collaborative negotiation, lively articulate pace, warm professional firmness",
      cam: { type: "ots", target: "judy", other: "finance2", side: -1, dist: 2.3 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep06-b15",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 13 · Cash Simulator",
        cash: "Run the 4-Week Cash Calendar!",
        minaHours: "7 / 10h Test",
        concept: "Interactive Cash Sim"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_think", expr: "thinking", face: "camera", prop: "folder" },
        { id: "bookkeeper", mark: "northL", pose: "sit_listen", expr: "serious", face: "judy", prop: "ledger" },
        { id: "finance2", mark: "headR", pose: "sit_listen", expr: "neutral", face: "judy", prop: "folder" }
      ],
      speaker: "narrator",
      speakerLabel: "Cash Calendar Simulator",
      line: "Your turn at the Second Team's table! Test all 4 options in the Cash Calendar Simulator and watch what happens to Bank Cash versus Net Profit.",
      ttsText: "Your turn at the Second Team's table! <short pause> Test all four options in the Cash Calendar Simulator and watch what happens to Bank Cash versus Net Profit.",
      voiceStyle: "bright interactive challenge energy, crisp brisk phrasing",
      cam: { type: "wide", target: "judy", other: null, side: 1, dist: 3.2 },
      sfx: "question-rise",
      bgm: "tech-focus",
      duration: 6.8,
      checkpoint: {
        id: "ep06-cp2",
        kind: "cashSim",
        badge: "CHECKPOINT 2 · INTERACTIVE CASH CALENDAR",
        title: "Second Team Offer: Protect Cash Without Killing Profit",
        prompt: "Starting cash is NT$130,000, Home Game 1 payment (NT$60K) arrives Dec 8 (8 days late), and Tue Dec 1 payday pays everyone NT$20,000 on time. Test an option to see Lowest Cash Point vs. NT$100,000 Floor!",
        options: [
          {
            id: "a",
            label: "Accept Dec 5 as offered (45-day terms, no deposit, no owner loan)",
            isBest: false,
            outcomeTag: "FLOOR BREACH",
            feedback: "Profit jumps to NT$27,000—but paying NT$20K payday + NT$25K pre-game costs drops bank cash to NT$85,000! Without at least a NT$15,000 owner loan, you breach the NT$100,000 red line.",
            cashResult: {
              label: "Accept As-Is (45d)",
              opening: 130000,
              lowPoint: 85000,
              floor: 100000,
              profit: 27000,
              status: "BREACH"
            }
          },
          {
            id: "b",
            label: "Negotiate 50% Deposit (NT$30,000 upfront before Dec 5 game)",
            isBest: true,
            outcomeTag: "BEST FIT · SAFE + NT$27K",
            feedback: "Strongest win-win! The NT$30,000 deposit covers pre-game outflows before the game, keeping your lowest bank cash at NT$115,000 (+NT$15,000 headroom above the floor) while earning the full NT$27,000 profit!",
            cashResult: {
              label: "50% Deposit (NT$30K)",
              opening: 130000,
              lowPoint: 115000,
              floor: 100000,
              profit: 27000,
              status: "SAFE"
            }
          },
          {
            id: "c",
            label: "Move the game to Test Week 10 (after Dec 8 Game 1 payment arrives)",
            isBest: false,
            outcomeTag: "SAFE · DELAYED",
            feedback: "Smart backup! Waiting until Game 1's NT$60,000 clears keeps lowest cash at NT$110,000 (above floor) and preserves NT$27,000 profit—though you still carry 45-day credit risk afterward unless you also add a deposit.",
            cashResult: {
              label: "Move to Test Wk 10",
              opening: 130000,
              lowPoint: 110000,
              floor: 100000,
              profit: 27000,
              status: "SAFE"
            }
          },
          {
            id: "d",
            label: "Decline the Second Team's Dec 5 offer entirely",
            isBest: false,
            outcomeTag: "SAFE · LOW PROFIT",
            feedback: "Keeps bank cash safely at NT$110,000 (above the floor), but leaves test net profit stuck at just NT$2,000 and misses a real opportunity to test deposit terms with a second buyer.",
            cashResult: {
              label: "Decline Dec 5",
              opening: 130000,
              lowPoint: 110000,
              floor: 100000,
              profit: 2000,
              status: "SAFE"
            }
          }
        ],
        takeaway: "Always run the Cash Calendar BEFORE saying yes. A 50% deposit turns a cash-crushing 45-day contract into safe, self-funding growth!"
      }
    },
    {
      id: "ep06-b16",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 13 · New Finance Rules",
        cash: "NT$115K Low Point (Safe!)",
        minaHours: "7 / 10h Test",
        concept: "Payment Priority & Monday Check"
      },
      cast: [
        { id: "judy", mark: "standBoard", pose: "point", expr: "proud", face: "camera", prop: null },
        { id: "bookkeeper", mark: "northL", pose: "sit_talk", expr: "happy", face: "judy", prop: "ledger" },
        { id: "mina", mark: "northC", pose: "sit_listen", expr: "happy", face: "judy", prop: "clipboard" },
        { id: "liaison", mark: "northR", pose: "sit_listen", expr: "proud", face: "judy", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Back in our war room, we're locking in 2 permanent cash rules: the Payment Priority Rule—freelancers get paid first on payday—and a 15-minute Monday-Morning Cash Check every single week.",
      ttsText: "Back in our war room, we're locking in two permanent rules! <short pause> First, freelancers get paid on time under our Payment Priority Rule. Second, a fifteen-minute Monday-Morning Cash Check every week!",
      voiceStyle: "decisive confident leadership, upbeat brisk momentum, clear rising energy",
      cam: { type: "board", target: "judy", other: null, side: 1, dist: 3.0 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "TWO PERMANENT CASH RULES",
        badge: "PAYMENT PRIORITY & MONDAY CHECK",
        accent: "#2d8a68",
        layout: "split",
        left: {
          heading: "Payment Priority Rule",
          items: [
            "1. Performer & Interpreter paid on payday",
            "2. Fixed obligations & pre-agreed travel",
            "3. Never shift client delays onto staff",
            "4. Below NT$100K? Owner loan or deposit!"
          ]
        },
        right: {
          heading: "Monday-Morning Cash Check",
          items: [
            "Bookkeeper verifies actual bank balance",
            "Forecast lowest cash for next 4 weeks",
            "Stress-test: 'What if AR is 1 wk late?'",
            "Below NT$130K triggers early action!"
          ]
        },
        footer: "From reactive panic to proactive weekly visibility"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep06-b17",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 13 · Big-Picture Finance",
        cash: "Return on Equity Drivers",
        minaHours: "7 / 10h Test",
        concept: "DuPont Analysis Bridge"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "pointup", expr: "happy", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "bookkeeper", mark: "seat4", pose: "sit_listen", expr: "happy", face: "profWu", prop: "ledger" }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Zoom out with DuPont Analysis! Return on Equity (ROE) = Profit Margin (ROS) × Asset Turnover × Financial Leverage—so fast cash collection turns small capital into real strength without risky debt.",
      ttsText: "Zoom out with DuPont Analysis! <short pause> Return on equity equals profit margin times asset turnover times financial leverage. Fast cash collection turns small capital into real strength!",
      voiceStyle: "crisp professor insight, smooth lively pacing, bright lift on real strength",
      cam: { type: "board", target: "profWu", other: null, side: 1, dist: 2.9 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "DUPONT ANALYSIS · HOW SMALL FIRMS WIN",
        badge: "ROE = ROS × TURNOVER × LEVERAGE",
        accent: "#6b46c1",
        layout: "metrics",
        metrics: [
          { label: "Profit Margin (ROS)", value: "Price − Costs", sub: "42% CM feeds bottom-line ROS", tone: "ok" },
          { label: "Asset Turnover", value: "Fast Cash", sub: "50% deposit beats 45-day AR drag!", tone: "info" },
          { label: "Leverage", value: "Low Debt", sub: "Don't borrow from unpaid workers", tone: "warn" },
          { label: "Result", value: "Healthy ROE", sub: "Growth that actually survives", tone: "ok" }
        ],
        footer: "Slow receivables destroy asset turnover AND starve liquidity"
      },
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep06-b18",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 13 · Real-World Mirror 1",
        cash: "Bank vs. Records",
        minaHours: "7 / 10h Test",
        concept: "Home Lifestyle Organizer"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "talk", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "surprised", face: "profWu", prop: null },
        { id: "bookkeeper", mark: "seat4", pose: "sit_listen", expr: "serious", face: "profWu", prop: "ledger" }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Think this only happens in class? Taiwan's Home Lifestyle Organizer ran for 2 years thinking clients had paid—because blended moving revenue hid uncollected bills. 'The records said paid, but the bank had no money!'",
      ttsText: "Think this only happens in class? <short pause> Taiwan's Home Lifestyle Organizer ran two years thinking bills were paid, until they looked closely: <short pause> the records said paid, but the bank had no money!",
      voiceStyle: "dramatic real-world storytelling, brisk pacing with punchy unforgettable ending",
      cam: { type: "medium", target: "profWu", other: null, side: -1, dist: 2.3 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      board: {
        title: "REAL-WORLD MIRROR · 'RECORDS SAID PAID'",
        badge: "HOME LIFESTYLE ORGANIZER · BYD · CARILLION",
        accent: "#d97706",
        layout: "bullets",
        bullets: [
          "Home Lifestyle Organizer: Blended revenue hid 2 years of unpaid AR!",
          "BYD (2023–25): 127–275d supplier terms + Dilian IOUs → 60-day reform",
          "Carillion UK (2018): Paid £79M dividend → collapsed w/ £29M cash!",
          "Historical truth: From Ming mutinies to modern crews, people won't wait forever"
        ],
        footer: "Verify every deposit in the bank — never confuse accounting paper with cash"
      },
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep06-b19",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 13 · Real-World Mirror 2",
        cash: "Supply-Chain Squeeze",
        minaHours: "7 / 10h Test",
        concept: "BYD & Carillion UK"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "point", expr: "serious", face: "camera", prop: null },
        { id: "judy", mark: "seat1", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "seat2", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Scale it up to giants! BYD's long supplier payment terms and electronic IOUs pushed Beijing's June 2025 60-day rule. And UK giant Carillion paid a £79M dividend right before collapsing with £29M in cash!",
      ttsText: "Scale it up to giants! BYD's long supplier terms sparked a sixty-day rule in twenty twenty-five. <short pause> And UK giant Carillion paid a huge dividend right before collapsing with almost no cash!",
      voiceStyle: "energetic fast-paced historical sweep, vivid rising-and-falling pitch inflection",
      cam: { type: "wide", target: "profWu", other: null, side: 1, dist: 3.1 },
      sfx: "soft-pop",
      bgm: "tech-focus",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep06-b20",
      scene: "accountingOffice",
      mood: "morning",
      hud: {
        week: "Week 13 → Mon Dec 7 (Day 64)",
        cash: "NT$120K · Game 1 Due Tomorrow",
        minaHours: "7 / 10h Test",
        concept: "Cash Almost Clear — Cost Remains"
      },
      cast: [
        { id: "bookkeeper", mark: "bookSeat", pose: "sit_talk", expr: "happy", face: "judy", prop: "ledger" },
        { id: "judy", mark: "guestSeat", pose: "sit_listen", expr: "thinking", face: "bookkeeper", prop: null }
      ],
      speaker: "bookkeeper",
      speakerLabel: "Bookkeeper (Finance)",
      line: "Monday, Dec 7 update: the Home Team just confirmed our NT$60,000 lands tomorrow—Tuesday, Dec 8, 8 days late—so we can clear the held NT$10,000 then. On paper, our NT$120,000 balance looks calm again.",
      ttsText: "Monday, December seventh update: the Home Team confirmed sixty thousand lands tomorrow, Tuesday December eighth, so we can clear the held ten thousand then. <short pause> On paper, our balance looks calm again.",
      voiceStyle: "measured relief with subtle cautionary undertone, steady crisp rhythm",
      cam: { type: "two", target: "bookkeeper", other: "judy", side: 1, dist: 2.2 },
      sfx: "positive-chime",
      bgm: "reflection",
      duration: 8.0,
      checkpoint: null
    },
    {
      id: "ep06-b21",
      scene: "liaisonOffice",
      mood: "morning",
      hud: {
        week: "Next Up · Mon Dec 7 Crisis",
        cash: "NT$120K · NT$2K Profit",
        minaHours: "14 / 10h BURNOUT!",
        concept: "Cliffhanger: Trust Fractured"
      },
      cast: [
        { id: "liaison", mark: "liaisonSeat", pose: "sit_phone", expr: "worried", face: "camera", prop: "phone" },
        { id: "judy", mark: "doorway", pose: "idle", expr: "worried", face: "liaison", prop: null }
      ],
      speaker: "liaison",
      speakerLabel: "Performer Liaison",
      line: "Judy... you need to see this Korean message from the performer. She's asking if pay will stay late—and she just got a January offer from a team in Korea.",
      ttsText: "Judy, you need to see this Korean message from our performer. <short pause> She's asking if pay will slip again... <short pause> and a team in Korea just offered her January!",
      voiceStyle: "tense quiet shock, quickened urgent warning, dramatic drop on January",
      cam: { type: "medium", target: "liaison", other: null, side: 1, dist: 2.1 },
      sfx: "digital-glitch",
      bgm: "reflection",
      duration: 7.6,
      checkpoint: null
    },
    {
      id: "ep06-b22",
      scene: "minaOffice",
      mood: "night",
      hud: {
        week: "Next Up · Mon Dec 7 Crisis",
        cash: "NT$120K · NT$2K Profit",
        minaHours: "14 / 10h · Past 11 p.m.!",
        concept: "Cliffhanger: Mina's Message"
      },
      cast: [
        { id: "mina", mark: "opsSeat", pose: "sit_worried", expr: "sad", face: "camera", prop: "phone" }
      ],
      speaker: "mina",
      speakerLabel: "Mina (11:15 p.m.)",
      line: "14 hours this week... it's past 11:00 p.m. again. I don't want to let Judy down, but I can't keep doing this.",
      ttsText: "Fourteen hours this week... <short pause> and it's past eleven p.m. again. I don't want to let Judy down, <short pause> but I just can't keep doing this.",
      voiceStyle: "soft exhausted honesty, slow poignant pause, gentle emotional drop",
      cam: { type: "close", target: "mina", other: null, side: -1, dist: 1.8 },
      sfx: "soft-impact",
      bgm: "reflection",
      duration: 6.8,
      checkpoint: null
    },
    {
      id: "ep06-b23",
      scene: "yzuClassroom",
      mood: "dusk",
      hud: {
        week: "Next · Episode 7 Climax",
        cash: "Cash Stabilized · People Strained",
        minaHours: "14 / 10h Burnout",
        concept: "From Cash to Leadership"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "talk", expr: "serious", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Cash survived—but the people holding this company together are at their breaking point. Next in Episode 7: Motivation, Leadership, and the night Judy made an impulsive promise!",
      ttsText: "Cash survived, but the people holding this company together are at their breaking point! <short pause> Next in Episode Seven: Leadership, Motivation, and the night Judy made a secret promise!",
      voiceStyle: "gripping episode teaser, dynamic rising tension, crisp energetic delivery",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.2 },
      sfx: "clean-whoosh",
      bgm: "tech-focus",
      duration: 7.8,
      checkpoint: null
    }
  ]
};
