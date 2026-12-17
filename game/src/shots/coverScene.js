// The cover's moment, played with the real rules: before a bell, the thief crouches in a guard's gaze
// across a doorway of the room that bell will slide (inside it, or looking in), and flicks a marble
// out to pull another guard off his round. The bell shuts the doors between them at the last instant
// (a NEAR MISS) and the room slides into the shaft, carrying one of them away, while across the house
// the lured guard walks to the CLINK he heard. tools/find-cover.mjs searches the heists for it.

import { stepHeist } from '../heist/heistSession.js';
import { cloneHeistState } from '../heist/checkpoints.js';
import { planSlide } from '../world/slidingHouse.js';
import { nextBellLetter } from '../world/bellSchedule.js';
import { createRng } from '../core/rng.js';

const STEP = 1 / 60;
export const CROUCH = { mx: 0, my: 0, sneak: true, run: false, interact: false, throwAt: null };

/** Run a heist (the thief waiting at the gate) on to `lead` seconds before bell number `bell`. */
export function runToBell(state, bell, lead) {
  while (!(state.bell.index === bell && state.bell.phase === 'wait' && state.bell.timer <= lead)) stepHeist(state, CROUCH, STEP);
  return state;
}

/**
 * From that moment, on a copy (so one moment can be tried many ways): the thief crouches on house
 * tile `at` (inside the room the bell will slide, or by a doorway looking into it), throws a marble
 * at `toss` after `throwDelay` seconds if asked, and waits until the slide is `slideAt` of the way.
 * Returns the copy and what happened.
 */
export function playBellCover(base, { at, toss = null, throwDelay = 0.1, slideAt = 0.5 }) {
  const state = cloneHeistState(base, createRng(5));
  const plan = planSlide(state.house, nextBellLetter(state.bell));
  const seen = { near: null, alarm: false, caught: false, plan };
  if (!plan) return { state, seen };
  state.player.x = at[0] + 0.5;
  state.player.y = at[1] + 0.5;
  const start = state.time;
  let thrown = !toss;
  for (let i = 0; i < 900; i += 1) {
    let intent = CROUCH;
    if (!thrown && state.time - start >= throwDelay) {
      intent = { ...CROUCH, throwAt: { x: toss[0], y: toss[1] } };
      thrown = true;
    }
    for (const e of stepHeist(state, intent, STEP)) {
      if (e.type === 'nearMiss') seen.near = e;
      if (e.type === 'alarm') seen.alarm = true;
      if (e.type === 'caught') seen.caught = true;
    }
    if (state.house.moving && state.house.moving.t >= slideAt) break;
  }
  return { state, seen };
}

/**
 * The duck, the other cover moment: from a moment before a bell, the thief stands on house tile `at`
 * in a guard's gaze for `standFor` seconds (he notices), then crouches behind the low furniture
 * between them. The gaze stays on the spot and finds nothing (a NEAR MISS: ducked behind cover)
 * while the bell slides a room. Waits until that slide is `slideAt` of the way.
 */
export function playDuckCover(base, { at, standFor = 1, slideAt = 0.45 }) {
  const state = cloneHeistState(base, createRng(5));
  const plan = planSlide(state.house, nextBellLetter(state.bell));
  const seen = { near: null, alarm: false, caught: false, plan };
  if (!plan) return { state, seen };
  state.player.x = at[0] + 0.5;
  state.player.y = at[1] + 0.5;
  const stand = { ...CROUCH, sneak: false };
  const start = state.time;
  for (let i = 0; i < 900; i += 1) {
    const intent = state.time - start < standFor ? stand : CROUCH;
    for (const e of stepHeist(state, intent, STEP)) {
      if (e.type === 'nearMiss') seen.near = e;
      if (e.type === 'alarm') seen.alarm = true;
      if (e.type === 'caught') seen.caught = true;
    }
    if (state.house.moving && state.house.moving.t >= slideAt) break;
  }
  return { state, seen };
}
