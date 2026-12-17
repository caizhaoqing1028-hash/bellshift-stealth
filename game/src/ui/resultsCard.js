// The tally at the gate, beside the route you took: which heist of the campaign, what you got away
// with, the stars and rating, time against par, alarms, near misses, captures, silver, how many bells
// rang and carried you, and the whole campaign as a strip coloured by the stars won so far.

import { FONT_SANS, FONT_SERIF } from '../render/housePainter.js';
import { formatTime } from '../heist/scoring.js';
import { LEVELS, WINGS } from '../levels/campaign.js';
import { progressOf } from '../core/progressSave.js';

/** The whole campaign as a strip of cards, one row a floor, coloured by the stars won there. */
function paintCampaignStrip(ctx, x, y, w, level) {
  const cols = 8;
  const gap = 4;
  const cell = Math.floor((w - gap * (cols - 1)) / cols);
  const ch = 12;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8c46a';
  ctx.font = `800 13px ${FONT_SANS}`;
  const done = LEVELS.filter((l) => progressOf(l.id)).length;
  ctx.fillText(`BELLWETHER HALL · ${LEVELS.length} HEISTS · ${WINGS.length} FLOORS · ${done} DONE`, x, y);
  LEVELS.forEach((l, i) => {
    const cx = x + (i % cols) * (cell + gap);
    const cy = y + 12 + Math.floor(i / cols) * (ch + gap);
    const best = progressOf(l.id);
    ctx.fillStyle = !best ? 'rgba(255,255,255,0.1)' : best.stars >= 3 ? '#ffd36a' : best.stars === 2 ? '#e0a050' : '#a8875a';
    ctx.fillRect(cx, cy, cell, ch);
    if (l === level) {
      ctx.strokeStyle = '#7fffd4';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 1, cy - 1, cell + 2, ch + 2);
    }
  });
  return 12 + WINGS.length * (ch + gap);
}

export function paintResultsCard(ctx, L, state, level, next) {
  const r = state.result;
  if (!r) return;
  const w = Math.min(420, L.map.w * 0.44);
  const h = 590;
  const x = L.map.x + L.map.w - w - 16;
  const y = L.map.y + (L.map.h - h) / 2 + 10;
  ctx.fillStyle = 'rgba(8,6,10,0.35)';
  ctx.fillRect(L.map.x, L.map.y, L.map.w, L.map.h);
  ctx.fillStyle = 'rgba(20,26,42,0.97)';
  ctx.strokeStyle = '#d8b35c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  const cx = x + w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const unseen = r.alarms === 0 && r.caught === 0;
  ctx.fillStyle = '#d9c39a';
  ctx.font = `800 13px ${FONT_SANS}`;
  ctx.fillText(`HEIST ${LEVELS.indexOf(level) + 1} OF ${LEVELS.length} · ${level.name.toUpperCase()}`, cx, y + 24);
  ctx.fillStyle = unseen ? '#8ff0b8' : '#ffd36a';
  ctx.font = `900 ${Math.min(40, Math.floor(w / 9.5))}px ${FONT_SANS}`;
  ctx.fillText(unseen ? 'ESCAPED UNSEEN' : 'ESCAPED', cx, y + 60);
  ctx.fillStyle = '#ffe3a0';
  ctx.font = `800 18px ${FONT_SERIF}`;
  ctx.fillText(`with ${level.treasure.name}`, cx, y + 94);
  ctx.font = `900 46px ${FONT_SANS}`;
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < r.stars ? '#ffd36a' : 'rgba(255,255,255,0.15)';
    ctx.fillText('★', cx + (i - 1) * 54, y + 140);
  }
  ctx.fillStyle = '#7fffd4';
  ctx.font = `900 30px ${FONT_SERIF}`;
  ctx.fillText(r.rating, cx, y + 186);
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
    const ry = y + 224 + i * 25;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9c39a';
    ctx.fillText(label, x + 28, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = good ? '#bff5d6' : '#ffb08a';
    ctx.fillText(value, x + w - 28, ry);
  });
  paintCampaignStrip(ctx, x + 28, y + 412, w - 56, level);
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
