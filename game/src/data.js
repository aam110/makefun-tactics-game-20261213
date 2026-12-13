// Lanternfall Tactics data: four storm maps, five lighthouse keepers, four kinds of weather-foe.
// Terrain letters: . cobble, p pier planks, ~ shallows, k kelp, ^ high rock, L lamp circle,
// B beacon, X boulder, c crate stack, w deep water.

export const COLS = 11;
export const ROWS = 8;

export const TERRAIN = {
  ".": { name: "Wet Cobble", cost: 1, cover: 0 },
  p: { name: "Pier Planks", cost: 1, cover: 0 },
  "~": { name: "Shallows", cost: 2, cover: 0 },
  k: { name: "Kelp Bed", cost: 2, cover: 20 },
  "^": { name: "High Rock", cost: 2, cover: 0, high: true },
  L: { name: "Lamp Circle", cost: 1, cover: 0, lamp: true },
  B: { name: "The Beacon", cost: 1, cover: 0, beacon: true },
  X: { name: "Boulder", cost: 99, cover: 0, blocked: true, shelter: true },
  c: { name: "Crate Stack", cost: 99, cover: 0, blocked: true, shelter: true },
  w: { name: "Deep Water", cost: 99, cover: 0, blocked: true },
};

export const KEEPERS = [
  {
    id: "mara", name: "Mara", title: "Lanternwright", glyph: "M", color: "#ffb84d", coat: "#8a4b16",
    hp: 22, move: 4, range: 4, dmg: 7, hit: 88, speed: 9,
    weapon: "Flare Pistol", blurb: "Long flare shots that light the fog for everyone.",
    abilities: [
      { key: "flare", name: "Sunflare", count: 3, range: 5, dmg: 9, hit: 92, note: "Burns 1 extra next turn" },
      { key: "mark", name: "Kindle Mark", count: 2, range: 5, dmg: 2, hit: 100, note: "Marked foes take +3 damage" },
    ],
  },
  {
    id: "tobin", name: "Tobin", title: "Netcaster", glyph: "T", color: "#5fd4c4", coat: "#14524c",
    hp: 26, move: 4, range: 3, dmg: 5, hit: 90, speed: 7,
    weapon: "Weighted Net", blurb: "Drags storm-things out of cover and pins them down.",
    abilities: [
      { key: "drag", name: "Haul-In", count: 3, range: 4, dmg: 4, hit: 90, note: "Pulls the foe 2 tiles closer" },
      { key: "snare", name: "Kelp Snare", count: 2, range: 3, dmg: 3, hit: 95, note: "Rooted: foe cannot move" },
    ],
  },
  {
    id: "sella", name: "Sella", title: "Tidecaller", glyph: "S", color: "#7db8ff", coat: "#274b7a",
    hp: 20, move: 4, range: 3, dmg: 5, hit: 86, speed: 8,
    weapon: "Tide Bell", blurb: "Mends keepers and shoves the sea itself around.",
    abilities: [
      { key: "mend", name: "Warm Mend", count: 3, range: 3, dmg: -9, hit: 100, note: "Heal an ally for 9", friendly: true },
      { key: "surge", name: "Surge Push", count: 2, range: 3, dmg: 5, hit: 88, note: "Pushes foe 2 tiles; walls add 3" },
    ],
  },
  {
    id: "bram", name: "Bram", title: "Anchorhand", glyph: "B", color: "#ff8a6b", coat: "#6e2f22",
    hp: 36, move: 3, range: 1, dmg: 10, hit: 92, speed: 5,
    weapon: "Anchor Maul", blurb: "A harbour wall with opinions. Adjacent foes think twice.",
    abilities: [
      { key: "sweep", name: "Chain Sweep", count: 2, range: 1, dmg: 7, hit: 90, note: "Hits every adjacent foe", splash: true },
      { key: "brace", name: "Brace", count: 3, range: 0, dmg: 0, hit: 100, note: "Half damage until next turn", self: true },
    ],
  },
  {
    id: "pip", name: "Pip", title: "Signalrunner", glyph: "P", color: "#c9f27d", coat: "#4c6420",
    hp: 18, move: 6, range: 2, dmg: 4, hit: 94, speed: 12,
    weapon: "Signal Flags", blurb: "Fastest feet on the breakwater; flags make allies aim true.",
    abilities: [
      { key: "rally", name: "Rally Flags", count: 2, range: 0, dmg: 0, hit: 100, note: "All keepers +15 aim this round", self: true },
      { key: "dart", name: "Gull Dart", count: 3, range: 4, dmg: 5, hit: 96, note: "Sure shot; ignores kelp cover" },
    ],
  },
];

