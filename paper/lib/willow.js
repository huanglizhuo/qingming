// lib/willow.js: the common willow of the scroll: printed, alpha-cut cards (nothing between two twigs is card) on one
// hinge. willow() draws one for its own spot (village, and whoever needs a hand-set trunk); commonWillow() is the
// kit's K.pollard / K.willow.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { imageCard } from 'papercraft/lib/paperkit-3d.js';
import { TURN } from '../kit.js';                            // used only inside functions (kit.js imports this file)

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function catmull(pts, samplesPerSeg = 6) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < samplesPerSeg; k++) {
      const t = k / samplesPerSeg, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((j) => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
export function spineAt(sm, y) {
  for (let i = 0; i < sm.length - 1; i++) if (y >= sm[i][1] && y <= sm[i + 1][1]) { const t = (y - sm[i][1]) / (sm[i + 1][1] - sm[i][1] || 1); return [sm[i][0] + (sm[i + 1][0] - sm[i][0]) * t, sm[i][2] + (sm[i + 1][2] - sm[i][2]) * t]; }
  const l = sm[sm.length - 1]; return [l[0], l[2]];
}
// ---- printed cut-outs: art drawn on a canvas, laminated and alpha-cut by imageCard. No outline tracing, so nothing
// between two twigs is ever card: one sees the ground or the tree behind.
export const bezPts = (x0, y0, cx, cy, x1, y1, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, m = 1 - t; return [m * m * x0 + 2 * m * t * cx + t * t * x1, m * m * y0 + 2 * m * t * cy + t * t * y1]; });
export function inkStroke(g, pts, w0, w1, col) {
  g.strokeStyle = col; g.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) { g.lineWidth = w0 + (w1 - w0) * (i - 0.5) / (pts.length - 1); g.beginPath(); g.moveTo(...pts[i - 1]); g.lineTo(...pts[i]); g.stroke(); }
}
export const poly = (g, pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
export const oval = (g, x, y, rx, ry, col, rot = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); };
/** canvas over the box [x0,x1]x[y0,y1] (y up), k canvas px per unit; draw(g) works in box units */
export function sheetCanvas([x0, x1, y0, y1], k, draw) {
  const cv = document.createElement('canvas'); cv.width = Math.ceil((x1 - x0) * k); cv.height = Math.ceil((y1 - y0) * k);
  const g = cv.getContext('2d', { willReadFrequently: true }); g.setTransform(k, 0, 0, -k, -x0 * k, y1 * k); g.lineJoin = 'round'; draw(g);
  return cv;
}
/** cut-out card of a canvas; its box origin (0,0) lands on the card's local origin, `u` world units per box unit */
export function cutout(K, cv, [x0, x1, y0, y1], u) {
  const card = imageCard(cv, { height: (y1 - y0) * u, paper: K.H.paper, thickness: 0.05, back: 'mirror', edgeColor: '#5a4a38', alphaTest: 0.3, contact: 0.08, tooth: 0.4, maxPx: 1600 });
  card.position.set((x0 + x1) / 2 * u, y0 * u, 0);
  const g = new K.THREE.Group(); g.add(card); return g;
}
export function copyCard(src) {                        // clone() drops customDepthMaterial: the shadow would be a rectangle
  const c = src.clone(), a = [], b = [];
  src.traverse((o) => a.push(o)); c.traverse((o) => b.push(o));
  a.forEach((o, i) => { if (o.customDepthMaterial) b[i].customDepthMaterial = o.customDepthMaterial; });
  return c;
}
/** parallel cards (back to front) on one hinge, unfolding themselves */
export function parallelHinge(K, cards, X, Y, { gap = 0.65, scale = 1, yawOff = 0, sway = 0.25, height = 10 } = {}) {
  const node = new K.THREE.Group(), pvs = cards.map((c, i) => { const pv = new K.THREE.Group(); pv.add(c); node.add(pv); return pv; });
  node.userData.follow = (p) => {
    const k = ss(0.05, 0.88, p);
    pvs.forEach((pv, i) => { pv.position.set(0, (0.03 + i * 0.035) * (1 - k) + 0.01 * k, -(pvs.length - 1 - i) * gap * k); pv.rotation.x = -Math.PI / 2 * (1 - k); });
  };
  node.userData.follow(1);
  const [x, z] = K.full(X, Y);
  return K.H.popup(null, null, { node, x, z, yaw: -TURN + Math.max(-0.16, Math.min(0.16, yawOff)), scale, height, self: true, level: true, sway });
}

