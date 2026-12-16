// Type for the whole game: a bookish serif for names and titles, a clean sans for labels, and the
// pill every label sits in so it reads over any floor.

export const FONT_SERIF = '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
export const FONT_SANS = '"Segoe UI", "Trebuchet MS", system-ui, sans-serif';

/** Text on a rounded pill; returns the pill's size. align is where x sits: center, left or right. */
export function pill(ctx, text, x, y, font, fg, bg, padX = 6, padY = 3, align = 'center') {
  ctx.font = font;
  const w = ctx.measureText(text).width + padX * 2;
  const size = Number.parseFloat(font.match(/(\d+(\.\d+)?)px/)?.[1] ?? '12');
  const h = size + padY * 2;
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(left, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, left + w / 2, y + 0.5);
  return { w, h, left };
}
