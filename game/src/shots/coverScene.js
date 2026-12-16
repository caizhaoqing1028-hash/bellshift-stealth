// The duck-behind-cover moment: the thief, standing in a guard's gaze across a low piece of furniture,
// drops into a crouch behind it just as suspicion passes the near-miss mark. The cone stays on the
// spot, the meter drains, the house stirs, and somewhere else a room is sliding at the bell.

import { stepHeist } from '../heist/heistSession.js';
import { lookForThief } from '../guards/visionCone.js';

const STEP = 1 / 60;

/**
 * From a running heist, put the thief at (x, y) standing for `standFor` seconds, then crouch until
 * the slide in progress reaches `slideAt` (or `holdFor` seconds pass). Returns the events seen.
 */
export function playDuck(state, x, y, standFor, holdFor, slideAt) {
  state.player.x = x;
  state.player.y = y;
  const seen = { near: null, alarm: false, caught: false };
  const stand = { mx: 0, my: 0, sneak: false, run: false, interact: false, throwAt: null };
  const crouch = { ...stand, sneak: true };
  for (let i = 0; i < Math.round(standFor / STEP); i += 1) {
    for (const e of stepHeist(state, stand, STEP)) {
      if (e.type === 'alarm') seen.alarm = true;
      if (e.type === 'caught') seen.caught = true;
      if (e.type === 'nearMiss') seen.near = e;
    }
  }
  for (let i = 0; i < Math.round(holdFor / STEP); i += 1) {
    for (const e of stepHeist(state, crouch, STEP)) {
      if (e.type === 'alarm') seen.alarm = true;
      if (e.type === 'caught') seen.caught = true;
      if (e.type === 'nearMiss') seen.near = e;
    }
    if (slideAt !== null && state.house.moving && state.house.moving.t >= slideAt) break;
  }
  return seen;
}

/** Is the thief, right now, inside this guard's cone but hidden by low cover? */
export function hiddenInCone(state, guard) {
  const look = lookForThief(state, guard);
  return look.inCone && !look.seen && look.why === 'cover';
}
