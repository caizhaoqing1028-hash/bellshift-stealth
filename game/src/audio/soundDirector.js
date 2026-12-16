// Turns a heist's events into sound: each footstep by its floor and how far away it is (guards'
// steps panned left or right so you can hear where they are), the clock ticking toward the bell,
// the bell, the slide, clinks, the alarm and the near-miss heartbeat.

import { sfx } from './synthSounds.js';
import { SLIDE_SECONDS, WARN_SECONDS } from '../world/bellSchedule.js';

const HEAR_GUARD_STEPS = 10;

export function createSoundDirector() {
  let lastTick = 0;
  return {
    play(state, events) {
      const thief = state.player;
      const panOf = (x) => Math.max(-1, Math.min(1, (x - thief.x) / 8));
      for (const e of events) {
        switch (e.type) {
          case 'noise':
            if (e.kind === 'step' && e.who === 'thief') sfx.step(e.mat, e.mode === 'run' ? 1 : e.mode === 'walk' ? 0.5 : 0.1, 0);
            break;
          case 'guardStep': {
            const d = Math.hypot(e.x - thief.x, e.y - thief.y);
            if (d < HEAR_GUARD_STEPS) sfx.guardStep(e.mat, 1 - d / HEAR_GUARD_STEPS, panOf(e.x));
            break;
          }
          case 'bellWarn':
            sfx.warnChime();
            break;
          case 'shut':
            sfx.doorsShut();
            break;
          case 'toll':
            sfx.houseBell();
            sfx.slideRumble(SLIDE_SECONDS);
            break;
          case 'throw':
            sfx.throwWhoosh();
            break;
          case 'suspect':
            sfx.suspect(panOf(state.guards[e.guard].x));
            break;
          case 'alarm':
            sfx.alarm();
            break;
          case 'nearMiss':
            sfx.nearMiss();
            break;
          case 'silver':
          case 'marblesTaken':
            sfx.silver();
            break;
          case 'treasure':
            sfx.treasure();
            break;
          case 'caught':
            sfx.caught();
            break;
          case 'escape':
            sfx.escape();
            break;
          case 'hide':
          case 'unhide':
            sfx.hide();
            break;
          case 'rope':
            sfx.rope();
            break;
          case 'snuff':
            sfx.snuff();
            break;
          case 'locked':
            sfx.locked();
            break;
          case 'bark':
            if (state.guards[e.guard].kind === 'hound') sfx.bark(panOf(state.guards[e.guard].x));
            break;
          default:
            break;
        }
        if (e.type === 'noise' && e.kind === 'clink') sfx.clink(panOf(e.x));
      }
      // The house clock: a tick each second, faster as the bell nears.
      const bell = state.bell;
      if (bell.phase === 'wait' && state.status === 'play') {
        const step = bell.timer <= WARN_SECONDS ? 0.5 : 1;
        const mark = Math.floor(bell.timer / step);
        if (mark !== lastTick) {
          lastTick = mark;
          sfx.tick(step < 1);
        }
      }
    },
  };
}
