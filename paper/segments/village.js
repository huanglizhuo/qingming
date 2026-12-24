// 2 柳林村口 (X 22700-26200 of source/scroll.png). Round 2. All positions are full-scroll px (SEGMENTS.md).
// Willows: 2-3 parallel lacy printed cards on one hinge facing the page view (yaw within 10 deg), hand-set trunks from the painting.
// Event (sedan, rider, porters, runners, bolting animal) scaled ~1.3 with the home focus band on that line.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold, imageCard } from 'papercraft/lib/paperkit-3d.js';
import { C, donkey } from '../pieces.js';
import { TURN, full } from '../kit.js';
import { inkStroke, poly, sheetCanvas, cutout, copyCard, parallelHinge, willow } from '../lib/willow.js';

const { shade, mix, rgba } = P2;
const { draw2: D } = P2;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LEVEL = -TURN;
const rectAt = (cx, y0, w, h) => P2.shape.rect(w, h).map(([x, y]) => [x + cx, y]);

function subPoly(g, pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }
  const P = a < 0 ? [...pts].reverse() : pts;
  g.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]);
  g.closePath();
}
function batch(g, polys, col, ink, print = false) {
  if (!polys || !polys.length) return;
  g.fillStyle = ink(col, print ? 'print' : undefined); g.beginPath();
  for (const p of polys) subPoly(g, p.map(([x, y]) => [x, Math.max(0.08, y)]));
  g.fill();
}
function limbPoly(x0, y0, cx, cy, x1, y1, w0, w1, n = 6) {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, mt = 1 - t;
    const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1, y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
    const dx = 2 * mt * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * mt * (cy - y0) + 2 * t * (y1 - cy), l = Math.hypot(dx, dy) || 1;
    const hw = (w0 + (w1 - w0) * t) / 2;
    L.push([x - dy / l * hw, y + dx / l * hw]); R.push([x + dy / l * hw, y - dx / l * hw]);
  }
  return [...L, ...R.reverse()];
}
function ellipsePoly(x, y, rx, ry, n = 14, rot = 0) {
  const out = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, u = Math.cos(t) * rx, v = Math.sin(t) * ry; out.push([x + u * c - v * s, y + u * s + v * c]); }
  return out;
}
function strokeSegs(g, segs, col, ink, w) {
  if (!segs.length) return;
  g.strokeStyle = ink(col, 'print'); g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
  for (const [x0, y0, x1, y1] of segs) { g.moveTo(x0, y0); g.lineTo(x1, y1); }
  g.stroke();
}
function rdpPts(pts, eps) {
  if (pts.length < 3) return pts;
  const a = pts[0], b = pts[pts.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9;
  let dmax = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], d = Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / L; if (d > dmax) { dmax = d; idx = i; } }
  if (dmax <= eps) return [a, b];
  return [...rdpPts(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdpPts(pts.slice(idx), eps)];
}
// small leafless tree: crooked thin trunk, low fork, near-level limbs carrying flat clouds of short twigs
function bareTreeDraw(g, r, x, h, { bark, twig, lw = 1, level = 0.8, upright = false }) {
  // forks five times: crooked trunk, open rounded (level < 1: flattened) crown of fine twigs, light between
  const grow = (px, py, a, len, w, depth) => {
    const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len * (depth < 4 ? level : 1);
    inkStroke(g, [[px, py], [(px + ex) / 2 + (r() - 0.5) * len * 0.35, (py + ey) / 2 + (r() - 0.5) * len * 0.25], [ex, ey]], w, w * 0.75, depth > 2 ? bark : twig);
    if (depth <= 0) return;
    const n = depth < 3 ? 3 : 2;
    for (let i = 0; i < n; i++) grow(ex, ey, a + (i - (n - 1) / 2) * (0.85 + r() * 0.35) + (r() - 0.5) * 0.8 + (1.57 - a) * 0.14, len * (0.55 + r() * 0.42), Math.max(1.5 * lw, w * 0.62), depth - 1);
  };
  if (upright) {                                        // thicket: a thin dark stem to the top, short crooked twigs up it
    let px = x, py = 0; const lean = (r() - 0.5) * 0.12;
    for (let i = 1; i <= 8; i++) {
      const nx = x + lean * h * i / 8 + (r() - 0.5) * h * 0.035, ny = h * i / 8;
      inkStroke(g, [[px, py], [nx, ny]], h * 0.032 * (1.15 - i / 10) * lw, h * 0.032 * (1.05 - i / 10) * lw, bark);
      if (i >= 4) for (const s of [-1, 1]) if (r() < 0.8) grow(nx, ny, 1.57 + s * (0.35 + r() * 0.95), h * (0.07 + r() * 0.08), h * 0.01 * lw, 2);
      px = nx; py = ny;
    }
    grow(px, py, 1.3 + r() * 0.5, h * 0.09, h * 0.01 * lw, 2);
    return;
  }
  const fy = h * (0.36 + r() * 0.12), fx = x + (r() - 0.5) * h * 0.1;
  inkStroke(g, [[x, 0], [x + (r() - 0.5) * h * 0.09, fy * 0.35], [x + (r() - 0.5) * h * 0.09, fy * 0.7], [fx, fy]], h * 0.045 * lw, h * 0.03 * lw, bark);
  grow(fx, fy, 2.25 + r() * 0.2, h * 0.21, h * 0.022 * lw, 4);
  grow(fx, fy, 0.85 + r() * 0.2, h * 0.21, h * 0.022 * lw, 4);
  grow(fx, fy, 1.45 + r() * 0.3, h * 0.2, h * 0.018 * lw, 4);
}
/** one card of bare trees [[x, height]] in painted px, origin at (0,0) */
function bareCard(K, trees, seed, tones, u = 1 / 38) {
  const box = [Math.min(...trees.map(([x, h]) => x - h * 0.75)), Math.max(...trees.map(([x, h]) => x + h * 0.75)), -4, Math.max(...trees.map(([, h]) => h * 1.2))];
  const r = P2.rng(seed);
  return cutout(K, sheetCanvas(box, Math.min(1.3, 1100 / (box[1] - box[0])), (g) => { for (const [x, h] of trees) bareTreeDraw(g, r, x, h, tones); }), box, u);
}

// wattle fence: upright brushwood, ragged tops, tied by bands (box units = 1/60 world)
function wattleCard(K, w, seed) {
  const r = P2.rng(seed), W = w * 60, box = [-W / 2 - 14, W / 2 + 14, -2, 210];
  return cutout(K, sheetCanvas(box, 1.2, (g) => {
    poly(g, [[-W / 2, 0], ...Array.from({ length: 21 }, (_, i) => [-W / 2 + i * W / 20, 112 + r() * 34]), [W / 2, 0]], '#6b5e4b');
    for (let i = 0; i < W / 4.2; i++) {
      const x = -W / 2 + r() * W, h = 135 + r() * 55, lean = (r() - 0.5) * 22;
      inkStroke(g, [[x, 2], [x + lean * 0.3 + (r() - 0.5) * 6, h * 0.55], [x + lean, h]], 4.6, 2, ['#8b7d66', '#5a4d3c', '#a3947a', '#75674f'][i % 4]);
      if (i % 3 === 0) inkStroke(g, [[x + lean * 0.6, h * 0.7], [x + lean * 0.6 + (r() - 0.5) * 34, h * 0.93]], 2.6, 2, '#6b5d48');
    }
    for (const y of [42, 108]) { const p = [[-W / 2 - 6, y], [0, y - 4], [W / 2 + 6, y + 2]]; inkStroke(g, p, 13, 13, '#4c3f30'); inkStroke(g, p.map(([a, b]) => [a, b + 2]), 4, 4, '#9a8a6c'); }
  }), box, 1 / 60);
}

function capPoly(hx, hy, rx = 0.38, h = 0.46) {
  const y = hy + 0.11;
  return [[hx - rx, y], [hx - rx * 1.06, y + h * 0.45], [hx - rx * 0.55, y + h], [hx + rx * 0.55, y + h], [hx + rx * 1.06, y + h * 0.45], [hx + rx, y]];
}

// ---- custom prints (figures, animals, props) ---------------------------------------------------------------

function drawMan(g, ink, o) {
  const top = o.top || C.blue, low = o.low || C.cream, skin = C.skin, tD = shade(top, -0.18), m = o.move || {};
  const hx = o.head[0], hy = o.head[1];
  const joint = (name, x, y, motion, draw) => motion ? ink.part(name, x, y, motion, draw) : draw();
  // one arm each may swing, pinned at its shoulder (the middle of the limb's first edge); a second one holds something
  const arms = (list, name, motion, col) => (list || []).forEach((a, i) => joint(name + i, (a[0][0] + a[a.length - 1][0]) / 2, (a[0][1] + a[a.length - 1][1]) / 2, i ? null : motion, () => batch(g, [a], col, ink)));
  if (o.packs) batch(g, o.packs, shade(C.straw, -0.14), ink);
  if (o.packsHi) batch(g, o.packsHi, shade(C.straw, 0.1), ink);
  batch(g, o.legs.map((l) => limbPoly(...l)), low, ink);
  batch(g, o.shoes.map(([x, y]) => ellipsePoly(x, y + 0.1, 0.26, 0.11, 8)), C.ink, ink);
  arms(o.armsF, 'armF', m.armF && { ...m.armF, back: true }, tD);
  batch(g, [o.body], top, ink);
  arms(o.armsN, 'armN', m.armN, shade(top, 0.05));
  if (o.belt) batch(g, [o.belt], C.ink, ink, true);
  if (!o.back) batch(g, [ellipsePoly(hx - 0.05, hy - 0.38, 0.2, 0.14, 8)], C.cream, ink, true);
  joint('head', hx, hy - 0.34, m.head, () => {
    batch(g, [ellipsePoly(hx - 0.04, hy - 0.36, 0.19, 0.22, 8), ellipsePoly(hx, hy, 0.35, 0.4, 14)], skin, ink);
    batch(g, o.hat, o.hatCol || C.ink, ink);
    strokeSegs(g, [[hx - 0.1, hy + 0.02, hx - 0.02, hy + 0.05], [hx + 0.1, hy + 0.02, hx + 0.18, hy + 0.05]], C.ink, ink, 0.06);
    if (o.mouth) batch(g, [ellipsePoly(hx + 0.12, hy - 0.16, 0.09, 0.08, 8)], '#7a3327', ink, true);
    if (o.face === 'beard') batch(g, [[[hx - 0.1, hy - 0.2], [hx + 0.3, hy - 0.2], [hx + 0.16, hy - 0.52]]], '#5a4a40', ink);
    else if (o.face) strokeSegs(g, [[hx - 0.02, hy - 0.2, hx + 0.12, hy - 0.11], [hx + 0.12, hy - 0.11, hx + 0.26, hy - 0.2]], '#3a2c24', ink, 0.05);
  });
  batch(g, o.strawHat || [], C.straw, ink);
  // a pole crossing the nodding head stays in front of it
  if (o.staff) joint('staff', 0, 0, m.head && { deg: 0 }, () => batch(g, o.staff, shade(C.wood, -0.12), ink));
  if (o.bundle) { batch(g, o.bundle, '#666159', ink); batch(g, o.bundleHi || [], shade('#666159', 0.22), ink); }
}
const NOD = { deg: 4, hz: 0.25, kind: 'now' };

