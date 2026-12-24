// 3 汴河码头. X 16150-22700 of source/scroll.png: the moored boats along the far bank, the great passenger boat with
// its mast and tow line, the riverside eating houses, porters and tallymen. The contract: SEGMENTS.md.
//
// The 10 s clip (film):
//   0-3 s  the flat painting; the bank houses and people fold up from right to left, then the moored boats.
//   3-4 s  the great boat rises downstream of its berth and its mast swings up; the tow line is taut to the trackers.
//   4.5-9  the trackers walk up the towpath and haul her in, line fast to the mast and to their shoulders.
//   5-10   porters carry sacks down the gangplank of the boat behind her; the camera travels in to her berth.
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { fitShadow } from '../lib/paperkit-3d.js';
import { POSE, toPainting } from '../kit.js';
import { donkey } from '../pieces.js';
import { traced, ridge, lashedSpire, stick } from './bridge.js';
import { willow } from '../lib/willow.js';
import { paintedBoat, GEAR } from '../lib/boat-dress.js';

const roofTile = ({ shade, mix, shape }, cream = '#ecdfc2') => (c) => (P) => { const b = P.box; P.gradient(shade(c, -0.24), shade(c, -0.34), 0); P.felt(0.5);
  P.layer((g) => { for (let x = b.x0 + 0.2; x < b.x1; x += 0.46) for (let y = b.y0 + 0.16; y < b.y1; y += 0.5) { g.fillStyle = shade(c, 0.04 + 0.13 * (P.r() - 0.5)); g.beginPath(); g.roundRect(x - 0.13, y, 0.27, 0.45, 0.06); g.fill(); } }, c, { depth: 0.8 });
  P.layer(shape.rect(b.w, 0.14).map(([x, y]) => [x + (b.x0 + b.x1) / 2, y + b.y0]), mix(c, cream, 0.3)); };

/** the far bank behind the eating house over the water (17340-18430 x 0-310): low pale walls with few openings, a plank-door
 *  gate, the long wall under its narrow tiled strip, and behind them long tiled roofs with two small gables. Traced on the painting */
function bankYard(K, TILE) {
  const { P2, C } = K, { shade, mix } = P2;
  const q = (X, Y, g) => [X, Y, Math.max(0, (g - Y) / 38)], tile = roofTile(P2);
  const flat = (c, k = 0.6) => (P) => { P.fill(c); P.felt(k); };
  const PALE = mix(C.plaster, C.ochre, 0.1), WOOD = mix(C.wood, C.straw, 0.35), INK = mix(C.ink, C.wood, 0.35), dark = shade(TILE, -0.2);
  const stripes = (bg, col, step, w) => (P) => { const b = P.box; P.fill(bg); P.felt(0.5); P.draw((k) => { k.fillStyle = col; for (let u = b.x0 + step / 2; u < b.x1; u += step) k.fillRect(u - w / 2, b.y0, w, b.h); }); };
  const door = stripes(WOOD, INK, 0.42, 0.07), lattice = stripes(mix(C.cream, C.ochre, 0.5), INK, 0.3, 0.1), coping = tile(shade(TILE, -0.12));
  // a flat strip from (x, y) to (x1, y1), t px tall, its foot over ground g..g1
  const strip = (paint, x, y, x1, y1, t, g, g1 = g, lean = 0) => [paint, [q(x, y, g), q(x1, y1, g1), q(x1, y1 - t, g1 - lean), q(x, y - t, g - lean)]];
  const gable = (X, Y, w, h, g) => { const f = (P) => { const b = P.box; P.fill(PALE); P.felt(); P.draw((k) => { k.strokeStyle = INK; k.lineWidth = 0.09; const cx = (b.x0 + b.x1) / 2; k.beginPath(); k.moveTo(cx, b.y0); k.lineTo(cx, b.y1); k.moveTo(b.x0, b.y0 + 0.3); k.lineTo(b.x1, b.y0 + 0.3); k.stroke(); }); };
    return [[f, [q(X - w, Y, g), q(X + w, Y, g), q(X, Y - h, g)]], strip(coping, X - w - 8, Y + 3, X, Y - h, 9, g + 1), strip(coping, X, Y - h, X + w + 8, Y + 3, 9, g + 1)]; };
  const roof = (x0, x1, [ey0, ey1, eg0, eg1], [ry0, ry1, rg0, rg1], c, rx0 = x0, rx1 = x1) => [tile(c), [q(x0, ey0, eg0), q(x1, ey1, eg1), q(rx1, ry1, rg1), q(rx0, ry0, rg0)]];
  traced(K, [
    // two ranges of roof, the farther one paler at the back
    roof(17560, 18430, [42, 52, 156, 166], [-55, -45, 130, 140], shade(TILE, 0.04), 17600),
    strip(coping, 17600, -53, 18430, -43, 8, 141),
    roof(17340, 17720, [118, 138, 208, 226], [8, 20, 168, 182], TILE, 17352),
    strip(coping, 17352, 10, 17720, 22, 10, 183),
    roof(17650, 18430, [168, 196, 268, 296], [48, 56, 230, 240], dark, 17690),
    strip(coping, 17690, 50, 18430, 58, 10, 241),
    ...gable(18182, 112, 30, 36, 270), ...gable(18266, 112, 30, 36, 271),
    [flat(PALE), [q(17595, 90, 215), q(17607, 90, 215), q(17607, 43, 215), q(17595, 43, 215)]],          // the little flue
    // the left wall and its gate
    [flat(shade(PALE, -0.04)), [q(17383, 228, 228), q(17600, 248, 248), q(17600, 150, 248), q(17383, 132, 228)]],
    strip(coping, 17374, 136, 17606, 156, 17, 229.5, 249.5, 9),
    [door, [q(17470, 236, 240), q(17524, 240, 244), q(17524, 148, 244), q(17470, 144, 240)]],
    ...[17466, 17497, 17528].map((x, i) => strip(flat(INK), x - 3, 238 + i * 2, x + 3, 238 + i * 2, 96, 246)),
    strip(flat(mix(C.straw, C.cream, 0.35)), 17436, 143, 17540, 153, 30, 251, 255, 12),
    strip(flat(INK), 17434, 147, 17542, 157, 6, 256, 258),
    // the long blank wall, the open rail and narrow tiled strip over it, the end door
    [flat(PALE), [q(17560, 290, 292), q(17764, 308, 308), q(17764, 206, 308), q(17560, 198, 292)]],
    [lattice, [q(17570, 196, 293), q(17762, 209, 309), q(17762, 182, 309), q(17570, 169, 293)]],
    strip(coping, 17550, 208, 17776, 220, 14, 296, 312, 6),
    strip(tile(shade(TILE, 0.08)), 17540, 178, 17788, 192, 28, 305, 320, 16),
    [door, [q(17764, 308, 308), q(17822, 290, 290), q(17822, 196, 290), q(17764, 207, 308)]],
    strip(coping, 17762, 208, 17826, 196, 12, 310, 292),
  ], { height: 6 });
  for (const x of [17450, 17660, 17900, 18150, 18380]) K.claimArea(...K.full(x, 210), 9, 5);
  K.claimArea(...K.full(17660, 285), 8, 3);
}

/** the winehouse (正店) at 19110-19860: every face traced on the painting. q(X, Y, g): the point painted at X, Y that
 *  stands over ground depth g (painted Y of the spot beneath it); traced() takes its height, 38 px a unit at this pitch */
