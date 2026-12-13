// Lanternfall Tactics rules engine: grid movement, forecasts, abilities, enemy intents and AI.
// Pure state transitions only; render.js draws what this file decides.

import { COLS, ROWS, TERRAIN, KEEPERS, FOES, MAPS } from "./data.js";

export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const key = (x, y) => x + "," + y;
export const inside = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function terrainAt(state, x, y) {
  return TERRAIN[state.map.rows[y][x]] || TERRAIN["."];
}

export function unitAt(state, x, y) {
  return state.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

function makeKeeper(def, x, y) {
  return {
    id: def.id, side: "keeper", name: def.name, title: def.title, glyph: def.glyph,
    color: def.color, coat: def.coat, weapon: def.weapon, blurb: def.blurb,
    x, y, hp: def.hp, maxHp: def.hp, move: def.move, range: def.range, dmg: def.dmg,
    hit: def.hit, speed: def.speed, moved: false, acted: false, braced: false,
    marked: 0, rooted: 0, burning: 0,
    abilities: def.abilities.map((a) => ({ ...a, left: a.count })),
  };
}

function makeFoe(kind, name, x, y) {
  const d = FOES[kind];
  return {
    id: kind + "-" + name, side: "foe", kind, name, title: d.title, glyph: d.glyph,
    color: d.color, coat: "#22384a", weapon: d.weapon, blurb: d.note,
    x, y, hp: d.hp, maxHp: d.hp, move: d.move, range: d.range, dmg: d.dmg,
    hit: d.hit, speed: d.speed, moved: false, acted: false, braced: false,
    marked: 0, rooted: 0, burning: 0, abilities: [],
  };
}

export function newBattle(mapIndex, seed) {
  const map = MAPS[mapIndex];
  const units = [];
  KEEPERS.forEach((def, i) => units.push(makeKeeper(def, map.keepers[i][0], map.keepers[i][1])));
  map.foes.forEach(([kind, name, x, y]) => units.push(makeFoe(kind, name, x, y)));
  const state = {
    mapIndex, map, units, round: 1, phase: "keeper", selectedId: "mara",
    cursor: { x: map.keepers[0][0], y: map.keepers[0][1] },
    hover: null, mode: "move", abilityIndex: -1, hold: 0, rallyAim: 0,
    log: ["Round 1 — keepers to act. Foe intents are shown in pink."],
    banner: "", over: "", rng: seededRandom(seed || 12345), shake: 0, flash: null,
    stats: { shots: 0, hits: 0, ko: 0, healed: 0 },
  };
  refreshIntents(state);
  return state;
}

export const alive = (state, side) => state.units.filter((u) => u.hp > 0 && u.side === side);
export const selected = (state) => state.units.find((u) => u.id === state.selectedId) || null;

export function turnOrder(state) {
  return state.units
    .filter((u) => u.hp > 0)
    .slice()
    .sort((a, b) => b.speed - a.speed || a.name.localeCompare(b.name));
}

// Dijkstra over terrain costs; occupied and blocked tiles stop movement.
export function reachableTiles(state, unit) {
  const best = new Map();
  if (!unit || unit.moved || unit.rooted > 0) return best;
  const start = key(unit.x, unit.y);
  best.set(start, { x: unit.x, y: unit.y, cost: 0, from: null });
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inside(x, y)) continue;
      const t = terrainAt(state, x, y);
      if (t.blocked) continue;
      const occ = unitAt(state, x, y);
      if (occ && occ.id !== unit.id) continue;
      const cost = cur.cost + t.cost;
      if (cost > unit.move) continue;
      const k = key(x, y);
      if (!best.has(k) || cost < best.get(k).cost) {
        best.set(k, { x, y, cost, from: key(cur.x, cur.y) });
        queue.push({ x, y, cost });
      }
    }
  }
  best.delete(start);
  return best;
}

export function pathTo(reach, unit, x, y) {
  const path = [];
  let k = key(x, y);
  if (!reach.has(k)) return path;
  while (k && k !== key(unit.x, unit.y)) {
    const node = reach.get(k);
    if (!node) break;
    path.unshift({ x: node.x, y: node.y });
    k = node.from;
  }
  return path;
}

export function effectiveRange(state, unit) {
  const t = terrainAt(state, unit.x, unit.y);
  return unit.range + (t.high && unit.range > 1 ? 1 : 0);
}

export function coverOf(state, unit) {
  let cover = terrainAt(state, unit.x, unit.y).cover || 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = unit.x + dx, y = unit.y + dy;
    if (inside(x, y) && terrainAt(state, x, y).shelter) cover = Math.max(cover, 20);
  }
  return cover;
}

