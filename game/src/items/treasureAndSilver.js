// What you came for. Every heist has one named treasure in one room (the exit gate will not open
// without it, and taking it saves a checkpoint), silver to pocket for the score, and spare marbles.
// All of it rides its room, so the treasure can be carried away from you by the bell.

import { ROOM, T_FLOOR } from '../world/furnitureCover.js';

/** A free interior tile near a room's middle, for a treasure the template gives no spot. */
function freeSpotNear(room, cx, cy) {
  let best = null;
  for (let y = 1; y < ROOM - 1; y += 1) {
    for (let x = 1; x < ROOM - 1; x += 1) {
      if (room.bp.kind[y * ROOM + x] !== T_FLOOR) continue;
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (!best || d < best.d) best = { x: x + 0.5, y: y + 0.5, d };
    }
  }
  return best;
}

export function placeTreasure(state, level) {
  const room = state.house.rooms.find((r) => r.bp.id === level.treasure.room);
  if (!room) throw new Error(`${level.id}: treasure room ${level.treasure.room} is not in the house`);
  let spot = room.bp.treasureSpot;
  if (level.treasure.at) spot = { x: level.treasure.at[0] + 1.5, y: level.treasure.at[1] + 1.5 };
  if (!spot) spot = freeSpotNear(room, 5, 5);
  return { room: room.index, lx: spot.x, ly: spot.y, name: level.treasure.name, taken: false };
}

export function collectPickups(state) {
  const pickups = [];
  for (const room of state.house.rooms) {
    for (const p of room.bp.loot) pickups.push({ room: room.index, lx: p.x, ly: p.y, kind: 'silver', taken: false });
    for (const p of room.bp.marbles) pickups.push({ room: room.index, lx: p.x, ly: p.y, kind: 'marbles', taken: false });
  }
  return pickups;
}

export function pickupPosition(state, pickup) {
  const room = state.house.rooms[pickup.room];
  return { x: room.x + pickup.lx, y: room.y + pickup.ly };
}

/** Take whatever the thief stands on. */
export function takePickups(state) {
  const thief = state.player;
  if (thief.hiding) return;
  for (const pickup of state.pickups) {
    if (pickup.taken) continue;
    const at = pickupPosition(state, pickup);
    if (Math.hypot(at.x - thief.x, at.y - thief.y) > 0.6) continue;
    pickup.taken = true;
    if (pickup.kind === 'silver') {
      state.stats.silver += 1;
      state.events.push({ type: 'silver', x: at.x, y: at.y });
    } else {
      thief.marbles += 2;
      state.events.push({ type: 'marblesTaken', x: at.x, y: at.y });
    }
  }
  const treasure = state.treasure;
  if (!treasure.taken) {
    const at = pickupPosition(state, treasure);
    if (Math.hypot(at.x - thief.x, at.y - thief.y) <= 0.7) {
      treasure.taken = true;
      thief.hasTreasure = true;
      state.events.push({ type: 'treasure', name: treasure.name, x: at.x, y: at.y });
    }
  }
}
