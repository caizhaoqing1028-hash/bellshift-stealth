// Sound. Every footstep, marble and bell-rope is a noise with a radius; carpet swallows a step and
// marble rings it out. A guard inside the radius hears it (a wall in between muffles it, though not
// the alarm bell) and turns to look, or walks over. A room sliding with its doors shut is sealed:
// nothing crosses in or out.

import { spaceFor } from '../world/slidingHouse.js';
import { clearSightLine } from '../world/lineOfSight.js';
import { MAT_HARD, MAT_SOFT } from '../world/furnitureCover.js';

export const STEP_NOISE = { sneak: 0.9, walk: 2.5, run: 4.8 };
export const FLOOR_LOUDNESS = { [MAT_SOFT]: 0.55, [MAT_HARD]: 1.4 };

export function floorLoudness(mat) {
  return FLOOR_LOUDNESS[mat] ?? 1;
}

/** Make a noise in the house: it is drawn as a ring, and every guard in reach may hear it. */
export function makeNoise(state, noise) {
  state.rings.push({ x: noise.x, y: noise.y, r: noise.r, t: 0, kind: noise.kind, riding: noise.riding ?? false });
  state.events.push({ type: 'noise', ...noise });
  for (const guard of state.guards) {
    if (guard.riding !== (noise.riding ?? false)) continue;
    const d = Math.hypot(guard.x - noise.x, guard.y - noise.y);
    let reach = noise.r * guard.type.ears;
    if (d > reach) continue;
    const space = spaceFor(state, guard.riding);
    const muffled = !clearSightLine(space.kindAt, guard.x - space.ox, guard.y - space.oy, noise.x - space.ox, noise.y - space.oy);
    if (muffled && noise.kind !== 'alarmBell') reach *= 0.62;
    if (d > reach) continue;
    guard.heard = { x: noise.x, y: noise.y, kind: noise.kind, loud: noise.r, t: state.time };
  }
}
