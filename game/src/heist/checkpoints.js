// Checkpoints and restarts. Taking the treasure saves the whole house as it stands (every room's
// slot, the bell's place on its board, every guard, the thief); being caught puts it all back.

import { cloneHouse } from '../world/slidingHouse.js';
import { cloneGuards } from '../guards/household.js';
import { cloneThief } from '../player/thief.js';
import { patrolPoints } from '../guards/patrolRoutes.js';

export function saveCheckpoint(state) {
  state.checkpoint = {
    house: cloneHouse(state.house),
    bell: { ...state.bell },
    guards: cloneGuards(state.guards),
    player: cloneThief(state.player),
    pickups: state.pickups.map((p) => ({ ...p })),
    treasure: { ...state.treasure },
    silver: state.stats.silver,
    time: state.time,
  };
  state.events.push({ type: 'checkpoint' });
}

/** A full copy of a running heist (used to try a moment several ways when staging screenshots). */
export function cloneHeistState(state, rng) {
  return {
    ...state,
    house: cloneHouse(state.house),
    bell: { ...state.bell },
    guards: cloneGuards(state.guards),
    player: cloneThief(state.player),
    pickups: state.pickups.map((p) => ({ ...p })),
    treasure: { ...state.treasure },
    stats: { ...state.stats },
    rings: [],
    banners: [],
    marbles: [],
    clinks: [],
    events: [],
    checkpoint: null,
    rng,
  };
}

/** Put the house back as the last checkpoint left it; false when there is none (start over). */
export function loadCheckpoint(state) {
  const cp = state.checkpoint;
  if (!cp) return false;
  state.house = cloneHouse(cp.house);
  state.bell = { ...cp.bell };
  state.guards = cloneGuards(cp.guards);
  // The household forgets: everyone is back on his round, calm.
  for (const guard of state.guards) {
    const points = patrolPoints(state, guard);
    const post = points[guard.waypoint % points.length];
    guard.x = post.x;
    guard.y = post.y;
    guard.riding = false;
    guard.suspicion = 0;
    guard.peak = 0;
    guard.state = 'patrol';
    guard.stateTimer = 0;
    guard.lastKnown = null;
    guard.target = null;
    guard.wasSeeing = false;
    guard.everAlarmed = false;
  }
  state.player = cloneThief(cp.player);
  state.pickups = cp.pickups.map((p) => ({ ...p }));
  state.treasure = { ...cp.treasure };
  state.stats.silver = cp.silver;
  return true;
}
