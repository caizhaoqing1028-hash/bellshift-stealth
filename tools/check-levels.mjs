// Proves every heist of the campaign can be done (see solvability.mjs) and prints how many bells
// each one needs: the treasure after bell n, the exit m bells later.
//
//   node tools/check-levels.mjs

import { LEVELS } from '../game/src/levels/campaign.js';
import { analyseHeist } from './solvability.mjs';

let failures = 0;
const ids = new Set();
for (const level of LEVELS) {
  const report = analyseHeist(level);
  if (ids.has(level.id)) report.problems.push('duplicate id');
  ids.add(level.id);
  if (!report.ok || report.problems.length) {
    failures += 1;
    console.log(`${level.id} ${level.name}: FAIL\n  - ${report.problems.join('\n  - ')}`);
  } else {
    console.log(`${level.id.padEnd(6)} ${level.name.padEnd(28)} ok  treasure after bell ${report.treasureBell}, exit ${report.exitBells} bells later · ${level.cols}x${level.rows} · ${level.guards.length} guards · loop ${level.bells}`);
  }
}
console.log(failures ? `${failures} heist(s) need work` : `all ${LEVELS.length} heists can be done`);
process.exitCode = failures ? 1 : 0;
