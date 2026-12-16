// Straight lines through the tile grid, walked tile by tile (a DDA ray march): how far a gaze or a
// lamp's light gets before a wall or a tall piece of furniture stops it, whether two points can see
// each other, and whether a low piece of furniture lies just in front of a crouching thief.

import { T_LOW, blocksSight } from './furnitureCover.js';

/** Distance along `angle` from (x, y) to the first tile that blocks sight, at most maxDist. */
export function castSightRay(kindAt, x, y, angle, maxDist) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let tx = Math.floor(x);
  let ty = Math.floor(y);
  const stepX = dx > 0 ? 1 : -1;
  const stepY = dy > 0 ? 1 : -1;
  const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : Infinity;
  const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  let tMaxX = dx > 0 ? (tx + 1 - x) * tDeltaX : dx < 0 ? (x - tx) * tDeltaX : Infinity;
  let tMaxY = dy > 0 ? (ty + 1 - y) * tDeltaY : dy < 0 ? (y - ty) * tDeltaY : Infinity;
  for (let guard = 0; guard < 256; guard += 1) {
    let t;
    if (tMaxX < tMaxY) {
      t = tMaxX;
      tMaxX += tDeltaX;
      tx += stepX;
    } else {
      t = tMaxY;
      tMaxY += tDeltaY;
      ty += stepY;
    }
    if (t >= maxDist) return maxDist;
    if (blocksSight(kindAt(tx, ty))) return t;
  }
  return maxDist;
}

/** Can a point at (ax, ay) see (bx, by)? */
export function clearSightLine(kindAt, ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay);
  if (d < 0.05) return true;
  const angle = Math.atan2(by - ay, bx - ax);
  return castSightRay(kindAt, ax, ay, angle, d) >= d - 0.02;
}

/** Does the line from a watcher to a target cross a low piece of furniture within `near` tiles of the target? */
export function lowCoverBefore(kindAt, ax, ay, bx, by, near) {
  const d = Math.hypot(bx - ax, by - ay);
  const steps = Math.ceil(d / 0.2);
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const along = d * t;
    if (d - along > near) continue;
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t;
    if (kindAt(Math.floor(x), Math.floor(y)) === T_LOW) return true;
  }
  return false;
}

/** The fan of points a gaze or light reaches: rays from `from` to `to` radians, cut by walls. */
export function sightFan(kindAt, x, y, from, to, range, rays) {
  const points = [];
  for (let i = 0; i <= rays; i += 1) {
    const angle = from + ((to - from) * i) / rays;
    const d = castSightRay(kindAt, x, y, angle, range);
    points.push({ x: x + Math.cos(angle) * d, y: y + Math.sin(angle) * d, d });
  }
  return points;
}
