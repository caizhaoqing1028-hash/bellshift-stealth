// Looks for the cover's moment (game/src/shots/coverScene.js) in the heists of one size, in two passes.
//   1. Near miss: before each early bell, the thief crouches where a guard can see him across a
//      doorway of the room that bell slides: inside that room with the guard outside (the room
//      carries you away), or outside it with the guard inside (the room carries him away). Keep the
//      runs where the bell shuts the doors between them while he is suspicious but not yet sure (a
//      NEAR MISS) and nobody raises the alarm. Big cones facing the thief, one rider and a guard who
//      stays at his post score best.
//   2. Lure: for the best of those, also throw a marble at every reachable point of the house, and
//      keep the throws that send another guard walking to the CLINK while the near miss still happens.
// Prints the best moments as ?shot=cover queries for shots.json.
//
//   node tools/find-cover.mjs [--size 4x3] [--only IV-] [--top 12]   (LEADS, BELLS, SLIDE in the env)

import { LEVELS } from '../game/src/levels/campaign.js';
import { createHeist } from '../game/src/heist/heistSession.js';
import { ROOM, T_FLOOR } from '../game/src/world/furnitureCover.js';
import { planSlide, roomAtPoint, spaceFor } from '../game/src/world/slidingHouse.js';
import { nextBellLetter } from '../game/src/world/bellSchedule.js';
import { clearSightLine } from '../game/src/world/lineOfSight.js';
import { playBellCover, runToBell } from '../game/src/shots/coverScene.js';
import { angleGap } from '../game/src/guards/visionCone.js';

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const only = opt('--only', null);
const top = Number(opt('--top', 12));
const LEADS = (process.env.LEADS ?? '0.8,1.0,1.2,1.4,1.6,1.8,2.0,2.2,2.4,2.6,2.8,3.0,3.3,3.6,4.0').split(',').map(Number);
const BELLS = Number(process.env.BELLS ?? 9);
const SLIDE = Number(process.env.SLIDE ?? 0.5);
const DELAYS = (process.env.DELAYS ?? '0.1,0.5,0.9,1.3,1.7,2.1').split(',').map(Number);
const size = opt('--size', '4x3');
const levels = LEVELS.filter((l) => `${l.cols}x${l.rows}` === size && (!only || l.id.startsWith(only)));

const inRoom = (room, x, y) => x >= room.x && y >= room.y && x < room.x + ROOM && y < room.y + ROOM;

/** Floor tiles where a guard on the other side of the sliding room's walls could see the thief now. */
function candidateTiles(state, room) {
  const space = spaceFor(state, false);
  const tiles = [];
  for (let ty = 1; ty < state.house.height - 1; ty += 1) {
    for (let tx = 1; tx < state.house.width - 1; tx += 1) {
      if (space.kindAt(tx, ty) !== T_FLOOR) continue;
      const thiefInside = inRoom(room, tx, ty);
      for (const guard of state.guards) {
        if (inRoom(room, guard.x, guard.y) === thiefInside) continue;
        const d = Math.hypot(tx + 0.5 - guard.x, ty + 0.5 - guard.y);
        if (d > guard.type.range + 0.5 || d < 2) continue;
        if (!clearSightLine(space.kindAt, guard.x, guard.y, tx + 0.5, ty + 0.5)) continue;
        tiles.push([tx, ty]);
        break;
      }
    }
  }
  return tiles;
}

function nearMissScore(state, seen) {
  const { near, plan } = seen;
  if (!near || seen.alarm || seen.caught || !plan) return null;
  const watcher = state.guards[near.guard];
  if (!watcher.cone || watcher.riding === state.player.riding) return null;
  if (state.treasure.room === plan.room) return null;
  const riders = state.guards.filter((g) => g.riding && g !== watcher).length;
  const reach = watcher.cone.points.reduce((sum, p) => sum + p.d, 0) / watcher.cone.points.length;
  const toThief = angleGap(Math.atan2(state.player.y - watcher.y, state.player.x - watcher.x), watcher.facing);
  const apart = Math.hypot(watcher.x - state.player.x, watcher.y - state.player.y);
  const shut = near.why === 'doors' || near.why === 'slid' ? 2 : 0;
  const wary = watcher.state === 'suspicious' ? 1.5 : watcher.state === 'investigate' ? 0.5 : 0;
  const score = shut + Math.min(4, reach) + (toThief < 0.5 ? 2 : toThief < 1 ? 1 : 0) + Math.min(2, apart / 2.5) - riders * 2 + wary - Math.abs(near.pct - 62) / 12;
  return { score, watcher: watcher.id, name: watcher.name, pct: near.pct, why: near.why, reach, carried: state.player.riding ? 'thief' : 'guard', room: state.house.rooms[plan.room].bp.name };
}

