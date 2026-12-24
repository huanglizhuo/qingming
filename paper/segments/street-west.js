// 6 城外街市, west half: X 6800-8550 of source/scroll.png. Covered ox carts with real wheels and shafts, two sedan
// parties, market umbrellas and flower stalls, old pollard willows, hall and shop fronts, near hipped roof and eatery.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold, prismFold } from 'papercraft/lib/paperkit-3d.js';
import { C, builders, table, MAT } from '../pieces.js';

const { shade, mix, rgba, draw2: D } = P2;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const FLOWERS = [7300, 945];                            // foot of the front step of the flower stand
// every tree of this half: [X, Y of the trunk foot as painted, size, seed, mirror]; seed and mirror pick the shared print
export const TREES = [
  [6830, 270, 0.64, 0, false], [6944, 318, 0.71, 2, false], [7188, 420, 0.62, 1, true], [7325, 465, 0.57, 4, false],
  [6962, 540, 0.69, 3, true], [7269, 597, 0.67, 5, false], [7080, 692, 0.74, 1, false], [7245, 725, 0.71, 2, true],
  [7955, 432, 0.67, 3, true], [8140, 502, 0.85, 0, false], [8225, 508, 0.77, 2, true], [8340, 527, 0.82, 1, false],
  [8462, 548, 0.9, 0, true],
  [6832, 1250, 0.95, 1, false], [6862, 1315, 0.98, 2, true], [6945, 1365, 1.04, 0, false],
  [8025, 1390, 0.98, 2, false], [8228, 1242, 1.04, 1, true], [8330, 1368, 0.92, 3, false],
];
const LEVEL = -11.6 * Math.PI / 180;                 // local +x along painting +X, local -z along painting -Y
const KV = 38.8;                                     // painting Y px a standing unit rises above its ground footprint (pitch 41)
const rect = (x0, y0, w, h) => [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]];
const oct = (cx, cy, rx, ry, n = 12) => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos(i / n * Math.PI * 2), cy + ry * Math.sin(i / n * Math.PI * 2)]);
const piece = (draw, w, h, name, flip, rock) => P2.drawnPiece((g, ink) => { g.save(); if (flip) g.scale(-1, 1); draw(g, ink); g.restore(); }, { w, h, res: 64, name, rock });

// A unit of vertical card height projects 27.1 screen px and a painting Y px of ground projects ~0.70 screen px at pitch 41.
// originAt finds the world (x,z) of a group's ground origin so that local point (lx, h, lz) lands on painted (X, Y).
const originAt = (K, X, Y, h, lx, lz, yaw) => {
  const [fx, fz] = K.full(X, Y + KV * h);
  const ox = lx * Math.cos(yaw) + lz * Math.sin(yaw), oz = -lx * Math.sin(yaw) + lz * Math.cos(yaw);
  return [fx - ox, fz - oz];
};

// ---- figure print (same proportions as pieces.js person: head centre at y = 2.96 for standing poses) --------------------
const FPOSE = {
  fold: { n: [-0.62, 0.25, 0.12, 0.34], f: [0.66, 0.35, 0.3, 0.44] },
  walk: { n: [-0.78, 0.35, -0.72, -0.12], f: [0.78, 0.42, 0.98, 0.12], stride: 0.5, lean: 0.06 },
  point: { n: [-0.66, 0.3, -0.3, 0.02], f: [0.95, 0.8, 1.62, 1.0], lean: 0.1 },
  shout: { n: [-0.72, 0.4, -0.35, 0.0], f: [0.92, 0.85, 0.52, 1.2], lean: 0.12 },
  lean: { n: [0.05, 0.25, 0.72, 0.12], f: [0.72, 0.45, 1.05, 0.2], lean: 0.42 },
  reach: { n: [0.3, 0.55, 1.05, 0.35], f: [0.85, 0.85, 1.5, 0.75], lean: 0.5 },
  haul: { n: [0.2, 0.75, 0.95, 1.12], f: [0.75, 1.0, 1.25, 1.3], lean: -0.3, stride: 0.5 },
  carry: { n: [-0.8, 0.4, -0.62, -0.1], f: [0.9, 0.55, 0.78, 1.08], stride: 0.45 },
  porter: { n: [-0.5, 0.45, -0.2, 0.9], f: [0.7, 0.5, 0.4, 1.0], lean: 0.45, stride: 0.5 },
  sit: { n: [-0.66, 0.3, -0.36, -0.02], f: [0.68, 0.32, 0.38, -0.02] },
  lead: { n: [-0.55, 0.32, -1.15, 0.2], f: [0.8, 0.4, 0.95, 0.15], stride: 0.45, lean: 0 },
  bearerPole: { n: [0.42, 0.5, 0.78, 0.8], f: [0.66, 0.5, 0.98, 0.8], stride: 0.5, lean: 0.05 },
};

export function folkPaint(o = {}) {
  const pose = FPOSE[o.pose] ? o.pose : 'fold';
  const top = o.bare ? shade(C.skin, -0.06) : (o.top || C.blue), low = o.low || C.cream, hat = o.hat || 'cloth';
  const draw = (g, ink) => {
    const waist = pose === 'sit' ? 1.05 : 1.6, p = o.handY ? { ...FPOSE[pose], n: [0.42, 0.5, 0.78, o.handY - waist], f: [0.66, 0.5, 0.98, o.handY - waist] } : FPOSE[pose], st = p.stride || 0.22, topD = shade(top, -0.16);
    const arm = ([ex, ey, hx, hy], sx, c) => { g.fillStyle = ink(c); P2.fillLimb(g, sx, 0.86, ex, ey, hx, hy, 0.44, 0.32); g.fillStyle = ink(C.skin); D.ell(g, hx, hy, 0.14, 0.13); };
    // an arm that moves is its own card, pinned at the shoulder; hands on a rod, rope, fan or pole stay still
    const still = o.fan || o.rod || o.ropeTo || o.handY, swing = { deg: 8, hz: 0.8 }, slow = { deg: 5, hz: 0.25 };
    const nearM = { walk: swing, shout: { deg: 5, hz: 0.4, kind: 'now' }, reach: slow, sit: { deg: 2, hz: 0.2, kind: 'now' } }[pose];
    const farM = { walk: { ...swing, lag: 0.5 }, lead: { ...swing, lag: 0.5 }, point: { deg: 6, hz: 0.3, kind: 'now' }, reach: { ...slow, lag: 0.15 } }[pose];
    const limb = (name, a, sx, c, m) => m && !still ? ink.part(name, sx, 0.86, m, () => arm(a, sx, c)) : arm(a, sx, c);
    if (waist < 1.6) {
      g.fillStyle = ink(shade(C.wood, -0.2)); D.rect(g, -0.66, 0, 0.16, 0.8); D.rect(g, 0.5, 0, 0.16, 0.8); D.rect(g, -0.78, 0.72, 1.56, 0.22, 0.05);
      for (const k of [-1, 1]) { g.fillStyle = ink(shade(C.skin, -0.1)); P2.fillLimb(g, k * 0.36, 0.95, k * 0.4, 0.5, k * 0.38, 0.1, 0.34, 0.24);
        g.fillStyle = ink(shade(C.straw, -0.2)); D.rect(g, k * 0.38 - 0.22, 0, 0.44, 0.17, 0.07);
        g.fillStyle = ink(shade(low, k * 0.06)); P2.fillLimb(g, k * 0.18, waist, k * 0.29, 1.1, k * 0.36, 0.95, 0.5, 0.44); }
      g.fillStyle = ink(low); D.poly(g, [[-0.46, waist + 0.14], [0.46, waist + 0.14], [0.3, waist - 0.34], [-0.3, waist - 0.34]]);
    } else if (o.long) {
      g.fillStyle = ink(C.ink); D.rect(g, -st - 0.2, 0, 0.44, 0.36, 0.08); D.rect(g, st - 0.16, 0, 0.46, 0.36, 0.08);
      g.fillStyle = ink(low); D.poly(g, [[-0.5, 1.8], [0.46, 1.8], [0.74, 0.32], [0.3, 0.2], [-0.3, 0.22], [-0.72, 0.34]]);
      g.fillStyle = ink(shade(low, -0.2), 'print'); D.poly(g, [[-0.2, 1.7], [-0.13, 1.7], [-0.2, 0.3], [-0.3, 0.3]]); D.poly(g, [[0.2, 1.7], [0.27, 1.7], [0.42, 0.34], [0.33, 0.32]]);
    } else {
      g.fillStyle = ink(shade(C.skin, -0.1)); P2.fillLimb(g, -0.18, 1.1, -st, 0.7, -st - 0.06, 0.1, 0.36, 0.24); P2.fillLimb(g, 0.18, 1.1, st + 0.1, 0.8, st, 0.1, 0.36, 0.24);
      g.fillStyle = ink(shade(C.straw, -0.2)); D.rect(g, -st - 0.26, 0, 0.46, 0.17, 0.07); D.rect(g, st - 0.16, 0, 0.46, 0.17, 0.07);
      g.fillStyle = ink(low); D.poly(g, [[-0.46, 1.7], [0.46, 1.7], [st + 0.28, 0.6], [st - 0.14, 0.54], [0, 1.0], [0.1 - st, 0.52], [-st - 0.3, 0.6]]);
      if (o.stripes) { g.fillStyle = ink(shade(C.wood, -0.15), 'print'); for (const x of [-0.42, -0.22, -0.02, 0.18, 0.38]) D.rect(g, x, 0.68, 0.07, 0.86); }
    }
    if (o.basketPole) {          // two dark woven boat-shaped baskets, the ends turned up, slung on cords
      const load = (x, y) => {
        g.fillStyle = ink(shade(C.wood, -0.3)); D.ell(g, x, 2.5, 0.12, 0.09);   // the knot round the pole, its pin
        const hull = () => { g.beginPath(); g.moveTo(x - 1.0, y + 0.42); g.quadraticCurveTo(x, y - 0.02, x + 1.0, y + 0.42); g.quadraticCurveTo(x + 0.66, y - 0.62, x, y - 0.62); g.quadraticCurveTo(x - 0.66, y - 0.62, x - 1.0, y + 0.42); g.closePath(); };
        g.fillStyle = ink(shade(C.wood, -0.12)); hull(); g.fill();
        g.save(); hull(); g.clip(); g.strokeStyle = ink(shade(C.wood, -0.35), 'print'); g.lineWidth = 0.06;
        for (let k = -1.8; k < 1.9; k += 0.22) { g.beginPath(); g.moveTo(x + k - 0.45, y - 0.65); g.lineTo(x + k + 0.45, y + 0.45); g.moveTo(x + k + 0.45, y - 0.65); g.lineTo(x + k - 0.45, y + 0.45); g.stroke(); }
        g.restore();
        g.strokeStyle = ink(shade(C.wood, -0.3)); g.lineWidth = 0.13; g.beginPath(); g.moveTo(x - 1.0, y + 0.42); g.quadraticCurveTo(x, y - 0.02, x + 1.0, y + 0.42); g.stroke();
        g.fillStyle = ink(mix(C.straw, C.ochre, 0.55)); D.poly(g, [[x - 0.66, y + 0.12], [x + 0.66, y + 0.12], [x, 2.52]]);   // the ground seen between the cords
        for (const k of [-0.66, -0.22, 0.22, 0.66]) { g.fillStyle = ink(shade(C.wood, -0.3), 'print'); P2.fillLimb(g, x + k, y + 0.14, x + k * 0.5, (y + 2.55) / 2, x, 2.52, 0.06, 0.06); }
      };
      for (const [i, x, y] of [[0, -1.78, 0.9], [1, 1.78, 1.3]]) ink.part(`load${i}`, x, 2.5, { deg: 3, hz: 0.8, lag: i / 2, back: true }, () => load(x, y));
      g.fillStyle = ink(shade(C.wood, -0.1)); P2.fillLimb(g, -2.15, 2.48, 0, 2.55, 2.2, 2.5, 0.17, 0.17);
    }
    g.save(); g.translate(0, waist); g.rotate(-(p.lean || 0));
    if (!o.noArms) limb('armF', p.f, 0.32, topD, farM && { ...farM, back: true });
    g.fillStyle = ink(top); D.poly(g, [[-0.6, -0.45], [0.58, -0.45], [0.48, 0.1], [0.5, 0.72], [0.3, 1.06], [-0.32, 1.06], [-0.54, 0.7], [-0.48, 0.1]]);
    g.fillStyle = ink(o.bare ? C.cream : (o.belt || C.ink), 'print'); D.rect(g, -0.52, -0.02, 1.02, 0.14);
    if (!o.back && !o.bare) { g.fillStyle = ink(C.cream, 'print'); D.poly(g, [[-0.2, 1.06], [0.26, 1.06], [0.1, 0.62]]); }
    if (o.pattern) { g.fillStyle = ink(C.wood, 'print'); for (const [x, y] of [[-0.32, 0.85], [0.05, 0.88], [0.34, 0.72], [-0.18, 0.52], [0.22, 0.35], [-0.34, 0.2]]) D.ell(g, x, y, 0.075, 0.075); }
    if (o.pack) {
      g.fillStyle = ink(mix(C.straw, C.wood, 0.25)); D.ell(g, -0.74, 1.35, 0.86, 0.62, -0.25);
      g.fillStyle = ink(shade(C.straw, 0.12)); D.ell(g, -0.78, 1.46, 0.66, 0.38, -0.25);
      g.fillStyle = ink(shade(C.wood, -0.1), 'print'); for (const x of [-1.1, -0.72, -0.36]) D.rect(g, x, 0.85, 0.08, 1.0);
    }
    const y = 1.36;
    const head = (v = 0) => {
      if (hat === 'cloth') { g.fillStyle = ink(C.ink); g.beginPath(); g.roundRect(-0.36, y + 0.18, 0.42, 0.5, 0.16); g.fill(); }
      if (hat === 'bun') { g.fillStyle = ink(C.ink); D.ell(g, -0.06, y + 0.5, 0.18, 0.18); }
      g.fillStyle = ink(C.skin); D.ell(g, 0, y, 0.35, 0.41);
      if (o.beard) { g.fillStyle = ink('#76685b'); D.poly(g, [[-0.24, y - 0.14], [-0.05, y - 0.25], [0.16, y - 0.25], [0.3, y - 0.14], [0.27, y - 0.34], [0.12, y - 0.53], [-0.04, y - 0.47], [-0.2, y - 0.32]]); }
      if (o.back) {
        g.fillStyle = ink('#5a4a40'); g.beginPath(); g.roundRect(-0.32, y - 0.2, 0.64, 0.5, 0.18); g.fill();
        g.fillStyle = ink(C.ink); D.poly(g, [[-0.05, y + 0.12], [-0.2, y - 0.62], [-0.06, y - 0.62], [0.02, y + 0.12]]); D.poly(g, [[-0.02, y + 0.12], [0.08, y - 0.62], [0.22, y - 0.6], [0.06, y + 0.12]]);
      }
      if (!o.back) {
        g.strokeStyle = ink(C.ink, 'print'); g.lineWidth = 0.055; g.lineCap = 'round';
        g.beginPath(); g.moveTo(-0.08, y + 0.02); g.lineTo(0.0, y + 0.05); g.moveTo(0.15, y + 0.02); g.lineTo(0.22, y + 0.05); g.stroke();
        g.fillStyle = ink(shade(C.skin, -0.22), 'print'); D.ell(g, 0.1, y - 0.1, 0.038, 0.055);
      }
      if (!o.back) { g.fillStyle = ink(C.ink); D.poly(g, [[-0.37, y + 0.24], [-0.22, y + 0.24], [-0.27, y - 0.1], [-0.34, y - 0.04]]); D.poly(g, [[0.36, y + 0.22], [0.25, y + 0.22], [0.31, y - 0.06], [0.36, y - 0.01]]); }
      if (hat === 'straw') { g.fillStyle = ink(C.straw); D.poly(g, [[-0.78, y + 0.12], [0.8, y + 0.12], [0.1, y + 0.66], [-0.08, y + 0.66]]); }
      else if (hat === 'wide') {
        g.fillStyle = ink('#4d3e33'); D.ell(g, 0, y + 0.2, 0.88, 0.22);
        g.fillStyle = ink(shade(C.straw, -0.25)); D.ell(g, 0, y + 0.38, 0.42, 0.24);
        g.fillStyle = ink(shade(C.wood, -0.1), 'print'); D.ell(g, 0, y + 0.31, 0.43, 0.05);
      } else { if (hat !== 'cloth') { g.fillStyle = ink(C.ink); D.ell(g, -0.1, y + 0.52, 0.16, 0.14); }
        g.fillStyle = ink(hat === 'pale' ? C.cream : hat === 'wrap' ? '#5f5045' : shade(C.ink, 0.12)); g.beginPath(); g.moveTo(-0.39, y + 0.04); g.quadraticCurveTo(-0.4, y + 0.45, -0.02, y + 0.47); g.quadraticCurveTo(0.35, y + 0.45, 0.37, y + 0.17); g.closePath(); g.fill(); }
      if (v && !o.back) {   // the other faces: a moustache; or heavy brows and, on the beardless, a tuft on the chin
        g.strokeStyle = ink('#3a2c24', 'print'); g.lineWidth = 0.05; g.beginPath();
        if (v === 1) { g.moveTo(-0.04, y - 0.23); g.quadraticCurveTo(0.11, y - 0.13, 0.27, y - 0.23); }
        else { g.moveTo(-0.11, y + 0.09); g.lineTo(0.03, y + 0.11); g.moveTo(0.13, y + 0.11); g.lineTo(0.25, y + 0.08); if (!o.beard) { g.moveTo(0.05, y - 0.27); g.lineTo(0.1, y - 0.36); g.lineTo(0.16, y - 0.27); } }
        g.stroke();
      }
    };
    if (o.rod) head(); else ink.part('head', 0, y - 0.36, o.eat ? { deg: 8, hz: 0.25, kind: 'dip', variants: 3 } : { deg: 4, hz: 0.25, kind: 'now', variants: 3 }, head);
    if (!o.noArms) limb('armN', p.n, -0.34, shade(top, 0.05), nearM);
    g.restore();
    if (o.fan) {   // round brown-red fan held across the chest, its stick in the near hand
      g.fillStyle = ink(C.wood); P2.fillLimb(g, -0.34, 1.5, 0.05, 1.62, 0.4, 1.74, 0.1, 0.1);
      g.fillStyle = ink(mix(C.red, C.wood, 0.6)); D.ell(g, 0.82, 1.88, 0.74, 0.5, 0.3);
      g.fillStyle = ink(shade(mix(C.red, C.wood, 0.6), -0.2), 'print'); D.ell(g, 0.86, 1.9, 0.52, 0.32, 0.3);
      g.fillStyle = ink(C.skin); D.ell(g, -0.14, 1.56, 0.17, 0.15);
    }
    if (o.rod) { g.fillStyle = ink(shade(C.wood, -0.25)); P2.fillLimb(g, -0.5, 2.25, 0.8, 2.6, 2.3, 2.9, 0.1, 0.08); }
    if (o.ropeTo) {
      const [ex, ey] = o.ropeTo, mx = (-1.15 + ex) / 2, my = (1.8 + ey) / 2 - 0.12;
      g.fillStyle = ink(shade(C.wood, -0.08));
      P2.fillLimb(g, -1.15, 1.8, (-1.15 + mx) / 2, (1.8 + my) / 2, mx, my, 0.16, 0.15);
      P2.fillLimb(g, mx, my, (mx + ex) / 2, (my + ey) / 2, ex, ey, 0.15, 0.13);
    }
  };
  const bw = o.ropeTo ? 5.8 : (o.basketPole ? 5.6 : 4.9);
  const rock = ['walk', 'lead', 'carry'].includes(pose) ? { deg: 1.4, hz: 0.8 } : pose === 'porter' || pose === 'haul' ? { deg: 1, hz: 0.45 }
    : pose === 'bearerPole' ? { deg: 0.5, hz: 0.8 } : { deg: pose === 'sit' ? 0.3 : 0.7, hz: 0.2 };
  return piece(draw, bw, 4.7, o.name || 'folk', !!o.flip, rock);
}

