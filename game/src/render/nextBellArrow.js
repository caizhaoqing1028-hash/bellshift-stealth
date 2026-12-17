// What the next bell will do, drawn on the house: an arrow from the room it names into the shaft with
// the seconds left; in the last seconds the room's outline pulses and the slot it will fill is marked.

import { ROOM } from '../world/furnitureCover.js';
import { planSlide, slotOrigin } from '../world/slidingHouse.js';
import { WARN_SECONDS, nextBellLetter } from '../world/bellSchedule.js';
import { FONT_SANS, pill } from './textStyle.js';
import { claimLabel } from './labelBoard.js';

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
  pill(ctx, label, (start.x + end.x) / 2, (start.y + end.y) / 2 - s * 0.9, `800 ${Math.min(warn ? 19 : 16, Math.max(11, Math.round(s * (warn ? 0.72 : 0.58))))}px ${FONT_SANS}`, '#2a1a05', warn ? '#ffd36a' : 'rgba(255,214,120,0.85)', 7, 3, { claim: true });
}

/**
 * A slide under way, drawn so it reads in a still frame: the slot the room left is outlined like a
 * ghost with streaks behind the room, chevrons run ahead of it into the shaft it is filling, and a
 * label says who is riding.
 */
export function paintSlideUnderway(ctx, L, state, time) {
  const { house } = state;
  const moving = house.moving;
  if (!moving) return;
  const s = L.s;
  const size = ROOM * s;
  const room = house.rooms[moving.room];
  const from = slotOrigin(moving.from.c, moving.from.r);
  const to = slotOrigin(moving.to.c, moving.to.r);
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  const rx = L.ox + room.x * s;
  const ry = L.oy + room.y * s;
  const fx = L.ox + from.x * s;
  const fy = L.oy + from.y * s;
  const tx = L.ox + to.x * s;
  const ty = L.oy + to.y * s;
  ctx.save();
  ctx.beginPath();
  ctx.rect(L.map.x, L.map.y, L.map.w, L.map.h);
  ctx.rect(rx, ry, size, size);
  ctx.clip('evenodd');
  // The ghost of the slot it left.
  ctx.setLineDash([s * 0.6, s * 0.4]);
  ctx.strokeStyle = 'rgba(255,214,120,0.9)';
  ctx.lineWidth = Math.max(2, s * 0.16);
  ctx.strokeRect(fx + s * 0.2, fy + s * 0.2, size - s * 0.4, size - s * 0.4);
  ctx.setLineDash([]);
  // Streaks in the gap behind the room.
  const gapX = dx > 0 ? fx : dx < 0 ? rx + size : fx;
  const gapY = dy > 0 ? fy : dy < 0 ? ry + size : fy;
  const gapW = dx !== 0 ? Math.abs(rx - fx) : size;
  const gapH = dy !== 0 ? Math.abs(ry - fy) : size;
  for (let i = 1; i <= 4; i += 1) {
    const k = i / 5;
    const g = dy !== 0
      ? ctx.createLinearGradient(0, dy > 0 ? gapY : gapY + gapH, 0, dy > 0 ? gapY + gapH : gapY)
      : ctx.createLinearGradient(dx > 0 ? gapX : gapX + gapW, 0, dx > 0 ? gapX + gapW : gapX, 0);
    g.addColorStop(0, 'rgba(255,214,120,0)');
    g.addColorStop(1, 'rgba(255,214,120,0.8)');
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(2, s * 0.14);
    ctx.beginPath();
    if (dy !== 0) {
      ctx.moveTo(gapX + gapW * k, gapY);
      ctx.lineTo(gapX + gapW * k, gapY + gapH);
    } else {
      ctx.moveTo(gapX, gapY + gapH * k);
      ctx.lineTo(gapX + gapW, gapY + gapH * k);
    }
    ctx.stroke();
  }
  // Chevrons ahead, in the part of the shaft the room has yet to fill.
  const aheadX = dx > 0 ? rx + size : dx < 0 ? tx : tx;
  const aheadY = dy > 0 ? ry + size : dy < 0 ? ty : ty;
  const aheadW = dx !== 0 ? Math.abs(tx - rx) : size;
  const aheadH = dy !== 0 ? Math.abs(ty - ry) : size;
  const along = dx !== 0 ? aheadW : aheadH;
  const count = Math.max(0, Math.min(3, Math.floor(along / (s * 1.6))));
  const cx = aheadX + aheadW / 2;
  const cy = aheadY + aheadH / 2;
  const arm = s * 1.8;
  ctx.strokeStyle = 'rgba(255,214,100,0.55)';
  ctx.lineWidth = Math.max(3, s * 0.24);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < count; i += 1) {
    const off = (i - (count - 1) / 2) * s * 1.3;
    const px = cx + dx * off;
    const py = cy + dy * off;
    ctx.beginPath();
    ctx.moveTo(px - dx * s * 0.6 - dy * arm, py - dy * s * 0.6 - dx * arm);
    ctx.lineTo(px + dx * s * 0.6, py + dy * s * 0.6);
    ctx.lineTo(px - dx * s * 0.6 + dy * arm, py - dy * s * 0.6 + dx * arm);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  // Name the pit the room is sliding into, at its far end.
  if (along >= s * 2.6) {
    const nx = aheadX + aheadW / 2 + dx * (along / 2 - s * 0.9);
    const ny = aheadY + aheadH / 2 + dy * (along / 2 - s * 0.9);
    ctx.font = `700 ${Math.min(15, Math.max(10, Math.round(s * 0.5)))}px ${FONT_SANS}`;
    ctx.fillStyle = 'rgba(240,205,130,0.9)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lx = dx !== 0 ? nx : aheadX + aheadW / 2;
    const ly = dy !== 0 ? ny : aheadY + aheadH / 2 + s * 1.6;
    ctx.fillText('THE SHAFT', lx, ly);
    const tw = ctx.measureText('THE SHAFT').width;
    claimLabel({ x: lx - tw / 2, y: ly - s * 0.35, w: tw, h: s * 0.7 });
  }
  ctx.restore();
  // Who is riding, on the gap behind (if there is room for it).
  if ((dy !== 0 ? gapH : gapW) >= s * 2.2) {
    const aboard = state.guards.filter((g) => g.riding).length;
    const riders = state.player.riding ? 'WITH YOU INSIDE' : aboard === 1 ? '1 GUARD ABOARD' : `${aboard || 'NO'} GUARDS ABOARD`;
    let size = Math.min(17, Math.max(11, Math.round(s * 0.62)));
    ctx.font = `900 ${size}px ${FONT_SANS}`;
    const widest = Math.max(ctx.measureText(riders).width, ctx.measureText(`SLIDING ${moving.arrow}`).width) + 16;
    if (widest > gapW - 6) size = Math.max(9, Math.floor((size * (gapW - 6)) / widest));
    const font = `900 ${size}px ${FONT_SANS}`;
    const mx = gapX + gapW / 2;
    const my = gapY + gapH / 2;
    pill(ctx, `SLIDING ${moving.arrow}`, mx, my - size * 0.75, font, '#2a1a05', 'rgba(255,214,110,0.95)', 8, 3, { claim: true });
    pill(ctx, riders, mx, my + size * 0.85, font, state.player.riding ? '#04222c' : '#2a1a05', state.player.riding ? 'rgba(120,235,255,0.95)' : 'rgba(255,214,110,0.95)', 8, 3, { claim: true });
  }
}
