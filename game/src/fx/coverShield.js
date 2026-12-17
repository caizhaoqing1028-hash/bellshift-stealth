// Why a gaze finds nothing: when a guard looks straight at you but the low furniture in between hides
// you (you are crouched behind it), that piece lights up mint inside his cone and a mint shield arc
// stands between you and him. The cone still covers the floor, and the picture says why you are safe.

import { spaceFor } from '../world/slidingHouse.js';
import { T_LOW } from '../world/furnitureCover.js';
import { LOW_COVER_REACH } from '../guards/visionCone.js';

/** The low-furniture tiles that stand between this guard and the thief, close to the thief. */
function shieldingTiles(state, guard) {
  const thief = state.player;
  const space = spaceFor(state, guard.riding);
  const d = Math.hypot(thief.x - guard.x, thief.y - guard.y);
  const steps = Math.max(1, Math.ceil(d / 0.2));
  const found = new Map();
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    if (d * (1 - t) > LOW_COVER_REACH) continue;
    const lx = Math.floor(guard.x + (thief.x - guard.x) * t - space.ox);
    const ly = Math.floor(guard.y + (thief.y - guard.y) * t - space.oy);
    if (space.kindAt(lx, ly) === T_LOW) found.set(`${lx},${ly}`, { x: lx + space.ox, y: ly + space.oy });
  }
  return [...found.values()];
}

export function paintCoverShield(ctx, L, state) {
  const thief = state.player;
  if (thief.hiding || state.status !== 'play') return;
  const s = L.s;
  for (const guard of state.guards) {
    const look = guard.look;
    if (!look || !look.inCone || look.why !== 'cover') continue;
    for (const tile of shieldingTiles(state, guard)) {
      const px = L.ox + tile.x * s;
      const py = L.oy + tile.y * s;
      ctx.fillStyle = 'rgba(120,245,196,0.38)';
      ctx.fillRect(px + 1, py + 1, s - 2, s - 2);
      ctx.strokeStyle = 'rgba(150,255,215,1)';
      ctx.lineWidth = Math.max(2, s * 0.12);
      ctx.strokeRect(px + 1, py + 1, s - 2, s - 2);
    }
    const x = L.ox + thief.x * s;
    const y = L.oy + thief.y * s;
    const a = Math.atan2(guard.y - thief.y, guard.x - thief.x);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(10,40,30,0.8)';
    ctx.lineWidth = Math.max(5, s * 0.3);
    ctx.beginPath();
    ctx.arc(x, y, s * 1.3, a - 0.8, a + 0.8);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(150,255,215,1)';
    ctx.lineWidth = Math.max(3, s * 0.17);
    ctx.beginPath();
    ctx.arc(x, y, s * 1.3, a - 0.8, a + 0.8);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
}