// ---- animals ----------------------------------------------------------------------------------------------------------
// side view facing +x: high shoulder hump, hollow before the hip, deep belly, head lowered into the yoke. One cut
// outline (layered: false, so no lip seams across the body); the values are painted on it.
const OXPOSE = {   // [knee, hoof] of near fore, near hind, far fore, far hind; drop: how far the head hangs
  pull: { drop: 0.15, nf: [[1.42, 0.82], [1.02, 0.12]], nh: [[-2.12, 0.88], [-2.55, 0.12]], ff: [[1.72, 0.88], [2.12, 0.12]], fh: [[-1.02, 0.82], [-0.86, 0.12]] },
  step: { drop: -0.1, nf: [[1.86, 1.0], [1.4, 0.48]], nh: [[-1.46, 0.86], [-1.32, 0.12]], ff: [[0.62, 0.86], [0.58, 0.12]], fh: [[-2.16, 0.9], [-2.34, 0.12]] },
  brace: { drop: 0.5, nf: [[1.55, 0.82], [1.95, 0.12]], nh: [[-1.95, 0.98], [-1.6, 0.12]], ff: [[0.85, 0.76], [0.72, 0.12]], fh: [[-2.5, 0.9], [-2.75, 0.12]] },
  trudge: { drop: 0.02, nf: [[1.05, 0.8], [1.2, 0.12]], nh: [[-1.6, 0.92], [-1.95, 0.12]], ff: [[1.8, 1.02], [1.6, 0.42]], fh: [[-1.2, 0.86], [-1.05, 0.12]] },
};
function oxPrint({ c = '#8c6a4c', pose = 'pull', noTail = false } = {}) {
  const q = OXPOSE[pose], hd = q.drop, far = shade(c, -0.5), belly = shade(c, -0.3), back = shade(c, 0.3), line = shade(c, -0.55), hoof = '#33261d';
  const draw = (g, ink) => {
    const leg = (hx, hy, [[kx, ky], [fx, fy]], w, col) => {
      g.fillStyle = ink(col);
      P2.fillLimb(g, hx, hy, (hx + kx) / 2 + 0.06, (hy + ky) / 2, kx, ky, w, 0.33);
      P2.fillLimb(g, kx, ky, (kx + fx) / 2, (ky + fy) / 2, fx, fy, 0.33, 0.22);
      D.ell(g, kx, ky, 0.18, 0.19);
      g.fillStyle = ink(hoof); D.poly(g, [[fx - 0.19, fy - 0.11], [fx + 0.27, fy - 0.11], [fx + 0.14, fy + 0.13], [fx - 0.13, fy + 0.13]]);
    };
    leg(0.8, 1.7, q.ff, 0.56, far); leg(-1.35, 1.9, q.fh, 0.62, far);
    if (!noTail) ink.part('tail', -2.14, 2.9, { deg: 10, hz: 0.6, kind: 'now', back: true }, () => { g.fillStyle = ink(belly); P2.fillLimb(g, -2.1, 2.96, -2.44, 2.36, -2.32, 1.35, 0.3, 0.12); g.fillStyle = ink(line); D.ell(g, -2.31, 1.25, 0.15, 0.3); g.fillStyle = ink(belly); D.poly(g, [[-2.16, 2.8], [-2.46, 1.12], [-1.5, 1.5]]); });
    const body = () => {
      g.beginPath(); g.moveTo(-2.14, 3.02);
      g.bezierCurveTo(-1.9, 3.34, -1.55, 3.34, -1.3, 3.12);                       // hip point
      g.bezierCurveTo(-0.95, 2.9, -0.55, 2.86, -0.15, 3.02);                      // the hollow
      g.bezierCurveTo(0.2, 3.2, 0.35, 3.86, 0.86, 3.84);                          // shoulder hump
      g.bezierCurveTo(1.34, 3.82, 1.4, 3.1, 1.72, 2.92 - hd * 0.3);
      g.bezierCurveTo(1.98, 2.78 - hd * 0.6, 2.2, 2.82 - hd, 2.46, 2.66 - hd);    // poll
      g.bezierCurveTo(2.82, 2.4 - hd, 3.08, 2.02 - hd, 3.22, 1.78 - hd);
      g.bezierCurveTo(3.36, 1.52 - hd, 3.16, 1.34 - hd, 2.92, 1.36 - hd);         // muzzle
      g.bezierCurveTo(2.66, 1.4 - hd, 2.5, 1.7 - hd, 2.2, 1.82 - hd * 0.8);       // jaw
      g.bezierCurveTo(2.0, 1.6 - hd * 0.4, 1.9, 1.2, 1.34, 1.14);                 // dewlap and chest
      g.bezierCurveTo(0.7, 1.2, 0.5, 0.86, -0.15, 0.9);                           // deep belly
      g.bezierCurveTo(-0.8, 0.94, -1.05, 1.5, -1.42, 1.5);
      g.bezierCurveTo(-1.95, 1.55, -2.34, 1.9, -2.34, 2.42);
      g.bezierCurveTo(-2.36, 2.72, -2.28, 2.9, -2.14, 3.02); g.closePath();
    };
    g.fillStyle = ink(c); body(); g.fill();
    g.save(); body(); g.clip();
    g.fillStyle = ink(belly, 'print'); D.ell(g, -0.1, 0.9, 1.9, 0.78); D.ell(g, 1.95, 1.3 - hd * 0.5, 0.55, 0.62, -0.5); D.ell(g, -2.35, 1.9, 0.55, 0.9);
    g.fillStyle = ink(back, 'print'); D.ell(g, -1.55, 3.22, 0.66, 0.3, 0.12); D.ell(g, 0.76, 3.68, 0.62, 0.32, 0.1); D.ell(g, -0.35, 3.06, 0.95, 0.17, 0.06); D.ell(g, 1.65, 2.95 - hd * 0.4, 0.5, 0.17, -0.45);
    g.strokeStyle = ink(belly, 'print'); g.lineCap = 'round'; g.lineWidth = 0.07;
    g.beginPath(); g.moveTo(0.3, 2.75); g.quadraticCurveTo(0.08, 2.15, 0.5, 1.6); g.stroke();       // shoulder
    g.beginPath(); g.moveTo(-1.18, 2.45); g.quadraticCurveTo(-0.76, 2.05, -1.14, 1.65); g.stroke(); // haunch
    g.lineWidth = 0.045; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(1.86 + i * 0.17, 2.0 - hd * 0.6 + i * 0.05, 0.42, 3.5, 4.5); g.stroke(); }
    g.restore();
    leg(1.02, 1.72, q.nf, 0.7, shade(c, -0.1)); leg(-1.68, 2.05, q.nh, 0.82, shade(c, -0.1));
    // yoke on the neck in front of the hump, with its bow under the throat
    g.strokeStyle = ink('#3c2a1c'); g.lineWidth = 0.27; g.lineCap = 'round';
    g.beginPath(); g.moveTo(1.22, 3.66); g.quadraticCurveTo(1.82, 3.3, 1.74, 2.6 - hd * 0.4); g.stroke();
    g.strokeStyle = ink('#3c2a1c', 'print'); g.lineWidth = 0.09;
    g.beginPath(); g.moveTo(1.74, 2.65 - hd * 0.4); g.quadraticCurveTo(1.55, 1.5 - hd * 0.3, 1.9, 1.3 - hd * 0.3); g.stroke();
    ink.part('ear', 2.1, 2.34 - hd, { deg: 12, hz: 1.2, kind: 'now' }, () => { g.fillStyle = ink(shade(c, -0.22)); D.poly(g, [[2.14, 2.5 - hd], [1.68, 2.34 - hd], [2.06, 2.14 - hd]]); });
    g.fillStyle = ink(mix(C.skin, c, 0.45)); D.ell(g, 3.05, 1.54 - hd, 0.24, 0.19, -0.6);
    g.fillStyle = ink(C.cream); P2.fillLimb(g, 2.3, 2.6 - hd, 2.06, 3.1 - hd, 2.56, 3.38 - hd, 0.22, 0.07); P2.fillLimb(g, 2.52, 2.54 - hd, 3.14, 2.66 - hd, 3.12, 3.2 - hd, 0.21, 0.06);
    g.fillStyle = ink('#1e140e', 'print'); D.ell(g, 2.64, 2.18 - hd, 0.085, 0.075); D.ell(g, 3.14, 1.54 - hd, 0.05, 0.055);
  };
  return P2.drawnPiece(draw, { w: 7.2, h: 4.6, res: 64, layered: false, name: 'ox-' + pose, rock: { deg: 0.4, hz: 0.2 } });
}

function pigPrint({ c = '#67574b', flip = false } = {}) {
  const d = shade(c, -0.22);
  return piece((g, ink) => {
    g.fillStyle = ink(d); for (const x of [-0.62, 0.58]) D.rect(g, x, 0, 0.22, 0.55, 0.06);
    ink.part('tail', 0.88, 0.92, { deg: 14, hz: 1.2, kind: 'now', back: true }, () => { g.fillStyle = ink(shade(c, -0.28)); P2.fillLimb(g, 0.84, 0.9, 1.16, 1.12, 1.08, 1.22, 0.12, 0.1); });
    g.fillStyle = ink(c); D.ell(g, 0.05, 0.82, 0.92, 0.48);
    ink.part('head', -0.55, 1.0, { deg: 5, hz: 0.25, kind: 'dip' }, () => {
      g.fillStyle = ink(shade(c, -0.05)); P2.fillLimb(g, -0.6, 1.05, -0.92, 0.9, -1.05, 0.72, 0.58, 0.42);
      g.fillStyle = ink(d); D.poly(g, [[-0.78, 1.18], [-0.38, 1.42], [-0.32, 1.12]]);   // floppy ear
      g.fillStyle = ink(shade(C.skin, -0.35)); D.ell(g, -1.14, 0.68, 0.17, 0.19);
      g.fillStyle = ink(d, 'print'); D.ell(g, -0.92, 0.88, 0.045, 0.045);
    });
    g.fillStyle = ink(c); for (const x of [-0.75, -0.38, 0.35, 0.68]) D.rect(g, x, 0, 0.22, 0.5, 0.07);
  }, 2.8, 1.8, 'pig', flip, { deg: 0.5, hz: 0.3 });
}

// ---- small prop prints ------------------------------------------------------------------------------------------------
// a clump of bamboo: thin canes hidden in star-like sprays of narrow dark leaves
function bambooPrint() {
  return piece((g, ink) => {
    const h = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
    // a muted ragged mass behind, so the die cut leaves no bare paper between the sprays
    g.fillStyle = ink('#776f50'); D.poly(g, Array.from({ length: 40 }, (_, i) => { const t = i * Math.PI / 20, r = i % 2 ? 1 : 0.72; return [Math.cos(t) * 1.95 * r, 3.0 + Math.sin(t) * 2.2 * r]; }));
    for (const [x0, x1, top] of [[-0.3, -1.2, 4.4], [0, -0.1, 5.2], [0.25, 0.9, 4.6], [0.1, 1.5, 3.4]]) { g.fillStyle = ink('#4b4a36'); P2.fillLimb(g, x0, 0, (x0 + x1) / 2, top * 0.55, x1, top, 0.12, 0.05); }
    for (let i = 0; i < 55; i++) {
      const t = h(i + 3) * Math.PI * 2, r = Math.sqrt(h(i + 91)), x = Math.cos(t) * 2.05 * r, y = 3.2 + Math.sin(t) * 2.25 * r;
      g.fillStyle = ink(['#2c3228', '#3a4232', '#4d5540'][i % 3]);
      for (const a of [-0.35, -1.15, -1.95, -2.75, i % 2 ? 0.45 : -3.6]) { const q = a + (h(i * 5 + a + 40) - 0.5) * 0.5, dx = Math.cos(q), dy = Math.sin(q), l = 0.85, w = 0.085;
        D.poly(g, [[x, y], [x + dx * l * 0.4 - dy * w, y + dy * l * 0.4 + dx * w], [x + dx * l, y + dy * l], [x + dx * l * 0.4 + dy * w, y + dy * l * 0.4 - dx * w]]); }
    }
  }, 5.4, 6.0, 'bamboo');
}
// one step of the flower stand: its wooden riser down to the ground and a row of round ringed blossoms on top
function flowerRowPrint(n, riser, k) {
  const W = n * 0.8 + 0.3, KINDS = [['#f7ecce', '#e6cf9c', '#b9893f'], ['#d9a85a', '#f1d9a2', '#8a5a26'], ['#f4e6c4', '#d8b36c', '#9a6a2c'], ['#b9604c', '#e3a58c', '#7a3426']];
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#6f4a2e'); D.rect(g, -W / 2, 0, W, riser);
    g.fillStyle = ink('#a9784a', 'print'); D.rect(g, -W / 2, riser - 0.14, W, 0.14);
    g.fillStyle = ink('#4d321f', 'print'); for (let x = -W / 2 + 0.35; x < W / 2; x += 0.8) D.rect(g, x, 0, 0.07, riser - 0.14);
    g.fillStyle = ink('#5f7442'); for (let i = 0; i <= n; i++) { const x = -n * 0.4 + i * 0.8; D.ell(g, x, riser + 0.2, 0.3, 0.16, 0.7); D.ell(g, x, riser + 0.2, 0.3, 0.16, -0.7); }
    for (let i = 0; i < n; i++) {
      const x = -n * 0.4 + 0.4 + i * 0.8, y = riser + 0.42 + (i % 2) * 0.07, [a, b, c] = KINDS[[0, 1, 0, 2, 3, 0, 2][(i + k * 3) % 7]];
      const petals = (r, m, col, how, turn) => { g.fillStyle = ink(col, how); for (let p = 0; p < m; p++) { const t = turn + p / m * Math.PI * 2; D.ell(g, x + Math.cos(t) * r, y + Math.sin(t) * r, r * 0.46, r * 0.46); } D.ell(g, x, y, r, r); };
      g.fillStyle = ink('#4b3420'); D.ell(g, x, y, 0.42, 0.42);
      petals(0.27, 10, a, undefined, i); petals(0.18, 7, b, 'print', i + 0.4); petals(0.095, 5, a, 'print', i);
      g.fillStyle = ink(c, 'print'); D.ell(g, x, y, 0.08, 0.08);
    }
  }, { w: W + 0.3, h: riser + 1.0, res: 64, layered: false, name: 'flower row' });
}

