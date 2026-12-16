// Every sound in the game is synthesised here with the Web Audio API: no sound files. Footsteps are
// filtered noise shaped by the floor, the house bell is a stack of bell partials, the slide is a
// low rumble with gear clicks, the clock ticks, marbles clink, and the alarm brays.

let ctx = null;
let master = null;
let noiseBuffer = null;

export function startAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.55;
  master.connect(ctx.destination);
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return true;
}

export function audioReady() {
  return !!ctx && ctx.state === 'running';
}

export function setMuted(muted) {
  if (master) master.gain.value = muted ? 0 : 0.55;
}

function out(pan) {
  if (pan === undefined || !ctx.createStereoPanner) return master;
  const p = ctx.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  p.connect(master);
  return p;
}

function envelope(node, t, attack, peak, decay) {
  node.gain.setValueAtTime(0.0001, t);
  node.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  node.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function noiseBurst({ filter = 'bandpass', freq = 1000, q = 1, peak = 0.3, decay = 0.08, pan, delay = 0, sweepTo }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.frequency.setValueAtTime(freq, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + decay);
  f.Q.value = q;
  const g = ctx.createGain();
  envelope(g, t, 0.004, peak, decay);
  src.connect(f).connect(g).connect(out(pan));
  src.start(t, Math.random() * 0.5);
  src.stop(t + decay + 0.05);
}

function tone({ type = 'sine', freq = 440, to, peak = 0.2, attack = 0.005, decay = 0.3, pan, delay = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + attack + decay);
  const g = ctx.createGain();
  envelope(g, t, attack, peak, decay);
  o.connect(g).connect(out(pan));
  o.start(t);
  o.stop(t + attack + decay + 0.05);
}

const FLOOR_STEP = {
  0: { filter: 'bandpass', freq: 700, q: 1.4 },
  1: { filter: 'lowpass', freq: 320, q: 0.7 },
  2: { filter: 'highpass', freq: 1700, q: 0.8 },
};

export const sfx = {
  step(mat, loud, pan) {
    const f = FLOOR_STEP[mat] ?? FLOOR_STEP[0];
    noiseBurst({ ...f, peak: 0.05 + loud * 0.07, decay: 0.07, pan });
    if (mat === 2) tone({ type: 'triangle', freq: 2400, peak: 0.015 + loud * 0.01, decay: 0.03, pan });
  },
  guardStep(mat, volume, pan) {
    const f = FLOOR_STEP[mat] ?? FLOOR_STEP[0];
    noiseBurst({ ...f, freq: f.freq * 0.8, peak: 0.08 * volume, decay: 0.09, pan });
  },
  tick(fast) {
    tone({ type: 'square', freq: fast ? 2200 : 1800, peak: 0.018, decay: 0.02 });
  },
  warnChime() {
    tone({ freq: 988, peak: 0.12, decay: 0.7 });
    tone({ freq: 1480, peak: 0.07, decay: 0.5, delay: 0.02 });
  },
  houseBell() {
    const base = 196;
    for (const [m, p, d] of [[1, 0.28, 2.6], [2.0, 0.16, 1.8], [2.4, 0.12, 1.4], [3.0, 0.09, 1.1], [4.2, 0.06, 0.8], [0.5, 0.1, 3]]) {
      tone({ freq: base * m, peak: p, decay: d, attack: 0.003 });
    }
  },
  slideRumble(duration) {
    noiseBurst({ filter: 'lowpass', freq: 160, q: 0.8, peak: 0.35, decay: duration });
    for (let i = 0; i < 8; i += 1) noiseBurst({ filter: 'highpass', freq: 3000, q: 1, peak: 0.05, decay: 0.03, delay: i * (duration / 8) });
  },
  doorsShut() {
    noiseBurst({ filter: 'bandpass', freq: 2600, q: 4, peak: 0.12, decay: 0.12 });
    tone({ type: 'triangle', freq: 180, peak: 0.12, decay: 0.15 });
  },
  clink(pan) {
    tone({ freq: 2600, peak: 0.12, decay: 0.12, pan });
    tone({ freq: 3400, peak: 0.08, decay: 0.09, delay: 0.07, pan });
    tone({ freq: 3000, peak: 0.05, decay: 0.07, delay: 0.15, pan });
  },
  throwWhoosh() {
    noiseBurst({ filter: 'bandpass', freq: 900, q: 2, peak: 0.06, decay: 0.15, sweepTo: 2400 });
  },
  suspect(pan) {
    tone({ type: 'triangle', freq: 523, peak: 0.1, decay: 0.12, pan });
    tone({ type: 'triangle', freq: 784, peak: 0.1, decay: 0.2, delay: 0.1, pan });
  },
  alarm() {
    for (let i = 0; i < 4; i += 1) {
      tone({ type: 'sawtooth', freq: i % 2 ? 330 : 247, peak: 0.12, decay: 0.16, delay: i * 0.18 });
    }
    sfx.houseBell();
  },
  nearMiss() {
    noiseBurst({ filter: 'bandpass', freq: 400, q: 1.5, peak: 0.16, decay: 0.45, sweepTo: 2200 });
    tone({ freq: 62, peak: 0.35, decay: 0.12, delay: 0.05 });
    tone({ freq: 58, peak: 0.28, decay: 0.12, delay: 0.3 });
  },
  silver() {
    tone({ type: 'triangle', freq: 1320, peak: 0.08, decay: 0.12 });
    tone({ type: 'triangle', freq: 1760, peak: 0.08, decay: 0.18, delay: 0.07 });
  },
  treasure() {
    [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', freq: f, peak: 0.12, decay: 0.3, delay: i * 0.09 }));
  },
  caught() {
    tone({ type: 'sawtooth', freq: 220, to: 70, peak: 0.18, decay: 0.7 });
    noiseBurst({ filter: 'lowpass', freq: 200, peak: 0.3, decay: 0.25 });
  },
  escape() {
    [392, 523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', freq: f, peak: 0.13, decay: 0.45, delay: i * 0.1 }));
  },
  hide() {
    tone({ type: 'triangle', freq: 140, peak: 0.12, decay: 0.08 });
    noiseBurst({ filter: 'lowpass', freq: 600, peak: 0.06, decay: 0.06, delay: 0.05 });
  },
  rope() {
    noiseBurst({ filter: 'bandpass', freq: 500, q: 3, peak: 0.08, decay: 0.2 });
    sfx.houseBell();
  },
  snuff() {
    noiseBurst({ filter: 'highpass', freq: 1200, peak: 0.05, decay: 0.18 });
  },
  bark(pan) {
    tone({ type: 'square', freq: 420, to: 260, peak: 0.08, decay: 0.12, pan });
    tone({ type: 'square', freq: 400, to: 240, peak: 0.08, decay: 0.12, delay: 0.2, pan });
  },
  locked() {
    tone({ type: 'square', freq: 160, peak: 0.06, decay: 0.12 });
  },
  click() {
    tone({ type: 'triangle', freq: 900, peak: 0.05, decay: 0.05 });
  },
};
