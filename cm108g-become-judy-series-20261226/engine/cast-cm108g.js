// CM108G 3D Drama Series — Canonical Cast Roster (all 17 Cast IDs from series-contract.md §2)
import { Puppet } from './puppet.js';

const scaleFromHeight = (h) => +(h / 1.66).toFixed(3);

const spec = (id, name, role, color, h, look) => ({
  id,
  name,
  role,
  color,
  heightM: h,
  look: {
    scale: scaleFromHeight(h),
    ...look,
  },
});

export const CAST_SPECS = {
  judy: spec('judy', 'Judy', 'Founder & Director', '#2f3f5c', 1.64, {
    fem: true,
    top: 0x2f3f5c,
    bottom: 0x25324a,
    inner: 0xf3f0e8,
    jacket: true,
    lapel: true,
    earrings: 0xe8c15a,
    skin: 0xf2caa8,
    hair: 0x1f1a1a,
    hairStyle: 'long',
    hairLen: 0.36,
    shoes: 0x22201e,
    lashes: true,
  }),

  mina: spec('mina', 'Mina', 'Operations Manager', '#2f7f78', 1.60, {
    fem: true,
    top: 0x58b8a0,
    bottom: 0x4a5578,
    skin: 0xf2caa8,
    hair: 0x2b2622,
    hairStyle: 'ponytail',
    hairTie: 0xe8502e,
    lanyard: 0xe8502e,
    bag: 0xe8502e,
    shoes: 0x4a3a32,
    lashes: true,
  }),

  performer: spec('performer', 'Korean Performer', 'Contracted Cheerleader', '#d23a55', 1.63, {
    fem: true,
    top: 0xf4f0ea,
    bottom: 0xd23a55,
    skirt: 0xd23a55,
    pleated: true,
    shortSleeve: true,
    skin: 0xf7d5b8,
    hair: 0x4e3528,
    hairStyle: 'ponytail',
    hairTie: 0xd23a55,
    shoes: 0xf4f0ea,
    lashes: true,
  }),

  liaison: spec('liaison', 'Performer Liaison', 'Korean-Speaking Liaison', '#3f93b0', 1.66, {
    fem: true,
    top: 0xeeeae2,
    bottom: 0x2d2f36,
    collar: true,
    lanyard: 0x3f93b0,
    skin: 0xedc39e,
    hair: 0x2a2622,
    hairStyle: 'bob',
    bobLen: 0.16,
    shoes: 0x1f1f22,
    lashes: true,
  }),

  interpreter: spec('interpreter', 'Interpreter', 'Freelance Interpreter', '#587a4a', 1.62, {
    fem: true,
    top: 0x6a8f5a,
    bottom: 0x3a3f4c,
    glasses: 0x362f2b,
    lanyard: 0x4f9153,
    skin: 0xedc39e,
    hair: 0x4a3428,
    hairStyle: 'bob',
    bobLen: 0.21,
    shoes: 0x2e2a28,
    lashes: true,
  }),

  bookkeeper: spec('bookkeeper', 'Bookkeeper', 'Finance & Admin', '#8a6d3b', 1.58, {
    fem: true,
    top: 0xc9b38a,
    inner: 0xf7f2e8,
    cardigan: true,
    bottom: 0x4a4038,
    glasses: 0x5c4632,
    skin: 0xf2caa8,
    hair: 0x6b5f56,
    hairStyle: 'bob',
    bobLen: 0.20,
    shoes: 0x33302c,
    lashes: true,
  }),

  profWu: spec('profWu', 'Prof. Sonic Wu', 'Course Mentor (YZU)', '#3b5578', 1.74, {
    fem: false,
    top: 0x4b4b4f,
    stripeColor: 0x38383d,
    stripedHenley: true,
    shortSleeve: true,
    bottom: 0x2f3a52,
    watch: 0x1d355c,
    skin: 0xf2c49e,
    hair: 0x1d1a1a,
    hairStyle: 'wavy',
    shoes: 0x2e2a28,
    blushOpacity: 0.58,
    browTilt: -0.10,
  }),

  kao: spec('kao', 'Ms. Kao', 'Home Team Contact', '#7a5fc0', 1.60, {
    fem: true,
    top: 0x7a5fc0,
    jacketStripe: 0xf2c46a,
    bottom: 0x2e3548,
    skin: 0xf0c8a6,
    hair: 0x3b4052,
    hairStyle: 'bun',
    hairPin: 0xf2c46a,
    shoes: 0x2e292a,
    lashes: true,
  }),

  manager: spec('manager', 'Event Manager', 'Home Team Ops', '#1f3557', 1.73, {
    fem: false,
    top: 0x1f3557,
    jacketStripe: 0xe8792e,
    bottom: 0x2b2f38,
    skin: 0xe6b892,
    hair: 0x262422,
    hairStyle: 'short',
    shoes: 0x22201e,
  }),

  gm: spec('gm', 'Home Team GM', 'General Manager', '#3a4659', 1.78, {
    fem: false,
    top: 0x363b45,
    inner: 0xf5f4ef,
    jacket: true,
    lapel: true,
    tie: 0x2a5ea8,
    bottom: 0x2a2e36,
    skin: 0xebc09a,
    hair: 0x52565e,
    hairStyle: 'short',
    silverTemples: true,
    shoes: 0x1e1c1a,
    browTilt: 0.06,
  }),

  sponsor: spec('sponsor', 'Sponsor Rep', 'Sports-Drink Brand', '#2b85b3', 1.76, {
    fem: false,
    top: 0x8a909a,
    inner: 0xf7f5f0,
    jacket: true,
    lapel: true,
    tie: 0x1fa6d8,
    bottom: 0x5d6168,
    skin: 0xf0c8a6,
    hair: 0x3a3330,
    hairStyle: 'short',
    shoes: 0x241f1c,
  }),

  finance2: spec('finance2', 'Second Team Finance', 'External Club Finance', '#8a4a5c', 1.74, {
    fem: false,
    top: 0x8a4a5c,
    inner: 0xf6f3ec,
    jacket: true,
    lapel: true,
    glasses: 0x2a2628,
    bottom: 0x2d2f36,
    skin: 0xf0c8a6,
    hair: 0x231f1d,
    hairStyle: 'short',
    shoes: 0x1f1f22,
  }),

  floorStaff: spec('floorStaff', 'Arena Floor Staff', 'Venue Crew', '#b59a1a', 1.70, {
    fem: false,
    top: 0x3a4256,
    hiVisVest: 0xd8f04a,
    shortSleeve: true,
    bottom: 0x2d2f36,
    cap: 0x2f3647,
    skin: 0xdfa982,
    hair: 0x231f1d,
    hairStyle: 'short',
    shoes: 0x1f1f22,
  }),

  fanBlue: spec('fanBlue', 'Volleyball Fan', 'Blue Section (Game Fan)', '#2f5aa8', 1.72, {
    fem: false,
    top: 0x2f5aa8,
    jerseyNum: 7,
    shortSleeve: true,
    bottom: 0x3a4256,
    cap: 0x2f5aa8,
    skin: 0xe6b892,
    hair: 0x231f1d,
    hairStyle: 'short',
    shoes: 0x2a2a2e,
  }),

  fanPink: spec('fanPink', 'Cheer Fan', 'Pink Section (Performer Fan)', '#d95c88', 1.62, {
    fem: true,
    top: 0xf07aa0,
    hoodie: true,
    bottom: 0x2b3a5c,
    skin: 0xf2caa8,
    hair: 0x3a2a22,
    hairStyle: 'ponytail',
    hairTie: 0xf07aa0,
    shoes: 0xf4f0ea,
    lashes: true,
    defaultProp: 'phone',
  }),

  fanGrey: spec('fanGrey', 'Casual Fan', 'Grey Section (Casual Viewer)', '#7a7a72', 1.70, {
    fem: false,
    top: 0x9a9a8a,
    shortSleeve: true,
    bottom: 0x4c5554,
    skin: 0xdfa982,
    hair: 0x3a3330,
    hairStyle: 'short',
    shoes: 0x33302c,
    defaultProp: 'hotdog',
  }),

  newMgr: spec('newMgr', 'Incoming Manager', 'Inheritance Test Stand-In', '#b07d4b', 1.65, {
    fem: true,
    top: 0xc29563,
    inner: 0xf6f1e6,
    jacket: true,
    lapel: true,
    bottom: 0x363b47,
    skin: 0xf2caa8,
    hair: 0x28201d,
    hairStyle: 'long',
    hairLen: 0.26,
    shoes: 0x3b2c24,
    lashes: true,
    defaultProp: 'clipboard',
  }),
};

export const CAST_IDS = Object.keys(CAST_SPECS);

export function getCastSpec(id) {
  return CAST_SPECS[id] || null;
}

// Spawn requested cast IDs (or all 17 if ids omitted) and attach their roots to stage.actorsRoot / stage.scene
export function spawnCast(stage, ids = null) {
  const list = ids ? [...new Set(ids)] : CAST_IDS;
  const parent = stage?.actorsRoot || stage?.scene || null;
  const actors = {};
  for (const id of list) {
    const def = CAST_SPECS[id];
    if (!def) {
      console.warn(`[cast-cm108g] Unknown cast ID "${id}" skipped.`);
      continue;
    }
    const p = new Puppet(def);
    p.root.visible = false;
    if (parent) parent.add(p.root);
    actors[id] = p;
  }
  return actors;
}
