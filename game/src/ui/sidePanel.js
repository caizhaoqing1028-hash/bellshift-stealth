// The side panel, beside the house and never over it: the bell board, the watch, the key to the
// floor and this heist's tally of near misses and alarms.

import { FONT_SANS } from '../render/housePainter.js';
import { bellBoardHeight, paintBellBoard } from './bellBoardPanel.js';
import { paintWatchRoster } from './watchRoster.js';
import { LEGEND_ROWS, paintFloorLegend } from './floorLegend.js';

function card(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(255,240,210,0.05)';
  ctx.strokeStyle = 'rgba(201,162,76,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

export function paintSidePanel(ctx, L, state, time) {
  const p = L.panel;
  const g = ctx.createLinearGradient(p.x, 0, p.x + p.w, 0);
  g.addColorStop(0, '#1c140f');
  g.addColorStop(1, '#241a12');
  ctx.fillStyle = g;
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#c9a24c';
  ctx.fillRect(p.x, p.y, 2, p.h);

  const x = p.x + 16;
  const w = p.w - 30;
  let y = p.y + 10;
  const bellH = bellBoardHeight(w, state) + 16;
  card(ctx, x - 8, y, w + 16, bellH);
  paintBellBoard(ctx, x, y + 6, w, state, time);
  y += bellH + 8;

  const rosterH = 30 + state.guards.length * 27 + 6;
  card(ctx, x - 8, y, w + 16, rosterH);
  paintWatchRoster(ctx, x, y + 6, w, state);
  y += rosterH + 8;

  const left = p.y + p.h - y - 44;
  const rowH = Math.max(15, Math.min(19, Math.floor((left - 34) / LEGEND_ROWS)));
  const legendH = 30 + rowH * LEGEND_ROWS;
  if (left >= legendH) {
    card(ctx, x - 8, y, w + 16, legendH);
    paintFloorLegend(ctx, x, y + 6, w, rowH);
    y += legendH + 8;
  }

  const s = state.stats;
  ctx.fillStyle = '#d9c39a';
  ctx.font = `700 12px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const tallyY = p.y + p.h - 18;
  ctx.fillText(`NEAR MISSES ${s.nearMisses}`, x, tallyY);
  ctx.fillText(`ALARMS ${s.alarms}`, x + w * 0.42, tallyY);
  ctx.fillText(`CAUGHT ${s.caught}`, x + w * 0.72, tallyY);
}
