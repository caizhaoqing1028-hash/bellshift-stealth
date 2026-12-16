// The key to the floor, always on screen: what a cone is, what low and tall furniture do, where you
// can hide, what lamplight and darkness mean, what the rings say, and what the shaft is.

import { FONT_SANS, FONT_SERIF } from '../render/housePainter.js';

const ENTRIES = [
  ['cone', "a guard's gaze: walls cut it"],
  ['low', 'low furniture: sneak behind it'],
  ['tall', 'tall furniture: blocks sight'],
  ['hide', 'wardrobe · clock · curtain: hide [E]'],
  ['lamp', 'lamplight: you are seen from afar'],
  ['dark', 'dark floor: seen only up close'],
  ['ring', 'your step: rug hushes, marble rings'],
  ['guardring', "a guard's step, heard through walls"],
  ['shut', 'barred door: no room beyond it'],
];

function icon(ctx, kind, x, y) {
  ctx.save();
  if (kind === 'cone') {
    ctx.fillStyle = 'rgba(255,232,130,0.6)';
    ctx.beginPath();
    ctx.moveTo(x - 7, y);
    ctx.lineTo(x + 8, y - 7);
    ctx.lineTo(x + 8, y + 7);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'low') {
    ctx.fillStyle = '#f1e6cf';
    ctx.fillRect(x - 8, y - 4, 16, 8);
    ctx.strokeStyle = '#8b6a43';
    ctx.strokeRect(x - 8, y - 4, 16, 8);
  } else if (kind === 'tall') {
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(x - 8, y - 6, 16, 12);
    ctx.fillStyle = '#9c2f2f';
    ctx.fillRect(x - 6, y - 4, 3, 8);
    ctx.fillStyle = '#2f5d9c';
    ctx.fillRect(x - 2, y - 4, 3, 8);
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(x + 2, y - 4, 3, 8);
  } else if (kind === 'hide') {
    ctx.fillStyle = '#6b4428';
    ctx.fillRect(x - 7, y - 7, 14, 14);
    ctx.fillStyle = '#7fffd4';
    ctx.beginPath();
    ctx.arc(x - 2, y, 2, 0, Math.PI * 2);
    ctx.arc(x + 2, y, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'lamp') {
    const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
    g.addColorStop(0, 'rgba(255,214,140,1)');
    g.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 9, y - 9, 18, 18);
  } else if (kind === 'dark') {
    ctx.fillStyle = '#2a2f55';
    ctx.fillRect(x - 8, y - 6, 16, 12);
  } else if (kind === 'ring') {
    ctx.strokeStyle = 'rgba(140,255,215,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'guardring') {
    ctx.strokeStyle = 'rgba(255,178,80,0.95)';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (kind === 'shut') {
    ctx.fillStyle = '#28242c';
    ctx.fillRect(x - 8, y - 5, 16, 10);
    ctx.strokeStyle = '#a7a2ad';
    ctx.beginPath();
    for (let i = -4; i <= 4; i += 4) {
      ctx.moveTo(x + i, y - 5);
      ctx.lineTo(x + i, y + 5);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export const LEGEND_ROWS = ENTRIES.length;

export function paintFloorLegend(ctx, x, y, w, rowH = 19) {
  ctx.fillStyle = '#e8c46a';
  ctx.font = `800 15px ${FONT_SERIF}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ON THE FLOOR', x, y + 10);
  let row = y + 30;
  for (const [kind, text] of ENTRIES) {
    icon(ctx, kind, x + 9, row);
    ctx.fillStyle = '#efe2c6';
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.fillText(text, x + 24, row);
    row += rowH;
  }
  return row - y;
}
