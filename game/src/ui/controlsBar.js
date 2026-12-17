// The bar along the bottom: how to move on the left, the thief's four tools in the middle (each card
// lights up when it can be used right where you stand), the map keys and what the house sees of you on
// the right.

import { FONT_SANS } from '../render/housePainter.js';
import { BOTTOM_BAR } from '../render/layout.js';
import { thiefStatus } from '../render/actorPainter.js';
import { hidingPlaceNear } from '../player/hidingPlaces.js';
import { bellRopeNear } from '../items/bellRopes.js';
import { lampWithinReach } from '../world/lightAndShadow.js';

function keycap(ctx, x, cy, key, what) {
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
  return kw + 6 + ctx.measureText(what).width + 14;
}

// Small pictures of the tools, drawn about 22 px across around (x, y).
const ICONS = {
  marble(ctx, x, y) {
    ctx.fillStyle = '#7cd5ff';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(x - 3, y - 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
  },
  hide(ctx, x, y) {
    ctx.fillStyle = '#6b4428';
    ctx.beginPath();
    ctx.roundRect(x - 8, y - 10, 16, 20, 2);
    ctx.fill();
    ctx.strokeStyle = '#78f5c4';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = '#3a2414';
    ctx.beginPath();
    ctx.moveTo(x, y - 9);
    ctx.lineTo(x, y + 9);
    ctx.stroke();
    ctx.fillStyle = '#e8c27a';
    ctx.fillRect(x - 3, y - 1, 2, 3);
    ctx.fillRect(x + 1, y - 1, 2, 3);
  },
  rope(ctx, x, y) {
    ctx.strokeStyle = '#c9a27a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 11);
    ctx.lineTo(x, y + 1);
    ctx.stroke();
    ctx.fillStyle = '#ffd36a';
    ctx.beginPath();
    ctx.moveTo(x - 7, y + 8);
    ctx.quadraticCurveTo(x - 6, y - 1, x, y - 1);
    ctx.quadraticCurveTo(x + 6, y - 1, x + 7, y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y + 9, 2, 0, Math.PI * 2);
    ctx.fill();
  },
  snuff(ctx, x, y) {
    ctx.fillStyle = '#efe2c6';
    ctx.fillRect(x - 3, y - 2, 6, 12);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(x, y - 11);
    ctx.quadraticCurveTo(x + 5, y - 5, x, y - 3);
    ctx.quadraticCurveTo(x - 5, y - 5, x, y - 11);
    ctx.fill();
    ctx.strokeStyle = '#ff5a4a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 8);
    ctx.lineTo(x + 8, y - 8);
    ctx.stroke();
  },
};

function toolCard(ctx, x, cy, w, tool, ready) {
  ctx.fillStyle = ready ? 'rgba(46,92,74,0.95)' : '#1b2439';
  ctx.beginPath();
  ctx.roundRect(x, cy - 19, w, 38, 7);
  ctx.fill();
  ctx.strokeStyle = ready ? '#78f5c4' : 'rgba(201,162,76,0.55)';
  ctx.lineWidth = ready ? 2 : 1.2;
  ctx.stroke();
  ICONS[tool.icon](ctx, x + 18, cy);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff2d6';
  ctx.font = `800 12px ${FONT_SANS}`;
  ctx.fillText(tool.name, x + 34, cy - 7);
  ctx.fillStyle = ready ? '#c8ffe9' : '#bfa77a';
  ctx.font = `600 10.5px ${FONT_SANS}`;
  ctx.fillText(tool.how, x + 34, cy + 8);
}

export function paintControlsBar(ctx, L, state) {
  const y = L.ch - BOTTOM_BAR;
  ctx.fillStyle = '#111726';
  ctx.fillRect(0, y, L.cw, BOTTOM_BAR);
  ctx.fillStyle = '#c9a24c';
  ctx.fillRect(0, y, L.cw, 2);
  const cy = y + BOTTOM_BAR / 2 + 1;
  ctx.textBaseline = 'middle';
  let x = 12;
  for (const [key, what] of [['WASD', 'move'], ['SHIFT', 'sneak'], ['SPACE', 'run']]) x += keycap(ctx, x, cy, key, what);
  // The four tools, each lit when it can be used where the thief stands now.
  const thief = state.player;
  const near = state.status === 'play' && !thief.hiding;
  const tools = [
    { icon: 'marble', name: `MARBLES ×${thief.marbles}`, how: 'click: throw to lure', ready: near && thief.marbles > 0 },
    { icon: 'hide', name: 'HIDE  [E]', how: 'wardrobe · clock', ready: !!thief.hiding || (near && !!hidingPlaceNear(state, thief.x, thief.y)) },
    { icon: 'rope', name: 'BELL-ROPE  [E]', how: 'ring the bell now', ready: near && !!bellRopeNear(state, thief.x, thief.y) },
    { icon: 'snuff', name: 'SNUFF  [E]', how: 'put out a lamp', ready: near && !!lampWithinReach(state, thief.x, thief.y, 1.4) },
  ];
  const cardW = 134;
  x += 4;
  for (const tool of tools) {
    // A marble in hand is always ready; the card glows only for the place-bound tools.
    toolCard(ctx, x, cy, cardW, tool, tool.icon !== 'marble' && tool.ready);
    x += cardW + 6;
  }
  x += 6;
  for (const [key, what] of [['V', 'routes'], ['Z', L.closeup ? 'whole house' : L.close ? 'close-up' : 'close view']]) x += keycap(ctx, x, cy, key, what);
  const status = thiefStatus(state);
  ctx.textAlign = 'right';
  ctx.font = `800 13px ${FONT_SANS}`;
  ctx.fillStyle = { safe: '#7fffd4', danger: '#ff5a4a', warn: '#ffc04a', info: '#b9c6ff' }[status.tone];
  ctx.fillText(status.text, L.cw - 16, cy);
  ctx.textAlign = 'left';
}
