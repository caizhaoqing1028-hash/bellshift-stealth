// Which doorways are open right now. A doorway opens only where two rooms' doors meet, or where a
// room's door faces a gate in the outer wall; a door that faces a wall, the shaft or a room about to
// slide stays shut. Every bell changes this map, and with it every route and sightline.

import { roomInSlot } from './slidingHouse.js';

export const SIDES = {
  N: { dc: 0, dr: -1, opposite: 'S' },
  S: { dc: 0, dr: 1, opposite: 'N' },
  W: { dc: -1, dr: 0, opposite: 'E' },
  E: { dc: 1, dr: 0, opposite: 'W' },
};

/** The gates of a level ("W0" = west wall, row 0) as slot and side. */
export function parseGate(code, house) {
  const side = code[0];
  const index = Number.parseInt(code.slice(1), 10);
  if (side === 'N') return { side, c: index, r: 0 };
  if (side === 'S') return { side, c: index, r: house.rows - 1 };
  if (side === 'W') return { side, c: 0, r: index };
  return { side, c: house.cols - 1, r: index };
}

function gateAt(gates, c, r, side) {
  return gates.find((gate) => gate.c === c && gate.r === r && gate.side === side) ?? null;
}

/** Is this side of this room open, given what is next to it now? */
export function doorwayOpen(house, room, side, gates) {
  if (!room.bp.doors[side]) return false;
  if (house.moving && house.moving.room === room.index) return false;
  if (house.closing === room.index) return false;
  const s = SIDES[side];
  const nc = room.c + s.dc;
  const nr = room.r + s.dr;
  const outside = nc < 0 || nr < 0 || nc >= house.cols || nr >= house.rows;
  if (outside) return gateAt(gates, room.c, room.r, side) !== null;
  const other = roomInSlot(house, nc, nr);
  if (!other) return false;
  if (house.moving && house.moving.room === other.index) return false;
  if (house.closing === other.index) return false;
  return other.bp.doors[s.opposite];
}

/** Every open link between rooms (and to gates), for the bell board and the level check. */
export function openLinks(house, gates) {
  const links = [];
  for (const room of house.rooms) {
    for (const side of Object.keys(SIDES)) {
      if (doorwayOpen(house, room, side, gates)) links.push({ room: room.index, side });
    }
  }
  return links;
}
