// Patrols you can learn. A guard's round is a loop of waypoints fixed to his home room, so when the
// bell slides his room, his whole round slides with it. Between waypoints (and when he hunts you)
// he finds his way tile by tile through whatever doorways are open at that moment.

import { T_GATE, blocksFeet } from '../world/furnitureCover.js';

const NEIGHBOURS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41],
];

function walkable(grid, x, y) {
  if (x < 0 || y < 0 || x >= grid.w || y >= grid.h) return false;
  const k = grid.kind[y * grid.w + x];
  return !blocksFeet(k) && k !== T_GATE;
}

/** Breadth-first route between two tiles of the house grid; a list of tile centres, or null. */
export function findTilePath(grid, sx, sy, gx, gy) {
  if (!walkable(grid, gx, gy)) return null;
  if (sx === gx && sy === gy) return [];
  const size = grid.w * grid.h;
  const came = new Int32Array(size).fill(-1);
  const start = sy * grid.w + sx;
  const goal = gy * grid.w + gx;
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;
  queue[tail++] = start;
  came[start] = start;
  while (head < tail) {
    const at = queue[head++];
    if (at === goal) break;
    const x = at % grid.w;
    const y = (at - x) / grid.w;
    for (const [dx, dy] of NEIGHBOURS) {
      const nx = x + dx;
      const ny = y + dy;
      if (!walkable(grid, nx, ny)) continue;
      if (dx !== 0 && dy !== 0 && (!walkable(grid, x + dx, y) || !walkable(grid, x, y + dy))) continue;
      const ni = ny * grid.w + nx;
      if (came[ni] !== -1) continue;
      came[ni] = at;
      queue[tail++] = ni;
    }
  }
  if (came[goal] === -1) return null;
  const path = [];
  for (let at = goal; at !== start; at = came[at]) {
    const x = at % grid.w;
    path.push({ x: x + 0.5, y: (at - x) / grid.w + 0.5 });
  }
  return path.reverse();
}

/** A guard's waypoints in house tiles, wherever his home room stands right now. */
export function patrolPoints(state, guard) {
  const room = state.house.rooms[guard.home];
  return guard.post.path.map((p) => ({ x: room.x + p.x, y: room.y + p.y }));
}

/**
 * Walk a guard toward a point at `speed`, re-planning when the house changes. Returns true once he
 * stands on it, false while walking, and 'blocked' when no open doorway leads there now.
 */
export function walkGuardToward(state, guard, target, speed, dt) {
  const grid = state.grid;
  const key = `${Math.floor(target.x)},${Math.floor(target.y)}`;
  if (!guard.route || guard.route.version !== grid.version || guard.route.key !== key) {
    const path = findTilePath(grid, Math.floor(guard.x), Math.floor(guard.y), Math.floor(target.x), Math.floor(target.y));
    guard.route = { version: grid.version, key, path, i: 0 };
  }
  const route = guard.route;
  if (!route.path) return 'blocked';
  let step = speed * dt;
  while (step > 0) {
    const next = route.i < route.path.length ? route.path[route.i] : target;
    const dx = next.x - guard.x;
    const dy = next.y - guard.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.001) guard.facingGoal = Math.atan2(dy, dx);
    if (d <= step) {
      guard.x = next.x;
      guard.y = next.y;
      step -= d;
      guard.walked += d;
      if (route.i < route.path.length) route.i += 1;
      else return true;
    } else {
      guard.x += (dx / d) * step;
      guard.y += (dy / d) * step;
      guard.walked += step;
      step = 0;
    }
  }
  return false;
}

/** Turn a facing toward a goal angle at a limited rate (radians per second). */
export function turnToward(current, goal, rate, dt) {
  let diff = goal - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const max = rate * dt;
  if (Math.abs(diff) <= max) return goal;
  return current + Math.sign(diff) * max;
}