// ---- THE WILLOW (common willow of the scroll) ------------------------------------------------------------------------
const WILLOW_TONES = {
  olive: { shoot: ['#372e20', '#453f2a', '#565436'], back: ['#726f52', '#8a8d68', '#9fa27c'], wash: ['#8f9470', '#a5a983'] },
  young: { shoot: ['#423d27', '#545532', '#697044'], back: ['#7f8460', '#989f74', '#adb389'], wash: ['#9fa67c', '#b3b990'] },
  grey: { shoot: ['#2e2c1c', '#383721', '#434228'], back: ['#5f5b47', '#716f58', '#807f67'], wash: ['#75765f', '#858570'] },
};
// crown: knuckled head at (hx,hy), limbs forking three times into long fine shoots; umbrella rim rx x up
export function willowCrown(g, r, hx, hy, rx, up, cols, lw, limbs) {
  const rim = (a, f) => [hx + Math.sin(a) * rx * f, hy + up * (Math.abs(a) < 1.571 ? Math.cos(a) * f : Math.cos(a) * 0.45 * f)];
  const shoot = (x0, y0, x1, y1, w0, w1, col) => {          // slight upward bow
    const d = Math.hypot(x1 - x0, y1 - y0), mx = (x0 + x1) / 2 + (r() - 0.5) * d * 0.14, my = (y0 + y1) / 2 + d * (0.02 + r() * 0.1);
    const p = bezPts(x0, y0, mx, my, x1, y1, 5); inkStroke(g, p, w0, w1, col); return p;
  };
  const fine = [];
  for (let i = 0; i < limbs; i++) {
    const a = -1.82 + 3.64 * (i + 0.5) / limbs + (r() - 0.5) * 0.2;
    const [x1, y1] = rim(a, 0.3 + r() * 0.12);
    const limb = shoot(hx + (r() - 0.5) * 18, hy + (r() - 0.5) * 12, x1, y1, 10 * lw, 5.5 * lw, cols[0]);
    for (let j = -1; j <= 1; j++) {
      const b = a + j * 0.24 + (r() - 0.5) * 0.14, [x2, y2] = rim(b, 0.55 + r() * 0.14), from = limb[j ? 4 : 5];
      const br = shoot(from[0], from[1], x2, y2, 5 * lw, 3 * lw, cols[0]);
      for (let s = 0; s < 4; s++) {                        // few sprays with air between them: the ground shows through
        const o = br[s < 2 ? 5 : 1 + s % 4], c = b + (s - 1.5) * 0.2 + (r() - 0.5) * 0.16, [x3, y3] = rim(c, 0.8 + r() * 0.26);
        fine.push([o[0], o[1], x3, y3]);
      }
    }
  }
  for (const [x0, y0, x1, y1] of fine) {
    const p = shoot(x0, y0, x1, y1, 2.4 * lw, 1.3 * lw, cols[1]);
    const dx = x1 - x0, dy = y1 - y0;
    for (const t of [1, 2, 3, 4]) {                         // fine side twigs, a fan each side
      const [px, py] = p[t], s = (t % 2 ? 1 : -1) * (0.28 + r() * 0.2), L = 0.34 + r() * 0.2;
      shoot(px, py, px + (dx * Math.cos(s) - dy * Math.sin(s)) * L, py + (dx * Math.sin(s) + dy * Math.cos(s)) * L, 1.3 * lw, 0.9 * lw, cols[2]);
    }
  }
}
/** ragged knot: a closed blob with a broken outline */
const knot = (g, r, x, y, rx, ry, col) => poly(g, Array.from({ length: 13 }, (_, i) => { const a = i / 13 * 6.283, f = 0.72 + r() * 0.5; return [x + Math.cos(a) * rx * f, y + Math.sin(a) * ry * f]; }), col);
function willowTrunk(g, r, stems, burls, seed) {
  const BARK = '#67533f', DARK = '#3a2d20', MID = '#514030', PALE = '#8a755b';
  const sms = stems.map((s) => catmull(s, 7)), shapes = [];
  for (const sm of sms) {
    const L = [], R = [];
    sm.forEach(([x, y, hw], i) => {
      const a = sm[Math.max(0, i - 1)], b = sm[Math.min(sm.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const q = hw * (1 + 0.14 * Math.sin(y * 0.055 + seed) + 0.09 * Math.sin(y * 0.14 + 1.3) + (r() - 0.5) * 0.2);
      L.push([x - dy / l * q, y + dx / l * q]); R.push([x + dy / l * q, y - dx / l * q]);
    });
    shapes.push([...L, ...R.reverse()]);
  }
  const main = sms[0], [fx, fy, fw] = main[0];
  for (const [side, len] of [[-1, 2.1], [1, 2.5], [1, 1.5], [-1, 1.3]]) {      // roots
    const p = bezPts(fx + side * fw * 0.4, fy + fw * 0.9, fx + side * fw * len * 0.6, fy + fw * 0.2, fx + side * fw * (len + 0.3 * r()), fy + 2, 7);
    shapes.push([...p.map(([x, y], i) => [x, y + fw * 0.3 * (1 - i / 7) + 3]), ...p.reverse().map(([x, y], i) => [x, y - fw * 0.3 * (i / 7) - 2])]);
  }
  const lumps = [];
  for (const [side, y, rx, ry] of burls) {
    const [sx, hw] = spineAt(main, y), bx = sx + side * hw * 0.85;
    for (let i = 0; i < 6; i++) lumps.push([bx + side * r() * rx * 0.5 + (r() - 0.5) * rx * 0.6, y + (r() - 0.5) * ry * 1.6, rx * (0.35 + r() * 0.3), ry * (0.3 + r() * 0.3)]);
  }
  for (const s of shapes) { g.strokeStyle = DARK; g.lineWidth = 8; g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); }
  const lumpSeed = Math.floor(r() * 1e6);
  let rl = P2.rng(lumpSeed);
  for (const [x, y, rx, ry] of lumps) knot(g, rl, x, y, rx + 4, ry + 4, DARK);
  for (const s of shapes) poly(g, s, BARK);
  rl = P2.rng(lumpSeed);
  for (const [x, y, rx, ry] of lumps) knot(g, rl, x, y, rx, ry, BARK);
  g.save(); g.globalCompositeOperation = 'source-atop';
  for (const sm of sms) {
    const along = (off, col, w, i0 = 0, i1 = sm.length - 1, wob = 0.1) => {
      const p = []; for (let i = i0; i <= i1; i++) { const [x, y, hw] = sm[i]; p.push([x + hw * (off + wob * Math.sin(i * 1.1 + off * 9)), y]); }
      if (p.length > 1) inkStroke(g, p, w, w * 0.7, col);
    };
    const hw = sm[0][2];
    along(0.82, MID, hw * 0.85); along(0.95, DARK, hw * 0.3);          // shaded flank
    along(-0.62, PALE, hw * 0.34, 0, sm.length - 1, 0.14);             // lit bark edge
    for (let i = 0; i < 13; i++) {                                     // dark clefts, some with a pale lip
      const i0 = Math.floor(r() * (sm.length - 4)), i1 = Math.min(sm.length - 1, i0 + 3 + Math.floor(r() * 6)), off = -0.55 + r() * 1.15;
      if (i % 3 === 0) along(off - 0.14, PALE, 4, i0, i1);
      along(off, DARK, 4.5 + r() * 4, i0, i1);
    }
    for (let i = 0; i < 110; i++) {                                    // broken bark strokes
      const [x, y, w] = sm[Math.floor(r() * sm.length)], px = x + (r() - 0.5) * w * 1.8, py = y + (r() - 0.5) * 14, L = 4 + r() * 9, c = r();
      inkStroke(g, [[px, py], [px + (r() - 0.5) * 9, py + L]], 2.5 + r() * 3, 1.5, c < 0.5 ? MID : c < 0.8 ? DARK : PALE);
    }
  }
  for (const sm of sms) {                                              // bark grain: long thin cracks, torn knots
    if (sm[0][2] < 14) continue;
    for (let i = 0; i < 16; i++) {
      const i0 = Math.floor(r() * sm.length * 0.7), i1 = Math.min(sm.length - 1, i0 + 6 + Math.floor(r() * 12)), off = -0.8 + r() * 1.6, p = [];
      for (let j = i0; j <= i1; j++) { const [x, y, hw] = sm[j]; p.push([x + hw * off + (r() - 0.5) * hw * 0.22, y]); }
      inkStroke(g, p, 2.6, 1, '#1d150e');
    }
    for (let i = 0; i < 5; i++) {
      const [x, y, hw] = sm[Math.floor((i + 0.3 + r() * 0.5) / 5 * (sm.length - 1))], cx = x + (r() - 0.5) * hw, q = hw * (0.16 + r() * 0.14);
      knot(g, r, cx, y, q, q * 1.7, '#241a11'); inkStroke(g, [[cx - q * 1.3, y], [cx - q * 0.6, y + q * 1.9], [cx + q * 0.8, y + q * 2.1]], 3, 1.2, '#8a755b');   // knot with a torn lip
    }
  }
  for (const [x, y, rx, ry] of lumps) {                                // gnarled burls: rough dark mottling, a torn pale lip
    knot(g, r, x + rx * 0.15, y - ry * 0.18, rx * 0.8, ry * 0.75, MID);
    for (let i = 0; i < 6; i++) knot(g, r, x + (r() - 0.5) * rx * 1.4, y + (r() - 0.5) * ry * 1.4, rx * (0.1 + r() * 0.18), ry * (0.08 + r() * 0.14), i % 3 ? DARK : '#715e47');
    inkStroke(g, bezPts(x - rx * 0.75, y + ry * 0.1, x - rx * 0.55, y + ry * 0.8, x + rx * (r() * 0.4), y + ry * (0.55 + r() * 0.3), 5), 3, 1.5, PALE);
  }
  for (const [t, off, k] of [[0.28, -0.15, 1], [0.62, 0.25, 0.7]]) {    // hollows: long ragged splits
    const [x, y, hw] = main[Math.floor(t * (main.length - 1))], cx = x + hw * off;
    knot(g, r, cx - 2, y, hw * 0.27 * k, hw * 0.9 * k, '#7d6a53'); knot(g, r, cx + 2, y, hw * 0.19 * k, hw * 0.8 * k, '#32261a');
  }
  g.restore();
}
/** the two printed cards of one willow (back, front), yielding after each; options as willow()'s, and shape / fork =
 *  trunk [[x, y, width]] in fractions of the height, girth = trunk thickness, limbs = crown density */
function* printWillow(K, { height, seed, lean = 0, trunk = null, burls = null, second = null, top = null, ratio = 1.32, tone = 'olive', res = 1, footY = null, shape = null, fork = null, girth = 1, limbs = 9 }) {
  const r0 = P2.rng(seed * 7 + 3), painted = trunk ? footY - (top ?? footY - height) : height, U = height / 38 / painted;
  const hw = painted * 0.052;
  const spine = shape ? shape.map(([a, b, c = 1]) => [a * painted, b * painted, c * hw * girth]) : trunk ? trunk.map(([px, py, w]) => [(px - trunk[0][0]) * 1.2, trunk[0][1] - py, w * 1.05])
    : [[0, 0, hw * 1.25], [lean * 0.1 + painted * 0.03, painted * 0.12, hw], [lean * 0.55 - painted * 0.025, painted * 0.27, hw * 0.85], [lean, painted * 0.44, hw * 0.9]];
  const sec = fork ? fork.map(([a, b, c = 1]) => [a * painted, b * painted, c * hw * girth]) : second && second.map(([px, py, w]) => [(px - trunk[0][0]) * 1.2, trunk[0][1] - py, w * 1.05]);
  const bur = burls ? burls.map(([s, py, rx, ry]) => [s, trunk ? trunk[0][1] - py : py, rx, ry])
    : [[-1, painted * 0.14, hw * 0.7, hw * 0.85], [1, painted * 0.3, hw * 0.6, hw * 0.7]];
  const [hx, hy, hr] = spine[spine.length - 1];
  const up = (painted - hy) * 0.96, rx = ratio * up * 1.2 / 2;
  const xs = [...spine, ...(sec || [])].map((p) => p[0]), foot = spine[0][2] * 3.2;
  const box = [Math.min(hx - rx * 1.12, Math.min(...xs) - foot), Math.max(hx + rx * 1.12, Math.max(...xs) + foot), -8, painted * 1.05];
  const k = res * Math.min(1, 1100 / Math.max(box[1] - box[0], box[3] - box[2])), lw = Math.max(0.8, painted / 800) / Math.sqrt(res), cols = WILLOW_TONES[tone];
  const cards = [];
  for (const back of [true, false]) {
    const cv = sheetCanvas(box, k, (g) => {
      const r = P2.rng(seed * 31 + (back ? 5 : 11));
      if (back) {                                          // thin broken wash: short leaf dabs, dense at the heart
        for (let i = 0; i < 260; i++) {                    // only a breath of leaf
          const a = (r() - 0.5) * 3.5, f = Math.pow(r(), 0.75) * 0.8, x = hx + Math.sin(a) * rx * f, y = hy + up * 0.08 + Math.cos(a) * up * f * (Math.abs(a) < 1.57 ? 1 : 0.45);
          oval(g, x, y, (5 + r() * 6) * lw, (1.2 + r()) * lw, cols.wash[i % 2], Math.PI / 2 - a * 0.8 + (r() - 0.5) * 0.7);
        }
        willowCrown(g, r, hx - 8, hy, rx * 1.05, up * 1.02, cols.back, lw * 0.75, Math.max(3, limbs - 4));
        return;
      }
      willowTrunk(g, r0, sec ? [spine, sec] : [spine], bur, seed);
      if (sec) { const [sx, sy] = sec[sec.length - 1]; willowCrown(g, r, sx, sy, rx * 0.55, up * 0.7, cols.shoot, lw * 0.85, 5); }
      willowCrown(g, r, hx, hy, rx, up, cols.shoot, lw, limbs);
      const head = Array.from({ length: 14 }, (_, i) => [hx + (i / 13 - 0.5) * hr * 2.6 + (r() - 0.5) * hr * 0.4, hy + (r() - 0.65) * hr, hr * (0.32 + r() * 0.26)]);
      for (const [x, y, q] of head) knot(g, r, x, y, q + 4, q + 3, '#3c2e21');             // the knuckled head
      head.forEach(([x, y, q], i) => { knot(g, r, x, y, q * 0.9, q * 0.8, i % 3 ? '#6a553f' : '#776246'); knot(g, r, x + q * 0.2, y - q * 0.2, q * 0.45, q * 0.35, '#4a3a2a'); });
    });
    cards.push(cutout(K, cv, box, U));
    yield;
  }
  cards.userData = { h: box[3] * U, painted: height };
  return cards;
}
/** a fresh pair of cards from a printed pair, optionally mirrored */
function stampCards(made, mirror) {
  const cards = made.map(copyCard);
  if (mirror) for (const c of cards) { const m = c.children[0]; m.rotation.y = Math.PI; m.position.x *= -1; }
  return cards;
}
/**
 * One willow of the scroll: two printed cards on one hinge (back: paler shoots and a broken grey-green wash;
 * front: own trunk, knuckled head, shoots). Stands at painting (X, Y); returns the popup. Use with `yield*`.
 * height painted px foot to crown top (size) · seed · lean px of head sideways · trunk [[X,Y,halfWidth]] painted
 * outline instead of lean · burls [[side,Y,rx,ry]] · second extra stem [[X,Y,hw]] · top painted crown-top Y when
 * trunk is given · ratio crown width:height (1.4) · tone 'olive'|'grey' · mirror · cache (a Map: same seed = stamp)
 */
export function* willow(K, X, Y, { height = 300, seed = 1, mirror = false, yawOff = 0, gap = 0.7, cache = null, ...art } = {}) {
  let made = cache?.get(seed);
  if (!made) { made = yield* printWillow(K, { height, seed, footY: Y, ...art }); cache?.set(seed, made); }
  const scale = height / made.userData.painted;            // a stamp printed at one size, hung at another
  const p = parallelHinge(K, stampCards(made, mirror), X, Y, { gap, scale, yawOff, sway: 0.3, height: made.userData.h * scale });
  yield;
  return p;
}

// ---- K.willow and K.pollard: a few prints shared by the whole page ----------------------------------------------------
// size in world units at scale 1 (the old drawings': pollard 11.5 x 14, willow 10.3 x 10.6); U = 1/38 unit a px.
// shape / fork: trunk [x, y, width] in fractions of the height
const POLLARDS = [
  { shape: [[0, 0, 1.3], [0.03, 0.12], [-0.02, 0.27, 0.85], [0, 0.44, 0.95]] },
  { shape: [[0, 0, 1.25], [-0.03, 0.13], [-0.09, 0.28, 0.85], [-0.14, 0.43, 0.9]], seed: 5 },
  { shape: [[0, 0, 1.25], [0.06, 0.13], [0.1, 0.27, 0.85], [0.16, 0.42, 0.9]], seed: 9 },
  { shape: [[0, 0, 1.3], [0.08, 0.12], [-0.06, 0.28, 0.85], [0.03, 0.45, 0.9]], seed: 12 },
  { shape: [[0, 0, 1.3], [-0.04, 0.2, 0.8], [-0.1, 0.45, 0.75]], fork: [[0.01, 0.03, 0.8], [0.09, 0.19, 0.65], [0.17, 0.37, 0.5]], seed: 17 },
].map((v, i) => ({ height: 528, seed: 61 + i, ...v }));
const SLIM = [
  [[0, 0, 1.3], [0.02, 0.15], [-0.01, 0.3, 0.85], [0.01, 0.46, 0.8]],
  [[0, 0, 1.3], [-0.04, 0.14], [-0.05, 0.3, 0.85], [-0.1, 0.45, 0.8]],
  [[0, 0, 1.3], [0.07, 0.13], [0.04, 0.29, 0.85], [0.1, 0.44, 0.8]],
].map((shape, i) => ({ height: 403, seed: 83 + i, shape, girth: 0.6, ratio: 1.46, limbs: 6, tone: 'grey', burls: [] }));
const SHARED = new Map();
export const sharedPrints = () => SHARED.size;
/** K.pollard / K.willow of the kit: stands at painting (X, Y) at once, k and the spot pick print and mirroring */
export function commonWillow(K, list, X, Y, scale, k) {
  const r = P2.rng(Math.round(X * 7 + Y * 13) + k * 1013 + 5); r();
  const art = list === 'willow' ? SLIM : POLLARDS, i = Math.floor(r() * art.length), id = list + i;
  let made = SHARED.get(id);
  if (!made) {
    const g = printWillow(K, { res: 1.2, ...art[i] }); let s; while (!(s = g.next()).done);
    made = keep(K, s.value); SHARED.set(id, made);
  }
  return turnable(parallelHinge(K, stampCards(made, r() < 0.5), X, Y, { gap: 0.55, scale, sway: list === 'willow' ? 0.35 : 0.22, height: made.userData.h * scale }));
}
/** shared prints survive disposeObject: their materials and textures are marked kept */
function keep(K, cards) {
  for (const c of cards) c.traverse((o) => { for (const m of [o.material, o.customDepthMaterial].flat()) if (m) { m.kept = true; for (const t of [m.map, m.alphaMap]) if (t && t !== K.H.paper.map) t.userData.kept = true; } });
  return cards;
}
function turnable(h) {
  // callers turn trees by hand (turns meant for crossed cards): printed cards stay turned toward the view
  const e = h.group.rotation, clamp = (a) => Math.max(-0.3, Math.min(0.3, a));
  Object.defineProperty(e, 'y', { get: () => e._y, set: (a) => { e._y = clamp(a); e._onChangeCallback(); } });
  e.y = e.y;
  h.sight = false;                                          // a tree, not a construction the lens looks past
  return h;
}

// ---- THE BARE TREE (K.bareTree): crooked knotted trunk on a small root foot, limbs tapering into clusters of twigs -----
const BARE_H = 380;                                       // box px of the crown top; U = 1/38 unit a px
/** strokes of one tree as polylines of [x, y, width]: wood (trunk, limbs) and twigs, scaled to BARE_H high */
function growBare(seed, lean) {
  const r = P2.rng(seed * 389 + 17); r();
  const wood = [], twigs = [], roots = [], knots = [], R = (a) => (r() - 0.5) * a;
  const clump = (x, y, a, L) => {                                       // a cluster of fine twigs, each with spurs
    for (let i = 0; i < 4; i++) {
      let px = x, py = y, b = a + (i / 3 - 0.5) * 2.1 + R(0.45); const l = L * (0.6 + r() * 0.6), p = [[px, py, 2.7]];
      for (let k = 1; k <= 3; k++) {
        b += R(0.8) + (1.57 - b) * 0.1; px += Math.cos(b) * l / 3; py += Math.sin(b) * l / 3; p.push([px, py, 2.7 - k * 0.4]);
        const c = b + (k % 2 ? 0.95 : -0.95) + R(0.4), q = l * (0.18 + r() * 0.16);
        if (r() < 0.6) twigs.push([[px, py, 1.8], [px + Math.cos(c) * q, py + Math.sin(c) * q, 1.5]]);
      }
      twigs.push(p);
    }
  };
  // a crooked limb from (x, y) at angle a, L long, w wide at its root; depth 0 ends in twigs
  const limb = (x, y, a, L, w, depth) => {
    const n = 4, p = [[x, y, w]], w1 = w * (depth ? 0.58 : 0.3); let b = a, turn = r() < 0.5 ? 1 : -1;
    for (let k = 1; k <= n; k++) {
      turn = -turn; b += turn * (0.22 + r() * 0.42) + (a - b) * 0.55;    // the elbows of an old tree
      x += Math.cos(b) * L / n; y += Math.sin(b) * L / n; const ww = w + (w1 - w) * k / n; p.push([x, y, ww]);
      if (k === 2 && depth) {                                            // a side branch on the outside of the elbow
        const c = b + turn * (0.75 + r() * 0.4); limb(x, y, c + (1.57 - c) * 0.2, L * (0.42 + r() * 0.22), ww * 0.55, depth - 1);
      } else if (k < n && r() < (depth ? 0.35 : 0.5)) clump(x, y, b + turn * 0.9, 18 + r() * 14);
      if (w > 9 && k < n && r() < 0.45) knots.push([x + turn * ww * 0.3, y, ww * (0.26 + r() * 0.14)]);
    }
    wood.push(p);
    if (depth) for (const s of [-1, 1]) limb(x, y, b + s * (0.3 + r() * 0.4) + (1.57 - b) * 0.15, L * (0.56 + r() * 0.2), w1 * 0.9, depth - 1);
    else clump(x, y, b, 30 + r() * 18);
  };
  const W = 38 + r() * 8, trunk = [[0, 0, W * 1.2], [R(14) + lean * 8, 26, W * 0.82], [lean * 30 + R(26), 62, W * 0.74], [lean * 40 + R(30), 98, W * 0.66], [lean * 70 + R(20), 132, W * 0.62]];
  wood.push(trunk);
  const [tx, ty, tw] = trunk[4];
  limb(tx, ty, 1.57 - lean * 0.5 + R(0.3), 100, tw * 0.82, 2);
  limb(tx, ty - 3, 2.45 + R(0.3), 105, tw * 0.62, 2);
  limb(tx, ty - 3, 0.7 + R(0.3), 105, tw * 0.62, 2);
  { const [x, y, w] = trunk[2 + (seed % 2)]; limb(x, y, seed % 2 ? 0.35 : 2.8, 70, w * 0.35, 1); }
  for (const [s, len] of [[-1, 1.25], [1, 1.1], [-0.4, 0.7], [0.5, 0.9]]) roots.push([[s * W * 0.15, 30, W * 0.34], [s * W * len * 0.62, 9 + R(5), W * 0.26], [s * W * len, -1, 3.5]]);
  knots.push([trunk[2][0] + R(8), trunk[2][1], W * 0.2], [trunk[1][0] + R(16), trunk[1][1] + 8, W * 0.12]);
  let top = 0; for (const p of [...wood, ...twigs]) for (const q of p) top = Math.max(top, q[1]);
  const k = BARE_H / top;                                               // every drawing is one height, with its own girth
  const fit = (l) => l.map(([x, y, w]) => [x * k, y * k, Math.max(1.4, w * Math.min(1, k * 1.1))]);
  return { wood: wood.map(fit), twigs: twigs.map(fit), roots: roots.map(fit), knots: knots.map(([x, y, q]) => [x * k, y * k, q * k]) };
}
function tapered(g, pts, col) {
  g.strokeStyle = col; g.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) { g.lineWidth = (pts[i - 1][2] + pts[i][2]) / 2; g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke(); }
}
/** two cards: a paler second tree's limbs behind (depth), the dark trunk and its own twigs in front */
function printBare(K, seed, lean) {
  const front = growBare(seed, lean), back = growBare(seed + 40, -lean * 0.6);
  const all = [front, back].flatMap((t) => [...t.wood, ...t.twigs, ...t.roots]).flat();
  const box = [Math.min(...all.map((p) => p[0])) - 24, Math.max(...all.map((p) => p[0])) + 24, -6, BARE_H * 1.05];
  const k = Math.min(1.25, 1200 / (box[1] - box[0]));
  const cards = [true, false].map((isBack) => cutout(K, sheetCanvas(box, k, (g) => {
    const t = isBack ? back : front, r = P2.rng(seed + 3);
    if (isBack) {                                                       // grey, lifted off the root, a little narrower
      g.translate(0, 34); g.scale(0.92, 0.86);
      for (const l of t.wood.slice(1)) tapered(g, l, '#80776c');
      for (let i = 0; i < t.twigs.length; i += 3) tapered(g, t.twigs[i], '#80776c');
      return;
    }
    for (const l of [...t.roots, ...t.wood]) tapered(g, catmull(l, 5), '#3d352e');
    for (const l of t.twigs) tapered(g, l, '#453b33');
    for (const l of t.wood) if (l[0][2] > 9) {                           // worn bark: broken dry strokes along the thick wood
      const q = catmull(l, 6);
      for (let i = 2; i < q.length; i += 2) if (r() < 0.75) { const [x, y, w] = q[i], o = (r() - 0.62) * w * 0.55, [px, py] = q[i - 1]; inkStroke(g, [[px + o, py], [x + o + (r() - 0.5) * 3, y]], w * 0.14, w * 0.08, r() < 0.55 ? '#6c6054' : '#29231f'); }
    }
    for (const [x, y, q] of t.knots) inkStroke(g, [[x - q * 0.3, y + q], [x + q * 0.15, y], [x - q * 0.05, y - q * 1.1]], q * 0.6, q * 0.15, '#3a312a');   // a torn scar, not a ringed dot
    for (let i = 0; i < 22; i++) { const x = (r() - 0.5) * 110, y = -3 + r() * 4; inkStroke(g, [[x, y], [x + (r() - 0.5) * 14, y + 5 + r() * 12]], 2.6, 1.3, i % 3 ? '#6a5c40' : '#453b2c'); }
  }), box, 1 / 38));
  return keep(K, cards);
}
const BARES = [[3, 0], [11, 0.55], [19, -0.6], [27, 0.25], [42, -0.3]];      // [seed, lean]
/** K.bareTree of the kit: stands at painting (X, Y) at once; k and the spot pick print and mirroring */
export function commonBare(K, X, Y, scale, k) {
  const r = P2.rng(Math.round(X * 7 + Y * 13) + k * 1013 + 11); r();
  const i = Math.floor(r() * BARES.length), id = 'bare' + i;
  let made = SHARED.get(id);
  if (!made) { made = printBare(K, ...BARES[i]); made.userData = { h: BARE_H / 38 }; SHARED.set(id, made); }
  return turnable(parallelHinge(K, stampCards(made, r() < 0.5), X, Y, { gap: 0.4, scale, sway: 0.2, height: made.userData.h * scale }));
}
