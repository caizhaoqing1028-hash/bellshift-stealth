// Vision cones on screen, exactly the fan the guard's eyes cast: gold while he walks his round,
// orange when he is suspicious or searching, red when he has raised the alarm. Walls bite into them,
// so the safe shadow behind a bookcase is plain to see, and the pockets behind low furniture where a
// crouching thief stays hidden are cut out of them and shaded dark; a thin bright rim keeps the edge.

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
 * guard can see, out to the reach low cover gives. They are cut out of the cone, so the gaze is seen
 * to stop at the furniture the way it stops at a wall, and where to duck reads at a glance.
 */
function coverPockets(L, guard, state) {
  const space = spaceFor(state, guard.riding);
  const s = L.s;
  const cone = guard.cone;
  const reach = LOW_COVER_REACH;
  const path = new Path2D();
  let any = false;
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
      hull(pts).forEach(([x, y], i) => {
        const px = L.ox + (x + space.ox) * s;
        const py = L.oy + (y + space.oy) * s;
        if (i === 0) path.moveTo(px, py);
        else path.lineTo(px, py);
      });
      path.closePath();
      any = true;
    }
  }
  return any ? path : null;
}

let scratch = null;
function scratchCanvas(w, h) {
  if (!scratch) scratch = document.createElement('canvas');
  if (scratch.width < w) scratch.width = w;
  if (scratch.height < h) scratch.height = h;
  return scratch;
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
  // The fill is laid on a scratch canvas first, so the cover pockets can be cut out of it.
  const xs = [gx, ...cone.points.map((p) => L.ox + p.x * s)];
  const ys = [gy, ...cone.points.map((p) => L.oy + p.y * s)];
  const bx = Math.floor(Math.min(...xs)) - 2;
  const by = Math.floor(Math.min(...ys)) - 2;
  const bw = Math.ceil(Math.max(...xs)) - bx + 4;
  const bh = Math.ceil(Math.max(...ys)) - by + 4;
  const pockets = state && typeof document !== 'undefined' ? coverPockets(L, guard, state) : null;
  // A beam of light, not a painted shape: bright at his eyes and fading with distance, laid on with
  // 'screen' so it lightens the floor it falls on.
  const fillOn = (c, dx, dy) => {
    c.save();
    c.translate(dx, dy);
    const grad = c.createRadialGradient(gx, gy, s * 0.3, gx, gy, cone.range * s);
    grad.addColorStop(0, `rgba(${r},${g},${b},${0.85 * hot})`);
    grad.addColorStop(0.5, `rgba(${r},${g},${b},${0.52 * hot})`);
    grad.addColorStop(0.85, `rgba(${r},${g},${b},${0.26 * hot})`);
    grad.addColorStop(1, `rgba(${r},${g},${b},${0.04 * hot})`);
    c.fillStyle = grad;
    c.fill(path);
    if (pockets) {
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = 'rgba(0,0,0,0.92)';
      c.fill(pockets);
    }
    c.restore();
  };
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  if (pockets && bw > 0 && bh > 0) {
    const sc = scratchCanvas(bw, bh);
    const sctx = sc.getContext('2d');
    sctx.clearRect(0, 0, bw, bh);
    fillOn(sctx, -bx, -by);
    ctx.drawImage(sc, 0, 0, bw, bh, bx, by, bw, bh);
  } else {
    fillOn(ctx, 0, 0);
  }
  ctx.restore();
  // The shadow a piece of low furniture throws in his gaze: a dark notch, whatever the floor under it.
  if (pockets) {
    ctx.save();
    ctx.clip(path);
    ctx.fillStyle = 'rgba(6,8,22,0.5)';
    ctx.fill(pockets);
    ctx.restore();
  }
  // A thin bright edge over a faint dark one, so the edge of the gaze reads on any floor, lit or
  // dark; both fade out toward the end of his sight, where the beam itself dies away.
  const fading = (rgb, a) => {
    const e = ctx.createRadialGradient(gx, gy, 0, gx, gy, cone.range * s);
    e.addColorStop(0, `rgba(${rgb},${a})`);
    e.addColorStop(0.72, `rgba(${rgb},${a})`);
    e.addColorStop(1, `rgba(${rgb},0)`);
    return e;
  };
  ctx.strokeStyle = fading('0,0,0', 0.38);
  ctx.lineWidth = Math.max(3, s * 0.13);
  ctx.stroke(path);
  const pale = (c) => Math.round(c + (255 - c) * 0.2);
  ctx.strokeStyle = fading(`${pale(r)},${pale(g)},${pale(b)}`, 0.95);
  ctx.lineWidth = Math.max(2, s * 0.08);
  ctx.stroke(path);
}
