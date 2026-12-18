// Around the house: the night garden, the outer wall that frames the puzzle, and its two gates (the
// way in, and the exit that stays locked until the treasure is taken), each labelled.

import { gateTiles } from '../world/tileGrid.js';
import { FONT_SANS, pill } from './textStyle.js';

export function paintGarden(ctx, L) {
  const g = ctx.createRadialGradient(L.ox + (L.s * 20) / 2, L.oy + (L.s * 20) / 2, 10, L.cw / 2, L.ch / 2, Math.max(L.cw, L.ch) * 0.75);
  g.addColorStop(0, '#1d3230');
  g.addColorStop(1, '#0b1416');
  ctx.fillStyle = g;
  ctx.fillRect(L.map.x, L.map.y, L.map.w, L.map.h);
  ctx.fillStyle = 'rgba(120,170,140,0.05)';
  for (let y = L.map.y; y < L.map.y + L.map.h; y += 18) {
    for (let x = L.map.x + ((y / 18) % 2) * 9; x < L.map.x + L.map.w; x += 18) ctx.fillRect(x, y, 2, 2);
  }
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
