/* 清明上河图 · 画卷立起来: step 2, the whole 虹桥 (still)
BRIEF    Northern Song Bianliang, Qingming (early spring), late morning; the painting's own silk page folds up into paper.
         References: source/bridge.jpg (Palace Museum scan: silhouettes, poses, costume, bridge, boat); data/people.json
         (241 figures read off the painting: where each head is, what he does).
SUBJECT  every piece stands on the spot where it is painted. First look: the packed bridge, then the boat with its mast half down.
STOCK    cream cotton cardstock, quiet fibre; the page is the painting on pale silk, kept visible.
PALETTE  page #dbc9a8 silk; 赭石 #b0795a (lead), beams #a9583a, wood #855e48; 石青 #7496a3; 花绿 #8fa693; 朱 #b8442c (accent only);
         tile #7c8482, plaster #e8dabb, straw #cfa866, ink #2e2a28; river 花青 #8fa9ab; shadow leak #7a5a42
LIGHT    key #fff1de from the left, ~52 deg off axis, ~50 deg up; fill ~0.27
LENS     fov 26, pitch 41, dist 65; sharp band across bridge and boat; near roofs blurred at the bottom edge
FORMAT   1920x1080 still; the film later 1920x1080, 30 fps, ~40 s
GROUND   the painting as a map, 33 px = 1 unit, turned 11.6 deg clockwise so the bridge axis lies 17 deg off across
LAYOUT   river from upper left to lower right (leading line), bridge over it, street and stalls lower left, far bank above
MOTION   base creases, nearest first; the deck rises as two chains of creased panels that close at the crown
LIFE     willow sway, boat rocking, the crowd and the wave crests shifting
TYPES    bridge: creased deck chains, railed die-cut sides, timber ribs; boat: folding sides, level deck; houses, cabins: box
         folds; stalls: platforms; umbrellas: creased discs; poles: slotted crosses; willows: printed cards (lib/willow.js); people, animals: cards
BANNED   figures cut out of the scan, brown mud, thin 工笔 lines, fan-palm willows, one standing arch card
QA       overview, midrise, key, two folding moments; 3x crops of faces, railing, boat */
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { C, donkey, sedan, vane, table, wave, oxcart, armUp, MAT } from '../pieces.js';
import { at, POSE, TURN } from '../kit.js';
import { paintedBoat, GEAR } from '../lib/boat-dress.js';
import { willow, sheetCanvas, cutout, inkStroke, parallelHinge, bezPts, catmull } from '../lib/willow.js';
import { film } from '../film.js';