function runnerArt(vr, flip) {
  const body = [[-0.45, 1.32], [0.55, 1.36], [0.98, 2.38], [0.48, 2.65], [-0.2, 2.5], [-0.58, 1.95]];
  const legs = vr === 1 ? [[-0.05, 1.4, -1.0, 1.35, -1.55, 0.85, 0.56, 0.3], [0.1, 1.4, 0.85, 1.2, 0.78, 0.08, 0.56, 0.3]]
    : vr === 2 ? [[0.0, 1.4, -0.7, 0.95, -0.92, 0.08, 0.56, 0.3], [0.1, 1.4, 1.08, 1.55, 0.62, 0.52, 0.56, 0.3]]
      : [[0.0, 1.4, -0.88, 1.12, -1.38, 0.16, 0.56, 0.3], [0.05, 1.4, 0.98, 1.02, 1.18, 0.08, 0.56, 0.3]];
  const armsF = [limbPoly(0.44, 2.4, 1.12, 1.98, 1.85, 2.26, 0.48, 0.3)];
  const armsN = [vr === 1 ? limbPoly(0.25, 2.4, -0.6, 2.55, -1.05, 2.1, 0.5, 0.32) : limbPoly(0.3, 2.4, 0.92, 1.84, 1.58, 2.06, 0.52, 0.32)];
  const hx = 0.8, hy = 2.7, hat = [capPoly(hx, hy, 0.38, 0.44), ellipsePoly(hx - 0.3, hy + 0.08, 0.2, 0.24, 10)];
  let extraHat = [], extraArm = [], tie = [];
  if (vr === 1) {
    extraArm = [limbPoly(0.38, 2.42, 0.92, 2.88, 1.18, 3.15, 0.44, 0.28)];
    extraHat = [ellipsePoly(0.05, 3.85, 0.64, 0.25, 14, -0.12), ellipsePoly(0.02, 4.0, 0.34, 0.2, 12)];
    tie = [[[0.62, 3.02], [0.84, 3.04], [0.16, 3.74], [-0.02, 3.74]]];
  }
  return P2.drawnPiece((g, ink) => {
    g.save(); if (flip) g.scale(-1, 1);
    drawMan(g, ink, { top: [C.blue, shade(C.ochre, 0.1), C.cream][vr % 3], low: vr === 1 ? C.tile : C.cream, body, legs, shoes: legs.map((l) => [l[4], l[5]]), hat,
      armsF: [...armsF, ...extraArm], armsN, head: [hx, hy], mouth: true, move: { armF: { deg: 9, hz: 1.4 }, armN: { deg: 9, hz: 1.4, lag: 0.5 }, head: NOD }, belt: [[-0.4, 1.6], [0.62, 1.65], [0.62, 1.8], [-0.4, 1.75]], strawHat: extraHat });
    if (tie.length) batch(g, tie, shade(C.straw, -0.25), ink);
    g.restore();
  }, { w: 6.6, h: vr === 1 ? 5.0 : 4.4, res: 64, name: 'runner', rock: { deg: 1.8, hz: 1.4 } });
}

function packmanArt(vr, flip) {
  if (vr === 0) {
    const body = [[-0.54, 1.42], [0.54, 1.42], [0.58, 2.56], [0.32, 2.86], [-0.32, 2.86], [-0.58, 2.5]];
    const legs = [[-0.2, 1.45, -0.34, 0.85, -0.46, 0.1, 0.52, 0.3], [0.2, 1.45, 0.5, 0.85, 0.66, 0.1, 0.52, 0.3]];
    const staff = [limbPoly(1.05, 0.05, 0.94, 1.4, 0.86, 2.75, 0.15, 0.13, 4)];
    return P2.drawnPiece((g, ink) => {
      g.save(); if (flip) g.scale(-1, 1);
      drawMan(g, ink, { top: mix(C.tile, C.cream, 0.45), low: C.cream, body, legs, shoes: legs.map((l) => [l[4], l[5]]), head: [0.24, 3.14],
        hat: [capPoly(0.22, 3.14, 0.37, 0.44), ellipsePoly(-0.02, 3.2, 0.2, 0.22, 10)], armsF: [limbPoly(0.36, 2.52, 0.9, 2.1, 0.92, 1.76, 0.48, 0.3)],
        armsN: [limbPoly(-0.36, 2.5, -0.62, 1.95, -0.52, 1.48, 0.48, 0.3)], staff,
        packs: [ellipsePoly(-0.58, 2.38, 0.58, 0.86, 14, 0.12), ellipsePoly(-0.42, 3.05, 0.42, 0.3, 12)],
        packsHi: [ellipsePoly(-0.6, 2.5, 0.38, 0.62, 12, 0.12)], ropes: [[-1.0, 2.0, -0.1, 2.9]], move: { armN: { deg: 7, hz: 0.8 }, head: NOD }, face: 'mo' });
      strokeSegs(g, [[-0.98, 2.1, -0.15, 2.85], [-1.02, 2.6, -0.15, 2.2]], shade(C.wood, -0.15), ink, 0.08);
      g.restore();
    }, { w: 5.4, h: 4.8, res: 64, name: 'pack traveller', rock: { deg: 1.4, hz: 0.8 } });
  }
  const body = [[-0.52, 1.32], [0.64, 1.28], [0.98, 2.26], [0.42, 2.66], [-0.38, 2.52], [-0.7, 1.85]];
  const legs = [[-0.2, 1.36, -0.4, 0.8, -0.44, 0.1, 0.52, 0.3], [0.22, 1.36, 0.56, 0.8, 0.76, 0.1, 0.52, 0.3]];
  const staff = [limbPoly(0.95, 1.72, -0.2, 3.0, -1.45, 4.22, 0.16, 0.13, 4)];
  return P2.drawnPiece((g, ink) => {
    g.save(); if (flip) g.scale(-1, 1);
    drawMan(g, ink, { top: mix(C.cream, C.ochre, 0.4), low: C.cream, body, legs, shoes: legs.map((l) => [l[4], l[5]]), head: [0.64, 2.92], hat: [capPoly(0.62, 2.92, 0.37, 0.43)],
      armsF: [limbPoly(0.62, 2.32, 1.1, 2.02, 1.14, 1.7, 0.48, 0.3)], armsN: [limbPoly(0.32, 2.34, 0.74, 1.88, 0.98, 1.64, 0.5, 0.3)], staff,
      packs: [ellipsePoly(-0.48, 2.68, 0.82, 0.66, 14, 0.35)], packsHi: [ellipsePoly(-0.54, 2.85, 0.58, 0.42, 12, 0.35)], move: { head: NOD }, face: 'beard' });
    g.restore();
  }, { w: 6.0, h: 5.5, res: 64, name: 'hunched bundle man', rock: { deg: 1.3, hz: 0.7 } });
}

function porterArt(flip) {
  const body = [[-0.54, 1.4], [0.54, 1.4], [0.68, 2.5], [0.26, 2.74], [-0.42, 2.64], [-0.64, 2.0]];
  const legs = [[-0.18, 1.42, -0.62, 0.85, -0.94, 0.1, 0.54, 0.3], [0.18, 1.42, 0.72, 0.8, 1.28, 0.1, 0.54, 0.3]];
  const pole = [limbPoly(1.02, 2.9, -0.2, 3.3, -1.65, 3.95, 0.13, 0.11, 4)];
  return P2.drawnPiece((g, ink) => {
    g.save(); if (flip) g.scale(-1, 1);
    drawMan(g, ink, { top: C.blue, low: C.tile, body, legs, shoes: legs.map((l) => [l[4], l[5]]), head: [0.34, 2.94], hat: [capPoly(0.33, 2.94, 0.38, 0.44)],
      armsF: [limbPoly(0.34, 2.46, 1.08, 2.0, 1.42, 1.76, 0.48, 0.3)], armsN: [limbPoly(0.12, 2.46, 0.58, 2.86, 1.02, 2.92, 0.46, 0.3)],
      staff: pole, bundle: [[[-0.02, 1.72], [0.4, 1.95], [1.2, 1.88], [1.72, 1.5], [1.62, 1.05], [0.95, 0.95], [0.2, 1.2]]], bundleHi: [[[-0.02, 1.72], [0.4, 1.95], [0.6, 1.68], [0.2, 1.45]]], mouth: true, move: { armF: { deg: 6, hz: 0.8 }, head: NOD } });
    g.restore();
  }, { w: 6.8, h: 5.5, res: 64, name: 'porter with pole', rock: { deg: 1.2, hz: 0.8 } });
}

function bearerArt(flip, br) {
  const grip = br ? 1.99 : 2.4;
  const body = [[-0.52, 1.4], [0.52, 1.4], [0.58, 2.46], [0.3, 2.7], [-0.32, 2.7], [-0.58, 2.42]];
  const legs = [[-0.2, 1.45, -0.36, 0.82, -0.48, 0.1, 0.54, 0.3], [0.2, 1.45, 0.44, 0.85, 0.58, 0.1, 0.54, 0.3]];
  return P2.drawnPiece((g, ink) => {
    g.save(); if (flip) g.scale(-1, 1);
    drawMan(g, ink, { top: br ? C.ochre : C.blue, low: C.cream, body, legs, shoes: legs.map((l) => [l[4], l[5]]), head: [0.06, 2.96],
      hat: [capPoly(0.05, 2.96, 0.38, 0.44), ellipsePoly(-0.18, 3.02, 0.2, 0.22, 10)], armsF: [limbPoly(0.34, 2.42, 0.82, grip - 0.45, 0.52, grip, 0.48, 0.3)],
      armsN: [limbPoly(-0.3, 2.4, -0.5, 1.98, 0.22, 1.78, 0.48, 0.3)], belt: [[-0.5, 1.56], [0.52, 1.56], [0.52, 1.72], [-0.5, 1.72]], move: { head: NOD }, face: br ? null : 'mo' });
    g.restore();
  }, { w: 4.2, h: 4.6, res: 64, name: 'sedan bearer', rock: { deg: 0.6, hz: 0.8 } });
}

