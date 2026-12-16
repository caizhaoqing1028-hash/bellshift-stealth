// The house as one grid of tiles, rebuilt whenever a bell moves a room or shuts its doors. Walking,
// pathfinding, sight and sound all read this grid; a body riding the sliding room reads that room's
// own block instead, with its doors shut, until it lands.

import { DOOR_TILES, ROOM, T_DOOR, T_GATE, T_SHUT, T_VOID, MAT_HARD, blocksFeet, blocksSight } from './furnitureCover.js';
import { doorwayOpen } from './doorways.js';

export function buildTileGrid(house, gates) {
  const w = house.width;
  const h = house.height;
  const kind = new Uint8Array(w * h).fill(T_VOID);
  const mat = new Uint8Array(w * h).fill(MAT_HARD);
  const roomAt = new Int16Array(w * h).fill(-1);
  const movingIndex = house.moving ? house.moving.room : -1;

  for (const room of house.rooms) {
    if (room.index === movingIndex) continue;
    const open = {};
    for (const side of Object.keys(DOOR_TILES)) open[side] = doorwayOpen(house, room, side, gates);
    for (let ly = 0; ly < ROOM; ly += 1) {
      for (let lx = 0; lx < ROOM; lx += 1) {
        const li = ly * ROOM + lx;
        const gi = (room.y + ly) * w + (room.x + lx);
        let k = room.bp.kind[li];
        if (k === T_DOOR) k = open[doorSideOf(lx, ly)] ? T_DOOR : T_SHUT;
        kind[gi] = k;
        mat[gi] = room.bp.mat[li];
        roomAt[gi] = room.index;
      }
    }
  }
  for (const gate of gates) {
    for (const [x, y] of gateTiles(house, gate)) kind[y * w + x] = T_GATE;
  }
  return { w, h, kind, mat, roomAt, version: house.version };
}

export function doorSideOf(lx, ly) {
  if (ly === 0) return 'N';
  if (ly === ROOM - 1) return 'S';
  if (lx === 0) return 'W';
  return 'E';
}

/** The two tiles of the outer wall a gate opens through. */
export function gateTiles(house, gate) {
  const ox = 1 + gate.c * ROOM;
  const oy = 1 + gate.r * ROOM;
  if (gate.side === 'N') return [[ox + 4, 0], [ox + 5, 0]];
  if (gate.side === 'S') return [[ox + 4, house.height - 1], [ox + 5, house.height - 1]];
  if (gate.side === 'W') return [[0, oy + 4], [0, oy + 5]];
  return [[house.width - 1, oy + 4], [house.width - 1, oy + 5]];
}

/** The middle of a gate, where the thief steps out (or in). */
export function gateCentre(house, gate) {
  const [[ax, ay], [bx, by]] = gateTiles(house, gate);
  return { x: (ax + bx) / 2 + 0.5, y: (ay + by) / 2 + 0.5 };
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

export function feetBlockedAt(space, tx, ty) {
  return blocksFeet(space.kindAt(tx, ty));
}

export function sightBlockedAt(space, tx, ty) {
  return blocksSight(space.kindAt(tx, ty));
}

/**
 * Move a round body by (dx, dy) in house tiles, sliding along walls. Positions are house tiles; a
 * riding body's space is offset by its room, so it collides with that room's own block.
 */
export function moveBody(body, dx, dy, radius, space) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.2));
  for (let i = 0; i < steps; i += 1) {
    const sx = dx / steps;
    const sy = dy / steps;
    if (!overlapsSolid(body.x + sx, body.y, radius, space)) body.x += sx;
    if (!overlapsSolid(body.x, body.y + sy, radius, space)) body.y += sy;
  }
}

export function overlapsSolid(x, y, radius, space) {
  const lx = x - space.ox;
  const ly = y - space.oy;
  const x0 = Math.floor(lx - radius);
  const x1 = Math.floor(lx + radius);
  const y0 = Math.floor(ly - radius);
  const y1 = Math.floor(ly + radius);
  for (let ty = y0; ty <= y1; ty += 1) {
    for (let tx = x0; tx <= x1; tx += 1) {
      if (!blocksFeet(space.kindAt(tx, ty))) continue;
      const nx = Math.max(tx, Math.min(lx, tx + 1));
      const ny = Math.max(ty, Math.min(ly, ty + 1));
      if ((lx - nx) ** 2 + (ly - ny) ** 2 < radius * radius) return true;
    }
  }
  return false;
}

/** After doors shut, push a body standing in a shut doorway back into the room it belongs to. */
export function evictFromShutDoor(body, space) {
  const lx = Math.floor(body.x - space.ox);
  const ly = Math.floor(body.y - space.oy);
  if (space.kindAt(lx, ly) !== T_SHUT) return false;
  const options = [[0, 1], [0, -1], [1, 0], [-1, 0], [0, 2], [0, -2], [2, 0], [-2, 0]];
  for (const [ox, oy] of options) {
    if (!blocksFeet(space.kindAt(lx + ox, ly + oy))) {
      body.x = space.ox + lx + ox + 0.5;
      body.y = space.oy + ly + oy + 0.5;
      return true;
    }
  }
  return false;
}
