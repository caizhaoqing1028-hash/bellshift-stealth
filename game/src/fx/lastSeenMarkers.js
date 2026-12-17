// Where each searching guard is going, and why: a dotted line from him to the noise he heard (CLINK?,
// STEPS?) or to a ghost of you where he last saw you (LAST SEEN). He walks to what he thinks he knows,
// not to where you are, and the marker shows it, so a thrown marble or a quick step aside is a plan.

import { FONT_SANS, pill } from '../render/textStyle.js';

const HEARD = {
  clink: { text: 'CLINK?', color: [120, 200, 255] },
  step: { text: 'STEPS?', color: [140, 255, 215] },
  rope: { text: 'THE BELL?', color: [255, 210, 90] },
  bark: { text: 'WOOF?', color: [255, 110, 90] },
  snuff: { text: 'A LAMP?', color: [210, 210, 230] },
  alarmBell: { text: 'THE ALARM BELL!', color: [255, 80, 70], quiet: true },
  shout: { text: 'A SHOUT!', color: [255, 120, 90], quiet: true },
};

function paintGhost(ctx, x, y, s) {
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = 'rgba(60,220,255,0.35)';
  ctx.strokeStyle = 'rgba(150,240,255,0.95)';
  ctx.lineWidth = Math.max(1.5, s * 0.08);
  ctx.setLineDash([s * 0.14, s * 0.1]);
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.42, s * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - s * 0.05, s * 0.22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function paintLastSeenMarkers(ctx, L, state) {
  const s = L.s;
  for (const guard of state.guards) {
    if (guard.state !== 'investigate' || !guard.target || guard.riding) continue;
    const t = guard.target;
    const gx = L.ox + guard.x * s;
    const gy = L.oy + guard.y * s;
    const tx = L.ox + t.x * s;
    const ty = L.oy + t.y * s;
    if (Math.hypot(tx - gx, ty - gy) < s * 0.8) continue;
    const heard = guard.heardLast ? HEARD[guard.heardKind] ?? HEARD.step : null;
    const [r, g, b] = heard ? heard.color : [255, 170, 60];
    ctx.save();
    ctx.strokeStyle = 'rgba(15,8,0,0.6)';
    ctx.lineWidth = Math.max(3, s * 0.2);
    ctx.setLineDash([s * 0.3, s * 0.22]);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.strokeStyle = `rgba(${r},${g},${b},0.95)`;
    ctx.lineWidth = Math.max(1.5, s * 0.1);
    ctx.stroke();
    ctx.restore();
    // An arrowhead halfway, pointing where he is going.
    const a = Math.atan2(ty - gy, tx - gx);
    const mx = (gx + tx) / 2;
    const my = (gy + ty) / 2;
    const head = Math.max(6, s * 0.38);
    ctx.fillStyle = `rgba(${r},${g},${b},0.95)`;
    ctx.strokeStyle = 'rgba(15,8,0,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(mx + Math.cos(a) * head, my + Math.sin(a) * head);
    ctx.lineTo(mx + Math.cos(a + 2.5) * head, my + Math.sin(a + 2.5) * head);
    ctx.lineTo(mx + Math.cos(a - 2.5) * head, my + Math.sin(a - 2.5) * head);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (heard) {
      ctx.strokeStyle = `rgba(${r},${g},${b},0.95)`;
      ctx.lineWidth = Math.max(2, s * 0.12);
      for (const k of [0.45, 0.85]) {
        ctx.beginPath();
        ctx.arc(tx, ty, s * k, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.beginPath();
      ctx.arc(tx, ty, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      paintGhost(ctx, tx, ty, s);
    }
  }
}

/** The words on those markers, drawn with the other labels so none of them overlap. */
export function paintLastSeenLabels(ctx, L, state) {
  const s = L.s;
  for (const guard of state.guards) {
    if (guard.state !== 'investigate' || !guard.target || guard.riding) continue;
    const t = guard.target;
    const tx = L.ox + t.x * s;
    const ty = L.oy + t.y * s;
    if (Math.hypot(t.x - guard.x, t.y - guard.y) < 0.8) continue;
    const heard = guard.heardLast ? HEARD[guard.heardKind] ?? HEARD.step : null;
    if (heard) {
      // An alarm call is answered at the guard who raised it, whose own labels already say why.
      if (heard.quiet) continue;
      const [r, g, b] = heard.color;
      // Above the noise, or below it when you are hiding close by (your own tag is above you).
      const youNear = Math.hypot(state.player.x - t.x, state.player.y - t.y) < 2.6;
      const ly = youNear ? ty + s * 1.35 : ty - s * 1.35;
      pill(ctx, `${guard.name.toUpperCase()}: ${heard.text}`, tx, ly, `900 ${Math.min(15, Math.max(11, Math.round(s * 0.56)))}px ${FONT_SANS}`, '#0c1420', `rgba(${r},${g},${b},0.95)`, 6, 2, { inside: L.map, avoid: true });
    } else {
      pill(ctx, 'LAST SEEN', tx, ty - s * 1.05, `900 ${Math.min(14, Math.max(10, Math.round(s * 0.5)))}px ${FONT_SANS}`, '#04222c', 'rgba(150,240,255,0.92)', 6, 2, { inside: L.map, avoid: true });
    }
  }
}
