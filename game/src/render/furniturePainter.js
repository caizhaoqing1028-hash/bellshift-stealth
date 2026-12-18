// Furniture seen from above, each piece drawn over the tiles it fills: bookcases full of coloured
// spines, wardrobes and long-case clocks you can hide in, tables, sofas, planters, a grand piano,
// gears, a telescope. Tall pieces cast a long shadow and block sight; low pieces cast a short one.

import { shade } from './floorTextures.js';

const TALL = new Set(['bookcase', 'pillar', 'cabinet', 'statue', 'gear', 'telescope', 'wardrobe', 'clock', 'curtain']);
const SPINES = ['#9c2f2f', '#2f5d9c', '#2f8a5d', '#c9a227', '#6d3c8f', '#b8662e', '#3f3f3f', '#d4c08a'];

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shadowFor(ctx, prop, x, y, w, h, s) {
  const tall = TALL.has(prop);
  ctx.fillStyle = tall ? 'rgba(10,8,20,0.42)' : 'rgba(10,8,20,0.28)';
  const off = tall ? s * 0.22 : s * 0.1;
  rounded(ctx, x + off, y + off, w, h, s * 0.12);
  ctx.fill();
}

const DRAW = {
  bookcase(ctx, x, y, w, h, s, rng) {
    ctx.fillStyle = '#5a3a22';
    rounded(ctx, x, y, w, h, s * 0.06);
    ctx.fill();
    const horizontal = w >= h;
    const inset = s * 0.12;
    const len = horizontal ? w - inset * 2 : h - inset * 2;
    let at = 0;
    while (at < len) {
      const thick = s * (0.09 + rng() * 0.08);
      ctx.fillStyle = SPINES[Math.floor(rng() * SPINES.length)];
      if (horizontal) ctx.fillRect(x + inset + at, y + inset, Math.min(thick, len - at), h - inset * 2);
      else ctx.fillRect(x + inset, y + inset + at, w - inset * 2, Math.min(thick, len - at));
      at += thick + s * 0.015;
    }
    ctx.strokeStyle = '#2e1c10';
    ctx.lineWidth = Math.max(1, s * 0.06);
    rounded(ctx, x, y, w, h, s * 0.06);
    ctx.stroke();
  },
  pillar(ctx, x, y, w, h, s) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const r = Math.min(w, h) * 0.42;
    const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    g.addColorStop(0, '#f4efe4');
    g.addColorStop(1, '#a8a092');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6e675c';
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
  },
  cabinet(ctx, x, y, w, h, s) {
    ctx.fillStyle = '#6b4428';
    rounded(ctx, x + s * 0.06, y + s * 0.06, w - s * 0.12, h - s * 0.12, s * 0.08);
    ctx.fill();
    ctx.strokeStyle = '#3a2414';
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.stroke();
    ctx.fillStyle = '#e1c16e';
    ctx.beginPath();
    ctx.arc(x + w / 2 - s * 0.08, y + h / 2, s * 0.05, 0, Math.PI * 2);
    ctx.arc(x + w / 2 + s * 0.08, y + h / 2, s * 0.05, 0, Math.PI * 2);
    ctx.fill();
  },
  statue(ctx, x, y, w, h, s) {
    ctx.fillStyle = '#7d7a72';
    ctx.fillRect(x + s * 0.12, y + s * 0.12, w - s * 0.24, h - s * 0.24);
    const cx = x + w / 2;
    const cy = y + h / 2;
    const r = Math.min(w, h) * 0.3;
    const g = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.4, 1, cx, cy, r * 1.2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#bdb6a8');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + r * 0.2, cy - r * 0.55, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,55,50,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
  },
  gear(ctx, x, y, w, h, s) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const r = Math.min(w, h) * 0.46;
    const teeth = w > s * 1.5 ? 14 : 9;
    ctx.fillStyle = '#b88a3a';
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i += 1) {
      const a = (i * Math.PI) / teeth;
      const rr = i % 2 === 0 ? r : r * 0.82;
      ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5c4216';
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.stroke();
    ctx.fillStyle = '#8a6526';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e3c27a';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  },
  telescope(ctx, x, y, w, h, s) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.fillStyle = '#3b3f58';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(w, h) * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.7);
    const g = ctx.createLinearGradient(0, -s * 0.2, 0, s * 0.2);
    g.addColorStop(0, '#f0d58a');
    g.addColorStop(1, '#9b7a33');
    ctx.fillStyle = g;
    rounded(ctx, -w * 0.1, -s * 0.18, w * 0.62, s * 0.36, s * 0.1);
    ctx.fill();
    ctx.restore();
  },
  wardrobe(ctx, x, y, w, h, s) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#7b4f2c');
    g.addColorStop(1, '#5a3820');
    ctx.fillStyle = g;
    rounded(ctx, x + s * 0.04, y + s * 0.04, w - s * 0.08, h - s * 0.08, s * 0.1);
    ctx.fill();
    ctx.strokeStyle = '#2c1a0c';
    ctx.lineWidth = Math.max(1, s * 0.06);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + s * 0.15);
    ctx.lineTo(x + w / 2, y + h - s * 0.15);
    ctx.stroke();
    ctx.fillStyle = '#7fffd4';
    ctx.beginPath();
    ctx.arc(x + w / 2 - s * 0.09, y + h / 2, s * 0.06, 0, Math.PI * 2);
    ctx.arc(x + w / 2 + s * 0.09, y + h / 2, s * 0.06, 0, Math.PI * 2);
    ctx.fill();
  },
  clock(ctx, x, y, w, h, s) {
    ctx.fillStyle = '#4a2c18';
    rounded(ctx, x + s * 0.14, y + s * 0.06, w - s * 0.28, h - s * 0.12, s * 0.12);
    ctx.fill();
    ctx.strokeStyle = '#d8b35c';
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.stroke();
    ctx.fillStyle = '#f5ecd2';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b1a0e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + h / 2);
    ctx.lineTo(x + w / 2, y + h / 2 - Math.min(w, h) * 0.16);
    ctx.moveTo(x + w / 2, y + h / 2);
    ctx.lineTo(x + w / 2 + Math.min(w, h) * 0.12, y + h / 2);
    ctx.stroke();
    ctx.fillStyle = '#7fffd4';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h - s * 0.2, s * 0.05, 0, Math.PI * 2);
    ctx.fill();
  },
  curtain(ctx, x, y, w, h, s) {
    const folds = Math.max(3, Math.round(w / (s * 0.22)));
    for (let i = 0; i < folds; i += 1) {
      const fx = x + (w * i) / folds;
      const g = ctx.createLinearGradient(fx, 0, fx + w / folds, 0);
      g.addColorStop(0, '#7a1f3d');
      g.addColorStop(0.5, '#c2416b');
      g.addColorStop(1, '#6a1833');
      ctx.fillStyle = g;
      ctx.fillRect(fx, y + s * 0.05, w / folds + 0.5, h - s * 0.1);
    }
    ctx.fillStyle = '#e3c06c';
    ctx.fillRect(x, y + s * 0.05, w, s * 0.1);
    ctx.fillStyle = '#7fffd4';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, s * 0.06, 0, Math.PI * 2);
    ctx.fill();
  },
  table(ctx, x, y, w, h, s, rng) {
    // A laid table: a linen cloth with a gold-trimmed hem, a claret runner down its length, place
    // settings along both sides and candlesticks on the runner.
    const tx = x + s * 0.06;
    const ty = y + s * 0.08;
    const tw = w - s * 0.12;
    const th = h - s * 0.16;
    const cloth = ctx.createLinearGradient(tx, ty, tx + tw * 0.4, ty + th);
    cloth.addColorStop(0, '#fbf5e6');
    cloth.addColorStop(1, '#e2d2ae');
    ctx.fillStyle = cloth;
    rounded(ctx, tx, ty, tw, th, s * 0.12);
    ctx.fill();
    ctx.strokeStyle = '#8b6a43';
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(201,162,76,0.8)';
    ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.setLineDash([s * 0.08, s * 0.06]);
    rounded(ctx, tx + s * 0.1, ty + s * 0.1, tw - s * 0.2, th - s * 0.2, s * 0.08);
    ctx.stroke();
    ctx.setLineDash([]);
    const long = tw >= th;
    const cx = tx + tw / 2;
    const cy = ty + th / 2;
    ctx.fillStyle = '#8e2f3f';
    if (long) ctx.fillRect(tx + s * 0.25, cy - s * 0.13, tw - s * 0.5, s * 0.26);
    else ctx.fillRect(cx - s * 0.13, ty + s * 0.25, s * 0.26, th - s * 0.5);
    // Place settings: a plate with a rim, a goblet beside it.
    const span = long ? tw : th;
    const seats = Math.max(1, Math.floor((span - s * 0.4) / (s * 0.9)));
    for (let i = 0; i < seats; i += 1) {
      const t = (i + 0.5) / seats;
      for (const side of [-1, 1]) {
        if (Math.min(tw, th) < s * 1.4 && side === 1) continue;
        const px = long ? tx + s * 0.2 + t * (tw - s * 0.4) : cx + side * Math.min(tw, th) * 0.3;
        const py = long ? cy + side * Math.min(tw, th) * 0.3 : ty + s * 0.2 + t * (th - s * 0.4);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, s * 0.13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(120,100,70,0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(201,162,76,0.7)';
        ctx.beginPath();
        ctx.arc(px, py, s * 0.08, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#d9b45a';
        ctx.beginPath();
        ctx.arc(px + s * 0.17, py - side * s * 0.08, s * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Candlesticks on the runner, a warm flame each.
    const candles = Math.max(1, Math.floor(span / (s * 2)));
    for (let i = 0; i < candles; i += 1) {
      const t = (i + 0.5) / candles;
      const px = long ? tx + t * tw : cx;
      const py = long ? cy : ty + t * th;
      const glow = ctx.createRadialGradient(px, py, 0, px, py, s * 0.35);
      glow.addColorStop(0, 'rgba(255,230,160,0.7)');
      glow.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, s * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c9a24c';
      ctx.beginPath();
      ctx.arc(px, py, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff6d0';
      ctx.beginPath();
      ctx.arc(px, py, s * 0.04, 0, Math.PI * 2);
      ctx.fill();
    }
    rng();
  },
  sofa(ctx, x, y, w, h, s) {
    ctx.fillStyle = '#8e2f4a';
    rounded(ctx, x + s * 0.06, y + s * 0.1, w - s * 0.12, h - s * 0.2, s * 0.2);
    ctx.fill();
    ctx.fillStyle = '#b8486a';
    rounded(ctx, x + s * 0.18, y + s * 0.24, w - s * 0.36, h - s * 0.42, s * 0.14);
    ctx.fill();
    ctx.strokeStyle = '#4a1424';
    ctx.lineWidth = Math.max(1, s * 0.04);
    rounded(ctx, x + s * 0.06, y + s * 0.1, w - s * 0.12, h - s * 0.2, s * 0.2);
    ctx.stroke();
  },
  crate(ctx, x, y, w, h, s) {
    ctx.fillStyle = '#b0844f';
    ctx.fillRect(x + s * 0.08, y + s * 0.08, w - s * 0.16, h - s * 0.16);
    ctx.strokeStyle = '#6b4a24';
    ctx.lineWidth = Math.max(1, s * 0.07);
    ctx.strokeRect(x + s * 0.08, y + s * 0.08, w - s * 0.16, h - s * 0.16);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.1, y + s * 0.1);
    ctx.lineTo(x + w - s * 0.1, y + h - s * 0.1);
    ctx.moveTo(x + w - s * 0.1, y + s * 0.1);
    ctx.lineTo(x + s * 0.1, y + h - s * 0.1);
    ctx.stroke();
  },
  planter(ctx, x, y, w, h, s, rng) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.fillStyle = '#9a5a35';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(w, h) * 0.36, 0, Math.PI * 2);
    ctx.fill();
    const leaves = 7;
    for (let i = 0; i < leaves; i += 1) {
      const a = (i / leaves) * Math.PI * 2 + rng();
      const rr = Math.min(w, h) * (0.18 + rng() * 0.14);
      ctx.fillStyle = shade('#3f9a4f', 0.8 + rng() * 0.4);
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, s * 0.2, s * 0.12, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5cc06d';
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
  },
  piano(ctx, x, y, w, h, s) {
    ctx.fillStyle = '#18161c';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.1, y + s * 0.1);
    ctx.lineTo(x + w - s * 0.1, y + s * 0.1);
    ctx.quadraticCurveTo(x + w - s * 0.05, y + h * 0.7, x + w * 0.55, y + h - s * 0.1);
    ctx.lineTo(x + s * 0.1, y + h - s * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f5f1e8';
    ctx.fillRect(x + s * 0.12, y + s * 0.12, w - s * 0.24, s * 0.16);
    ctx.fillStyle = '#18161c';
    for (let i = 0; i < 8; i += 1) ctx.fillRect(x + s * 0.18 + i * ((w - s * 0.3) / 8), y + s * 0.12, s * 0.04, s * 0.1);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
  },
  desk(ctx, x, y, w, h, s, rng) {
    ctx.fillStyle = '#7a5030';
    rounded(ctx, x + s * 0.06, y + s * 0.08, w - s * 0.12, h - s * 0.16, s * 0.06);
    ctx.fill();
    ctx.fillStyle = '#f4ead2';
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate((rng() - 0.5) * 0.6);
    ctx.fillRect(-s * 0.18, -s * 0.13, s * 0.36, s * 0.26);
    ctx.restore();
    ctx.fillStyle = '#1d2a4a';
    ctx.beginPath();
    ctx.arc(x + w - s * 0.25, y + s * 0.3, s * 0.07, 0, Math.PI * 2);
    ctx.fill();
  },
  bed(ctx, x, y, w, h, s) {
    ctx.fillStyle = '#5b3b26';
    rounded(ctx, x + s * 0.05, y + s * 0.05, w - s * 0.1, h - s * 0.1, s * 0.1);
    ctx.fill();
    ctx.fillStyle = '#8a5fb0';
    rounded(ctx, x + s * 0.12, y + s * 0.4, w - s * 0.24, h - s * 0.52, s * 0.1);
    ctx.fill();
    ctx.fillStyle = '#f3ecff';
    rounded(ctx, x + s * 0.2, y + s * 0.12, w - s * 0.4, s * 0.3, s * 0.1);
    ctx.fill();
  },
  fountain(ctx, x, y, w, h, s) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const r = Math.min(w, h) * 0.47;
    ctx.fillStyle = '#d9d4c7';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r * 0.85);
    g.addColorStop(0, '#9fe3ff');
    g.addColorStop(1, '#2f7fb8');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.25 * i, 0, Math.PI * 2);
      ctx.stroke();
    }
  },
  barrel(ctx, x, y, w, h, s) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const r = Math.min(w, h) * 0.4;
    ctx.fillStyle = '#8c5a2b';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3d2914';
    ctx.lineWidth = Math.max(1, s * 0.06);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.6, 0, Math.PI * 2);
    ctx.stroke();
  },
  lamp(ctx, x, y, w, h, s) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c56a';
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  },
};

/** Draw one piece of furniture filling the tile rectangle (x, y, w, h) in pixels. */
export function paintFurniture(ctx, prop, x, y, w, h, s, rng) {
  const draw = DRAW[prop];
  if (!draw) return;
  shadowFor(ctx, prop, x, y, w, h, s);
  draw(ctx, x, y, w, h, s, rng);
}

export function isTallProp(prop) {
  return TALL.has(prop);
}
