// After the heist: the route you took, drawn over the house. Mint where you walked, gold where a
// sliding room carried you, a ring where you hid. It shows the bell doing half the work.

export function paintRouteReplay(ctx, L, state) {
  const trail = state.trail ?? [];
  if (trail.length < 2) return;
  const s = L.s;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 1; i < trail.length; i += 1) {
    const a = trail[i - 1];
    const b = trail[i];
    if (Math.hypot(b.x - a.x, b.y - a.y) < 0.01) continue;
    const ride = a.riding || b.riding;
    ctx.strokeStyle = ride ? 'rgba(255,205,90,0.95)' : 'rgba(127,255,212,0.9)';
    ctx.lineWidth = ride ? Math.max(3, s * 0.22) : Math.max(2.5, s * 0.16);
    ctx.setLineDash(ride ? [s * 0.4, s * 0.25] : []);
    ctx.beginPath();
    ctx.moveTo(L.ox + a.x * s, L.oy + a.y * s);
    ctx.lineTo(L.ox + b.x * s, L.oy + b.y * s);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const p of trail) {
    if (!p.hiding) continue;
    ctx.strokeStyle = 'rgba(127,255,212,0.95)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(L.ox + p.x * s, L.oy + p.y * s, s * 0.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  const first = trail[0];
  const last = trail[trail.length - 1];
  for (const [p, color] of [[first, '#c2d3ff'], [last, '#8ff0b8']]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(L.ox + p.x * s, L.oy + p.y * s, s * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
