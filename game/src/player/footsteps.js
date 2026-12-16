// Footsteps tell you where everyone is. Each of your steps rings out by the floor under it (a rug
// hushes it, marble rings it) and guards in reach hear it. Each guard's step rings too, through walls,
// so you can track a footman pacing the next room before you ever see him.

import { spaceFor } from '../world/slidingHouse.js';
import { STEP_NOISE, floorLoudness, makeNoise } from '../guards/hearing.js';

export const STRIDE = { sneak: 0.55, walk: 0.75, run: 0.95 };
const GUARD_STRIDE = 0.8;

export function thiefFootsteps(state, moved) {
  const thief = state.player;
  if (moved <= 0) return;
  thief.stepAcc += moved;
  const stride = STRIDE[thief.mode];
  if (thief.stepAcc < stride) return;
  thief.stepAcc -= stride;
  const space = spaceFor(state, thief.riding);
  const mat = space.matAt(Math.floor(thief.x - space.ox), Math.floor(thief.y - space.oy));
  const r = STEP_NOISE[thief.mode] * floorLoudness(mat);
  makeNoise(state, { x: thief.x, y: thief.y, r, kind: 'step', who: 'thief', mat, mode: thief.mode, riding: thief.riding });
}

export function guardFootsteps(state, guard) {
  if (guard.walked - guard.stepAcc < GUARD_STRIDE) return;
  guard.stepAcc = guard.walked;
  const space = spaceFor(state, guard.riding);
  const mat = space.matAt(Math.floor(guard.x - space.ox), Math.floor(guard.y - space.oy));
  const r = (guard.state === 'alarm' ? 1.9 : 1.25) * floorLoudness(mat);
  state.rings.push({ x: guard.x, y: guard.y, r, t: 0, kind: 'guardStep', guard: guard.id, riding: guard.riding });
  state.events.push({ type: 'guardStep', guard: guard.id, x: guard.x, y: guard.y, mat, kind: guard.kind });
}
