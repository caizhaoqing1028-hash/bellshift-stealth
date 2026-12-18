// The escape plan: what to do when a guard has noticed you. It names the guard whose suspicion is
// highest and what he is doing about you right now, then the four ways out of his sight the game
// gives you, the one that fits the moment lit up. Seen is never the end: his ring only fills while he
// can see you, and drains the moment you break his sight.

import { FONT_SANS } from '../render/housePainter.js';
import { hidingPlaceNear } from '../player/hidingPlaces.js';
import { bellRopeNear } from '../items/bellRopes.js';

const FIXES = [
  { key: 'duck', word: 'DUCK', how: 'crouch (SHIFT) behind mint cover' },
  { key: 'hide', word: 'HIDE', how: 'step into a wardrobe or clock [E]' },
  { key: 'ride', word: 'RIDE', how: 'ride your room away at the bell' },
  { key: 'lure', word: 'LURE', how: 'throw a marble to send him off' },
];

const ROW = 17;
export const ESCAPE_PLAN_HEIGHT = 46 + FIXES.length * ROW + 4;

/** The guard most on to you, if any is. */
function hunter(state) {
  let best = null;
  for (const g of state.guards) {
    const keen = g.state === 'alarm' ? 200 : g.suspicion;
    if (keen > 1 && (!best || keen > best.keen)) best = { guard: g, keen };
  }
  return best ? best.guard : null;
}

/** What the guard is doing about you, in a few words, and the fix that fits it best. */
function reading(state, guard) {
  const name = guard.name.toUpperCase();
  const pct = Math.round(guard.suspicion);
  const look = guard.look ?? {};
  if (guard.state === 'alarm') return { line: `${name} RAISED THE ALARM: run for cover`, tone: '#ff6a5a', best: 'hide' };
  if (look.seen) return { line: `${name} SEES YOU ${pct}%: break his sight!`, tone: '#ff8a2a', best: 'duck' };
  if (look.inCone && look.why === 'cover') return { line: `${name} ${pct}%: lost you behind cover`, tone: '#ffd15a', best: 'duck' };
  if (look.inCone && look.why === 'dark') return { line: `${name} ${pct}%: lost you in the dark`, tone: '#ffd15a', best: 'duck' };
  if (guard.riding && guard.riding === state.player.riding) return { line: `${name} ${pct}%: rides with you: let a bell part you`, tone: '#ffd15a', best: 'ride' };
  if (guard.state !== 'patrol' && guard.state !== 'return') return { line: `${name} ${pct}%: hunting where he lost you`, tone: '#ff9a3a', best: 'lure' };
  return { line: `${name} ${pct}%: his suspicion drains`, tone: '#9fe3b0', best: 'duck' };
}

export function paintEscapePlan(ctx, x, y, w, state) {
  const guard = hunter(state);
  const read = guard ? reading(state, guard) : { line: 'If a guard sees you, his ring fills:', tone: '#efe2c6', best: null };
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e8c46a';
  ctx.font = `800 13px ${FONT_SANS}`;
  ctx.fillText(guard ? 'SPOTTED · GET AWAY' : 'SPOTTED? GET AWAY', x, y + 10);
  ctx.fillStyle = read.tone;
  ctx.font = `800 12px ${FONT_SANS}`;
  let line = read.line;
  while (ctx.measureText(line).width > w && line.length > 8) line = `${line.slice(0, -2)}…`;
  ctx.fillText(line, x, y + 28);
  // A place to hide or a rope within reach right now lights its fix too.
  const t = state.player;
  const near = { hide: !t.hiding && !!hidingPlaceNear(state, t.x, t.y), ride: !!bellRopeNear(state, t.x, t.y) };
  FIXES.forEach((fix, i) => {
    const fy = y + 48 + i * ROW;
    const lit = fix.key === read.best || near[fix.key];
    if (lit) {
      ctx.fillStyle = 'rgba(120,245,196,0.16)';
      ctx.beginPath();
      ctx.roundRect(x - 4, fy - 8, w + 8, ROW - 1, 5);
      ctx.fill();
    }
    ctx.fillStyle = lit ? '#78f5c4' : '#c9a24c';
    ctx.font = `900 12px ${FONT_SANS}`;
    ctx.fillText(`${i + 1} ${fix.word}`, x, fy);
    ctx.fillStyle = lit ? '#eafff6' : '#d9c39a';
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.fillText(fix.how, x + 58, fy);
  });
}
