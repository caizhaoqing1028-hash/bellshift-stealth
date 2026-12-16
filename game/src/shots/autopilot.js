// A patient autopilot thief, used to stage screenshot scenes from real play and to smoke-test every
// heist: it plans a route through the doorways open right now (treasure first, then the exit), holds
// still while the next step would put it in a guard's gaze, and otherwise sneaks on. When no route is
// open it waits for the bell to bring one.

import { findTilePath } from '../guards/patrolRoutes.js';
import { pickupPosition } from '../items/treasureAndSilver.js';
import { clearSightLine } from '../world/lineOfSight.js';
import { angleGap } from '../guards/visionCone.js';
import { DARK_SIGHT, isLit, lightLevelAt } from '../world/lightAndShadow.js';
import { ROOM, T_GATE, blocksFeet } from '../world/furnitureCover.js';
import { cloneHouse, landSlide, planSlide, slideRoomIntoShaft, spaceFor } from '../world/slidingHouse.js';
import { nextBellLetter } from '../world/bellSchedule.js';
import { buildTileGrid, gateCentre } from '../world/tileGrid.js';

function walkableForThief(grid, x, y) {
  if (x < 0 || y < 0 || x >= grid.w || y >= grid.h) return false;
  const k = grid.kind[y * grid.w + x];
  return !blocksFeet(k) || k === T_GATE;
}

function thiefPath(grid, sx, sy, gx, gy) {
  // The guards' planner refuses gates; the thief may walk onto the exit gate.
  const grid2 = { ...grid, kind: grid.kind.map((k) => (k === T_GATE ? 0 : k)) };
  if (!walkableForThief(grid, gx, gy)) return null;
  return findTilePath(grid2, sx, sy, gx, gy);
}

/** Would a guard see the thief standing at (x, y) right now? */
export function watchedAt(state, x, y, margin = 0.2) {
  const riding = state.player.riding;
  for (const guard of state.guards) {
    if (guard.riding !== riding || !guard.cone) continue;
    const d = Math.hypot(x - guard.x, y - guard.y);
    if (d < 1.1) return guard;
    if (d > guard.cone.range + 0.5) continue;
    if (d > 0.9 && angleGap(Math.atan2(y - guard.y, x - guard.x), guard.facing) > guard.type.half + margin) continue;
    const space = spaceFor(state, guard.riding);
    if (!clearSightLine(space.kindAt, guard.x - space.ox, guard.y - space.oy, x - space.ox, y - space.oy)) continue;
    if (!isLit(lightLevelAt(state, x, y)) && d > DARK_SIGHT + 0.4) continue;
    return guard;
  }
  return null;
}

export function createAutopilot() {
  return { path: null, planAt: -1, gridVersion: -1, goalKey: '', rideTo: null };
}

function floodFrom(grid, start) {
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const at = stack.pop();
    const x = at % grid.w;
    const y = (at - x) / grid.w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (!walkableForThief(grid, nx, ny)) continue;
      const ni = ny * grid.w + nx;
      if (seen.has(ni)) continue;
      seen.add(ni);
      stack.push(ni);
    }
  }
  return seen;
}

/**
 * No way to the goal right now: look at the next bell. If riding the room it slides would open a
 * way to the goal (and staying put would not), return a tile in that room to wait on.
 */
function rideTarget(state, goalTile) {
  const grid = state.grid;
  const here = Math.floor(state.player.y) * grid.w + Math.floor(state.player.x);
  const reach = floodFrom(grid, here);
  const plan = planSlide(state.house, nextBellLetter(state.bell));
  if (!plan) return null;
  const room = state.house.rooms[plan.room];
  const after = cloneHouse(state.house);
  slideRoomIntoShaft(after, plan);
  landSlide(after);
  const next = buildTileGrid(after, state.gates);
  const dx = (plan.to.c - plan.from.c) * ROOM;
  const dy = (plan.to.r - plan.from.r) * ROOM;
  let best = null;
  for (const i of reach) {
    const x = i % grid.w;
    const y = (i - x) / grid.w;
    const inside = x >= room.x + 1 && y >= room.y + 1 && x < room.x + ROOM - 1 && y < room.y + ROOM - 1;
    if (!inside) continue;
    const landed = (y + dy) * next.w + (x + dx);
    if (!floodFrom(next, landed).has(goalTile)) continue;
    const d = Math.abs(x + 0.5 - (room.x + 5)) + Math.abs(y + 0.5 - (room.y + 5));
    if (!best || d < best.d) best = { x: x + 0.5, y: y + 0.5, d };
  }
  return best;
}

/** The autopilot's intent for this step. */
export function autopilotIntent(state, pilot, options = {}) {
  const thief = state.player;
  const intent = { mx: 0, my: 0, sneak: options.sneak ?? true, run: false, interact: false, throwAt: null };
  if (thief.hiding) return intent;
  const goal = thief.hasTreasure ? gateCentre(state.house, state.gates[1]) : pickupPosition(state, state.treasure);
  const gx = Math.floor(goal.x);
  const gy = Math.floor(goal.y);
  const key = `${gx},${gy}`;
  if (pilot.gridVersion !== state.grid.version || state.time - pilot.planAt > 0.3 || pilot.goalKey !== key || !pilot.path) {
    pilot.path = state.player.riding ? null : thiefPath(state.grid, Math.floor(thief.x), Math.floor(thief.y), gx, gy);
    pilot.rideTo = null;
    if (options.ride && !pilot.path && !state.player.riding && !state.house.moving) {
      // No way there now: perhaps the next bell can carry us closer.
      const ride = rideTarget(state, gy * state.grid.w + gx);
      if (ride) {
        pilot.rideTo = ride;
        pilot.path = thiefPath(state.grid, Math.floor(thief.x), Math.floor(thief.y), Math.floor(ride.x), Math.floor(ride.y));
      }
    }
    pilot.planAt = state.time;
    pilot.gridVersion = state.grid.version;
    pilot.goalKey = key;
  }
  const finalTarget = pilot.rideTo ?? goal;
  let target = finalTarget;
  if (pilot.path && pilot.path.length) {
    target = pilot.path[0];
    if (Math.hypot(target.x - thief.x, target.y - thief.y) < 0.15) {
      pilot.path.shift();
      target = pilot.path[0] ?? finalTarget;
    }
  } else if (!state.player.riding && Math.hypot(finalTarget.x - thief.x, finalTarget.y - thief.y) > 1) {
    return intent;
  }
  if (pilot.rideTo && Math.hypot(pilot.rideTo.x - thief.x, pilot.rideTo.y - thief.y) < 0.2) return intent;
  const dx = target.x - thief.x;
  const dy = target.y - thief.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.02) return intent;
  const ahead = { x: thief.x + (dx / d) * Math.min(1, d), y: thief.y + (dy / d) * Math.min(1, d) };
  const here = watchedAt(state, thief.x, thief.y, 0);
  if (here && options.flee !== false) {
    // Seen: back away from the watcher, out of his gaze.
    const ax = thief.x - here.x;
    const ay = thief.y - here.y;
    const ad = Math.hypot(ax, ay) || 1;
    const side = Math.cos(here.facing) * ay - Math.sin(here.facing) * ax > 0 ? 1 : -1;
    intent.mx = ax / ad - Math.sin(here.facing) * side * 0.8;
    intent.my = ay / ad + Math.cos(here.facing) * side * 0.8;
    intent.sneak = false;
    return intent;
  }
  if (watchedAt(state, ahead.x, ahead.y)) return intent;
  intent.mx = dx / d;
  intent.my = dy / d;
  return intent;
}
