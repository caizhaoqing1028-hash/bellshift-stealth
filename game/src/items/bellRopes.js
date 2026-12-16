// Bell-ropes hang in some rooms. Pull one and the next bell rings at once, so the room it names
// slides now instead of in nine seconds: a way to make the house move for you. The bell is loud.

import { roomAtPoint } from '../world/slidingHouse.js';
import { ringBellEarly } from '../world/bellSchedule.js';
import { makeNoise } from '../guards/hearing.js';

export const ROPE_REACH = 1.2;
export const ROPE_NOISE = 4.2;

export function bellRopeNear(state, x, y) {
  const room = roomAtPoint(state.house, x, y);
  if (!room) return null;
  for (const rope of room.bp.ropes) {
    if (Math.hypot(room.x + rope.x - x, room.y + rope.y - y) <= ROPE_REACH) return { room, rope };
  }
  return null;
}

export function pullBellRope(state, found) {
  if (!ringBellEarly(state.bell)) return false;
  const x = found.room.x + found.rope.x;
  const y = found.room.y + found.rope.y;
  makeNoise(state, { x, y, r: ROPE_NOISE, kind: 'rope', riding: state.player.riding });
  state.events.push({ type: 'rope', x, y });
  return true;
}
