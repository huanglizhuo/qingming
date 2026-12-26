/* The music of the cinema film: felt piano, harp and bell, F gong pentatonic (F G A C D: no semitones).
   72 bpm 4/4, 53 bars = 176.67 s, bar i at i * 10/3 s. One 4-bar theme (T) returns; the river (R) and the street (S) have their own. */
const BREATH = 80.0; // s: the boat goes under the arch; the music stops 1.5 beats before and the climax lands here
const BAR = 10 / 3, BEAT = BAR / 4, GAP = 1.5 * BEAT;
const SCALE = [0, 2, 4, 7, 9];
/** pentatonic degree to midi: 0 = F4, 5 = F5, -1 = D4 */
const n = (d) => 65 + 12 * Math.floor(d / 5) + SCALE[((d % 5) + 5) % 5];

// [beat, degree]
const T = [[[0, 2], [1, 3], [1.5, 4], [2, 3]], [[0, 2], [1.5, 0], [2, 1]], [[0, 2], [1, 3], [1.5, 4], [2, 5], [3.5, 4]], [[0, 3], [1, 1], [2, 0]]];
const R = [[[0, 0], [1, 2], [2, 3], [3, 5]], [[0, 4], [2, 3], [3, 2]], [[0, 1], [1, 3], [2, 4], [3, 6]], [[0, 5], [2, 3]]];
const S = [[[0.5, 3], [1, 3], [1.5, 5], [2.5, 4], [3.5, 3]], [[0.5, 2], [1.5, 3], [2, 2], [3, 0]], [[0.5, 1], [1, 2], [1.5, 3], [2.5, 5], [3.5, 4]], [[0.5, 3], [1.5, 1], [2.5, 0]]];
// open fifths and fourths
const HAND = { F: [41, 48], D: [38, 45], G: [43, 50], C: [36, 43], A: [45, 50] };

const bars = Array.from({ length: 53 }, () => ({ chord: [], bass: [], melody: [], chordVel: 0.12 }));
const notes = [], flourishes = [], bells = [];

/** a phrase into bar i: moved by `up` degrees, at velocity v, a little swell into its middle */
const sing = (i, phrase, v, up = 0) => phrase.forEach(([b, d], k) => bars[i].melody.push([b, n(d + up), +(v * (k === 0 || k === phrase.length - 1 ? 0.93 : 1.05)).toFixed(3)]));
/** a second voice `semi` semitones from the melody (octaves) */
const under = (i, v, semi = -12) => bars[i].melody.push(...bars[i].melody.map(([b, m]) => [b, m + semi, v]));
const note = (i, beat, midi, vel, more) => notes.push({ t: i * BAR + beat * BEAT, midi, vel, ...more });
const roll = (i, beat, midis, vel, step = 0.075) => flourishes.push({ t: i * BAR + beat * BEAT, notes: midis, vel, step });
/** the left hand under bar i */
function hand(i, root, style, v) {
  const [r, f] = HAND[root], bar = bars[i];
  if (style === 'hold' || style === 'full') { bar.chord = style === 'full' ? [r, f, r + 12, f + 12] : [r, f]; bar.chordVel = v; }
  if (style === 'flow' || style === 'full') [r, f, r + 12, f + 12, r + 24, f + 12, r + 12, f].forEach((m, k) => bar.bass.push([k / 2, m, v * (k % 4 ? 0.82 : 1.05)]));
  if (style === 'light') [[0, r + 12], [1.5, f + 12], [2, r + 12], [3.5, f + 12]].forEach(([b, m]) => note(i, b, m, v, { pan: -0.25, dur: 0.3 }));
  if (style === 'drive') for (let k = 0; k < 8; k++) note(i, k / 2, [r, r + 12, f, r + 12][k % 4], v * (k % 2 ? 0.75 : 1), { pan: -0.2, dur: 0.38 });
}

