// Lanternfall Tactics renderer: storm-lit canvas board, turn-order ribbon, side HUD,
// foe-intent arrows, damage forecast and in-scene callouts. All art is procedural.

import { COLS, ROWS, MAPS } from "./data.js";
import {
  terrainAt, reachableTiles, pathTo, effectiveRange, forecast, selected,
  turnOrder, alive, dist, key, medalFor,
} from "./engine.js";

export const LAYOUT = { bx: 14, by: 88, tile: 72, hudX: 818, hudW: 448 };
export const tileCenter = (x, y) => ({
  px: LAYOUT.bx + x * LAYOUT.tile + LAYOUT.tile / 2,
  py: LAYOUT.by + y * LAYOUT.tile + LAYOUT.tile / 2,
});

export function buttonRects(state) {
  return [
    { id: "end", label: state.phase === "keeper" ? "END TURN  (E)" : "STORM PHASE…", x: 830, y: 636, w: 200, h: 38 },
    { id: "wait", label: "WAIT UNIT  (Space)", x: 1042, y: 636, w: 212, h: 38 },
    { id: "next", label: state.over === "win" ? "NEXT STORM MAP  (N)" : "RESTART MAP  (R)", x: 830, y: 682, w: 424, h: 30 },
  ];
}

function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill) {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill || "rgba(10,30,46,0.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,205,120,0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.font = (weight || 600) + " " + size + "px Georgia, serif";
  ctx.fillStyle = color;
  ctx.textAlign = align || "left";
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

const TILE_COLORS = {
  ".": ["#33566b", "#2b4a5f"], p: ["#7a5a38", "#6b4e30"], "~": ["#1d5f7a", "#18536c"],
  k: ["#1e5c4a", "#194f3f"], "^": ["#5d6b7a", "#4e5b6a"], L: ["#8a6a2f", "#775a28"],
  B: ["#9a7433", "#85632b"], X: ["#46586a", "#3a4c5e"], c: ["#7a5a38", "#6b4e30"],
  w: ["#123f5c", "#0f3650"],
};

function drawTile(ctx, state, x, y, time) {
  const { bx, by, tile } = LAYOUT;
  const px = bx + x * tile, py = by + y * tile;
  const ch = state.map.rows[y][x];
  const [c1, c2] = TILE_COLORS[ch] || TILE_COLORS["."];
  const grad = ctx.createLinearGradient(px, py, px + tile, py + tile);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, tile, tile);
  // Deterministic grain so every tile reads as a real surface, never flat colour.
  for (let i = 0; i < 26; i++) {
    const gx = px + hash(x * 91 + y * 57 + i * 13) * tile;
    const gy = py + hash(x * 31 + y * 101 + i * 7) * tile;
    ctx.fillStyle = i % 3 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.14)";
    ctx.fillRect(gx, gy, 2.4, 2.4);
  }
  ctx.strokeStyle = "rgba(6,20,32,0.55)";
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, tile - 1, tile - 1);
  const cx = px + tile / 2, cy = py + tile / 2;
  if (ch === "p" || ch === "c") {
    ctx.strokeStyle = "rgba(40,24,10,0.5)";
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(px + 3, py + i * tile / 4); ctx.lineTo(px + tile - 3, py + i * tile / 4); ctx.stroke();
    }
  }
  if (ch === "~" || ch === "w") {
    ctx.strokeStyle = "rgba(190,235,255,0.55)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 20 + Math.sin(time / 500 + x + i) * 2;
      ctx.beginPath();
      ctx.moveTo(px + 8, wy);
      ctx.quadraticCurveTo(px + tile / 2, wy - 7, px + tile - 8, wy);
      ctx.stroke();
    }
  }
  if (ch === "k") {
    ctx.strokeStyle = "rgba(120,255,190,0.6)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) {
      const kx = px + 10 + hash(x * 7 + i * 3) * (tile - 20);
      ctx.beginPath();
      ctx.moveTo(kx, py + tile - 8);
      ctx.quadraticCurveTo(kx + 8, py + tile / 2, kx - 4, py + 12 + hash(i + y) * 14);
      ctx.stroke();
    }
  }
  if (ch === "^" || ch === "X") {
    ctx.fillStyle = ch === "^" ? "#77879a" : "#5a6d82";
    ctx.beginPath();
    ctx.moveTo(px + 10, py + tile - 10);
    ctx.lineTo(cx - 6, py + 14);
    ctx.lineTo(cx + 14, py + 26);
    ctx.lineTo(px + tile - 8, py + tile - 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.moveTo(cx - 6, py + 14); ctx.lineTo(cx + 14, py + 26); ctx.lineTo(cx - 2, py + 34);
    ctx.closePath(); ctx.fill();
    if (ch === "^") text(ctx, "HIGH +1 RNG", cx, py + tile - 9, 10, "#eaf6ff", 700, "center");
  }
  if (ch === "c") {
    ctx.fillStyle = "#966f42";
    ctx.fillRect(px + 12, py + 18, tile - 24, tile - 30);
    ctx.strokeStyle = "#4c3418"; ctx.lineWidth = 3;
    ctx.strokeRect(px + 12, py + 18, tile - 24, tile - 30);
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 18); ctx.lineTo(px + tile - 12, py + tile - 12);
    ctx.moveTo(px + tile - 12, py + 18); ctx.lineTo(px + 12, py + tile - 12);
    ctx.stroke();
    text(ctx, "COVER", cx, py + 11, 10, "#ffe2ae", 700, "center");
  }
  if ((ch === "." || ch === "p") && hash(x * 17 + y * 29) > 0.62) {
    // Harbour props: rope coils, barrels and puddle glints fill quiet tiles.
    const kind = Math.floor(hash(x * 41 + y * 3) * 3);
    if (kind === 0) {
      ctx.strokeStyle = "rgba(222,190,140,0.75)"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(px + 18, py + tile - 16, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(px + 18, py + tile - 16, 4.5, 0, Math.PI * 2); ctx.stroke();
    } else if (kind === 1) {
      ctx.fillStyle = "#6e4f2c";
      rr(ctx, px + tile - 26, py + tile - 30, 16, 20, 4); ctx.fill();
      ctx.strokeStyle = "#3d2a14"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px + tile - 26, py + tile - 23); ctx.lineTo(px + tile - 10, py + tile - 23); ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(190,230,255,0.30)";
      ctx.beginPath(); ctx.ellipse(px + 22, py + 18, 13, 5, -0.3, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (ch === "L" || ch === "B") {
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, tile * 0.85);
    glow.addColorStop(0, "rgba(255,205,100,0.75)");
    glow.addColorStop(1, "rgba(255,205,100,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(px - 14, py - 14, tile + 28, tile + 28);
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, 21, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.stroke();
    text(ctx, ch === "B" ? "BEACON" : "LAMP +15", cx, py + tile - 10, 10, "#ffe9b0", 700, "center");
    // Little lamp post.
    ctx.fillStyle = "#2b2b33"; ctx.fillRect(cx - 2, cy - 4, 4, 18);
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(cx, cy - 8, 6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawKeeper(ctx, u, time) {
  const { px, py } = tileCenter(u.x, u.y);
  const bob = Math.sin(time / 420 + u.x * 2 + u.y) * 1.6;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(px, py + 24, 21, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Coat: a harbour silhouette, each keeper a different colour and hat.
  ctx.fillStyle = u.coat;
  ctx.beginPath();
  ctx.moveTo(px - 15, py + 23);
  ctx.lineTo(px - 9, py - 6 + bob);
  ctx.lineTo(px + 9, py - 6 + bob);
  ctx.lineTo(px + 15, py + 23);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = u.color; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(px, py - 14 + bob, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = u.color;
  if (u.id === "mara") { ctx.fillRect(px - 12, py - 25 + bob, 24, 5); ctx.fillRect(px - 7, py - 34 + bob, 14, 10); }
  if (u.id === "tobin") { ctx.beginPath(); ctx.arc(px, py - 19 + bob, 11, Math.PI, 0); ctx.fill(); }
  if (u.id === "sella") { ctx.beginPath(); ctx.moveTo(px - 11, py - 18 + bob); ctx.lineTo(px, py - 36 + bob); ctx.lineTo(px + 11, py - 18 + bob); ctx.closePath(); ctx.fill(); }
  if (u.id === "bram") { ctx.fillRect(px - 13, py - 24 + bob, 26, 7); }
  if (u.id === "pip") { ctx.beginPath(); ctx.moveTo(px - 4, py - 22 + bob); ctx.lineTo(px + 16, py - 30 + bob); ctx.lineTo(px + 2, py - 14 + bob); ctx.closePath(); ctx.fill(); }
  // Weapon / tool, distinct per keeper.
  ctx.strokeStyle = "#ffe9b0"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath();
  if (u.id === "mara") { ctx.moveTo(px + 10, py + 2 + bob); ctx.lineTo(px + 24, py - 8 + bob); }
  else if (u.id === "bram") { ctx.moveTo(px + 12, py + 16); ctx.lineTo(px + 22, py - 14 + bob); }
  else if (u.id === "tobin") { ctx.arc(px + 18, py - 2 + bob, 9, 0, Math.PI * 2); }
  else if (u.id === "sella") { ctx.moveTo(px + 11, py + 12); ctx.lineTo(px + 19, py - 16 + bob); }
  else { ctx.moveTo(px + 10, py + 14); ctx.lineTo(px + 18, py - 18 + bob); }
  ctx.stroke();
  if (u.id === "mara" || u.id === "sella") {
    const g = ctx.createRadialGradient(px + 24, py - 10 + bob, 1, px + 24, py - 10 + bob, 17);
    g.addColorStop(0, "rgba(255,220,130,0.95)"); g.addColorStop(1, "rgba(255,220,130,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px + 24, py - 10 + bob, 17, 0, Math.PI * 2); ctx.fill();
  }
  if (u.id === "pip") {
    ctx.fillStyle = "#c9f27d";
    ctx.beginPath(); ctx.moveTo(px + 18, py - 18 + bob); ctx.lineTo(px + 32, py - 13 + bob); ctx.lineTo(px + 18, py - 7 + bob); ctx.closePath(); ctx.fill();
  }
}

function drawFoe(ctx, u, time) {
  const { px, py } = tileCenter(u.x, u.y);
  const bob = Math.sin(time / 360 + u.x * 3) * 2.4;
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.ellipse(px, py + 25, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
  if (u.kind === "gustling") {
    ctx.strokeStyle = u.color; ctx.lineWidth = 4; ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(px, py + bob, 7 + i * 7, time / 300 + i, time / 300 + i + 4.2);
      ctx.stroke();
    }
  } else if (u.kind === "hailshard") {
    ctx.fillStyle = u.color;
    ctx.beginPath();
    ctx.moveTo(px, py - 32 + bob); ctx.lineTo(px + 15, py + 4); ctx.lineTo(px + 5, py + 24);
    ctx.lineTo(px - 6, py + 24); ctx.lineTo(px - 16, py + 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath(); ctx.moveTo(px, py - 32 + bob); ctx.lineTo(px + 8, py); ctx.lineTo(px - 2, py + 6); ctx.closePath(); ctx.fill();
  } else if (u.kind === "brinehulk") {
    ctx.fillStyle = "#2e6b4f";
    rr(ctx, px - 21, py - 24 + bob, 42, 48, 13); ctx.fill();
    ctx.strokeStyle = u.color; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#1d4a35";
    ctx.beginPath(); ctx.arc(px - 24, py + 8, 10, 0, Math.PI * 2); ctx.arc(px + 24, py + 8, 10, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = "#cfe8d8";
      ctx.beginPath(); ctx.arc(px - 14 + i * 7, py - 18 + bob + (i % 2) * 6, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Fogmother: a rolling cloud with a crown of hail.
    ctx.fillStyle = "rgba(214,226,240,0.92)";
    for (const [ox, oy, r] of [[-16, 6, 16], [0, -8, 21], [17, 7, 15], [0, 12, 18]]) {
      ctx.beginPath(); ctx.arc(px + ox, py + oy + bob, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = u.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px, py + bob, 27, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.fillStyle = "#ffe3f1";
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + i * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(a) * 20, py - 14 + bob + Math.sin(a) * 8);
      ctx.lineTo(px + Math.cos(a) * 27, py - 30 + bob);
      ctx.lineTo(px + Math.cos(a) * 14, py - 16 + bob);
      ctx.closePath(); ctx.fill();
    }
  }
  // Eyes: every foe glares.
  ctx.fillStyle = "#101c28";
  ctx.beginPath(); ctx.arc(px - 6, py - 6 + bob, 3, 0, Math.PI * 2); ctx.arc(px + 6, py - 6 + bob, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ff5d7a";
  ctx.beginPath(); ctx.arc(px - 6, py - 6 + bob, 1.4, 0, Math.PI * 2); ctx.arc(px + 6, py - 6 + bob, 1.4, 0, Math.PI * 2); ctx.fill();
}

function drawNameplate(ctx, state, u) {
  const { px, py } = tileCenter(u.x, u.y);
  const w = 68, x = px - w / 2, y = py + 27;
  rr(ctx, x, y, w, 17, 5);
  ctx.fillStyle = u.side === "keeper" ? "rgba(8,34,48,0.92)" : "rgba(52,14,34,0.92)";
  ctx.fill();
  ctx.strokeStyle = state.selectedId === u.id ? "#ffd166" : "rgba(255,255,255,0.25)";
  ctx.lineWidth = state.selectedId === u.id ? 2 : 1;
  ctx.stroke();
  text(ctx, u.name, px, y + 6, 10.5, "#ffffff", 700, "center");
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(x + 4, y + 12, w - 8, 3.4);
  ctx.fillStyle = u.hp / u.maxHp > 0.35 ? "#7de38b" : "#ff7a6b";
  ctx.fillRect(x + 4, y + 12, (w - 8) * Math.max(0, u.hp / u.maxHp), 3.4);
  // Action pips for keepers: move dot + action dot.
  if (u.side === "keeper") {
    for (let i = 0; i < 2; i++) {
      const done = i === 0 ? u.moved : u.acted;
      ctx.fillStyle = done ? "rgba(255,255,255,0.25)" : "#ffd166";
      ctx.beginPath(); ctx.arc(px + 24 + i * 9, py - 30, 3.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tags = [];
  if (u.marked > 0) tags.push("MARKED");
  if (u.rooted > 0) tags.push("ROOTED");
  if (u.burning > 0) tags.push("BURNING");
  if (u.braced) tags.push("BRACED");
  if (tags.length) text(ctx, tags.join(" · "), px, py - 38, 10, "#ffd166", 700, "center");
}

function callout(ctx, x, y, tx, ty, label, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = "700 11px Georgia, serif";
  const w = ctx.measureText(label).width + 16;
  rr(ctx, x - w / 2, y - 11, w, 22, 7);
  ctx.fillStyle = "rgba(6,22,36,0.94)"; ctx.fill();
  ctx.strokeStyle = color; ctx.stroke();
  text(ctx, label, x, y + 0.5, 11, "#ffffff", 700, "center");
}

function drawBoard(ctx, state, time) {
  const { bx, by, tile } = LAYOUT;
  // Sea frame around the board.
  panel(ctx, bx - 8, by - 8, COLS * tile + 16, ROWS * tile + 16, "rgba(7,26,40,0.95)");
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, state, x, y, time);
  const sel = selected(state);
  // Attack-range wash first, so the board still reads through it.
  if (sel && sel.side === "keeper" && !sel.acted && state.phase === "keeper") {
    const ability = state.abilityIndex >= 0 ? sel.abilities[state.abilityIndex] : null;
    const range = ability ? ability.range : effectiveRange(state, sel);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - sel.x) + Math.abs(y - sel.y);
      if (d > 0 && d <= range) {
        ctx.fillStyle = "rgba(255,92,92,0.20)";
        ctx.fillRect(bx + x * tile + 2, by + y * tile + 2, tile - 4, tile - 4);
        ctx.strokeStyle = "rgba(255,120,120,0.45)";
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + x * tile + 2, by + y * tile + 2, tile - 4, tile - 4);
      }
    }
  }
  // Move range: blue tiles with their step cost.
  let reach = new Map();
  if (sel && sel.side === "keeper" && state.phase === "keeper" && state.mode === "move") {
    reach = reachableTiles(state, sel);
    for (const node of reach.values()) {
      ctx.fillStyle = "rgba(64,170,255,0.34)";
      ctx.fillRect(bx + node.x * tile + 3, by + node.y * tile + 3, tile - 6, tile - 6);
      ctx.strokeStyle = "rgba(150,220,255,0.9)"; ctx.lineWidth = 1.6;
      ctx.strokeRect(bx + node.x * tile + 3, by + node.y * tile + 3, tile - 6, tile - 6);
      text(ctx, String(node.cost), bx + node.x * tile + 11, by + node.y * tile + 11, 11, "#dff4ff", 700, "center");
    }
    if (state.hover && reach.has(key(state.hover.x, state.hover.y))) {
      const path = pathTo(reach, sel, state.hover.x, state.hover.y);
      ctx.fillStyle = "#ffffff";
      for (const step of path) {
        const c = tileCenter(step.x, step.y);
        ctx.beginPath(); ctx.arc(c.px, c.py, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Foe intent arrows: who gets hit, for how much, before it happens.
  for (const foe of alive(state, "foe")) {
    if (!foe.intent) continue;
    const target = state.units.find((u) => u.id === foe.intent.targetId);
    if (!target || target.hp <= 0) continue;
    const a = tileCenter(foe.x, foe.y), b = tileCenter(target.x, target.y);
    ctx.strokeStyle = foe.intent.now ? "rgba(255,70,110,0.95)" : "rgba(255,120,170,0.55)";
    ctx.lineWidth = foe.intent.now ? 3 : 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.moveTo(a.px, a.py - 18); ctx.lineTo(b.px, b.py - 18); ctx.stroke();
    ctx.setLineDash([]);
    const ang = Math.atan2(b.py - a.py, b.px - a.px);
    ctx.fillStyle = "#ff5d8f";
    ctx.beginPath();
    ctx.moveTo(b.px - Math.cos(ang) * 16, b.py - 18 - Math.sin(ang) * 16);
    ctx.lineTo(b.px - Math.cos(ang - 0.45) * 30, b.py - 18 - Math.sin(ang - 0.45) * 30);
    ctx.lineTo(b.px - Math.cos(ang + 0.45) * 30, b.py - 18 - Math.sin(ang + 0.45) * 30);
    ctx.closePath(); ctx.fill();
  }
  // Units, back row first.
  const units = state.units.filter((u) => u.hp > 0).slice().sort((a, b) => a.y - b.y);
  for (const u of units) {
    if (u.side === "keeper") drawKeeper(ctx, u, time); else drawFoe(ctx, u, time);
  }
  for (const u of units) drawNameplate(ctx, state, u);
  // Selected ring + cursor.
  if (sel && sel.hp > 0) {
    const c = tileCenter(sel.x, sel.y);
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(c.px, c.py + 24, 27, 10, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const cur = tileCenter(state.cursor.x, state.cursor.y);
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2;
  ctx.strokeRect(cur.px - tile / 2 + 2, cur.py - tile / 2 + 2, tile - 4, tile - 4);
  // In-scene callouts naming the systems on show.
  if (sel && sel.side === "keeper") {
    const c = tileCenter(sel.x, sel.y);
    callout(ctx, Math.max(120, c.px - 40), by + 24, c.px, c.py - 30,
      sel.name.toUpperCase() + " · MOVE " + sel.move + " · RANGE " + effectiveRange(state, sel), "#ffd166");
  }
  const foe0 = alive(state, "foe")[0];
  if (foe0 && foe0.intent) {
    const c = tileCenter(foe0.x, foe0.y);
    callout(ctx, Math.min(690, c.px + 30), by + 24, c.px, c.py - 30,
      "INTENT: " + foe0.name + " → " + foe0.intent.targetName + " " + foe0.intent.dmg + " DMG", "#ff8fb5");
  }
  callout(ctx, 150, by + ROWS * tile - 22, bx + 2.5 * tile, by + 6.5 * tile, "BLUE = MOVE RANGE", "#7fd0ff");
  callout(ctx, 640, by + ROWS * tile - 22, bx + 8.5 * tile, by + 6.5 * tile, "PINK ARROW = FOE INTENT", "#ff8fb5");
  if (state.flash && state.flash.ttl > 0) {
    const c = tileCenter(state.flash.x, state.flash.y);
    text(ctx, state.flash.text, c.px, c.py - 52, 22, state.flash.color, 800, "center");
  }
}

function drawTopBar(ctx, state) {
  panel(ctx, 6, 6, 1268, 72, "rgba(8,28,44,0.96)");
  text(ctx, "LANTERNFALL", 22, 30, 27, "#ffd166", 800);
  text(ctx, "TACTICS", 22, 56, 20, "#ffffff", 800);
  text(ctx, "5 keepers · 4 storm maps · 9 abilities", 238, 30, 13, "#b9d2de", 600);
  text(ctx, state.map.name, 238, 54, 13.5, "#ffe2ae", 700);
  text(ctx, "TURN ORDER  (speed)", 486, 20, 11, "#8fb8cc", 700);
  const order = turnOrder(state);
  order.forEach((u, i) => {
    const x = 486 + i * 70, y = 30;
    if (x > 1190) return;
    rr(ctx, x, y, 64, 40, 8);
    ctx.fillStyle = u.side === "keeper" ? "rgba(24,74,96,0.95)" : "rgba(84,26,52,0.95)";
    ctx.fill();
    ctx.strokeStyle = state.selectedId === u.id ? "#ffd166" : (u.side === "keeper" ? "#5fd4c4" : "#ff8fb5");
    ctx.lineWidth = state.selectedId === u.id ? 3 : 1.4;
    ctx.stroke();
    ctx.fillStyle = u.color;
    ctx.beginPath(); ctx.arc(x + 14, y + 15, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, u.glyph, x + 14, y + 15.5, 11, "#10222f", 800, "center");
    text(ctx, u.name.slice(0, 7), x + 36, y + 14, 11, "#ffffff", 700, "center");
    text(ctx, "SPD " + u.speed + " · " + u.hp + "♥", x + 32, y + 31, 10, "#cfe6f2", 600, "center");
    if (u.side === "keeper" && (u.moved && u.acted)) text(ctx, "DONE", x + 32, y + 31, 10, "#ffd166", 800, "center");
  });
}

function wrap(ctx, str, x, y, maxW, size, color, lineH) {
  ctx.font = "600 " + size + "px Georgia, serif";
  const words = str.split(" ");
  let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + " " + w).width > maxW && line) {
      text(ctx, line, x, yy, size, color, 600);
      yy += lineH; line = w;
    } else line = line ? line + " " + w : w;
  }
  if (line) text(ctx, line, x, yy, size, color, 600);
  return yy + lineH;
}

function drawHud(ctx, state) {
  const x = LAYOUT.hudX, w = LAYOUT.hudW;
  panel(ctx, x, 88, w, 624, "rgba(9,29,45,0.96)");
  let y = 112;
  text(ctx, "OBJECTIVE", x + 16, y, 12, "#8fb8cc", 700);
  text(ctx, "ROUND " + state.round + " · " + (state.phase === "keeper" ? "KEEPER PHASE" : "STORM PHASE"),
    x + w - 16, y, 13, "#ffd166", 800, "right");
  y = wrap(ctx, state.map.objective + (state.map.holdTurns ? "  —  held " + state.hold + "/" + state.map.holdTurns : ""),
    x + 16, y + 20, w - 32, 15, "#ffffff", 19);
  // Campaign strip: four named maps, current lit.
  MAPS.forEach((m, i) => {
    const mx = x + 16 + i * 106;
    rr(ctx, mx, y + 2, 98, 30, 7);
    ctx.fillStyle = i === state.mapIndex ? "rgba(255,184,77,0.28)" : "rgba(255,255,255,0.06)";
    ctx.fill();
    ctx.strokeStyle = i === state.mapIndex ? "#ffd166" : "rgba(255,255,255,0.2)";
    ctx.stroke();
    text(ctx, ["Breakwater", "Gullroost", "Fogbell", "Stormheart"][i], mx + 49, y + 17, 11, i === state.mapIndex ? "#ffe9b0" : "#b9d2de", 700, "center");
  });
  y += 44;
  const sel = selected(state);
  if (sel) {
    panel(ctx, x + 12, y, w - 24, 118, "rgba(16,48,70,0.95)");
    ctx.fillStyle = sel.color;
    ctx.beginPath(); ctx.arc(x + 48, y + 38, 24, 0, Math.PI * 2); ctx.fill();
    text(ctx, sel.glyph, x + 48, y + 39, 24, "#10222f", 800, "center");
    text(ctx, sel.name + " the " + sel.title, x + 84, y + 24, 19, "#ffffff", 800);
    text(ctx, sel.weapon + "  ·  " + terrainAt(state, sel.x, sel.y).name, x + 84, y + 46, 13, "#ffe2ae", 600);
    // HP bar.
    ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(x + 84, y + 58, 220, 10);
    ctx.fillStyle = "#7de38b"; ctx.fillRect(x + 84, y + 58, 220 * Math.max(0, sel.hp / sel.maxHp), 10);
    text(ctx, sel.hp + "/" + sel.maxHp + " HP", x + 312, y + 63, 13, "#ffffff", 700);
    text(ctx, "MOVE " + sel.move + "   RANGE " + effectiveRange(state, sel) + "   DMG " + sel.dmg +
      "   HIT " + sel.hit + "%   SPD " + sel.speed, x + 84, y + 84, 13.5, "#cfe6f2", 700);
    wrap(ctx, sel.blurb, x + 16, y + 104, w - 32, 12.5, "#b9d2de", 16);
    y += 128;
    // Abilities with counts.
    sel.abilities.forEach((a, i) => {
      const ay = y + i * 41;
      const active = state.abilityIndex === i;
      rr(ctx, x + 12, ay, w - 24, 38, 8);
      ctx.fillStyle = active ? "rgba(255,184,77,0.30)" : "rgba(255,255,255,0.06)";
      ctx.fill();
      ctx.strokeStyle = active ? "#ffd166" : "rgba(255,255,255,0.22)";
      ctx.stroke();
      text(ctx, (i + 1) + "  " + a.name, x + 24, ay + 19, 15, a.left ? "#ffffff" : "#7d97a8", 800);
      text(ctx, a.note, x + 196, ay + 19, 12, "#b9d2de", 600);
      text(ctx, "×" + a.left, x + w - 30, ay + 19, 16, "#ffd166", 800, "right");
    });
    y += sel.abilities.length * 41 + 6;
  }
  // Forecast: hovered foe, else the first foe in range of the selected keeper.
  let target = null;
  if (state.hover) target = state.units.find((u) => u.hp > 0 && u.x === state.hover.x && u.y === state.hover.y) || null;
  if (!target && sel) {
    target = alive(state, "foe").filter((f) => dist(sel, f) <= effectiveRange(state, sel) + 1)
      .sort((a, b) => dist(sel, a) - dist(sel, b))[0] || alive(state, "foe")[0] || null;
  }
  panel(ctx, x + 12, y, w - 24, 74, "rgba(70,22,44,0.88)");
  text(ctx, "DAMAGE FORECAST", x + 24, y + 16, 12, "#ff8fb5", 700);
  if (sel && target && target.side === "foe") {
    const ability = state.abilityIndex >= 0 ? sel.abilities[state.abilityIndex] : null;
    const fc = forecast(state, sel, target, ability);
    text(ctx, sel.name + " → " + target.name + " (" + target.title + ")", x + 24, y + 38, 15, "#ffffff", 800);
    text(ctx, fc.hit + "% HIT · " + fc.dmg + " DMG" + (fc.lethal ? " · LETHAL!" : "") +
      (fc.notes.length ? " · " + fc.notes.join(", ") : " · clear shot"),
      x + 24, y + 59, 13.5, "#ffe2ae", 700);
    text(ctx, target.hp + "/" + target.maxHp + " HP", x + w - 28, y + 38, 13, "#ffffff", 700, "right");
  } else {
    text(ctx, "Hover a foe to preview hit, damage and cover.", x + 24, y + 42, 13.5, "#e8c9d8", 600);
  }
  y += 84;
  // Foe intents roster.
  text(ctx, "STORM INTENTS — WHAT HAPPENS IF YOU END TURN", x + 16, y, 11.5, "#ff8fb5", 700);
  y += 16;
  alive(state, "foe").slice(0, 5).forEach((foe) => {
    text(ctx, foe.name + " (" + foe.title + ")", x + 16, y, 12.5, "#ffffff", 700);
    if (foe.intent) {
      text(ctx, (foe.intent.now ? "STRIKES " : "hunts ") + foe.intent.targetName +
        " · " + foe.intent.dmg + " dmg · " + foe.intent.hit + "%",
        x + w - 16, y, 12.5, foe.intent.now ? "#ff8fb5" : "#b9d2de", 700, "right");
    }
    y += 16;
  });
  // Battle log.
  y = Math.max(y + 2, 552);
  text(ctx, "BATTLE LOG", x + 16, y, 11.5, "#8fb8cc", 700);
  state.log.slice(0, 2).forEach((line, i) => {
    text(ctx, "• " + line.slice(0, 62), x + 16, y + 17 + i * 16, 12, i === 0 ? "#ffffff" : "#9fc0d2", 600);
  });
  for (const b of buttonRects(state)) {
    rr(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fillStyle = b.id === "end" ? "#c47b1e" : "rgba(255,255,255,0.10)";
    ctx.fill();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 14, "#ffffff", 800, "center");
  }
}

function drawBottomStrip(ctx, state) {
  panel(ctx, 6, 676, 800, 38, "rgba(8,28,44,0.94)");
  text(ctx, "Click keeper → blue tile moves · red foe strikes · Tab next keeper · 1-2 abilities · E end turn",
    18, 689, 12.5, "#cfe6f2", 600);
  text(ctx, "Shots " + state.stats.shots + " · Hits " + state.stats.hits + " · Foes scattered " +
    state.stats.ko + " · Healed " + state.stats.healed + "    Terrain: kelp/crates cover -20% · high rock +1 range · lamp +15 aim +2 HP",
    18, 706, 12, "#8fb8cc", 600);
}

function drawRain(ctx, time) {
  ctx.strokeStyle = "rgba(180,220,255,0.20)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 90; i++) {
    const rx = hash(i * 3.7) * 1280;
    const ry = (hash(i * 9.1) * 720 + time / 6) % 720;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 15); ctx.stroke();
  }
}

function drawEndBanner(ctx, state) {
  if (!state.over) return;
  ctx.fillStyle = "rgba(4,14,24,0.55)";
  ctx.fillRect(0, 80, 812, 596);
  panel(ctx, 150, 250, 512, 210, "rgba(10,34,52,0.97)");
  text(ctx, state.banner, 406, 300, 34, state.over === "win" ? "#ffd166" : "#ff8fb5", 800, "center");
  text(ctx, state.map.name + " settled in round " + state.round, 406, 340, 16, "#ffffff", 600, "center");
  text(ctx, medalFor(state) + "  ·  keepers standing " + alive(state, "keeper").length + "/5" +
    "  ·  foes scattered " + state.stats.ko, 406, 372, 15, "#ffe2ae", 700, "center");
  text(ctx, state.over === "win" ? "Press N for the next storm map." : "Press R to relight and retry this map.",
    406, 410, 14, "#b9d2de", 600, "center");
}

export function drawGame(ctx, state, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, "#0d2a42");
  grad.addColorStop(0.55, "#0a2236");
  grad.addColorStop(1, "#061726");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  // Distant lighthouse beam sweeping the top-right sky.
  const beam = ctx.createLinearGradient(1120, 40, 500, 300);
  beam.addColorStop(0, "rgba(255,215,130,0.20)");
  beam.addColorStop(1, "rgba(255,215,130,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(1120, 30); ctx.lineTo(430, 330); ctx.lineTo(560, 390);
  ctx.closePath(); ctx.fill();
  drawBoard(ctx, state, time);
  drawTopBar(ctx, state);
  drawHud(ctx, state);
  drawBottomStrip(ctx, state);
  drawRain(ctx, time);
  drawEndBanner(ctx, state);
}
