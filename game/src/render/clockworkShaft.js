// The empty slot of the puzzle: a pit with the house's clockwork turning in it, labelled THE SHAFT,
// so it is plain where the next room will slide.

import { ROOM } from '../world/furnitureCover.js';
import { slotOrigin } from '../world/slidingHouse.js';
import { FONT_SANS, FONT_SERIF } from './textStyle.js';

const GEARS = [[0.3, 0.32, 0.26, 1], [0.7, 0.62, 0.32, -1], [0.28, 0.8, 0.18, 1]];

/** The pit at slot (c, r); `gears` false leaves the clockwork out (the slot a room is leaving). */
export function paintShaft(ctx, L, c, r, time, labelled = true, gears = true) {
  const s = L.s;
  const o = slotOrigin(c, r);
  const px = L.ox + o.x * s;
  const py = L.oy + o.y * s;
  const size = ROOM * s;
  const g = ctx.createLinearGradient(px, py, px, py + size);
  g.addColorStop(0, '#0b0a12');
  g.addColorStop(1, '#1a1622');
  ctx.fillStyle = g;
  ctx.fillRect(px, py, size, size);
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, size, size);
  ctx.clip();
  for (const [gx, gy, gr, dir] of gears ? GEARS : []) {
    const rr = gr * size;
    ctx.save();
    ctx.translate(px + gx * size, py + gy * size);
    ctx.rotate(time * 0.4 * dir);
    ctx.fillStyle = 'rgba(150,110,50,0.38)';
    ctx.beginPath();
    for (let i = 0; i < 28; i += 1) {
      const a = (i * Math.PI) / 14;
      const rad = i % 2 === 0 ? rr : rr * 0.86;
      ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(15,12,20,0.9)';
    ctx.beginPath();
    ctx.arc(0, 0, rr * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(214,170,80,0.55)';
  ctx.lineWidth = Math.max(2, s * 0.14);
  ctx.strokeRect(px + s * 0.4, py + s * 0.4, size - s * 0.8, size - s * 0.8);
  if (!labelled) return;
  ctx.fillStyle = 'rgba(230,190,110,0.85)';
  ctx.font = `600 ${Math.min(18, Math.max(10, Math.round(s * 0.62)))}px ${FONT_SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE SHAFT', px + size / 2, py + size / 2 - s * 0.4);
  ctx.font = `${Math.min(13, Math.max(9, Math.round(s * 0.46)))}px ${FONT_SANS}`;
  ctx.fillStyle = 'rgba(230,190,110,0.6)';
  ctx.fillText('a room slides in here at the bell', px + size / 2, py + size / 2 + s * 0.5);
}
