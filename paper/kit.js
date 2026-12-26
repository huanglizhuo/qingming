// kit.js: what the segments share: the painting-to-world map, the figures, spot placement, the ground strip and the
// viewer controls. Plain functions; one kit() per segment per harness, so a segment can be thrown away whole.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { fitShadow, paperMaterial, LIVE } from './lib/paperkit-3d.js';
import { C, builders, person, donkey, sedan, cart, oxcart, table, dining, horse, porter, poleman, horseBack } from './pieces.js';
import { commonWillow, commonBare, sheetCanvas, inkStroke, oval as dot } from './lib/willow.js';

const { shade, mix, rgba } = P2;

// ---- the painting as a map ------------------------------------------------------------------------------------------
// at(): px of the bridge crop (source/bridge.jpg) at half size -> world. full(): px of the whole scroll -> world.
export const PX = 16.5, TURN = 11.6 * Math.PI / 180, O = [1160, 290], SCROLL_W = 29587, SCROLL_H = 1400;
const ca = Math.cos(TURN), sa = Math.sin(TURN);
export const at = (px, py) => { const x = (px - O[0]) / PX, z = (py - O[1]) / PX; return [x * ca - z * sa, x * sa + z * ca]; };
export const full = (X, Y) => at((X - 12600) / 2, Y / 2);
/** world -> [X, Y] in full scroll px */
export const toPainting = (x, z) => [((x * ca + z * sa) * PX + O[0]) * 2 + 12600, ((z * ca - x * sa) * PX + O[1]) * 2];
export const inPoly = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

// ---- the water of the whole scroll, in full scroll px (the bridge page prints its own, finer river) -----------------
const bridgePx = (px, py) => [12600 + px * 2, py * 2];
export const WATER = [
  // 汴河: from the bend beside the wine shop, under the bridge, past the wharf, out at the bottom. The bend follows the
  // painted shore: its west end is sandy bank (X < 11190), the near side runs out to Y 755
  [[11625, -45], [11900, -60], [12400, 40], [12700, 250], ...[[300, 140], [620, 118], [870, 88], [1100, 58], [1280, 38], [1372, 140], [1430, 172], [1700, 160], [2300, 160]].map((p) => bridgePx(...p)),
    [17500, 450], [18400, 470], [19300, 500], [20000, 570], [21000, 620], [21400, 800], [21750, 900], [22150, 985], [22420, 1080], [22590, 1260], [22678, 1500], [22682, 1750],
    [17800, 1750], [17400, 1420], [17100, 1150], [16600, 1000],
    ...[[1700, 445], [1500, 428], [1350, 408], [1180, 418], [1040, 428], [985, 412], [945, 325], [865, 232], [765, 214], [640, 262], [440, 292], [0, 310]].map((p) => bridgePx(...p)),
    [12450, 640], [12200, 710], [11900, 755], [11700, 740], [11540, 705], [11430, 640], [11330, 612], [11260, 578], [11222, 525], [11205, 470], [11218, 415], [11200, 358],
    [11192, 338], [11248, 312], [11282, 272], [11250, 245], [11222, 218], [11262, 180], [11355, 142], [11462, 102], [11560, 34]],
  // 护城河, on both sides of the flat bridge by the gate
  [[6100, 250], [6420, 250], [6640, 330], [6800, 380], [6790, 850], [6200, 850], [6300, 500]],
  [[5900, 1280], [6750, 1280], [6900, 1700], [5800, 1700]],
  // the country stream and the pond under the bridge
  [[25960, 1140], [26250, 1090], [26750, 1050], [27300, 1060], [27750, 1075], [28150, 1125], [28550, 1165], [28950, 1140], [28720, 1070], [28560, 1000],
    [28450, 930], [28420, 860], [28500, 805], [28810, 800], [28880, 860], [29010, 905], [29080, 960], [29350, 1000], [29800, 1040], [29800, 1750],
    [27220, 1750], [27330, 1330], [27200, 1235], [26900, 1205], [26600, 1240], [26280, 1260]],
];

/**
 * The banks as they are printed and as K.wet reads them: each WATER outline with its corners rounded, then waved along
 * its length (never a ruler line) and jittered like torn paper. Seeded per outline, so every strip draws the same shore;
 * it stays within about 40 px of the outline.
 */
