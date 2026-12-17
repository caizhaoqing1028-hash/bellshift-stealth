// Paints a whole room block once (floor, rugs, walls, doorways, furniture) into its own canvas. The
// block then slides as one picture, so a moving room costs no more to draw than a still one.

import { ROOM, T_DOOR, T_WALL } from '../world/furnitureCover.js';
import { canvasOf, floorPattern } from './floorTextures.js';
import { paintFurniture } from './furniturePainter.js';
import { createRng } from '../core/rng.js';
import { FONT_SANS } from './textStyle.js';

const cache = new Map();
const ROUND_PROPS = new Set(['planter', 'barrel', 'crate', 'lamp', 'pillar']);
const FLAT_PROPS = new Set(['rug', 'tiles', 'rope']);
// Everything that keeps you out of sight wears one colour, mint: a rim round low furniture you can
// sneak behind, and a rim with an [E] badge on the wardrobes, clocks and curtains you can hide in.
// (A floor lamp also stops feet and a gaze at knee height, but it is drawn as the light it gives.)
const LOW_COVER = new Set(['table', 'sofa', 'crate', 'planter', 'piano', 'desk', 'bed', 'fountain', 'barrel']);
const HIDE_SPOTS = new Set(['wardrobe', 'clock', 'curtain']);
export const COVER_MINT = '#78f5c4';

function groups(bp) {
  const seen = new Uint8Array(ROOM * ROOM);
  const out = [];
  for (let i = 0; i < ROOM * ROOM; i += 1) {
    const prop = bp.prop[i];
    if (!prop || FLAT_PROPS.has(prop) || seen[i]) continue;
    const stack = [i];
    seen[i] = 1;
    const cells = [];
    while (stack.length) {
      const at = stack.pop();
      cells.push(at);
      const x = at % ROOM;
      const y = (at - x) / ROOM;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= ROOM || ny >= ROOM) continue;
        const ni = ny * ROOM + nx;
        if (seen[ni] || bp.prop[ni] !== prop) continue;
        seen[ni] = 1;
        stack.push(ni);
      }
    }
    const xs = cells.map((c) => c % ROOM);
    const ys = cells.map((c) => Math.floor(c / ROOM));
    const box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1 };
    const square = box.w === box.h && cells.length === box.w * box.h;
    if (ROUND_PROPS.has(prop) && !(square && box.w === 2)) {
      for (const c of cells) out.push({ prop, x: c % ROOM, y: Math.floor(c / ROOM), w: 1, h: 1 });
    } else out.push({ prop, ...box });
  }
  return out;
}

function paintWalls(ctx, bp, s) {
  for (let y = 0; y < ROOM; y += 1) {
    for (let x = 0; x < ROOM; x += 1) {
      const k = bp.kind[y * ROOM + x];
      if (k !== T_WALL) continue;
      const edge = x === 0 || y === 0 || x === ROOM - 1 || y === ROOM - 1;
      ctx.fillStyle = edge ? '#4b3326' : '#5a4030';
      ctx.fillRect(x * s, y * s, s, s);
    }
  }
  // A bevel along the inner face of the outer walls gives them height.
  ctx.fillStyle = 'rgba(255,225,180,0.22)';
  ctx.fillRect(s, s - Math.max(2, s * 0.14), s * 8, Math.max(2, s * 0.14));
  ctx.fillRect(s - Math.max(2, s * 0.14), s, Math.max(2, s * 0.14), s * 8);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(s, s * 9, s * 8, Math.max(2, s * 0.12));
  ctx.fillRect(s * 9, s, Math.max(2, s * 0.12), s * 8);
  // Wainscot stripe on the wall tops.
  ctx.strokeStyle = 'rgba(255,220,170,0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(s * 0.35, s * 0.35, s * 9.3, s * 9.3);
}

function paintDoors(ctx, bp, s) {
  for (let y = 0; y < ROOM; y += 1) {
    for (let x = 0; x < ROOM; x += 1) {
      if (bp.kind[y * ROOM + x] !== T_DOOR) continue;
      ctx.fillStyle = 'rgba(40,25,15,0.35)';
      if (y === 0 || y === ROOM - 1) ctx.fillRect(x * s, y * s + s * 0.42, s, s * 0.16);
      else ctx.fillRect(x * s + s * 0.42, y * s, s * 0.16, s);
    }
  }
}

function paintRugs(ctx, bp, s) {
  const rugAt = (x, y) => x >= 0 && y >= 0 && x < ROOM && y < ROOM && bp.prop[y * ROOM + x] === 'rug';
  ctx.save();
  ctx.fillStyle = floorPattern(ctx, 'rug', s);
  for (let y = 0; y < ROOM; y += 1) for (let x = 0; x < ROOM; x += 1) if (rugAt(x, y)) ctx.fillRect(x * s, y * s, s, s);
  ctx.strokeStyle = '#d9b75f';
  ctx.lineWidth = Math.max(1.5, s * 0.1);
  for (let y = 0; y < ROOM; y += 1) {
    for (let x = 0; x < ROOM; x += 1) {
      if (!rugAt(x, y)) continue;
      ctx.beginPath();
      if (!rugAt(x, y - 1)) { ctx.moveTo(x * s, y * s + 1); ctx.lineTo(x * s + s, y * s + 1); }
      if (!rugAt(x, y + 1)) { ctx.moveTo(x * s, y * s + s - 1); ctx.lineTo(x * s + s, y * s + s - 1); }
      if (!rugAt(x - 1, y)) { ctx.moveTo(x * s + 1, y * s); ctx.lineTo(x * s + 1, y * s + s); }
      if (!rugAt(x + 1, y)) { ctx.moveTo(x * s + s - 1, y * s); ctx.lineTo(x * s + s - 1, y * s + s); }
      ctx.stroke();
    }
  }
  ctx.restore();
  for (let y = 0; y < ROOM; y += 1) {
    for (let x = 0; x < ROOM; x += 1) {
      if (bp.prop[y * ROOM + x] !== 'tiles') continue;
      ctx.fillStyle = floorPattern(ctx, 'marble', s);
      ctx.fillRect(x * s, y * s, s, s);
    }
  }
}

