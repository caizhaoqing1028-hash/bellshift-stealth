// One heist from the gate in to the gate out: builds the house of a level, then runs a fixed step of
// the world. Each step the bell counts down and may slide a room (riders go with it), the thief acts,
// every guard looks, listens and moves, marbles land, loot is taken, and what happened is returned as
// events for the screen and the sound to show.

import { advanceSlide, createHouse, landSlide, planSlide, slideRoomIntoShaft, spaceFor } from '../world/slidingHouse.js';
import { SLIDE_SECONDS, bellLanded, createBell, hurryBell, nextBellLetter, stepBell } from '../world/bellSchedule.js';
import { castVisionCone } from '../guards/visionCone.js';
import { NEAR_MISS_WORDS, houseAlert, updateGuard } from '../guards/suspicionAndAlarm.js';
import { makeNoise } from '../guards/hearing.js';
import { guardFootsteps, thiefFootsteps } from '../player/footsteps.js';
import { throwMarble, updateMarbles } from '../items/marbles.js';
import { climbIn, climbOut, followHidingPlace, hidingPlaceNear } from '../player/hidingPlaces.js';
import { bellRopeNear, pullBellRope } from '../items/bellRopes.js';
import { collectPickups, placeTreasure, takePickups } from '../items/treasureAndSilver.js';
import { loadCheckpoint, saveCheckpoint } from './checkpoints.js';
import { scoreHeist } from './scoring.js';
import { TEMPLATE_BY_ID } from '../levels/roomTemplates.js';
import { ROOM, T_GATE } from '../world/furnitureCover.js';
import { buildTileGrid, evictFromShutDoor, gateCentre, gateTiles } from '../world/tileGrid.js';
import { parseGate } from '../world/doorways.js';
import { bakeLampPools, lampWithinReach, lightLevelAt, snuffLamp } from '../world/lightAndShadow.js';
import { createGuard } from '../guards/household.js';
import { createThief, moveThief } from '../player/thief.js';
import { createRng } from '../core/rng.js';

