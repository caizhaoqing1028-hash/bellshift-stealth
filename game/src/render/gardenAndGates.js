// Around the house: the night garden (lawn, gravel walk, hedges), the outer wall that frames the puzzle, and its two gates (the
// way in, and the exit that stays locked until the treasure is taken), each labelled.

import { gateTiles } from '../world/tileGrid.js';
import { FONT_SANS, pill } from './textStyle.js';
import { createRng } from '../core/rng.js';

const patterns = new Map();

/** A small tile drawn once and repeated: grass blades on a lawn, or speckled gravel. */
function patternTile(kind) {
  if (patterns.has(kind)) return patterns.get(kind);
  const size = kind === 'grass' ? 160 : 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = createRng(kind === 'grass' ? 41 : 97);
  if (kind === 'grass') {
    ctx.lineWidth = 1;
    for (let i = 0; i < 160; i += 1) {
      const x = rng() * size;
      const y = rng() * size;
      ctx.strokeStyle = rng() < 0.5 ? 'rgba(130,190,130,0.12)' : 'rgba(5,20,10,0.4)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 3, y - 3 - rng() * 3);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#3d3a31';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 90; i += 1) {
      ctx.fillStyle = rng() < 0.5 ? 'rgba(210,198,165,0.2)' : 'rgba(0,0,0,0.25)';
      ctx.fillRect(rng() * size, rng() * size, 1.6, 1.6);
    }
  }
  patterns.set(kind, c);
  return c;
}

const hedgeCache = new Map();

/** Where the hedges stand, in tiles from the house's corner: scattered round it, clear of the walk. */
function hedgeSpots(house) {
  const key = `${house.width}x${house.height}`;
  if (hedgeCache.has(key)) return hedgeCache.get(key);
  const rng = createRng(house.width * 977 + house.height * 31);
  const spots = [];
  for (let i = 0; i < 160; i += 1) {
    const x = -14 + rng() * (house.width + 28);
    const y = -10 + rng() * (house.height + 20);
    if (x > -2.2 && x < house.width + 2.2 && y > -2.2 && y < house.height + 2.2) continue;
    spots.push({ x, y, seed: Math.floor(rng() * 1e6) });
  }
  hedgeCache.set(key, spots);
  return spots;
}

/** A clipped hedge: a cluster of dark leafy balls lit by the moon from the upper left. */
function hedge(ctx, rng, x, y, r) {
  const balls = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < balls; i += 1) {
    const bx = x + (rng() - 0.5) * r * 1.6;
    const by = y + (rng() - 0.5) * r * 0.9;
    const br = r * (0.55 + rng() * 0.35);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(bx + br * 0.18, by + br * 0.22, br, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createRadialGradient(bx - br * 0.35, by - br * 0.4, br * 0.1, bx, by, br);
    g.addColorStop(0, '#3f6b47');
    g.addColorStop(0.6, '#24432c');
    g.addColorStop(1, '#13261a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The night garden round the house: a lawn, a gravel walk along the outer wall and clipped hedges. */
export function paintGarden(ctx, L, house) {
  const { map } = L;
  const s = L.s;
  const cx = L.ox + (house.width * s) / 2;
  const cy = L.oy + (house.height * s) / 2;
  const lawn = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(map.w, map.h) * 0.75);
  lawn.addColorStop(0, '#22402f');
  lawn.addColorStop(1, '#0b1712');
  ctx.fillStyle = lawn;
  ctx.fillRect(map.x, map.y, map.w, map.h);
  if (typeof document === 'undefined') return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(map.x, map.y, map.w, map.h);
  ctx.clip();
  const grass = ctx.createPattern(patternTile('grass'), 'repeat');
  ctx.fillStyle = grass;
  ctx.fillRect(map.x, map.y, map.w, map.h);
  const pad = s * 0.9;
  ctx.beginPath();
  ctx.roundRect(L.ox - pad, L.oy - pad, house.width * s + pad * 2, house.height * s + pad * 2, pad * 0.8);
  ctx.fillStyle = ctx.createPattern(patternTile('gravel'), 'repeat');
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const r = Math.max(8, s * 0.55);
  for (const spot of hedgeSpots(house)) {
    const x = L.ox + spot.x * s;
    const y = L.oy + spot.y * s;
    if (x < map.x - r * 2 || x > map.x + map.w + r * 2 || y < map.y - r * 2 || y > map.y + map.h + r * 2) continue;
    hedge(ctx, createRng(spot.seed), x, y, r);
  }
  ctx.restore();
}

export function paintOuterWall(ctx, L, house) {
  const s = L.s;
  const x = L.ox;
  const y = L.oy;
  const w = house.width * s;
  const h = house.height * s;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x + s * 0.35, y + s * 0.45, w, h);
  ctx.fillStyle = '#6a5a49';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,235,200,0.18)';
  ctx.lineWidth = 1;
  for (let i = 0; i < house.width; i += 1) {
    ctx.strokeRect(x + i * s + 0.5, y + 0.5, s, s);
    ctx.strokeRect(x + i * s + 0.5, y + h - s + 0.5, s, s);
  }
  for (let j = 1; j < house.height - 1; j += 1) {
    ctx.strokeRect(x + 0.5, y + j * s + 0.5, s, s);
    ctx.strokeRect(x + w - s + 0.5, y + j * s + 0.5, s, s);
  }
  ctx.fillStyle = '#16120f';
  ctx.fillRect(x + s, y + s, w - 2 * s, h - 2 * s);
}

