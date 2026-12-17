// BELLSHIFT: a stealth heist in a house whose rooms slide like a puzzle at every bell.
// Boot and the one loop: input is read each frame, the heist advances in fixed 1/60 s steps, and the
// screen paints what is there. Screens: title, campaign map, heist, pause, results.
//
// ?level=I-3 starts that heist at once; ?zoom=house starts in the whole-house view; ?shot=<name>
// stages a screenshot scene (see shots/).

import { createHeist, stepHeist, IDLE_INTENT } from './heist/heistSession.js';
import { LEVELS, LEVEL_BY_ID } from './levels/campaign.js';
import { paintHeistScene } from './render/heistScene.js';
import { computeLayout, toWorld } from './render/layout.js';
import { createCamera, followThief, stepZoom, toggleZoom } from './render/camera.js';
import { createInput } from './core/input.js';
import { loadProgress, recordResult } from './core/progressSave.js';
import { startAudio } from './audio/synthSounds.js';
import { createSoundDirector } from './audio/soundDirector.js';
import { paintTitleScreen } from './ui/titleScreen.js';
import { campaignHit, paintCampaignMap } from './ui/campaignMap.js';
import { paintResultsCard } from './ui/resultsCard.js';
import { paintPauseCard } from './ui/pauseCard.js';
import { stageShot } from './shots/stagedScenes.js';
import { autopilotIntent, createAutopilot } from './shots/autopilot.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  canvas.width = Math.max(960, Math.round(window.innerWidth));
  canvas.height = Math.max(600, Math.round(window.innerHeight));
}

const app = {
  screen: 'title',
  heist: null,
  level: null,
  view: { routes: false },
  camera: createCamera(['house', 'closeup'].includes(params.get('zoom')) ? params.get('zoom') : 'close'),
  campaignSelect: 0,
  time: 0,
  resultsShown: null,
};

function announce(text) {
  status.textContent = text;
}

function startLevel(level) {
  app.level = level;
  app.heist = createHeist(level);
  app.camera.x = null;
  app.camera.y = null;
  app.pilot = params.has('pilot') ? createAutopilot() : null;
  window.__heist = app.heist;
  app.screen = 'play';
  app.resultsShown = null;
  announce(`${level.name}. Steal ${level.treasure.name}.`);
}

function nextLevel() {
  const i = LEVELS.indexOf(app.level);
  return LEVELS[(i + 1) % LEVELS.length];
}

