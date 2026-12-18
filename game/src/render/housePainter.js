// The house on screen: garden and outer wall, the shaft (twice while a room is between slots), every
// room block where it stands with its light, its barred doors and its name plate, and the sliding
// room drawn last, lifted on its shadow with a gold edge.

import { ROOM } from '../world/furnitureCover.js';
import { coverOverlay, roomPicture } from './roomPainter.js';
import { roomLight } from './lightPainter.js';
import { paintGarden, paintGateLabels, paintGates, paintOuterWall } from './gardenAndGates.js';
import { paintShaft } from './clockworkShaft.js';
import { paintBarredDoors } from './barredDoors.js';
import { FONT_SANS, FONT_SERIF, pill } from './textStyle.js';

export { FONT_SANS, FONT_SERIF, pill, paintGateLabels };

function paintRoomBlock(ctx, L, state, room, lifted) {
  const s = L.s;
  const px = L.ox + room.x * s;
  const py = L.oy + room.y * s;
  const size = ROOM * s;
  if (lifted) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(px + s * 0.55, py + s * 0.7, size, size);
  }
  ctx.drawImage(roomPicture(room, s), px, py);
  const light = roomLight(room, s);
  ctx.drawImage(light.shade, px, py);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(light.glow, px, py);
  ctx.restore();
  ctx.drawImage(coverOverlay(room, s), px, py);
  paintBarredDoors(ctx, L, state, room, px, py);
  if (lifted) {
    ctx.strokeStyle = 'rgba(255,214,120,0.95)';
    ctx.lineWidth = Math.max(2, s * 0.16);
    ctx.strokeRect(px + 1, py + 1, size - 2, size - 2);
  }
}

export function paintRoomNames(ctx, L, state) {
  const s = L.s;
  for (const room of state.house.rooms) {
    const px = L.ox + room.x * s;
    const py = L.oy + room.y * s;
    pill(ctx, room.bp.name.toUpperCase(), px + s * 1.1, py + s * 1.5, `800 ${Math.min(18, Math.max(11, Math.round(s * 0.66)))}px ${FONT_SERIF}`, '#fff2d6', 'rgba(24,16,12,0.82)', 6, 3, { align: 'left', along: s * 6 });
  }
}

/** Garden, wall, shaft and every room block (the sliding one on top). */
export function paintHouse(ctx, L, state, time) {
  const house = state.house;
  paintGarden(ctx, L, house);
  paintOuterWall(ctx, L, house);
  paintGates(ctx, L, state);
  if (house.moving) {
    // Mid-slide, the slide's own labels and chevrons say what the shaft is doing; the clockwork
    // turns only in the shaft the room is sliding into, the slot it leaves is a plain dark pit.
    paintShaft(ctx, L, house.moving.from.c, house.moving.from.r, time, false, false);
    paintShaft(ctx, L, house.moving.to.c, house.moving.to.r, time, false);
  } else {
    paintShaft(ctx, L, house.hole.c, house.hole.r, time);
  }
  for (const room of house.rooms) {
    if (house.moving && house.moving.room === room.index) continue;
    paintRoomBlock(ctx, L, state, room, false);
  }
  if (house.moving) paintRoomBlock(ctx, L, state, house.rooms[house.moving.room], true);
}