// The forecast panel and the resolver share this, so the preview never lies.
export function forecast(state, attacker, defender, ability) {
  const dmg = ability ? ability.dmg : attacker.dmg;
  const baseHit = ability ? ability.hit : attacker.hit;
  let hit = baseHit;
  const notes = [];
  const cover = ability && ability.key === "dart" ? 0 : coverOf(state, defender);
  if (cover) { hit -= cover; notes.push("cover -" + cover); }
  if (terrainAt(state, attacker.x, attacker.y).high && attacker.range > 1) { hit += 10; notes.push("high rock +10"); }
  if (terrainAt(state, attacker.x, attacker.y).lamp) { hit += 15; notes.push("lamp circle +15"); }
  if (attacker.side === "keeper" && state.rallyAim) { hit += state.rallyAim; notes.push("rally +" + state.rallyAim); }
  if (defender.marked > 0 && dmg > 0) notes.push("marked +3 dmg");
  if (defender.braced) notes.push("braced: half damage");
  const shownDmg = dmg > 0 ? dmg + (defender.marked > 0 ? 3 : 0) : dmg;
  return {
    hit: Math.max(5, Math.min(100, hit)),
    dmg: defender.braced && shownDmg > 0 ? Math.ceil(shownDmg / 2) : shownDmg,
    notes,
    lethal: shownDmg >= defender.hp,
  };
}

function pushLog(state, line) {
  state.log.unshift(line);
  state.log = state.log.slice(0, 7);
}

function applyDamage(state, target, amount, sourceName) {
  target.hp = Math.max(0, target.hp - amount);
  state.flash = { x: target.x, y: target.y, text: "-" + amount, color: "#ffd166", ttl: 40 };
  if (target.hp <= 0) {
    pushLog(state, target.name + " is scattered by " + sourceName + "!");
    if (target.side === "foe") state.stats.ko += 1;
  }
}

export function resolveAttack(state, attacker, target, ability) {
  const fc = forecast(state, attacker, target, ability);
  state.stats.shots += 1;
  const roll = Math.floor(state.rng() * 100) + 1;
  if (roll > fc.hit) {
    pushLog(state, attacker.name + " misses " + target.name + " (rolled " + roll + " vs " + fc.hit + "%).");
    state.flash = { x: target.x, y: target.y, text: "MISS " + roll, color: "#b9d2de", ttl: 40 };
    return { hit: false, roll, fc };
  }
  state.stats.hits += 1;
  if (fc.dmg < 0) {
    const healed = Math.min(target.maxHp - target.hp, -fc.dmg);
    target.hp += healed;
    state.stats.healed += healed;
    pushLog(state, attacker.name + " mends " + target.name + " for " + healed + ".");
    state.flash = { x: target.x, y: target.y, text: "+" + healed, color: "#9dff9d", ttl: 40 };
  } else if (fc.dmg > 0) {
    applyDamage(state, target, fc.dmg, attacker.name);
    pushLog(state, attacker.name + " hits " + target.name + " for " + fc.dmg + " (" + roll + " vs " + fc.hit + "%).");
  }
  if (ability) applyAbilityEffect(state, attacker, target, ability);
  checkEnd(state);
  return { hit: true, roll, fc };
}

function shove(state, target, awayFrom, steps, pull) {
  for (let i = 0; i < steps; i++) {
    const dx = Math.sign(target.x - awayFrom.x) * (pull ? -1 : 1);
    const dy = Math.sign(target.y - awayFrom.y) * (pull ? -1 : 1);
    const nx = target.x + (Math.abs(target.x - awayFrom.x) >= Math.abs(target.y - awayFrom.y) ? dx : 0);
    const ny = target.y + (Math.abs(target.x - awayFrom.x) >= Math.abs(target.y - awayFrom.y) ? 0 : dy);
    if (!inside(nx, ny) || terrainAt(state, nx, ny).blocked || unitAt(state, nx, ny)) {
      if (!pull) applyDamage(state, target, 3, "the harbour wall");
      break;
    }
    target.x = nx; target.y = ny;
  }
}

function applyAbilityEffect(state, attacker, target, ability) {
  if (ability.key === "flare") target.burning = 2;
  if (ability.key === "mark") target.marked = 2;
  if (ability.key === "snare") target.rooted = 1;
  if (ability.key === "drag") shove(state, target, attacker, 2, true);
  if (ability.key === "surge") shove(state, target, attacker, 2, false);
}

export function useAbility(state, unit, ability, target) {
  if (!ability || ability.left <= 0 || unit.acted) return false;
  ability.left -= 1;
  unit.acted = true;
  if (ability.self) {
    if (ability.key === "brace") { unit.braced = true; pushLog(state, unit.name + " braces behind the anchor."); }
    if (ability.key === "rally") { state.rallyAim = 15; pushLog(state, "Pip's flags fly: every keeper +15 aim."); }
    return true;
  }
  if (ability.splash) {
    const foes = alive(state, "foe").filter((f) => dist(unit, f) <= 1);
    if (!foes.length) pushLog(state, unit.name + " sweeps the chain at empty air.");
    foes.forEach((f) => resolveAttack(state, unit, f, ability));
    return true;
  }
  if (target) resolveAttack(state, unit, target, ability);
  return true;
}

export function moveUnit(state, unit, x, y) {
  const reach = reachableTiles(state, unit);
  if (!reach.has(key(x, y))) return false;
  unit.x = x; unit.y = y; unit.moved = true;
  pushLog(state, unit.name + " moves to " + terrainAt(state, x, y).name + ".");
  refreshIntents(state);
  return true;
}

