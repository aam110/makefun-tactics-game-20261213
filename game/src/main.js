// Lanternfall Tactics entry: mouse + keyboard play, campaign flow, and ?shot= staging
// so screenshots are real renders of named mid-battle states.

import { newBattle, selected, alive, moveUnit, resolveAttack, useAbility, endKeeperTurn, refreshIntents, dist, effectiveRange } from "./engine.js";
import { drawGame, LAYOUT, buttonRects } from "./render.js";
import { sfx, toggleMute } from "./audio.js";
import { MAPS } from "./data.js";

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 20261213);

let mapIndex = Math.min(MAPS.length - 1, Math.max(0, Number(params.get("map") || 0)));
let state = newBattle(mapIndex, seed);

function place(idOrName, x, y, hp) {
  const u = state.units.find((v) => v.id === idOrName || v.name === idOrName);
  if (u) { u.x = x; u.y = y; if (hp != null) u.hp = hp; }
  return u;
}

// Staged screenshot states: real battles, mid-decision, every system on show.
function stageShot(n) {
  if (n === 1) {
    state = newBattle(0, seed);
    state.round = 2;
    place("mara", 4, 4); place("tobin", 3, 5); place("sella", 2, 4, 17);
    place("bram", 4, 6, 31); place("pip", 6, 3);
    place("Howl", 7, 4, 9); place("Vex", 9, 1, 14); place("Prisma", 9, 5, 12);
    place("Sleet", 8, 6, 7); place("Rime", 10, 3, 16);
    const howl = state.units.find((u) => u.name === "Howl");
    if (howl) howl.marked = 2;
    state.selectedId = "mara";
    state.hover = { x: 7, y: 4 };
    state.cursor = { x: 7, y: 4 };
    state.log = ["Pip marks Howl: +3 damage taken.", "Bram shrugs off Sleet's claws (braced).", "Round 2 — keepers to act."];
  } else if (n === 2) {
    state = newBattle(1, seed);
    state.round = 3;
    place("mara", 3, 3); place("tobin", 4, 4); place("sella", 2, 5, 15);
    place("bram", 6, 5, 27); place("pip", 4, 2);
    place("Barnacle", 7, 4, 24); place("Squall", 7, 2, 8); place("Needle", 9, 3, 16);
    place("Dart", 6, 7, 11); place("Vitr", 10, 5, 10); place("Zeph", 8, 6, 14);
    state.selectedId = "tobin";
    state.abilityIndex = 0;
    state.hover = { x: 7, y: 4 };
    state.cursor = { x: 7, y: 4 };
    state.log = ["Tobin readies Haul-In on Barnacle.", "Mara's flare burns Squall for 2.", "Round 3 — high rock gives +1 range."];
  } else if (n === 3) {
    state = newBattle(2, seed);
    state.round = 4;
    state.hold = 2;
    place("mara", 4, 5); place("tobin", 6, 5); place("sella", 5, 4, 14);
    place("bram", 5, 3, 22); place("pip", 3, 4);
    place("Keelhaul", 8, 4, 20); place("Wisp", 7, 3, 6); place("Murk", 9, 2, 16);
    place("Moan", 7, 1, 9); place("Sorrow", 9, 6, 12); place("Pall", 6, 7, 14);
    state.selectedId = "sella";
    state.abilityIndex = 0;
    state.hover = { x: 5, y: 3 };
    state.cursor = { x: 5, y: 3 };
    state.log = ["Beacon held: 2 / 3 turns.", "Sella readies Warm Mend on Bram.", "The fogbell tolls over the causeway."];
  } else if (n === 4) {
    state = newBattle(3, seed);
    state.round = 5;
    place("mara", 5, 4); place("tobin", 4, 5); place("sella", 3, 4, 12);
    place("bram", 6, 5, 19); place("pip", 5, 2);
    place("The Fogmother", 8, 4, 18); place("Dreadnought", 7, 6, 21);
    place("Crystal", 9, 2, 9); place("Tempest", 9, 5, 5);
    place("Cyclone", 6, 1, 11); place("Shard", 10, 4, 16);
    const mother = state.units.find((u) => u.name === "The Fogmother");
    if (mother) { mother.marked = 2; mother.burning = 1; }
    state.selectedId = "mara";
    state.abilityIndex = 0;
    state.hover = { x: 8, y: 4 };
    state.cursor = { x: 8, y: 4 };
    state.log = ["The Fogmother is marked and burning.", "Mara readies Sunflare — lethal in reach.", "Round 5 — break the storm's heart."];
  }
  refreshIntents(state);
}

const shot = Number(params.get("shot") || 0);
if (shot >= 1 && shot <= 4) {
  document.body.classList.add("shot");
  stageShot(shot);
}

function restart(next) {
  if (next) mapIndex = Math.min(MAPS.length - 1, state.mapIndex + 1);
  state = newBattle(mapIndex, seed + state.round);
  sfx.select();
}