export const SHORE = WATER.map((poly, w) => {
  const r = P2.rng(4177 + w), n = poly.length, line = [];   // line: [x, y, how much it may wave]
  for (let i = 0; i < n; i++) {
    const a = poly[(i + n - 1) % n], b = poly[i], c = poly[(i + 1) % n];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ua = [(a[0] - b[0]) / la, (a[1] - b[1]) / la], uc = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc];
    const d = Math.min(la * 0.45, lc * 0.45, 100 / Math.max(0.01, Math.hypot(ua[0] + uc[0], ua[1] + uc[1])));   // cuts a corner by <= 25 px
    const p = [b[0] + ua[0] * d, b[1] + ua[1] * d], q = [b[0] + uc[0] * d, b[1] + uc[1] * d];
    for (let k = 0; k <= 8; k++) { const t = k / 8, m = 1 - t; line.push([0, 1].map((j) => m * m * p[j] + 2 * m * t * b[j] + t * t * q[j]).concat(0.6)); }
    const next = poly[(i + 1) % n], nn = poly[(i + 2) % n], l2 = Math.hypot(nn[0] - next[0], nn[1] - next[1]);
    const u2 = [(nn[0] - next[0]) / l2, (nn[1] - next[1]) / l2], d2 = Math.min(lc * 0.45, l2 * 0.45, 100 / Math.max(0.01, Math.hypot(u2[0] - uc[0], u2[1] - uc[1])));
    line.push([next[0] - uc[0] * d2, next[1] - uc[1] * d2, 1]);
  }
  // walk it every 6 px: a slow wave (a bend about every 110 px, turn and turn about) and the torn edge
  const out = [];
  let s = 0, k0 = 0, k1 = 90 + r() * 50, v0 = 0, v1 = 1, side = 1;
  for (let i = 0; i < line.length; i++) {
    const [x0, y0, a0] = line[i], [x1, y1, a1] = line[(i + 1) % line.length], L = Math.hypot(x1 - x0, y1 - y0);
    if (!L) continue;
    const m = Math.ceil(L / 6), nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
    for (let k = 0; k < m; k++, s += L / m) {
      while (s > k1) { side = -side; k0 = k1; k1 += 90 + r() * 60; v0 = v1; v1 = side * (0.45 + r() * 0.55); }
      const t = k / m, e = (1 - Math.cos(Math.PI * (s - k0) / (k1 - k0))) / 2;
      const off = (v0 + (v1 - v0) * e) * 24 * (a0 + (a1 - a0) * t) + (r() - 0.5) * 5;
      out.push([x0 + (x1 - x0) * t + nx * off, y0 + (y1 - y0) * t + ny * off]);
    }
  }
  return out;
});

// ---- the look, shared by every page ----------------------------------------------------------------------------------
export const LIGHT = { key: '#fff1de', leak: '#7a5a42', ground: '#a89a84' };
export const LENS = { tint: [0.985, 0.995, 1.03], saturation: 0.76, greenDesat: 0.08, contrast: 1.08, exposure: 1.1, focusBand: 0.42, haze: '#cdbf9f', hazeStart: 62, hazeEnd: 120 };

export const TOPS = [C.blue, C.ochre, C.cream, C.green, C.tile, mix(C.blue, C.cream, 0.4), shade(C.ochre, 0.25), shade(C.blue, -0.25)];
const LOWS = [C.cream, C.plaster, C.blue, C.ochre, C.cream], HATS = ['cloth', 'cloth', 'cloth', 'bun', 'straw', 'cloth'];
// act in people.json -> pose of the print
export const POSE = { stand: 'fold', talk: 'shout', walk: 'walk', lean: 'lean', rest: 'rest', point: 'point', shout: 'shout', pull: 'haul', push: 'reach', offer: 'reach', carry: 'carry', sit: 'sit', eat: 'eat', squat: 'squat', bend: 'bend', hook: 'pole' };
const COATS = ['#8c7f74', '#77706a', '#9a6f52'], HORSES = ['#7d5c47', '#c9b79a', '#55463d'];
// colour names a people json may use for a look's top / low
const TINT = { b: C.blue, o: C.ochre, c: C.cream, g: C.green, t: C.tile, r: '#96604e' };
/** the fields of a look that are set, colour names resolved; a long robe given one colour is that colour to the hem */
const dress = (look) => {
  const o = {};
  for (const f of ['long', 'hat', 'top', 'low', 'child', 'belt']) if (look[f] != null) o[f] = look[f];
  if (typeof look.kind === 'string') o.kind = look.kind;                  // what hangs from a shoulder pole
  for (const f of ['top', 'low', 'belt']) if (o[f]) o[f] = TINT[o[f]] || o[f];
  if (o.long && o.top && !o.low) o.low = o.top;
  return o;
};

// ?seg and ?scroll, as against the bridge's own page (/ and ?film), which turns and stamps its cards as it was made
const travelling = /[?&](seg|scroll|tour|cinema)\b/.test(location.search);
// ?tour drops and rebuilds parts and must get the same frames: stamps live and die with their part (a cached one would skip the draws from K.rnd)
const tour = /[?&](tour|cinema)\b/.test(location.search);
P2.INK.tight = true;   // every page: it halves the build, and a print stays within 3/255 of the full-sheet one
const STAMPS = new Map();

