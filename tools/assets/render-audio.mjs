#!/usr/bin/env node
// Phase 1 asset pipeline: renders the Clay game's synthesized sounds (src/game/audio.ts and
// src/habitat/habAudio.ts of D:\Projects\dino-builder) into 16-bit mono WAV files for ORC BLOOD.
// The sample functions are copied verbatim; only the WebAudio plumbing is replaced by a WAV writer.
// Usage: node tools/assets/render-audio.mjs [--src DIR] [--out DIR] [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(HERE, '..', '..');
const argv = process.argv.slice(2);
const asJson = argv.includes('--json');
const opt = (name, fallback) => { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback; };
const OUT = path.resolve(opt('--out', path.join(WORKSPACE, 'game', 'assets', 'audio')));
const RATE = 44100;
const TAU = Math.PI * 2;

// Render a clip exactly like Clay's synthAsync: duration seconds, sample(t) -> amplitude (clamped to +-1).
function render(duration, sample) {
  const length = Math.max(1, Math.ceil(duration * RATE));
  const data = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const v = sample(i / RATE);
    data[i] = v > 1 ? 1 : v < -1 ? -1 : v;
  }
  return data;
}

function wav(samples) {
  const n = samples.length;
  const out = Buffer.alloc(44 + n * 2);
  out.write('RIFF', 0); out.writeUInt32LE(36 + n * 2, 4); out.write('WAVE', 8);
  out.write('fmt ', 12); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22);
  out.writeUInt32LE(RATE, 24); out.writeUInt32LE(RATE * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34);
  out.write('data', 36); out.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    out.writeInt16LE(Math.round(s < 0 ? s * 32768 : s * 32767), 44 + i * 2);
  }
  return out;
}

const written = [];
function save(rel, samples) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const buf = wav(samples);
  fs.writeFileSync(file, buf);
  written.push({ file: `assets/audio/${rel}`, seconds: +(samples.length / RATE).toFixed(3), bytes: buf.length });
}

// ---------- src/game/audio.ts (toy sounds) ----------
let noiseSeed = 97531;
function noise() {
  noiseSeed = (noiseSeed * 1103515245 + 12345) % 2147483648;
  return (noiseSeed / 1073741824) - 1;
}

save('sfx/click.wav', render(0.14, (t) => {
  const f = 620 - 1700 * t;
  return Math.sin(TAU * f * t) * Math.exp(-t * 30) * 0.85 + noise() * Math.exp(-t * 150) * 0.3;
}));
save('sfx/tick.wav', render(0.05, (t) => {
  return Math.sin(TAU * 2250 * t) * Math.exp(-t * 150) * 0.6 + Math.sin(TAU * 3400 * t) * Math.exp(-t * 220) * 0.25;
}));
save('sfx/clack.wav', render(0.26, (t) => {
  const tone = Math.sin(TAU * 1480 * t) * 0.65 + Math.sin(TAU * 2360 * t) * 0.42 + Math.sin(TAU * 3310 * t) * 0.22;
  return tone * Math.exp(-t * 36) + noise() * 0.45 * Math.exp(-t * 140);
}));
save('sfx/pop.wav', render(0.2, (t) => {
  const env = Math.exp(-t * 20);
  return Math.sin(TAU * (290 * t + 1300 * t * t)) * env * 0.85 + noise() * 0.2 * Math.exp(-t * 70);
}));
save('sfx/thud.wav', render(0.18, (t) => {
  return Math.sin(TAU * (160 * t - 280 * t * t)) * Math.exp(-t * 26) * 0.9;
}));
save('sfx/tada.wav', render(1.6, (t) => {
  const freqs = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  const starts = [0, 0.11, 0.22, 0.34, 0.52];
  let sum = 0;
  for (let i = 0; i < freqs.length; i++) {
    const f = freqs[i];
    const t0 = starts[i];
    if (t >= t0) {
      const d = t - t0;
      sum += (Math.sin(TAU * f * d) + 0.38 * Math.sin(TAU * 2 * f * d) * Math.exp(-d * 5)) * Math.exp(-d * 3.6) * 0.3;
    }
  }
  return sum;
}));
save('sfx/star.wav', render(1.0, (t) => {
  const freqs = [1568, 2093, 2637, 3136];
  let sum = 0;
  for (let i = 0; i < freqs.length; i++) {
    const t0 = i * 0.07;
    const f = freqs[i];
    if (t >= t0) {
      const d = t - t0;
      sum += (Math.sin(TAU * f * d) + 0.3 * Math.sin(TAU * 2.01 * f * d) * Math.exp(-d * 8)) * Math.exp(-d * 8.5) * 0.26;
    }
  }
  return sum;
}));
let roarPhase = 0;
save('sfx/roar.wav', render(1.0, (t) => {
  const freq = 168 - 88 * t + Math.sin(t * 168) * 9 + Math.sin(t * 41) * 6;
  roarPhase += (TAU * freq) / RATE;
  let growl = 0;
  for (let k = 1; k <= 9; k++) growl += Math.sin(roarPhase * k) / (k * 1.12);
  growl = Math.tanh(growl * 1.7);
  const attack = Math.min(1, t / 0.05);
  const env = attack * Math.exp(-Math.max(0, t - 0.14) * 2.7);
  const breath = noise() * 0.2 * (0.5 + 0.5 * Math.sin(t * 95));
  return growl * env * 0.5 + breath * attack * Math.exp(-Math.max(0, t - 0.1) * 2.2);
}));
let whooshPhase = 0;
save('sfx/whoosh.wav', render(0.85, (t) => {
  const u = t / 0.85;
  const freq = 230 + 460 * u * u;
  whooshPhase += (TAU * freq) / RATE;
  const env = Math.min(1, t / 0.1) * Math.min(1, (0.85 - t) / 0.3);
  return (Math.sin(whooshPhase + 0.25 * Math.sin(u * 30)) * 0.5 + noise() * 0.07) * env * 0.7;
}));

