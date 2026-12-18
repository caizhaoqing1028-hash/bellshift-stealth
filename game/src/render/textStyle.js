// Type for the whole game: a bookish serif for names and titles, a clean sans for labels, and the
// pill every label sits in so it reads over any floor. Every pill is one family: a soft shadow under
// it, its fill, and a hairline edge (gold on the dark plates, dark on the bright ones); a dark plate
// is always the house's warm brown, never a cold one.

import { claimLabel, freeLabelSpot, freeLabelSpotAlong } from './labelBoard.js';

export const PLATE = 'rgba(30,20,13,0.9)';

/** The colour as [r, g, b] (0-255) from #rrggbb, rgb() or rgba(). */
function rgbOf(color) {
  if (color.startsWith('#')) {
    const n = Number.parseInt(color.slice(1, 7), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = color.match(/rgba?\(([^)]+)\)/);
  return m ? m[1].split(',').slice(0, 3).map(Number) : [128, 128, 128];
}

/** Is this a dark plate (as opposed to a bright, coloured one)? */
export function isDarkPlate(color) {
  const [r, g, b] = rgbOf(color);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 70;
}

/** A label plate in the house's family: its shadow, its fill (dark ones warm brown), a hairline edge. */
export function paintPlate(ctx, left, top, w, h, bg, radius = h / 2) {
  const dark = isDarkPlate(bg);
  const [r, g, b] = rgbOf(bg);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.roundRect(left + 1, top + 2, w, h, radius);
  ctx.fill();
  ctx.fillStyle = dark && b > r ? PLATE : bg;
  ctx.beginPath();
  ctx.roundRect(left, top, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = dark ? 'rgba(232,196,106,0.5)' : 'rgba(30,16,6,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(left + 0.5, top + 0.5, w - 1, h - 1, Math.max(0, radius - 0.5));
  ctx.stroke();
  return { dark, rgb: [r, g, b] };
}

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
  } else if (o.avoid) {
    const spot = freeLabelSpot(left, top, w, h, o.inside ?? null);
    left = spot.x;
    top = spot.y;
  }
  else if (o.claim) claimLabel({ x: left, y: top, w, h });
  paintPlate(ctx, left, top, w, h, bg);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, left + w / 2, top + h / 2 + 0.5);
  return { w, h, left, top };
}
