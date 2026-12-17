// Screenshot scenes behind ?shot=<name>: each one plays a real heist forward with the autopilot (or
// a few scripted moves) and paints it with the game's own renderer, so every screenshot is a true
// frame of the game. ?shot=play&level=II-7&t=30 shows any heist at any moment.

import { createHeist, stepHeist, IDLE_INTENT } from '../heist/heistSession.js';
import { LEVEL_BY_ID } from '../levels/campaign.js';
import { computeLayout } from '../render/layout.js';
import { cameraAt, cameraFocus } from '../render/camera.js';
import { paintHeistScene } from '../render/heistScene.js';
import { autopilotIntent, createAutopilot } from './autopilot.js';
import { paintCampaignMap } from '../ui/campaignMap.js';
import { paintTitleScreen } from '../ui/titleScreen.js';
import { paintResultsCard } from '../ui/resultsCard.js';
import { LEVELS } from '../levels/campaign.js';
import { cloneHeistState } from '../heist/checkpoints.js';
import { playLure } from './lureScene.js';
import { playBellCover, playDuckCover, runToBell } from './coverScene.js';
import { playAlarm, runFor } from './alarmScene.js';
import { recordResult } from '../core/progressSave.js';
import { createRng } from '../core/rng.js';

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
  const nums = (key, fallback) => (params.get(key) ?? fallback).split(',').map(Number);
  if (name === 'cover') {
    // ?shot=cover&level=IV-6&bell=2&lead=2.0&at=14,5&toss=30.5,12.5&delay=0.1&slide=0.5
    runToBell(state, Number(params.get('bell') ?? 0), Number(params.get('lead') ?? 1.7));
    const toss = params.has('toss') ? nums('toss', '0,0') : null;
    state = playBellCover(state, { at: nums('at', '5,5'), toss, throwDelay: Number(params.get('delay') ?? 0.1), slideAt: Number(params.get('slide') ?? 0.5) }).state;
  } else if (name === 'duck') {
    // ?shot=duck&level=I-4&bell=2&lead=2.1&at=12,5&stand=1&slide=0.45
    runToBell(state, Number(params.get('bell') ?? 0), Number(params.get('lead') ?? 2));
    state = playDuckCover(state, { at: nums('at', '5,5'), standFor: Number(params.get('stand') ?? 1), slideAt: Number(params.get('slide') ?? 0.45) }).state;
  } else if (name === 'results') {
    // Real progress first (as on the campaign map), so the card's campaign strip shows heists won.
    for (let i = 0; i < Number(params.get('played') ?? 0); i += 1) {
      const run = createHeist(LEVELS[i]);
      playForward(run, 400, (s) => s.status === 'escaped');
      if (run.status === 'escaped') recordResult(LEVELS[i].id, run.result);
    }
    playForward(state, 400, (s) => s.status === 'escaped', { ride: params.has('ride') });
    if (state.status === 'escaped') recordResult(level.id, state.result);
  } else if (name === 'alarm') {
    // ?shot=alarm&level=IV-6&at=5&guard=warden&pick=0&ahead=3&bolt=70&after=0.6
    runFor(state, Number(params.get('at') ?? 4));
    state = playAlarm(state, { kind: params.get('guard') ?? 'warden', pick: Number(params.get('pick') ?? 0), ahead: Number(params.get('ahead') ?? 3), after: Number(params.get('after') ?? 0.6), bolt: Number(params.get('bolt') ?? 101) }).state;
  } else if (name === 'lure') {
    for (let i = 0; i < 4 * 60; i += 1) stepHeist(state, HOLD, STEP);
    state = cloneHeistState(state, createRng(9));
    const [room, spot, side] = (params.get('at') ?? '0,0,0').split(',').map(Number);
    const [tx, ty] = (params.get('throw') ?? '5,5').split(',').map(Number);
    playLure(state, room, spot, side, tx, ty, Number(params.get('after') ?? 1.1));
  } else {
    playForward(state, Number(params.get('t') ?? 6));
  }
  // The camera of the game: close on the thief (as play shows it), nearer with &zoom=closeup, or the
  // whole house with &zoom=house.
  window.__shotState = state;
  const focus = cameraFocus(state);
  const camera = params.get('zoom') === 'house' || state.status === 'escaped' ? null : cameraAt(focus.x, focus.y, params.get('zoom') === 'closeup' ? 'closeup' : 'close');
  const L = computeLayout(w, h, state.house, camera);
  const view = { routes: params.has('routes') };
  await paintTwice(() => {
    paintHeistScene(ctx, L, state, state.time, view);
    if (state.status === 'escaped') paintResultsCard(ctx, L, state, level, LEVELS[(LEVELS.indexOf(level) + 1) % LEVELS.length]);
  });
}
