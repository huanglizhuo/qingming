// The pieces of the 虹桥 scene, each redrawn from the painting (source/bridge.jpg). Units: 1 = 33 painting px, a man = 3.7.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { boxFold, makeCard, platform } from 'papercraft/lib/paperkit-3d.js';

export const C = { page: '#dbc9a8', ochre: '#b0795a', wood: '#855e48', blue: '#7496a3', green: '#8fa693', red: '#b8442c',
  tile: '#7c8482', plaster: '#e8dabb', ink: '#2e2a28', skin: '#e6c19a', cream: '#ecdfc2', bark: '#77543f', straw: '#cfa866', beam: '#a3694c' };
/** Woven mats and awnings are painted dark grey-brown: one base tone for every segment. */
export const MAT = P2.mix(C.straw, C.tile, 0.45);
const { shade, mix, rgba, draw2: D } = P2;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rectAt = (x, y, w, h) => P2.shape.rect(w, h).map(([a, b]) => [a + x, b + y]);
const stroke = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };

// ---- people ---------------------------------------------------------------------------------------------------------
// Arms: [elbow, hand] of the near and the far arm, from the waist; lean tips the body forward (+x is where he looks).
const POSE = {
  fold: { n: [-0.62, 0.25, 0.12, 0.34], f: [0.66, 0.35, 0.3, 0.44] },
  walk: { n: [-0.78, 0.35, -0.72, -0.12], f: [0.78, 0.42, 0.98, 0.12], stride: 0.5, lean: 0.06 },
  point: { n: [-0.66, 0.3, -0.3, 0.02], f: [0.95, 0.8, 1.62, 1.0], lean: 0.1 },
  wave: { n: [-1.0, 1.05, -0.92, 1.8], f: [0.98, 1.1, 1.08, 1.86] },
  shout: { n: [-0.72, 0.4, -0.35, 0.0], f: [0.92, 0.85, 0.52, 1.2], lean: 0.12 },
  lean: { n: [0.05, 0.25, 0.72, 0.12], f: [0.72, 0.45, 1.05, 0.2], lean: 0.42 },
  rest: { n: [-0.62, 0.12, 0.22, 0.1], f: [0.66, 0.18, -0.18, 0.2] },               // forearms folded on a rail, seen from the front
  reach: { n: [0.3, 0.55, 1.05, 0.35], f: [0.85, 0.85, 1.5, 0.75], lean: 0.5 },
  pole: { n: [-0.1, 0.25, 0.36, 0.36], f: [0.8, 0.4, 0.78, -0.24], lean: 0.32, stride: 0.45 },
  haul: { n: [0.2, 0.75, 0.95, 1.12], f: [0.75, 1.0, 1.25, 1.3], lean: -0.3, stride: 0.5 },
  carry: { n: [-0.8, 0.4, -0.62, -0.1], f: [0.9, 0.55, 0.78, 1.08], stride: 0.45 },
  sit: { n: [-0.66, 0.3, -0.36, -0.02], f: [0.68, 0.32, 0.38, -0.02] },            // hands on the knees, on a stool
  porter: { n: [-0.5, 0.45, -0.2, 0.9], f: [0.7, 0.5, 0.4, 1.0], lean: 0.45, stride: 0.5 },  // bent forward under a load
  eat: { n: [-0.6, 0.2, -0.1, 0.52], f: [0.74, 0.34, 0.3, 0.82] },                  // a bowl at the chest, chopsticks to the mouth
  squat: { n: [-0.72, 0.28, -0.56, -0.1], f: [0.74, 0.3, 0.58, -0.1], lean: 0.12 },
  bend: { n: [0.3, 0.2, 0.95, -0.45], f: [0.85, 0.4, 1.35, -0.3], lean: 0.95, stride: 0.45 },  // bent right over, hands reaching low
};
// ---- joints: a tagged part turns about its pin (drawnPiece); deg 0 is a fixed card over a moving one ----------------
const mo = (deg, hz = 0.8, kind = 'swing', lag = 0) => ({ deg, hz, kind, lag });
const OVER = mo(0);
const ARMS = {                                        // by pose: the near and the far arm; what rests or holds stays
  walk: { n: mo(8), f: mo(8, 0.8, 'swing', 0.5) }, carry: { n: mo(7) },
  point: { f: mo(8, 0.3, 'now') }, shout: { f: mo(8, 0.35, 'now') },
  wave: { n: mo(8, 0.6, 'swing', 0.5), f: mo(10, 0.6) },
  reach: { n: mo(5, 0.2, 'dip') }, bend: { n: mo(6, 0.25, 'dip') }, eat: { n: mo(14, 0.25, 'dip') },
};
const HEAD = { walk: 2, point: 4, shout: 4, wave: 4, fold: 5, rest: 5, sit: 5, squat: 5 };
const ROCK = { walk: mo(1.6, 0.8), carry: mo(1.2, 0.8), porter: mo(0.8, 0.6), pole: mo(1.2, 0.25), haul: mo(1.2, 0.25),
  bend: mo(0.8, 0.2), reach: mo(0.8, 0.2), lean: mo(0.4, 0.2), rest: mo(0.4, 0.2), sit: mo(0.4, 0.2), eat: mo(0.4, 0.2), squat: mo(0.4, 0.2) };
const rockOf = (pose) => ROCK[pose] || mo(0.7, 0.2);

// ---- faces: four of a kind per role, the card picks one -----------------------------------------------------------------
// [head rx, ry, brows, eyes, mouth, beard, grey]
const FACES = {
  official: [[0.34, 0.43, 'thin', 'arc', 'smile', 'long'], [0.35, 0.41, 'arch', 'dot', 'smile', 'tuft'], [0.36, 0.41, 'thin', 'half', 'smile', 'short'], [0.33, 0.43, 'thin', 'half', 'line', 'long', 1]],
  labour: [[0.37, 0.4, 'thick', 'dot', 'smile', 'stubble'], [0.35, 0.41, 'thick', 'arc', 'smile', 'mous'], [0.34, 0.41, 'thin', 'dot', 'smile', ''], [0.37, 0.4, 'thick', 'half', 'smile', 'short']],
  town: [[0.35, 0.41, '', 'arc', 'smile', ''], [0.38, 0.4, 'thick', 'dot', 'smile', 'mous'], [0.33, 0.43, 'arch', 'half', 'smile', 'tuft'], [0.35, 0.41, 'thin', 'half', 'line', 'long', 1]],
  woman: [[0.34, 0.4, 'arch', 'arc', 'red', ''], [0.33, 0.42, 'arch', 'dot', 'red', ''], [0.35, 0.4, 'arch', 'half', 'red', ''], [0.37, 0.39, 'arch', 'dot', 'red', '']],
  monk: [[0.39, 0.42, 'thin', 'half', 'line', ''], [0.38, 0.41, 'arch', 'arc', 'smile', ''], [0.39, 0.41, 'thick', 'half', 'smile', '', 1], [0.37, 0.43, 'thin', 'arc', 'line', '']],
  child: [[0.38, 0.4, '', 'big', 'smile', ''], [0.37, 0.41, 'thin', 'big', 'open', ''], [0.39, 0.39, '', 'arc', 'smile', ''], [0.36, 0.41, 'arch', 'big', 'smile', '']],
};
const roleOf = (hat, pose, child) => (child ? 'child' : hat === 'woman' || hat === 'veil' ? 'woman' : hat === 'monk' ? 'monk' : hat === 'futou' ? 'official'
  : hat === 'straw' || ['carry', 'haul', 'pole', 'porter'].includes(pose) ? 'labour' : 'town');
