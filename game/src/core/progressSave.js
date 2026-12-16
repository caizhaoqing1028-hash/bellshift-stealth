// Campaign progress in localStorage: the best result of each heist (stars, time, rating), so the
// campaign map shows what is cleared and what is open. Storage that is off keeps it for this visit.

const KEY = 'bellshift.progress.v1';
let memory = {};

export function loadProgress() {
  try {
    const raw = window.localStorage.getItem(KEY);
    memory = raw ? JSON.parse(raw) : {};
  } catch {
    // Storage off (a private window): progress lasts this visit only.
  }
  return memory;
}

/** Keep the better of the old and new result for a heist. */
export function recordResult(levelId, result) {
  const old = memory[levelId];
  const better = !old || result.stars > old.stars || (result.stars === old.stars && result.time < old.time);
  if (better) memory[levelId] = { stars: result.stars, time: result.time, rating: result.rating };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // See loadProgress.
  }
  return memory[levelId];
}

export function progressOf(levelId) {
  return memory[levelId] ?? null;
}

/** For staged screenshots: show a campaign part-way through without touching real storage. */
export function setProgressForShow(entries) {
  memory = { ...entries };
}
