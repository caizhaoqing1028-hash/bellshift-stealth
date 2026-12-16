// A guard's gaze: a cone cast through the tiles from his eyes, cut short by walls, shut doors and tall
// furniture, so it bends around the room exactly as the drawing shows. A thief inside it is seen when
// lit; in the dark only up close; and not at all while sneaking behind low cover or hiding in a cupboard.

import { spaceFor } from '../world/slidingHouse.js';
import { clearSightLine, lowCoverBefore, sightFan } from '../world/lineOfSight.js';
import { DARK_SIGHT, isLit } from '../world/lightAndShadow.js';

export const CONE_RAYS = 44;
export const LOW_COVER_REACH = 1.35;

export function angleGap(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

/** How far this guard can see right now (alarm sharpens the eyes). */
export function gazeRange(state, guard) {
  const boost = guard.state === 'alarm' ? 1.15 : 1;
  return guard.type.range * boost;
}

/** Recast the cone from where the guard stands, in his own space (riding or not). */
export function castVisionCone(state, guard) {
  const space = spaceFor(state, guard.riding);
  const range = gazeRange(state, guard);
  const half = guard.type.half;
  const ox = guard.x - space.ox;
  const oy = guard.y - space.oy;
  const fan = sightFan(space.kindAt, ox, oy, guard.facing - half, guard.facing + half, range, CONE_RAYS);
  guard.cone = {
    x: guard.x,
    y: guard.y,
    range,
    half,
    facing: guard.facing,
    points: fan.map((p) => ({ x: p.x + space.ox, y: p.y + space.oy, d: p.d })),
  };
  return guard.cone;
}

/**
 * Does this guard see the thief? Returns what the eye found: seen, how close, lit or not, and the
 * reason when the thief was inside the cone but stayed unseen (dark, low cover, hiding).
 */
export function lookForThief(state, guard) {
  const thief = state.player;
  const result = { seen: false, inCone: false, dist: Infinity, lit: false, why: null };
  if (thief.hiding) return { ...result, why: 'hiding' };
  if (guard.riding !== thief.riding) return result;
  const dx = thief.x - guard.x;
  const dy = thief.y - guard.y;
  const dist = Math.hypot(dx, dy);
  result.dist = dist;
  const range = gazeRange(state, guard);
  if (dist > range) return result;
  const space = spaceFor(state, guard.riding);
  const ax = guard.x - space.ox;
  const ay = guard.y - space.oy;
  const bx = thief.x - space.ox;
  const by = thief.y - space.oy;
  // Brushing past a guard's back gives you away unless you sneak.
  const touching = dist < 0.75 && thief.mode !== 'sneak';
  const inAngle = angleGap(Math.atan2(dy, dx), guard.facing) <= guard.type.half;
  if (!inAngle && !touching) return result;
  if (!clearSightLine(space.kindAt, ax, ay, bx, by)) return result;
  result.inCone = true;
  result.lit = isLit(thief.light);
  if (!touching && !result.lit && dist > DARK_SIGHT) return { ...result, why: 'dark' };
  if (!touching && thief.mode === 'sneak' && lowCoverBefore(space.kindAt, ax, ay, bx, by, LOW_COVER_REACH)) {
    return { ...result, why: 'cover' };
  }
  result.seen = true;
  return result;
}
