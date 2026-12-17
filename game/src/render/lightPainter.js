// Night over the house and lamplight in it. Each room gets a dusk overlay with its lamps' pools cut
// out and a warm glow laid on top, so the lit floor (where you are seen) reads bright and gold and the
// dark floor (where you are safe) reads cool and dim. Baked per room until a lamp is snuffed.

import { ROOM } from '../world/furnitureCover.js';
import { canvasOf } from './floorTextures.js';

const cache = new Map();
export const DUSK = 'rgba(8,12,36,0.66)';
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
    // Lit out to the edge of "seen" (LIT_EDGE of the radius), then the dark comes back at once.
    const cut = sc.createRadialGradient(cx, cy, 0, cx, cy, r);
    cut.addColorStop(0, 'rgba(0,0,0,1)');
    cut.addColorStop(LIT_EDGE - 0.08, 'rgba(0,0,0,0.94)');
    cut.addColorStop(LIT_EDGE - 0.01, 'rgba(0,0,0,0.88)');
    cut.addColorStop(LIT_EDGE + 0.03, 'rgba(0,0,0,0.2)');
    cut.addColorStop(1, 'rgba(0,0,0,0)');
    sc.fillStyle = cut;
    sc.fillRect(cx - r, cy - r, r * 2, r * 2);
    sc.restore();
    gc.save();
    poolPath(gc, lamp.pool, s);
    gc.clip();
    const glow = gc.createRadialGradient(cx, cy, 0, cx, cy, r);
    glow.addColorStop(0, 'rgba(255,218,150,0.82)');
    glow.addColorStop(0.55, 'rgba(255,192,112,0.4)');
    glow.addColorStop(LIT_EDGE - 0.01, 'rgba(255,186,106,0.28)');
    glow.addColorStop(LIT_EDGE + 0.03, 'rgba(255,180,100,0.03)');
    glow.addColorStop(1, 'rgba(255,180,100,0)');
    gc.fillStyle = glow;
    gc.fillRect(cx - r, cy - r, r * 2, r * 2);
    gc.restore();
    // The edge of "seen": a thin warm line where the lamp's light stops counting, inside the pool's
    // own shape (furniture still throws its shadow across it).
    gc.save();
    poolPath(gc, lamp.pool, s);
    gc.clip();
    gc.beginPath();
    gc.arc(cx, cy, r * LIT_EDGE, 0, Math.PI * 2);
    gc.strokeStyle = 'rgba(255,214,140,0.45)';
    gc.lineWidth = Math.max(1.5, s * 0.07);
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
  g.addColorStop(0, `rgba(255,210,130,${0.2 + flicker * 0.04})`);
  g.addColorStop(0.5, 'rgba(255,190,110,0.07)');
  g.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