// Roof willow branches: irregular woody twigs with small leaves, not a fan.
function riderHatArt(flip) {
  const coat = '#76665a', dark = shade(coat, -0.3), mane = '#4c3f35';
  return P2.drawnPiece((g, ink) => {
    g.save(); if (flip) g.scale(-1, 1);
    const legs = [[-0.95, 2.05, -1.28, 1.2, -1.1, 0.12, 0.36, 0.22], [-0.65, 2.0, -0.62, 1.15, -0.75, 0.1, 0.32, 0.2], [0.85, 2.05, 1.15, 1.2, 1.42, 0.1, 0.34, 0.2], [1.0, 2.1, 1.35, 1.3, 1.18, 0.12, 0.36, 0.22]];
    batch(g, legs.map((l) => limbPoly(...l)), dark, ink);
    ink.part('tail', -1.3, 2.22, { deg: 11, hz: 0.7, kind: 'now', back: true }, () => batch(g, [limbPoly(-1.25, 2.27, -1.85, 1.8, -2.0, 0.95, 0.3, 0.12)], mane, ink));
    batch(g, [ellipsePoly(0, 2.15, 1.45, 0.62, 18), ellipsePoly(-0.85, 2.25, 0.72, 0.64, 12)], coat, ink);
    ink.part('horsehead', 0.95, 2.45, { deg: 3, hz: 0.2, kind: 'dip' }, () => {
      batch(g, [limbPoly(0.85, 2.35, 1.3, 3.1, 1.62, 3.65, 0.86, 0.44, 5), ellipsePoly(1.92, 3.55, 0.55, 0.26, 12, -0.55)], coat, ink);
      batch(g, [limbPoly(0.75, 2.7, 1.05, 3.4, 1.55, 3.85, 0.2, 0.28)], mane, ink);
      batch(g, [ellipsePoly(1.92, 3.62, 0.06, 0.06, 6)], C.ink, ink, true);
      strokeSegs(g, [[1.05, 3.1, 1.95, 3.42]], shade(C.wood, -0.2), ink, 0.06);
    });
    batch(g, [[[-0.78, 2.68], [0.48, 2.68], [0.62, 1.68], [-0.9, 1.68]]], mix(C.straw, C.wood, 0.5), ink);
    batch(g, [limbPoly(0.02, 2.55, 0.42, 2.3, 0.62, 1.82, 0.34, 0.24)], C.cream, ink);
    batch(g, [[[-0.36, 2.45], [0.32, 2.45], [0.42, 3.52], [0.1, 3.78], [-0.24, 3.68]]], mix(C.ochre, C.cream, 0.35), ink);
    ink.part('reinarm', 0, 0, { deg: 0 }, () => batch(g, [limbPoly(0.24, 3.5, 0.72, 3.15, 1.05, 3.1, 0.3, 0.2)], C.ochre, ink));
    ink.part('head', 0.1, 3.75, NOD, () => {
      batch(g, [ellipsePoly(0.1, 4.0, 0.28, 0.32, 12), ellipsePoly(0.08, 4.22, 0.78, 0.17, 18), ellipsePoly(0.1, 4.32, 0.3, 0.15, 12)], C.straw, ink);
      batch(g, [ellipsePoly(0.1, 4.03, 0.3, 0.12, 10)], C.ink, ink, true);
    });
    g.restore();
  }, { w: 7.2, h: 5.6, res: 56, name: 'wide-hat rider', rock: { deg: 0.5, hz: 0.3 } });
}

function branchSprayArt(seed) {
  const r = P2.rng(seed), limbs = [], leaves = [], buds = [];
  for (let i = 0; i < 10; i++) {
    const a = 0.3 + i * 0.26 + (r() - 0.5) * 0.14, L = 1.55 + r() * 0.75, bx = (r() - 0.5) * 0.35;
    const tx = bx + Math.cos(a) * L, ty = Math.sin(a) * L + 0.35;
    limbs.push(limbPoly(bx, 0, (bx + tx) * 0.5, ty * 0.42, tx, ty, 0.16, 0.09, 5));
    for (const t of [0.4, 0.62, 0.82, 0.96]) {
      const x = bx + (tx - bx) * t, y = ty * t + 0.2 * (1 - t);
      leaves.push(ellipsePoly(x + 0.2, y + 0.08, 0.24, 0.075, 8, 0.55), ellipsePoly(x - 0.2, y + 0.12, 0.24, 0.075, 8, -0.55));
      buds.push(ellipsePoly(tx, ty, 0.1, 0.08, 7));
    }
  }
  return P2.drawnPiece((g, ink) => {
    batch(g, limbs, C.bark, ink);
    batch(g, leaves, '#7d895c', ink);
    batch(g, buds, '#d5d39f', ink, true);
  }, { w: 6.8, h: 3.8, res: 64, name: 'roof willow branches' });
}

function lyingOxArt(flip) {   // seen from behind: rounded haunch, folded legs, neck rising to a head turned right
  const bodyCol = '#5d4f44', bodyD = shade(bodyCol, -0.22);
  return P2.drawnPiece((g, ink) => {
    g.save(); if (flip) g.scale(-1, 1);
    batch(g, [limbPoly(0.55, 1.3, 1.05, 1.8, 1.15, 2.35, 1.0, 0.55)], bodyD, ink);
    batch(g, [[[-1.25, 0.05], [-1.5, 0.8], [-1.4, 1.75], [-0.9, 2.35], [-0.2, 2.5], [0.45, 2.25], [0.95, 1.65], [1.15, 0.8], [0.95, 0.05]]], bodyCol, ink);
    batch(g, [limbPoly(-1.2, 0.5, -0.5, 0.22, 0.2, 0.14, 0.5, 0.24), limbPoly(0.55, 0.6, 0.95, 0.25, 1.65, 0.14, 0.5, 0.24)], bodyD, ink);
    ink.part('head', 1.0, 2.45, { deg: 5, hz: 0.22, kind: 'now' }, () => {
      batch(g, [limbPoly(1.0, 2.65, 0.65, 2.8, 0.7, 3.25, 0.2, 0.06), limbPoly(1.35, 2.7, 1.65, 2.95, 1.45, 3.3, 0.2, 0.06)], C.cream, ink);
      batch(g, [ellipsePoly(0.82, 2.45, 0.28, 0.13, 10, -0.4), ellipsePoly(1.25, 2.45, 0.46, 0.38, 14, -0.2), limbPoly(1.45, 2.45, 1.75, 2.35, 2.0, 2.3, 0.44, 0.3)], bodyD, ink);
      batch(g, [ellipsePoly(1.98, 2.3, 0.12, 0.13, 10), ellipsePoly(1.35, 2.54, 0.06, 0.06, 8)], C.ink, ink, true);
    });
    // soft lines only: the spine down the back, the round of the haunch, the tail
    strokeSegs(g, [[-0.1, 2.46, -0.3, 2.0], [-0.3, 2.0, -0.38, 1.4], [-0.38, 1.4, -0.3, 0.9], [-1.3, 1.45, -0.95, 1.55], [-0.95, 1.55, -0.65, 1.3], [-0.65, 1.3, -0.55, 0.85], [-0.55, 0.85, -0.7, 0.4]], bodyD, ink, 0.08);
    strokeSegs(g, [[-1.42, 1.3, -1.85, 0.7], [-1.85, 0.7, -1.6, 0.2], [-1.6, 0.2, -1.2, 0.3]], C.ink, ink, 0.09);
    g.restore();
  }, { w: 6.2, h: 3.6, res: 64, name: 'lying ox', rock: { deg: 0.3, hz: 0.18 } });
}

function standingOxArt(flip) {   // pale, standing three-quarters toward us: head low in front, barrel and rump behind
  const hide = '#cbb380', dark = shade(hide, -0.22), lite = mix(hide, C.cream, 0.4);
  return P2.drawnPiece((g, ink) => {
    g.save(); if (flip) g.scale(-1, 1);
    batch(g, [limbPoly(0.55, 1.6, 0.62, 1.0, 0.6, 0.45, 0.36, 0.22), limbPoly(1.15, 1.7, 1.25, 1.05, 1.18, 0.4, 0.4, 0.22)], dark, ink);
    batch(g, [ellipsePoly(0.2, 1.75, 1.2, 0.88, 18, 0.25), ellipsePoly(0.75, 2.05, 0.75, 0.66, 14)], hide, ink);
    batch(g, [limbPoly(-0.95, 1.4, -0.98, 0.75, -1.02, 0.08, 0.46, 0.26), limbPoly(0.0, 1.35, 0.05, 0.75, 0.08, 0.08, 0.44, 0.26)], hide, ink);
    batch(g, [ellipsePoly(-0.45, 1.5, 0.68, 0.72, 16)], lite, ink);
    ink.part('head', -0.57, 1.8, { deg: 5, hz: 0.2, kind: 'now' }, () => {
      batch(g, [limbPoly(-0.88, 1.92, -1.35, 2.02, -1.3, 2.45, 0.2, 0.06), limbPoly(-0.25, 1.92, 0.22, 2.02, 0.17, 2.45, 0.2, 0.06)], C.cream, ink);
      batch(g, [ellipsePoly(-1.08, 1.68, 0.3, 0.13, 10, 0.35), ellipsePoly(-0.05, 1.68, 0.3, 0.13, 10, -0.35)], dark, ink);
      batch(g, [[[-0.95, 1.85], [-0.72, 2.0], [-0.42, 2.0], [-0.18, 1.85], [-0.3, 1.2], [-0.35, 0.82], [-0.8, 0.82], [-0.84, 1.2]]], hide, ink);
      batch(g, [ellipsePoly(-0.57, 0.86, 0.29, 0.2, 12)], lite, ink);
      batch(g, [ellipsePoly(-0.76, 1.55, 0.07, 0.06, 8), ellipsePoly(-0.37, 1.55, 0.07, 0.06, 8), ellipsePoly(-0.67, 0.84, 0.05, 0.05, 8), ellipsePoly(-0.47, 0.84, 0.05, 0.05, 8)], C.ink, ink, true);
    });
    batch(g, [ellipsePoly(-1.02, 0.08, 0.18, 0.09, 8), ellipsePoly(0.08, 0.08, 0.18, 0.09, 8)], C.ink, ink, true);
    g.restore();
  }, { w: 6.0, h: 3.2, res: 64, name: 'yellow ox', rock: { deg: 0.3, hz: 0.18 } });
}