function* winehouse(K, TILE) {
  const { P2, C, full } = K, { shade, mix } = P2;
  const q = (X, Y, g) => [X, Y, Math.max(0, (g - Y) / 38)], face = (g, ...pts) => pts.map(([X, Y]) => q(X, Y, g));
  const INKWOOD = mix(C.ink, C.wood, 0.2), MAT = mix(C.straw, C.tile, 0.45), PLASTER = shade(C.plaster, -0.04), dark = shade(TILE, -0.22);
  const flat = (c, k = 0.6) => (P) => { P.fill(c); P.felt(k); };
  const tile = roofTile(P2);
  const weave = (c) => (P) => { const b = P.box; P.fill(c); P.felt(0.7); P.draw((k) => { k.lineWidth = 0.06; for (const [d, col] of [[1, shade(c, 0.16)], [-1, shade(c, -0.26)]]) { k.strokeStyle = col; for (let u = b.x0 - b.h; u < b.x1 + b.h; u += 0.34) { k.beginPath(); k.moveTo(u, b.y0); k.lineTo(u + d * b.h, b.y1); k.stroke(); } } }); };
  const bars = (c, step, col) => (P) => { const b = P.box; P.fill(c); P.felt(0.6); P.draw((k) => { k.fillStyle = col; for (let u = b.x0 + step / 2; u < b.x1; u += step) k.fillRect(u - step * 0.2, b.y0, step * 0.4, b.h); }); };
  const lattice = flat(mix(C.wood, C.straw, 0.35), 0.4);
  lattice.holes = (pts) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), nx = Math.floor((Math.max(...xs) - x0) / 0.36), ny = Math.floor((Math.max(...ys) - y0) / 0.36);
    return Array.from({ length: nx * ny }, (_, n) => { const u = x0 + (n % nx) * 0.36 + 0.1, v = y0 + Math.floor(n / nx) * 0.36 + 0.1; return [[u, v], [u + 0.22, v], [u + 0.22, v + 0.22], [u, v + 0.22]]; }); };
  const pole = (c) => { const f = (P) => P.fill(c); f.thin = true; return f; }, ink = pole(INKWOOD), brown = pole(mix(C.wood, C.straw, 0.4));
  const line = (g, x, y, x1, y1, w = 4, p = ink) => { const L = Math.hypot(x1 - x, y1 - y), nx = (y - y1) / L * w / 2, ny = (x1 - x) / L * w / 2; return [p, face(g, [x + nx, y + ny], [x - nx, y - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny])]; };
  // the roof behind: one slope, eave at ground 386 h 3, rising to the ridge at (19780, 46)
  const slope = (X, Y) => [X, Y, (3 + 0.029 * (386 - Y)) / 2.1], main = [[19262, 270], [19860, 250], [19860, 92], [19780, 46], [19660, 98], [19530, 160], [19430, 160], [19285, 222]].map((p) => slope(...p));
  const gable = (P) => { const b = P.box; P.fill(PLASTER); P.felt(); P.draw((k) => { k.strokeStyle = INKWOOD; k.lineWidth = 0.1; const cx = (b.x0 + b.x1) / 2; k.beginPath(); for (const [a, c, d, e] of [[cx, b.y0, cx, b.y1], [b.x0, b.y0 + 0.5, b.x1, b.y0 + 0.5], [b.x0, b.y0 + 0.9, b.x1, b.y0 + 0.9], ...[-3, -2, -1, 1, 2, 3].map((i) => [cx + i * 0.3, b.y0 + 0.5, cx + i * 0.3, b.y0 + 0.9])]) { k.moveTo(a, c); k.lineTo(d, e); } k.stroke(); }); };
  const fringe = Array.from({ length: 31 }, (_, i) => [19610 - i * 11.9, i % 2 ? 308 : 297]);
  traced(K, [
    [flat(PLASTER), [q(19246, 387, 387), q(19618, 387, 387), q(19618, 282, 387), q(19246, 282, 387)]],
    [flat(shade(PLASTER, -0.14)), [q(19246, 320, 320), q(19246, 387, 387), q(19246, 282, 387), q(19246, 215, 320)]],
    [flat(shade(MAT, -0.04), 0.8), face(390, [19253, 276], [19610, 276], ...fringe)],
    [tile(dark), main], [tile(TILE), [q(19248, 292, 390), q(19372, 290, 390), q(19380, 268, 376), q(19272, 268, 376)]],
    [tile(TILE), [q(19360, 276, 388), q(19612, 276, 388), q(19592, 244, 374), q(19392, 244, 374)]],
    [gable, face(376, [19425, 246], [19592, 246], [19507, 172])],
    ...[[[19398, 250], [19418, 260], [19510, 186], [19507, 160]], [[19507, 160], [19504, 186], [19598, 260], [19618, 250]]].map((f) => [tile(shade(TILE, -0.1)), face(381, ...f)]),
    [tile(TILE), [q(19660, 234, 382), q(19860, 228, 382), q(19860, 192, 356), q(19696, 195, 356)]],
    ...[[[19285, 222], [19430, 160]], [[19430, 160], [19530, 160]], [[19530, 160], [19660, 98]], [[19660, 98], [19780, 46]], [[19780, 46], [19860, 92]]].map(([a, b]) => ridge(slope(...a), slope(...b), 0.3)),
    // the low shed at the left end: a mat awning sloping down
    [weave(MAT), [q(19108, 322, 376), q(19282, 240, 376), q(19292, 212, 348), q(19150, 262, 348)]],
    // the entrance: dim timber wall, mat awning, the gathered striped drape, sign board, dark pole, lattice fences
    [flat(mix(INKWOOD, C.tile, 0.3)), [q(19618, 330, 330), q(19855, 330, 330), q(19855, 222, 330), q(19618, 222, 330)]],   // the open dim room
    ...[19648, 19684, 19716, 19744, 19790, 19834].map((x) => line(334, x, 333, x, 224, 6, brown)), ...[[19620, 19756, 282], [19620, 19853, 306]].map(([x, x1, y]) => line(334.5, x, y, x1, y, 5, brown)),
    [weave(shade(MAT, 0.08)), [q(19662, 264, 388), q(19842, 256, 388), q(19842, 224, 346), q(19674, 228, 346)]],
    [bars(mix(C.straw, C.ochre, 0.35), 0.5, mix(C.ink, C.tile, 0.25)), face(391, [19756, 246], [19824, 248], [19820, 284], [19802, 318], [19788, 314], [19778, 288], [19760, 272])], line(392, 19768, 284, 19814, 290, 5),   // the tie
    line(385, 19610, 388, 19610, 270, 5), [flat(mix(C.cream, C.straw, 0.4)), face(385, [19598, 272], [19623, 272], [19623, 210], [19598, 210])], ...[220, 236, 252].flatMap((y) => [line(388, 19604, y, 19617, y + 3, 3), line(388, 19611, y - 4, 19608, y + 9, 3)]), line(386, 19610, 262, 19610, 222, 4),
    line(389, 19638, 390, 19638, 182, 5, pole(shade(C.wood, -0.3))),
    [lattice, face(393, [19645, 393], [19724, 393], [19724, 330], [19645, 330])], [lattice, face(395, [19798, 395], [19858, 395], [19858, 305], [19798, 305])],
  ], { posts: [[19126, 376 - 38 * 1.3, 1.3], [19200, 376 - 38 * 2.7, 2.7], [19662, 388 - 38 * 3.2, 3.2], [19842, 388 - 38 * 3.4, 3.4]], height: 7 });
  yield;
  // the 彩楼 behind the roof: two sloping scaffold rails climbing to the right, one behind the other, short ties between them,
  // thin spires and poles of uneven height (closer at the left), bundles leaning out at both ends. g = the ground depth it stands on
  const faces = [], stake = (x, y, x1, y1, w = 3, g = 268) => faces.push(stick(x, y, (g - y) / 38, x1, y1, w));
  const warm = (i0) => { for (let i = i0; i < faces.length; i++) faces[i] = [brown, faces[i][1]]; };
  const upper = (x) => 118 - (x - 19380) * 0.36, lower = (x) => 166 - (x - 19362) * 0.36;
  for (const [f, x0, x1, g] of [[upper, 19380, 19628, 265], [lower, 19362, 19630, 274]]) {
    for (const off of [0, 17]) stake(x0, f(x0) - off, x1, f(x1) - off, off ? 3 : 4, g);
    for (let x = x0 + 8; x < x1; x += 21) stake(x, f(x) + 2, x + 1, f(x) - 19, 2.5, g + 0.3);
  }
  for (let x = 19384, i = 0; x < 19620; x += 30, i++) {
    stake(x, lower(x) + 45, x, upper(x) - 4, 4.5, 270);                                                   // uprights, down behind the roof
    stake(x - 4, lower(x) - 6, x + 24, upper(x + 24) + 4, 2.5, 270.3);                                     // ties from rail to rail
    stake(x - 6, (upper(x) + lower(x)) / 2, x + 22, (upper(x + 22) + lower(x + 22)) / 2, 2.5, 270.6);
  }
  warm(0);
  const WOOD = mix(C.wood, C.straw, 0.35), tint = (f) => Object.assign((P) => { P.fill(WOOD); P.felt(0.3); }, f);
  [[19458, 16, 10], [19512, 24, 9]]                                     // the few lashed ones
    .forEach(([x, top, w], i) => { const y = upper(x) + 32; faces.push(...lashedSpire([x, y, top + 16, w * 1.4], { h: (266 - i * 0.2 - y) / 38, seed: 301 + i }).map(([f, pts]) => [tint(f), pts])); });
  // the rest: groups of three or four plain poles, uneven, pointed, leaning a little together: [X, tallest tip]
  [[19392, 52], [19418, 36], [19438, 46], [19482, 8], [19540, 12], [19612, 8]].forEach(([x, top], i) => {
    const g = 266.6 - i * 0.2, foot = upper(x) + 30, h = (Y) => (g - Y) / 38;
    for (let k = 0; k < 3 + (i % 2); k++) {
      const dx = (k - 1.3) * 9, x1 = x + dx * 0.4, tip = top + [14, 0, 24, 9][k], w = 4.5;
      faces.push([brown, [[x + dx - w / 2, foot, h(foot)], [x + dx + w / 2, foot, h(foot)], [x1 + w / 2, tip + 14, h(tip + 14)], [x1, tip, h(tip)], [x1 - w / 2, tip + 14, h(tip + 14)]]]);
    }
  });
  const plain = faces.length;
  for (const [x, top, dx] of [[19384, 66, -2], [19402, 62, 2], [19422, 26, -1], [19444, 34, 3], [19494, 30, -2], [19528, 36, 2], [19562, 22, -3], [19596, 14, 2]]) stake(x, upper(x) + 6, x + dx, top, 3, 267);
  for (const [x, y, x1, y1] of [[19386, 122, 19356, 76], [19390, 128, 19342, 100], [19384, 150, 19354, 112], [19380, 178, 19352, 145], [19614, 44, 19646, 4], [19616, 52, 19652, 22], [19620, 88, 19648, 62]]) {
    stake(x, y, x1, y1, 4.5, 277); stake((x + x1) / 2, (y + y1) / 2, x1 + (x1 > x ? -6 : 6), y1 - 6, 3, 277.3); }
  for (const [y, x0, x1] of [[110, 19382, 19440], [146, 19368, 19450]]) stake(x0, y, x1, y - 2, 4, 276);   // the level stages at both ends
  // the two level platform boxes near the right end: rails, short uprights, a brace
  for (const [x0, x1, y0, y1] of [[19550, 19632, 40, 62], [19558, 19636, 72, 98]]) {
    const h = (279 - y1) / 38;                                                          // the boarded floor, seen from above
    faces.push([(P) => { P.fill(shade(C.wood, -0.1)); P.felt(0.5); }, [[x0 - 6, y1, h], [x1 + 6, y1 - 2, h], [x1 + 6, y1 - 17, h], [x0 - 6, y1 - 15, h]]]);
    for (const y of [y0, y1]) stake(x0 - 4, y, x1 + 4, y - 2, 6, 279.2);
    for (let x = x0; x <= x1; x += (x1 - x0) / 4) stake(x, y1 + 1, x, y0 - 2, 4.5, 279.4);
    stake(x0, y1, x1, y0 - 2, 3, 279.6);
  }
  for (let i = plain; i < faces.length; i++) if (faces[i][0].thin) faces[i] = [brown, faces[i][1]];
  traced(K, faces, { height: 8 });
  const [x, z] = full(19370, 340); K.claimArea(x, z, 8, 3.6); K.claimArea(...full(19700, 340), 8, 3.6);
  K.table(19185, 368, 1, true); const [sx, sz] = full(19225, 358); K.folk('sit', { x: sx, z: sz, scale: 0.85 }, { hat: 'cloth', top: 'c', flip: true });
}

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// boats: waterline centre line in painting px (bow to stern, left to right), beam and hull height in units.
// cabins [x, w, wallH, roofH] and mats [x, len, arch] sit on the deck, x in units from amidships.
const BOATS = {
  west:   { a: [16360, 225], b: [16860, 225], B: 4.2, h: 2.6, tone: 0.15, cabins: [[2.6, 4.4, 1.5, 0.7]], mats: [[-3.2, 5, 1.6]], rudder: 1, gear: 6 },
  west2:  { a: [16160, 335], b: [16440, 325], B: 3, h: 1.0, tone: 0.35, mats: [[0, 4.6, 1.7]], gear: 2 },
  punt:   { a: [16160, 940], b: [16440, 955], B: 2.8, h: 0.9, tone: 0.3, mats: [[-1.4, 3.6, 2.2]], gear: 2 },
  sweep:  { a: [16960, 800], b: [17300, 785], B: 3.6, h: 2.0, tone: 0.1, gear: 3 },
  behind: { a: [16200, 660], b: [16580, 800], B: 3, h: 1.0, tone: 0.15, gear: 2 },   // half hidden by the old willow
  skiff:  { a: [16990, 1190], b: [17260, 1225], B: 2.6, h: 0.7, tone: 0.2, gear: 2 },
  awning: { a: [17240, 1250], b: [17860, 1270], B: 4.4, h: 2.6, tone: 0.25, mats: [[-4.8, 6, 2.3]], rudder: 1, gear: 6, laundry: 1 },
  long:   { a: [17340, 560], b: [18390, 600], B: 5.4, h: 3.2, tone: 0, cabins: [[-6.5, 9, 2.1, 0.8], [4, 9.5, 1.9, 0.8]], rudder: -1, gear: 9, cargo: 14 },
  mid:    { a: [18420, 520], b: [19330, 545], B: 5, h: 3.2, tone: 0.3, cabins: [[4.5, 5, 1.8, 0.8]], mats: [[-5.5, 8, 2.0]], gear: 8 },
  great:  { a: [18360, 890], b: [19530, 905], B: 6.4, h: 3.8, tone: 0.05, cabins: [[-7.5, 8, 2.2, 0.8], [1.6, 9.6, 2.4, 0.9], [11.2, 6, 2.0, 0.8]], rudder: 1, gear: 9, waves: 1 },
  east:   { a: [19520, 650], b: [20260, 665], B: 5.6, h: 3.8, tone: 0.2, mats: [[-4.5, 8, 2.0], [4.5, 6, 2.6]], rudder: 1, gear: 8 },
  east2:  { a: [20330, 670], b: [20930, 692], B: 4.8, h: 3.2, tone: -0.1, cabins: [[0, 8.5, 1.9, 0.8]], mats: [[6.3, 4.4, 1.8]], hood: 0, cargo: 0, rudder: 1, gear: 3 },   // afloat: the far bank runs at Y 590-615
  lone:   { a: [21310, 1040], b: [21850, 1110], B: 7.4, h: 3.5, tone: 0.35, mats: [[-4.6, 5.4, 3.0], [3.2, 6, 2.4]], rudder: 1, gear: 9, waves: 1 },
  pair:   { a: [21900, 980], b: [22560, 1250], B: 5.6, h: 3.2, tone: 0.1, mats: [[-4.8, 6, 2.6]], cabins: [[3.6, 6, 1.6, 0.7]], rudder: 1, gear: 7 },
};