function runGame() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  loadProgress();
  const input = createInput(canvas);
  const sound = createSoundDirector();
  const jump = LEVEL_BY_ID[params.get('level') ?? ''];
  if (jump) startLevel(jump);
  let last = performance.now();
  let accumulator = 0;

  function intentFrom(presses, clicks, L) {
    const intent = { ...IDLE_INTENT };
    intent.mx = (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0);
    intent.my = (input.isDown('KeyS', 'ArrowDown') ? 1 : 0) - (input.isDown('KeyW', 'ArrowUp') ? 1 : 0);
    intent.sneak = input.isDown('ShiftLeft', 'ShiftRight');
    intent.run = input.isDown('Space');
    intent.interact = presses.includes('KeyE');
    const click = clicks.find((c) => c.button === 0 && c.x >= L.map.x && c.x < L.panel.x && c.y > L.map.y && c.y < L.map.y + L.map.h);
    if (click) intent.throwAt = toWorld(L, click.x, click.y);
    return intent;
  }

  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    app.time += dt;
    const presses = input.takePresses();
    const clicks = input.takeClicks();
    if ((presses.length || clicks.length) && startAudio()) {
      // Audio starts on the first key or click (browsers require a gesture).
    }

    if (app.screen === 'title') {
      if (presses.includes('Enter') || presses.includes('Space') || clicks.length) app.screen = 'campaign';
      // Behind the title, a real house of the campaign keeps turning: its bell, its rooms, its guards.
      if (!app.titleHouse) app.titleHouse = createHeist(LEVEL_BY_ID['II-5'] ?? LEVELS[0]);
      app.titleAcc = (app.titleAcc ?? 0) + dt;
      while (app.titleAcc >= STEP) {
        stepHeist(app.titleHouse, IDLE_INTENT, STEP);
        app.titleAcc -= STEP;
      }
      paintTitleScreen(ctx, canvas.width, canvas.height, app.time, app.titleHouse);
    } else if (app.screen === 'campaign') {
      const cols = 8;
      if (presses.includes('ArrowRight') || presses.includes('KeyD')) app.campaignSelect = Math.min(LEVELS.length - 1, app.campaignSelect + 1);
      if (presses.includes('ArrowLeft') || presses.includes('KeyA')) app.campaignSelect = Math.max(0, app.campaignSelect - 1);
      if (presses.includes('ArrowDown') || presses.includes('KeyS')) app.campaignSelect = Math.min(LEVELS.length - 1, app.campaignSelect + cols);
      if (presses.includes('ArrowUp') || presses.includes('KeyW')) app.campaignSelect = Math.max(0, app.campaignSelect - cols);
      const hit = clicks.length ? campaignHit(canvas.width, canvas.height, clicks[0].x, clicks[0].y) : -1;
      if (hit >= 0) {
        app.campaignSelect = hit;
        startLevel(LEVELS[hit]);
      } else if (presses.includes('Enter')) startLevel(LEVELS[app.campaignSelect]);
      else paintCampaignMap(ctx, canvas.width, canvas.height, app.campaignSelect, app.time);
    }

    if (app.screen === 'play' || app.screen === 'paused' || app.screen === 'results') {
      const heist = app.heist;
      if (app.screen === 'play' && presses.includes('KeyZ')) toggleZoom(app.camera);
      if (app.screen === 'play' && presses.includes('WheelUp')) stepZoom(app.camera, 1);
      if (app.screen === 'play' && presses.includes('WheelDown')) stepZoom(app.camera, -1);
      followThief(app.camera, heist, app.screen === 'play' ? dt : 0);
      // The results show the whole house, so the route replay can be read end to end.
      const L = computeLayout(canvas.width, canvas.height, heist.house, app.screen === 'results' ? null : app.camera);
      if (app.screen === 'play') {
        if (presses.includes('Escape') || presses.includes('KeyP')) app.screen = 'paused';
        if (presses.includes('KeyV')) app.view.routes = !app.view.routes;
        if (presses.includes('KeyR')) startLevel(app.level);
        let intent = intentFrom(presses, clicks, L);
        // One-shot actions wait for the next simulation step, so a fast display never drops a click.
        if (intent.interact) app.pendingInteract = true;
        if (intent.throwAt) app.pendingThrow = intent.throwAt;
        accumulator += dt;
        while (accumulator >= STEP && app.screen === 'play') {
          intent = { ...intent, interact: !!app.pendingInteract, throwAt: app.pendingThrow ?? null };
          app.pendingInteract = false;
          app.pendingThrow = null;
          if (app.pilot) intent = autopilotIntent(app.heist, app.pilot);
          const events = stepHeist(app.heist, intent, STEP);
          sound.play(app.heist, events);
          accumulator -= STEP;
          if (app.heist.status === 'escaped') {
            app.screen = 'results';
            app.resultsShown = recordResult(app.level.id, app.heist.result);
            announce(`Escaped with ${app.level.treasure.name}. Rating ${app.heist.result.rating}.`);
          }
        }
      } else if (app.screen === 'paused') {
        accumulator = 0;
        if (presses.includes('Escape') || presses.includes('KeyP') || presses.includes('Enter')) app.screen = 'play';
        if (presses.includes('KeyR')) startLevel(app.level);
        if (presses.includes('KeyQ')) app.screen = 'campaign';
      } else if (app.screen === 'results') {
        accumulator = 0;
        stepHeist(app.heist, IDLE_INTENT, dt);
        if (presses.includes('Enter') || presses.includes('KeyN')) startLevel(nextLevel());
        else if (presses.includes('KeyR')) startLevel(app.level);
        else if (presses.includes('KeyC') || presses.includes('Escape')) app.screen = 'campaign';
      }
      if (app.screen === 'play' || app.screen === 'paused' || app.screen === 'results') {
        paintHeistScene(ctx, L, app.heist, app.time, app.view);
        if (app.screen === 'paused') paintPauseCard(ctx, L);
        if (app.screen === 'results') paintResultsCard(ctx, L, app.heist, app.level, nextLevel());
        if (app.heist.status === 'caught') paintCaught(ctx, L, app.heist);
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function paintCaught(ctx2, L, heist) {
  ctx2.fillStyle = 'rgba(120,10,10,0.35)';
  ctx2.fillRect(L.map.x, L.map.y, L.map.w, L.map.h);
  ctx2.fillStyle = '#fff';
  ctx2.font = '900 44px "Palatino Linotype", Georgia, serif';
  ctx2.textAlign = 'center';
  ctx2.textBaseline = 'middle';
  ctx2.fillText(`CAUGHT BY ${String(heist.caughtBy).toUpperCase()}`, L.map.x + L.map.w / 2, L.map.y + L.map.h / 2);
  ctx2.textAlign = 'left';
}

const shot = params.get('shot');
if (shot) {
  fitCanvas();
  loadProgress();
  stageShot(shot, ctx, canvas).then(() => {
    window.__shotReady = true;
  });
} else {
  runGame();
}
