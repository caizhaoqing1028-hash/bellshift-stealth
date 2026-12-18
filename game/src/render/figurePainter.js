// The people of the house as standing figures, like painted miniatures on round bases: a footman in
// red livery with his lantern, a porter in plum with a ring of keys, a bell-warden in teal with a
// hand bell, a hound on all fours, and Latch the thief in a cyan hood and mask. Each stands on a base
// whose notch points the way he looks; his face turns that way too, and a figure looking up the
// screen shows the back of his head. Drawn in a unit u of about one tile.

const SKIN = '#f1cba3';
const EDGE = 'rgba(22,12,6,0.95)';

/** The figure unit for tile size s: about a tile, never too small to read nor too big to crowd. */
export function figureUnit(s) {
  return Math.max(33, Math.min(42, s * 1.08));
}

/** How far above its base a standing figure reaches (hat included), in pixels. */
export function figureHeight(u, kind = 'footman') {
  if (kind === 'hound') return 1.15 * u;
  if (kind === 'warden') return 2.2 * u;
  return 1.95 * u;
}

/** A hex colour lightened (f > 0) toward white or darkened (f < 0) toward black. */
export function tint(hex, f) {
  const n = Number.parseInt(hex.slice(1), 16);
  const ch = (v) => Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f));
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
}

function capsule(ctx, x1, y1, x2, y2, r) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.arc(x1, y1, r, a + Math.PI / 2, a - Math.PI / 2);
  ctx.arc(x2, y2, r, a - Math.PI / 2, a + Math.PI / 2);
  ctx.closePath();
}