function packBeastPrint({ c = '#6f6358', flip = false } = {}) {
  const d = shade(c, -0.26), ho = shade(c, -0.4), bc = ['#463a30', '#56473b', '#3b3129'];
  return piece((g, ink) => {
    const r = P2.rng(91);
    g.fillStyle = ink(d);
    P2.fillLimb(g, -1.1, 1.95, -1.3, 1.05, -1.22, 0.12, 0.36, 0.22); P2.fillLimb(g, 1.05, 1.95, 1.32, 1.05, 1.45, 0.12, 0.36, 0.22);
    ink.part('tail', -1.72, 2.42, { deg: 12, hz: 0.7, kind: 'now', back: true }, () => { g.fillStyle = ink(d); P2.fillLimb(g, -1.66, 2.45, -2.05, 1.95, -1.95, 1.25, 0.18, 0.12); });
    g.fillStyle = ink(c);
    D.ell(g, -0.82, 2.12, 0.96, 0.78); D.ell(g, 0.08, 2.1, 1.26, 0.75); D.ell(g, 0.95, 2.25, 0.72, 0.8);
    g.fillStyle = ink(shade(c, -0.12)); P2.fillLimb(g, -1.5, 1.95, -1.6, 1.05, -1.7, 0.12, 0.42, 0.24); P2.fillLimb(g, 0.65, 1.95, 0.76, 1.05, 0.84, 0.12, 0.42, 0.24);
    g.fillStyle = ink(ho); for (const x of [-1.86, -1.38, 0.66, 1.25]) D.rect(g, x, 0.02, 0.38, 0.2, 0.07);
    ink.part('head', 1.35, 2.45, { deg: 5, hz: 0.2, kind: 'dip' }, () => {
      g.fillStyle = ink(shade(c, -0.05)); P2.fillLimb(g, 1.12, 2.52, 1.78, 2.72, 2.2, 2.35, 0.92, 0.66);
      g.fillStyle = ink(c); D.ell(g, 2.26, 2.3, 0.48, 0.34); g.fillStyle = ink(shade(c, -0.14)); D.ell(g, 2.55, 2.1, 0.26, 0.2, -0.25);
      g.fillStyle = ink(c); P2.fillLimb(g, 2.08, 2.56, 1.96, 2.95, 1.98, 3.2, 0.2, 0.1); P2.fillLimb(g, 2.28, 2.56, 2.36, 2.94, 2.42, 3.12, 0.18, 0.09);
      g.fillStyle = ink('#3a3028'); P2.fillLimb(g, 1.05, 2.86, 1.6, 3.06, 2.02, 2.86, 0.22, 0.14);
      g.fillStyle = ink(C.ink, 'print'); D.ell(g, 2.3, 2.4, 0.055, 0.055);
      g.strokeStyle = ink(shade(C.wood, -0.3), 'print'); g.lineWidth = 0.06; g.beginPath(); g.moveTo(1.85, 2.72); g.quadraticCurveTo(2.3, 2.5, 2.62, 2.1); g.stroke();
    });
    ink.part('load', 0, 2.6, { deg: 0 }, () => {
      // dark brushwood bundles on a wooden pack saddle, tied down
      g.fillStyle = ink('#7c5f42'); D.rect(g, -1.58, 2.56, 2.96, 0.3, 0.08);
      for (const [bx, by, k] of [[-0.92, 3.2, 0], [0.34, 3.24, 1]]) {
        g.fillStyle = ink(bc[k]); D.ell(g, bx, by, 1.0, 0.68);
        for (let i = 0; i < 9; i++) {
          const x0 = bx + (r() - 0.5) * 1.1, x1 = bx + (r() - 0.5) * 2.0, y1 = by + 0.62 + r() * 0.52;
          g.fillStyle = ink(bc[(i + k) % 3]); P2.fillLimb(g, x0, by - 0.15, (x0 + x1) / 2, by + 0.3, x1, y1, 0.18, 0.11);
        }
        g.fillStyle = ink('#8c7862', 'print'); for (let i = -2; i <= 2; i++) D.ell(g, bx + i * 0.32, by + 0.28 + (i % 2) * 0.12, 0.07, 0.05);
        g.fillStyle = ink('#2f2721', 'print'); D.rect(g, bx - 0.38, 2.52, 0.11, 1.34); D.rect(g, bx + 0.3, 2.52, 0.11, 1.34);
      }
    });
  }, 6.0, 4.8, 'pack animal with brushwood', flip, { deg: 0.4, hz: 0.25 });
}

function thatchCounterPrint() {
  return piece((g, ink) => {
    g.fillStyle = ink(shade(C.wood, -0.2)); D.rect(g, -1.88, 0, 3.76, 1.46, 0.05);
    g.fillStyle = ink(C.wood); D.rect(g, -1.98, 1.34, 3.96, 0.24, 0.05);
    g.fillStyle = ink(shade(C.wood, -0.38), 'print'); for (let x = -1.55; x <= 1.6; x += 0.45) D.rect(g, x, 0.06, 0.055, 1.24);
    const cols = [mix(C.ochre, C.wood, 0.45), mix(C.straw, C.wood, 0.38), '#8a6844', mix(C.cream, C.wood, 0.28)];
    [[-1.36, 1.86, 0.46], [-0.52, 1.92, 0.48], [0.34, 1.84, 0.44], [1.22, 1.9, 0.48]].forEach(([x, y, rx], i) => {
      g.fillStyle = ink(cols[i]); D.poly(g, [[x - rx, 1.48], [x + rx, 1.48], [x + rx * 1.1, y], [x - rx * 1.1, y]]);
      g.fillStyle = ink(shade(cols[i], -0.32)); D.ell(g, x, y, rx * 1.1, 0.14);
      g.fillStyle = ink(shade(cols[i], 0.12), 'print'); D.rect(g, x - rx * 0.85, 1.62, rx * 1.7, 0.07);
    });
    g.fillStyle = ink(mix(C.straw, C.cream, 0.3)); D.poly(g, [[-0.08, 1.5], [0.78, 1.5], [0.64, 2.14], [0.06, 2.14]]);
    g.fillStyle = ink('#6d5438', 'print'); D.ell(g, 0.35, 2.14, 0.3, 0.08);
  }, 4.2, 2.6, 'stall baskets counter', false);
}

function thatchStallPaint(P, Ls) {
  const b = P.box, cT = MAT;
  P.gradient(shade(cT, 0.04), shade(cT, -0.24), 0); P.felt(0.65);
  P.draw((k) => {
    for (let y = b.y0; y < b.y1; y += 0.34) {
      const j = Math.round(y * 10) % 3;
      k.fillStyle = j === 0 ? rgba(shade(cT, -0.38), 0.62) : rgba(shade(cT, 0.12), 0.42);
      k.fillRect(b.x0, y, b.w, j === 0 ? 0.09 : 0.045);
    }
    k.strokeStyle = rgba(shade(cT, -0.38), 0.45); k.lineWidth = 0.045;
    for (let x = b.x0; x < b.x1; x += 0.22) { k.beginPath(); k.moveTo(x, b.y0); k.lineTo(x + 0.15, b.y1); k.stroke(); }
  });
  P.layer((g) => {
    g.fillStyle = shade(cT, -0.24);
    for (let x = b.x0; x < b.x1; x += 0.26) { g.beginPath(); g.roundRect(x, b.y0 - 0.05, 0.28, 0.32 + (Math.abs(x * 7) % 0.12), 0.1); g.fill(); }
  }, shade(cT, -0.22), { depth: 0.7 });
  P.layer(rectC(0, Ls - 0.18, b.w, 0.18), mix(C.straw, C.wood, 0.55));
}

function goodsPilePrint(k = 0) {
  return piece((g, ink) => {
    g.fillStyle = ink(shade(C.straw, -0.15)); D.poly(g, [[-1.35, 0], [1.35, 0], [1.55, 0.85], [-1.55, 0.85]]);
    for (const [x, y] of [[-0.8, 0.95], [0, 1.05], [0.8, 0.92], [-0.4, 1.42], [0.4, 1.4]]) { g.fillStyle = ink(k ? C.straw : C.cream); D.ell(g, x, y, 0.48, 0.38); }
    g.fillStyle = ink(shade(C.straw, -0.32), 'print'); for (let x = -1.2; x < 1.3; x += 0.34) D.rect(g, x, 0.08, 0.06, 0.72);
    g.fillStyle = ink(C.wood); D.rect(g, -1.5, 0.78, 3.0, 0.16);
  }, 3.2, 2.2, 'goods basket', k % 2 === 1);
}

function fencePrint(k = 0) {
  return piece((g, ink) => {
    g.fillStyle = ink(shade(C.wood, -0.06));
    for (const x of [-2.05, -0.72, 0.72, 2.05]) D.rect(g, x - 0.12, 0, 0.24, 1.45 + ((x * 10 + k) % 2) * 0.1, 0.04);
    g.fillStyle = ink(C.wood); D.rect(g, -2.25, 0.25, 4.5, 0.22, 0.04); D.rect(g, -2.25, 1.08, 4.5, 0.22, 0.04);
    g.fillStyle = ink(shade(C.straw, -0.15)); D.rect(g, -2.25, 0.62, 4.5, 0.3, 0.03);
    g.fillStyle = ink(shade(C.wood, -0.35), 'print'); for (let x = -2.0; x < 2.1; x += 0.42) D.rect(g, x, 0.28, 0.05, 0.98);
  }, 4.6, 1.8, 'plank fence', false);
}

function spreadArmPrint(c, left) {
  return makeArmPts(c, left);
}
function makeArmPts(c, left) {
  const s = left ? -1 : 1;
  const pts = [[0, -0.2], [s * 0.85, 0.02], [s * 1.32, -0.2], [s * 1.42, -0.02], [s * 1.25, 0.2], [s * 0.85, 0.32], [0, 0.22]];
  return [pts, (P) => { P.fill(c); P.felt(0.5); P.layer([[s * 1.2, -0.2], [s * 1.44, -0.08], [s * 1.4, 0.14], [s * 1.22, 0.18]], C.skin); }];
}

// ---- folded constructions ---------------------------------------------------------------------------------------------
const mkCardFn = (H) => (pts, paint, pr, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.07, edgeWidth: 0.055, pxPerUnit: pr.pxPerUnit, effects: pr.effects, seed: pr.seed + (pr.n = (pr.n || 0) + 1), ...o });

