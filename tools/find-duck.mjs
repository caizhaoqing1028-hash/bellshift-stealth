// Looks for the duck-behind-cover moment (playDuckCover in game/src/shots/coverScene.js): before
// each early bell, the thief stands in a guard's gaze with low furniture between them, is noticed,
// crouches, and the gaze stays on the spot finding nothing (a NEAR MISS: ducked behind cover) while
// the bell slides a room. Small houses (2x2, 3x2) score best, since the close view shows them whole;
// so does hiding inside the room that slides. Prints the best as ?shot=duck queries.
//
//   node tools/find-duck.mjs [--size 3x2,2x2,3x3] [--top 12]       (LEADS, BELLS in the environment)

import { LEVELS } from '../game/src/levels/campaign.js';
import { createHeist } from '../game/src/heist/heistSession.js';
import { T_FLOOR, T_LOW } from '../game/src/world/furnitureCover.js';
import { planSlide, spaceFor } from '../game/src/world/slidingHouse.js';
import { nextBellLetter } from '../game/src/world/bellSchedule.js';
import { clearSightLine, lowCoverBefore } from '../game/src/world/lineOfSight.js';
import { angleGap, LOW_COVER_REACH } from '../game/src/guards/visionCone.js';
import { playDuckCover, runToBell } from '../game/src/shots/coverScene.js';
import { computeLayout, onMap } from '../game/src/render/layout.js';
import { cameraAt } from '../game/src/render/camera.js';
import { gateCentre } from '../game/src/world/tileGrid.js';

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const sizes = new Set(opt('--size', '3x2,2x2,3x3').split(','));
const top = Number(opt('--top', 12));
const LEADS = (process.env.LEADS ?? '1.2,1.6,2.0,2.4,2.8,3.2').split(',').map(Number);
const BELLS = Number(process.env.BELLS ?? 8);
const STANDS = [0.6, 1.0, 1.4];
const SLIDE = Number(process.env.SLIDE ?? 0.45);
const SMALL_BONUS = Number(process.env.SMALL_BONUS ?? 2);
const COMPANY = Number(process.env.COMPANY ?? 0);
const SHIELD = Number(process.env.SHIELD ?? 0);
const EXIT = Number(process.env.EXIT ?? 0);
// A guard a few tiles off, so his sight line has room to be drawn before the cover stops it.
const FAR = Number(process.env.FAR ?? 0);
const levels = LEVELS.filter((l) => sizes.has(`${l.cols}x${l.rows}`));

/** Floor tiles in a guard's gaze right now with low furniture just in front of them. */
function duckTiles(state) {
  const space = spaceFor(state, false);
  const out = [];
  for (const guard of state.guards) {
    if (guard.riding) continue;
    const range = guard.type.range;
    for (let ty = 1; ty < state.house.height - 1; ty += 1) {
      for (let tx = 1; tx < state.house.width - 1; tx += 1) {
        if (space.kindAt(tx, ty) !== T_FLOOR) continue;
        const x = tx + 0.5;
        const y = ty + 0.5;
        const d = Math.hypot(x - guard.x, y - guard.y);
        if (d > range - 0.3 || d < 2.2) continue;
        if (angleGap(Math.atan2(y - guard.y, x - guard.x), guard.facing) > guard.type.half) continue;
        if (!clearSightLine(space.kindAt, guard.x, guard.y, x, y)) continue;
        if (!lowCoverBefore(space.kindAt, guard.x, guard.y, x, y, LOW_COVER_REACH)) continue;
        out.push([tx, ty]);
      }
    }
  }
  return out;
}

