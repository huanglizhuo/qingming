// The painted 汴河 boat: a full hull in plank strakes with nail rows, raised overhanging stern, lattice-window cabins,
// sectioned mat roofs with cargo and poles on them, side and stern awnings, a big rudder and a bipod mast. One builder,
// same contract as B.boat: userData.deck / userData.spot(u, v) / userData.follow(p). Units: 1 = 33 painting px.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { boxFold, makeCard } from 'papercraft/lib/paperkit-3d.js';
import { C } from '../pieces.js';

const { shade, mix, draw2: D } = P2;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rect = (x, y, w, h) => P2.shape.rect(w, h).map(([a, b]) => [a + x, b + y]);
const oval = (x, y, rx, ry, n = 18) => Array.from({ length: n }, (_, i) => [x + rx * Math.cos(i / n * Math.PI * 2), y + ry * Math.sin(i / n * Math.PI * 2)]);
const G = () => new THREE.Group();

/** deck and roof cargo, [pts, paint] each: stamp them with K.prop, or let paintedBoat place them */
// mats and awnings are painted a dark grey-brown, not yellow: one base tone for all of them
const MAT = mix(C.straw, C.tile, 0.45);

export const GEAR = {
  barrel: () => [[[-0.5, 0], [0.5, 0], [0.66, 0.7], [0.5, 1.4], [-0.5, 1.4], [-0.66, 0.7]], (P) => { P.fill(C.wood); P.felt(0.6); for (const x of [-0.36, 0, 0.36]) P.layer(rect(x, 0.05, 0.26, 1.3), shade(C.wood, 0.14)); for (const y of [0.2, 1.05]) P.layer(rect(0, y, 1.4, 0.16), C.ink); }],
  coil: () => [oval(0, 0.55, 0.95, 0.55), (P) => { P.fill(shade(C.straw, -0.3)); P.felt(0.6); for (const [r, s] of [[0.78, 0.05], [0.55, -0.35], [0.34, 0.08], [0.14, -0.4]]) P.layer(oval(0, 0.55, r, r * 0.56), shade(C.straw, s)); }],
  basket: () => [[[-0.5, 0], [0.5, 0], [0.75, 0.95], [0.4, 1.3], [-0.4, 1.3], [-0.75, 0.95]], (P) => { P.fill(shade(C.straw, -0.2)); P.felt(0.6); for (let y = 0.1; y < 0.9; y += 0.24) P.layer(rect(0, y, 1.4, 0.11), shade(C.straw, 0.08)); P.layer(oval(0, 1.02, 0.62, 0.22), shade(C.cream, -0.1)); }],
  sacks: () => [[[-1.3, 0], [1.3, 0], [1.4, 0.55], [0.8, 0.8], [0.6, 1.35], [-0.1, 1.45], [-0.6, 0.85], [-1.35, 0.7]], (P) => { P.fill(shade(C.cream, -0.16)); P.felt(); for (const [x, y] of [[-0.7, 0.35], [0.65, 0.35], [0, 1.0]]) { P.layer(oval(x, y, 0.68, 0.38), C.cream); P.layer(rect(x, y - 0.34, 0.12, 0.68), shade(C.ochre, -0.2)); } }],
  mats: () => [[[-1.4, 0], [1.4, 0], [1.55, 0.35], [1.4, 0.7], [-1.4, 0.7], [-1.55, 0.35]], (P) => { P.fill(shade(C.straw, -0.14)); P.felt(0.6); for (let x = -1.2; x < 1.3; x += 0.4) P.layer(rect(x, 0, 0.16, 0.7), shade(C.straw, -0.34)); P.layer(oval(1.32, 0.35, 0.2, 0.34), C.ochre); }],
  planks: () => [[[-1.7, 0], [1.6, 0], [1.75, 0.3], [1.5, 0.32], [1.62, 0.66], [-1.55, 0.62], [-1.7, 0.3]], (P) => { P.fill(C.ochre); P.felt(0.6); for (const y of [0.04, 0.34]) P.layer(rect(0, y, 3.2, 0.22), shade(C.wood, 0.06)); for (const x of [-1, 0.9]) P.layer(rect(x, 0, 0.14, 0.64), C.ink); }],
};

