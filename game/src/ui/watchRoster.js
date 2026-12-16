// The watch: every guard of the heist by name and kind, what he is doing (on rounds, suspicious,
// investigating, searching, raising the alarm, riding a room) and how full his suspicion is.

import { FONT_SANS, FONT_SERIF } from '../render/housePainter.js';

const STATE_WORDS = {
  patrol: 'ON ROUNDS',
  suspicious: 'SUSPICIOUS',
  investigate: 'INVESTIGATING',
  search: 'SEARCHING',
  return: 'BACK TO ROUNDS',
  alarm: 'ALARM!',
};

export function guardActivity(guard) {
  if (guard.riding) return 'RIDING A ROOM';
  if (guard.state === 'patrol' && (guard.type.sentry || guard.post.sweep)) return 'ON WATCH';
  return STATE_WORDS[guard.state] ?? guard.state.toUpperCase();
}

export function paintWatchRoster(ctx, x, y, w, state) {
  ctx.fillStyle = '#e8c46a';
  ctx.font = `800 15px ${FONT_SERIF}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE WATCH', x, y + 10);
  ctx.fillStyle = '#b8a07a';
  ctx.font = `600 11px ${FONT_SANS}`;
  ctx.fillText(`${state.guards.length} on duty`, x + 100, y + 10);
  let row = y + 30;
  for (const guard of state.guards) {
    const pct = Math.round(guard.suspicion);
    ctx.fillStyle = guard.type.coat;
    ctx.beginPath();
    ctx.arc(x + 7, row, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff1d0';
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.fillText(guard.name, x + 18, row);
    const nameW = ctx.measureText(guard.name).width;
    const activity = guardActivity(guard);
    const trend = guard.cooling && guard.state !== 'alarm' ? ' ↓' : '';
    const status = pct > 1 ? `${activity} ${pct}%${trend}` : activity;
    ctx.font = `800 11px ${FONT_SANS}`;
    const statusW = ctx.measureText(status).width;
    ctx.fillStyle = '#a99674';
    ctx.font = `600 11px ${FONT_SANS}`;
    // The guard's kind goes between name and status only if it fits there.
    if (x + 24 + nameW + ctx.measureText(guard.type.label).width < x + w - statusW - 8) ctx.fillText(guard.type.label, x + 24 + nameW, row);
    ctx.textAlign = 'right';
    ctx.font = `800 11px ${FONT_SANS}`;
    ctx.fillStyle = guard.state === 'alarm' ? '#ff5a4a' : guard.state === 'patrol' || guard.state === 'return' ? '#8fd8b0' : '#ffb23a';
    ctx.fillText(status, x + w, row);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(x + 18, row + 9, w - 18, 4);
    ctx.fillStyle = pct >= 100 ? '#ff4438' : pct >= 58 ? '#ff9a2e' : '#ffd15a';
    ctx.fillRect(x + 18, row + 9, ((w - 18) * Math.min(100, pct)) / 100, 4);
    row += 27;
  }
  return row - y;
}