/** The harness turns a loose card to face the HOME camera; ours travels sideways, so a card 60 units from home showed
 *  its edge. While popup runs, the camera's x is held within NEAR_X of the piece's. Once per harness. */
const NEAR_X = 15;
function turnNear(H) {
  if (H.turnsNear) return;
  const popup = H.popup, eye = H.camera.position; H.turnsNear = true;
  H.popup = (pts, paint, o = {}) => {
    // a crossed pair is passed on both sides: a world turn of 45 deg keeps both planes furthest from edge-on
    if (o.cross && o.yaw == null && !o.node && !o.parent) o = { ...o, yaw: Math.PI / 4 };
    const x = eye.x, at = o.x ?? 0;
    eye.x = Math.min(at + NEAR_X, Math.max(at - NEAR_X, x));
    try { return popup(pts, paint, o); } finally { eye.x = x; }
  };
}

/**
 * The kit of one segment in one harness. seed: the segment's random stream (all randomness goes through K.rnd).
 * film: the ?film value (null when not filming). data: what the segment's loader fetched (data.people).
 */
export function kit(H, { seed = 11, film = null, data = {} } = {}) {
  if (travelling) turnNear(H);
  const B = builders(H), rnd = P2.rng(seed), pick = (a) => a[Math.floor(rnd() * a.length)];
  const K = { H, THREE, P2, B, C, rnd, pick, film, data, at, full, ref: {}, steps: [], dress };

  /** a step hook that goes when the segment goes */
  // segments' movers run on the motion clock: it stands still when motion is off (they stop and go on without a jump),
  // while dt stays real so that what follows a hinge still follows it
  K.onStep = (fn) => { const f = (_, dt) => fn(LIVE.t.value, dt); K.steps.push(f); H.onStep(f); };
  K.dispose = () => { for (const fn of K.steps) { const i = H.stepHooks.indexOf(fn); if (i >= 0) H.stepHooks.splice(i, 1); } K.steps.length = 0; };

  // ---- prints ----------------------------------------------------------------------------------------------------
  // kept for the life of the page, so the same art in two parts, or in a part built again, is one print. The kit's own
  // pieces are keyed 'kit/', a segment's under its seed (two segments may use one key for different art)
  const stamps = travelling && !tour ? STAMPS : new Map();
  const once = (id, make, o = {}) => {
    if (!stamps.has(id)) {
      const [pts, paint] = make(), materials = H.printed(pts, paint, { res: 1.15, ...o });
      if (!tour) for (const m of materials) { m.kept = true; if (m.map !== H.paper.map) m.map.userData.kept = true; }   // disposeObject leaves them
      stamps.set(id, [pts, materials]);
    }
    return stamps.get(id);
  };
  const card = ([pts, materials], o) => H.popup(pts, null, { materials, edge: 0.06, ...o });
  /** print once, stamp many: [pts, materials] for popup(pts, null, { materials }) */
  const stamp = K.stamp = (key, make, o) => once(`${seed}/${key}`, make, o);
  /** a stamped card standing at world x, z (or o.parent) */
  K.prop = (key, make, o = {}, res) => card(stamp(key, make, res), o);
  const prop = (key, make, o = {}, res) => card(once(`kit/${key}`, make, res), o);

  /** a figure in pose `pose`; look: { flip, half, back, noArm, long, hat, top, low, child } */
  const folk = K.folk = (pose, o, look = {}) => {
    const flip = look.flip ?? rnd() < 0.5, half = !!look.half, back = !!look.back;
    const k = Math.floor(rnd() * 5), noArm = !!look.noArm, i = (['fold', 'walk', 'point', 'wave', 'shout', 'lean', 'reach', 'pole', 'haul', 'carry', 'sit', 'eat', 'squat', 'rest', 'bend'].indexOf(pose) * 3 + k * 5 + (look.back ? 2 : 0) + (flip ? 3 : 0)) % 40;
    const L = { pose, top: TOPS[i % 8], low: LOWS[i % 5], hat: HATS[(k * 5 + pose.length + (flip ? 3 : 0)) % 6], long: pose === 'fold' && k < 2, belt: k === 1 ? C.red : C.ink, kind: k % 2, flip, half, back, noArm };
    const set = dress(look), own = Object.keys(set).length;
    Object.assign(L, set);
    if (L.top === L.low && !(L.long && own)) L.low = C.blue === L.top ? C.cream : C.blue;
    const print = once(`kit/${[pose, k, flip, half, back, noArm].join()}${own ? JSON.stringify(set) : ''}`, () => person(L));
    return Object.assign(card(print, { sway: 0.12, scale: 0.94 + rnd() * 0.12, ...o }), { flip, top: L.top });
  };

  /**
   * one figure of any act at o = popup options. Acts: the POSE names, and 'beast' (laden donkey), 'ride' (donkey and
   * rider), 'horse' (saddled, look.rider: true or a look for a rider), 'rider' (horse and rider in the given look),
   * 'horseback' (horse from behind, look.rider for a rider), 'sedan', 'cart', 'oxcart', 'sack' (porter with a sack),
   * 'shoulder' (walking with a shoulder pole). look: { flip, back, long, hat, top, low, child, rider }
   */
  K.person = (act, o, look = {}) => {
    const flip = look.flip ?? rnd() < 0.5, card = (p) => H.popup(...p, { edge: 0.06, ...o });
    if (act === 'beast') return card(donkey({ c: look.coat || pick(COATS), sack: look.sack ?? rnd() < 0.8, flip, down: look.down, belly: look.belly, wicker: look.wicker }));
    if (act === 'ride') return card(donkey({ c: look.coat || pick(COATS), sack: false, rider: { pose: 'fold', top: pick([C.blue, C.ochre]), hat: 'straw', ...dress(look) }, flip }));
    const mount = (dflt, set) => ({ pose: 'fold', ...dflt, ...dress(set) });
    if (act === 'horse') return card(horse({ c: look.coat || pick(HORSES), rider: look.rider ? mount({ top: pick([C.blue, C.cream]), long: true }, look.rider === true ? {} : look.rider) : null, flip }));
    if (act === 'rider' || act === 'horseback') {
      const c = look.coat || pick(HORSES), r = typeof look.rider === 'object' ? look.rider : look;
      const rider = act === 'rider' || look.rider ? mount({ top: pick([C.blue, C.cream]), long: true }, r) : null;
      return prop(`${act}${c}${flip}${JSON.stringify(rider)}`, () => (act === 'rider' ? horse : horseBack)({ c, rider, flip }), { sway: 0.08, ...o });
    }
    if (act === 'sedan') return card(sedan());
    if (act === 'cart') return card(cart({ flip }));
    if (act === 'oxcart') return card(oxcart({ flip }));
    if (act === 'sack' || act === 'shoulder') { const top = dress(look).top || pick([C.ochre, C.blue, C.cream, C.tile]); return prop(`${act}${top}${flip}`, () => (act === 'sack' ? porter : poleman)({ top, flip }), { sway: 0.12, scale: 0.94 + rnd() * 0.12, ...o }); }
    return folk(POSE[act] || 'fold', o, { ...look, flip });
  };

  // ---- ground taken: what the figures step round, in world units ----------------------------------------------------
  const taken = K.taken = [];
  const water = SHORE.map((w) => w.map((p) => full(...p)));
  K.wet = (x, z) => water.some((w) => inPoly(w, x, z));
  // a patch of earth and grass under a trunk or a reed clump: lobed, thinning outward, so it runs out into the page
  const earths = [];                                  // four prints shared by every patch of the part
  K.earth = (X, Y, seed) => {
    const map = earths[seed % 4] ||= new THREE.CanvasTexture(sheetCanvas([-150, 150, -85, 85], 1.3, (g) => {
      const r = P2.rng(seed), at = (f) => { const a = r() * 6.283, k = f * (1 + 0.3 * Math.sin(a * 3 + seed) + 0.22 * Math.sin(a * 5 + 2 * seed)); return [Math.cos(a) * k * 90, Math.sin(a) * k * 50]; };
      for (let i = 0; i < 600; i++) { const f = Math.pow(r(), 0.7) * 1.12, [x, y] = at(f);
        dot(g, x, y, (3 + r() * 9) * (1.3 - f * 0.6), (2 + r() * 5) * (1.3 - f * 0.6), ['#8a7750', '#9c8a62', '#7d7449', '#b09c72'][i % 4] + (f < 0.45 ? '70' : f < 0.75 ? '48' : '26'), r() * 3); }
      for (let i = 0; i < 130; i++) { const [x, y] = at(r() * r() * 1.5); inkStroke(g, [[x, y], [x + (r() - 0.5) * 8, y + 4 + r() * 9]], 2, 0.8, i % 3 ? '#655f36' : '#4b3d28'); }
    }));
    map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(300 / 38, 170 / 38), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.receiveShadow = true;
    const node = new THREE.Group(); node.add(m); const [x, z] = K.full(X, Y);
    H.popup(null, null, { node, x, z, self: true, level: true, sway: 0 });
  };
  K.free = (x, z, r = 1.15) => !K.wet(x, z) && !taken.some(([a, b]) => Math.hypot(a - x, (b - z) * 1.4) < r);
  K.claim = (x, z) => taken.push([x, z]);
  /** take a w x d rectangle (a house, an eating house) so no one is placed in it */
  K.claimArea = (x, z, w, d) => { for (let u = -w / 2; u <= w / 2; u += 1) for (let v = -d / 2; v <= d / 2; v += 1.2) taken.push([x + u, z + v]); };

  /**
   * the figures of a people json: [{ act, u, v, back, flip, kind }], u, v = full scroll px of the HEAD; the feet go
   * `drop` px lower. A spot in water or on top of another is nudged; if no nudge is free the figure is left out.
   * Returns { handles, dropped }.
   */
  K.people = (list = data.people || [], { drop = 95, space = 1.15, skip = null } = {}) => {
    const handles = []; let dropped = 0;
    for (const p of list) {
      const [x0, z0] = full(p.u, p.v + (p.drop ?? drop));
      const spot = [[0, 0], [1.2, 0], [-1.2, 0], [0, 1], [0, -1]].map(([a, b]) => [x0 + a, z0 + b]).find(([x, z]) => K.free(x, z, space) && !skip?.(x, z, p));
      if (!spot) { dropped++; continue; }
      const [x, z] = spot; K.claim(x, z);
      handles.push(Object.assign(K.person(p.act, { x, z, solid: 0, ...(p.scale != null && { scale: p.scale }), ...(p.yaw != null && { yaw: p.yaw }) }, { flip: p.flip, back: p.back, rider: p.kind === 1, ...p.look }), { data: p }));
    }
    return { handles, dropped };
  };

  // ---- spots given in full scroll px ---------------------------------------------------------------------------------
  /** a construction at a painted spot: node is (cardOpts) => Group, e.g. (pr) => B.house(pr, { w: 9 }) */
  K.put = (X, Y, node, o = {}) => { const [x, z] = full(X, Y); return H.popup(null, null, { node: node(H.cardOpts(x, z)), x, z, height: 5, ...o }); };
  /** a card from pieces.js ([pts, paint]) at a painted spot */
  K.card = (X, Y, piece, o = {}) => { const [x, z] = full(X, Y); return H.popup(...piece, { x, z, edge: 0.06, ...o }); };
  K.stall = (X, Y, { w = 5, yaw = 0.15, goods = false } = {}) => { const [x, z] = full(X, Y); K.claimArea(x, z, w, 2); return K.put(X, Y, (pr) => B.stall(pr, { w, goods }), { yaw }); };
  K.umbrella = (X, Y, { r = 2.4, c = C.straw, h, yaw = (rnd() - 0.5) * 0.4 } = {}) => K.put(X, Y, (pr) => B.umbrella(pr, { r, c, h }), { yaw });
  K.table = (X, Y, k = 0, goods = false) => { const [x, z] = full(X, Y); K.claim(x, z); return prop(`table${k}${goods}`, () => table(k, goods), { x, z }); };
  // bare trees and willows (X, Y, scale, k): the shared printed prints of lib/willow.js
  K.bareTree = (X, Y, scale = 1, k = Math.floor(rnd() * 3)) => commonBare(K, X, Y, scale, k);
  K.willow = (X, Y, scale = 1, k = Math.floor(rnd() * 3)) => commonWillow(K, 'willow', X, Y, scale, k);
  K.pollard = (X, Y, scale = 1, k = Math.floor(rnd() * 3)) => commonWillow(K, 'pollard', X, Y, scale, k);

  /** an open-fronted eating house at world x, z with tables [[u, v]] (its own frame) and three diners at each */
  K.eatery = ([x, z], yaw, o, tables) => {
    const c = Math.cos(yaw), k = Math.sin(yaw), world = (u, v) => [x + u * c + v * k, z - u * k + v * c];
    H.popup(null, null, { node: B.eatery(H.cardOpts(x, z), o), x, z, yaw, height: 6 });
    for (const [i, [u, v]] of tables.entries()) {
      const sitter = (du, dv, pose, look) => { const [wx, wz] = world(u + du, v + dv); folk(pose, { x: wx, z: wz, yaw: yaw + (rnd() - 0.5) * 0.2 }, look); };
      sitter(-0.8, -0.8, i % 2 ? 'sit' : 'eat', { flip: false }); sitter(0.85, -0.75, 'eat', { flip: true }); sitter((i % 2 ? -1 : 1) * 1.75, 0.5, 'sit', { flip: i % 2 === 0, back: true });
      const [wx, wz] = world(u, v); prop(`dining${i % 2}`, () => dining(i % 2), { x: wx, z: wz, yaw });
    }
  };
  return K;
}