// 0-3 the flat painting: single notes with space, the harp as the paper rises
sing(0, [[0.5, 2]], 0.34); sing(1, [[0, 3]], 0.3); sing(1, [[2.5, 0]], 0.24);
sing(2, [[0, 1]], 0.32); roll(2, 0.5, [41, 48, 53, 57, 60, 65, 67, 69, 72], 0.1, 0.2);
sing(3, [[0, 0], [2, -1], [3, 1]], 0.3); hand(3, 'F', 'hold', 0.08);
// 4-7 country: the theme, calm
T.forEach((p, k) => { sing(4 + k, p, 0.4); hand(4 + k, 'FDCF'[k], 'hold', 0.11); });
// 8 the river comes a bar early
sing(8, [[0, -1], [1, 0], [2, 1], [2.5, 2], [3, 3]], 0.42); hand(8, 'C', 'flow', 0.12);
// 9-18 river: the left hand flows, the range widens
[...R, ...T, R[2], R[3]].forEach((p, k) => {
  sing(9 + k, p, k < 4 ? 0.48 : k < 8 ? 0.52 : 0.56);
  hand(9 + k, 'FDGFFDCFGF'[k], 'flow', k < 8 ? 0.14 : 0.16);
});
for (const i of [9, 13]) roll(i, 0, [53, 60, 65, 69], 0.05);
// 19 the bridge comes a bar early
sing(19, [[0, 1], [1, 1], [1.5, 2], [2, 3], [3, 4]], 0.58); hand(19, 'G', 'drive', 0.2);
// 20-23 bridge: driving, a short stroke on every cut, climbing
[[T[0], 0, 'F'], [T[0], 1, 'G'], [T[2], 0, 'D'], [[[0, 1], [0.5, 2], [1, 3], [1.5, 4], [2, 5]], 0, 'C']].forEach(([p, up, root], k) => {
  const i = 20 + k;
  sing(i, p, 0.58 + 0.05 * k, up); hand(i, root, 'drive', 0.22 + 0.025 * k);
  for (const m of [HAND[root][0] + 12, HAND[root][1] + 12, n(up)]) note(i, 0, m, 0.3 + 0.02 * k, { dur: 0.28 });
  note(i, 0, n(up + 5), 0.11, { kind: 'harp', dur: 0.7, pan: 0.3 });
});
// 24-27 the climax: the theme in full, under the arch and out
T.forEach((p, k) => {
  const i = 24 + k;
  sing(i, p, 0.76, k === 2 ? 1 : 0); under(i, 0.36); hand(i, 'FDGF'[k], 'full', 0.24);
  roll(i, 0, [65, 69, 72, 77, 81], 0.085, 0.06);
});
for (const k of [24, 26]) bells.push({ t: k * BAR, midi: 77, vel: 0.05, pan: 0.2, dur: 2.6 });
// 28 it eases, and the street looks in
sing(28, [[0, 2], [1.5, 1]], 0.42); hand(28, 'F', 'hold', 0.14); sing(28, [[2.5, 3], [3, 3], [3.5, 5]], 0.34);
// 29-37 street: light, off the beat; bar 35 has its own turn
[S[0], S[1], S[2], S[3], S[0], S[1],
  [[0, 5], [0.5, 6], [0.75, 5], [1, 4], [1.5, 3], [2.5, 4], [2.75, 5], [3, 7]],
  S[2], S[3]].forEach((p, k) => {
  const i = 29 + k, v = 0.5;
  sing(i, p, v); hand(i, 'FDGFFDGCF'[k], 'light', 0.21);
  if (k !== 6) p.forEach(([b, d]) => { if (b % 2 >= 1) note(i, b, n(d + 5), 0.045, { kind: 'harp', pan: 0.35, dur: 0.5 }); });
});
roll(35, 3, [72, 77, 81, 84], 0.06, 0.09);
// 38-40 gate: thinning into the dark, then out into the light
sing(38, [[0, 3], [0.5, 2], [1.5, 0]], 0.36); hand(38, 'D', 'hold', 0.08);
sing(39, [[1, -1]], 0.24); bars[39].chord = [38]; bars[39].chordVel = 0.07;
roll(40, 0, [43, 50, 55, 60, 62, 67, 69, 72, 74], 0.11, 0.14);
sing(40, [[0, 1], [2, 1], [2.5, 2], [3, 3], [3.5, 4]], 0.54); hand(40, 'C', 'full', 0.16);
// 41-47 city: fullest, the theme in octaves
[...T, T[0], T[1], T[2]].forEach((p, k) => {
  const i = 41 + k;
  sing(i, p, 0.76, i === 47 ? 1 : 0); under(i, 0.46); hand(i, 'FDGFFDG'[k], 'full', 0.25);
  roll(i, 0, [65, 69, 72, 77], 0.08, 0.06);
});
// three details, cut on 2 + 2 + 4 beats: bar 44 beats 0, 2, 4
[[0, 72], [2, 74], [4, 77]].forEach(([b, m]) => {
  bells.push({ t: 44 * BAR + b * BEAT, midi: m, vel: 0.085, pan: 0.25, dur: 1.6 });
  for (const x of [m, m - 12, m - 24]) note(44, b, x, 0.34, { dur: 0.6 });
});
// 48-51 the theme comes to rest while the city folds back
[[[0, 2], [2, 3], [3, 4]], [[0, 3], [2, 2]], [[0, 0], [2, 1]], [[0, 0]]].forEach((p, k) => {
  sing(48 + k, p, 0.46 - 0.06 * k); hand(48 + k, 'FDCF'[k], 'hold', 0.13 - 0.02 * k);
});
roll(48, 0, [77, 74, 72, 69, 65, 60, 57, 53], 0.08, 0.3);
roll(50, 0, [69, 65, 60, 57, 53], 0.04, 0.35);
// 52 one last note
bars[52].melody.push([0, n(0), 0.3]);

// bars 19-27 become timed notes, so that nothing rings across the breath
for (let i = 19; i < 28; i++) {
  const b = bars[i];
  b.chord.forEach((m, k) => note(i, k * 0.034, m, b.chordVel, { pan: -0.25 + k * 0.14 }));
  for (const [beat, m, v] of b.bass) note(i, beat, m, v, { pan: -0.2 });
  for (const [beat, m, v] of b.melody) note(i, beat, m, v, { pan: 0.15 });
  b.chord = []; b.bass = []; b.melody = [];
}
const before = BREATH - GAP, held = (e) => !(e.t >= before && e.t < BREATH + 0.3);
for (const e of notes) if (e.t < before) e.dur = Math.min(e.dur ?? (e.kind === 'harp' ? 1.6 : 3), before - e.t);
const play = notes.filter(held);
// the climax lands on BREATH
for (const [m, v] of [[29, 0.3], [41, 0.36], [48, 0.3], [53, 0.26], [n(2), 0.72], [n(2) - 12, 0.36]]) play.push({ t: BREATH, midi: m, vel: v });

export const SCORE = {
  bpm: 72, seed: 29, startOffset: 0, fadeIn: 0.2, fadeOut: 2.2, reverbDuration: 2.4, gain: 0.58,
  bars, notes: play, flourishes: flourishes.filter(held).concat({ t: BREATH, notes: [53, 60, 65, 69, 72, 77, 81], vel: 0.1, step: 0.05 }), bells: bells.filter((e) => e.t !== BREATH).concat({ t: BREATH, midi: 77, vel: 0.06, pan: 0.2, dur: 2.6 }),
};
