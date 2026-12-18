// Big moments, said big: NEAR MISS when a guard nearly had you, the alarm, the bell naming the room
// that slides, the treasure taken. Banners stack at the top of the house; a near miss also flashes
// the screen's edge amber and pins a callout over the thief saying how you got away; the alarm
// flashes it red and its banner opens huge.

import { pill, FONT_SANS, FONT_SERIF } from '../render/housePainter.js';
import { RULE_STRIP, TOP_BAR } from '../render/layout.js';
import { NEAR_MISS_WORDS } from '../guards/suspicionAndAlarm.js';
import { roomAtPoint } from '../world/slidingHouse.js';
import { claimLabel, labelFree, labelOverlap } from '../render/labelBoard.js';

export const NEAR_MISS_SECONDS = 2.6;

const KIND = {
  near: { bg: 'rgba(214,88,20,0.95)', fg: '#fff7e0', size: 1.25 },
  alarm: { bg: 'rgba(200,28,28,0.95)', fg: '#ffffff', size: 1.15 },
  bell: { bg: 'rgba(120,84,20,0.92)', fg: '#ffe7a8', size: 0.95 },
  good: { bg: 'rgba(24,120,74,0.95)', fg: '#eafff2', size: 1.05 },
  info: { bg: 'rgba(30,36,60,0.92)', fg: '#e8ecff', size: 0.95 },
};

// What the whole game holds, under its rule: every heist is checked solvable by tools/check-levels.mjs.
export const HOUSE_COUNTS = '32 HEISTS · 4 FLOORS · 30 ROOMS · 4 KINDS OF CLOCKWORK GUARD · 4 TOOLS · EVERY HEIST PROVEN SOLVABLE';