function tilePaint(c, pitch = 0.48, course = 0.5) {
  return (P) => {
    const b = P.box, n = Math.max(1, Math.floor((b.w / 2 - 0.15) / pitch)), xs = Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * pitch);
    P.gradient(shade(c, -0.24), shade(c, -0.4), 0); P.felt(0.5);
    P.layer((g) => { g.fillStyle = c; for (const x of xs) { g.beginPath(); g.roundRect(x - 0.16, b.y0 + 0.12, 0.32, b.h - 0.16, 0.14); g.fill(); } }, c, { depth: 0.85 });
    P.draw((g) => {
      for (let i = 0; i < xs.length; i++) {
        const x = xs[i], d = 0.06 * Math.sin(i * 2.7);
        g.fillStyle = shade(c, 0.13 + d); g.fillRect(x - 0.11, b.y0 + 0.14, 0.1, b.h - 0.2);
        g.fillStyle = shade(c, -0.32); g.fillRect(x + 0.11, b.y0 + 0.12, 0.09, b.h - 0.16);
        g.fillStyle = shade(c, -0.18); for (let y = b.y0 + course; y < b.y1 - 0.2; y += course) g.fillRect(x - 0.16, y, 0.32, 0.045);
      }
      g.fillStyle = mix(c, C.cream, 0.32); for (const x of xs) { g.beginPath(); g.arc(x, b.y0 + 0.14, 0.13, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = shade(C.wood, -0.05); g.fillRect(b.x0, b.y0, b.w, 0.09);
    });
  };
}

const rectC = (cx, y0, w, h) => rect(cx - w / 2, y0, w, h);

function timberPrint(w, wh, cWall = C.plaster) {
  return (P) => {
    P.gradient(shade(cWall, 0.02), shade(cWall, -0.12), 0.4); P.felt(0.5);
    for (const x of [-w / 2 + 0.18, 0, w / 2 - 0.18]) P.layer(rectC(x, 0, 0.28, wh), C.wood);
    P.layer(rectC(0, 0, w, 0.28), mix(C.wood, C.ochre, 0.3));
    P.layer(rectC(0, wh - 0.3, w, 0.3), C.wood);
  };
}

// tiled hall with lattice windows and closed double doors; shop variant has a real open bay and goods room
function hallHouse(H, pr, { w = 14.6, d = 2.4, wh = 1.45, rh = 0.95, c = mix(C.tile, C.ochre, 0.36), mode = 'hall', originX = 0 } = {}) {
  const card = mkCardFn(H), G = H.THREE.Group ? () => new H.THREE.Group() : null;
  const holes = mode === 'shop' ? { front: [rectC(-1.2, 0.05, 3.4, wh - 0.34)] } : {};
  const front = (P) => {
    P.gradient(mix(C.plaster, C.ochre, 0.18), shade(C.plaster, -0.12), 0.4); P.felt(0.5);
    if (mode === 'hall') {
      const win = (cx) => {
        const wy = wh * 0.14, whh = wh * 0.56;
        P.layer(rectC(cx, wy, 2.05, whh), C.wood);
        P.layer(rectC(cx, wy + 0.06, 1.8, whh - 0.12), mix(C.cream, C.straw, 0.35));
        P.draw((k) => { k.fillStyle = shade(C.wood, -0.1); for (let i = 0; i < 6; i++) k.fillRect(cx - 0.82 + i * 0.31, wy + 0.06, 0.075, whh - 0.12); for (let j = 0; j < 4; j++) k.fillRect(cx - 0.88, wy + 0.12 + j * (whh - 0.18) / 4, 1.76, 0.06); });
        P.layer(rectC(cx, wy - 0.12, 2.2, 0.16), C.wood);
      };
      // painted layout (hall centre ~7340): windows at X ~7295 and ~7500, double door ~7395, side door ~7555
      const toL = (X) => (X - 7340) / 33;
      win(toL(7295)); win(toL(7500));
      const doorX = toL(7395), dw = 2.3, dh = wh * 0.78;
      P.layer(rectC(doorX, 0.02, dw + 0.3, dh + 0.06), shade(C.wood, -0.2));
      for (const s of [-1, 1]) {
        const cx = doorX + s * dw / 4;
        P.layer(rectC(cx, 0.05, dw / 2 - 0.06, dh - 0.05), mix(C.ochre, C.wood, 0.35));
        P.layer(rectC(cx, dh * 0.52, dw / 2 - 0.22, dh * 0.4), mix(C.cream, C.ochre, 0.4));
        P.draw((k) => { k.fillStyle = C.wood; for (let i = 0; i < 4; i++) k.fillRect(cx - dw / 4 + 0.15 + i * 0.24, dh * 0.52, 0.055, dh * 0.4); for (let j = 0; j < 4; j++) k.fillRect(cx - dw / 4 + 0.12, dh * 0.55 + j * 0.13, dw / 2 - 0.24, 0.05); });
      }
      P.draw((k) => { k.fillStyle = C.ink; k.fillRect(doorX - 0.04, 0.03, 0.08, dh); });
      P.layer(rectC(toL(7565), 0.02, 1.0, wh - 0.2), shade(C.wood, -0.35));
      for (const u of [-w / 2 + 0.16, toL(7180), toL(7350), toL(7452), w / 2 - 0.16]) P.layer(rectC(u, 0, 0.28, wh), C.wood);
      P.layer(rectC(0, wh - 0.28, w, 0.28), C.wood);
      P.layer(rectC(0, 0, w, 0.22), mix(C.wood, C.ochre, 0.35));
    } else if (mode === 'shop') {
      // open shop: left lattice shutter, open bay hole in the middle-left, timber frame, right counter
      const shX = -w / 2 + 0.85;
      P.layer(rectC(shX, 0.12, 1.45, wh - 0.35), C.wood);
      P.draw((k) => { k.fillStyle = C.straw; for (let i = 0; i < 5; i++) k.fillRect(shX - 0.6 + i * 0.27, 0.18, 0.12, wh - 0.48); k.fillStyle = C.wood; for (let j = 0; j < 4; j++) k.fillRect(shX - 0.64, 0.3 + j * 0.32, 1.28, 0.06); });
      for (const u of [-w / 2 + 0.16, -3.05, 0.72, w / 2 - 0.16]) P.layer(rectC(u, 0, 0.3, wh), C.wood);
      P.layer(rectC(2.9, 0.35, 3.2, wh - 0.65), shade(C.wood, -0.2));
      P.layer(rectC(2.9, 0.32, 2.9, wh - 0.95), C.ochre);
      P.layer(rectC(2.9, 0.85, 2.2, 0.5), C.cream);
      P.layer(rectC(0, wh - 0.28, w, 0.28), C.wood);
    } else {
      // plain timber-framed house wall: plaster or ochre infill, one lattice window and a brown plank door
      P.gradient(mix(C.plaster, C.ochre, 0.3), shade(C.plaster, -0.12), 0.4); P.felt(0.5);
      P.layer(rectC(-w * 0.2, 0.02, 1.15, wh - 0.2), shade(C.wood, -0.3));
      P.layer(rectC(-w * 0.2, 0.05, 0.9, wh - 0.28), C.wood);
      P.layer(rectC(w * 0.2, wh * 0.36, 1.35, wh * 0.46), C.wood);
      P.layer(rectC(w * 0.2, wh * 0.39, 1.1, wh * 0.4), C.cream);
      P.draw((k) => { k.fillStyle = C.wood; for (let i = 0; i < 4; i++) k.fillRect(w * 0.2 - 0.5 + i * 0.3, wh * 0.39, 0.06, wh * 0.4); k.fillRect(w * 0.2 - 0.52, wh * 0.55, 1.04, 0.06); });
      for (const u of [-w / 2 + 0.16, 0, w / 2 - 0.16]) P.layer(rectC(u, 0, 0.28, wh), C.wood);
      P.layer(rectC(0, wh - 0.26, w, 0.26), C.wood);
      P.layer(rectC(0, 0, w, 0.2), mix(C.wood, C.ochre, 0.3));
    }
  };
  const g = boxFold({ w, d, wallH: wh, roofH: rh, overhang: 0.32, paper: H.paper, seed: pr.seed, print: pr, holes, paints: {
    front, gable: timberPrint(d, wh, mix(C.plaster, C.ochre, 0.25)), roof: tilePaint(c),
  } });
  if (mode === 'shop') {
    const { front: fw } = g.userData.parts;
    const room = card(rectC(0, 0, w - 0.4, wh - 0.2), (P) => { P.fill(shade(C.wood, -0.55)); P.felt(0.5);
      P.layer(rectC(-0.6, 0.12, 3.6, 0.22), C.ochre); P.layer(rectC(-0.6, 0.34, 3.3, 0.5), shade(C.ochre, -0.25));
      for (const [x, y] of [[-1.6, 0.98], [-1.0, 1.05], [-0.4, 0.95], [0.2, 1.02]]) P.layer(oct(x, y, 0.32, 0.24, 10), C.cream); }, pr, { contact: null, folds: [] });
    room.position.set(0, 0.02, -0.14); fw.add(room);
  }
  const { ridge } = g.userData.parts, OV = 0.32, half = w / 2 + OV;
  const rTop = Array.from({ length: 19 }, (_, i) => { const t = 1 - i / 9; return [t * half, 0.32 + 0.4 * Math.pow(Math.abs(t), 6)]; });
  ridge.add(card([[-half + 0.2, -0.06], [half - 0.2, -0.06], ...rTop], (P) => { P.fill(mix(c, C.cream, 0.5)); P.layer(rectC(0, 0.05, P.box.w, 0.1), shade(c, -0.2)); }, pr, { folds: ['bottom'] }));
  g.userData.follow(1);
  return g;
}

// sloped woven mat awning on four ground-hinged posts: every part folds outward flat onto the page
function matAwning(H, pr, { w = 6, d = 3.4, hBack = 3.6, hFront = 2.9, OVf = 0.4, roofPaint = null } = {}) {
  const card = mkCardFn(H), G = () => new H.THREE.Group(), g = G();
  const zB = -d / 2, zF = d / 2 + OVf, dz = zF - zB, dy = hFront - hBack, Ls = Math.hypot(dz, dy);
  const thOpen = Math.atan2(dz, dy), thFlat = -Math.PI / 2;
  const posts = [];
  for (const [sx, front] of [[-1, false], [1, false], [-1, true], [1, true]]) {
    const pv = G(), hh = front ? hFront : hBack, yf = front ? 0.09 : 0.15, zz = front ? zF : zB, s = front ? 1 : -1;
    pv.position.set(sx * (w / 2 - 0.2), yf, zz); g.add(pv);
    pv.add(card(rectC(0, 0, 0.22, hh), (P) => { P.fill(C.wood); P.felt(0.4); P.layer(rectC(0, hh - 0.35, 0.24, 0.12), C.straw); }, pr, { back: 'mirror', folds: ['bottom'], thickness: 0.06 }));
    posts.push({ pv, s, yf });
  }
  const roofPv = G(); roofPv.position.set(0, 0.32, zB); g.add(roofPv);
  roofPv.add(card([[-w / 2 - 0.35, 0], [w / 2 + 0.35, 0], [w / 2 + 0.35, Ls], [-w / 2 - 0.35, Ls]], (P) => {
    if (roofPaint) { roofPaint(P, Ls); return; }
    const b = P.box, cM = MAT;
    P.gradient(shade(cM, 0.02), shade(cM, -0.16), 0); P.felt(0.6);
    P.draw((k) => { k.lineWidth = 0.06; for (const [sg, col] of [[1, shade(cM, 0.14)], [-1, shade(cM, -0.3)]]) { k.strokeStyle = col; k.beginPath(); for (let i = -40; i < 40; i++) { k.moveTo(i * 0.42, b.y0 - 0.1); k.lineTo(i * 0.42 + sg * (b.h + 0.3), b.y1 + 0.1); } k.stroke(); } });
    for (const u of [-w * 0.34, 0, w * 0.34]) P.layer(rectC(u, 0, 0.16, Ls), C.wood, { depth: 0.6 });
    P.layer(rectC(0, Ls - 0.16, w + 0.7, 0.2), C.wood);
  }, pr, { back: 'mirror', folds: ['bottom'], thickness: 0.06 }));
  g.userData.follow = (p) => {
    const kp = ss(0.05, 0.5, p), kr = ss(0.25, 0.95, p);
    for (const { pv, s, yf } of posts) { pv.position.y = yf * (1 - kp); pv.rotation.x = s * Math.PI / 2 * (1 - kp); }
    roofPv.position.y = 0.32 + (hBack - 0.32) * kr;
    roofPv.rotation.x = thFlat + (thOpen - thFlat) * kr;
  };
  g.userData.follow(1);
  return g;
}

function slopeSpec(B0, B1, T0, T1, yFold) {
  const eb = [B1[0] - B0[0], 0, B1[2] - B0[2]], Lb = Math.hypot(eb[0], eb[2]), ex = [eb[0] / Lb, eb[2] / Lb];
  const yawP = Math.atan2(-ex[1], ex[0]), ez = [-ex[1], ex[0]];
  const xc = (B0[0] + B1[0]) / 2, zc = (B0[2] + B1[2]) / 2, yB = B0[1], yT = T0[1];
  const dx = (T0[0] + T1[0]) / 2 - xc, dz = (T0[2] + T1[2]) / 2 - zc;
  const dzRun = dx * ez[0] + dz * ez[1], uShift = dx * ex[0] + dz * ex[1];
  const dy = yT - yB, Ls = Math.hypot(dy, dzRun), thO = Math.atan2(dzRun, dy);
  const thF = dzRun > 0 ? -Math.PI / 2 : Math.PI / 2;
  const bh = Lb / 2, th = Math.hypot(T1[0] - T0[0], T1[2] - T0[2]) / 2;
  return { yawP, xc, zc, yB, yf: yFold, thO, thF, pts: [[-bh, 0], [bh, 0], [uShift + th, Ls], [uShift - th, Ls]] };
}
function addPanel(g, list, card, pr, B0, B1, T0, T1, yFold, paint, stage, extraOpts = {}) {
  const s0 = slopeSpec(B0, B1, T0, T1, yFold), s = s0.thO > 0 ? slopeSpec(B1, B0, T1, T0, yFold) : s0, G = g.constructor, og = new G(), pv = new G();
  og.position.set(s.xc, 0, s.zc); og.rotation.y = s.yawP; og.add(pv); g.add(og);
  pv.add(card(s.pts, paint, pr, { back: 'mirror', folds: ['bottom'], thickness: 0.06, ...extraOpts }));
  list.push({ pv, yB: s.yB, yf: s.yf, thO: s.thO, thF: s.thF, stage });
  return s;
}
const applyPanel = (it, k) => { it.pv.position.y = it.yf + (it.yB - it.yf) * k; it.pv.rotation.x = it.thF + (it.thO - it.thF) * k; };

function barPts(x0, y0, x1, y1, w) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  return [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]];
}

function bigTilePaint(c, seedK = 0) {
  return tilePaint(c, 0.5, 0.48);
}

// near hip-and-gable (xieshan) roof in node-local world-aligned coords: two main slopes through gable eaves, back hip,
// vertical gable pentagon flush on the slope planes (timber triangle above, white plaster and posts below), ridge and chiwen ornaments
function xieshanRoof(H, pr, { c = mix(C.tile, C.ochre, 0.36) } = {}) {
  const card = mkCardFn(H), G = () => new H.THREE.Group(), g = G(), panels = [];
  const specs = [
    { B: [-8.8985, 2.45, 0.0819], B1: [-1.75, 2.45, -5.4197], T: [0.0, 5.1139, 0.0], T1: [7.1485, 5.1139, -5.5016], yf: 0.3, sh: 0.04, seed: 17, st: 2 },
    { B: [3.2593, 2.45, -0.1815], B1: [10.4077, 2.45, -5.6831], T: [0.0, 5.1139, 0.0], T1: [7.1485, 5.1139, -5.5016], yf: 0.35, sh: -0.04, seed: 26, st: 2 },
    { B: [-1.75, 2.45, -5.4197], B1: [10.4077, 2.45, -5.6831], T: [7.1085, 5.1139, -5.5008], T1: [7.1884, 5.1139, -5.5025], yf: 0.4, sh: -0.1, seed: 35, st: 2 }
  ];
  for (const sp of specs) addPanel(g, panels, card, pr, sp.B, sp.B1, sp.T, sp.T1, sp.yf, bigTilePaint(shade(c, sp.sh), sp.seed), sp.st);

  const gablePts = [[-4.4364, 0], [4.4364, 0], [4.4364, 3.0], [2.1659, 5.1139], [-4.4364, 3.0]], yawG = -0.044426, glPos = [-2.1638, -0.0962];
  const ogG = G(); ogG.position.set(glPos[0], 0, glPos[1]); ogG.rotation.y = yawG; g.add(ogG);
  const gPv = G(); ogG.add(gPv);
  gPv.add(card(gablePts, (P) => {
    const eL = gablePts[4], eR = gablePts[2], ap = gablePts[3];
    const uMin = eL[0], uMax = eR[0], wh = eR[1], uA = ap[0], hA = ap[1], wW = uMax - uMin, uMid = (uMin + uMax) / 2;
    P.gradient(C.cream, shade(C.plaster, -0.08), 0.4); P.felt(0.55);
    for (const wx of [uMin + 1.35, uMax - 1.35]) {
      P.layer(rectC(wx, 0.3, 1.3, wh - 0.8), C.wood);
      P.layer(rectC(wx, 0.36, 1.05, wh - 0.94), mix(C.straw, C.cream, 0.4));
      P.draw((k) => { k.fillStyle = C.wood; for (let i = 0; i < 4; i++) k.fillRect(wx - 0.46 + i * 0.28, 0.36, 0.06, wh - 0.94); for (let j = 0; j < 4; j++) k.fillRect(wx - 0.52, 0.48 + j * 0.36, 1.04, 0.055); });
    }
    P.layer([[uMin + 0.1, wh], [uMax - 0.1, wh], [uA, hA - 0.08]], mix(C.plaster, C.wood, 0.3));
    for (const u of [uMin + 0.14, uMin + 2.65, uMax - 2.65, uMax - 0.14]) P.layer(rectC(u, 0, 0.26, wh), C.wood);
    P.layer(rectC(uMid, wh - 0.22, wW, 0.24), shade(C.wood, -0.04), { depth: 0.9 });
    P.layer(rectC(uMid, 0, wW, 0.2), mix(C.wood, C.ochre, 0.3));
    P.layer(barPts(eL[0], eL[1], ap[0], ap[1], 0.3), C.wood, { depth: 1.1 });
    P.layer(barPts(eR[0], eR[1], ap[0], ap[1], 0.3), C.wood, { depth: 1.1 });
    P.layer(rectC(uA, wh, 0.24, hA - wh), C.wood, { depth: 1.0 });
    const tC = 0.38, c1 = [eL[0] + (ap[0] - eL[0]) * tC, wh + (hA - wh) * tC], c2 = [eR[0] + (ap[0] - eR[0]) * tC, wh + (hA - wh) * tC];
    P.layer(rect((c1[0] + c2[0]) / 2 - Math.abs(c2[0] - c1[0]) / 2, c1[1] - 0.08, Math.abs(c2[0] - c1[0]), 0.16), C.wood, { depth: 0.9 });
  }, pr, { back: 'mirror', folds: ['bottom'] }));

  const T0 = specs[0].T, T1 = specs[0].T1;
  const rDx = T1[0] - T0[0], rDz = T1[2] - T0[2], rLen = Math.hypot(rDx, rDz), yawR = Math.atan2(-rDz, rDx), yR = T0[1];
  const ridgeG = G(); ridgeG.rotation.y = yawR; g.add(ridgeG);
  const rcMesh = card(rect(-0.24, -0.32, rLen + 0.48, 0.64), (P) => {
    P.fill(shade(c, -0.24)); P.felt(0.6);
    P.layer(rectC(rLen / 2, -0.09, rLen, 0.18), mix(c, C.cream, 0.2), { depth: 0.9 });
  }, pr, { back: 'mirror', folds: [], thickness: 0.1 });
  rcMesh.rotation.x = -Math.PI / 2; rcMesh.position.set(0, 0.02, 0); ridgeG.add(rcMesh);
  const ornPvs = [];
  for (const [uEnd, s] of [[-0.05, -1], [rLen + 0.05, 1]]) {
    const oG = G(); oG.position.set(uEnd, 0.02, 0); ridgeG.add(oG);
    const pv = G(); oG.add(pv);
    const hp = (x, y) => [s * x, y];
    const pts = [hp(-0.4, 0), hp(0.4, 0), hp(0.32, 0.5), hp(0.52, 1.12), hp(0.4, 1.68), hp(0.12, 1.84), hp(-0.06, 1.48), hp(-0.18, 0.9), hp(-0.38, 0.58)];
    pv.add(card(pts, (P) => {
      P.fill(shade(c, -0.28)); P.felt(0.6);
      P.layer(oct(s * 0.08, 1.18, 0.16, 0.22, 10), mix(c, C.cream, 0.28), { depth: 0.9 });
      P.layer(rectC(0, 0, 0.84, 0.22), shade(c, -0.34), { depth: 0.7 });
    }, pr, { back: 'mirror', folds: ['bottom'], thickness: 0.09 }));
    ornPvs.push(pv);
  }

  g.userData.follow = (p) => {
    const kw = ss(0.05, 0.42, p), kRoof = ss(0.25, 0.96, p), kOrn = ss(0.35, 0.98, p);
    gPv.position.y = 0.14 * (1 - kw); gPv.rotation.x = Math.PI / 2 * (1 - kw);
    for (const it of panels) applyPanel(it, kRoof);
    ridgeG.position.set(T0[0], 0.78 + (yR - 0.78) * kRoof, T0[2]);
    for (const pv of ornPvs) pv.rotation.x = Math.PI / 2 * (1 - kOrn);
  };
  g.userData.follow(1);
  return g;
}

