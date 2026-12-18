// The title: a real house of the campaign, alive behind the name (its bell tolling, its rooms
// sliding, its guards on their rounds), with BELLSHIFT in brass, the one rule, and the size of the job.

import { FONT_SANS, FONT_SERIF } from '../render/textStyle.js';
import { LEVELS, WINGS } from '../levels/campaign.js';
import { ROOM_TEMPLATES } from '../levels/roomTemplates.js';
import { paintHouseAlive } from '../render/heistScene.js';

/** The backdrop house fills the screen; its layout ignores the play screen's bars. */
function backdropLayout(w, h, house) {
  const s = Math.floor(Math.min(w / house.width, h / house.height) * 0.98);
  return {
    cw: w,
    ch: h,
    s,
    ox: Math.floor((w - s * house.width) / 2),
    oy: Math.floor((h - s * house.height) / 2),
    map: { x: 0, y: 0, w, h },
    panel: { x: w, y: 0, w: 0, h },
  };
}

export function paintTitleScreen(ctx, w, h, time, backdrop = null) {
  ctx.fillStyle = '#0a0806';
  ctx.fillRect(0, 0, w, h);
  if (backdrop) {
    const L = backdropLayout(w, h, backdrop.house);
    paintHouseAlive(ctx, L, backdrop, time);
  }
  const veil = ctx.createLinearGradient(0, 0, 0, h);
  veil.addColorStop(0, 'rgba(10,8,6,0.55)');
  veil.addColorStop(0.45, 'rgba(10,8,6,0.72)');
  veil.addColorStop(1, 'rgba(10,8,6,0.9)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const big = Math.round(Math.min(w, h) * 0.15);
  ctx.font = `900 ${big}px ${FONT_SERIF}`;
  ctx.fillStyle = '#1a0f06';
  ctx.fillText('BELLSHIFT', w / 2 + 4, h * 0.36 + 5);
  const tg = ctx.createLinearGradient(0, h * 0.28, 0, h * 0.44);
  tg.addColorStop(0, '#ffe7a6');
  tg.addColorStop(1, '#c9912c');
  ctx.fillStyle = tg;
  ctx.fillText('BELLSHIFT', w / 2, h * 0.36);
  ctx.font = `700 ${Math.round(Math.min(w, h) * 0.026)}px ${FONT_SANS}`;
  ctx.fillStyle = '#c9a24c';
  ctx.fillText('A STEALTH HEIST IN A HOUSE WHOSE ROOMS SLIDE', w / 2, h * 0.47);
  ctx.font = `600 ${Math.round(Math.min(w, h) * 0.03)}px ${FONT_SANS}`;
  ctx.fillStyle = '#f3e3c0';
  ctx.fillText('Every bell, one room of Bellwether Hall slides into the empty shaft,', w / 2, h * 0.6);
  ctx.fillText('carrying its clockwork guards, its cover and you.', w / 2, h * 0.6 + Math.min(w, h) * 0.04);
  ctx.font = `700 ${Math.round(Math.min(w, h) * 0.022)}px ${FONT_SANS}`;
  ctx.fillStyle = '#c9a24c';
  ctx.fillText(`${LEVELS.length} HEISTS · ${WINGS.length} FLOORS · ${ROOM_TEMPLATES.length} ROOMS · 4 KINDS OF CLOCKWORK GUARD`, w / 2, h * 0.78);
  ctx.fillStyle = Math.sin(time * 4) > 0 ? '#fff6dc' : '#b9a27a';
  ctx.fillText('PRESS ENTER OR CLICK TO BEGIN', w / 2, h * 0.88);
  ctx.textAlign = 'left';
}
