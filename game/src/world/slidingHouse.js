// The core rule: Bellwether Hall is a sliding puzzle. Its rooms sit in a grid of slots with one slot
// empty (the shaft). At each bell, the room next to the shaft that the bell board names slides into
// it as one rigid block, and anyone standing inside (guards, treasure, you) rides along.

import { MAT_HARD, ROOM, T_DOOR, T_SHUT, T_VOID, parseRoom } from './furnitureCover.js';

/** Where the hole moves for each bell letter; the room beside it slides the other way. */
export const HOLE_STEP = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
export const SLIDE_ARROW = { U: '↓', D: '↑', L: '→', R: '←' };

/** The top-left tile of a slot: one tile of outer wall, then ten tiles a room. */
export function slotOrigin(c, r) {
  return { x: 1 + c * ROOM, y: 1 + r * ROOM };
}

export function createHouse(level, templatesById) {
  const cols = level.cols;
  const rows = level.rows;
  const rooms = [];
  const slots = new Array(cols * rows).fill(-1);
  level.grid.forEach((id, i) => {
    if (id === null) return;
    const template = templatesById[id];
    if (!template) throw new Error(`unknown room ${id}`);
    const c = i % cols;
    const r = Math.floor(i / cols);
    const bp = parseRoom(template);
    const origin = slotOrigin(c, r);
    rooms.push({
      index: rooms.length,
      bp,
      c,
      r,
      x: origin.x,
      y: origin.y,
      lamps: bp.lamps.map((lamp) => ({ ...lamp })),
    });
    slots[i] = rooms.length - 1;
  });
  const holeIndex = slots.indexOf(-1);
  return {
    cols,
    rows,
    width: cols * ROOM + 2,
    height: rows * ROOM + 2,
    rooms,
    slots,
    hole: { c: holeIndex % cols, r: Math.floor(holeIndex / cols) },
    moving: null,
    closing: -1,
    version: 0,
  };
}

export function roomInSlot(house, c, r) {
  if (c < 0 || r < 0 || c >= house.cols || r >= house.rows) return null;
  const index = house.slots[r * house.cols + c];
  return index >= 0 ? house.rooms[index] : null;
}

/** Which room the next bell letter moves, and from where to where; null if it would leave the grid. */
export function planSlide(house, letter) {
  const step = HOLE_STEP[letter];
  if (!step) return null;
  const from = { c: house.hole.c + step[0], r: house.hole.r + step[1] };
  const room = roomInSlot(house, from.c, from.r);
  if (!room) return null;
  return { room: room.index, from, to: { c: house.hole.c, r: house.hole.r }, letter, arrow: SLIDE_ARROW[letter] };
}

/** Start the slide: the room leaves its slot (no doorway reaches it until it lands). */
export function slideRoomIntoShaft(house, plan) {
  house.slots[plan.from.r * house.cols + plan.from.c] = -1;
  house.moving = { ...plan, t: 0 };
  house.closing = -1;
  house.version += 1;
}

function ease(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Move the sliding room on by dt of a slide lasting `duration` seconds. Returns the distance it moved
 * this step (riders move the same) and whether it has landed.
 */
export function advanceSlide(house, dt, duration) {
  const moving = house.moving;
  const room = house.rooms[moving.room];
  const a = slotOrigin(moving.from.c, moving.from.r);
  const b = slotOrigin(moving.to.c, moving.to.r);
  moving.t = Math.min(1, moving.t + dt / duration);
  const k = ease(moving.t);
  const nx = a.x + (b.x - a.x) * k;
  const ny = a.y + (b.y - a.y) * k;
  const delta = { dx: nx - room.x, dy: ny - room.y };
  room.x = nx;
  room.y = ny;
  return { ...delta, landed: moving.t >= 1 };
}

/** The room lands in the shaft; the slot it left becomes the new shaft. */
export function landSlide(house) {
  const moving = house.moving;
  const room = house.rooms[moving.room];
  const b = slotOrigin(moving.to.c, moving.to.r);
  room.x = b.x;
  room.y = b.y;
  room.c = moving.to.c;
  room.r = moving.to.r;
  house.slots[moving.to.r * house.cols + moving.to.c] = room.index;
  house.hole = { c: moving.from.c, r: moving.from.r };
  house.moving = null;
  house.version += 1;
}

/** The room a point stands in (the sliding one included), or null for the outer wall and the shaft. */
export function roomAtPoint(house, x, y) {
  if (house.moving) {
    const room = house.rooms[house.moving.room];
    if (x >= room.x && y >= room.y && x < room.x + ROOM && y < room.y + ROOM) return room;
  }
  const c = Math.floor((x - 1) / ROOM);
  const r = Math.floor((y - 1) / ROOM);
  const room = roomInSlot(house, c, r);
  if (!room) return null;
  if (house.moving && room.index === house.moving.room) return null;
  return room;
}

/** A copy of the house for checkpoints. */
export function cloneHouse(house) {
  return {
    ...house,
    rooms: house.rooms.map((room) => ({ ...room, lamps: room.lamps.map((lamp) => ({ ...lamp })) })),
    slots: [...house.slots],
    hole: { ...house.hole },
    moving: house.moving ? { ...house.moving, from: { ...house.moving.from }, to: { ...house.moving.to } } : null,
  };
}

/**
 * A view of the tiles for one body: the house grid, or, while it rides the sliding room, that room's
 * block (doors shut) placed where the room is now. Both answer kindAt(tx, ty) in house tiles.
 */
export function spaceFor(state, riding) {
  const grid = state.grid;
  if (riding && state.house.moving) {
    const room = state.house.rooms[state.house.moving.room];
    return {
      riding: true,
      ox: room.x,
      oy: room.y,
      kindAt(tx, ty) {
        const lx = tx;
        const ly = ty;
        if (lx < 0 || ly < 0 || lx >= ROOM || ly >= ROOM) return T_VOID;
        const k = room.bp.kind[ly * ROOM + lx];
        return k === T_DOOR ? T_SHUT : k;
      },
      matAt(tx, ty) {
        if (tx < 0 || ty < 0 || tx >= ROOM || ty >= ROOM) return MAT_HARD;
        return room.bp.mat[ty * ROOM + tx];
      },
    };
  }
  return {
    riding: false,
    ox: 0,
    oy: 0,
    kindAt(tx, ty) {
      if (tx < 0 || ty < 0 || tx >= grid.w || ty >= grid.h) return T_VOID;
      return grid.kind[ty * grid.w + tx];
    },
    matAt(tx, ty) {
      if (tx < 0 || ty < 0 || tx >= grid.w || ty >= grid.h) return MAT_HARD;
      return grid.mat[ty * grid.w + tx];
    },
  };
}