// covered ox cart: two die-cut spoked wheels on an axle, folding barrel-vault canopy of 7 creased woven panels, shafts
function coveredCart(H, pr, { L = 9.6, Lc = 10.4, W = 3.5, R = 2.14, sideTop = 4.35, arch = 1.2, shaftTip = 11.2, shaftY = 1.6, rearStyle = 'mat', cRoof = MAT, cBody = C.wood, trackExtra = 0.3, wheelX = 0, bedFloorY = null, endBaseY = null } = {}) {
  const card = mkCardFn(H), G = () => new H.THREE.Group(), g = G();
  const half = W / 2, zW = half + trackExtra, bedY = bedFloorY ?? (R + 0.08);
  const wheelYfN = 0.15, wheelYfF = 0.21;
  // wheel outline with flat foot, 12 open sectors between 12 spokes
  const wheelPts = [], holes = [], cyFor = (yf) => R - yf;
  const wPts = (cy) => { const out = [], N = 36; for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + 0.13 + (Math.PI * 2 - 0.26) * i / N; out.push([Math.cos(a) * R, cy + Math.sin(a) * R]); } return out; };
  const wheelHoles = (cy) => { const hs = [], nS = 12, gap = 0.1; for (let i = 0; i < nS; i++) { const a0 = i / nS * Math.PI * 2 + gap, a1 = (i + 1) / nS * Math.PI * 2 - gap, poly = []; for (let j = 0; j <= 4; j++) { const a = a0 + (a1 - a0) * j / 4; poly.push([Math.cos(a) * R * 0.25, cy + Math.sin(a) * R * 0.25]); } for (let j = 4; j >= 0; j--) { const a = a0 + (a1 - a0) * j / 4; poly.push([Math.cos(a) * R * 0.76, cy + Math.sin(a) * R * 0.76]); } hs.push(poly); } return hs; };
  const wheelPaint = (cy, tone) => (P) => {
    const wc = shade(cBody, -0.05 + tone);
    P.fill(wc); P.felt(0.6);
    P.draw((k) => { k.strokeStyle = shade(wc, -0.25); k.lineCap = 'butt';
      k.lineWidth = 0.16; k.beginPath(); k.arc(0, cy, R * 0.88, 0, Math.PI * 2); k.stroke();
      for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; k.lineWidth = 0.24; k.beginPath(); k.moveTo(Math.cos(a) * R * 0.22, cy + Math.sin(a) * R * 0.22); k.lineTo(Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8); k.stroke(); } });
    P.layer(oct(0, cy, R * 0.26, R * 0.25, 12), mix(C.wood, C.ochre, 0.35));
    P.layer(oct(0, cy, R * 0.14, R * 0.13, 10), shade(C.wood, 0.1));
    P.draw((k) => { k.fillStyle = C.ink; k.fillRect(-0.16, cy - 0.16, 0.32, 0.32); });
  };
  const wheels = [];
  for (const s of [1, -1]) {
    const yf = s > 0 ? wheelYfN : wheelYfF, cy = cyFor(yf);
    const pv = G(); pv.position.set(wheelX, yf, s * zW); g.add(pv);
    pv.add(card(wPts(cy), wheelPaint(cy, s > 0 ? 0 : -0.08), pr, { holes: wheelHoles(cy), back: 'mirror', folds: ['bottom'], thickness: 0.09 }));
    wheels.push({ pv, s, yf });
  }

  // chassis floor and axle bar on a rising horizontal frame (all horizontal: flat on the ground at p = 0)
  const bed = G(); g.add(bed);
  const hRect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const floorMesh = card(hRect(-L * 0.47, L * 0.47, -half * 0.94, half * 0.94), (P) => { P.fill(shade(C.wood, -0.3)); P.felt(0.5); P.draw((k) => { k.fillStyle = C.ochre; for (let u = -L * 0.44; u < L * 0.45; u += 0.9) k.fillRect(u, -half, 0.12, half * 2); }); }, pr, { back: 'mirror', folds: [], contact: null, thickness: 0.05 });
  floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.y = 0.05; bed.add(floorMesh);
  const axleMesh = card(hRect(-0.16, 0.16, -zW - 0.15, zW + 0.15), (P) => { P.fill(shade(C.wood, -0.2)); }, pr, { back: 'mirror', folds: [], contact: null, thickness: 0.1 });
  axleMesh.rotation.x = -Math.PI / 2; axleMesh.position.set(wheelX, 0.02, 0); bed.add(axleMesh);

  // side walls raised above an open chassis so the big wheels show from the ground up
  const walls = [];
  for (const s of [1, -1]) {
    const pv = G(); pv.position.set(0, 0.1, s * half); g.add(pv);
    const wallH = sideTop - bedY;
    const p = card([[-L / 2, 0], [L / 2, 0], [L / 2, wallH], [-L / 2, wallH]], (P) => {
      P.fill(C.wood); P.felt(0.6);
      const bay = L / 4;
      for (let i = 0; i < 4; i++) { const bx = -L / 2 + (i + 0.5) * bay; P.layer(rectC(bx, 0.16, bay - 0.18, wallH - 0.32), i % 2 ? shade(C.ochre, -0.12) : C.ochre);
        P.layer(rectC(bx, 0.58, bay - 0.46, wallH - 0.85), shade(C.wood, -0.3));
        P.draw((k) => { k.fillStyle = mix(C.straw, C.wood, 0.4); for (let q = 0; q < 4; q++) k.fillRect(bx - bay / 2 + 0.36 + q * 0.34, 0.66, 0.09, wallH - 1.0); }); }
      P.layer(rectC(0, wallH - 0.2, L, 0.22), shade(C.wood, 0.04));
      P.layer(rectC(0, 0, L, 0.24), shade(C.wood, -0.18));
    }, pr, { back: 'mirror', folds: ['bottom'] });
    pv.add(p); walls.push({ pv, s });
  }

  const lowerEnds = [];
  if (rearStyle === 'door') {
    const xE = -(Lc / 2 - 0.06) + 0.09, eb0 = endBaseY ?? bedY, wallH = sideTop - eb0;
    addPanel(g, lowerEnds, card, pr, [xE, eb0, half], [xE, eb0, -half], [xE, sideTop, half], [xE, sideTop, -half], 0.48, (P) => {
      P.fill(shade(C.wood, -0.1)); P.felt(0.6);
      P.draw((k) => { k.fillStyle = shade(C.wood, -0.36); for (let u = -half + 0.32; u < half; u += 0.34) k.fillRect(u, 0.06, 0.05, wallH - 0.12); });
      for (const s of [-1, 1]) {
        const cx = s * half * 0.5;
        P.layer(rectC(cx, 0.12, half - 0.14, wallH - 0.26), mix(C.wood, C.ochre, 0.24));
        P.layer(rectC(cx, wallH * 0.48, half - 0.3, 0.16), shade(C.wood, -0.18));
        P.layer(rectC(cx, wallH * 0.2, half - 0.3, 0.14), shade(C.wood, -0.18));
        P.layer(barPts(cx - half * 0.32, wallH * 0.24, cx + half * 0.32, wallH * 0.45, 0.11), shade(C.wood, -0.2));
      }
      P.layer(rectC(0, 0.04, 0.14, wallH - 0.08), shade(C.wood, -0.42));
      P.layer(rectC(0, wallH - 0.2, 2 * half, 0.2), shade(C.wood, -0.24));
    }, 1);
  }

  // shafts: two horizontal poles and a cross yoke on a rising frame (flat on the ground at p = 0)
  const shaftG = G(); g.add(shaftG);
  const sx0 = L / 2 - 0.7, sLen = shaftTip - sx0;
  for (const s of [1, -1]) {
    const sm = card(hRect(0, sLen, -0.11, 0.11), (P) => { P.fill(C.wood); P.felt(0.5); P.draw((k) => { k.fillStyle = C.straw; for (let u = 1; u < sLen; u += 2.4) k.fillRect(u, -0.12, 0.18, 0.24); }); }, pr, { back: 'mirror', folds: [], contact: null, thickness: 0.07 });
    sm.rotation.x = -Math.PI / 2; sm.position.set(sx0, s === 1 ? 0.03 : 0.06, s * 0.8); shaftG.add(sm);
  }
  const yoke = card(hRect(-0.12, 0.12, -1.25, 1.25), (P) => P.fill(shade(C.wood, -0.1)), pr, { back: 'mirror', folds: [], contact: null, thickness: 0.07 });
  yoke.rotation.x = -Math.PI / 2; yoke.position.set(shaftTip - 0.35, 0.09, 0); shaftG.add(yoke);

  // woven barrel canopy: 7 panels on exact circular-arc joints; flat strip along -z at p = 0
  const Rc = (half * half + arch * arch) / (2 * arch), beta = Math.atan2(half, Rc - arch), n = 9, delta = 2 * beta / n, q = 2 * Rc * Math.sin(delta / 2), yFoldC = 0.3;
  const matPrint = (shadeK = 0) => (P) => {
    const b = P.box, cM = shade(cRoof, shadeK);
    P.gradient(shade(cM, -0.1), shade(cM, -0.24), 0); P.felt(0.6);
    P.draw((k) => { k.lineWidth = 0.05; for (const [sg, col] of [[1, shade(cM, 0.14)], [-1, shade(cM, -0.3)]]) { k.strokeStyle = col; k.beginPath(); for (let i = -50; i < 50; i++) { k.moveTo(i * 0.28, b.y0 - 0.1); k.lineTo(i * 0.28 + sg * (b.h + 0.4), b.y1 + 0.1); } k.stroke(); } });
    for (const x of [-Lc * 0.27, Lc * 0.27]) P.layer(rectC(x, b.y0, 0.1, b.h), shade(C.wood, -0.15), { depth: 0.5 });
    P.layer(rectC(0, b.y0, Lc, 0.12), shade(C.wood, -0.15), { depth: 0.5 });
  };
  const pivots = [], thOpen = [];
  let par = g;
  for (let i = 0; i < n; i++) {
    const pv = G(); if (i) pv.position.y = q; par.add(pv);
    pv.add(card(rect(-Lc / 2, 0, Lc, q), matPrint((i % 3 - 1) * 0.03), pr, { back: 'mirror', folds: ['bottom', 'top'], thickness: 0.05 }));
    const tMid = beta - (i + 0.5) * delta, th0 = -(Math.PI / 2 - tMid);
    pivots.push(pv); thOpen.push(th0); par = pv;
  }
  // end arch boards hinged on their spring line, folding inward flat onto the ground
  const lunePts = [[-half, 0], [half, 0], ...Array.from({ length: 13 }, (_, i) => { const t = beta - 2 * beta * (i + 0.5) / 13; return [Rc * Math.sin(t), Rc * (Math.cos(t) - Math.cos(beta))]; })];
  const lunePaint = (door) => (P) => {
    P.fill(door ? shade(C.wood, -0.15) : cRoof); P.felt(0.6);
    if (door) {
      P.layer(rectC(0, 0.04, half * 1.62, arch * 0.78), shade(C.wood, -0.42));
      P.layer(rectC(0, arch * 0.18, half * 1.38, arch * 0.6), mix(C.straw, C.wood, 0.18));
      P.draw((k) => { k.fillStyle = shade(C.wood, -0.2); for (let i = -4; i <= 4; i++) k.fillRect(i * 0.27 - 0.035, arch * 0.18, 0.07, arch * 0.62); for (let j = 0; j < 4; j++) k.fillRect(-half * 0.7, arch * 0.24 + j * 0.19, half * 1.4, 0.055); });
      P.layer(rectC(0, 0, half * 2, 0.16), shade(C.wood, -0.25));
    } else {
      P.draw((k) => { k.strokeStyle = shade(cRoof, -0.32); k.lineWidth = 0.08; for (let i = -8; i < 8; i++) { k.beginPath(); k.moveTo(i * 0.4, 0.05); k.lineTo(i * 0.4 + 0.9, arch + 0.3); k.stroke(); } });
    }
  };
  const lunettes = [];
  for (const s of [-1, 1]) {                                    // s = -1 rear (-x), s = +1 front (+x)
    const og = G(); og.position.set(s * (Lc / 2 - 0.06), 0.36, 0); og.rotation.y = Math.PI / 2; g.add(og);
    const hp = G(); og.add(hp);
    hp.add(card(lunePts, lunePaint(s < 0 && rearStyle === 'door'), pr, { back: 'mirror', folds: ['bottom'], thickness: 0.06 }));
    lunettes.push({ og, hp, s });
  }

  g.userData.follow = (p) => {
    const kBody = ss(0.06, 0.68, p), kTop = ss(0.24, 0.97, p);
    for (const w of wheels) { w.pv.rotation.x = -w.s * (Math.PI / 2) * (1 - kBody); w.pv.position.y = w.yf; }
    for (const w of walls) { w.pv.rotation.x = w.s * (Math.PI / 2) * (1 - kBody); w.pv.position.y = 0.1 + (bedY - 0.1) * kBody; }
    for (const it of lowerEnds) applyPanel(it, kBody);
    bed.position.y = 0.06 + (bedY - 0.06) * kBody;
    shaftG.position.y = 0.08 + (shaftY - 0.08) * kBody;
    pivots.forEach((pv, i) => {
      if (i === 0) { pv.position.set(0, yFoldC + (sideTop - yFoldC) * kTop, half); pv.rotation.x = -Math.PI / 2 + (thOpen[0] + Math.PI / 2) * kTop; }
      else pv.rotation.x = -delta * kTop;
    });
    for (const { og, hp, s } of lunettes) {
      og.position.y = 0.36 + (sideTop - 0.36) * kTop;
      hp.rotation.x = s * (Math.PI / 2) * (1 - kTop);
    }
  };
  g.userData.follow(1);
  return g;
}

