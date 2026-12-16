// Runs the autopilot thief through every heist (or one: --level I-3) for up to N seconds of game
// time and reports how it went: escaped or not, time, alarms, near misses, captures, bells rung.
// A heist the patient autopilot can finish is certainly finishable by a player.
//
//   node tools/smoke-test.mjs [--level I-3] [--seconds 240] [--verbose]

import { LEVELS } from '../game/src/levels/campaign.js';
import { createHeist, stepHeist } from '../game/src/heist/heistSession.js';
import { autopilotIntent, createAutopilot } from '../game/src/shots/autopilot.js';

const args = process.argv.slice(2);
const only = args.includes('--level') ? args[args.indexOf('--level') + 1] : null;
const seconds = args.includes('--seconds') ? Number(args[args.indexOf('--seconds') + 1]) : 240;
const verbose = args.includes('--verbose');
const STEP = 1 / 60;

let escaped = 0;
let total = 0;
for (const level of LEVELS) {
  if (only && level.id !== only) continue;
  total += 1;
  const state = createHeist(level);
  const pilot = createAutopilot();
  const counts = {};
  let steps = 0;
  const t0 = Date.now();
  while (state.status !== 'escaped' && steps < seconds / STEP) {
    const intent = autopilotIntent(state, pilot);
    const events = stepHeist(state, intent, STEP);
    for (const e of events) {
      counts[e.type] = (counts[e.type] ?? 0) + 1;
      if (verbose && ['alarm', 'nearMiss', 'caught', 'treasure', 'toll', 'escape'].includes(e.type)) {
        console.log(`  ${state.time.toFixed(1)}s ${e.type}${e.guard !== undefined ? ` ${state.guards[e.guard].name}` : ''}`);
      }
    }
    steps += 1;
  }
  const ms = Date.now() - t0;
  const ok = state.status === 'escaped';
  if (ok) escaped += 1;
  const s = state.stats;
  console.log(`${level.id.padEnd(5)} ${ok ? 'ESCAPED' : 'stuck  '} t=${state.time.toFixed(1)}s alarms=${s.alarms} near=${s.nearMisses} caught=${s.caught} bells=${state.bell.tolls} treasure=${state.player.hasTreasure ? 'yes' : 'no'} (${ms} ms)`);
}
console.log(`${escaped}/${total} escaped`);
