// Detection that gives you a chance to recover. Each guard keeps a suspicion meter: seeing the thief
// fills it (fast in lamplight and close up, slowly in the dark), and it drains when the thief is gone.
//   patrol -> suspicious (?) -> investigate -> search -> back to his round
//   ... and only at 100% -> ALARM (!), when he gives chase.
// Slipping out of sight while the meter is high is a NEAR MISS: flagged on screen, and it stirs the house.

import { castVisionCone, lookForThief } from './visionCone.js';
import { patrolPoints, turnToward, walkGuardToward } from './patrolRoutes.js';

export const SUSPECT_AT = 18;
export const INVESTIGATE_AT = 58;
export const NEAR_MISS_AT = 45;
const SEARCH_SECONDS = 3.6;
const ALARM_SEARCH_SECONDS = 5.5;
const WAYPOINT_PAUSE = 0.6;

function say(state, guard, mood) {
  const lines = guard.type.barks?.[mood];
  if (!lines) return;
  const text = lines[Math.floor(state.rng() * lines.length)];
  guard.bark = { text, t: 2.4, mood };
  state.events.push({ type: 'bark', guard: guard.id, mood, text });
}

function enter(state, guard, next) {
  if (guard.state === next) return;
  guard.state = next;
  guard.stateTimer = 0;
  guard.route = null;
  if (next === 'alarm') {
    guard.alarmedAt = state.time;
    guard.everAlarmed = true;
    say(state, guard, 'alarm');
    state.events.push({ type: 'alarm', guard: guard.id, x: guard.x, y: guard.y, rings: !!guard.type.ringsBell });
  } else if (next === 'suspicious') {
    say(state, guard, 'suspicious');
    state.events.push({ type: 'suspect', guard: guard.id });
  } else if (next === 'investigate') {
    say(state, guard, guard.heardLast ? 'hear' : 'investigate');
  } else if (next === 'search') {
    guard.searchFacing = guard.facing;
  }
}

/** How a near miss is told: the banner's line under it, and the short callout over the thief. */
export const NEAR_MISS_WORDS = {
  slid: { line: 'The bell slid your room out of his sight', callout: (n) => `THE ROOM SLID YOU OUT OF ${n}'S SIGHT` },
  doors: { line: 'The doors shut between you', callout: (n) => `THE DOORS SHUT ON ${n}` },
  cover: { line: 'You ducked behind cover', callout: (n) => `DUCKED BEHIND COVER FROM ${n}` },
  dark: { line: 'You slipped into the dark', callout: (n) => `SLIPPED INTO THE DARK FROM ${n}` },
  hid: { line: 'You hid just in time', callout: (n) => `HID FROM ${n} JUST IN TIME` },
  sight: { line: 'You broke his line of sight', callout: (n) => `OUT OF ${n}'S SIGHT` },
};

/** Why the guard lost you just now: the reason a near miss is named on screen. */
export function nearMissReason(state, guard, look) {
  if (look.why === 'hiding') return 'hid';
  if (look.why === 'cover') return 'cover';
  if (look.why === 'dark') return 'dark';
  if (guard.riding !== state.player.riding) return 'slid';
  if (state.house.closing >= 0) return 'doors';
  return 'sight';
}

function sentrySweep(guard, dt) {
  const sweep = guard.post.sweep;
  guard.sweepT += dt;
  if (!sweep) return guard.facing;
  const a0 = (sweep[0] * Math.PI) / 180;
  const a1 = (sweep[1] * Math.PI) / 180;
  if (Math.abs(a1 - a0) >= Math.PI * 2 - 0.01) return a0 + guard.sweepT * 0.55;
  const k = 0.5 - 0.5 * Math.cos(guard.sweepT * 0.95);
  return a0 + (a1 - a0) * k;
}

function patrolStep(state, guard, dt) {
  const points = patrolPoints(state, guard);
  const sentry = guard.type.sentry || points.length === 1 || guard.post.sweep;
  if (sentry) {
    const home = points[0];
    const at = walkGuardToward(state, guard, home, guard.type.hurry || 1.6, dt);
    if (at === true) guard.facing = turnToward(guard.facing, sentrySweep(guard, dt), 2.4, dt);
    else if (guard.facingGoal !== undefined) guard.facing = turnToward(guard.facing, guard.facingGoal, 6, dt);
    return;
  }
  if (guard.pause > 0) {
    guard.pause -= dt;
    const next = points[guard.waypoint % points.length];
    guard.facing = turnToward(guard.facing, Math.atan2(next.y - guard.y, next.x - guard.x), 3, dt);
    return;
  }
  const goal = points[guard.waypoint % points.length];
  const arrived = walkGuardToward(state, guard, goal, guard.type.walk, dt);
  if (arrived === true) {
    guard.waypoint = (guard.waypoint + 1) % points.length;
    guard.pause = WAYPOINT_PAUSE;
  } else if (guard.facingGoal !== undefined) {
    guard.facing = turnToward(guard.facing, guard.facingGoal, 5, dt);
  }
}