// sedan chair: taller narrower fine-lattice cabin under a domed 5-fold dark lacquer roof, twin bamboo poles on a rising frame
export function sedanChair(H, pr, { face = false, w = 1.85, d = 1.5, wallH = 3.5, arch = 0.88, lift = 0.35, cRoof = shade(C.wood, -0.46), poleY = 2.3, dome = false } = {}) {
  const card = mkCardFn(H), G = () => new H.THREE.Group(), g = G();
  const hw = w / 2, hd = d / 2, wallTop = lift + wallH, yb = lift, poleZ = hd + 0.25;
  const kWallOf = (p) => ss(0.05, 0.5, p), kBody = (p) => ss(0.06, 0.68, p), kTop = (p) => ss(0.24, 0.97, p);

  const walls = [];
  const wallSpec = [
    [[-hw, yb, hd], [hw, yb, hd], [-hw, wallTop, hd], [hw, wallTop, hd], 0.08],
    [[-hw, yb, -hd], [hw, yb, -hd], [-hw, wallTop, -hd], [hw, wallTop, -hd], 0.14],
    [[-hw, yb, hd], [-hw, yb, -hd], [-hw, wallTop, hd], [-hw, wallTop, -hd], 0.2],
    [[hw, yb, hd], [hw, yb, -hd], [hw, wallTop, hd], [hw, wallTop, -hd], 0.26],
  ];
  const cabinPaint = (len) => (P) => {
    P.fill(shade(C.wood, -0.18)); P.felt(0.55);
    P.layer(rectC(0, 0.88, len - 0.28, wallH - 1.28), mix(C.straw, C.wood, 0.26));
    P.draw((k) => {
      k.fillStyle = shade(C.wood, -0.32);
      for (let x = -len / 2 + 0.22; x <= len / 2 - 0.2; x += 0.15) k.fillRect(x, 0.88, 0.042, wallH - 1.28);
      for (let y = 1.02; y < wallH - 0.42; y += 0.23) k.fillRect(-len / 2 + 0.14, y, len - 0.28, 0.045);
    });
    P.layer(rectC(0, 0.16, len - 0.28, 0.6), shade(C.wood, -0.3));
    P.layer(rectC(0, 0.3, len - 0.46, 0.32), shade(C.wood, -0.2));
    for (const x of [-len / 2 + 0.1, len / 2 - 0.1]) P.layer(rectC(x, 0, 0.2, wallH), shade(C.wood, -0.04));
    P.layer(rectC(0, wallH - 0.2, len, 0.2), shade(C.wood, -0.08));
    P.layer(rectC(0, 0, len, 0.18), shade(C.wood, -0.12));
  };
  for (const [B0, B1, T0, T1, yf] of wallSpec) {
    const len = Math.hypot(B1[0] - B0[0], B1[2] - B0[2]);
    const paint = cabinPaint(len);
    addPanel(g, walls, card, pr, B0, B1, T0, T1, yf, face && B0[2] > 0 && B1[2] > 0 ? (P) => { paint(P); P.layer(rectC(0, 1.9, 0.8, 1.1), shade(C.wood, -0.45)); P.layer((k) => D.ell(k, 0, 2.3, 0.27, 0.34), C.skin); P.layer((k) => D.ell(k, 0, 2.62, 0.32, 0.18), C.ink); P.layer(rectC(0, 1.9, 0.7, 0.25), C.blue); } : paint, 1);
  }

  // floor on a rising horizontal group
  const floorG = G(); g.add(floorG);
  const hRect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const floorM = card(hRect(-hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02), (P) => P.fill(shade(C.wood, -0.3)), pr, { back: 'mirror', folds: [], contact: null, thickness: 0.05 });
  floorM.rotation.x = -Math.PI / 2; floorM.position.y = 0.01; floorG.add(floorM);

  // domed 4-fold dark lacquer vault with its rounded arch end facing the viewer (curved eaves across cabin width)
  const halfSpan = hw + 0.2, hCan = halfSpan, Lc = d + 0.34, vaultArch = 0.92;
  const Rc = (halfSpan * halfSpan + vaultArch * vaultArch) / (2 * vaultArch), beta = Math.atan2(halfSpan, Rc - vaultArch), n = 8, delta = 2 * beta / n, q = 2 * Rc * Math.sin(delta / 2), yFoldC = 0.3;
  const canopyG = G(); canopyG.rotation.y = Math.PI / 2; g.add(canopyG);
  const tones = [0.03, -0.02];
  const lacquer = (i) => (P) => {
    const b = P.box, cL = shade(cRoof, tones[i % 2] + 0.1 * Math.sin((i + 0.5) / 8 * Math.PI) - 0.05);
    P.gradient(shade(cL, 0.06), shade(cL, -0.12), 0); P.felt(0.55);
    P.draw((k) => { k.strokeStyle = rgba(mix(cL, C.ochre, 0.3), 0.28); k.lineWidth = 0.05; for (let y = b.y0 + 0.14; y < b.y1; y += 0.22) { k.beginPath(); k.moveTo(b.x0, y); k.quadraticCurveTo(0, y - 0.05, b.x1, y); k.stroke(); } });
    P.layer(rectC(0, q - 0.06, Lc, 0.06), mix(cL, C.cream, 0.18), { depth: 0.45 });
    P.layer(rectC(0, b.y0, Lc, 0.1), shade(cRoof, -0.24), { depth: 0.5 });
  };
  const pivots = [], thOpen = [];
  let par = canopyG;
  for (let i = 0; i < n; i++) {
    const pv = G(); if (i) pv.position.y = q; par.add(pv);
    pv.add(card(rect(-Lc / 2, 0, Lc, q), lacquer(i), pr, { back: 'mirror', folds: ['bottom', 'top'], thickness: 0.05 }));
    const tMid = beta - (i + 0.5) * delta, th0 = -(Math.PI / 2 - tMid);
    pivots.push(pv); thOpen.push(th0); par = pv;
  }
  const joints = [[wallTop, halfSpan]];
  for (let i = 0; i < n; i++) { const [py, pz] = joints[i]; joints.push([py + q * Math.cos(thOpen[i]), pz + q * Math.sin(thOpen[i])]); }
  // front board: the dome's smooth outline with an upturned eave tip at each side
  const arc = joints.map(([y, z]) => [-z, y - wallTop]);
  const lunePts = [[-hCan - 0.04, 0], [-hCan - 0.36, 0.34], [-hCan - 0.06, 0.2], ...arc.slice(1, -1), [hCan + 0.06, 0.2], [hCan + 0.36, 0.34], [hCan + 0.04, 0]];
  const lunettes = [];
  for (const s of [-1, 1]) {
    const og = G(); og.position.set(s * (Lc / 2 - 0.03), 0.38, 0); og.rotation.y = Math.PI / 2; canopyG.add(og);
    const hp = G(); og.add(hp);
    hp.add(card(lunePts, (P) => {
      P.fill(shade(cRoof, -0.02)); P.felt(0.55);
      for (let i = 0; i < arc.length - 1; i++) P.layer(barPts(arc[i][0], arc[i][1], arc[i + 1][0], arc[i + 1][1], 0.12), mix(cRoof, C.ochre, 0.3), { depth: 0.4 });
      for (const sx of [-1, 1]) P.layer(barPts(sx * (hCan - 0.02), 0.12, sx * (hCan + 0.34), 0.32, 0.1), mix(cRoof, C.ochre, 0.3), { depth: 0.4 });
      P.layer(rectC(0, 0, 2 * hCan, 0.14), shade(cRoof, -0.24));
    }, pr, { back: 'mirror', folds: ['bottom'], thickness: 0.05 }));
    lunettes.push({ og, hp, s });
  }

  // twin bamboo carrying poles on a rising horizontal frame (flat at p = 0 above all folded cards)
  const poleG = G(); g.add(poleG);
  for (const s of [1, -1]) {
    const pm = card(rect(-4.8, 0, 9.6, 0.16), (P) => {
      P.fill(mix(C.straw, C.wood, 0.45)); P.felt(0.45);
      P.draw((k) => { k.fillStyle = shade(C.wood, -0.22); for (let x = -4.3; x < 4.5; x += 0.85) k.fillRect(x, -0.02, 0.05, 0.2); k.fillStyle = mix(C.straw, C.cream, 0.3); k.fillRect(-4.7, 0.02, 9.4, 0.04); });
    }, pr, { back: 'mirror', folds: [], contact: null, thickness: 0.05 });
    pm.rotation.x = -Math.PI / 2; pm.position.set(0, s === 1 ? 0.0 : 0.02, s * poleZ); poleG.add(pm);
  }

  // dome: a low four-sided dome over a flared brim whose corners curl up, in place of the barrel
  const domeG = G(); if (dome) {
    canopyG.visible = false; g.add(domeG);
    const skin = (c) => (P) => { P.fill(c); P.felt(0.55); };
    for (let k = 0; k < 4; k++) {
      const A = k % 2 ? hd : hw, Dp = k % 2 ? hw : hd, turn = G(); turn.rotation.y = k * Math.PI / 2; domeG.add(turn);
      const face = (a0, z0, y0, a1, z1, y1, c) => { const m = card([[-a0, 0], [a0, 0], [a1, Math.hypot(z0 - z1, y1 - y0)], [-a1, Math.hypot(z0 - z1, y1 - y0)]], skin(c), pr, { back: 'mirror', folds: [], contact: null, thickness: 0.04, edgeWidth: 0.03 });
        m.position.set(0, y0, z0); m.rotation.x = -Math.atan2(z0 - z1, y1 - y0); turn.add(m); };
      face(A + 0.55, Dp + 0.55, 0, A, Dp, 0.32, shade(cRoof, k % 2 ? -0.06 : 0.02));
      face(A * 0.92, Dp * 0.92, 0.3, A * 0.68, Dp * 0.68, 0.85, shade(cRoof, k % 2 ? 0.02 : 0.12));
      face(A * 0.68, Dp * 0.68, 0.85, 0.06, 0.06, 1.2, shade(cRoof, k % 2 ? 0.08 : 0.18));
      const horn = card([[-0.3, 0], [0.12, -0.04], [0.42, 0.2], [0.5, 0.62], [0.26, 0.28], [-0.05, 0.16]], skin(mix(cRoof, C.ochre, 0.2)), pr, { back: 'mirror', folds: [], contact: null });
      const corner = G(); corner.position.set(k % 3 ? -hw - 0.45 : hw + 0.45, 0, k < 2 ? hd + 0.45 : -hd - 0.45); corner.rotation.y = Math.atan2(-corner.position.z, corner.position.x); corner.add(horn); domeG.add(corner);
    }
    const knob = card(rect(-0.09, 1.15, 0.18, 0.28), skin(shade(cRoof, -0.2)), pr, { back: 'mirror', folds: [] }); domeG.add(knob);
  }

  g.userData.follow = (p) => {
    const kw = kWallOf(p), kb = kBody(p), kt = kTop(p);
    domeG.position.y = 0.3 + (wallTop - 0.3) * kt; domeG.scale.y = 0.08 + 0.92 * kt;
    for (const it of walls) applyPanel(it, kw);
    floorG.position.y = 0.48 + (lift - 0.48) * kb;
    poleG.position.y = 0.58 + (poleY - 0.58) * kb;
    pivots.forEach((pv, i) => {
      if (i === 0) { pv.position.set(0, yFoldC + (wallTop - yFoldC) * kt, hCan); pv.rotation.x = -Math.PI / 2 + (thOpen[0] + Math.PI / 2) * kt; }
      else pv.rotation.x = -delta * kt;
    });
    for (const { og, hp, s } of lunettes) { og.position.y = 0.38 + (wallTop - 0.38) * kt; hp.rotation.x = s * (Math.PI / 2) * (1 - kt); }
  };
  g.userData.follow(1);
  return g;
}

// low flat parasol: shallow dish of creased gores on a pole
function flatUmbrella(H, pr, { r = 2.85, h = 3.2, c = mix(C.straw, C.wood, 0.55), tilt = 0.13, yOff = 0.3 } = {}) {
  const G = () => new H.THREE.Group(), g = G(), n = 14, card = mkCardFn(H);
  g.add(card(rectC(0, 0, 0.24, h), (P) => P.fill(C.wood), pr));
  const top = G(); top.position.set(0, h + yOff, 0.05); g.add(top);
  const t = Math.cos(tilt) * Math.tan(Math.PI / n);
  const pts = [[-0.02, 0], [0.02, 0], [r * t, r], [0, r * 1.02], [-r * t, r]].map(([x, y]) => [x, -y]).reverse();
  const mats = [0.1, -0.05].map((k) => H.printed(pts, (P) => { P.gradient(shade(c, k), shade(c, k - 0.08), 0); P.felt(0.6); P.layer([[-r * t * 0.7, -r * 0.72], [r * t * 0.7, -r * 0.72], [r * t * 0.8, -r * 0.8], [-r * t * 0.8, -r * 0.8]], shade(c, k - 0.24));
    for (const x of [-0.6, 0, 0.6]) P.layer([[-0.02, 0], [0.02, 0], [x * r * t + 0.025, -r * 0.98], [x * r * t - 0.025, -r * 0.98]], shade(c, -0.36), { depth: 0.3 }); }));
  const gores = Array.from({ length: n }, (_, i) => { const turn = G(), pv = G(); turn.rotation.y = i * Math.PI * 2 / n; pv.add(makeCard(pts, { materials: mats[i % 2], paper: H.paper, thickness: 0.05, seed: 1 })); turn.add(pv); top.add(turn); return pv; });
  top.add(card(rectC(0, -0.15, 0.3, 0.36), (P) => P.fill(C.wood), pr, { contact: null }));
  g.userData.follow = (p) => { const k = ss(0.3, 0.95, p); top.rotation.x = Math.PI / 2 * (1 - k); for (const pv of gores) pv.rotation.x = -Math.PI / 2 + tilt * k; };
  g.userData.follow(1);
  return g;
}

// bamboo arch: two arched frames on ground hinges plus roof ties on rising groups
function bambooArch(H, pr, { w = 4.8, h = 3.4, d = 1.8 } = {}) {
  const card = mkCardFn(H), G = () => new H.THREE.Group(), g = G();
  const ow = w / 2, yS = 1.85, bO = h - yS, t = 0.6, iw = ow - t, bi = bO - t;
  const ell = (a, y0, b, n) => Array.from({ length: n + 1 }, (_, i) => { const u = Math.PI * i / n; return [-a * Math.cos(u), y0 + b * Math.sin(u)]; });
  const outerSil = [[-ow, 0], ...ell(ow, yS, bO, 20), [ow, 0]];
  const hole = [[-iw, 0.34], ...ell(iw, yS, bi, 18), [iw, 0.34]];
  const BRUSH = mix(C.wood, C.ink, 0.5);
  const jit = (n) => (Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1) - 0.4;   // uneven twigs, not saw teeth
  const rough = [[-ow, 0], ...ell(ow, yS, bO, 34).map(([x, y], i) => [x * (1 + jit(i) * 0.14), y + jit(i + 40) * 0.24]), [ow, 0]];
  const paint = (P) => { P.fill(BRUSH); P.felt(0.8); P.draw((k) => { for (let i = 0; i < 260; i++) { const u = Math.PI * ((i * 0.618) % 1), r = 0.82 + ((i * 0.381) % 1) * 0.3, x = -ow * r * Math.cos(u), y = yS * Math.min(1, Math.sin(u) * 2) + bO * r * Math.sin(u) * 0.98;
    k.strokeStyle = [mix(C.ink, '#4d5540', 0.4), shade(C.wood, -0.3), mix(C.wood, C.straw, 0.25)][i % 3]; k.lineWidth = 0.07; k.beginPath(); k.moveTo(x - 0.14, y - 0.1); k.lineTo(x + 0.14 * Math.cos(i), y + 0.16); k.stroke(); } }); };
  const wall = (P) => { P.fill(mix(C.wood, C.straw, 0.3)); P.felt(0.5); P.draw((k) => { k.fillStyle = shade(C.wood, -0.2); for (let y = 0.45; y < h - 0.4; y += 0.36) k.fillRect(-ow, y, w, 0.07); k.fillStyle = shade(C.wood, -0.55); k.fillRect(-0.75, 0, 1.5, 2.0); k.fillStyle = mix(C.wood, C.straw, 0.4); for (const x of [-0.86, 0.75]) k.fillRect(x, 0, 0.11, 2.15); k.fillRect(-0.86, 2.0, 1.72, 0.15); }); };
  const frames = [];
  for (const s of [1, -1]) { const pv = G(); pv.position.set(0, 0.1, s * d / 2); g.add(pv); pv.add(card(s > 0 ? rough : [[-ow + 0.45, 0], [-ow + 0.45, 2.1], [ow - 0.45, 2.1], [ow - 0.45, 0]], s > 0 ? paint : wall, pr, { holes: s > 0 ? [hole] : [], back: 'mirror', folds: ['bottom'] })); frames.push({ pv, s }); }
  g.userData.follow = (p) => {
    const k = ss(0.15, 0.95, p);
    for (const { pv, s } of frames) { pv.rotation.x = s * Math.PI / 2 * (1 - k); pv.position.y = 0.1; }
  };
  g.userData.follow(1);
  return g;
}