function fitFont(ctx, text, weight, size, min, family, room) {
  ctx.font = `${weight} ${size}px ${family}`;
  while (size > min && ctx.measureText(text).width > room) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${family}`;
  }
}

/** The one rule of the game, always on screen on a parchment ribbon under the top bar, and under it
 * what the game holds. */
export function paintRuleRibbon(ctx, L) {
  const y = TOP_BAR;
  const g = ctx.createLinearGradient(0, y, 0, y + RULE_STRIP);
  g.addColorStop(0, '#f6e8c6');
  g.addColorStop(1, '#e4cd9c');
  ctx.fillStyle = g;
  ctx.fillRect(0, y, L.cw, RULE_STRIP);
  ctx.fillStyle = '#8a6a2c';
  ctx.fillRect(0, y + RULE_STRIP - 2, L.cw, 2);
  const text = 'EVERY BELL, ONE ROOM SLIDES INTO THE SHAFT, WITH ITS GUARDS, ITS COVER AND YOU';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(ctx, text, 800, 22, 13, FONT_SERIF, L.cw - 40);
  ctx.fillStyle = '#2a170b';
  ctx.fillText(text, L.cw / 2, y + 18);
  fitFont(ctx, HOUSE_COUNTS, 800, 13, 9, FONT_SANS, L.cw - 40);
  ctx.fillStyle = '#9a3412';
  ctx.fillText(HOUSE_COUNTS, L.cw / 2, y + 38);
}

/** Where the banner stack starts: just under the rule ribbon. */
function bannerTop(L) {
  return L.map.y + 26;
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

function paintEdgeFlash(ctx, L, rgb, strength) {
  if (strength <= 0) return;
  const cx = L.map.x + L.map.w / 2;
  const cy = L.map.y + L.map.h / 2;
  const g = ctx.createRadialGradient(cx, cy, Math.min(L.map.w, L.map.h) * 0.55, cx, cy, Math.max(L.map.w, L.map.h) * 0.72);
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
    if (age >= 0 && age < 2.2) paintEdgeFlash(ctx, L, '255,30,20', 0.18 * Math.max(0, 1 - age / 2.2));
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
  const big = Math.min(28, Math.max(18, Math.round(s * 0.95)));
  const small = Math.min(15, Math.max(12, Math.round(s * 0.55)));
  // The callout leans away from the guard who lost you, so his own tag stays readable, and sits above
  // you or below you, wherever no other label (a room plate, the slide's own words) already is.
  const guard = state.guards[nm.guard];
  const lean = guard && guard.x > state.player.x + 0.5 ? 'right' : guard && guard.x < state.player.x - 0.5 ? 'left' : 'center';
  const text = `YOU · ${words.callout(nm.name.toUpperCase())}`;
  ctx.font = `900 ${small}px ${FONT_SANS}`;
  const tw = ctx.measureText(text).width + 16;
  ctx.font = `900 ${big}px ${FONT_SERIF}`;
  const bigW = ctx.measureText('NEAR MISS!').width;
  const blockW = Math.max(tw, bigW);
  const ph = small + 6;
  const bh = big * 1.1;
  const blockH = bh + 2 + ph;
  const room = roomAtPoint(state.house, state.player.x, state.player.y);
  const preferBelow = room && state.player.y - room.y < 5.6;
  const step = Math.max(24, s * 0.9);
  const tops = { above: y - s * 0.95 - blockH, below: y + s * 0.95, above2: y - s * 0.95 - blockH - step, below2: y + s * 0.95 + step };
  const rows = preferBelow ? ['below', 'above', 'below2', 'above2'] : ['above', 'below', 'above2', 'below2'];
  const leans = [lean, ...['right', 'left', 'center'].filter((a) => a !== lean)];
  const spot = (row, align) => {
    const ax = align === 'right' ? x + s * 0.9 : align === 'left' ? x - s * 0.9 : x;
    const left = align === 'right' ? ax - blockW : align === 'left' ? ax : ax - blockW / 2;
    const shift = Math.max(L.map.x + 4 - left, Math.min(0, L.map.x + L.map.w - 4 - (left + blockW)));
    return { row, align, ax: ax + shift, rect: { x: left + shift, y: tops[row], w: blockW, h: blockH } };
  };
  const tries = rows.flatMap((row) => leans.map((align) => spot(row, align)));
  // The proof of the near miss (the guard, his line to you and the cover between) stays in view: the
  // callout keeps off the box from him to you when it can.
  const keep = guard
    ? { x: Math.min(x, L.ox + guard.x * s) - s * 0.5, y: Math.min(y, L.oy + guard.y * s) - s * 0.5, w: Math.abs(x - (L.ox + guard.x * s)) + s, h: Math.abs(y - (L.oy + guard.y * s)) + s }
    : null;
  const clearOfProof = (r) => !keep || r.x >= keep.x + keep.w || r.x + r.w <= keep.x || r.y >= keep.y + keep.h || r.y + r.h <= keep.y;
  // The first free place in order of preference, else the one least covered by other labels.
  const chosen = tries.find((t) => labelFree(t.rect) && clearOfProof(t.rect)) ?? tries.find((t) => labelFree(t.rect)) ?? tries.reduce((best, t) => (labelOverlap(t.rect) < labelOverlap(best.rect) ? t : best));
  const { align, ax } = chosen;
  const shift = 0;
  const blockTop = chosen.rect.y;
  claimLabel(chosen.rect);
  pill(ctx, text, ax + shift, blockTop + bh + 2 + ph / 2, `900 ${small}px ${FONT_SANS}`, '#fff7e0', 'rgba(150,50,6,0.95)', 8, 3, { align });
  ctx.font = `900 ${big}px ${FONT_SERIF}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(40,10,0,0.92)';
  const ny = blockTop + bh / 2;
  ctx.strokeText('NEAR MISS!', ax + shift, ny);
  ctx.fillStyle = '#ffb23a';
  ctx.fillText('NEAR MISS!', ax + shift, ny);
  ctx.textAlign = 'center';
  ctx.globalAlpha = 1;
  paintEdgeFlash(ctx, L, '255,120,20', 0.35 * Math.max(0, 1 - age / 0.9));
}
