export default {
  id: "ep01",
  number: 1,
  title: "The Viral Mirage",
  zhTitle: "第 1 集｜爆紅不等於公司",
  weeks: "Weeks 1–2",
  polc: ["P", "O", "L"],
  pdca: "Plan",
  businessFunc: "Whole Business · HR",
  durationEstSec: 183,
  summary:
    "Judy's YouTube fame sparks three companies and four flattering offers in a single week—until a midnight group-chat message exposes the founder switchboard bottleneck.",
  learningGoals: [
    "Separate Facts, Inferences, and Open Questions before making any business commitment",
    "Distinguish registered capital, revenue, and actual cash in the bank",
    "Apply the Four Promise Questions, Mintzberg's 10 managerial roles, and the 5-Step Delegation Ladder"
  ],
  realWorldMirror: {
    title: "MOEA Taiwan Filings & Starlight Talent",
    body:
      "Public company registrations show legal capital—never cash in the bank. Even an 8-person agency like Starlight Talent avoids founder burnout only by writing clear spending limits and decision lanes."
  },
  chapters: [
    { id: "ch1", title: "1. Four Flattering Offers", beatIndex: 0 },
    { id: "ch2", title: "2. Facts vs. Inferences", beatIndex: 5 },
    { id: "ch3", title: "3. The Midnight Group Chat", beatIndex: 9 },
    { id: "ch4", title: "4. Mintzberg & Delegation", beatIndex: 14 },
    { id: "ch5", title: "5. The 24-Hour Knock", beatIndex: 20 }
  ],
  beats: [
    {
      id: "ep01-b01",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Week 1 · Groundwork",
        cash: "Public Record Only",
        minaHours: "Not Hired Yet",
        concept: "From One Person to a Company"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "talk", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Welcome to CM108G Management at Yuan Ze University—I'm Sonic Wu.",
      ttsText: "Welcome to C M one zero eight G, Management at Yuan Ze University! <short pause> I'm Sonic Wu.",
      voiceStyle: "bright enthusiastic opening, brisk warm professor, crisp rising pitch",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "CM108G · BECOME JUDY",
        badge: "WEEKS 1–2 · PLAN",
        accent: "#2f5d8a",
        layout: "bullets",
        bullets: [
          "Central question: How does one creator become a real company?",
          "Follow 18 weeks mapped to POLC, PDCA & 5 Business Functions",
          "Real public background facts + invented teaching scenario",
          "No business jargon assumed—every tool learned in live action"
        ],
        footer: "Yuan Ze University · College of Management"
      },
      duration: 5.5,
      checkpoint: null
    },
    {
      id: "ep01-b02",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Week 1 · Groundwork",
        cash: "Public Record Only",
        minaHours: "Not Hired Yet",
        concept: "POLC · PDCA · Real vs. Scenario"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "point", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Judy is a real Korean creator in Taiwan whose viral channel grew into cheerleading work. Everything inside our office scenes is an invented teaching scenario—where 'the test' means a 12-week trial—mapped onto POLC (Planning, Organizing, Leading, Controlling) and PDCA (Plan, Do, Check, Act)!",
      ttsText: "Judy is a real Korean creator in Taiwan, and our office scenes are an invented teaching scenario—where a test means a twelve-week trial! <short pause> We'll map every move onto Planning, Organizing, Leading, Controlling—and Plan, Do, Check, Act!",
      voiceStyle: "energetic clear framing, expressive lively inflection, upbeat brisk pace",
      cam: { type: "medium", target: "profWu", other: null, side: -1, dist: 2.5 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      board: {
        title: "TWO SEPARATE LAYERS · POLC × PDCA",
        badge: "GROUND RULES",
        accent: "#2d8a68",
        layout: "split",
        left: {
          heading: "Real Public Record",
          items: [
            "YouTube channel @judy777",
            "3 MOEA Taiwan companies (2023–2025)",
            "Taipei East Power & Tokki Cutie",
            "Never judge real Judy's character"
          ]
        },
        right: {
          heading: "Invented Practice Scenario",
          items: [
            "Office cast: Mina, Liaison, Bookkeeper",
            "Pro volleyball 'home team' trial",
            "Exact cash, hours & contracts",
            "'Test' = 12-week Option A trial"
          ]
        },
        footer: "Always label what is real vs. invented for learning"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep01-b03",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Week 1 · Groundwork",
        cash: "Unknown in Public",
        minaHours: "Not Hired Yet",
        concept: "Registered Capital ≠ Cash"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "pointup", expr: "serious", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Look at Taiwan's MOEA company filings: three companies registered between 2023 and 2025, from NT$100,000 to NT$500,000. Catch the first trap—registered capital is a legal filing, never cash in the bank, revenue, or profit!",
      ttsText: "Look at Taiwan's official company filings: three firms registered between twenty twenty-three and twenty twenty-five! <short pause> Catch trap number one: registered capital is a legal filing—never cash in the bank, revenue, or profit!",
      voiceStyle: "sharp emphatic teaching tone, rising excitement on key contrast, fast cadence",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.1 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "WEEK 1 · MOEA PUBLIC COMPANY FILINGS",
        badge: "PUBLIC FACTS",
        accent: "#d97706",
        layout: "metrics",
        metrics: [
          { label: "Content Firm (2023)", value: "NT$500K", sub: "Started NT$360K", tone: "info" },
          { label: "Food Firm (2025)", value: "NT$333K", sub: "Started NT$100K", tone: "info" },
          { label: "Cheer Firm (2025)", value: "NT$100K", sub: "July 2025 filing", tone: "info" },
          { label: "Bank Cash?", value: "UNKNOWN", sub: "Capital ≠ Bank Cash!", tone: "danger" }
        ],
        footer: "Source: Taiwan MOEA public records (2023–2025)"
      },
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep01-b04",
      scene: "judyOffice",
      mood: "day",
      hud: {
        week: "Week 1 · Pre-Test",
        cash: "Scenario Start",
        minaHours: "Not Hired Yet",
        concept: "4 Flattering Offers"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_phone", expr: "surprised", face: "camera", prop: "phone" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Wait—four offers in one week? A pro volleyball team wants Korean cheerleaders, a festival wants a performer, a snack brand offers NT$100,000 for a video, and a restaurant wants a joint menu!",
      ttsText: "Wait—four offers in one single week? <short pause> A pro volleyball team, a festival organizer, a snack brand offering one hundred thousand NT dollars for a video, and a restaurant asking for a joint menu!",
      voiceStyle: "breathless thrilled surprise, rapid upward inflection, bright energy",
      cam: { type: "establishing", target: "judy", other: null, side: 1, dist: 3.2 },
      sfx: "clean-whoosh",
      bgm: "tech-focus",
      board: {
        title: "FOUR OFFERS IN ONE WEEK",
        badge: "PRACTICE SCENARIO",
        accent: "#2f5d8a",
        layout: "table",
        headers: ["Caller", "Request", "Points Toward"],
        rows: [
          ["Pro Volleyball Team", "Korean cheer appearances", "Option A · Expansion"],
          ["Festival Organizer", "1 Korean performer", "Option B · Boutique"],
          ["Snack Brand", "NT$100K video (NT$40K cost)", "Option C · Content"],
          ["Local Restaurant", "Joint menu launch", "Option C · Brand"]
        ],
        footer: "Visibility brings offers fast—can one founder deliver them all?"
      },
      duration: 8.5,
      checkpoint: null
    },
    {
      id: "ep01-b05",
      scene: "judyOffice",
      mood: "day",
      hud: {
        week: "Week 1 · Pre-Test",
        cash: "Scenario Start",
        minaHours: "Not Hired Yet",
        concept: "3 Strategic Options"
      },
      cast: [
        { id: "judy", mark: "standRack", pose: "cheer", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "With half a million subscribers, people already trust my face! Should I expand into cheerleading—Option A, stay boutique—Option B, or focus on content—Option C? Why not just say yes to all of them?",
      ttsText: "With half a million subscribers, people already trust my face! <short pause> Should I expand in Option A, stay boutique in Option B, or return to content in Option C? Why not just say yes to all four?",
      voiceStyle: "confident optimistic rush, playful rising intonation, lively pacing",
      cam: { type: "medium", target: "judy", other: null, side: -1, dist: 2.3 },
      sfx: "soft-pop",
      bgm: "tech-focus",
      duration: 8.0,
      checkpoint: null
    },
    {
      id: "ep01-b06",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 1 · Groundwork",
        cash: "Scenario Start",
        minaHours: "Not Hired Yet",
        concept: "Facts vs. Inferences"
      },
      cast: [
        { id: "profWu", mark: "boardSide", pose: "point", expr: "thinking", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Hold on! Think of a viral post that puts fifty hungry people outside a tiny family restaurant. Viral attention creates the queue—not the kitchen capacity! That's why managers separate Facts, Inferences, and Open Questions.",
      ttsText: "Hold on! Think of a viral video putting fifty hungry people outside a tiny family restaurant. <short pause> Viral attention creates the line—not the kitchen! Always separate facts, inferences, and open questions.",
      voiceStyle: "wry incisive teaching humor, punchy crisp contrast, brisk rhythm",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.1 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "WEEK 1 · FACTS VS. INFERENCES",
        badge: "CORE TOOL",
        accent: "#2d8a68",
        layout: "split",
        left: {
          heading: "Verified Fact (Dated Source)",
          items: [
            "Channel @judy777 has huge reach",
            "3 MOEA firms exist on public record",
            "Snack brand offers NT$100K (NT$40K cost)"
          ]
        },
        right: {
          heading: "Inference / Open Question",
          items: [
            "Inference: 'She has plenty of cash'",
            "Inference: 'She can deliver 4 deals'",
            "Open: Who actually does the work?"
          ]
        },
        footer: "Viral queue ≠ kitchen capacity"
      },
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep01-b07",
      scene: "yzuClassroom",
      mood: "day",
      hud: {
        week: "Week 1 · Groundwork",
        cash: "Scenario Start",
        minaHours: "Not Hired Yet",
        concept: "4 Promise Questions"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "talk", expr: "serious", face: "camera", prop: "clipboard" }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Before saying yes, ask the Four Questions Behind a Promise: who makes the promise, who does the work, who receives payment, and who bears the consequences? That separates Creator, Manager, and Entrepreneur!",
      ttsText: "Before saying yes, ask the Four Promise Questions! <short pause> Who promises, who does the work, who receives payment, and who bears the consequences? That separates the creator from the manager.",
      voiceStyle: "crisp authoritative cadence, rhythmic list emphasis, brisk engaging energy",
      cam: { type: "close", target: "profWu", other: null, side: 1, dist: 1.9 },
      sfx: "soft-click",
      bgm: "warm-classroom",
      board: {
        title: "FOUR QUESTIONS BEHIND A PROMISE",
        badge: "OPERATING BOUNDARY",
        accent: "#2f5d8a",
        layout: "table",
        headers: ["Promise Question", "Creator Lens", "Manager Check"],
        rows: [
          ["1. Who promises?", "Judy's public face", "Is it written & bounded?"],
          ["2. Who does the work?", "Assumed 'the team'", "Who has spare hours?"],
          ["3. Who receives payment?", "Looks like NT$100K", "After NT$40K cost & lag?"],
          ["4. Who bears risk?", "Reputation on Judy", "Who fixes a late shoot?"]
        ],
        footer: "Mitani's 4 Questions: Target · Value · Capability · Revenue Model"
      },
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep01-b08",
      scene: "judyOffice",
      mood: "day",
      hud: {
        week: "Week 1 · Decision Check",
        cash: "Scenario Start",
        minaHours: "Not Hired Yet",
        concept: "4 Promise Questions"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_think", expr: "thinking", face: "camera", prop: "phone" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "The snack brand wants a quick reply on the NT$100,000 video, with NT$40,000 in outsourced production cost. I'm tempted to text back 'yes' right now—wait, what should I check FIRST?",
      ttsText: "The snack brand wants an answer on that one hundred thousand NT dollar video, with forty thousand in production costs. <short pause> Wait—before texting yes, what is my very first management check?",
      voiceStyle: "curious hesitant pause, thoughtful rising inflection, engaging puzzle tone",
      cam: { type: "close", target: "judy", other: null, side: 1, dist: 1.85 },
      sfx: "question-rise",
      bgm: "tech-focus",
      duration: 7.8,
      checkpoint: {
        id: "ep01-cp1",
        kind: "choice",
        badge: "CHECKPOINT · WEEK 1",
        title: "Four Flattering Offers — What Do We Check First?",
        prompt:
          "A snack brand offers NT$100,000 for a sponsored video (NT$40,000 outsourced cost) while three other offers sit in Judy's inbox. What is the FIRST management step?",
        options: [
          {
            id: "a",
            label: "Look up Judy's NT$500,000 MOEA registered capital to confirm she can fund all four offers.",
            isBest: false,
            feedback:
              "Watch out for the classic Week 1 trap! Registered capital is a legal filing—never cash in the bank. It tells you nothing about current bank balance or staff capacity.",
            outcomeTag: "Capital Trap"
          },
          {
            id: "b",
            label: "Run the 4 Promise Questions and separate Facts, Inferences, and Open Questions on work capacity and cash.",
            isBest: true,
            feedback:
              "Spot on! Checking who promises, who does the work, who receives payment, and who bears consequences exposes hidden bottlenecks before you overcommit.",
            outcomeTag: "Framework Fit"
          },
          {
            id: "c",
            label: "Say yes to all four immediately because 500,000 subscribers guarantee every partner will succeed.",
            isBest: false,
            feedback:
              "That's the viral mirage! High visibility brings requests to your door, just like a viral line outside a small restaurant, but it cannot cook the meals or manage four contracts at once.",
            outcomeTag: "Viral Mirage"
          }
        ],
        takeaway:
          "Visibility is not a company. Always separate Facts, Inferences, and Open Questions—and run the 4 Promise Questions—before making commitments."
      }
    },
    {
      id: "ep01-b09",
      scene: "judyOffice",
      mood: "dusk",
      hud: {
        week: "Week 1 → Week 2",
        cash: "Scenario Base",
        minaHours: "Hiring Mina",
        concept: "Causation vs. Effectuation"
      },
      cast: [
        { id: "judy", mark: "standBoard", pose: "think", expr: "serious", face: "camera", prop: "folder" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Okay—no gut guesses! Instead of causation—starting from a huge fixed target—I'll use effectuation: starting with the means already in my hands, and hiring a coordinator so I stop running four lines solo!",
      ttsText: "Okay, no gut guesses! Instead of causation—starting from a huge fixed target—I'll use effectuation: <short pause> starting with the means already in hand, and hiring a bilingual coordinator to stop running solo!",
      voiceStyle: "determined upbeat resolve, brisk clarity, lively forward momentum",
      cam: { type: "medium", target: "judy", other: null, side: 1, dist: 2.3 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep01-b10",
      scene: "minaOffice",
      mood: "day",
      hud: {
        week: "Week 2 · Roles",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "Meet Mina (Ops Coordinator)"
      },
      cast: [
        { id: "mina", mark: "opsSeat", pose: "sit_type", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Hi, I'm Mina—operations coordinator and bilingual bridge! I track content shoots, food service, and event schedules in a forty-hour week, and I wrap by 6:00 p.m. for family care.",
      ttsText: "Hi, I'm Mina—operations coordinator and bilingual bridge! <short pause> I track content shoots, food service, and event schedules in a forty-hour week, wrapping by six p.m. for family care.",
      voiceStyle: "warm crisp competence, friendly bright cadence, brisk natural pace",
      cam: { type: "medium", target: "mina", other: null, side: 1, dist: 2.2 },
      sfx: "clean-whoosh",
      bgm: "warm-classroom",
      board: {
        title: "MINA'S 40-HOUR BASELINE",
        badge: "WEEK 2 · CAPACITY",
        accent: "#2d8a68",
        layout: "metrics",
        metrics: [
          { label: "Content & Video", value: "19 hrs", sub: "Core channel work", tone: "info" },
          { label: "Food Service", value: "8 hrs", sub: "Supplier & ops", tone: "info" },
          { label: "General Admin", value: "8 hrs", sub: "Records & billing", tone: "info" },
          { label: "Spare Margin", value: "5 hrs", sub: "No work after 18:00", tone: "warn" }
        ],
        footer: "Hiring Mina helps—only if Judy stops bypassing her!"
      },
      duration: 7.6,
      checkpoint: null
    },
    {
      id: "ep01-b11",
      scene: "judyOffice",
      mood: "night",
      hud: {
        week: "Week 2 · Midnight",
        cash: "Scenario Base",
        minaHours: "Off Duty (>18:00)",
        concept: "Midnight Group-Chat Change"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_phone", expr: "happy", face: "camera", prop: "phone" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "It's 11:45 p.m. and the festival organizer just messaged about moving tomorrow's arrival two hours earlier. Mina's already asleep—I'll just drop a quick 'OK!' in the Korean group chat to be helpful!",
      ttsText: "It's eleven forty-five at night, and the festival organizer wants to move tomorrow's arrival two hours earlier! <short pause> Mina's asleep, so I'll just drop a quick okay in the group chat myself.",
      voiceStyle: "casual hurried midnight whisper-energy, slightly hasty upbeat tone",
      cam: { type: "close", target: "judy", other: null, side: -1, dist: 1.9 },
      sfx: "soft-pop",
      bgm: "reflection",
      duration: 8.2,
      checkpoint: null
    },
    {
      id: "ep01-b12",
      scene: "loungeHotel",
      mood: "morning",
      hud: {
        week: "Week 2 · Morning Chaos",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "Two Conflicting Times"
      },
      cast: [
        { id: "performer", mark: "standCenter", pose: "phone", expr: "worried", face: "mina", prop: "phone" },
        { id: "interpreter", mark: "standSide", pose: "shrug", expr: "surprised", face: "mina", prop: "clipboard" },
        { id: "mina", mark: "doorway", pose: "surprised", expr: "worried", face: "performer", prop: "phone" }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Wait—why is the Korean performer already downstairs with her luggage two hours early?! My schedule says 10:00 a.m., the interpreter got 10:00 a.m.—nobody told us Judy changed it at midnight!",
      ttsText: "Wait—why is the Korean performer standing in the lobby two hours early?! <short pause> My schedule says ten a.m., the interpreter says ten a.m.—nobody told us Judy moved it at midnight!",
      voiceStyle: "sharp urgent panic, fast rhythmic disbelief, vivid dramatic inflection",
      cam: { type: "wide", target: "performer", other: "mina", side: 1, dist: 3.4 },
      sfx: "soft-impact",
      bgm: "tech-focus",
      board: {
        title: "MIDNIGHT CHAT MELTDOWN",
        badge: "ROLE AMBIGUITY",
        accent: "#c83e3b",
        layout: "bullets",
        bullets: [
          "Judy changed arrival time in midnight chat without updating Mina",
          "Two conflicting times exist: 08:00 (chat) vs. 10:00 (schedule)",
          "Performer waits confused; Interpreter & Mina scramble blind",
          "Good rule asks: 'What allowed two times to exist?'"
        ],
        footer: "Informal speed at midnight creates public chaos at dawn"
      },
      duration: 8.4,
      checkpoint: null
    },
    {
      id: "ep01-b13",
      scene: "loungeHotel",
      mood: "morning",
      hud: {
        week: "Week 2 · Trust Gap",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "Psychological Contract"
      },
      cast: [
        { id: "performer", mark: "sofaL", pose: "sit_worried", expr: "sad", face: "judy", prop: null },
        { id: "judy", mark: "armchair", pose: "sit_think", expr: "worried", face: "performer", prop: null }
      ],
      speaker: "performer",
      speakerLabel: "Korean Performer",
      line: "Judy, last month you warmly promised 'more international opportunities' if I came to Taiwan. Today I'm waiting in a hotel lobby unsure who even leads my schedule—what did that promise actually mean?",
      ttsText: "Judy, last month you warmly promised more international opportunities if I flew to Taiwan. <short pause> Today I'm waiting in a lobby not knowing who runs my schedule. What did that promise really mean?",
      voiceStyle: "quiet hurt sincerity, expressive vulnerable cadence, gentle tension",
      cam: { type: "two", target: "performer", other: "judy", side: 1, dist: 2.5 },
      sfx: "soft-click",
      bgm: "reflection",
      board: {
        title: "PSYCHOLOGICAL CONTRACT",
        badge: "ROUSSEAU (1989)",
        accent: "#6b46c1",
        layout: "split",
        left: {
          heading: "What Judy Meant",
          items: [
            "Warm encouragement over dinner",
            "'Maybe more events next year'",
            "No written dates or guarantee"
          ]
        },
        right: {
          heading: "What Performer Heard",
          items: [
            "Unwritten career commitment",
            "Expected steady Taiwan bookings",
            "Vague warmth breaks trust fast!"
          ]
        },
        footer: "Unspoken expectations break harder than written limits"
      },
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep01-b14",
      scene: "judyOffice",
      mood: "day",
      hud: {
        week: "Week 2 · Diagnosis",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "Switchboard Bottleneck"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_listen", expr: "worried", face: "mina", prop: null },
        { id: "mina", mark: "guestL", pose: "sit_talk", expr: "serious", face: "judy", prop: "clipboard" }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Judy, you told fans 'the boss must know how to do everything.' Right now you're acting as a human switchboard—every call routes through your phone, creating role ambiguity and role conflict for all of us.",
      ttsText: "Judy, right now you're acting like a human switchboard! <short pause> Every message routes through your phone, leaving us trapped in role ambiguity—nobody knows who owns the call—and role conflict.",
      voiceStyle: "calm firm honesty, crisp articulate pacing, clear rising emphasis",
      cam: { type: "ots", target: "mina", other: "judy", side: 1, dist: 2.3 },
      sfx: "soft-pop",
      bgm: "tech-focus",
      duration: 8.4,
      checkpoint: null
    },
    {
      id: "ep01-b15",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 2 · Framework",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "Mintzberg's 10 Roles"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "point", expr: "happy", face: "camera", prop: null },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "neutral", face: "profWu", prop: null },
        { id: "interpreter", mark: "northR", pose: "sit_listen", expr: "neutral", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Managerial work exists long before fancy titles! Henry Mintzberg grouped it into ten roles across three buckets: Interpersonal, Informational, and Decisional. Judy was trying to play all ten at midnight!",
      ttsText: "Managerial work exists long before fancy titles! <short pause> Henry Mintzberg grouped it into ten roles across three families: Interpersonal, Informational, and Decisional. One founder cannot play all ten at midnight!",
      voiceStyle: "lively classroom energy, clear structural punch, bright varied intonation",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.2 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "WEEK 2 · MINTZBERG'S 10 MANAGERIAL ROLES",
        badge: "MINTZBERG (1973)",
        accent: "#2f5d8a",
        layout: "table",
        headers: ["Role Family", "Specific Roles", "In Judy's Company"],
        rows: [
          ["Interpersonal", "Figurehead · Leader · Liaison", "Public face, team tone, club ties"],
          ["Informational", "Monitor · Disseminator · Spokesperson", "Track changes, share ONE schedule"],
          ["Decisional", "Entrepreneur · Disturbance Handler", "Pick options, fix game-day shocks"],
          ["Decisional", "Resource Allocator · Negotiator", "Set budgets, sign client terms"]
        ],
        footer: "Spread the 10 roles cleanly—don't cram them onto one phone"
      },
      duration: 8.8,
      checkpoint: null
    },
    {
      id: "ep01-b16",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 2 · Framework",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "4 Message States"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "talk", expr: "serious", face: "judy", prop: null },
        { id: "judy", mark: "headL", pose: "sit_think", expr: "thinking", face: "profWu", prop: null },
        { id: "mina", mark: "northL", pose: "sit_point", expr: "happy", face: "judy", prop: null },
        { id: "interpreter", mark: "northR", pose: "sit_listen", expr: "neutral", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "First, separate three words people constantly blur: Task Responsibility is doing the work, Decision Right is who may say yes within limits, and Accountability is who answers for the result. Never confuse 'received' with 'committed'!",
      ttsText: "Separate three words people always blur! <short pause> Task responsibility is doing the work, decision right is who may approve within a limit, and accountability is who answers for the outcome.",
      voiceStyle: "crisp energetic teaching rhythm, sharp distinction on each term",
      cam: { type: "two", target: "judy", other: "mina", side: 1, dist: 2.6 },
      sfx: "soft-click",
      bgm: "warm-classroom",
      board: {
        title: "RESPONSIBILITY · DECISION RIGHT · ACCOUNTABILITY",
        badge: "4 MESSAGE STATES",
        accent: "#2d8a68",
        layout: "split",
        left: {
          heading: "Three Distinct Jobs",
          items: [
            "Task Responsibility: Mina builds schedule",
            "Decision Right: Mina adjusts within limit",
            "Accountability: Judy answers to client"
          ]
        },
        right: {
          heading: "4 Message States",
          items: [
            "1. Received (we saw it—NOT yes!)",
            "2. Under review (checking rules)",
            "3. Approved (owner agreed)",
            "4. Committed (sent to outside party)"
          ]
        },
        footer: "Never turn a midnight 'seen' into an accidental contract"
      },
      duration: 9.0,
      checkpoint: null
    },
    {
      id: "ep01-b17",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 2 · Delegation",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "5-Step Delegation Ladder"
      },
      cast: [
        { id: "profWu", mark: "standBoard", pose: "pointup", expr: "happy", face: "camera", prop: null },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "happy", face: "profWu", prop: null },
        { id: "mina", mark: "northL", pose: "sit_listen", expr: "proud", face: "profWu", prop: null },
        { id: "interpreter", mark: "northR", pose: "sit_listen", expr: "neutral", face: "profWu", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Delegation isn't 'all or nothing'—it's a 5-Step Ladder! Step 1 Prepare, Step 2 Recommend, Step 3 Decide within a limit—like Mina spending up to NT$5,000 for travel—Step 4 Commit, and Step 5 Own an area!",
      ttsText: "Delegation isn't all or nothing—it's a five-step ladder! <short pause> Prepare, recommend, decide within a limit—like Mina spending up to five thousand NT dollars on travel—commit for the company, and own an area!",
      voiceStyle: "bright building excitement up the five steps, brisk clear cadence",
      cam: { type: "board", target: null, other: null, side: 1, dist: 3.2 },
      sfx: "marker-scratch",
      bgm: "warm-classroom",
      board: {
        title: "THE 5-STEP DELEGATION LADDER",
        badge: "MINA'S NT$5K LIMIT",
        accent: "#2f5d8a",
        layout: "table",
        headers: ["Step", "Team Member May Do", "Example for Mina"],
        rows: [
          ["1. Prepare", "Gather facts & spot problems", "Collect client dates & costs"],
          ["2. Recommend", "Compare & propose one plan", "Propose two travel options"],
          ["3. Decide w/ Limit", "Decide inside stated budget", "Spend ≤ NT$5,000 in travel budget"],
          ["4. Commit", "Confirm bounded external terms", "Confirm rehearsal time in writing"],
          ["5. Own Area", "Run recurring workflow", "Contracts & >NT$5K stay w/ Judy!"]
        ],
        footer: "Ladder steps describe task authority—never a person's worth"
      },
      duration: 9.2,
      checkpoint: null
    },
    {
      id: "ep01-b18",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 2 · Real Mirror",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "Starlight Talent & AI Oversight"
      },
      cast: [
        { id: "judy", mark: "headL", pose: "sit_talk", expr: "happy", face: "mina", prop: null },
        { id: "mina", mark: "northL", pose: "sit_talk", expr: "happy", face: "judy", prop: "folder" },
        { id: "interpreter", mark: "northR", pose: "sit_listen", expr: "happy", face: "judy", prop: null }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Just like Starlight Talent—an eight-person agency where coordinators spend up to NT$5,000 while founders sign major contracts. And if we use AI to draft schedules, a named human still reviews every line!",
      ttsText: "Just like Starlight Talent—an eight-person agency where coordinators spend up to five thousand NT dollars while founders sign contracts! <short pause> And if AI drafts a schedule, a real human still reviews every single line.",
      voiceStyle: "warm inspired realization, brisk smooth flow, confident tone",
      cam: { type: "two", target: "judy", other: "mina", side: -1, dist: 2.5 },
      sfx: "soft-pop",
      bgm: "warm-classroom",
      duration: 8.6,
      checkpoint: null
    },
    {
      id: "ep01-b19",
      scene: "meetingRoom",
      mood: "day",
      hud: {
        week: "Week 2 · Decision Check",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "Delegation Ladder Check"
      },
      cast: [
        { id: "mina", mark: "northL", pose: "sit_phone", expr: "thinking", face: "camera", prop: "phone" },
        { id: "judy", mark: "headL", pose: "sit_listen", expr: "neutral", face: "mina", prop: null },
        { id: "interpreter", mark: "northR", pose: "sit_listen", expr: "neutral", face: "mina", prop: null }
      ],
      speaker: "mina",
      speakerLabel: "Mina",
      line: "Quick check of our new rules! The festival organizer asks to shift rehearsal by one hour and book a NT$3,500 shuttle van—plus asks if we can sign a second show next month. What can I decide myself?",
      ttsText: "Quick check of our new map! The festival asks to shift rehearsal by one hour and add a three thousand five hundred NT dollar shuttle van—<short pause> plus sign a second show next month. What can I decide myself?",
      voiceStyle: "engaged brisk challenge, crisp questioning lift, energetic tone",
      cam: { type: "close", target: "mina", other: null, side: 1, dist: 1.9 },
      sfx: "question-rise",
      bgm: "tech-focus",
      duration: 8.8,
      checkpoint: {
        id: "ep01-cp2",
        kind: "choice",
        badge: "CHECKPOINT · WEEK 2",
        title: "Place Mina on the 5-Step Delegation Ladder",
        prompt:
          "Under Judy's new Role and Decision Map (Mina may spend up to NT$5,000 inside the travel budget and adjust same-day rehearsal times; Judy decides all contracts and >NT$5,000), how should Mina respond?",
        options: [
          {
            id: "a",
            label: "Wait for Judy on everything—don't book the NT$3,500 van or move rehearsal until Judy replies.",
            isBest: false,
            feedback:
              "That recreates the switchboard bottleneck! The NT$3,500 shuttle is inside Mina's NT$5,000 travel limit (Step 3: Decide within a limit).",
            outcomeTag: "Bottleneck Returns"
          },
          {
            id: "b",
            label: "Approve the NT$3,500 van & same-day time check in writing (Steps 3–4), and mark the second show 'received, under review' for Judy (Steps 1–2).",
            isBest: true,
            feedback:
              "Exactly right! One person can stand at different steps for different tasks: Mina handles routine travel ≤NT$5,000 fast, while Judy keeps new external contracts.",
            outcomeTag: "Clean Delegation"
          },
          {
            id: "c",
            label: "Confirm both the shuttle and next month's second show immediately so the client feels welcomed.",
            isBest: false,
            feedback:
              "Careful! Committing to a brand-new show crosses Mina's decision right and risks another psychological contract or capacity blow-up.",
            outcomeTag: "Over-Commitment"
          }
        ],
        takeaway:
          "Delegation matches task authority to clear limits: routine decisions move fast within NT$5,000, while contracts stay with the accountable owner."
      }
    },
    {
      id: "ep01-b20",
      scene: "judyOffice",
      mood: "dusk",
      hud: {
        week: "Week 2 · Map Complete",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "Role & Decision Map"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_talk", expr: "proud", face: "mina", prop: "folder" },
        { id: "mina", mark: "guestL", pose: "sit_listen", expr: "happy", face: "judy", prop: "clipboard" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "There—our first Role and Decision Map is written down! No more midnight chat overrides, a NT$5,000 travel limit for you, and clear message states from received to committed.",
      ttsText: "There—our first Role and Decision Map is written down! <short pause> No more midnight chat overrides, a five thousand NT dollar travel limit for you, and four clear message states.",
      voiceStyle: "warm relieved pride, crisp satisfied pace, bright closing lift",
      cam: { type: "two", target: "judy", other: "mina", side: 1, dist: 2.4 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "ROLE & DECISION MAP · LOCKED",
        badge: "WEEK 2 ARTIFACT",
        accent: "#2d8a68",
        layout: "metrics",
        metrics: [
          { label: "Mina Limit", value: "≤ NT$5K", sub: "Within travel budget", tone: "ok" },
          { label: "Judy Owns", value: "Contracts", sub: "All >NT$5K & new deals", tone: "info" },
          { label: "Message Rule", value: "4 States", sub: "Received ≠ Committed", tone: "ok" },
          { label: "Channel", value: "1 Record", sub: "Zero midnight overrides", tone: "ok" }
        ],
        footer: "Next challenge: deciding fast when facts are incomplete!"
      },
      duration: 7.5,
      checkpoint: null
    },
    {
      id: "ep01-b21",
      scene: "judyOffice",
      mood: "dusk",
      hud: {
        week: "Week 2 → Week 3",
        cash: "Scenario Base",
        minaHours: "35 / 40h",
        concept: "Cliffhanger: 24-Hour Deadline"
      },
      cast: [
        { id: "judy", mark: "deskSeat", pose: "sit_phone", expr: "surprised", face: "camera", prop: "phone" },
        { id: "mina", mark: "guestL", pose: "sit_worried", expr: "surprised", face: "judy", prop: "clipboard" }
      ],
      speaker: "judy",
      speakerLabel: "Judy",
      line: "Wait—my phone just pinged! It's the Taiwanese pro volleyball club—the home team. They don't want a casual chat anymore. They want our answer by tomorrow!",
      ttsText: "Wait—my phone just buzzed! <short pause> It's the Taiwanese pro volleyball club—the home team. They don't want a casual chat anymore. They want our final answer by tomorrow!",
      voiceStyle: "sudden sharp suspense, fast urgent pitch rise, cliffhanger punch",
      cam: { type: "close", target: "judy", other: null, side: 1, dist: 1.85 },
      sfx: "digital-glitch",
      bgm: "tech-focus",
      duration: 7.0,
      checkpoint: null
    },
    {
      id: "ep01-b22",
      scene: "yzuClassroom",
      mood: "morning",
      hud: {
        week: "Episode 1 Recap",
        cash: "Plan Phase",
        minaHours: "35 / 40h",
        concept: "Next: Decision Making"
      },
      cast: [
        { id: "profWu", mark: "podium", pose: "point", expr: "happy", face: "camera", prop: null }
      ],
      speaker: "profWu",
      speakerLabel: "Prof. Sonic Wu",
      line: "Episode 1 launched our Plan step with facts over hype, Mintzberg's ten roles, and a clean Delegation Ladder—setting up all five business functions: Operations, Marketing, Human Resources, R&D, and Finance. Up next: the 24-hour clock!",
      ttsText: "Episode one kicked off our Plan step across all five business functions—Operations, Marketing, Human Resources, R-and-D, and Finance! <short pause> Next in Episode two: a twenty-four-hour deadline and cross-border traps!",
      voiceStyle: "upbeat energetic sign-off, lively buoyant intonation, brisk momentum",
      cam: { type: "medium", target: "profWu", other: null, side: 1, dist: 2.3 },
      sfx: "positive-chime",
      bgm: "warm-classroom",
      board: {
        title: "EPISODE 1 TAKEAWAYS · WEEKS 1–2",
        badge: "POLC: P · O · L",
        accent: "#2f5d8a",
        layout: "bullets",
        bullets: [
          "Separate Facts, Inferences, and Open Questions before saying yes",
          "Registered capital is a legal filing—never cash in the bank",
          "Apply the 4 Promise Questions & Mintzberg's 10 managerial roles",
          "Use the 5-Step Delegation Ladder (Mina ≤ NT$5K) to break the switchboard"
        ],
        footer: "Up Next · Episode 2: The 24-Hour Clock & Across the Strait"
      },
      duration: 8.6,
      checkpoint: null
    }
  ]
};