// ---- the ground strip of one segment ---------------------------------------------------------------------------------
export const OVERLAP = 400;                      // full px a strip (and its art) reaches into its neighbours
const load = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error(`no image ${src}`)); i.src = src; });
/** the art and people of a segment (fetched before it is built) */
export async function loadSegment(s, { art: wantArt = true } = {}) {
  const [art, people] = await Promise.all([wantArt ? load(`./assets/ground/${s.id}.jpg`).then(createImageBitmap) : null, s.people ? fetch(s.people).then((r) => r.json()) : []]);
  return { art, people };
}
/** the plain page under and beyond the strips; make one per harness */
export function beyond(H) {
  const farMap = H.paper.map.clone(); farMap.repeat.set(160, 160); farMap.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2400, 800).rotateX(-Math.PI / 2), paperMaterial({ color: C.page, map: farMap }));
  m.position.y = -0.02; m.receiveShadow = true; H.scene.add(m);
}
/**
 * The segment's piece of the page: washes, the evened-out painting, the water, faded out over OVERLAP px past both
 * ends so the next strip (same art, same water) takes over without a join. It is cut into tiles of at most TILE px,
 * so no one frame draws or uploads the whole of it: groundTiles() yields one mesh a tile (not yet in the scene),
 * groundStrip() returns them all in a group.
 */
