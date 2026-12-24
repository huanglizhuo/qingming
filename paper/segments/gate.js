// 7b 城门, 骆驼, 平桥. X 3900-6800 of source/scroll.png.
// The rampart stands up, then gallery, posts and hip roof, each folding about its own crease; the camel train then walks
// slowly through the passage.
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { C, person, sedan } from '../pieces.js';

const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// local frames: origin at a painted spot, local +x along the painting, +z down it, 33 px = 1
const O = [5000, 1075], BO = [6400, 1220];                                   // the gate, the bridge
const WALK = 2, DECK = 1.3, LANE = -3.6, H0 = 10, IN = 1.1;                            // deck height; camels' line through the gate; wall height, batter
const PASS = [-6.5, -2], PH = 6.5;                                           // the passage: back and front wall, height
// wall footprint (gate frame), counter-clockwise from front left
const A = [-9.1, 0], Bp = [7.3, 0], Cp = [17, -8.6], Dp = [-13.3, -8.6];
const uL = (w) => Dp[0] + (w - Dp[1]) / (A[1] - Dp[1]) * (A[0] - Dp[0]), uR = (w) => Bp[0] - w / -Cp[1] * (Cp[0] - Bp[0]);

export default {
  id: 'gate', name: '城门', x: [3900, 6800], home: [5520, 760], view: { dist: 84 }, seed: 102,
  people: './assets/people/gate.json',

  *build(K) {
    const { H, B, P2, THREE, full, rnd } = K;
    const { mix, shade, draw2: D } = P2, rectAt = (cx, y0, w, h) => [[cx - w / 2, y0], [cx + w / 2, y0], [cx + w / 2, y0 + h], [cx - w / 2, y0 + h]];   // (P2.shape.rect takes no position)
    const G = () => new THREE.Group();
    const card = (pts, paint, pr, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: pr.pxPerUnit, effects: pr.effects, seed: pr.seed + (pr.n = (pr.n || 0) + 1), ...o });
    const put = (m, x, y, z, parent) => { m.position.set(x, y, z); parent.add(m); return m; };
    const level = (() => { const [x0, z0] = full(11000, 700), [x1, z1] = full(12000, 700); return Math.atan2(z0 - z1, x1 - x0); })();
    const loc = ([ox, oy], X, Y) => [(X - ox) / 33, (Y - oy) / 33];

    const BRICK = mix(C.tile, C.ochre, 0.55), RED = mix(C.red, C.ochre, 0.45), ROOF = mix(C.tile, C.ochre, 0.36), DARK = shade(C.wood, -0.5);
    /** hatched brick courses, as the painted rampart */
    const brick = (c, slant = 0.5) => (P) => { const b = P.box; P.fill(c); P.felt(0.6);
      P.draw((g) => { g.lineWidth = 0.09; g.strokeStyle = shade(c, -0.22); for (let y = b.y0 - Math.abs(slant) * b.w; y < b.y1; y += 0.55) { g.beginPath(); g.moveTo(b.x0, y); g.lineTo(b.x1, y + slant * b.w); g.stroke(); } }); };
    const planks = (c, step = 0.8) => (P) => { const b = P.box; P.fill(c); P.felt(0.6); P.draw((g) => { g.fillStyle = shade(c, -0.2); for (let x = b.x0 + step; x < b.x1; x += step) g.fillRect(x, b.y0, 0.09, b.h); }); };
    const flatCard = (pts, paint, pr, o) => { const m = card(pts, paint, pr, { back: 'mirror', folds: [], ...o }); m.rotation.x = -Math.PI / 2; return m; };   // points are (x, -z)
    /** a railing: a card with the gaps cut out of it */
    const rail = (w, h, pr, c = RED) => { const holes = [], n = Math.max(1, Math.round(w / 1.3)), s = w / n;
      for (let i = 0; i < n; i++) { const x = -w / 2 + i * s; holes.push([[x + 0.2, 0.15], [x + s - 0.1, 0.15], [x + s - 0.1, h * 0.48], [x + 0.2, h * 0.48]], [[x + 0.2, h * 0.62], [x + s - 0.1, h * 0.62], [x + s - 0.1, h - 0.2], [x + 0.2, h - 0.2]]); }
      return card(rectAt(0, 0, w, h), (P) => { P.fill(c); P.felt(0.4); P.layer(rectAt(0, h - 0.2, w, 0.2), shade(c, 0.18)); }, pr, { holes, back: 'mirror' }); };
    /** a card on a hinge along its foot: lays it flat (outward) at k=0, leans it `lean` radians at k=1 */
    const hinges = [], hinge = (parent, m, x, y, z, ry = 0, lean = 0, stage = 0) => { const turn = G(), pv = G(); turn.position.set(x, y, z); turn.rotation.y = ry; turn.add(pv); pv.add(m); parent.add(turn); hinges.push({ pv, lean, stage }); return pv; };
    const lay = (stage, k) => { for (const h of hinges) if (h.stage === stage) { h.pv.rotation.x = Math.PI / 2 * (1 - k) + h.lean * k; h.pv.visible = k > 0.002; } };

    // ---- the gate: rampart, passage, ramp, tower ------------------------------------------------------------------------
    const [gx, gz] = full(...O), gate = G(), top = G(), band = G(), body = G(), roof = G();
    {
      const pr = H.cardOpts(gx, gz, 0.6);
      const corners = [A, Bp, Cp, Dp], big = { ...pr, pxPerUnit: pr.pxPerUnit * 0.7 };     // the widest sheets print coarser: shorter build steps
      // top corners: each base line moved IN toward the middle, neighbours intersected
      const lines = corners.map((p, i) => { const q = corners[(i + 1) % 4], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), n = [dz / l, -dx / l]; return { p: [p[0] + n[0] * IN, p[1] + n[1] * IN], d: [dx / l, dz / l], n, l, o: p }; });
      const meet = (a, b) => { const t = ((b.p[0] - a.p[0]) * b.d[1] - (b.p[1] - a.p[1]) * b.d[0]) / (a.d[0] * b.d[1] - a.d[1] * b.d[0]); return [a.p[0] + a.d[0] * t, a.p[1] + a.d[1] * t]; };
      const tops = lines.map((l, i) => meet(lines[(i + 3) % 4], l));                     // tops[i] above corners[i]
      const S = Math.hypot(H0, IN), tilt = -Math.atan(IN / H0), yn = PH * S / H0;
      for (const [i, l] of lines.entries()) {
        const q = corners[(i + 1) % 4], along = (p) => (p[0] - l.o[0]) * l.d[0] + (p[1] - l.o[1]) * l.d[1];
        const notch = [];
        if (i === 1 || i === 3) {
          const ts = PASS.map((w) => (w - l.o[1]) / (q[1] - l.o[1]) * l.l).sort((a, b) => a - b);
          notch.push([ts[0], 0], [ts[0] + 0.7, yn], [ts[1] - 0.7, yn], [ts[1], 0]);
        }
        const pts = [[0, 0], ...notch, [l.l, 0], [along(tops[(i + 1) % 4]), S], [along(tops[i]), S]];
        const paint = (P) => { brick(shade(BRICK, i === 0 ? 0 : i === 1 ? 0.1 : -0.1), i === 1 ? -0.45 : 0.18)(P);
          P.layer(rectAt(l.l / 2, S - 0.5, l.l, 0.5), shade(BRICK, 0.2));
          if (notch.length) { const [a, b, c, d] = notch;                                    // the timber frame round the passage
            P.draw((g) => { g.strokeStyle = shade(RED, -0.1); g.lineWidth = 0.9; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.lineTo(...d); g.stroke(); });
            P.layer(rectAt((b[0] + c[0]) / 2, b[1] + 0.45, c[0] - b[0] + 1.2, 0.8), C.wood); } };
        hinge(gate, card(pts, paint, big, { back: 'mirror' }), l.o[0], 0, l.o[1], Math.atan2(-l.d[1], l.d[0]), tilt, 0);
        yield;
      }
      // the passage: two dark walls with timber posts, a ceiling, a shaded floor
      for (const w of PASS) { const a = uL(w), b = uR(w), x = (a + b) / 2, hw = (b - a) / 2;
        hinge(gate, card([[-hw, 0], [hw, 0], [hw - 1.2, PH], [-hw + 0.85, PH]], (P) => { P.fill(shade(C.wood, -0.3)); P.felt(0.5); for (let u = -hw + 1.2; u < hw - 0.8; u += 2.6) P.layer(rectAt(u, 0, 0.45, PH), mix(C.wood, C.ochre, 0.4)); P.layer(rectAt(0, PH - 0.7, hw * 2, 0.5), C.ochre); }, pr, { back: 'mirror' }), x, 0, w, 0, 0, 0); yield; }
      const span = [[uL(PASS[1]), -PASS[1]], [uR(PASS[1]), -PASS[1]], [uR(PASS[0]), -PASS[0]], [uL(PASS[0]), -PASS[0]]], eL = 0.85, eR = 1.2;
      const floor = put(flatCard(span, (P) => { P.fill(shade(BRICK, -0.4)); P.felt(); }, pr, { contact: null }), 0, 0.03, 0, gate);
      yield;
      const ceil = flatCard(span.map(([u, v], i) => [u + (i === 0 || i === 3 ? eL : -eR), v]), (P) => { P.fill(DARK); }, pr); gate.add(ceil);
      yield;

      // the platform rides up on the walls; rails along its front, outer and back edges
      top.add(flatCard(tops.map(([u, w]) => [u, -w]), planks(mix(C.plaster, C.ochre, 0.45), 1.2), big));
      yield;
      const gap = (u) => [u, tops[0][1]];                                               // open where the ramp arrives
      for (const [a, b] of [[tops[0], gap(-4.5)], [gap(-0.9), tops[1]], [tops[1], tops[2]], [tops[2], tops[3]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        hinge(top, rail(l, 1.2, pr), (a[0] + b[0]) / 2, 0.02, (a[1] + b[1]) / 2, Math.atan2(a[1] - b[1], b[0] - a[0]), 0, 1); yield; }
      gate.add(top); yield;

      // the tower: bracket band and gallery, then posts and barred windows, then the eaves and the hip roof
      const TX = -0.5, TZ = -5.3, W = 15.4, DP = 4.2;
      const brackets = (w, h) => (P) => { P.fill(shade(C.wood, -0.3)); P.felt(0.5); P.layer(rectAt(0, h - 0.24, w, 0.24), RED);
        const arm = (h - 0.44) / 3, n = Math.max(2, Math.round(w / 1.1)), s = w / n;            // three tiers of arms, each wider, a block at each tip
        P.layer((g) => { for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * s; D.rect(g, x - 0.09, 0.2, 0.18, h - 0.44);
          for (const [t, hw] of [[0, 0.2], [1, 0.34], [2, 0.48]]) { const y = 0.2 + t * arm; D.rect(g, x - hw, y + arm * 0.45, hw * 2, arm * 0.25); for (const e of [-hw, hw]) D.rect(g, x + e - 0.09, y + arm * 0.65, 0.18, arm * 0.35); } } }, mix(C.ochre, C.cream, 0.35), { depth: 0.4 });
        P.layer(rectAt(0, 0, w, 0.2), RED); };
      /** four walls of a storey, w x d, h high, on parent at its floor */
      const storey = (parent, w, d, h, front, side, stage) => { for (const [x, z, ry, len, paint] of [[0, d / 2, 0, w, front], [0, -d / 2, Math.PI, w, side], [w / 2, 0, Math.PI / 2, d, side], [-w / 2, 0, -Math.PI / 2, d, side]]) hinge(parent, card(rectAt(0, 0, len, h), paint(len, h), pr, { back: 'mirror' }), TX + x, 0, TZ + z, ry, 0, stage); };
      storey(band, W + 1.6, DP + 1.6, 1.6, brackets, brackets, 2);
      const deck = flatCard(rectAt(0, -(DP + 1.8) / 2, W + 1.8, DP + 1.8), planks(mix(C.straw, C.wood, 0.5)), pr); deck.position.set(TX, 1.62, TZ); band.add(deck);
      for (const [x, z, ry, len] of [[-4.95, DP / 2 + 0.85, 0, 7.3], [4.95, DP / 2 + 0.85, 0, 7.3], [W / 2 + 0.85, 0, Math.PI / 2, DP + 1.6], [-W / 2 - 0.85, 0, -Math.PI / 2, DP + 1.6]]) hinge(band, rail(len, 1.15, pr), TX + x, 1.66, TZ + z, ry, 0, 3);
      // the short flight from the balcony door down to the wall walk, railed both sides; it lands where the long ramp starts
      const flight = G(), flightTilt = G(); let flightUp;
      { const a = [-2.7, -0.9], b = [TX, TZ + DP / 2 + 0.9], run = Math.hypot(b[0] - a[0], b[1] - a[1]), len = Math.hypot(run, 1.62);
        flightUp = Math.atan2(1.62, run); flight.position.set(a[0], 0.04, a[1]); flight.rotation.y = Math.atan2(a[1] - b[1], b[0] - a[0]); flight.add(flightTilt); top.add(flight);
        flightTilt.add(flatCard(rectAt(len / 2, -1.2, len, 2.4), (P) => { P.fill(mix(C.plaster, C.ochre, 0.5)); P.felt(0.5); P.draw((g) => { g.fillStyle = shade(C.wood, -0.05); for (let x = 0.2; x < len; x += 0.38) g.fillRect(x, -1.2, 0.12, 2.4); }); }, pr));
        for (const s of [-1, 1]) put(rail(len, 0.95, pr), len / 2, 0.02, s * 1.2, flightTilt); }
      yield;
      const windows = (door) => (w, h) => (P) => { P.fill(mix(C.plaster, C.ochre, 0.3)); P.felt(0.5);
        const n = Math.max(1, Math.round(w / 4.6)), s = w / n;
        for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * s; if (door && i === Math.floor(n / 2)) { P.layer(rectAt(x, 0, 2.7, 3.3), RED); P.layer(rectAt(x, 0, 2.0, 2.95), DARK); continue; }
          P.layer(rectAt(x, 0.85, s - 0.8, 2.25), RED); P.layer(rectAt(x, 1.05, s - 1.2, 1.85), DARK); P.draw((g) => { g.fillStyle = mix(C.straw, C.wood, 0.3); for (let u = x - (s - 1.2) / 2 + 0.3; u < x + (s - 1.2) / 2 - 0.15; u += 0.55) g.fillRect(u, 1.05, 0.11, 1.85); }); }
        for (let i = 0; i <= n; i++) P.layer(rectAt(Math.max(-w / 2 + 0.22, Math.min(w / 2 - 0.22, -w / 2 + i * s)), 0, 0.42, h), RED);
        P.layer(rectAt(0, h - 0.55, w, 0.3), RED); P.layer(rectAt(0, 0.45, w, 0.28), RED); };
      storey(body, W - 0.4, DP, 3.7, windows(true), windows(false), 3);
      storey(roof, W + 0.8, DP + 0.9, 1.3, brackets, brackets, 4);
      yield;
      const tiles = (c) => (P) => { const b = P.box; P.fill(shade(c, -0.25)); P.felt(0.5);
        P.draw((g) => { g.fillStyle = shade(c, 0.02); for (let x = b.x0 + 0.1; x < b.x1; x += 0.56) g.fillRect(x, b.y0, 0.3, b.h); g.fillStyle = shade(c, -0.38); for (let y = 0.9; y < b.y1; y += 0.9) g.fillRect(b.x0, y, b.w, 0.07); });
        P.layer(rectAt(0, b.y0 + 0.02, b.w, 0.22), shade(c, -0.4)); };
      const E = W + 5.2, RW = 7, ED = DP + 3.4, rh = 4.0, eave = 1.3, run = ED / 2, runS = (E - RW) / 2;
      const s1 = Math.hypot(rh, run), s2 = Math.hypot(rh, runS), rp = [];
      const slope = (w, ridge, s) => [[-w / 2 - 0.35, 1.05], [-w / 2 + 1.1, 0.3], [-w / 2 + 3, 0], [w / 2 - 3, 0], [w / 2 - 1.1, 0.3], [w / 2 + 0.35, 1.05], [ridge / 2, s], [-ridge / 2, s]];
      const slopeS = (w, s) => [[-w / 2 - 0.3, 1.0], [-w / 2 + 1, 0.2], [0 - 0.01, 0], [w / 2 - 1, 0.2], [w / 2 + 0.3, 1.0], [0.05, s]];
      for (const [x, z, ry, pts, a] of [[0, run, 0, slope(E, RW, s1), -Math.atan2(run, rh)], [0, -run, Math.PI, slope(E, RW, s1), -Math.atan2(run, rh)], [E / 2, 0, Math.PI / 2, slopeS(ED, s2), -Math.atan2(runS, rh)], [-E / 2, 0, -Math.PI / 2, slopeS(ED, s2), -Math.atan2(runS, rh)]]) {
        const turn = G(), pv = G(); turn.position.set(TX + x, eave, TZ + z); turn.rotation.y = ry; turn.add(pv); pv.add(card(pts, tiles(ROOF), pr, { back: 'mirror' })); roof.add(turn); rp.push({ pv, a }); yield; }
      const ridge = card([[-RW / 2 - 0.5, 0], [RW / 2 + 0.5, 0], [RW / 2 + 0.9, 1.25], [RW / 2 + 0.2, 0.6], [-RW / 2 - 0.2, 0.6], [-RW / 2 - 0.9, 1.25]], (P) => { P.fill(shade(ROOF, -0.35)); P.layer(rectAt(0, 0.12, RW + 1, 0.18), mix(ROOF, C.cream, 0.45)); }, pr, { back: 'mirror' });
      roof.add(ridge);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) hinge(roof, card([[0, 0], [1.3 * sx, 0.35], [2 * sx, 1.35], [1.0 * sx, 0.8], [0, 0.55]], (P) => P.fill(shade(ROOF, -0.35)), pr, { back: 'mirror' }), TX + sx * (E / 2 - 1.2), eave + 0.35, TZ + sz * run, 0, 0, 5);
      { const [pts, paint] = person({ pose: 'fold', hat: 'cloth', top: C.cream, low: C.blue }), m = card(pts, paint, pr, { contact: null }); m.scale.setScalar(0.85); hinge(body, m, TX, 0, TZ + DP / 2 + 0.14, 0, 0, 3); }
      top.add(band); band.add(body); body.add(roof);
      yield;

      // the ramp up the city side: stairs, red rails, brick cheeks
      const bot = loc(O, 4600, 1250), tip = [-2.7, -0.9], run2 = Math.hypot(tip[0] - bot[0], tip[1] - bot[1]), len = Math.hypot(run2, H0), up = Math.atan2(H0, run2);
      const ramp = G(), tiltG = G(); ramp.position.set(bot[0], 0.04, bot[1]); ramp.rotation.y = Math.atan2(bot[1] - tip[1], tip[0] - bot[0]); ramp.add(tiltG); gate.add(ramp);
      yield;
      tiltG.add(flatCard(rectAt(len / 2, -1.8, len, 3.6), (P) => { P.fill(mix(C.plaster, C.ochre, 0.5)); P.felt(0.5); P.draw((g) => { g.fillStyle = shade(C.wood, -0.05); for (let x = 0.5; x < len; x += 0.62) g.fillRect(x, -1.8, 0.18, 3.6); }); }, pr));
      yield;
      for (const s of [-1, 1]) { put(rail(len, 1.15, pr), len / 2, 0.02, s * 1.75, tiltG);
        hinge(ramp, card([[0, 0], [run2, 0], [run2, H0]], brick(shade(BRICK, -0.06), 0.05), pr, { back: 'mirror' }), 0, -0.04, s * 1.78, 0, 0, 0); }
      gate.userData.follow = (p) => {
        gate.userData.p = p;
        const k = ss(0.02, 0.36, p), k1 = ss(0.3, 0.46, p), k2 = ss(0.4, 0.58, p), k3 = ss(0.56, 0.74, p), k4 = ss(0.72, 0.9, p), k5 = ss(0.86, 1, p);
        lay(0, k); lay(1, k1); lay(2, k2); lay(3, k3); lay(4, k4); lay(5, k5);
        top.position.y = 0.05 + H0 * k; ceil.position.y = 0.05 + PH * k; ceil.visible = k > 0.6; top.visible = k > 0.04; floor.visible = k > 0.35;
        tiltG.rotation.z = up * k; tiltG.visible = k > 0.02;
        flightTilt.rotation.z = flightUp * k1; flight.visible = k1 > 0.02;
        // each floor hangs folded inside the one below until that one stands
        band.visible = k2 > 0; band.position.y = 0.03; body.visible = k3 > 0; body.position.y = 1.62 * k2; roof.visible = k4 > 0; roof.position.y = 3.7 * k3;
        for (const q of rp) q.pv.rotation.x = -Math.PI / 2 + (q.a + Math.PI / 2) * k4;
        ridge.position.set(TX, eave - 0.1 + rh * k4, TZ); ridge.visible = k4 > 0.3;
      };
      gate.userData.follow(1);
    }
    K.ref.gate = H.popup(null, null, { node: gate, x: gx, z: gz, yaw: level, height: 23, self: true, level: true });
    { const c = Math.cos(level), s = Math.sin(level); for (let u = -12; u <= 14; u += 1) for (let w = -9; w <= 1; w += 1.2) if (u > uL(w) - 1 && u < uR(w) + 1) K.claim(gx + u * c + w * s, gz - u * s + w * c); }
    yield;

    // ---- the flat bridge over the moat ----------------------------------------------------------------------------------
    const DECKWOOD = mix(mix(C.straw, C.wood, 0.6), '#857d70', 0.45);
    const [bx, bz] = full(...BO), bridge = G(), deck = G(), bworld = (u, w) => [bx + u * Math.cos(level) + w * Math.sin(level), bz - u * Math.sin(level) + w * Math.cos(level)];
    const ripples = [];
    {
      const pr = H.cardOpts(bx, bz, 0.7), WOOD = mix(C.wood, C.ochre, 0.35), L = 24.2;
      // the moat where kit.js leaves the road dry
      const water = (X, Y) => { const [u, w] = loc(BO, X, Y); return [u, -w]; };
      for (const [quad, y] of [[[water(6200, 820), water(6850, 820), water(6760, 1300), water(6010, 1300)], 0.02]])
        put(flatCard(quad, (P) => { const b = P.box; P.fill('#aab7ad'); P.felt(0.5); P.draw((g) => { g.strokeStyle = 'rgba(240,233,212,0.8)'; g.lineWidth = 0.1; for (let y2 = b.y0 + 0.6; y2 < b.y1; y2 += 1.1) for (let x = b.x0 + ((y2 * 7) % 3); x < b.x1 - 1.4; x += 3.6) { g.beginPath(); g.moveTo(x, y2); g.quadraticCurveTo(x + 0.7, y2 + 0.35, x + 1.4, y2); g.stroke(); } }); }, pr, { edgeWidth: 0, contact: null }), 0, y, 0, bridge);
      yield;
      for (let i = 0; i < 16; i++) { const u = -9 + rnd() * 17, w = i < 6 ? 0.8 + rnd() * 1.8 : -11.6 - rnd() * 9;
        const m = put(flatCard([[-0.8, 0], [0, 0.22], [0.8, 0], [0, 0.1]], (P) => P.fill(C.cream), pr, { edgeWidth: 0, contact: null }), u, 0.06, w, bridge); ripples.push({ m, u, p: rnd() * 6 }); }
      deck.add(flatCard(rectAt(0, 0, L, 11), planks(DECKWOOD, 0.9), pr));
      for (const s of [-1, 1]) { const g = G(), ramp = Math.hypot(2.6, DECK); g.position.set(s * L / 2, 0, 0); g.rotation.z = -s * Math.atan2(DECK, 2.6);
        g.add(flatCard(rectAt(s * ramp / 2, 0, ramp, 11), planks(shade(DECKWOOD, -0.06), 0.6), pr)); deck.add(g); }
      put(card(rectAt(0, -0.55, L, 0.6), (P) => { P.fill(WOOD); P.felt(0.5); P.layer(rectAt(0, -0.55, L, 0.16), shade(C.wood, -0.25)); }, pr), 0, 0, 0.04, deck);
      const rails = [-10.8, -0.35].map((w) => { const pv = G(); pv.position.set(0, 0.02, w); pv.add(rail(L, 1.45, pr, WOOD)); deck.add(pv); return pv; });
      yield;
      const trestle = () => card([[-1.15, 0], [-0.75, 0], [-0.7, 0.45], [0.7, 0.45], [0.75, 0], [1.15, 0], [0.95, 0.9], [1.3, 0.9], [1.3, 1.18], [-1.3, 1.18], [-1.3, 0.9], [-0.95, 0.9]], (P) => { P.fill(shade(C.wood, -0.05)); P.felt(0.5); P.layer(rectAt(0, 0.45, 1.6, 0.2), WOOD); P.layer(rectAt(0, 0.93, 2.6, 0.22), WOOD); }, pr, { back: 'mirror' });
      const legs = []; for (const u of [-10.4, -3.6, 3.6, 10.4]) for (const w of [-10.6, -5.4, -0.15]) { const pv = G(); pv.position.set(u, 0.03, w); pv.add(trestle()); bridge.add(pv); legs.push(pv); }
      bridge.add(deck);
      bridge.userData.follow = (p) => { bridge.userData.p = p; const k = ss(0.05, 0.6, p), r = ss(0.55, 1, p);
        deck.position.y = 0.04 + (DECK - 0.04) * k; deck.visible = p > 0.03;
        for (const l of legs) { l.rotation.x = -(Math.PI / 2) * (1 - k); l.visible = p > 0.03; }
        for (const q of rails) { q.rotation.x = -(Math.PI / 2) * (1 - r); q.visible = r > 0.002; }
        for (const c of deck.children) if (c.isGroup && !rails.includes(c)) c.visible = k > 0.9; };
      bridge.userData.follow(1);
    }
    K.ref.bridge = H.popup(null, null, { node: bridge, x: bx, z: bz, yaw: level, height: 3, self: true, level: true });
    for (let u = -15.5; u <= 15.5; u += 1) for (let w = -11; w <= 0.5; w += 1.15) K.claim(...bworld(u, w));     // deck and both end ramps
    yield;

    // ---- the covered cart on the bridge, and everyone on it ---------------------------------------------------------------
    const cartPiece = () => P2.drawnPiece((g, ink) => {
      const poly = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
      // the dark woven body, rising to the right, with the cloth heaped loosely over it
      g.fillStyle = ink(shade(C.wood, -0.36)); poly([[-2.5, 1.5], [-2.3, 3.0], [-0.8, 2.3], [1.9, 4.5], [2.85, 3.6], [2.0, 1.6]]); g.fill();
      g.strokeStyle = ink(mix(C.wood, C.straw, 0.25), 'print'); g.lineWidth = 0.05;
      g.save(); g.clip(); for (let k = -3.2; k < 5; k += 0.3) { g.beginPath(); g.moveTo(k - 1.2, 1.4); g.lineTo(k + 1.2, 4.6); g.moveTo(k + 1.2, 1.4); g.lineTo(k - 1.2, 4.6); g.stroke(); } g.restore();
      const cloth = mix(C.cream, C.straw, 0.55);
      g.fillStyle = ink(cloth); poly([[-2.45, 2.55], [-2.15, 4.2], [-1.5, 4.95], [-0.55, 5.3], [0.6, 5.2], [1.5, 4.85], [1.9, 4.55], [0.55, 3.75], [-0.3, 3.05], [-0.85, 2.3], [-1.5, 2.85], [-1.9, 3.35]]); g.fill();
      g.save(); g.clip(); g.lineCap = 'round'; g.strokeStyle = ink(mix(C.ink, cloth, 0.3), 'print');
      // thin loose brush strokes, scattered, not legible
      g.lineWidth = 0.045;
      const h = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
      for (let i = 0; i < 60; i++) { const x = -2.3 + h(i + 1) * 4.1, y = 2.5 + h(i + 77) * 2.7, a = Math.floor(h(i + 150) * 5);
        g.beginPath(); g.moveTo(x, y + 0.12); g.quadraticCurveTo(x + 0.1 - a * 0.04, y, x - 0.03 + a * 0.015, y - 0.13); if (a % 2) { g.moveTo(x - 0.07, y + a * 0.012); g.lineTo(x + 0.09, y + 0.05 - a * 0.015); } g.stroke(); }
      // folds of the drape
      g.strokeStyle = ink(mix(C.wood, cloth, 0.3), 'print'); g.lineWidth = 0.06;
      for (const [x0, y0, x1, y1] of [[-1.5, 4.8, -0.85, 2.4], [-1.55, 4.6, -2.3, 2.8], [0.2, 4.4, -0.7, 2.6]]) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + 0.25, (y0 + y1) / 2, x1, y1); g.stroke(); }
      g.restore();
      // the side beam
      g.fillStyle = ink(mix(C.wood, C.ink, 0.15)); P2.fillLimb(g, -2.7, 1.55, 0.6, 1.75, 2.85, 3.25, 0.22, 0.2);
      g.fillStyle = ink(shade(C.wood, -0.25)); D.ell(g, -0.2, 1.15, 1.15, 1.15); g.fillStyle = ink(mix(C.straw, C.wood, 0.4), 'print'); D.ell(g, -0.2, 1.15, 0.88, 0.88);
      g.strokeStyle = ink(shade(C.wood, -0.25), 'print'); g.lineWidth = 0.14; for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(-0.2, 1.15); g.lineTo(-0.2 + Math.cos(a) * 0.95, 1.15 + Math.sin(a) * 0.95); g.stroke(); }
      g.fillStyle = ink(shade(C.wood, -0.3), 'print'); D.ell(g, -0.2, 1.15, 0.25, 0.25);
    }, { w: 7.4, h: 5.5, name: 'covcart' });
    const people = K.data.people, onDeck = people.filter((p) => p.deck), ground = people.filter((p) => !p.deck);
    const shifters = [];
    { const h = H.popup(...cartPiece(), { parent: deck, x: (6080 - BO[0]) / 33, z: -7, edge: 0.06 }); h.group.userData.cart = true; }
    // its men: one pushes behind (on the end ramp, so lower), one bends between the shafts; ropes run on to the donkey ahead
    for (const [act, X, w, top] of [['push', 5985, -6.7, C.ochre], ['push', 6188, -6.2, C.cream]]) {
      const u = (X - BO[0]) / 33, h = K.person(act, { parent: deck, x: u, z: w, solid: 0 }, { flip: false, top, hat: 'cloth' }); h.group.position.y -= Math.max(0, -u - 12.1) / 2.6 * DECK; yield; }
    for (const [y, w] of [[1.5, -6.6], [1.15, -7.5]]) put(card([[0, 0], [4.7, 0.25], [4.7, 0.34], [0, 0.09]], (P) => P.fill(shade(C.wood, -0.3)), H.cardOpts(bx, bz), { back: 'mirror', folds: [], contact: null }), (6185 - BO[0]) / 33, y, w, deck);
    for (const [i, p] of onDeck.entries()) {
      const far = p.v < 870, near = p.v > 1100, u = (p.u - BO[0]) / 33, w = far ? -10.0 + (p.v > 840 ? 0.9 : 0) : near ? -0.42 : (p.v + 95 - BO[1]) / 33;
      const h = K.person(near ? 'rest' : p.act, { parent: deck, x: u, z: w, solid: 0, ...(p.scale != null && { scale: p.scale }) }, { flip: p.flip, back: p.back, rider: p.kind === 1, ...p.look });
      if (near) h.group.position.y -= 0.22;          // forearms on the near rail
      if ((far || near) && i % 2 === 0) shifters.push({ g: h.group, u, p: rnd() * 6 });
      if (i % 2) yield;
    }
    // the crouching vendor's two woven baskets, their cords up to where the pole lies
    for (const [X, w] of [[6308, -7.6], [6548, -7.8]]) { put(card([[-0.5, 0], [0.5, 0], [0.75, 1.0], [0.07, 2.1], [-0.07, 2.1], [-0.75, 1.0]], (P) => {
      P.fill(mix(C.straw, C.wood, 0.45)); P.felt(0.5); P.draw((g) => { g.strokeStyle = shade(C.wood, -0.25); g.lineWidth = 0.06;
        g.beginPath(); for (const y of [0.3, 0.6, 0.9]) { g.moveTo(-0.72, y); g.lineTo(0.72, y); } for (const x of [-0.45, -0.15, 0.15, 0.45]) { g.moveTo(x * 0.8, 0); g.lineTo(x * 1.2, 1); } g.stroke(); }); },
      H.cardOpts(bx, bz), { back: 'mirror', contact: null, holes: [[[-0.62, 1.04], [0.62, 1.04], [0, 1.96]]] }), (X - BO[0]) / 33, 0, w, deck); }
    // the porter who crosses (his line, w = -3, is clear of everyone on the deck)
    const porter = G(); porter.name = 'porter'; porter.position.set(-9, 0, -3); deck.add(porter);
    K.person('shoulder', { parent: porter, x: 0, z: 0, yaw: 0 }, { flip: false });
    yield;

    // ---- the camel train and its driver ---------------------------------------------------------------------------------
    const HIDE = mix(mix(C.ochre, C.wood, 0.45), C.tile, 0.42);
    function camel(k) {
      const pr = H.cardOpts(gx, gz), g = G(), legs = [], head = G();
      const body = P2.drawnPiece((c, ink) => {
        c.translate(0, 0.4); c.fillStyle = ink(HIDE); D.ell(c, -0.1, 2.5, 1.9, 0.8); D.ell(c, 1.5, 2.55, 0.8, 0.8);
        for (const x of [-1.25, 0.85]) { c.beginPath(); c.moveTo(x - 0.85, 2.8); c.quadraticCurveTo(x - 0.5, 4.75, x, 4.7); c.quadraticCurveTo(x + 0.5, 4.75, x + 0.85, 2.8); c.fill(); }   // two humps
        ink.part('tail', -1.82, 2.75, { deg: 12, hz: 0.5, kind: 'now' }, () => { c.fillStyle = ink(HIDE); P2.fillLimb(c, -1.78, 2.78, -2.35, 2.4, -2.2, 1.6, 0.3, 0.16); });
        c.fillStyle = ink(shade(HIDE, -0.45), 'print'); for (const x of [-1.25, 0.85]) D.poly(c, [[x - 0.45, 4.1], [x - 0.3, 4.62], [x - 0.08, 4.45], [x + 0.08, 4.68], [x + 0.28, 4.45], [x + 0.45, 4.1], [x + 0.15, 4.25], [x - 0.1, 4.05]]);
        // the load slung between the humps: big brown and grey packs, corded
        c.fillStyle = ink(k === 1 ? mix(C.wood, C.tile, 0.4) : mix(C.wood, C.straw, 0.3)); c.beginPath(); c.roundRect(-1.0, 1.75, 1.55, 1.65, 0.2); c.fill();
        c.fillStyle = ink(mix(C.tile, C.wood, 0.35)); c.beginPath(); c.roundRect(-0.9, 3.2, 1.35, 0.8, 0.26); c.fill();
        c.fillStyle = ink(mix(C.straw, C.wood, 0.45)); c.beginPath(); c.roundRect(-0.7 + k * 0.08, 3.9, 0.95, 0.45, 0.2); c.fill();
        c.fillStyle = ink(shade(C.wood, -0.35), 'print'); for (const x of [-0.72, -0.25, 0.22]) D.rect(c, x, 1.7, 0.09, 2.6); for (const y of [2.25, 2.85]) D.rect(c, -1.0, y, 1.55, 0.09); D.rect(c, -0.9, 3.55, 1.35, 0.09);
      }, { w: 5.4, h: 5.3, name: `camel${k}` });
      const neck = P2.drawnPiece((c, ink) => {
        c.translate(0, 1);
        c.fillStyle = ink(HIDE); P2.fillLimb(c, 0, 0, 1.35, -0.55, 1.6, 1.35, 1.0, 0.45); D.ell(c, 1.95, 1.6, 0.62, 0.34); D.poly(c, [[1.5, 1.82], [1.55, 2.3], [1.78, 1.86]]);
        c.fillStyle = ink(shade(HIDE, -0.5));                                            // the shaggy mane under the neck, and the topknot
        P2.fillLimb(c, 0.15, -0.15, 1.3, -0.65, 1.65, 0.8, 0.95, 0.4);
        c.strokeStyle = shade(HIDE, -0.55); c.lineWidth = 0.07; c.lineCap = 'round'; c.beginPath();
        for (let i = 0; i <= 22; i++) { const t = i / 22, x = (1 - t) * (1 - t) * 0.15 + 2 * t * (1 - t) * 1.45 + t * t * 1.75, y = (1 - t) * (1 - t) * -0.2 + 2 * t * (1 - t) * -0.85 + t * t * 0.9; c.moveTo(x, y); c.lineTo(x + 0.12 * t - 0.05, y - 0.34 - 0.12 * (i % 3 === 0) + 0.2 * t); } c.stroke();
        for (const [x, y, rx, ry] of [[1.48, 1.94, 0.2, 0.24], [1.72, 2.02, 0.22, 0.2], [1.95, 1.94, 0.16, 0.14]]) D.ell(c, x, y, rx, ry);   // a soft woolly tuft
        c.fillStyle = ink(C.ink, 'print'); D.ell(c, 1.95, 1.72, 0.09, 0.09); D.ell(c, 2.45, 1.55, 0.06, 0.05);
      }, { w: 5.6, h: 3.5, name: 'neck' });
      for (const [i, [x, z]] of [[-1.35, -0.12], [0.95, -0.12], [-1.0, 0.12], [1.35, 0.12]].entries()) {
        const pv = G(); pv.position.set(x, 2.55, z);
        pv.add(card([[-0.42, 0.3], [0.42, 0.3], [0.18, -0.6], [0.12, -1.15], [0.24, -1.33], [0.11, -1.52], [0.09, -2.32], [0.34, -2.55], [-0.2, -2.55], [-0.09, -2.32], [-0.11, -1.52], [-0.2, -1.35], [-0.14, -1.15], [-0.26, -0.5]], (P) => P.fill(shade(HIDE, z < 0 ? -0.25 : -0.05)), pr, { back: 'mirror', contact: null }));
        g.add(pv); legs.push({ pv, ph: [0, Math.PI, Math.PI / 2, -Math.PI / 2][i] });
      }
      g.add(card(body[0], body[1], pr, { back: 'mirror', contact: null }));
      head.position.set(1.8, 2.9, 0.06); { const m = card(neck[0], neck[1], pr, { back: 'mirror', contact: null }); m.position.y = -1; head.add(m); } g.add(head);
      return { g, legs, head };
    }
    /** a thing that walks the lane: its holder stands it up, inner moves along u */
    const walker = (inner, u, z, height = 5) => { const holder = G(), fold = G(); fold.add(inner); holder.add(fold); inner.position.set(u, 0, 0); fold.position.z = z;
      holder.userData.follow = (p) => { fold.rotation.x = -(Math.PI / 2) * (1 - p); fold.visible = p > 0.01; }; holder.userData.follow(1);
      holder.name = 'walker';
      return H.popup(null, null, { node: holder, x: gx, z: gz, yaw: level, height, self: true, level: true }); };
    const train = [];
    for (const [k, u] of [9.2, -18.5, -25.2].entries()) { const c = camel(k); walker(c.g, u, LANE); train.push({ ...c, u }); yield; }
    const driver = G(); walker(driver, 14.4, LANE);
    { const h = K.folk('walk', { parent: driver, x: 0, z: 0, yaw: 0 }, { flip: false }); h.group.userData.driver = true; }
    /** place the train d units along the lane; s: the walking phase */
    const march = K.ref.march = (d, base = train.map((c) => c.u), u0 = 14.4, stride = 1, t = 0) => {
      for (const [i, c] of train.entries()) { c.g.position.x = base[i] + d; const ph = (base[i] + d) * 2.4;
        for (const l of c.legs) l.pv.rotation.z = 0.33 * stride * Math.sin(ph + l.ph);
        c.head.rotation.z = 0.07 * Math.sin(ph * 2) * stride + 0.04 * Math.sin(t * 1.3 + i * 2); }
      driver.position.x = u0 + d; driver.position.y = 0.09 * stride * Math.abs(Math.sin((u0 + d) * 2.4));
    };
    march(0, undefined, 14.4, 0);
    yield;

    // ---- the city side: shops, roofs, bales, the gate house with its mat awning -----------------------------------------
    const house = (X, Y, yaw, o, c) => { const [x, z] = full(X, Y), pr = H.cardOpts(x, z); K.claimArea(x, z - (o.d ?? 5) / 2, o.w ?? 8, o.d ?? 5);
      return H.popup(null, null, { node: B.house(pr, { c, ...o }), x, z, yaw: level + yaw, height: (o.wh ?? 3.7) + (o.rh ?? 2.5) }); };
    const BROWN = mix(C.tile, C.ochre, 0.42), GREY = shade(ROOF, 0.08), RUST = mix(C.tile, C.ochre, 0.37);
    K.put(4310, 560, (pr) => B.eatery(pr, { w: 12.5, d: 4.6, c: BROWN, lattice: false }), { yaw: level, height: 6 });
    yield;
    house(3960, 590, 0.05, { w: 5.6, d: 4.4, wh: 3.4, rh: 2.4 }, GREY); yield;
    house(4345, 430, -0.04, { w: 6.5, d: 3, wh: 1.8, rh: 1.2 }, ROOF); yield;
    house(3990, 395, 0.1, { w: 4, d: 3, wh: 2, rh: 1.2 }, RUST); yield;
    house(4080, 1520, -0.12, { w: 8, d: 4.6, wh: 2.8, rh: 2.2 }, BROWN); yield;
    house(4470, 1345, 0.02, { w: 4.8, d: 3.6, wh: 3.2, rh: 1.7 }, ROOF);     // the gate house, its door studded
    { const [x, z] = full(4470, 1352); H.popup(rectAt(0, 0, 2.6, 2.6), (P) => { P.fill(RED); P.felt(0.5); P.layer(rectAt(0, 0, 0.1, 2.6), DARK); P.draw((g) => { g.fillStyle = C.straw; for (let i = -3; i <= 3; i++) for (let j = 1; j < 5; j++) if (i) { g.beginPath(); g.arc(i * 0.36, j * 0.5, 0.08, 0, 7); g.fill(); } }); }, { x, z, yaw: level, edge: 0.06 }); }
    K.put(4300, 1310, (pr) => B.shed(pr, { w: 4.6, d: 2.8, h: 3.7 }), { yaw: level - 0.1 });
    K.umbrella(3975, 1170, { r: 1.7 });
    yield;
    const bales = () => [[[-1.7, 0], [1.7, 0], [1.85, 0.6], [1.7, 1.5], [0.7, 1.55], [0.6, 2.35], [-0.7, 2.35], [-0.8, 1.55], [-1.75, 1.45]], (P) => { P.fill(C.straw); P.felt(0.6); for (const [x, y] of [[-1.15, 0.7], [0, 0.7], [1.15, 0.7], [0, 1.75]]) { P.layer(rectAt(x, y - 0.6, 1.05, 1.2), shade(C.straw, 0.12)); P.layer(rectAt(x, y - 0.6, 0.12, 1.2), shade(C.wood, 0.15)); P.layer(rectAt(x, y - 0.05, 1.05, 0.12), shade(C.wood, 0.15)); } }];
    for (const [X, Y, s] of [[4430, 720, 1], [4350, 752, 0.7]]) { const [x, z] = full(X, Y); K.claim(x, z); K.prop('bales', bales, { x, z, scale: s }); }
    // the yard behind the roofs: a heap of rounded sacks in five tiers, a tall reed fence running down its right side
    const sackRow = (n) => () => P2.drawnPiece((g, ink) => {
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.95, t = mix(C.straw, C.wood, 0.14 + 0.1 * (i % 2));
        g.fillStyle = ink(t); g.beginPath(); g.roundRect(x - 0.54, 0, 1.08, 1.36 - (i % 3) * 0.09, [0.06, 0.06, 0.5, 0.5]); g.fill();
        g.strokeStyle = ink(shade(C.wood, -0.05), 'print'); g.lineWidth = 0.06; g.stroke(); g.beginPath(); g.moveTo(x - 0.5, 0.55); g.quadraticCurveTo(x, 0.45, x + 0.5, 0.55); g.stroke(); }
    }, { w: n + 0.4, h: 1.66, name: `sacks${n}` });
    for (const [X, Y, n, y] of [[3993, 185, 1, 3.4], [4006, 196, 2, 2.55], [4022, 208, 3, 1.7], [4040, 222, 4, 0.85], [4050, 236, 5, 0]]) {
      const [x, z] = full(X, Y); K.claim(x, z); K.prop(`sacks${n}`, sackRow(n), { x, y, z }); }
    // a closed screen of fine upright reeds, tops uneven
    const reeds = (k) => () => P2.drawnPiece((g, ink) => {
      const top = (i) => 1.75 + ((i * 0.618 + k * 0.37) % 1) * 0.65, tone = (t) => ink(mix(C.straw, C.wood, t));
      // even stems with clear slits down to a low base: where stems merge, the card's top-facing cut edge shows as a pale line
      g.fillStyle = tone(0.55); D.rect(g, -1.55, 0, 3.1, 0.22);
      for (let i = 0; i < 30; i++) { const x = -1.5 + i * 3 / 29, lean = ((i * 0.414) % 1 - 0.5) * 0.1; g.fillStyle = tone([0.55, 0.35, 0.75][(i + k) % 3]); D.poly(g, [[x - 0.032, 0.1], [x + 0.032, 0.1], [x + lean + 0.024, top(i)], [x + lean - 0.024, top(i)]]); }
    }, { w: 3.3, h: 2.5, res: 90, layered: false, name: `reedfence${k}` });
    for (const [X, Y, k] of [[4080, 176, 0], [4101, 196, 1], [4126, 222, 2], [4158, 258, 0]]) { const [x, z] = full(X, Y); K.prop(`reeds${k}`, reeds(k), { x, z }); }
    // the pond bank above the roofs: a dark buffalo lying, a calf standing, two pale beasts lying behind
    const beast = (c, stand) => () => P2.drawnPiece((g, ink) => {
      const d = shade(c, -0.3), up = stand ? 0.55 : 0;
      if (stand) { g.fillStyle = ink(d); for (const x of [-0.9, -0.55, 0.65, 1.0]) D.rect(g, x, 0, 0.17, 0.9); }
      g.fillStyle = ink(c); D.ell(g, 0.15, 0.68 + up, 1.45, 0.68); D.ell(g, 0.75, 0.82 + up, 0.82, 0.74);
      ink.part('tail', 1.5, 0.75 + up, { deg: 12, hz: 0.6, kind: 'now', back: true }, () => { g.fillStyle = ink(d); P2.fillLimb(g, 1.45, 0.77 + up, 1.95, 0.4 + up, 1.85, 0.15 + up, 0.16, 0.09); });
      ink.part('head', -1.1, 0.85 + up, { deg: 5, hz: 0.14, kind: 'dip' }, () => {
      g.fillStyle = ink(c); P2.fillLimb(g, -0.85, 0.8 + up, -1.55, 1.0 + up, -1.7, 0.9 + up, 0.6, 0.45);  D.ell(g, -0.85, 0.8 + up, 0.3, 0.3);   // round root: a square cut end shows on the flank
      D.ell(g, -1.82, 0.85 + up, 0.46, 0.3, 0.45);
      g.fillStyle = ink(d); D.poly(g, [[-1.75, 1.08 + up], [-2.05, 1.55 + up], [-1.55, 1.2 + up]]); D.poly(g, [[-1.5, 1.08 + up], [-1.15, 1.5 + up], [-1.35, 0.98 + up]]);
      g.fillStyle = ink(C.ink, 'print'); D.ell(g, -1.84, 0.95 + up, 0.07, 0.07);
      });
      g.strokeStyle = ink(d, 'print'); g.lineWidth = 0.08; g.beginPath(); g.moveTo(0.35, 1.3 + up); g.quadraticCurveTo(-0.1, 0.75 + up, 0.5, 0.2 + up); g.stroke();
    }, { w: 4.6, h: 2.6, name: `beast${stand}`, rock: { deg: 0.4, hz: 0.18 } });
    for (const [X, Y, c, stand, k, name] of [[4415, 120, '#4c4138', false, 1.15, 'buffalo'], [4478, 110, '#6a5648', true, 0.6, 'calf'], [4405, 76, '#a8997f', false, 0.7, 'pale'], [4457, 66, '#b7a98e', false, 0.65, 'pale2']]) {
      const [x, z] = full(X, Y); K.claim(x, z); K.prop(name, beast(c, stand), { x, z, scale: k }); }
    K.pollard(4325, 105, 0.5, 0); yield;
    K.table(4300, 632, 0);
    // the tax office (稅務): the screen behind the clerk, columns of small calligraphy
    { const [x, z] = full(4318, 582); K.claim(x, z);
      H.popup([[-1.3, 0], [-1.0, 0], [-1.0, 0.3], [1.0, 0.3], [1.0, 0], [1.3, 0], [1.3, 2.5], [-1.3, 2.5]], (P) => { P.fill(shade(C.wood, -0.3)); P.layer(rectAt(0, 0.45, 2.32, 1.9), C.cream);
        P.draw((k) => { k.strokeStyle = C.ink; k.lineWidth = 0.045; k.lineCap = 'round'; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if ((i * 5 + j * 7) % 11 && !(i % 4 === 0 && j < 2)) { const x = -0.98 + i * 0.245, y = 0.66 + j * 0.18, t = ((i * 3 + j * 2) % 5 - 2) * 0.025; k.beginPath(); k.moveTo(x - 0.05, y - t); k.quadraticCurveTo(x, y + 0.05, x + 0.045, y + t); k.stroke(); } }); }, { x, z }); }
    yield;

    // ---- the grove beyond the wall, the shrine, the far bank -----------------------------------------------------------
    for (const [X, Y, s, k] of [[5640, 270, 1.05, 0], [5900, 210, 0.9, 1], [6080, 420, 0.95, 2], [5750, 450, 1.1, 1], [5560, 600, 0.9, 2], [5900, 560, 1.0, 0], [6090, 700, 0.85, 1], [5700, 800, 0.95, 0], [6030, 830, 0.8, 2], [5480, 130, 0.8, 1], [6050, 60, 0.75, 0],
      // the closed mass of crowns outside the gate, read off the scan
      [5560, 200, 0.9, 1], [5640, 130, 0.85, 2], [5780, 110, 0.8, 0], [5700, 260, 0.95, 0], [5610, 350, 1, 2], [5800, 340, 1, 1], [5520, 410, 0.95, 0], [5690, 420, 1, 2], [5880, 400, 0.9, 0], [5570, 500, 0.95, 1], [5770, 540, 1, 0], [5660, 580, 0.9, 2], [6000, 290, 0.9, 2], [5960, 500, 0.95, 1],
      [3950, 690, 1.96, 1], [4500, 640, 1.33, 2], [4330, 450, 1.25, 0], [3905, 80, 0.8, 2], [4500, 420, 1.1, 1], [4650, 90, 0.8, 0], [6300, 110, 0.7, 2], [6820, 130, 0.8, 0]]) { K.willow(X, Y, s * 0.78, k); yield; }
    K.bareTree(5960, 660, 1.25, 1); K.bareTree(5420, 90, 0.9, 2); K.bareTree(6000, 300, 0.8, 0); yield;
    K.put(5790, 660, (pr) => B.hut(pr, { w: 3.4, d: 2.6, wh: 2, rh: 1.3 }), { yaw: level });
    house(6720, 80, -0.05, { w: 6.6, d: 3.6, wh: 2.6, rh: 1.8 }, GREY); yield;
    { const [x, z] = full(6480, 60); H.popup(...sedan(), { x, z, edge: 0.06 }); }
    // the stand before the wall: willows with two old knotted trees, feet low enough to leave ramp and passage readable
    for (const [X, Y, sc, k] of [[4380, 1420, 0.7, 0], [4870, 1490, 0.77, 1], [4870, 1370, 0.95, 2], [5050, 1190, 0.95, 0], [5100, 1420, 0.77, 1]]) { K.pollard(X, Y, sc, k); yield; }
    K.bareTree(4990, 1270, 0.85, 1); K.bareTree(5220, 1420, 0.75, 2); yield;
    // the thicket climbing the wall face, and the two willow groves along the moat
    for (const [X, Y, s, k] of [[4975, 1190, 1.35, 0], [5110, 1110, 1.1, 2]]) { K.bareTree(X, Y, s, k); yield; }
    for (const [X, Y, sc, k] of [[4760, 1300, 0.77, 2], [5190, 1280, 0.7, 0], [6030, 1360, 0.63, 2], [6920, 1370, 0.63, 1]]) { K.pollard(X, Y, sc, k); yield; }
    for (const [X, Y, s, k] of [[6010, 830, 1.1, 0], [6120, 835, 0.95, 2], [5830, 810, 1.05, 1], [5860, 620, 1.05, 2], [5960, 390, 1, 1], [6120, 540, 1.05, 0], [6090, 700, 1, 1], [6890, 640, 1.05, 2], [6900, 420, 0.95, 1]]) { K.willow(X, Y, s, k); yield; }
    // near willows along the lower edge, either side of the bridge: crowns under the porters' feet and the near rail
    for (const [X, Y, sc, k] of [[5430, 1420, 0.73, 1], [5660, 1480, 0.75, 0], [5870, 1450, 0.58, 2], [6980, 1580, 0.65, 0]]) { K.pollard(X, Y, sc, k); yield; }
    house(4640, 1570, 0.12, { w: 7, d: 4, wh: 2.2, rh: 1.6 }, RUST); yield;

    // ---- everyone on the ground ------------------------------------------------------------------------------------------
    let dropped = 0;
    const plain = ground.filter((p) => !p.extra);
    for (let i = 0; i < plain.length; i += 3) { dropped += K.people(plain.slice(i, i + 3), { space: 0.95 }).dropped; yield; }
    // two whose load is their own: a tray of goods on the head, a long box in the arm
    for (const p of ground.filter((p) => p.extra)) {
      const [x, z] = full(p.u, p.v + 95), h = K.person(p.act, { x, z, solid: 0 }, { flip: p.flip, back: p.back, ...p.look }), tray = p.extra === 'tray';
      K.claim(x, z);
      if (p.extra === 'none') continue;          // just a figure the spacing rule would drop (the knot of people outside the gate)
      if (p.extra === 'bundle') {                 // a dark woven bundle slung from a stick behind him
        put(card(rectAt(-0.7, 2.85, 2.0, 0.14), (P) => P.fill(shade(C.wood, -0.3)), H.cardOpts(x, z), { back: 'mirror', contact: null }), 0, 0, 0.1, h.group);
        put(card([[-0.9, 0.55], [-0.6, 0.15], [0.6, 0.15], [0.9, 0.6], [0.1, 3.4], [-0.1, 3.4]], (P) => { P.fill(mix(C.wood, C.ochre, 0.25)); P.felt(0.6); for (const y of [0.55, 1.05, 1.55]) P.layer(rectAt(0, y, 1.6 - y * 0.6, 0.1), shade(C.wood, -0.3)); for (const k of [-1, 1]) P.layer([[0, 3.3], [k * 0.45, 0.3], [k * 0.3, 0.3]], shade(C.wood, -0.3)); }, H.cardOpts(x, z), { back: 'mirror' }), -1.55, 0, 0.14, h.group);
        yield; continue;
      }
      const [pts, paint] = tray
        ? [[[-1.25, 0], [1.25, 0], [1.05, 0.35], [0.45, 0.85], [-0.45, 0.85], [-1.05, 0.35]], (P) => { P.fill(C.straw); P.felt(0.5); P.layer(rectAt(0, 0.12, 2, 0.14), C.wood); P.layer(rectAt(0, 0.45, 0.7, 0.3), C.cream); }]
        : [rectAt(0, 0, 0.8, 3.1), (P) => { P.fill(mix(C.wood, C.ochre, 0.45)); P.felt(0.6); for (const y of [0.35, 1.5, 2.65]) P.layer(rectAt(0, y, 0.8, 0.16), shade(C.wood, -0.25)); }];
      put(card(pts, paint, H.cardOpts(x, z), { back: 'mirror' }), tray ? 0 : 0.75, tray ? 2.85 : 0.1, 0.12, h.group);
      yield;
    }
    K.ref.dropped = dropped; K.ref.train = train;

    // ---- calm life ------------------------------------------------------------------------------------------------------
    // ponytail: the train walks once through the gate and rests, heads nodding; a loop would need a second hidden end
    let born = null;
    K.onStep((t) => {
      for (const r of ripples) r.m.position.x = r.u + 0.8 * Math.sin(t * 0.5 + r.p);
      for (const s of shifters) s.g.position.x = s.u + 0.18 * Math.sin(t * 0.7 + s.p);
      born ??= t;
      const go = Math.min(21.5, (t - born) * 0.8);                                      // crosses once, then rests
      porter.position.x = -10.5 + go; porter.position.y = go < 21.5 ? 0.08 * Math.abs(Math.sin(t * 6)) : 0;
      const d = Math.min(WALK, (t - born) * 0.4);
      march(d, undefined, 14.4, d < WALK ? 1 : 0, t);
      K.ref.walked = d;
    });
  },

};
