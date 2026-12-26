// The 20 s clip's own music: D gong pentatonic (D E F# A B), 72 bpm, six bars of 3.333 s, one per beat of the picture.
// 0 pieces rise · 3.333 crowd, theme · 6.667 boat · 10 gate (thins, swells, stops) · 13.333 climax, the fold · 18.75 last note.
// Plucked string (Karplus-Strong) and drums are made here; bell and hall are the kit's. Deterministic, no samples.
import { midiToHz, makeHallIR, scheduleWarmBell } from './lib/paper-music.js';

export const DURATION = 20;
const BEAT = 60 / 72, BAR = 4 * BEAT, CUT = 4 * BAR, STOP = CUT - 0.35;
const at = (bar, beat = 0) => (bar * 4 + beat) * BEAT;

// every event: [time, midi | 'low' | 'knock' | 'rim', velocity, pan, decay s, kind]
// Made for a phone speaker: tune and pulse live in 300-3000 Hz, the bottom is short and damped.
const TRIM = [0.62, 0.92, 1, 0.82, 1.12, 0.6];   // by bar: the level knob for the arc

export function events() {
  const ev = [];
  const add = (t, m, v, pan = 0, t60 = 1.2, kind = 'pluck') => ev.push([t, m, v, pan, t60, kind]);
  const run = (t, step, notes, v0, v1, pan0, pan1, t60) => notes.forEach((m, i) => {
    const k = notes.length > 1 ? i / (notes.length - 1) : 0;
    add(t + i * step * BEAT, m, v0 + (v1 - v0) * k, pan0 + (pan1 - pan0) * k, t60);
  });
  // a tune: [beat, midi, beats held]. Each note struck, shimmered an octave up; held ones kept alive by tremolo, as on a pipa
  const tune = (bar, notes, v, pan = 0.12) => notes.forEach(([b, m, len]) => {
    const t = at(bar, b);
    add(t, m, v, pan, 3); add(t + 0.011, m + 12, v * 0.3, pan + 0.2, 1.4);
    for (let i = 1; i < len * 4; i++) add(t + i * BEAT / 4, m, v * (i % 2 ? 0.34 : 0.45), pan, 1.4);
  });
  const arp = (bar, chords, step, v, from = 0, to = 4) => {
    for (let b = from, i = 0; b < to - 1e-6; b += step, i++) {
      const c = chords[Math.floor(b / 4 * chords.length)];
      add(at(bar, b) + 0.024, c[[0, 1, 2, 1][i % 4]], v * (i % 4 ? 0.75 : 1), i % 2 ? -0.4 : -0.25, 1.1);
    }
  };
  const bass = (bar, b, m, v) => add(at(bar, b) + 0.036, m, v * 3, -0.05, 1.1);
  const thud = (t, v) => add(t, 'low', v, 0, 0.16, 'drum');
  const knock = (t, v, m = 'knock') => add(t + 0.012, m, v, m === 'rim' ? 0.35 : 0.1, m === 'rim' ? 0.06 : 0.11, 'drum');

  // bar 0: figures climb, each higher than the last, as the pieces stand up
  add(0, 50, 1.2, -0.1, 1.2); add(0, 62, 0.6, -0.3, 1.6);
  run(0, 0.25, [62, 64, 66, 69], 0.5, 0.6, -0.4, -0.1, 1.8);
  run(at(0, 1), 0.25, [66, 69, 71, 74], 0.52, 0.64, -0.25, 0.1, 1.8);
  run(at(0, 2), 0.25, [69, 71, 74, 76], 0.56, 0.68, -0.1, 0.25, 1.8);
  run(at(0, 3), 0.25, [74, 76, 78, 81], 0.6, 0.76, 0.05, 0.4, 1.8);

  // bar 1: crowd. The theme, an eighth pulse, knock on the beat
  tune(1, [[0, 69, 0.5], [0.5, 71, 0.5], [1, 74, 0.75], [1.75, 76, 0.25], [2, 78, 1], [3, 76, 0.5], [3.5, 74, 0.5]], 0.8);
  arp(1, [[62, 66, 69], [59, 62, 66]], 0.5, 0.36);
  for (let b = 0; b < 4; b++) { if (!(b % 2)) thud(at(1, b), 0.6); knock(at(1, b), b % 2 ? 0.4 : 0.55); knock(at(1, b + 0.5), 0.22, 'rim'); }
  bass(1, 0, 50, 0.3); bass(1, 2, 47, 0.28);

  // bar 2: boat. Theme higher, a second voice under it, sixteenth pulse, drum on every beat
  tune(2, [[0, 78, 0.5], [0.5, 81, 0.5], [1, 83, 0.75], [1.75, 81, 0.25], [2, 78, 0.5], [2.5, 76, 0.5], [3, 81, 0.5], [3.5, 83, 0.25], [3.75, 86, 0.25]], 0.82);
  tune(2.005, [[0, 69, 1], [1, 74, 1], [2, 71, 0.5], [2.5, 69, 0.5], [3, 74, 0.5], [3.5, 76, 0.5]], 0.5, -0.15);
  arp(2, [[57, 62, 66], [59, 66, 69]], 0.25, 0.36);
  for (let b = 0; b < 4; b++) { thud(at(2, b), 0.75); knock(at(2, b), 0.62); knock(at(2, b + 0.5), 0.34, 'rim'); knock(at(2, b + 0.75), 0.2, 'rim'); }
  knock(at(2, 1.75), 0.34); knock(at(2, 3.75), 0.42);
  bass(2, 0, 45, 0.34); bass(2, 2, 47, 0.34);

  // bar 3: inside the gate only a quiet pulse; it swells as the city opens, then stops
  for (let b = 0; b < 2; b += 0.5) add(at(3, b), b % 1 ? 64 : 57, b % 1 ? 0.3 : 0.45, -0.1, 0.5);
  knock(at(3), 0.4); knock(at(3, 1), 0.28);
  const swell = [57, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86];
  swell.forEach((m, i) => { const t = 11.55 + i * (STOP - 0.1 - 11.55) / (swell.length - 1); add(t, m, 0.22 + 0.06 * i, -0.3 + 0.055 * i, 1.0); add(t + 0.065, m - 12, 0.1 + 0.03 * i, 0.2 - 0.03 * i, 0.7); });
  for (let i = 0; i < 12; i++) knock(at(3, 1.875 + i / 8), 0.1 + 0.04 * i, i % 2 ? 'rim' : 'knock');

  // bar 4: the climax, on the cut; then figures fall, right to left, with the fold
  thud(CUT, 0.6); knock(CUT, 0.6); knock(CUT + 0.004, 0.3, 'rim');
  [62, 66, 69, 74].forEach((m, i) => add(CUT + 0.012 + i * 0.022, m, 0.5, -0.25 + 0.15 * i, 2));
  add(CUT + 0.006, 86, 0.7, 0.15, 2); add(CUT + 0.13, 90, 0.3, 0.3, 1.4); add(CUT, 86, 0.14, 0.2, 2.2, 'bell');
  for (let i = 1; i < 8; i++) add(CUT + i * BEAT / 8, i % 2 ? 81 : 86, 0.5 - 0.02 * i, 0.3, 0.8);
  [[1, 0.34], [2, 0.3], [3, 0.24]].forEach(([b, v]) => [62, 66, 69, 74].forEach((m, i) => add(at(4, b) + i * 0.022, m, v, -0.2 + 0.12 * i, 1.6)));
  run(at(4, 0.5), 0.25, [83, 81, 78, 76, 81, 78], 0.8, 0.68, 0.55, 0.4, 1.8);
  run(at(4, 2), 0.25, [81, 78, 76, 74, 78, 76, 74, 71], 0.7, 0.6, 0.4, 0.15, 1.8);
  run(at(5, 0), 0.25, [76, 74, 71, 69, 74, 71, 69, 66], 0.66, 0.46, 0.15, -0.2, 1.8);
  run(at(5, 2), 0.25, [69, 66, 64, 62], 0.42, 0.3, -0.25, -0.45, 1.0);
  arp(4, [[62, 66, 69], [59, 62, 66]], 0.5, 0.38);
  for (let b = 1; b < 4; b++) { thud(at(4, b), 0.55); knock(at(4, b), 0.5); knock(at(4, b + 0.5), 0.25, 'rim'); }
  knock(at(5), 0.4); knock(at(5, 1), 0.26);
  bass(4, 0, 50, 0.36); bass(4, 2, 47, 0.3); bass(5, 0, 45, 0.26);

  // the frame is flat: one low note, one soft high one
  add(at(5, 2.5), 50, 0.85, -0.05, 1.2); add(at(5, 2.5), 62, 0.6, 0.05, 1.2); add(at(5, 2.5), 86, 0.34, 0.2, 1.2);
  for (const e of ev) e[2] *= TRIM[Math.min(5, Math.floor(e[0] / BAR + 1e-6))];
  return ev.sort((a, b) => a[0] - b[0]);
}

