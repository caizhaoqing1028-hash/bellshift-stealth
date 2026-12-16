// The bell board: the heart of the side panel. It counts down to the next bell, names the room that
// will slide and which way, shows the house as a little puzzle with the shaft and the move marked,
// and lists the bells after it, so the whole cycle can be learned and planned around.

import { FONT_SANS, FONT_SERIF } from '../render/housePainter.js';
import { HOLE_STEP, SLIDE_ARROW, planSlide } from '../world/slidingHouse.js';
import { WARN_SECONDS, upcomingBells } from '../world/bellSchedule.js';

/** Simulate the next bells on a copy of the slot map, to name which room each one moves. */
function forecast(house, letters) {
  const slots = [...house.slots];
  let hole = { ...house.hole };
  if (house.moving) {
    slots[house.moving.to.r * house.cols + house.moving.to.c] = house.moving.room;
    hole = { ...house.moving.from };
  }
  const out = [];
  for (const letter of letters) {
    const [dc, dr] = HOLE_STEP[letter];
    const from = { c: hole.c + dc, r: hole.r + dr };
    const index = slots[from.r * house.cols + from.c];
    out.push({ letter, room: index, arrow: SLIDE_ARROW[letter] });
    slots[hole.r * house.cols + hole.c] = index;
    slots[from.r * house.cols + from.c] = -1;
    hole = from;
  }
  return out;
}

/** The board's height for a panel this wide, so its card can be drawn first. */
export function bellBoardHeight(w, state) {
  const { house, bell } = state;
  const cell = Math.min(30, Math.floor((w * 0.46) / house.cols));
  return 40 + 20 + 58 + Math.max(house.rows * (cell + 3), 72) + (bell.hurry > 0 ? 22 : 8);
}

export function paintBellBoard(ctx, x, y, w, state, time) {
  const { house, bell } = state;
  const sliding = !!house.moving;
  const warn = !sliding && bell.timer <= WARN_SECONDS;
  ctx.fillStyle = '#e8c46a';
  ctx.font = `800 15px ${FONT_SERIF}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE BELL BOARD', x, y + 10);
  ctx.fillStyle = '#b8a07a';
  ctx.font = `600 11px ${FONT_SANS}`;
  const every = `every ${bell.period}s one room slides`;
  ctx.fillText(ctx.measureText(every).width + 150 <= w ? every : `every ${bell.period}s`, x + 150, y + 10);

  const bigY = y + 40;
  ctx.font = `900 26px ${FONT_SANS}`;
  ctx.fillStyle = sliding ? '#ffd36a' : warn ? (Math.sin(time * 9) > 0 ? '#ffd36a' : '#ff8a2a') : '#fff1d0';
  ctx.fillText(sliding ? 'SLIDING NOW' : `NEXT BELL ${Math.max(0, bell.timer).toFixed(1)}s`, x, bigY);
  const barY = bigY + 20;
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(x, barY, w, 6);
  ctx.fillStyle = warn || sliding ? '#ffb23a' : '#c9a24c';
  const k = sliding ? 1 : 1 - Math.max(0, bell.timer) / bell.period;
  ctx.fillRect(x, barY, w * Math.min(1, k), 6);

  // While a room slides, the bell on the board is the one ringing now; the forecast starts after it.
  const letters = upcomingBells(bell, sliding ? 5 : 4).slice(sliding ? 1 : 0);
  const plan = forecast(house, letters);
  const next = sliding ? { room: house.moving.room, arrow: house.moving.arrow } : plan[0];
  const nextRoom = next && next.room >= 0 ? house.rooms[next.room].bp.name : '—';
  ctx.font = `800 16px ${FONT_SANS}`;
  ctx.fillStyle = '#ffe3a0';
  ctx.fillText(`${nextRoom.toUpperCase()} ${next ? next.arrow : ''}`, x, barY + 24);
  ctx.font = `600 12px ${FONT_SANS}`;
  ctx.fillStyle = '#cdb994';
  const line = sliding ? 'is sliding into the shaft, with everyone inside' : 'slides into the shaft, with everyone inside';
  ctx.fillText(ctx.measureText(line).width <= w ? line : sliding ? 'is sliding, everyone inside rides' : 'slides, everyone inside rides', x, barY + 42);

  // The house in miniature.
  const cell = Math.min(30, Math.floor((w * 0.46) / house.cols));
  const mx = x;
  const my = barY + 58;
  const nowPlan = sliding ? null : planSlide(house, letters[0]);
  for (let r = 0; r < house.rows; r += 1) {
    for (let c = 0; c < house.cols; c += 1) {
      const index = house.slots[r * house.cols + c];
      const cx = mx + c * (cell + 3);
      const cy = my + r * (cell + 3);
      if (index < 0) {
        ctx.fillStyle = '#0d0b12';
        ctx.fillRect(cx, cy, cell, cell);
        ctx.strokeStyle = 'rgba(214,170,80,0.6)';
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(cx + 0.5, cy + 0.5, cell - 1, cell - 1);
        ctx.setLineDash([]);
        continue;
      }
      const room = house.rooms[index];
      const moving = nowPlan && nowPlan.room === index;
      ctx.fillStyle = room.bp.accent;
      ctx.globalAlpha = moving ? 1 : 0.55;
      ctx.fillRect(cx, cy, cell, cell);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#1a1008';
      ctx.font = `800 ${Math.round(cell * 0.42)}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(room.bp.name[0], cx + cell / 2, cy + cell / 2 + 1);
      ctx.textAlign = 'left';
      if (moving) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx + 1, cy + 1, cell - 2, cell - 2);
      }
    }
  }
  if (house.moving) {
    const m = house.moving;
    const room = house.rooms[m.room];
    const t = m.t;
    const cx = mx + (m.from.c + (m.to.c - m.from.c) * t) * (cell + 3);
    const cy = my + (m.from.r + (m.to.r - m.from.r) * t) * (cell + 3);
    ctx.fillStyle = room.bp.accent;
    ctx.fillRect(cx, cy, cell, cell);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx + 1, cy + 1, cell - 2, cell - 2);
  }

  // The bells after the next.
  const listX = x + house.cols * (cell + 3) + 12;
  ctx.font = `700 11px ${FONT_SANS}`;
  ctx.fillStyle = '#b8a07a';
  ctx.fillText('THEN', listX, my + 6);
  plan.slice(sliding ? 0 : 1, sliding ? 3 : 4).forEach((p, i) => {
    const name = p.room >= 0 ? house.rooms[p.room].bp.name : '—';
    ctx.font = `700 12px ${FONT_SANS}`;
    ctx.fillStyle = '#fff1d0';
    ctx.fillText(`${i + 2}. ${name} ${p.arrow}`, listX, my + 24 + i * 17);
  });
  if (bell.hurry > 0) {
    ctx.fillStyle = '#ff6a4a';
    ctx.font = `800 12px ${FONT_SANS}`;
    ctx.fillText(`HURRIED BY THE ALARM ${bell.hurry.toFixed(0)}s`, x, my + house.rows * (cell + 3) + 12);
  }
  return my + Math.max(house.rows * (cell + 3), 72) + (bell.hurry > 0 ? 22 : 8) - y;
}
