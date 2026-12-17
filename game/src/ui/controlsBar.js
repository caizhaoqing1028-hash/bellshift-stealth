// The controls along the bottom, as keycaps, with the marbles left and what the house sees of you.

import { FONT_SANS } from '../render/housePainter.js';
import { BOTTOM_BAR } from '../render/layout.js';
import { thiefStatus } from '../render/actorPainter.js';

export function paintControlsBar(ctx, L, state) {
  const y = L.ch - BOTTOM_BAR;
  ctx.fillStyle = '#17100b';
  ctx.fillRect(0, y, L.cw, BOTTOM_BAR);
  ctx.fillStyle = '#c9a24c';
  ctx.fillRect(0, y, L.cw, 2);
  const keys = [
    ['WASD', 'move'],
    ['SHIFT', 'sneak'],
    ['SPACE', 'run'],
    ['E', 'hide · rope · snuff'],
    ['CLICK', `throw marble ×${state.player.marbles}`],
    ['V', 'routes'],
    ['Z', L.close ? 'whole house' : 'close view'],
    ['R', 'restart'],
    ['ESC', 'pause'],
  ];
  let x = 14;
  const cy = y + BOTTOM_BAR / 2 + 1;
  ctx.textBaseline = 'middle';
  for (const [key, what] of keys) {
    ctx.font = `800 12px ${FONT_SANS}`;
    const kw = ctx.measureText(key).width + 14;
    ctx.fillStyle = '#efe2c6';
    ctx.beginPath();
    ctx.roundRect(x, cy - 12, kw, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#1a1008';
    ctx.textAlign = 'center';
    ctx.fillText(key, x + kw / 2, cy + 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9c39a';
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.fillText(what, x + kw + 6, cy);
    x += kw + 12 + ctx.measureText(what).width + 14;
  }
  const status = thiefStatus(state);
  ctx.textAlign = 'right';
  ctx.font = `800 13px ${FONT_SANS}`;
  ctx.fillStyle = { safe: '#7fffd4', danger: '#ff5a4a', warn: '#ffc04a', info: '#b9c6ff' }[status.tone];
  ctx.fillText(status.text, L.cw - 16, cy);
  ctx.textAlign = 'left';
}