const { shade, mix, rgba, draw2: D } = P2;
const LOW = new URLSearchParams(location.search).has('low');   // ?low: the lower view, where the timbers under the arch show
const BYAW = 17 * Math.PI / 180, HS = 15.4, BW = 9;
const FAR = [[-700, 92], [300, 86], [760, 82], [870, 88], [1100, 58], [1280, 38], [1372, 140], [1430, 172], [1700, 160], [2300, 160]];
const NEAR = [[2300, 500], [1700, 495], [1500, 488], [1350, 465], [1180, 430], [1040, 428], [985, 412], [945, 325], [865, 232], [765, 214], [640, 290], [560, 345], [450, 385], [350, 440], [200, 445], [0, 420], [-700, 420]];
const river = [...P2.pathLine(FAR.map((p) => at(...p)), { step: 1 }).pts, ...P2.pathLine(NEAR.map((p) => at(...p)), { step: 1 }).pts];
const wet = (x, z) => { let c = false; for (let i = 0, j = river.length - 1; i < river.length; j = i++) { const [xi, zi] = river[i], [xj, zj] = river[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };

// The painted bridge and boats, outlined on assets/ground.jpg (its own px). The film keeps them on the flat page: the
// still's river covers them.
const PAINTED = {
  bridge: [[[1670, 330], [1760, 200], [1920, 110], [2120, 125], [2220, 95], [2320, 125], [2500, 100], [2680, 160], [2800, 225], [2900, 285], [2890, 345], [2680, 340], [2680, 445], [2250, 445], [2190, 400], [2110, 470], [2040, 560], [1990, 660], [1950, 790], [1900, 855], [1870, 840], [1890, 720], [1830, 600], [1750, 520], [1680, 440]]],
  ship: [[[2425, 590], [2425, 530], [2460, 440], [2540, 365], [2640, 330], [2750, 325], [2900, 265], [3020, 125], [3070, 145], [3140, 195], [3225, 245], [3225, 345], [3160, 425], [3110, 500], [3000, 575], [2920, 595], [2800, 625], [2630, 645], [2460, 610]]],
  boats: [[[3150, 195], [3640, 225], [3640, 365], [3220, 350], [3150, 260]], [[2600, 860], [2950, 835], [3500, 870], [3500, 985], [2600, 935]], [[1945, 730], [2235, 730], [2235, 785], [1945, 785]]],
};
// ---- roofs and awnings traced on the painting ------------------------------------------------------------------------
// A vertex is [X, Y, h, y]: (X, Y) the painted scroll px, h the height it has there (the foot is found so the first view
// puts it back on (X, Y)); y overrides the height alone, for the foot of a wall under an eave.
const rectAt = (x, y, w, h) => P2.shape.rect(w, h).map(([a, b]) => [a + x, b + y]);
const stroke = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const COT = 1 / Math.tan(41 * Math.PI / 180);
const bars = (g, b, step, k, col, w) => { g.strokeStyle = col; g.lineWidth = w; for (let x = b.x0 - b.h; x < b.x1 + b.h; x += step) { g.beginPath(); g.moveTo(x, b.y0); g.lineTo(x + k * b.h, b.y1); g.stroke(); } };
/** the one grey-brown tile of the roofs, as the streets print it */
export const TILE_C = mix(C.tile, C.ochre, 0.36);
const INKWOOD = mix(C.ink, C.wood, 0.2);          // the dark ink-brown of the lashed poles
const PAINT = {
  tile: (P) => { const b = P.box; P.gradient(shade(TILE_C, -0.36), shade(TILE_C, -0.46), 0); P.felt(0.5);
    P.layer((g) => { for (let x = b.x0 + 0.25; x < b.x1; x += 0.56) for (let y = b.y0 + 0.2; y < b.y1; y += 0.62) { g.fillStyle = shade(TILE_C, -0.02 + 0.12 * (P.r() - 0.5)); g.beginPath(); g.roundRect(x - 0.17, y, 0.34, 0.56, 0.07); g.fill(); } }, TILE_C, { depth: 0.8 });
    P.layer(rectAt((b.x0 + b.x1) / 2, b.y0, b.w, 0.18), shade(C.wood, 0.1)); P.layer((g) => { for (let x = b.x0 + 0.25; x < b.x1; x += 0.56) D.ell(g, x, b.y0 + 0.24, 0.17, 0.17); }, mix(TILE_C, C.cream, 0.1), { depth: 0.7 }); },
  ridge: (P) => { P.fill(mix(TILE_C, C.cream, 0.16)); P.layer(rectAt((P.box.x0 + P.box.x1) / 2, P.box.y0 + P.box.h * 0.4, P.box.w, P.box.h * 0.22), shade(TILE_C, -0.25)); },
  mat: (P) => { const b = P.box; const m = MAT; P.gradient(shade(m, -0.08), shade(m, -0.22), 0.4); P.felt(0.6); P.draw((g) => { bars(g, b, 0.44, 1, shade(m, 0.14), 0.1); bars(g, b, 0.44, -1, shade(m, -0.4), 0.1); });
    for (const y of [b.y0, b.y1 - 0.18]) P.layer(rectAt((b.x0 + b.x1) / 2, y, b.w, 0.18), C.wood); P.layer(rectAt((b.x0 + b.x1) / 2, b.y0, 0.18, b.h), C.wood); },
  wall: (P) => { const b = P.box; P.gradient(shade(C.plaster, 0.02), shade(C.plaster, -0.14), 0.5); P.felt(); for (let x = b.x0 + 0.16; x < b.x1; x += Math.max(2, (b.w - 0.32) / Math.ceil((b.w - 0.32) / 3.4) - 0.001)) P.layer(rectAt(x, b.y0, 0.3, b.h), C.wood);
    P.layer(rectAt((b.x0 + b.x1) / 2, b.y0 + b.h * 0.56, b.w, 0.26), shade(C.wood, 0.1)); },
  log: (P) => { const b = P.box; P.fill('#5a4632'); P.felt(0.6); P.draw((g) => bars(g, b, 0.35, 0.3, '#3a2d20', 0.08)); P.layer(rectAt((b.x0 + b.x1) / 2, b.y1 - 0.3, b.w, 0.3), '#b79a72'); },
  valance: (P) => { const b = P.box, cx = (b.x0 + b.x1) / 2, m = mix(C.straw, C.tile, 0.55); P.gradient(shade(m, -0.06), shade(m, -0.22), 0.5); P.felt(0.6); P.draw((g) => bars(g, b, 0.3, 0, shade(m, -0.45), 0.09));
    P.layer(rectAt(cx, b.y1 - 0.45, b.w, 0.45), '#b4522a'); },
};
/** a lashed-pole face cut into square holes between thin bars */
const rails = (dk, cell = 0.62, bar = 0.055, cross = false) => { const [cw, ch] = [cell].flat().concat(cell); const f = (P) => { P.fill(shade(INKWOOD, (dk + 0.3) * 0.25)); P.felt(0.3); }; f.thin = true;
  // [foot a, foot b, top b, top a] of the face, cut into square holes between thin bars
  f.holes = ([a, b, c, d]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), M = Math.hypot(d[0] - a[0], d[1] - a[1]), nx = Math.max(1, Math.round(L / cw)), ny = Math.max(1, Math.round(M / ch)), es = bar / L, et = bar / M;
    const at2 = (s, t) => [0, 1].map((j) => (a[j] * (1 - s) + b[j] * s) * (1 - t) + (d[j] * (1 - s) + c[j] * s) * t);
    return Array.from({ length: nx * ny }, (_, n) => { const i = n % nx, j = Math.floor(n / nx), s0 = i / nx + es, s1 = (i + 1) / nx - es, t0 = j / ny + et, t1 = (j + 1) / ny - et; const q = [at2(s0, t0), at2(s1, t0), at2(s1, t1), at2(s0, t1)]; if (!cross) return [q];
      const m = at2((s0 + s1) / 2, (t0 + t1) / 2); return q.map((p, k) => { const t = [p, q[(k + 1) % 4], m], c = [0, 1].map((j) => (t[0][j] + t[1][j] + t[2][j]) / 3); return t.map((v) => v.map((x, j) => c[j] + (x - c[j]) * 0.74)); }); }).flat(); };
  return f; };
/** one spire of the 彩楼: doubled uprights, close uneven rungs, a few diagonal ties; solid where it gathers into its tip */
const ladder = (seed) => { const f = (P) => { P.fill(shade(INKWOOD, -0.02)); P.felt(0.3); }; f.thin = true;
  f.holes = ([a, b, c, d]) => { const r = P2.rng(seed), bar = 0.045, M = Math.hypot(d[0] - a[0], d[1] - a[1]), u = [0, 0.19, 0.52 + 0.1 * (r() - 0.5), 0.81, 1], out = [];
    const at2 = (k, side, t) => { const L = [0, 1].map((j) => a[j] + (d[j] - a[j]) * t), R = [0, 1].map((j) => b[j] + (c[j] - b[j]) * t), W = Math.hypot(R[0] - L[0], R[1] - L[1]), s = (u[k] * (W - bar) + side * bar) / W; return [0, 1].map((j) => L[j] + (R[j] - L[j]) * s); };
    for (let y = 0.1; y < M - 0.4;) {
      const y1 = Math.min(M - 0.15, y + 0.26 + r() * r() * 0.75), tilt = () => (r() - 0.5) * 0.1;
      const lo = tilt(), hi = tilt();
      // near the tip the doubled uprights run out, or the narrow top would print as one black point
      const l = at2(0, 0, y1 / M), rt = at2(4, 0, y1 / M), cells = Math.hypot(rt[0] - l[0], rt[1] - l[1]) > 0.55 ? [[0, 1], [1, 2], [2, 3], [3, 4]] : [[0, 4]];
      for (const [k, n] of cells) {
        const q = [at2(k, 1, (y + 0.035 + lo) / M), at2(n, 0, (y + 0.035 - lo) / M), at2(n, 0, (y1 - 0.035 - hi) / M), at2(k, 1, (y1 - 0.035 + hi) / M)];
        if (q[1][0] - q[0][0] < 0.05 || q[2][0] - q[3][0] < 0.05) continue;
        const tris = r() < 0.3 ? (r() < 0.5 ? [[0, 1, 3], [1, 2, 3]] : [[0, 1, 2], [0, 2, 3]]) : null;
        if (!tris) out.push(q); else for (const t of tris) { const v = t.map((i) => q[i]), m = [0, 1].map((j) => (v[0][j] + v[1][j] + v[2][j]) / 3); out.push(v.map((p) => p.map((x, j) => m[j] + (x - m[j]) * 0.8))); }
      }
      y = y1;
    }
    return out; };
  return f; };
/** a lashed pole, for traced(): from (X, Y) at height h to (X1, Y1) in painted px, rising as it goes up the page; w px thick */
export function stick(X, Y, h, X1, Y1, w = 4) {
  const pole = (P) => P.fill(INKWOOD); pole.thin = true;
  return [pole, [[X - w / 2, Y, h], [X + w / 2, Y, h], [X1 + w / 2, Y1, h + (Y - Y1) / 38], [X1 - w / 2, Y1, h + (Y - Y1) / 38]]];
}
/** one spire of a 彩楼, for traced(): foot centre (X, Y) at height h, tip at painted row `tip`, w px half-width at the foot.
 *  Returns two faces (the ladder of lashed poles and its thin tied tip); `seed` sets its rungs and ties */
export function lashedSpire([X, Y, tip, w], { h = 15, seed = 1 } = {}) {
  const top = h + (Y - tip) / 38;
  return [[ladder(seed), [[X - w, Y, h], [X + w, Y, h], [X + Math.max(7, w * 0.42), tip, top], [X - Math.max(7, w * 0.42), tip, top]]], stick(X, tip + 6, h + (Y - tip - 6) / 38, X + 2, tip - 22, 3)];
}
/** one construction of flat faces [kind, verts] (the first edge of a face is its foot); it lifts off the page as it unfolds */
export function traced(K, faces, { posts = [], height = 7 } = {}) {
  const { H, THREE } = K, V = THREE.Vector3;
  const all = faces.flatMap((f) => f[1]).concat(posts).map(([X, Y, h]) => { const [x, z] = K.full(X, Y); return [x, z + h * COT]; });
  const cx = all.reduce((a, p) => a + p[0], 0) / all.length, cz = all.reduce((a, p) => a + p[1], 0) / all.length;
  const to = ([X, Y, h, y]) => { const [x, z] = K.full(X, Y); return new V(x - cx, y ?? h, z + h * COT - cz); };
  const node = new THREE.Group(), pr = H.cardOpts(cx, cz), parts = [];
  const add = (pts, paint, pos, quat, flatQuat) => {
    let area = 0; pts.forEach(([x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; area += x * b - a * y; });
    const m = makeCard(area < 0 ? [...pts].reverse() : pts, { paint, paper: H.paper, ...(paint.thin ? { thickness: 0.03, edgeWidth: 0, edgeColor: INKWOOD } : { thickness: 0.08, edgeWidth: 0.06 }), pxPerUnit: pr.pxPerUnit, effects: pr.effects, back: 'mirror', folds: [], contact: null, holes: paint.holes?.(pts), seed: pr.seed + parts.length + 1 });
    node.add(m); parts.push({ m, pos, quat, flatQuat });
  };
  for (const [kind, verts] of faces) {
    const P = verts.map(to), n = new V();
    P.forEach((a, i) => { const b = P[(i + 1) % P.length]; n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y); });
    n.normalize(); if (n.y * 0.66 + n.z * 0.75 < 0) n.negate();
    const u = P[1].clone().sub(P[0]); u.addScaledVector(n, -u.dot(n)).normalize();
    let v = n.clone().cross(u); if (v.y < -0.01 || (Math.abs(v.y) <= 0.01 && v.z > 0)) { u.negate(); v = n.clone().cross(u); }
    const pts = P.map((p) => { const d = p.clone().sub(P[0]); return [d.dot(u), d.dot(v)]; });
    const mid = (Math.min(...pts.map((p) => p[0])) + Math.max(...pts.map((p) => p[0]))) / 2;
    const uh = new V(u.x, 0, u.z).normalize(), up = new V(0, 1, 0), q = (a, b, c) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, c));
    add(pts.map(([x, y]) => [x - mid, y]), typeof kind === 'function' ? kind : PAINT[kind], P[0].clone().addScaledVector(u, mid), q(u, v, n), q(uh, up.clone().cross(uh), up));
  }
  const still = new THREE.Quaternion(), flat = new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), -Math.PI / 2);
  for (const post of posts) { const p = to(post); add(rectAt(0, 0, 0.3, p.y), (P) => P.fill(C.wood), new V(p.x, 0, p.z), still, flat); }
  node.userData.follow = (p) => parts.forEach(({ m, pos, quat, flatQuat }, i) => {
    const t = Math.min(1, Math.max(0, p * 1.4 - 0.4 * i / parts.length)), e = t * t * (3 - 2 * t);
    m.position.set(pos.x, pos.y * e + (1 - e) * (0.03 + i * 0.006), pos.z); m.quaternion.slerpQuaternions(flatQuat, quat, e);
  });
  node.userData.follow(1);
  return H.popup(null, null, { node, x: cx, z: cz, yaw: 0, height, self: true, level: true });
}
export const down = ([X, Y, h]) => [X, Y, h, 0];
export const wallUnder = (a, b) => ['wall', [down(a), down(b), b, a]];
export const ridge = (a, b, t = 0.45) => ['ridge', [a, b, [b[0], b[1], b[2], b[2] + t], [a[0], a[1], a[2], a[2] + t]]];
/** a plain trestle table with a bench before and behind: the painted eating-house boards are bare */
export function desk(K, X, Y, yaw = 0, y = 0) {
  const { H, THREE } = K, [x, z] = K.full(X, Y), pr = H.cardOpts(x, z), node = new THREE.Group(), W = 2.3, T = 1.05;
  const card = (pts, c, o) => makeCard(pts, { paint: (P) => P.fill(c), paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: pr.pxPerUnit, effects: pr.effects, back: 'mirror', seed: pr.seed + (pr.n = (pr.n || 0) + 1), ...o });
  const legs = (w, h) => [[-w / 2, 0], [-w / 2 + 0.16, 0], [-w / 2 + 0.16, h - 0.2], [w / 2 - 0.16, h - 0.2], [w / 2 - 0.16, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];
  const set = (m, y, pz) => { m.position.set(0, y, pz); node.add(m); return m; };
  const flat = (d, y, pz, c) => { set(card(rectAt(0, -d / 2, W, d), c, { folds: [] }), y, pz).rotation.x = -Math.PI / 2; };
  for (const pz of [-0.4, 0.4]) set(card(legs(W - 0.2, T), C.wood), 0, pz);
  flat(1.0, T + 0.02, 0, mix(C.wood, C.straw, 0.55));
  for (const pz of [-1.05, 1.05]) { set(card(legs(W - 0.5, 0.55), shade(C.wood, -0.15)), 0, pz); flat(0.4, 0.57, pz, mix(C.wood, C.straw, 0.35)); }
  node.userData.follow = (p) => { node.scale.y = Math.max(0.001, p); node.visible = p > 0.002; };
  K.claim(x, z);
  return H.popup(null, null, { node, x, z, y, yaw, height: 1.3, self: true, level: true });
}
/**
 * A gnarled bare tree: brown-grey trunks with rugged bark and knot holes, crooked claw twigs; a paler card behind.
 * wood: lines of [x, y, width] in painted px from the foot (0, 0), y up. No twigs below `low`.
 */
export function gnarled(K, X, Y, wood, { seed = 1, knots = [], low = 0, twig = 1 } = {}) {
  const all = wood.flat(), pad = 85 * twig, box = [Math.min(...all.map((p) => p[0])) - pad, Math.max(...all.map((p) => p[0])) + pad, -10, Math.max(...all.map((p) => p[1])) + pad];
  const BARK = '#75604a', DARK = '#3a2d20', MID = '#54422f', PALE = '#9a8568';
  const print = (back) => cutout(K, sheetCanvas(box, Math.min(1.6, 1100 / (box[1] - box[0])), (g) => {
    const r = P2.rng(seed * 31 + (back ? 7 : 3)), R = (a) => (r() - 0.5) * a;
    const taper = (l, col) => { for (let i = 1; i < l.length; i++) { const w = (l[i - 1][2] + l[i][2]) / 2; inkStroke(g, [l[i - 1].slice(0, 2), l[i].slice(0, 2)], w, w, col); } };
    const clump = (x, y, a, L) => { for (let i = 0; i < 4; i++) { let px = x, py = y, b = a + (i / 3 - 0.5) * 2.1 + R(0.45); const l = L * (0.6 + r() * 0.6), p = [[px, py, 4.4]];
      for (let k = 1; k <= 3; k++) { b += R(1.1) + (1.57 - b) * 0.1; px += Math.cos(b) * l / 3; py += Math.sin(b) * l / 3; p.push([px, py, 4.4 - k * 0.6]);
        const c = b + (k % 2 ? 0.95 : -0.95) + R(0.4), q = l * (0.2 + r() * 0.2); taper([[px, py, 3], [px + Math.cos(c) * q, py + Math.sin(c) * q, 2.2]], back ? '#8d7c66' : DARK); }
      taper(p, back ? '#8d7c66' : DARK); } };
    if (back) { g.translate(14, 40); g.scale(0.9, 0.9); }
    const thick = [];
    wood.forEach((l, n) => {
      if (back && n < 2) return;
      if (back || l[0][2] < 14) taper(back ? l : catmull(l, 5), back ? '#8d7c66' : MID); else thick.push(catmull(l, 7));
      l.forEach(([x, y, w], i) => {
        if (!i || y < low) return;
        const [ax, ay] = l[i - 1], a = Math.atan2(y - ay, x - ax);
        if (i === l.length - 1) { clump(x, y, a, 62 * twig); clump(x, y, a + R(1.6), 40 * twig); }
        else if (w < 24) { clump(x, y, a + (i % 2 ? 1.2 : -1.2), (34 + r() * 20) * twig); if (r() < 0.5) clump((x + ax) / 2, (y + ay) / 2, a + (i % 2 ? -1.3 : 1.3), 26 * twig); }
      });
    });
    if (back) return;
    const shapes = thick.map((q) => { const L = [], Rr = [];
      q.forEach(([x, y, w], i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        const h = w / 2 * (1 + 0.16 * Math.sin(y * 0.07 + seed) + 0.1 * Math.sin(y * 0.17 + 1.3) + R(0.3)); L.push([x - dy / l * h, y + dx / l * h]); Rr.push([x + dy / l * h, y - dx / l * h]); });
      return [...L, ...Rr.reverse()]; });
    const path = (s) => { g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
    for (const s of shapes) { g.strokeStyle = DARK; g.lineWidth = 7; path(s); g.stroke(); }
    for (const s of shapes) { g.fillStyle = BARK; path(s); g.fill(); }
    for (const q of thick) {
      g.save(); g.globalCompositeOperation = 'source-atop';
      const along = (off, col, w, i0 = 0, i1 = q.length - 1) => { const p = q.slice(i0, i1 + 1).map(([x, y, v], i) => [x + v / 2 * (off + 0.12 * Math.sin((i + i0) * 1.1 + off * 9)), y]); if (p.length > 1) inkStroke(g, p, w, w * 0.6, col); };
      const w0 = q[0][2];
      along(0.8, MID, w0 * 0.3); along(-0.6, PALE, w0 * 0.14);
      for (let i = 0; i < 8; i++) { const i0 = Math.floor(r() * (q.length - 4)); along(-0.55 + r() * 1.15, DARK, 2.5 + r() * 3, i0, Math.min(q.length - 1, i0 + 3 + Math.floor(r() * 5))); }
      for (let i = 0; i < q.length * 3; i++) { const [x, y, w] = q[Math.floor(r() * q.length)], px = x + R(w * 0.9), py = y + R(14), c = r(); inkStroke(g, [[px, py], [px + R(8), py + 4 + r() * 8]], 2 + r() * 2.5, 1.2, c < 0.5 ? MID : c < 0.75 ? DARK : PALE); }
      g.restore();
    }
    for (const [x, y, q] of knots) {                                         // burls: a pale swollen ring round a dark hole
      for (const [rx, ry, col] of [[q * 1.25, q * 1.4, DARK], [q, q * 1.15, PALE], [q * 0.55, q * 0.7, DARK]]) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0.2, 0, 7); g.fill(); }
    }
    for (const [dx, len, w] of [[-1, 62, 24], [1, 56, 20]]) { const [x, y, v] = wood[0][0], s = v / 56; taper([[x + dx * v * 0.2, y + 30 * s, w * s], [x + dx * len * s, y, 5]], MID); }   // root feet
  }), box, 1 / 37);
  parallelHinge(K, [print(true), print(false)], X, Y, { gap: 0.4 * twig, sway: 0.15, height: box[3] / 37 });
}
/** the common bare tree of these two parts: a short forked trunk, in place of K.bareTree's black print */
export function forkTree(K, X, Y, s, seed) {
  const r = P2.rng(seed), m = r() < 0.5 ? -1 : 1;
  const T = [[[0, 0, 44], [6, 60, 32], [-4, 120, 28], [-50, 172, 20], [-80, 240, 13], [-120, 290, 6]], [[-4, 120, 26], [20, 190, 19], [4, 262, 13], [20, 345, 5]], [[-2, 112, 20], [52, 160, 17], [102, 200, 12], [150, 250, 5]],
    [[-50, 172, 9], [-110, 186, 7], [-150, 222, 4]], [[20, 190, 9], [70, 262, 7], [80, 322, 3]], [[102, 200, 8], [160, 196, 6], [192, 216, 3]], [[4, 262, 8], [-40, 300, 6], [-46, 352, 3]]];
  const wood = T.map((l) => l.map(([x, y, w]) => [(x * m + (r() - 0.5) * 22) * s, (y + (y ? (r() - 0.5) * 18 : 0)) * s, w * Math.max(s, 0.8)]));
  gnarled(K, X, Y, wood, { seed, low: 130 * s, twig: s * 0.9, knots: [[wood[0][1][0], wood[0][1][1], 7 * s]] });
}
/** an open-sided house on the far bank: a tile slope on posts, no walls; with a deck, a floor on stilts, its railing and tables */
function openHouse(K, eave, top, tables, deck) {
  const [A, B] = eave, [C2, D2] = top, mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
  const posts = [A, B, mid, C2, D2, [(C2[0] + D2[0]) / 2, (C2[1] + D2[1]) / 2, (C2[2] + D2[2]) / 2]], faces = [['tile', [A, B, C2, D2]], ridge(D2, C2)];
  const h = deck?.h ?? 0;
  if (deck) {
    const [a, b, c, d] = deck.quad.map(([X, Y]) => [X, Y, h]), up = ([X, Y, z]) => [X, Y - 26, z + 0.7];
    faces.push([(P) => { P.fill(mix(C.wood, C.straw, 0.4)); P.felt(0.5); }, [a, b, c, d]], [(P) => P.fill(INKWOOD), [[a[0], a[1] + 9, h - 0.25], [b[0], b[1] + 9, h - 0.25], b, a]],
      [rails(0.1, 0.55, 0.09), [a, b, up(b), up(a)]], [rails(0.1, 0.55, 0.09), [b, c, up(c), up(b)]]);
    for (let i = 0; i <= 4; i++) posts.push([a[0] + (b[0] - a[0]) * i / 4, a[1] + (b[1] - a[1]) * i / 4, h]);
    posts.push(c, d);
  }
  traced(K, faces, { posts, height: 6 });
  for (const [X, Y] of tables) desk(K, X, Y, 0, h);
}
/** a mat awning on four posts: corners front-left, front-right, back-right, back-left */
const matShed = (K, c) => traced(K, [['mat', c]], { posts: c, height: 5 });

