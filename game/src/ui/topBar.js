// The bar across the top: which heist this is and what to steal, the house alert from STILL to
// ALARM BELL, and the clock, silver, marbles and treasure.

import { FONT_SANS, FONT_SERIF } from '../render/housePainter.js';
import { ALERT_NAMES } from '../guards/suspicionAndAlarm.js';
import { formatTime } from '../heist/scoring.js';
import { TOP_BAR } from '../render/layout.js';

const ALERT_COLORS = ['#4fd1a5', '#ffd15a', '#ff9a2e', '#ff4438'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

export function paintTopBar(ctx, L, state, time) {
  const w = L.cw;
  const g = ctx.createLinearGradient(0, 0, 0, TOP_BAR);
  g.addColorStop(0, '#2a1d14');
  g.addColorStop(1, '#1a120c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, TOP_BAR);
  ctx.fillStyle = '#c9a24c';
  ctx.fillRect(0, TOP_BAR - 2, w, 2);

  const level = state.level;
  ctx.fillStyle = '#e0b85a';
  ctx.beginPath();
  ctx.arc(32, TOP_BAR / 2, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1a08';
  ctx.font = `800 15px ${FONT_SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${ROMAN[level.wing]}·${level.num}`, 32, TOP_BAR / 2 + 1);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff1d0';
  ctx.font = `700 22px ${FONT_SERIF}`;
  ctx.fillText(level.name, 62, 21);
  ctx.fillStyle = '#d9c39a';
  ctx.font = `600 13px ${FONT_SANS}`;
  const goal = state.player.hasTreasure ? `${level.treasure.name} taken · reach the EXIT gate unseen` : `Steal ${level.treasure.name} · leave by the EXIT gate unseen`;
  ctx.fillText(goal, 62, 43);

  const meterX = Math.round(w * 0.43);
  const segW = Math.round(Math.min(96, w * 0.065));
  ctx.fillStyle = '#d9c39a';
  ctx.font = `700 11px ${FONT_SANS}`;
  ctx.fillText('HOUSE ALERT', meterX, 15);
  for (let i = 0; i < 4; i += 1) {
    const x = meterX + i * (segW + 4);
    const on = state.alert >= i;
    const current = state.alert === i;
    ctx.fillStyle = on ? ALERT_COLORS[i] : 'rgba(255,255,255,0.08)';
    if (current && i >= 2) ctx.fillStyle = (Math.sin(time * 10) > 0) ? ALERT_COLORS[i] : '#7a2a14';
    ctx.beginPath();
    ctx.roundRect(x, 24, segW, 26, 5);
    ctx.fill();
    ctx.fillStyle = on ? '#1a0d05' : 'rgba(255,255,255,0.35)';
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
