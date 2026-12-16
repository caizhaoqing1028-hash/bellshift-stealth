// For each recipe of the campaign, tries seeds from its own upward until the house it builds is
// a good heist: solvable, needing at least the wing's number of bells (so the sliding rooms are the
// way through), not too many, and finished by the patient autopilot. Prints the first good seed.
//
//   node tools/find-seeds.mjs [--only II-] [--tries 200]

import { RECIPES } from '../game/src/levels/campaign.js';
import { buildHeistFromRecipe } from '../game/src/levels/heistGenerator.js';
import { analyseHeist } from './solvability.mjs';
import { createHeist, stepHeist } from '../game/src/heist/heistSession.js';
import { autopilotIntent, createAutopilot } from '../game/src/shots/autopilot.js';

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const tries = args.includes('--tries') ? Number(args[args.indexOf('--tries') + 1]) : 300;
const MIN_BELLS = [1, 2, 2, 2];
const MAX_BELLS = [4, 6, 7, 8];

function botRun(level, seconds) {
  const state = createHeist(level);
  const pilot = createAutopilot();
  const steps = seconds * 60;
  for (let i = 0; i < steps && state.status !== 'escaped'; i += 1) stepHeist(state, autopilotIntent(state, pilot), 1 / 60);
  return { escaped: state.status === 'escaped', time: state.time, ...state.stats };
}

for (const recipe of RECIPES) {
  if (only && !recipe.id.startsWith(only)) continue;
  let found = null;
  const why = { unsolvable: 0, tooFewBells: 0, tooManyBells: 0, botStuck: 0, botCaught: 0 };
  for (let seed = recipe.seed; seed < recipe.seed + tries && !found; seed += 1) {
    const level = buildHeistFromRecipe({ ...recipe, seed });
    const report = analyseHeist(level);
    if (!report.ok) {
      why.unsolvable += 1;
      continue;
    }
    const bells = report.treasureBell + report.exitBells;
    if (bells < (recipe.minBells ?? MIN_BELLS[recipe.wing])) {
      why.tooFewBells += 1;
      continue;
    }
    if (bells > MAX_BELLS[recipe.wing]) {
      why.tooManyBells += 1;
      continue;
    }
    const bot = botRun(level, 300);
    if (!bot.escaped) {
      why.botStuck += 1;
      continue;
    }
    if (bot.caught > (recipe.maxCaught ?? 2)) {
      why.botCaught += 1;
      continue;
    }
    found = { seed, report, bot, level };
  }
  if (!found) console.log(`${recipe.id}: nothing in ${tries} seeds from ${recipe.seed} ${JSON.stringify(why)}`);
  else {
    const { seed, report, bot, level } = found;
    console.log(`${recipe.id} use seed ${seed}: bells ${report.treasureBell}+${report.exitBells} (${level.loop} ${level.bells}) · bot ${bot.time.toFixed(0)}s caught ${bot.caught} alarms ${bot.alarms} near ${bot.nearMisses}`);
  }
}