// Every foe telegraphs its plan: who it will chase and for how much.
export function refreshIntents(state) {
  for (const foe of alive(state, "foe")) {
    const keepers = alive(state, "keeper");
    if (!keepers.length) { foe.intent = null; continue; }
    const inRange = keepers.filter((k) => dist(foe, k) <= effectiveRange(state, foe));
    const target = inRange.length
      ? inRange.slice().sort((a, b) => a.hp - b.hp || dist(foe, a) - dist(foe, b))[0]
      : keepers.slice().sort((a, b) => dist(foe, a) - dist(foe, b) || a.hp - b.hp)[0];
    foe.intent = {
      targetId: target.id, targetName: target.name,
      dmg: forecast(state, foe, target, null).dmg,
      hit: forecast(state, foe, target, null).hit,
      now: inRange.includes(target),
    };
  }
}

function foeStep(state, foe) {
  if (foe.hp <= 0) return;
  if (foe.burning > 0) { applyDamage(state, foe, 2, "Mara's flare"); foe.burning -= 1; if (foe.hp <= 0) return; }
  const keepers = alive(state, "keeper");
  if (!keepers.length) return;
  const target = keepers.slice().sort((a, b) => dist(foe, a) - dist(foe, b) || a.hp - b.hp)[0];
  const reach = reachableTiles(state, foe);
  let bestTile = { x: foe.x, y: foe.y };
  let bestScore = Infinity;
  const candidates = [{ x: foe.x, y: foe.y, cost: 0 }, ...reach.values()];
  for (const tile of candidates) {
    const d = Math.abs(tile.x - target.x) + Math.abs(tile.y - target.y);
    const inRange = d <= effectiveRange(state, foe) && d >= (foe.range > 1 ? 2 : 1);
    const score = inRange ? d - 100 : d * 10 + tile.cost;
    if (score < bestScore) { bestScore = score; bestTile = tile; }
  }
  foe.x = bestTile.x; foe.y = bestTile.y; foe.moved = true;
  const prey = alive(state, "keeper")
    .filter((k) => dist(foe, k) <= effectiveRange(state, foe) && (foe.range === 1 || dist(foe, k) >= 2))
    .sort((a, b) => a.hp - b.hp)[0];
  if (prey) resolveAttack(state, foe, prey, null);
  foe.acted = true;
  // The Fogmother births a Gustling on even rounds if a tile beside her is free.
  if (foe.kind === "fogmother" && state.round % 2 === 0 && foe.hp > 0) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = foe.x + dx, y = foe.y + dy;
      if (inside(x, y) && !terrainAt(state, x, y).blocked && !unitAt(state, x, y)) {
        const baby = makeFoe("gustling", "Broodling " + state.round, x, y);
        state.units.push(baby);
        pushLog(state, "The Fogmother exhales a Broodling!");
        break;
      }
    }
  }
}

export function endKeeperTurn(state) {
  if (state.over) return;
  state.phase = "foe";
  state.banner = "STORM PHASE";
  for (const foe of turnOrder(state).filter((u) => u.side === "foe")) foeStep(state, foe);
  // Beacon holding is judged after the storm has had its say.
  if (state.map.holdTurns > 0) {
    const onBeacon = alive(state, "keeper").some((k) => terrainAt(state, k.x, k.y).beacon);
    state.hold = onBeacon ? state.hold + 1 : 0;
    if (onBeacon) pushLog(state, "Beacon held: " + state.hold + " / " + state.map.holdTurns + " turns.");
  }
  state.round += 1;
  state.phase = "keeper";
  state.rallyAim = 0;
  for (const u of state.units) {
    u.moved = false; u.acted = false; u.braced = false;
    if (u.marked > 0) u.marked -= 1;
    if (u.rooted > 0 && u.side === "foe") u.rooted = 0;
    if (u.hp > 0 && u.side === "keeper" && terrainAt(state, u.x, u.y).lamp) {
      u.hp = Math.min(u.maxHp, u.hp + 2);
    }
  }
  const first = alive(state, "keeper")[0];
  if (first) state.selectedId = first.id;
  state.mode = "move"; state.abilityIndex = -1;
  refreshIntents(state);
  pushLog(state, "Round " + state.round + " — keepers to act.");
  checkEnd(state);
}

export function checkEnd(state) {
  if (state.over) return state.over;
  if (!alive(state, "foe").length) state.over = "win";
  else if (!alive(state, "keeper").length) state.over = "lose";
  else if (state.map.holdTurns > 0 && state.hold >= state.map.holdTurns) state.over = "win";
  if (state.over === "win") state.banner = "THE LAMP HOLDS";
  if (state.over === "lose") state.banner = "THE LIGHT GOES OUT";
  return state.over;
}

export function medalFor(state) {
  const standing = alive(state, "keeper").length;
  if (state.over !== "win") return "—";
  if (standing === 5 && state.round <= 6) return "GOLD LANTERN";
  if (standing >= 4) return "SILVER LANTERN";
  return "BRONZE LANTERN";
}