/** One guard's turn: look, listen, decide, move, and recast his cone. */
export function updateGuard(state, guard, dt) {
  const thief = state.player;
  guard.stateTimer += dt;
  if (guard.bark) {
    guard.bark.t -= dt;
    if (guard.bark.t <= 0) guard.bark = null;
  }
  if (guard.nearMissCooldown > 0) guard.nearMissCooldown -= dt;

  // Look (for a moment after a capture, the house has not yet noticed you are back).
  const look = lookForThief(state, guard);
  if (state.graceUntil > state.time) look.seen = false;
  guard.look = look;
  if (look.seen) {
    const closeness = 1 - Math.min(1, look.dist / guard.cone.range);
    let rate = (18 + 82 * closeness) * guard.type.eyes;
    if (!look.lit) rate *= 0.55;
    if (thief.mode === 'run') rate *= 1.35;
    if (guard.state !== 'patrol' && guard.state !== 'suspicious') rate *= 1.5;
    guard.suspicion = Math.min(100, guard.suspicion + rate * dt);
    guard.lastKnown = { x: thief.x, y: thief.y };
    guard.lastSeen = state.time;
  }
  if (guard.wasSeeing && !look.seen && guard.state !== 'alarm' && guard.suspicion >= NEAR_MISS_AT && guard.nearMissCooldown <= 0) {
    guard.nearMissCooldown = 4;
    state.events.push({ type: 'nearMiss', guard: guard.id, pct: Math.round(guard.suspicion), x: thief.x, y: thief.y, why: nearMissReason(state, guard, look) });
  }
  guard.wasSeeing = look.seen;
  guard.cooling = !look.seen && guard.suspicion > 1;
  guard.peak = Math.max(guard.peak, guard.suspicion);

  // Listen.
  const heard = guard.heard;
  guard.heard = null;
  if (heard && guard.state !== 'alarm') {
    const alarmCall = heard.kind === 'alarmBell' || heard.kind === 'shout';
    guard.suspicion = Math.max(guard.suspicion, alarmCall ? 62 : heard.kind === 'clink' || heard.kind === 'bark' ? 42 : 32);
    guard.target = { x: heard.x, y: heard.y };
    guard.heardLast = true;
    guard.heardKind = heard.kind;
    if (guard.state !== 'investigate') enter(state, guard, 'investigate');
    else guard.route = null;
  } else if (heard && guard.state === 'alarm' && state.time - (guard.lastSeen ?? -99) > 1.5) {
    guard.lastKnown = { x: heard.x, y: heard.y };
  }

  // Decide.
  if (guard.suspicion >= 100 && guard.state !== 'alarm') enter(state, guard, 'alarm');
  if (guard.riding) {
    // Riding a sliding room: he holds on and keeps looking.
    if (guard.state === 'patrol' && (guard.type.sentry || guard.post.sweep)) guard.facing = turnToward(guard.facing, sentrySweep(guard, dt), 2.4, dt);
    if (!look.seen) guard.suspicion = Math.max(0, guard.suspicion - 8 * dt);
    castVisionCone(state, guard);
    return;
  }

  switch (guard.state) {
    case 'patrol': {
      if (!look.seen) guard.suspicion = Math.max(0, guard.suspicion - 14 * dt);
      if (guard.suspicion >= INVESTIGATE_AT) {
        guard.target = { ...guard.lastKnown };
        guard.heardLast = false;
        enter(state, guard, 'investigate');
      } else if (guard.suspicion >= SUSPECT_AT) enter(state, guard, 'suspicious');
      else patrolStep(state, guard, dt);
      break;
    }
    case 'suspicious': {
      if (guard.lastKnown) guard.facing = turnToward(guard.facing, Math.atan2(guard.lastKnown.y - guard.y, guard.lastKnown.x - guard.x), 4, dt);
      if (!look.seen) guard.suspicion = Math.max(0, guard.suspicion - 11 * dt);
      if (guard.suspicion >= INVESTIGATE_AT) {
        guard.target = { ...guard.lastKnown };
        guard.heardLast = false;
        enter(state, guard, 'investigate');
      } else if (guard.suspicion < 5) {
        if (guard.peak >= NEAR_MISS_AT) say(state, guard, 'calm');
        guard.peak = 0;
        enter(state, guard, 'return');
      }
      break;
    }
    case 'investigate': {
      if (look.seen) guard.target = { ...guard.lastKnown };
      else guard.suspicion = Math.max(20, guard.suspicion - 4 * dt);
      const target = guard.target ?? guard.lastKnown;
      const result = target ? walkGuardToward(state, guard, target, guard.type.hurry, dt) : 'blocked';
      if (guard.facingGoal !== undefined && result === false) guard.facing = turnToward(guard.facing, guard.facingGoal, 6, dt);
      if (result === true || result === 'blocked' || guard.stateTimer > 9) {
        enter(state, guard, 'search');
        say(state, guard, 'search');
      }
      break;
    }
    case 'search': {
      const span = 1.25;
      guard.facing = (guard.searchFacing ?? guard.facing) + Math.sin(guard.stateTimer * 1.9) * span;
      if (look.seen && guard.suspicion >= INVESTIGATE_AT) {
        guard.target = { ...guard.lastKnown };
        enter(state, guard, 'investigate');
        break;
      }
      if (!look.seen) guard.suspicion = Math.max(0, guard.suspicion - 9 * dt);
      const limit = guard.everAlarmed && state.time - guard.alarmedAt < 12 ? ALARM_SEARCH_SECONDS : SEARCH_SECONDS;
      if (guard.stateTimer > limit) {
        if (guard.peak >= NEAR_MISS_AT) say(state, guard, 'calm');
        guard.peak = 0;
        guard.suspicion = Math.min(guard.suspicion, 15);
        enter(state, guard, 'return');
      }
      break;
    }
    case 'return': {
      if (!look.seen) guard.suspicion = Math.max(0, guard.suspicion - 14 * dt);
      if (guard.suspicion >= SUSPECT_AT) {
        enter(state, guard, 'suspicious');
        break;
      }
      const points = patrolPoints(state, guard);
      const goal = points[guard.waypoint % points.length];
      const result = walkGuardToward(state, guard, goal, guard.type.walk || 1.6, dt);
      if (guard.facingGoal !== undefined && result === false) guard.facing = turnToward(guard.facing, guard.facingGoal, 5, dt);
      if (result === true) enter(state, guard, 'patrol');
      else if (result === 'blocked') guard.facing += dt * 0.8;
      break;
    }
    case 'alarm': {
      if (look.seen) guard.lastKnown = { x: thief.x, y: thief.y };
      const target = guard.lastKnown;
      const result = walkGuardToward(state, guard, target, guard.type.chase, dt);
      if (guard.facingGoal !== undefined && result === false) guard.facing = turnToward(guard.facing, guard.facingGoal, 8, dt);
      const reach = Math.hypot(thief.x - guard.x, thief.y - guard.y);
      if (!thief.hiding && reach < 0.78 && guard.riding === thief.riding) {
        state.events.push({ type: 'caught', guard: guard.id });
      }
      if (thief.hiding && thief.hiding.seenEntering && Math.hypot(thief.x - guard.x, thief.y - guard.y) < 1.3) {
        state.events.push({ type: 'caught', guard: guard.id, cupboard: true });
      }
      const lost = state.time - (guard.lastSeen ?? 0);
      const homeRoom = state.house.rooms[guard.home];
      const leashed = guard.type.leash && Math.hypot(guard.x - (homeRoom.x + 5), guard.y - (homeRoom.y + 5)) > guard.type.leash;
      if ((lost > 2.5 && (result === true || result === 'blocked')) || lost > 8 || leashed) {
        guard.suspicion = 70;
        guard.peak = 70;
        enter(state, guard, 'search');
        say(state, guard, 'search');
      }
      break;
    }
    default:
      enter(state, guard, 'patrol');
  }
  castVisionCone(state, guard);
}

/** The house's mood, worst guard first: STILL, STIRRING, SEARCHING or ALARM. */
export function houseAlert(state) {
  let level = state.stirUntil > state.time ? 1 : 0;
  for (const guard of state.guards) {
    if (guard.state === 'alarm') return 3;
    if (guard.state === 'investigate' || guard.state === 'search') level = Math.max(level, 2);
    else if (guard.state === 'suspicious') level = Math.max(level, 1);
  }
  return level;
}

export const ALERT_NAMES = ['STILL', 'STIRRING', 'SEARCHING', 'ALARM BELL'];
