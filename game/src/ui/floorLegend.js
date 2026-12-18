// The key to the floor, always on screen: what a cone is, what low and tall furniture do, where you
// can hide, what lamplight and darkness mean, what the rings say, and what the shaft is.

import { FONT_SANS, FONT_SERIF } from '../render/housePainter.js';


const ENTRIES = [
  ['cone', "a guard's gaze: walls and cover cut it"],
  ['low', 'mint: cover, crouch behind it'],
  ['lamp', 'lamplight: you are seen'],
  ['dark', 'dark floor: you are safe'],
  ['conewary', 'orange: wary · red: alarm'],
  ['hide', '[E] badge: hide inside'],
  ['guardring', "a guard's steps, through walls"],
  ['heard', 'CLINK? he goes to the noise'],
];

function icon(ctx, kind, x, y) {
  ctx.save();
  if (kind === 'cone' || kind === 'conewary') {
    const fans = kind === 'cone' ? ['150,222,255'] : ['255,148,36', '255,56,46'];
    // Drawn as on the map: a beam bright at the eyes and fading out, with a thin rim.
    fans.forEach((rgb, i) => {
      const ox = fans.length === 1 ? 0 : i === 0 ? -4 : 4;
      const fade = ctx.createLinearGradient(x - 7 + ox, y, x + 9 + ox, y);
      fade.addColorStop(0, `rgba(${rgb},0.9)`);
      fade.addColorStop(1, `rgba(${rgb},0.2)`);
      ctx.fillStyle = fade;
      ctx.strokeStyle = `rgb(${rgb})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - 7 + ox, y);
      ctx.lineTo(x + 9 + ox, y - 8);
      ctx.lineTo(x + 9 + ox, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  } else if (kind === 'low') {
    ctx.fillStyle = '#b9ab92';
    ctx.fillRect(x - 8, y - 4, 16, 8);
    ctx.strokeStyle = 'rgba(120,245,196,0.95)';
    ctx.lineWidth = 1.5;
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
    ctx.strokeStyle = 'rgba(120,245,196,0.95)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 7, y - 7, 14, 14);
    ctx.fillStyle = '#78f5c4';
    ctx.beginPath();
    ctx.arc(x + 5, y - 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b2219';
    ctx.font = `900 7px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('E', x + 5, y - 4.5);
    ctx.textAlign = 'left';
  } else if (kind === 'heard') {
    ctx.strokeStyle = 'rgba(120,200,255,0.95)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 5);
    ctx.lineTo(x + 4, y - 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x + 4, y - 2, 4, 0, Math.PI * 2);
    ctx.stroke();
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

/** The legend card; `rows` limits it to the most important rows when space is short. */
export function paintFloorLegend(ctx, x, y, w, rowH = 19, rows = ENTRIES.length, roomy = false) {
  ctx.fillStyle = '#e8c46a';
  ctx.font = `800 ${roomy ? 16 : 15}px ${FONT_SERIF}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ON THE FLOOR', x, y + 10);
  let row = y + 30 + (roomy ? 2 : 0);
  for (const [kind, text] of ENTRIES.slice(0, rows)) {
    ctx.save();
    if (roomy) {
      ctx.translate(x + 9, row);
      ctx.scale(1.25, 1.25);
      icon(ctx, kind, 0, 0);
    } else icon(ctx, kind, x + 9, row);
    ctx.restore();
    ctx.fillStyle = '#efe2c6';
    ctx.font = `600 ${roomy ? 15 : 14}px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + (roomy ? 26 : 24), row);
    row += rowH;
  }
  return row - y;
}