const TILE = [720, 1000];
export function groundStrip(H, s, art, o) { return new THREE.Group().add(...groundTiles(H, s, art, o)); }
export function* groundTiles(H, s, art, { ppu = 30, index = 0 } = {}) {
  const [x0, x1] = s.x, X0 = x0 - OVERLAP, X1 = x1 + OVERLAP, Y0 = -800, Y1 = 2200, k = Math.min(ppu / 33, 6000 / (X1 - X0));
  const W = Math.round((X1 - X0) * k), Hpx = Math.round((Y1 - Y0) * k), nx = Math.ceil(W / TILE[0]), ny = Math.ceil(Hpx / TILE[1]);
  for (let n = 0; n < nx * ny; n++) {
  const ox = Math.round((n % nx) * W / nx), oy = Math.round(Math.floor(n / nx) * Hpx / ny);
  const cv = document.createElement('canvas'); cv.width = Math.round((n % nx + 1) * W / nx) - ox; cv.height = Math.round((Math.floor(n / nx) + 1) * Hpx / ny) - oy;
  const g = cv.getContext('2d'); g.fillStyle = C.page; g.fillRect(0, 0, cv.width, cv.height);
  g.translate(-ox, -oy); g.scale(k, k); g.translate(-X0, -Y0);             // from here on: full scroll px
  // washes, seeded by the place in the painting, so two strips agree where they meet
  for (let i = Math.floor(X0 / 600) - 1; i <= X1 / 600 + 1; i++) for (let j = -3; j < 5; j++) {
    const r = P2.rng(7919 + i * 131 + j);
    for (let n = 0; n < 3; n++) {
      const x = (i + r()) * 600, y = (j + r()) * 500, R = 150 + r() * 450, col = ['#cdbb98', '#d8cdb4', '#b9b79c'][n];
      const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, rgba(col, 0.34)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    }
  }
  const A0 = Math.max(0, x0 - OVERLAP), A1 = Math.min(SCROLL_W, x1 + OVERLAP);
  g.globalCompositeOperation = 'darken';            // the art's pale silk and faded edges leave the washes: no edge of its own
  g.drawImage(art, A0, 0, A1 - A0, SCROLL_H);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = rgba(C.page, 0.16); g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  SHORE.forEach((poly, w) => {
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
    if (bx1 < X0 || bx0 > X1) return;
    g.save(); g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = 'rgba(143,169,171,0.62)'; g.fill(); g.lineJoin = 'round';
    g.strokeStyle = 'rgba(244,234,208,0.32)'; g.lineWidth = 22; g.stroke(); g.strokeStyle = 'rgba(244,234,208,0.8)'; g.lineWidth = 9; g.stroke(); g.clip();   // the torn paper's pale fibres
    g.lineCap = 'round';
    const r = P2.rng(31 + w), N = Math.round((bx1 - bx0) * (by1 - by0) / 4200);   // 网巾水纹: long combed waves
    for (let i = 0; i < N; i++) {
      const x = bx0 + r() * (bx1 - bx0), y = by0 + r() * (by1 - by0), l = 23 + r() * 50, a = TURN + 0.2 + (r() - 0.5) * 0.2, pale = r() < 0.55;
      if (x < X0 - 80 || x > X1 + 80) continue;
      g.strokeStyle = pale ? 'rgba(240,233,212,0.8)' : 'rgba(74,104,112,0.5)'; g.lineWidth = pale ? 4 : 3;
      g.save(); g.translate(x, y); g.rotate(a - TURN); g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l / 2, -14, 0, 0); g.quadraticCurveTo(l / 2, 12, l, 0); g.stroke(); g.restore();
    }
    g.restore();
  });
  g.setTransform(1, 0, 0, 1, -ox, -oy);                 // strip px
  g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(H.paper.sheet, 'repeat'); g.fillRect(0, 0, W, Hpx);
  g.globalCompositeOperation = 'destination-in';
  const mask = (gr, stops) => { for (const [t, a] of stops) gr.addColorStop(t, `rgba(0,0,0,${a})`); g.fillStyle = gr; g.fillRect(0, 0, W, Hpx); };
  const fx = OVERLAP / (X1 - X0);
  mask(g.createLinearGradient(0, 0, W, 0), [[0, 0], [fx, 1], [1 - fx, 1], [1, 0]]);
  mask(g.createLinearGradient(0, 0, 0, Hpx), [[0, 0], [0.16, 1], [0.84, 1], [1, 0]]);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = H.renderer.capabilities.getMaxAnisotropy();
  const normalMap = H.paper.normalMap.clone(), mat = paperMaterial({ map: tex, normalMap, normalScale: 0.9 });
  normalMap.repeat.set((X1 - X0) / 33 / 5, (Y1 - Y0) / 33 / 5); normalMap.needsUpdate = true;
  mat.transparent = true; mat.depthWrite = false;
  // the tile's place on the strip, 0..1 (v up): its uv stay the strip's, so the paper's grain runs through the joints
  const u0 = ox / W, u1 = (ox + cv.width) / W, v0 = 1 - (oy + cv.height) / Hpx, v1 = 1 - oy / Hpx, sw = (X1 - X0) / 33, sd = (Y1 - Y0) / 33;
  const geo = new THREE.PlaneGeometry(sw * (u1 - u0), sd * (v1 - v0)), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0);
  tex.repeat.set(1 / (u1 - u0), 1 / (v1 - v0)); tex.offset.set(-u0 / (u1 - u0), -v0 / (v1 - v0));
  const mesh = new THREE.Mesh(geo.rotateX(-Math.PI / 2), mat);
  const [cx, cz] = full(X0 + (X1 - X0) * (u0 + u1) / 2, Y0 + (Y1 - Y0) * (1 - (v0 + v1) / 2));
  mesh.position.set(cx, 0.001 + (index % 2) * 0.002, cz); mesh.rotation.y = -TURN; mesh.receiveShadow = true; mesh.renderOrder = index - 20;
  yield mesh;
  }
}

