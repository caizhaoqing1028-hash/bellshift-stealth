// The lure scene for the second screenshot: the thief stands beside a hiding place, throws a marble
// so its clatter lands near a guard, and steps into the wardrobe (or clock, or curtain) while the guard
// walks over to look. Played with the real rules from a real heist; tools/find-lure.mjs picks where.

import { stepHeist } from '../heist/heistSession.js';
import { ROOM, blocksFeet } from '../world/furnitureCover.js';

const STEP = 1 / 60;
const HOLD = { mx: 0, my: 0, sneak: true, run: false, interact: false, throwAt: null };

/** Free tiles next to a hiding place, in house tiles. */
export function besideHidingPlace(room, spot) {
  const out = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = spot.x + dx;
    const y = spot.y + dy;
    if (x < 1 || y < 1 || x >= ROOM - 1 || y >= ROOM - 1) continue;
    if (blocksFeet(room.bp.kind[y * ROOM + x])) continue;
    out.push({ x: room.x + x + 0.5, y: room.y + y + 0.5 });
  }
  return out;
}

/**
 * From a running heist: put the thief beside hiding place `spot` of room `roomIndex`, throw a marble
 * at (tx, ty), step in, and let `after` seconds pass. Returns what happened.
 */
export function playLure(state, roomIndex, spotIndex, sideIndex, tx, ty, after) {
  const room = state.house.rooms[roomIndex];
  const spot = room.bp.hides[spotIndex];
  const side = besideHidingPlace(room, spot)[sideIndex];
  state.player.x = side.x;
  state.player.y = side.y;
  stepHeist(state, { ...HOLD, throwAt: { x: tx, y: ty } }, STEP);
  for (let i = 0; i < 20; i += 1) stepHeist(state, HOLD, STEP);
  stepHeist(state, { ...HOLD, interact: true }, STEP);
  const seen = { alarm: false, caught: false };
  for (let i = 0; i < Math.round(after / STEP); i += 1) {
    for (const e of stepHeist(state, HOLD, STEP)) {
      if (e.type === 'alarm') seen.alarm = true;
      if (e.type === 'caught') seen.caught = true;
    }
  }
  return seen;
}
