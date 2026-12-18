// The panels beside the house, never over it: the bell board, the watch, the escape plan, the key to
// the floor, the heist's tip and its tally of near misses and alarms. One panel on the right for a wide house; for
// a square house the bell board, the watch and the tip stand on its left, and the right holds the
// key to the floor and the detection ladder.

import { FONT_SANS } from '../render/housePainter.js';
import { bellBoardHeight, paintBellBoard } from './bellBoardPanel.js';
import { paintWatchRoster } from './watchRoster.js';
import { LEGEND_ROWS, paintFloorLegend } from './floorLegend.js';
import { tipFor } from '../levels/heistTips.js';
import { ALERT_LADDER_HEIGHT, paintAlertLadder } from './alertLadder.js';
import { ESCAPE_PLAN_HEIGHT, paintEscapePlan } from './escapePlan.js';

function card(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(255,240,210,0.05)';
  ctx.strokeStyle = 'rgba(201,162,76,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function backdrop(ctx, p, edgeX) {
  const g = ctx.createLinearGradient(p.x, 0, p.x + p.w, 0);
  g.addColorStop(0, '#1c140f');
  g.addColorStop(1, '#241a12');
  ctx.fillStyle = g;
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#c9a24c';
  ctx.fillRect(edgeX, p.y, 2, p.h);
}

function stackBellBoard(ctx, x, y, w, state, time) {
  const h = bellBoardHeight(w, state) + 16;
  card(ctx, x - 8, y, w + 16, h);
  paintBellBoard(ctx, x, y + 6, w, state, time);
  return y + h + 8;
}

function stackWatch(ctx, x, y, w, state) {
  const h = 30 + state.guards.length * 27 + 6;
  card(ctx, x - 8, y, w + 16, h);
  paintWatchRoster(ctx, x, y + 6, w, state);
  return y + h + 8;
}

/** The legend in the room left above `bottom`, as many rows as fit, roomier when there is space. */
function stackLegend(ctx, x, y, w, bottom, roomy = false) {
  const left = bottom - y;
  const rowMin = roomy ? 21 : 19;
  const rows = Math.min(LEGEND_ROWS, Math.floor((left - 34) / rowMin));
  if (rows < 4) return y;
  const rowH = Math.max(rowMin, Math.min(roomy ? 26 : 22, Math.floor((left - 34) / rows)));
  const h = 30 + rowH * rows;
  card(ctx, x - 8, y, w + 16, h);
  paintFloorLegend(ctx, x, y + 6, w, rowH, rows, roomy);
  return y + h + 8;
}

/** The heist's tip, wrapped, in a card of its own (only where a panel has room to spare). */
function stackTip(ctx, x, y, w, bottom, state) {
  const tip = tipFor(state.level);
  if (!tip) return y;
  ctx.font = `600 12px ${FONT_SANS}`;
  const words = tip.split(' ');
  const lines = [''];
  for (const word of words) {
    const next = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
    if (ctx.measureText(next).width > w && lines[lines.length - 1]) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  const h = 30 + lines.length * 16;
  if (y + h > bottom) return y;
  card(ctx, x - 8, y, w + 16, h);
  ctx.fillStyle = '#e8c46a';
  ctx.font = `800 13px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('THIS HEIST', x, y + 15);
  ctx.fillStyle = '#efe2c6';
  ctx.font = `600 12px ${FONT_SANS}`;
  lines.forEach((line, i) => ctx.fillText(line, x, y + 34 + i * 16));
  return y + h + 8;
}

function stackEscapePlan(ctx, x, y, w, bottom, state) {
  const h = ESCAPE_PLAN_HEIGHT;
  if (y + h > bottom) return y;
  card(ctx, x - 8, y, w + 16, h);
  paintEscapePlan(ctx, x, y + 6, w, state);
  return y + h + 8;
}

function stackLadder(ctx, x, y, w, bottom, state) {
  const h = ALERT_LADDER_HEIGHT;
  if (y + h > bottom) return y;
  card(ctx, x - 8, y, w + 16, h);
  paintAlertLadder(ctx, x, y + 6, w, state);
  return y + h + 8;
}

function paintTally(ctx, x, w, bottomY, state) {
  const s = state.stats;
  ctx.fillStyle = '#d9c39a';
  ctx.font = `700 12px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`NEAR MISSES ${s.nearMisses}`, x, bottomY);
  ctx.fillText(`ALARMS ${s.alarms}`, x + w * 0.42, bottomY);
  ctx.fillText(`CAUGHT ${s.caught}`, x + w * 0.72, bottomY);
}

export function paintSidePanel(ctx, L, state, time) {
  const p = L.panel;
  backdrop(ctx, p, p.x);
  const x = p.x + 16;
  const w = p.w - 30;
  const bottom = p.y + p.h - 36;
  if (L.leftPanel) {
    const q = L.leftPanel;
    backdrop(ctx, q, q.x + q.w - 2);
    const lx = q.x + 14;
    const lw = q.w - 30;
    let ly = stackBellBoard(ctx, lx, q.y + 10, lw, state, time);
    ly = stackWatch(ctx, lx, ly, lw, state);
    ly = stackEscapePlan(ctx, lx, ly, lw, q.y + q.h - 10, state);
    stackTip(ctx, lx, ly, lw, q.y + q.h - 10, state);
    const y = stackLegend(ctx, x, p.y + 10, w, bottom - ALERT_LADDER_HEIGHT - 24, true);
    stackLadder(ctx, x, y, w, bottom, state);
  } else {
    let y = stackBellBoard(ctx, x, p.y + 10, w, state, time);
    y = stackWatch(ctx, x, y, w, state);
    y = stackEscapePlan(ctx, x, y, w, p.y + p.h - 44 - 112, state);
    stackLegend(ctx, x, y, w, p.y + p.h - 44);
  }
  paintTally(ctx, x, w, p.y + p.h - 18, state);
}