export default {
  id: 'wharf', name: '汴河码头', x: [16150, 22700], home: [19425, 520], seed: 105,
  people: './assets/people/wharf.json',
  *build(K) {
    const { H, P2, B, C, rnd, pick, folk, full, THREE } = K, { shade, mix, shape } = P2, filming = K.film !== null;
    const V = (x, y, z) => new THREE.Vector3(x, y, z), rect = (x, y, w, h) => shape.rect(w, h).map(([a, b]) => [a + x, b + y]);
    const oval = (x, y, rx, ry, n = 18) => Array.from({ length: n }, (_, i) => [x + rx * Math.cos(i / n * Math.PI * 2), y + ry * Math.sin(i / n * Math.PI * 2)]);
    const card = (pts, paint, pr, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: pr.pxPerUnit, effects: pr.effects, seed: pr.seed + (pr.n = (pr.n || 0) + 1), ...o });

    // The harness aims loose cards at the home camera: 60+ units from home that turns them edge-on, and this part is
    // 200 wide. The camera only slides along it, so every loose card here faces down +z.
    const face = (h, a = (rnd() - 0.5) * 0.3) => { h.group.rotation.y = a; return h; }, turned = () => (rnd() < 0.5 ? -0.42 : 0.42);

    // ---- deck gear: stamped once, set about the boats and the quay ----------------------------------------------------
    const gear = (kind, o) => K.prop(`g-${kind}`, GEAR[kind], { yaw: (rnd() - 0.5) * 0.3, ...o });

    // ---- the boats ------------------------------------------------------------------------------------------------------
    const boats = {};
    for (const [name, s] of Object.entries(BOATS)) {
      const [x0, z0] = full(...s.a), [x1, z1] = full(...s.b), x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      const L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(z0 - z1, x1 - x0), c = s.tone < 0 ? shade(C.wood, s.tone) : mix(C.wood, C.ochre, s.tone);
      const small = s.B < 4, stern = s.rudder || 1;
      const node = paintedBoat(H, B, H.cardOpts(x, z), { L, beam: s.B, h: s.h, c, stern, seed: Object.keys(boats).length,
        sternRise: small ? 1.0 : s.sternRise ?? 2.4, bowRise: small ? 0.7 : 1.1,
        cabins: (s.cabins || []).map(([cx, w, wh, rh]) => ({ x: cx, w, wh, rh, awning: s.awn ?? 2 })),
        mats: (s.mats || []).map(([cx, len, arch]) => ({ x: cx, len, arch, dark: name.length % 2 ? 0.1 : 0 })),
        cargo: s.cargo ?? (small ? 0 : 10), poles: small ? 1 : 3, sternAwning: !small && s.hood !== 0, rudder: !!s.rudder });
      const hh = H.popup(null, null, { node, x, z, yaw, height: 4, self: true, level: true }), deck = node.userData.deck;
      let n = 0; const on = (o) => ({ parent: deck, order: hh.order + 0.6 + (n++) * 0.04, ...o });
      const b = boats[name] = { ...s, x, z, L, yaw, node, h: hh, deck, on, height: s.h, x0: x };
      yield;
      // gear along the gunwales and on the flat of the roofs
      for (let i = 0; i < (s.gear || 0); i++) {
        const u = -L * 0.4 + L * 0.8 * (i + 0.2 + rnd() * 0.6) / s.gear, front = i % 3 !== 2;
        gear(pick(['barrel', 'coil', 'coil', 'basket', 'sacks', 'mats']), on({ x: u, z: front ? s.B / 2 - 0.45 : -s.B / 2 + 0.3, scale: 0.75 + rnd() * 0.3 }));
      }
      if (s.laundry) for (let i = 0; i < 4; i++) K.prop(`cloth${i % 3}`, () => [[[-0.6, 0], [-0.1, 0.12], [0.6, 0], [0.5, 1.3], [0.85, 1.4], [0.8, 1.75], [-0.8, 1.75], [-0.85, 1.4], [-0.5, 1.3]], (P) => { const col = [C.cream, C.blue, C.plaster][i % 3]; P.fill(col); P.felt(); P.layer(rect(0, 1.45, 1.7, 0.12), shade(col, -0.25)); for (const u of [-0.2, 0.2]) P.layer(rect(u, 0.15, 0.07, 1.15), shade(col, -0.14)); }],
        on({ x: -L * 0.12 + i * 1.6 - (name === 'awning' ? 5.2 : 0), z: s.B / 2 + 0.06, sway: 0.6, yaw: -yaw, scale: name === 'awning' ? 1.35 : 1 }));
      if (s.waves) for (let i = 0; i < 8; i++) K.prop(`wave${i % 2}`, () => wavePrint(P2, C, i % 2), { parent: hh.group, order: hh.order + 1.4, x: -L * 0.46 + L * 0.92 * i / 7, z: s.B / 2 + 0.35 + (i % 2) * 0.25, sway: 0.5, scale: 0.85 });
      yield;
    }

    // ---- people aboard: on the deck, never in it ------------------------------------------------------------------------
    for (const p of K.data.people.filter((q) => q.boat && q.boat !== 'sweep' && q.boat !== 'awning')) {
      const b = boats[p.boat]; if (!b) continue;
      const [wx, wz] = full(p.u, p.v + 60), dx = wx - b.x, dz = wz - b.z, c = Math.cos(b.yaw), k = Math.sin(b.yaw);
      let u = dx * c - dz * k; const v = dx * k + dz * c;
      u = Math.min(b.L * 0.44, Math.max(-b.L * 0.44, u));
      const roofed = (b.cabins || []).some(([cx, w]) => Math.abs(u - cx) < w / 2 + 0.4) || (b.mats || []).some(([cx, w]) => Math.abs(u - cx) < w / 2 + 0.4);
      const hw = b.B / 2 * (1 - 0.5 * Math.pow(Math.abs(u) / (b.L / 2), 3));       // the hull narrows to the ends
      const z = roofed ? hw - 0.5 : Math.min(hw - 0.5, Math.max(-hw + 0.6, v));
      folk(POSE[p.act] || 'fold', b.on({ x: u, z, yaw: -b.yaw + (rnd() - 0.5) * 0.3, scale: p.scale || 1 }),
        { ...p.look, flip: p.flip, back: p.back });
      yield;
    }

    // east2: a ladder against the cabin side, straw hats lying on the round stern mat (no washing painted there)
    { const b = boats.east2;
      K.prop('ladder', () => [rect(0, 0, 1.0, 2.5), (P) => { P.fill(shade(C.wood, -0.65)); for (const u of [-0.42, 0.42]) P.layer(rect(u, 0, 0.16, 2.5), mix(C.cream, C.ochre, 0.5)); for (let v = 0.25; v < 2.4; v += 0.44) P.layer(rect(0, v, 0.9, 0.14), mix(C.cream, C.ochre, 0.5)); }], b.on({ x: -1.8, z: b.B / 2 - 0.05, yaw: -b.yaw, scale: 1.25 }));
      for (const [du, v] of [[-1.3, 0], [0, 0.35], [1.2, -0.1]])
        K.prop('strawHat', () => [[[-0.7, 0], [0.7, 0], [0.45, 0.28], [0, 0.6], [-0.45, 0.28]], (P) => { P.fill(mix(C.straw, C.cream, 0.3)); P.felt(0.6); P.layer(rect(0, 0.26, 0.9, 0.08), shade(C.straw, -0.35)); }], { parent: b.node.userData.roof(6.3 + du), x: 0, z: v, order: b.h.order + 2.2, scale: 1.2 });
      yield; }

    // two sitting on the great boat's roofs, a porter's load beside them
    for (const [u, pose, look] of [[-6, 'sit', { hat: 'cloth', top: 'c' }], [2.6, 'fold', { hat: 'bun', top: 't' }]]) {
      const b = boats.great; folk(pose, { parent: b.node.userData.roof(u), x: 0, z: 0, order: b.h.order + 2, scale: 0.85 }, look);
      gear('sacks', { parent: b.node.userData.roof(u + 1.6), x: 0, z: 0, order: b.h.order + 2, scale: 0.8 }); yield;
    }
    // the eight at the great sweep, crowded in two rows, no two leaning alike: [X, row, pose, lean, top]
    { const b = boats.sweep, flip = true;
      for (const [i, [X, v, pose, lean, top]] of [[17150, -0.8, 'reach', 0.16, 'c'], [17180, -0.7, 'pole', -0.05, 't'], [17210, -0.8, 'haul', 0.1, 'c'], [17248, -0.7, 'reach', -0.14, 'b'], [17100, 0.4, 'lean', 0.26, 'c'],
        [17124, 0.6, 'haul', 0.18, 'c'], [17148, 0.3, 'reach', 0.05, 't'], [17192, 0.55, 'haul', -0.1, 'o']].entries()) {
        const h = folk(pose, b.on({ x: full(X, 700)[0] - b.x, z: v, yaw: -b.yaw + (rnd() - 0.5) * 0.4, scale: 0.92 + (i % 3) * 0.06 }), { hat: i === 3 ? 'cloth' : 'bun', top, flip });
        h.group.rotation.z = lean; yield;
      } }
    // the laundry boat's open awning, the man crouched under it tipping his basin over the side
    { const b = boats.awning, [wx] = full(17540, 1270), u = wx - b.x, pr = H.cardOpts(0, 0, 1, b.deck), g = new THREE.Group();
      for (const e of [-2.6, 2.6]) for (const v of [-1.4, 1.4]) { const m = card(rect(0, 0, 0.18, 2.3), (P) => P.fill(C.wood), pr); m.position.set(e, 0, v); g.add(m); }
      const arc = (rx, ry) => Array.from({ length: 17 }, (_, i) => [rx * Math.cos(Math.PI * (1 - i / 16)), ry * Math.sin(Math.PI * (1 - i / 16))]);
      for (const [v, t] of [[-1.4, -0.34], [1.4, -0.2]]) {                  // two bowed hoops of matting, the near one paler
        const m = card([...arc(3.1, 1.55), ...arc(2.6, 1.0).reverse()], (P) => { P.fill(shade(mix(C.straw, C.tile, 0.45), t + 0.14)); P.felt(0.6);
          for (let i = 1; i < 16; i++) { const a = Math.PI * i / 16, c = Math.cos(a), k = Math.sin(a); P.layer([[2.6 * c - 0.04, k], [2.6 * c + 0.04, k], [3.1 * c + 0.04, 1.55 * k], [3.1 * c - 0.04, 1.55 * k]], shade(C.wood, -0.05)); } }, pr, { back: 'mirror' });
        m.position.set(0, 2.2, v); g.add(m);
      }
      for (let i = 1; i < 9; i++) {                                         // the matting stretched between the hoops: it reads as one arched roof
        const t = Math.PI * (i - 0.5) / 8 , o = new THREE.Group(), m = card(rect(0, 0, 1.2, 2.8), (P) => { P.fill(shade(mix(C.straw, C.tile, 0.45), -(i % 2) * 0.08)); P.felt(0.6); for (let v = 0.3; v < 2.8; v += 0.45) P.layer(rect(0, v, 1.2, 0.08), shade(C.straw, -0.42)); }, pr, { back: 'mirror' });
        m.rotation.x = -Math.PI / 2; m.position.z = 1.4; o.add(m); o.position.set(-2.85 * Math.cos(t), 2.2 + 1.28 * Math.sin(t), 0); o.rotation.z = Math.atan2(1.28 * Math.cos(t), 2.85 * Math.sin(t)); g.add(o);
      }
      H.popup(null, null, b.on({ node: g, x: u, z: 0, height: 4 }));
      const bent = K.prop('bentMan', () => [[[-0.5, 0], [0.9, 0], [1.05, 0.7], [1.25, 1.2], [1.0, 1.75], [0.35, 1.95], [-0.35, 1.7], [-0.6, 1.85], [-1.05, 1.75], [-1.15, 1.3], [-0.9, 1.0], [-1.1, 0.75], [-0.95, 0.55], [-0.4, 0.8], [-0.1, 0.75]], (P) => {
        P.fill(mix(C.wood, C.ochre, 0.3)); P.felt(0.6);                                        // the rounded back
        P.layer([[-0.5, 0], [0.9, 0], [0.95, 0.55], [-0.2, 0.55]], shade(C.blue, -0.2));       // folded legs
        P.layer([[-0.55, 0.75], [-0.1, 1.15], [0.1, 1.0], [-0.7, 0.65]], C.cream);             // arm down to the basin
        P.layer(oval(-0.72, 1.4, 0.38, 0.36), mix(C.cream, C.ochre, 0.25));                    // head, low and forward
        P.layer([[-1.0, 1.62], [-0.7, 1.82], [-0.38, 1.68], [-0.42, 1.48], [-0.75, 1.6]], C.ink); }],
        b.on({ x: u + 0.3, z: b.B / 2 - 0.5, yaw: -b.yaw, scale: 1.1 }));
      K.onStep((t) => { bent.group.rotation.z = 0.025 * Math.sin(t * 1.4); });
      K.prop('pour', () => [[[-0.5, 0.95], [0.6, 1.05], [0.55, 0.55], [0.42, 0.4], [0.5, -b.height], [0.24, -b.height], [0.1, 0.45], [-0.3, 0.6]], (P) => { P.fill(mix(C.blue, C.cream, 0.4)); P.layer((g2) => { g2.beginPath(); g2.ellipse(0.08, 0.85, 0.6, 0.34, -0.25, 0, 7); g2.fill(); }, C.wood); P.layer((g2) => { g2.beginPath(); g2.ellipse(0.12, 0.76, 0.4, 0.17, -0.25, 0, 7); g2.fill(); }, shade(C.wood, -0.3)); }],
        b.on({ x: u + 0.7, z: b.B / 2 + 0.45, scale: 1.1 })); yield; }

    // ---- the mast, the sweep oar --------------------------------------------------------------------------------------
    const great = boats.great;
    const mast = B.mast(H.cardOpts(0, 0, 1, great.deck), { L: 15, angle: 1.48, foot: 0.9, y0: 2.4,
      anchors: [[-10, 0.2, 2.6], [-6, 0.2, -2.6], [5, 2.6, 0.6], [9, 2.5, 0.6], [13, 2.3, 0.6], [17, 0.3, 2.4], [17, 0.3, -2.4]] });
    for (const m of mast.children.slice(-7)) m.scale.y = m.scale.z = 0.45;   // the stays: cords, not dowels
    const mastAt = full(18820, 890)[0] - great.x, mastH = H.popup(null, null, great.on({ node: mast, x: mastAt, z: 0.9, height: 3, self: true, level: true }));
    yield;
    { const s = boats.sweep, pr = H.cardOpts(0, 0, 1, s.deck), oar = new THREE.Group();
      const blade = card([[0, -0.14], [7, -0.2], [9, -0.55], [10.8, -0.2], [10.9, 0.35], [9, 0.2], [7, 0.2], [0, 0.14]], (P) => { P.fill(C.wood); P.felt(0.6); P.layer(rect(8.8, -0.55, 3.8, 0.3), shade(C.wood, -0.25)); for (let u = 1; u < 7; u += 2.4) P.layer(rect(u, -0.2, 0.35, 0.4), shade(C.straw, -0.2)); }, pr, { contact: null });
      oar.add(blade);
      H.popup(null, null, s.on({ node: oar, x: 2.2, z: 0.9, height: 1 })); blade.position.y = 1.5; blade.rotation.z = -0.07;
      K.onStep((t) => { oar.rotation.y = -0.22 + 0.11 * Math.sin(t * 1.1); });
    }
    yield;

    // ---- gangplanks: the lone boat's, and the east boat's beside the great boat, where two porters work -------------------
    const toWorld = (b, u, v) => [b.x + u * Math.cos(b.yaw) + v * Math.sin(b.yaw), b.z - u * Math.sin(b.yaw) + v * Math.cos(b.yaw)];
    const plank = (boat, u, v, X, Y, w = 1.6) => {   // w < 1: a narrow ladder of rungs in plain wood
      const [ax, az] = toWorld(boat, u, v), [bx, bz] = full(X, Y), deckEnd = V(ax, boat.height + 0.1, az), bankEnd = V(bx, 0.06, bz);
      const dir = deckEnd.clone().sub(bankEnd), len = dir.length(), g = new THREE.Group(), tilt = new THREE.Group(), pr = H.cardOpts(bx, bz);
      const m = w < 1 ? card(rect(len / 2, -w / 2, len, w), (P) => { P.fill(C.straw); P.felt(0.6); for (let u = 0.2; u < len; u += 0.55) P.layer(rect(u, -w / 2, 0.14, w), shade(C.straw, -0.08)); for (const y of [-w / 2, w / 2 - 0.13]) P.layer(rect(len / 2, y, len, 0.13), mix(C.straw, C.cream, 0.25)); }, pr,
        { contact: null, edgeWidth: 0.015, edgeColor: C.straw, holes: Array.from({ length: Math.floor((len - 0.5) / 0.55) }, (_, i) => rect(0.475 + i * 0.55, -w / 2 + 0.14, 0.34, w - 0.28)) })
        : card(rect(len / 2, -0.8, len, 1.6), (P) => { P.fill(C.ochre); P.felt(0.6); for (let w = 0.4; w < len; w += 0.75) P.layer(rect(w, -0.8, 0.24, 1.6), shade(C.wood, -0.1)); for (const y of [-0.8, 0.62]) P.layer(rect(len / 2, y, len, 0.18), C.wood); }, pr, { contact: null });
      m.rotation.x = -Math.PI / 2; tilt.add(m); g.add(tilt);
      g.rotation.y = Math.atan2(-dir.z, dir.x);
      g.userData.follow = (p) => { tilt.rotation.z = Math.asin(Math.min(1, deckEnd.y / len)) * ss(0.4, 1, p); }; g.userData.follow(1);
      H.popup(null, null, { node: g, x: bx, z: bz, height: 1, self: true, level: true });
      return { deckEnd, bankEnd };
    };
    plank(boats.lone, 1.4, -1.6, 21900, 770, 0.75); yield;   // upper end high enough to clear the boats' roofs
    { const { deckEnd: d0, bankEnd: e0 } = plank(boats.pair, -boats.pair.L * 0.2, -1.8, 22230, 850), m = d0.clone().lerp(e0, 0.55);
      const h = K.person('sack', { x: m.x, z: m.z, yaw: 0.1 }, { flip: false }); h.group.position.y = m.y; yield; }
    const { deckEnd, bankEnd } = plank(boats.east, -boats.east.L / 2 + 0.5, 0, 19420, 440);   // across the gap, in plain view
    const shore = bankEnd.clone().add(V(-1.2, 0, -2.6));
    const porters = [0, 1].map((i) => {
      const load = K.person('sack', { x: deckEnd.x, z: deckEnd.z, yaw: 0 }, { flip: false }), empty = folk('walk', { x: deckEnd.x, z: deckEnd.z, yaw: 0 }, { flip: true });
      return { load, empty, phase: i * 0.5 };
    });
    const onWay = (s, out) => (s < 0.75 ? out.lerpVectors(deckEnd, bankEnd, s / 0.75) : out.lerpVectors(bankEnd, shore, (s - 0.75) / 0.25));
    const tmp = V(0, 0, 0);
    for (const q of porters) for (const h of [q.load, q.empty]) h.group.rotation.order = 'YXZ';
    K.onStep((t) => {
      for (const q of porters) {
        const c = (t / 9 + q.phase) % 1, down = c < 0.5, tau = (c * 9) % 4.5, s = Math.min(1, Math.max(0, (tau - 0.4) / 3.7));
        const h = down ? q.load : q.empty, o = down ? q.empty : q.load, walking = s > 0 && s < 1;
        const up = ss(0, 0.4, tau) * (1 - ss(4.1, 4.5, tau));            // at each end one card folds down, then the other rises
        onWay(down ? s : 1 - s, tmp);
        h.group.position.set(tmp.x, tmp.y + 0.02 + (walking ? 0.07 * Math.abs(Math.sin(t * 5 + q.phase * 6)) : 0), tmp.z + (down ? 0.35 : -0.35));
        h.group.rotation.x = -Math.PI / 2 * (1 - up);
        h.group.visible = true; o.group.visible = false;
        if (h.p < 0.5) h.group.position.y = 0.05;
      }
    });
    yield;

    // ---- the bank: houses, eating houses, stalls ------------------------------------------------------------------------
    const TILE = mix(C.tile, C.ochre, 0.36), tileC = () => pick([TILE, shade(TILE, 0.05), shade(TILE, -0.08)]);   // the streets' grey-brown
    const house = (X, Y, o, yaw = 0) => { const [x, z] = full(X, Y); K.claimArea(x, z, o.w + 0.6, (o.d || 5.2) + 0.4); H.popup(null, null, { node: B.house(H.cardOpts(x, z), { c: tileC(), ...o }), x, z, yaw, height: 6.5 }); };
    const hut = (X, Y, o, yaw = 0) => { const [x, z] = full(X, Y); K.claimArea(x, z, o.w + 0.6, o.d + 0.4); H.popup(null, null, { node: B.hut(H.cardOpts(x, z), o), x, z, yaw, height: 5.5 }); };
    for (const [X, Y, w, yaw, d, wh, roof] of [
      [16330, -10, 9, 0.12, 4.4], [16790, -5, 5.4, -0.05, 3.6, 3],
      [20150, 90, 9, 0.1, 4], [20700, 20, 8, -0.1, 4],
      [21360, 500, 11, -0.27, 4.4, 2.2], [21160, 150, 8, -0.3, 4], [21870, 120, 7, -0.3, 4], [22520, 300, 8, -0.2, 3, , 'thatch']]) { if (roof === 'thatch') hut(X, Y, { w, d, wh: 3.2, rh: 2.4 }, yaw); else house(X, Y, { w, d, ...(wh && { wh, ...(wh < 2.5 && { rh: 1.8 }) }), ...(roof && { c: roof }) }, yaw); yield; }
    bankYard(K, TILE); yield;
    // the long house on the river bank: open windows with tables within, plank doors, then the plain-walled end wing
    for (const [X, w, d, wh, rh, plain] of [[20165, 16.6, 4.6, 5.6, 2], [20565, 7.2, 4.2, 4.6, 1.8, 1]]) {
      const [x, z] = full(X, 372), pr = H.cardOpts(x, z), node = B.house(pr, { w, d, wh, rh, c: shade(TILE, -0.36) }), a = w / 2 - 0.1;
      const wall = card(rect(0, 0, 2 * a, wh - 0.1), (P) => {
        P.fill(plain ? shade(C.plaster, -0.04) : shade(C.wood, 0.12)); P.felt(0.6);
        if (plain) { P.layer(rect(0, 0, 2 * a, 0.5), shade(C.ochre, -0.2)); return; }
        for (let u = -a + 0.3; u < -1.2; u += 2.3) {                       // the open gallery, a table in each bay
          P.layer(rect(u + 1.0, 2.3, 2.0, 2.0), shade(C.wood, -0.6)); P.layer(rect(u + 1.0, 2.95, 1.4, 0.2), C.straw); for (const e of [0.45, 1.55]) P.layer(rect(u + e, 2.3, 0.13, 0.65), C.straw); }
        const lattice = (x0, y0, lw, lh) => { P.layer(rect(x0 + lw / 2, y0, lw, lh), shade(C.wood, -0.35));
          P.layer(rect(x0 + lw / 2, y0 + 0.12, lw - 0.24, lh - 0.24), mix(C.cream, C.ochre, 0.45));
          P.draw((k) => { k.fillStyle = shade(C.wood, -0.15); for (let x = x0 + 0.3; x < x0 + lw - 0.2; x += 0.24) k.fillRect(x, y0 + 0.12, 0.07, lh - 0.24); for (let y = y0 + 0.34; y < y0 + lh - 0.2; y += 0.26) k.fillRect(x0 + 0.12, y, lw - 0.24, 0.06); }); };
        for (let x = -a + 0.15; x < -0.4; x += 1.5) lattice(x, 0.2, 1.42, 1.5);       // the woven rail below the gallery
        const pw = (a - 0.4) / 3; for (let i = 0; i < 3; i++) lattice(0.4 + i * pw, 0.3, pw - 0.18, 4.2);
        P.layer(rect(0, 1.85, 2 * a, 0.2), shade(C.wood, -0.3));
      }, pr, { contact: null });
      wall.position.z = 0.07; node.userData.parts.front.add(wall);
      K.claimArea(x, z, w + 0.4, d + 0.4); H.popup(null, null, { node, x, z, yaw: 0, height: 6.5 }); yield; }
    // the near bank, lower left, running off the frame: a big tiled roof and a thatched one, with their yard goods
    house(16380, 1400, { w: 13, d: 7, wh: 3, rh: 3 }, -0.42); yield;
    { const q = (X, Y, g) => [X, Y, (g - Y) / 38], brush = (P) => { const b = P.box; P.fill(mix(C.straw, C.wood, 0.55)); P.felt(0.7);
        P.draw((k) => { k.lineWidth = 0.06; for (let i = 0; i < 700; i++) { const u = b.x0 + P.r() * b.w, v = b.y0 + P.r() * b.h; k.strokeStyle = shade(C.straw, 0.05 - 0.5 * P.r()); k.beginPath(); k.moveTo(u, v); k.lineTo(u + 0.35, v - 0.2 * P.r()); k.stroke(); } }); };
      traced(K, [
        [brush, [q(16640, 1292, 1350), q(16900, 1335, 1392), q(16935, 1228, 1340), q(16840, 1190, 1315), q(16665, 1183, 1315)]],
        [(P) => { P.fill(mix(C.cream, C.straw, 0.4)); P.felt(0.6); }, [q(16775, 1378, 1420), q(16960, 1420, 1462), q(17062, 1412, 1440), q(17052, 1372, 1420), q(16890, 1296, 1380), q(16778, 1286, 1372)]],
      ], { height: 4 }); }
    yield;
    house(16330, 1700, { w: 9, d: 5.4, wh: 2.6, rh: 2.6 }, 0.2); yield;
    for (const [X, Y, kind, sc] of [[17100, 1500, 'sacks', 1.4], [17170, 1525, 'sacks', 1.1], [17095, 1550, 'mats', 1.1], [17060, 1525, 'barrel', 1.1], [17185, 1565, 'basket', 1.1]]) {
      const [x, z] = full(X, Y); gear(kind, { x, z, scale: sc * 1.25 }); yield; }
    for (let i = 0; i < 9; i++) {                                         // a wattle fence along the foot of the yard
      face(K.prop('fence', () => [[[-1.7, 0], [1.7, 0], [1.7, 1.5], [1.45, 1.5], [1.45, 1.15], [0.12, 1.15], [0.12, 1.55], [-0.12, 1.55], [-0.12, 1.15], [-1.45, 1.15], [-1.45, 1.5], [-1.7, 1.5]], (P) => { P.fill(shade(C.straw, -0.25)); P.felt(0.6); for (let u = -1.5; u < 1.6; u += 0.3) P.layer(rect(u, 0, 0.11, 1.15), shade(C.wood, -0.05)); for (const y of [0.3, 0.85]) P.layer(rect(0, y, 3.4, 0.13), C.wood); }],
        { ...(([x, z]) => ({ x, z }))(full(16660 + i * 108, 1700 - i * 9 + (i % 2) * 8)) }), (rnd() - 0.5) * 0.12); yield; }
    const reed = (k) => () => { const blades = Array.from({ length: 9 }, (_, i) => [-1 + i * 0.25, -1.25 + i * 0.31 + ((i + k) % 3 - 1) * 0.2, 1.3 + ((i * 5 + k * 3) % 7) * 0.2]);
      return [[[-1.1, 0.22], ...blades.flatMap(([u, tip, h]) => [[u - 0.11, 0.55], [tip, h], [u + 0.11, 0.55]]), [1.1, 0.16],
        ...[[0.8, 0], [0.55, 0.2], [0.3, 0.02], [0.05, 0.24], [-0.22, 0], [-0.5, 0.18], [-0.82, 0.04]].map(([u, v], i) => [u, v + ((i + k) % 3) * 0.03])], (P) => { P.fill(mix(C.straw, '#6f7a4c', 0.5 + k * 0.12)); P.felt(0.6);
        for (const [u, tip, h] of blades) { P.layer([[u - 0.05, 0], [u + 0.05, 0], [tip, h * 0.85]], shade(C.straw, -0.28)); if (h > 2) P.layer(oval(tip * 0.93, h * 0.9, 0.09, 0.22), C.cream); } }]; };
    for (const [X0, Y0, nx, ny] of [[16150, 1440, 4, 3], [16620, 1380, 3, 2], [16520, 1590, 2, 2], [16650, 1650, 4, 1], [16600, 1790, 11, 2], [17210, 1630, 4, 2]])
      for (let i = 0; i < nx * ny; i++) { const X = X0 + (i % nx) * 100 + rnd() * 70, Y = Y0 + Math.floor(i / nx) * 75 + rnd() * 45, [x, z] = full(X, Y);
        if (K.free(x, z, 0.4) && !(X > 16620 && X < 17110 && Y < 1520)) /* not through the matting and brush */ { face(K.prop(`reed${i % 3}`, reed(i % 3), { x, z, sway: 0.4, scale: 1.25 + rnd() * 0.5 })); if (i % 2 === 0) K.earth(...toPainting(x, z), 300 + i); } yield; }
    // shrubs at the foot of the long blank wall
    for (let i = 0; i < 6; i++) { const [x, z] = full(17575 + i * 34 + (i % 2) * 12, 312 + (i % 3) * 7); face(K.prop(`reed${i % 3}`, reed(i % 3), { x, z, sway: 0.3, scale: 0.7 + (i % 2) * 0.2 })); yield; }
    // thatched tea house and huts
    house(21620, 30, { w: 7, d: 3.6, wh: 3 }, -0.25); yield;
    for (const [X, Y, w, d, yaw] of [[16560, -40, 6, 3.6, 0.1]]) { const [x, z] = full(X, Y); H.popup(null, null, { node: B.hut(H.cardOpts(x, z), { w, d, wh: 3, rh: 2.2 }), x, z, yaw, height: 5.5 }); K.claimArea(x, z - 1.4, w, d - 2.4); yield; }
    // eating houses and tea sheds: bare trestles and benches; their few painted sitters come from the people file
    // cards with the plank top drawn above the front edge, so they read as tables and benches and not as rails
    const board = (w, h, t) => () => [[[-w, 0], [-w + 0.24, 0], [-w + 0.24, h], [w - 0.24, h], [w - 0.24, 0], [w, 0], [w, h], [w + 0.15, h], [w + 0.15, h + 0.2], [w - 0.2, h + 0.2 + t], [-w + 0.2, h + 0.2 + t], [-w - 0.15, h + 0.2], [-w - 0.15, h]], (P) => {
      P.fill(shade(C.wood, -0.1)); P.felt(0.5);
      P.layer([[-w - 0.15, h + 0.2], [w + 0.15, h + 0.2], [w - 0.2, h + 0.2 + t], [-w + 0.2, h + 0.2 + t]], mix(C.ochre, C.wood, 0.25));
      for (const k of [0.34, 0.67]) P.layer(rect(0, h + 0.2 + t * k, 2 * w - 0.2, 0.06), shade(C.wood, -0.2)); }];
    const bench = board(1.45, 0.42, 0.32);
    const seat = (x, z, k = 0, sc = 1, yaw = (rnd() - 0.5) * 0.2) => {   // a bare table with its two benches
      K.claim(x, z); K.prop('plankTable', board(1.6, 0.95, 0.9), { x, z, yaw, scale: sc });
      for (const v of [-0.85, 0.9]) K.prop('bench', bench, { x: x + (rnd() - 0.5) * 0.3, z: z + v * sc, yaw, scale: sc * 0.9 }); };
    for (const [X, Y, w, yaw, us] of [[18900, 110, 10, 0.05, [-2.2, 2.4]], [20420, 110, 9, 0, [-2, 2]], [22040, 300, 8, -0.2, [-2.2, 1.8]]]) {
      const [x, z] = full(X, Y), c = Math.cos(yaw), sn = Math.sin(yaw); K.claimArea(x, z, w, 5.2);
      H.popup(null, null, { node: B.eatery(H.cardOpts(x, z), { w, d: 5, c: TILE }), x, z, yaw, height: 6 });
      for (const u of us) seat(x + u * c + 1.1 * sn, z - u * sn + 1.1 * c, 0, 0.85, yaw);
      yield; }
    // the straw-roofed porch before the big tiled roof, open on all sides over its tables
    const MAT = mix(C.straw, C.tile, 0.45);   // mats and awnings are painted dark grey-brown
    const thatch = (P) => { const b = P.box; P.gradient(shade(MAT, -0.08), shade(MAT, -0.24), 0); P.felt(0.7);
      P.draw((k) => { k.lineWidth = 0.05; for (let i = 0; i < 900; i++) { const u = b.x0 + P.r() * b.w, y = b.y0 + P.r() * b.h; k.strokeStyle = shade(MAT, 0.12 - 0.42 * P.r()); k.beginPath(); k.moveTo(u, y); k.lineTo(u + 0.2 * (P.r() - 0.5), y - 0.3 - 0.3 * P.r()); k.stroke(); } });
      for (let y = b.y1 - 0.8; y > b.y0; y -= 0.8) P.layer(rect((b.x0 + b.x1) / 2, y, b.w, 0.07), shade(MAT, -0.34)); };
    { const [x, z] = full(21690, 505), pr = H.cardOpts(x, z), g = new THREE.Group(), posts = new THREE.Group(), W = 5.4, eave = 3;
      for (const [u, v] of [[-W + 0.3, 1], [0, 1], [W - 0.3, 1], [-W + 0.3, -1], [0, -1], [W - 0.3, -1]]) { const m = card(rect(0, 0, 0.2, eave), (P) => P.fill(C.wood), pr); m.position.set(u, 0, v); posts.add(m); }
      const roof = card([...Array.from({ length: 25 }, (_, i) => [-W + i * W / 12, i % 2 ? 0 : -0.2]), [W - 0.6, 2.4], [-W + 0.6, 2.4]], thatch, pr, { back: 'mirror' });
      roof.position.set(0, eave, 1.15); roof.rotation.x = -1.25; g.add(posts, roof);
      g.userData.follow = (p) => { const k = ss(0.05, 0.75, p); posts.scale.y = Math.max(0.02, k); roof.position.y = 0.05 + (eave - 0.05) * k; roof.rotation.x = -Math.PI / 2 + (Math.PI / 2 - 1.25) * k; };
      g.userData.follow(1); H.popup(null, null, { node: g, x, z, yaw: -0.12, height: 4, self: true, level: true }); }
    yield;
    // a floor raised on stilts, a rail along its front; `top` stands on it and unfolds with it
    const stilted = (X, Y, top, { w, d, up, yaw, height, rails = true }) => {
      const [x, z] = full(X, Y), pr = H.cardOpts(x, z), g = new THREE.Group(), floor = new THREE.Group();
      const wood = (P) => { P.fill(C.wood); P.felt(0.5); };
      for (let i = 0; i <= 6; i++) { const m = card(rect(0, 0, 0.24, up), wood, pr); m.position.set(-w / 2 + w * i / 6, 0, d / 2); g.add(m); }
      const rail = new THREE.Group();
      for (const [v, hh] of [[-0.3, 0.3], [0.85, 0.18]]) { const m = card(rect(0, v, w + 0.4, hh), (P) => { P.fill(shade(C.wood, 0.12)); P.felt(0.5); }, pr); rail.add(m); }
      for (let i = 0; i <= 12; i++) { const m = card(rect(0, 0, 0.14, 0.9), wood, pr); m.position.set(-w / 2 + w * i / 12, 0, -0.02); rail.add(m); }
      const planks = card(rect(0, 0, w + 0.4, d), (P) => { P.fill(shade(C.wood, 0.2)); P.felt(0.5); for (let k = 1; k < 7; k++) P.layer(rect(0, k * d / 7, w + 0.4, 0.07), shade(C.wood, -0.1)); }, pr);
      planks.rotation.x = -Math.PI / 2; planks.position.z = d / 2;
      rail.position.z = d / 2 + 0.1; floor.add(planks, ...(rails ? [rail] : []), top); g.add(floor);
      g.userData.follow = (p) => { const k = ss(0.05, 0.75, p); floor.position.y = 0.05 + (up - 0.05) * k; g.children.forEach((m) => { if (m !== floor) m.scale.y = Math.max(0.02, k); }); top.userData.follow(p); };
      g.userData.follow(1); K.claimArea(x, z, w + 0.5, d + 0.5);
      return { floor, h: H.popup(null, null, { node: g, x, z, yaw, height, self: true, level: true }) };
    };
    // the restaurant over the water: open on every side, rail all round, diners under a tiled skirt and a low pale roof
    { const pr = H.cardOpts(...full(18030, 360)), top = new THREE.Group(), roof = new THREE.Group(), W = 11.4, D = 3.8, E = 3.5;
      const wood = (P) => { P.fill(C.wood); P.felt(0.5); };
      const at = (to, m, u, y, v, ry = 0) => { m.position.set(u, y, v); m.rotation.y = ry; to.add(m); return m; };
      const panel = (len) => card(rect(0, 0, len, 0.95), (P) => { P.fill(C.wood); P.felt(0.5); for (let u = -len / 2 + 0.12; u < len / 2 - 0.5; u += 1.3) P.layer(rect(u + 0.6, 0.14, 1.14, 0.66), mix(C.cream, C.ochre, 0.45)); }, pr, { back: 'mirror' });
      at(top, panel(W + 0.3), 0, 0, D / 2); at(top, panel(W + 0.3), 0, 0, -D / 2);
      for (const e of [-1, 1]) at(top, panel(D), e * (W / 2 + 0.15), 0, 0, Math.PI / 2);
      for (const u of [-W / 2 + 0.2, -W / 6, W / 6, W / 2 - 0.2]) for (const v of [-D / 2 + 0.25, D / 2 - 0.5]) at(top, card(rect(0, 0, 0.22, E), wood, pr), u, 0, v);
      for (const u of [-3.4, -0.4, 2.4]) at(top, card(rect(0, 0, 1.5, 1.15), (P) => { P.fill(C.wood); P.layer(rect(0, 0, 1.2, 0.95), shade(C.wood, -0.5)); P.layer(rect(0, 0.95, 1.5, 0.2), C.ochre); }, pr), u, 0, 0.95);
      const slope = (z0, y0, z1, y1, hw, paint) => { const o = new THREE.Group(), m = card(rect(0, 0, 2 * hw, Math.hypot(z0 - z1, y1 - y0)), paint, pr, { back: 'mirror' }); o.position.set(0, y0, z0); m.rotation.x = -Math.atan2(z0 - z1, y1 - y0); o.add(m); roof.add(o); };
      const pale = (P) => { const b = P.box; P.fill(mix(C.cream, C.straw, 0.45)); P.felt(0.7); P.layer(rect((b.x0 + b.x1) / 2, b.y1 - 0.14, b.w, 0.14), shade(C.straw, -0.3)); };
      roof.add(B.eatery(pr, { w: W - 0.3, d: -0.6, h: E, rh: 0.9, lip: D / 2 - 0.2, c: TILE }).children[3]); slope(0.3, E + 0.9, -1.1, E + 1.6, W / 2 - 0.9, pale); slope(-D / 2 - 0.2, E, -1.1, E + 1.6, W / 2 - 0.9, pale);
      at(roof, card([[-1.5, 0], [1.5, 0], [0, 1.35]], (P) => { P.fill(shade(TILE, -0.1)); P.layer([[-1.1, 0.14], [1.1, 0.14], [0, 1.1]], mix(C.plaster, C.ochre, 0.3)); P.layer(rect(0, 0.14, 0.14, 0.9), C.wood); }, pr, { back: 'mirror' }), W / 2 - 2, E + 0.55, 1.0);
      top.add(roof); top.userData.follow = (p) => { roof.position.y = -E * (1 - ss(0.3, 0.9, p)) * 0.6; };
      const p = stilted(18030, 360, top, { w: W, d: D, up: 2.2, yaw: -0.08, height: 8, rails: false });
      for (const [i, [u, v]] of [[-4.1, 0.6], [-2.7, 0.2], [-1.0, 0.8], [3.9, 0.3]].entries()) folk(i % 2 ? 'eat' : 'sit', { parent: p.floor, x: u, z: v, order: p.h.order + 1 + i * 0.05, scale: 0.75 }, { flip: i % 2 === 1, hat: i % 2 ? 'cloth' : 'bun', top: i % 2 ? 't' : 'c' });
      yield; }
    // the eating house under its great hipped thatch, a small gable facing front right
    { const w = 14, hd = 2.3, eave = 3.1, rise = 2.1, run = 2.8, half = w / 2 + 0.5, S = Math.hypot(hd, rise), S2 = Math.hypot(run, rise), tilt = Math.atan2(hd, rise), tilt2 = Math.atan2(run, rise);
      const [x, z] = full(22345, 405), pr = H.cardOpts(x, z), g = new THREE.Group(), posts = new THREE.Group(), roof = new THREE.Group();
      for (const v of [-hd + 0.4, hd - 0.4]) for (let i = 0; i < 5; i++) { const m = card(rect(0, 0, 0.2, eave), (P) => P.fill(C.wood), pr); m.position.set(-w / 2 + 0.3 + (w - 0.6) * i / 4, 0, v); posts.add(m); }
      const teeth = (a, y, t, n) => Array.from({ length: n + 1 }, (_, i) => [-a + i * 2 * a / n, y - (i % 2 ? 0 : t)]);
      const hinged = (pts, ang, ry, px, pz) => { const o = new THREE.Group(), m = card(pts, thatch, pr, { back: 'mirror' }); o.position.set(px, 0, pz); o.rotation.y = ry; o.add(m); roof.add(o); return { m, ang }; };
      const flaps = [
        hinged([...teeth(half, 0, 0.25, 36), [half - run, S], [-half + run, S]], tilt, 0, 0, hd), hinged([...teeth(half, 0, 0.25, 36), [half - run, S], [-half + run, S]], tilt, Math.PI, 0, -hd),
        hinged([...teeth(hd, 0, 0.25, 12), [0, S2]], tilt2, Math.PI / 2, half, 0), hinged([...teeth(hd, 0, 0.25, 12), [0, S2]], tilt2, -Math.PI / 2, -half, 0)];
      const lips = [];                                                        // the thick cut edge of the straw, hanging from the eaves
      for (const e of [1, -1]) { const m = card([...teeth(half, 0, 0.22, 36), [half, 0.34], [-half, 0.34]], (P) => { P.fill(shade(MAT, -0.55)); P.felt(0.8); P.layer(rect(0, 0.18, 2 * half, 0.1), shade(MAT, -0.3)); }, pr, { back: 'mirror' }); m.position.set(0, -0.3, e * (hd + 0.04)); roof.add(m); lips.push(m); }
      const ridge = card(rect(0, -0.18, 2 * (half - run) + 0.4, 0.4), (P) => { P.fill(shade(MAT, -0.45)); for (let u = -half + run; u < half - run; u += 0.8) P.layer(rect(u, -0.18, 0.12, 0.4), shade(C.wood, -0.1)); }, pr, { back: 'mirror' });
      const gable = card([[-2.3, 0], [2.3, 0], [0, 1.75]], (P) => { P.fill(shade(MAT, -0.55)); P.felt(0.6); P.layer([[-1.75, 0.16], [1.75, 0.16], [0, 1.45]], shade(C.wood, -0.3)); P.layer(rect(0, 0.16, 0.14, 1.2), C.ochre); P.layer(rect(0, 0.55, 2.2, 0.12), C.ochre); }, pr, { back: 'mirror' });
      roof.add(ridge, gable); g.add(posts, roof);
      g.userData.follow = (p) => { const k = ss(0.05, 0.75, p); posts.scale.y = Math.max(0.02, k); roof.position.y = 0.05 + (eave - 0.05) * k;
        for (const f of flaps) f.m.rotation.x = -(Math.PI / 2 * (1 - k) + f.ang * k);
        ridge.position.y = rise * k; gable.position.set(2.4, 0.5 * k, hd * 0.85); gable.scale.y = Math.max(0.02, k); for (const m of lips) m.scale.y = Math.max(0.02, k); };
      g.userData.follow(1); K.claimArea(x, z, w, 4.6); H.popup(null, null, { node: g, x, z, yaw: -0.1, height: 5.5, self: true, level: true }); }
    for (const [X, Y] of [[22290, 495], [22385, 490], [22505, 515]]) { seat(...full(X, Y), 0, 0.75, -0.1); }
    // its people, as painted: one standing with a bundle, two facing across a table, one inside, one by the donkey
    for (const [X, Y, pose, sc, flip, top, hat] of [[22240, 540, 'fold', 0.95, false, 't', 'bun'], [22462, 525, 'sit', 0.95, false, 'o', 'bun'], [22552, 522, 'sit', 0.95, true, 'c', 'cloth'], [22418, 478, 'sit', 0.8, false, 't', 'cloth'], [22680, 505, 'fold', 0.95, true, 'c', 'cloth']]) {
      const [px, pz] = full(X, Y); K.claim(px, pz); folk(pose, { x: px, z: pz, scale: sc }, { flip, top, hat }); }
    yield;
    // the open pavilion: four-sided tiled roof and finial on corner posts, a rail and bench, plank base, stair down left
    { const [x, z] = full(22225, 205), pr = H.cardOpts(x, z), g = new THREE.Group(), body = new THREE.Group(), a = 2.0, up = 1.8, ph = 3.2, over = 2.8, rh = 1.8;
      const wood = (c) => (P) => { P.fill(c); P.felt(0.5); };
      const at = (m, px, py, pz, ry = 0) => { m.position.set(px, py, pz); m.rotation.y = ry; body.add(m); return m; };
      const planks = (P) => { P.fill(shade(C.wood, 0.12)); P.felt(0.6); for (let u = -a + 0.4; u < a; u += 0.45) P.layer(rect(u, 0, 0.08, up), shade(C.wood, -0.25)); P.layer(rect(0, up - 0.25, 2 * a, 0.25), shade(C.wood, -0.3)); };
      for (const [px, pz, ry] of [[0, a, 0], [0, -a, 0], [a, 0, Math.PI / 2], [-a, 0, Math.PI / 2]]) {
        at(card(rect(0, 0, 2 * a, up), planks, pr, { back: 'mirror' }), px, 0, pz, ry);
        if (pz >= 0) { at(card(rect(0, up + 0.55, 2 * a, 0.14), wood(C.ochre), pr), px, 0, pz, ry); for (let i = 1; i < 6; i++) { const u = -a + i * a / 3; at(card(rect(0, up, 0.1, 0.6), wood(C.wood), pr), ry ? px : u, 0, ry ? u : pz, ry); } } }
      at(card(rect(0, up + 0.3, 2.8, 0.2), wood(C.straw), pr), 0, 0, -0.6);                                   // the bench inside
      for (const u of [-1.2, 1.2]) at(card(rect(0, up, 0.14, 0.32), wood(C.wood), pr), u, 0, -0.6);
      for (const [px, pz] of [[-a, -a], [a, -a], [-a, a], [a, a]]) at(card(rect(0, up, 0.22, ph), wood(C.wood), pr), px, 0, pz);
      const S = Math.hypot(over, rh), lean = Math.atan2(over, rh), dark = shade(TILE, -0.28);
      const tiled = (P) => { P.fill(dark); P.felt(0.6); for (let k = 0.3; k < S; k += 0.42) P.layer(rect(0, k, 2 * over, 0.08), shade(dark, -0.3)); for (let u = -over + 0.3; u < over; u += 0.5) P.layer(rect(u, 0, 0.09, S), shade(dark, 0.2)); P.layer(rect(0, 0, 2 * over, 0.22), shade(dark, -0.35)); };
      for (let i = 0; i < 4; i++) { const o = new THREE.Group(), m = card([[-over, 0], [over, 0], [0, S]], tiled, pr, { back: 'mirror' }); m.rotation.x = -lean; m.position.z = over; o.add(m); o.rotation.y = i * Math.PI / 2; o.position.y = up + ph; body.add(o); }
      at(card([[-0.16, 0], [0.16, 0], [0.1, 0.3], [0.34, 0.55], [0, 0.95], [-0.34, 0.55], [-0.1, 0.3]], wood(shade(TILE, -0.45)), pr), 0, up + ph + rh - 0.1, 0);
      at(card([[-a - 2.1, 0], [-a - 1.2, 0], [-a + 0.9, up], [-a, up]], (P) => { P.fill(shade(C.wood, 0.2)); P.felt(0.6); for (let k = 0.2; k < up; k += 0.34) P.layer(rect(-a - 1.65 + k * 0.81, k, 1.0, 0.1), shade(C.wood, -0.25)); }, pr, { back: 'mirror' }), 0, 0, a + 0.15);
      at(card([[-a - 2.15, 0.7], [-a - 2.0, 0.7], [-a + 0.05, up + 0.75], [-a - 0.1, up + 0.75]], wood(C.wood), pr, { back: 'mirror' }), 0, 0, a + 0.2);
      g.add(body); g.userData.follow = (p) => { body.scale.y = Math.max(0.02, ss(0.05, 0.75, p)); }; g.userData.follow(1);
      K.claimArea(x, z, 2 * a + 0.5, 2 * a + 0.5); H.popup(null, null, { node: g, x, z, yaw: -0.3, height: up + ph + rh + 1, self: true, level: true }); }
    yield;
    yield* winehouse(K, TILE); yield;
    // the open eatery: a tiled lean-to on six posts, rows of tables under and before it, a walker with a stick beyond
    { const [x, z] = full(18455, 270), pr = H.cardOpts(x, z), W = 8.6, e = 2.9, g = B.eatery(pr, { w: W, d: 2.6, h: e, rh: 0.8, lip: 0.6, c: TILE });
      g.remove(g.children[0]);
      for (const [u, v, h] of [[0, 0.1, e], [-W / 2 + 0.3, -1.3, e + 0.8], [0, -1.3, e + 0.8], [W / 2 - 0.3, -1.3, e + 0.8]]) { const m = card(rect(0, 0, 0.22, h), (P) => P.fill(C.wood), pr); m.position.set(u, 0, v); g.add(m); }
      K.claimArea(x, z, W + 0.4, 2.6); H.popup(null, null, { node: g, x, z, yaw: -0.1, height: 4.5, self: true, level: true });
      for (const [u, v] of [[-2.6, -0.3], [0.9, -0.5], [3.2, -0.2], [-1.0, 1.7], [2.4, 1.8]]) seat(x + u, z + v + u * 0.1, 0, 0.72, -0.1);
      for (const [X, Y, pose, f] of [[18372, 318, 'sit', false], [18575, 262, 'fold', true]]) { const [px, pz] = full(X, Y); folk(pose, { x: px, z: pz, scale: 0.85 }, { hat: 'cloth', top: 'c', flip: f }); }
      const [wx, wz] = full(18665, 285);
      folk('walk', { x: wx, z: wz, scale: 0.9 }, { hat: 'straw', top: 'c', flip: true });
      const stick = card([[-0.05, 0], [0.05, 0], [0.55, 1.9], [0.45, 1.9]], (P) => P.fill(shade(C.wood, -0.2)), pr, { contact: null });
      H.popup(null, null, { node: new THREE.Group().add(stick), x: wx - 0.95, z: wz + 0.05, height: 2 }); yield; }
    // the big cart by the stalls: heaped load, one great wheel to the fore, two mules drawing it to the left
    { const [x, z] = full(18955, 185), pr = H.cardOpts(x, z), g = new THREE.Group();
      const put = (m, px, py, pz) => { m.position.set(px, py, pz); g.add(m); return m; };
      put(card([[-2.1, 1.7], [2.2, 1.7], [2.5, 2.2], [1.9, 3.1], [0.9, 3.65], [-0.2, 3.35], [-1.3, 2.8], [-2.2, 2.2]], (P) => { P.fill(mix(C.straw, C.ochre, 0.4)); P.felt(0.8);
        P.layer([[-1.1, 2.6], [-0.1, 3.2], [0.9, 3.45], [1.7, 2.9], [0.4, 2.3]], mix(C.cream, C.straw, 0.5));
        P.draw((k) => { k.fillStyle = shade(C.wood, -0.15); for (let i = 0; i < 60; i++) k.fillRect(-0.9 + P.r() * 2.4, 2.4 + P.r() * 0.9, 0.08, 0.08); }); }, pr), 0, 0, -0.1);
      put(card([[-4.6, 1.3], [-2.2, 1.45], [2.6, 1.45], [3.6, 1.7], [3.6, 1.95], [2.6, 2.1], [2.2, 2.3], [-2.2, 2.3], [-2.2, 1.7], [-4.6, 1.52]], (P) => { P.fill(C.wood); P.felt(0.5); for (let u = -2; u < 2.3; u += 0.42) P.layer(rect(u, 1.55, 0.1, 0.65), shade(C.wood, -0.3)); }, pr), 0, 0, 0.05);
      put(card(oval(0.2, 1.4, 1.4, 1.4, 28), (P) => { P.fill(shade(C.wood, -0.1)); P.felt(0.5); P.layer(oval(0.2, 1.4, 1.12, 1.12, 28), mix(C.plaster, C.ochre, 0.45));
        P.draw((k) => { k.strokeStyle = shade(C.wood, -0.1); k.lineWidth = 0.13; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 8; k.beginPath(); k.moveTo(0.2 - Math.cos(a) * 1.15, 1.4 - Math.sin(a) * 1.15); k.lineTo(0.2 + Math.cos(a) * 1.15, 1.4 + Math.sin(a) * 1.15); k.stroke(); } });
        P.layer(oval(0.2, 1.4, 0.3, 0.3), C.wood); }, pr), 0, 0, 0.25);
      H.popup(null, null, { node: g, x, z, yaw: -0.06, height: 4 });
      folk('fold', { x: x - 1.7, z: z - 0.8, scale: 1 }, { hat: 'cloth', top: 'c', long: true, flip: false }); }
    K.card(18850, 210, donkey({ c: '#57473c', sack: false, flip: true }), { scale: 1.15 });
    K.card(18815, 190, donkey({ c: '#6e5c4e', sack: false, flip: true }), { scale: 1.1 });
    // the laden horse behind, the men round it
    K.card(19125, 95, donkey({ c: '#5b4a3f', sack: false, flip: true }), { scale: 1.1 });
    for (const [X, Y, f] of [[19055, 100, false], [19095, 75, true]]) { const [x, z] = full(X, Y); folk('fold', { x, z, scale: 0.85 }, { hat: 'cloth', top: f ? 't' : 'o', flip: f }); }
    yield;
    // the striped cloth hung out to air from a level pole
    { const [x, z] = full(19300, 225), pr = H.cardOpts(x, z), g = new THREE.Group();
      // the pole comes out of the 彩楼 to its right (winehouse(): traced vertex = painted X, Y at ground depth 268)
      const [fx, fz] = full(19440, 268), fh = 3.82 + 0.87 * (fz - z);   g.add(B.rope(pr, [2.2, 3.82, 0], [fx - x, fh, fz - z], 0));   // level on screen (41° down): the pole runs on into the scaffold
      g.add(card(rect(0.15, 3.75, 4.3, 0.14), (P) => P.fill(shade(C.wood, -0.15)), pr, { contact: null }));
      const cloth = card(rect(-0.85, 1.55, 1.9, 2.25), (P) => { P.fill(mix(C.cream, C.ochre, 0.35)); P.felt(0.7); for (const u of [-1.55, -0.95, -0.35]) P.layer(rect(u, 1.55, 0.28, 2.25), shade(C.tile, -0.2)); }, pr, { contact: null, back: 'mirror' }); cloth.position.z = 0.08; g.add(cloth);
      H.popup(null, null, { node: g, x, z, height: 4.5 }); yield; }
    K.stall(18700, 60, { w: 4.4, yaw: 0.1 }); yield;
    for (const [X, Y] of [[21790, 285], [21895, 270]]) { seat(...full(X, Y), 0, 0.8); yield; }
    // the street: shoulder-pole man, and a man at his barrel steamer
    K.person('shoulder', (() => { const [x, z] = full(21600, 222); return { x, z, flip: true, scale: 0.95 }; })(), { hat: 'cloth', top: 'c' });
    { const [x, z] = full(21700, 196); folk('fold', { x, z, scale: 0.95 }, { hat: 'bun', top: 'c' });
      const [bx, bz] = full(21712, 222); K.claim(bx, bz);
      K.prop('steamer', () => {
        const sides = [0.34, 0.78, 1.22].flatMap((y) => [[0.66, y], [0.76, y + 0.04], [0.76, y + 0.4], [0.66, y + 0.44]]);
        const lid = Array.from({ length: 9 }, (_, i) => { const t = i * Math.PI / 8; return [0.76 * Math.cos(t), 1.66 + 0.3 * Math.sin(t)]; });
        return [[[-0.5, 0], [0.5, 0], [0.55, 0.34], ...sides, ...lid, ...sides.map(([u, v]) => [-u, v]).reverse(), [-0.55, 0.34]], (P) => { const cane = mix(C.straw, C.cream, 0.35);
          P.fill(cane); P.felt(0.6); P.draw((k) => { k.strokeStyle = shade(C.straw, -0.3); k.lineWidth = 0.035; for (let u = -0.66; u < 0.7; u += 0.12) { k.beginPath(); k.moveTo(u, 0.4); k.lineTo(u, 1.6); k.stroke(); } });
          for (const y of [0.34, 0.74, 1.18, 1.62]) P.layer(rect(0, y, 1.52, 0.1), shade(C.wood, -0.05));
          P.draw((k) => { k.strokeStyle = shade(C.wood, -0.15); k.lineWidth = 0.05; for (const r of [0.6, 0.34]) { k.beginPath(); k.ellipse(0, 1.72, r, r * 0.34, 0, 0, Math.PI); k.stroke(); } });
          P.layer(rect(0, 0, 1.2, 0.34), shade(C.wood, -0.25)); }]; }, { x: bx, z: bz }); }
    { const [x, z] = full(21240, 565), pr = H.cardOpts(x, z), g = new THREE.Group(), posts = new THREE.Group(), W = 7.6, e = 2.0;
      const matting = (P) => { const M = mix(C.straw, C.tile, 0.45); P.fill(M); P.felt(0.7); P.draw((k) => { k.lineWidth = 0.06; for (const [d, c] of [[1, shade(M, 0.16)], [-1, shade(M, -0.26)]]) { k.strokeStyle = c; for (let u = -W; u < W; u += 0.34) { k.beginPath(); k.moveTo(u, 0); k.lineTo(u + d * 2.4, 2.4); k.stroke(); } } });
        for (const u of [-W / 2 + 0.1, 0, W / 2 - 0.1]) P.layer(rect(u, 0, 0.14, 2.4), C.wood); P.layer(rect(0, 0, W, 0.14), C.wood); };
      for (const u of [-W / 2 + 0.2, -W / 6, W / 6, W / 2 - 0.2]) { const m = card(rect(0, 0, 0.18, e), (P) => P.fill(C.wood), pr); m.position.set(u, 0, 0.9); posts.add(m); }
      const roof = card(rect(0, 0, W, 2.4), matting, pr, { back: 'mirror' }); roof.position.set(0, e, 1.05); roof.rotation.x = -1.22; g.add(posts, roof);
      g.userData.follow = (p) => { const k = ss(0.05, 0.75, p); posts.scale.y = Math.max(0.02, k); roof.position.y = 0.05 + (e - 0.05) * k; };
      g.userData.follow(1); H.popup(null, null, { node: g, x, z, yaw: -0.27, height: 3.5, self: true, level: true }); }
    for (const [X, Y, r] of [[21420, 560, 2.6], [20620, 90, 2.2]]) { K.umbrella(X, Y, { r }); yield; }
    for (const [X, Y] of [[21800, 615]]) { const [x, z] = full(X, Y), pr = H.cardOpts(x, z), g = new THREE.Group(), m = card(rect(0, 0, 0.2, 8.6), (P) => P.fill(C.wood), pr); g.add(m);
      for (const e of [-1, 1]) { g.add(B.rope(pr, [0, 8.5, 0], [e * 4, 2.6, 0.2], 0.3)); for (let i = 1; i < 7; i++) { const f = card([[-0.22, 0], [0.22, 0], [0, -0.7]], (P) => P.fill([shade(C.cream, -0.1), mix(C.cream, C.ochre, 0.4), mix(C.cream, C.blue, 0.2)][i % 3]), pr, { contact: null }); f.position.set(e * 4 * i / 7, 8.5 - 5.9 * i / 7 - 1.2 * (i / 7) * (1 - i / 7), 0.25); g.add(f); } }
      H.popup(null, null, { node: g, x, z, height: 8 }); yield; }
    // 王家紙馬: the name board on its post, the shop's folding display boards; the steamer stall; the rail along the willow bank
    { const [x, z] = full(20975, 160);
      K.prop('wangjia', () => [[[-0.6, 0], [-0.3, 0], [-0.3, 0.9], [0.3, 0.9], [0.3, 0], [0.6, 0], [0.6, 5.9], [0, 6.3], [-0.6, 5.9]], (P) => { P.fill(shade(C.wood, -0.45)); P.layer(rect(0, 1.2, 0.94, 4.4), C.cream);
        P.draw((k) => { k.fillStyle = C.ink; k.font = 'bold 100px "QM Kai"'; k.textAlign = 'center'; k.textBaseline = 'middle';
          [...'王家紙馬'].forEach((ch, i) => { k.save(); k.translate(0, 5 - i * 1.05); k.scale(0.0082, -0.0082); k.fillText(ch, 0, 0); k.restore(); }); }); }], { x, z, yaw: 0.15 }); yield; }
    { const [x, z] = full(21480, 222), pr = H.cardOpts(x, z), g = new THREE.Group(), wood = shade(C.wood, -0.1);   // the scaffold gate (彩楼): thin lashed poles, plain cloths
      for (const [u, h] of [[-1.9, 6.6], [-0.65, 7.6], [0.65, 7.2], [1.9, 6.4]]) { const m = card(rect(0, 0, 0.15, h), (P) => P.fill(wood), pr); m.position.x = u; g.add(m); }
      for (const y of [3.4, 4.6, 5.7]) g.add(B.rope(pr, [-2.3, y, 0.08], [2.3, y, 0.08], 0));
      for (const [a, b] of [[-1.9, -0.65], [-0.65, 0.65], [0.65, 1.9]]) { g.add(B.rope(pr, [a, 4.6, 0.1], [b, 6.6, 0.1], 0)); g.add(B.rope(pr, [a, 6.6, 0.1], [b, 4.6, 0.1], 0)); }
      for (const [u, v, w, h, c] of [[-1.25, 1.8, 0.75, 1.6, shade(C.cream, -0.12)], [0.05, 2.1, 0.7, 1.3, mix(C.cream, C.ochre, 0.45)], [1.3, 1.9, 0.6, 1.5, shade(C.cream, -0.2)]]) { const m = card(rect(u, v, w, h), (P) => { P.fill(c); P.felt(0.7); }, pr, { contact: null }); m.position.z = 0.12; g.add(m); }
      H.popup(null, null, { node: g, x, z, yaw: -0.15, height: 8 }); yield; }
    for (const [X, Y, i] of [[21330, 200, 0], [21385, 205, 1], [21435, 195, 2]]) { const [x, z] = full(X, Y);
      K.prop(`paperboard${i === 1 ? 1 : 0}`, () => [[[-0.8, 0], [-0.62, 0], [-0.5, 0.5], [0.5, 0.5], [0.62, 0], [0.8, 0], [0.55, 2.8], [-0.55, 2.8]], (P) => { P.fill(shade(C.wood, -0.15)); P.layer(rect(0, 0.75, 0.82, 1.8), C.cream);
        for (let k = 0; k < 4; k++) P.layer(rect(0, 0.95 + k * 0.4, 0.82, 0.08), C.wood); if (i === 1) P.layer(rect(0, 0.85, 0.36, 1.6), shade(C.ochre, -0.15)); }], { x, z, yaw: (i - 1) * 0.25 }); yield; }
    { const [x, z] = full(21712, 372);
      K.prop('steamer', () => [[[-0.9, 0], [-0.7, 0], [-0.6, 0.55], [0.6, 0.55], [0.7, 0], [0.9, 0], [0.82, 0.75], [0.8, 2.0], [0.45, 2.3], [-0.45, 2.3], [-0.8, 2.0], [-0.82, 0.75]], (P) => { P.fill(shade(C.straw, -0.1)); P.felt(0.6);
        for (let k = 0; k < 4; k++) P.layer(rect(0, 0.75 + k * 0.34, 1.62, 0.12), shade(C.wood, -0.05)); P.layer(rect(0, 0.5, 1.7, 0.22), C.wood); }], { x, z }); yield; }
    for (const [a, b] of [[[21170, 655], [21300, 700]], [[21310, 705], [21470, 770]], [[20975, 545], [21090, 535]]]) {
      const [x0, z0] = full(...a), [x1, z1] = full(...b), L = Math.hypot(x1 - x0, z1 - z0);
      H.popup([[-L / 2, 0], [-L / 2 + 0.2, 0], [-L / 2 + 0.2, 0.55], [-0.1, 0.55], [-0.1, 0], [0.1, 0], [0.1, 0.55], [L / 2 - 0.2, 0.55], [L / 2 - 0.2, 0], [L / 2, 0], [L / 2, 1.15], [-L / 2, 1.15]],
        (P) => { P.fill(shade(C.wood, 0.08)); P.felt(0.5); P.layer(rect(0, 0.8, L, 0.1), shade(C.wood, -0.25)); }, { x: (x0 + x1) / 2, z: (z0 + z1) / 2, yaw: Math.atan2(z0 - z1, x1 - x0), height: 1.2, level: true });
      yield; }
    // a dark donkey standing before the doorway, no one on it (the man and child in the doorway are village.json's)
    K.card(22632, 535, donkey({ c: '#4a423d', sack: false, flip: true }), { scale: 0.85 }); yield;

    // the two mooring posts: a short post in a fat coil of rope, a loose end curling right, a doubled rope lying down to the boat
    { const hemp = mix(C.straw, C.cream, 0.4), turns = [[0.5, 0.06], [0.58, 0.22], [0.55, 0.3], [0.52, 0.48], [0.55, 0.56], [0.46, 0.74], [0.49, 0.82], [0.36, 1.0], [0.16, 1.04], [0.14, 1.28]];
      const coil = () => [[[-0.4, 0], [0.4, 0], ...turns, ...turns.slice().reverse().map(([u, v]) => [-u, v])], (P) => {
        P.fill(hemp); P.felt(0.6); for (const [v, w] of [[0.26, 1.04], [0.52, 0.98], [0.78, 0.86]]) P.layer(oval(0, v, w / 2, 0.045), shade(C.wood, -0.15));
        P.layer(rect(0, 1.02, 0.24, 0.26), shade(C.wood, -0.3)); }];
      // a flat card on the ground along painted points
      const rope = (line, wide) => {
        const [x0, z0] = full(...line[0]), pts = line.map((q) => { const [x, z] = full(...q); return [x - x0, z0 - z]; });
        const side = (e, w) => pts.map(([u, v], i) => { const [au, av] = pts[Math.max(0, i - 1)], [bu, bv] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(bu - au, bv - av); return [u - e * w / 2 * (bv - av) / l, v + e * w / 2 * (bu - au) / l]; });
        const g = new THREE.Group(), pr = H.cardOpts(x0, z0);
        // a dark card under the pale one: hemp alone vanishes on the sand
        for (const [w, c, y] of [[wide * 2, shade(C.wood, -0.1), 0.04], [wide, hemp, 0.07]]) { const m = card([...side(1, w), ...side(-1, w).reverse()], (P) => { P.fill(c); P.felt(0.5); }, pr, { contact: null }); m.rotation.x = -Math.PI / 2; m.position.y = y; g.add(m); }
        g.userData.follow = (p) => { g.visible = p > 0.3; }; g.userData.follow(1);
        H.popup(null, null, { node: g, x: x0, z: z0, height: 0.2, self: true, level: true });
      };
      for (const { at, loose, down } of [
        { at: [21765, 773], loose: [[21778, 770], [21795, 771], [21806, 778], [21815, 782]], down: [[[21764, 774], [21760, 800], [21752, 830], [21738, 855], [21715, 872]], [[21774, 774], [21773, 805], [21764, 840], [21752, 862], [21730, 882]]] },
        { at: [19617, 420], loose: [[19630, 418], [19652, 414], [19668, 420], [19674, 432]], down: [[[19609, 420], [19620, 452], [19648, 482], [19668, 510], [19712, 528]], [[19620, 420], [19634, 450], [19664, 476], [19690, 508], [19722, 524]]] },
      ]) {
        const [x, z] = full(...at); K.claim(x, z); K.prop('ropepost', coil, { x, z, yaw: 0, scale: 1.25 });
        for (const d of down) rope(d, 0.14); rope(loose, 0.11); yield; } }

    // tables in the open, goods stacked on the quay
    for (const [X, Y] of [[20350, 370], [21230, 330], [21410, 600], [21600, 600], [21190, 605], [21310, 635], [21677, 552], [21798, 600], [21828, 552], [21915, 352]]) { seat(...full(X, Y), 0, 0.8); yield; }
    for (const [X, Y, kind, s] of [[21990, 720, 'sacks', 1.3], [22090, 735, 'sacks', 1.1], [21880, 745, 'sacks', 1], [22180, 700, 'sacks', 0.9], [18760, 400, 'sacks', 1], [19120, 380, 'basket', 1.1], [17700, 330, 'barrel', 1], [18330, 410, 'mats', 1], [20760, 430, 'barrel', 1], [20860, 450, 'basket', 1], [21500, 700, 'coil', 1.1], [16560, 120, 'sacks', 1], [16700, 1210, 'coil', 1.2], [16200, 1180, 'sacks', 1.2]]) {
      const [x, z] = full(X, Y); K.claim(x, z); gear(kind, { x, z, scale: s }); yield; }

    // two painted sitters no stock pose matches: canvas units, feet at y = 0
    const cut = (g, ink) => (c, pts) => { g.fillStyle = ink(c); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
    // seen from behind, soft dark hat with its cloth down the neck, white shirt, sitting on the ground, legs to the right
    { const [x, z] = full(17095, 1400); K.claim(x, z);
      K.prop('backMan', () => P2.drawnPiece((g, ink) => { const f = cut(g, ink), white = mix(C.cream, C.plaster, 0.5);
        f(shade(C.blue, -0.25), [[0.4, 0.05], [2.3, 0.1], [2.5, 0.55], [1.9, 0.95], [0.5, 1.1]]);        // legs out to the right
        f(C.ink, [[2.1, 0.0], [2.75, 0.15], [2.6, 0.6], [2.2, 0.55]]);
        f(white, [[-1.25, 0.15], [1.05, 0.1], [1.35, 1.0], [1.2, 2.45], [0.55, 3.05], [-0.55, 3.05], [-1.2, 2.5], [-1.4, 1.1]]);
        f(shade(white, -0.14), [[0.55, 2.7], [1.2, 2.3], [1.65, 1.35], [2.1, 1.05], [1.85, 0.7], [1.15, 1.05], [0.85, 1.7]]);   // right arm down to the knee
        for (const [a, b] of [[-0.75, -0.5], [0.1, 0.25], [0.6, 0.85]]) f(shade(white, -0.2), [[a, 1.0], [a + 0.09, 1.0], [b + 0.05, 2.1], [b, 2.1]]);
        ink.part('head', 0, 2.95, { deg: 4, hz: 0.18, kind: 'now' }, () => {
          f(mix(C.wood, C.ochre, 0.5), [[-0.65, 3.0], [-0.55, 3.65], [0.6, 3.65], [0.75, 2.95], [0.2, 2.7], [-0.35, 2.75]]);   // the cloth on the neck
          f(mix(C.ink, C.wood, 0.3), [[-1.0, 3.55], [-0.6, 3.85], [-0.45, 4.35], [0.1, 4.55], [0.6, 4.3], [0.7, 3.85], [1.05, 3.5], [0, 3.4]]);
          f(C.ink, [[0.26, 2.55], [0.42, 2.55], [0.34, 3.45], [0.2, 3.45]]);                                 // hat tie
        });
      }, { w: 6, h: 4.8, res: 64, name: 'man from behind', rock: { deg: 0.5, hz: 0.18 } }), { x, z, yaw: 0.05 }); }
    // on the sacks, turned to the right, the near arm stretched out pointing
    { const [x, z] = full(21905, 738); K.claim(x, z);
      K.prop('pointer', () => P2.drawnPiece((g, ink) => { const f = cut(g, ink), robe = mix(C.ochre, C.wood, 0.45);
        f(mix(C.cream, C.straw, 0.45), [[-1.3, 0], [0.55, 0], [0.75, 0.5], [0.4, 1.05], [-0.9, 1.15], [-1.4, 0.55]]);   // the sack he sits on
        f(shade(robe, -0.15), [[-0.5, 1.1], [0.5, 1.6], [1.15, 1.35], [1.05, 0.15], [0.6, 0.15], [0.55, 0.95], [-0.3, 0.85]]);
        f(C.ink, [[0.55, 0], [1.3, 0], [1.25, 0.25], [0.6, 0.3]]);
        f(robe, [[-0.65, 1.0], [0.45, 1.15], [0.55, 2.2], [0.3, 2.85], [-0.35, 2.85], [-0.8, 2.15]]);
        f(shade(robe, -0.28), [[-0.62, 1.35], [0.47, 1.45], [0.47, 1.62], [-0.64, 1.52]]);
        ink.part('head', 0.3, 2.85, { deg: 4, hz: 0.22, kind: 'now' }, () => {
          f(mix(C.skin, C.ochre, 0.2), [[0.0, 2.85], [0.05, 3.45], [0.45, 3.65], [0.85, 3.4], [0.82, 2.95], [0.45, 2.75]]);
          f(C.ink, [[-0.12, 3.05], [-0.1, 3.55], [0.35, 3.85], [0.82, 3.55], [0.5, 3.45], [0.2, 3.35], [0.15, 3.0]]);     // hair and bun
          f(C.ink, [[0.0, 3.7], [0.05, 4.02], [0.36, 4.02], [0.4, 3.8]]);
          f(mix(C.ink, C.wood, 0.4), [[0.45, 2.95], [0.85, 2.98], [0.7, 2.5], [0.5, 2.7]]);                  // beard
        });
        ink.part('arm', 0.05, 2.45, { deg: 5, hz: 0.3, kind: 'now' }, () => {
          f(shade(robe, 0.1), [[-0.1, 2.75], [0.35, 2.75], [1.75, 2.55], [1.78, 2.15], [0.25, 2.05]]);       // the arm
          f(C.skin, [[1.75, 2.48], [2.3, 2.62], [2.34, 2.5], [2.02, 2.36], [1.98, 2.18], [1.76, 2.2]]);
        });
      }, { w: 5, h: 4.4, res: 64, name: 'man pointing', rock: { deg: 0.5, hz: 0.2 } }), { x, z, yaw: 0 }); }
    yield;

    // ---- everyone on the bank -------------------------------------------------------------------------------------------
    // (the four in the eating house over the water stand on its floor, above)
    const ashore = K.data.people.filter((p) => !p.boat && p.track === undefined && !['oxcart', 'horse'].includes(p.act) && !['18645,200', '18360,240', '18580,160', '21600,265', '21680,250', '22480,450', '22550,430', '22240,450', '17040,1270', '21920,635'].includes(`${p.u},${p.v}`) && !(p.u > 17900 && p.u < 18200 && p.v > 225 && p.v < 300));
    // the one by the matting is painted stooped over a pole in a pale coat and dark cap, not walking in red
    for (const [i, p] of ashore.entries()) if (p.u === 16930 && p.v === 1265) ashore[i] = { ...p, act: 'bend', flip: false, look: { hat: 'cap', top: 'c' } };
    for (let i = 0; i < ashore.length; i += 6) { for (const h of K.people(ashore.slice(i, i + 6), { space: 0.9 }).handles) face(h); yield; }

    // ---- trees -----------------------------------------------------------------------------------------------------------
    // the great old willow by the lower roofs; its crown hides the bow of the boat at the sweep
    yield* willow(K, 16470, 1150, { seed: 617, height: 930, top: 230, ratio: 1.3, gap: 0.8, trunk: [[16470,1150,58],[16500,1055,46],[16545,960,42],[16565,885,42],[16560,810,34]], burls: [[-1, 1070, 30, 36], [1, 950, 40, 46], [-1, 890, 26, 32]] });
    // the two rugged old trunks over the hauliers on the far bank, under one wide crown
    yield* willow(K, 17325, 228, { seed: 641, height: 300, top: -70, ratio: 2.1, trunk: [[17325,228,24],[17305,190,19],[17280,150,17],[17245,100,15],[17240,55,13]], second: [[17205,190,16],[17188,145,13],[17180,90,11]] });
    // the willow leaning out over the river from the bank by the house
    yield* willow(K, 21125, 668, { seed: 631, height: 660, top: 60, ratio: 1.8, gap: 0.9, trunk: [[21125,668,44],[21100,610,34],[21050,510,30],[21015,420,28],[20960,340,26]], burls: [[1, 660, 20, 26], [-1, 500, 18, 22]] });
    for (const [X, Y, s, k] of [[16640, 40, 0.75, 1], [20720, 130, 0.6, 1], [21130, 330, 0.55, 1]]) { face(K.pollard(X, Y, s, k), turned()); yield; }
    for (const [X, Y, s] of [[16180, 1500, 0.8]]) { face(K.willow(X, Y, s), turned()); yield; }
    for (const [X, Y, s] of [[21950, -90, 0.8], [22440, 30, 0.9], [21760, -110, 0.7]]) { face(K.bareTree(X, Y, s), turned()); yield; }


    // ---- the trackers and their line ------------------------------------------------------------------------------------
    const HAUL = V(full(18890, 900)[0] - full(18620, 900)[0], 0, full(18890, 900)[1] - full(18620, 900)[1]);
    const trackers = [];
    // five in single file, painted feet right to left (the rightmost nearest the mast): bent forward to the left, the line over
    // the shoulder, pale undyed short clothes, bare legs. [X, Y, straw hat / cape]
    const haulArt = (vr) => () => P2.drawnPiece((g, ink) => {
      const poly = (c, pts) => { g.fillStyle = ink(c); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
      const limb = (c, ...a) => { g.fillStyle = ink(c); g.beginPath(); P2.fillLimb(g, ...a); g.fill(); };
      const pale = [mix(C.cream, C.straw, 0.25), C.cream, mix(C.cream, C.ochre, 0.3)][vr % 3], skin = mix(C.skin, C.ochre, 0.25);
      limb(shade(skin, -0.12), 0.45, 1.4, 0.75, 0.85, 1.05, 0.08, 0.36, 0.22);                  // the pushing leg
      limb(skin, 0.2, 1.4, -0.5, 1.0, -0.35, 0.08, 0.38, 0.22);
      for (const u of [1.05, -0.45]) poly(mix(C.wood, C.ink, 0.4), [[u - 0.22, 0], [u + 0.2, 0], [u + 0.2, 0.18], [u - 0.22, 0.14]]);
      poly(pale, [[-1.0, 2.25], [-0.75, 2.75], [-0.1, 2.65], [0.55, 1.95], [0.75, 1.3], [0.05, 1.05], [-0.35, 1.65], [-0.8, 1.85]]);
      poly(shade(pale, -0.3), [[-0.1, 1.55], [0.62, 1.68], [0.66, 1.52], [-0.05, 1.38]]);
      if (vr === 2) poly(mix(C.wood, C.straw, 0.35), [[-0.9, 2.75], [-0.05, 2.85], [0.65, 1.9], [0.45, 1.65], [0.15, 1.95], [-0.15, 1.7], [-0.45, 2.1], [-0.75, 2.0]]);   // straw cape
      ink.part('head', -0.9, 2.4, { deg: 4, hz: 0.45 }, () => {
        poly(skin, [[-1.45, 2.3], [-1.4, 2.75], [-1.05, 2.95], [-0.75, 2.7], [-0.85, 2.25], [-1.15, 2.1]]);
        if (vr % 2 === 0) poly(mix(C.straw, C.cream, 0.2), [[-1.85, 2.7], [-0.45, 3.0], [-0.55, 3.15], [-0.95, 3.35], [-1.35, 3.2]]);
        else poly(C.ink, [[-1.4, 2.7], [-1.2, 3.05], [-0.85, 3.05], [-0.72, 2.7], [-1.05, 2.82]]);
      });
      ink.part('arms', 0, 0, { deg: 0 }, () => {
        limb(shade(pale, -0.12), -0.6, 2.35, -0.35, 1.7, -1.0, 1.6, 0.42, 0.24);                   // hands on the line at the chest
        poly(skin, [[-1.18, 1.5], [-0.95, 1.46], [-0.92, 1.72], [-1.14, 1.74]]);
      });
    }, { w: 4.4, h: 3.8, res: 64, name: 'haulier', rock: { deg: 0.8, hz: 0.45 } });
    for (const [i, [X, Y]] of [[17176, 284], [17081, 222], [17029, 189], [16982, 184], [16927, 156]].entries()) {
      const [x, z] = full(X, Y), vr = [1, 0, 2, 0, 4][i];
      trackers.push({ h: K.prop(`haulier${vr}`, haulArt(vr), { x, z, yaw: (rnd() - 0.5) * 0.15, scale: 0.7, sway: 0.1 }), x, z }); K.claim(x, z); yield;
    }
    const lines = new THREE.Group(), lpr = H.cardOpts(great.x, great.z);
    const cords = Array.from({ length: trackers.length + 2 }, () => { const g = new THREE.Group(); g.add(B.rope(lpr, [0, 0, 0], [1, 0, 0], 0)); lines.add(g); return g; });
    H.popup(null, null, { node: lines, x: 0, z: 0, height: 1, self: true, level: true, order: great.h.order + 3 });
    const X_ = V(1, 0, 0), A = V(0, 0, 0), Bv = V(0, 0, 0), d = V(0, 0, 0);
    const stretch = (g, a, b, r = 1) => { g.visible = r > 0; if (!g.visible) return; g.position.copy(a); d.subVectors(b, a); const l = d.length(); g.quaternion.setFromUnitVectors(X_, d.divideScalar(l)); g.scale.set(l * r, 0.8, 0.8); };
    let out = null;                                                        // when the line began to run out
    let haul = filming ? 0 : 1;                                             // 0: downstream of her berth, 1: in it
    K.onStep((t) => {
      const k = 1 - haul;
      great.h.group.position.x = great.x + HAUL.x * k; great.h.group.position.z = great.z + HAUL.z * k;
      for (const [i, q] of trackers.entries()) {
        q.h.group.position.x = q.x + HAUL.x * k; q.h.group.position.z = q.z + HAUL.z * k;
        q.h.group.position.y = 0.02 + (haul > 0 && haul < 1 ? 0.16 * Math.abs(Math.sin(t * 4 + i)) : 0);
      }
      lines.visible = great.deck.position.y > great.height * 0.9 && trackers.every((q) => q.h.p > 0.6);
      if (!lines.visible) { out = null; return; }
      out ??= t;
      const run = filming ? (t - out) / 1.1 * (cords.length - 1) : 1e9, part = (i) => Math.min(1, Math.max(0, run - i));
      lines.updateWorldMatrix(true, false); mast.updateWorldMatrix(true, true);
      const a = 1.48 * Math.min(1, mastH.p);
      mast.localToWorld(A.set(Math.cos(a) * 15, 2.4 + Math.sin(a) * 15, 0)); lines.worldToLocal(A);
      const sh = (q, out) => lines.worldToLocal(out.copy(q.h.group.position).add(V(0.1, 1.25, 0.12)));
      const mid = A.clone().lerp(sh(trackers[0], Bv), 0.5); mid.y -= 0.8;     // the long reach sags
      stretch(cords[0], A, mid, part(0)); stretch(cords[1], mid, Bv, part(1));
      for (let i = 0; i + 1 < trackers.length; i++) stretch(cords[i + 2], sh(trackers[i], A), sh(trackers[i + 1], Bv), part(i + 2));
      cords[cords.length - 1].visible = false;
    });
    yield;

    // ---- calm life: the boats ride the river -----------------------------------------------------------------------------
    const riding = Object.values(boats);
    K.onStep((t) => { riding.forEach((b, i) => { b.node.rotation.z = Math.sin(t * 0.9 + i * 1.7) * 0.006; b.node.position.y = 0.05 * Math.sin(t * 1.3 + i); }); });
    Object.assign(K.ref, { boats, great, mast, mastH, trackers, porters, lines, setHaul: (v) => { haul = v; } });
  },

  film(H, K) {
    const { view } = H, { full } = K, { setHaul } = K.ref;
    const at = (X, Y) => { const [x, z] = full(X, Y); return new H.THREE.Vector3(x, 1.5, z); };
    const from = at(17850, 620), to = at(19330, 590), c0 = new H.THREE.Vector3(), lit = new H.THREE.Vector3(1e9, 0, 0);
    H.setCameraController((t, dt, c) => {
      const p = view.pitch * Math.PI / 180, k = ss(4.8, 9.6, t), d = 114 - 4 * ss(0, 4.8, t) - 47 * k;
      c.target.lerpVectors(from, to, k);
      c.camera.position.set(c.target.x, c.target.y + Math.sin(p) * d, c.target.z + Math.cos(p) * d); c.camera.lookAt(c.target); c.setFocus(c.target.x, c.target.y, c.target.z);
      if (lit.distanceTo(c.target) > 3) fitShadow(c.lights, lit.copy(c.target));
    });
    H.onStep((t) => setHaul(ss(4.6, 9.2, t)));
    H.onRestart(() => lit.set(1e9, 0, 0));
    // stages: the bank right to left, then the moored boats, then the great boat with the trackers' line
    H.cue(0.4, () => {
      const great = K.ref.great, aboard = (h, g) => { for (let o = h.group; o; o = o.parent) if (o === g) return true; return false; };
      const moored = Object.values(K.ref.boats).filter((b) => b !== great);
      const xs = H.hinges.map((h) => h.x), lo = from.x - 60, hi = from.x + 72;
      for (const h of H.hinges) {
        const boat = moored.find((b) => aboard(h, b.h.group));
        const k = Math.min(1, Math.max(0, (hi - (boat ? boat.x : h.group.position.x)) / (hi - lo)));
        if (aboard(h, great.h.group) || h === K.ref.porters[0].load) H.fold(h, true, 2.5 + (h === great.h ? 0 : 0.5 + rnd01(h) * 0.5));
        else H.fold(h, true, (boat ? 1.0 : 0) + k * 1.6 + h.jit * 4 + (boat && h !== boat.h ? 0.45 : 0));
      }
    });
  },
};

const rnd01 = (h) => ((h.id * 0.618) % 1);
const wavePrint = (P2, C, k) => {
  const pts = [[-2.1, 0], [2.1, 0], [1.9, 0.35], [1.3, 0.75], [0.8, 0.35], [0.1, 0.85], [-0.5, 0.35], [-1.2, 0.7], [-1.9, 0.3]];
  return [pts, (P) => { P.fill('#7f9da2'); P.felt(0.5); P.layer(pts.map(([x, y]) => [x * 0.86 + (k ? 0.2 : -0.2), y * 0.7]), '#a9bfbd'); P.layer(pts.map(([x, y]) => [x * 0.66, y * 0.4]), C.cream); }];
};