// the man behind the near willows: bearded, in profile facing left, forearms folded before him, a twig at his head
function beardManArt() {
  const robe = mix(C.cream, C.straw, 0.35), skin = '#e3c39c';
  return P2.drawnPiece((g, ink) => {
    batch(g, [limbPoly(-0.1, 1.2, -0.15, 0.6, -0.2, 0.08, 0.34, 0.24), limbPoly(0.35, 1.2, 0.4, 0.6, 0.45, 0.08, 0.34, 0.24)], shade(robe, -0.2), ink);
    batch(g, [[[-0.35, 1.1], [-0.5, 2.0], [-0.3, 2.75], [0.2, 2.9], [0.65, 2.55], [0.85, 1.8], [0.9, 1.1]]], robe, ink);
    batch(g, [limbPoly(0.25, 2.55, -0.05, 1.9, -0.95, 2.05, 0.6, 0.38), limbPoly(-0.3, 2.05, -0.6, 1.85, -1.0, 1.85, 0.34, 0.24)], shade(robe, -0.08), ink);
    batch(g, [ellipsePoly(-1.08, 2.02, 0.17, 0.12, 8)], skin, ink);
    ink.part('head', -0.05, 2.85, NOD, () => {
      batch(g, [ellipsePoly(-0.1, 3.15, 0.4, 0.45, 16)], skin, ink);
      batch(g, [[[-0.5, 3.05], [-0.62, 2.62], [-0.3, 2.72], [0.02, 2.82]]], '#4a3e34', ink);
      batch(g, [ellipsePoly(0.05, 3.45, 0.42, 0.24, 14, -0.2), ellipsePoly(0.3, 3.25, 0.22, 0.3, 10), ellipsePoly(0.12, 3.68, 0.17, 0.15, 10)], '#3a302a', ink);
      batch(g, [ellipsePoly(-0.3, 3.18, 0.05, 0.05, 8)], C.ink, ink, true);
    });
    batch(g, [limbPoly(0.65, 2.3, 0.6, 2.9, 0.6, 3.5, 0.13, 0.11), limbPoly(0.6, 3.5, 0.85, 3.8, 0.75, 4.3, 0.11, 0.05), limbPoly(0.6, 3.6, 0.5, 3.8, 0.4, 4.1, 0.09, 0.04)], shade(C.wood, -0.25), ink);
  }, { w: 3.2, h: 4.6, res: 64, name: 'bearded man', rock: { deg: 0.6, hz: 0.2 } });
}

function runawayArt(flip) {
  const coat = '#5f5247', dark = shade(coat, -0.22);
  const legs = [[0.8, 1.0, 1.35, 0.72, 1.75, 0.32, 0.38, 0.22], [0.62, 1.0, 1.05, 0.5, 1.25, 0.1, 0.38, 0.22], [-0.8, 1.0, -1.35, 0.58, -1.8, 0.38, 0.4, 0.22], [-0.6, 1.0, -1.05, 0.4, -1.28, 0.1, 0.4, 0.22]];
  return P2.drawnPiece((g, ink) => {
    g.save(); if (flip) g.scale(-1, 1);
    ink.part('tail', -1.18, 1.27, { deg: 14, hz: 1.4, back: true }, () => batch(g, [limbPoly(-1.1, 1.24, -1.6, 1.55, -1.95, 1.42, 0.26, 0.12)], dark, ink));
    batch(g, legs.map((l) => limbPoly(...l)), dark, ink);
    batch(g, [ellipsePoly(0, 1.15, 1.32, 0.5, 16), ellipsePoly(-0.68, 1.2, 0.62, 0.5, 12), limbPoly(0.95, 1.25, 1.48, 1.34, 1.82, 1.14, 0.72, 0.46), ellipsePoly(2.0, 1.1, 0.45, 0.28, 12, -0.25)], coat, ink);
    ink.part('ears', 1.81, 1.34, { deg: 9, hz: 1.4, kind: 'now' }, () => batch(g, [limbPoly(1.72, 1.32, 1.62, 1.64, 1.56, 1.8, 0.22, 0.09), limbPoly(1.9, 1.34, 1.9, 1.68, 1.92, 1.82, 0.22, 0.09)], dark, ink));
    batch(g, [ellipsePoly(0.05, 1.38, 0.95, 0.22, 12)], shade(coat, 0.2), ink);
    batch(g, [ellipsePoly(2.14, 1.15, 0.06, 0.06, 8)], C.ink, ink, true);
    g.restore();
  }, { w: 6.6, h: 2.9, res: 64, name: 'bolting donkey', rock: { deg: 1.2, hz: 1.6 } });
}

// Loop-free trees: child limbs stay in disjoint angular slices and meet only at their parent tip, so no closed
// loop ever leaves an uncut patch of solid card inside a crown.
function rollerArt() {
  // as painted: a pointed open trough, a rounded slab leaning behind it, a stone wheel at the right end
  const stone = mix('#a8a296', C.ochre, 0.3);
  return P2.drawnPiece((g, ink) => {
    batch(g, [[[-0.15, 0.6], [0.1, 1.2], [0.5, 1.33], [1.0, 1.3], [1.5, 1.0], [1.55, 0.55], [0.9, 0.3]]], shade(stone, -0.08), ink);        // the slab
    batch(g, [[[-1.75, 1.3], [-0.95, 1.36], [-0.2, 0.95], [0.9, 0.55], [0.55, 0.15], [-0.1, 0.0], [-1.2, 0.45]]], stone, ink);             // the trough
    batch(g, [[[-1.62, 1.24], [-0.98, 1.27], [-0.25, 0.85], [0.66, 0.53], [-0.2, 0.55], [-1.1, 0.85]]], shade(stone, -0.22), ink);           // its open top
    batch(g, [ellipsePoly(1.28, 0.4, 0.42, 0.4, 18)], mix(stone, C.cream, 0.3), ink);
    batch(g, [ellipsePoly(1.28, 0.4, 0.09, 0.09, 10)], shade(stone, -0.4), ink);
  }, { w: 4.0, h: 3.2, res: 64, name: 'trough' });
}

function urnArt() {
  return P2.drawnPiece((g, ink) => {
    const pot = [[-0.42, 0], [0.42, 0], [0.62, 0.32], [0.66, 0.75], [0.45, 1.05], [0.26, 1.12], [-0.26, 1.12], [-0.45, 1.05], [-0.66, 0.75], [-0.62, 0.32]];
    batch(g, [pot], '#b89b74', ink);
    batch(g, [ellipsePoly(-0.12, 0.65, 0.36, 0.32, 12), ellipsePoly(0, 1.2, 0.34, 0.1, 12), [[-0.1, 1.2], [0.1, 1.2], [0.08, 1.36], [-0.08, 1.36]]], shade('#b89b74', 0.2), ink);
    batch(g, [rectAt(0, 0.95, 0.98, 0.12)], shade(C.wood, -0.1), ink);
  }, { w: 2.2, h: 2.1, res: 64, name: 'clay urn' });
}

function trayArt() {
  return P2.drawnPiece((g, ink) => {
    batch(g, [[[-0.45, 0], [0.45, 0], [0.2, 0.2], [0.14, 0.62], [-0.14, 0.62], [-0.2, 0.2]]], shade(C.wood, -0.05), ink);
    batch(g, [[[-1.1, 0.58], [1.1, 0.58], [1.18, 0.78], [0.95, 0.95], [-0.95, 0.95], [-1.18, 0.78]]], shade(C.straw, -0.18), ink);
    batch(g, [ellipsePoly(0, 0.92, 1.02, 0.15, 16)], shade(C.straw, 0.08), ink);
    strokeSegs(g, [[-0.8, 0.93, 0.8, 0.93]], shade(C.wood, -0.1), ink, 0.06);
  }, { w: 3.0, h: 1.7, res: 64, name: 'round tray on stand' });
}

function postArt() {
  return P2.drawnPiece((g, ink) => {
    const post = [[-0.24, 0], [0.24, 0], [0.22, 3.7], [0.5, 4.25], [0.2, 4.32], [0.0, 4.15], [-0.45, 4.38], [-0.6, 4.2], [-0.25, 3.7]];
    batch(g, [post, limbPoly(0, 2.8, -0.65, 3.05, -1.0, 3.45, 0.28, 0.2), limbPoly(0, 1.6, 0.5, 1.6, 0.85, 1.55, 0.22, 0.18)], shade(C.wood, -0.08), ink);
    batch(g, [limbPoly(-0.12, 0.1, -0.12, 2.0, -0.1, 3.8, 0.12, 0.1)], shade(C.wood, 0.18), ink);
    strokeSegs(g, [[-0.22, 0.6, 0.22, 0.6], [-0.22, 2.2, 0.22, 2.2], [-0.22, 3.3, 0.22, 3.3]], shade(C.wood, -0.35), ink, 0.08);
  }, { w: 3.2, h: 5.3, res: 64, name: 'cut post' });
}

function rockArt() {
  return P2.drawnPiece((g, ink) => {
    batch(g, [[[-1.05, 0], [1.05, 0], [1.0, 0.45], [0.65, 1.05], [0.15, 1.3], [-0.6, 1.2], [-1.05, 0.55]]], '#a89f8d', ink);
    batch(g, [[[-0.95, 0.45], [-0.55, 1.08], [0.15, 1.2], [0.5, 0.95], [-0.1, 0.62]]], '#c9c0ac', ink);
    batch(g, [[[-1.0, 0.02], [1.0, 0.02], [0.8, 0.22], [-0.8, 0.2]]], '#7e7566', ink);
  }, { w: 3.0, h: 2.1, res: 64, name: 'mound rock' });
}


