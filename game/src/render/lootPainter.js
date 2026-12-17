// The things worth stealing, drawn where their rooms carry them: the night's named treasure with a
// gold halo and its name, pieces of silver, bags of marbles, and marbles in flight.

import { pickupPosition } from '../items/treasureAndSilver.js';
import { marbleInFlight } from '../items/marbles.js';
import { pill, FONT_SANS } from './housePainter.js';
import { onMap } from './layout.js';

export function paintPickups(ctx, L, state, time) {
  const s = L.s;
  for (const pickup of state.pickups) {
    if (pickup.taken) continue;
    const at = pickupPosition(state, pickup);
    const x = L.ox + at.x * s;
    const y = L.oy + at.y * s;
    if (pickup.kind === 'silver') {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(x + 2, y + 3, s * 0.24, s * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createRadialGradient(x - s * 0.08, y - s * 0.08, 1, x, y, s * 0.26);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#9aa6b8');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, s * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5b6578';
      ctx.lineWidth = 1;
      ctx.stroke();
      const tw = 0.5 + 0.5 * Math.sin(time * 4 + at.x);
      ctx.fillStyle = `rgba(255,255,255,${tw})`;
      ctx.fillRect(x + s * 0.12, y - s * 0.3, 2, s * 0.2);
      ctx.fillRect(x + s * 0.03, y - s * 0.21, s * 0.2, 2);
    } else {
      for (const [dx, dy, c] of [[-0.14, 0.05, '#5aa9ff'], [0.12, 0.08, '#7cf0d0'], [0, -0.12, '#c08bff']]) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x + dx * s, y + dy * s, s * 0.11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.arc(x + dx * s - 1, y + dy * s - 1, s * 0.04, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const t = state.treasure;
  if (!t.taken) {
    const at = pickupPosition(state, t);
    const x = L.ox + at.x * s;
    const y = L.oy + at.y * s;
    const pulse = 0.5 + 0.5 * Math.sin(time * 3);
    const halo = ctx.createRadialGradient(x, y, 1, x, y, s * (1.2 + pulse * 0.3));
    halo.addColorStop(0, 'rgba(255,220,110,0.75)');
    halo.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, s * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd34d';
    ctx.strokeStyle = '#7a4d00';
    ctx.lineWidth = Math.max(1.5, s * 0.08);
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.42);
    ctx.lineTo(x + s * 0.34, y);
    ctx.lineTo(x, y + s * 0.42);
    ctx.lineTo(x - s * 0.34, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff6c8';
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.26);
    ctx.lineTo(x + s * 0.12, y - s * 0.02);
    ctx.lineTo(x - s * 0.08, y);
    ctx.closePath();
    ctx.fill();
  }
  for (const marble of state.marbles) {
    const p = marbleInFlight(marble);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(L.ox + p.x * s + 2, L.oy + p.y * s + 2, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7cd5ff';
    ctx.beginPath();
    ctx.arc(L.ox + p.x * s, L.oy + (p.y - p.lift) * s, s * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The treasure's name over it, drawn with the other labels so it keeps clear of the people. */
export function paintTreasureLabel(ctx, L, state) {
  const t = state.treasure;
  if (!t || t.taken) return;
  const s = L.s;
  const at = pickupPosition(state, t);
  // Out of view, the edge pointer names it instead.
  if (!onMap(L, at.x, at.y, -L.s)) return;
  pill(ctx, t.name.toUpperCase(), L.ox + at.x * s, L.oy + at.y * s - s * 0.95, `800 ${Math.min(15, Math.max(10, Math.round(s * 0.5)))}px ${FONT_SANS}`, '#3a2400', '#ffd76a', 6, 2, { inside: L.map, avoid: true });
}
