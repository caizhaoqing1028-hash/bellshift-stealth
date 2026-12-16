// Glass marbles: click to throw one. It flies until a wall stops it and lands with a clatter that
// carries further on marble and stone than on a rug; a guard who hears it walks over to look, which
// is how you pull a footman off his round or a porter off his post.

import { spaceFor } from '../world/slidingHouse.js';
import { castSightRay } from '../world/lineOfSight.js';
import { floorLoudness, makeNoise } from '../guards/hearing.js';

export const THROW_RANGE = 7.5;
export const CLINK_NOISE = 4.4;

/** Throw a marble at a point in house tiles; returns false with none left. */
export function throwMarble(state, tx, ty) {
  const thief = state.player;
  if (thief.marbles <= 0 || thief.hiding) return false;
  const space = spaceFor(state, thief.riding);
  const angle = Math.atan2(ty - thief.y, tx - thief.x);
  const want = Math.min(THROW_RANGE, Math.hypot(tx - thief.x, ty - thief.y));
  const free = castSightRay(space.kindAt, thief.x - space.ox, thief.y - space.oy, angle, want);
  const d = Math.max(0.4, free - 0.3);
  thief.marbles -= 1;
  state.marbles.push({
    x0: thief.x,
    y0: thief.y,
    x1: thief.x + Math.cos(angle) * d,
    y1: thief.y + Math.sin(angle) * d,
    t: 0,
    dur: 0.18 + d * 0.06,
    riding: thief.riding,
  });
  state.events.push({ type: 'throw' });
  return true;
}

/** Move marbles in flight; each that lands makes its clatter. */
export function updateMarbles(state, dt) {
  for (const marble of state.marbles) {
    marble.t += dt;
    if (marble.t >= marble.dur && !marble.landed) {
      marble.landed = true;
      const space = spaceFor(state, marble.riding && !!state.house.moving);
      const mat = space.matAt(Math.floor(marble.x1 - space.ox), Math.floor(marble.y1 - space.oy));
      const r = CLINK_NOISE * Math.sqrt(floorLoudness(mat));
      makeNoise(state, { x: marble.x1, y: marble.y1, r, kind: 'clink', mat, riding: marble.riding && !!state.house.moving });
      state.clinks.push({ x: marble.x1, y: marble.y1, t: 0 });
    }
  }
  state.marbles = state.marbles.filter((m) => !m.landed);
  for (const clink of state.clinks) clink.t += dt;
  state.clinks = state.clinks.filter((c) => c.t < 1.4);
}

/** Where a marble in flight is drawn (it arcs a little). */
export function marbleInFlight(marble) {
  const k = Math.min(1, marble.t / marble.dur);
  return {
    x: marble.x0 + (marble.x1 - marble.x0) * k,
    y: marble.y0 + (marble.y1 - marble.y0) * k,
    lift: Math.sin(k * Math.PI) * 0.6,
  };
}