/** The round base a figure stands on, in its household colour, its notch pointing along the gaze. */
export function paintBase(ctx, x, y, u, facing, color) {
  const rx = u * 0.6;
  const ry = u * 0.32;
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ellipse(ctx, x + u * 0.07, y + u * 0.1, rx * 1.04, ry * 1.04);
  ctx.fill();
  ctx.fillStyle = '#1b120b';
  ellipse(ctx, x, y + u * 0.06, rx, ry);
  ctx.fill();
  const top = ctx.createLinearGradient(x - rx, y - ry, x + rx, y + ry);
  top.addColorStop(0, tint(color, 0.18));
  top.addColorStop(1, tint(color, -0.45));
  ctx.fillStyle = top;
  ellipse(ctx, x, y, rx, ry);
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = Math.max(1, u * 0.04);
  ctx.stroke();
  // The notch: a pale wedge on the rim, toward where he looks.
  const at = (a, k) => ({ x: x + Math.cos(a) * rx * k, y: y + Math.sin(a) * ry * k });
  const tip = at(facing, 1.12);
  const l = at(facing - 0.42, 0.72);
  const r = at(facing + 0.42, 0.72);
  ctx.fillStyle = 'rgba(255,242,205,0.95)';
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(l.x, l.y);
  ctx.lineTo(r.x, r.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function paintHat(ctx, u, hat, color, trim) {
  const line = Math.max(1, u * 0.04);
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = line;
  if (hat === 'tricorne') {
    // A black cocked hat, wide, its turned-up brim edged in gold braid.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-0.4 * u, -1.66 * u);
    ctx.quadraticCurveTo(-0.2 * u, -1.6 * u, 0, -1.63 * u);
    ctx.quadraticCurveTo(0.2 * u, -1.6 * u, 0.42 * u, -1.68 * u);
    ctx.quadraticCurveTo(0.3 * u, -1.98 * u, 0.02 * u, -1.97 * u);
    ctx.quadraticCurveTo(-0.28 * u, -1.98 * u, -0.4 * u, -1.66 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = trim;
    ctx.lineWidth = Math.max(1, u * 0.045);
    ctx.beginPath();
    ctx.moveTo(-0.36 * u, -1.68 * u);
    ctx.quadraticCurveTo(0, -1.6 * u, 0.38 * u, -1.7 * u);
    ctx.stroke();
  } else if (hat === 'cap') {
    // A porter's peaked cap: a soft crown and a shining peak over the eyes.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, -1.74 * u, 0.27 * u, 0.17 * u, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tint(color, -0.5);
    ellipse(ctx, 0.14 * u, -1.72 * u, 0.2 * u, 0.055 * u);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = trim;
    ctx.fillRect(-0.05 * u, -1.86 * u, 0.1 * u, 0.06 * u);
  } else if (hat === 'tophat') {
    // The bell-warden's tall hat with a brass band.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-0.19 * u, -2.2 * u, 0.38 * u, 0.48 * u, 0.04 * u);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9a93a';
    ctx.fillRect(-0.19 * u, -1.84 * u, 0.38 * u, 0.08 * u);
    ctx.fillStyle = tint(color, -0.25);
    ellipse(ctx, 0, -1.72 * u, 0.32 * u, 0.075 * u);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'hood') {
    // Latch's hood, drawn over the back of the head; the mask is on the face.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(-0.02 * u, -1.56 * u, 0.31 * u, Math.PI * 0.62, Math.PI * 2.38);
    ctx.quadraticCurveTo(-0.08 * u, -1.86 * u, -0.25 * u, -1.36 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function paintItem(ctx, u, item, time, ringing) {
  const hx = 0.47 * u;
  const hy = -0.66 * u;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = Math.max(1, u * 0.035);
  if (item === 'lantern') {
    const glow = ctx.createRadialGradient(hx + 0.04 * u, hy + 0.18 * u, 0, hx + 0.04 * u, hy + 0.18 * u, 0.5 * u);
    glow.addColorStop(0, 'rgba(255,226,150,0.7)');
    glow.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(hx + 0.04 * u, hy + 0.18 * u, 0.5 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + 0.04 * u, hy + 0.06 * u);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a0';
    ctx.beginPath();
    ctx.roundRect(hx - 0.04 * u, hy + 0.06 * u, 0.16 * u, 0.2 * u, 0.03 * u);
    ctx.fill();
    ctx.strokeStyle = '#8a5e1c';
    ctx.lineWidth = Math.max(1, u * 0.04);
    ctx.stroke();
    ctx.fillStyle = '#8a5e1c';
    ctx.fillRect(hx - 0.06 * u, hy + 0.04 * u, 0.2 * u, 0.04 * u);
  } else if (item === 'keys') {
    ctx.strokeStyle = '#e0b44a';
    ctx.lineWidth = Math.max(1.2, u * 0.04);
    ctx.beginPath();
    ctx.arc(hx, hy + 0.08 * u, 0.07 * u, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx - 0.02 * u, hy + 0.15 * u);
    ctx.lineTo(hx - 0.05 * u, hy + 0.32 * u);
    ctx.moveTo(hx + 0.04 * u, hy + 0.14 * u);
    ctx.lineTo(hx + 0.08 * u, hy + 0.3 * u);
    ctx.stroke();
  } else if (item === 'bell') {
    const swing = ringing ? Math.sin(time * 22) * 0.5 : 0.15;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(swing);
    ctx.fillStyle = '#d9a93a';
    ctx.beginPath();
    ctx.moveTo(-0.08 * u, 0.04 * u);
    ctx.quadraticCurveTo(-0.08 * u, -0.1 * u, 0, -0.1 * u);
    ctx.quadraticCurveTo(0.08 * u, -0.1 * u, 0.08 * u, 0.04 * u);
    ctx.lineTo(0.13 * u, 0.12 * u);
    ctx.lineTo(-0.13 * u, 0.12 * u);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = EDGE;
    ctx.stroke();
    ctx.fillStyle = '#6b4a12';
    ctx.beginPath();
    ctx.arc(0, 0.15 * u, 0.035 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (ringing) {
      ctx.strokeStyle = 'rgba(255,220,120,0.9)';
      ctx.lineWidth = Math.max(1.2, u * 0.04);
      for (const r of [0.22, 0.32]) {
        ctx.beginPath();
        ctx.arc(hx, hy + 0.02 * u, r * u, -0.9, 0.5);
        ctx.stroke();
      }
    }
  }
}

/**
 * A standing person, feet at (x, y). kind picks the hat and what he carries; opts: { crouch, bob,
 * item, ringing, time, legs, hatColor, mask }.
 */
export function paintStandingPerson(ctx, x, y, u, facing, kind, coat, trim, opts = {}) {
  const hat = { footman: 'tricorne', porter: 'cap', warden: 'tophat', thief: 'hood' }[kind] ?? 'tricorne';
  const away = Math.sin(facing) < -0.6;
  const side = Math.cos(facing) < 0 ? -1 : 1;
  const across = Math.abs(Math.cos(facing));
  const line = Math.max(1.2, u * 0.045);
  ctx.save();
  ctx.translate(x, y - (opts.bob ?? 0));
  // A little broader than tall proportions would give: a sturdy miniature reads better small.
  ctx.scale(side * 1.2, opts.crouch ? 0.8 : 1);
  // Legs and boots.
  ctx.fillStyle = opts.legs ?? '#2b2333';
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = line;
  for (const lx of [-0.17, 0.03]) {
    ctx.beginPath();
    ctx.roundRect(lx * u, -0.52 * u, 0.14 * u, 0.5 * u, 0.04 * u);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#16100c';
  for (const lx of [-0.1, 0.1]) {
    ellipse(ctx, lx * u + 0.03 * u, -0.03 * u, 0.1 * u, 0.05 * u);
    ctx.fill();
  }
  // The back arm, behind the coat.
  ctx.fillStyle = tint(coat, -0.35);
  capsule(ctx, -0.3 * u, -1.2 * u, -0.38 * u, -0.7 * u, 0.08 * u);
  ctx.fill();
  ctx.stroke();
  // The coat: square shoulders, flaring to the hem, lit from the upper left.
  const body = ctx.createLinearGradient(-0.42 * u, 0, 0.42 * u, 0);
  body.addColorStop(0, tint(coat, 0.28));
  body.addColorStop(0.5, coat);
  body.addColorStop(1, tint(coat, -0.32));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-0.32 * u, -1.28 * u);
  ctx.quadraticCurveTo(0, -1.38 * u, 0.32 * u, -1.28 * u);
  ctx.quadraticCurveTo(0.38 * u, -0.9 * u, 0.42 * u, -0.42 * u);
  ctx.quadraticCurveTo(0, -0.34 * u, -0.42 * u, -0.42 * u);
  ctx.quadraticCurveTo(-0.38 * u, -0.9 * u, -0.32 * u, -1.28 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Livery: a front band and brass buttons (the thief wears a dark belt instead).
  if (kind === 'thief') {
    ctx.fillStyle = '#0b2230';
    ctx.fillRect(-0.38 * u, -0.86 * u, 0.78 * u, 0.09 * u);
  } else {
    ctx.fillStyle = trim;
    ctx.fillRect(-0.045 * u, -1.32 * u, 0.09 * u, 0.9 * u);
    ctx.fillStyle = tint(trim, -0.35);
    for (const by of [-1.12, -0.92, -0.72]) {
      ctx.beginPath();
      ctx.arc(0.1 * u, by * u, 0.032 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The front arm and hand, and what it carries.
  ctx.fillStyle = tint(coat, -0.12);
  capsule(ctx, 0.3 * u, -1.2 * u, 0.42 * u, -0.72 * u, 0.085 * u);
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = line;
  ctx.stroke();
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.arc(0.44 * u, -0.66 * u, 0.07 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  paintItem(ctx, u, opts.item, opts.time ?? 0, opts.ringing);
  // Head.
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.arc(0, -1.56 * u, 0.25 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = line;
  ctx.stroke();
  if (away) {
    // Seen from behind: hair, no face.
    ctx.fillStyle = kind === 'thief' ? coat : '#4a2e1c';
    ctx.beginPath();
    ctx.arc(0, -1.56 * u, 0.23 * u, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const cx = 0.07 * u * across;
    const gap = 0.11 * u * (1 - 0.35 * across);
    if (kind === 'thief') {
      ctx.fillStyle = '#0b1d27';
      ctx.beginPath();
      ctx.roundRect(-0.25 * u + cx, -1.63 * u, 0.5 * u, 0.13 * u, 0.06 * u);
      ctx.fill();
      ctx.fillStyle = '#e8fbff';
    } else {
      ctx.fillStyle = 'rgba(230,120,100,0.45)';
      ctx.beginPath();
      ctx.arc(cx + gap + 0.04 * u, -1.48 * u, 0.045 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c100a';
    }
    ctx.beginPath();
    ctx.arc(cx - gap / 2, -1.57 * u, 0.034 * u, 0, Math.PI * 2);
    ctx.arc(cx + gap / 2, -1.57 * u, 0.034 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  paintHat(ctx, u, hat, opts.hatColor ?? '#1d1414', trim);
  ctx.restore();
}

/** A hound standing side-on, feet at (x, y), facing left or right as it looks. */
export function paintStandingHound(ctx, x, y, u, facing, coat, opts = {}) {
  const side = Math.cos(facing) < 0 ? -1 : 1;
  const line = Math.max(1.2, u * 0.045);
  ctx.save();
  ctx.translate(x, y - (opts.bob ?? 0));
  ctx.scale(side * 1.1, 1.1);
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = line;
  // Legs.
  ctx.fillStyle = tint(coat, -0.3);
  for (const lx of [-0.34, -0.2, 0.16, 0.3]) {
    ctx.beginPath();
    ctx.roundRect(lx * u, -0.46 * u, 0.09 * u, 0.46 * u, 0.03 * u);
    ctx.fill();
    ctx.stroke();
  }
  // Tail.
  ctx.strokeStyle = tint(coat, -0.15);
  ctx.lineWidth = Math.max(2, u * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-0.42 * u, -0.56 * u);
  ctx.quadraticCurveTo(-0.62 * u, -0.66 * u, -0.6 * u, -0.86 * u);
  ctx.stroke();
  ctx.lineCap = 'butt';
  // Body.
  const body = ctx.createLinearGradient(0, -0.75 * u, 0, -0.3 * u);
  body.addColorStop(0, tint(coat, 0.25));
  body.addColorStop(1, tint(coat, -0.3));
  ctx.fillStyle = body;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = line;
  ellipse(ctx, -0.02 * u, -0.56 * u, 0.46 * u, 0.2 * u);
  ctx.fill();
  ctx.stroke();
  // Head, muzzle, ear, collar.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.arc(0.44 * u, -0.8 * u, 0.17 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = tint(coat, 0.3);
  ellipse(ctx, 0.62 * u, -0.75 * u, 0.12 * u, 0.075 * u);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#140c08';
  ctx.beginPath();
  ctx.arc(0.73 * u, -0.77 * u, 0.035 * u, 0, Math.PI * 2);
  ctx.arc(0.49 * u, -0.85 * u, 0.028 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = tint(coat, -0.45);
  ctx.beginPath();
  ctx.ellipse(0.36 * u, -0.8 * u, 0.06 * u, 0.13 * u, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = Math.max(1.5, u * 0.05);
  ctx.beginPath();
  ctx.arc(0.4 * u, -0.72 * u, 0.15 * u, Math.PI * 0.35, Math.PI * 0.85);
  ctx.stroke();
  ctx.restore();
}
