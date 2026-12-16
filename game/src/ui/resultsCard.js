// The tally at the gate: what you got away with, how long it took against par, the alarms, near
// misses and captures, the silver, the bells that rang, the stars and the rating.

import { FONT_SANS, FONT_SERIF } from '../render/housePainter.js';
import { formatTime } from '../heist/scoring.js';

export function paintResultsCard(ctx, L, state, level, next) {
  const r = state.result;
  if (!r) return;
  const w = Math.min(560, L.map.w - 60);
  const h = 380;
  const x = L.map.x + (L.map.w - w) / 2;
  const y = L.map.y + (L.map.h - h) / 2;
  ctx.fillStyle = 'rgba(8,6,10,0.55)';
  ctx.fillRect(L.map.x, L.map.y, L.map.w, L.map.h);
  ctx.fillStyle = '#1e1610';
  ctx.strokeStyle = '#d8b35c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8ff0b8';
  ctx.font = `800 14px ${FONT_SANS}`;
  ctx.fillText('ESCAPED UNSEEN WITH', x + w / 2, y + 30);
  ctx.fillStyle = '#ffe3a0';
  ctx.font = `900 28px ${FONT_SERIF}`;
  ctx.fillText(level.treasure.name.toUpperCase(), x + w / 2, y + 62);
  ctx.font = `900 34px ${FONT_SANS}`;
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < r.stars ? '#ffd36a' : 'rgba(255,255,255,0.15)';
    ctx.fillText('★', x + w / 2 + (i - 1) * 42, y + 106);
  }
  ctx.fillStyle = '#7fffd4';
  ctx.font = `900 22px ${FONT_SERIF}`;
  ctx.fillText(`RATING: ${r.rating}`, x + w / 2, y + 146);
  const rows = [
    ['Time', `${formatTime(r.time)}  (par ${formatTime(r.par)})`, r.fast],
    ['Alarms raised', String(r.alarms), r.alarms === 0],
    ['Near misses', String(r.nearMisses), r.nearMisses === 0],
    ['Times caught', String(r.caught), r.caught === 0],
    ['Silver pocketed', `${r.silver} / ${r.silverTotal}`, r.allSilver],
    ['Bells rung', String(r.bells), true],
  ];
  ctx.font = `600 15px ${FONT_SANS}`;
  rows.forEach(([label, value, good], i) => {
    const ry = y + 182 + i * 25;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9c39a';
    ctx.fillText(label, x + 60, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = good ? '#bff5d6' : '#ffb08a';
    ctx.fillText(value, x + w - 60, ry);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff1d0';
  ctx.font = `700 13px ${FONT_SANS}`;
  ctx.fillText(`ENTER next heist (${next.name}) · R retry · C campaign map`, x + w / 2, y + h - 24);
  ctx.textAlign = 'left';
}
