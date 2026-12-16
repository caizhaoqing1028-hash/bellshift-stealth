// A doorway with no open doorway facing it is barred: iron bars across the gap, so it is plain at a
// glance which way you can go until the next bell changes it.

import { DOOR_TILES } from '../world/furnitureCover.js';
import { doorwayOpen } from '../world/doorways.js';

export function paintBarredDoors(ctx, L, state, room, px, py) {
  const s = L.s;
  for (const side of Object.keys(DOOR_TILES)) {
    if (!room.bp.doors[side]) continue;
    if (doorwayOpen(state.house, room, side, state.gates)) continue;
    const tiles = DOOR_TILES[side];
    const x0 = Math.min(tiles[0][0], tiles[1][0]);
    const y0 = Math.min(tiles[0][1], tiles[1][1]);
    const horizontal = side === 'N' || side === 'S';
    const w = horizontal ? 2 * s : s;
    const h = horizontal ? s : 2 * s;
    const x = px + x0 * s;
    const y = py + y0 * s;
    ctx.fillStyle = 'rgba(40,36,44,0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#a7a2ad';
    ctx.lineWidth = Math.max(1, s * 0.08);
    const bars = 5;
    ctx.beginPath();
    for (let i = 1; i < bars; i += 1) {
      if (horizontal) {
        ctx.moveTo(x + (w * i) / bars, y + 2);
        ctx.lineTo(x + (w * i) / bars, y + h - 2);
      } else {
        ctx.moveTo(x + 2, y + (h * i) / bars);
        ctx.lineTo(x + w - 2, y + (h * i) / bars);
      }
    }
    ctx.stroke();
  }
}