/** free what an object holds; the paper stock every card shares stays */
export function disposeObject(H, root) {
  const shared = new Set([H.paper.map, H.paper.normalMap]);
  root.removeFromParent();
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material, o.customDepthMaterial].flat()) {
      if (!m || m.kept) continue;                    // kept: a stamp, shared with other parts
      for (const t of [m.map, m.emissiveMap, m.normalMap, m.alphaMap]) if (t && !shared.has(t) && !t.userData.kept) t.dispose();
      m.dispose();
    }
  });
}

// ---- viewer controls (live page only; captures and films never touch them) -------------------------------------------
// left drag: turn | right drag or arrows / WASD: travel | wheel: nearer, farther | double click: back
// touch: one finger turns, two fingers travel and pinch. A click or tap does nothing: folding is ui.js's button
/** focus: the array given to createHarness (moved with the view). Limits in world units from the first view; slope: the
 *  strip's rise in z per unit of x, so travel stays on the slanted page. */
export function viewer(H, focus, { near: NEAREST = 30, far: FARTHEST = 70, slack: SLACK = [6, 3], west: WEST = 0, east: EAST = 0, south: SOUTH = 7, north: NORTH = 0, slope = 0 } = {}) {
  const { view, target, camera } = H, el = H.renderer.domElement, rad = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const home = { x: target.x, z: target.z, dist: view.dist, yaw: view.yaw, pitch: view.pitch }, focus0 = [...focus], goal = { x: home.x, z: home.z, dist: home.dist };
  const KEYS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };
  const keys = new Set(), lit0 = H.lights.key.target.position.clone(), lit = lit0.clone(), want = lit0.clone();   // where the shadow map is centred
  let used = false, drag = null;
  const hold = () => {                                                  // never past the built world: the nearer the lens, the farther it may travel
    goal.dist = clamp(goal.dist, NEAREST, FARTHEST);
    const near = home.dist - goal.dist, half = Math.tan(view.fov / 2 * rad), lx = Math.max(0, near * half * 16 / 9 + SLACK[0]), lz = Math.max(0, near * half / Math.sin(home.pitch * rad) + SLACK[1]);
    goal.x = clamp(goal.x, home.x - lx - WEST, home.x + lx + EAST);
    const mid = home.z + (goal.x - home.x) * slope; goal.z = clamp(goal.z, mid - lz - NORTH, mid + lz + SOUTH);
  };
  const travel = (r, u) => { const c = Math.cos(view.yaw * rad), s = Math.sin(view.yaw * rad); used = true; goal.x += r * c - u * s; goal.z += -r * s - u * c + (r * c - u * s) * slope; hold(); };
  const back = () => { Object.assign(goal, { x: home.x, z: home.z, dist: home.dist }); view.tyaw = home.yaw; view.tpitch = home.pitch; };

  let pinch = null;
  const fingers = new Map(), panBy = (dx, dy) => { const k = 2 * view.dist * Math.tan(camera.fov / 2 * rad) / el.clientHeight; travel(-dx * k, dy * k / Math.sin(view.pitch * rad)); };
  el.style.touchAction = 'none';
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('pointerdown', (e) => {                              // capture phase: the harness's own drag stays out of it
    if (e.target !== el) return;
    e.stopPropagation(); H.sound.unlock();
    if (e.pointerType === 'touch') { fingers.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); }
    if (e.button > 2 || drag) return;
    drag = { id: e.pointerId, pan: e.button !== 0 || e.ctrlKey, x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId);
  }, true);
  addEventListener('pointermove', (e) => {
    if (fingers.size > 1 && fingers.has(e.pointerId)) {                 // two fingers: their middle travels, their spread is the lens's distance
      const mid = () => { const [a, b] = [...fingers.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) || 1]; };
      const was = mid(); fingers.set(e.pointerId, [e.clientX, e.clientY]); const is = mid();
      pinch ??= goal.dist * was[2]; goal.dist = pinch / is[2]; used = true; panBy(is[0] - was[0], is[1] - was[1]); return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (drag.pan) panBy(dx, dy);
    else { view.tyaw = clamp(view.tyaw - dx * 0.15, -12, 12); view.tpitch = clamp(view.tpitch + dy * 0.12, 40, 55); }
  });
  addEventListener('pointerup', (e) => {
    const two = fingers.size > 1; fingers.delete(e.pointerId); pinch = null;
    if (two || drag?.id === e.pointerId) drag = null;                   // one finger left of two does not take over
  });
  el.addEventListener('dblclick', back);
  addEventListener('pointercancel', () => { drag = null; fingers.clear(); });
  el.addEventListener('wheel', (e) => { e.preventDefault(); used = true; goal.dist *= Math.exp(clamp(e.deltaY * (e.deltaMode ? 16 : 1), -120, 120) * (e.ctrlKey ? 0.008 : 0.0015)); hold(); }, { passive: false });
  addEventListener('keydown', (e) => { if (KEYS[e.code] && !e.metaKey && !e.ctrlKey && !e.altKey) { keys.add(e.code); e.preventDefault(); } });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); drag = null; fingers.clear(); });

  H.onStep((t, dt) => {
    for (const k of keys) travel(KEYS[k][0] * view.dist * 0.3 * dt, KEYS[k][1] * view.dist * 0.3 * dt);
    if (!used) return;
    const e = 1 - Math.exp(-dt * 8);
    target.x += (goal.x - target.x) * e; target.z += (goal.z - target.z) * e; view.dist += (goal.dist - view.dist) * e;
    focus[0] = focus0[0] + target.x - home.x; focus[2] = focus0[2] + target.z - home.z;
    want.set(lit0.x + target.x - home.x, lit0.y, lit0.z + target.z - home.z);
    if (want.distanceTo(lit) > 2) fitShadow(H.lights, lit.copy(want));   // the shadow map follows the view
  });
  H.onRestart(() => { used = false; Object.assign(goal, { x: home.x, z: home.z, dist: home.dist }); focus.splice(0, 3, ...focus0); if (!lit.equals(lit0)) fitShadow(H.lights, lit.copy(lit0)); });
}

/** the 10 s clip a segment gets until it writes its own: flat page, rise right to left, a slow push in */
export function defaultFilm(H) {
  const { view, target } = H, T = target.clone(), lit = T.clone().setX(1e9);
  const ease = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
  H.setCameraController((t, dt, c) => {
    const p = view.pitch * Math.PI / 180, d = view.dist * (1.06 - 0.14 * ease(t / 10));
    c.target.set(T.x + 4 - 8 * ease(t / 10), T.y, T.z - 0.8 + 1.6 * ease(t / 10));
    c.camera.position.set(c.target.x, c.target.y + Math.sin(p) * d, c.target.z + Math.cos(p) * d); c.camera.lookAt(c.target); c.setFocus(c.target.x, c.target.y, c.target.z);
    if (lit.distanceTo(c.target) > 2) fitShadow(c.lights, lit.copy(c.target));
  });
  H.onRestart(() => lit.set(1e9, 0, 0));
  H.cue(0.5, () => { const xs = H.hinges.map((h) => h.x), hi = Math.max(...xs), lo = Math.min(...xs); for (const h of H.hinges) H.fold(h, true, (hi - h.x) / (hi - lo || 1) * 4 + h.jit * 6); });
}
