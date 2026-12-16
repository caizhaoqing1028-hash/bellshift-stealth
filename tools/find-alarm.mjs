// Looks for the alarm screenshot's moment (game/src/shots/alarmScene.js): in the heists with
// bell-wardens, at several moments of each, the thief stands in a warden's gaze until he rings the
// house bell, then flees. Keeps clean runs (no capture, no earlier near miss) and scores the frame:
// other guards answering the alarm, a room sliding, the warden still on the thief but not on top.
// Prints the best as ?shot=alarm queries for shots.json.
//
//   node tools/find-alarm.mjs [--only IV-] [--top 10]

import { LEVELS } from '../game/src/levels/campaign.js';
import { createHeist } from '../game/src/heist/heistSession.js';
import { playAlarm, runFor } from '../game/src/shots/alarmScene.js';

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const only = opt('--only', 'IV-');
const top = Number(opt('--top', 10));
const levels = LEVELS.filter((l) => l.id.startsWith(only) && l.cols === 4);

const found = [];
for (const level of levels) {
  const wardens = level.guards.filter((g) => g[0] === 'warden').length;
  const base = createHeist(level);
  let clock = 0;
  for (const at of [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30]) {
    runFor(base, at - clock);
    clock = at;
    for (let pick = 0; pick < wardens; pick += 1) {
      for (const ahead of [2, 2.6, 3.2, 3.8, 4.4]) {
        for (const bolt of [60, 75, 90, 101]) {
        for (const after of [0.2, 0.4, 0.6, 0.8]) {
          const { state, seen } = playAlarm(base, { kind: 'warden', pick, ahead, after, bolt });
          if (!seen.alarm || !seen.alarm.rings || seen.caught || seen.nearMisses > 0) continue;
          const thief = state.player;
          if (thief.riding || thief.hiding || state.status !== 'play') continue;
          const warden = state.guards[seen.alarm.guard];
          const gap = Math.hypot(warden.x - thief.x, warden.y - thief.y);
          if (gap < 1.6) continue;
          const answering = state.guards.filter((g) => g !== warden && (g.state === 'alarm' || g.state === 'investigate')).length;
          const sliding = state.house.moving ? 1.5 : 0;
          const onHim = warden.look && warden.look.seen ? 1.5 : 0;
          const crowd = state.guards.filter((g) => g !== warden && Math.hypot(g.x - thief.x, g.y - thief.y) < 2).length;
          const room = gap >= 3 && gap <= 5.5 ? 2 : gap >= 2.4 ? 1 : 0;
          const score = Math.min(3, answering * 1.5) + sliding + onHim + room - crowd * 1.5;
          found.push({ id: level.id, at, pick, ahead, bolt, after, warden: warden.name, answering, sliding: !!state.house.moving, gap, score });
        }
        }
      }
    }
  }
  process.stderr.write(`${level.id}: ${found.length} clean alarms so far\n`);
}
found.sort((a, b) => b.score - a.score);
for (const f of found.slice(0, top)) {
  console.log(`?shot=alarm&level=${f.id}&at=${f.at}&guard=warden&pick=${f.pick}&ahead=${f.ahead}&bolt=${f.bolt}&after=${f.after}  ${f.warden} · ${f.answering} answering · sliding ${f.sliding} · gap ${f.gap.toFixed(1)} · score ${f.score.toFixed(1)}`);
}
