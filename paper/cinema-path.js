/* ?cinema: the storyboard as data. 25 shots, 53 bars of 4/4 at 72 bpm, right to left down the scroll, hard cuts on the bar
   (shot 23 on its beats). Engine-free: `node cinema-path.js` checks it. Read by cinema.js, tour.js, tour-boats.js,
   tour-folk.js, cinema-score.js. */
export const FPS = 30, BPM = 72, BAR = 240 / BPM, DURATION = 53 * BAR, FOV = 26, AIM_Y = 2.6;

// events, film seconds: [start, end]
export const FOLD_UP = [7, 12];                   // shot 2: the pieces rise out of the painting
export const HAUL = [44, 67];                     // the trackers walk all through shots 8 and 9
export const TOW = [0.5, -0.15];                  // their way up the path: x and + of tour's. They open shot 9 past the willow's trunks
export const MAST_DOWN = [70.8, 79];              // begins in shot 12, down early in 14
export const PASSAGE = [77, 89], MAST_UP = [90.5, 95.5];
export const INN_BOAT = [94, 108];
export const CROWD = [57, 96.6];                  // the bridge waves and shouts
export const CAMELS = [119.5, 138];               // walking all through shots 20 and 21
export const TURN_CAMELS = 35;                    // deg the camel cards are turned toward shot 21's lens, once
export const FOLD_DOWN = [163, 173.7];            // shot 25: everything lies down again, a slow sweep; the lens eases out to the last frame
export const PASSES = { country: [14, 19.5, 9, 1], wharf: [40.5, 46, 10, 1], bridge: [90.5, 96.4, 11, 2], gate: [121, 126.4, 8.5, 1] };   // swallows: from, to, height, beyond

