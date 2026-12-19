// Patrol routes drawn on the floor: each walking guard's loop as a dotted line with numbered stops
// and arrows, each sentry's sweep as an arc. They ride their rooms, so a route always sits where the
// guard will really walk. Press V to brighten every route and see the whole watch at once.

import { patrolPoints } from '../guards/patrolRoutes.js';
import { FONT_SANS } from './housePainter.js';
import { nearMissShowing } from '../fx/nearMissBanner.js';

function rgba(hex, a) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function paintPatrolRoutes(ctx, L, state, bright) {
  const s = L.s;
  for (const guard of state.guards) {
    // The guard who has just lost the thief is the near-miss callout's subject: his loop waits until
    // the callout is gone, so the moment reads clean.
    if (nearMissShowing(state) && state.lastNearMiss.guard === guard.id) continue;
    // A guard who has left his round (to look into a noise, to search, at the alarm) is not walking his
    // loop, so it is not drawn until he heads back to it; press V to see every loop anyway.
    if (!bright && guard.state !== 'patrol' && guard.state !== 'return') continue;
    const points = patrolPoints(state, guard);
    const color = guard.type.coat;
    const alpha = bright ? 0.95 : 0.55;
    if (guard.type.sentry || guard.post.sweep || points.length === 1) {
      const p = points[0];
      const sweep = guard.post.sweep ?? [-60, 60];
      const a0 = (sweep[0] * Math.PI) / 180;
      const a1 = (sweep[1] * Math.PI) / 180;
      ctx.strokeStyle = rgba(color, alpha);
      ctx.lineWidth = Math.max(1.5, s * 0.09);
      ctx.setLineDash([s * 0.18, s * 0.14]);
      ctx.beginPath();
      ctx.arc(L.ox + p.x * s, L.oy + p.y * s, s * 1.4, a0, a1);
      ctx.stroke();
      ctx.setLineDash([]);
      continue;
    }
    // A dark bed under the dashes, so a round reads on lit floor and dark alike.
    const trace = () => {
      ctx.beginPath();
      points.forEach((p, i) => (i === 0 ? ctx.moveTo(L.ox + p.x * s, L.oy + p.y * s) : ctx.lineTo(L.ox + p.x * s, L.oy + p.y * s)));
      ctx.closePath();
    };
    ctx.strokeStyle = 'rgba(10,8,16,0.45)';
    ctx.lineWidth = Math.max(3, s * 0.2);
    trace();
    ctx.stroke();
    ctx.strokeStyle = rgba(color, alpha);
    ctx.lineWidth = Math.max(2, s * 0.11);
    ctx.setLineDash([s * 0.24, s * 0.16]);
    trace();
    ctx.stroke();
    ctx.setLineDash([]);
    points.forEach((p, i) => {
      const next = points[(i + 1) % points.length];
      const mx = (p.x + next.x) / 2;
      const my = (p.y + next.y) / 2;
      const a = Math.atan2(next.y - p.y, next.x - p.x);
      ctx.fillStyle = rgba(color, alpha);
      ctx.beginPath();
      ctx.moveTo(L.ox + mx * s + Math.cos(a) * s * 0.38, L.oy + my * s + Math.sin(a) * s * 0.38);
      ctx.lineTo(L.ox + mx * s + Math.cos(a + 2.5) * s * 0.32, L.oy + my * s + Math.sin(a + 2.5) * s * 0.32);
      ctx.lineTo(L.ox + mx * s + Math.cos(a - 2.5) * s * 0.32, L.oy + my * s + Math.sin(a - 2.5) * s * 0.32);
      ctx.closePath();
      ctx.fill();
      const px = L.ox + p.x * s;
      const py = L.oy + p.y * s;
      ctx.fillStyle = 'rgba(15,12,20,0.85)';
      ctx.beginPath();
      ctx.arc(px, py, s * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(color, alpha);
      ctx.lineWidth = Math.max(1.5, s * 0.09);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = `800 ${Math.max(9, Math.round(s * 0.5))}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), px, py + 0.5);
    });
  }
}
