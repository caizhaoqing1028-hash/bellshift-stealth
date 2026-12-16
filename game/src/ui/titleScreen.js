// The title: BELLSHIFT in brass over a little sliding puzzle that keeps shuffling, the one rule in a
// sentence, and the size of the job.

import { FONT_SANS, FONT_SERIF } from '../render/housePainter.js';
import { LEVELS, WINGS } from '../levels/campaign.js';
import { ROOM_TEMPLATES } from '../levels/roomTemplates.js';

const TILES = ['#e0a060', '#d4a24c', '#7fd18b', '#e8b84a', '#b98bd6', '#7fb3d5', '#e07b52', '#c98d4f'];
const NAMES = ['Parlour', 'Library', 'Orangery', 'Clock Room', 'Music Room', 'Map Room', 'Kitchen', 'Dining Room'];

export function paintTitleScreen(ctx, w, h, time) {
  const g = ctx.createRadialGradient(w / 2, h * 0.45, 40, w / 2, h / 2, Math.max(w, h) * 0.8);
  g.addColorStop(0, '#2a1f17');
  g.addColorStop(1, '#0a0806');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // A 3x3 puzzle shuffling one tile per second, like the house.
  const size = Math.min(w, h) * 0.34;
  const cell = size / 3;
  const ox = w / 2 - size / 2;
  const oy = h * 0.36 - size / 2;
  const cycle = [8, 5, 4, 7];
  const step = Math.floor(time / 1.4);
  const t = Math.min(1, (time % 1.4) / 0.6);
  const order = [0, 1, 2, 3, 4, 5, 6, 7, -1];
  for (let i = 0; i < step % 4; i += 1) {
    const hole = cycle[i];
    const from = cycle[(i + 1) % 4];
    order[hole] = order[from];
    order[from] = -1;
  }
  const holeNow = cycle[step % 4];
  const moverFrom = cycle[(step + 1) % 4];
  for (let slot = 0; slot < 9; slot += 1) {
    const tile = order[slot];
    if (tile < 0) continue;
    let sx = (slot % 3) * cell;
    let sy = Math.floor(slot / 3) * cell;
    if (slot === moverFrom) {
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      sx += ((holeNow % 3) - (slot % 3)) * cell * ease;
      sy += (Math.floor(holeNow / 3) - Math.floor(slot / 3)) * cell * ease;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(ox + sx + 6, oy + sy + 8, cell - 6, cell - 6);
    ctx.fillStyle = TILES[tile];
    ctx.fillRect(ox + sx + 3, oy + sy + 3, cell - 6, cell - 6);
    ctx.strokeStyle = '#3a2614';
    ctx.lineWidth = 3;
    ctx.strokeRect(ox + sx + 3, oy + sy + 3, cell - 6, cell - 6);
    ctx.fillStyle = 'rgba(30,18,8,0.85)';
    ctx.font = `700 ${Math.round(cell * 0.13)}px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(NAMES[tile].toUpperCase(), ox + sx + cell / 2, oy + sy + cell / 2);
  }
  ctx.strokeStyle = '#c9a24c';
  ctx.lineWidth = 4;
  ctx.strokeRect(ox - 4, oy - 4, size + 8, size + 8);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.round(Math.min(w, h) * 0.11)}px ${FONT_SERIF}`;
  ctx.fillStyle = '#1a0f06';
  ctx.fillText('BELLSHIFT', w / 2 + 3, h * 0.68 + 4);
  const tg = ctx.createLinearGradient(0, h * 0.62, 0, h * 0.74);
  tg.addColorStop(0, '#ffe7a6');
  tg.addColorStop(1, '#c9912c');
  ctx.fillStyle = tg;
  ctx.fillText('BELLSHIFT', w / 2, h * 0.68);
  ctx.font = `600 ${Math.round(Math.min(w, h) * 0.028)}px ${FONT_SANS}`;
  ctx.fillStyle = '#f3e3c0';
  ctx.fillText('Every bell, one room of Bellwether Hall slides into the empty shaft,', w / 2, h * 0.78);
  ctx.fillText('carrying its guards, its cover and you.', w / 2, h * 0.78 + Math.min(w, h) * 0.036);
  ctx.font = `700 ${Math.round(Math.min(w, h) * 0.022)}px ${FONT_SANS}`;
  ctx.fillStyle = '#c9a24c';
  ctx.fillText(`${LEVELS.length} HEISTS · ${WINGS.length} FLOORS · ${ROOM_TEMPLATES.length} ROOMS · 4 KINDS OF GUARD`, w / 2, h * 0.88);
  ctx.fillStyle = Math.sin(time * 4) > 0 ? '#fff6dc' : '#b9a27a';
  ctx.fillText('PRESS ENTER OR CLICK TO BEGIN', w / 2, h * 0.94);
  ctx.textAlign = 'left';
}