function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1; }

// Karplus-Strong: a noise burst circling a delay line of one period, averaged and damped each turn
function pluck(ctx, midi, t60) {
  const sr = ctx.sampleRate, P = sr / midiToHz(midi), d = P - 0.5, I = Math.floor(d), fr = d - I;
  const n = Math.ceil(Math.min(3, t60 * 1.2) * sr), y = new Float32Array(n), rand = rng(7919 + midi), N = Math.ceil(P) + 2;
  const g = Math.pow(0.001, P / (t60 * sr)), x = new Float32Array(N);
  for (let i = 0, lp = 0; i < N; i++) x[i] = lp += 0.55 * (rand() - lp);
  const pick = Math.round(P * 0.13), mean = x.reduce((a, b) => a + b, 0) / N;
  for (let i = 0; i < n; i++) {
    if (i < N) { y[i] = x[i] - mean - (i >= pick ? x[i - pick] - mean : 0); continue; }
    const a = y[i - I], b = y[i - I - 1], c = y[i - I - 2];
    y[i] = g * 0.5 * (a + (b - a) * fr + b + (c - b) * fr);
  }
  const peak = y.reduce((m, v) => Math.max(m, Math.abs(v)), 0), buf = ctx.createBuffer(1, n, sr), out = buf.getChannelData(0);
  for (let i = 0; i < n; i++) out[i] = Math.tanh(2.6 * y[i] / peak) / Math.tanh(2.6) * Math.min(1, i / 48) * Math.min(1, (n - i) / (0.05 * sr));
  return buf;
}

