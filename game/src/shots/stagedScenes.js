// Screenshot scenes behind ?shot=<name>: each one plays a real heist forward with scripted moves
// and paints it with the game's own renderer, so every screenshot is a true frame of the game.

import { createHeist, stepHeist, IDLE_INTENT } from '../heist/heistSession.js';
import { LEVEL_BY_ID } from '../levels/campaign.js';
import { computeLayout } from '../render/layout.js';
import { paintHeistScene } from '../render/heistScene.js';

const STEP = 1 / 60;

function run(state, seconds, intent = IDLE_INTENT) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepHeist(state, intent, STEP);
}

export async function stageShot(name, ctx, canvas) {
  const level = LEVEL_BY_ID['I-3'];
  const state = createHeist(level);
  run(state, name === 'start' ? 0.1 : 4);
  const L = computeLayout(canvas.width, canvas.height, state.house);
  paintHeistScene(ctx, L, state, 4, { routes: false });
  await new Promise((resolve) => requestAnimationFrame(resolve));
  paintHeistScene(ctx, L, state, 4, { routes: false });
}
