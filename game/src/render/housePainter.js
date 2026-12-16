// The house itself on screen: the night garden around it, the outer wall with its gates, the shaft
// with the clockwork turning in it, every room block where it stands (the sliding one lifted, with
// its shadow), shut doors barred, name plates, and the bell's next move drawn as an arrow.

import { ROOM, DOOR_TILES } from '../world/roomBlueprint.js';
import { slotOrigin, planSlide } from '../world/slidingHouse.js';
import { nextBellLetter, WARN_SECONDS } from '../world/bellSchedule.js';
import { doorwayOpen } from '../world/doorways.js';
import { gateTiles } from '../world/tileGrid.js';
import { roomPicture } from './roomPainter.js';
import { roomLight } from './lightPainter.js';

export const FONT_SERIF = '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
export const FONT_SANS = '"Segoe UI", "Trebuchet MS", system-ui, sans-serif';

function pill(ctx, text, x, y, font, fg, bg, padX = 6, padY = 3, align = 'center') {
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

export { pill };

function paintGarden(ctx, L) {
  const g = ctx.createRadialGradient(L.ox + (L.s * 20) / 2, L.oy + (L.s * 20) / 2, 10, L.cw / 2, L.ch / 2, Math.max(L.cw, L.ch) * 0.75);
  g.addColorStop(0, '#1d3230');
  g.addColorStop(1, '#0b1416');
  ctx.fillStyle = g;
  ctx.fillRect(L.map.x, L.map.y, L.map.w, L.map.h);
  ctx.fillStyle = 'rgba(120,170,140,0.05)';
  for (let y = L.map.y; y < L.map.y + L.map.h; y += 18) {
    for (let x = L.map.x + ((y / 18) % 2) * 9; x < L.map.x + L.map.w; x += 18) ctx.fillRect(x, y, 2, 2);
  }
}

function paintOuterWall(ctx, L, house) {
  const s = L.s;
  const x = L.ox;
  const y = L.oy;
  const w = house.width * s;
  const h = house.height * s;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x + s * 0.35, y + s * 0.45, w, h);
  ctx.fillStyle = '#6a5a49';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,235,200,0.18)';
  ctx.lineWidth = 1;
  for (let i = 0; i < house.width; i += 1) {
    ctx.strokeRect(x + i * s + 0.5, y + 0.5, s, s);
    ctx.strokeRect(x + i * s + 0.5, y + h - s + 0.5, s, s);
  }
  for (let j = 1; j < house.height - 1; j += 1) {
    ctx.strokeRect(x + 0.5, y + j * s + 0.5, s, s);
    ctx.strokeRect(x + w - s + 0.5, y + j * s + 0.5, s, s);
  }
  ctx.fillStyle = '#16120f';
  ctx.fillRect(x + s, y + s, w - 2 * s, h - 2 * s);
}

