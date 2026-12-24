/* The music of ?tour: felt piano, harp and bell, D gong pentatonic (D E F# A B, B yu after the bridge).
   72 bpm 4/4, 66 bars = 220 s, bar n at n * 10/3 s. Two 4-bar themes; every section is built from them. */
const BAR = 10 / 3, BEAT = BAR / 4;
const SCALE = [0, 2, 4, 7, 9];
/** pentatonic degree to midi: 0 = D4, 5 = D5, -1 = B3 */
const n = (d) => 62 + 12 * Math.floor(d / 5) + SCALE[((d % 5) + 5) % 5];

// [beat, degree]. A asks (ends on E) and answers (home to D); B walks, two notes higher.
const A = [[[0, 0], [1, 2], [2, 3]], [[0, 4], [1, 3], [2, 1]], [[0, 0], [1, 2], [2, 3], [3, 2]], [[0, 1], [1, -1], [2, 0]]];
const B = [[[0, 3], [1, 3], [1.5, 4], [2, 5], [3, 4]], [[0, 3], [1, 2], [2, 3]], [[0, 4], [1, 5], [1.5, 4], [2, 3], [3, 2]], [[0, 1], [1, 2], [2, 0]]];
// open fifths and fourths
const HAND = { D: [50, 57], A: [45, 52], B: [47, 54], E: [52, 59], F: [54, 59] };

const bars = Array.from({ length: 66 }, () => ({ chord: [], bass: [], melody: [], chordVel: 0.14 }));
const notes = [], flourishes = [], bells = [];

/** a phrase into bar i: moved by `up` degrees, at velocity v, a little swell into its middle */
const sing = (i, phrase, v, up = 0) => phrase.forEach(([b, d], k) => bars[i].melody.push([b, n(d + up), +(v * (k === 0 || k === phrase.length - 1 ? 0.92 : 1.05)).toFixed(3)]));
/** the left hand under bar i */
function hand(i, root, style, v) {
  const [r, f] = HAND[root], bar = bars[i];
  if (style === 'hold' || style === 'walk' || style === 'full') { bar.chord = style === 'full' ? [r, f, r + 12, f + 12] : [r, f]; bar.chordVel = v; }
  if (style === 'walk') [r, f, r + 12, f].forEach((m, b) => bar.bass.push([b, m, v * (b % 2 ? 0.8 : 1)]));
  if (style === 'flow' || style === 'full') [r, f, r + 12, f, r, f, r + 12, f].forEach((m, k) => bar.bass.push([k / 2, m, v * (k % 4 ? 0.85 : 1.1)]));
  if (style === 'light') [[0, r], [1.5, f], [2, r + 12], [3, f], [3.5, f]].forEach(([b, m]) => notes.push({ t: i * BAR + b * BEAT, midi: m, vel: v, pan: -0.2, dur: 0.32 }));
}
const roll = (t, midis, vel, step = 0.075) => flourishes.push({ t, notes: midis, vel, step });

