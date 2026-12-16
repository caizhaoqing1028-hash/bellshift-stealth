// The tally at the gate, beside the route you took: what you got away with, the stars and rating,
// time against par, alarms, near misses, captures, silver, and how many bells rang and carried you.

import { FONT_SANS, FONT_SERIF } from '../render/housePainter.js';
import { formatTime } from '../heist/scoring.js';

export function paintResultsCard(ctx, L, state, level, next) {
  const r = state.result;
  if (!r) return;
  const w = Math.min(400, L.map.w * 0.42);
  const h = 470;
  const x = L.map.x + L.map.w - w - 16;
  const y = L.map.y + (L.map.h - h) / 2 + 10;
  ctx.fillStyle = 'rgba(8,6,10,0.35)';
  ctx.fillRect(L.map.x, L.map.y, L.map.w, L.map.h);
  ctx.fillStyle = 'rgba(30,22,16,0.97)';
  ctx.strokeStyle = '#d8b35c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  const cx = x + w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8ff0b8';
  ctx.font = `900 22px ${FONT_SANS}`;
  ctx.fillText('ESCAPED UNSEEN', cx, y + 34);
  ctx.fillStyle = '#ffe3a0';
  ctx.font = `800 19px ${FONT_SERIF}`;
  ctx.fillText(`with ${level.treasure.name}`, cx, y + 64);
  ctx.font = `900 46px ${FONT_SANS}`;
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < r.stars ? '#ffd36a' : 'rgba(255,255,255,0.15)';
    ctx.fillText('★', cx + (i - 1) * 54, y + 114);
  }
  ctx.fillStyle = '#7fffd4';
  ctx.font = `900 30px ${FONT_SERIF}`;
  ctx.fillText(r.rating, cx, y + 162);
  const rows = [
    ['Time', `${formatTime(r.time)} (par ${formatTime(r.par)})`, r.fast],
    ['Alarms raised', String(r.alarms), r.alarms === 0],
    ['Near misses', String(r.nearMisses), r.nearMisses === 0],
    ['Times caught', String(r.caught), r.caught === 0],
    ['Silver pocketed', `${r.silver} / ${r.silverTotal}`, r.allSilver],
    ['Bells rung', String(r.bells), true],
    ['Rides on a sliding room', String(r.rides ?? 0), true],
  ];
  ctx.font = `600 15px ${FONT_SANS}`;
  rows.forEach(([label, value, good], i) => {
    const ry = y + 202 + i * 26;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9c39a';
    ctx.fillText(label, x + 28, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = good ? '#bff5d6' : '#ffb08a';
    ctx.fillText(value, x + w - 28, ry);
  });
  ctx.textAlign = 'left';
  ctx.font = `700 12px ${FONT_SANS}`;
  const ly = y + h - 64;
  ctx.strokeStyle = 'rgba(127,255,212,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 28, ly);
  ctx.lineTo(x + 58, ly);
  ctx.stroke();
  ctx.fillStyle = '#efe2c6';
  ctx.fillText('your route on foot', x + 66, ly);
  ctx.strokeStyle = 'rgba(255,205,90,0.95)';
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(x + 200, ly);
  ctx.lineTo(x + 230, ly);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillText('carried by the bell', x + 238, ly);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff1d0';
  ctx.font = `700 12px ${FONT_SANS}`;
  ctx.fillText(`ENTER next: ${next.name} · R retry · C campaign`, cx, y + h - 26);
  ctx.textAlign = 'left';
}