/** the roofs of the near bank and the mat sheds of the street, each where it is painted */
function* nearRoofs(K) {
  // the big gabled roof at the frame's foot
  { const A = [14718, 931, 6.5], B = [14516, 1195, 6.5], C1 = [15141, 1095, 3.8], Dn = [14855, 1381, 3.8], E = [14264, 1128, 3.8], F = [14062, 1392, 3.8];
    traced(K, [['tile', [Dn, C1, A, B]], ['tile', [F, E, A, B]], ['wall', [down(F), down(Dn), Dn, B, F]], wallUnder(Dn, C1), ridge(B, A), ridge(F, B, 0.3), ridge(Dn, B, 0.3), ridge(C1, A, 0.3), ridge(E, A, 0.3)]); yield; }
  // the eating house east of it: one broad slope, open beneath
  { const BL = [15141, 1148, 4], BR = [15808, 1169, 4], TR = [15872, 968, 6], TL = [15284, 936, 6];
    traced(K, [['tile', [BL, BR, TR, TL]], ridge(TL, TR), ['tile', [[15095, 1115, 3.6], [15185, 1130, 3.6], [15290, 975, 5.6], [15190, 970, 5.6]]]], { posts: [[15160, 1150, 4], [15340, 1158, 4], [15560, 1163, 4], [15790, 1168, 4], [15284, 936, 5.9], [15860, 970, 5.9]] }); yield; }
  { const A = [15417, 1275, 5.5], B = [15230, 1465, 5.5];
    traced(K, [['tile', [[15600, 1500, 3.5], [15800, 1405, 3.5], A, B]], ['tile', [[15000, 1440, 3.5], [15110, 1288, 3.5], A, B]], ridge(B, A), wallUnder([15000, 1440, 3.5], B), wallUnder(B, [15600, 1500, 3.5])]); yield; }
  { const A = [15872, 1222, 5.6], B = [16140, 1045, 5.6], c1 = [16050, 1400, 3.8], d1 = [16180, 1190, 3.8];
    traced(K, [['tile', [c1, d1, B, A]], ['tile', [[15870, 1160, 4.2], [16040, 1045, 4.2], B, A]], ridge(A, B), ridge(c1, A, 0.3), wallUnder(A, c1), wallUnder(c1, d1)]); yield; }
  // west of the 彩楼: the shop's annex
  { const a = [12640, 1470, 4], b = [12933, 1167, 4], c1 = [12760, 953, 6.5], d1 = [12440, 1230, 6.5];
    traced(K, [['tile', [a, b, c1, d1]], ['tile', [[12590, 1085, 4], [12850, 1085, 4], [12847, 955, 5.5], [12587, 955, 5.5]]], ridge(d1, c1), ridge(b, c1, 0.3), wallUnder(a, b)]); yield; }
  // mat sheds over the stalls
  for (const c of [[[14612, 893, 3.8], [14960, 895, 3.8], [14960, 800, 4.6], [14640, 795, 4.6]], [[14900, 968, 3.4], [15100, 962, 3.4], [15150, 900, 4.2], [14955, 903, 4.2]],
    [[13485, 855, 3.8], [13700, 850, 3.8], [13700, 745, 4.6], [13490, 735, 4.6]], [[13655, 815, 3.6], [13860, 880, 3.6], [13955, 790, 4.6], [13745, 725, 4.6]]]) { matShed(K, c); yield; }
}

/** the pale saddled horse at the 脚店 door, seen from behind and the side: broad rump, dark tail, its head down to the left */
const paleHorse = () => P2.drawnPiece((g, ink) => {
  const c = mix(C.cream, C.straw, 0.35), d = shade(c, -0.22), dark = mix(C.ink, C.wood, 0.25), line = shade(C.wood, -0.25);
  const limb = (col, ...a) => { g.fillStyle = ink(col); P2.fillLimb(g, ...a); }, poly = (col, pts) => { g.fillStyle = ink(col); D.poly(g, pts); };
  g.translate(0, 0.1); g.scale(1 / 145, -1 / 145); g.translate(-520, -830);
  const hoof = (x, y) => poly(dark, [[x - 30, y], [x - 18, y - 34], [x + 20, y - 34], [x + 28, y]]);
  limb(d, 395, 520, 420, 640, 405, 800, 80, 34); hoof(405, 822);                                          // fore legs, farther
  limb(d, 500, 540, 545, 660, 530, 790, 82, 34); hoof(532, 810);
  limb(d, 780, 450, 880, 610, 868, 800, 130, 38); hoof(870, 822);                                         // far hind leg
  ink.part('head', 450, 400, { deg: 4, hz: 0.18, kind: 'now', back: true }, () => {
    const curve = (col, x, y, ...cs) => { g.fillStyle = ink(col); g.beginPath(); g.moveTo(x, y); for (const q of cs) q.length === 2 ? g.lineTo(...q) : g.bezierCurveTo(...q); g.closePath(); g.fill(); };
    curve(c, 525, 322, [455, 258, 260, 318, 204, 558], [222, 604], [292, 618], [330, 505, 390, 515, 480, 545], [525, 430]);      // one long arched neck, its base under the barrel
    curve(dark, 528, 322, [455, 245, 245, 306, 198, 556], [216, 560], [272, 395, 400, 300, 505, 355]);                           // mane down the outer edge, thinning to the poll
    g.strokeStyle = ink(line, 'print'); g.lineWidth = 8; g.beginPath(); g.moveTo(292, 618); g.bezierCurveTo(330, 505, 390, 515, 440, 532); g.stroke();   // throat
    for (const [x, y, tx, ty] of [[214, 566, 170, 486], [244, 556, 236, 470]]) { curve(shade(c, -0.34), x - 14, y, [x - 26, y - 28, tx - 6, ty + 14, tx, ty], [tx + 18, ty + 16, x + 22, y - 34, x + 14, y]); g.strokeStyle = ink(dark, 'print'); g.lineWidth = 7; stroke(g, [[x - 14, y], [tx, ty], [x + 14, y]]); }   // two small ears, laid along the neck
    const head = [[204, 556], [250, 552], [290, 596], [304, 650], [316, 716], [334, 764], [328, 790], [310, 800], [290, 794], [276, 768], [252, 712], [212, 640], [196, 590]];
    poly(c, head); poly(d, [[273, 758], [330, 752], [334, 764], [328, 790], [310, 800], [290, 794], [276, 768]]);                // slim wedge head, narrow round muzzle
    g.strokeStyle = ink(line, 'print'); g.lineWidth = 7; stroke(g, [...head, head[0]]);
    g.fillStyle = ink(dark); D.ell(g, 242, 614, 13, 8, 1.1); D.ell(g, 314, 779, 7, 5, 1.1);                                      // eye, nostril
    g.strokeStyle = ink(dark, 'print'); g.lineWidth = 7; stroke(g, [[268, 744], [328, 728]]); stroke(g, [[222, 562], [294, 737]]); stroke(g, [[304, 748], [400, 690], [440, 570]]);   // bridle and slack rein
  });
  g.fillStyle = ink(c); D.ell(g, 575, 440, 178, 150, -0.08);                                               // barrel
  g.beginPath(); g.ellipse(690, 395, 190, 175, 0, 0, 7); g.fill();                                         // the big round rump
  limb(c, 720, 470, 790, 600, 705, 690, 190, 76); limb(c, 712, 670, 690, 740, 640, 822, 80, 40); hoof(642, 842);     // near hind leg: thigh, hock, shin
  g.strokeStyle = ink(line, 'print'); g.lineWidth = 9; g.beginPath(); g.ellipse(690, 395, 186, 171, 0, -2.3, 0.75); g.stroke(); stroke(g, [[540, 292], [770, 415], [860, 350]]);   // outline of the rump, crupper
  stroke(g, [[600, 320], [598, 420]]); poly(dark, [[598, 405], [616, 462], [582, 462]]);                   // a tassel
  poly(shade(C.wood, -0.25), [[385, 330], [395, 545], [488, 560], [505, 300]]);                            // saddle flap
  g.strokeStyle = ink(dark, 'print'); g.lineWidth = 34; stroke(g, [[400, 340], [500, 250], [590, 215], [665, 190]]);   // dark saddle
  g.lineWidth = 9; stroke(g, [[395, 420], [495, 430]]); stroke(g, [[440, 555], [448, 640]]);               // thin straps
  ink.part('tail', 775, 392, { deg: 9, hz: 0.7, kind: 'now' }, () => { g.fillStyle = ink(dark); g.beginPath(); g.moveTo(775, 385); g.bezierCurveTo(850, 420, 815, 520, 775, 580); g.bezierCurveTo(745, 640, 700, 670, 658, 640); g.bezierCurveTo(640, 570, 680, 545, 725, 520); g.bezierCurveTo(775, 485, 752, 420, 775, 385); g.fill(); });   // tail over the thigh
}, { w: 6.4, h: 4.8, res: 64, name: 'pale horse', rock: { deg: 0.3, hz: 0.18 } });

/** the tall cart of the street: one broad wheel toward the viewer under a load of dark wickerwork as high as a man, its shafts */
const wickerCart = (flip = false) => P2.drawnPiece((g, ink) => {
  if (flip) g.scale(-1, 1);
  const dark = mix(C.ink, C.wood, 0.35), cane = mix(C.straw, C.wood, 0.55), wood = shade(C.wood, -0.2), limb = (col, ...a) => { g.fillStyle = ink(col); P2.fillLimb(g, ...a); };
  g.translate(0, 0.1);
  limb(wood, -3.0, 1.0, 0, 2.0, 3.0, 2.9, 0.22, 0.18);                                                        // the shaft
  g.fillStyle = ink(dark); g.beginPath(); g.moveTo(-2.3, 1.9); g.bezierCurveTo(-2.7, 5.6, 1.9, 5.9, 2.2, 2.5); g.closePath(); g.fill();   // the load
  g.strokeStyle = ink(cane, 'print'); g.lineWidth = 0.11;
  for (const r of [0.55, 1.1, 1.65, 2.05]) { g.beginPath(); g.ellipse(-0.1, 2.15, r, r * 1.35, 0.05, 0.05, Math.PI - 0.05); g.stroke(); }
  for (let a = 0.25; a < 3; a += 0.36) stroke(g, [[-0.1 + Math.cos(a) * 0.5, 2.2 + Math.sin(a) * 0.6], [-0.1 + Math.cos(a) * 2.15, 2.2 + Math.sin(a) * 2.7]]);
  limb(wood, -2.6, 2.2, 0, 2.9, 2.9, 3.7, 0.16, 0.14); limb(cane, -2.0, 1.75, 0, 2.3, 2.1, 2.8, 0.4, 0.4);
  g.fillStyle = ink(dark); g.beginPath(); g.arc(0.1, 1.55, 1.55, 0, 7); g.arc(0.1, 1.55, 1.2, 0, 7, true); g.fill('evenodd');   // the wheel
  g.fillStyle = ink(shade(C.wood, 0.05), 'print'); g.beginPath(); g.arc(0.1, 1.55, 1.45, 0, 7); g.arc(0.1, 1.55, 1.3, 0, 7, true); g.fill('evenodd');
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6 + 0.25; limb(wood, 0.1 - Math.cos(a) * 1.3, 1.55 - Math.sin(a) * 1.3, 0.1, 1.55, 0.1 + Math.cos(a) * 1.3, 1.55 + Math.sin(a) * 1.3, 0.13, 0.13); }
  g.fillStyle = ink(C.ochre); D.ell(g, 0.1, 1.55, 0.27, 0.27);
  }, { w: 6.6, h: 5.8, res: 52, name: 'wicker cart' });
