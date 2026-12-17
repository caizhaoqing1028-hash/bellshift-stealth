// Big moments, said big: NEAR MISS when a guard nearly had you, the alarm, the bell naming the room
// that slides, the treasure taken. Banners stack at the top of the house; a near miss also flashes
// the screen's edge amber and pins a callout over the thief saying how you got away; the alarm
// flashes it red and its banner opens huge.

import { pill, FONT_SANS, FONT_SERIF } from '../render/housePainter.js';
import { NEAR_MISS_WORDS } from '../guards/suspicionAndAlarm.js';
import { roomAtPoint } from '../world/slidingHouse.js';
import { claimLabel } from '../render/labelBoard.js';

export const NEAR_MISS_SECONDS = 2.6;

const KIND = {
  near: { bg: 'rgba(214,88,20,0.95)', fg: '#fff7e0', size: 1.25 },
  alarm: { bg: 'rgba(200,28,28,0.95)', fg: '#ffffff', size: 1.15 },
  bell: { bg: 'rgba(120,84,20,0.92)', fg: '#ffe7a8', size: 0.95 },
  good: { bg: 'rgba(24,120,74,0.95)', fg: '#eafff2', size: 1.05 },
  info: { bg: 'rgba(30,36,60,0.92)', fg: '#e8ecff', size: 0.95 },
};

/** The one rule of the game, always across the top of the house (on two lines over a narrow map). */
export function paintRuleRibbon(ctx, L) {
  const two = L.ribbonLines === 2;
  const lines = two
    ? ['EVERY BELL, ONE ROOM SLIDES INTO THE SHAFT,', 'WITH ITS GUARDS, ITS COVER AND YOU']
    : ['EVERY BELL, ONE ROOM SLIDES INTO THE SHAFT, WITH ITS GUARDS, ITS COVER AND YOU'];
  const size = two ? Math.max(13, Math.min(18, Math.floor(L.map.w / 36))) : Math.max(12, Math.min(17, Math.floor(L.map.w / 58)));
  ctx.font = `800 ${size}px ${FONT_SERIF}`;
  const w = Math.max(...lines.map((t) => ctx.measureText(t).width)) + 28;
  const lineH = size + 4;
  const h = lineH * lines.length + 8;
  const x = L.map.x + L.map.w / 2;
  const top = L.map.y + 4;
  ctx.fillStyle = 'rgba(30,20,10,0.9)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, top, w, h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe3a0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((t, i) => ctx.fillText(t, x, top + 4 + lineH * (i + 0.5) + 0.5));
}

/** Where the banner stack starts: just under the rule ribbon. */
function bannerTop(L) {
  return L.map.y + (L.ribbonLines === 2 ? 76 : 58);
}

const SPLASH_SECONDS = 1.6;

