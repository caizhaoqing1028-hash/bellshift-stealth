// Latch, the thief: walks, sneaks (slow, quiet, ducks behind low furniture) or runs (fast, loud).
// While the room Latch stands in slides, Latch rides it and walks about inside it, doors shut.

import { moveBody } from '../world/tileGrid.js';
import { spaceFor } from '../world/slidingHouse.js';

export const THIEF_SPEED = { sneak: 1.7, walk: 3.0, run: 4.7 };
export const THIEF_RADIUS = 0.32;

export function createThief(x, y, marbles) {
  return {
    x,
    y,
    facing: 0,
    mode: 'walk',
    moving: false,
    riding: false,
    hiding: null,
    hasTreasure: false,
    marbles,
    light: 0,
    stepAcc: 0,
    radius: THIEF_RADIUS,
  };
}

/** Move by the player's intent; returns how far the thief actually went this step. */
export function moveThief(state, intent, dt) {
  const thief = state.player;
  if (thief.hiding) {
    thief.moving = false;
    thief.mode = 'sneak';
    return 0;
  }
  let mx = intent.mx;
  let my = intent.my;
  const len = Math.hypot(mx, my);
  thief.mode = intent.sneak ? 'sneak' : intent.run ? 'run' : 'walk';
  if (len < 0.01) {
    thief.moving = false;
    return 0;
  }
  mx /= len;
  my /= len;
  const speed = THIEF_SPEED[thief.mode];
  const space = spaceFor(state, thief.riding);
  const bx = thief.x;
  const by = thief.y;
  moveBody(thief, mx * speed * dt, my * speed * dt, thief.radius, space);
  const moved = Math.hypot(thief.x - bx, thief.y - by);
  thief.facing = Math.atan2(my, mx);
  thief.moving = moved > 0.0005;
  return moved;
}

export function cloneThief(thief) {
  return { ...thief, hiding: thief.hiding ? { ...thief.hiding } : null };
}
