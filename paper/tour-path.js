/* ?tour, 一镜到底: the storyboard as data. One unbroken take down the whole handscroll, right to left, 220 s
   (66 bars at 72 bpm). Engine-free: `node tour-path.js` checks it. Read by tour.js, tour-boats.js, tour-folk.js, tour-score.js.

   0-11     the bare painting from above; it folds up into paper as the lens comes down among the willows
   11-34    郊野: beside the donkey train, over the plank bridge, along the quiet fields
   34-55    柳林村口: low under the willows, the sedan party coming home
   55-95    汴河码头: past the moored boats; the great boat hauled up by its trackers (HAUL)
   95-124   虹桥: the climax. The mast comes down, the boat goes under, the crowd shouts; over the crown of the arch
   124-145  脚店: the river bend, the upstairs room
   145-168  城外街市: the lens lifts over the near roofs and runs down the street
   168-181  城门: down again into the gateway with the camels
   181-205  城内: 孙羊店, the storyteller's crowd, 赵太丞家
   205-220  the crane goes up; the city folds flat into the silk again */
export const DURATION = 220, FPS = 30, BPM = 72, BAR = 240 / BPM, FOV = 26, AIM_Y = 2.6;

// events, film seconds: [start, end]
export const HAUL = [68, 90];          // the trackers walk, the great boat comes up to her berth
export const MAST_DOWN = [96.5, 102], PASSAGE = [101.5, 117], MAST_UP = [117, 121];
export const INN_BOAT = [127, 136];
export const CAMELS = [167, 182];
export const FOLD_UP = [3, 8.5];       // the first pieces rise out of the flat painting
export const FOLD_DOWN = [209.5, 215]; // everything lies down again

// t, X, Y (painting px the lens looks at), pitch, dist, yaw (+ = from the right, looking ahead down the road), blur (x the lens's own)
export const KEYS = [
  [0, 28500, 740, 62, 74, 0, 0.25],
  [3, 28495, 740, 62, 73, 0, 0.25],
  [11, 28470, 700, 26, 38, 10, 1],
  [18, 27900, 740, 24, 37, 20, 1],
  [27, 26600, 850, 26, 40, 22, 1],
  [34, 25400, 980, 26, 42, 18, 1],
  [41, 24550, 880, 20, 33, 26, 1],
  [48, 23800, 680, 24, 37, 20, 1],
  [55, 22700, 560, 32, 50, 10, 1],
  [62, 21200, 520, 30, 46, 22, 1],
  [70, 19425, 520, 28, 42, 24, 1],
  [79, 18250, 420, 27, 44, 20, 1],
  [88, 17150, 380, 36, 50, 18, 1],
  [95, 15900, 520, 46, 58, -12, 1],
  [101, 15450, 560, 37, 54, -4, 1],
  [109, 15010, 520, 23, 40, 24, 1],
  [117, 14700, 480, 31, 50, 28, 1],
  [124, 13900, 640, 36, 52, 10, 1],
  [131, 12900, 1060, 34, 50, 19, 1],
  [137, 12200, 950, 38, 54, 20, 1],
  [145, 10700, 760, 40, 58, 10, 1],
  [153, 9100, 700, 38, 54, 18, 1],
  [161, 7600, 720, 33, 49, 20, 1],
  [168, 6500, 760, 30, 46, 18, 1],
  [175, 5500, 800, 22, 35, 25, 1],
  [181, 4700, 800, 30, 48, 12, 1],
  [188, 3500, 800, 29, 45, 20, 1],
  [195, 2400, 800, 26, 40, 24, 1],
  [203, 1650, 790, 29, 46, 16, 1],
  [214, 1500, 740, 62, 106, 0, 0.25],
  [220, 1495, 740, 63, 110, 0, 0.25],
];

/** quintic ease, 0 before a, 1 after b */
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (6 * t - 15) + 10); };
/** a smooth curve through (xs, ys) that never overshoots a key (Fritsch-Carlson), flat outside */
export function curve(xs, ys) {
  const d = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const m = ys.map((_, i) => (!i || i === ys.length - 1 ? 0 : d[i - 1] * d[i] > 0 ? 2 / (1 / d[i - 1] + 1 / d[i]) : 0));
  return (x) => {
    x = Math.min(xs[xs.length - 1], Math.max(xs[0], x));
    let i = 0; while (i < xs.length - 2 && x >= xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, u = 1 - t;
    return ys[i] * (1 + 2 * t) * u * u + m[i] * h * t * u * u + ys[i + 1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u;
  };
}
const T = KEYS.map((k) => k[0]), COL = ['X', 'Y', 'pitch', 'dist', 'yaw', 'blur'].map((n, i) => [n, curve(T, KEYS.map((k) => k[i + 1]))]);
/** the lens at film time t: { X, Y, pitch, dist, yaw, blur }, degrees and painting px */
export const camAt = (t) => Object.fromEntries(COL.map(([n, f]) => [n, f(t)]));
/** when the lens passes over painting column X (X only ever falls) */
export function timeAt(X) { let a = 0, b = DURATION; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (camAt(m).X > X) a = m; else b = m; } return (a + b) / 2; }

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('tour-path.js')) {
  const { checkContinuity } = await import('./lib/paper-motion.js'), rad = Math.PI / 180, TURN = 11.6 * rad;
  const world = (X, Y) => { const x = (X - 12600) / 33 - 1160 / 16.5, z = Y / 33 - 290 / 16.5; return [x * Math.cos(TURN) - z * Math.sin(TURN), x * Math.sin(TURN) + z * Math.cos(TURN)]; };
  const at = (t) => { const c = camAt(t), [x, z] = world(c.X, c.Y), f = Math.cos(c.pitch * rad) * c.dist; return { pos: [x + Math.sin(c.yaw * rad) * f, AIM_Y + Math.sin(c.pitch * rad) * c.dist, z + Math.cos(c.yaw * rad) * f], yaw: c.yaw * rad, pitchDeg: c.pitch, dist: c.dist }; };
  const r = checkContinuity(at, { duration: DURATION, fps: FPS });
  let last = Infinity, top = 0, acc = 0, pv = null;
  for (let i = 0; i <= DURATION * FPS; i++) {
    const t = i / FPS, c = camAt(t); if (c.X > last + 1e-6) throw new Error(`X turns back at ${t}`); last = c.X;
    const p = at(t).pos, q = at(t + 1 / FPS).pos, v = p.map((a, j) => (q[j] - a) * FPS), s = Math.hypot(...v), wide = 2 * c.dist * Math.tan(13 * rad) * 16 / 9;
    top = Math.max(top, s / wide); if (pv) acc = Math.max(acc, Math.hypot(...v.map((a, j) => a - pv[j])) * FPS); pv = v;
  }
  console.log(r.ok ? 'continuous' : r.issues.slice(0, 5), `fastest ${top.toFixed(2)} frame widths/s, hardest push ${acc.toFixed(1)} units/s2`);
  if (!r.ok) process.exit(1);
}
