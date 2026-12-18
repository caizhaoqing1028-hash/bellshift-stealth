// The campaign map: every heist of Bellwether Hall, floor by floor, each card with its number, its
// name, the shape of its puzzle, its guards and the stars you earned there.

import { FONT_SANS, FONT_SERIF } from '../render/housePainter.js';
import { LEVELS, WINGS } from '../levels/campaign.js';
import { progressOf } from '../core/progressSave.js';
import { ROOM_TEMPLATES, TEMPLATE_BY_ID } from '../levels/roomTemplates.js';

const ROMAN = ['I', 'II', 'III', 'IV'];
const WING_COLORS = ['#e0a060', '#d4a24c', '#7fd18b', '#e8b84a'];
const GUARD_COLORS = { footman: '#d8473b', porter: '#9b5de5', hound: '#b9773a', warden: '#169e8c' };

function grid(w, h) {
  const top = 132;
  const left = 190;
  const cols = 8;
  const rows = WINGS.length;
  const gap = 12;
  const cw = Math.floor((w - left - 30 - gap * (cols - 1)) / cols);
  const ch = Math.floor((h - top - 70 - gap * (rows - 1)) / rows);
  return { top, left, cols, rows, gap, cw, ch };
}

export function campaignHit(w, h, x, y) {
  const g = grid(w, h);
  for (let i = 0; i < LEVELS.length; i += 1) {
    const level = LEVELS[i];
    const cx = g.left + (level.num - 1) * (g.cw + g.gap);
    const cy = g.top + level.wing * (g.ch + g.gap);
    if (x >= cx && x <= cx + g.cw && y >= cy && y <= cy + g.ch) return i;
  }
  return -1;
}