// ---------- src/habitat/habAudio.ts (habitat sounds, calls, loops) ----------
let habSeed = 424242;
function habNoise() {
  habSeed = (habSeed * 1103515245 + 12345) % 2147483648;
  return habSeed / 1073741824 - 1;
}
function makeCall(dur, f0, f1, vib, wobble, bright, breath) {
  let phase = 0;
  return render(dur, (t) => {
    const u = t / dur;
    const f = f0 + (f1 - f0) * u + Math.sin(t * vib * TAU) * wobble;
    phase += (TAU * f) / RATE;
    const s = Math.sin(phase) + bright * (Math.sin(phase * 2) * 0.45 + Math.sin(phase * 3) * 0.2);
    const env = Math.min(1, t / 0.045) * Math.min(1, (dur - t) / (dur * 0.38));
    return (s * 0.4 + habNoise() * breath) * env * (0.78 + 0.22 * Math.sin(TAU * 8.5 * t));
  });
}

save('hab/step.wav', render(0.1, (t) => Math.sin(TAU * (92 * t - 130 * t * t)) * Math.exp(-t * 30) * 0.85 + habNoise() * 0.16 * Math.exp(-t * 55)));
save('hab/hop.wav', render(0.28, (t) => {
  const f = 240 + 620 * t;
  return Math.sin(TAU * f * t) * Math.exp(-t * 9) * 0.62 + Math.sin(TAU * f * 2 * t) * Math.exp(-t * 16) * 0.14;
}));
save('hab/splash.wav', render(0.5, (t) => {
  return habNoise() * Math.exp(-t * 7.5) * 0.42 + Math.sin(TAU * (180 * t + 260 * t * t)) * Math.exp(-t * 11) * 0.3;
}));
save('hab/bubble.wav', render(0.16, (t) => {
  const f = 480 + 1900 * t;
  return Math.sin(TAU * f * t) * Math.exp(-t * 20) * 0.6;
}));
save('hab/chime.wav', render(0.85, (t) => {
  const freqs = [880, 1174.7, 1568];
  let sum = 0;
  for (let i = 0; i < freqs.length; i++) {
    const t0 = i * 0.065;
    if (t >= t0) {
      const d = t - t0;
      const f = freqs[i];
      sum += (Math.sin(TAU * f * d) + 0.25 * Math.sin(TAU * 2 * f * d) * Math.exp(-d * 9)) * Math.exp(-d * 6.5) * 0.3;
    }
  }
  return sum;
}));
save('hab/discover.wav', render(1.0, (t) => {
  const freqs = [659.3, 880, 1174.7, 1568];
  let sum = 0;
  for (let i = 0; i < freqs.length; i++) {
    const t0 = i * 0.085;
    if (t >= t0) {
      const d = t - t0;
      const f = freqs[i];
      sum += (Math.sin(TAU * f * d) + 0.3 * Math.sin(TAU * 2 * f * d) * Math.exp(-d * 7)) * Math.exp(-d * 3.8) * 0.3;
    }
  }
  return sum;
}));
save('hab/photo.wav', render(0.24, (t) => {
  const clickA = Math.exp(-t * 170) * 0.85;
  const t2 = t - 0.075;
  const clickB = t2 > 0 ? Math.exp(-t2 * 130) * 0.7 : 0;
  const chirp = t2 > 0 ? Math.sin(TAU * (1500 + 900 * Math.min(0.09, t2)) * t2) * Math.exp(-t2 * 26) * 0.24 : 0;
  return habNoise() * (clickA + clickB) * 0.55 + clickA * 0.22 + chirp;
}));