function actOnTile(x, y) {
  if (state.over || state.phase !== "keeper") return;
  state.cursor = { x, y };
  const sel = selected(state);
  const clicked = state.units.find((u) => u.hp > 0 && u.x === x && u.y === y);
  if (clicked && clicked.side === "keeper" && !(sel && state.abilityIndex >= 0 && sel.abilities[state.abilityIndex].friendly)) {
    state.selectedId = clicked.id;
    state.abilityIndex = -1;
    sfx.select();
    return;
  }
  if (!sel || sel.side !== "keeper") return;
  const ability = state.abilityIndex >= 0 ? sel.abilities[state.abilityIndex] : null;
  if (clicked && !sel.acted) {
    const range = ability ? ability.range : effectiveRange(state, sel);
    const wantsAlly = ability && ability.friendly;
    if (dist(sel, clicked) <= range && (wantsAlly ? clicked.side === "keeper" : clicked.side === "foe")) {
      if (ability) useAbility(state, sel, ability, clicked);
      else { sel.acted = true; resolveAttack(state, sel, clicked, null); }
      state.abilityIndex = -1;
      refreshIntents(state);
      sfx.hit();
      if (state.over === "win") sfx.win();
      return;
    }
  }
  if (!sel.moved && moveUnit(state, sel, x, y)) sfx.move();
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    px: (event.clientX - rect.left) * (canvas.width / rect.width),
    py: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener("mousemove", (event) => {
  const { px, py } = canvasPos(event);
  const x = Math.floor((px - LAYOUT.bx) / LAYOUT.tile);
  const y = Math.floor((py - LAYOUT.by) / LAYOUT.tile);
  state.hover = x >= 0 && y >= 0 && x < 11 && y < 8 ? { x, y } : null;
  if (state.hover) state.cursor = { ...state.hover };
});

canvas.addEventListener("click", (event) => {
  const { px, py } = canvasPos(event);
  for (const b of buttonRects(state)) {
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
      if (b.id === "end" && state.phase === "keeper" && !state.over) { sfx.thunder(); endKeeperTurn(state); }
      if (b.id === "wait") waitUnit();
      if (b.id === "next") restart(state.over === "win");
      return;
    }
  }
  const x = Math.floor((px - LAYOUT.bx) / LAYOUT.tile);
  const y = Math.floor((py - LAYOUT.by) / LAYOUT.tile);
  if (x >= 0 && y >= 0 && x < 11 && y < 8) actOnTile(x, y);
});

function waitUnit() {
  const sel = selected(state);
  if (sel && sel.side === "keeper") { sel.moved = true; sel.acted = true; sfx.select(); cycleKeeper(); }
}

function cycleKeeper() {
  const keepers = alive(state, "keeper");
  if (!keepers.length) return;
  const i = keepers.findIndex((k) => k.id === state.selectedId);
  const next = keepers[(i + 1) % keepers.length];
  state.selectedId = next.id;
  state.abilityIndex = -1;
  state.cursor = { x: next.x, y: next.y };
}

function armAbility(index) {
  const sel = selected(state);
  if (!sel || sel.acted || !sel.abilities[index] || sel.abilities[index].left <= 0) return;
  const ability = sel.abilities[index];
  if (ability.self || ability.splash) {
    useAbility(state, sel, ability, null);
    state.abilityIndex = -1;
    sfx.heal();
    refreshIntents(state);
    return;
  }
  state.abilityIndex = state.abilityIndex === index ? -1 : index;
  sfx.select();
}

window.addEventListener("keydown", (event) => {
  const k = event.key.toLowerCase();
  if (k === "tab") { event.preventDefault(); cycleKeeper(); }
  else if (k === "arrowleft") state.cursor.x = Math.max(0, state.cursor.x - 1);
  else if (k === "arrowright") state.cursor.x = Math.min(10, state.cursor.x + 1);
  else if (k === "arrowup") state.cursor.y = Math.max(0, state.cursor.y - 1);
  else if (k === "arrowdown") state.cursor.y = Math.min(7, state.cursor.y + 1);
  else if (k === "enter") actOnTile(state.cursor.x, state.cursor.y);
  else if (k === "escape") state.abilityIndex = -1;
  else if (k === "e" && state.phase === "keeper" && !state.over) { sfx.thunder(); endKeeperTurn(state); }
  else if (k === " ") { event.preventDefault(); waitUnit(); }
  else if (k === "1" || k === "2") armAbility(Number(k) - 1);
  else if (k === "r") restart(false);
  else if (k === "n" && state.over === "win") restart(true);
  else if (k === "m") toggleMute();
  state.hover = { ...state.cursor };
});

function frame(time) {
  if (state.flash && state.flash.ttl > 0) state.flash.ttl -= 1;
  drawGame(ctx, state, time || 0);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for play-testing: read the live battle, drive a turn.
window.__lanternfall = {
  get state() { return state; },
  actOnTile, endTurn: () => endKeeperTurn(state), stageShot,
};