// country.js brushed straw thatch (strands in 4 passes, lip 0, no triangles)
const STRAW = mix(C.straw, '#8f7d62', 0.58), STRAW_PALE = mix(C.straw, '#b3a17d', 0.52);
const thatchPaint = (col = STRAW) => (P) => {
  const b = P.box;
  P.gradient(shade(col, -0.08), shade(col, -0.26), 0.3); P.felt(0.7);
  for (let pass = 0; pass < 4; pass++) {
    const tone = [0.1, -0.02, -0.14, 0.16][pass];
    P.layer((g) => {
      g.lineCap = 'round'; g.lineWidth = pass === 3 ? 0.05 : 0.085; g.beginPath();
      for (let i = 0; i < 95; i++) {
        const u = (i * 0.618034 + pass * 0.23) % 1, v = (i * 0.381966 + pass * 0.41) % 1;
        const x = b.x0 - 0.1 + u * (b.w + 0.2), y = b.y0 + v * (b.h + 0.4), len = 0.42 + (i % 3) * 0.14;
        g.moveTo(x, Math.min(b.y1 + 0.1, y + len)); g.quadraticCurveTo(x + 0.03, y + len * 0.5, x + 0.06, Math.max(b.y0 - 0.05, y));
      }
      g.stroke();
    }, pass === 3 ? mix(col, C.cream, 0.35) : shade(col, tone), { depth: 0.45, lip: 0, rim: 0, shadow: 0.3 });
  }
  P.layer(rectAt(0, b.y0, b.w, 0.2), shade(col, -0.32), { depth: 0.3, lip: 0, rim: 0 });
};

function tilePaint(c, course = 0.5) {
  const PITCH = 0.48;
  const base = c;
  return (P) => {
    const b = P.box, n = Math.floor((b.w / 2 - 0.25) / PITCH), rows = Math.ceil(b.h / course);
    P.gradient(shade(base, -0.06), shade(base, -0.22), 0); P.felt(0.5);
    P.layer((g) => { for (let i = -n; i <= n; i++) for (let k = 0; k < rows; k++) { g.fillStyle = shade(base, 0.04 * (P.r() - 0.5)); g.beginPath(); g.roundRect(i * PITCH - 0.14, b.y0 + k * course + 0.03, 0.28, course - 0.03, 0.05); g.fill(); } }, base, { depth: 0.55 });
    P.layer(rectAt(0, b.y0, b.w, 0.15), shade(base, -0.25));
    P.layer((g) => { for (let i = -n; i <= n; i++) D.ell(g, i * PITCH, b.y0 + 0.2, 0.12, 0.11); }, mix(base, C.cream, 0.2), { depth: 0.4 });
  };
}
const WOOD_WALL = mix(C.wood, C.tile, 0.42), WOOD_PLANK = mix(C.wood, C.plaster, 0.28);
function woodWallPaint(w, wh) {
  return (P) => {
    P.gradient(WOOD_PLANK, shade(WOOD_WALL, -0.1), 0.5); P.felt();
    for (let y = 0.45; y < wh - 0.4; y += 0.38) P.layer(rectAt(0, y, w, 0.05), shade(WOOD_WALL, -0.16), { depth: 0.3, lip: 0 });
    for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) P.layer(rectAt(x, 0, 0.22, wh), shade(WOOD_WALL, -0.22), { depth: 0.5, lip: 0.3 });
    P.layer(rectAt(0, wh - 0.28, w, 0.24), shade(WOOD_WALL, -0.18));
  };
}
function gableWoodPaint(wh) {
  return (P) => {
    const b = P.box, cx = (b.x0 + b.x1) / 2;
    P.gradient(WOOD_PLANK, WOOD_WALL, 0.5); P.felt();
    P.layer(rectAt(cx, 0, 0.24, b.h - 0.2), shade(WOOD_WALL, -0.2), { depth: 0.4, lip: 0 });
    for (const s of [-1, 1]) P.layer([[cx, b.y1 - 0.3], [cx + s * (b.w * 0.4), wh], [cx + s * (b.w * 0.4), wh + 0.18], [cx, b.y1 - 0.12]], shade(WOOD_WALL, -0.2), { depth: 0.4, lip: 0 });
    P.layer(rectAt(cx, wh - 0.2, b.w * 0.9, 0.2), shade(WOOD_WALL, -0.18), { depth: 0.4, lip: 0 });
  };
}
// pieces.donkey paints its saddle blanket in full red: repaint it dull here (halter too)
const dullRed = ([pts, paint]) => [pts, (P) => {
  const parts = P.parts;
  P.parts = (draw, o) => parts.call(P, (g, ink) => draw(g, (c, how) => ink(c === C.red ? mix(C.tile, C.ochre, 0.5) : c, how)), o);
  paint(P); P.parts = parts;
}];
const farmMudFront = (w, wh) => (P) => {
  P.gradient(mix(C.plaster, C.ochre, 0.2), mix(C.plaster, C.ochre, 0.36), 0.7); P.felt();
  P.layer(rectAt(0, 0, w, 0.28), mix(C.ochre, C.straw, 0.35), { depth: 0.3, lip: 0 });
  P.layer(rectAt(-w * 0.14, 0.02, 1.5, Math.min(2.1, wh - 0.2)), mix(C.ink, C.tile, 0.4), { depth: 0.5, lip: 0 });
  for (const y of [0.8, 1.25, 1.7]) P.layer(rectAt(-w * 0.33, y, 1.5, 0.12), mix(C.wood, C.tile, 0.5), { depth: 0.3, lip: 0 });   // shelves left of the door; plain plaster to its right
  for (const x of [-w / 2 + 0.15, -w * 0.14 - 0.9, -w * 0.14 + 0.9, w / 2 - 0.15]) P.layer(rectAt(x, 0, 0.2, wh), mix(C.wood, C.tile, 0.45), { depth: 0.3, lip: 0 });
  P.layer(rectAt(0, wh - 0.2, w, 0.2), mix(C.wood, C.tile, 0.4), { depth: 0.3, lip: 0 });
};

// long flat sweeping earth bank: ends taper to nothing, torn uneven upper edge, pale foot melting into the ground print,
// a few dark dry-brush streaks, no even outline
function sweepBankPts(w, h, k) {
  const r = P2.rng(4400 + k * 97), pts = [[-w / 2, 0]], n = 72;
  const prof = (u) => h * Math.pow(Math.sin(Math.PI * u), 0.6) * (0.74 + 0.17 * Math.sin(u * 8 + k * 1.7) + 0.11 * Math.sin(u * 21 + k * 3));
  for (let i = 1; i < n; i++) { const u = i / n; pts.push([-w / 2 + u * w, Math.max(0.01, prof(u) + (r() - 0.5) * 0.2 * Math.sin(Math.PI * u))]); }
  pts.push([w / 2, 0]);
  return { pts, prof, w };
}
function sweepBankPaint(col, prof, w, h, k) {
  return (P) => {
    P.fill(col); P.felt(0.65);
    P.draw((g) => {
      const fade = g.createLinearGradient(0, 0, 0, h * 0.85);
      fade.addColorStop(0, rgba('#e3d1a8', 0.95)); fade.addColorStop(0.35, rgba('#e3d1a8', 0.6)); fade.addColorStop(1, rgba('#e3d1a8', 0));
      g.fillStyle = fade; g.fillRect(-w / 2, -0.1, w, h * 1.3);
      const r = P2.rng(7100 + k * 31);
      g.lineCap = 'round';
      for (let i = 0; i < 7; i++) {          // streaks follow the crest, each a few broken hairs
        const u = 0.08 + (i + r() * 0.7) * 0.12, len = 0.04 + r() * 0.07, y0 = 0.5 + r() * 0.4;
        for (let j = 0; j < 3; j++) {
          g.strokeStyle = rgba('#4f3f2e', 0.3 + r() * 0.3); g.lineWidth = 0.03 + r() * 0.07;
          g.beginPath();
          for (let t = 0; t <= 6; t++) { const v = u + len * t / 6 + j * 0.008, x = -w / 2 + v * w, y = prof(Math.min(v, 0.99)) * y0 - j * 0.09; if (t) g.lineTo(x, y); else g.moveTo(x, y); }
          g.stroke();
        }
      }
    });
  };
}
function bankLayerData(w, h, k, col) {
  const b = sweepBankPts(w, h, k);
  return { pts: b.pts, paint: sweepBankPaint(col, b.prof, w, h, k), holes: [], edgeW: 0.012 };
}

function tuftArt(k) {
  const blades = [], hi = [];
  for (let i = 0; i < 7; i++) {
    const bx = (i - 3) * 0.14, tx = bx * 2.2 + (i % 2 ? 0.2 : -0.15), ty = 0.7 + ((i * 3 + k) % 4) * 0.12;
    blades.push(limbPoly(bx, 0.05, bx * 1.4, ty * 0.6, tx, ty, 0.16, 0.08, 4));
    if (i % 2) hi.push(limbPoly(bx + 0.03, 0.1, bx * 1.3, ty * 0.55, tx, ty * 0.85, 0.07, 0.05, 3));
  }
  return P2.drawnPiece((g, ink) => { batch(g, blades, '#7f825c', ink); batch(g, hi, '#b7ad7e', ink); }, { w: 2.4, h: 1.6, res: 48, layer: { lip: 0.2, depth: 0.35 } });
}
function stonesArt(k) {
  const a = [], b = [];
  for (const [x, y, rx, ry] of [[-0.45, 0.28, 0.42, 0.3], [0.25, 0.32, 0.5, 0.34], [0.0, 0.62, 0.36, 0.26]]) {
    a.push(ellipsePoly(x + (k % 2) * 0.1, y, rx, ry, 10)); b.push(ellipsePoly(x + (k % 2) * 0.1 - 0.06, y + 0.08, rx * 0.65, ry * 0.5, 8));
  }
  return P2.drawnPiece((g, ink) => { batch(g, a, '#9a9080', ink); batch(g, b, '#bfb5a0', ink); }, { w: 2.4, h: 1.5, res: 48, layer: { lip: 0.3, depth: 0.4 } });
}
function furrowArt(w, k) {                      // a low printed field strip, close to the ground's own tone
  const top = Array.from({ length: 13 }, (_, i) => [w / 2 - i * w / 12, 0.2 + 0.035 * Math.sin(i * 2.3 + k)]);
  return [[[-w / 2, 0], [w / 2, 0], ...top], (P) => {
    P.fill(k % 2 ? '#b4a57c' : '#bcab80'); P.felt(0.5);
    P.layer(rectAt(0, 0, w - 0.3, 0.07), '#85765a', { lip: 0, rim: 0, depth: 0.2 });
  }];
}

