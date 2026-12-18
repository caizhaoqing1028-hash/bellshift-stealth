// Night over the house and lamplight in it. Each room gets a dusk overlay with its lamps' pools cut
// out and a warm glow laid on top, so the lit floor (where you are seen) reads bright and gold and the
// dark floor (where you are safe) reads cool and dim. Baked per room until a lamp is snuffed.

import { ROOM } from '../world/furnitureCover.js';
import { canvasOf } from './floorTextures.js';

const cache = new Map();
export const DUSK = 'rgba(10,14,40,0.46)';
// Where a lamp's light stops counting as lit: 1 - (d / r)^1.6 falls to isLit's 0.18 here.
const LIT_EDGE = Math.pow(0.82, 1 / 1.6);

function poolPath(ctx, pool, s) {
  ctx.beginPath();
  pool.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x * s, p.y * s) : ctx.lineTo(p.x * s, p.y * s)));
  ctx.closePath();
}

/** The dusk overlay and the warm glow of a room's lamps, at tile size s. */
export function roomLight(room, s) {
  const key = `${room.bp.id}:${s}:${room.lightVersion ?? 0}`;
  if (cache.has(key)) return cache.get(key);
  const size = ROOM * s;
  const shadeCanvas = canvasOf(size, size);
  const sc = shadeCanvas.getContext('2d');
  sc.fillStyle = DUSK;
  sc.fillRect(s, s, size - 2 * s, size - 2 * s);
  sc.fillStyle = 'rgba(12,16,44,0.24)';
  sc.fillRect(0, 0, size, s);
  sc.fillRect(0, size - s, size, s);
  sc.fillRect(0, s, s, size - 2 * s);
  sc.fillRect(size - s, s, s, size - 2 * s);
  const glowCanvas = canvasOf(size, size);
  const gc = glowCanvas.getContext('2d');
  for (const lamp of room.lamps) {
    if (!lamp.lit || !lamp.pool) continue;
    const cx = lamp.x * s;
    const cy = lamp.y * s;
    const r = lamp.r * s;
    sc.save();
    poolPath(sc, lamp.pool, s);
    sc.clip();
    sc.globalCompositeOperation = 'destination-out';
    // A soft pool: full light at the lamp, easing off and gone a little past the edge of "seen".
    const cut = sc.createRadialGradient(cx, cy, 0, cx, cy, r);
    cut.addColorStop(0, 'rgba(0,0,0,1)');
    cut.addColorStop(0.55, 'rgba(0,0,0,0.9)');
    cut.addColorStop(LIT_EDGE, 'rgba(0,0,0,0.5)');
    cut.addColorStop(1, 'rgba(0,0,0,0)');
    sc.fillStyle = cut;
    sc.fillRect(cx - r, cy - r, r * 2, r * 2);
    sc.restore();
    gc.save();
    poolPath(gc, lamp.pool, s);
    gc.clip();
    const glow = gc.createRadialGradient(cx, cy, 0, cx, cy, r);
    glow.addColorStop(0, 'rgba(255,218,150,0.8)');
    glow.addColorStop(0.45, 'rgba(255,192,112,0.36)');
    glow.addColorStop(LIT_EDGE, 'rgba(255,184,104,0.1)');
    glow.addColorStop(1, 'rgba(255,180,100,0)');
    gc.fillStyle = glow;
    gc.fillRect(cx - r, cy - r, r * 2, r * 2);
    gc.restore();
    // The lamp itself burns: a bright core, so a pool reads as light from a lamp, not a gold carpet.
    const core = gc.createRadialGradient(cx, cy, 0, cx, cy, s * 0.75);
    core.addColorStop(0, 'rgba(255,248,220,0.95)');
    core.addColorStop(0.35, 'rgba(255,226,160,0.6)');
    core.addColorStop(1, 'rgba(255,200,120,0)');
    gc.fillStyle = core;
    gc.fillRect(cx - s, cy - s, s * 2, s * 2);
  }
  const baked = { shade: shadeCanvas, glow: glowCanvas };
  cache.set(key, baked);
  return baked;
}

/** A footman's swinging lantern: a moving pool of warm light. */
export function paintLantern(ctx, x, y, s, flicker) {
  const r = 2.4 * s;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,210,130,${0.2 + flicker * 0.04})`);
  g.addColorStop(0.5, 'rgba(255,190,110,0.07)');
  g.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
