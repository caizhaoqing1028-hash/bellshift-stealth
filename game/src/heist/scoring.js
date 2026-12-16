// The tally at the gate: time, alarms raised, near misses, times caught, silver pocketed, and a
// rating from GHOST (never raised a single alarm, took every piece of silver) down to BUNGLER.

export function scoreHeist(state) {
  const s = state.stats;
  const clean = s.alarms === 0 && s.caught === 0;
  const allSilver = s.silver >= s.silverTotal;
  const fast = s.time <= state.level.par;
  let stars = 1;
  if (clean) stars += 1;
  if (allSilver || fast) stars += 1;
  let rating = 'BUNGLER';
  if (stars === 3 && s.nearMisses === 0 && allSilver) rating = 'GHOST';
  else if (stars === 3) rating = 'SHADOW';
  else if (stars === 2) rating = 'PROWLER';
  else if (s.caught === 0) rating = 'CUTPURSE';
  return {
    time: s.time,
    par: state.level.par,
    alarms: s.alarms,
    nearMisses: s.nearMisses,
    caught: s.caught,
    silver: s.silver,
    silverTotal: s.silverTotal,
    bells: state.bell.tolls,
    rides: s.rides ?? 0,
    stars,
    rating,
    clean,
    allSilver,
    fast,
  };
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
