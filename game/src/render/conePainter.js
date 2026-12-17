// Vision cones on screen, exactly the fan the guard's eyes cast: gold while he walks his round,
// orange when he is suspicious or searching, red when he has raised the alarm. Walls bite into them,
// so the safe shadow behind a bookcase is plain to see, and the pockets behind low furniture where a
// crouching thief stays hidden are cut out of them in cool dark; a dark rim keeps the edge sharp.

import { spaceFor } from '../world/slidingHouse.js';
import { T_LOW } from '../world/furnitureCover.js';
import { LOW_COVER_REACH, angleGap } from '../guards/visionCone.js';

const COLORS = {
  calm: [255, 214, 64],
  wary: [255, 132, 28],
  alarm: [255, 52, 44],
};

export function coneColor(guard) {
  if (guard.state === 'alarm') return COLORS.alarm;
  if (guard.state === 'patrol' || guard.state === 'return') return guard.suspicion > 8 ? COLORS.wary : COLORS.calm;
  return COLORS.wary;
}

/**
 * The pockets of a cone where a crouching thief is hidden: behind each piece of low furniture the
 * guard can see, out to the reach low cover gives, drawn dark and cool inside the cone with a mint
 * edge, so where to duck reads at a glance.
 */
function paintCoverPockets(ctx, L, guard, state, conePath) {
  const space = spaceFor(state, guard.riding);
  const s = L.s;
  const cone = guard.cone;
  const reach = LOW_COVER_REACH;
  const pockets = [];
  const r = Math.ceil(cone.range);
  const gx = guard.x - space.ox;
  const gy = guard.y - space.oy;
  for (let ty = Math.floor(gy) - r; ty <= Math.floor(gy) + r; ty += 1) {
    for (let tx = Math.floor(gx) - r; tx <= Math.floor(gx) + r; tx += 1) {
      if (space.kindAt(tx, ty) !== T_LOW) continue;
      const cx = tx + 0.5;
      const cy = ty + 0.5;
      const d = Math.hypot(cx - gx, cy - gy);
      if (d > cone.range || d < 0.8) continue;
      if (angleGap(Math.atan2(cy - gy, cx - gx), guard.facing) > guard.type.half + 0.3) continue;
      // The tile's shadow from the guard's eyes, pushed out by the reach of low cover.
      const corners = [[tx, ty], [tx + 1, ty], [tx + 1, ty + 1], [tx, ty + 1]];
      const pts = [];
      for (const [x, y] of corners) {
        const len = Math.hypot(x - gx, y - gy) || 1;
        pts.push([x, y], [x + ((x - gx) / len) * reach, y + ((y - gy) / len) * reach]);
      }
      pockets.push(hull(pts).map(([x, y]) => [L.ox + (x + space.ox) * s, L.oy + (y + space.oy) * s]));
    }
  }
  if (!pockets.length) return;
  ctx.save();
  ctx.clip(conePath);
  ctx.beginPath();
  for (const poly of pockets) {
    poly.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
  }
  ctx.fillStyle = 'rgba(8,26,34,0.62)';
  ctx.fill('nonzero');
  ctx.strokeStyle = 'rgba(120,245,196,0.75)';
  ctx.lineWidth = Math.max(1.5, s * 0.07);
  ctx.setLineDash([s * 0.18, s * 0.14]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function hull(points) {
  const pts = points.map((p) => [p[0], p[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (const p of pts.slice().reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

export function paintCone(ctx, L, guard, state = null) {
  const cone = guard.cone;
  if (!cone) return;
  const s = L.s;
  const [r, g, b] = coneColor(guard);
  const hot = guard.state !== 'patrol' && guard.state !== 'return' ? 1 : guard.suspicion > 8 ? 0.92 : 0.82;
  const gx = L.ox + cone.x * s;
  const gy = L.oy + cone.y * s;
  const path = new Path2D();
  path.moveTo(gx, gy);
  for (const p of cone.points) path.lineTo(L.ox + p.x * s, L.oy + p.y * s);
  path.closePath();
  const grad = ctx.createRadialGradient(gx, gy, s * 0.3, gx, gy, cone.range * s);
  grad.addColorStop(0, `rgba(${r},${g},${b},${0.8 * hot})`);
  grad.addColorStop(0.7, `rgba(${r},${g},${b},${0.55 * hot})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},${0.4 * hot})`);
  ctx.fillStyle = grad;
  ctx.fill(path);
  if (state) paintCoverPockets(ctx, L, guard, state, path);
  ctx.strokeStyle = 'rgba(25,10,0,0.5)';
  ctx.lineWidth = Math.max(3.5, s * 0.24);
  ctx.stroke(path);
  ctx.strokeStyle = `rgba(${Math.min(255, r + 20)},${Math.min(255, g + 30)},${Math.min(255, b + 40)},1)`;
  ctx.lineWidth = Math.max(2, s * 0.12);
  ctx.stroke(path);
}
