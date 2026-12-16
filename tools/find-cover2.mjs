// Looks for the cover's "duck behind cover" moment (see game/src/shots/coverScene.js): before each of
// the first bells of each heist, for each guard not on a sliding room, tries every floor tile in his
// cone with low furniture just in front of it; the thief stands there, is noticed, ducks, and the
// guard's gaze stays on the spot as a room slides elsewhere. Prints the best moments.
//
//   node tools/find-cover2.mjs [--only II-]

import { LEVELS } from '../game/src/levels/campaign.js';
import { createHeist, stepHeist } from '../game/src/heist/heistSession.js';
import { cloneHeistState } from '../game/src/heist/checkpoints.js';
import { createRng } from '../game/src/core/rng.js';
import { spaceFor } from '../game/src/world/tileGrid.js';
import { clearSightLine, lowCoverBefore } from '../game/src/world/lineOfSight.js';
import { angleGap } from '../game/src/guards/visionCone.js';
import { blocksFeet } from '../game/src/world/furnitureCover.js';
import { hiddenInCone, playDuck } from '../game/src/shots/coverScene.js';

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const HOLD = { mx: 0, my: 0, sneak: true, run: false, interact: false, throwAt: null };
const results = [];

for (const level of LEVELS) {
  if (only && !level.id.startsWith(only)) continue;
  const state = createHeist(level);
  for (let k = 0; k < 4; k += 1) {
    for (const lead of [1.6, 2.2]) {
      while (!(state.bell.index === k && state.bell.phase === 'wait' && state.bell.timer <= lead + 0.9)) stepHeist(state, HOLD, 1 / 60);
      for (const guard of state.guards) {
        if (guard.state !== 'patrol' || !guard.cone) continue;
        const space = spaceFor(state, false);
        for (let ty = Math.floor(guard.y - 6); ty <= guard.y + 6; ty += 1) {
          for (let tx = Math.floor(guard.x - 6); tx <= guard.x + 6; tx += 1) {
            if (blocksFeet(space.kindAt(tx, ty))) continue;
            const x = tx + 0.5;
            const y = ty + 0.5;
            const d = Math.hypot(x - guard.x, y - guard.y);
            if (d < 2.4 || d > 5.5) continue;
            if (angleGap(Math.atan2(y - guard.y, x - guard.x), guard.facing) > guard.type.half * 0.8) continue;
            if (!clearSightLine(space.kindAt, guard.x, guard.y, x, y)) continue;
            if (!lowCoverBefore(space.kindAt, guard.x, guard.y, x, y, 1.35)) continue;
            const trial = cloneHeistState(state, createRng(13));
            const out = playDuck(trial, x, y, 0.75, 3.2, 0.35);
            if (!out.near || out.alarm || out.caught) continue;
            if (!trial.house.moving) continue;
            const g = trial.guards[guard.id];
            if (g.riding || trial.player.riding) continue;
            if (!hiddenInCone(trial, g)) continue;
            const score = -Math.abs(out.near.pct - 65) / 10 + (g.cone.range > 5 ? 1 : 0);
            results.push({ id: level.id, k, lead, x, y, guard: g.name, pct: out.near.pct, state: g.state, score });
          }
        }
      }
    }
  }
}
results.sort((a, b) => b.score - a.score);
for (const r of results.slice(0, 20)) console.log(`${r.id} bell ${r.k} lead ${r.lead} at ${r.x},${r.y}: ${r.guard} near miss ${r.pct}% (${r.state}) score ${r.score.toFixed(1)}`);
console.log(`${results.length} candidates`);
