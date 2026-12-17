// What the close view leaves off the map is still pointed at: the treasure until it is taken, and the
// exit gate, each as a pill pinned to the map's edge with an arrow toward it and how far it is.

import { gateCentre } from '../world/tileGrid.js';
import { pickupPosition } from '../items/treasureAndSilver.js';
import { NARRATION_BAND, onMap } from '../render/layout.js';
import { FONT_SANS } from '../render/textStyle.js';
import { claimLabel, labelFree } from '../render/labelBoard.js';

// The band along the bottom of the map holds the narration line; pointers stay above it.

function edgePoint(L, x, y, inset) {
  const cx = L.map.x + L.map.w / 2;
  const cy = L.map.y + (L.map.h - NARRATION_BAND) / 2;
  const tx = L.ox + x * L.s;
  const ty = L.oy + y * L.s;
  const dx = tx - cx;
  const dy = ty - cy;
  const hw = L.map.w / 2 - inset;
  const hh = (L.map.h - NARRATION_BAND) / 2 - inset;
  const k = Math.min(Math.abs(dx) > 1e-6 ? hw / Math.abs(dx) : Infinity, Math.abs(dy) > 1e-6 ? hh / Math.abs(dy) : Infinity);
  return { x: cx + dx * k, y: cy + dy * k, angle: Math.atan2(dy, dx) };
}

function marker(ctx, L, x, y, text, fg, bg) {
  // Only for what is truly out of view: a gate drawn at the very edge of the map needs no pointer.
  if (onMap(L, x, y, -L.s)) return;
  const inset = 30;
  const p = edgePoint(L, x, y, inset);
  const dist = Math.round(Math.hypot(x - (L.map.x + L.map.w / 2 - L.ox) / L.s, y - (L.map.y + L.map.h / 2 - L.oy) / L.s));
  const label = `${text} · ${dist} steps`;
  ctx.font = `900 13px ${FONT_SANS}`;
  const w = ctx.measureText(label).width + 36;
  const h = 26;
  const minX = L.map.x + 6;
  const maxX = L.map.x + L.map.w - w - 6;
  const minY = L.map.y + 6;
  const maxY = L.map.y + L.map.h - NARRATION_BAND - h - 4;
  const x0 = Math.max(minX, Math.min(maxX, p.x - w / 2));
  const y0 = Math.max(minY, Math.min(maxY, p.y - h / 2));
  // Kept clear of the labels already on the map, sliding along its own edge to the nearest free place.
  const sideEdge = Math.abs(p.x - (L.map.x + inset)) < 2 || Math.abs(p.x - (L.map.x + L.map.w - inset)) < 2;
  let bx = x0;
  let by = y0;
  for (const k of [0, 1, -1, 2, -2, 3, -3]) {
    const cx = sideEdge ? x0 : Math.max(minX, Math.min(maxX, x0 + k * (w * 0.5 + 8)));
    const cy = sideEdge ? Math.max(minY, Math.min(maxY, y0 + k * (h + 6))) : y0;
    if (labelFree({ x: cx, y: cy, w, h })) {
      bx = cx;
      by = cy;
      break;
    }
  }
  claimLabel({ x: bx, y: by, w, h });
  ctx.fillStyle = bg;
  ctx.strokeStyle = 'rgba(10,10,10,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  // The arrow, at the pill's left, turned toward the target.
  const ax = bx + 15;
  const ay = by + h / 2;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(p.angle);
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-5, -6);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + 27, ay + 0.5);
}

export function paintOffscreenMarkers(ctx, L, state) {
  if (!L.close || state.status === 'escaped') return;
  if (!state.player.hasTreasure && state.treasure) {
    const p = pickupPosition(state, state.treasure);
    if (p) marker(ctx, L, p.x, p.y, state.level.treasure.name.replace(/^the /i, '').toUpperCase(), '#2a1a05', 'rgba(255,214,110,0.95)');
  }
  const exit = gateCentre(state.house, state.gates[1]);
  marker(ctx, L, exit.x, exit.y, state.player.hasTreasure ? 'EXIT' : 'EXIT · LOCKED', '#04221a', 'rgba(127,255,212,0.95)');
}
