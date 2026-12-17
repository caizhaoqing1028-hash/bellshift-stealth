// Type for the whole game: a bookish serif for names and titles, a clean sans for labels, and the
// pill every label sits in so it reads over any floor.

import { claimLabel, freeLabelSpot, freeLabelSpotAlong } from './labelBoard.js';

export const FONT_SERIF = '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
export const FONT_SANS = '"Segoe UI", "Trebuchet MS", system-ui, sans-serif';

/**
 * Text on a rounded pill; returns the pill's size and place. The last argument is where x sits
 * (center, left or right) or an options object: { align, inside, avoid, along, claim }. With `inside`
 * (a rectangle such as the map) the pill is nudged sideways to stay within it; with `avoid` it moves
 * to the nearest place no other label holds; with `along` (pixels) it first slides right to clear
 * them; with `claim` it holds its place against later labels.
 */
export function pill(ctx, text, x, y, font, fg, bg, padX = 6, padY = 3, opts = 'center') {
  const o = typeof opts === 'string' ? { align: opts } : opts ?? {};
  const align = o.align ?? 'center';
  ctx.font = font;
  const w = ctx.measureText(text).width + padX * 2;
  const size = Number.parseFloat(font.match(/(\d+(\.\d+)?)px/)?.[1] ?? '12');
  const h = size + padY * 2;
  let left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  if (o.inside) left = Math.max(o.inside.x + 4, Math.min(o.inside.x + o.inside.w - w - 4, left));
  let top = y - h / 2;
  if (o.along) {
    const spot = freeLabelSpotAlong(left, top, w, h, o.along);
    left = spot.x;
    top = spot.y;
  } else if (o.avoid) top = freeLabelSpot(left, top, w, h).y;
  else if (o.claim) claimLabel({ x: left, y: top, w, h });
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(left, top, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, left + w / 2, top + h / 2 + 0.5);
  return { w, h, left, top };
}