/** the donkey ahead of the carts, seen from behind and above: rump up on the right, deep body, head low at the left */
const haulingDonkey = () => P2.drawnPiece((g, ink) => {
  const c = '#5e493b', d = shade(c, -0.3), dark = shade(c, -0.55), muzzle = mix(C.cream, c, 0.35);
  const limb = (col, ...a) => { g.fillStyle = ink(col); P2.fillLimb(g, ...a); };
  const hoof = (x, y) => { g.fillStyle = ink(dark); D.poly(g, [[x - 0.19, y], [x - 0.13, y + 0.24], [x + 0.13, y + 0.24], [x + 0.19, y]]); };
  g.translate(0, 0.08);
  limb(d, -0.2, 1.7, -0.15, 1.0, -0.3, 0.2, 0.5, 0.27); hoof(-0.3, 0.08);                            // far legs
  limb(d, 1.5, 1.9, 1.95, 1.2, 1.7, 0.3, 0.6, 0.27); hoof(1.7, 0.18);
  ink.part('head', -0.8, 1.95, { deg: 5, hz: 0.5, kind: 'now', back: true }, () => {
    limb(c, -0.6, 2.2, -1.3, 2.1, -1.65, 1.35, 1.1, 0.7);                                                // thick neck down to the head
    limb(d, -1.6, 1.55, -2.0, 2.0, -2.05, 2.5, 0.3, 0.07); limb(d, -1.35, 1.6, -1.35, 2.15, -1.1, 2.55, 0.3, 0.07);   // long ears
    limb(c, -1.6, 1.55, -1.85, 1.1, -2.1, 0.65, 0.78, 0.5);                                              // the long head
    g.fillStyle = ink(muzzle); D.ell(g, -2.12, 0.62, 0.25, 0.22);
    g.fillStyle = ink(C.ink); D.ell(g, -1.75, 1.3, 0.07, 0.07);
    g.strokeStyle = ink(dark, 'print'); g.lineWidth = 0.09; stroke(g, [[-1.95, 1.0], [-1.55, 1.25], [-0.9, 2.2]]);   // halter
  });
  g.fillStyle = ink(c); D.ell(g, 0.25, 2.05, 1.3, 0.92, 0.16); D.ell(g, 1.05, 2.25, 0.95, 0.95);        // deep body, high rump
  limb(c, -0.55, 1.7, -0.75, 1.0, -0.8, 0.2, 0.62, 0.3); hoof(-0.8, 0.06);                             // near legs
  limb(c, 1.1, 1.95, 1.5, 1.1, 1.05, 0.2, 0.9, 0.3); hoof(1.05, 0.06);
  g.strokeStyle = ink(dark, 'print'); g.lineWidth = 0.14; stroke(g, [[-0.95, 2.6], [-0.75, 1.9], [-0.75, 1.35]]); g.lineWidth = 0.09; stroke(g, [[-0.8, 1.9], [0.5, 2.1], [1.95, 2.45]]);   // collar, trace
  ink.part('tail', 1.9, 2.45, { deg: 11, hz: 0.8, kind: 'now' }, () => limb(dark, 1.85, 2.5, 2.25, 2.2, 2.15, 1.25, 0.18, 0.26));
}, { w: 5.2, h: 3.4, res: 64, name: 'hauling donkey', rock: { deg: 0.5, hz: 0.5 } });
/** the old willow at (X, Y): drawn in painted px (the common willow only makes a round head) */
function* oldWillow(K, X, Y) {
  const r = P2.rng(331), box = [-190, 260, -8, 660], U = 1 / 32, to = (px, py) => [px - X, Y - py];
  const cv = sheetCanvas(box, 1.5, (g) => {
    const line = (pts, w0, w1, col) => inkStroke(g, pts.map(([a, b]) => to(a, b)), w0, w1, col);
    const shape = (pts, col, edge) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(...to(a, b)) : g.moveTo(...to(a, b)))); g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = edge; g.lineWidth = 5; g.stroke(); };
    // slim limbs from the right of the head, each a smooth curve that divides two or three times into fine shoots
    const fork = (x, y, a, L, w, depth) => {
      const bend = (r() - 0.5) * 0.5, ex = x + Math.cos(a + bend) * L, ey = y + Math.sin(a + bend) * L;
      const pts = bezPts(x, y, x + Math.cos(a) * L * 0.55, y + Math.sin(a) * L * 0.55, ex, ey, 8);
      line(pts, w, w * 0.6, '#453d2b');
      for (let i = 0; i < 5; i++) { const [px, py] = pts[1 + Math.floor(r() * 8)], b = a + (r() < 0.5 ? -1 : 1) * (0.4 + r() * 0.8), m = 26 + r() * 40;
        line(bezPts(px, py, px + Math.cos(b) * m * 0.5, py + Math.sin(b) * m * 0.5 - 9, px + Math.cos(b) * m, py + Math.sin(b) * m - 5, 5), 1.9, 0.8, r() < 0.5 ? '#4e4834' : '#66624a'); }
      if (depth) for (const side of [-1, 1]) fork(ex, ey, a + bend + side * (0.2 + r() * 0.35), L * (0.62 + r() * 0.2), w * 0.6, depth - 1);
    };
    for (const [mx, my, depth] of [[15835, 905, 2], [15870, 870, 2], [15912, 872, 2], [15950, 895, 2], [15972, 945, 2], [15968, 1005, 1]]) {
      const a = Math.atan2(my - 1010, mx - 15885), pts = bezPts(15885, 1010, 15885 + (mx - 15885) * 0.2, 1010 + (my - 1010) * 0.75, mx, my, 9);
      line(pts, 8, 4.5, '#3f3828');
      fork(mx, my, a, depth > 1 ? 62 : 48, 4.5, depth);
    }
    // the bare broken limb, pale, leaning up to the left from the head, its end splintered
    shape([[15842, 1040], [15806, 990], [15790, 976], [15784, 954], [15762, 930], [15752, 908], [15732, 886], [15722, 850], [15742, 874], [15744, 842], [15754, 880], [15766, 858], [15766, 890], [15782, 876], [15778, 900], [15790, 914], [15812, 938], [15826, 966], [15872, 1012]], '#c9ae82', '#4a3a28');
    line([[15750, 892], [15775, 935], [15798, 962], [15815, 1000]], 9, 4, '#7d6648'); line([[15768, 900], [15815, 958], [15850, 1010]], 3, 1.5, '#8a7050');
    line([[15742, 874], [15762, 910]], 3, 1, '#4a3a28'); line([[15756, 876], [15774, 912]], 3, 1, '#4a3a28');
  });
  parallelHinge(K, [cutout(K, cv, box, U)], X, Y - 3, { gap: 0, sway: 0.15, height: 660 * U });
  // x is squeezed by 1.2 because willow() widens a painted trunk by that; ratio and limbs leave only the knuckled head
  const tall = 390, trunk = [[0, 1362, 42], [8, 1290, 33], [-6, 1200, 37], [2, 1120, 31], [12, 1068, 38], [16, 1008, 33]].map(([dx, y, w]) => [X + dx / 1.2, y, w]);
  yield* willow(K, X, Y, { height: tall * 38 / 32, top: Y - tall, trunk, seed: 331, tone: 'grey', ratio: 0.001, limbs: 0, gap: 0,
    burls: [[-1, 1010, 36, 34], [1, 1105, 20, 28], [-1, 1210, 16, 24]] });
}

/** a deep round woven basket, narrowing to the bottom: staves in a ring, so it is round from every side. hang: the height of
 *  the pole its four cords go up to (0: it stands on the ground) */
function roundBasket(K, pr, { r = 0.85, h = 1.35, y = 0, hang = 0 } = {}) {
  const { H, THREE } = K, g = new THREE.Group(), N = 9, t = Math.tan(Math.PI / N) * 1.05;
  const card = (pts, paint, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.04, edgeWidth: 0.02, pxPerUnit: pr.pxPerUnit, effects: pr.effects, back: 'mirror', folds: [], contact: null, seed: pr.seed + g.children.length + 1, ...o });
  const weave = (i) => (P) => { P.fill(shade(mix(C.straw, C.wood, 0.45), i % 2 ? 0.05 : -0.05)); P.felt(0.5); P.draw((c) => { c.strokeStyle = shade(C.wood, -0.45); c.lineWidth = 0.07;
    for (let k = 0.18; k < h; k += 0.22) stroke(c, [[-1, k], [1, k]]); for (const x of [-0.2, 0, 0.2]) stroke(c, [[x, 0], [x * 1.4, h]]); }); };
  const rows = [[r * 0.58, 0], [r * 0.9, h * 0.42], [r, h]];
  for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const [r0, y0] = rows[k], [r1, y1] = rows[k + 1], turn = new THREE.Group(); turn.rotation.y = i * 2 * Math.PI / N;
    const L = Math.hypot(r1 - r0, y1 - y0), m = card([[-r0 * t, 0], [r0 * t, 0], [r1 * t, L], [-r1 * t, L]], weave(i));
    m.rotation.x = Math.atan2(r1 - r0, y1 - y0); m.position.set(0, y + y0, r0); turn.add(m); g.add(turn); }
  const lid = card(Array.from({ length: N }, (_, i) => [r * 0.95 * Math.sin((i + 0.5) * 2 * Math.PI / N), r * 0.95 * Math.cos((i + 0.5) * 2 * Math.PI / N)]), (P) => { P.fill(shade(C.wood, -0.35)); P.felt(0.7); P.layer((c) => D.ell(c, 0, 0, r * 0.55, r * 0.55), mix(C.straw, C.wood, 0.25)); });
  lid.rotation.x = -Math.PI / 2; lid.position.y = y + h * 0.9; g.add(lid);
  if (hang) for (const sx of [-1, 1]) { const rise = hang - y - h, m = card(rectAt(0, 0, 0.07, Math.hypot(rise, r)), (P) => P.fill(shade(C.wood, -0.35))); m.position.set(sx * r * 0.95, y + h, 0); m.rotation.z = sx * Math.atan2(r * 0.95, rise); g.add(m); }
  return g;
}