const CALLS = [
  ['trike', 0.52, 152, 118, 22, 10, 0.85, 0.05],
  ['trex', 0.72, 215, 138, 27, 16, 1.15, 0.08],
  ['brachio', 0.95, 98, 130, 9, 6, 0.55, 0.02],
  ['steg', 0.44, 330, 250, 30, 14, 0.9, 0.04],
  ['ptero', 0.36, 920, 560, 52, 60, 0.7, 0.24],
  ['sarc', 0.44, 122, 78, 20, 12, 0.95, 0.3],
  ['mega', 0.62, 130, 98, 14, 18, 0.8, 0.06],
  ['anky', 0.5, 176, 132, 24, 12, 0.85, 0.06],
  ['para', 0.72, 250, 180, 17, 9, 1.0, 0.03],
];
for (const [id, ...args] of CALLS) save(`calls/${id}.wav`, makeCall(...args));

save('loops/wind.wav', render(8, (() => {
  const chirps = [[0.6, 2800, 0.16], [1.1, 3180, 0.12], [2.9, 2500, 0.18], [3.35, 2900, 0.13], [4.9, 3050, 0.15], [5.3, 2700, 0.12], [6.7, 3200, 0.17]];
  let lp = 0;
  return (t) => {
    lp = lp * 0.94 + habNoise() * 0.06;
    const wind = lp * 0.55 * (0.65 + 0.35 * Math.sin(TAU * 0.13 * t + 0.7));
    let birds = 0;
    for (const c of chirps) {
      const t0 = c[0];
      const d = t - t0;
      const len = c[2] * 2.2;
      if (d > 0 && d < len) {
        const f = c[1] + Math.sin(TAU * 26 * d) * 320;
        birds += Math.sin(TAU * f * d) * Math.exp(-d * 14) * 0.16;
      }
    }
    return wind * 0.5 + birds;
  };
})()));
save('loops/underwater.wav', render(4, (() => {
  let lp = 0;
  return (t) => {
    lp = lp * 0.975 + habNoise() * 0.025;
    const hum = Math.sin(TAU * 62 * t) * 0.2 + Math.sin(TAU * 93 * t + 0.4) * 0.1;
    return hum * (0.8 + 0.2 * Math.sin(TAU * 0.4 * t)) + lp * 0.6;
  };
})()));

const totalBytes = written.reduce((a, w) => a + w.bytes, 0);
if (asJson) console.log(JSON.stringify({ command: 'render-audio', rate: RATE, clips: written.length, totalBytes, out: OUT, files: written }, null, 1));
else { console.log(`${written.length} clips, ${(totalBytes / 1024).toFixed(0)} KB -> ${OUT}`); for (const w of written) console.log(`  ${w.file} ${w.seconds}s ${w.bytes} B`); }
