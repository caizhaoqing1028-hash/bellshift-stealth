// Big moments, said big: NEAR MISS when a guard nearly had you, the alarm, the bell naming the room
// that slides, the treasure taken. Banners stack at the top of the house; a near miss also flashes
// the screen's edge amber and pins a callout over the thief for a moment.

import { pill, FONT_SANS, FONT_SERIF } from '../render/housePainter.js';

const KIND = {
  near: { bg: 'rgba(214,88,20,0.95)', fg: '#fff7e0', size: 1.25 },
  alarm: { bg: 'rgba(200,28,28,0.95)', fg: '#ffffff', size: 1.15 },
  bell: { bg: 'rgba(120,84,20,0.92)', fg: '#ffe7a8', size: 0.95 },
  good: { bg: 'rgba(24,120,74,0.95)', fg: '#eafff2', size: 1.05 },
  info: { bg: 'rgba(30,36,60,0.92)', fg: '#e8ecff', size: 0.95 },
};

/** The one rule of the game, always across the top of the house. */
export function paintRuleRibbon(ctx, L) {
  const text = 'EVERY BELL, ONE ROOM SLIDES INTO THE SHAFT, WITH ITS GUARDS, ITS COVER AND YOU';
  const size = Math.max(12, Math.min(17, Math.floor(L.map.w / 58)));
  pill(ctx, text, L.map.x + L.map.w / 2, L.map.y + 17, `800 ${size}px ${FONT_SERIF}`, '#ffe3a0', 'rgba(30,20,10,0.9)', 14, 5);
}

export function paintBanners(ctx, L, state) {
  let y = L.map.y + 58;
  for (const b of state.banners) {
    const k = KIND[b.kind] ?? KIND.info;
    const fade = Math.min(1, b.t / 0.4) * Math.min(1, b.age / 0.15);
    ctx.globalAlpha = fade;
    const size = Math.round(18 * k.size);
    const x = L.map.x + L.map.w / 2;
    const box = pill(ctx, b.text, x, y, `900 ${size}px ${FONT_SANS}`, k.fg, k.bg, 16, 7);
    if (b.sub) {
      pill(ctx, b.sub, x, y + box.h / 2 + 12, `600 13px ${FONT_SANS}`, '#ffffff', 'rgba(10,10,20,0.75)', 10, 3);
      y += 22;
    }
    ctx.globalAlpha = 1;
    y += box.h + 10;
  }
}

/** The heist's opening tip along the bottom of the house, fading after a few seconds. */
export function paintOpeningTip(ctx, L, state, tip) {
  const fade = Math.min(1, Math.max(0, (14 - state.time) / 2));
  if (fade <= 0 || !tip) return;
  ctx.globalAlpha = fade;
  pill(ctx, `TIP · ${tip}`, L.map.x + L.map.w / 2, L.map.y + L.map.h - 16, `700 13px ${FONT_SANS}`, '#1a1008', 'rgba(255,227,160,0.95)', 12, 5);
  ctx.globalAlpha = 1;
}

/** The pinned NEAR MISS callout over the thief and the amber edge flash. */
export function paintNearMissMoment(ctx, L, state) {
  const nm = state.lastNearMiss;
  if (!nm) return;
  const age = state.time - nm.t;
  if (age < 0 || age > 2.6) return;
  const s = L.s;
  const fade = Math.min(1, (2.6 - age) / 0.5);
  ctx.globalAlpha = fade;
  const x = L.ox + state.player.x * s;
  const y = L.oy + state.player.y * s;
  ctx.font = `900 ${Math.max(16, Math.round(s * 1.0))}px ${FONT_SERIF}`;
  const text = 'NEAR MISS';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(40,10,0,0.9)';
  ctx.strokeText(text, x, y - s * 2.0);
  ctx.fillStyle = '#ffb23a';
  ctx.fillText(text, x, y - s * 2.0);
  ctx.globalAlpha = 1;
  const edge = Math.max(0, 1 - age / 0.9);
  if (edge > 0) {
    const g = ctx.createRadialGradient(L.map.x + L.map.w / 2, L.map.y + L.map.h / 2, Math.min(L.map.w, L.map.h) * 0.35, L.map.x + L.map.w / 2, L.map.y + L.map.h / 2, Math.max(L.map.w, L.map.h) * 0.7);
    g.addColorStop(0, 'rgba(255,140,30,0)');
    g.addColorStop(1, `rgba(255,120,20,${0.35 * edge})`);
    ctx.fillStyle = g;
    ctx.fillRect(L.map.x, L.map.y, L.map.w, L.map.h);
  }
}