function face(g, ink, y, role, v, skin, open) {
  const [rx, ry, brows, eyes, mouth, beard, grey] = FACES[role][v], hair = grey ? '#b9b0a0' : '#3b302b';
  const ell = (c, x, y_, a, b, how) => { g.fillStyle = ink(c, how); D.ell(g, x, y_, a, b); };
  const poly = (c, pts) => { g.fillStyle = ink(c); D.poly(g, pts); };
  const line = (pts, w = 0.055, c = C.ink) => { g.strokeStyle = ink(c, 'print'); g.lineWidth = w; stroke(g, pts); };
  ell(skin, 0, y, rx, ry); ell(skin, 0.02 - rx, y - 0.04, 0.08, 0.11); ell(shade(skin, -0.2), 0.02 - rx, y - 0.04, 0.035, 0.05, 'print');
  g.lineCap = 'round';
  for (const [x, k] of [[-0.04, -1], [0.22, 1]]) {
    const by = y + 0.14;
    if (brows === 'thin') line([[x - 0.08, by], [x + 0.07, by + 0.01]], 0.05, hair);
    if (brows === 'thick') line([[x - 0.07, by - 0.01 * k], [x + 0.07, by + 0.01 * k]], 0.085, hair);
    if (brows === 'arch') line([[x - 0.08, by - 0.02], [x, by + 0.03], [x + 0.07, by - 0.01]], 0.05, hair);
    if (eyes === 'arc') line([[x - 0.06, y + 0.02], [x, y + 0.05], [x + 0.06, y + 0.02]]);
    if (eyes === 'dot') ell(C.ink, x, y + 0.03, 0.042, 0.052, 'print');
    if (eyes === 'big') { ell(C.ink, x, y + 0.02, 0.062, 0.072, 'print'); ell(C.cream, x + 0.02, y + 0.045, 0.024, 0.024, 'print'); }
    if (eyes === 'half') { line([[x - 0.07, y + 0.04], [x + 0.06, y + 0.04]]); ell(C.ink, x + 0.005, y + 0.015, 0.032, 0.032, 'print'); }
  }
  line([[0.1, y - 0.01], [0.13, y - 0.08], [0.09, y - 0.09]], 0.04, shade(skin, -0.3));
  if (grey) { line([[-0.2, y - 0.07], [-0.13, y - 0.15]], 0.04, shade(skin, -0.25)); line([[-0.06, y + 0.25], [0.2, y + 0.25]], 0.04, shade(skin, -0.2)); poly(hair, [[-rx - 0.03, y + 0.22], [0.08 - rx, y + 0.2], [0.04 - rx, y - 0.0], [-rx - 0.01, y + 0.04]]); }
  if (role !== 'official') ell(rgba(C.red, role === 'woman' || role === 'child' ? 0.34 : 0.2), -0.15, y - 0.11, role === 'child' ? 0.11 : 0.09, 0.07, 'print');
  if (role === 'woman' || role === 'child') ell(rgba(C.red, 0.25), 0.27, y - 0.11, 0.06, 0.06, 'print');
  if (beard === 'stubble') ell(rgba(C.ink, 0.22), 0.07, y - 0.23, 0.22, 0.13, 'print');
  if (beard === 'short') poly(hair, [[-0.27, y - 0.14], [-0.1, y - 0.27], [0.1, y - 0.25], [0.31, y - 0.13], [0.26, y - 0.36], [0.1, y - 0.5], [-0.13, y - 0.42]]);
  if (beard === 'long') poly(hair, [[-0.18, y - 0.24], [0.1, y - 0.26], [0.29, y - 0.2], [0.22, y - 0.45], [0.13, y - 0.76], [0.02, y - 0.5], [-0.1, y - 0.4]]);
  if (beard === 'tuft') poly(hair, [[0.01, y - 0.3], [0.2, y - 0.3], [0.13, y - 0.57]]);
  if (beard === 'long' || beard === 'tuft' || beard === 'mous' || beard === 'short') {   // tips lift (a drooping one reads as a frown); only the old droop
    const t = grey ? -0.2 : -0.12;
    line([[0.09, y - 0.135], [0.03, y - 0.155], [-0.05, y + t]], 0.05, hair); line([[0.12, y - 0.135], [0.18, y - 0.155], [0.25, y + t]], 0.05, hair); }
  const m = open ? 'open' : mouth, my = beard && beard !== 'stubble' ? y - 0.225 : y - 0.2;
  if (m === 'open') ell('#5e3529', 0.1, my - 0.005, 0.072, 0.055, 'print');
  else if (m === 'red') ell('#a23a2a', 0.1, my, 0.065, 0.042, 'print');
  else line(m === 'smile' ? [[0.02, my + 0.01], [0.1, my - 0.035], [0.19, my + 0.015]] : [[0.04, my], [0.17, my]], 0.05, beard && beard !== 'stubble' ? '#7a3327' : C.ink);
  if (role === 'woman') { if (v) poly(C.ink, v === 1 ? [[-0.33, y + 0.16], [-0.24, y + 0.38], [0.02, y + 0.45], [0.26, y + 0.36], [0.33, y + 0.18], [0.1, y + 0.3], [-0.12, y + 0.26]] : [[-0.34, y + 0.14], [-0.22, y + 0.4], [0.04, y + 0.45], [0.3, y + 0.3], [0.04, y + 0.32], [-0.2, y + 0.24]]);
    ell([C.red, '#c9962f', C.cream, C.blue][v], -0.23, y + 0.37, 0.075, 0.075); }
}
function man(g, ink, { pose = 'fold', top = C.blue, low = C.cream, long = false, hat = 'cloth', back = false, half = false, belt = C.ink, noArm = false, child = false, arms = true } = {}) {
  if (child) g.scale(0.64, 0.64);                                                   // a small body, a big head (below)
  const p = POSE[pose], st = p.stride || 0.22, topD = shade(top, -0.15), role = roleOf(hat, pose, child);
  const skin = role === 'labour' ? mix(C.skin, C.ochre, 0.36) : role === 'woman' ? mix(C.skin, C.cream, 0.4) : C.skin;
  const move = (arms === true && !half && ARMS[pose]) || (arms === 'lead' ? { f: ARMS.walk.f } : {});
  const arm = ([ex, ey, hx, hy], sx, c) => { g.fillStyle = ink(c); P2.fillLimb(g, sx, 0.86, ex, ey, hx, hy, 0.44, 0.32); g.fillStyle = ink(skin); D.ell(g, hx, hy, 0.14, 0.13); };
  const waist = pose === 'squat' ? 0.78 : pose === 'sit' || pose === 'eat' ? 1.05 : 1.6;
  if (waist < 1.6) {                                                                  // seated: knees come toward the viewer
    const knee = waist === 1.05 ? 0.92 : 1.0, kx = waist === 1.05 ? 0.36 : 0.62;
    if (waist === 1.05) { g.fillStyle = ink(shade(C.wood, -0.2)); D.rect(g, -0.66, 0, 0.16, 0.8); D.rect(g, 0.5, 0, 0.16, 0.8); D.rect(g, -0.78, 0.72, 1.56, 0.22, 0.05); }
    for (const k of [-1, 1]) { g.fillStyle = ink(shade(C.skin, -0.1)); P2.fillLimb(g, k * kx, knee - 0.1, k * (kx + 0.05), 0.5, k * (waist === 1.05 ? 0.38 : 0.3), 0.1, 0.34, 0.24);
      g.fillStyle = ink(shade(C.straw, -0.2)); D.rect(g, k * (waist === 1.05 ? 0.38 : 0.3) - 0.22, 0, 0.44, 0.17, 0.07);
      g.fillStyle = ink(shade(low, k * 0.06)); P2.fillLimb(g, k * 0.18, waist - 0.05, k * kx * 0.8, knee + 0.1, k * kx, knee - 0.1, 0.5, 0.44); }
    g.fillStyle = ink(low); D.poly(g, [[-0.46, waist + 0.14], [0.46, waist + 0.14], [0.3, waist - 0.34], [-0.3, waist - 0.34]]);
    if (long) { D.poly(g, [[-0.48, waist + 0.14], [0.48, waist + 0.14], [kx + 0.28, 0.24], [-kx - 0.28, 0.24]]); g.fillStyle = ink(shade(low, -0.2), 'print'); D.rect(g, -0.04, 0.3, 0.08, waist - 0.4); }
  } else if (half) { g.fillStyle = ink(low); D.poly(g, [[-0.62, 0], [0.7, 0], [0.5, 0.75], [-0.5, 0.75]]); g.translate(0, -1.1); }
  else if (long) {
    const hx = Math.max(0, st - 0.22);                                             // the hem opens with the stride
    g.fillStyle = ink(C.ink); D.rect(g, -st - 0.2, 0, 0.44, 0.36, 0.08); D.rect(g, st - 0.16, 0, 0.46, 0.36, 0.08);
    g.fillStyle = ink(low); D.poly(g, [[-0.5, 1.8], [0.46, 1.8], [0.74 + hx, 0.32], [0.3, 0.2], [-0.3, 0.22], [-0.72 - hx, 0.34]]);
    g.fillStyle = ink(shade(low, -0.2), 'print'); D.poly(g, [[-0.2, 1.7], [-0.13, 1.7], [-0.2, 0.3], [-0.3, 0.3]]); D.poly(g, [[0.2, 1.7], [0.27, 1.7], [0.42, 0.34], [0.33, 0.32]]);
  } else {
    g.fillStyle = ink(shade(C.skin, -0.1)); P2.fillLimb(g, -0.18, 1.1, -st, 0.7, -st - 0.06, 0.1, 0.36, 0.24); P2.fillLimb(g, 0.18, 1.1, st + 0.1, 0.8, st, 0.1, 0.36, 0.24);
    g.fillStyle = ink(shade(C.straw, -0.2)); D.rect(g, -st - 0.26, 0, 0.46, 0.17, 0.07); D.rect(g, st - 0.16, 0, 0.46, 0.17, 0.07);
    g.fillStyle = ink(low); D.poly(g, [[-0.46, 1.7], [0.46, 1.7], [st + 0.28, 0.6], [st - 0.14, 0.54], [0, 1.0], [0.1 - st, 0.52], [-st - 0.3, 0.6]]);
  }
  g.save(); g.translate(0, waist); g.rotate(-(p.lean || 0));
  if (move.f) ink.part('farArm', 0.32, 0.86, { ...move.f, back: true }, () => arm(p.f, 0.32, topD)); else arm(p.f, 0.32, topD);
  g.fillStyle = ink(top); D.poly(g, long || half || waist < 1.6 ? [[-0.5, -0.1], [0.46, -0.1], [0.5, 0.7], [0.3, 1.06], [-0.32, 1.06], [-0.56, 0.7]] : [[-0.6, -0.45], [0.58, -0.45], [0.48, 0.1], [0.5, 0.72], [0.3, 1.06], [-0.32, 1.06], [-0.54, 0.7], [-0.48, 0.1]]);
  g.fillStyle = ink(belt, 'print'); D.rect(g, -0.52, -0.02, 1.02, 0.14);
  if (!back) { g.fillStyle = ink(C.cream, 'print'); D.poly(g, [[-0.2, 1.06], [0.26, 1.06], [0.1, 0.62]]); }
  const y = pose === 'rest' ? 1.2 : 1.36;                             // the head (sunk between the shoulders when resting on a rail)
  if (child) { g.translate(0, 0.98); g.scale(1.25, 1.25); g.translate(0, -0.98); }
  const poly = (c, pts) => { g.fillStyle = ink(c); D.poly(g, pts); }, dot = (c, x, y_, rx, ry = rx) => { g.fillStyle = ink(c); D.ell(g, x, y_, rx, ry); };
  const HOOD = mix(C.cream, C.tile, 0.35), VEIL = mix(C.cream, C.tile, 0.35);
  const nod = mo(half ? 4 : HEAD[pose] || 3, 0.2, 'now'), head = (name, fn, o) => ink.part(name, 0, 0.98, { ...nod, ...o }, fn);
  if (['veil', 'hood', 'woman', 'cloth', 'bun'].includes(hat)) head('hair', () => {
    if (hat === 'veil') poly(VEIL, [[-0.55, y + 0.36], [0.55, y + 0.36], [0.82, y - 0.72], [0.3, y - 0.62], [0.3, y + 0.1], [-0.3, y + 0.1], [-0.3, y - 0.62], [-0.82, y - 0.72]]);
    if (hat === 'hood') poly(HOOD, [[-0.46, y + 0.3], [-0.2, y + 0.55], [0.2, y + 0.55], [0.46, y + 0.3], [0.52, y - 0.4], [0.66, y - 0.62], [-0.66, y - 0.62], [-0.52, y - 0.4]]);
    if (hat === 'woman') { dot(C.ink, -0.04, y + 0.12, 0.45, 0.44); dot(C.ink, -0.08, y + 0.66, 0.27, 0.3); dot(C.ink, 0.14, y + 0.54, 0.2, 0.18); dot(C.cream, 0.08, y + 0.48, 0.07); }
    if (hat === 'cloth') { g.fillStyle = ink(C.ink); g.beginPath(); g.roundRect(-0.36, y + 0.18, 0.42, 0.5, 0.16); g.fill(); }
    if (hat === 'bun') { g.fillStyle = ink(C.ink); D.ell(g, -0.06, y + 0.5, 0.18, 0.18); }
  });
  if (!back) head('face', (v) => face(g, ink, y, role, v, skin, pose === 'shout' || pose === 'wave' || pose === 'point'), { variants: 4 });
  else head('face', () => {
    g.fillStyle = ink(skin); D.ell(g, 0, y, 0.35, 0.41);
    if (!['monk', 'woman', 'hood'].includes(hat)) {                 // hair above the nape, both ears, the tie of the cap and its two tails
      g.fillStyle = ink(skin); D.rect(g, -0.17, y - 0.5, 0.34, 0.3); D.ell(g, -0.39, y - 0.03, 0.11, 0.14); D.ell(g, 0.39, y - 0.03, 0.11, 0.14);
      g.fillStyle = ink('#5a4a40'); g.beginPath(); g.roundRect(-0.32, y - 0.2, 0.64, 0.5, 0.18); g.fill();
      g.fillStyle = ink(C.ink); D.poly(g, [[-0.05, y + 0.12], [-0.2, y - 0.62], [-0.06, y - 0.62], [0.02, y + 0.12]]); D.poly(g, [[-0.02, y + 0.12], [0.08, y - 0.62], [0.22, y - 0.6], [0.06, y + 0.12]]);
    }
    if (hat === 'monk') { dot(shade(skin, -0.08), 0, y - 0.02, 0.27, 0.3); dot(skin, -0.39, y - 0.03, 0.11, 0.14); dot(skin, 0.39, y - 0.03, 0.11, 0.14); }
    if (hat === 'woman') { dot(C.ink, 0, y, 0.38, 0.42); dot(C.ink, 0, y + 0.62, 0.27, 0.3); dot(C.cream, 0, y + 0.4, 0.2, 0.06); }
    if (hat === 'hood') { poly(HOOD, [[-0.42, y + 0.25], [-0.18, y + 0.52], [0.18, y + 0.52], [0.42, y + 0.25], [0.44, y - 0.4], [0.6, y - 0.66], [-0.6, y - 0.66], [-0.44, y - 0.4]]); poly(shade(HOOD, -0.18), [[-0.04, y + 0.5], [0.04, y + 0.5], [0.04, y - 0.62], [-0.04, y - 0.62]]); }
  });
  const cap = (c) => { g.fillStyle = ink(c); g.beginPath(); g.moveTo(-0.39, y + 0.04); g.quadraticCurveTo(-0.4, y + 0.45, -0.02, y + 0.47); g.quadraticCurveTo(0.35, y + 0.45, 0.37, y + 0.17); g.closePath(); g.fill(); };
  if (hat !== 'monk' && hat !== 'woman' && !(back && hat === 'hood')) head('hat', () => {
    if (hat === 'straw') { g.fillStyle = ink(C.straw); D.poly(g, [[-0.78, y + 0.12], [0.8, y + 0.12], [0.1, y + 0.66], [-0.08, y + 0.66]]); g.fillStyle = ink(shade(C.straw, -0.3), 'print'); D.rect(g, -0.62, y + 0.2, 1.26, 0.06); D.rect(g, -0.4, y + 0.38, 0.84, 0.05); }
    else if (hat === 'futou') {                                        // the scholar's tall black cap: a raised back, two ties
      const k = shade(C.ink, 0.06); poly(k, [[-0.4, y + 0.17], [0.4, y + 0.17], [0.36, y + 0.5], [0.28, y + 0.95], [-0.28, y + 0.95], [-0.36, y + 0.5]]);
      poly(shade(C.ink, 0.3), back ? [[-0.34, y + 0.46], [0.34, y + 0.46], [0.34, y + 0.53], [-0.34, y + 0.53]] : [[-0.36, y + 0.45], [0.36, y + 0.45], [0.36, y + 0.55], [-0.36, y + 0.55]]);
      for (const s of [-1, 1]) P2.fillLimb((g.fillStyle = ink(k), g), s * 0.36, y + 0.34, s * 0.55, y + 0.2, s * 0.62, y - (back ? 0.25 : 0.05), 0.14, 0.1);
    } else if (hat === 'broad' || hat === 'veil') {                    // a wide flat brim under a low crown with a ribbon
      const w = hat === 'broad' ? 0.95 : 0.92, c = hat === 'broad' ? shade(C.straw, 0.12) : mix(C.wood, C.ink, 0.45);      // the veiled rider's hat is dark
      dot(shade(c, -0.28), 0, y + 0.3, w, 0.15); dot(c, 0, y + 0.35, w - 0.06, 0.11);
      poly(c, [[-0.34, y + 0.34], [0.34, y + 0.34], [0.26, y + 0.66], [-0.26, y + 0.66]]); poly(shade(C.ink, 0.15), [[-0.34, y + 0.37], [0.34, y + 0.37], [0.32, y + 0.48], [-0.32, y + 0.48]]);
    }
    else if (hat === 'hood') { if (!back) poly(HOOD, [[-0.42, y + 0.02], [-0.3, y + 0.44], [0, y + 0.55], [0.32, y + 0.44], [0.42, y + 0.1], [0.26, y + 0.24], [0, y + 0.3], [-0.24, y + 0.2]]); }
    else if (hat !== 'monk' && hat !== 'woman') cap(hat === 'wrap' ? C.cream : shade(C.ink, 0.12));
  });
  if (pose === 'pole') ink.part('held', 0, 0, OVER, () => {              // the pole over the head, the near arm over the pole
    g.fillStyle = ink(shade(C.straw, -0.18)); P2.fillLimb(g, 2.0, -2.1, 0.57, 0.05, -0.9, 2.25, 0.13, 0.13);
    if (!noArm) arm(p.n, -0.34, shade(top, 0.05)); g.fillStyle = ink(skin); D.ell(g, 0.78, -0.24, 0.14, 0.13);
  });
  else {
    const near = () => {                                                // noArm: the film pins a waving arm there instead
      if (!noArm) arm(p.n, -0.34, shade(top, 0.05));
      if (pose === 'eat') { g.fillStyle = ink(C.cream); D.poly(g, [[-0.36, 0.72], [0.18, 0.72], [0.05, 0.46], [-0.23, 0.46]]); g.fillStyle = ink(C.blue, 'print'); D.rect(g, -0.34, 0.62, 0.5, 0.06); }
    };
    // a still arm that crosses the chin stays a card of its own, or the head would lie over it
    const m = move.n || (['haul', 'rest', 'porter'].includes(pose) || arms === 'lead' ? OVER : null);
    if (m && !noArm) ink.part('nearArm', -0.34, 0.86, m, near); else near();
    if (pose === 'eat') { const sticks = () => { g.fillStyle = ink(shade(C.wood, -0.3)); P2.fillLimb(g, 0.32, 0.84, 0.19, 0.99, 0.06, 1.14, 0.08, 0.08); };
      ink.part('sticks', 0.32, 0.84, half || arms !== true ? OVER : mo(38, 0.25, 'dip'), sticks); }
  }
  g.restore();
}
const load = (g, ink, x, y, kind) => {                                // what hangs from a shoulder pole, its cords to (x, 2.6): an empty woven basket, or a water bucket (kind 'bucket')
  const bucket = kind === 'bucket', rim = y + (bucket ? 1.0 : 1.22), a = bucket ? 0.5 : 0.85, b = bucket ? 0.44 : 0.58;
  g.fillStyle = ink(shade(C.wood, -0.25)); P2.fillLimb(g, x, rim, x, (rim + 2.65) / 2, x, 2.65, 0.14, 0.14);
  g.fillStyle = ink(mix(C.straw, C.wood, bucket ? 0.6 : 0.45)); D.poly(g, [[x - a, rim], [x + a, rim], [x + b, y + 0.02], [x - b, y + 0.02]]);
  g.fillStyle = ink(shade(C.wood, -0.35)); D.ell(g, x, rim, a, bucket ? 0.13 : 0.24);
  g.fillStyle = ink(shade(C.wood, -0.2), 'print'); for (const k of bucket ? [0.2, 0.75] : [0.2, 0.45, 0.7, 0.95]) D.rect(g, x - a * 0.92, y + k, a * 1.84, bucket ? 0.1 : 0.06);
  if (!bucket) for (const d of [-0.46, -0.23, 0, 0.23, 0.46]) D.rect(g, x + d, y + 0.08, 0.06, 1.04);
};
const piece = (draw, w, h, name, flip, rock) => P2.drawnPiece((g, ink) => { g.save(); if (flip) g.scale(-1, 1); draw(g, ink); g.restore(); }, { w, h, res: 64, name, rock });
/** A raised arm on its own, pinned at the shoulder (0, 0.2): the film swings it. */
export const armUp = (c = C.blue, flip = false) => piece((g, ink) => {
  g.fillStyle = ink(shade(c, 0.05)); P2.fillLimb(g, 0, 0.2, -0.75, 0.45, -0.95, 1.3, 0.46, 0.32); g.fillStyle = ink(C.skin); D.ell(g, -0.96, 1.42, 0.17, 0.19);
}, 2.8, 1.8, 'arm', flip);
const people = new Map();   // cutting one is a trace over its pixels, and a crowd has a dozen kinds: cut each once
export const person = (o = {}) => {
  const k = JSON.stringify(o); if (!people.has(k)) people.set(k, cutPerson(o));
  const [pts, paint] = people.get(k), copy = pts.map((p) => [...p]);
  copy.rig = pts.rig; return [copy, paint];
};
const cutPerson = (o) => piece((g, ink) => {
  if (o.pose !== 'carry') return man(g, ink, o);
  for (const [s, y] of [[-1, 0.2], [1, 0.3]]) ink.part(`load${s}`, s * 1.9, 2.55, { ...mo(3.5, 0.8, 'swing', s * 0.25), back: true }, () => load(g, ink, s * 1.9, y, o.kind));
  g.save(); man(g, ink, { ...o, child: false }); g.restore();           // no child carries a pole
  ink.part('pole', 0, 0, OVER, () => { g.fillStyle = ink(shade(C.wood, -0.15)); P2.fillLimb(g, -2.15, 2.48, 0, 2.8, 2.15, 2.5, 0.17, 0.17); });
}, o.pose === 'carry' ? 6.2 : 4.8, 4.6, 'person', o.flip, rockOf(o.pose || 'fold'));

