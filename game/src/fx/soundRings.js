// Sound you can see. Every noise spreads as a ring as far as it carries: your steps in mint, guards'
// steps in amber (drawn through walls, so you know where they are), a marble's clatter in blue with
// a CLINK, a bell-rope in gold, a hound's bark in red.

import { FONT_SANS } from '../render/housePainter.js';

const STYLE = {
  step: { color: [140, 255, 215], label: null },
  guardStep: { color: [255, 178, 80], label: null },
  clink: { color: [120, 200, 255], label: 'CLINK!' },
  rope: { color: [255, 210, 90], label: 'DONG!' },
  bark: { color: [255, 90, 70], label: 'WOOF!' },
  snuff: { color: [200, 200, 220], label: 'pff' },
};

export function paintSoundRings(ctx, L, state) {
  const s = L.s;
  for (const ring of state.rings) {
    const style = STYLE[ring.kind] ?? STYLE.step;
    const k = Math.min(1, ring.t / 0.9);
    const radius = ring.r * (0.25 + 0.75 * Math.sqrt(k));
    const alpha = (1 - k) * (ring.kind === 'guardStep' ? 0.75 : 0.9);
    const [r, g, b] = style.color;
    const x = L.ox + ring.x * s;
    const y = L.oy + ring.y * s;
    ctx.strokeStyle = `rgba(${r},${g},${b},${alpha})`;
    ctx.lineWidth = Math.max(1.5, s * (ring.kind === 'guardStep' ? 0.07 : 0.1));
    if (ring.kind === 'guardStep') ctx.setLineDash([s * 0.2, s * 0.12]);
    ctx.beginPath();
    ctx.arc(x, y, radius * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (style.label && k < 0.8) {
      ctx.font = `900 ${Math.max(11, Math.round(s * 0.7))}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(10,10,20,0.85)';
      ctx.strokeText(style.label, x, y - s * 0.9);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillText(style.label, x, y - s * 0.9);
    }
  }
}
