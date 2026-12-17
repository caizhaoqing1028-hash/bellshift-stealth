// What E would do right now, shown on the thing itself: [E] HIDE over the wardrobe, clock or curtain
// in reach, [E] RING THE BELL over a bell-rope, [E] SNUFF over a lamp, and [E] STEP OUT while hidden.
// Climbing into a hiding place flashes HIDDEN! over you for a moment.

import { hidingPlaceNear } from '../player/hidingPlaces.js';
import { bellRopeNear } from '../items/bellRopes.js';
import { lampWithinReach } from '../world/lightAndShadow.js';
import { FONT_SANS, FONT_SERIF, pill } from '../render/textStyle.js';
import { claimLabel } from '../render/labelBoard.js';
import { nearMissShowing } from './nearMissBanner.js';

export const HIDDEN_SECONDS = 2;

function prompt(ctx, L, x, y, text) {
  const s = L.s;
  pill(ctx, `[E] ${text}`, L.ox + x * s, L.oy + y * s - s * 1.05, `900 ${Math.min(14, Math.max(10, Math.round(s * 0.46)))}px ${FONT_SANS}`, '#0b2219', 'rgba(120,245,196,0.96)', 6, 2, { inside: L.map, avoid: true });
}

/** The prompt for what the interact key would do (the same order the heist itself checks). */
export function paintInteractPrompts(ctx, L, state) {
  const thief = state.player;
  // Not while a near miss is being told over the thief: one message at a time there.
  if (state.status !== 'play' || thief.hiding || nearMissShowing(state)) return;
  const rope = bellRopeNear(state, thief.x, thief.y);
  if (rope) {
    prompt(ctx, L, rope.room.x + rope.rope.x, rope.room.y + rope.rope.y, 'RING THE BELL NOW');
    return;
  }
  const place = hidingPlaceNear(state, thief.x, thief.y);
  if (place) {
    prompt(ctx, L, place.room.x + place.spot.x + 0.5, place.room.y + place.spot.y + 0.5, `HIDE IN THE ${place.spot.prop.toUpperCase()}`);
    return;
  }
  const lamp = lampWithinReach(state, thief.x, thief.y, 1.4);
  if (lamp) prompt(ctx, L, lamp.room.x + lamp.lamp.x, lamp.room.y + lamp.lamp.y, 'SNUFF THE LAMP');
}

/** Is the HIDDEN! flash showing over the thief right now? (It replaces the YOU tag.) */
export function hiddenFlashShowing(state) {
  const h = state.lastHide;
  return !!(h && state.player.hiding && state.time - h.t >= 0 && state.time - h.t <= HIDDEN_SECONDS);
}

export function paintHiddenFlash(ctx, L, state) {
  if (!hiddenFlashShowing(state)) return;
  const s = L.s;
  const thief = state.player;
  const x = L.ox + thief.x * s;
  const y = L.oy + thief.y * s;
  const age = state.time - state.lastHide.t;
  ctx.globalAlpha = Math.min(1, (HIDDEN_SECONDS - age) / 0.4);
  const big = Math.min(34, Math.max(18, Math.round(s * 1.15)));
  const small = Math.min(16, Math.max(11, Math.round(s * 0.55)));
  const tag = pill(ctx, `YOU · IN THE ${thief.hiding.prop.toUpperCase()} · [E] STEP OUT`, x, y - s * 1.2, `900 ${small}px ${FONT_SANS}`, '#ffffff', 'rgba(20,90,70,0.95)', 7, 3, { inside: L.map, avoid: true });
  ctx.font = `900 ${big}px ${FONT_SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const ty = tag.top - big * 0.62;
  const w = ctx.measureText('HIDDEN!').width;
  const cx = Math.max(L.map.x + w / 2 + 6, Math.min(L.map.x + L.map.w - w / 2 - 6, x));
  claimLabel({ x: cx - w / 2, y: ty - big * 0.55, w, h: big * 1.1 });
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(0,30,20,0.92)';
  ctx.strokeText('HIDDEN!', cx, ty);
  ctx.fillStyle = '#78f5c4';
  ctx.fillText('HIDDEN!', cx, ty);
  ctx.globalAlpha = 1;
}