// ---- animals, chair, cart -------------------------------------------------------------------------------------------
export const donkey = ({ c = '#8c7f74', rider = null, sack = true, flip = false, down = false, belly = null, wicker = false } = {}) => piece((g, ink) => {
  const d = shade(c, -0.22);
  g.fillStyle = ink(d); P2.fillLimb(g, -0.6, 1.4, -0.95, 0.8, -0.72, 0.09, 0.36, 0.2); P2.fillLimb(g, 0.75, 1.4, 1.05, 0.8, 1.02, 0.09, 0.32, 0.2);
  ink.part('tail', -1.05, 1.8, { ...mo(12, 0.3, 'now'), back: true }, () => { g.fillStyle = ink(shade(c, -0.3)); P2.fillLimb(g, -1.05, 1.8, -1.5, 1.6, -1.42, 0.95, 0.12, 0.2); });
  g.fillStyle = ink(c); D.ell(g, 0, 1.6, 1.15, 0.56); P2.fillLimb(g, -0.85, 1.5, -0.95, 0.8, -1.15, 0.1, 0.42, 0.22); P2.fillLimb(g, 0.65, 1.5, 0.75, 0.8, 0.6, 0.09, 0.36, 0.2); 
  if (belly) { g.fillStyle = ink(belly); D.ell(g, -0.05, 1.3, 0.9, 0.24); }
  ink.part('head', 0.8, 1.7, mo(down ? 6 : -5, 0.12, 'dip'), () => {
  if (down) {   // head lowered to the ground, ears pricked forward, a pale collar
    g.fillStyle = ink(c); P2.fillLimb(g, 0.8, 1.7, 1.35, 1.6, 1.72, 1.0, 0.66, 0.4); D.ell(g, 1.95, 0.72, 0.52, 0.25, -0.9);
    g.fillStyle = ink(d); P2.fillLimb(g, 1.78, 1.1, 2.15, 1.25, 2.42, 1.22, 0.2, 0.08); P2.fillLimb(g, 1.66, 1.2, 1.95, 1.48, 2.2, 1.55, 0.2, 0.08);
    g.fillStyle = ink(belly || C.cream); D.ell(g, 2.17, 0.42, 0.19, 0.17);
    g.fillStyle = ink(C.cream); P2.fillLimb(g, 1.0, 2.02, 1.25, 1.6, 1.12, 1.2, 0.18, 0.18);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, 1.88, 0.92, 0.05, 0.05);
  } else {
  g.fillStyle = ink(c); P2.fillLimb(g, 0.8, 1.7, 1.2, 2.2, 1.42, 2.5, 0.66, 0.42);
  g.fillStyle = ink(d); P2.fillLimb(g, 1.3, 2.6, 1.15, 2.95, 1.2, 3.25, 0.2, 0.1); P2.fillLimb(g, 1.5, 2.65, 1.5, 3.0, 1.62, 3.28, 0.2, 0.1);
  g.fillStyle = ink(shade(c, 0.08)); D.ell(g, 1.68, 2.42, 0.5, 0.25, -0.55);
  g.fillStyle = ink(C.cream); D.ell(g, 1.98, 2.2, 0.17, 0.16);
  g.fillStyle = ink(C.ink, 'print'); D.ell(g, 1.6, 2.55, 0.05, 0.05);
  g.fillStyle = ink(shade(C.wood, -0.3), 'print'); D.poly(g, [[1.3, 2.2], [1.42, 2.75], [1.52, 2.75], [1.42, 2.14]]);
  }
  });
  if (wicker || sack) ink.part('load', 0, 0, OVER, () => {                     // over the root of the neck
  if (wicker) {   // two big dark woven panniers over the back, hanging to the belly
    const w = shade(C.wood, -0.3);
    for (const [x, y, k] of [[0.02, 2.55, -0.14], [-0.5, 1.95, 0]]) {
      g.fillStyle = ink(shade(w, k)); D.poly(g, [[x - 0.72, y - 0.68], [x + 0.62, y - 0.62], [x + 0.82, y + 0.34], [x + 0.45, y + 0.66], [x - 0.6, y + 0.6], [x - 0.88, y + 0.24]]);
      g.strokeStyle = ink(shade(C.wood, 0.02), 'print'); g.lineWidth = 0.055;
      for (let v = -0.46; v < 0.5; v += 0.23) stroke(g, [[x - 0.72, y + v], [x + 0.7, y + v + 0.05]]);
      g.strokeStyle = ink(C.ink, 'print'); for (let u = -0.52; u < 0.56; u += 0.27) stroke(g, [[x + u - 0.08, y - 0.6], [x + u + 0.08, y + 0.56]]);
    }
  } else if (sack) { g.fillStyle = ink(C.straw); D.ell(g, -0.1, 2.0, 1.05, 0.66, 0.06); g.fillStyle = ink(shade(C.straw, 0.16)); D.ell(g, -0.2, 2.2, 0.82, 0.36, 0.06); g.fillStyle = ink(shade(C.straw, -0.35), 'print'); for (const x of [-0.6, -0.1, 0.4]) D.rect(g, x, 1.45, 0.08, 1.1); }
  });
  if (rider) { g.fillStyle = ink(mix(C.wood, C.ochre, 0.3)); D.poly(g, [[-0.7, 1.35], [0.45, 1.35], [0.35, 2.2], [-0.6, 2.2]]); g.save(); g.translate(-0.1, 1.55); man(g, ink, { ...rider, half: true }); g.restore(); }
}, down ? 5.4 : 4.6, 5, 'donkey', flip, mo(0.4, 0.25));
export const sedan = (o = {}) => piece((g, ink) => {
  g.save(); g.translate(-2.35, 0); man(g, ink, { pose: 'walk', top: C.ochre, arms: false }); g.restore();
  g.save(); g.translate(2.2, 0); man(g, ink, { pose: 'walk', top: C.green, low: C.cream, arms: false }); g.restore();
  const pole = () => { g.fillStyle = ink(C.straw); P2.fillLimb(g, -3.1, 1.9, 0, 1.96, 3.1, 1.9, 0.18, 0.18); };
  pole();                                                             // in the body too: it is what joins the two bearers
  ink.part('chair', 0, 1.9, mo(1.6, 0.8, 'swing', 0.25), () => {
  const cab = shade(C.wood, -0.3), roof = shade(C.wood, -0.46), gold = mix(roof, C.ochre, 0.35);
  g.fillStyle = ink(cab); D.rect(g, -0.72, 0.4, 1.44, 3.2, 0.04);
  g.fillStyle = ink(mix(C.straw, C.wood, 0.26)); D.rect(g, -0.55, 1.3, 1.1, 2.05, 0.04);
  g.fillStyle = ink(cab, 'print'); for (let x = -0.5; x < 0.55; x += 0.17) D.rect(g, x, 1.3, 0.05, 2.05); for (let y = 1.5; y < 3.3; y += 0.25) D.rect(g, -0.55, y, 1.1, 0.05);
  g.fillStyle = ink(roof); D.rect(g, -0.6, 0.55, 1.2, 0.55, 0.04);
  g.beginPath(); g.moveTo(-1.12, 3.75); g.quadraticCurveTo(-0.85, 3.6, -0.8, 3.5); g.lineTo(0.8, 3.5); g.quadraticCurveTo(0.85, 3.6, 1.12, 3.75); g.quadraticCurveTo(0.72, 3.8, 0.6, 4.05); g.quadraticCurveTo(0, 4.5, -0.6, 4.05); g.quadraticCurveTo(-0.72, 3.8, -1.12, 3.75); g.closePath(); g.fill();
  g.fillStyle = ink(gold, 'print'); D.rect(g, -0.8, 3.52, 1.6, 0.1);
  });
  ink.part('pole', 0, 0, OVER, pole);
}, 7.2, 4.8, 'sedan', o.flip, mo(0.6, 0.8));
export const cart = (o = {}) => piece((g, ink) => {
  g.save(); g.translate(2.5, 0); man(g, ink, { pose: 'haul', top: C.cream, low: C.blue, hat: 'cloth', arms: false }); g.restore();
  g.fillStyle = ink(shade(C.wood, -0.1)); P2.fillLimb(g, -2.2, 1.3, 0.5, 1.4, 3.3, 2.1, 0.2, 0.17);
  g.fillStyle = ink(shade(C.straw, -0.22)); D.ell(g, -0.9, 2.1, 1.65, 1.1); g.fillStyle = ink(C.straw); D.ell(g, -1.0, 2.35, 1.35, 0.8); g.fillStyle = ink(shade(C.straw, 0.2)); D.ell(g, -1.1, 2.65, 0.95, 0.42);
  g.strokeStyle = ink(shade(C.wood, -0.3), 'print'); g.lineWidth = 0.09; for (const x of [-2.0, -1.3, -0.6, 0.1]) stroke(g, [[x, 1.4], [x + 0.35, 2.2], [x + 0.2, 3.0]]);
  g.fillStyle = ink(C.wood); D.ell(g, -0.8, 1.05, 1.05, 1.05); g.fillStyle = ink(C.plaster); D.ell(g, -0.8, 1.05, 0.8, 0.8);
  g.strokeStyle = ink(shade(C.wood, -0.15), 'print'); g.lineWidth = 0.13; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6 + 0.2; stroke(g, [[-0.8 - Math.cos(a) * 0.82, 1.05 - Math.sin(a) * 0.82], [-0.8 + Math.cos(a) * 0.82, 1.05 + Math.sin(a) * 0.82]]); }
  g.fillStyle = ink(C.ochre); D.ell(g, -0.8, 1.05, 0.24, 0.24);
}, 8, 4.4, 'cart', o.flip, mo(0.4, 0.4));

/** An ox cart under a mat hood, the carter walking beside. */
export const oxcart = (o = {}) => piece((g, ink) => {
  const ox = '#6f5a4a', d = shade(ox, -0.22);
  g.fillStyle = ink(d); P2.fillLimb(g, 1.3, 1.4, 1.0, 0.7, 1.2, 0.12, 0.36, 0.24); P2.fillLimb(g, 2.6, 1.4, 2.9, 0.7, 2.85, 0.12, 0.36, 0.24);
  g.fillStyle = ink(ox); D.ell(g, 2.0, 1.6, 1.2, 0.68); P2.fillLimb(g, 1.2, 1.5, 1.4, 0.7, 1.7, 0.12, 0.44, 0.24); P2.fillLimb(g, 2.9, 1.5, 2.5, 0.7, 2.4, 0.12, 0.4, 0.24); 
  g.fillStyle = ink(shade(C.wood, -0.3)); P2.fillLimb(g, 2.8, 1.5, 3.6, 1.45, 4.35, 1.5, 0.09, 0.09);   // the lead, behind the head
  ink.part('head', 2.75, 1.75, mo(-5, 0.12, 'dip'), () => {
  g.fillStyle = ink(ox); D.ell(g, 3.3, 1.75, 0.55, 0.45, -0.5);
  g.fillStyle = ink(C.cream); P2.fillLimb(g, 3.2, 2.1, 2.9, 2.6, 3.35, 2.8, 0.22, 0.08); P2.fillLimb(g, 3.55, 2.05, 4.0, 2.4, 3.8, 2.75, 0.22, 0.08); D.ell(g, 3.68, 1.5, 0.2, 0.18);
  g.fillStyle = ink(C.ink, 'print'); D.ell(g, 3.42, 1.86, 0.06, 0.06);
  });
  g.fillStyle = ink(shade(C.wood, -0.1)); P2.fillLimb(g, -0.6, 1.5, 0.8, 1.55, 2.6, 1.9, 0.18, 0.16); D.rect(g, -3.3, 1.25, 3.3, 0.55);
  g.fillStyle = ink(MAT); g.beginPath(); g.moveTo(-3.4, 1.8); g.bezierCurveTo(-3.3, 4.3, 0.1, 4.3, 0.2, 1.8); g.closePath(); g.fill();
  g.fillStyle = ink(shade(C.straw, -0.35), 'print'); for (const x of [-2.7, -1.6, -0.5]) D.rect(g, x, 1.8, 0.12, 1.65);
  g.fillStyle = ink(C.wood); D.ell(g, -1.7, 1.1, 1.1, 1.1); g.fillStyle = ink(C.plaster); D.ell(g, -1.7, 1.1, 0.84, 0.84);
  g.strokeStyle = ink(shade(C.wood, -0.15), 'print'); g.lineWidth = 0.13; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6 + 0.2; stroke(g, [[-1.7 - Math.cos(a) * 0.86, 1.1 - Math.sin(a) * 0.86], [-1.7 + Math.cos(a) * 0.86, 1.1 + Math.sin(a) * 0.86]]); }
  g.fillStyle = ink(C.ochre); D.ell(g, -1.7, 1.1, 0.24, 0.24);
  g.save(); g.translate(4.7, 0); man(g, ink, { pose: 'walk', top: C.blue, low: C.cream, hat: 'straw', arms: 'lead' }); g.restore();
}, 13, 4.6, 'ox cart', o.flip, mo(0.4, 0.5));
/** A low dining table with bowls and a wine pot. */
export const dining = (kind = 0, goods = false) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(shade(C.wood, -0.18)); for (const x of [-1.15, 0.93]) D.rect(g, x, 0, 0.22, 1.0);
  if (goods) { g.fillStyle = ink(C.cream); for (const x of [-0.8, 0.0, kind ? 0.55 : 0.8]) D.poly(g, [[x - 0.28, 1.5], [x + 0.28, 1.5], [x + 0.14, 1.2], [x - 0.14, 1.2]]);
  g.fillStyle = ink(kind ? C.blue : C.tile); D.ell(g, kind ? -0.4 : 0.4, 1.5, 0.24, 0.34); D.rect(g, (kind ? -0.4 : 0.4) - 0.09, 1.7, 0.18, 0.3); }
  g.fillStyle = ink(C.ochre); D.rect(g, -1.45, 0.95, 2.9, 0.27, 0.05);
}, { w: 3.2, h: 2.2, res: 60, name: 'dining table' });

