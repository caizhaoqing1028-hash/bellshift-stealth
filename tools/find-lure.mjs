// Looks for the hiding screenshot's moment (game/src/shots/lureScene.js): the thief beside a hiding
// place throws a marble past it, steps in, and a guard walks over to the clatter right past the
// cupboard, his cone sweeping over it while the thief stays HIDDEN. For every heist, hiding place and
// guard nearby it tries throws beyond the cupboard and several moments after, and scores the frame:
// the guard's cone on the hiding place, a long walk still to go to the CLINK, labels kept apart.
// Prints the best as ?shot=lure queries for shots.json.
//
//   node tools/find-lure.mjs [--only II-] [--top 12]

import { LEVELS } from '../game/src/levels/campaign.js';
import { GUARD_TYPES } from '../game/src/guards/guardTypes.js';
import { createHeist, stepHeist } from '../game/src/heist/heistSession.js';
import { cloneHeistState } from '../game/src/heist/checkpoints.js';
import { createRng } from '../game/src/core/rng.js';
import { besideHidingPlace, playLure } from '../game/src/shots/lureScene.js';
import { angleGap } from '../game/src/guards/visionCone.js';
import { clearSightLine } from '../game/src/world/lineOfSight.js';
import { spaceFor } from '../game/src/world/slidingHouse.js';
import { computeLayout, onMap } from '../game/src/render/layout.js';
import { cameraAt } from '../game/src/render/camera.js';
import { gateCentre } from '../game/src/world/tileGrid.js';

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const only = opt('--only', null);
const top = Number(opt('--top', 12));
const HOLD = { mx: 0, my: 0, sneak: true, run: false, interact: false, throwAt: null };
const AFTERS = [0.6, 0.9, 1.2, 1.5, 1.8, 2.2];
// Extra weight for the thief standing near the middle of the close view (not pressed to its edge
// where the camera meets the house wall), for the exit drawn in view, and against a hound (brown on
// brown is hard to see in a thumbnail).
const CENTRE = Number(process.env.CENTRE ?? 0);
const EXIT = Number(process.env.EXIT ?? 0);
const HOUND = Number(process.env.HOUND ?? 0);
const results = [];

/** Is the hidden thief inside this guard's cone right now (by angle, reach and a clear line)? */
function coneOnThief(state, guard) {
  const thief = state.player;
  const d = Math.hypot(thief.x - guard.x, thief.y - guard.y);
  if (d > guard.cone.range) return false;
  if (angleGap(Math.atan2(thief.y - guard.y, thief.x - guard.x), guard.facing) > guard.type.half) return false;
  // The hiding place itself blocks sight, so look at the floor just in front of it.
  const ex = thief.x + ((guard.x - thief.x) / d) * 0.8;
  const ey = thief.y + ((guard.y - thief.y) / d) * 0.8;
  const space = spaceFor(state, guard.riding);
  return clearSightLine(space.kindAt, guard.x - space.ox, guard.y - space.oy, ex - space.ox, ey - space.oy);
}

for (const level of LEVELS) {
  if (only && !level.id.startsWith(only)) continue;
  const base = createHeist(level);
  for (let i = 0; i < 4 * 60; i += 1) stepHeist(base, HOLD, 1 / 60);
  for (const room of base.house.rooms) {
    room.bp.hides.forEach((spot, spotIndex) => {
      besideHidingPlace(room, spot).forEach((side, sideIndex) => {
        for (const guard of base.guards) {
          const d = Math.hypot(guard.x - side.x, guard.y - side.y);
          if (d < 3 || d > 8) continue;
          // Throw past the cupboard, away from the guard, so his walk to the clatter goes by it.
          const ux = (side.x - guard.x) / d;
          const uy = (side.y - guard.y) / d;
          for (const past of [1.5, 2.5, 3.5]) {
            const tx = side.x + ux * past;
            const ty = side.y + uy * past;
            for (const after of AFTERS) {
              const trial = cloneHeistState(base, createRng(9));
              if (trial.guards.some((g) => g.look && g.look.seen)) continue;
              const out = playLure(trial, room.index, spotIndex, sideIndex, tx, ty, after);
              if (out.alarm || out.caught || !trial.player.hiding) continue;
              const g = trial.guards[guard.id];
              if (g.state !== 'investigate' || !g.heardLast || g.heardKind !== 'clink' || !g.target) continue;
              const walk = Math.hypot(g.target.x - g.x, g.target.y - g.y);
              const near = Math.hypot(g.x - trial.player.x, g.y - trial.player.y);
              const others = trial.guards.filter((x) => x.state === 'investigate' || x.state === 'alarm').length - 1;
              const onHim = coneOnThief(trial, g) ? 3 : 0;
              const L = computeLayout(1280, 800, trial.house, cameraAt(trial.player.x, trial.player.y));
              const sx = (L.ox + trial.player.x * L.s - L.map.x) / L.map.w;
              const sy = (L.oy + trial.player.y * L.s - L.map.y) / L.map.h;
              const centre = Math.max(0, 1 - Math.max(Math.abs(sx - 0.5) / 0.3, Math.abs(sy - 0.5) / 0.3));
              const exitGate = gateCentre(trial.house, trial.gates[1]);
              const exitInView = onMap(L, exitGate.x, exitGate.y, 30) ? 1 : 0;
              const hound = g.type === GUARD_TYPES.hound ? 1 : 0;
              const score = onHim + Math.min(3, walk) + (near >= 2.2 && near <= 5 ? 2 : 0) - others + centre * CENTRE + exitInView * EXIT - hound * HOUND;
              results.push({ id: level.id, room: room.bp.name, roomIndex: room.index, spotIndex, sideIndex, prop: spot.prop, guard: g.name, tx: tx.toFixed(2), ty: ty.toFixed(2), after, near, walk, onHim: !!onHim, centre, exitInView, hound, score });
            }
          }
        }
      });
    });
  }
  process.stderr.write(`${level.id}: ${results.length} so far\n`);
}
results.sort((a, b) => b.score - a.score);
// The best few of each heist, so one good cupboard does not fill the list.
const perLevel = new Map();
const shortlist = results.filter((r) => {
  const n = perLevel.get(r.id) ?? 0;
  perLevel.set(r.id, n + 1);
  return n < 2;
});
for (const r of shortlist.slice(0, top)) {
  console.log(`?shot=lure&level=${r.id}&at=${r.roomIndex},${r.spotIndex},${r.sideIndex}&throw=${r.tx},${r.ty}&routes=1&after=${r.after}  ${r.prop} in ${r.room}: ${r.guard} walks ${r.walk.toFixed(1)} more to the clink, ${r.near.toFixed(1)} from you, cone on you ${r.onHim}, centred ${r.centre.toFixed(2)}, exit in view ${!!r.exitInView}${r.hound ? ', hound' : ''} (score ${r.score.toFixed(1)})`);
}
console.log(`${results.length} candidates`);
