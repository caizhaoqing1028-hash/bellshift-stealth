// Looks for the second screenshot's moment: the thief beside a hiding place throws a marble near a
// guard, steps in, and the guard walks over to the clatter, his gaze sweeping past the cupboard. For
// every heist, hiding place and guard nearby it tries a throw and keeps the clean ones.
//
//   node tools/find-lure.mjs [--only II-]

import { LEVELS } from '../game/src/levels/campaign.js';
import { createHeist, stepHeist } from '../game/src/heist/heistSession.js';
import { cloneHeistState } from '../game/src/heist/checkpoints.js';
import { createRng } from '../game/src/core/rng.js';
import { besideHidingPlace, playLure } from '../game/src/shots/lureScene.js';

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const HOLD = { mx: 0, my: 0, sneak: true, run: false, interact: false, throwAt: null };
const results = [];

for (const level of LEVELS) {
  if (only && !level.id.startsWith(only)) continue;
  const base = createHeist(level);
  for (let i = 0; i < 4 * 60; i += 1) stepHeist(base, HOLD, 1 / 60);
  for (const room of base.house.rooms) {
    room.bp.hides.forEach((spot, spotIndex) => {
      const sides = besideHidingPlace(room, spot);
      sides.forEach((side, sideIndex) => {
        for (const guard of base.guards) {
          const d = Math.hypot(guard.x - side.x, guard.y - side.y);
          if (d < 3 || d > 8) continue;
          // Throw so the clatter lands a step past the guard, away from the cupboard.
          const ux = (guard.x - side.x) / d;
          const uy = (guard.y - side.y) / d;
          const tx = guard.x + ux * 1.5;
          const ty = guard.y + uy * 1.5;
          const trial = cloneHeistState(base, createRng(9));
          if (trial.guards.some((g) => g.look && g.look.seen)) continue;
          const out = playLure(trial, room.index, spotIndex, sideIndex, tx, ty, 1.1);
          if (out.alarm || out.caught || !trial.player.hiding) continue;
          const g = trial.guards[guard.id];
          if (g.state !== 'investigate') continue;
          const near = Math.hypot(g.x - trial.player.x, g.y - trial.player.y);
          const score = (near < 4 ? 2 : 0) + (trial.guards.filter((x) => x.state === 'investigate').length === 1 ? 1 : 0) - Math.abs(near - 3) * 0.3;
          results.push({ id: level.id, room: room.bp.name, roomIndex: room.index, spotIndex, sideIndex, prop: spot.prop, guard: g.name, tx: tx.toFixed(2), ty: ty.toFixed(2), near: near.toFixed(1), score });
        }
      });
    });
  }
}
results.sort((a, b) => b.score - a.score);
for (const r of results.slice(0, 20)) {
  console.log(`${r.id} ${r.room}(${r.roomIndex}) ${r.prop} #${r.spotIndex} side ${r.sideIndex} -> throw at ${r.tx},${r.ty}: ${r.guard} investigates, ${r.near} tiles from the cupboard (score ${r.score.toFixed(1)})`);
}
console.log(`${results.length} candidates`);