function lureScore(state, watcherId, toss) {
  if (!roomAtPoint(state.house, toss[0], toss[1])) return null;
  let best = null;
  for (const guard of state.guards) {
    if (guard.id === watcherId || guard.riding) continue;
    if (guard.state !== 'investigate' || !guard.heardLast || guard.heardKind !== 'clink' || !guard.target) continue;
    const walk = Math.hypot(guard.target.x - guard.x, guard.target.y - guard.y);
    if (walk < 2) continue;
    const watcher = state.guards[watcherId];
    const apart = Math.hypot(guard.x - watcher.x, guard.y - watcher.y);
    const fromThief = Math.hypot(guard.x - state.player.x, guard.y - state.player.y);
    const score = Math.min(4, walk) + Math.min(2, apart / 3) + Math.min(2, fromThief / 4);
    if (!best || score > best.score) best = { score, lured: guard.name, walk };
  }
  return best;
}

const found = [];
let trials = 0;
for (const level of levels) {
  for (const lead of LEADS) {
    const base = createHeist(level);
    for (let k = 0; k < BELLS; k += 1) {
      runToBell(base, k, lead);
      const plan = planSlide(base.house, nextBellLetter(base.bell));
      if (!plan) continue;
      for (const at of candidateTiles(base, base.house.rooms[plan.room])) {
        trials += 1;
        const { state, seen } = playBellCover(base, { at, slideAt: SLIDE });
        const nm = nearMissScore(state, seen);
        if (nm) found.push({ id: level.id, lead, k, at, ...nm });
      }
    }
  }
  process.stderr.write(`${level.id}: ${found.length} near misses in ${trials} trials so far\n`);
}
found.sort((a, b) => b.score - a.score);
console.log('Near misses:');
for (const f of found.slice(0, top * 2)) {
  console.log(`  ?shot=cover&level=${f.id}&bell=${f.k}&lead=${f.lead}&at=${f.at}&slide=${SLIDE}  ${f.room} carries the ${f.carried} · ${f.name} ${f.pct}% (${f.why}), reach ${f.reach.toFixed(1)}, score ${f.score.toFixed(1)}`);
}

// Pass 2 tries the best moment of each distinct place, so one good doorway does not fill the list.
const seenPlace = new Set();
const shortlist = [];
for (const f of found) {
  const key = `${f.id}:${f.k}:${f.name}`;
  if (seenPlace.has(key)) continue;
  seenPlace.add(key);
  shortlist.push(f);
  if (shortlist.length >= top) break;
}
const lures = [];
for (const f of shortlist) {
  const level = LEVELS.find((l) => l.id === f.id);
  const base = runToBell(createHeist(level), f.k, f.lead);
  const tx0 = f.at[0] + 0.5;
  const ty0 = f.at[1] + 0.5;
  for (let ty = 1; ty < base.house.height - 1; ty += 1) {
    for (let tx = 1; tx < base.house.width - 1; tx += 1) {
      const toss = [tx + 0.5, ty + 0.5];
      const d = Math.hypot(toss[0] - tx0, toss[1] - ty0);
      if (d < 2.5 || d > 7.5) continue;
      for (const delay of DELAYS) {
        if (delay > f.lead - 0.6) continue;
        const { state, seen } = playBellCover(base, { at: f.at, toss, throwDelay: delay, slideAt: SLIDE });
        const nm = nearMissScore(state, seen);
        if (!nm || nm.watcher !== f.watcher) continue;
        const lure = lureScore(state, f.watcher, toss);
        if (!lure) continue;
        lures.push({ ...f, ...nm, toss, delay, ...lure, total: nm.score + lure.score });
      }
    }
  }
  process.stderr.write(`lures for ${f.id} bell ${f.k} at ${f.at}: ${lures.length} so far\n`);
}
lures.sort((a, b) => b.total - a.total);
console.log('Near miss + lure:');
for (const l of lures.slice(0, top * 2)) {
  console.log(`  ?shot=cover&level=${l.id}&bell=${l.k}&lead=${l.lead}&at=${l.at}&toss=${l.toss}&delay=${l.delay}&slide=${SLIDE}  ${l.room} carries the ${l.carried} · ${l.name} ${l.pct}% (${l.why}) · ${l.lured} walks ${l.walk.toFixed(1)} to the clink · total ${l.total.toFixed(1)}`);
}
