// Vision cones on screen, exactly the fan the guard's eyes cast: pale gold while he walks his round,
// orange when he is suspicious or searching, red when he has raised the alarm. Walls bite into them,
// so the safe shadow behind a bookcase is plain to see; a dark rim keeps the edge sharp on any floor.

const COLORS = {
  calm: [255, 226, 120],
  wary: [255, 138, 36],
  alarm: [255, 52, 44],
};

export function coneColor(guard) {
  if (guard.state === 'alarm') return COLORS.alarm;
  if (guard.state === 'patrol' || guard.state === 'return') return guard.suspicion > 8 ? COLORS.wary : COLORS.calm;
  return COLORS.wary;
}

export function paintCone(ctx, L, guard) {
  const cone = guard.cone;
  if (!cone) return;
  const s = L.s;
  const [r, g, b] = coneColor(guard);
  const hot = guard.state !== 'patrol' && guard.state !== 'return' ? 1 : guard.suspicion > 8 ? 0.92 : 0.82;
  const gx = L.ox + cone.x * s;
  const gy = L.oy + cone.y * s;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  for (const p of cone.points) ctx.lineTo(L.ox + p.x * s, L.oy + p.y * s);
  ctx.closePath();
  const grad = ctx.createRadialGradient(gx, gy, s * 0.3, gx, gy, cone.range * s);
  grad.addColorStop(0, `rgba(${r},${g},${b},${0.8 * hot})`);
  grad.addColorStop(0.7, `rgba(${r},${g},${b},${0.55 * hot})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},${0.4 * hot})`);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(25,10,0,0.5)';
  ctx.lineWidth = Math.max(3.5, s * 0.24);
  ctx.stroke();
  ctx.strokeStyle = `rgba(${Math.min(255, r + 20)},${Math.min(255, g + 30)},${Math.min(255, b + 40)},1)`;
  ctx.lineWidth = Math.max(2, s * 0.12);
  ctx.stroke();
}
