// Sound you can see. Every noise spreads as a ring as far as it carries: your steps in mint, guards'
// steps in amber (drawn through walls, so you know where they are), a marble's clatter in blue with
// a CLINK, a bell-rope in gold, a hound's bark, a shout and the alarm bell in red.

import { FONT_SANS } from '../render/housePainter.js';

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

export function paintSoundRings(ctx, L, state) {
  const s = L.s;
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
    if (style.label && k < 0.8) {
      // A small noise is named over where it happened; a big one rides on its own ring, clear of the
      // guard who made it.
      const big = ring.r >= 5;
      const ly = big ? (y - radius * s > L.map.y + 70 ? y - radius * s : y + radius * s) : y - s * 0.9;
      ctx.font = `900 ${Math.max(12, Math.round(s * (big ? 1.1 : 0.9)))}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(10,10,20,0.9)';
      ctx.strokeText(style.label, x, ly);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillText(style.label, x, ly);
    }
  }
}
