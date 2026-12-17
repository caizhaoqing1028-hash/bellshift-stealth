// Night over the house and lamplight in it. Each room gets a dusk overlay with its lamps' pools cut
// out and a warm glow laid on top, so the lit floor (where you are seen) reads bright and gold and the
// dark floor (where you are safe) reads cool and dim. Baked per room until a lamp is snuffed.

import { ROOM } from '../world/furnitureCover.js';
import { canvasOf } from './floorTextures.js';

const cache = new Map();
export const DUSK = 'rgba(8,12,44,0.62)';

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
  sc.fillStyle = 'rgba(12,16,44,0.28)';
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
    const cut = sc.createRadialGradient(cx, cy, 0, cx, cy, r);
    cut.addColorStop(0, 'rgba(0,0,0,1)');
    cut.addColorStop(0.65, 'rgba(0,0,0,0.85)');
    cut.addColorStop(1, 'rgba(0,0,0,0)');
    sc.fillStyle = cut;
    sc.fillRect(cx - r, cy - r, r * 2, r * 2);
    sc.restore();
    gc.save();
    poolPath(gc, lamp.pool, s);
    gc.clip();
    const glow = gc.createRadialGradient(cx, cy, 0, cx, cy, r);
    glow.addColorStop(0, 'rgba(255,214,140,0.6)');
    glow.addColorStop(0.55, 'rgba(255,190,110,0.24)');
    glow.addColorStop(1, 'rgba(255,180,100,0)');
    gc.fillStyle = glow;
    gc.fillRect(cx - r, cy - r, r * 2, r * 2);
    gc.restore();
    // The lit edge, a soft warm rim (no hard line) so the boundary of "seen" reads without competing
    // with the guards' cones.
    gc.save();
    poolPath(gc, lamp.pool, s);
    gc.strokeStyle = 'rgba(255,205,130,0.16)';
    gc.lineWidth = Math.max(3, s * 0.3);
    gc.stroke();
    gc.restore();
  }
  const baked = { shade: shadeCanvas, glow: glowCanvas };
  cache.set(key, baked);
  return baked;
}

/** A footman's swinging lantern: a moving pool of warm light. */
export function paintLantern(ctx, x, y, s, flicker) {
  const r = 2.4 * s;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,210,130,${0.34 + flicker * 0.05})`);
  g.addColorStop(0.5, 'rgba(255,190,110,0.12)');
  g.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