export function paintGates(ctx, L, state) {
  const s = L.s;
  for (const gate of state.gates) {
    const tiles = gateTiles(state.house, gate);
    const xs = tiles.map((t) => t[0]);
    const ys = tiles.map((t) => t[1]);
    const gx = L.ox + Math.min(...xs) * s;
    const gy = L.oy + Math.min(...ys) * s;
    const gw = (Math.max(...xs) - Math.min(...xs) + 1) * s;
    const gh = (Math.max(...ys) - Math.min(...ys) + 1) * s;
    const exit = gate.role === 'exit';
    ctx.fillStyle = exit ? (state.player.hasTreasure ? '#2fbf71' : '#3b6f57') : '#5a6c8c';
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = exit ? '#c8ffd9' : '#d6e2ff';
    ctx.lineWidth = Math.max(1.5, s * 0.1);
    ctx.strokeRect(gx + 1, gy + 1, gw - 2, gh - 2);
  }
}

/** The gates' names, drawn with the other labels (after the rooms) so none is hidden by a wall. */
export function paintGateLabels(ctx, L, state) {
  const s = L.s;
  for (const gate of state.gates) {
    const tiles = gateTiles(state.house, gate);
    const xs = tiles.map((t) => t[0]);
    const ys = tiles.map((t) => t[1]);
    const gx = L.ox + Math.min(...xs) * s;
    const gy = L.oy + Math.min(...ys) * s;
    const gw = (Math.max(...xs) - Math.min(...xs) + 1) * s;
    const gh = (Math.max(...ys) - Math.min(...ys) + 1) * s;
    const exit = gate.role === 'exit';
    // The exit is a road sign with an arrow out of the house, the one place every heist ends.
    const arrow = { N: '▲', S: '▼', W: '◀', E: '▶' }[gate.side] ?? '';
    const label = exit ? `${arrow} EXIT · ${state.player.hasTreasure ? 'OPEN' : 'LOCKED'}` : 'ENTRY';
    const cx = gx + gw / 2;
    const cy = gy + gh / 2;
    const font = exit
      ? `900 ${Math.min(22, Math.max(14, Math.round(s * 0.75)))}px ${FONT_SANS}`
      : `800 ${Math.min(16, Math.max(11, Math.round(s * 0.6)))}px ${FONT_SANS}`;
    ctx.font = font;
    const half = ctx.measureText(label).width / 2 + 10;
    let lx = cx;
    let ly = cy;
    const off = exit ? 17 : 13;
    if (gate.side === 'N') ly = gy - off;
    if (gate.side === 'S') ly = gy + gh + off;
    if (gate.side === 'W') lx = gx - half - 4;
    if (gate.side === 'E') lx = gx + gw + half + 4;
    if (lx - half < L.map.x + 2 || lx + half > L.map.x + L.map.w - 2) {
      lx = Math.max(L.map.x + half + 2, Math.min(L.map.x + L.map.w - half - 2, cx));
      ly = gy - 14;
    }
    pill(ctx, label, lx, ly, font, exit ? '#06301c' : '#141c2c', exit ? '#5ff0a0' : '#c2d3ff', exit ? 10 : 7, exit ? 6 : 4, { claim: true });
  }
}
