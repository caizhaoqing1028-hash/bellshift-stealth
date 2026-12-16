// Hiding places: wardrobes, long-case clocks and curtains. Step in and no gaze finds you, unless a
// guard watched you climb in and is hunting you, in which case he opens the door. A hiding place
// rides its room, so a wardrobe can carry you out of a guard's reach when the bell tolls.

import { ROOM } from '../world/furnitureCover.js';
import { roomAtPoint } from '../world/slidingHouse.js';

export const HIDE_REACH = 1.3;

/** The nearest hiding place within reach of a point, in its room. */
export function hidingPlaceNear(state, x, y) {
  const room = roomAtPoint(state.house, x, y);
  if (!room) return null;
  let best = null;
  for (const spot of room.bp.hides) {
    const cx = room.x + spot.x + 0.5;
    const cy = room.y + spot.y + 0.5;
    const d = Math.hypot(cx - x, cy - y);
    if (d <= HIDE_REACH && (!best || d < best.d)) best = { room, spot, d };
  }
  return best;
}

export function climbIn(state, place) {
  const thief = state.player;
  const seenEntering = state.guards.some((g) => g.look && g.look.seen);
  thief.hiding = {
    room: place.room.index,
    lx: place.spot.x + 0.5,
    ly: place.spot.y + 0.5,
    prop: place.spot.prop,
    fromLx: thief.x - place.room.x,
    fromLy: thief.y - place.room.y,
    seenEntering,
  };
  thief.x = place.room.x + place.spot.x + 0.5;
  thief.y = place.room.y + place.spot.y + 0.5;
  state.events.push({ type: 'hide', prop: place.spot.prop });
}

export function climbOut(state) {
  const thief = state.player;
  const hiding = thief.hiding;
  const room = state.house.rooms[hiding.room];
  thief.x = room.x + Math.max(0.5, Math.min(ROOM - 0.5, hiding.fromLx));
  thief.y = room.y + Math.max(0.5, Math.min(ROOM - 0.5, hiding.fromLy));
  thief.hiding = null;
  state.events.push({ type: 'unhide' });
}

/** Keep a hidden thief in the cupboard as its room slides. */
export function followHidingPlace(state) {
  const hiding = state.player.hiding;
  if (!hiding) return;
  const room = state.house.rooms[hiding.room];
  state.player.x = room.x + hiding.lx;
  state.player.y = room.y + hiding.ly;
}
