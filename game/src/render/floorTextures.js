// Painted floors, one per kind of room: herringbone parquet, walnut boards, chequered marble,
// terracotta, Delft tiles, flagstones, riveted brass, rugs and moss. Each is drawn once per tile size
// into a small canvas and used as a repeating pattern, with seeded grain so no two boards match.

import { createRng } from '../core/rng.js';

const cache = new Map();

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function shade(hex, f) {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

function grain(ctx, rng, x, y, w, h, color, lines) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let i = 0; i < lines; i += 1) {
    const yy = y + rng() * h;
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.bezierCurveTo(x + w * 0.3, yy + (rng() - 0.5) * 3, x + w * 0.7, yy + (rng() - 0.5) * 3, x + w, yy + (rng() - 0.5) * 2);
    ctx.stroke();
  }
}

const PAINTERS = {
  parquet(ctx, s, rng) {
    // Herringbone: blocks of honey oak at right angles.
    const size = s * 2;
    ctx.fillStyle = '#c98f4e';
    ctx.fillRect(0, 0, size, size);
    const bw = s / 2;
    const bl = s;
    for (let row = -2; row < 6; row += 1) {
      for (let col = -2; col < 6; col += 1) {
        const x = col * bw * 2 + row * bw;
        const y = row * bw;
        const tone = 0.86 + rng() * 0.26;
        ctx.fillStyle = shade('#d39b58', tone);
        ctx.fillRect(x, y, bl, bw);
        ctx.fillStyle = shade('#c48a49', 0.88 + rng() * 0.24);
        ctx.fillRect(x + bl, y - bw, bw, bl);
      }
    }
    ctx.strokeStyle = 'rgba(70,40,15,0.35)';
    ctx.lineWidth = 1;
    for (let row = -2; row < 6; row += 1) {
      for (let col = -2; col < 6; col += 1) {
        const x = col * bw * 2 + row * bw;
        const y = row * bw;
        ctx.strokeRect(x + 0.5, y + 0.5, bl, bw);
        ctx.strokeRect(x + bl + 0.5, y - bw + 0.5, bw, bl);
      }
    }
    return size;
  },
  walnut(ctx, s, rng) {
    const size = s * 2;
    const plank = s / 2.5;
    for (let i = 0; i * plank < size; i += 1) {
      ctx.fillStyle = shade('#8a5a36', 0.85 + rng() * 0.3);
      ctx.fillRect(0, i * plank, size, plank);
      grain(ctx, rng, 0, i * plank, size, plank, 'rgba(50,25,10,0.25)', 3);
      ctx.fillStyle = 'rgba(30,15,5,0.45)';
      ctx.fillRect(0, i * plank, size, 1);
      const cut = rng() * size;
      ctx.fillRect(cut, i * plank, 1, plank);
    }
    return size;
  },
  marble(ctx, s, rng) {
    const size = s * 2;
    for (let y = 0; y < 2; y += 1) {
      for (let x = 0; x < 2; x += 1) {
        const light = (x + y) % 2 === 0;
        ctx.fillStyle = light ? '#ece3d2' : '#5d6a78';
        ctx.fillRect(x * s, y * s, s, s);
        ctx.strokeStyle = light ? 'rgba(150,130,110,0.35)' : 'rgba(190,205,220,0.25)';
        ctx.lineWidth = 1;
        for (let v = 0; v < 2; v += 1) {
          ctx.beginPath();
          ctx.moveTo(x * s + rng() * s, y * s);
          ctx.quadraticCurveTo(x * s + rng() * s, y * s + s / 2, x * s + rng() * s, y * s + s);
          ctx.stroke();
        }
      }
    }
    ctx.strokeStyle = 'rgba(40,40,50,0.35)';
    ctx.strokeRect(0.5, 0.5, s, s);
    ctx.strokeRect(s + 0.5, s + 0.5, s, s);
    return size;
  },
  terracotta(ctx, s, rng) {
    const size = s * 2;
    const t = s / 2;
    for (let y = 0; y < 4; y += 1) {
      for (let x = 0; x < 4; x += 1) {
        ctx.fillStyle = shade('#c96f45', 0.85 + rng() * 0.25);
        ctx.fillRect(x * t + 1, y * t + 1, t - 2, t - 2);
      }
    }
    ctx.fillStyle = 'rgba(240,220,190,0.25)';
    for (let i = 0; i <= 4; i += 1) {
      ctx.fillRect(i * t - 1, 0, 2, size);
      ctx.fillRect(0, i * t - 1, size, 2);
    }
    return size;
  },
  delft(ctx, s, rng) {
    const size = s;
    ctx.fillStyle = '#eef3f8';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#3a6fb0';
    ctx.lineWidth = Math.max(1, s / 14);
    const c = size / 2;
    ctx.beginPath();
    ctx.arc(c, c, size * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * size * 0.3, c + Math.sin(a) * size * 0.3);
      ctx.lineTo(c + Math.cos(a) * size * 0.46, c + Math.sin(a) * size * 0.46);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(58,111,176,0.45)';
    ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
    if (rng() < 0) ctx.stroke();
    return size;
  },
  flagstone(ctx, s, rng) {
    const size = s * 2;
    ctx.fillStyle = '#8d8a80';
    ctx.fillRect(0, 0, size, size);
    const cells = [[0, 0, 1.2, 0.9], [1.2, 0, 0.8, 1.1], [0, 0.9, 0.7, 1.1], [0.7, 0.9, 0.5, 1.1], [1.2, 1.1, 0.8, 0.9]];
    for (const [x, y, w, h] of cells) {
      ctx.fillStyle = shade('#a39f93', 0.82 + rng() * 0.3);
      ctx.fillRect(x * s + 1.5, y * s + 1.5, w * s - 3, h * s - 3);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x * s + 1.5, y * s + 1.5, w * s - 3, 2);
    }
    return size;
  },
  brass(ctx, s, rng) {
    const size = s * 2;
    ctx.fillStyle = '#9c7a3c';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < 2; y += 1) {
      for (let x = 0; x < 2; x += 1) {
        const g = ctx.createLinearGradient(x * s, y * s, x * s + s, y * s + s);
        g.addColorStop(0, shade('#c9a052', 1.05 + rng() * 0.1));
        g.addColorStop(1, shade('#a7843f', 0.92));
        ctx.fillStyle = g;
        ctx.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
        ctx.fillStyle = 'rgba(60,40,10,0.55)';
        const r = Math.max(1, s / 12);
        for (const [cx, cy] of [[0.15, 0.15], [0.85, 0.15], [0.15, 0.85], [0.85, 0.85]]) {
          ctx.beginPath();
          ctx.arc(x * s + cx * s, y * s + cy * s, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(80,55,20,0.35)';
        ctx.beginPath();
        ctx.moveTo(x * s + s * 0.3, y * s + s * 0.5);
        ctx.lineTo(x * s + s * 0.7, y * s + s * 0.5);
        ctx.stroke();
      }
    }
    return size;
  },
  rug(ctx, s, rng) {
    const size = s;
    ctx.fillStyle = '#2f7a5c';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(255,240,200,0.12)';
    for (let i = 0; i < 6; i += 1) ctx.fillRect(rng() * size, rng() * size, 1, 1);
    ctx.strokeStyle = 'rgba(210,190,120,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(size / 2, size * 0.2);
    ctx.lineTo(size * 0.8, size / 2);
    ctx.lineTo(size / 2, size * 0.8);
    ctx.lineTo(size * 0.2, size / 2);
    ctx.closePath();
    ctx.stroke();
    return size;
  },
  moss(ctx, s, rng) {
    const size = s * 2;
    ctx.fillStyle = '#7d8f6a';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = shade('#9aa585', 0.85 + rng() * 0.25);
      const x = (i % 2) * s;
      const y = Math.floor(i / 2) * s;
      ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
    }
    for (let i = 0; i < 40; i += 1) {
      ctx.fillStyle = `rgba(${60 + rng() * 40},${120 + rng() * 60},${50 + rng() * 30},0.7)`;
      const r = 0.5 + rng() * 1.6;
      ctx.beginPath();
      ctx.arc(rng() * size, rng() * size, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return size;
  },
};

// Floors stay a little quiet so the people on them are loud: each pattern is pulled toward its own average
// colour and dimmed a touch toward night, keeping its own warm wood, marble or tile, under the guards,
// cones and lamplight.
const CALM = 0.18;
const DIM = 'rgb(198,194,206)';

function calmFloor(ctx, size) {
  const data = ctx.getImageData(0, 0, size, size).data;
  let r = 0;
  let g = 0;
  let b = 0;
  const n = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }
  ctx.fillStyle = `rgba(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)},${CALM})`;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = DIM;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';
}

/** A repeating floor pattern for a kind of floor at this tile size. */
export function floorPattern(ctx, floor, tile) {
  const key = `${floor}:${tile}`;
  if (!cache.has(key)) {
    const painter = PAINTERS[floor] ?? PAINTERS.parquet;
    const scratch = canvasOf(tile * 2, tile * 2);
    const sctx = scratch.getContext('2d');
    const size = painter(sctx, tile, createRng(floor.length * 977 + tile));
    const sized = canvasOf(size, size);
    const zctx = sized.getContext('2d', { willReadFrequently: true });
    zctx.drawImage(scratch, 0, 0);
    calmFloor(zctx, Math.round(size));
    cache.set(key, sized);
  }
  return ctx.createPattern(cache.get(key), 'repeat');
}

export { canvasOf, shade };
