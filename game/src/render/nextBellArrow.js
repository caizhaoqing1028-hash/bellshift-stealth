// What the next bell will do, drawn on the house: an arrow from the room it names into the shaft with
// the seconds left; in the last seconds the room's outline pulses and the slot it will fill is marked.

import { ROOM } from '../world/furnitureCover.js';
import { planSlide, slotOrigin } from '../world/slidingHouse.js';
import { WARN_SECONDS, nextBellLetter } from '../world/bellSchedule.js';
import { FONT_SANS, pill } from './textStyle.js';

export function paintNextSlide(ctx, L, state, time) {
  const { house, bell } = state;
  if (house.moving) return;
  const plan = planSlide(house, nextBellLetter(bell));
  if (!plan) return;
  const s = L.s;
  const room = house.rooms[plan.room];
  const from = slotOrigin(plan.from.c, plan.from.r);
  const to = slotOrigin(plan.to.c, plan.to.r);
  const warn = bell.timer <= WARN_SECONDS;
  const ax = L.ox + (from.x + ROOM / 2) * s;
  const ay = L.oy + (from.y + ROOM / 2) * s;
  const bx = L.ox + (to.x + ROOM / 2) * s;
  const by = L.oy + (to.y + ROOM / 2) * s;
  const pulse = 0.5 + 0.5 * Math.sin(time * 9);
  if (warn) {
    ctx.strokeStyle = `rgba(255,205,90,${0.55 + pulse * 0.45})`;
    ctx.lineWidth = Math.max(3, s * 0.22);
    ctx.strokeRect(L.ox + room.x * s + 2, L.oy + room.y * s + 2, ROOM * s - 4, ROOM * s - 4);
    ctx.setLineDash([s * 0.5, s * 0.35]);
    ctx.strokeStyle = 'rgba(255,205,90,0.7)';
    ctx.lineWidth = Math.max(2, s * 0.1);
    ctx.strokeRect(L.ox + to.x * s + s * 0.2, L.oy + to.y * s + s * 0.2, ROOM * s - s * 0.4, ROOM * s - s * 0.4);
    ctx.setLineDash([]);
  }
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const start = { x: ax + ux * s * 2.2, y: ay + uy * s * 2.2 };
  const end = { x: bx - ux * s * 2.6, y: by - uy * s * 2.6 };
  ctx.strokeStyle = warn ? `rgba(255,214,100,${0.75 + pulse * 0.25})` : 'rgba(255,214,100,0.55)';
  ctx.lineWidth = Math.max(4, s * (warn ? 0.55 : 0.34));
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  const head = s * (warn ? 1.1 : 0.8);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath();
  ctx.moveTo(end.x + ux * head, end.y + uy * head);
  ctx.lineTo(end.x - uy * head * 0.75, end.y + ux * head * 0.75);
  ctx.lineTo(end.x + uy * head * 0.75, end.y - ux * head * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.lineCap = 'butt';
  const label = warn ? `BELL IN ${Math.max(0, bell.timer).toFixed(1)}s` : `NEXT BELL ${Math.ceil(bell.timer)}s`;
  pill(ctx, label, (start.x + end.x) / 2, (start.y + end.y) / 2 - s * 0.9, `800 ${Math.max(11, Math.round(s * (warn ? 0.72 : 0.58)))}px ${FONT_SANS}`, '#2a1a05', warn ? '#ffd36a' : 'rgba(255,214,120,0.85)', 7, 3);
}