/** 脚店彩楼: the lashed-pole tower over the wine shop's door, its red-trimmed awning, the sign, the curtain and the banner */
function* winehouseGate(K) {
  const { H, THREE } = K, X0 = 13070, Y0 = 1400, k = (X) => (X - X0) / 33;
  // the awning: three sides, traced
  const out = [[12855, 1015, 8], [12915, 1090, 8], [13125, 1090, 8], [13285, 930, 8]], inn = [[12900, 985, 9.3], [12950, 1040, 9.3], [13100, 1040, 9.3], [13235, 900, 9.3]];
  traced(K, [0, 1, 2].flatMap((i) => [['mat', [out[i], out[i + 1], inn[i + 1], inn[i]]], ['valance', [[...out[i].slice(0, 3), 6.6], [...out[i + 1].slice(0, 3), 6.6], out[i + 1], out[i]]]]), { height: 9 });
  yield;
  const [x, z] = K.full(X0, Y0), pr = H.cardOpts(x, z), node = new THREE.Group(), parts = [];
  const card = (pts, paint, px, y, pz, o = {}) => { const m = makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: pr.pxPerUnit, effects: pr.effects, contact: null, seed: pr.seed + parts.length + 1, ...o }); m.position.set(px, y, pz); node.add(m); parts.push([m, pz]); return m; };
  const wood = (P) => { P.fill(C.wood); P.felt(0.4); };
  // the shop under it: muted timber and upright lattice slats, the doorway dim
  const timberC = mix(C.wood, C.straw, 0.45), dim = shade(mix(C.ink, C.wood, 0.45), -0.1);
  const slats = (P, x0, x1, y0, y1, c, gap) => { for (let x = x0; x <= x1; x += gap) P.layer(rectAt(x, y0, 0.11, y1 - y0), c); };
  card(rectAt(0, 0, 9.4, 7.4), (P) => { P.fill(shade(timberC, -0.14)); P.felt(0.6); slats(P, -4.5, 4.6, 0.9, 5.6, shade(timberC, -0.34), 0.36); for (const y of [0.9, 3.1, 5.6]) P.layer(rectAt(0, y, 9.4, 0.2), shade(timberC, -0.4));
    P.layer(rectAt(k(13170), 0, 4.6, 5.8), dim); slats(P, k(13170) - 2.1, k(13170) + 2.2, 0.2, 5.6, shade(timberC, -0.42), 0.5); P.layer(rectAt(k(13170), 3.1, 4.6, 0.16), shade(timberC, -0.42)); P.layer(rectAt(0, 6.2, 9.4, 0.4), shade(timberC, 0.08)); }, 0.2, 0, -2.4, { back: 'mirror' });
  const post = (P) => { P.fill(mix(C.wood, C.ink, 0.35)); P.felt(0.4); };
  for (const X of [12905, 12975, 13108, 13250]) card(rectAt(0, 0, 0.3, 7.2), post, k(X), 0, 0.05);
  const write = (P, text, x, y, size, gap, bold = 0) => P.draw((g) => { g.fillStyle = g.strokeStyle = '#1c1714'; g.lineWidth = bold; g.font = 'bold 100px "QM Kai"'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...text].forEach((ch, i) => { g.save(); g.translate(x, y - i * gap); g.scale(size / 100, -size / 100); g.fillText(ch, 0, 0); if (bold) g.strokeText(ch, 0, 0); g.restore(); }); });
  const curtain = (P) => { P.fill(mix(C.straw, C.ink, 0.65)); P.felt(0.6); P.draw((g) => { g.lineWidth = 0.2; for (let i = -1.2; i <= 1.21; i += 0.4) { g.strokeStyle = Math.round(i / 0.4) % 2 ? mix(C.ink, C.wood, 0.2) : mix(C.wood, C.ink, 0.4); g.beginPath(); g.moveTo(i, 6.8); g.quadraticCurveTo(i * 0.7, 4.6, i * 0.12, 3.0); g.lineTo(i * 0.3, 2.4); g.stroke(); } }); P.layer(rectAt(0, 2.9, 0.6, 0.2), INKWOOD); };
  card([[-1.3, 6.8], [-0.95, 4.8], [-0.2, 3.0], [-0.42, 2.4], [0.42, 2.4], [0.22, 3.0], [0.95, 4.8], [1.3, 6.8]], curtain, k(13196), 0, 0.15);
  const board = (text, w, h, size, gap, X, y) => card(rectAt(0, 0, w, h), (P) => { P.fill(INKWOOD); P.layer(rectAt(0, 0.16, w - 0.24, h - 0.3), mix(C.cream, C.straw, 0.25)); if (text) write(P, text, 0, h - 0.62, size, gap); }, k(X), y, 0.6);
  board('美祿', 1.0, 2.6, 0.85, 1.0, 13143, 2.6); board('天之', 1.0, 2.6, 0.85, 1.0, 13262, 4.4);   // a pair: 天之 up on the right, 美祿 low on the left
  // 稚酒 on the stair rail: the rail climbs to the right, lashed across two posts, the cream board tilted with it
  card([[k(12905), 5.0], [k(13108), 6.7], [k(13108), 6.92], [k(12905), 5.22]], (P) => { P.fill(C.wood); P.felt(0.4); }, 0, 0, 0.3);
  card(rectAt(0, -1.05, 1.0, 2.1), (P) => { P.fill(INKWOOD); P.layer(rectAt(0, -0.93, 0.8, 1.86), mix(C.cream, C.straw, 0.25)); write(P, '稚酒', 0, 0.45, 0.76, 0.9, 3); }, k(12972), 6.2, 0.45).rotation.z = -0.5;
  // the lantern sign: 脚店 on its face, 十千 on its narrow side, a carved cap
  card([[-1.4, 1.7], [1.9, 1.7], [1.9, 5.8], [1.45, 6.4], [0.3, 5.95], [-0.85, 6.4], [-1.4, 5.8]], (P) => { P.fill(INKWOOD); P.layer(rectAt(-0.3, 1.92, 1.95, 3.7), C.cream); P.layer(rectAt(1.26, 1.92, 1.02, 3.7), shade(C.cream, -0.08)); write(P, '脚店', -0.3, 4.7, 1.72, 1.85, 4); write(P, '十千', 1.26, 4.55, 1.0, 1.55, 6); }, k(13032), 0, 1.5);
  card(rectAt(0, 0, 4.6, 2.3), (P) => { P.fill(mix(C.wood, C.straw, 0.3)); P.felt(0.4); for (const y of [0.35, 1.75]) P.layer(rectAt(0, y, 4.6, 0.16), INKWOOD); }, k(13025), 0, 2.3, { holes: Array.from({ length: 14 }, (_, i) => [0.55, 1.95].map((y, j) => rectAt(-2.1 + i * 0.32, y, 0.13, j ? 0.3 : 1.1))).flat() });
  node.userData.follow = (p) => parts.forEach(([m, pz], i) => { const t = Math.min(1, Math.max(0, p * 1.3 - 0.01 * i)), e = t * t * (3 - 2 * t); m.rotation.x = -Math.PI / 2 * (1 - e); m.position.z = pz * e + (1 - e) * i * 0.012; });
  node.userData.follow(1);
  H.popup(null, null, { node, x, z, yaw: -TURN, height: 14, self: true, level: true });
  yield;
  // the 彩楼 itself, stage by stage: a wide gallery of short cross-braced panels on the eave; a narrower stage that bows out as
  // it rises; separate tapering ladders of rungs, taller than both; plain poles above them all; spears leaning out at the corners
  const lift = (dh) => ([X, Y, h]) => [X, Y - 38 * dh, h + dh];
  const stage = (base, top, dk, ...grid) => { const [A, B, Cc, D0] = [0, 1, 2, 3];
    return [[D0, Cc], [A, D0], [B, Cc], [A, B]].map(([i, j], n) => [rails(dk + n * 0.04, ...grid), [base[i], base[j], top[j], top[i]]]).concat([[rails(dk, ...grid), top]]); };
  const low = [[12888, 1000, 9.3], [13108, 1000, 9.3], [13252, 888, 9.3], [13032, 888, 9.3]];
  const waist = [[12948, 924, 11.3], [13082, 924, 11.3], [13192, 840, 11.3], [13058, 840, 11.3]], crown = [[12898, 808, 14.6], [13128, 808, 14.6], [13262, 706, 14.6], [13032, 706, 14.6]];
  // the spires: each its own height and width, each a hair below the last so that neighbours lap over one another
  const spire = (v, i) => lashedSpire(v, { h: 14.6 - i * 0.02, seed: 61 + i });
  const spear = ([X, Y, X1, Y1]) => { const h = 14.6 + (Y - Y1) / 38;
    return [stick(X, Y, 14.6, X1, Y1, 5), stick(X + 16, Y, 14.6, X1, Y1, 3), stick((X + X1) / 2, (Y + Y1) / 2 + 2, (14.6 + h) / 2, (X + X1) / 2 + 24, (Y + Y1) / 2 - 2, 3)]; };
  // seen this close to the lens a full-height tower swells: less height above the eave. The designs above are painted px (up the
  // page = up); each point is moved so that it stands dead over its spot at eave level, or the tower would lean away
  const over = (X, Y, h) => { const b = 33 * COT * (h - 9.3); return [X - Math.sin(TURN) * b, Y - Math.cos(TURN) * b, h]; };   // h up, plumb over the spot (X, Y) at eave level
  const press = ([kind, v]) => [kind, v.map(([X, Y, h]) => over(13075 + (X - 13075) * 0.82, Y + 38 * (h - 9.3), 9.3 + (h - 9.3) * 0.7))];
  const floor = ['mat', [[12950, 1040, 9.3], [13100, 1040, 9.3], [13235, 900, 9.3], [13252, 888, 9.3], [13032, 888, 9.3], [12888, 1000, 9.3]]];   // as wide as the awning's inner edge
  traced(K, [floor, ...[...stage(low, low.map(lift(2)), -0.1, [0.82, 1.15], 0.07, true), ...stage(waist, crown, -0.02, [1.15, 1.4], 0.1),
    ...[[12914, 782, 616, 15], [12944, 778, 478, 24], [12998, 776, 420, 32], [13046, 774, 628, 14], [13084, 764, 470, 21], [13134, 750, 392, 34], [13180, 730, 590, 16], [13214, 722, 430, 25], [13250, 708, 630, 13]].flatMap(spire),
    ...[[12974, 772, 384], [13038, 740, 330], [13108, 746, 368], [13166, 736, 312], [13232, 712, 424]].map(([X, Y, t]) => stick(X, Y, 14.6, X, t, 5)),
    ...low.slice(0, 3).map(([X, Y, h]) => stick(X, Y + 3, h, X, Y - 120, 6)), ...crown.map(([X, Y, h]) => stick(X, Y, h, X, Y - 74, 5)),
    ...[[12902, 800, 12842, 682], [12942, 796, 12894, 706], [13246, 712, 13306, 594], [13226, 752, 13274, 662]].flatMap(spear)].map(press)], { height: 16 });
  // the striped banner on its arm, lashed at the tower's back right corner, under its tall pole and reaching out right
  const flag = (P) => { const b = P.box, cx = (b.x0 + b.x1) / 2, cy = b.y0 + b.h / 2, dark = mix(C.ink, C.blue, 0.25); P.fill(mix(C.cream, C.straw, 0.3)); for (const i of [-0.4, 0, 0.4]) P.layer(rectAt(cx + i * b.w, b.y0, b.w * 0.19, b.h), dark); P.layer(rectAt(cx, cy - b.h * 0.14, b.w * 0.2, b.h * 0.34), mix(C.cream, C.straw, 0.3)); P.layer(rectAt(cx, b.y1 - 0.2, b.w, 0.2), INKWOOD); P.draw((g) => { g.fillStyle = C.ink; g.font = 'bold 100px "QM Kai"'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [ch, y] of [['新', 0.095], ['酒', -0.055]]) { g.save(); g.translate(cx, cy + y * b.h); g.scale(0.0065, -0.0065); g.fillText(ch, 0, 0); g.restore(); } }); };
  const arm = (X, h) => over(X, 916, h);
  traced(K, [['log', [arm(13204, 12.3), arm(13480, 12.3), arm(13480, 12.7), arm(13204, 12.7)]], [flag, [arm(13358, 8.1), arm(13468, 8.1), arm(13468, 12.3), arm(13358, 12.3)]]], { height: 13 });
}
let PRINT;   // the page's sheet and a copy of the print before the river was laid on it

function paintedOverlays(H) {
  const { THREE } = H, { sheet, before, k, ppu, x0, z0 } = PRINT;
  return Object.entries(PAINTED).map(([group, polys]) => {
    const pts = polys.map((poly) => poly.map(([px, py]) => { const [x, z] = at(px / 2, py / 2); return [(x - x0) * ppu * k, (z - z0) * ppu * k]; })), flat = pts.flat();
    const bx = Math.floor(Math.min(...flat.map((p) => p[0]))) - 30, by = Math.floor(Math.min(...flat.map((p) => p[1]))) - 30;
    const w = Math.ceil(Math.max(...flat.map((p) => p[0]))) + 30 - bx, h = Math.ceil(Math.max(...flat.map((p) => p[1]))) + 30 - by;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.filter = `blur(${Math.round(4 * k)}px)`; g.translate(-bx, -by); g.beginPath();                       // a soft edge
    for (const poly of pts) { poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }
    g.fill(); g.filter = 'none'; g.globalCompositeOperation = 'source-in'; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(before, -bx, -by);
    const paper = document.createElement('canvas'); paper.width = w; paper.height = h;   // the sheet's fibre, in register
    const q = paper.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'multiply'; q.setTransform(k, 0, 0, k, -bx, -by);
    q.fillStyle = q.createPattern(H.paper.sheet, 'repeat'); q.fillRect(bx / k, by / k, w / k, h / k);
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'destination-in'; q.drawImage(c, 0, 0);
    const tex = new THREE.CanvasTexture(paper); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = sheet.material.map.anisotropy;
    const mat = sheet.material.clone(), pw = w / k / ppu, pd = h / k / ppu;
    mat.map = tex; mat.transparent = true; mat.depthWrite = false; mat.normalMap = sheet.material.normalMap.clone(); mat.normalMap.repeat.set(pw / 5, pd / 5); mat.normalMap.needsUpdate = true;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), mat);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(x0 + bx / k / ppu + pw / 2, 0.006, z0 + by / k / ppu + pd / 2); mesh.receiveShadow = true;
    H.scene.add(mesh);
    return { group, mesh };
  });
}