/** Tiles in the piece of low furniture that hides the thief from this guard (0 when none does). */
function shieldSize(state, guard) {
  const thief = state.player;
  const space = spaceFor(state, guard.riding);
  const d = Math.hypot(thief.x - guard.x, thief.y - guard.y);
  const steps = Math.max(1, Math.ceil(d / 0.2));
  let start = null;
  for (let i = 1; i < steps && !start; i += 1) {
    const t = i / steps;
    if (d * (1 - t) > LOW_COVER_REACH) continue;
    const lx = Math.floor(guard.x + (thief.x - guard.x) * t - space.ox);
    const ly = Math.floor(guard.y + (thief.y - guard.y) * t - space.oy);
    if (space.kindAt(lx, ly) === T_LOW) start = [lx, ly];
  }
  if (!start) return 0;
  const seen = new Set([start.join(',')]);
  const stack = [start];
  while (stack.length) {
    const [x, y] = stack.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${x + dx},${y + dy}`;
      if (seen.has(key) || space.kindAt(x + dx, y + dy) !== T_LOW) continue;
      seen.add(key);
      stack.push([x + dx, y + dy]);
    }
  }
  return seen.size;
}

const found = [];
for (const level of levels) {
  const small = level.cols * level.rows <= 6;
  for (const lead of LEADS) {
    const base = createHeist(level);
    for (let k = 0; k < BELLS; k += 1) {
      runToBell(base, k, lead);
      if (!planSlide(base.house, nextBellLetter(base.bell))) continue;
      for (const at of duckTiles(base)) {
        for (const standFor of STANDS) {
          if (standFor >= lead - 0.2) continue;
          const { state, seen } = playDuckCover(base, { at, standFor, slideAt: SLIDE });
          const near = seen.near;
          if (!near || near.why !== 'cover' || seen.alarm || seen.caught) continue;
          const w = state.guards[near.guard];
          const look = w.look ?? {};
          const onHim = look.inCone && look.why === 'cover' ? 3 : 0;
          // How big the furniture between them is: a sofa or a table reads as cover, a lone pot does not.
          const shield = shieldSize(state, w);
          const wary = w.suspicion >= 45 ? 1 : 0;
          const riding = state.player.riding ? 2 : 0;
          const apart = Math.hypot(w.x - state.player.x, w.y - state.player.y);
          // Guards near enough to share the close view (about 16 x 11 tiles round the thief), and
          // whether a room is sliding in that view.
          // What the game's own close camera would show, centred on the thief.
          const L = computeLayout(1280, 800, state.house, cameraAt(state.player.x, state.player.y));
          const inView = (x, y) => onMap(L, x, y, 20);
          const company = state.guards.filter((g) => inView(g.x, g.y)).length;
          const exitGate = gateCentre(state.house, state.gates[1]);
          const exitInView = onMap(L, exitGate.x, exitGate.y, 30) ? 1 : 0;
          const slideRoom = state.house.moving ? state.house.rooms[state.house.moving.room] : null;
          const slideInView = slideRoom && inView(slideRoom.x + 5, slideRoom.y + 5) ? 1 : 0;
          const score = onHim + wary + riding + (small ? SMALL_BONUS : 0) + (apart >= 3 && apart <= 6 ? 1 : 0) + (apart >= 4 && apart <= 7.5 ? FAR : 0) + Math.min(3, company - 1) * COMPANY + slideInView + Math.min(3, shield - 1) * SHIELD + exitInView * EXIT - Math.abs(near.pct - 70) / 20;
          found.push({ id: level.id, k, lead, at, standFor, guard: w.name, pct: near.pct, onHim: !!onHim, riding: !!riding, small, company, shield, exitInView, apart: Math.round(apart * 10) / 10, score });
        }
      }
    }
  }
  process.stderr.write(`${level.id}: ${found.length} ducks so far\n`);
}
found.sort((a, b) => b.score - a.score);
const perLevel = new Map();
for (const f of found) {
  const n = perLevel.get(f.id) ?? 0;
  if (n >= 3) continue;
  perLevel.set(f.id, n + 1);
  console.log(`?shot=duck&level=${f.id}&bell=${f.k}&lead=${f.lead}&at=${f.at}&stand=${f.standFor}&slide=${SLIDE}&routes=1  ${f.guard} ${f.pct}% · cone on you ${f.onHim} · riding ${f.riding} · guards in view ${f.company} · cover ${f.shield} tiles · exit in view ${!!f.exitInView} · ${f.apart} tiles off · score ${f.score.toFixed(1)}`);
  if ([...perLevel.values()].reduce((a, b) => a + b, 0) >= top) break;
}
console.log(`${found.length} candidates`);
