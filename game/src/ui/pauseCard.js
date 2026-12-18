// Paused: the controls, how the house works, and how to leave.

import { FONT_SANS, FONT_SERIF } from '../render/housePainter.js';

const LINES = [
  'The bell board names the next room to slide. Stand in it and you ride it.',
  'Doorways open only where two rooms\' doors meet; a door facing the shaft is barred.',
  'Lamplight shows you from afar; in the dark a guard must be close.',
  'Sneak (SHIFT) behind low furniture and gazes pass over you.',
  'Step into a wardrobe, clock or curtain with E. Pull a bell-rope to ring the next bell now.',
  'Throw a marble (click): its clatter pulls a guard off his round.',
  'Suspicion fills slowly: break sight and he gives up. At 100% he raises the alarm.',
];

export function paintPauseCard(ctx, L) {
  const w = Math.min(640, L.map.w - 60);
  const h = 340;
  const x = L.map.x + (L.map.w - w) / 2;
  const y = L.map.y + (L.map.h - h) / 2;
  ctx.fillStyle = 'rgba(8,6,10,0.6)';
  ctx.fillRect(L.map.x, L.map.y, L.map.w, L.map.h);
  ctx.fillStyle = '#241a12';
  ctx.strokeStyle = '#d8b35c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe3a0';
  ctx.font = `900 30px ${FONT_SERIF}`;
  ctx.fillText('PAUSED', x + w / 2, y + 36);
  ctx.textAlign = 'left';
  ctx.font = `600 14px ${FONT_SANS}`;
  ctx.fillStyle = '#efe2c6';
  LINES.forEach((line, i) => ctx.fillText(`· ${line}`, x + 26, y + 80 + i * 30));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c9a24c';
  ctx.font = `700 13px ${FONT_SANS}`;
  ctx.fillText('ESC resume · R restart the heist · Q campaign map', x + w / 2, y + h - 22);
  ctx.textAlign = 'left';
}
