// The proof that a heist can be done, guards aside, shared by check-levels and find-seeds: turn the
// house through its bells, flood the tiles the thief can reach between bells (riding any room that
// slides), and find the first bell after which the treasure is reachable, then how many more bells
// until the exit gate is reachable from the treasure. Also checks every guard's round.

import { createHeist } from '../game/src/heist/heistSession.js';
import { ROOM, blocksFeet } from '../game/src/world/furnitureCover.js';
import { buildTileGrid, gateTiles } from '../game/src/world/tileGrid.js';
import { landSlide, planSlide, slideRoomIntoShaft } from '../game/src/world/slidingHouse.js';

function flood(grid, seeds) {
  const seen = new Set();
  const stack = [];
  for (const i of seeds) {
    if (blocksFeet(grid.kind[i]) || seen.has(i)) continue;
    seen.add(i);
    stack.push(i);
  }
  while (stack.length) {
    const at = stack.pop();
    const x = at % grid.w;
    const y = (at - x) / grid.w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= grid.w || ny >= grid.h) continue;
      const ni = ny * grid.w + nx;
      if (seen.has(ni) || blocksFeet(grid.kind[ni])) continue;
      seen.add(ni);
      stack.push(ni);
    }
  }
  return seen;
}

function ride(set, house, plan, w) {
  const room = house.rooms[plan.room];
  const dx = (plan.to.c - plan.from.c) * ROOM;
  const dy = (plan.to.r - plan.from.r) * ROOM;
  const out = new Set();
  for (const i of set) {
    const x = i % w;
    const y = (i - x) / w;
    const inside = x >= room.x && y >= room.y && x < room.x + ROOM && y < room.y + ROOM;
    out.add(inside ? (y + dy) * w + (x + dx) : i);
  }
  return out;
}

function treasureTile(state) {
  const room = state.house.rooms[state.treasure.room];
  return Math.floor(room.y + state.treasure.ly) * state.house.width + Math.floor(room.x + state.treasure.lx);
}

function walkPhases(state, seeds, goal, maxBells, startBell) {
  const house = state.house;
  let set = new Set(seeds);
  for (let bell = 0; bell <= maxBells; bell += 1) {
    const grid = buildTileGrid(house, state.gates);
    set = flood(grid, set);
    if (goal(set)) return { bell, set };
    const letter = state.bell.moves[(startBell + bell) % state.bell.moves.length];
    const plan = planSlide(house, letter);
    if (!plan) return { error: `bell ${bell}: '${letter}' moves the shaft off the grid` };
    set = ride(set, house, plan, grid.w);
    slideRoomIntoShaft(house, plan);
    landSlide(house);
  }
  return null;
}

function guardProblems(state) {
  const problems = [];
  for (const guard of state.guards) {
    const room = state.house.rooms[guard.home];
    const local = (x, y) => (x < 0 || y < 0 || x >= ROOM || y >= ROOM ? 1 : room.bp.kind[y * ROOM + x]);
    const pts = guard.post.path.map((p) => [Math.floor(p.x), Math.floor(p.y)]);
    for (const [x, y] of pts) if (blocksFeet(local(x, y))) problems.push(`${guard.name}: waypoint on furniture at ${x - 1},${y - 1} in ${room.bp.id}`);
    const seen = new Set([pts[0][1] * ROOM + pts[0][0]]);
    const stack = [pts[0]];
    while (stack.length) {
      const [x, y] = stack.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (blocksFeet(local(nx, ny)) || seen.has(ny * ROOM + nx)) continue;
        seen.add(ny * ROOM + nx);
        stack.push([nx, ny]);
      }
    }
    for (const [x, y] of pts) if (!seen.has(y * ROOM + x)) problems.push(`${guard.name}: cannot reach waypoint ${x - 1},${y - 1} in ${room.bp.id}`);
  }
  return problems;
}

/** Everything known about a level without playing it. */
export function analyseHeist(level) {
  const problems = [];
  let state;
  try {
    state = createHeist(level);
  } catch (err) {
    return { ok: false, problems: [`cannot build: ${err.message}`] };
  }
  if (level.grid.length !== level.cols * level.rows) problems.push('grid size does not match');
  if (level.grid.filter((g) => g === null).length !== 1) problems.push('needs exactly one shaft');
  problems.push(...guardProblems(state));
  const w = state.house.width;
  const entry = gateTiles(state.house, state.gates[0]).map(([x, y]) => y * w + x);
  const exitTiles = gateTiles(state.house, state.gates[1]).map(([x, y]) => y * w + x);
  const maxBells = Math.max(16, level.bells.length * 4);
  const run = createHeist(level);
  const toTreasure = walkPhases(run, entry, (set) => set.has(treasureTile(run)), maxBells, 0);
  if (!toTreasure || toTreasure.error) {
    problems.push(toTreasure?.error ?? 'treasure never reachable');
    return { ok: false, problems };
  }
  const toExit = walkPhases(run, [treasureTile(run)], (set) => exitTiles.some((t) => set.has(t)), maxBells, toTreasure.bell);
  if (!toExit || toExit.error) {
    problems.push(toExit?.error ?? 'exit never reachable from the treasure');
    return { ok: false, problems };
  }
  return { ok: problems.length === 0, problems, treasureBell: toTreasure.bell, exitBells: toExit.bell };
}
