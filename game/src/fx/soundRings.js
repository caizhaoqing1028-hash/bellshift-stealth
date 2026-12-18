// Sound you can see. Every noise spreads as a ring as far as it carries: your steps in mint, guards'
// steps in amber (drawn through walls and named when you cannot see the guard, so you know where he
// is), a marble's clatter in blue with a CLINK, a bell-rope in gold, a bark, a shout and the alarm
// bell in red.

import { FONT_SANS } from '../render/housePainter.js';
import { spaceFor } from '../world/slidingHouse.js';
import { clearSightLine } from '../world/lineOfSight.js';
import { claimLabel, freeLabelSpot } from '../render/labelBoard.js';
import { paintPlate } from '../render/textStyle.js';

const STYLE = {
  step: { color: [140, 255, 215], label: null },
  guardStep: { color: [255, 178, 80], label: null },
  clink: { color: [120, 200, 255], label: 'CLINK!' },
  rope: { color: [255, 210, 90], label: 'DONG!' },
  bark: { color: [255, 90, 70], label: 'WOOF!' },
  alarmBell: { color: [255, 60, 50], label: 'DONG! DONG!' },
  shout: { color: [255, 110, 80], label: 'STOP, THIEF!' },
  snuff: { color: [200, 200, 220], label: 'pff' },
};

/** Guards the thief cannot see right now: their footsteps are what tell you where they are. */
function unseenGuards(state) {
  const thief = state.player;
  const out = new Set();
  for (const guard of state.guards) {
    if (guard.riding !== thief.riding) {
      out.add(guard.id);
      continue;
    }
    const space = spaceFor(state, thief.riding);
    if (!clearSightLine(space.kindAt, thief.x - space.ox, thief.y - space.oy, guard.x - space.ox, guard.y - space.oy)) out.add(guard.id);
  }
  return out;
}

/** Is this guard named on screen by his footsteps (heard through a wall, out of the thief's sight)? */
export function namedBySteps(state, guard) {
  return state.rings.some((r) => r.kind === 'guardStep' && r.guard === guard.id) && unseenGuards(state).has(guard.id);
}

export function paintSoundRings(ctx, L, state) {
  const s = L.s;
  const unseen = unseenGuards(state);
  const newest = new Map();
  for (const ring of state.rings) {
    if (ring.kind !== 'guardStep' || !unseen.has(ring.guard)) continue;
    const best = newest.get(ring.guard);
    if (!best || ring.t < best.t) newest.set(ring.guard, ring);
  }
  for (const ring of state.rings) {
    const style = STYLE[ring.kind] ?? STYLE.step;
    const k = Math.min(1, ring.t / 0.9);
    const radius = ring.r * (0.25 + 0.75 * Math.sqrt(k));
    const guardStep = ring.kind === 'guardStep';
    const alpha = guardStep ? 0.3 + 0.65 * (1 - k) : (1 - k) * 0.95;
    const [r, g, b] = style.color;
    const x = L.ox + ring.x * s;
    const y = L.oy + ring.y * s;
    if (guardStep) {
      ctx.strokeStyle = `rgba(30,14,0,${alpha * 0.5})`;
      ctx.lineWidth = Math.max(3.5, s * 0.26);
      ctx.beginPath();
      ctx.arc(x, y, radius * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([s * 0.3, s * 0.17]);
    }
    ctx.strokeStyle = `rgba(${r},${g},${b},${alpha})`;
    ctx.lineWidth = Math.max(2, s * (guardStep ? 0.16 : 0.11));
    ctx.beginPath();
    ctx.arc(x, y, radius * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // A guard you cannot see is named by his steps, heard through the wall.
    if (guardStep && newest.get(ring.guard) === ring) {
      const guard = state.guards[ring.guard];
      ctx.font = `900 ${Math.min(13, Math.max(10, Math.round(s * 0.42)))}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const text = `STEPS · ${guard.name.toUpperCase()}`;
      const tw = ctx.measureText(text).width + 12;
      const th = Math.min(13, Math.max(10, Math.round(s * 0.42))) + 6;
      // Kept inside the map, so a guard near its edge is still named.
      const lx = Math.max(L.map.x + 4, Math.min(L.map.x + L.map.w - tw - 4, x - tw / 2));
      const ly = Math.max(L.map.y + 4, Math.min(L.map.y + L.map.h - th - 4, y - (ring.r + 0.35) * s - th / 2));
      const spot = freeLabelSpot(lx, ly, tw, th);
      const ty = spot.y + th / 2;
      const sx = spot.x + tw / 2;
      paintPlate(ctx, sx - tw / 2, ty - th / 2, tw, th, 'rgba(26,18,12,0.88)');
      ctx.fillStyle = 'rgb(255,190,95)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, sx, ty + 0.5);
    }
    // While the ALARM BELL! slab says it, the bell's own ring need not.
    const splashSays = ring.kind === 'alarmBell' && state.lastAlarm && state.time - state.lastAlarm.t < 1.6;
    if (style.label && k < 0.8 && !splashSays) {
      // A small noise is named over where it happened; a big one rides on its own ring, clear of the
      // guard who made it.
      const big = ring.r >= 5;
      const ly = big ? (y - radius * s > L.map.y + 70 ? y - radius * s : y + radius * s) : y - s * 0.9;
      ctx.font = `900 ${Math.min(big ? 22 : 18, Math.max(12, Math.round(s * (big ? 1.1 : 0.9))))}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(10,10,20,0.9)';
      const lw = ctx.measureText(style.label).width + 6;
      const lh = Math.min(big ? 22 : 18, Math.max(12, Math.round(s * (big ? 1.1 : 0.9)))) + 4;
      claimLabel({ x: x - lw / 2, y: ly - lh / 2, w: lw, h: lh });
      ctx.strokeText(style.label, x, ly);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillText(style.label, x, ly);
    }
  }
}
