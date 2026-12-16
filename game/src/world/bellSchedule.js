// The bell board: the house turns on a fixed cycle of bells you can learn. Each bell names the room
// that will slide; the last seconds before it toll a warning (the room's doors shut), then the room
// slides. A bell-rope rings the next bell at once; a bell-warden's alarm makes the house hurry.

export const WARN_SECONDS = 2.6;
export const SHUT_SECONDS = 0.55;
export const SLIDE_SECONDS = 1.25;
export const HURRY_SECONDS = 14;

export function createBell(level) {
  const period = level.period ?? 9;
  return {
    moves: level.bells.split(''),
    index: 0,
    period,
    timer: level.firstBell ?? period,
    phase: 'wait',
    hurry: 0,
    tolls: 0,
  };
}

export function nextBellLetter(bell, ahead = 0) {
  return bell.moves[(bell.index + ahead) % bell.moves.length];
}

/** Count the bell down; returns 'warn', 'shut' or 'toll' when it crosses one of those marks. */
export function stepBell(bell, dt) {
  if (bell.phase === 'slide') return null;
  if (bell.hurry > 0) bell.hurry = Math.max(0, bell.hurry - dt);
  const before = bell.timer;
  bell.timer -= dt;
  if (before > WARN_SECONDS && bell.timer <= WARN_SECONDS) return 'warn';
  if (before > SHUT_SECONDS && bell.timer <= SHUT_SECONDS) return 'shut';
  if (bell.timer <= 0) {
    bell.phase = 'slide';
    bell.tolls += 1;
    return 'toll';
  }
  return null;
}

/** After a slide lands: the next bell on the board, sooner while the house is hurried. */
export function bellLanded(bell) {
  bell.index += 1;
  bell.phase = 'wait';
  bell.timer = bell.hurry > 0 ? Math.max(4, bell.period * 0.55) : bell.period;
}

/** A bell-rope: ring the next bell now (it still warns, briefly). */
export function ringBellEarly(bell) {
  if (bell.phase !== 'wait' || bell.timer <= 1.2) return false;
  bell.timer = 1.2;
  return true;
}

/** A bell-warden's alarm: the house shuffles faster for a while. */
export function hurryBell(bell) {
  bell.hurry = HURRY_SECONDS;
  if (bell.phase === 'wait' && bell.timer > 3) bell.timer = 3;
}

/** The next n bells, for the bell board. */
export function upcomingBells(bell, n) {
  const list = [];
  for (let i = 0; i < n; i += 1) list.push(nextBellLetter(bell, i));
  return list;
}