// 'low': a short skin thud, pitch dropping into A2. 'knock' (A4) and 'rim' (A5): wood, the pulse a phone speaker hears
function drum(ctx, name, t60) {
  const sr = ctx.sampleRate, low = name === 'low', f = midiToHz({ low: 45, knock: 69, rim: 81 }[name]), n = Math.ceil(t60 * sr);
  const buf = ctx.createBuffer(1, n, sr), out = buf.getChannelData(0), rand = rng(low ? 101 : 103);
  for (let i = 0, ph = 0, lp = 0; i < n; i++) {
    const t = i / sr, env = Math.pow(0.001, t / t60);
    ph += 2 * Math.PI * f * (low ? 1 + 0.8 * Math.exp(-t / 0.015) : 1) / sr;
    lp += (low ? 0.08 : 0.3) * (rand() - lp);
    const tone = Math.sin(ph) + (low ? 0.35 * Math.sin(2 * ph) : 0.5 * Math.sin(2.76 * ph) * Math.exp(-t / 0.025));
    out[i] = (tone * env + lp * (low ? 1.2 : 0.8) * Math.exp(-t / (low ? 0.008 : 0.004))) * Math.min(1, i / 48) * 0.6;
  }
  return buf;
}

export async function renderClip({ sampleRate = 48000 } = {}) {
  const ctx = new OfflineAudioContext(2, DURATION * sampleRate, sampleRate);
  const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const bus = gain(1), master = gain(1), conv = ctx.createConvolver(), wet = gain(0.45);
  conv.buffer = makeHallIR(ctx, { duration: 1.6, decay: 3.2, seed: 41 });
  // keep the bottom out of the way: a phone cannot play it, and it would take the level
  const eq = (type, f, db = 0) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.gain.value = db; return n; };
  bus.connect(eq('highpass', 85)).connect(eq('highshelf', 3200, -4)).connect(master); master.connect(ctx.destination);
  bus.connect(conv).connect(wet).connect(eq('highpass', 220)).connect(master);
  // the stop before the climax takes the hall with it; at the end the ring dies away to nothing
  master.gain.setValueAtTime(1, STOP); master.gain.linearRampToValueAtTime(0.002, STOP + 0.07);
  master.gain.setValueAtTime(0.002, CUT - 0.002); master.gain.linearRampToValueAtTime(1, CUT);
  master.gain.setValueAtTime(1, 19.1); master.gain.exponentialRampToValueAtTime(0.02, 19.9); master.gain.linearRampToValueAtTime(0, DURATION - 0.02);

  // a low string is damped when the next low one is played
  const list = events(), isLow = (e) => e[5] === 'pluck' && e[1] < 55;
  const cache = new Map();
  for (const e of list) {
    const [t, m, v, pan, t60, kind] = e;
    if (kind === 'bell') { scheduleWarmBell(ctx, bus, m, t, { vel: v, pan, dur: t60 }); continue; }
    const key = `${m}:${t60}`;
    if (!cache.has(key)) cache.set(key, kind === 'drum' ? drum(ctx, m, t60) : pluck(ctx, m, t60));
    const src = ctx.createBufferSource(), p = ctx.createStereoPanner();
    src.buffer = cache.get(key); p.pan.value = pan;
    const g = gain(v * (m === 'low' ? 0.9 : kind === 'drum' ? 0.45 : 0.34)), next = isLow(e) && list.find((o) => isLow(o) && o[0] > t + 0.01);
    if (next) g.gain.setTargetAtTime(0, next[0], 0.02);
    src.connect(g).connect(p).connect(bus);
    src.start(t);
  }
  return ctx.startRendering();
}
