// Looks for the cover's moment: a thief inside the room the next bell will slide, in a guard's gaze
// through an open doorway, whose suspicion climbs until the room's doors shut and the room slides
// away with the thief inside: a near miss the bell itself saves. Tries every floor tile of the moving
// room before each of the first bells of each heist, and prints the best few.
//
//   node tools/find-cover.mjs [--only II-] [--size 3x3]

import { LEVELS } from '../game/src/levels/campaign.js';
import { createHeist, stepHeist } from '../game/src/heist/heistSession.js';
import { cloneHeistState } from '../game/src/heist/checkpoints.js';
import { nextBellLetter } from '../game/src/world/bellSchedule.js';
import { planSlide } from '../game/src/world/slidingHouse.js';
import { ROOM, T_FLOOR } from '../game/src/world/furnitureCover.js';
import { createRng } from '../game/src/core/rng.js';

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const size = args.includes('--size') ? args[args.indexOf('--size') + 1] : null;
const LEAD = 1.7;
const STEP = 1 / 60;
const HOLD = { mx: 0, my: 0, sneak: true, run: false, interact: false, throwAt: null };

const results = [];
for (const level of LEVELS) {
  if (only && !level.id.startsWith(only)) continue;
  if (size && `${level.cols}x${level.rows}` !== size) continue;
  for (const lead of (process.env.LEADS ?? "1.4,1.7,2.0,2.3,2.6,2.9").split(",").map(Number)) {
  const state = createHeist(level);
  for (let k = 0; k < Number(process.env.BELLS ?? 6); k += 1) {
    while (!(state.bell.index === k && state.bell.phase === 'wait' && state.bell.timer <= lead)) stepHeist(state, HOLD, STEP);
    const plan = planSlide(state.house, nextBellLetter(state.bell));
    if (!plan) continue;
    const room = state.house.rooms[plan.room];
    for (let ly = 1; ly < ROOM - 1; ly += 1) {
      for (let lx = 1; lx < ROOM - 1; lx += 1) {
        if (room.bp.kind[ly * ROOM + lx] !== T_FLOOR) continue;
        const trial = cloneHeistState(state, createRng(5));
        trial.player.x = room.x + lx + 0.5;
        trial.player.y = room.y + ly + 0.5;
        let near = null;
        let alarm = false;
        let caught = false;
        for (let i = 0; i < 400; i += 1) {
          const events = stepHeist(trial, HOLD, STEP);
          for (const e of events) {
            if (e.type === 'nearMiss') near = e;
            if (e.type === 'alarm') alarm = true;
            if (e.type === 'caught') caught = true;
          }
          if (trial.house.moving && trial.house.moving.t >= 0.3) break;
        }
        if (!near || alarm || caught || !trial.player.riding) continue;
        const guard = trial.guards[near.guard];
        if (guard.riding) continue;
        if (trial.treasure.room === plan.room) continue;
        const otherRiders = trial.guards.filter((g) => g.riding).length;
        const toThief = Math.atan2(trial.player.y - guard.y, trial.player.x - guard.x);
        let gap = Math.abs(toThief - guard.facing) % (Math.PI * 2);
        if (gap > Math.PI) gap = Math.PI * 2 - gap;
        const facing = gap < 0.6 ? 2 : gap < 1.2 ? 1 : 0;
        const reach = guard.cone.points.reduce((sum, p) => sum + p.d, 0) / guard.cone.points.length;
        const centred = Math.min(lx, ly, 9 - lx, 9 - ly) >= 2 ? 1 : 0;
        const score = -Math.abs(near.pct - 68) / 10 + facing * 2 - otherRiders * 3 + (guard.state === 'suspicious' || guard.state === 'investigate' ? 1 : 0) + Math.min(3, reach) + centred;
        results.push({ id: level.id, k, lx, ly, lead, pct: near.pct, guard: guard.name, room: room.bp.name, state: guard.state, facing, otherRiders, reach: reach.toFixed(1), score });
      }
    }
  }
  }
}
results.sort((a, b) => b.score - a.score);
for (const r of results.slice(0, 25)) {
  console.log(`${r.id} bell ${r.k} lead ${r.lead} tile ${r.lx},${r.ly} in ${r.room}: near miss by ${r.guard} at ${r.pct}% (${r.state}, facing ${r.facing}, riders ${r.otherRiders}, reach ${r.reach}, score ${r.score.toFixed(1)})`);
}
console.log(`${results.length} candidate moments`);
