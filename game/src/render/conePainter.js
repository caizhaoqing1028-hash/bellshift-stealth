// Vision cones on screen, exactly the fan the guard's eyes cast: pale gold while he walks his round,
// amber when he is suspicious or searching, red when he has raised the alarm. Walls bite into them,
// so the safe shadow behind a bookcase is plain to see.

const COLORS = {
  calm: [255, 232, 130],
  wary: [255, 160, 60],
  alarm: [255, 70, 60],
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
  const gx = L.ox + cone.x * s;
  const gy = L.oy + cone.y * s;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  for (const p of cone.points) ctx.lineTo(L.ox + p.x * s, L.oy + p.y * s);
  ctx.closePath();
  const grad = ctx.createRadialGradient(gx, gy, s * 0.3, gx, gy, cone.range * s);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.62)`);
  grad.addColorStop(0.7, `rgba(${r},${g},${b},0.32)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0.14)`);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = `rgba(${r},${g},${b},0.95)`;
  ctx.lineWidth = Math.max(1.5, s * 0.09);
  ctx.stroke();
}
