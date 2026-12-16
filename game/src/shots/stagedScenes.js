// Screenshot scenes behind ?shot=<name>: each one plays a real heist forward with the autopilot (or
// a few scripted moves) and paints it with the game's own renderer, so every screenshot is a true
// frame of the game. ?shot=play&level=II-7&t=30 shows any heist at any moment.

import { createHeist, stepHeist, IDLE_INTENT } from '../heist/heistSession.js';
import { LEVEL_BY_ID } from '../levels/campaign.js';
import { computeLayout } from '../render/layout.js';
import { paintHeistScene } from '../render/heistScene.js';
import { autopilotIntent, createAutopilot } from './autopilot.js';
import { paintCampaignMap } from '../ui/campaignMap.js';
import { paintTitleScreen } from '../ui/titleScreen.js';
import { paintResultsCard } from '../ui/resultsCard.js';
import { LEVELS } from '../levels/campaign.js';
import { planSlide } from '../world/slidingHouse.js';
import { cloneHeistState } from '../heist/checkpoints.js';
import { playLure } from './lureScene.js';
import { playDuck } from './coverScene.js';
import { recordResult } from '../core/progressSave.js';
import { createRng } from '../core/rng.js';
import { nextBellLetter } from '../world/bellSchedule.js';

const STEP = 1 / 60;

/** Play a heist forward with the autopilot until `until(state)` or `seconds` run out. */
export function playForward(state, seconds, until = null, options = {}) {
  const pilot = createAutopilot();
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const intent = options.idle ? IDLE_INTENT : autopilotIntent(state, pilot, options);
    stepHeist(state, intent, STEP);
    if (until && until(state)) return true;
  }
  return false;
}

const HOLD = { mx: 0, my: 0, sneak: true, run: false, interact: false, throwAt: null };

/**
 * The cover's moment: just before bell k, the thief crouches at a tile of the room that bell will
 * slide, in a guard's gaze through an open doorway. The guard's suspicion climbs, the room's doors
 * shut, and the bell slides the room away with the thief inside: a near miss the house itself saves.
 */
export function stageNearMiss(state, bell, [lx, ly], slideAt, lead = 1.7) {
  while (!(state.bell.index === bell && state.bell.phase === 'wait' && state.bell.timer <= lead)) stepHeist(state, HOLD, STEP);
  // The same copy tools/find-cover.mjs tries, so the moment it found is the moment shown.
  state = cloneHeistState(state, createRng(5));
  const plan = planSlide(state.house, nextBellLetter(state.bell));
  const room = state.house.rooms[plan.room];
  state.player.x = room.x + lx + 0.5;
  state.player.y = room.y + ly + 0.5;
  for (let i = 0; i < 600; i += 1) {
    stepHeist(state, HOLD, STEP);
    if (state.house.moving && state.house.moving.t >= slideAt) break;
  }
  return state;
}

/**
 * The alarm: the thief steps into a guard's gaze, in his light, and is seen; at 100% he raises the
 * alarm (a bell-warden rings the house bell and the rooms shuffle faster), and the thief runs for it.
 */
export function stageAlarm(state, kind, ahead, after) {
  for (let i = 0; i < 4 * 60; i += 1) stepHeist(state, HOLD, STEP);
  state = cloneHeistState(state, createRng(11));
  const guard = state.guards.find((g) => g.kind === kind) ?? state.guards[0];
  const space = (x, y) => state.grid.kind[Math.floor(y) * state.grid.w + Math.floor(x)];
  let at = null;
  for (let d = ahead; d >= 1.2 && !at; d -= 0.4) {
    const x = guard.x + Math.cos(guard.facing) * d;
    const y = guard.y + Math.sin(guard.facing) * d;
    if (space(x, y) === 0) at = { x, y };
  }
  if (at) {
    state.player.x = at.x;
    state.player.y = at.y;
  }
  let alarmed = false;
  for (let i = 0; i < 6 * 60 && !alarmed; i += 1) {
    for (const e of stepHeist(state, { ...HOLD, sneak: false }, STEP)) if (e.type === 'alarm') alarmed = true;
  }
  playForward(state, after);
  return state;
}

async function paintTwice(paint) {
  paint();
  await new Promise((resolve) => requestAnimationFrame(resolve));
  paint();
}

export async function stageShot(name, ctx, canvas) {
  const params = new URLSearchParams(window.location.search);
  const w = canvas.width;
  const h = canvas.height;
  if (name === 'title') {
    const backdrop = createHeist(LEVEL_BY_ID['II-5'] ?? LEVELS[0]);
    playForward(backdrop, Number(params.get('t') ?? 8.5), null, { idle: true });
    await paintTwice(() => paintTitleScreen(ctx, w, h, 2.3, backdrop));
    return;
  }
  if (name === 'campaign') {
    // Real progress: the autopilot plays the first heists for real and the map shows its results.
    const played = Number(params.get('played') ?? 0);
    for (let i = 0; i < played; i += 1) {
      const run = createHeist(LEVELS[i]);
      playForward(run, 400, (s) => s.status === 'escaped');
      if (run.status === 'escaped') recordResult(LEVELS[i].id, run.result);
    }
    await paintTwice(() => paintCampaignMap(ctx, w, h, Number(params.get('sel') ?? played), 1));
    return;
  }
  const level = LEVEL_BY_ID[params.get('level') ?? 'I-5'] ?? LEVELS[0];
  let state = createHeist(level);
  if (name === 'nearmiss') {
    state = stageNearMiss(state, Number(params.get('bell') ?? 0), (params.get('tile') ?? '4,4').split(',').map(Number), Number(params.get('slide') ?? 0.45), Number(params.get('lead') ?? 1.7));
  } else if (name === 'duck') {
    const bell = Number(params.get('bell') ?? 0);
    const lead = Number(params.get('lead') ?? 1.6);
    while (!(state.bell.index === bell && state.bell.phase === 'wait' && state.bell.timer <= lead + 0.9)) stepHeist(state, HOLD, STEP);
    state = cloneHeistState(state, createRng(13));
    const [x, y] = (params.get('at') ?? '5,5').split(',').map(Number);
    playDuck(state, x, y, 0.75, 3.2, Number(params.get('slide') ?? 0.35));
  } else if (name === 'results') {
    playForward(state, 400, (s) => s.status === 'escaped', { ride: params.has('ride') });
  } else if (name === 'alarm') {
    state = stageAlarm(state, params.get('guard') ?? 'warden', Number(params.get('ahead') ?? 3), Number(params.get('after') ?? 1.2));
  } else if (name === 'lure') {
    for (let i = 0; i < 4 * 60; i += 1) stepHeist(state, HOLD, STEP);
    state = cloneHeistState(state, createRng(9));
    const [room, spot, side] = (params.get('at') ?? '0,0,0').split(',').map(Number);
    const [tx, ty] = (params.get('throw') ?? '5,5').split(',').map(Number);
    playLure(state, room, spot, side, tx, ty, Number(params.get('after') ?? 1.1));
  } else {
    playForward(state, Number(params.get('t') ?? 6));
  }
  const L = computeLayout(w, h, state.house);
  const view = { routes: params.has('routes') };
  await paintTwice(() => {
    paintHeistScene(ctx, L, state, state.time, view);
    if (state.status === 'escaped') paintResultsCard(ctx, L, state, level, LEVELS[(LEVELS.indexOf(level) + 1) % LEVELS.length]);
  });
}
