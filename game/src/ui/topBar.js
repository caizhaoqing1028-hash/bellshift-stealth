// The bar across the top: which heist this is and what to steal, the house alert from STILL to
// ALARM BELL, and the clock, silver, marbles and treasure.

import { FONT_SANS, FONT_SERIF } from '../render/housePainter.js';
import { ALERT_NAMES } from '../guards/suspicionAndAlarm.js';
import { formatTime } from '../heist/scoring.js';
import { TOP_BAR } from '../render/layout.js';
import { LEVELS } from '../levels/campaign.js';

const ALERT_COLORS = ['#4fd1a5', '#ffd15a', '#ff9a2e', '#ff4438'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

export function paintTopBar(ctx, L, state, time) {
  const w = L.cw;
  const g = ctx.createLinearGradient(0, 0, 0, TOP_BAR);
  g.addColorStop(0, '#1d2538');
  g.addColorStop(1, '#131a29');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, TOP_BAR);
  ctx.fillStyle = '#c9a24c';
  ctx.fillRect(0, TOP_BAR - 2, w, 2);

  const level = state.level;
  // The game's name, then the heist.
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `900 27px ${FONT_SERIF}`;
  const brand = ctx.createLinearGradient(0, 10, 0, 44);
  brand.addColorStop(0, '#ffe7a6');
  brand.addColorStop(1, '#c9912c');
  ctx.fillStyle = brand;
  ctx.fillText('BELLSHIFT', 16, 25);
  const brandW = ctx.measureText('BELLSHIFT').width;
  ctx.fillStyle = '#b89e72';
  ctx.font = `700 10px ${FONT_SANS}`;
  ctx.fillText('A HEIST IN A SLIDING HOUSE', 17, 48);
  const lx = 30 + brandW;
  ctx.fillStyle = 'rgba(201,162,76,0.6)';
  ctx.fillRect(lx - 8, 10, 2, TOP_BAR - 20);
  ctx.fillStyle = '#e0b85a';
  ctx.font = `800 15px ${FONT_SERIF}`;
  const badge = `HEIST ${LEVELS.indexOf(level) + 1} OF ${LEVELS.length}`;
  ctx.fillText(badge, lx + 6, 21);
  const badgeW = ctx.measureText(badge).width;
  ctx.fillStyle = '#fff1d0';
  ctx.font = `700 20px ${FONT_SERIF}`;
  ctx.fillText(level.name, lx + 14 + badgeW, 21);
  ctx.fillStyle = '#d9c39a';
  ctx.font = `600 13px ${FONT_SANS}`;
  const goal = state.player.hasTreasure ? `${level.treasure.name} taken · reach the EXIT gate unseen` : `Steal ${level.treasure.name} · leave by the EXIT gate unseen`;
  ctx.fillText(goal, lx + 6, 44);

  const meterX = Math.round(w * 0.47);
  const segW = Math.round(Math.min(92, w * 0.062));
  ctx.fillStyle = '#d9c39a';
  ctx.font = `700 11px ${FONT_SANS}`;
  ctx.fillText('HOUSE ALERT', meterX, 15);
  for (let i = 0; i < 4; i += 1) {
    const x = meterX + i * (segW + 4);
    // Only the house's mood right now is lit; the steps already passed stay faintly coloured.
    const current = state.alert === i;
    const passed = state.alert > i;
    ctx.fillStyle = current ? ALERT_COLORS[i] : 'rgba(255,255,255,0.08)';
    if (current && i >= 2) ctx.fillStyle = (Math.sin(time * 10) > 0) ? ALERT_COLORS[i] : '#7a2a14';
    ctx.beginPath();
    ctx.roundRect(x, 24, segW, 26, 5);
    ctx.fill();
    if (passed) {
      ctx.strokeStyle = ALERT_COLORS[i];
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = current ? '#1a0d05' : passed ? ALERT_COLORS[i] : 'rgba(255,255,255,0.35)';
    ctx.font = `800 ${current ? 11 : 10}px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(ALERT_NAMES[i], x + segW / 2, 38);
    ctx.textAlign = 'left';
  }

  const items = [
    ['TIME', formatTime(state.time)],
    ['SILVER', `${state.stats.silver}/${state.stats.silverTotal}`],
    ['MARBLES', `×${state.player.marbles}`],
    ['TREASURE', state.player.hasTreasure ? 'TAKEN' : '—'],
  ];
  let x = w - 18;
  ctx.textAlign = 'right';
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const [label, value] = items[i];
    ctx.font = `800 19px ${FONT_SANS}`;
    const vw = ctx.measureText(value).width;
    ctx.fillStyle = label === 'TREASURE' && state.player.hasTreasure ? '#ffd76a' : '#fff1d0';
    ctx.fillText(value, x, 40);
    ctx.font = `700 10px ${FONT_SANS}`;
    ctx.fillStyle = '#b89e72';
    ctx.fillText(label, x, 16);
    x -= Math.max(vw, ctx.measureText(label).width) + 24;
  }
  ctx.textAlign = 'left';
}