/** quintic ease, 0 before a, 1 after b */
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (6 * t - 15) + 10); };
/** tour-path's curve (never overshoots a key, Fritsch-Carlson) with a chosen slope at each end; 0 = eased */
export function curve(xs, ys, m0 = 0, m1 = 0) {
  const d = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const m = ys.map((_, i) => (!i ? m0 : i === ys.length - 1 ? m1 : d[i - 1] * d[i] > 0 ? 2 / (1 / d[i - 1] + 1 / d[i]) : 0));
  return (x) => {
    x = Math.min(xs[xs.length - 1], Math.max(xs[0], x));
    let i = 0; while (i < xs.length - 2 && x >= xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, u = 1 - t;
    return ys[i] * (1 + 2 * t) * u * u + m[i] * h * t * u * u + ys[i + 1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u;
  };
}

// keys: [u in the shot 0..1, X, Y (painting px looked at), pitch, dist, yaw (+ = lens stands right, looks left), h, fov]
// bars: from, to. band, blur: x the lens's sharp band and blur. focus: [u, X, Y, h] when not what is looked at.
// m0, m1: slope per unit u at the ends, per column (a shot cut in motion).
const S = (n, from, to, keys, o = {}) => ({ n, a: from * BAR, b: to * BAR, keys, band: 1.4, blur: 1, ...o });
export const SHOTS = [
  // 1 and 2 are one move
  S(1, 0, 4, [[0, 29050, 700, 80, 34, 0, 2.6, 26], [0.5, 28750, 660, 78, 34, 0, 2.6, 26], [1, 28650, 690, 22, 36, 8, 2.6, 26]], { band: 2, blur: 0.6 }),
  S(3, 4, 6, [[0, 28950, 730, 16, 40, 4, 2.6, 17], [1, 28350, 640, 16, 40, -6, 2.6, 17]]),
  // the two trunks it opens between are thrown right out of focus (blur), and it is on the sedan by 22.5 s
  S(4, 6, 8, [[0, 24545, 510, 18, 26.5, 16, 3, 24], [0.2, 24430, 500, 15, 22, 12, 3, 23], [0.4, 24250, 450, 13, 19, 0, 3, 23], [1, 24220, 430, 12, 18, -14, 3, 24]], { blur: 2.6, focus: [[0, 24500, 620, 4], [0.1, 24500, 620, 4], [0.4, 24190, 455, 2.5], [1, 24190, 455, 2.5]] }),
  // the lens runs with the donkey (tour-folk.js, 2.6 units a second), which stays a third in from the leading edge
  S(5, 8, 9, [[0, 23785, 508, 31, 24, 6, 2, 22], [1, 23500, 508, 31, 24, 6, 2, 22]], { m0: { 1: -285 }, m1: { 1: -285 } }),
  S(6, 9, 12, [[0, 23000, 430, 16, 24, 6, 3, 26], [0.3, 22520, 420, 16, 24, 6, 3, 26], [0.4, 22482, 420, 22, 28, 7, 3, 26], [0.5, 22300, 430, 31, 40, 8, 3, 26], [0.6, 22000, 460, 34, 52, 9, 3, 26], [1, 20700, 600, 40, 92, 16, 2.6, 26]], { m0: { 1: -2400 } }),
  S(7, 12, 14, [[0, 20600, 640, 12, 30, 14, 3, 26], [1, 19700, 600, 12, 30, 14, 3, 26]]),
  S(8, 14, 16, [[0, 21750, 640, 56, 46, -32, 2.6, 26], [1, 21910, 650, 36, 26, 30, 2.6, 26]], { band: 3.5, blur: 0.6 }),
  S(9, 16, 18, [[0, 17075, 225, 12, 22, -10, 2, 20], [0.45, 17090, 228, 13, 23, -14, 2, 20], [1, 17500, 340, 14, 44, -24, 5, 20]]),
  S(10, 18, 20, [[0, 16500, 560, 14, 40, 42, 4, 26], [1, 15450, 430, 12, 24, 46, 5, 26]]),
  S(11, 20, 21, [[0, 15050, 470, 16, 24, 0, 9, 18], [1, 14800, 500, 16, 24, 0, 9, 18]]),
  S(12, 21, 22, [[0, 15400, 640, 24, 24, 16, 5, 20], [1, 15300, 600, 24, 19, 22, 5, 20]]),
  S(13, 22, 23, [[0, 15000, 520, 6, 30, 6, 6, 26], [1, 15000, 520, 6, 22, 6, 6, 26]]),
  S(14, 23, 27, [[0, 15000, 520, 20, 44, -26, 4, 26], [1, 15000, 480, 22, 40, 18, 5, 26]]),
  S(15, 27, 29, [[0, 14800, 430, 50, 34, -8, 8, 26], [1, 14350, 500, 58, 92, 10, 2.6, 26]], { band: 3.5, blur: 0.6 }),
  S(16, 29, 31, [[0, 13340, 740, 14, 24, 16, 3, 24], [0.3, 13000, 780, 28, 48, 10, 5, 24], [0.6, 12600, 850, 32, 50, 10, 4, 24], [0.82, 12280, 890, 28, 32, 8, 3, 22], [1, 12150, 900, 16, 20, 8, 3, 22]],
    { focus: [[0, 13250, 700, 5], [0.15, 13250, 700, 5], [0.6, 12150, 900, 4], [1, 12150, 900, 4]] }),
  S(17, 31, 33, [[0, 8900, 640, 23, 40, 12, 9, 26], [1, 8450, 480, 18, 30, 12, 3, 26]]),
  S(18, 33, 35, [[0, 7690, 760, 19, 27, -10, 4, 20], [1, 7300, 820, 19, 28, 10, 4, 20]]),
  S(19, 35, 36, [[0, 7450, 720, 54, 44, -14, 2.6, 26], [1, 7450, 700, 54, 30, 24, 2.6, 26]], { band: 3.5, blur: 0.6 }),
  S(20, 36, 38, [[0, 5900, 900, 16, 40, 30, 3, 26], [1, 5600, 800, 14, 32, 40, 4, 26]]),
  // down the passage: the lens stays near its axis (yaw 78 looks straight along it) and below the lintel, and is out on bar 40
  S(21, 38, 41, [[0, 5340, 896, 4, 16, 77, 4.3, 21], [0.27, 4600, 900, 4, 16, 77, 4.3, 21], [0.45, 4400, 898, 4, 16, 76, 4.3, 22], [0.66, 4050, 896, 5, 16, 72, 4.1, 23], [0.8, 3910, 850, 10, 19, 58, 4.5, 25], [1, 3700, 760, 12, 24, 36, 5, 26]]),
  S(22, 41, 44, [[0, 3200, 700, 8, 24, 4, 5, 26], [0.55, 3250, 560, 24, 46, -10, 7.5, 26], [1, 3300, 620, 34, 62, -16, 7.5, 26]], { band: 2 }),
  S(23, 44, 44.5, [[0, 2620, 640, 10, 19.5, 2, 6, 20], [1, 2620, 640, 10, 17.5, 2, 6, 20]]),
  S(23, 44.5, 45, [[0, 3040, 660, 18, 24, -30, 3.5, 20], [1, 2990, 660, 18, 24, -30, 3.5, 20]]),
  S(23, 45, 46, [[0, 1960, 600, 16, 23, -28, 5, 20], [1, 1960, 600, 15, 21.5, -28, 5, 20]]),
  S(24, 46, 48, [[0, 1700, 720, 12, 24, -10, 3, 26], [1, 1650, 760, 30, 30, 26, 2.6, 26]]),
  // ends straight over the strip's turn (yaw -11.6, the painting level) and near enough that the paint fills the height
  S(25, 48, 53, [[0, 2300, 800, 30, 46, 10, 2.6, 26], [0.6, 2300, 715, 53, 62, -6, 1, 26], [1, 2300, 700, 62, 81, -11.6, 0, 26]], { band: 4, blur: 0.4 }),
];
export const CUTS = SHOTS.slice(1).map((s) => s.a);

const COL = ['X', 'Y', 'pitch', 'dist', 'yaw', 'h', 'fov'];
for (const s of SHOTS) {
  const u = s.keys.map((k) => k[0]);
  s.col = COL.map((_, i) => curve(u, s.keys.map((k) => k[i + 1]), s.m0?.[i + 1] ?? 0, s.m1?.[i + 1] ?? 0));
  if (s.focus) s.foc = [1, 2, 3].map((i) => curve(s.focus.map((k) => k[0]), s.focus.map((k) => k[i])));
}

// painting px <-> ground (kit.js's full() and toPainting(), which need the engine)
const TURN = 11.6 * Math.PI / 180, C = Math.cos(TURN), N = Math.sin(TURN), rad = Math.PI / 180;
export const world = (X, Y) => { const x = (X - 12600) / 33 - 1160 / 16.5, z = Y / 33 - 290 / 16.5; return [x * C - z * N, x * N + z * C]; };

export const shotAt = (t) => { let i = SHOTS.length - 1; while (i && t < SHOTS[i].a - 1e-6) i--; return SHOTS[i]; };
/** the lens at film time t (of shot s, when given): { X, Y, pitch, dist, yaw, h, fov, band, blur, focus: [X, Y, h] } */
export function camAt(t, s = shotAt(t)) {
  const u = Math.min(1, Math.max(0, (t - s.a) / (s.b - s.a)));
  const c = Object.fromEntries(COL.map((n, i) => [n, s.col[i](u)]));
  return Object.assign(c, { band: s.band, blur: s.blur, focus: s.foc ? s.foc.map((g) => g(u)) : [c.X, c.Y, c.h] });
}
/** ground position of the eye */
export const eyeAt = (c) => { const [x, z] = world(c.X, c.Y), f = Math.cos(c.pitch * rad) * c.dist; return [x + Math.sin(c.yaw * rad) * f, c.h + Math.sin(c.pitch * rad) * c.dist, z + Math.cos(c.yaw * rad) * f]; };

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('cinema-path.js')) {
  const { checkContinuity } = await import('./lib/paper-motion.js');
  const bad = [], at = (t) => { const c = camAt(t); return { pos: eyeAt(c), yaw: c.yaw * rad, pitchDeg: c.pitch, dist: c.dist }; };
  const r = checkContinuity(at, { duration: DURATION, fps: FPS, cuts: CUTS });
  if (!r.ok) bad.push(...r.issues.slice(0, 5));
  if (Math.abs(DURATION - 530 / 3) > 1e-9 || SHOTS.at(-1).b !== DURATION) bad.push(`total ${DURATION}`);
  SHOTS.forEach((s, i) => {
    if (i && Math.abs(s.a - SHOTS[i - 1].b) > 1e-9) bad.push(`gap before shot ${s.n}`);
    if (Math.abs(s.a / BAR * 2 - Math.round(s.a / BAR * 2)) > 1e-9) bad.push(`shot ${s.n} cuts off the beat`);
    COL.forEach((name, j) => {   // no reversal: across and round only ever go one way (the rest may settle)
      if (!['X', 'yaw'].includes(name)) return;
      const d = s.keys.slice(1).map((k, m) => Math.sign(k[j + 1] - s.keys[m][j + 1])).filter(Boolean);
      if (new Set(d).size > 1) bad.push(`shot ${s.n}: ${name} turns back`);
    });
  });
  console.log(bad.length ? bad : `ok: ${SHOTS.length} pieces, ${CUTS.length} cuts, ${DURATION.toFixed(3)} s, continuous inside every shot`);
  if (bad.length) process.exit(1);
}