function paintShaft(ctx, L, c, r, time) {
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
  const gears = [[0.3, 0.32, 0.26, 1], [0.7, 0.62, 0.32, -1], [0.28, 0.8, 0.18, 1]];
  for (const [gx, gy, gr, dir] of gears) {
    const cx = px + gx * size;
    const cy = py + gy * size;
    const rr = gr * size;
    ctx.save();
    ctx.translate(cx, cy);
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
  ctx.fillStyle = 'rgba(230,190,110,0.85)';
  ctx.font = `600 ${Math.max(10, Math.round(s * 0.62))}px ${FONT_SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE SHAFT', px + size / 2, py + size / 2 - s * 0.4);
  ctx.font = `${Math.max(9, Math.round(s * 0.46))}px ${FONT_SANS}`;
  ctx.fillStyle = 'rgba(230,190,110,0.6)';
  ctx.fillText('a room slides in here at the bell', px + size / 2, py + size / 2 + s * 0.5);
}

function paintGates(ctx, L, state) {
  const s = L.s;
  for (const gate of state.gates) {
    const tiles = gateTiles(state.house, gate);
    const xs = tiles.map((t) => t[0]);
    const ys = tiles.map((t) => t[1]);
    const gx = L.ox + Math.min(...xs) * s;
    const gy = L.oy + Math.min(...ys) * s;
    const gw = (Math.max(...xs) - Math.min(...xs) + 1) * s;
    const gh = (Math.max(...ys) - Math.min(...ys) + 1) * s;
    const exit = gate.role === 'exit';
    ctx.fillStyle = exit ? (state.player.hasTreasure ? '#2fbf71' : '#3b6f57') : '#5a6c8c';
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = exit ? '#c8ffd9' : '#d6e2ff';
    ctx.lineWidth = Math.max(1.5, s * 0.1);
    ctx.strokeRect(gx + 1, gy + 1, gw - 2, gh - 2);
    const label = exit ? (state.player.hasTreasure ? 'EXIT · OPEN' : 'EXIT · LOCKED') : 'ENTRY';
    const cx = gx + gw / 2;
    const cy = gy + gh / 2;
    const font = `800 ${Math.max(11, Math.round(s * 0.6))}px ${FONT_SANS}`;
    ctx.font = font;
    const half = ctx.measureText(label).width / 2 + 10;
    let lx = cx;
    let ly = cy;
    if (gate.side === 'N') ly = gy - 13;
    if (gate.side === 'S') ly = gy + gh + 13;
    if (gate.side === 'W') lx = gx - half - 4;
    if (gate.side === 'E') lx = gx + gw + half + 4;
    if (lx - half < L.map.x + 2 || lx + half > L.map.x + L.map.w - 2) {
      lx = Math.max(L.map.x + half + 2, Math.min(L.map.x + L.map.w - half - 2, cx));
      ly = gy - 14;
    }
    pill(ctx, label, lx, ly, font, exit ? '#0d2b1c' : '#141c2c', exit ? '#8ff0b8' : '#c2d3ff', 7, 4);
  }
}

function paintShutters(ctx, L, state, room, px, py) {
  const s = L.s;
  for (const side of Object.keys(DOOR_TILES)) {
    if (!room.bp.doors[side]) continue;
    if (doorwayOpen(state.house, room, side, state.gates)) continue;
    const tiles = DOOR_TILES[side];
    const x0 = Math.min(tiles[0][0], tiles[1][0]);
    const y0 = Math.min(tiles[0][1], tiles[1][1]);
    const horizontal = side === 'N' || side === 'S';
    const w = horizontal ? 2 * s : s;
    const h = horizontal ? s : 2 * s;
    const x = px + x0 * s;
    const y = py + y0 * s;
    ctx.fillStyle = 'rgba(40,36,44,0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#a7a2ad';
    ctx.lineWidth = Math.max(1, s * 0.08);
    const bars = 5;
    ctx.beginPath();
    for (let i = 1; i < bars; i += 1) {
      if (horizontal) {
        ctx.moveTo(x + (w * i) / bars, y + 2);
        ctx.lineTo(x + (w * i) / bars, y + h - 2);
      } else {
        ctx.moveTo(x + 2, y + (h * i) / bars);
        ctx.lineTo(x + w - 2, y + (h * i) / bars);
      }
    }
    ctx.stroke();
  }
}

function paintRoomBlock(ctx, L, state, room, lifted) {
  const s = L.s;
  const px = L.ox + room.x * s;
  const py = L.oy + room.y * s;
  const size = ROOM * s;
  if (lifted) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(px + s * 0.55, py + s * 0.7, size, size);
  }
  ctx.drawImage(roomPicture(room, s), px, py);
  const light = roomLight(room, s);
  ctx.drawImage(light.shade, px, py);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(light.glow, px, py);
  ctx.restore();
  paintShutters(ctx, L, state, room, px, py);
  if (lifted) {
    ctx.strokeStyle = 'rgba(255,214,120,0.95)';
    ctx.lineWidth = Math.max(2, s * 0.16);
    ctx.strokeRect(px + 1, py + 1, size - 2, size - 2);
  }
}

export function paintRoomNames(ctx, L, state) {
  const s = L.s;
  for (const room of state.house.rooms) {
    const px = L.ox + room.x * s;
    const py = L.oy + room.y * s;
    pill(ctx, room.bp.name.toUpperCase(), px + s * 1.1, py + s * 1.5, `800 ${Math.max(11, Math.round(s * 0.66))}px ${FONT_SERIF}`, '#fff2d6', 'rgba(24,16,12,0.82)', 6, 3, 'left');
  }
}

/** The room the next bell moves: an arrow into the shaft, pulsing in the last seconds. */
export function paintNextSlide(ctx, L, state, time) {
  const { house, bell } = state;
  if (house.moving) return;
  const plan = planSlide(house, nextBellLetter(bell));
  if (!plan) return;
  const s = L.s;
  const room = house.rooms[plan.room];
  const from = slotOrigin(plan.from.c, plan.from.r);
  const to = slotOrigin(plan.to.c, plan.to.r);
  const warn = bell.timer <= WARN_SECONDS;
  const ax = L.ox + (from.x + ROOM / 2) * s;
  const ay = L.oy + (from.y + ROOM / 2) * s;
  const bx = L.ox + (to.x + ROOM / 2) * s;
  const by = L.oy + (to.y + ROOM / 2) * s;
  const pulse = 0.5 + 0.5 * Math.sin(time * 9);
  if (warn) {
    ctx.strokeStyle = `rgba(255,205,90,${0.55 + pulse * 0.45})`;
    ctx.lineWidth = Math.max(3, s * 0.22);
    ctx.strokeRect(L.ox + room.x * s + 2, L.oy + room.y * s + 2, ROOM * s - 4, ROOM * s - 4);
    ctx.setLineDash([s * 0.5, s * 0.35]);
    ctx.strokeStyle = 'rgba(255,205,90,0.7)';
    ctx.lineWidth = Math.max(2, s * 0.1);
    ctx.strokeRect(L.ox + to.x * s + s * 0.2, L.oy + to.y * s + s * 0.2, ROOM * s - s * 0.4, ROOM * s - s * 0.4);
    ctx.setLineDash([]);
  }
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const start = { x: ax + ux * s * 2.2, y: ay + uy * s * 2.2 };
  const end = { x: bx - ux * s * 2.6, y: by - uy * s * 2.6 };
  ctx.strokeStyle = warn ? `rgba(255,214,100,${0.75 + pulse * 0.25})` : 'rgba(255,214,100,0.55)';
  ctx.lineWidth = Math.max(4, s * (warn ? 0.55 : 0.34));
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  const head = s * (warn ? 1.1 : 0.8);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath();
  ctx.moveTo(end.x + ux * head, end.y + uy * head);
  ctx.lineTo(end.x - uy * head * 0.75, end.y + ux * head * 0.75);
  ctx.lineTo(end.x + uy * head * 0.75, end.y - ux * head * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.lineCap = 'butt';
  const label = warn ? `BELL IN ${Math.max(0, bell.timer).toFixed(1)}s` : `NEXT BELL ${Math.ceil(bell.timer)}s`;
  pill(ctx, label, (start.x + end.x) / 2, (start.y + end.y) / 2 - s * 0.9, `800 ${Math.max(11, Math.round(s * (warn ? 0.72 : 0.58)))}px ${FONT_SANS}`, '#2a1a05', warn ? '#ffd36a' : 'rgba(255,214,120,0.85)', 7, 3);
}

/** Garden, wall, shaft and every room block (the sliding one on top). */
export function paintHouse(ctx, L, state, time) {
  const house = state.house;
  paintGarden(ctx, L);
  paintOuterWall(ctx, L, house);
  paintGates(ctx, L, state);
  if (house.moving) {
    paintShaft(ctx, L, house.moving.from.c, house.moving.from.r, time);
    paintShaft(ctx, L, house.moving.to.c, house.moving.to.r, time);
  } else {
    paintShaft(ctx, L, house.hole.c, house.hole.r, time);
  }
  for (const room of house.rooms) {
    if (house.moving && house.moving.room === room.index) continue;
    paintRoomBlock(ctx, L, state, room, false);
  }
  if (house.moving) paintRoomBlock(ctx, L, state, house.rooms[house.moving.room], true);
}