const [HX, HZ] = full(23900, 850);
const [FX, FZ] = full(24150, 825);
export default {
  id: 'village', name: '柳林村口', x: [22700, 26200], home: [24330, 840], seed: 106,
  people: './assets/people/village.json',
  target: [HX, 3, HZ], focus: [FX, 2, FZ], view: { pitch: 46, dist: 68, fov: 26, yaw: 8 },
  // ?scroll only: the old willow row is the subject, so the target runs through their feet and the camera stands back
  path: [[23800, 840], [24500, 1070, { pitch: 36, dist: 100, yaw: 4 }], [25500, 1070, { pitch: 36, dist: 100, yaw: 4 }], [26200, 900]],

  *build(K) {
    const { H, B, THREE, rnd, full: F } = K;
    const card = (pts, paint, pr, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: pr.pxPerUnit, effects: pr.effects, seed: pr.seed + (pr.n = (pr.n || 0) + 1), ...o });
    const TILE = mix(C.tile, C.ochre, 0.36), TILES = [shade(TILE, -0.08), TILE, shade(TILE, -0.04), shade(TILE, 0.05)];
    const pos = (X, Y) => { const [x, z] = F(X, Y); return { x, z }; };
    const yawJ = () => (rnd() - 0.5) * 0.3;
    const yawOfPx = (a, b) => { const [x0, z0] = F(...a), [x1, z1] = F(...b); return Math.atan2(z0 - z1, x1 - x0); };
    const claimHouse = (x, z, w, d, yaw) => { const s = Math.sin(yaw), c = Math.cos(yaw); K.claimArea(x - s * d / 2, z - c * d / 2, Math.abs(c) * w + Math.abs(s) * d, Math.abs(s) * w + Math.abs(c) * d); };
    const addRidge = (node, w, c, pr, thatch = false) => {
      const half = w / 2 + 0.45, top = Array.from({ length: 25 }, (_, i) => { const t = 1 - i / 12; return [t * half, (thatch ? 0.22 : 0.3) + 0.55 * Math.pow(Math.abs(t), 6) - 0.14 * (1 - t * t)]; });
      const m = card([[-half + 0.3, -0.08], [half - 0.3, -0.08], ...top], (P) => { P.fill(thatch ? shade(STRAW, 0.04) : mix(c, C.cream, 0.45)); if (thatch) { P.layer(rectAt(0, -0.03, w, 0.1), shade(STRAW, -0.25), { lip: 0 }); } else P.layer(rectAt(0, 0.08, P.box.w, 0.12), shade(c, -0.2)); }, pr);
      node.userData.ridge.add(m);
    };

    // ---- houses and huts first: country-style thatch farm house, L tiled huts, right hut --------------------------------
    { // farm long thatched house with pale walls and shaggy eave (no basket triangles)
      const [x, z] = F(23105, 508), pr = H.cardOpts(x, z);
      const bf = boxFold({ w: 14.2, d: 3.0, wallH: 2.5, roofH: 0.85, overhang: 0.45, paper: H.paper, seed: pr.seed, print: pr,
        paints: { front: farmMudFront(14.2, 2.5), gable: (P) => { P.fill(mix(C.plaster, C.ochre, 0.3)); P.felt(); P.layer(rectAt(0, 0, 0.22, P.box.h), C.wood, { lip: 0 }); }, roof: thatchPaint(STRAW) } });
      const { roofFront } = bf.userData.parts, half = 14.2 / 2 + 0.5, fringe = [[-half, 0.35], [half, 0.35], ...Array.from({ length: 39 }, (_, i) => [half - i * 2 * half / 38, i % 2 ? -0.08 : -0.38])];
      const eave = card(fringe, thatchPaint(mix(STRAW, STRAW_PALE, 0.3)), pr, { folds: [] }); eave.position.set(0, -0.35, 0.06); roofFront.add(eave);
      addRidge(bf, 14.2, STRAW, pr, true);
      H.popup(null, null, { node: bf, x, z, yaw: LEVEL, height: 5, level: true }); claimHouse(x, z, 14.2, 3.0, LEVEL);
      yield;
    }
    // open thatch lean-to helper (country straw print, shaggy outline, self-folding)
    const openThatch = (pr, { w = 4.2, d = 1.6, hb = 3.55, drop = 0.8 } = {}) => {
      const g = new THREE.Group(), posts = [];
      const hf = hb - drop + 0.15;
      for (const [x, z0, hh] of [[-w / 2 + 0.2, 0, hf], [w / 2 - 0.2, 0, hf], [-w / 2 + 0.2, -d, hb], [w / 2 - 0.2, -d, hb]]) {
        const pv = new THREE.Group(), m = card(rectAt(0, 0, 0.22, hh), (P) => { P.fill(WOOD_WALL); P.layer(rectAt(-0.05, 0, 0.07, hh), shade(WOOD_WALL, 0.18), { lip: 0 }); }, pr);
        pv.add(m); g.add(pv); posts.push([pv, x, z0]);
      }
      const run = d + 0.35, L = Math.hypot(run, drop), aOpen = Math.atan2(run, -drop), W = w / 2 + 0.35;
      const teeth = []; for (let i = 0; i <= 40; i++) teeth.push([W - i * 2 * W / 40, L - (i % 2 ? 0.24 : -0.04)]);
      const rp = new THREE.Group(), roof = card([[-W, 0], [W, 0], [W, L - 0.24], ...teeth, [-W, L - 0.24]], thatchPaint(mix(C.straw, C.tile, 0.45)), pr, { back: 'mirror', folds: [] });
      rp.add(roof); g.add(rp);
      g.userData.follow = (p) => {
        const k = ss(0.08, 0.9, p);
        for (const [pv, x, z0] of posts) { pv.position.set(x, 0.01, z0 * k); pv.rotation.x = -Math.PI / 2 * (1 - k); }
        rp.position.set(0, 0.08 * (1 - k) + hb * k, -L * (1 - k) - d * k);
        rp.rotation.x = (-Math.PI / 2) * (1 - k) + aOpen * k;
      };
      g.userData.follow(1); return g;
    };
    H.popup(null, null, { node: openThatch(H.cardOpts(...F(22715, 508)), { w: 3.8, d: 1.2, hb: 4.3, drop: 0.5 }), ...pos(22715, 508), yaw: LEVEL + 0.05, height: 4.2, level: true, self: true });
    yield;

    const darkRoom = (w, h, pr) => card(P2.shape.rect(w, h), (P) => { P.fill('#4a3e33'); P.felt(0.5); P.layer(rectAt(0, 0.1, w * 0.5, 0.5), '#625142', { lip: 0 }); }, pr);
    const addSlimPosts = (parentMesh, xs, y0, h, pr, localX = 0) => {
      for (const x of xs) { const p = card(rectAt(x, 0, 0.17, h), (P) => P.fill(WOOD_WALL), pr); p.position.set(x, y0, 0.05); parentMesh.add(p); }
      void localX;
    };
    { // left main long tiled roof with open front on slim posts
      const [x, z] = F(23655, 924), pr = H.cardOpts(x, z), w = 8.0, wh = 1.85;
      const bf = boxFold({ w, d: 3.2, wallH: wh, roofH: 2.75, overhang: 0.5, paper: H.paper, seed: pr.seed, print: pr,
        holes: { front: [rectAt(0, 0.02, w - 0.7, wh - 0.35)] },
        paints: { front: woodWallPaint(w, wh), gable: gableWoodPaint(wh), roof: tilePaint(TILES[0]) } });
      bf.userData.parts.front.add(darkRoom(w - 0.6, wh - 0.3, pr)); bf.userData.parts.front.children[0].position.set(0, 0.03, -0.12);
      addSlimPosts(bf.userData.parts.front, [-w * 0.22, w * 0.22], 0.02, wh - 0.34, pr);
      addRidge(bf, w, TILES[0], pr);
      H.popup(null, null, { node: bf, x, z, yaw: LEVEL + 0.02, height: 6, level: true }); claimHouse(x, z, w, 3.4, LEVEL);
      yield;
    }
    { // left L wing: steep gable square to the page view, open bay on slim posts, joining main roof in an L
      const wB = 2.9, dB = 3.9, wh = 1.45, rh = 1.95, yawB = LEVEL - Math.PI / 2;
      const [x, z] = F(23504, 866), pr = H.cardOpts(x, z), wrap = new THREE.Group();
      const bf = boxFold({ w: wB, d: dB, wallH: wh, roofH: rh, overhang: 0.45, paper: H.paper, seed: pr.seed, print: pr,
        holes: { right: [rectAt(dB / 2, 0.02, dB - 0.55, wh - 0.22)] },
        paints: { front: woodWallPaint(wB, wh), gable: gableWoodPaint(wh), roof: tilePaint(TILES[2]) } });
      bf.position.set(0, 0, dB / 2);
      wrap.add(bf);
      const gMesh = bf.userData.parts.right.children[0];
      const room = darkRoom(dB - 0.5, wh - 0.2, pr); room.position.set(dB / 2, 0.03, -0.12); gMesh.add(room);
      for (const lx of [dB * 0.28, dB * 0.72]) { const p = card(rectAt(0, 0, 0.15, wh - 0.22), (P) => P.fill(WOOD_WALL), pr); p.position.set(lx, 0.02, 0.06); gMesh.add(p); }
      addRidge(bf, wB, TILES[2], pr);
      wrap.userData.follow = (p) => bf.userData.follow(p);
      H.popup(null, null, { node: wrap, x, z, yaw: yawB, height: 5.2, level: true }); claimHouse(x, z, wB + dB, wB + dB, yawB);
      yield;
    }
    { // right hut behind great willow: steeper roof, brown wood walls, open bay
      const [x, z] = F(24290, 1012), pr = H.cardOpts(x, z), w = 11.8, wh = 2.65;
      const bf = boxFold({ w, d: 3.6, wallH: wh, roofH: 2.15, overhang: 0.5, paper: H.paper, seed: pr.seed, print: pr,
        holes: { front: [rectAt(0, 0.02, w - 0.8, wh - 0.4)] },
        paints: { front: woodWallPaint(w, wh), gable: gableWoodPaint(wh), roof: tilePaint(TILES[1]) } });
      bf.userData.parts.front.add(darkRoom(w - 0.8, wh - 0.35, pr)); bf.userData.parts.front.children[0].position.set(0, 0.03, -0.12);
      addSlimPosts(bf.userData.parts.front, [-w * 0.32, -w * 0.11, w * 0.11, w * 0.32], 0.02, wh - 0.38, pr);
      addRidge(bf, w, TILES[1], pr);
      H.popup(null, null, { node: bf, x, z, yaw: LEVEL - 0.03, height: 6.5, level: true }); claimHouse(x, z, w, 3.6, LEVEL - 0.03);
      yield;
    }
    // wattle brushwood fences tied by bands right in front of the right hut
    for (const [X, Y, w, sc] of [[24090, 1055, 2.6, 1.0], [24285, 1056, 4.2, 1.0], [24385, 1050, 4.2, 1.06]]) {
      parallelHinge(K, [wattleCard(K, w, X)], X, Y, { scale: sc, sway: 0, height: 3.4 });
      yield;
    }

    // ---- field rows at top: quiet evenly spaced low strips either side of the diagonal path ------------------------------
    for (let i = 0; i < 7; i++) {
      const Y = 34 + i * 40, path = 23020 + Y;
      for (const [x0, x1] of [[22720, path - 55], [path + 55, 23730]]) K.card((x0 + x1) / 2, Y, furrowArt((x1 - x0) / 33, i), { yaw: LEVEL });
      yield;
    }

    // ---- long soft earth banks (nested low cards), a few tuft groups -----------------------------------------------------
    const bankStack = (X, Y, w, layers, k, yaw = LEVEL) => {
      const [x, z] = F(X, Y), cols = ['#c9ae7e', '#b89d72', '#a58d68'];
      const lay = [];
      for (let i = 0; i < layers; i++) { const bd = bankLayerData(w * (1 - i * 0.14), 1.55 - i * 0.42, k + i * 3, cols[i]); lay.push({ pts: bd.pts, paint: bd.paint, d: i * 0.36, x: (i % 2 ? 1 : -1) * w * 0.035 * i, yaw: (i % 2 ? -0.006 : 0.007) * i }); }
      return H.stack(x, z, lay, { yaw, res: 0.75 });
    };
    for (const [X, Y, w, k, yaw] of [
      [23180, 1330, 24, 0, yawOfPx([22900, 1345], [23450, 1300])], [24150, 1335, 25, 2, LEVEL + 0.035], [25180, 1305, 24, 4, LEVEL - 0.03],
      [25800, 1262, 15, 5, LEVEL + 0.05], [23760, 1370, 20, 7, LEVEL - 0.02], [24640, 1205, 14, 8, LEVEL + 0.04], [23240, 1158, 13, 10, LEVEL - 0.05],
      [24240, 395, 13, 21, yawOfPx([24260, 360], [23690, 490])], [23870, 468, 14, 22, yawOfPx([24260, 360], [23690, 490])],
    ]) { bankStack(X, Y, w, 3, k, yaw); yield; }
    for (const [i, [X, Y]] of [[23000, 1262], [23420, 1330], [23880, 1360], [24420, 1290], [24900, 1275], [25440, 1282], [25860, 1215], [23150, 1150], [23330, 1180], [24000, 420], [23330, 985], [24640, 1130], [23050, 720], [23420, 690]].entries()) {
      for (const [dx, dy, sc] of [[0, 0, 0.8], [30, 8, 0.6], [-26, 12, 0.5]]) K.prop(`tuft${i % 2}`, () => tuftArt(i % 2), { ...pos(X + dx, Y + dy), scale: sc, yaw: LEVEL });
      if (i % 4 === 1) K.prop(`st${i % 2}`, () => stonesArt(i % 2), { ...pos(X + 62, Y + 6), scale: 0.75, yaw: LEVEL });
      if (i % 3 === 2) yield;
    }
    yield;

    // ---- the grove: five cards of small separate trees, air between trunks and clouds ------------------------------------
    const GROVE = { bark: '#2b2318', twig: '#3b2f20', lw: 1, upright: true };
    for (const [X, Y, trees] of [
      [23120, 985, [[-12, 135], [20, 115]]], [23190, 1040, [[-30, 140], [-6, 175], [26, 150]]], [23265, 1060, [[-32, 115], [0, 140], [28, 120]]],
      [23325, 1070, [[-24, 130], [4, 160], [30, 150]]], [23372, 1108, [[-34, 180], [-16, 225], [3, 200], [18, 230], [38, 175]]], [23430, 1055, [[-18, 150], [12, 175], [40, 135]]],
    ]) { parallelHinge(K, [bareCard(K, trees, X + Y, GROVE, 1 / 34)], X, Y, { sway: 0.2, height: 6 }); K.claim(...F(X, Y)); yield; }

    // ---- pale crooked bare trees at back right: five separate ones with air between, one darker at the far right -------
    const PALE = { bark: '#857359', twig: '#968466', lw: 1.2, level: 0.6 };
    for (const [i, [X, Y, hp]] of [[25300, 500, 270], [25490, 470, 340], [25685, 515, 300], [25870, 468, 355]].entries()) {
      parallelHinge(K, [bareCard(K, [[0, 340]], [67, 131, 12, 171][i], { ...PALE, level: [0.85, 1.1, 0.72, 1.0][i] }, 1 / 34)], X, Y, { scale: hp / 400, yawOff: i % 2 ? -0.05 : 0.05, sway: 0.2, height: 10 }); K.claim(...F(X, Y)); yield;
    }
    // painted about X 26060-26200, Y 290-700; its foot stays clear of the river tip (25960, 1140)
    parallelHinge(K, [bareCard(K, [[0, 340]], 205, { bark: '#4a3b2b', twig: '#62513c', lw: 1.25, level: 0.8 }, 1 / 34)], 26125, 690, { scale: 1.05, sway: 0.2, height: 12 }); K.claim(...F(26125, 690)); yield;

    // ---- the willows: seven hand-set row trees, smaller ones, two great front trees --------------------------------------
    const ROW = [
      { seed: 201, height: 838, top: 360, yawOff: 0.06, trunk: [[24785,1048,40],[24762,990,30],[24744,925,28],[24730,860,27],[24722,790,27],[24728,705,29]], burls: [[-1, 955, 24, 28], [1, 895, 20, 28], [-1, 825, 18, 24]] },
      { seed: 223, height: 843, top: 365, yawOff: -0.08, trunk: [[24840,1058,40],[24818,1008,30],[24805,965,27],[24838,915,27],[24878,860,27],[24895,795,28],[24902,716,29]], burls: [[1, 1000, 20, 26], [-1, 912, 22, 30], [1, 838, 18, 24]] },
      { seed: 239, height: 887, top: 355, yawOff: 0.04, trunk: [[24990,1092,41],[24988,1020,31],[24986,945,30],[24984,870,29],[24982,795,29],[24978,712,32]], burls: [[-1, 1015, 20, 30], [1, 930, 20, 32], [1, 845, 17, 24]] },
      { seed: 101, height: 943, top: 330, yawOff: -0.05, trunk: [[25135,1178,52],[25114,1105,38],[25118,1015,40],[25128,935,33],[25110,850,28],[25096,772,28],[25092,678,31]], burls: [[-1, 1010, 46, 52], [1, 875, 28, 36], [-1, 1100, 24, 26], [1, 1040, 26, 28]] },
      { seed: 269, height: 882, top: 365, yawOff: 0.08, trunk: [[25420,1132,42],[25402,1078,31],[25382,1020,29],[25358,955,27],[25336,885,26],[25320,805,28],[25318,716,30]], burls: [[-1, 1045, 24, 30], [1, 968, 20, 28], [-1, 885, 18, 26]] },
      { seed: 293, height: 983, top: 395, yawOff: -0.07, trunk: [[25592,1238,54],[25555,1178,43],[25518,1105,40],[25505,1020,36],[25528,945,33],[25518,862,31],[25512,778,33]], burls: [[-1, 1065, 40, 50], [1, 990, 30, 38], [-1, 975, 24, 30], [1, 1140, 26, 30]] },
      { seed: 313, height: 832, top: 415, yawOff: 0.05, trunk: [[25720,1102,46],[25762,1042,35],[25802,975,31],[25836,905,29],[25862,838,28],[25872,788,31]], second: [[25704,1095,24],[25712,1030,17],[25710,962,15],[25722,888,13],[25732,828,13]], burls: [[-1, 1005, 22, 28], [1, 945, 20, 28], [-1, 880, 18, 24]] },
    ];
    for (const o of ROW) yield* willow(K, o.trunk[0][0], o.trunk[0][1], o);
    const stamps = new Map();
    for (const [X, Y, seed, height, lean] of [[22790, 518, 401, 262, 8], [22862, 514, 419, 274, 34], [22978, 556, 437, 262, -12], [23368, 498, 457, 340, 42], [23478, 484, 479, 326, -16],
      [24008, 406, 401, 292, -30], [24078, 398, 419, 284, 34], [24438, 190, 437, 225, -12], [24486, 192, 457, 215, 42], [24735, 150, 463, 170, 14]]) {
      yield* willow(K, X, Y, { seed, height, lean: lean * height / 300, cache: stamps, gap: 0.55, res: 0.9 });
    }
    // the big double willow: two thick pollard trunks side by side
    yield* willow(K, 24636, 348, { seed: 479, height: 300, top: 60, ratio: 1.3, yawOff: -0.04, gap: 0.55, trunk: [[24636,348,27],[24628,314,22],[24633,280,21],[24620,245,19]] });
    yield* willow(K, 24694, 358, { seed: 487, height: 310, top: 55, ratio: 1.25, yawOff: 0.05, gap: 0.55, trunk: [[24694,358,29],[24703,320,24],[24698,282,22],[24708,240,20]] });
    yield* willow(K, 22752, 1390, { seed: 509, height: 620, top: 845, ratio: 1.45, yawOff: -0.05, trunk: [[22752,1390,50],[22787,1340,38],[22812,1290,35],[22825,1225,34],[22835,1165,36]], burls: [[-1, 1315, 30, 34], [1, 1260, 30, 34], [-1, 1215, 22, 26]] });
    // its second crown, on the limb that leans back to the left
    yield* willow(K, 22655, 1185, { seed: 523, height: 560, top: 600, ratio: 1.3, yawOff: 0.06, trunk: [[22655,1185,26],[22625,1120,20],[22600,1050,18],[22590,985,17],[22580,920,18]] });
    yield* willow(K, 24440, 1180, { seed: 541, height: 690, top: 480, ratio: 1.25, yawOff: 0.04, gap: 0.9, trunk: [[24450,1180,52],[24420,1085,42],[24365,1005,38],[24310,935,35],[24275,895,37]], burls: [[1, 1090, 30, 32], [1, 1020, 28, 34], [-1, 960, 24, 28]] });

    // ---- animals & farm props --------------------------------------------------------------------------------------------
    K.card(23016, 610, lyingOxArt(false), { scale: 0.88, yaw: LEVEL + 0.04 });
    { const [x, z] = F(23118, 550), pr = H.cardOpts(x, z), [pts, paint] = standingOxArt(false), g = new THREE.Group(), body = card(pts, paint, pr);
      body.scale.setScalar(0.88); g.add(body);
      const tailPaint = (P) => { P.fill(shade('#cbb380', -0.25)); P.layer(rectAt(0, -1.0, 0.28, 0.3), C.ink); };
      const tp = new THREE.Group(), tail = card([[-0.09, 0.05], [0.09, 0.05], [0.08, -0.7], [0.18, -1.06], [-0.16, -1.08], [-0.07, -0.65]], tailPaint, pr, { back: 'mirror' });
      tp.position.set(1.18, 1.98, 0.1); tp.add(tail); g.add(tp);
      H.popup(null, null, { node: g, x, z, yaw: LEVEL + 0.04, height: 2.6, level: true });
      K.onStep((t) => { tp.rotation.z = 0.2 * Math.sin(t * 1.6) + 0.07 * Math.sin(t * 3.7); });
    }
    // bolting animal scaled by 1.3 with the event
    K.prop('runaway', () => runawayArt(true), { ...pos(23605, 652), scale: 0.96, yaw: LEVEL + 0.04 });
    K.card(23265, 875, rockArt(), { scale: 0.95, yaw: LEVEL });
    K.prop('trough', rollerArt, { ...pos(23265, 538), scale: 1.0, yaw: LEVEL + 0.04 });
    yield;

    K.table(22672, 516, 0.55);
    K.card(22842, 850, beardManArt(), { scale: 1, yaw: LEVEL });
    // ---- THE SEDAN scaled 1.3, carrying poles meeting the scaled bearers' hands, roof willow sprays ----------------------
    const sedan = (() => {
      const Lw = F(24124, 462), Rw = F(24256, 448), dxW = Rw[0] - Lw[0], dzW = Rw[1] - Lw[1], span = Math.hypot(dxW, dzW);
      const yawS = Math.atan2(-dzW, dxW), x0 = (Lw[0] + Rw[0]) / 2, z0 = (Lw[1] + Rw[1]) / 2, pr = H.cardOpts(x0, z0);
      const S = 1.3, floorH = 0.5 * S, poleH = 1.75, d = 1.4, w = 1.7, wallH = 3.1, dark = shade(C.wood, -0.42);
      const panel = (P) => {
        P.fill(dark); P.felt(0.6);
        for (const x of [-0.38, 0.38]) P.layer(rectAt(x, 0.9, 0.6, 1.9), shade(C.wood, -0.28), { lip: 0.3 });
        for (const x of [-0.78, 0, 0.78]) P.layer(rectAt(x, 0, 0.13, wallH), shade(C.wood, -0.55));
        for (const y of [0.55, 2.9]) P.layer(rectAt(0, y, w, 0.13), mix(C.wood, C.ochre, 0.3));
      };
      const cab = boxFold({ w, d, wallH, roofH: 0.3, overhang: 0.16, paper: H.paper, seed: pr.seed, print: pr,
        paints: { front: panel, gable: (P) => { P.fill(shade(C.wood, -0.3)); P.felt(); }, roof: (P) => { P.fill(dark); P.felt(0.5); } } });
      const lay = new THREE.Group(); cab.position.z = d / 2; lay.add(cab);
      for (const zP of [0.9, -0.9]) {
        const pm = card(rectAt(0, -0.1, span + 0.9, 0.2), (P) => { P.fill(mix(C.wood, C.straw, 0.35)); P.layer(rectAt(0, -0.1, span + 0.9, 0.06), shade(C.wood, -0.25), { lip: 0 }); }, pr, { back: 'mirror' });
        pm.position.set(0, poleH - floorH, zP); lay.add(pm);
      }
      const [spts, spaint] = branchSprayArt(91);
      const spray = (x, y, z, rz, sc, to) => { const sm = card(spts, spaint, pr, { back: 'mirror' }); sm.position.set(x, y, z); sm.rotation.z = rz; sm.scale.setScalar(sc); to.add(sm); };
      // the small curved top
      const cap = card([[-0.8, 0], [0.8, 0], [0.66, 0.3], [0.36, 0.5], [0, 0.57], [-0.36, 0.5], [-0.66, 0.3]], (P) => { P.fill(shade(C.wood, -0.3)); P.felt(0.6); P.layer(rectAt(0, 0.04, 1.5, 0.1), C.ochre); }, pr, { back: 'mirror' });
      cap.position.set(0, 0.22, 0.05); cab.userData.ridge.add(cap);
      for (const [x, rz] of [[-0.3, 0.35], [0.3, -0.35]]) spray(x, 0.35, 0.02, rz, 0.45, cab.userData.ridge);
      for (const s of [-1, 1]) for (const [y, sc] of [[0.8, 0.5], [1.7, 0.45], [2.5, 0.4]]) spray(s * w / 2, y, d / 2 + 0.05, -s * 1.15, sc, lay);
      const g = new THREE.Group(); g.add(lay);
      g.userData.follow = (p) => { const k = ss(0.06, 0.88, p); lay.position.set(0, floorH * k, -(d / 2) * (1 - k)); cab.userData.follow(p); };
      g.userData.follow(1);
      const h = H.popup(null, null, { node: g, x: x0, z: z0, yaw: yawS, height: 6.5, level: true });
      K.claimArea(x0, z0, 4.0, 2.8);
      K.onStep((t) => { lay.rotation.z = 0.024 * ss(0.85, 1, h.p) * Math.sin(t * 1.25); });
      return h;
    })();
    yield;

    // ---- open thatched shelter beside right hut with urn and round tray on stand ---------------------------------------
    H.popup(null, null, { node: openThatch(H.cardOpts(...F(24565, 960)), { w: 5.2, d: 1.6, hb: 3.55, drop: 0.8 }), ...pos(24565, 960), yaw: LEVEL + 0.02, height: 4.6, level: true, self: true });
    K.prop('urn', urnArt, { ...pos(24512, 940), scale: 1.15, yaw: LEVEL });
    K.prop('tray', trayArt, { ...pos(24585, 946), scale: 0.95, yaw: LEVEL });
    K.prop('cutPost', postArt, { ...pos(23378, 886), scale: 1, yaw: LEVEL });
    yield;

    // the stool the man behind the rider carries on his back
    K.prop('backStool', () => P2.drawnPiece((g, ink) => {
      batch(g, [limbPoly(-0.45, 2.0, -0.3, 2.4, -0.3, 2.9, 0.12, 0.12), limbPoly(0.45, 2.0, 0.3, 2.4, 0.3, 2.9, 0.12, 0.12)], shade(C.wood, -0.3), ink);
      batch(g, [[[-0.55, 2.82], [0.55, 2.82], [0.55, 3.05], [-0.55, 3.05]], [[-0.4, 2.2], [0.4, 2.2], [0.4, 2.34], [-0.4, 2.34]]], shade(C.wood, -0.1), ink);
      batch(g, [[[-0.3, 2.34], [0.3, 2.34], [0.3, 2.82], [-0.3, 2.82]]], mix(C.wood, C.ink, 0.3), ink);
    }, { w: 1.6, h: 3.4, res: 64, name: 'back stool' }), { ...pos(24220, 250), scale: 0.85, yaw: LEVEL });

    // ---- people from village.json at painted feet & scales (event entries already scaled x1.3 in json) -------------------
    const people = K.data.people || [];
    for (let i = 0; i < people.length; i++) {
      const p = people[i], [x, z] = F(p.fu ?? p.u, p.fv ?? (p.v + 95)), yaw = LEVEL + yawJ() * 0.7;
      if (p.style === 'runner') K.prop(`run${p.vr}-${p.flip ? 1 : 0}`, () => runnerArt(p.vr, p.flip), { x, z, scale: p.scale, yaw });
      else if (p.style === 'packman') K.prop(`pack${p.vr}-${p.flip ? 1 : 0}`, () => packmanArt(p.vr, p.flip), { x, z, scale: p.scale, yaw });
      else if (p.style === 'porter') K.prop(`pport-${p.flip ? 1 : 0}`, () => porterArt(p.flip), { x, z, scale: p.scale, yaw });
      else if (p.style === 'bearer') K.prop(`bear${p.br || 0}-${p.flip ? 1 : 0}`, () => bearerArt(p.flip, p.br || 0), { x, z, scale: p.scale, yaw });
      else if (p.style === 'riderHorse') K.prop('riderHat', () => riderHatArt(p.flip), { x, z, scale: p.scale * 0.92, yaw });
      else if (p.style === 'riderDonkey') K.card(p.fu, p.fv, dullRed(donkey({ c: p.coat ? '#7c746d' : '#94877a', sack: false, rider: { pose: 'fold', top: p.coat ? mix(C.cream, C.tile, 0.4) : mix(C.cream, C.ochre, 0.4), low: C.cream, hat: 'hood', long: true }, flip: p.flip })), { scale: p.scale, yaw });
      else K.person(p.act, { x, z, scale: p.scale, yaw, solid: 0 }, { flip: p.flip, back: p.back }, p.look);
      K.claim(x, z);
      if (i % 3 === 2) yield;
    }
    yield;
  },
};
