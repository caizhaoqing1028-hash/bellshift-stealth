// The house's clockwork staff, standing on their bases like the thief: automatons of brass and iron
// with a winding key turning in each back and one glass lens for an eye, which glows the colour of
// the gaze it casts (straw while calm, orange when wary, red at the alarm). A footman in a red
// tabard carries his lantern, a squat iron porter his ring of keys, a tall bell-warden has a bell for
// a head that shakes when it rings the alarm, and the hound is a brass dog on four jointed legs.
// Drawn feet at (x, y) in a unit u of about one tile, facing left or right as the gaze goes.

import { EDGE, capsule, ellipse, paintHat, paintItem, tint } from './figurePainter.js';

const BRASS = { light: '#f7de92', mid: '#c99a3c', dark: '#6e4c16' };
const IRON = { light: '#c3cbd3', mid: '#6f7984', dark: '#30363e' };

/** A metal fill lit from the upper left, across [x0, x1]. */
function metal(ctx, x0, x1, pal) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, pal.light);
  g.addColorStop(0.45, pal.mid);
  g.addColorStop(1, pal.dark);
  return g;
}

function rivets(ctx, u, pts) {
  ctx.fillStyle = 'rgba(255,248,220,0.85)';
  for (const [x, y] of pts) {
    ctx.beginPath();
    ctx.arc(x * u, y * u, Math.max(0.8, 0.022 * u), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A jointed limb: two rods and the ball joints between them. */
function limb(ctx, u, pts, width, pal) {
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = Math.max(1, u * 0.035);
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    ctx.fillStyle = metal(ctx, Math.min(x1, x2) * u - width * u, Math.max(x1, x2) * u + width * u, pal);
    capsule(ctx, x1 * u, y1 * u, x2 * u, y2 * u, width * u);
    ctx.fill();
    ctx.stroke();
  }
  for (const [x, y] of pts.slice(0, -1)) {
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.arc(x * u, y * u, width * u * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

/** The winding key in the back, its bow turning as the spring runs down. */
function windingKey(ctx, u, x, y, time, up = false) {
  const turn = Math.abs(Math.cos(time * 2.4));
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.fillStyle = BRASS.mid;
  if (up) {
    ctx.fillRect(x * u - 0.025 * u, (y - 0.14) * u, 0.05 * u, 0.14 * u);
    for (const dx of [-0.06, 0.06]) {
      ellipse(ctx, (x + dx * (0.4 + 0.6 * turn)) * u, (y - 0.19) * u, (0.03 + 0.03 * turn) * u, 0.055 * u);
      ctx.fill();
      ctx.stroke();
    }
    return;
  }
  ctx.fillRect((x - 0.14) * u, y * u - 0.025 * u, 0.14 * u, 0.05 * u);
  for (const dy of [-0.065, 0.065]) {
    ellipse(ctx, (x - 0.19) * u, (y + dy) * u, (0.025 + 0.035 * turn) * u, 0.06 * u);
    ctx.fill();
    ctx.stroke();
  }
}

/** The glass lens eye, glowing the colour of the gaze. */
function lens(ctx, u, x, y, r, eye) {
  const halo = ctx.createRadialGradient(x * u, y * u, 0, x * u, y * u, r * 2.6 * u);
  halo.addColorStop(0, `rgba(${eye},0.8)`);
  halo.addColorStop(1, `rgba(${eye},0)`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x * u, y * u, r * 2.6 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a120a';
  ctx.beginPath();
  ctx.arc(x * u, y * u, r * 1.35 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.stroke();
  const glass = ctx.createRadialGradient((x - r * 0.3) * u, (y - r * 0.3) * u, 0, x * u, y * u, r * u);
  glass.addColorStop(0, '#ffffff');
  glass.addColorStop(0.35, `rgb(${eye})`);
  glass.addColorStop(1, `rgba(${eye},0.75)`);
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.arc(x * u, y * u, r * u, 0, Math.PI * 2);
  ctx.fill();
}

/** A head-box of the given metal, with lens, speaking grille, or (from behind) a vent. */
function headBox(ctx, u, top, w, h, pal, eye, across, away) {
  ctx.fillStyle = metal(ctx, -w * u, w * u, pal);
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = Math.max(1.2, u * 0.04);
  ctx.beginPath();
  ctx.roundRect(-w * u, top * u, w * 2 * u, h * u, 0.08 * u);
  ctx.fill();
  ctx.stroke();
  rivets(ctx, u, [[-w + 0.05, top + 0.05], [w - 0.05, top + 0.05]]);
  if (away) {
    ctx.strokeStyle = 'rgba(20,12,6,0.8)';
    ctx.lineWidth = Math.max(1, u * 0.03);
    for (const dy of [0.12, 0.18, 0.24]) {
      ctx.beginPath();
      ctx.moveTo(-w * 0.6 * u, (top + dy) * u);
      ctx.lineTo(w * 0.6 * u, (top + dy) * u);
      ctx.stroke();
    }
    return;
  }
  const ex = 0.02 + 0.07 * across;
  lens(ctx, u, ex, top + h * 0.45, 0.105, eye);
  ctx.strokeStyle = 'rgba(20,12,6,0.75)';
  ctx.lineWidth = Math.max(1, u * 0.025);
  for (const dx of [-0.05, 0, 0.05]) {
    ctx.beginPath();
    ctx.moveTo((ex + dx) * u, (top + h - 0.1) * u);
    ctx.lineTo((ex + dx) * u, (top + h - 0.04) * u);
    ctx.stroke();
  }
}

/** A brass clock face on the chest, its hands telling the house's own time. */
function chestDial(ctx, u, x, y, r, time) {
  ctx.fillStyle = '#fff3d6';
  ctx.strokeStyle = BRASS.dark;
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.beginPath();
  ctx.arc(x * u, y * u, r * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#2a1a0c';
  ctx.lineWidth = Math.max(0.8, u * 0.018);
  const a = time * 0.8;
  ctx.beginPath();
  ctx.moveTo(x * u, y * u);
  ctx.lineTo((x + Math.cos(a) * r * 0.8) * u, (y + Math.sin(a) * r * 0.8) * u);
  ctx.moveTo(x * u, y * u);
  ctx.lineTo((x + Math.cos(a / 12 - 1) * r * 0.55) * u, (y + Math.sin(a / 12 - 1) * r * 0.55) * u);
  ctx.stroke();
}

/** A torso: a rounded boiler of metal with a painted livery plate on its front. */
function torso(ctx, u, x0, y0, x1, y1, pal, livery, trim) {
  ctx.fillStyle = metal(ctx, x0 * u, x1 * u, pal);
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = Math.max(1.2, u * 0.045);
  ctx.beginPath();
  ctx.roundRect(x0 * u, y0 * u, (x1 - x0) * u, (y1 - y0) * u, 0.13 * u);
  ctx.fill();
  ctx.stroke();
  const inset = 0.08;
  const plate = ctx.createLinearGradient(x0 * u, 0, x1 * u, 0);
  plate.addColorStop(0, tint(livery, 0.22));
  plate.addColorStop(1, tint(livery, -0.3));
  ctx.fillStyle = plate;
  ctx.beginPath();
  ctx.roundRect((x0 + inset) * u, (y0 + inset) * u, (x1 - x0 - inset * 2) * u, (y1 - y0 - inset * 2) * u, 0.07 * u);
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.stroke();
  rivets(ctx, u, [[x0 + 0.045, y0 + 0.05], [x1 - 0.045, y0 + 0.05], [x0 + 0.045, y1 - 0.05], [x1 - 0.045, y1 - 0.05]]);
}

function legs(ctx, u, hip, pal) {
  for (const lx of [-0.12, 0.12]) limb(ctx, u, [[lx, hip], [lx * 1.05, (hip - 0.04) / 2], [lx * 1.1, -0.06]], 0.05, pal);
  ctx.fillStyle = pal.dark;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = Math.max(1, u * 0.03);
  for (const lx of [-0.13, 0.13]) {
    ellipse(ctx, (lx + 0.03) * u, -0.04 * u, 0.11 * u, 0.05 * u);
    ctx.fill();
    ctx.stroke();
  }
}

/**
 * A clockwork servant, feet at (x, y). kind: footman, porter or warden. opts: { eye ('r,g,b'), item,
 * time, ringing, bob, livery, trim, hatColor }.
 */
export function paintAutomaton(ctx, x, y, u, facing, kind, opts = {}) {
  const time = opts.time ?? 0;
  const eye = opts.eye ?? '255,226,96';
  const away = Math.sin(facing) < -0.6;
  const side = Math.cos(facing) < 0 ? -1 : 1;
  const across = Math.abs(Math.cos(facing));
  const livery = opts.livery ?? '#d8473b';
  const trim = opts.trim ?? '#f6d27a';
  ctx.save();
  ctx.translate(x, y - (opts.bob ?? 0));
  // Built broad: a stout machine reads better small than a slender one.
  ctx.scale(side * 1.35, 1);
  if (kind === 'porter') {
    // Squat and broad, of blackened iron, a plum plate and a peaked cap.
    legs(ctx, u, -0.42, IRON);
    limb(ctx, u, [[-0.36, -0.98], [-0.46, -0.78], [-0.42, -0.58]], 0.06, IRON);
    windingKey(ctx, u, -0.38, -0.82, time);
    torso(ctx, u, -0.38, -1.12, 0.38, -0.42, IRON, livery, trim);
    chestDial(ctx, u, 0, -0.8, 0.085, time);
    limb(ctx, u, [[0.36, -0.98], [0.46, -0.8], [0.47, -0.66]], 0.06, IRON);
    paintItem(ctx, u, opts.item, time, false);
    headBox(ctx, u, -1.42, 0.22, 0.32, IRON, eye, across, away);
    ctx.save();
    ctx.translate(0, 0.33 * u);
    paintHat(ctx, u, 'cap', opts.hatColor ?? '#4a2d6b', trim);
    ctx.restore();
  } else if (kind === 'warden') {
    // Tall, teal-plated, a brass bell for a head; it shakes and rings when he raises the alarm.
    legs(ctx, u, -0.62, BRASS);
    limb(ctx, u, [[-0.28, -1.28], [-0.38, -1.0], [-0.36, -0.74]], 0.055, BRASS);
    windingKey(ctx, u, -0.3, -1.05, time);
    torso(ctx, u, -0.3, -1.38, 0.3, -0.6, BRASS, livery, trim);
    chestDial(ctx, u, 0, -1.08, 0.09, time);
    limb(ctx, u, [[0.28, -1.28], [0.4, -1.02], [0.46, -0.72]], 0.055, BRASS);
    ctx.save();
    ctx.translate(0, -1.4 * u);
    if (opts.ringing) ctx.rotate(Math.sin(time * 24) * 0.16);
    ctx.fillStyle = metal(ctx, -0.3 * u, 0.3 * u, BRASS);
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = Math.max(1.2, u * 0.045);
    ctx.beginPath();
    ctx.moveTo(-0.3 * u, 0);
    ctx.quadraticCurveTo(-0.22 * u, -0.12 * u, -0.2 * u, -0.42 * u);
    ctx.quadraticCurveTo(-0.18 * u, -0.66 * u, 0, -0.68 * u);
    ctx.quadraticCurveTo(0.18 * u, -0.66 * u, 0.2 * u, -0.42 * u);
    ctx.quadraticCurveTo(0.22 * u, -0.12 * u, 0.3 * u, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = BRASS.dark;
    ctx.fillRect(-0.3 * u, -0.06 * u, 0.6 * u, 0.06 * u);
    ctx.fillStyle = BRASS.mid;
    ctx.beginPath();
    ctx.arc(0, -0.74 * u, 0.06 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!away) lens(ctx, u, 0.02 + 0.07 * across, -0.38, 0.105, eye);
    ctx.restore();
    if (opts.ringing) {
      ctx.strokeStyle = 'rgba(255,214,110,0.95)';
      ctx.lineWidth = Math.max(1.5, u * 0.05);
      for (const r of [0.48, 0.64]) {
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(0, -1.75 * u, r * u, dir < 0 ? Math.PI * 0.85 : -Math.PI * 0.15, dir < 0 ? Math.PI * 1.15 : Math.PI * 0.15);
          ctx.stroke();
        }
      }
    }
  } else {
    // The footman: brass, in a red tabard with gold braid, a cocked hat, lantern in hand.
    legs(ctx, u, -0.62, BRASS);
    limb(ctx, u, [[-0.3, -1.2], [-0.4, -0.95], [-0.37, -0.7]], 0.055, BRASS);
    windingKey(ctx, u, -0.32, -1.0, time);
    torso(ctx, u, -0.31, -1.3, 0.31, -0.6, BRASS, livery, trim);
    chestDial(ctx, u, 0, -1.02, 0.09, time);
    limb(ctx, u, [[0.3, -1.2], [0.42, -0.95], [0.46, -0.7]], 0.055, BRASS);
    paintItem(ctx, u, opts.item, time, false);
    headBox(ctx, u, -1.68, 0.22, 0.38, BRASS, eye, across, away);
    // A cocked hat, a size small for a footman of brass, set back on the head.
    ctx.save();
    ctx.translate(0, -1.68 * u);
    ctx.scale(0.8, 0.8);
    ctx.translate(0, 1.62 * u);
    paintHat(ctx, u, 'tricorne', opts.hatColor ?? '#1d1414', trim);
    ctx.restore();
  }
  ctx.restore();
}

/** The clockwork hound: a brass dog on jointed legs, key in its back, a spring for a tail. */
export function paintClockworkHound(ctx, x, y, u, facing, opts = {}) {
  const time = opts.time ?? 0;
  const eye = opts.eye ?? '255,226,96';
  const side = Math.cos(facing) < 0 ? -1 : 1;
  const coat = opts.livery ?? '#b9773a';
  ctx.save();
  ctx.translate(x, y - (opts.bob ?? 0));
  ctx.scale(side * 1.1, 1.1);
  const pal = { light: tint(coat, 0.45), mid: coat, dark: tint(coat, -0.5) };
  for (const lx of [-0.3, -0.16, 0.18, 0.3]) limb(ctx, u, [[lx, -0.5], [lx - 0.04, -0.26], [lx, -0.05]], 0.04, pal);
  // The spring tail.
  ctx.strokeStyle = BRASS.light;
  ctx.lineWidth = Math.max(1.2, u * 0.035);
  ctx.beginPath();
  for (let i = 0; i <= 8; i += 1) {
    const t = i / 8;
    const px = -0.42 - t * 0.2 + Math.sin(t * Math.PI * 4) * 0.04;
    const py = -0.6 - t * 0.26;
    if (i === 0) ctx.moveTo(px * u, py * u);
    else ctx.lineTo(px * u, py * u);
  }
  ctx.stroke();
  windingKey(ctx, u, -0.06, -0.72, time, true);
  // Body.
  ctx.fillStyle = metal(ctx, -0.4 * u, 0.4 * u, pal);
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = Math.max(1.2, u * 0.045);
  capsule(ctx, -0.34 * u, -0.56 * u, 0.26 * u, -0.56 * u, 0.17 * u);
  ctx.fill();
  ctx.stroke();
  rivets(ctx, u, [[-0.3, -0.62], [-0.15, -0.66], [0, -0.67], [0.15, -0.66]]);
  // Head and snout, an ear flap, the lens.
  ctx.fillStyle = metal(ctx, 0.3 * u, 0.74 * u, pal);
  ctx.beginPath();
  ctx.roundRect(0.3 * u, -0.96 * u, 0.3 * u, 0.28 * u, 0.07 * u);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(0.56 * u, -0.86 * u, 0.18 * u, 0.15 * u, 0.04 * u);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#140c08';
  ctx.beginPath();
  ctx.arc(0.73 * u, -0.83 * u, 0.03 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = tint(coat, -0.55);
  ctx.beginPath();
  ctx.moveTo(0.34 * u, -0.94 * u);
  ctx.lineTo(0.3 * u, -1.1 * u);
  ctx.lineTo(0.44 * u, -0.96 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  lens(ctx, u, 0.48, -0.85, 0.065, eye);
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = Math.max(1.5, u * 0.05);
  ctx.beginPath();
  ctx.moveTo(0.3 * u, -0.72 * u);
  ctx.lineTo(0.36 * u, -0.66 * u);
  ctx.stroke();
  ctx.restore();
}
