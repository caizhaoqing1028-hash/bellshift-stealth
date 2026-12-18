// The people (and hounds) of the heist, seen from above: guards in their household colours with a
// lantern glow, a suspicion ring that fills toward the alarm, a ? or ! over the head, a name tag and
// what they say; Latch (YOU) in bright cyan with a glowing ring, tagged with what the house can see.

import { paintLantern } from './lightPainter.js';
import { pill, FONT_SANS } from './housePainter.js';
import { isLit } from '../world/lightAndShadow.js';
import { nearMissShowing } from '../fx/nearMissBanner.js';
import { hiddenFlashShowing } from '../fx/interactPrompts.js';
import { claimLabel } from './labelBoard.js';

// People are drawn at least this many pixels to a tile, so on the whole-house view, where a tile is
// small, every guard and the thief still read as a person at a glance.
const TOKEN_MIN = 30;
function tokenSize(s) {
  return Math.max(s, TOKEN_MIN);
}

function suspicionColor(pct) {
  if (pct >= 100) return '#ff4b3e';
  if (pct >= 58) return '#ff8a2a';
  return '#ffd15a';
}

function paintHound(ctx, x, y, s, facing, guard) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(facing);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(s * 0.08, s * 0.1, s * 0.5, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = guard.type.coat;
  ctx.strokeStyle = '#2a1608';
  ctx.lineWidth = Math.max(1.5, s * 0.07);
  ctx.beginPath();
  ctx.ellipse(-s * 0.05, 0, s * 0.42, s * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(s * 0.38, 0, s * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6b3d14';
  ctx.beginPath();
  ctx.ellipse(s * 0.33, -s * 0.15, s * 0.1, s * 0.06, 0.6, 0, Math.PI * 2);
  ctx.ellipse(s * 0.33, s * 0.15, s * 0.1, s * 0.06, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = guard.type.coat;
  ctx.lineWidth = Math.max(2, s * 0.08);
  ctx.beginPath();
  ctx.moveTo(-s * 0.45, 0);
  ctx.quadraticCurveTo(-s * 0.62, -s * 0.12, -s * 0.7, -s * 0.02);
  ctx.stroke();
  ctx.restore();
}

/** A hex colour lightened (f > 0) toward white or darkened (f < 0) toward black. */
function tint(hex, f) {
  const n = Number.parseInt(hex.slice(1), 16);
  const ch = (v) => Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f));
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

/**
 * A person seen from above, facing +x before rotation: broad shoulders in a shaded coat, arms at the
 * sides, a brimmed hat, and a face peeking out under the brim on the side he looks toward, so which
 * way a guard faces reads even when his cone is cut short.
 */
function paintPerson(ctx, x, y, s, facing, coat, trim, hat) {
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.07, y + s * 0.1, s * 0.36, s * 0.44, facing, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(facing);
  const edge = 'rgba(24,12,8,0.95)';
  const line = Math.max(1.2, s * 0.045);
  // Arms first, under the shoulders.
  ctx.fillStyle = tint(coat, -0.28);
  ctx.strokeStyle = edge;
  ctx.lineWidth = line;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * 0.06, side * s * 0.36, s * 0.13, s * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Shoulders and coat, lit from the upper left.
  const body = ctx.createLinearGradient(-s * 0.3, -s * 0.4, s * 0.3, s * 0.4);
  body.addColorStop(0, tint(coat, 0.28));
  body.addColorStop(0.55, coat);
  body.addColorStop(1, tint(coat, -0.32));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(-s * 0.02, 0, s * 0.25, s * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Livery: a band of trim across the shoulders.
  ctx.strokeStyle = trim;
  ctx.lineWidth = Math.max(1, s * 0.05);
  ctx.beginPath();
  ctx.ellipse(-s * 0.02, 0, s * 0.17, s * 0.3, 0, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();
  // Face under the hat, toward where he looks.
  ctx.fillStyle = '#f1cba3';
  ctx.strokeStyle = edge;
  ctx.lineWidth = line;
  ctx.beginPath();
  ctx.arc(s * 0.13, 0, s * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Hat: a brim and a crown, a glint on top.
  ctx.fillStyle = tint(hat, 0.3);
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.13, s * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.arc(-s * 0.02, 0, s * 0.095, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.arc(-s * 0.04, -s * 0.04, s * 0.04, 0, Math.PI * 2);
  ctx.fill();
  // Eyes on the face's front edge.
  ctx.fillStyle = 'rgba(20,10,10,0.92)';
  ctx.beginPath();
  ctx.arc(s * 0.22, -s * 0.06, s * 0.03, 0, Math.PI * 2);
  ctx.arc(s * 0.22, s * 0.06, s * 0.03, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function paintGuardLight(ctx, L, guard, time) {
  if (!guard.lantern) return;
  paintLantern(ctx, L.ox + guard.x * L.s, L.oy + guard.y * L.s, L.s, Math.sin(time * 13 + guard.id));
}

export function paintGuard(ctx, L, guard, time) {
  const s = L.s;
  const t = tokenSize(s);
  const x = L.ox + guard.x * s;
  const y = L.oy + guard.y * s;
  const big = t * 1.8;
  // A dark ring and a pale halo, so every guard stands out against any floor, lit or dark.
  ctx.strokeStyle = 'rgba(10,6,4,0.55)';
  ctx.lineWidth = Math.max(3, t * 0.18);
  ctx.beginPath();
  ctx.arc(x, y, t * 0.7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,244,214,0.6)';
  ctx.lineWidth = Math.max(1.5, t * 0.07);
  ctx.beginPath();
  ctx.arc(x, y, t * 0.7, 0, Math.PI * 2);
  ctx.stroke();
  if (guard.kind === 'hound') paintHound(ctx, x, y, big, guard.facing, guard);
  else paintPerson(ctx, x, y, big, guard.facing, guard.type.coat, guard.type.trim, guard.kind === 'porter' ? '#3a2552' : guard.kind === 'warden' ? '#0d4d45' : '#2a1414');
  if (guard.lantern) {
    const lx = x + Math.cos(guard.facing + 0.9) * t * 0.36;
    const ly = y + Math.sin(guard.facing + 0.9) * t * 0.36;
    ctx.fillStyle = '#fff0b0';
    ctx.beginPath();
    ctx.arc(lx, ly, t * 0.09 + Math.sin(time * 13 + guard.id) * t * 0.01, 0, Math.PI * 2);
    ctx.fill();
  }
  if (guard.suspicion > 1) {
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = Math.max(3, t * 0.16);
    ctx.beginPath();
    ctx.arc(x, y, t * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = suspicionColor(guard.suspicion);
    ctx.lineWidth = Math.max(2.5, t * 0.13);
    ctx.beginPath();
    ctx.arc(x, y, t * 0.92, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * guard.suspicion) / 100);
    ctx.stroke();
  }
}

/** Name tag, ? or !, and speech bubble, drawn above everything so they stay readable. */
export function paintGuardTags(ctx, L, guard, state = null) {
  const s = L.s;
  const t = tokenSize(s);
  const x = L.ox + guard.x * s;
  const y = L.oy + guard.y * s;
  const fs = Math.min(15, Math.max(10, Math.round(t * 0.5)));
  const pct = Math.round(guard.suspicion);
  const trend = guard.cooling && guard.state !== 'alarm' ? ' ↓' : '';
  const label = pct > 1 ? `${guard.name.toUpperCase()} ${pct}%${trend}` : guard.name.toUpperCase();
  // A guard off the edge of the close view keeps his tag off it too (it is only nudged in from the edge).
  const onScreen = x > L.map.x - s && x < L.map.x + L.map.w + s;
  pill(ctx, label, x, y + t * 0.98, `700 ${fs}px ${FONT_SANS}`, '#fff', pct >= 58 ? 'rgba(160,50,20,0.88)' : 'rgba(20,16,30,0.78)', 5, 2, { inside: onScreen ? L.map : null, avoid: true });
  let icon = null;
  if (guard.state === 'alarm') icon = { t: '!', bg: '#ff3b30' };
  else if (guard.state !== 'patrol' && guard.state !== 'return') icon = { t: '?', bg: '#ffb020' };
  else if (guard.suspicion > 8) icon = { t: '?', bg: '#ffd15a' };
  if (icon) {
    const iy = y - t * 1.0;
    ctx.fillStyle = icon.bg;
    ctx.strokeStyle = '#1a0d00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, iy, t * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1a0d00';
    ctx.font = `900 ${Math.min(17, Math.round(t * 0.56))}px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon.t, x, iy + 1);
  }
  // While the alarm splash says it, the guard who raised it need not say it too.
  const splash = state && state.lastAlarm && state.lastAlarm.guard === guard.id && state.time - state.lastAlarm.t < 1.6;
  // Nor need the guard who just lost you speak over the near-miss callout.
  const losing = state && nearMissShowing(state) && state.lastNearMiss.guard === guard.id;
  if (guard.bark && !splash && !losing) {
    const by = y - t * (icon ? 1.75 : 1.2);
    const font = `italic 600 ${Math.min(15, Math.max(10, Math.round(t * 0.52)))}px ${FONT_SANS}`;
    ctx.font = font;
    const w = ctx.measureText(guard.bark.text).width + 14;
    const h = Math.max(10, Math.round(t * 0.52)) + 8;
    ctx.fillStyle = 'rgba(255,252,240,0.96)';
    ctx.strokeStyle = 'rgba(40,30,20,0.9)';
    ctx.lineWidth = 1.5;
    claimLabel({ x: x - w / 2, y: by - h / 2, w, h: h + 6 });
    ctx.beginPath();
    ctx.roundRect(x - w / 2, by - h / 2, w, h, 6);
    ctx.moveTo(x - 4, by + h / 2);
    ctx.lineTo(x, by + h / 2 + 6);
    ctx.lineTo(x + 4, by + h / 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2a1a10';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(guard.bark.text, x, by + 1);
  }
}

/** What the house can see of the thief right now, in a word or two. */
export function thiefStatus(state) {
  const thief = state.player;
  if (thief.hiding) return { text: `HIDDEN IN THE ${thief.hiding.prop.toUpperCase()}`, tone: 'safe' };
  const watched = state.guards.some((g) => g.look && g.look.seen);
  if (watched) return { text: 'SEEN!', tone: 'danger' };
  const coverOrDark = state.guards.find((g) => g.look && g.look.inCone && !g.look.seen);
  if (coverOrDark) return { text: coverOrDark.look.why === 'cover' ? 'BEHIND COVER' : 'IN SHADOW', tone: 'safe' };
  if (thief.riding) return { text: 'RIDING THE ROOM', tone: 'info' };
  if (isLit(thief.light)) return { text: 'IN LAMPLIGHT', tone: 'warn' };
  if (thief.mode === 'sneak') return { text: 'SNEAKING', tone: 'safe' };
  return { text: 'IN THE DARK', tone: 'safe' };
}

export function paintThief(ctx, L, state, time) {
  const thief = state.player;
  const s = L.s;
  const t = tokenSize(s);
  const x = L.ox + thief.x * s;
  const y = L.oy + thief.y * s;
  const pulse = 0.5 + 0.5 * Math.sin(time * 5);
  // Latch wears the one colour no guard wears: bright cyan, ringed, so the eye finds you first.
  const glow = ctx.createRadialGradient(x, y, t * 0.2, x, y, t * 1.3);
  glow.addColorStop(0, 'rgba(60,220,255,0.45)');
  glow.addColorStop(1, 'rgba(60,220,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, t * 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(90,230,255,${0.7 + pulse * 0.3})`;
  ctx.lineWidth = Math.max(2.5, t * 0.14);
  ctx.beginPath();
  ctx.arc(x, y, t * (thief.hiding ? 0.85 : 0.82), 0, Math.PI * 2);
  ctx.stroke();
  if (!thief.hiding) {
    paintPerson(ctx, x, y, t * (thief.mode === 'sneak' ? 1.4 : 1.55), thief.facing, '#22b8e8', '#ffffff', '#0b2a3a');
  } else {
    ctx.fillStyle = 'rgba(110,255,210,0.9)';
    ctx.beginPath();
    ctx.ellipse(x, y, t * 0.28, t * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10241c';
    ctx.beginPath();
    ctx.arc(x, y, t * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function paintThiefTag(ctx, L, state) {
  if (nearMissShowing(state) || hiddenFlashShowing(state)) return;
  const thief = state.player;
  const s = L.s;
  const t = tokenSize(s);
  const x = L.ox + thief.x * s;
  const y = L.oy + thief.y * s;
  const status = thiefStatus(state);
  const bg = { safe: 'rgba(20,90,70,0.92)', danger: 'rgba(200,40,30,0.95)', warn: 'rgba(170,110,10,0.92)', info: 'rgba(60,70,120,0.92)' }[status.tone];
  const fs = Math.min(17, Math.max(12, Math.round(t * 0.62)));
  pill(ctx, `YOU · ${status.text}`, x, y - t * 1.2, `900 ${fs}px ${FONT_SANS}`, '#ffffff', bg, 7, 3, { inside: L.map, avoid: true });
}