export function paintCampaignMap(ctx, w, h, selected, time) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#22170f');
  bg.addColorStop(1, '#0d0906');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const g = grid(w, h);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe3a0';
  ctx.font = `900 40px ${FONT_SERIF}`;
  ctx.fillText('BELLWETHER HALL', 30, 48);
  ctx.fillStyle = '#d9c39a';
  ctx.font = `600 16px ${FONT_SANS}`;
  ctx.fillText('Choose a heist. Every bell, one room of the house slides into the shaft.', 32, 84);
  const guards = new Set();
  for (const l of LEVELS) for (const gd of l.guards) guards.add(`${l.id}:${gd[1]}`);
  ctx.fillStyle = '#c9a24c';
  ctx.font = `700 14px ${FONT_SANS}`;
  ctx.fillText(`${guards.size} clockwork guards on duty across the house · footmen, porters, hounds and bell-wardens`, 32, 110);
  // The size of the campaign, said big enough to read from across the room.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd36a';
  ctx.font = `900 68px ${FONT_SERIF}`;
  ctx.fillText(`${LEVELS.length} HEISTS`, w - 30, 54);
  ctx.fillStyle = '#f0dcb0';
  ctx.font = `800 20px ${FONT_SANS}`;
  ctx.fillText(`${WINGS.length} FLOORS · ${ROOM_TEMPLATES.length} ROOMS · 4 KINDS OF GUARD`, w - 32, 106);
  ctx.textAlign = 'left';

  WINGS.forEach((wing, wi) => {
    const y = g.top + wi * (g.ch + g.gap);
    ctx.fillStyle = WING_COLORS[wi];
    ctx.font = `900 26px ${FONT_SERIF}`;
    ctx.fillText(`${ROMAN[wi]}`, 30, y + 22);
    ctx.fillStyle = '#fff1d0';
    ctx.font = `800 13px ${FONT_SERIF}`;
    const titleWords = wing.name.toUpperCase().split(' ');
    const titleLines = [''];
    for (const word of titleWords) {
      const next = titleLines[titleLines.length - 1] ? `${titleLines[titleLines.length - 1]} ${word}` : word;
      if (ctx.measureText(next).width > 150 && titleLines[titleLines.length - 1]) titleLines.push(word);
      else titleLines[titleLines.length - 1] = next;
    }
    titleLines.forEach((t, i) => ctx.fillText(t, 30, y + 46 + i * 16));
    ctx.fillStyle = '#b8a07a';
    ctx.font = `600 11px ${FONT_SANS}`;
    const words = wing.blurb.split(' ');
    let line = '';
    let ly = y + 52 + titleLines.length * 16;
    for (const word of words) {
      if (ctx.measureText(`${line} ${word}`).width > 150) {
        ctx.fillText(line.trim(), 30, ly);
        line = word;
        ly += 14;
      } else line = `${line} ${word}`;
    }
    ctx.fillText(line.trim(), 30, ly);
  });

  LEVELS.forEach((level, i) => {
    const x = g.left + (level.num - 1) * (g.cw + g.gap);
    const y = g.top + level.wing * (g.ch + g.gap);
    const best = progressOf(level.id);
    const isSel = i === selected;
    ctx.fillStyle = isSel ? 'rgba(255,214,120,0.18)' : 'rgba(255,240,210,0.06)';
    ctx.strokeStyle = isSel ? '#ffd36a' : best ? 'rgba(127,255,212,0.6)' : 'rgba(201,162,76,0.45)';
    ctx.lineWidth = isSel ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, g.cw, g.ch, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = WING_COLORS[level.wing];
    ctx.font = `900 14px ${FONT_SANS}`;
    ctx.fillText(`${ROMAN[level.wing]}·${level.num}`, x + 10, y + 16);
    ctx.fillStyle = '#fff1d0';
    ctx.font = `700 13px ${FONT_SERIF}`;
    const words = level.name.split(' ');
    const lines = [''];
    for (const word of words) {
      const tryLine = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
      if (ctx.measureText(tryLine).width > g.cw - 18 && lines[lines.length - 1]) lines.push(word);
      else lines[lines.length - 1] = tryLine;
    }
    lines.slice(0, 2).forEach((line, li) => ctx.fillText(line, x + 10, y + 34 + li * 15));
    // The puzzle's shape, each room in its own colour, the shaft black.
    const top = y + (lines.length > 1 ? 60 : 48);
    const cell = Math.min(14, Math.floor((y + g.ch - 30 - top) / level.rows) - 2, Math.floor((g.cw * 0.5) / level.cols) - 2);
    const px = x + 10;
    level.grid.forEach((room, gi) => {
      const c = gi % level.cols;
      const r = Math.floor(gi / level.cols);
      ctx.fillStyle = room ? (TEMPLATE_BY_ID[room]?.accent ?? '#8a6a44') : '#0a0a0a';
      ctx.fillRect(px + c * (cell + 2), top + r * (cell + 2), cell, cell);
      if (room === level.treasure.room) {
        ctx.fillStyle = '#fff3b0';
        ctx.beginPath();
        ctx.arc(px + c * (cell + 2) + cell / 2, top + r * (cell + 2) + cell / 2, cell * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    // Its guards.
    level.guards.forEach((gd, gi) => {
      ctx.fillStyle = GUARD_COLORS[gd[0]];
      ctx.beginPath();
      ctx.arc(x + g.cw - 14 - gi * 12, y + 16, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
    const stars = best ? best.stars : 0;
    for (let s = 0; s < 3; s += 1) {
      ctx.fillStyle = s < stars ? '#ffd36a' : 'rgba(255,255,255,0.15)';
      ctx.font = `900 16px ${FONT_SANS}`;
      ctx.fillText('★', x + g.cw - 58 + s * 17, y + g.ch - 16);
    }
    if (best) {
      ctx.fillStyle = '#7fffd4';
      ctx.font = `800 10px ${FONT_SANS}`;
      ctx.fillText(best.rating, x + 10, y + g.ch - 16);
    }
  });
  ctx.fillStyle = Math.sin(time * 4) > 0 ? '#fff6dc' : '#b9a27a';
  ctx.font = `700 14px ${FONT_SANS}`;
  ctx.fillText('ARROWS choose · ENTER or CLICK to start the heist', 32, h - 30);
}