// ---- vane pole, table ------------------------------------------------------------------------------------------------
/** 华表: the tall pole at each corner of the bridge, crossed boards near its top and a crane standing on it. */
export const vane = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(shade(C.wood, -0.12)); D.poly(g, [[-0.36, 0], [0.36, 0], [0.3, 0.9], [0.17, 1.0], [0.13, 11], [-0.13, 11], [-0.17, 1.0], [-0.3, 0.9]]);
  g.fillStyle = ink(C.ochre); P2.fillLimb(g, -1.5, 8.5, 0, 9.0, 1.5, 9.5, 0.3, 0.3); P2.fillLimb(g, -1.5, 9.5, 0, 9.0, 1.5, 8.5, 0.3, 0.3);
  g.fillStyle = ink(shade(C.wood, -0.1)); D.ell(g, 0, 9.0, 0.26, 0.26); D.rect(g, -0.36, 10.85, 0.72, 0.2, 0.05);
  ink.part('crane', 0, 11.0, mo(5, 0.15, 'now'), () => {
  g.fillStyle = ink(C.ink); P2.fillLimb(g, -0.5, 11.75, -0.95, 11.65, -1.15, 11.4, 0.34, 0.14); P2.fillLimb(g, 0, 11.6, 0, 11.3, 0, 11.0, 0.13, 0.11);
  g.fillStyle = ink(C.cream); D.ell(g, -0.1, 11.85, 0.6, 0.32, 0.25); P2.fillLimb(g, 0.35, 11.95, 0.75, 12.2, 0.6, 12.65, 0.26, 0.17); D.ell(g, 0.68, 12.75, 0.2, 0.15);
  g.fillStyle = ink(C.straw); D.poly(g, [[0.8, 12.82], [1.3, 12.7], [0.8, 12.66]]); g.fillStyle = ink(C.red, 'print'); D.ell(g, 0.66, 12.86, 0.1, 0.06);
  });
}, { w: 3.6, h: 13.2, res: 60, name: 'vane pole' });
/** A low wave: scalloped crests, the pale one in front. */
export const wave = (k = 0) => P2.drawnPiece((g, ink) => {
  const row = (y, h, c, n, o) => { g.fillStyle = ink(c); g.beginPath(); g.moveTo(-2.1 + o, 0); for (let i = 0; i < n; i++) { const x = -2.1 + o + i * 4.2 / n, w = 4.2 / n; g.quadraticCurveTo(x + w * 0.2, y + h * (i % 2 ? 0.8 : 1), x + w * 0.62, y + h * 0.9); g.quadraticCurveTo(x + w * 0.9, y + h * 0.7, x + w, y + h * 0.25); } g.lineTo(2.1 + o, 0); g.closePath(); g.fill(); };
  row(0.3, 0.62, '#7f9da2', 3 + k, 0.1); row(0.16, 0.5, '#a9bfbd', 4, -0.1); row(0.0, 0.42, C.cream, 5 - k, 0);
}, { w: 4.6, h: 1.1, res: 60, name: 'wave' });
/** A bare plank trestle table; goods: true sets wares on it (kind 0 bowls and buns, 1 knives and tools, 2 fruit). */
export const table = (kind = 0, goods = false) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(shade(C.wood, -0.1)); for (const x of [-1.5, 1.24]) D.rect(g, x, 0, 0.26, 1.2); D.rect(g, -1.4, 0.92, 2.8, 0.2);   // apron under the top: a low stretcher would enclose a pale panel
  const c = [[C.cream, C.blue], [C.tile, C.ochre], [C.red, '#7f9a6d']][kind];
  for (let i = 0; goods && i < 6; i++) { g.fillStyle = ink(c[i % 2]); D.ell(g, -1.35 + i * 0.54, 1.5, 0.3, 0.25 + 0.08 * (i % 3)); }
  g.fillStyle = ink(C.ochre); D.rect(g, -1.85, 1.1, 3.7, 0.28, 0.05); g.fillStyle = ink(shade(C.ochre, -0.3), 'print'); D.rect(g, -1.8, 1.14, 3.6, 0.07);
}, { w: 4, h: 2.2, res: 60, name: 'table' });

// ---- shared by the segments: saddled horse, carriers -----------------------------------------------------------------
/** A saddled horse; rider: man() options for someone on it. */
export const horse = ({ c = '#7d5c47', rider = null, flip = false } = {}) => piece((g, ink) => {
  const d = shade(c, -0.26), mane = shade(c, -0.45);
  g.translate(0, 0.14);                                                     // the round hoof ends stay inside the box
  g.fillStyle = ink(d); P2.fillLimb(g, -0.9, 2.0, -1.35, 1.1, -1.05, 0, 0.46, 0.24); P2.fillLimb(g, 0.95, 2.0, 1.5, 1.2, 1.45, 0, 0.4, 0.22);
  ink.part('tail', -1.4, 2.35, { ...mo(11, 0.3, 'now'), back: true }, () => { g.fillStyle = ink(mane); P2.fillLimb(g, -1.45, 2.4, -2.35, 2.2, -2.05, 0.75, 0.46, 0.1); });
  g.fillStyle = ink(c); D.ell(g, 0, 2.15, 1.55, 0.72); D.ell(g, -0.85, 2.25, 0.8, 0.74);
  P2.fillLimb(g, -1.1, 2.0, -1.0, 1.0, -1.5, 0, 0.56, 0.26); P2.fillLimb(g, 0.9, 2.0, 1.0, 1.1, 0.75, 0, 0.46, 0.24);
  D.ell(g, 0.92, 2.12, 0.74, 0.8);
  ink.part('head', 1.0, 2.35, mo(-4, 0.12, 'dip'), () => {
  g.fillStyle = ink(c); P2.fillLimb(g, 0.9, 2.3, 1.4, 3.15, 1.8, 3.62, 1.32, 0.62);
  g.fillStyle = ink(mane); P2.fillLimb(g, 0.55, 2.75, 0.85, 3.55, 1.72, 3.98, 0.34, 0.42); D.poly(g, [[1.6, 3.82], [1.74, 4.2], [1.92, 3.86]]); D.poly(g, [[1.9, 3.84], [2.12, 4.14], [2.18, 3.74]]);
  g.fillStyle = ink(c); D.ell(g, 2.18, 3.42, 0.68, 0.32, -0.62);
  g.fillStyle = ink(shade(c, 0.3)); D.ell(g, 2.55, 3.1, 0.24, 0.21);
  g.fillStyle = ink(C.ink, 'print'); D.ell(g, 2.05, 3.62, 0.07, 0.07); D.ell(g, 2.66, 3.08, 0.05, 0.04);
  g.strokeStyle = ink(shade(C.wood, -0.3), 'print'); g.lineWidth = 0.1; stroke(g, [[1.75, 3.75], [2.35, 3.0]]); stroke(g, [[2.4, 3.15], [0.6, 2.9]]);
  });
  const saddle = () => {
  g.fillStyle = ink(mix(C.wood, C.ochre, 0.3)); D.poly(g, [[-0.85, 2.85], [0.55, 2.85], [0.7, 1.75], [-1.0, 1.75]]);
  g.fillStyle = ink(C.straw, 'print'); D.rect(g, -0.96, 1.82, 1.62, 0.14);
  g.fillStyle = ink(shade(C.wood, -0.25)); D.poly(g, [[-0.8, 2.75], [0.5, 2.75], [0.62, 3.2], [0.25, 3.0], [-0.5, 3.0], [-0.95, 3.25]]);
  };
  ink.part('saddle', 0, 0, OVER, saddle);                                   // over the root of the neck
  if (rider) { g.save(); g.translate(-0.15, 2.25); man(g, ink, { ...rider, half: true }); g.restore();
    ink.part('leg', 0, 0, OVER, () => { g.fillStyle = ink(shade(rider.low || C.cream, -0.1)); if (rider.long) D.poly(g, [[-0.62, 2.95], [0.35, 2.95], [0.75, 1.95], [-0.2, 1.85]]); P2.fillLimb(g, -0.15, 2.9, 0.55, 2.3, 0.2, 1.7, 0.42, 0.3); g.fillStyle = ink(C.ink); D.ell(g, 0.3, 1.65, 0.24, 0.15); }); }
  else { g.strokeStyle = ink(shade(C.wood, -0.3), 'print'); stroke(g, [[-0.15, 2.8], [-0.05, 1.7]]); g.fillStyle = ink(C.tile); D.ell(g, -0.05, 1.6, 0.17, 0.2); }
}, 7, 6.4, 'horse', flip, mo(0.4, 0.25));
/** A horse going away: rump, hind legs and tail toward the viewer, its head turned a little; rider: man() options. */
export const horseBack = ({ c = '#7d5c47', rider = null, flip = false } = {}) => piece((g, ink) => {
  const d = shade(c, -0.26), mane = shade(c, -0.48), limb = (col, ...a) => { g.fillStyle = ink(col); P2.fillLimb(g, ...a); }, ell = (col, ...a) => { g.fillStyle = ink(col); D.ell(g, ...a); };
  g.translate(0, 0.14);
  for (const s of [-1, 1]) { limb(d, s * 0.3, 1.9, s * 0.24, 1.0, s * 0.22, 0.3, 0.24, 0.15); ell(mane, s * 0.22, 0.26, 0.13, 0.13); }   // fore legs, farther off
  ink.part('head', 0.4, 2.55, { ...mo(-5, 0.12, 'dip'), back: true }, () => {
  limb(d, 0.35, 2.5, 0.75, 3.4, 1.05, 3.85, 0.72, 0.4); ell(d, 1.2, 3.82, 0.3, 0.44, -0.55);                                          // neck and head past the rump
  limb(mane, 0.35, 2.9, 0.55, 3.6, 0.98, 4.14, 0.26, 0.2); g.fillStyle = ink(mane); D.poly(g, [[0.92, 4.08], [1.04, 4.46], [1.18, 4.14]]); D.poly(g, [[1.24, 4.12], [1.46, 4.4], [1.48, 4.02]]);
  });
  if (rider) { g.save(); g.translate(0, 2.5); man(g, ink, { ...rider, back: true, half: true }); g.restore(); }
  for (const s of [-1, 1]) { limb(c, s * 0.68, 1.8, s * 0.95, 1.4, s * 0.74, 1.0, 0.46, 0.24); limb(d, s * 0.74, 1.05, s * 0.56, 0.7, s * 0.6, 0.14, 0.22, 0.15); ell(mane, s * 0.6, 0.11, 0.17, 0.16); }   // hind legs, bent at the hock
  g.fillStyle = ink(c); g.beginPath(); g.moveTo(0, 2.95);
  g.bezierCurveTo(0.85, 2.98, 1.12, 2.45, 1.06, 2.05); g.bezierCurveTo(1.02, 1.6, 0.72, 1.45, 0.55, 1.3); g.quadraticCurveTo(0.3, 1.7, 0, 1.78);
  g.quadraticCurveTo(-0.3, 1.7, -0.55, 1.3); g.bezierCurveTo(-0.72, 1.45, -1.02, 1.6, -1.06, 2.05); g.bezierCurveTo(-1.12, 2.45, -0.85, 2.98, 0, 2.95); g.closePath(); g.fill();
  g.strokeStyle = ink(d, 'print'); g.lineWidth = 0.09; for (const s of [-1, 1]) stroke(g, [[s * 0.08, 2.75], [s * 0.5, 2.3], [s * 0.42, 1.65]]);
  g.fillStyle = ink(shade(C.wood, -0.3)); D.poly(g, [[-0.92, 2.72], [-0.5, 2.98], [0.5, 2.98], [0.92, 2.72], [0.85, 2.55], [-0.85, 2.55]]);
  if (rider) for (const s of [-1, 1]) { limb(shade(rider.low || rider.top || C.cream, -0.1), s * 0.42, 2.95, s * 1.1, 2.6, s * 1.12, 1.85, 0.36, 0.24); ell(C.ink, s * 1.12, 1.78, 0.15, 0.13); }
  ink.part('tail', 0, 2.55, mo(10, 0.3, 'now'), () => { limb(mane, 0, 2.62, 0.34, 2.2, 0.16, 1.6, 0.2, 0.34); limb(mane, 0.16, 1.62, 0.02, 1.2, 0.2, 0.8, 0.34, 0.04); });
}, 5, 6.4, 'horse from behind', flip, mo(0.4, 0.25));
/** A porter bent under a sack. */
export const porter = ({ top = C.ochre, flip = false } = {}) => piece((g, ink) => {
  g.save(); man(g, ink, { pose: 'porter', top, low: C.cream, hat: 'cloth' }); g.restore();
  ink.part('sack', 0, 0, OVER, () => {                                      // sack and the hand on it lie over the head and arm
  g.fillStyle = ink(mix(C.straw, C.wood, 0.2)); D.ell(g, -0.66, 2.86, 0.98, 0.62, 0.42);
  g.fillStyle = ink(C.straw); D.ell(g, -0.7, 2.98, 0.78, 0.4, 0.42);
  g.fillStyle = ink(shade(C.straw, -0.35), 'print'); for (const [x, y] of [[-1.18, 2.66], [-0.68, 2.9], [-0.2, 3.12]]) D.ell(g, x, y, 0.06, 0.5, -0.45);
  g.fillStyle = ink(shade(C.wood, -0.2)); D.ell(g, 0.14, 3.38, 0.15, 0.2, -0.5);
  g.fillStyle = ink(shade(top, 0.08)); P2.fillLimb(g, 0.1, 2.2, 0.5, 2.5, 0.02, 3.25, 0.36, 0.24); g.fillStyle = ink(C.skin); D.ell(g, 0.0, 3.3, 0.15, 0.14);
  });
}, 6.4, 4.6, 'porter', flip, rockOf('porter'));
/** Seen from the side walking with a shoulder pole, a load before and behind. */
export const poleman = ({ top = C.blue, flip = false } = {}) => piece((g, ink) => {
  const hang = (x, y, kind) => { g.save(); g.translate(0, -0.34); ink.part(`load${kind}`, x, 2.59, { ...mo(3.5, 0.7, 'swing', kind ? 0.25 : -0.25), back: !!kind }, () => load(g, ink, x, y, kind)); g.restore(); };
  hang(-2.0, 0.55, 1); g.save(); man(g, ink, { pose: 'porter', top, low: C.cream, hat: 'straw' }); g.restore(); hang(2.15, 0.45, 0);
  ink.part('pole', 0, 0, OVER, () => {
  g.fillStyle = ink(shade(C.wood, -0.15)); P2.fillLimb(g, -2.3, 2.2, 0.1, 2.6, 2.45, 2.2, 0.17, 0.17);
  g.fillStyle = ink(shade(top, 0.08)); P2.fillLimb(g, 0.2, 2.2, 0.75, 1.8, 1.0, 2.3, 0.34, 0.24); g.fillStyle = ink(C.skin); D.ell(g, 1.0, 2.4, 0.15, 0.14);
  });
}, 6.2, 4.6, 'poleman', flip, rockOf('porter'));

