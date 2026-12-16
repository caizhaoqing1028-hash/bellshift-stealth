// Lamps and the dark. Each lamp lights a pool of its own room, cut by tall furniture; footmen carry
// lanterns. A thief in the light is seen across the room; in the dark a guard has to be close.
// Lamps can be snuffed, which darkens their pool for the rest of the heist.

import { ROOM, T_DOOR, T_VOID, T_SHUT } from './furnitureCover.js';
import { castSightRay, clearSightLine, sightFan } from './lineOfSight.js';
import { roomAtPoint } from './slidingHouse.js';

export const LANTERN_RADIUS = 2.4;
export const DARK_SIGHT = 2.6;

/** A room's own block as a sight map, doors closed: lamplight stays in its room. */
export function roomSightMap(room) {
  return (tx, ty) => {
    if (tx < 0 || ty < 0 || tx >= ROOM || ty >= ROOM) return T_VOID;
    const k = room.bp.kind[ty * ROOM + tx];
    return k === T_DOOR ? T_SHUT : k;
  };
}

/** Bake every lamp's pool of light (room-local polygons), again whenever a lamp is snuffed. */
export function bakeLampPools(room) {
  const kindAt = roomSightMap(room);
  for (const lamp of room.lamps) {
    lamp.pool = lamp.lit ? sightFan(kindAt, lamp.x, lamp.y, 0, Math.PI * 2, lamp.r, 96) : null;
  }
  room.lightVersion = (room.lightVersion ?? 0) + 1;
}

/** How brightly lit a point in the house is, 0 (dark) to 1 (under a lamp). */
export function lightLevelAt(state, x, y) {
  let best = 0;
  const room = roomAtPoint(state.house, x, y);
  if (room) {
    const kindAt = roomSightMap(room);
    const lx = x - room.x;
    const ly = y - room.y;
    for (const lamp of room.lamps) {
      if (!lamp.lit) continue;
      const d = Math.hypot(lx - lamp.x, ly - lamp.y);
      if (d >= lamp.r) continue;
      if (!clearSightLine(kindAt, lamp.x, lamp.y, lx, ly)) continue;
      best = Math.max(best, 1 - Math.pow(d / lamp.r, 1.6));
    }
  }
  for (const guard of state.guards) {
    if (!guard.lantern || guard.riding !== state.player.riding) continue;
    const d = Math.hypot(x - guard.x, y - guard.y);
    if (d >= LANTERN_RADIUS) continue;
    best = Math.max(best, 0.85 * (1 - d / LANTERN_RADIUS));
  }
  return best;
}

/** Is the point lit enough that a guard's full gaze finds it? */
export function isLit(level) {
  return level > 0.18;
}

/** A lamp the thief can reach to snuff, or null. */
export function lampWithinReach(state, x, y, reach) {
  const room = roomAtPoint(state.house, x, y);
  if (!room) return null;
  for (const lamp of room.lamps) {
    if (!lamp.lit) continue;
    if (Math.hypot(x - room.x - lamp.x, y - room.y - lamp.y) <= reach) return { room, lamp };
  }
  return null;
}

export function snuffLamp(room, lamp) {
  lamp.lit = false;
  bakeLampPools(room);
}

export { castSightRay };