export function paintBanners(ctx, L, state) {
  let y = bannerTop(L);
  for (const b of state.banners) {
    const k = KIND[b.kind] ?? KIND.info;
    const fade = Math.min(1, b.t / 0.4) * Math.min(1, b.age / 0.15);
    ctx.globalAlpha = fade;
    const x = L.map.x + L.map.w / 2;
    if (b.splash && b.age < SPLASH_SECONDS) {
      // The alarm opens huge for a moment: one word you cannot miss, then the usual banner.
      const pop = 1 + 0.25 * Math.max(0, 1 - b.age / 0.2);
      const size = Math.round(Math.min(68, L.map.w / 11) * pop);
      const box = pill(ctx, b.splash, x, y + size * 0.45, `900 ${size}px ${FONT_SANS}`, '#ffffff', 'rgba(196,20,20,0.96)', 26, 10);
      const line = pill(ctx, b.text, x, y + size * 0.45 + box.h / 2 + 18, `900 17px ${FONT_SANS}`, '#ffffff', 'rgba(110,8,8,0.95)', 12, 5);
      pill(ctx, b.sub, x, y + size * 0.45 + box.h / 2 + 18 + line.h / 2 + 13, `700 13px ${FONT_SANS}`, '#ffffff', 'rgba(10,10,20,0.8)', 10, 3);
      ctx.globalAlpha = 1;
      y += box.h + line.h + 48;
      continue;
    }
    const size = Math.round(18 * k.size);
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

function paintEdgeFlash(ctx, L, rgb, strength) {
  if (strength <= 0) return;
  const cx = L.map.x + L.map.w / 2;
  const cy = L.map.y + L.map.h / 2;
  const g = ctx.createRadialGradient(cx, cy, Math.min(L.map.w, L.map.h) * 0.45, cx, cy, Math.max(L.map.w, L.map.h) * 0.72);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(1, `rgba(${rgb},${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(L.map.x, L.map.y, L.map.w, L.map.h);
}

/** Is the near-miss callout showing over the thief right now? (It replaces the YOU tag.) */
export function nearMissShowing(state) {
  const nm = state.lastNearMiss;
  if (!nm) return false;
  const age = state.time - nm.t;
  return age >= 0 && age <= NEAR_MISS_SECONDS;
}

/** The pinned NEAR MISS callout over the thief, how you got away, and the amber edge flash. */
export function paintNearMissMoment(ctx, L, state) {
  const alarm = state.lastAlarm;
  if (alarm) {
    const age = state.time - alarm.t;
    if (age >= 0 && age < 2.2) paintEdgeFlash(ctx, L, '255,30,20', 0.3 * Math.max(0, 1 - age / 2.2));
  }
  if (!nearMissShowing(state)) return;
  const nm = state.lastNearMiss;
  const age = state.time - nm.t;
  const s = L.s;
  const fade = Math.min(1, (NEAR_MISS_SECONDS - age) / 0.5);
  ctx.globalAlpha = fade;
  const x = L.ox + state.player.x * s;
  const y = L.oy + state.player.y * s;
  const words = NEAR_MISS_WORDS[nm.why] ?? NEAR_MISS_WORDS.sight;
  const big = Math.min(34, Math.max(18, Math.round(s * 1.15)));
  const small = Math.min(17, Math.max(12, Math.round(s * 0.62)));
  const room = roomAtPoint(state.house, state.player.x, state.player.y);
  const below = room && state.player.y - room.y < 5.6;
  const top = below ? y + s * 1.45 + big : y - s * 1.35;
  // The callout leans away from the guard who lost you, so his own tag stays readable.
  const guard = state.guards[nm.guard];
  const align = guard && guard.x > state.player.x + 0.5 ? 'right' : guard && guard.x < state.player.x - 0.5 ? 'left' : 'center';
  const ax = align === 'right' ? x + s * 0.9 : align === 'left' ? x - s * 0.9 : x;
  const text = `YOU · ${words.callout(nm.name.toUpperCase())}`;
  ctx.font = `900 ${small}px ${FONT_SANS}`;
  const tw = ctx.measureText(text).width + 16;
  const left = align === 'right' ? ax - tw : align === 'left' ? ax : ax - tw / 2;
  const shift = Math.max(L.map.x + 4 - left, Math.min(0, L.map.x + L.map.w - 4 - (left + tw)));
  const why = pill(ctx, text, ax + shift, top, `900 ${small}px ${FONT_SANS}`, '#fff7e0', 'rgba(150,50,6,0.95)', 8, 3, { align, claim: true });
  ctx.font = `900 ${big}px ${FONT_SERIF}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(40,10,0,0.92)';
  const ny = top - why.h / 2 - big * 0.62;
  const bigW = ctx.measureText('NEAR MISS!').width;
  const bigLeft = align === 'right' ? ax + shift - bigW : align === 'left' ? ax + shift : ax + shift - bigW / 2;
  claimLabel({ x: bigLeft, y: ny - big * 0.55, w: bigW, h: big * 1.1 });
  ctx.strokeText('NEAR MISS!', ax + shift, ny);
  ctx.fillStyle = '#ffb23a';
  ctx.fillText('NEAR MISS!', ax + shift, ny);
  ctx.textAlign = 'center';
  ctx.globalAlpha = 1;
  paintEdgeFlash(ctx, L, '255,120,20', 0.35 * Math.max(0, 1 - age / 0.9));
}