// 0-2 the bare painting: single notes, a harp roll as the paper rises
sing(0, [[0.5, 0]], 0.42); sing(1, [[0, 3]], 0.36); sing(2, [[0.5, 4]], 0.34);
roll(3.4, [50, 57, 62, 64, 66, 69, 71, 74], 0.09, 0.55);
// 3-9 country: the theme alone
A.forEach((p, k) => sing(3 + k, p, 0.42));
[A[0], A[1], A[3]].forEach((p, k) => sing(7 + k, p, 0.4));
hand(9, 'D', 'hold', 0.1);
// 10-15 village: a flowing left hand
[...A, A[2], A[3]].forEach((p, k) => { sing(10 + k, p, 0.5); hand(10 + k, ['D', 'A', 'B', 'D', 'B', 'D'][k], 'flow', 0.14); });
// 16-27 wharf: walking, the second theme, more every four bars
for (let i = 0; i < 12; i++) {
  const step = Math.floor(i / 4);
  sing(16 + i, B[i % 4], 0.46 + 0.07 * step);
  hand(16 + i, 'DBEA'[i % 4], 'walk', 0.15 + 0.025 * step);
  if (step === 2) notes.push({ t: (16 + i) * BAR + 2 * BEAT, midi: n(B[i % 4][0][1] + 5), vel: 0.07, kind: 'harp' });
}
// 28-34 bridge: down comes the mast (96.5 s), under the arch (109 s), then open water
[[A[0], 0.54, 'D', 'walk', 0.18, 0], [B[0], 0.6, 'D', 'walk', 0.2, 0], [B[2], 0.66, 'B', 'flow', 0.22, 0], [A[0], 0.72, 'E', 'flow', 0.24, 2],
  [A[2], 0.8, 'D', 'full', 0.27, 2], [B[2], 0.8, 'B', 'full', 0.27, 0], [[[0, 3], [2, 5]], 0.62, 'D', 'hold', 0.2, 0]]
  .forEach(([p, v, root, style, lv, up], k) => { sing(28 + k, p, v, up); hand(28 + k, root, style, lv); });
for (const k of [31, 32, 33]) roll(k * BAR, [62, 66, 69, 74, 78], 0.06 + 0.015 * (k - 31));
roll(34 * BAR, [50, 57, 62, 69, 74, 81], 0.08, 0.2);
// 35-42 inn and river bend: the theme a step lower (B yu), room between
[[A[0], 'B'], [A[1], 'F'], [[[1, 3]], 'E'], [A[2], 'B'], [A[3], 'E'], [[[1, 4]], 'F'], [A[0], 'B'], [[[0, 2], [2, 3]], 'A']]
  .forEach(([p, root], k) => { sing(35 + k, p, k % 3 === 2 ? 0.34 : 0.42, -1); hand(35 + k, root, 'hold', 0.13); });
// 43-53 street and gate: light and short-stepped
for (let i = 0; i < 11; i++) {
  const i4 = i % 4, p = (i < 4 || i > 7 ? B : A)[i4];
  sing(43 + i, p, 0.56);
  p.forEach(([b, d]) => { if (b < 3.5) notes.push({ t: (43 + i) * BAR + (b + 0.5) * BEAT, midi: n(d), vel: 0.11, pan: 0.3, dur: 0.22 }); });
  hand(43 + i, 'DBEA'[i4], 'light', 0.22);
}
for (let k = 0; 168.3 + k * 2 * BEAT < 181; k++) bells.push({ t: 168.3 + k * 2 * BEAT, midi: k % 2 ? 69 : 74, vel: k % 2 ? 0.035 : 0.05, pan: 0.25, dur: 1.4 });
// 54-61 city: the theme whole and warm, the second time answering higher
[...A, A[0], A[1]].forEach((p, k) => sing(54 + k, p, k < 4 ? 0.64 : 0.68));
sing(60, A[2], 0.64, 2); sing(61, A[3], 0.58);
for (let k = 0; k < 8; k++) hand(54 + k, ['D', 'A', 'B', 'D', 'D', 'A', 'E', 'D'][k], k % 4 === 3 ? 'walk' : 'flow', 0.17);
for (const k of [54, 58]) roll(k * BAR, [62, 66, 69, 74], 0.07);
// 62-65 the city folds flat: thinning to one note
sing(62, [[0, 3], [2, 2]], 0.46); sing(63, [[1, 1]], 0.4); sing(64, [[0, -1]], 0.36);
hand(62, 'A', 'hold', 0.12); hand(64, 'D', 'hold', 0.11);
bars[64].melody.push([2, n(0), 0.34]);

export const SCORE = { bpm: 72, seed: 17, startOffset: 0, fadeIn: 0.2, fadeOut: 2.5, reverbDuration: 2.6, gain: 0.58, bars, notes, flourishes, bells };