function seedOf(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function rebuildGrid(state) {
  state.gridCount = (state.gridCount ?? 0) + 1;
  state.grid = buildTileGrid(state.house, state.gates);
  state.grid.version = state.gridCount;
  // Doors just opened or shut: every gaze is recast at once, so no cone looks through a closed door.
  for (const guard of state.guards ?? []) castVisionCone(state, guard);
}

function buildWorld(state, level) {
  state.house = createHouse(level, TEMPLATE_BY_ID);
  state.gates = [
    { ...parseGate(level.entry, state.house), role: 'entry', code: level.entry },
    { ...parseGate(level.exit, state.house), role: 'exit', code: level.exit },
  ];
  for (const room of state.house.rooms) bakeLampPools(room);
  state.bell = createBell(level);
  rebuildGrid(state);
  const start = gateCentre(state.house, state.gates[0]);
  state.player = createThief(start.x, start.y, level.marbles ?? 3);
  state.guards = level.guards.map((spec, i) => createGuard(state, { type: spec[0], name: spec[1], room: spec[2], post: spec[3] }, i));
  state.treasure = placeTreasure(state, level);
  state.pickups = collectPickups(state);
}

export function createHeist(level) {
  const state = {
    level,
    rng: createRng(level.seed ?? seedOf(level.id)),
    time: 0,
    events: [],
    rings: [],
    banners: [],
    marbles: [],
    clinks: [],
    stats: { time: 0, alarms: 0, nearMisses: 0, caught: 0, silver: 0, silverTotal: 0, rides: 0 },
    status: 'play',
    statusTimer: 0,
    stirUntil: 0,
    alert: 0,
    result: null,
    checkpoint: null,
    caughtBy: null,
    lockedNoticeAt: -99,
  };
  buildWorld(state, level);
  state.stats.silverTotal = state.pickups.filter((p) => p.kind === 'silver').length;
  return state;
}

export function banner(state, text, kind = 'info', sub = '', splash = null) {
  state.banners.unshift({ text, sub, kind, splash, t: kind === 'near' ? 2.8 : splash ? 3.2 : 2.4, age: 0 });
  if (state.banners.length > 3) state.banners.length = 3;
}

function bodies(state) {
  return [state.player, ...state.guards];
}

function markRiders(state, room) {
  const inside = (b) => b.x >= room.x && b.y >= room.y && b.x < room.x + ROOM && b.y < room.y + ROOM;
  for (const body of bodies(state)) body.riding = inside(body);
  if (state.player.hiding && state.player.hiding.room === room.index) state.player.riding = true;
  if (state.player.riding) state.stats.rides += 1;
}

function evictAll(state) {
  for (const body of bodies(state)) {
    if (body === state.player && body.hiding) continue;
    evictFromShutDoor(body, spaceFor(state, body.riding));
  }
}

/** The bell and the slide it sets off. */
function turnTheHouse(state, dt) {
  const { house, bell } = state;
  if (house.moving) {
    const d = advanceSlide(house, dt, SLIDE_SECONDS);
    for (const body of bodies(state)) {
      if (!body.riding) continue;
      body.x += d.dx;
      body.y += d.dy;
    }
    followHidingPlace(state);
    if (d.landed) {
      const room = house.rooms[house.moving.room];
      landSlide(house);
      for (const body of bodies(state)) body.riding = false;
      bellLanded(bell);
      rebuildGrid(state);
      evictAll(state);
      state.events.push({ type: 'slideEnd', room: room.index });
    }
    return;
  }
  const mark = stepBell(bell, dt);
  if (mark === 'warn') {
    state.events.push({ type: 'bellWarn', letter: nextBellLetter(bell) });
  } else if (mark === 'shut') {
    const plan = planSlide(house, nextBellLetter(bell));
    if (plan) {
      house.closing = plan.room;
      rebuildGrid(state);
      evictAll(state);
      state.events.push({ type: 'shut', room: plan.room });
    }
  } else if (mark === 'toll') {
    const plan = planSlide(house, nextBellLetter(bell));
    if (!plan) {
      bellLanded(bell);
      return;
    }
    markRiders(state, house.rooms[plan.room]);
    slideRoomIntoShaft(house, plan);
    rebuildGrid(state);
    evictAll(state);
    state.events.push({ type: 'toll', room: plan.room, letter: plan.letter, arrow: plan.arrow });
  }
}

function interact(state) {
  const thief = state.player;
  if (thief.hiding) {
    climbOut(state);
    return;
  }
  const rope = bellRopeNear(state, thief.x, thief.y);
  if (rope && pullBellRope(state, rope)) {
    state.events.push({ type: 'bellWarn', letter: nextBellLetter(state.bell), early: true });
    return;
  }
  const place = hidingPlaceNear(state, thief.x, thief.y);
  if (place) {
    climbIn(state, place);
    return;
  }
  const lamp = lampWithinReach(state, thief.x, thief.y, 1.4);
  if (lamp) {
    snuffLamp(lamp.room, lamp.lamp);
    makeNoise(state, { x: thief.x, y: thief.y, r: 1.2, kind: 'snuff', riding: thief.riding });
    state.events.push({ type: 'snuff' });
  }
}

function actForThief(state, intent, dt) {
  const thief = state.player;
  followHidingPlace(state);
  const moved = moveThief(state, intent, dt);
  thiefFootsteps(state, moved);
  if (intent.interact) interact(state);
  if (intent.throwAt) throwMarble(state, intent.throwAt.x, intent.throwAt.y);
  thief.light = thief.hiding ? 0 : lightLevelAt(state, thief.x, thief.y);
}

/** The thief's route, a point every fifth of a second, marked where the house carried them. */
function recordTrail(state) {
  if (!state.trail) state.trail = [];
  if (state.time - (state.trailAt ?? -1) < 0.2) return;
  state.trailAt = state.time;
  const thief = state.player;
  state.trail.push({ x: thief.x, y: thief.y, riding: thief.riding, hiding: !!thief.hiding });
  if (state.trail.length > 3000) state.trail.shift();
}

function checkGates(state) {
  const thief = state.player;
  if (thief.hiding || thief.riding) return;
  const tx = Math.floor(thief.x);
  const ty = Math.floor(thief.y);
  if (state.grid.kind[ty * state.grid.w + tx] !== T_GATE) return;
  const exit = state.gates[1];
  const onExit = gateTiles(state.house, exit).some(([x, y]) => x === tx && y === ty);
  if (!onExit) return;
  if (thief.hasTreasure) {
    state.status = 'escaped';
    state.result = scoreHeist(state);
    state.events.push({ type: 'escape' });
  } else if (state.time - state.lockedNoticeAt > 3) {
    state.lockedNoticeAt = state.time;
    banner(state, 'THE GATE IS LOCKED', 'info', `Take ${state.level.treasure.name} first`);
    state.events.push({ type: 'locked' });
  }
}

function handleEvents(state) {
  for (const e of state.events) {
    if (e.type === 'alarm') {
      const guard = state.guards[e.guard];
      state.stats.alarms += 1;
      state.lastAlarm = { guard: e.guard, name: guard.name, rings: !!e.rings, t: state.time };
      // The alarm is heard: a bell-warden's house bell carries furthest, a hound's bark and a footman's
      // shout less far, and every guard in earshot comes to look.
      const call = e.rings ? { r: 10, kind: 'alarmBell' } : guard.kind === 'hound' ? { r: 6, kind: 'bark' } : { r: 5.5, kind: 'shout' };
      makeNoise(state, { x: guard.x, y: guard.y, ...call, riding: guard.riding });
      if (e.rings) {
        hurryBell(state.bell);
        banner(state, `${guard.name.toUpperCase()} RINGS THE HOUSE BELL`, 'alarm', 'The rooms shuffle faster · break his line of sight and hide', 'ALARM BELL!');
      } else {
        banner(state, `${guard.name.toUpperCase()} RAISES THE ALARM`, 'alarm', 'Break his line of sight and hide', 'ALARM!');
      }
    } else if (e.type === 'nearMiss') {
      const guard = state.guards[e.guard];
      state.stats.nearMisses += 1;
      state.stirUntil = state.time + 6;
      state.lastNearMiss = { ...e, name: guard.name, t: state.time };
      const words = NEAR_MISS_WORDS[e.why] ?? NEAR_MISS_WORDS.sight;
      banner(state, `NEAR MISS · ${guard.name.toUpperCase()} LOST YOU`, 'near', `${words.line} · the house stirs`);
    } else if (e.type === 'caught' && state.status === 'play') {
      state.status = 'caught';
      state.statusTimer = 1.9;
      state.stats.caught += 1;
      state.caughtBy = state.guards[e.guard].name;
    } else if (e.type === 'treasure') {
      saveCheckpoint(state);
      banner(state, `${e.name.toUpperCase()} TAKEN`, 'good', 'Checkpoint saved · now reach the exit gate');
    } else if (e.type === 'toll') {
      const room = state.house.rooms[e.room];
      banner(state, `BELL · ${room.bp.name.toUpperCase()} SLIDES ${e.arrow}`, 'bell');
    }
  }
}

function recoverFromCapture(state) {
  if (!loadCheckpoint(state)) {
    const keep = { ...state.stats };
    buildWorld(state, state.level);
    state.stats = { ...keep, silver: 0 };
  }
  state.marbles = [];
  state.graceUntil = state.time + 2.5;
  state.stirUntil = 0;
  rebuildGrid(state);
  for (const room of state.house.rooms) if (!room.lamps.every((l) => l.pool !== undefined)) bakeLampPools(room);
  state.status = 'play';
  banner(state, state.checkpoint ? 'BACK AT THE CHECKPOINT' : 'BACK AT THE GATE', 'info', 'The house remembers nothing');
}

function ageEffects(state, dt) {
  for (const ring of state.rings) ring.t += dt;
  state.rings = state.rings.filter((ring) => ring.t < 1.15);
  for (const b of state.banners) {
    b.t -= dt;
    b.age += dt;
  }
  state.banners = state.banners.filter((b) => b.t > 0);
}

/** Advance the heist by one fixed step; returns this step's events. */
export function stepHeist(state, intent, dt) {
  state.events = [];
  if (state.status === 'caught') {
    state.statusTimer -= dt;
    if (state.statusTimer <= 0) recoverFromCapture(state);
    ageEffects(state, dt);
    return state.events;
  }
  if (state.status !== 'play') {
    ageEffects(state, dt);
    return state.events;
  }
  state.time += dt;
  state.stats.time = state.time;
  turnTheHouse(state, dt);
  actForThief(state, intent, dt);
  recordTrail(state);
  for (const guard of state.guards) {
    updateGuard(state, guard, dt);
    guardFootsteps(state, guard);
  }
  updateMarbles(state, dt);
  takePickups(state);
  checkGates(state);
  handleEvents(state);
  state.alert = houseAlert(state);
  ageEffects(state, dt);
  return state.events;
}

export const IDLE_INTENT = { mx: 0, my: 0, sneak: false, run: false, interact: false, throwAt: null };