// ---- constructions ---------------------------------------------------------------------------------------------------
export function builders(H) {
  const { THREE } = H, G = () => new THREE.Group();
  const card = (pts, paint, pr, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: pr.pxPerUnit, effects: pr.effects, seed: pr.seed + (pr.n = (pr.n || 0) + 1), ...o });

  // a house: tiled roof with a second, flatter eave fold (举折), timber frame, open shop front, sagged ridge
  const PITCH = 0.47;
  const tiles = (course, eave, c = C.tile) => (P) => {
    const b = P.box, n = Math.floor((b.w / 2 - 0.3) / PITCH), xs = Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * PITCH), rows = Math.ceil(b.h / course);
    P.gradient(shade(c, -0.34), shade(c, -0.46), 0); P.felt(0.5);
    P.layer((g) => { for (const x of xs) for (let k = 0; k < rows; k++) { g.fillStyle = shade(c, 0.04 + 0.13 * (P.r() - 0.5)); g.beginPath(); g.roundRect(x - 0.13, b.y0 + k * course + 0.03, 0.26, course - 0.03, 0.05); g.fill(); } }, c, { depth: 0.8 });
    for (const x of [b.x0 + 0.16, b.x1 - 0.16]) P.layer(rectAt(x, b.y0, 0.32, b.h), mix(c, C.cream, 0.4));
    if (eave) { P.layer(rectAt(0, b.y0, b.w, 0.15), shade(C.wood, 0.1)); P.layer((g) => { for (const x of xs) D.ell(g, x, b.y0 + 0.2, 0.15, 0.15); }, mix(c, C.cream, 0.3), { depth: 0.7 }); }
  };
  const timber = (P, posts, beams) => { for (const x of posts) P.layer(rectAt(x, P.box.y0, 0.3, P.box.h), C.wood); for (const [y, h] of beams) P.layer(rectAt((P.box.x0 + P.box.x1) / 2, y, P.box.w, h), shade(C.wood, 0.1)); };
  function house(pr, { w = 8.4, d = 5.2, wh = 3.7, rh = 2.5, c = C.tile, goods = false } = {}) {
    const OV = 0.3, EAVE = 1.25, bay = (w - 0.3) / 3, lintel = Math.min(2.7, wh - 0.15), open = [[-bay / 2 + 0.2, 0.02], [bay / 2 - 0.2, 0.02], [bay / 2 - 0.2, lintel], [-bay / 2 + 0.2, lintel]], win = [[bay / 2 + 0.25, 1.15], [w / 2 - 0.4, 1.15], [w / 2 - 0.4, lintel], [bay / 2 + 0.25, lintel]];
    const g = boxFold({ w, d, wallH: wh, roofH: rh, overhang: OV, paper: H.paper, seed: pr.seed, print: pr, holes: { front: lintel > 1.35 ? [open, win] : [open] },   // a low wall has no room for the window
      paints: {
        front: (P) => { P.gradient(shade(C.plaster, 0.05), shade(C.plaster, -0.1), 0.5); P.felt();
          const x0 = -w / 2 + 0.4, lw = bay - 0.55, n = Math.round(lw / 0.32);
          P.layer(rectAt(x0 + lw / 2, 1.1, lw, 1.6), shade(C.ochre, -0.25)); P.draw((k) => { k.fillStyle = C.cream; for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) k.fillRect(x0 + 0.08 + i * lw / n, 1.18 + j * 0.3, lw / n - 0.1, 0.2); });
          for (const s of [-1, 1]) P.layer(rectAt(s * bay, 0.1, bay - 0.4, 0.88), C.ochre);
          timber(P, [-w / 2 + 0.16, -bay / 2, bay / 2, w / 2 - 0.16], [[Math.min(2.78, wh - 0.15), 0.3]]); },
        gable: (P) => { const b = P.box; P.gradient(shade(C.plaster, 0.02), shade(C.plaster, -0.12), 0.5); P.felt(); timber(P, [b.x0 + 0.16, (b.x0 + b.x1) / 2, b.x1 - 0.16], [[1.5, 0.22], [wh - 0.2, 0.3]]); },
        roof: tiles(0.52, false, c) } });
    const { front, roofFront, ridge } = g.userData.parts;
    const room = card(P2.shape.rect(w - 0.3, Math.min(2.9, wh - 0.05)), (P) => {
      P.gradient(shade(C.wood, -0.5), shade(C.wood, -0.66), 0);
      P.layer(rectAt(0, 0.82, 1.9, 0.18), C.ochre); for (const x of [-0.75, 0.75]) P.layer(rectAt(x, 0, 0.16, 0.84), C.ochre);
      if (goods) P.layer((k) => { for (const x of [-0.45, 0.05, bay - 0.6, bay, bay + 0.6]) D.ell(k, x, x > 1 ? 1.45 : 1.14, 0.2, 0.24); }, C.blue);
    }, pr);
    front.add(room);
    const flap = G(); flap.position.set(0, -OV, 0.02); roofFront.add(flap);
    const eave = card(P2.shape.rect(w + 2 * OV, EAVE), tiles(0.52, true, c), pr); eave.position.y = -EAVE; flap.add(eave);
    const half = w / 2 + 0.6, top = Array.from({ length: 25 }, (_, i) => { const t = 1 - i / 12; return [t * half, 0.42 + 0.5 * Math.pow(Math.abs(t), 6)]; });
    ridge.add(card([[-half + 0.35, -0.08], [half - 0.35, -0.08], ...top], (P) => { P.fill(mix(c, C.cream, 0.55)); P.layer(rectAt(0, 0.08, P.box.w, 0.13), shade(c, -0.2)); }, pr));
    const follow = g.userData.follow;
    g.userData.follow = (p) => { follow(p); const t = ss(0.5, 0.95, p); room.position.set(0, 0.03, -0.015 - 0.105 * t); flap.rotation.x = -0.34 * t; };
    g.userData.follow(1);
    return g;
  }

  // a stall: posts and a counter in front, a woven mat on top, posts behind
  const mat = (P) => { const b = P.box, s = 0.42; P.gradient(MAT, shade(MAT, -0.14), 0.4); P.felt(0.6);
    P.draw((g) => { g.lineWidth = 0.1; for (const [k, c] of [[1, shade(MAT, 0.16)], [-1, shade(MAT, -0.28)]]) { g.strokeStyle = c; for (let i = -40; i < 40; i++) stroke(g, [[i * s, b.y0], [i * s + k * b.h, b.y1]]); } });
    for (const y of [b.y0 + 0.02, b.y1 - 0.2]) P.layer(rectAt(0, y, b.w, 0.18), C.wood); for (const x of [b.x0 + 0.1, 0, b.x1 - 0.1]) P.layer(rectAt(x, b.y0, 0.18, b.h), C.wood); };
  function stall(pr, { w = 5, d = 3.2, h = 3.4, goods = false } = {}) {
    const a = w / 2, legs = (hh, t) => [[-a, t], [-a + 0.26, t], [-a + 0.26, hh], [a - 0.26, hh], [a - 0.26, t], [a, t], [a, t + h], [-a, t + h]];
    return platform({ w, d, h, paper: H.paper, seed: pr.seed, print: pr, facePts: P2.shape.rect(w, h), holes: { face: [[[-a + 0.26, 1.7], [a - 0.26, 1.7], [a - 0.26, h - 0.3], [-a + 0.26, h - 0.3]]] },
      deckPts: [[-a - 0.35, 0], [a + 0.35, 0], [a + 0.35, d + 0.3], [-a - 0.35, d + 0.3]], supportPts: legs(-0.4, -h),
      paints: { deck: mat, support: (P) => P.fill(C.wood), face: (P) => { P.fill(C.wood); P.layer(rectAt(0, 0.12, w - 0.6, 1.1), C.ochre); for (let x = -a + 0.8; x < a - 0.4; x += 0.75) P.layer(rectAt(x, 0.12, 0.12, 1.1), shade(C.ochre, -0.25));
        if (goods) P.layer((g) => { for (let x = -a + 0.6, i = 0; x < a - 0.4; x += 0.55, i++) D.ell(g, x, 1.5, 0.24, 0.24); }, C.cream); P.layer(rectAt(0, 1.2, w, 0.2), shade(C.straw, 0.05)); } } });
  }

  // a big oiled-paper umbrella: a post and a ring of gores, each creased at the crown; tilted down they close edge to edge
  function umbrella(pr, { r = 2.5, h = 4.2, c = C.straw } = {}) {
    c = mix(c, C.wood, 0.55);   // painted umbrellas are a dull brown ochre; whatever straw a caller asks for is toned to it
    const g = G(), n = 14, TILT = 0.42, t = Math.cos(TILT) * Math.tan(Math.PI / n); g.add(card(P2.shape.rect(0.26, h), (P) => P.fill(C.wood), pr));
    const top = G(); top.position.set(0, h + 0.5, 0.1); g.add(top);
    const pts = [[-0.02, 0], [0.02, 0], [r * t, r], [0, r * 1.035], [-r * t, r]].map(([x, y]) => [x, -y]).reverse();
    const mats = [0.12, -0.06].map((k) => H.printed(pts, (P) => { P.gradient(shade(c, k), shade(c, k - 0.1), 0); P.felt(0.6); P.layer([[-r * t * 0.72, -r * 0.7], [r * t * 0.72, -r * 0.7], [r * t * 0.8, -r * 0.78], [-r * t * 0.8, -r * 0.78]], shade(c, k - 0.28), { depth: 0.5 });
      for (const x of [-0.62, 0, 0.62]) P.layer([[-0.02, 0], [0.02, 0], [x * r * t + 0.025, -r * 0.99], [x * r * t - 0.025, -r * 0.99]], shade(c, -0.36), { depth: 0.3 }); }));   // fine ribs
  
    const gores = Array.from({ length: n }, (_, i) => { const turn = G(), pv = G(); turn.rotation.y = i * Math.PI * 2 / n; pv.add(makeCard(pts, { materials: mats[i % 2], paper: H.paper, thickness: 0.05, seed: 1 })); turn.add(pv); top.add(turn); return pv; });
    const knob = card(rectAt(0, -0.1, 0.34, 0.45), (P) => P.fill(shade(C.wood, -0.35)), pr, { contact: null }); top.add(knob);
    g.userData.follow = (p) => { top.rotation.x = Math.PI / 2 * (1 - ss(0.3, 0.95, p)); for (const pv of gores) pv.rotation.x = -Math.PI / 2 + TILT * ss(0.4, 0.95, p); }; g.userData.follow(1);
    return g;
  }

  // ---- 虹桥 ----------------------------------------------------------------------------------------------------------
  // Frame: x along the bridge, z toward the viewer. Each half of the deck is a chain of panels creased to its bank, so the
  // two halves rise and close at the crown; the railed sides swing up from outside; timber ribs stand under the deck.
  // a generator, so a travelling page can build it over several frames (yield* rainbowBridge.steps(...))
  const rainbowBridge = (pr, o) => { const it = bridgeSteps(pr, o); let r; while (!(r = it.next()).done); return r.value; };
  function* bridgeSteps(pr, { hs = 15.4, w = 9, rise = 9.3, n = 6 } = {}) {
    const g = G(), f = (u) => { u = Math.min(1, Math.abs(u) / hs); return rise * 0.5 * (1 - u * u + 0.5 + 0.5 * Math.cos(Math.PI * u)); };
    const seg = Array.from({ length: n }, (_, i) => { const a = hs * (1 - i / n), b = hs * (1 - (i + 1) / n), dy = f(b) - f(a), dx = a - b; return { a, b, L: Math.hypot(dx, dy), th: Math.atan2(dy, dx) }; });
    const lift = (u, k) => { u = Math.abs(u); let y = 0; for (const s of seg) { const t = Math.min(1, Math.max(0, (s.a - u) / (s.a - s.b))); y += Math.sin(s.th * k) * s.L * t; } return y; };
    const chains = [], planks = (P) => { const b = P.box; P.gradient('#d3bd97', '#c5ab83', 0); P.felt(0.6); for (let y = b.y0, i = 0; y < b.y1; y += 0.62, i++) P.layer(rectAt(0, y + 0.05, b.w, 0.52), shade('#cfb78f', 0.07 * ((i * 7) % 3 - 1)), { depth: 0.55 }); };
    for (const s of [-1, 1]) {
      let at = G(); at.position.set(s * hs, s > 0 ? 0.05 : 0.02, 0); at.rotation.y = s * Math.PI / 2; g.add(at);
      const pivots = [];
      for (const [i, q] of seg.entries()) { const pv = G(); if (i) pv.position.set(0, seg[i - 1].L, 0); pv.add(card(P2.shape.rect(w, q.L + 0.03), planks, pr, { folds: ['bottom', 'top'] })); at.add(pv); pivots.push(pv); at = pv; }
      chains.push(pivots);
      yield;
    }
    // the timber arch: its underside is a parabola from bank to bank, the deck line runs above it
    const A = hs - 2.7, under = (u) => Math.max(0, (rise - 1.65) * (1 - (u / A) ** 2)), N = 44, xs = (a) => Array.from({ length: N + 1 }, (_, i) => -a + 2 * a * i / N);
    const band = (lo, hi, a = hs) => [...xs(a).map((u) => [u, lo(u)]), ...xs(a).reverse().map((u) => [u, hi(u)])];
    const outline = (top) => [[-hs - 0.5, 0], ...xs(A).map((u) => [u, under(u)]), [hs + 0.5, 0], ...xs(hs + 0.5).reverse().map((u) => [u, top(u)])];
    const RAIL = 1.75, BAY = 1.54, bays = Math.round(2 * hs / BAY);
    const strip = (P, off, h, c, a = hs + 0.5, o) => P.layer(band((u) => f(u) + off, (u) => f(u) + off + h, a), c, o);
    const arch = (dark) => (P) => {
      P.fill(shade(C.beam, -0.25 - dark)); P.felt(0.6);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) P.layer(rectAt(s * (hs + 0.1 - j * 1.05 - (i % 2) * 0.4), i * 0.52 + 0.02, 0.98, 0.48), shade('#b7ab95', 0.1 * ((i + j) % 3 - 1) - dark), { depth: 0.6 });   // stone abutments
      // two woven systems of long timbers: five chords, and four that break between them
      const chord = (k, h, c, off) => { const p = Array.from({ length: k + 1 }, (_, i) => { const u = -A + 2 * A * i / k; return [u, under(u) + off]; }); for (let i = 0; i < k; i++) { const [x0, y0] = p[i], [x1, y1] = p[i + 1], m = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / m * h, ny = (x1 - x0) / m * h; P.layer([[x0, y0], [x1, y1], [x1 + nx, y1 + ny], [x0 + nx, y0 + ny]], shade(c, 0.05 * (i % 2) - dark)); } };
      chord(4, 0.6, shade(C.beam, -0.12), 0.3); chord(5, 0.62, C.beam, 0.06);
      strip(P, -0.75, 0.62, shade('#d9bd8c', -dark));                 // the pale edge board under the deck
    };
    const mask = (P) => { for (let i = 1; i < 6; i++) { const u = -A + 2 * A * i / 6, y = under(u) + 0.2, e = (c, ...ds) => P.layer((k) => { for (const [x, dy, rx, ry] of ds) D.ell(k, u + x, y + dy, rx, ry); }, c, { depth: 0.5 });   // 兽面 boards on the ends of the cross timbers: a broad maned face, scowling brow, fangs
      P.layer(rectAt(u, y, 0.96, 0.96), shade(C.wood, -0.32)); e(C.ochre, [0, 0.46, 0.43, 0.38], [-0.3, 0.76, 0.08, 0.17], [0.3, 0.76, 0.08, 0.17]); e(C.ink, [-0.17, 0.56, 0.17, 0.07], [0.17, 0.56, 0.17, 0.07], [0, 0.26, 0.29, 0.1]); e(C.cream, [-0.16, 0.45, 0.08, 0.07], [0.16, 0.45, 0.08, 0.07], [-0.13, 0.27, 0.05, 0.09], [0.13, 0.27, 0.05, 0.09]); } };
    const railHoles = []; for (let i = 0; i < bays; i++) { const u0 = -hs + i * BAY + 0.16, u1 = u0 + BAY - 0.32; for (const [lo, hi] of [[0.3, 0.72], [0.94, 1.36]]) railHoles.push([[u0, f(u0) + lo], [u1, f(u1) + lo], [u1, f(u1) + hi], [u0, f(u0) + hi]]); }
    const rail = (P) => { strip(P, -0.02, RAIL, shade(C.wood, 0.02)); strip(P, 0.72, 0.2, C.ochre); strip(P, 1.38, 0.3, shade(C.ochre, 0.18));
      for (let i = 0; i <= bays; i++) { const u = -hs + i * BAY; P.layer(rectAt(u, f(u) - 0.1, 0.24, RAIL + 0.06), i % 4 ? shade(C.ochre, 0.05) : C.red); } };
    const sideTop = (u) => f(u) + RAIL + (Math.abs(u) > hs - 0.2 ? 0.7 : 0), sides = [], ribs = [];
    // for the rise in stages each arch card is one print cut apart: [abutment, half arch] on each bank (and the railing).
    // A half arch comes up out of the page about its bank foot and the two meet at the crown. At p = 1 it is one card again.
    const clipX = (pts, k, x0) => pts.flatMap((a, i) => { const b = pts[(i + 1) % pts.length], da = k * (a[0] - x0), db = k * (b[0] - x0), out = da >= 0 ? [a] : []; if (da * db < 0) out.push([x0, a[1] + (b[1] - a[1]) * da / (da - db)]); return out; });
    const piece = (full, geomPts, o = {}) => makeCard(geomPts, { materials: full.material, geomPts, paper: H.paper, thickness: 0.08, seed: 1, ...o });
    const leaf = (parent, sx, card_) => { const pv = G(); pv.position.x = sx * hs; card_.position.x = -sx * hs; pv.add(card_); parent.add(pv); return [pv, sx]; };
    for (const s of [1, -1]) {
      const z = s * (w / 2 + 0.06), full = card(outline(sideTop), (P) => { arch(s > 0 ? 0 : 0.12)(P); rail(P); if (s > 0) mask(P); }, pr, { holes: railHoles, back: 'mirror', folds: ['bottom'], stages: true });
      const body = outline((u) => f(u)), deckLine = [...xs(hs).map((u) => [u, f(u)]), ...xs(hs + 0.5).reverse().map((u) => [u, sideTop(u)])];
      const side = { s, abut: [], leaves: [], rails: [] };
      for (const sx of [-1, 1]) {
        const pv = G(); pv.position.set(0, 0.01, z); pv.add(piece(full, clipX(body, sx, sx * A))); g.add(pv); side.abut.push(pv);
        const lean = G(); lean.position.set(0, 0.01, z); g.add(lean); side.leaves.push([lean, ...leaf(lean, sx, piece(full, clipX(clipX(body, sx, 0), -sx, sx * A)))]);
        const up = G(), r = piece(full, clipX(deckLine, sx, 0), { holes: railHoles.filter((h) => sx * h[0][0] >= -0.01 && sx * h[1][0] >= 0) }); up.position.set(0, 0.01, z); up.add(r); g.add(up); side.rails.push([up, z]);
      }
      sides.push(side); yield;
    }
    const halves = (full, i, z) => { const pv = G(); pv.position.set(0, 0.01, z); g.add(pv); const o = outline(full.top); for (const sx of [-1, 1]) ribs.push([...leaf(pv, sx, piece(full.card, clipX(o, sx, 0))), i]); };
    for (const [i, z] of [w * 0.3, w * 0.08, -w * 0.16].entries()) { const top = (u) => Math.max(0.05, f(u) - 0.18); halves({ top, card: card(outline(top), arch(0.1 + i * 0.05), pr, { back: 'mirror', folds: ['bottom'], stages: true }) }, i, z); yield; }
    // 贯木: two interwoven frames of red timbers hung just under the near edge, the cross timbers' squared ends below each joint
    for (const [i, [z, drop, k]] of [[w / 2 - 0.45, 0.85, 6], [w / 2 - 1.5, 1.3, 7]].entries()) {
      const joint = Array.from({ length: k + 1 }, (_, j) => { const u = -A + 2 * A * j / k; return [u, Math.max(0, under(u) - drop)]; });
      const teeth = joint.flatMap(([u, y], j) => (j && j < k && y > 0.5 ? [[u - 0.36, y], [u - 0.36, y - 0.3], [u + 0.36, y - 0.3], [u + 0.36, y]] : [[u, y]]));
      const red = (k2, h, c, off) => { for (let j = 0; j < k2; j++) { const [u0, u1] = [-A + 2 * A * j / k2, -A + 2 * A * (j + 1) / k2], y0 = under(u0) + off, y1 = under(u1) + off; P_.layer([[u0, y0], [u1, y1], [u1, y1 + h], [u0, y0 + h]], shade(c, 0.07 * (j % 2) - i * 0.1), { depth: 0.8 }); } };
      let P_;
      const frame = [...teeth, ...xs(A).reverse().map((u) => [u, under(u) + 0.5])], full = card(frame, (P) => { P_ = P; P.fill(shade(C.red, -0.55)); P.felt(0.6);
        red(k, 0.42, C.beam, -drop); red(k - 1, 0.4, mix(C.beam, C.red, 0.55), -drop * 0.5); red(k + 2, 0.3, shade(C.beam, -0.1), 0.02);
        for (let j = 1; j < k; j++) { const [u, y] = joint[j]; if (y > 0.5) { P.layer(rectAt(u, y - 0.26, 0.6, 0.55), shade(C.wood, -0.3 - i * 0.1)); P.layer(rectAt(u, y - 0.12, 0.3, 0.27), shade(C.straw, -i * 0.15)); } } }, pr, { back: 'mirror', folds: ['bottom'], stages: true });
      const pv = G(); pv.position.set(0, 0.01, z); g.add(pv); for (const sx of [-1, 1]) ribs.push([...leaf(pv, sx, piece(full, clipX(frame, sx, 0))), 3 + i]);
      yield;
    }
    const spots = [];
    // p 0..1, the stages: abutments, ribs from both banks, deck, railings. A hinge runs it through in one rise; the film
    // drives it slowly by hand
    g.userData.follow = (p) => {
      const ab = ss(0, 0.2, p), k = ss(0.4, 0.76, p), rl = ss(0.7, 1, p);
      const swing = (pv, sx, q) => { pv.rotation.z = sx * 0.66 * (1 - q); pv.visible = q > 0; };   // 0.66 rad: wholly under the page
      for (const c of chains) c.forEach((pv, i) => { pv.visible = k > 0; pv.rotation.x = i ? (seg[i].th - seg[i - 1].th) * k : -Math.PI / 2 + seg[0].th * k; });
      for (const { s, abut, leaves, rails } of sides) {
        const rx = s * (Math.PI / 2 - 0.01) * (1 - ab) + s * 0.07 * ab;
        for (const pv of abut) { pv.rotation.x = rx; pv.visible = ab > 0; }
        for (const [lean, pv, sx] of leaves) { lean.rotation.x = s * 0.07; swing(pv, sx, ss(0.3, 0.55, p)); }
        for (const [pv, z] of rails) { pv.visible = rl > 0; pv.position.set(0, 0.01 - (RAIL + 0.05) * (1 - rl), z - s * 0.1 * (1 - ss(0.9, 1, p))); pv.rotation.x = s * 0.07; }
      }
      for (const [pv, sx, i] of ribs) swing(pv, sx, ss(0.12 + 0.035 * i, 0.34 + 0.035 * i, p));
      for (const [sp, u] of spots) sp.position.y = lift(u, k) + 0.1;
    };
    // a level place on the deck, u along it and z across: it rides up with the panel under it
    g.userData.spot = (u, z) => { const sp = G(); sp.position.set(u, f(u) + 0.1, z); sp.rotation.z = Math.atan((f(u + 0.1) - f(u - 0.1)) / 0.2) * 0.15; g.add(sp); spots.push([sp, u]); return sp; };
    g.userData.follow(1);
    return g;
  }

  // ---- boats: two planked sides that swing up, a level deck between; cabins, mast and crew stand on the deck ----------
  function boat(pr, { L = 18, B = 4.6, h = 1.5, c = C.wood } = {}) {
    const g = G(), a = L / 2, top = (x) => h + 0.55 + 1.5 * Math.pow(Math.max(0, x / a), 3) + 0.7 * Math.pow(Math.max(0, -x / a), 4), M = 26, xs = Array.from({ length: M + 1 }, (_, i) => -a + L * i / M);
    const keel = (x) => 0.95 * Math.pow(Math.abs(x) / a, 5), pts = [...xs.map((x) => [x * 0.97, keel(x)]), ...xs.slice().reverse().map((x) => [x, top(x)])];
    const strake = (P, t0, t1, col) => P.layer([...xs.map((x) => [x, keel(x) + (top(x) - keel(x)) * t0]), ...xs.slice().reverse().map((x) => [x, keel(x) + (top(x) - keel(x)) * t1])], col, { depth: 0.7 });
    const side = (k) => (P) => { P.fill(shade(c, -0.2 - k)); P.felt(0.6); [[0, 0.2, -0.14], [0.21, 0.4, 0.04], [0.41, 0.6, 0.16], [0.61, 0.8, 0.02]].forEach(([p, q, s]) => strake(P, p, q, shade(c, s - k))); strake(P, 0.81, 1, shade(C.straw, -0.1 - k));
      P.draw((d) => { d.fillStyle = shade(c, -0.5); for (let i = 1; i < 34; i++) { const x = -a + L * i / 34; for (const t of [0.3, 0.7]) D.ell(d, x, keel(x) + (top(x) - keel(x)) * t, 0.06, 0.06); } }); };
    const near = G(), far = G(), deck = G(); near.position.z = B / 2; far.position.z = -B / 2;
    near.add(card(pts, side(0), pr, { back: 'mirror', folds: ['bottom'] })); far.add(card(pts, side(0.14), pr, { back: 'mirror', folds: ['bottom'] }));
    const plan = [...xs.map((x) => [x * 0.96, B / 2 - B * 0.5 * (1 - 0.04 * Math.pow(Math.abs(x) / a, 4))]), ...xs.slice().reverse().map((x) => [x * 0.96, B / 2 + B * 0.5 * (1 - 0.04 * Math.pow(Math.abs(x) / a, 4))])];
    const floor = card(plan, (P) => { P.fill('#b99a72'); P.felt(0.6); for (let x = -a; x < a; x += 0.8) P.layer(rectAt(x + 0.4, 0, 0.68, B), shade('#c2a47b', 0.06 * (Math.round(x * 5) % 3 - 1)), { depth: 0.5 }); }, pr);
    floor.rotation.x = -Math.PI / 2; floor.position.z = B / 2; deck.add(floor); g.add(near, far, deck);
    const ends = [-1, 1].map((s) => {                                   // the blunt bow and stern boards, creased to the deck's ends
      const pv = G(), x = s * a * 0.95, hh = top(x) - h - 0.12; pv.position.set(x, 0.02, 0); pv.rotation.y = s * Math.PI / 2; pv.rotation.order = 'YXZ'; deck.add(pv);
      pv.add(card(rectAt(0, 0, B, hh), (P) => { P.fill(shade(c, -0.12)); P.felt(0.6); for (let y = 0.04, i = 0; y < hh - 0.3; y += 0.42, i++) P.layer(rectAt(0, y, B, 0.36), shade(c, i % 2 ? 0.14 : 0.02), { depth: 0.6 }); P.layer(rectAt(0, hh - 0.2, B, 0.2), shade(C.straw, -0.1)); }, pr, { back: 'mirror', folds: ['bottom'] }));
      return pv; });
    g.userData.follow = (p) => { const k = ss(0, 0.8, p); for (const e of ends) e.rotation.x = -Math.PI / 2 * (1 - k) + 0.12 * k; near.rotation.x = Math.PI / 2 * (1 - k) + 0.1 * k; far.rotation.x = -Math.PI / 2 * (1 - k) - 0.1 * k; deck.position.y = 0.03 + h * k; };
    g.userData.deck = deck; g.userData.follow(1);
    return g;
  }
  // a cabin: plank walls under a mat roof
  const cabin = (pr, { w = 5, d = 3.2, wh = 1.5, rh = 0.9, panels = false } = {}) => boxFold({ w, d, wallH: wh, roofH: rh, overhang: 0.25, paper: H.paper, seed: pr.seed, print: pr, paints: { roof: mat,
    front: (P) => { P.fill(shade(C.wood, -0.35)); if (panels) { const k = Math.floor((w - 0.2) / 0.72), s = (w - 0.2) / k; for (let i = 0; i < k; i++) { const x = -w / 2 + 0.1 + (i + 0.5) * s; P.layer(rectAt(x, 0.12, s - 0.14, wh - 0.36), C.ochre); P.layer(rectAt(x, wh * 0.38, s - 0.3, wh * 0.45), C.cream); P.draw((d2) => { d2.fillStyle = shade(C.wood, -0.2); for (const dx of [-0.08, 0.08]) d2.fillRect(x + dx - 0.02, wh * 0.38, 0.045, wh * 0.45); d2.fillRect(x - s / 2 + 0.16, wh * 0.6, s - 0.32, 0.045); }); } } else for (let x = -w / 2 + 0.35; x < w / 2; x += 0.62) P.layer(rectAt(x, 0.15, 0.46, wh - 0.4), x * 10 % 3 < 1 ? C.ochre : C.plaster); P.layer(rectAt(0, wh - 0.22, w, 0.22), C.wood); }, gable: (P) => { P.fill(C.ochre); P.layer(rectAt((P.box.x0 + P.box.x1) / 2, 0.1, 1.2, 1.2), shade(C.wood, -0.4)); } } });
  // 人字桅: two spars on the heads of two posts, meeting at the head, with stays to the bow and stern posts. angle 0 lies
  // along the boat above the cabin roofs, PI/2 stands. Each stay is a plain cord strip aimed from the head to its post.
  // ponytail: a stay's length is its strip stretched along itself (rope paid out); a plain cord shows no difference
  const cord = (pr, c = shade(C.straw, -0.35), t = 0.11) => card(rectAt(0.5, -t / 2, 1, t), (P) => P.fill(c), pr, { contact: null, thickness: 0.04, edgeWidth: 0.02 });
  const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();
  const stretch = (m, a, b) => { _x.subVectors(b, a); const L = _x.length(); _y.set(0, 0, 1).cross(_x.normalize()).normalize(); _z.crossVectors(_x, _y); m.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); m.position.copy(a); m.scale.x = L; };
  const V = (p) => new THREE.Vector3(...p);
  /** a slack rope from a to b, sagging in the middle */
  function rope(pr, a, b, sag = 0.5) {
    const g = G(), pts = [0, 0.3, 0.7, 1].map((t) => V(a).lerp(V(b), t).setY(a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t)));
    for (let i = 0; i < 3; i++) { const m = cord(pr); stretch(m, pts[i], pts[i + 1]); g.add(m); }
    return g;
  }
  function mast(pr, { L = 12, angle = 0.2, foot = 1.5, y0 = 0, anchors = [] } = {}) {
    const g = G(), pv = G(); pv.position.y = y0; g.add(pv);
    for (const s of [1, -1]) {
      const m = card(rectAt(L / 2, -0.19, L, 0.38), (P) => { P.fill(mix(C.wood, C.straw, 0.25)); for (let x = 1.2; x < L; x += 2.2) for (const d of [0, 0.14]) P.layer(rectAt(x + d, -0.19, 0.06, 0.38), shade(C.wood, -0.45)); }, pr, { contact: null }); m.position.z = s * foot; m.rotation.y = s * Math.atan(foot / L); pv.add(m);
      if (y0) { const post = card(rectAt(0, 0, 0.5, y0 + 0.3), (P) => { P.fill(shade(C.wood, -0.15)); P.layer(rectAt(0, y0 - 0.05, 0.5, 0.2), C.red); }, pr); post.position.z = s * foot; g.add(post); }
    }
    const stays = anchors.map((a) => { const m = cord(pr); g.add(m); return [m, a]; });
    const head = new THREE.Vector3(), end = new THREE.Vector3();
    let ang = angle;
    g.userData.follow = (p) => {
      const a = ang * p; pv.rotation.z = a; head.set(Math.cos(a) * L, y0 + Math.sin(a) * L, 0);
      for (const [m, q] of stays) stretch(m, head, end.set(q[0], q[1] * p, q[2] * p));
    };
    g.userData.setAngle = (v) => { ang = v; g.userData.follow(1); };
    g.userData.follow(1);
    return g;
  }
  // a mat shed on a deck: four posts and a flat lattice roof that tips toward the viewer
  function shed(pr, { w = 3.2, d = 2.4, h = 4.2 } = {}) {
    const g = G(), deep = [];   // the cards that stand off the fold line, each with its depth
    for (const [x, z, hh] of [[-w / 2, d / 2, h - 0.35], [w / 2, d / 2, h - 0.35], [-w / 2, -d / 2, h + 0.35], [w / 2, -d / 2, h + 0.35]]) { const m = card(rectAt(0, 0, 0.18, hh), (P) => P.fill(C.wood), pr); m.position.set(x, 0, z); g.add(m); deep.push([m, z]); }
    const roof = card(rectAt(0, -0.2, w + 0.5, Math.hypot(d, 0.7) + 0.4), mat, pr, { back: 'mirror', folds: [] }); roof.position.set(0, h - 0.3, d / 2); g.add(roof); deep.push([roof, d / 2]);
    g.userData.follow = (p) => { deep.forEach(([m, z], i) => { m.position.z = z * ss(0, 0.6, p) + (1 - ss(0, 0.6, p)) * i * 0.012; }); roof.rotation.x = -(Math.PI / 2 - Math.atan(0.7 / d)) * ss(0.3, 0.9, p); }; g.userData.follow(1);
    return g;
  }
  // an open-fronted eating house: a lattice back wall, a tiled roof over the back half only, the front left to the tables
  function eatery(pr, { w = 10, d = 6, h = 4.2, rh = 1.7, lip = 0.5, c = C.tile, goods = false, sign = null, lattice = true } = {}) {
    const g = G(), back = -d / 2;
    const wall = card(rectAt(0, 0, w, h + 0.4), (P) => { P.fill(shade(C.wood, -0.45)); P.felt(0.6);
      for (let x = -w / 2 + 0.5; lattice && x < w / 2 - 0.8; x += 2.3) { P.layer(rectAt(x + 0.55, 1.1, 1.5, 2.2), C.cream); P.draw((k) => { k.fillStyle = shade(C.wood, -0.1); for (let i = 1; i < 5; i++) { k.fillRect(x - 0.2 + i * 0.3, 1.1, 0.07, 2.2); k.fillRect(x - 0.2, 1.1 + i * 0.44, 1.5, 0.07); } }); }
      P.layer(rectAt(0, 0.62, w, 0.18), C.ochre); if (goods) P.layer((k) => { for (let x = -w / 2 + 0.6, i = 0; x < w / 2 - 0.3; x += 0.9, i++) D.ell(k, x, 0.98, 0.24, 0.26 + 0.06 * (i % 3)); }, C.blue);
      for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) P.layer(rectAt(x, 0, 0.3, h + 0.4), C.wood); }, pr, { back: 'mirror' });
    wall.position.z = back; g.add(wall);
    for (const s of [-1, 1]) { const post = card(rectAt(0, 0, 0.32, h), (P) => P.fill(C.wood), pr); post.position.set(s * (w / 2 - 0.3), 0, 0.1); g.add(post); }
    const depth = Math.hypot(lip - back, rh), roof = card(rectAt(0, 0, w + 0.9, depth), tiles(0.52, true, c), pr, { back: 'mirror', folds: [] });
    roof.position.set(0, h, lip); g.add(roof);
    const ridge = card(rectAt(0, -0.1, w + 1.2, 0.5), (P) => { P.fill(mix(c, C.cream, 0.55)); P.layer(rectAt(0, 0.05, w + 1.2, 0.13), shade(c, -0.2)); }, pr); ridge.position.set(0, h + rh, back); g.add(ridge);
    if (sign) { const lantern = card(rectAt(0, -1.3, 1.0, 1.3), (P) => { P.fill(C.blue); P.layer(rectAt(0, -1.2, 0.72, 1.1), C.cream); P.draw((k) => word(k, 0, -0.65, sign, 0.62)); }, pr); lantern.position.set(w / 2 - 1.4, h - 0.1, lip + 0.05); g.add(lantern); }
    g.userData.follow = (p) => { roof.rotation.x = -Math.atan2(lip - back, rh) * ss(0.3, 0.9, p); }; g.userData.follow(1);
    return g;
  }
  // one brushed character, `size` tall, centred at x, y (the print's y runs up)
  const word = (k, x, y, ch, size) => { k.save(); k.translate(x, y); k.scale(size / 100, -size / 100); k.fillStyle = C.ink; k.font = 'bold 100px "QM Kai"'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(ch, 0, 0); k.restore(); };
  // 脚店彩楼: the tall gate of lashed poles over a wine shop door, its awning trimmed in red, the shop sign beneath
  const die = (w, h, y, spikes) => {                                  // a pole frame: outline with spikes on top, square holes cut through
    const a = w / 2, pts = [[-a, y], [a, y]], holes = [];
    for (let i = spikes; i >= 0; i--) { const x = -a + w * i / spikes, tall = h * (1 + 0.5 * Math.sin(Math.PI * i / spikes)) + (i % 2) * 1.2; pts.push([x + 0.14, y + h * 0.8], [x + 0.11, y + tall], [x - 0.11, y + tall], [x - 0.14, y + h * 0.8]); }
    const nx = Math.round(w / 1.15), ny = Math.max(1, Math.round((h * 0.75) / 1.2));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x0 = -a + w * i / nx + 0.13, x1 = -a + w * (i + 1) / nx - 0.13, y0 = y + h * 0.78 * j / ny + 0.13, y1 = y + h * 0.78 * (j + 1) / ny - 0.13; holes.push([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); }
    return { pts, holes };
  };
  const poles = (P) => { const b = P.box; P.fill(shade(C.wood, 0.05)); P.felt(0.5); P.draw((k) => { k.strokeStyle = shade(C.straw, -0.05); k.lineWidth = 0.09; for (let x = b.x0; x < b.x1; x += 1.15) stroke(k, [[x, b.y0], [x + 1.15, b.y0 + 2.4]]); k.fillStyle = C.red; for (let y = b.y0 + 0.1; y < b.y1; y += 1.2) for (let x = b.x0 + 0.1; x < b.x1; x += 1.15) D.ell(k, x, y, 0.11, 0.11); }); };
  function gate(pr) {
    const g = G(), H0 = 6.2, add = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
    for (const x of [-5, -2.2, 2.2, 5]) add(card(rectAt(0, 0, 0.38, H0), (P) => P.fill(C.wood), pr), x, 0, Math.abs(x) > 3 ? 0 : 1.4);
    add(card(rectAt(0, 0, 9.6, H0 - 0.3), (P) => { P.fill(shade(C.wood, -0.45)); P.felt(0.6); for (let x = -4.6; x < 4.6; x += 0.9) P.layer(rectAt(x + 0.35, 0.2, 0.62, H0 - 1.4), x % 1.8 < -0.5 || (x > 0 && x % 1.8 < 1) ? C.blue : C.cream); P.layer(rectAt(0, H0 - 1.1, 9.6, 0.4), C.ochre); }, pr), 0, 0, -1.6);
    add(card(rectAt(0, 0, 1.7, 4.4), (P) => { P.fill(C.wood); P.layer(rectAt(0, 0.2, 1.4, 4.0), C.cream); P.draw((k) => { word(k, 0, 3.05, '脚', 1.18); word(k, 0, 1.4, '店', 1.18); }); }, pr), 0, 0.6, 2.2);
    const awning = (w) => card([[-w / 2, 0], [w / 2, 0], [w / 2 - 0.9, 1.7], [-w / 2 + 0.9, 1.7]], (P) => { P.fill(shade(C.straw, -0.2)); P.felt(0.6); P.draw((k) => { k.strokeStyle = shade(C.wood, -0.1); k.lineWidth = 0.09; for (let i = -12; i < 12; i++) { stroke(k, [[i * 0.6, 0], [i * 0.6 + 1.7, 1.7]]); stroke(k, [[i * 0.6, 0], [i * 0.6 - 1.7, 1.7]]); } }); P.layer(rectAt(0, 0, w, 0.45), C.red); P.layer((k) => { for (let x = -w / 2 + 0.3; x < w / 2; x += 0.6) D.ell(k, x, 0.45, 0.25, 0.2); }, C.cream); }, pr, { back: 'mirror', folds: [] });
    const eaves = [add(awning(7.6), 0, H0 - 0.5, 2.3), add(awning(4.2), -5.0, H0 - 0.5, 1.0, -0.75), add(awning(4.2), 5.0, H0 - 0.5, 1.0, 0.75)];
    for (const e of eaves) e.rotation.order = 'YXZ';
    for (const [w, h, y, n, z, dk] of [[10, 4.6, H0 + 0.9, 6, -1.2, 0.2], [8.4, 4.4, H0 + 0.9, 5, 0.1, 0.08], [6.2, 3.0, H0 + 0.9, 4, 1.2, 0]]) { const f = die(w, h, y, n); add(card(f.pts, (P) => { poles(P); if (dk) P.layer(rectAt(0, P.box.y0, P.box.w, P.box.h), rgba(C.ink, dk), { depth: 0 }); }, pr, { holes: f.holes, back: 'mirror', folds: [] }), 0, 0, z); }
    for (const [x, hh] of [[-4.6, 15.5], [-2.4, 17], [1.9, 18], [4.6, 14.5]]) add(card(rectAt(0, 0, 0.24, hh), (P) => { P.fill(C.wood); P.layer(rectAt(0, hh - 0.7, 0.24, 0.5), C.red); }, pr), x, 0, -0.6);
    g.userData.follow = (p) => { for (const e of eaves) e.rotation.x = -0.55 * ss(0.3, 0.9, p); }; g.userData.follow(1);
    return g;
  }
  /** a wine shop's cloth banner on its pole (酒旗) */
  function banner(pr, { h = 8 } = {}) {
    const g = G(); g.add(card(rectAt(0, 0, 0.22, h), (P) => P.fill(C.wood), pr));
    const flag = card(rectAt(1.1, h - 3.6, 1.9, 3.4), (P) => { P.fill(C.cream); for (const x of [0.35, 1.1, 1.85]) P.layer(rectAt(x, h - 3.6, 0.36, 3.4), C.blue); }, pr, { back: 'mirror', folds: ['left'] }); g.add(flag);
    return g;
  }

  // ---- shared by the segments ------------------------------------------------------------------------------------------
  // brushed grey-brown thatch in long downward strokes (same drawing as segments/country.js and village.js)
  const STRAW = mix(C.straw, '#6f665a', 0.72);
  const thatch = (P) => { const b = P.box; P.gradient(shade(STRAW, -0.08), shade(STRAW, -0.26), 0.3); P.felt(0.7);
    for (let pass = 0; pass < 4; pass++) P.layer((g) => { g.lineCap = 'round'; g.lineWidth = pass === 3 ? 0.05 : 0.085; g.beginPath();
      for (let i = 0; i < 95; i++) { const u = (i * 0.618034 + pass * 0.23) % 1, v = (i * 0.381966 + pass * 0.41) % 1, x = b.x0 - 0.1 + u * (b.w + 0.2), y = b.y0 + v * (b.h + 0.4), len = 0.42 + (i % 3) * 0.14;
        g.moveTo(x, Math.min(b.y1 + 0.1, y + len)); g.quadraticCurveTo(x + 0.03, y + len * 0.5, x + 0.06, Math.max(b.y0 - 0.05, y)); }
      g.stroke(); }, pass === 3 ? mix(STRAW, C.cream, 0.24) : shade(STRAW, [0.1, -0.02, -0.14][pass]), { depth: 0.45, lip: 0, rim: 0, shadow: 0.3 }); };
  /** 茅屋: mud walls, a plank door, a deep thatch with a shaggy eave */
  function hut(pr, { w = 7, d = 4.4, wh = 2.7, rh = 2.1 } = {}) {
    const OV = 0.45;
    const g = boxFold({ w, d, wallH: wh, roofH: rh, overhang: OV, paper: H.paper, seed: pr.seed, print: pr, paints: {
      front: (P) => { P.gradient(shade(C.plaster, -0.08), shade(C.ochre, 0.18), 0.6); P.felt(); P.layer(rectAt(-w * 0.12, 0, 1.5, 2.2), shade(C.wood, -0.45)); P.layer(rectAt(-w * 0.12 + 0.48, 0, 0.5, 2.1), C.wood); P.layer(rectAt(w * 0.26, 0.95, 1.5, 0.95), shade(C.wood, -0.3));
        P.draw((k) => { k.fillStyle = C.straw; for (let x = w * 0.26 - 0.6; x < w * 0.26 + 0.7; x += 0.32) k.fillRect(x, 0.95, 0.08, 0.95); });
        for (const x of [-w / 2 + 0.16, w / 2 - 0.16]) P.layer(rectAt(x, 0, 0.3, wh), C.wood); },
      gable: (P) => { P.fill(shade(C.ochre, 0.12)); P.felt(); P.layer(rectAt((P.box.x0 + P.box.x1) / 2, P.box.y0, 0.26, P.box.h), C.wood); },
      roof: thatch } });
    const { roofFront, ridge } = g.userData.parts;
    const half = w / 2 + OV + 0.1, fringe = [[-half, 0.5], [half, 0.5], ...Array.from({ length: 29 }, (_, i) => [half - i * half / 14, i % 2 ? -0.18 : -0.3 - 0.08 * ((i * 0.618) % 1)])];
    const eave = card(fringe, thatch, pr); eave.position.set(0, -OV + 0.1, 0.07); roofFront.add(eave);
    ridge.add(card([[-half, -0.2], [half, -0.2], [half - 0.3, 0.3], [-half + 0.3, 0.3]], (P) => { P.fill(shade(STRAW, 0.04)); for (let x = -half + 0.5; x < half; x += 0.9) P.layer(rectAt(x, -0.2, 0.14, 0.5), C.wood); }, pr));
    return g;
  }
  /** 歇山 roof with its gable to the viewer: tiled slopes falling left and right, a tiled skirt under the gable. */
  function xieshan(pr, { w = 8, d = 6, wh = 3.6, rh = 2.6, c = C.tile } = {}) {
    const g = G(), a = w / 2, OV = 0.7, S = Math.hypot(a, rh), tilt = Math.atan2(a, rh);
    const front = card([[-a, 0], [a, 0], [a, wh], [0, wh + rh], [-a, wh]], (P) => {
      P.gradient(shade(C.plaster, 0.04), shade(C.plaster, -0.12), 0.5); P.felt();
      P.layer(rectAt(0, 0, w * 0.34, wh - 0.8), shade(C.wood, -0.45));
      for (const s of [-1, 1]) { P.layer(rectAt(s * w * 0.33, 1.0, w * 0.2, 1.4), shade(C.wood, -0.2)); P.draw((k) => { k.fillStyle = C.cream; for (let i = 0; i < 4; i++) k.fillRect(s * w * 0.33 - w * 0.085 + i * w * 0.048, 1.08, w * 0.026, 1.24); }); }
      for (const x of [-a + 0.17, -w * 0.19, w * 0.19, a - 0.17]) P.layer(rectAt(x, 0, 0.3, wh), C.wood);
      P.layer(rectAt(0, wh - 0.35, w, 0.34), shade(C.wood, 0.1));
      for (const x of [-w * 0.2, 0, w * 0.2]) P.layer(rectAt(x, wh, 0.24, rh * (1 - Math.abs(x) / a)), C.wood);
      for (const s of [-1, 1]) { P.layer([[s * a, wh - 0.05], [0, wh + rh - 0.05], [0, wh + rh - 0.6], [s * (a - 0.7), wh - 0.05]], shade(c, -0.2)); }
      P.layer([[-0.3, wh + rh - 0.5], [0.3, wh + rh - 0.5], [0.42, wh + rh - 1.2], [0, wh + rh - 1.6], [-0.42, wh + rh - 1.2]], shade(C.wood, -0.35));      // 悬鱼
    }, pr, { back: 'mirror' });
    g.add(front);
    const sides = [1, -1].map((s) => {
      const pv = G(); pv.position.set(s * a, 0, -0.09); g.add(pv);
      const len = (x0, x1, y0, y1) => (s > 0 ? [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] : [[-x1, y0], [-x0, y0], [-x0, y1], [-x1, y1]]);
      pv.add(card(len(0, d, 0, wh), (P) => { P.fill(shade(C.plaster, -0.1)); P.felt(); for (const x of [0.2, d / 2, d - 0.2]) P.layer(rectAt(s * x, 0, 0.3, wh), C.wood); P.layer(rectAt(s * d / 2, wh * 0.55, d, 0.24), C.wood); }, pr, { back: 'mirror' }));
      const slope = G(); slope.position.y = wh; pv.add(slope);
      slope.add(card(len(-0.5, d + 0.3, -OV, S), tiles(0.52, false, c), pr, { back: 'mirror', folds: [] }));
      const eave = card(len(-0.5, d + 0.3, -OV, -OV + 0.55), tiles(0.55, true, c), pr); eave.position.z = 0.07; slope.add(eave);
      return [pv, slope, s];
    });
    const skirt = G(); skirt.position.set(0, wh + 0.12, 0.14); g.add(skirt);
    skirt.add(card([[-a - 0.75, -1.25], [a + 0.75, -1.25], [a - 0.2, 0], [-a + 0.2, 0]], tiles(0.55, true, c), pr, { back: 'mirror', folds: [] }));
    const ridge = card([[-0.3, 0], [0.3, 0], [0.42, 0.55], [0.14, 0.42], [0, 0.85], [-0.14, 0.42], [-0.42, 0.55]], (P) => P.fill(mix(c, C.cream, 0.4)), pr); ridge.position.set(0, wh + rh - 0.1, 0.2); g.add(ridge);
    g.userData.follow = (p) => {
      const k1 = ss(0.1, 0.6, p), k2 = ss(0.45, 0.95, p);
      for (const [pv, slope, s] of sides) { pv.rotation.y = s * (Math.PI - Math.PI / 2 * k1); slope.rotation.x = -tilt * k2; }
      skirt.rotation.x = -0.75 * ss(0.4, 0.95, p); ridge.visible = p > 0.6;
    };
    g.userData.follow(1);
    return g;
  }
  /** 正店 / 楼: two storeys open to the viewer, guests at tables behind the upstairs rail. w sets the width. */
  function tower(pr, { w = 11, d = 4.2, h1 = 4.7, h2 = 3.6, rh = 1.9, c = C.tile, sign = null, rail = shade(C.red, -0.12), floor = C.beam } = {}) {
    const g = G(), a = w / 2, H2 = h1 + h2, n = Math.max(1, Math.round((w - 1) / 4.4)), bay = (w - 0.6) / n;
    const stand = (m, x, y, z, k = 1) => { m.position.set(x, y, z); m.scale.setScalar(k); g.add(m); return m; };
    const lattice = (P, y, hh) => { for (let x = -a + 0.5; x < a - 1.7; x += 2.2) { P.layer(rectAt(x + 0.75, y, 1.5, hh), C.cream); P.draw((k) => { k.fillStyle = shade(C.wood, -0.1); for (let i = 1; i < 5; i++) { k.fillRect(x + i * 0.3, y, 0.07, hh); k.fillRect(x, y + i * hh / 5, 1.5, 0.07); } }); } };
    stand(card(rectAt(0, 0, w, H2), (P) => { P.fill(shade(C.wood, -0.48)); P.felt(0.6); lattice(P, 1.3, 1.9); lattice(P, h1 + 0.9, h2 - 1.3); P.layer(rectAt(0, h1 - 0.3, w, 0.4), shade(C.wood, -0.1)); }, pr, { back: 'mirror' }), 0, 0, -d);
    const guest = (x, y, z, i) => { const [pts, paint] = person({ pose: i % 3 ? 'eat' : 'sit', top: [C.blue, C.ochre, C.green, C.cream][i % 4], low: C.tile, flip: i % 2 === 1 }); stand(card(pts, paint, pr), x, y, z, 0.86); };
    const tableAt = (x, y, z, k) => { const [pts, paint] = dining(k, true); stand(card(pts, paint, pr), x, y, z, 0.86); };
    for (let i = 0; i < n; i++) {
      const x = -a + 0.3 + bay * (i + 0.5);
      for (const [y, z, k] of [[h1, -1.4, 0], [0, -0.7, 1]]) { guest(x - 1.3, y, z - 0.25, i * 2 + k); guest(x + 1.3, y, z - 0.2, i * 2 + k + 1); tableAt(x, y, z, (i + k) % 2); }
    }
    const deck = G(); deck.position.set(0, h1, 0); g.add(deck);
    deck.add(card(rectAt(0, 0, w, d - 0.1), (P) => { P.fill(floor); for (let x = -a + 0.4; x < a; x += 0.8) P.layer(rectAt(x, 0, 0.6, d), shade(floor, 0.1)); }, pr, { back: 'mirror', folds: [] }));
    const holes = []; for (let x = -a + 0.3; x < a - 0.8; x += 0.95) holes.push([[x + 0.16, 0.3], [x + 0.8, 0.3], [x + 0.8, 0.95], [x + 0.16, 0.95]]);
    stand(card(rectAt(0, 0, w, 1.2), (P) => { P.fill(rail); P.layer(rectAt(0, 1.02, w, 0.18), C.ochre); P.layer(rectAt(0, 0.05, w, 0.18), C.ochre); }, pr, { holes, back: 'mirror' }), 0, h1, 0.06);
    for (let i = 0; i <= n; i++) { const x = -a + 0.3 + bay * i; stand(card(rectAt(0, 0, 0.34, H2), (P) => { P.fill(C.wood); P.layer(rectAt(0, h1 - 0.1, 0.34, 0.3), C.red); P.layer(rectAt(0, H2 - 0.6, 0.34, 0.3), C.red); }, pr), x, 0, 0.12); }
    const skirt = G(); skirt.position.set(0, h1, 0.2); g.add(skirt);
    skirt.add(card(rectAt(0, -0.62, w + 0.7, 0.62), tiles(0.31, true, c), pr, { back: 'mirror', folds: [] }));
    const lip = 0.7, back = -d, depth = Math.hypot(lip - back, rh), roof = card(rectAt(0, 0, w + 1.1, depth), tiles(0.52, true, c), pr, { back: 'mirror', folds: [] }); stand(roof, 0, H2, lip);
    stand(card(rectAt(0, -0.1, w + 1.4, 0.55), (P) => { P.fill(mix(c, C.cream, 0.55)); P.layer(rectAt(0, 0.08, w + 1.4, 0.14), shade(c, -0.2)); }, pr), 0, H2 + rh, back);
    if (sign) stand(card(rectAt(0, -1.6, 1.15, 1.6), (P) => { P.fill(C.blue); P.layer(rectAt(0, -1.5, 0.86, 1.4), C.cream); P.draw((k) => word(k, 0, -0.8, sign, 0.72)); }, pr), a - 1.2, H2 - 0.05, lip + 0.1);
    g.userData.follow = (p) => {
      const t = ss(0.3, 0.9, p);
      deck.rotation.x = -Math.PI / 2 * t; skirt.rotation.x = -1.05 * t; roof.rotation.x = -Math.atan2(lip - back, rh) * t;
    };
    g.userData.follow(1);
    return g;
  }
  /** a cargo boat: the boat's hull, with an arched mat canopy over `cover` of its length. Deck: userData.deck. */
  function cargoBoat(pr, { L = 22, B = 5.6, h = 1.7, c = C.wood, cover = 0.56, at = -0.06, arch = 2.6 } = {}) {
    const g = boat(pr, { L, B, h, c }), deck = g.userData.deck, n = 6, len = L * cover, x0 = L * at;
    // the canopy: a chain of mat panels creased over from the near gunwale to the far one (a shallow barrel)
    const half = B * 0.45, th0 = 2 * Math.atan(arch / half), R = half / Math.sin(th0), q = 2 * R * Math.sin(th0 / n), pivots = [];
    let parent = G(); parent.position.set(x0, 0, half); deck.add(parent);
    for (let i = 0; i < n; i++) {
      const pv = G(); if (i) pv.position.y = q;
      pv.add(card(rectAt(0, 0, len, q + 0.03), (P) => { mat(P); for (let x = -len / 2 + 0.15; x < len / 2; x += len / 4 - 0.075) P.layer(rectAt(x, 0, 0.22, q + 0.1), shade(C.wood, -0.1)); }, pr, { back: 'mirror', folds: ['bottom', 'top'] }));
      parent.add(pv); pivots.push(pv); parent = pv;
    }
    const lune = [[-half, 0], [half, 0], ...Array.from({ length: 11 }, (_, i) => { const t = th0 - 2 * th0 * (i + 0.5) / 11; return [R * Math.sin(t), R * (Math.cos(t) - Math.cos(th0))]; })];
    const ends = [-1, 1].map((s) => { const pv = G(); pv.position.set(x0 + s * (len / 2 - 0.15), 0, 0); pv.rotation.y = s * Math.PI / 2; pv.rotation.order = 'YXZ'; deck.add(pv);
      pv.add(card(lune, (P) => { P.fill(shade(C.wood, -0.4)); P.layer(rectAt(0, 0, 1.3, arch * 0.7), shade(C.wood, -0.62)); P.layer(rectAt(0, arch * 0.72, half * 2, 0.2), C.straw); }, pr, { back: 'mirror', folds: ['bottom'] })); return pv; });
    const follow = g.userData.follow;
    g.userData.follow = (p) => {
      follow(p); const k = ss(0.3, 0.95, p);
      pivots.forEach((pv, i) => { pv.rotation.x = i ? -2 * th0 / n * k : -(Math.PI / 2 - th0 + th0 / n) * k; });
      for (const e of ends) e.rotation.x = -Math.PI / 2 * (1 - k);
    };
    g.userData.follow(1);
    return g;
  }
  // ---- round wares: staves set in a ring, so a tub or a basket is round from every side ----------------------------------
  const ring = (g, pr, r0, r1, y0, y1, n, paint, top) => {           // top(a, L): the upper edge of one stave, left to right
    const t = Math.tan(Math.PI / n) * 1.04, L = Math.hypot(r1 - r0, y1 - y0);
    for (let i = 0; i < n; i++) { const turn = G(); turn.rotation.y = i * 2 * Math.PI / n; g.add(turn);
      const m = card([[-r0 * t, 0], [r0 * t, 0], ...(top ? top(r1 * t, L) : [[r1 * t, L], [-r1 * t, L]])], (P) => paint(P, i, L), pr, { back: 'mirror', folds: [], contact: null, thickness: 0.04, edgeWidth: 0.02 });
      m.rotation.x = Math.atan2(r1 - r0, y1 - y0); m.position.set(0, y0, r0); turn.add(m); }
  };
  const disc = (g, pr, r, y, paint, n = 14) => {                       // a flat round lid, lying at height y
    const m = card(Array.from({ length: n }, (_, i) => [r * Math.sin((i + 0.5) * 2 * Math.PI / n), r * Math.cos((i + 0.5) * 2 * Math.PI / n)]), paint, pr, { folds: [], back: 'mirror', contact: null });
    m.rotation.x = -Math.PI / 2; m.position.y = y; g.add(m); return m;
  };
  const twig = (g, pr, x, y, z, a, len, c, w = 0.09) => { const m = card(rectAt(0, 0, w, len), (P) => P.fill(c), pr, { folds: [], contact: null, thickness: 0.02, edgeWidth: 0 }); m.position.set(x, y, z); m.rotation.z = a; g.add(m); };
  const weave = (base) => (P, i, L) => { P.fill(shade(base, i % 2 ? 0.05 : -0.04)); P.felt(0.5); P.draw((k) => { k.strokeStyle = shade(C.wood, -0.4); k.lineWidth = 0.07;
    for (let x = -2.4; x < 2.4; x += 0.22) stroke(k, [[x, 0], [x + 0.3, L + 0.6]]); for (let y = 0.2; y < L; y += 0.3) stroke(k, [[-2.4, y], [2.4, y]]); }); };
  /** The painted brushwood basket: wide and low, its rim loose upright twigs, heaped with reddish-brown brush. */
  function brushBasket(pr, { r = 1.8 } = {}) {
    const g = G(), h = r * 0.75, base = mix(C.wood, C.straw, 0.32), brush = shade(mix(C.wood, C.red, 0.22), -0.06);
    ring(g, pr, r * 0.68, r, 0, h, 12, weave(base), (a, L) => [[a, L], [a * 0.8, L + 0.55], [a * 0.62, L], [a * 0.2, L + 0.75], [0, L], [-a * 0.42, L + 0.5], [-a * 0.6, L], [-a * 0.86, L + 0.68], [-a, L]]);
    disc(g, pr, r * 0.96, h * 0.86, (P) => { P.fill(shade(brush, -0.3)); P.felt(0.8); }, 12);
    for (let i = 0; i < 46; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 46), x = Math.cos(a) * q * r * 0.72, z = Math.sin(a) * q * r * 0.72;
      twig(g, pr, x, h * 0.8, z, -x * 0.3 + ((i * 7) % 5 - 2) * 0.38, (1.1 - q * 0.45) * r * 0.66, shade(brush, [-0.2, -0.06, 0.06][i % 3]), 0.11); }
    return g;
  }
  /** An upright wooden tub with a round lid (the barrels on the cart); open: a slatted bucket with sticks standing in it. */
  function tub(pr, { r = 1.45, h = 2.2, open = false } = {}) {
    const g = G(), base = mix(C.straw, C.wood, 0.4);
    ring(g, pr, r * 0.9, r, 0, h, 12, (P, i, L) => { P.fill(shade(base, i % 2 ? 0.08 : -0.05)); P.felt(0.5); for (const y of [L * 0.12, L * 0.55, L * 0.86]) P.layer(rectAt(0, y, 2, 0.14), shade(C.wood, -0.3)); });
    disc(g, pr, r * 0.97, h - (open ? h * 0.3 : 0.02), (P) => { P.fill(shade(C.wood, -0.3)); if (!open) { P.layer((k) => D.ell(k, 0, 0, r * 0.82, r * 0.82), mix(C.straw, C.cream, 0.25)); P.layer((k) => D.ell(k, 0, 0, r * 0.2, r * 0.2), shade(C.wood, -0.35)); } }, 12);
    if (open) for (let i = 0; i < 11; i++) { const a = i * 2.4, x = Math.cos(a) * r * 0.55 * ((i % 3 + 1) / 3); twig(g, pr, x, h * 0.6, Math.sin(a) * r * 0.5, -x * 0.25, h * (0.8 + (i % 4) * 0.18), shade(C.straw, -0.12 - (i % 2) * 0.12)); }
    return g;
  }
  /** A round flat tray on splayed trestle legs; goods: true heaps small dark pieces on it. */
  function tray(pr, { r = 1.35, h = 1.6, goods = true } = {}) {
    const g = G();
    for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) { const leg = card([[s * r * 0.95 - 0.09, 0], [s * r * 0.95 + 0.09, 0], [s * r * 0.45 + 0.09, h], [s * r * 0.45 - 0.09, h]], (P) => P.fill(shade(C.wood, -0.1)), pr, { folds: [], back: 'mirror' }); leg.position.z = z * r; g.add(leg); }
    const rail = card(rectAt(0, h * 0.42, r * 1.4, 0.13), (P) => P.fill(C.wood), pr, { folds: [], back: 'mirror', contact: null }); rail.position.z = r * 0.5; g.add(rail);
    disc(g, pr, r, h, (P) => { P.fill(shade(C.wood, -0.28)); P.layer((k) => D.ell(k, 0, 0, r * 0.8, r * 0.8), mix(C.wood, C.straw, 0.3));
      if (goods) P.layer((k) => { for (let i = 0; i < 22; i++) { const a = i * 2.4, q = Math.sqrt(i / 22) * r * 0.68; D.ell(k, Math.cos(a) * q, Math.sin(a) * q, 0.14, 0.09); } }, mix(C.wood, C.ink, 0.45)); });
    ring(g, pr, r, r * 1.04, h - 0.04, h + 0.24, 14, (P) => P.fill(shade(C.wood, -0.3)));
    return g;
  }
  rainbowBridge.steps = bridgeSteps;
  return { house, stall, umbrella, rainbowBridge, boat, cabin, mast, rope, shed, eatery, gate, banner, hut, xieshan, tower, cargoBoat, brushBasket, tub, tray };
}