export const FOES = {
  gustling: {
    kind: "gustling", title: "Gustling", glyph: "g", color: "#b8e6ff", hp: 14, move: 5, range: 1,
    dmg: 5, hit: 84, speed: 11, weapon: "Wind Claws", note: "Fast. Darts at the nearest keeper.",
  },
  hailshard: {
    kind: "hailshard", title: "Hailshard", glyph: "h", color: "#d9c8ff", hp: 16, move: 3, range: 4,
    dmg: 6, hit: 80, speed: 6, weapon: "Ice Volley", note: "Keeps its distance and throws hail.",
  },
  brinehulk: {
    kind: "brinehulk", title: "Brine Hulk", glyph: "H", color: "#8fe3b0", hp: 34, move: 3, range: 1,
    dmg: 9, hit: 78, speed: 4, weapon: "Wrecking Fist", note: "Slow, huge, hits like a falling mast.",
  },
  fogmother: {
    kind: "fogmother", title: "Fogmother", glyph: "F", color: "#ffb3d9", hp: 42, move: 3, range: 3,
    dmg: 7, hit: 82, speed: 7, weapon: "Fog Lash", note: "Boss. Every other turn she births a Gustling.",
  },
};

export const MAPS = [
  {
    id: "breakwater", name: "1 · Breakwater Dawn", place: "The outer breakwater, first light",
    objective: "Drive off every storm-foe", holdTurns: 0,
    rows: [
      "ww..p..k..w",
      "w..X..~~..w",
      "..p..L..c..",
      ".c..pp...X.",
      "..~~..^....",
      ".k...pp..c.",
      "..X..L..~~.",
      "w...p....kw",
    ],
    keepers: [[1, 6], [2, 7], [1, 4], [3, 6], [0, 3]],
    foes: [
      ["gustling", "Vex", 8, 1], ["gustling", "Sleet", 9, 3], ["hailshard", "Prisma", 9, 5],
      ["gustling", "Howl", 7, 6], ["hailshard", "Rime", 10, 2],
    ],
  },
  {
    id: "gullroost", name: "2 · Gullroost Steps", place: "Terraced roosts above the harbour",
    objective: "Drive off every storm-foe", holdTurns: 0,
    rows: [
      "..^^..k..ww",
      ".^..X...~~w",
      "..c..L.^...",
      "p..~~...c..",
      ".pp..X..^^.",
      "..k..pp....",
      ".X..L..~~c.",
      "...pp...k..",
    ],
    keepers: [[0, 7], [1, 6], [0, 4], [2, 7], [1, 3]],
    foes: [
      ["gustling", "Squall", 8, 0], ["hailshard", "Needle", 9, 2], ["brinehulk", "Barnacle", 8, 4],
      ["gustling", "Dart", 6, 6], ["hailshard", "Vitr", 10, 5], ["gustling", "Zeph", 7, 7],
    ],
  },
  {
    id: "fogbell", name: "3 · Fogbell Causeway", place: "The drowned causeway, bell tolling",
    objective: "Hold the Beacon 3 turns (or clear the fog)", holdTurns: 3,
    rows: [
      "w..k....~~w",
      "..X..pp...w",
      ".~~..L..c..",
      "pp..^^..pp.",
      "..c.BB..X..",
      ".pp..^^..k.",
      "..L..pp....",
      "w..~~...X.w",
    ],
    keepers: [[1, 7], [2, 6], [1, 5], [3, 7], [0, 4]],
    foes: [
      ["hailshard", "Murk", 9, 1], ["gustling", "Wisp", 8, 3], ["brinehulk", "Keelhaul", 9, 5],
      ["gustling", "Moan", 7, 0], ["hailshard", "Sorrow", 10, 6], ["gustling", "Pall", 6, 7],
    ],
  },
  {
    id: "stormheart", name: "4 · Stormheart Spire", place: "The lamp room roof, heart of the gale",
    objective: "Break the Fogmother and her brood", holdTurns: 0,
    rows: [
      "w..^^..k..w",
      "..X....~~..",
      ".c..L...c..",
      "..~~.BB.^..",
      ".^...BB..k.",
      "..c..L...X.",
      ".k..~~..c..",
      "w...pp....w",
    ],
    keepers: [[1, 6], [2, 7], [1, 4], [3, 6], [0, 3]],
    foes: [
      ["fogmother", "The Fogmother", 8, 3], ["brinehulk", "Dreadnought", 7, 5],
      ["hailshard", "Crystal", 9, 1], ["gustling", "Tempest", 9, 6],
      ["gustling", "Cyclone", 6, 1], ["hailshard", "Shard", 10, 4],
    ],
  },
];

export const CAMPAIGN_NOTE = "4 storm maps · 5 keepers · 9 abilities · 4 foe kinds · every intent shown";