/**
 * H: the harness, B: K.B, pr: H.cardOpts(x, z). Local frame: x along the boat, +z toward the viewer, deck at y = h.
 *   L, beam, h, c        length, width amidships, freeboard, timber colour
 *   stern                +1: stern at +x, -1: at -x
 *   sternRise, bowRise   how far the gunwale sweeps up at the two ends
 *   cabins               [{ x, w, wh, rh, awning }] lattice-windowed houses; awning: n flaps propped out on the near wall
 *   mats                 [{ x, len, arch, dark }] arched mat canopies in sections
 *   cargo                how many things lie on the roofs; poles: how many long bamboo poles
 *   sternAwning          a dark mat hood on posts over the stern; rudder: the big balanced rudder
 *   mast                 { x, L, angle, foot, y0, anchors } as B.mast, anchors relative to the mast foot; extra stays added
 * Returns the node: userData.deck, .spot(u, v) (a place on the deck), .roof(u) (on top of the cabin or canopy at u),
 * .mast (or null), .follow(p).
 */
export function paintedBoat(H, B, pr, { L = 22, beam = 5.6, h = 3.4, c = C.wood, stern = 1, sternRise = 2.2, bowRise = 1.0,
  cabins = [], mats = [], cargo = 8, poles = 3, sternAwning = true, rudder = true, mast = null, seed = 1 } = {}) {
  const g = G(), a = L / 2, deck = G(), r = P2.rng(977 + seed + Math.round(L * 13 + beam * 7)), moves = [];
  const card = (pts, paint, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: pr.pxPerUnit, effects: pr.effects, seed: pr.seed + (pr.n = (pr.n || 0) + 1), ...o });
  /** a card that stands on a base line and rises over [p0, p1] */
  const stand = (parent, m, x, y, z, p0 = 0.55, p1 = 0.95) => { const pv = G(); pv.position.set(x, y, z); pv.add(m); parent.add(pv); moves.push((p) => { const k = ss(p0, p1, p); pv.rotation.x = -Math.PI / 2 * (1 - k); pv.visible = k > 0; }); return pv; };

  // ---- the lines of the hull ----------------------------------------------------------------------------------------
  const t = (u) => u * stern / a;                                                       // -1 bow .. +1 stern
  const top = (u) => h + 0.45 + sternRise * Math.pow(Math.max(0, t(u)), 3) + bowRise * Math.pow(Math.max(0, -t(u)), 4);
  const keel = (u) => sternRise * 0.6 * Math.pow(Math.max(0, (t(u) - 0.45) / 0.55), 2) + bowRise * 0.55 * Math.pow(Math.max(0, (-t(u) - 0.6) / 0.4), 2);
  const half = (u) => beam / 2 * (1 - (t(u) > 0 ? 0.38 : 0.55) * Math.pow(Math.abs(t(u)), 3));
  // a round belly: from the waterline the side leans well out, above the turn (ym) it comes slightly back in
  const LEAN = 0.45, TUCK = 0.3, ym = Math.max(h * 0.38, Math.max(keel(-a), keel(a)) + 0.15);
  const belly = ym * Math.tan(LEAN), inset = belly - Math.max(0, h - ym) * Math.tan(TUCK);
  const cuts = [-1, -0.64, -0.24, 0.24, 0.64, 1].map((v) => v * a);

  // ---- the two sides: five planked panels each round the plan, two plates to a panel ----------------------------------
  const sides = [1, -1].map((s) => cuts.slice(0, -1).map((u0, i) => {
    const u1 = cuts[i + 1], z0 = s * (half(u0) - inset), z1 = s * (half(u1) - inset), len = Math.hypot(u1 - u0, z1 - z0);
    const N = 7, us = Array.from({ length: N + 1 }, (_, j) => { const f = j / N; return [u0 + (u1 - u0) * f, -0.09 + (len + 0.18) * f]; });
    const k = s > 0 ? 0 : 0.14;
    /** the strakes of one plate between the lines lo(u) and hi(u), y measured from `base` */
    const plate = (lo, hi, base, strakes, rail) => {
      const at = (f) => us.map(([u, x]) => [x, lo(u) + Math.max(0.02, hi(u) - lo(u)) * f - base]), band = (p, q) => [...at(p), ...at(q).reverse()];
      const top1 = rail ? 0.8 : 1, w = top1 / strakes;
      // a straight gunwale or keel puts points in line with their neighbours: the lid triangulation makes zero-area triangles of them
      const flat = (o) => o.filter(([x, y], i) => { const [px, py] = o.at(i - 1), [nx, ny] = o[(i + 1) % o.length]; return Math.abs((x - px) * (ny - y) - (y - py) * (nx - x)) > 1e-6; });
      return card(flat(band(0, 1)), (P) => {
        P.fill(shade(c, -0.42 - k)); P.felt(0.6);
        for (let n = 0; n < strakes; n++) P.layer(band(n * w + 0.018, (n + 1) * w - 0.012), shade(c, [-0.14, 0.02, 0.13, 0.05][(n + (rail ? 2 : 0)) % 4] - k), { depth: 0.6 });
        if (rail) { P.layer(band(0.82, 0.91), shade(c, -0.34 - k), { depth: 0.9 }); P.layer(band(0.91, 1), shade(C.straw, -0.08 - k), { depth: 0.7 }); }
        P.draw((d) => { for (let x = 0.2; x < len; x += 0.46) { const u = u0 + (u1 - u0) * x / len, l = lo(u) - base, t1 = hi(u) - base;
          for (const v of rail ? [w, 3 * w, 0.865] : [2 * w, 4 * w]) { d.fillStyle = v > 0.8 ? shade(C.straw, 0.05) : shade(C.cream, -0.3 - k); D.ell(d, x, l + (t1 - l) * v, 0.055, 0.055); } } });
      }, { back: 'mirror', folds: ['bottom'] });
    };
    const turn = G(), fold = G(), upper = G(); turn.position.set(u0, 0, z0); turn.rotation.y = Math.atan2(-(z1 - z0), u1 - u0);
    fold.add(plate(keel, () => ym, 0, h > 2 ? 6 : 3)); upper.position.y = ym; upper.add(plate(() => ym, top, ym, h > 2 ? 5 : 3, true));
    fold.add(upper); turn.add(fold); g.add(turn);
    return [fold, upper];
  }));

  // ---- the deck -----------------------------------------------------------------------------------------------------
  { const us = Array.from({ length: 17 }, (_, i) => -a * 0.985 + L * 0.985 * i / 16);
    const plan = [...us.map((u) => [u, -half(u) + 0.04]), ...us.slice().reverse().map((u) => [u, half(u) - 0.04])];
    const floor = card(plan, (P) => { P.fill('#a9875f'); P.felt(0.6); for (let x = -a; x < a; x += 0.62) P.layer(rect(x + 0.31, -beam / 2, 0.5, beam), shade('#b99a72', 0.07 * (Math.round(x * 5) % 3 - 1)), { depth: 0.5 }); });
    floor.rotation.x = -Math.PI / 2; deck.add(floor); g.add(deck); }

  // ---- the two transoms, keel to gunwale ----------------------------------------------------------------------------
  const ends = [-1, 1].map((e) => {
    const u = e * a * 0.985, wt = 2 * half(u), wb = wt - 2 * inset * 0.8, hh = top(u) - keel(u), wm = wt + 2 * (belly - inset) * 0.8, hm = ym - keel(u), pv = G();
    pv.position.set(u, 0, 0); pv.rotation.order = 'YXZ'; pv.rotation.y = e * Math.PI / 2; g.add(pv);
    pv.add(card([[-wb / 2, 0], [wb / 2, 0], [wm / 2, hm], [wt / 2, hh], [-wt / 2, hh], [-wm / 2, hm]], (P) => { P.fill(shade(c, -0.24)); P.felt(0.6);
      for (let y = 0.06; y < hh - 0.3; y += 0.4) P.layer(rect(0, y, wm, 0.3), shade(c, (Math.round(y * 5) % 2 ? 0.08 : -0.02)), { depth: 0.6 });
      for (const x of [-wb * 0.28, wb * 0.28]) P.layer(rect(x, 0, 0.18, hh), shade(c, -0.34));
      P.layer(rect(0, hh - 0.2, wt, 0.2), shade(C.straw, -0.1)); }, { back: 'mirror', folds: ['bottom'] }));
    return [pv, u];
  });

  // ---- the raised, overhanging after-deck with its rail ---------------------------------------------------------------
  { const x0 = stern * a * 0.7, x1 = stern * (a + 0.9), y = h + sternRise * 0.42, w0 = half(x0) - 0.1, w1 = half(a) * 0.9, len = Math.abs(x1 - x0), mid = (x0 + x1) / 2;
    const plat = G(), slab = card([[x0, -w0], [x1, -w1], [x1, w1], [x0, w0]], (P) => { P.fill(shade(c, 0.1)); P.felt(0.6); for (let x = Math.min(x0, x1); x < Math.max(x0, x1); x += 0.55) P.layer(rect(x, -beam / 2, 0.16, beam), shade(c, -0.18)); });
    slab.rotation.x = -Math.PI / 2; plat.add(slab); g.add(plat);
    const rail = card(rect(0, 0, len, 0.95), (P) => { P.fill(shade(c, -0.3)); P.felt(0.6); for (let x = -len / 2 + 0.3; x < len / 2 - 0.2; x += 0.55) P.layer(rect(x, 0.16, 0.34, 0.54), shade(C.ochre, -0.05)); P.layer(rect(0, 0.76, len, 0.16), shade(C.straw, -0.14)); }, { back: 'mirror' });
    const rz = (w0 + w1) / 2; rail.rotation.y = stern * Math.atan2(w0 - w1, len); plat.add((rail.position.set(mid, 0, rz), rail));
    moves.push((p) => { const k = ss(0.2, 0.85, p); plat.position.y = y * k; rail.rotation.x = -Math.PI / 2 * (1 - k); }); }

  // ---- cabins: timber posts, lattice windows, shutters, a sectioned roof ---------------------------------------------
  const roofs = [];
  const cabinPaint = (w, wh) => (P) => {
    P.fill(shade(C.wood, -0.5)); P.felt(0.6);
    const n = Math.max(2, Math.round(w / 1.25)), s = w / n;
    for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * s, ww = s - 0.3, y0 = 0.5, wy = wh - 0.82, kind = (i + seed) % 4;
      P.layer(rect(x, 0.08, ww, 0.3), shade(C.ochre, -0.06));
      if (kind === 3) { P.layer(rect(x, y0, ww, wy), shade(C.wood, -0.68)); continue; }        // an open window
      P.layer(rect(x, y0, ww, wy), kind === 1 ? shade(C.ochre, 0.1) : C.cream, { depth: 0.7 });
      P.draw((d) => { d.fillStyle = shade(C.wood, -0.25); if (kind === 1) for (let k = 1; k < 4; k++) d.fillRect(x - ww / 2 + k * ww / 4 - 0.03, y0, 0.06, wy);
        else { for (let k = 1; k < 4; k++) d.fillRect(x - ww / 2 + k * ww / 4 - 0.028, y0, 0.056, wy); for (let k = 1; k < 3; k++) d.fillRect(x - ww / 2, y0 + k * wy / 3 - 0.028, ww, 0.056); } });
    }
    for (let i = 0; i <= n; i++) P.layer(rect(Math.min(w / 2 - 0.09, Math.max(-w / 2 + 0.09, -w / 2 + i * s)), 0, 0.18, wh), shade(C.wood, -0.02));
    P.layer(rect(0, wh - 0.22, w, 0.22), C.wood); P.layer(rect(0, 0, w, 0.12), C.wood);
  };
  const roofPaint = (tone) => (P) => {
    const b = P.box, base = mix(C.straw, C.tile, tone);
    P.gradient(shade(base, -0.12), shade(base, -0.26), 0); P.felt(0.6);
    P.draw((d) => { d.fillStyle = shade(base, -0.36); for (let x = b.x0; x < b.x1; x += 0.27) d.fillRect(x, b.y0, 0.07, b.h); });
    for (let x = b.x0; x <= b.x1; x += Math.max(1.2, b.w / Math.max(1, Math.round(b.w / 2.1)))) P.layer(rect(x + 0.09, b.y0, 0.22, b.h), shade(C.wood, -0.14));
    P.layer(rect((b.x0 + b.x1) / 2, b.y0, b.w, 0.22), shade(C.wood, -0.05)); P.layer(rect((b.x0 + b.x1) / 2, b.y1 - 0.16, b.w, 0.16), shade(base, 0.12));
  };
  cabins.forEach(({ x, w, wh = 1.7, rh = 0.6, awning = 1 }, i) => {
    const d = Math.max(1.4, Math.min(beam * 0.62, 2 * Math.min(half(x - w / 2), half(x + w / 2)) - 1.1)), front = d / 2 - 0.3;
    const node = boxFold({ w, d, wallH: wh, roofH: rh, overhang: 0.3, paper: H.paper, seed: pr.seed + 40 + i, print: pr,
      paints: { front: cabinPaint(w, wh), roof: roofPaint(0.45), gable: (P) => { P.fill(shade(C.wood, -0.28)); P.layer(rect((P.box.x0 + P.box.x1) / 2, 0.08, 0.8, wh - 0.34), shade(C.wood, -0.66)); P.layer(rect((P.box.x0 + P.box.x1) / 2, wh - 0.2, P.box.w, 0.2), C.wood); } } });
    node.position.set(x, 0, front); deck.add(node);
    moves.push((p) => { const k = ss(0.25, 0.95, p); node.userData.follow(k); node.visible = k > 0; });
    roofs.push({ x, w, y: wh + rh, z: front - d / 2 });
    for (let j = 0; j < awning; j++) {                                  // a mat shutter propped out under the eave
      const aw = Math.min(1.8, w / 3), ax = x + (awning > 1 ? (j / (awning - 1) - 0.5) * w * 0.55 : (r() - 0.5) * w * 0.4);
      const pv = G(); pv.position.set(ax, wh - 0.1, front + 0.14); deck.add(pv);
      pv.add(card(rect(0, 0, aw, 1.0), (P) => { P.fill(MAT); P.felt(0.6); for (let u = -aw / 2 + 0.1; u < aw / 2; u += 0.3) P.layer(rect(u, 0, 0.1, 1), shade(MAT, -0.2)); P.layer(rect(0, 0.82, aw, 0.18), shade(C.wood, -0.12)); }, { back: 'mirror', folds: ['bottom'], contact: null }));
      moves.push((p) => { const k = ss(0.6, 1, p); pv.rotation.x = Math.PI - 1.1 * k; pv.visible = k > 0; });
    }
  });

  // ---- arched mat canopies: a chain of panels creased over from the near side to the far one --------------------------
  const barrel = (parent, { x, y = 0, z = -0.1, len, arch, wide, tone = 0, p0 = 0.3 }) => {
    const node = G(), n = 5, hw = wide / 2, th0 = 2 * Math.atan(arch / hw), R = hw / Math.sin(th0), q = 2 * R * Math.sin(th0 / n), pivots = [];
    const col = shade(MAT, -Math.min(0.12, tone));
    const paint = (P) => { const b = P.box; P.fill(col); P.felt(0.6); for (let yy = b.y0 + 0.06; yy < b.y1; yy += 0.26) P.layer(rect(0, yy, len, 0.09), shade(col, -0.18)); const k = Math.max(1, Math.round(len / 1.9)); for (let i = 0; i <= k; i++) P.layer(rect(-len / 2 + 0.11 + (len - 0.22) * i / k, b.y0, 0.2, b.h), shade(C.wood, -0.14)); };
    let par = G(); par.position.z = hw; node.add(par);
    for (let i = 0; i < n; i++) { const pv = G(); if (i) pv.position.y = q; pv.add(card(rect(0, 0, len, q + 0.03), paint, { back: 'mirror', folds: ['bottom', 'top'] })); par.add(pv); pivots.push(pv); par = pv; }
    const lune = [[-hw, 0], [hw, 0], ...Array.from({ length: 9 }, (_, i) => { const a1 = th0 - 2 * th0 * (i + 0.5) / 9; return [R * Math.sin(a1), R * (Math.cos(a1) - Math.cos(th0))]; })];
    const caps = [-1, 1].map((e) => { const pv = G(); pv.position.x = e * (len / 2 - 0.12); pv.rotation.order = 'YXZ'; pv.rotation.y = e * Math.PI / 2; node.add(pv);
      pv.add(card(lune, (P) => { P.fill(shade(C.wood, -0.34)); P.layer(rect(0, 0, hw * 0.7, arch * 0.7), shade(C.wood, -0.66)); P.layer(rect(0, arch * 0.72, wide, 0.16), shade(col, -0.1)); }, { back: 'mirror', folds: ['bottom'] })); return pv; });
    node.position.set(x, y, z); parent.add(node);
    moves.push((p) => { const k = ss(p0, 0.95, p); node.visible = k > 0; node.position.y = y * ss(0, 0.8, p); pivots.forEach((pv, i) => { pv.rotation.x = i ? -2 * th0 / n * k : -Math.PI / 2 + (th0 - th0 / n) * k; }); for (const e of caps) e.rotation.x = -Math.PI / 2 * (1 - k); });
  };
  mats.forEach(({ x, len, arch = 2.2, dark = 0 }) => {
    const wide = Math.max(1.6, Math.min(beam * 0.8, 2 * Math.min(half(x - len / 2), half(x + len / 2)) - 0.5));
    barrel(deck, { x, len, arch, wide, tone: dark }); roofs.push({ x, w: len, y: arch, z: -0.1 });
  });

  // ---- what lies on the roofs: coils, sacks, barrels, rolled mats; long poles ----------------------------------------
  const kinds = ['coil', 'mats', 'sacks', 'planks', 'coil', 'basket', 'barrel', 'mats'];
  const gearPrints = new Map();
  const stampGear = (kind) => { if (!gearPrints.has(kind)) { const [pts, paint] = GEAR[kind](); gearPrints.set(kind, [pts, card(pts, paint).material]); } return gearPrints.get(kind); };
  const gearCard = (kind, scale) => { const [pts, materials] = stampGear(kind); const m = makeCard(pts, { materials, geomPts: pts, paper: H.paper, thickness: 0.08, seed: 1 }); m.scale.set(scale, scale, 1); return m; };
  if (roofs.length) for (let i = 0; i < cargo; i++) {
    const rf = roofs[i % roofs.length], u = rf.x + rf.w * 0.8 * ((i * 0.618 + r() * 0.2) % 1 - 0.5);
    const j = Math.floor(i / roofs.length), own = Math.ceil(j / 2) * (j % 2 ? 1 : -1) * 0.06;   // each card its own plane: two in one flicker
    stand(deck, gearCard(kinds[(i + seed) % kinds.length], 0.75 + r() * 0.3), u, rf.y - 0.12, rf.z + (i % 2 ? 0.35 : -0.3) + own, 0.7, 1);
  }
  for (let i = 0; i < poles; i++) {
    const len = L * (0.3 + r() * 0.25), u = (r() - 0.5) * (L - len), rf = roofs.find((q) => Math.abs(q.x - u) < q.w / 2), y = rf ? rf.y + 0.12 : 0.5 + i * 0.1;
    const pole = card(rect(0, -0.09, len, 0.18), (P) => { P.fill(C.straw); for (let x = -len / 2; x < len / 2; x += 1.1) P.layer(rect(x, -0.09, 0.14, 0.18), shade(C.wood, -0.1)); }, { contact: null });
    pole.position.set(u, 0, (rf ? rf.z : 0) + 0.55 - i * 0.3); pole.rotation.z = (r() - 0.5) * 0.08; deck.add(pole);
    moves.push((p) => { const k = ss(0.3, 0.95, p); pole.position.y = y * k; pole.visible = k > 0; });
  }

  // ---- the stern hood, the rudder, the mast ---------------------------------------------------------------------------
  if (sternAwning) {
    const x = stern * a * 0.8, y = h + sternRise * 0.42 + 1.9, wide = half(x) * 1.7;
    for (const dx of [-1.1, 1.1]) stand(deck, card(rect(0, 0, 0.16, y - h), (P) => P.fill(shade(C.wood, -0.2))), x + dx, 0, half(x) * 0.7, 0.3, 0.8);
    barrel(deck, { x, y: y - h - 0.05, z: 0, len: 3, arch: 0.9, wide, tone: 0.24, p0: 0.4 });
  }
  if (rudder) {
    const e = stern, k = Math.min(1.25, beam / 5), tall = Math.max(1, h / 2.1), pts = [[-0.18, 3.9], [0.18, 3.9], [0.3, 1.9], [1.5, 0.7], [1.6, -0.1], [-1.0, -0.1], [-1.05, 0.6], [-0.3, 1.9]].map(([x, y]) => [x * e * k, y * k * tall]);
    if (e < 0) pts.reverse();
    stand(g, card(pts, (P) => { P.fill(shade(c, -0.16)); P.felt(0.6); for (let y = 0.05; y < 1.6 * k; y += 0.32 * k) P.layer(rect(0, y, 4, 0.13 * k), shade(c, -0.4)); for (const u of [-0.55, 0.2, 0.9]) P.layer(rect(u * e * k, -0.1, 0.13 * k, 1.9 * k), shade(C.ochre, -0.12)); P.layer(rect(0, 2.7 * k * tall, 0.8 * k, 0.18 * k), C.ink); P.layer(rect(0, 3.4 * k * tall, 0.8 * k, 0.18 * k), C.ink); }, { back: 'mirror' }),
      stern * (a + 0.55), 0.02, 0.3, 0.4, 0.95);
  }
  let mastNode = null;
  if (mast) {
    const { x = 0, L: ml = L * 0.62, angle = 1.45, foot = beam * 0.14, y0 = 2.4, anchors } = mast;
    // many stays, fanned to both gunwales from stem to stern
    const stays = anchors || [-0.95, -0.7, -0.45, -0.2, 0.3, 0.55, 0.8, 0.97].map((f, i) => [f * a - x, h * 0.3 + (Math.abs(f) > 0.8 ? 0.6 : 0.2), (i % 2 ? -1 : 1) * half(f * a) * 0.85]);
    mastNode = B.mast({ ...pr, seed: pr.seed + 500 }, { L: ml, angle, foot, y0, anchors: stays });
    mastNode.position.set(x, 0, 0); deck.add(mastNode);
    for (const m of mastNode.children.slice(-stays.length)) m.scale.y = m.scale.z = 0.45;   // cords, not dowels
    moves.push((p) => { const k = ss(0.35, 1, p); mastNode.userData.follow(k); mastNode.visible = k > 0; });
  }

  g.userData.deck = deck; g.userData.mast = mastNode;
  g.userData.spot = (u, v = 0) => { const sp = G(); sp.position.set(u, 0, v); deck.add(sp); return sp; };
  g.userData.roof = (u) => { const rf = roofs.find((q) => Math.abs(q.x - u) <= q.w / 2); const sp = G(); sp.position.set(u, rf ? rf.y - 0.1 : 0, rf ? rf.z + 0.25 : 0); deck.add(sp); moves.push((p) => { sp.position.y = (rf ? rf.y - 0.1 : 0) * ss(0.25, 0.95, p); }); return sp; };
  g.userData.follow = (p) => {
    const k = ss(0, 0.8, p);
    sides.forEach((panels, i) => { const s = i ? -1 : 1; for (const [f, up] of panels) { f.rotation.x = s * (Math.PI / 2 * (1 - k) + LEAN * k); up.rotation.x = -s * (LEAN + TUCK) * k; } });
    for (const [pv, u] of ends) { pv.rotation.x = -Math.PI / 2 * (1 - k) + 0.14 * k; pv.position.y = keel(u) * k; }
    deck.position.y = 0.03 + h * k;
    for (const m of moves) m(p);
  };
  g.userData.follow(1);
  return g;
}