function paintCoverMarks(ctx, g, s) {
  const hide = HIDE_SPOTS.has(g.prop);
  if (!hide && !LOW_COVER.has(g.prop)) return;
  const inset = s * 0.04;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(g.x * s + inset, g.y * s + inset, g.w * s - inset * 2, g.h * s - inset * 2, s * 0.22);
  // A pale wash, a dark edge and a bright mint rim: cover reads as the lightest thing in a dark room.
  ctx.fillStyle = hide ? 'rgba(160,255,220,0.14)' : 'rgba(160,255,220,0.2)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,22,15,0.75)';
  ctx.lineWidth = Math.max(4, s * (hide ? 0.28 : 0.26));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(130,250,205,1)';
  ctx.lineWidth = Math.max(2.5, s * (hide ? 0.17 : 0.15));
  ctx.stroke();
  if (!hide) {
    // Low cover is hatched in mint as well, so it reads as cover even in the dark.
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(120,245,196,0.5)';
    ctx.lineWidth = Math.max(1.2, s * 0.075);
    const x0 = g.x * s;
    const y0 = g.y * s;
    const span = (g.w + g.h) * s;
    ctx.beginPath();
    for (let d = 0; d < span; d += s * 0.32) {
      ctx.moveTo(x0 + d, y0);
      ctx.lineTo(x0 + d - g.h * s, y0 + g.h * s);
    }
    ctx.stroke();
    ctx.restore();
  }
  if (hide) {
    const r = Math.max(4, s * 0.27);
    const bx = (g.x + g.w) * s - r * 0.9;
    const by = g.y * s + r * 0.9;
    ctx.fillStyle = COVER_MINT;
    ctx.strokeStyle = 'rgba(10,30,22,0.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0b2219';
    ctx.font = `900 ${Math.max(7, Math.round(r * 1.25))}px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', bx, by + 0.5);
  }
  ctx.restore();
}

function paintRopes(ctx, bp, s) {
  for (const rope of bp.ropes) {
    const x = rope.x * s;
    const y = rope.y * s;
    ctx.strokeStyle = '#b3202f';
    ctx.lineWidth = Math.max(2, s * 0.12);
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.45);
    ctx.lineTo(x, y + s * 0.15);
    ctx.stroke();
    ctx.fillStyle = '#e6b84a';
    ctx.beginPath();
    ctx.arc(x, y + s * 0.25, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * The cover marks of a room at tile size s (cached): drawn over the room after its night and lamplight,
 * so the furniture you can hide behind or in stays bright however dark the room is.
 */
export function coverOverlay(room, s) {
  const key = `${room.bp.id}:${s}:cover`;
  if (cache.has(key)) return cache.get(key);
  const canvas = canvasOf(ROOM * s, ROOM * s);
  const ctx = canvas.getContext('2d');
  for (const g of groups(room.bp)) paintCoverMarks(ctx, g, s);
  cache.set(key, canvas);
  return canvas;
}

/** The room's painted block at tile size s (cached). */
const ROOM_TINT = 0.55;

export function roomPicture(room, s) {
  const key = `${room.bp.id}:${s}`;
  if (cache.has(key)) return cache.get(key);
  const bp = room.bp;
  const canvas = canvasOf(ROOM * s, ROOM * s);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = floorPattern(ctx, bp.floor, s);
  ctx.fillRect(0, 0, ROOM * s, ROOM * s);
  // Each room's floor takes its own colour (the hue of its accent, the floor's own light and dark), so
  // the rooms of the puzzle tell apart at a glance even at night.
  ctx.save();
  ctx.globalCompositeOperation = 'color';
  ctx.globalAlpha = ROOM_TINT;
  ctx.fillStyle = bp.accent;
  ctx.fillRect(0, 0, ROOM * s, ROOM * s);
  ctx.restore();
  paintRugs(ctx, bp, s);
  paintDoors(ctx, bp, s);
  paintWalls(ctx, bp, s);
  const rng = createRng(bp.id.length * 131 + s);
  const pieces = groups(bp);
  for (const g of pieces) paintFurniture(ctx, g.prop, g.x * s, g.y * s, g.w * s, g.h * s, s, rng);
  paintRopes(ctx, bp, s);
  // Brass corner caps: every room is a tile of the puzzle.
  ctx.fillStyle = '#e0b85a';
  const cap = Math.max(3, s * 0.32);
  for (const [cx, cy] of [[0, 0], [ROOM * s - cap, 0], [0, ROOM * s - cap], [ROOM * s - cap, ROOM * s - cap]]) {
    ctx.fillRect(cx, cy, cap, cap);
  }
  ctx.strokeStyle = 'rgba(20,12,8,0.9)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, ROOM * s - 2, ROOM * s - 2);
  cache.set(key, canvas);
  return canvas;
}