// ---- people read off full-size crops (u, v = head in full scroll px; fx, fy = painted foot) -----------------------------
// [act, headU, headV, footX, footY, look] -> exported in the standard shape plus explicit foot/look for exact placement.
const FIG = [
  // top hall, shop, pack animals, pole baskets
  ['walk', 7590, 135, 7589, 176, { top: C.cream, low: C.ochre, back: true, hat: 'cloth' }],
  ['stand', 7694, 185, 7696, 252, { pose: 'fold', top: C.blue, low: C.cream, hat: 'cloth', s: 0.5 }],
  ['stand', 7732, 258, 7734, 328, { pose: 'fold', top: C.ochre, low: C.cream, long: true, hat: 'cloth' }],
  ['carry', 7638, 381, 7648, 486, { pose: 'carry', basketPole: true, back: true, top: C.cream, low: C.ochre, hat: 'cloth' }],
  ['stand', 7712, 337, 7712, 412, { pose: 'fold', top: C.blue, low: C.cream, hat: 'cloth', flip: false, s: 0.66 }],
  // groom and horse
  ['stand', 7705, 545, 7707, 657, { pose: 'fold', top: C.cream, low: C.ochre, hat: 'cloth' }],
  ['point', 7729, 495, 7726, 585, { pose: 'point', top: C.cream, low: C.blue, hat: 'cloth' }],
  // sedan party and porters (chair bearers carry chair/lx/lz and stand at their chair's poles in build)
  ['pull', 7805, 556, 7805, 640, { pose: 'bearerPole', top: C.ochre, low: C.cream, hat: 'wrap', flip: false, chair: 0, lx: -4.28, lz: 1.14, handY: 2.8, s: 1 }],  // chair 0 bearer 0
  ['talk', 7853, 528, 7858, 654, { pose: 'fold', top: C.cream, low: C.cream, back: true, hat: 'cloth' }],
  ['pull', 8010, 584, 8010, 648, { pose: 'bearerPole', top: C.cream, low: C.cream, pattern: true, hat: 'wrap', flip: false, chair: 0, lx: 3.02, lz: 1.14, handY: 2.8, s: 1, life: 'bearer' }],  // chair 0 bearer 1
  ['pull', 7940, 528, 7940, 656, { pose: 'bearerPole', top: C.blue, low: C.cream, hat: 'cloth', flip: false, chair: 1, lx: -3.98, lz: -0.84, handY: 2.68, s: 1 }],  // chair 1 bearer 0
  ['pull', 8145, 594, 8145, 664, { pose: 'bearerPole', top: C.cream, low: C.blue, hat: 'wrap', flip: false, chair: 1, lx: 2.62, lz: 1.14, handY: 2.8, s: 1 }],  // chair 1 bearer 1
  ['push', 8218, 548, 8216, 636, { pose: 'porter', pack: true, top: C.ochre, low: C.cream, hat: 'pale', flip: false }],
  ['talk', 8253, 540, 8252, 638, { pose: 'shout', top: C.cream, low: C.blue, hat: 'cloth', flip: true }],
  ['carry', 8285, 588, 8292, 676, { pose: 'porter', pack: true, top: C.cream, low: C.ochre, hat: 'cloth', flip: true }],
  ['carry', 8335, 556, 8340, 650, { pose: 'porter', pack: true, top: C.blue, low: C.cream, hat: 'straw', flip: true }],
  // market: flower sellers, buyers and umbrella crowds
  ['stand', 6950, 838, 6952, 912, { pose: 'fold', top: C.cream, low: C.blue, hat: 'cloth' }],
  ['stand', 7064, 821, 7060, 906, { pose: 'fold', top: C.ochre, low: C.cream, hat: 'wrap' }],
  ['stand', 7092, 823, 7098, 920, { pose: 'fold', top: C.cream, low: C.ochre, hat: 'wrap', flip: true }],
  ['stand', 7288, 860, 7295, 968, { pose: 'fold', top: shade(C.wood, -0.05), low: C.cream, hat: 'cloth', long: true }],
  ['lean', 7432, 734, 7435, 852, { pose: 'lean', top: C.cream, low: C.ochre, hat: 'cloth', flip: true }],
  ['stand', 7462, 744, 7466, 866, { pose: 'walk', top: C.cream, low: C.cream, hat: 'cloth', flip: false }],
  ['point', 7500, 722, 7502, 812, { pose: 'point', top: C.cream, low: C.ochre, hat: 'wrap', flip: false }],
  ['stand', 7378, 730, 7380, 808, { pose: 'fold', top: C.cream, low: C.blue, hat: 'cloth' }],
  ['offer', 7587, 716, 7590, 830, { pose: 'fold', top: C.cream, low: C.cream, hat: 'wide', fan: true, flip: false }],   // the man in the broad hat with the fan
  ['walk', 7680, 730, 7682, 840, { pose: 'shout', top: C.ochre, low: C.cream, hat: 'bun', rod: true, flip: false }],     // behind the wagon, his pole over the shoulder
  ['lean', 7798, 748, 7798, 846, { pose: 'lean', top: C.blue, low: C.cream, hat: 'cloth', flip: false }],               // head peeping over the wagon hood
  ['walk', 8318, 778, 8318, 884, { pose: 'walk', top: C.cream, low: C.cream, long: true, back: true, hat: 'cloth' }],   // going off behind the young willow
  // carts A and B: drivers, porters, running man, bearded leader
  ['stand', 6950, 835, 6955, 895, { pose: 'fold', top: C.ochre, low: C.cream, hat: 'cloth' }],  // replaced below (avoid duplicate with M1)
  ['stand', 6790, 838, 6788, 955, { pose: 'fold', top: C.cream, low: C.cream, long: true, hat: 'cloth', back: true }],
  ['talk', 6838, 830, 6842, 948, { pose: 'shout', top: C.blue, low: C.cream, hat: 'cloth', flip: false }],
  ['squat', 6795, 1025, 6798, 1080, { pose: 'sit', top: C.ochre, low: C.cream, hat: 'wrap' }],
  ['stand', 7186, 930, 7188, 1014, { pose: 'fold', top: C.cream, low: C.ochre, hat: 'cloth' }],
  ['push', 7278, 1048, 7285, 1164, { pose: 'reach', top: C.skin, bare: true, low: C.cream, stripes: true, hat: 'pale', back: true }],
  ['shout', 7412, 980, 7430, 1084, { pose: 'haul', top: C.cream, low: C.ochre, hat: 'cloth', flip: false }],
  ['run', 7464, 890, 7468, 1000, { pose: 'walk', top: C.cream, low: C.ochre, hat: 'cloth', noArms: true, mode: 'runner' }],
  ['stand', 7580, 797, 7584, 915, { pose: 'reach', top: C.cream, low: C.cream, hat: 'cloth', flip: true }],
  ['carry', 7545, 725, 7542, 795, { pose: 'carry', top: C.blue, low: C.cream, hat: 'cloth', flip: true }],
  ['push', 7898, 858, 7888, 950, { pose: 'porter', bare: true, top: C.skin, low: C.cream, hat: 'bun', flip: false }],
  ['walk', 8188, 690, 8188, 830, { pose: 'lead', top: C.cream, low: C.cream, long: true, hat: 'cloth', beard: true, ropeTo: [-2.266, 1.943], flip: false, s: 1.2, yaw: 0.06 }],
  ['stand', 8250, 650, 8250, 742, { pose: 'fold', top: C.cream, low: C.ochre, hat: 'bun', flip: true, s: 0.85 }],
  ['stand', 8355, 656, 8355, 748, { pose: 'fold', top: C.ochre, low: C.cream, hat: 'cloth', flip: true, s: 0.85 }],
  // bottom-left talking people and near figures
  ['walk', 7128, 1155, 7135, 1292, { pose: 'walk', top: C.cream, low: C.cream, hat: 'cloth', flip: true }],
  ['stand', 7110, 1305, 7105, 1405, { pose: 'fold', top: C.ochre, low: C.cream, hat: 'cloth', flip: false }],
  ['talk', 7218, 1232, 7216, 1382, { pose: 'fold', top: C.cream, low: C.cream, long: true, hat: 'bun', flip: false }],
  ['talk', 7292, 1262, 7290, 1385, { pose: 'shout', top: C.ochre, low: C.wood, long: true, hat: 'cloth', flip: true }],
  // sedan bearers extra on outer poles so both chairs clearly have four corners tended
];

// clean out the placeholder row at index of duplicate 6950
export const people = FIG.filter((r) => !(r[1] === 6950 && r[2] === 835)).map(([act, u, v, fx, fy, o]) => ({
  act, u, v, back: !!o.back, flip: o.flip ?? false, kind: 0, ...o, fx, fy,
}));