export default {
  id: 'bridge', name: '虹桥', x: [12650, 16150], home: [14987, 546], seed: 11,
  people: './assets/people.json',
  // the first view and the built ground of the page shown alone, in world units
  target: [2.2, 2.6, -0.6], focus: [2, 2.6, 0], view: { pitch: LOW ? 25 : 41, dist: 65, fov: 26 }, bounds: { x0: -76, x1: 50, z0: -58, z1: 34 },
  limits: { near: 30, far: 70, west: 46, east: 0, south: 7, north: 0 }, slope: 0,

  /** alone, the bridge prints its own page (in the scroll it takes the strip every segment has) */
  async ground(H) {
    const silk = new Image(); silk.src = './assets/ground.jpg'; await silk.decode();
    let before, k;
    const sheet = H.printGround(({ g, X, Z, W, H: h, ppu, rnd: r, washes, torn }) => {
      washes([C.page, '#cdbb98', '#d8cdb4', '#b9b79c']);
      g.save(); g.translate(X(0), Z(0)); g.rotate(11.6 * Math.PI / 180); g.scale(ppu / 33, ppu / 33); g.drawImage(silk, -2320, -580);
      const top = g.createLinearGradient(0, -580, 0, -580 + 170); top.addColorStop(0, C.page); top.addColorStop(1, rgba(C.page, 0));   // the painting's upper edge melts into bare silk
      g.fillStyle = top; g.fillRect(-4000, -580 - 4, 8000, 176); g.restore();
      g.fillStyle = rgba(C.page, 0.16); g.fillRect(0, 0, W, h);
      k = g.getTransform().a; before = document.createElement('canvas'); before.width = g.canvas.width; before.height = g.canvas.height; before.getContext('2d').drawImage(g.canvas, 0, 0);
      torn(river, 'rgba(143,169,171,0.62)', 'rgba(244,234,208,0.75)');
      g.save(); g.beginPath(); river.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.clip();
      g.lineCap = 'round';                                                 // 网巾水纹: rows of long combed waves along the flow
      for (let i = 0; i < 3000; i++) {
        const x = -50 + r() * 100, z = -30 + r() * 56, l = 0.7 + r() * 1.5, a = 0.2 + (r() - 0.5) * 0.2, pale = r() < 0.55;
        g.strokeStyle = pale ? 'rgba(240,233,212,0.8)' : 'rgba(74,104,112,0.5)'; g.lineWidth = (pale ? 0.12 : 0.09) * ppu;
        g.save(); g.translate(X(x), Z(z)); g.rotate(a); g.beginPath(); g.moveTo(-l * ppu, 0); g.quadraticCurveTo(-l * 0.5 * ppu, -0.42 * ppu, 0, 0); g.quadraticCurveTo(l * 0.5 * ppu, 0.36 * ppu, l * ppu, 0); g.stroke(); g.restore();
      }
      g.restore();
    }, { ppu: 33 });
    const { width: gw, height: gd } = sheet.geometry.parameters;   // the whole page's bounds, not this segment's
    PRINT = { sheet, before, k, ppu: 33, x0: sheet.position.x - gw / 2, z0: sheet.position.z - gd / 2 };
  },

  *build(K) {
    const { H, B, rnd, pick, stamp } = K, PEOPLE = K.data.people;
    // black heads, as painted: no figure here is left to the kit's random white head-cloth
    let heads = 0; const folk = (pose, o, look = {}) => K.folk(pose, o, { hat: ['cloth', 'cloth', 'bun'][heads++ % 3], ...look });
    // ---- 虹桥 ------------------------------------------------------------------------------------------------------------
    const BYAW = 17 * Math.PI / 180, HS = 15.4, BW = 9, [mx, mz] = at(1185, 282), bx = mx - Math.sin(BYAW) * BW / 2, bz = mz - Math.cos(BYAW) * BW / 2;
    const bridge = yield* B.rainbowBridge.steps(H.cardOpts(bx, bz), { hs: HS, w: BW });
    const BO = H.popup(null, null, { node: bridge, x: bx, z: bz, yaw: BYAW, height: 8, self: true, level: true }).order;
    const onBridge = (u, v) => [bx + Math.cos(BYAW) * u + Math.sin(BYAW) * v, bz - Math.sin(BYAW) * u + Math.cos(BYAW) * v];

    yield;
    // ---- the boat, its mast half lowered, under way to the arch --------------------------------------------------------------
    // local x: bow -10.5 ... stern +10.5; deck: bow (crew), mast posts, the long cabin, the raised stern cabin (crew on top)
    const [shipX, shipZ] = at(1392, 322), SYAW = -0.42;
    const ship = paintedBoat(H, B, H.cardOpts(shipX, shipZ), { L: 21, beam: 5.4, h: 2.6, sternRise: 2.0, bowRise: 1.1, cargo: 0, poles: 3, sternAwning: false, seed: 1 });
    const SO = H.popup(null, null, { node: ship, x: shipX, z: shipZ, yaw: SYAW, height: 4, self: true, level: true }).order;
    yield;
    const deck = ship.userData.deck, onShip = (o) => ({ parent: deck, order: SO + 1 + rnd() * 1.5, ...o });
    const CABINS = [{ x: 0.4, w: 7.4, wh: 1.6, rh: 0.8 }, { x: 6.8, w: 4.6, wh: 2.3, rh: 0.7 }];
    CABINS.forEach(({ x, ...c }, i) => H.popup(null, null, onShip({ node: B.cabin(H.cardOpts(0, 0, 1, deck), { d: 3.2, panels: true, ...c }), x, z: 0.4, height: c.wh + c.rh, order: SO + 0.6 + i * 0.1 })));
    yield;
    const mast = B.mast(H.cardOpts(0, 0, 1, deck), { L: 11, angle: 0.95, foot: 1.7, y0: 3.3,
      anchors: [[13.8, 3.2, 2.5], [13.8, 3.2, -2.5], [12.2, 3.2, 2.6], [10.8, 3.2, -2.6], [-5.6, 3.2, 0]] });
    H.popup(null, null, onShip({ node: mast, x: -4.2, z: 0, height: 3, self: true, level: true, order: SO + 1 }));
    yield;
    // (anchors are in the mast's frame: 4.2 behind the deck's) the posts that hold the stays, and slack rope lying about
    { const g = new H.THREE.Group(), pr = H.cardOpts(0, 0, 1, deck), post = (x, z) => B.rope(pr, [x, 0, z], [x, 3.25, z], 0);
      for (const [x, z] of [[9.6, 2.5], [9.6, -2.5], [8.0, 2.6], [6.6, -2.6], [-9.8, 0]]) g.add(post(x, z));
      for (const [a, b, sag] of [[[-9.8, 3.1, 0], [-7.2, 0.15, 2.3], 0.5], [[-9.8, 3.0, 0], [-6.4, 0.15, -2.4], 0.3], [[-4.2, 3.0, 1.7], [-6.8, 0.2, 1.9], 0.7], [[-4.2, 2.8, -1.7], [-1.0, 0.15, -2.3], 0.8], [[9.6, 3.1, 2.5], [7.2, 0.2, 2.5], 0.6], [[-8.6, 0.2, -1.4], [-5.2, 0.2, 0.8], -0.35], [[1.4, 0.15, 2.3], [4.8, 0.15, 2.5], -0.25], [[9.6, 3.0, -2.5], [11.6, 0.6, -0.6], 0.5]]) g.add(B.rope(pr, a, b, sag));
      H.popup(null, null, onShip({ node: g, x: 0, z: 0, height: 3, self: true, level: true, order: SO + 1.2 })); }

    yield;
    // on the deck: everyone painted on the bridge, in the painted order. NEARRAIL traces the near rail on the scan (full size,
    // west foot to east): how far along it a head is gives its place along the deck, how far up-left of it its place across
    const NEARRAIL = [[1500, 900], [1750, 800], [1933, 700], [1983, 600], [2033, 517], [2108, 417], [2200, 325], [2317, 254], [2442, 208], [2567, 188], [2692, 200], [2817, 242], [2960, 320], [3060, 410]];
    const RUN = NEARRAIL.reduce((a, p, i) => (i ? [...a, a[i - 1] + Math.hypot(p[0] - NEARRAIL[i - 1][0], p[1] - NEARRAIL[i - 1][1])] : [0]), []), END = RUN[RUN.length - 1];
    function onRail(x, y) {                                                 // [along (0..END), up-left of the rail (+)] in scan px
      let best = null;
      for (let i = 0; i + 1 < NEARRAIL.length; i++) {
        const [ax, ay] = NEARRAIL[i], dx = NEARRAIL[i + 1][0] - ax, dy = NEARRAIL[i + 1][1] - ay, L = Math.hypot(dx, dy), t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / L / L));
        const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
        if (!best || d < best[0]) best = [d, RUN[i] + t * L, Math.sign((x - ax) * dy - (y - ay) * dx) || 1];
      }
      return [best[1], best[0] * best[2]];
    }
    // past 16150 the figures are wharf.json's, except three it does not have
    const wharfs = (p) => p.u + 12600 >= 16150 && ![167, 168, 193].includes(PEOPLE.indexOf(p));
    const inDeck = (x, z) => { const [u, v] = bridgeLocal(x, z); return Math.abs(u) < HS + 0.4 && Math.abs(v) < BW / 2 + 0.4; };
    const spot = (u, v) => bridge.userData.spot(u, v), up = (u) => BO + 3 + (u + HS) / 14 + rnd() * 0.3;
    const VMAX = BW / 2 - 0.65, above = [], crowd = [];
    for (const p of PEOPLE) {
      if (!p.u || p.crew || p.skip || wharfs(p)) continue;
      const [s, d] = onRail(p.u, p.v), [x, z] = at(p.u / 2, (p.v + 95) / 2);
      // on the deck: painted there and, in the model, over the bridge or over water; dry feet beside it stay on the ground
      if (!inDeck(x, z) && (!wet(x, z) || d < -110 || d > 330 || s < 1 || s > END - 1)) continue;
      above.push(p);
      crowd.push({ p, u: -HS + 1.1 + s / END * (2 * HS - 2.2), v: VMAX - Math.min(1, Math.max(0, (d - 40) / 250)) * 2 * VMAX });
    }
    // the scan's perspective crowds the far end: ease everyone most of the way to an even spacing, same order
    [...crowd].sort((a, b) => a.u - b.u).forEach((c, i) => { c.u = 0.2 * c.u + 0.8 * (-HS + 1.1 + i / (crowd.length - 1) * (2 * HS - 2.2)); });
    // mat sheds, umbrellas and goods on the west ramp, where they are painted (heads under a roof keep their places)
    const onDeck = (px, py) => { const [s, d] = onRail(px, py); return [-HS + 1.1 + s / END * (2 * HS - 2.2), VMAX - Math.min(1, Math.max(0, (d - 40) / 250)) * 2 * VMAX]; };
    const fix = [];                                                        // what the crowd must step round: [u, v, radius]
    for (const [px, py, w] of [[1885, 645, 2.8], [1590, 670, 3.2]]) {
      const [u, v] = onDeck(px, py);
      H.popup(null, null, { node: B.shed(H.cardOpts(0, 0, 1, bridge), { w, d: 2.2, h: 4.4 }), parent: spot(u, v), yaw: -BYAW + 0.4, height: 4, order: up(u) });
      const [pts, m] = stamp(`goods${px % 3}`, () => table(px % 3, true)); H.popup(pts, null, { materials: m, parent: spot(u, v + 0.5), yaw: -BYAW, scale: 0.7, order: up(u) + 0.1, edge: 0.06 });
      fix.push([u, v + 0.5, 1.3]);
    }
    for (const [px, py, r] of [[1840, 800, 2.1], [1700, 520, 1.8]]) { const [u, v] = onDeck(px, py); H.popup(null, null, { node: B.umbrella(H.cardOpts(0, 0, 1, bridge), { r, h: 4.3, c: C.straw }), parent: spot(u, v), yaw: -BYAW, height: 5, order: up(u) }); }
    // a little elbow room: push overlapping neighbours apart (they keep the painted order along the deck)
    for (let it = 0; it < 60; it++) {
      for (const a of crowd) {
        for (const b of [...crowd.map((c) => [c.u, c.v, 0.62, c]), ...fix]) {
          const du = a.u - b[0], dv = (a.v - b[1]) * 1.3, d = Math.hypot(du, dv), min = b[2] + 0.62;
          if (b[3] === a || d >= min) continue;
          const k = (min - d) / (d || 1) * 0.25; a.u += (du || 0.1) * k; a.v += dv * k / 1.3;
        }
        a.u = Math.min(HS - 0.8, Math.max(-HS + 0.8, a.u)); a.v = Math.min(VMAX, Math.max(-VMAX, a.v));
      }
    }
    // a man under a shoulder pole, a deep round basket hanging from each end (the shared pose draws them as flat panels)
    function carrier(o, look = {}, pr = H.cardOpts(o.x, o.z)) {
      const node = new H.THREE.Group();
      folk('reach', o, { ...look, back: false });
      const bar = makeCard(rectAt(0, 2.55, 2.5, 0.14), { paint: (P) => P.fill(shade(C.wood, -0.15)), paper: H.paper, thickness: 0.05, edgeWidth: 0, back: 'mirror', folds: [], contact: null, pxPerUnit: pr.pxPerUnit, effects: pr.effects, seed: pr.seed });
      bar.position.z = 0.2; node.add(bar);
      for (const dx of [-1.05, 1.05]) { const b = roundBasket(K, pr, { r: 0.55, h: 1.05, y: 0.4, hang: 2.55 }); b.position.set(dx, 0, 0.2); node.add(b); }
      H.popup(null, null, { ...o, node, height: 3 });
    }
    const wavers = [], WAVE = /shout|point|talk|offer/;                                                    // bridge figures that wave and shout (the film moves them)
    for (const [i, { p, u, v }] of crowd.entries()) {
      if (i % 4 === 3) yield;
      const rail = Math.abs(v) > VMAX - 0.5, back = v < -VMAX + 0.9 ? true : rail ? false : rnd() < 0.3;
      const o = { parent: spot(u, v), yaw: -BYAW + (rnd() - 0.5) * 0.3, order: up(u) };
      if (p.act === 'sedan') H.popup(...sedan(), { ...o, edge: 0.06 });
      else if (p.act === 'beast') H.popup(...donkey({ c: pick(['#8c7f74', '#77706a', '#9a6f52']), sack: rnd() < 0.7, flip: u > 0, ...p.look }), { ...o, edge: 0.06 });
      else if (p.act === 'rider' || p.act === 'horse') K.person(p.act, o, p.look);
      else if (p.act === 'carry' || p.act === 'shoulder') carrier(o, p.look, H.cardOpts(0, 0, 1, bridge));
      else if (p.act === 'ride') H.popup(...donkey({ c: '#9a6f52', sack: false, rider: { pose: 'fold', long: true, top: C.blue, ...K.dress(p.look || {}) } }), { ...o, edge: 0.06 });
      else { const h = folk(POSE[p.act] || 'fold', o, { back, ...p.look, noArm: K.film !== null && WAVE.test(p.act) }); if (WAVE.test(p.act) || p.act === 'lean') wavers.push({ h, act: p.act }); }
    }

    yield;
    // the painted boats: two long ones moored on the far bank, a laden one east, the one unloading at the near bank,
    // the moored boats and the long one behind the near roofs; [X, Y] = the middle of the hull's foot
    const moored = [];
    const BOATS = [
      [12945, 305, -TURN, { L: 21, beam: 4, h: 2.8, cabins: [{ x: -1, w: 14, wh: 1.5, rh: 0.6, awning: 1 }], cargo: 4, poles: 2, seed: 11 }],
      [13700, 300, -TURN, { L: 22, beam: 4, h: 2.8, mats: [{ x: -7, len: 5, arch: 2.0 }], cabins: [{ x: 0.5, w: 7, wh: 1.5, rh: 0.6 }, { x: 7, w: 4, wh: 1.7, rh: 0.6 }], cargo: 8, seed: 12 }],
      [15990, 370, -TURN - 0.05, { L: 16, beam: 4, h: 2.4, mats: [{ x: -4, len: 6.5, arch: 1.7 }], cabins: [{ x: 4.6, w: 4.4, wh: 1.4, rh: 0.6 }], cargo: 9, seed: 13 }],
      [13860, 690, -TURN - 0.25, { L: 14, beam: 4, h: 2.2, sternRise: 1.4, mats: [{ x: 2.6, len: 5.5, arch: 1.8 }], cargo: 3, poles: 2, sternAwning: false, seed: 14 }],
      [15680, 905, -TURN, { L: 26, beam: 4.4, h: 3.5, mats: [{ x: -8, len: 6, arch: 1 }, { x: -2, len: 6, arch: 0.8 }, { x: 4, len: 6, arch: 1 }, { x: 9.5, len: 5, arch: 0.8 }], cargo: 6, poles: 4, seed: 16 }],
    ];
    { // the little hull at the bridge's foot, traced: [X, gunwale far Y, gunwale near Y, keel Y]
      const L = [[14562, 735, 739, 746], [14600, 747, 752, 761], [14650, 758, 764, 773], [14700, 763, 769, 778], [14745, 762, 769, 778], [14785, 755, 763, 773], [14810, 745, 755, 764], [14822, 737, 746, 757], [14834, 740, 748, 755]];
      const wood = (k) => { const f = (P) => { P.fill(shade(mix(C.wood, C.straw, 0.35), k)); P.felt(0.4); }; f.thin = true; return f; }, tie = wood(-0.45);
      traced(K, [...L.slice(1).flatMap((b, i) => { const a = L[i]; return [[wood(0.08), [[a[0], a[2], 0.4], [b[0], b[2], 0.4], [b[0], b[1], 0.4], [a[0], a[1], 0.4]]], [wood(-0.18), [[a[0], a[3], 0.03], [b[0], b[3], 0.03], [b[0], b[2], 0.4], [a[0], a[2], 0.4]]]]; }),
        ...[14748, 14790].map((X) => { const y = X < 14760 ? 0 : -8; return [tie, [[X - 3, 778 + y, 0.45], [X + 3, 778 + y, 0.45], [X + 3, 762 + y, 0.45], [X - 3, 762 + y, 0.45]]]; }),
        [tie, [[14822, 748, 0.46], [14836, 750, 0.46], [14834, 739, 0.46], [14822, 736, 0.46]]]], { height: 2 }); }
    for (const [X, Y, yaw, opts] of BOATS) {
      const [x, z] = K.full(X, Y), b = paintedBoat(H, B, H.cardOpts(x, z), { c: mix(C.wood, C.ochre, 0.4), ...opts }), h = H.popup(null, null, { node: b, x, z, yaw, height: 3, self: true, level: true });
      moored.push({ x, z, yaw, L: opts.L, beam: opts.beam, deck: b.userData.deck, order: h.order + 2 });
      if (X === 13860) {                                     // the boat coming down: eight crowded on the bow, two bent over the oar (people.json 144-149)
        for (const [u, v, pose] of [[-6.2, 0.5, 'reach'], [-5.5, -0.5, 'reach'], [-4.8, 0.7, 'fold'], [-4.5, -0.8, 'shout'], [-4.1, 0.1, 'walk'], [-3.6, -0.6, 'fold'], [-3.4, 0.8, 'point'], [-2.8, 0, 'walk']])
          folk(pose, { parent: b.userData.deck, x: u, z: v, order: h.order + 2 - v / 10 }, { flip: true });
      }
      if (X === 15680) {                                     // hailing the big boat from the near bank: one up on the mat roof
        folk('wave', { parent: b.userData.roof(-9.5), order: h.order + 3 }, { flip: false, back: true });
        for (const [u, pose] of [[-6.2, 'shout'], [-3.4, 'point']]) folk(pose, { parent: b.userData.deck, x: u, z: 1.95, order: h.order + 2 }, { flip: false });
      }
      yield;
    }
    /** a figure painted aboard a moored boat stands on its deck: true when (x, z) is on one */
    const aboard = (x, z, make) => moored.some((m) => {
      const dx = x - m.x, dz = z - m.z, u = Math.cos(m.yaw) * dx - Math.sin(m.yaw) * dz, v = Math.sin(m.yaw) * dx + Math.cos(m.yaw) * dz;
      if (Math.abs(u) > m.L / 2 - 0.6 || Math.abs(v) > m.beam / 2 + 0.5) return false;
      make({ parent: m.deck, x: u, z: Math.max(0.6 - m.beam / 2, Math.min(m.beam / 2 - 0.55, v)), order: m.order });
      return true;
    });
    yield;
    // on the banks: each where they are painted (the data marks heads; the feet are 95 px of the scan lower), or the
    // nearest free spot; the painted crowd overlaps, so the elbow room is small
    const placed = [], MOOR = K.full(15680, 905);
    // the ground the buildings take, in scroll px [X0, Y0, X1, Y1] of their feet: no one is placed there
    const BUILT = [[13100, 0, 14420, 120], [14250, 1290, 15160, 1500], [15150, 1360, 16180, 1500], [12550, 1250, 12930, 1500], [12880, 1280, 13270, 1420]].map(([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]].map(([X, Y]) => K.full(X, Y)));
    const inQuad = (q, x, z) => q.every(([ax, az], i) => { const [cx, cz] = q[(i + 1) % 4]; return (cx - ax) * (z - az) - (cz - az) * (x - ax) >= 0; });
    const free = (x, z) => !(Math.abs(x - MOOR[0]) < 13.5 && z > MOOR[1] - 5 && z < MOOR[1] + 4.6) && !wet(x, z) && !K.wet(x, z) && !inDeck(x, z) && !BUILT.some((q) => inQuad(q, x, z)) && !placed.some(([a, b]) => Math.hypot(a - x, (b - z) * 1.4) < 0.7);
    const nearest = (x, z) => { for (let r = 0; r < 14; r += 0.25) for (let k = 0, n = Math.max(1, Math.round(r * 24)); k < n; k++) { const t = k / n * 2 * Math.PI, a = x + r * Math.cos(t), b = z + r * Math.sin(t); if (free(a, b)) return [a, b]; } return null; };
    // the far bank's open-sided shops: eave [left, right] and ridge [right, left] as [X, Y, h]; tables by their ground foot
    for (const [eave, top, tables, deck] of [
      [[[13330, 80, 2.6], [13520, 75, 2.6]], [[13520, 35, 3.7], [13330, 40, 3.7]], [[13390, 140], [13470, 130]]],
      [[[13690, 68, 2.8], [13990, 68, 2.8]], [[13990, -10, 4.4], [13690, -10, 4.4]], [[13780, 148], [13890, 150], [13960, 142]], { h: 1.1, quad: [[13708, 132], [13996, 132], [13996, 88], [13708, 88]] }],
      [[[14105, 70, 2.5], [14385, 146, 2.5]], [[14445, 14, 5.0], [14226, -30, 5.0]], [[14178, 148], [14242, 172], [14305, 194]], { h: 0.7, quad: [[14115, 145], [14300, 212], [14388, 175], [14185, 95]] }],
      [[[13985, 62, 2.2], [14082, 44, 2.2]], [[14078, 8, 3.2], [13980, 24, 3.2]], []],        // the small open shed beside the eating house
    ]) { openHouse(K, eave, top, tables, deck); yield; }
    // the eating house: the plain buff awning along the front of its great roof, and the stove at its west end
    traced(K, [[(P) => { P.fill(mix(C.straw, C.cream, 0.45)); P.felt(0.6); }, [[14092, 88, 2.2], [14384, 162, 2.2], [14388, 143, 2.6], [14108, 64, 2.6]]]], { height: 4 }); yield;
    K.put(14074, 100, (pr) => { const g = B.tub(pr, { r: 0.8, h: 1.0 }), pot = makeCard(Array.from({ length: 9 }, (_, i) => [0.72 * Math.cos(i / 8 * Math.PI), 0.55 * Math.sin(i / 8 * Math.PI)]), { paint: (P) => P.fill(mix(C.ink, C.wood, 0.15)), paper: H.paper, thickness: 0.08, edgeWidth: 0.05, back: 'mirror', folds: [], contact: null, pxPerUnit: pr.pxPerUnit, effects: pr.effects, seed: pr.seed + 99 }); pot.position.set(0, 1.0, 0.2); g.add(pot); return g; }, { height: 2 }); yield;
    // the woven lattice fence between the two shops
    traced(K, [[rails(0.1, 0.4, 0.07), [[13602, 130, 0], [13694, 130, 0], [13694, 82, 1.3], [13602, 82, 1.3]]]], { posts: [[13602, 130, 1.3], [13694, 130, 1.3]], height: 2 }); yield;
    yield* nearRoofs(K);
    // diners under the near roofs
    for (const [X, Y, pose, flip] of [[15175, 1262, 'eat', false], [15260, 1250, 'sit', true], [15385, 1285, 'eat', true], [15625, 1345, 'sit', false], [15745, 1340, 'eat', true]]) { const [x, z] = K.full(X, Y); folk(pose, { x, z }, { flip }); }
    for (const [X, Y] of [[15215, 1260], [15345, 1290], [15690, 1350]]) desk(K, X, Y);

    for (const [i, p] of PEOPLE.entries()) {
      if (i % 4 === 3) yield;
      if (!p.u || p.crew || p.skip || wharfs(p) || above.includes(p) || (i >= 144 && i <= 149)) continue;
      const painted = at(p.u / 2, (p.v + 95) / 2);
      if (aboard(...painted, (o) => folk(POSE[p.act] || 'fold', o, { back: false, ...p.look }))) continue;
      const free1 = nearest(...painted);
      if (!free1) { console.warn(`bridge crowd: no free spot for people.json[${i}]`); continue; }
      const [x, z] = free1;
      placed.push(free1);
      if (p.act === 'beast') H.popup(...donkey({ c: pick(['#8c7f74', '#77706a', '#9a6f52']), sack: rnd() < 0.8, flip: rnd() < 0.5, ...p.look }), { x, z, edge: 0.06 });
      else if (p.act === 'sedan') H.popup(...sedan(), { x, z, edge: 0.06 });
      else if (p.act === 'carry' || p.act === 'shoulder') carrier({ x, z }, p.look);
      else if (p.act === 'rider' || p.act === 'horse') K.person(p.act, { x, z }, p.look);
      else if (p.act === 'ride') H.popup(...donkey({ sack: false, rider: { pose: 'fold', top: C.ochre, hat: 'straw', ...K.dress(p.look || {}) } }), { x, z, edge: 0.06 });
      else folk(POSE[p.act] || 'fold', { x, z, solid: 0 }, { back: rnd() < 0.14, ...p.look });
    }
    function bridgeLocal(x, z) { const dx = x - bx, dz = z - bz; return [Math.cos(BYAW) * dx - Math.sin(BYAW) * dz, Math.sin(BYAW) * dx + Math.cos(BYAW) * dz]; }

    yield;
    // the crew: the 19 the painting shows (people.json, crew), bow to stern as painted; five on the cabin roofs
    const roofAt = (x, i) => { const g = new H.THREE.Group(); g.position.set(x, CABINS[i].wh + CABINS[i].rh, 0.4); deck.add(g); return g; };
    const crew = [], roofers = [];
    for (const [x, z, pose, flip] of [[-8.9, -1.1, 'shout', true], [-8.2, 0.9, 'point', true], [-7.0, -1.6, 'point', true], [-6.0, -2.2, 'point', true], [-5.7, 1.6, 'reach', true], [-4.1, 2.3, 'reach', true], [-2.4, 2.35, 'fold', false],
      [-3.4, -2.2, 'pole', true], [-1.9, -2.2, 'shout', true], [-0.4, -2.1, 'haul', true], [-0.9, 2.4, 'fold', true], [0.7, 2.4, 'reach', false], [-3.9, -1.1, 'point', true], [2.6, 2.35, 'fold', false], [8.0, 2.35, 'pole', false]])
      { crew.push(folk(pose, onShip({ x, z, yaw: -SYAW + (rnd() - 0.5) * 0.3 }), { flip })); yield; }
    for (const [x, i, flip] of [[2.4, 0, true], [5.6, 1, true], [7.1, 1, false], [8.5, 1, true]]) roofers.push(folk('haul', { parent: roofAt(x, i), yaw: -SYAW + (rnd() - 0.5) * 0.3, order: SO + 2 + rnd() }, { flip }));
    yield;
    // what is stowed on the cabin roofs
    for (const [x, i, k] of [[-1.6, 0, 'mats'], [0.2, 0, 'coil'], [2.9, 0, 'planks'], [6.2, 1, 'coil'], [7.9, 1, 'sacks']]) { const [pts, m] = stamp(`gear-${k}`, GEAR[k]); H.popup(pts, null, { materials: m, parent: roofAt(x, i), yaw: -SYAW, edge: 0.06, order: SO + 1.9 }); }
    yield;
    // a boat lies beyond the arch with two leaning on its rail (seen through the opening from a low view)
    { const [x, z] = onBridge(9.4, -7.4), b = paintedBoat(H, B, H.cardOpts(x, z), { L: 9, beam: 2.8, h: 1.1, c: mix(C.wood, C.ochre, 0.3), sternRise: 1, bowRise: 0.7, cabins: [{ x: 1.4, w: 4, wh: 1.5, rh: 0.6 }], cargo: 2, poles: 1, sternAwning: false, rudder: false, seed: 4 }), h = H.popup(null, null, { node: b, x, z, yaw: BYAW, height: 3, self: true, level: true }), d = b.userData.deck;
      for (const [dx, pose] of [[-3.4, 'lean'], [-2.0, 'point']]) folk(pose, { parent: d, x: dx, z: 0.5, order: h.order + 2 }, { flip: true }); }

    yield;
    // ---- the street: stalls, umbrellas, tables, carts, poles ------------------------------------------------------------------
    const put = (px, py, node, o = {}) => { const [x, z] = at(px, py); return H.popup(null, null, { node: node(H.cardOpts(x, z)), x, z, height: 5, ...o }); };
    for (const [px, py, w, yaw, goods] of [[790, 262, 5.4, 0.25, true], [735, 312, 4.2, 0.2, true]]) { put(px, py, (pr) => B.stall(pr, { w, h: 4.6, goods }), { yaw }); yield; }
    // umbrellas, by the scroll px of the foot (the painted crown is ~4 units further up the sheet)
    for (const [X, Y, r, h, c] of [[13920, 895, 3.0, 4.2, C.straw], [13312, 1135, 2.3, 4.2, mix(C.straw, C.wood, 0.25)], [14250, 1185, 2.6, 4.4, C.straw], [14160, 1250, 2.2, 4.4, mix(C.straw, C.cream, 0.3)],
      [15025, 1010, 2.8, 4.2, mix(C.straw, C.cream, 0.3)], [15247, 1060, 2.0, 4.4, C.straw], [15662, 1335, 2.9, 4.2, C.straw], [14120, 560, 2.0, 4.2, C.straw]]) { K.put(X, Y, (pr) => B.umbrella(pr, { r, h, c }), { yaw: (rnd() - 0.5) * 0.4 }); yield; }
    for (const [px, py, k] of [[705, 392, 1], [925, 412, 0], [835, 556, 2], [812, 300, 0], [870, 470, 1], [760, 455, 2]]) { const [x, z] = at(px, py), [pts, m] = stamp(`goods${k}`, () => table(k, true)); H.popup(pts, null, { materials: m, x, z, edge: 0.06 }); }
    desk(K, 13312, 1140);
    // the two tall carts west of the street, the donkey roped ahead of the eastern one, the saddled horse at the shop door
    K.card(13530, 1222, wickerCart(true), { sway: 0.03 }); K.card(13968, 1135, wickerCart(), { sway: 0.03 });
    K.card(13778, 1282, haulingDonkey(), { sway: 0.06 });
    // cords and poles, traced flat in the air: [from, to] as [X, Y, h]
    { const cord = (a, b, w = 3) => [rope, [[a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], [b[0] - w, b[1], b[2]]]];
      const rope = (P) => P.fill(mix(C.wood, C.ink, 0.3)); rope.thin = true;
      traced(K, [cord([13818, 1200, 2.2], [13900, 1085, 2.6]), cord([13785, 1222, 1.8], [13912, 1100, 2.0]), cord([13950, 1268, 3.0], [14062, 1228, 3.4], 4)], { height: 4 }); }
    // the old hawker in the wide hat, a comb-like rack in one hand and a bag in the other
    { const [x, z] = K.full(13610, 1362); folk('reach', { x, z, yaw: 0, sway: 0.08, scale: 1.03 }, { flip: true, hat: 'broad', top: mix(C.cream, C.ochre, 0.35), low: C.cream });
      const [rx, rz] = K.full(13545, 1362); H.popup(rectAt(0, 0, 2.3, 1.7), (P) => { P.fill(mix(C.wood, C.ink, 0.2)); }, { x: rx, z: rz, y: 1.6, holes: Array.from({ length: 7 }, (_, i) => rectAt(-0.96 + i * 0.32, 0.08, 0.19, 1.32)) });
      const [bx2, bz2] = K.full(13650, 1364); H.popup([[-0.55, 0], [0.55, 0], [0.6, 0.9], [0.22, 1.15], [0.3, 1.7], [-0.3, 1.7], [-0.22, 1.15], [-0.6, 0.9]], (P) => { P.fill(mix(C.straw, C.wood, 0.45)); P.felt(0.5); }, { x: bx2, z: bz2 + 0.1, y: 0.7 }); }
    // the two porters stopped with their round baskets: two set down by the first, two hanging from the other's pole
    for (const [X, Y, pose, flip, top] of [[13945, 1318, 'reach', false, C.cream], [14035, 1308, 'fold', true, mix(C.cream, C.straw, 0.4)]]) { const [x, z] = K.full(X, Y); folk(pose, { x, z, yaw: 0, solid: 0 }, { flip, top }); }
    for (const [X, Y, r, h] of [[13938, 1370, 0.95, 1.5], [13984, 1332, 0.85, 1.4]]) { K.put(X, Y, (pr) => roundBasket(K, pr, { r, h }), { height: 2 }); yield; }
    { const [x, z] = K.full(14042, 1345); carrier({ x, z }, { hat: 'bun', top: 'c', low: 'b' }); yield; }
    K.card(13225, 1430, paleHorse(), { sway: 0.05 });
    yield* winehouseGate(K);

    yield;
    { const [pts, m] = stamp('vane', vane);
      for (const [X, Y] of [[13505, 1010], [14640, 1005], [14760, 95], [15465, 235]]) { const [x, z] = K.full(X, Y); H.popup(pts, null, { materials: m, x, z, edge: 0.06 }); } }
    // the drink seller's card, on a short cord from the left rim of the lower umbrella (foot 14160,1250: rim 2 out, 4 up)
    { const [x, z] = K.full(14160, 1250); H.popup([[-0.48, 0], [0.48, 0], [0.48, 1.6], [0.35, 1.6], [0.35, 1.98], [0.25, 1.98], [0.25, 1.6], [-0.48, 1.6]].map(([u, v]) => [u, v + 2.05]), (P) => { P.fill(INKWOOD); P.layer(rectAt(0, 2.17, 0.76, 1.36), C.cream); P.draw((g) => { g.fillStyle = C.ink; g.font = 'bold 100px "QM Kai"'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [ch, y] of [['飲', 3.19], ['子', 2.51]]) { g.save(); g.translate(0, y); g.scale(0.0064, -0.0064); g.fillText(ch, 0, 0); g.restore(); } }); }, { x: x - 2.2, z: z + 0.85 }); }
    // two slanted boards standing by the eating-house table, each a column of circles
    { const [x, z] = K.full(15445, 1275); for (const [dx, dz] of [[-0.4, 0.05], [0.4, -0.05]]) H.popup([[-0.75, 0], [-0.05, 0], [0.75, 2.5], [0.05, 2.5]], (P) => { P.fill(INKWOOD); P.layer([[-0.66, 0.1], [-0.13, 0.1], [0.66, 2.4], [0.13, 2.4]], mix(C.cream, C.straw, 0.25));
      P.draw((g) => { g.strokeStyle = C.ink; g.lineWidth = 0.07; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-0.27 + i * 0.18, 0.42 + i * 0.55, 0.15, 0, 7); g.stroke(); } }); }, { x: x + dx, z: z + dz }); }

    yield;
    // ---- small boats, houses, willows ------------------------------------------------------------------------------------------
    yield;
    // the far-bank shop east of the bridge: matted front and two tables
    K.put(15690, 150, (pr) => B.stall(pr, { w: 5.6, h: 4.6 }), { yaw: -0.2, height: 5 }); desk(K, 15575, 185); desk(K, 15790, 165); yield;
    for (const [X, Y, w, yaw] of [[13265, 30, 4.4, -0.2], [13590, 15, 7, -0.2], [12855, 100, 4.2, -0.2], [15480, 85, 6.4, -0.25]])
      { K.put(X, Y, (pr) => B.house(pr, { w, d: 3.6, wh: 2.8, rh: 1.8, c: pick([shade(TILE_C, -0.16), shade(TILE_C, -0.1), shade(TILE_C, -0.22)]) }), { yaw, height: 5 }); yield; }

    yield;
    // ---- far bank: the ox cart ------------------------------------------------------------------------------------------------
    { const [x, z] = K.full(15330, 135); H.popup(...oxcart({ flip: false }), { x, z, edge: 0.06 }); }

    yield;
    // ---- trees, each at a painted one ------------------------------------------------------------------------------------------
    for (const [X, Y, scale, i] of [[13160, 160, 1.15, 0], [15800, 225, 1, 0], [15965, 228, 0.95, 1]]) { K.willow(X, Y, scale, i); yield; }
    // the two soft grey-green willows above the bridge's far end, several stems each: the first tall, over the crowd's heads
    for (const [X, Y, height, ratio, seed] of [[14560, 180, 320, 2, 21], [14760, 196, 175, 1.5, 24]]) yield* willow(K, X, Y, { height, seed, tone: 'grey', girth: 0.45, ratio, limbs: 9, burls: [],
      shape: [[0, 0, 1.2], [-0.05, 0.2, 0.8], [-0.11, 0.42, 0.7]], fork: [[0.01, 0.03, 0.8], [0.1, 0.2, 0.65], [0.16, 0.4, 0.5]] });
    for (const [X, Y, scale, seed] of [[12665, 148, 0.8, 5], [12775, 152, 0.7, 6], [12600, 1465, 1.1, 7]]) { forkTree(K, X, Y, scale, seed); yield; }
    // the fan-shaped pale willows at the seam, same feet as in inn.js
    for (const [X, Y, height, seed] of [[12645, 720, 440, 41], [12640, 960, 400, 43]]) yield* willow(K, X, Y, { height, tone: 'grey', seed });
    // the big old willow at the frame's foot: a tall rough trunk, its pale broken limb, a loose fan of slim limbs
    yield* oldWillow(K, 15845, 1362);

    yield;
    // the water the big boat pushes up at its bow and along its side, and a few crests in the open river
    const wake = [];
    for (const [i, [dx, dz]] of [[-11.6, 1.2], [-12.4, -1.3], [-9.4, 3.6], [-5.2, 3.9], [-0.4, 4.1], [5.2, 4.0]].entries()) { const [pts, m] = stamp(`wave${i % 2}`, () => wave(i % 2)), c = Math.cos(SYAW), k = Math.sin(SYAW); wake.push({ h: H.popup(pts, null, { materials: m, x: shipX + dx * c + dz * k, z: shipZ - dx * k + dz * c, yaw: SYAW * (i > 1 ? 1 : 0.3), scale: 0.95 - i * 0.05, edge: 0.05, sway: 0.5 }), dx, dz, turn: i > 1 ? 1 : 0.3 }); }
    for (const [i, [px, py]] of [[1015, 345], [1130, 330], [1215, 385], [1075, 300], [1560, 385], [1650, 330]].entries()) { const [pts, m] = stamp(`wave${i % 2}`, () => wave(i % 2)), [x, z] = at(px, py); H.popup(pts, null, { materials: m, x, z, scale: 0.55 + (i % 3) * 0.08, edge: 0.05, sway: 0.5 }); }

    // ---- life --------------------------------------------------------------------------------------------------------------------
    K.onStep((t) => { ship.rotation.z = Math.sin(t * 0.9) * 0.008; });
    Object.assign(K.ref, { ship, deck, bridge, mast, crew, roofers, wavers, wake, SYAW, BYAW, HS, onBridge, bridgeLocal });
  },

  film(H, K, mode) {
    film(H, { ...K.ref, mode, painted: paintedOverlays(H),
      arm: (w) => {                                                        // pin a swinging arm at a waver's shoulder
        const [pts, m] = K.stamp(`arm${w.h.top}${w.h.flip}`, () => armUp(w.h.top, w.h.flip)), a = H.popup(pts, null, { materials: m, edge: 0.05 }), mesh = a.pivot.children[0];
        H.hinges.pop(); a.group.removeFromParent();
        mesh.position.set((w.h.flip ? 0.34 : -0.34), 2.26, 0.1); w.h.pivot.children[0].add(mesh); return mesh;
      } });
  },
};
