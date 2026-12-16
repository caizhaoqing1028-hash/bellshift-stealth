// The alarm for the second screenshot, played with the real rules: a guard on his round finds the
// thief standing in his gaze; his suspicion fills to 100%, he raises the alarm (a bell-warden rings
// the house bell, so the rooms shuffle faster), the guards who hear it come running, and the thief
// bolts with the autopilot's legs. tools/find-alarm.mjs picks the heist and the moment.

import { stepHeist } from '../heist/heistSession.js';
import { cloneHeistState } from '../heist/checkpoints.js';
import { createRng } from '../core/rng.js';
import { autopilotIntent, createAutopilot } from './autopilot.js';

const STEP = 1 / 60;
const WAIT = { mx: 0, my: 0, sneak: true, run: false, interact: false, throwAt: null };
const STAND = { ...WAIT, sneak: false };

/** Run a heist (the thief waiting at the gate) for `seconds`. */
export function runFor(state, seconds) {
  for (let i = 0; i < Math.round(seconds / STEP); i += 1) stepHeist(state, WAIT, STEP);
  return state;
}

/**
 * On a copy of the heist: stand the thief `ahead` tiles in front of the first guard of this kind
 * (or guard number `pick`), wait to be seen, bolt straight away from him once his suspicion passes
 * `bolt`, and after the alarm flee with the autopilot for `after` seconds.
 */
export function playAlarm(base, { kind = 'warden', pick = 0, ahead = 3, after = 0.6, bolt = 101 }) {
  const state = cloneHeistState(base, createRng(11));
  const seen = { alarm: null, caught: false, nearMisses: 0 };
  const guard = state.guards.filter((g) => g.kind === kind)[pick] ?? null;
  if (!guard || guard.riding) return { state, seen };
  const free = (x, y) => state.grid.kind[Math.floor(y) * state.grid.w + Math.floor(x)] === 0;
  let at = null;
  for (let d = ahead; d >= 1.2 && !at; d -= 0.4) {
    const x = guard.x + Math.cos(guard.facing) * d;
    const y = guard.y + Math.sin(guard.facing) * d;
    if (free(x, y)) at = { x, y };
  }
  if (!at) return { state, seen };
  state.player.x = at.x;
  state.player.y = at.y;
  const note = (events) => {
    for (const e of events) {
      if (e.type === 'alarm' && !seen.alarm) seen.alarm = e;
      if (e.type === 'caught') seen.caught = true;
      if (e.type === 'nearMiss') seen.nearMisses += 1;
    }
  };
  // Stand in his gaze until he comes to look (suspicion past the investigate mark), then make a run
  // for it across his light: he keeps you in sight as the meter fills, and raises the alarm.
  const away = (g) => {
    const a = Math.atan2(state.player.y - g.y, state.player.x - g.x);
    return { ...STAND, mx: Math.cos(a), my: Math.sin(a), run: true };
  };
  for (let i = 0; i < 6 * 60 && !seen.alarm; i += 1) note(stepHeist(state, guard.suspicion >= bolt ? away(guard) : STAND, STEP));
  if (!seen.alarm) return { state, seen };
  const pilot = createAutopilot();
  for (let i = 0; i < Math.round(after / STEP); i += 1) note(stepHeist(state, autopilotIntent(state, pilot, {}), STEP));
  return { state, seen };
}