function* innerBuild(K) {
  const { H, B, rnd, pick, full, THREE, P2: PP } = K;
  const { mix: mx, shade: sh } = PP, G = () => new THREE.Group();
  const card = mkCardFn(H);
  const yawFace = () => (rnd() - 0.5) * 0.22;                    // loose cards stay within ~7 deg of facing the camera
  const treeTurn = () => 0.3 + rnd() * 0.28;
  {
      const tileC = () => pick([mix(C.tile, C.ochre, 0.36), shade(mix(C.tile, C.ochre, 0.36), 0.08), mix(C.tile, C.ochre, 0.42)]);
      const houseFootprint = (wx, wz, yaw, w, d) => {
        const s = Math.sin(yaw), k = Math.cos(yaw), cx = wx - s * d / 2, cz = wz - k * d / 2;
        K.claimArea(cx, cz, Math.abs(k) * w + Math.abs(s) * d, Math.abs(s) * w + Math.abs(k) * d);
      };

      // ---- 1. large things: hall, houses, open shop, near roofs, market shelters ------------------------------------
      const hallY = LEVEL;
      { const w = 14.6, d = 3.8, wh = 3.15, rh = 1.9, [x, z] = full(7340, 100);
        H.popup(null, null, { node: hallHouse(H, H.cardOpts(x, z), { w, d, wh, rh, c: mix(C.tile, C.ochre, 0.36), mode: 'hall' }), x, z, yaw: hallY, height: 5 });
        houseFootprint(x, z, hallY, w, d); }
      yield;
      for (const [X, Y, w, d, yaw, c] of [[6852, 108, 5.6, 3.4, LEVEL + 0.04, mix(C.tile, C.ochre, 0.38)], [7005, 110, 5.3, 3.5, LEVEL - 0.03, mix(C.tile, C.ochre, 0.34)]]) {
        const [x, z] = full(X, Y); H.popup(null, null, { node: hallHouse(H, H.cardOpts(x, z), { w, d, wh: 1.3, rh: 1.5, c, mode: 'house' }), x, z, yaw, height: 3.6 });
        houseFootprint(x, z, yaw, w, d); yield;
      }
      { const w = 9.4, d = 4.8, [x, z] = full(7740, 244);
        H.popup(null, null, { node: hallHouse(H, H.cardOpts(x, z), { w, d, wh: 2.0, rh: 2.3, c: mix(C.tile, C.ochre, 0.36), mode: 'shop' }), x, z, yaw: LEVEL, height: 4.8 });
        houseFootprint(x, z, LEVEL, w, d); }
      // big near hip-and-gable tiled roof: gable faces lower left, ridge ornaments at (7860,940) and (7640,1195)
      { const x = -219.8202, z = -21.9992, yaw = 0;
        H.popup(null, null, { node: xieshanRoof(H, H.cardOpts(x, z)), x, z, yaw, height: 7, self: true, level: true });
        K.claimArea(x, z + 1, 20, 8); }
      yield;
      // near roofs at right (X 8110-8550, eaves Y ~850-900) and open eatery with tables at bottom right
      // the near roof here (X 8120-8800) is street-east.js's long roof
      yield;

      { const [x, z] = full(7815, 282);
        H.popup(null, null, { node: matAwning(H, H.cardOpts(x, z), { w: 3.4, d: 2.0, hBack: 2.65, hFront: 2.2, OVf: 0.3, roofPaint: thatchStallPaint }), x, z, yaw: LEVEL, height: 3, self: true, level: true });
        K.claimArea(x, z, 3.4, 2.0); }
      yield;

      // market shelters and slanted mat awning
      { const [x, z] = full(7390, 655);
        H.popup(null, null, { node: matAwning(H, H.cardOpts(x, z), { w: 8.4, d: 3.8, hBack: 4.0, hFront: 3.3 }), x, z, yaw: LEVEL, height: 4.2, self: true, level: true }); }
      yield;
      { const [x, z] = full(6960, 805);
        H.popup(null, null, { node: matAwning(H, H.cardOpts(x, z), { w: 5.8, d: 3.2, hBack: 3.4, hFront: 2.8 }), x, z, yaw: LEVEL + 0.05, height: 3.5, self: true, level: true }); }
      yield;

      // round umbrellas (orange-brown and dark) and the big flat parasol by cart B
      for (const [x, z, h, r, c] of [
        [-223.821, -36.389, 7.0, 3.4, '#7d6845'],
        [-229.97, -35.985, 6.7, 3.0, shade(mix(C.wood, C.tile, 0.5), -0.3)],
      ]) { H.popup(null, null, { node: flatUmbrella(H, H.cardOpts(x, z), { r, h, c, tilt: 0.28, yOff: 0.5 }), x, z, yaw: LEVEL, height: 7.2, level: true }); yield; }
      { const [x, z] = full(8005, 1012);
        H.popup(null, null, { node: flatUmbrella(H, H.cardOpts(x, z), { r: 2.4, h: 2.75, c: '#7d6845', tilt: 0.12 }), x, z, yaw: LEVEL, height: 3.5, level: true }); yield; }

      // ---- 2. trees: pollards mostly, with a willow and bare trees mixed --------------------------------------------
      for (const [X, Y, size, seed, mirror] of TREES) {
        K.pollard(X, Y, size, seed + (mirror ? 3 : 0)); yield;
      }
      // the two bare knotted trees (another print, so not in TREES)
      K.bareTree(7065, 462, 0.72, 1); yield;

      // ---- 3. carts, sedan chairs, animals -----------------------------------------------------------------------------
      const cartSpecA = { L: 7.4, Lc: 8.2, W: 3.5, R: 2.4, bedFloorY: 2.4, sideTop: 4.25, arch: 1.15, shaftTip: 6.8, shaftY: 2.0, rearStyle: 'mat', trackExtra: 0.3, wheelX: 0, cRoof: shade(MAT, -0.04) };
      { const x = -235.907, z = -33.699, yawA = -0.35;
        const hd = H.popup(null, null, { node: coveredCart(H, H.cardOpts(x, z), cartSpecA), x, z, yaw: yawA, height: 6, self: true, level: true });
        K.claimArea(x, z, 9.6, 3.6); K.ref.cartA = hd; }
      yield;
      const cartSpecB = { L: 5.0, Lc: 5.15, W: 3.6, R: 1.85, bedFloorY: 1.25, endBaseY: 1.15, sideTop: 3.8, arch: 1.65, shaftTip: 4.3, shaftY: 1.25, rearStyle: 'door', trackExtra: 0.8, wheelX: -1.9, cRoof: shade(MAT, 0.04) };
      { const yawB = 1.15, x = -216.192, z = -34.599;
        const hd = H.popup(null, null, { node: coveredCart(H, H.cardOpts(x, z), cartSpecB), x, z, yaw: yawB, height: 5.5, self: true, level: true });
        K.claimArea(x, z, 6, 4); K.ref.cartB = hd; }
      yield;

      // two sedan chairs as folded 3D cabins with poles; bearers stand along their poles
      const chairBearing = [];
      let bearerHandle = null;
      const sedanOrigins = [[-208.644, -40.926], [-204.427, -39.972]];
      for (let ci = 0; ci < 2; ci++) {
        const [x, z] = sedanOrigins[ci], yaw = LEVEL;
        H.popup(null, null, { node: sedanChair(H, H.cardOpts(x, z), { w: 1.48, d: 1.5, wallH: 3.8, arch: 0.95, lift: 0.35, poleY: 2.3 }), x, z, yaw, height: 5.6, self: true, level: true });
        K.claimArea(x, z, 3, 2.5);
        for (const p of people.filter((q) => q.chair === ci)) {
          const s = p.s ?? 1, wx = x + p.lx * Math.cos(yaw) + p.lz * Math.sin(yaw), wz = z - p.lx * Math.sin(yaw) + p.lz * Math.cos(yaw);
          const opts = { ...p }; for (const k of ['mode', 'fx', 'fy', 'act', 'kind', 'chair', 'lx', 'lz', 's', 'life']) delete opts[k];
          const key = 'sw-folk:' + JSON.stringify([opts.pose, opts.top, opts.low, opts.hat, !!opts.back, !!opts.bare, !!opts.pack, !!opts.pattern, !!opts.stripes, !!opts.beard, !!opts.fan, !!opts.rod, !!opts.basketPole, !!opts.noArms, !!opts.flip, !!opts.long, opts.ropeTo || null, opts.handY || 0]);
          const bh = K.prop(key, () => folkPaint(opts), { x: wx, z: wz, scale: s, yaw: LEVEL, edge: 0.06 });
          K.claim(wx, wz); chairBearing.push(bh);
          if (p.life === 'bearer') bearerHandle = bh;
        }
        yield;
      }

      // oxen for cart A (a pair and a lead ox, X 7190-7620) and cart B (two, X 7820-8100)
      const oxTeam = [];
      for (const [X, Y, s, c, patch] of [
        [7270, 1140, 1.28, '#a5744a', 'pull'], [7345, 1085, 1.24, '#6a4630', 'trudge'], [7530, 1145, 1.26, '#b68a5c', 'brace'],      // the yoked pair and the lead ox
      ]) {
        const h = K.card(X, Y, oxPrint({ c, pose: patch }), { scale: s, yaw: yawFace() * 0.5 });
        K.claim(...full(X, Y)); oxTeam.push(h); yield;
      }
      const oxB = [];
      for (const [X, Y, s, c, pose, noTail] of [[7855, 900, 1.05, '#8a6444', 'trudge'], [8015, 852, 1.14, '#a9805a', 'brace', true]]) {
        oxB.push(K.card(X, Y, oxPrint({ c, pose, noTail }), { scale: s, yaw: yawFace() * 0.4 })); yield;
      }

      // saddled horse facing left, groom in front; 3 laden pack animals facing right; 5 pigs
      const headDown = () => piece((g, ink) => { const c = '#7c6250', d = shade(c, -0.26), m = '#3a2c24';
        g.translate(0, 0.14);
        g.fillStyle = ink(d); P2.fillLimb(g, -0.4, 1.8, -0.55, 0.9, -0.4, 0.05, 0.4, 0.2); P2.fillLimb(g, 1.7, 1.8, 2.0, 1.0, 1.85, 0.05, 0.4, 0.2);
        g.fillStyle = ink(c); D.ell(g, 0.75, 2.0, 1.3, 0.76); P2.fillLimb(g, -0.6, 1.8, -0.9, 0.9, -0.95, 0.05, 0.42, 0.2); P2.fillLimb(g, 1.35, 1.8, 1.2, 0.9, 1.4, 0.05, 0.45, 0.2);
        ink.part('head', -0.45, 2.2, { deg: 5, hz: 0.18, kind: 'dip' }, () => { g.fillStyle = ink(c);
          P2.fillLimb(g, -0.3, 2.3, -1.2, 2.3, -1.7, 1.2, 0.95, 0.46); P2.fillLimb(g, -1.6, 1.35, -1.9, 1.0, -1.95, 0.55, 0.56, 0.28);
          D.poly(g, [[-1.62, 1.45], [-1.45, 1.95], [-1.3, 1.45]]);
          g.fillStyle = ink(m); P2.fillLimb(g, -0.25, 2.72, -1.25, 2.7, -1.8, 1.45, 0.36, 0.2);
          D.ell(g, -1.96, 0.56, 0.17, 0.13);
        });
        ink.part('tail', 1.9, 2.3, { deg: 12, hz: 0.7, kind: 'now' }, () => { g.fillStyle = ink(m); P2.fillLimb(g, 1.95, 2.3, 2.4, 1.6, 2.15, 0.7, 0.3, 0.16); });
      }, 5.8, 3.8, 'horse head down', false, { deg: 0.4, hz: 0.2 });
      // the led horse at (7690, 600) comes head-on: head hung low, dark forequarters, the pale rump running back to the right
      const headOn = () => piece((g, ink) => { const c = '#9a7e66', d = '#54403a', m = '#33251f';
        g.fillStyle = ink(shade(c, -0.2)); P2.fillLimb(g, 1.0, 2.8, 1.05, 1.8, 0.95, 0.75, 0.34, 0.16); P2.fillLimb(g, 1.55, 2.9, 1.7, 1.7, 1.5, 0.7, 0.36, 0.16);
        ink.part('tail', 1.65, 3.4, { deg: 11, hz: 0.7, kind: 'now', back: true }, () => { g.fillStyle = ink(m); P2.fillLimb(g, 1.65, 3.45, 2.1, 2.5, 1.9, 1.0, 0.45, 0.14); });
        g.fillStyle = ink(c); D.ell(g, 0.75, 3.05, 1.15, 0.9);                                                   // barrel and rump
        g.fillStyle = ink(d); D.ell(g, -0.62, 2.75, 0.78, 1.05);                                                 // chest and shoulders
        P2.fillLimb(g, -0.95, 2.1, -0.98, 1.1, -0.72, 0.12, 0.42, 0.17); P2.fillLimb(g, -0.3, 2.1, -0.18, 1.1, 0.0, 0.1, 0.42, 0.17);
        g.fillStyle = ink(m); D.ell(g, -0.72, 0.16, 0.17, 0.13); D.ell(g, 0.02, 0.15, 0.17, 0.13);
        ink.part('head', -0.8, 3.45, { deg: 4, hz: 0.3, kind: 'now' }, () => {
          g.fillStyle = ink(c); D.poly(g, [[-1.22, 3.85], [-1.12, 4.3], [-0.9, 3.95]]); D.poly(g, [[-0.62, 3.95], [-0.36, 4.28], [-0.34, 3.8]]);   // ears
          P2.fillLimb(g, -0.78, 3.6, -0.66, 2.6, -0.42, 1.65, 0.78, 0.4);                                          // the long face, seen from the front
          g.fillStyle = ink(mix(c, C.cream, 0.45)); D.ell(g, -0.4, 1.62, 0.24, 0.2);
          g.fillStyle = ink(m); P2.fillLimb(g, -0.72, 4.05, -0.95, 3.4, -0.9, 2.6, 0.55, 0.14);                     // forelock and mane
          D.ell(g, -0.95, 2.95, 0.07, 0.11); D.ell(g, -0.48, 2.95, 0.07, 0.11); D.ell(g, -0.49, 1.6, 0.05, 0.07); D.ell(g, -0.31, 1.62, 0.05, 0.07);
          g.strokeStyle = ink(shade(C.wood, -0.3), 'print'); g.lineWidth = 0.09; g.beginPath(); g.moveTo(-0.88, 2.35); g.lineTo(-0.34, 2.45); g.moveTo(-0.66, 2.0); g.lineTo(-0.24, 2.05); g.stroke();
        });
      }, 5.4, 4.8, 'horse head on', false, { deg: 0.4, hz: 0.22 });
      K.card(7690, 652, headOn(), { yaw: -0.06 }); K.claim(...full(7690, 652)); yield;
      // the one in front of the wide hat: head down toward lower left
      K.card(7528, 896, headDown(), { scale: 0.92, yaw: 0.06 }); K.claim(...full(7528, 896)); yield;
      for (const [X, Y, s, c, yaw] of [[7785, 402, 0.68, '#6f6358', -0.08], [7838, 414, 0.72, '#7d6f62', 0.04], [7888, 410, 0.7, '#76695e', 0.1]]) {
        K.card(X, Y, packBeastPrint({ c, flip: false }), { scale: s, yaw }); yield;
      }
      for (const [X, Y, s, c] of [[7505, 320, 0.96, '#7d6b5c'], [7548, 316, 1.0, '#8b7968'], [7582, 302, 0.92, '#736255'], [7556, 284, 0.88, '#857260'], [7602, 322, 0.9, '#947f6c']]) {
        K.card(X, Y, pigPrint({ c, flip: false }), { scale: s, yaw: yawFace() }); yield;
      }

      // bamboo arch behind sedan 1 and the low plank fences / ditch banks
      { const [x, z] = originAt(K, 7810, 452, 3.3, 0, 0, LEVEL);
        H.popup(null, null, { node: bambooArch(H, H.cardOpts(x, z), { w: 4, h: 3.5, d: 0.8 }), x, z, yaw: LEVEL, height: 3.5, self: true, level: true }); }
      yield;
      for (const [X, Y, sc, yaw] of [[7610, 492, 0.75, LEVEL], [8135, 534, 0.62, LEVEL], [8285, 538, 0.64, LEVEL + 0.03], [8440, 562, 0.62, LEVEL]]) {
        const [x, z] = full(X, Y); K.prop(`fence${Math.round(sc * 10)}`, () => fencePrint(0), { x, z, scale: sc, yaw }); yield;
      }

      // ---- 4. figures: every exported person placed at its painted foot, exact clothes ---------------------------------
      const placedFigures = [];
      let runner = null;
      for (let i = 0; i < people.length; i++) {
        const p = people[i]; if (p.chair !== undefined) continue;
        const s = p.s ?? Math.min(1.32, Math.max(0.36, (p.fy - p.v) / 110));
        const [x, z] = full(p.fx, p.fy), yaw = p.yaw ?? (i % 5 - 2) * 0.045;
        const opts = { ...p, flip: p.flip };
        for (const k of ['mode', 'fx', 'fy', 'act', 'kind', 's', 'life']) delete opts[k];
        const key = 'sw-folk:' + JSON.stringify([opts.pose, opts.top, opts.low, opts.hat, !!opts.back, !!opts.bare, !!opts.pack, !!opts.pattern, !!opts.stripes, !!opts.beard, !!opts.fan, !!opts.rod, !!opts.basketPole, !!opts.noArms, !!opts.flip, !!opts.long, opts.ropeTo || null, opts.handY || 0]);
        const h = K.prop(key, () => folkPaint(opts), { x, z, scale: s, yaw, edge: 0.06 });
        K.claim(x, z); placedFigures.push(h);
        if (p.mode === 'runner') runner = { h, top: p.top };
        if (i % 5 === 4) yield;
      }
      placedFigures.push(...chairBearing);
      yield;

      // runners' two spread arms on shoulder pivots (card local shape coords, shoulder at y ~2.46)
      if (runner) {
        const cardMesh = runner.h.pivot.children[0], s = runner.h.pivot.children[0].scale.x;
        const mkArm = (left, zOff) => { const [pts, paint] = makeArmPts(C.cream, left), m = makeCard(pts, { paint, paper: H.paper, thickness: 0.06, pxPerUnit: 40, seed: 7, contact: null, folds: [], back: 'mirror' }); const pin = G(); pin.position.set(left ? -0.32 : 0.32, 2.46, zOff); pin.add(m); cardMesh.add(pin); return pin; };
        const aL = mkArm(true, 0.14), aR = mkArm(false, -0.09);
        runner.pins = [aL, aR];
      }
      // one ox tail on a pivot at the rump of ox B2 (card local coords from oxPrint)
      let tailPin = null;
      if (oxB[1]) {
        const cm = oxB[1].pivot.children[0], tPts = [[0, 0.12], [-0.22, -0.1], [-0.48, -1.28], [-0.34, -1.58], [-0.12, -1.3], [0.12, -0.1]];
        const tm = makeCard(tPts, { paint: (P) => { P.fill(shade('#a9805a', -0.3)); P.layer(oct(-0.3, -1.45, 0.18, 0.24, 8), '#4b3a2e'); }, paper: H.paper, thickness: 0.06, pxPerUnit: 40, seed: 9, contact: null, folds: [], back: 'mirror' });
        tailPin = G(); tailPin.position.set(-2.14, 2.92, 0.12); tailPin.add(tm); cm.add(tailPin);
      }

      // ---- 5. small props: flower table and heaps, brushwood basket, tables, parcels, shrubs -----------------------------
      // flower stand: three steps of single blossoms (6 + 6 + 5), the seller behind it
      for (const [n, riser, back, k] of [[6, 0.55, 0, 0], [6, 1.35, 0.75, 1], [5, 2.15, 1.5, 2]]) {
        const [x, z] = full(FLOWERS[0], FLOWERS[1]);
        K.card(FLOWERS[0], FLOWERS[1], flowerRowPrint(n, riser, k), { scale: 1.08, yaw: 0, z: z - back, x }); K.claim(x, z - back); yield;
      }
      K.put(7385, 880, (pr) => builders(K.H).brushBasket(pr, { r: 2.4 })); K.claim(...full(7385, 880)); yield;
      { const [x, z] = full(7772, 318); K.prop('thatchCounter', thatchCounterPrint, { x, z, scale: 0.85, yaw: LEVEL }); K.claim(x, z); }
      // goods baskets in front of the open shop and tables under the umbrellas / eatery
      for (const [X, Y, k, s] of [[7642, 258, 0, 0.52], [7696, 260, 1, 0.5]]) { const [x, z] = full(X, Y); K.prop(`gpile${k}`, () => goodsPilePrint(k), { x, z, scale: s, yaw: LEVEL }); }
      for (const [X, Y, k, s] of [[7325, 778, 0, 0.52], [7165, 778, 1, 0.5], [7785, 602, 1, 0.38]]) {
        const [x, z] = full(X, Y); K.prop(`tbl${k}`, () => table(k), { x, z, scale: s, yaw: LEVEL }); yield;
      }
      for (const [X, Y, k, s] of [[8362, 1238, 0, 0.72], [8455, 1248, 1, 0.76], [8418, 1295, 0, 0.78], [8485, 1292, 1, 0.74]]) {
        const [x, z] = full(X, Y); K.prop(`etbl${k}`, () => table(k), { x, z, scale: s, yaw: LEVEL }); K.claim(x, z); yield;
      }
      // seated diners at the open eatery (cards facing camera, below the mat awning)
      for (const [X, Y, pose, top, flip] of [[8372, 1272, 'sit', C.blue, false], [8440, 1285, 'eat', C.ochre, true], [8488, 1330, 'sit', C.cream, false], [8405, 1325, 'sit', C.ochre, false]]) {
        K.card(X, Y, folkPaint({ pose: 'sit', eat: pose === 'eat', top, low: C.cream, hat: 'cloth', flip }), { scale: 0.78, yaw: 0 }); yield;
      }
      // square chest and parcels with the porters, stone lantern by the big near willow
      for (const [X, Y, s] of [[8232, 644, 0.8], [8268, 658, 0.65]]) {
        K.card(X, Y, piece((g, ink) => { g.fillStyle = ink(C.wood); D.rect(g, -0.8, 0, 1.6, 1.1, 0.06); g.fillStyle = ink(C.ochre); D.rect(g, -0.7, 0.12, 1.4, 0.86, 0.04); g.fillStyle = ink(C.ink, 'print'); D.rect(g, -0.8, 0.88, 1.6, 0.12); }, 2.0, 1.3, 'chest'), { scale: s, yaw: 0.06 });
      }
      for (const [X, Y, s] of [[8150, 1340, 0.95], [8245, 1365, 1.1], [8330, 1330, 0.85]]) { K.card(X, Y, bambooPrint(), { scale: s, yaw: yawFace() }); K.claim(...full(X, Y)); yield; }
      // small layered stone lantern card near the ivy-wrapped willow foot
      K.card(8222, 1260, piece((g, ink) => { g.fillStyle = ink(shade(C.tile, -0.05)); D.rect(g, -0.32, 0, 0.64, 1.1, 0.06); g.fillStyle = ink(C.tile); D.poly(g, [[-0.75, 1.05], [0.75, 1.05], [0.3, 1.45], [-0.3, 1.45]]); D.rect(g, -0.34, 1.45, 0.68, 0.45); g.fillStyle = ink(C.ink); D.rect(g, -0.14, 1.55, 0.28, 0.25); g.fillStyle = ink(C.tile); D.poly(g, [[-0.8, 1.9], [0, 2.45], [0.8, 1.9]]); }, 1.8, 2.6, 'stone lantern'), { scale: 0.95, yaw: 0.05 });

      // ---- life: ox tail swishes, the running man's arms wave, one bearer shifts under his load ---------------------------
      K.onStep((t) => {
        const pOx = oxB[1] ? oxB[1].p : 0;
        if (tailPin) tailPin.rotation.z = (0.22 * Math.sin(t * 1.15) + 0.08 * Math.sin(t * 2.3)) * ss(0.85, 1, pOx);
        if (runner && runner.pins) { const g = ss(0.85, 1, runner.h.p); runner.pins[0].rotation.z = -0.18 + 0.2 * Math.sin(t * 1.55) * g; runner.pins[1].rotation.z = 0.18 - 0.18 * Math.sin(t * 1.55 + 0.7) * g; }
        if (bearerHandle) { const cm = bearerHandle.pivot.children[0]; cm.rotation.z = 0.03 * Math.sin(t * 1.3) * ss(0.85, 1, bearerHandle.p); }
      });
      K.ref.westFigures = placedFigures;
  }
}

export function* build(K) {
  const H = K.H, origPopup = H.popup, t0 = performance.now(), h0 = H.hinges.length;
  let pops = 0, activeMs = 0, worst = 0, slices = 0;
  const it = innerBuild(K);
  try {
    for (;;) {
      H.popup = (...a) => { pops++; return origPopup(...a); };
      const a = performance.now();
      let r;
      try { r = it.next(); } finally { const dt = performance.now() - a; activeMs += dt; if (dt > worst) worst = dt; H.popup = origPopup; }
      if (r.done) break;
      slices++;
      yield r.value;
    }
  } finally {
    H.popup = origPopup;
    const myHinges = H.hinges.slice(h0);
    let cardMeshes = 0;
    for (const h of myHinges) h.group.traverse((o) => { if (o.isMesh) cardMeshes++; });
    H.scene.userData.westStats = { pops, hinges: myHinges.length, cardMeshes, figures: people.length, activeMs: Math.round(activeMs), worst: Math.round(worst * 10) / 10, slices, wallMs: Math.round(performance.now() - t0) };
  }
}
