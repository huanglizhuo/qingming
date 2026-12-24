// 脚店和河湾 (X 10300-12650): the moored boats at the river bend, the open eating house, the two-storey 脚店 and the
// roofs that frame the lower edge. All positions are full-scroll px (SEGMENTS.md).
//
// Film storyboard (10 s): 0-0.4 the flat painting; 0.5-4 it folds up west to east: roofs, boats, trees, the eating
// house, and the 脚店 floor by floor (ground floor, balcony and upper room, roof); 3.6-7.8 a boat under way comes
// round the bend and draws in at the bank beside the inn; 7-10 a guest upstairs waves to it, it settles.
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { fitShadow } from '../lib/paperkit-3d.js';
import { C, person, armUp, dining } from '../pieces.js';
import { paintedBoat, GEAR } from '../lib/boat-dress.js';
import { willow, inkStroke, sheetCanvas, cutout, parallelHinge } from '../lib/willow.js';
import { traced, down, wallUnder, ridge, desk, gnarled, forkTree, TILE_C } from './bridge.js';

export default {
  id: 'inn', name: '脚店河湾', x: [10300, 12650], home: [11850, 950], seed: 104, people: './assets/people/inn.json',

  *build(K) {
    const { H, B, P2, THREE, full, rnd } = K;
    const { mix, shade, shape, draw2: D } = P2, rectAt = (cx, y0, w, h) => shape.rect(w, h, cx, y0);
    const G = () => new THREE.Group();
    const card = (pts, paint, pr, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: pr.pxPerUnit, effects: pr.effects, seed: pr.seed + (pr.n = (pr.n || 0) + 1), ...o });
    const at = (m, x, y, z, parent) => { m.position.set(x, y, z); parent.add(m); return m; };
    /** yaw of a painted line (local +x runs from a to b) */
    const yawOf = (a, b) => { const [x0, z0] = full(...a), [x1, z1] = full(...b); return Math.atan2(z0 - z1, x1 - x0); };
    const lenOf = (a, b) => { const [x0, z0] = full(...a), [x1, z1] = full(...b); return Math.hypot(x1 - x0, z1 - z0); };
    const level = yawOf([11000, 700], [12000, 700]);                  // a line that runs along the painting
    const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

    // ---- prints of this segment ---------------------------------------------------------------------------------------
    const BROWN = TILE_C, PITCH = 0.5;
    const tiles = (c, course = 0.55) => (P) => {
      const b = P.box, n = Math.floor((b.w / 2 - 0.3) / PITCH), rows = Math.ceil(b.h / course);
      P.gradient(shade(c, -0.34), shade(c, -0.46), 0); P.felt(0.5);
      P.layer((g) => { for (let i = -n; i <= n; i++) for (let k = 0; k < rows; k++) { g.fillStyle = shade(c, 0.05 + 0.13 * (P.r() - 0.5)); g.beginPath(); g.roundRect(i * PITCH - 0.14, b.y0 + k * course + 0.03, 0.28, course - 0.03, 0.05); g.fill(); } }, c, { depth: 0.8 });
      P.layer(rectAt(0, b.y0, b.w, 0.16), shade(C.wood, 0.1));
      P.layer((g) => { for (let i = -n; i <= n; i++) D.ell(g, i * PITCH, b.y0 + 0.2, 0.15, 0.15); }, mix(c, C.cream, 0.28), { depth: 0.7 });
    };
    const plank = (c) => (P) => { const b = P.box; P.fill(c); P.felt(0.6); for (let x = b.x0 + 0.4; x < b.x1; x += 0.8) P.layer(rectAt(x, b.y0, 0.6, b.h), shade(c, 0.1), { depth: 0.5 }); };
    const wood = (c = C.wood) => (P) => P.fill(c);
    const lattice = (P, x, y, w, h) => { P.layer(rectAt(x, y, w, h), shade(C.wood, -0.1)); P.draw((k) => { k.fillStyle = C.cream; const nx = Math.round(w / 0.38), ny = Math.round(h / 0.38); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) k.fillRect(x - w / 2 + i * w / nx + 0.07, y + j * h / ny + 0.07, w / nx - 0.12, h / ny - 0.12); }); };

    // ---- the 脚店: two floors, each raised in its turn ------------------------------------------------------------------
    // ponytail: the fold is three staged hinge groups driven by one follow(p); no separate paper sound per floor
    function* inn(pr) {
      const g = G(), W = 17.6, a = W / 2, D0 = 6.4, h1 = 3.3, h2 = 4.3, rh = 2.8, ridgeZ = -D0 / 2, OUT = 0.35;
      const wall = (w, h, paint, o) => card(rectAt(0, 0, w, h), paint, pr, { back: 'mirror', folds: ['bottom'], ...o });
      const stand = [];                                    // [pivot, sign of the rotation that lays it flat]
      const hingeW = (parent, m, x, y, z, ry = 0, flat = -1) => { const turn = G(), pv = G(); turn.position.set(x, y, z); turn.rotation.y = ry; turn.add(pv); pv.add(m); parent.add(turn); return { pv, flat }; };

      // ground floor: a dark shop front with posts and doorways, side walls
      const low = [];
      low.push(hingeW(g, wall(W, h1, (P) => { P.fill(shade(C.wood, -0.45)); P.felt(0.6); for (let x = -a + 2; x < a - 1; x += 4.4) lattice(P, x, 0.9, 1.9, 1.7); for (let x = -a + 4.2; x < a; x += 4.4) P.layer(rectAt(x, 0, 1.6, 2.6), shade(C.blue, -0.15)); for (let x = -a + 0.2; x <= a; x += 2.2) P.layer(rectAt(x, 0, 0.3, h1), C.wood); P.layer(rectAt(0, h1 - 0.45, W, 0.3), C.ochre); }), 0, 0, -D0, 0));
      for (const s of [-1, 1]) low.push(hingeW(g, wall(D0, h1, (P) => { P.fill(shade(C.plaster, -0.08)); P.felt(); for (const x of [-D0 / 2 + 0.15, 0, D0 / 2 - 0.15]) P.layer(rectAt(x, 0, 0.3, h1), C.wood); P.layer(rectAt(0, 1.4, D0, 0.25), C.wood); }), s * a, 0, -D0 / 2, s * Math.PI / 2));
      low.push(hingeW(g, wall(W, h1, (P) => { P.fill(shade(C.plaster, 0.02)); P.felt(); for (let x = -a + 2.2; x < a - 1; x += 4.4) lattice(P, x, 0.8, 2.4, 1.9);
        P.layer(rectAt(-4.4, 0, 2.2, 2.6), C.wood); for (const s of [-1, 1]) lattice(P, -4.4 + s * 0.52, 1.1, 0.8, 1.2);    // shut lattice doors
        P.layer(rectAt(4.4, 0, 2.2, 2.6), shade(C.wood, -0.55));                                                            // the open door: dark inside
        for (let x = -a + 0.15; x <= a; x += 2.2) P.layer(rectAt(x, 0, 0.3, h1), C.wood); P.layer(rectAt(0, 0, W, 0.5), C.ochre); }), 0, 0, 0));
      // the shop man in the open door, behind his counter
      { const [pts, paint] = person({ pose: 'fold', top: C.cream, low: C.tile }), m = card(pts, paint, pr); m.scale.setScalar(0.8); low.push(hingeW(g, m, 4.4, 0, 0.12));
        low.push(hingeW(g, card(rectAt(0, 0, 2.1, 0.95), (P) => { P.fill(C.wood); P.layer(rectAt(0, 0.72, 2.1, 0.23), C.ochre); for (const x of [-0.55, 0.55]) P.layer(rectAt(x, 0.12, 0.8, 0.48), shade(C.wood, 0.15)); }, pr), 4.4, 0, 0.3)); }

      yield;

      // the balcony floor rides up on the ground floor, its railings stand up from it
      const lid1 = G(), floor1 = G(); lid1.position.z = -D0; floor1.position.z = D0; lid1.add(floor1); g.add(lid1);
      const deckZ = 1.3, deck = card(rectAt(0, 0, W + 1.8, D0 + deckZ), plank(mix(C.straw, C.wood, 0.5)), pr, { back: 'mirror', folds: [] });
      deck.rotation.x = -Math.PI / 2; at(deck, 0, 0, deckZ, floor1);
      at(card(rectAt(0, -0.45, W + 1.8, 0.5), (P) => { P.fill(C.wood); for (let x = -a; x <= a; x += 1.1) P.layer(rectAt(x, -0.4, 0.3, 0.3), C.ochre); }, pr, { back: 'mirror' }), 0, 0.02, deckZ + 0.02, floor1);
      const rail = (w) => { const holes = []; for (let x = -w / 2 + 0.2; x < w / 2 - 0.5; x += 0.62) holes.push([[x, 0.25], [x + 0.42, 0.25], [x + 0.42, 0.85], [x, 0.85]]); return wall(w, 1.2, (P) => { P.fill(C.wood); P.layer(rectAt(0, 0.98, w, 0.22), mix(C.wood, C.ochre, 0.5)); P.layer(rectAt(0, 0.02, w, 0.18), shade(C.wood, -0.2)); }, { holes }); };
      const rails = [hingeW(floor1, rail(W + 1.8), 0, 0.04, deckZ, 0, -1)];
      rails.push(hingeW(floor1, rail(D0 + deckZ - 0.4), -(a + 0.85), 0.04, (deckZ - D0) / 2 + 0.2, -Math.PI / 2));   // the right end opens onto the side gallery

      { const gw = 2.1, gx = a + 0.9 + gw / 2, gd = D0 + deckZ, gal = card(rectAt(0, 0, gw, gd), plank(mix(C.straw, C.wood, 0.5)), pr, { back: 'mirror', folds: [] });
        gal.rotation.x = -Math.PI / 2; at(gal, gx, 0.005, deckZ, floor1);
        rails.push(hingeW(floor1, rail(gd - 0.4), a + 0.9 + gw, 0.04, (deckZ - D0) / 2 + 0.2, Math.PI / 2));
        at(card(rectAt(0, -0.3, gw, 0.32), wood(), pr, { back: 'mirror' }), gx, 0.02, deckZ + 0.02, floor1);        // only a kerb in front
        low.push(hingeW(g, wall(0.32, h1, wood()), a + 0.7 + gw, 0, deckZ - 0.2)); }

      yield;
      // the upper room, set back behind the balcony so the guests show
      const up = [], back = -D0 + 0.2, front = -1.1;
      up.push(hingeW(floor1, wall(W, h2, (P) => { P.fill(mix(C.straw, C.wood, 0.25)); P.felt(0.6); for (let x = -a + 2; x < a - 1; x += 3.3) { P.layer(rectAt(x, 0.9, 1.7, 1.9), mix(C.plaster, C.cream, 0.6)); P.layer(rectAt(x, 1.2, 1.2, 0.12), C.wood); } }), 0, 0, back));
      for (const s of [-1, 1]) up.push(hingeW(floor1, wall(D0 - 0.4, h2, (P) => { P.fill(mix(C.wood, C.straw, 0.25)); P.felt(); lattice(P, 0, 1.0, 2.6, 1.7); for (const x of [-D0 / 2 + 0.35, D0 / 2 - 0.35]) P.layer(rectAt(x, 0, 0.3, h2), C.wood); }), s * (a - 0.2), 0, -D0 / 2, s * Math.PI / 2));
      // lattice panels between the open bays, as painted: two servants' door on the left, the party's bay right of middle
      const panels = [[-7.7, 2.1], [-0.6, 2.2], [1.9, 1.8], [7.3, 2.2]];
      for (const [x, w] of panels) up.push(hingeW(floor1, wall(w, h2, (P) => { P.fill(mix(C.wood, C.straw, 0.25)); P.felt(); lattice(P, 0, 0.3, w - 0.35, h2 - 0.8); P.layer(rectAt(0, h2 - 0.35, w, 0.35), C.wood); }), x, 0, front));
      for (const x of [-a + 0.2, -3.9, 0.6, 3, a - 0.2]) up.push(hingeW(floor1, wall(0.32, h2, wood()), x, 0, 0.1));

      yield;
      // guests, servants and the party at table: paper on the balcony floor
      const folkAt = (parent, x, z, pose, look, k = 0.92) => { const [pts, paint] = person({ pose, hat: look.hat || 'cloth', top: look.top, low: C.tile, flip: !!look.flip }); const m = card(pts, paint, pr); m.scale.setScalar(k); return hingeW(parent, m, x, 0.03, z); };
      const guests = [];
      for (const [x, z, pose, look] of [[2.2, 0.35, 'sit', { top: C.cream }], [3.9, -0.45, 'eat', { top: C.blue, flip: true }], [5.6, -0.2, 'eat', { top: C.ochre, flip: true }],
        [-2.8, 0, 'fold', { top: C.green }]]) guests.push(folkAt(floor1, x, z, pose, look));
      // the two tables, painted bare: the party's and the one in the empty left bay, a few small pale bowls on each
      for (const [x, z] of [[4.0, 0.75], [-5.6, -0.2]]) { const [tp, tq] = dining(0, false), tm = card(tp, tq, pr); tm.scale.setScalar(0.85); guests.push(hingeW(floor1, tm, x, 0.03, z));
        for (const u of [-0.7, 0.05, 0.65]) guests.push(hingeW(floor1, card([[-0.2, 0.2], [0.2, 0.2], [0.11, 0], [-0.11, 0]], wood(C.cream), pr), x + u, 1.05, z + 0.06)); }
      guests.push(hingeW(floor1, card(rectAt(0, 0, 1.5, 0.16), wood(C.ink), pr), -2.8, 1.75, 0.18));                   // the waiter's tray
      for (const [x, c] of [[-3.15, C.cream], [-2.75, C.blue], [-2.35, C.cream]]) guests.push(hingeW(floor1, card(rectAt(0, 0, 0.3, 0.36), wood(c), pr), x, 1.9, 0.2));
      // the two in the side bay: one of them gets up to wave when the boat comes in
      guests.push(folkAt(floor1, a + 1.2, -1.3, 'eat', { top: C.blue, flip: true }, 0.9));
      const waver = G(); at(waver, a + 2.2, 0.04, deckZ - 0.15, floor1);
      { const [pts, paint] = person({ pose: 'wave', noArm: true, hat: 'cloth', top: C.ochre, low: C.tile }); const m = card(pts, paint, pr); m.scale.setScalar(0.95); waver.add(m);
        const [ap, aq] = armUp(C.ochre, false), arm = card(ap, aq, pr), pin = G(); at(pin, -0.32, 2.16, 0.12, waver); at(arm, 0, -0.19, 0, pin); waver.userData.arm = pin; pin.rotation.z = 2.35; }
      // a guest's cup, raised now and then
      const cup = G(); at(cup, 2.75, 1.75, 0.55, floor1);
      at(card([[0, -0.12], [0.75, 0.3], [0.7, 0.55], [0.95, 0.55], [0.95, 0.95], [0.55, 0.95], [0.55, 0.62], [-0.05, 0.2]], (P) => { P.fill(C.cream); P.layer(rectAt(0.75, 0.55, 0.4, 0.4), C.blue); }, pr), 0, 0, 0.1, cup);

      yield;
      // the skirt eave over the balcony, brackets under it, and the great roof above
      const lid2 = G(), eaves = G(); lid2.position.z = -D0; eaves.position.z = D0; lid2.add(eaves); g.add(lid2);
      for (let x = -a + 0.2; x <= a; x += 2.175) at(card([[-0.16, -0.7], [0.16, -0.7], [0.2, -0.45], [0.55, -0.3], [0.55, -0.12], [0.85, -0.08], [0.85, 0.12], [-0.85, 0.12], [-0.85, -0.08], [-0.55, -0.12], [-0.55, -0.3], [-0.2, -0.45]], (P) => { P.fill(shade(C.wood, -0.1)); P.layer(rectAt(0, -0.06, 1.7, 0.18), C.ochre); }, pr, { back: 'mirror' }), x, 0, 0.3, eaves);
      const slope = (len, run, w, paint, corner = 0.4) => card([[-w / 2 - corner, -corner * 0.6], [-w / 2 + 2, 0], [w / 2 - 2, 0], [w / 2 + corner, -corner * 0.6], [w / 2 - run, len], [-w / 2 + run, len]], paint, pr, { back: 'mirror', folds: [] });
      // skirt: from the wall face down and out
      const skirtL = Math.hypot(OUT + 0.3, 0.8), skirt = G(); at(skirt, 0, 0.75, 0.1, eaves);
      { const m = slope(skirtL, 0.2, W + 1.4, tiles(BROWN, 0.5), 0.35); at(m, 0, -skirtL, 0, skirt); }
      const frontRun = -ridgeZ + 0.3, L = Math.hypot(frontRun, rh), Lb = Math.hypot(-ridgeZ + 0.7, rh);
      const roofF = G(), roofB = G(); at(roofF, 0, 0.75, 0.3, eaves); at(roofB, 0, 0.75, -D0 - 0.7, eaves);
      roofF.add(slope(L, 0.9, W + 0.8, tiles(BROWN), 0.6)); roofB.add(slope(Lb, 0.9, W + 0.8, tiles(shade(BROWN, -0.08)), 0.6));
      const ridge = card([[-a + 0.1, -0.1], [a - 0.1, -0.1], [a + 0.1, 0.75], [a - 0.35, 0.8], [a - 0.75, 0.3], [-a + 0.75, 0.3], [-a + 0.35, 0.8], [-a - 0.1, 0.75]], (P) => { P.fill(shade(C.tile, -0.15)); P.layer(rectAt(0, 0.06, W, 0.12), mix(C.tile, C.cream, 0.5)); }, pr, { back: 'mirror' });
      at(ridge, 0, 0.75 + rh, ridgeZ, eaves);
      yield;
      // the gable ends close the roof
      const gables = [-1, 1].map((s) => { const m = card([[-D0 / 2 - 0.4, 0], [D0 / 2 + 0.4, 0], [0, rh]], (P) => { P.fill(shade(C.plaster, -0.05)); P.felt(); P.layer(rectAt(0, 0, 0.3, rh), C.wood); P.layer(rectAt(0, rh * 0.38, D0 * 0.7, 0.22), C.wood); P.layer(rectAt(0, 0, D0 + 0.8, 0.25), C.wood); }, pr, { back: 'mirror', folds: ['bottom'] });
        return hingeW(eaves, m, s * (a - 0.9), 0.75, ridgeZ, s * Math.PI / 2, -s); });
      // the little roof over the right-hand bay
      const side = G(); at(side, a + 0.1, 0.2, -D0 / 2, eaves);
      { const s = G(); s.rotation.y = Math.PI / 2; side.add(s); const l = Math.hypot(1.7, 0.7), t = G(); s.add(t); at(slope(l, 0.15, D0 - 0.4, tiles(BROWN, 0.5), 0.3), 0, -l, 0, t); side.userData.t = t; side.userData.a = -Math.atan2(1.7, 0.7); }
      g.userData.cup = cup; g.userData.waver = waver;

      // each piece grows up out of its own base line, tipping upright as it comes; at 0 there is nothing, so nothing pops in
      const lay = (list, k) => { for (const { pv, flat } of list) { pv.rotation.x = flat * 0.9 * (1 - k); pv.scale.y = Math.max(0.001, k); pv.visible = k > 0.002; } };
      g.userData.follow = (p) => {
        g.userData.p = p;
        // 1: ground floor stands. 2: the balcony floor is lifted, rails, room and guests stand on it. 3: the roof.
        const k1 = ss(0.02, 0.3, p), k2 = ss(0.34, 0.66, p), k3 = ss(0.68, 0.98, p);
        lay(low, k1); lay(rails, ss(0.3, 0.45, p)); lay(up, k2); lay(guests, ss(0.45, 0.7, p));
        // while folded, a floor hangs behind and under the page; it swings up onto the walls below it
        lid1.position.y = 0.06 + (h1 - 0.06) * k1; lid1.rotation.x = Math.PI / 2 * (1 - ss(0.06, 0.34, p));
        lid2.position.y = 0.14 + h1 * k1 + (h2 - 0.14) * k2; lid2.rotation.x = Math.PI / 2 * (1 - ss(0.4, 0.7, p));
        lid1.visible = p > 0.07; lid2.visible = p > 0.41; lid1.scale.z = Math.max(0.001, ss(0.07, 0.24, p)); lid2.scale.z = Math.max(0.001, ss(0.41, 0.58, p));
        waver.rotation.x = -(Math.PI / 2 - 0.02) * (1 - ss(0.5, 0.72, p)); cup.visible = p > 0.62;
        lay(gables, k3); for (const q of gables) q.pv.parent.position.y = 0.55 + 0.2 * k3;    // flat, they lie under the roof
        const up3 = (run) => Math.atan2(run, rh), flat = Math.PI / 2 - 0.01;
        roofF.rotation.x = -(flat + (up3(frontRun) - flat) * k3); roofB.rotation.x = flat + (up3(-ridgeZ + 0.7) - flat) * k3;
        ridge.position.y = 0.75 + rh * k3 + 0.02;
        skirt.rotation.x = -Math.atan2(OUT + 0.3, 0.8) * k2 - (Math.PI / 2) * (1 - k2); side.userData.t.rotation.x = side.userData.a * k2;
        for (let i = 0; i < eaves.children.length; i++) { const m = eaves.children[i]; if (m === skirt || m === roofF || m === roofB || m === ridge || m === side || gables.some((q) => q.pv.parent === m)) continue; m.rotation.x = -(Math.PI / 2) * (1 - k2); }
      };
      g.userData.follow(1);
      return g;
    }

    // ---- boats --------------------------------------------------------------------------------------------------------
    /** a boat from a to b (painted waterline), its stern at b unless stern: -1; o as lib/boat-dress.js */
    const vessel = (a, b, { beam = 2.8, h = 2.8, c = mix(C.wood, C.ochre, 0.4), height = 3, ...o } = {}) => {
      const [x0, z0] = full(...a), [x1, z1] = full(...b), x = (x0 + x1) / 2, z = (z0 + z1) / 2, L = Math.hypot(x1 - x0, z1 - z0);
      const node = paintedBoat(H, B, H.cardOpts(x, z), { L, beam, h, c, stern: 1, sternRise: 1.4, bowRise: 0.9, poles: 2, seed: Math.round(a[0] + a[1]), ...o });
      const hd = H.popup(null, null, { node, x, z, yaw: yawOf(a, b), height, self: true, level: true });
      K.claimArea(x, z, L, beam);
      return { hd, deck: node.userData.deck, x, z, L, yaw: yawOf(a, b) };
    };
    const crew = (v, list) => { for (const [u, w, pose, o = {}] of list) K.folk(pose, { parent: v.deck, x: u, z: w, order: v.hd.order + 2, scale: 0.85 }, o); };
    /** a heap of sacks or bales as one card */
    const bales = (key, o) => K.prop(key, () => [[[-1.7, 0], [1.7, 0], [1.85, 0.6], [1.2, 1.15], [0.55, 0.85], [0, 1.35], [-0.65, 0.9], [-1.3, 1.15], [-1.85, 0.55]], (P) => { P.fill(C.straw); P.felt(0.6); for (const [x, y] of [[-1.15, 0.55], [0, 0.65], [1.15, 0.55]]) { P.layer((g) => D.ell(g, x, y, 0.58, 0.5), shade(C.straw, 0.12)); P.layer(rectAt(x, y - 0.45, 0.14, 0.95), shade(C.wood, 0.15)); } }], o);

    // ---- large things, west to east -----------------------------------------------------------------------------------
    /** a folded house standing on its painted front edge */
    const house = (X, Y, yaw, o, c = BROWN) => { const [x, z] = full(X, Y), pr = H.cardOpts(x, z), node = B.house(pr, { c, ...o });
      // ridge-end beasts, curling inward
      for (const s of [-1, 1]) node.userData.parts.ridge.add(at(card([[-0.3, 0], [0.3, 0], [0.34, 0.5], [0.16, 0.95], [-0.3, 1.0], [-0.02, 0.72], [-0.1, 0.45], [-0.34, 0.3]].map(([u, v]) => [u * s, v]), (P) => { P.fill(shade(c, -0.28)); P.layer(rectAt(0, 0.06, 0.6, 0.14), mix(c, C.cream, 0.3)); }, pr), s * ((o.w ?? 8.4) / 2 + 0.2), 0.45, 0.06, G()));
      const h = H.popup(null, null, { node, x, z, yaw: level + yaw, height: (o.wh ?? 3.7) + (o.rh ?? 2.5) });
      const s = Math.sin(level + yaw), k = Math.cos(level + yaw), d = o.d ?? 5.2; K.claimArea(x - s * d / 2, z - k * d / 2, Math.abs(k) * (o.w ?? 8.4) + Math.abs(s) * d, Math.abs(s) * (o.w ?? 8.4) + Math.abs(k) * d); return h; };

    const [ix, iz] = full(12165, 1205), innNode = yield* inn(H.cardOpts(ix, iz));
    K.ref.inn = H.popup(null, null, { node: innNode, x: ix, z: iz, yaw: level, height: 11, self: true, level: true });
    K.claimArea(ix, iz - 3, 19, 7);
    yield;
    // the far bank and the street at the top left
    for (const [X, Y, yaw, o, c] of [[10520, 130, 0.25, { w: 10, d: 6, wh: 3, rh: 2.4 }], [10990, 20, 0.45, { w: 7, d: 5, wh: 2.8, rh: 2 }, mix(C.tile, C.ochre, 0.15)], [11120, 165, 0.55, { w: 7.5, d: 5, wh: 2.8, rh: 2 }],
      [11330, 40, 0.35, { w: 7, d: 4.5, wh: 2.6, rh: 1.8 }, shade(BROWN, 0.1)]]) { house(X, Y, yaw, o, c ?? BROWN); yield; }
    const TILE = [tiles(BROWN), tiles(shade(BROWN, -0.09))];             // the same printed tile as the folded houses
    const flatPale = (P) => { P.fill(mix(C.plaster, C.straw, 0.4)); P.felt(0.5); };
    const boards = (k) => (P) => { const b = P.box, c = shade(mix(C.straw, C.cream, 0.45), k); P.fill(c); P.felt(0.4); for (let y = b.y0 + 0.28; y < b.y1; y += 0.34) P.layer(rectAt((b.x0 + b.x1) / 2, y, b.w, 0.07), shade(c, -0.3)); };
    // the long narrow roof beside the wheelwright
    traced(K, [[TILE[1], [[10480, 668, 3.6], [10545, 645, 3.6], [10405, 342, 4.6], [10370, 362, 4.6]]], ['wall', [down([10545, 645, 3.6]), down([10560, 560, 3.6]), [10405, 342, 4.6], [10545, 645, 3.6]]], ridge([10370, 362, 4.6], [10405, 342, 4.6], 0.3)]); yield;
    // the joined roofs of the near bank, each face where it is painted [X, Y, height]
    { const A = [10716, 872, 6.5], B1 = [10372, 1092, 6.5], E = [10285, 1235, 3.8], F = [10575, 1270, 3.8], D1 = [10890, 982, 3.8];
      traced(K, [[TILE[0], [F, D1, A, B1]], [TILE[1], [[10300, 1085, 4.2], [10590, 890, 4.2], A, B1]], ['wall', [down(E), down(F), F, B1, E]], ridge(B1, A), ridge(F, B1, 0.3), ridge(D1, A, 0.3), ridge(E, B1, 0.3)]); yield; }
    { const A = [10682, 982, 5.8], B1 = [11640, 992, 5.8];
      traced(K, [[TILE[0], [[10735, 1205, 3.6], [11640, 1210, 3.6], B1, A]], ridge(A, B1), ridge([10735, 1205, 3.6], A, 0.3), [flatPale, [[11310, 1197, 4.3], [11450, 1197, 4.3], [11466, 1155, 4.7], [11330, 1155, 4.7]]], [flatPale, [[11450, 1197, 4.3], [11502, 1195, 4.1], [11466, 1155, 4.7]]]]); yield; }
    // the small pale gabled vent on that roof
    traced(K, [[boards(0), [[11343, 1112, 5], [11372, 1098, 5.6], [11390, 1068, 5.9], [11356, 1080, 5.3]]], [boards(-0.1), [[11372, 1098, 5.6], [11408, 1112, 5], [11422, 1080, 5.3], [11390, 1068, 5.9]]],
      ['wall', [[11343, 1112, 5], [11408, 1112, 5], [11372, 1098, 5.6]]]]); yield;
    { const A = [11030, 1044, 6.6], B1 = [10732, 1236, 6.6], E = [10505, 1400, 3.9], F = [10925, 1400, 3.9], D1 = [11258, 1192, 3.9];
      traced(K, [[TILE[1], [F, D1, A, B1]], [TILE[0], [E, B1, A, [10790, 1150, 4.2]]], ['wall', [down(E), down(F), F, B1, E]], ridge(B1, A), ridge(F, B1, 0.3), ridge(D1, A, 0.3), ridge(E, B1, 0.3)]); yield; }
    { const A = [11092, 1200, 6], B1 = [11640, 1208, 6];
      traced(K, [[TILE[1], [[11150, 1415, 4], [11640, 1420, 4], B1, A]], [TILE[0], [[11150, 1415, 4], A, [11046, 1302, 4]]], ridge(A, B1), ridge([11046, 1302, 4], A, 0.3), ridge([11150, 1415, 4], A, 0.3)]); yield; }
    { const A = [11804, 1036, 6.6], B1 = [11440, 1365, 6.6], F = [11640, 1520, 3.9], D1 = [11935, 1135, 3.9];
      traced(K, [[TILE[1], [F, D1, A, B1]], [TILE[0], [B1, A, [11700, 1060, 4.6], [11420, 1300, 4.6]]], ['wall', [down([11420, 1460, 3.9]), down(F), F, B1, [11420, 1460, 3.9]]], ridge(B1, A), ridge(F, B1, 0.3), ridge(D1, A, 0.3)]); yield; }
    // the small gable west of the bare tree, and the roof behind it
    { const A = [11450, 990, 5], B1 = [11578, 995, 5];
      traced(K, [[TILE[1], [[11450, 1180, 3.2], [11515, 1178, 3.2], B1, A]], ['wall', [down([11515, 1178, 3.2]), down([11600, 1150, 3.2]), [11600, 1150, 3.2], B1, [11515, 1178, 3.2]]], ridge(A, B1), ridge([11515, 1178, 3.2], B1, 0.3)]); yield; }
    traced(K, [[TILE[0], [[11610, 1070, 3.4], [11880, 1072, 3.4], [11890, 968, 4.8], [11660, 965, 4.8]]], ridge([11660, 965, 4.8], [11890, 968, 4.8])]); yield;
    // the near roofs east of them: warm and weathered tile
    const PALE = mix(BROWN, C.cream, 0.15), DARK = shade(BROWN, -0.12);
    for (const [X, Y, yaw, o, c] of [
      [12270, 1335, 0.0, { w: 9, d: 3.4, wh: 1.4, rh: 1.3 }, PALE],
      [12555, 1360, -1.15, { w: 7, d: 5.5, wh: 2.4, rh: 2.6 }, BROWN],
      [12640, 1165, -1.25, { w: 6, d: 4, wh: 1.2, rh: 1.4 }, DARK],
    ]) { house(X, Y, yaw, o, c); yield; }
    yield;

    // ---- the big tiled eating house: a deep roof, its plaster gable to the front, a lower eave, open below -------------
    { const gable = (P) => { const b = P.box, cx = (b.x0 + b.x1) / 2; P.fill(shade(C.plaster, 0.02)); P.felt();
        P.layer(rectAt(cx, b.y0, b.w, 0.3), C.wood); P.layer(rectAt(cx, b.y0 + b.h * 0.42, b.w * 0.6, 0.24), C.wood);
        for (const x of [cx - b.w * 0.25, cx, cx + b.w * 0.25]) P.layer(rectAt(x, b.y0, 0.26, x === cx ? b.h : b.h * 0.45), C.wood); };
      const R0 = [10845, 443, 7.2], R1 = [11083, 633, 7.2];
      const E = [[10956, 792, 4], [11336, 785, 4], [11262, 731, 4.6], [10905, 731, 4.6]];
      traced(K, [[TILE[0], [[10702, 570, 4.4], [10810, 766, 4.4], R1, R0]], [TILE[1], [[11280, 735, 4.4], [11064, 526, 4.4], R0, R1]],
        [TILE[1], [[11222, 659, 4.4], [11045, 526, 4.4], [11108, 503, 5.6], [11285, 627, 5.6]]],
        [gable, [E[3], E[2], R1]], [TILE[0], E], ridge(R0, R1, 0.4), ridge([10810, 766, 4.4], R1, 0.25), ridge([11108, 503, 5.6], [11285, 627, 5.6], 0.3)],
      { posts: [E[0], [11083, 790, 4], [11200, 788, 4], E[1], E[3], E[2], [10810, 766, 4.3], [10702, 570, 4.3]] });
      const [x, z] = full(11050, 830); K.claimArea(x, z, 15, 6); }
    // its tables, bare boards and benches, where they are painted
    for (const [X, Y] of [[11007, 892], [11160, 890], [11280, 882], [10766, 800], [10842, 866], [10620, 240], [10700, 185], [11245, 135], [11420, 950]]) desk(K, X, Y, level);
    yield;
    // lattice mat awnings and the round mat umbrellas
    for (const [X, Y, yaw, o] of [[10490, 1040, -0.1, { w: 7, d: 3, h: 3.4 }], [11420, 790, 0.3, { w: 6, d: 3, h: 3 }], [11060, 540, 0.55, { w: 3.6, d: 2.4, h: 3.8 }]]) K.put(X, Y, (pr) => B.shed(pr, o), { yaw: level + yaw });
    for (const [X, Y, r] of [[11335, 720, 2.2], [11150, 1030, 1.9], [11335, 1020, 1.8]]) K.umbrella(X, Y, { r, h: 3 });
    K.table(10480, 745, 0, true); K.table(10545, 725, 2, true);   // the wheelwright's neighbour: two laden tables, open to the sky
    yield;

    // the river: the tight cluster of moored boats at the bend, the long passenger boat on the near bank
    vessel([11480, 112], [11540, 232], { beam: 3.6, h: 2.8, cabins: [{ x: 0, w: 2.6, wh: 1, rh: 0.8 }], sternAwning: true }); yield;
    const b2 = vessel([11305, 205], [11540, 270], { mats: [{ x: -0.5, len: 5.5, arch: 1.5 }], cargo: 5, sternAwning: true }); yield;
    const m3 = vessel([11545, 268], [11765, 335], { cabins: [{ x: -0.4, w: 3.8, wh: 1.2, rh: 0.8, awning: 2 }], cargo: 3, sternAwning: true }); yield;
    const b4 = vessel([11325, 315], [11590, 388], { beam: 2.7, h: 2.4, mats: [{ x: -1.2, len: 4, arch: 1.3, dark: 1 }], cargo: 4, c: mix(C.wood, C.tile, 0.35) }); yield;
    const b5 = vessel([11590, 392], [11815, 420], { mats: [{ x: 0, len: 4.6, arch: 1.9 }], c: C.wood, sternAwning: true }); yield;
    const m6 = vessel([11345, 468], [12040, 598], { beam: 3.8, h: 3.5, c: mix(C.wood, C.ochre, 0.55), cabins: [{ x: 0.2, w: 13.5, wh: 1.4, rh: 0.7, awning: 3 }], cargo: 12, poles: 3, sternAwning: true, height: 4 }); yield;
    crew(b2, [[b2.L / 2 - 0.8, 0.5, 'sit', { flip: true }]]); crew(b4, [[b4.L / 2 - 1, 0.4, 'squat', { flip: false }]]); crew(b5, [[-b5.L / 2 + 0.7, 0.4, 'haul', { flip: true }]]);
    crew(m6, [[-8.6, 0.5, 'sit', { flip: false }]]); crew(m3, [[-2.9, 0.4, 'sit', { flip: true }]]);
    vessel([11570, 55], [11765, 80], { beam: 2.2, h: 1.4, cabins: [{ x: 0, w: 3.6, wh: 1, rh: 0.6, awning: 1 }], cargo: 0, poles: 1, sternRise: 1, bowRise: 0.7 }); yield;
    // under way: the mast boat coming down, and the crewed boat that will draw in
    const u2 = vessel([12210, 75], [12335, 225], { beam: 3.4, h: 2.8, cabins: [{ x: 2, w: 2.6, wh: 1.1, rh: 0.7 }], mats: [{ x: -1.3, len: 3, arch: 1.3 }], cargo: 5, sternAwning: true,
      mast: { x: -0.2, L: 8, angle: 1.5, foot: 0.6, y0: 1.6 } });
    crew(u2, [[u2.L / 2 - 0.8, 0.7, 'pole', { flip: false }]]); yield;
    const u1 = K.ref.boat = vessel([11880, 235], [12175, 365], { beam: 3.6, h: 3, cabins: [{ x: -0.4, w: 3.2, wh: 1.2, rh: 0.8 }], mats: [{ x: -3.2, len: 2.6, arch: 1.4 }], cargo: 6 });
    crew(u1, [[u1.L / 2 - 0.7, -0.4, 'pole', { flip: false }], [u1.L / 2 - 1.6, 0.9, 'haul', { flip: false }], [u1.L / 2 - 2.5, 0.2, 'haul'], [-u1.L / 2 + 0.8, 0.6, 'shout', { flip: true }], [-u1.L / 2 + 1.7, 1.1, 'point', { flip: true }],
      [u1.L / 2 - 3.3, 0.7, 'haul', { flip: false }], [u1.L / 2 - 2.0, -0.9, 'haul'], [-u1.L / 2 + 1.1, -0.6, 'shout', { flip: true }]]); yield;   // the painting packs both ends
    // the gangplank from the bank to the moored boats, and the long sweep lying out from the passenger boat
    for (const [a, b, w, y, col] of [[[11215, 308], [11335, 380], 0.5, 0.35, mix(C.wood, C.straw, 0.3)], [[11190, 500], [11520, 565], 0.22, 0.9, C.beam]]) {
      const [x0, z0] = full(...a), [x1, z1] = full(...b), L = lenOf(a, b), n = G(), pr = H.cardOpts(x0, z0), m = card(rectAt(0, -w / 2, L, w), plank(col), pr, { back: 'mirror', folds: [] });
      m.rotation.x = -Math.PI / 2; at(m, 0, y, 0, n); n.userData.follow = () => {};
      H.popup(null, null, { node: n, x: (x0 + x1) / 2, z: (z0 + z1) / 2, yaw: yawOf(a, b), height: 1, self: true, level: true });
    }
    yield;

    // ---- trees ----------------------------------------------------------------------------------------------------------
    // the old forked tree beside the wheelwright: thick rugged brown-grey trunks with burls, forking low, claw twigs.
    // Traced on the scan: [X, Y, width px]; thicker toward the foot
    { const WOOD = [
        [[10640, 848, 52], [10628, 800, 40], [10613, 695, 34], [10590, 617, 34], [10559, 586, 30], [10551, 525, 27], [10548, 455, 25], [10528, 416, 22], [10517, 370, 21], [10490, 316, 18], [10455, 262, 13], [10443, 210, 7]],
        [[10660, 848, 56], [10684, 741, 36], [10690, 664, 30], [10694, 563, 27], [10706, 525, 24], [10737, 486, 22], [10783, 424, 19], [10806, 355, 15], [10808, 277, 11], [10790, 225, 6]],
        [[10612, 690, 24], [10633, 648, 20], [10644, 548, 18], [10662, 494, 17], [10714, 463, 13], [10745, 425, 9], [10742, 370, 5]],
        [[10662, 494, 14], [10671, 432, 12], [10652, 355, 9], [10629, 300, 6], [10598, 270, 4]],
        [[10548, 455, 12], [10590, 432, 10], [10598, 385, 7], [10622, 360, 4]], [[10525, 405, 10], [10562, 357, 8], [10613, 331, 4]],
        [[10737, 486, 12], [10791, 470, 10], [10861, 520, 7], [10892, 562, 4]], [[10806, 355, 9], [10866, 340, 7], [10930, 300, 4]],
        [[10808, 285, 8], [10868, 248, 6], [10946, 262, 3]], [[10490, 316, 8], [10438, 300, 6], [10412, 262, 3]], [[10783, 424, 8], [10740, 345, 5], [10705, 300, 3]]];
      const thick = (Y) => 1.15 + 0.4 * Math.min(1, Math.max(0, (Y - 320) / 380));
      gnarled(K, 10650, 852, WOOD.map((l) => l.map(([X, Y, w]) => [X - 10650, 852 - Y, w * thick(Y)])), { seed: 29, low: 330,
        knots: [[10545, 450, 9], [10560, 600, 11], [10603, 615, 8], [10680, 685, 9], [10686, 766, 12]].map(([X, Y, q]) => [X - 10650, 852 - Y, q]) }); }
    yield;
    // the willow behind the eating house: its foot stands behind the roof, so only the crown shows
    yield* willow(K, 10880, 500, { height: 420, tone: 'grey', seed: 31 });
    // the big bare tree west of the inn, and the pale crowns across its foot
    for (const [X, Y, s, seed] of [[11772, 1080, 1.3, 2], [11960, 1500, 0.95, 3], [12420, 1540, 0.95, 4]]) { forkTree(K, X, Y, s, seed); yield; }
    for (const [X, Y, s] of [[11990, 1575, 0.8], [12180, 1565, 0.85], [12340, 1590, 0.9], [12630, 1525, 0.8]]) { K.willow(X, Y, s); yield; }
    forkTree(K, 10330, 160, 0.8, 8);
    // pale fan willows behind the inn's right half (same feet as in bridge.js), a green one, a low one before its left corner
    for (const [X, Y, height, seed] of [[12500, 880, 440, 37], [12645, 720, 440, 41], [12640, 960, 400, 43]]) yield* willow(K, X, Y, { height, tone: 'grey', seed });
    K.willow(11880, 1270, 0.48, 2); yield;
    yield;

    // ---- people and small things --------------------------------------------------------------------------------------
    const all = K.data.people.filter((p) => !(p.u === 10305 && p.v === 500));   // the bent wheelwright is placed below
    const rest = all.filter((p) => p.act !== 'pull');
    // a few figures a step: printing them all at once stalls the scroll
    function* place(list, o) { const out = []; for (let i = 0; i < list.length; i += 3) { out.push(...K.people(list.slice(i, i + 3), o).handles); yield; } return out; }
    K.ref.people = yield* place(rest, { space: 0.85 });
    // guests sit up against their tables, closer than the usual spacing
    const got = new Set(K.ref.people.map((h) => h.data));
    yield* place(rest.filter((p) => !got.has(p)), { space: 0.25 });
    yield* place(all.filter((p) => p.act === 'pull'), { drop: 45, space: 0.6 });
    for (const [X, Y] of [[10345, 292], [10420, 316]]) K.person('beast', { x: full(X, Y)[0], z: full(X, Y)[1] }, { flip: true, wicker: true, down: true });   // the two pack donkeys behind street-east's front one
    yield;
    // the wheelwright's wheel lies flat on the ground: a thin wooden rim, plain thin spokes, a small hub
    { const R = 2.15, N = 12, ring = (r, a) => [r * Math.cos(a), R + r * Math.sin(a)];
      const holes = Array.from({ length: N }, (_, i) => { const a = i * 2 * Math.PI / N, b = a + 2 * Math.PI / N, arc = (r, p, q) => Array.from({ length: 5 }, (_, k) => ring(r, p + (q - p) * k / 4));
        return [...arc(R - 0.24, a + 0.035, b - 0.035), ...arc(0.42, b - 0.16, a + 0.16)]; });
      const wheel = (P) => { P.fill(shade(C.wood, 0.08)); P.felt(0.4); P.layer((g) => D.ell(g, 0, R, 0.3, 0.3), shade(C.wood, -0.3)); };
      const [x, z] = full(10325, 602), pr = H.cardOpts(x, z), node = G(), m = card(Array.from({ length: 36 }, (_, i) => ring(R, i * Math.PI / 18)), wheel, pr, { back: 'mirror', folds: [], holes });
      m.rotation.x = -Math.PI / 2; m.scale.y = 0.6; at(m, 0, 0.2, R * 0.6, node);   // squeezed in depth to the painted ellipse
      node.userData.follow = (p) => { node.visible = p > 0.002; node.scale.setScalar(Math.max(0.001, p)); };
      H.popup(null, null, { node, x, z, yaw: level, height: 0.5, self: true, level: true }); }
    // the lumber and cut pieces in front of it: [X0, Y0, X1, Y1, width px, course]
    { const [cx, cz] = full(10390, 655), pr = H.cardOpts(cx, cz), node = G();
      [[10318, 668, 10420, 682, 9, 0], [10330, 645, 10352, 690, 8, 1], [10345, 628, 10385, 680, 9, 2], [10365, 625, 10398, 678, 7, 1], [10392, 632, 10412, 686, 8, 2], [10322, 650, 10402, 640, 7, 0], [10352, 660, 10455, 668, 8, 1],
        [10398, 648, 10462, 628, 7, 0], [10405, 662, 10470, 645, 6, 2], [10420, 625, 10440, 675, 6, 0], [10425, 682, 10468, 672, 10, 0], [10312, 640, 10336, 646, 12, 0], [10314, 672, 10338, 684, 13, 1], [10410, 590, 10450, 622, 6, 0], [10438, 608, 10470, 600, 5, 1]]
        .forEach(([X0, Y0, X1, Y1, w, k], i) => {
          const [x0, z0] = full(X0, Y0), [x1, z1] = full(X1, Y1), turn = G(), wd = w / 33, m = card(rectAt(0, -wd / 2, Math.hypot(x1 - x0, z1 - z0), wd), wood(shade(mix(C.wood, C.straw, 0.45), 0.1 * (i % 3 - 1))), pr, { back: 'mirror', folds: [] });
          m.rotation.x = -Math.PI / 2; turn.add(m); turn.rotation.y = Math.atan2(z0 - z1, x1 - x0); at(turn, (x0 + x1) / 2 - cx, 0.08 + k * 0.09, (z0 + z1) / 2 - cz, node);
        });
      node.userData.follow = (p) => { node.visible = p > 0.002; node.scale.setScalar(Math.max(0.001, p)); };
      H.popup(null, null, { node, x: cx, z: cz, height: 0.5, self: true, level: true }); }
    yield;
    // three thin poles tied at the top, a round basket slung between them, and the little chopping stand beside it
    { const box = [-64, 52, 0, 200];
      const tri = sheetCanvas(box, 4, (g) => {
        const wood = '#4e3f30', cane = '#6e5636';
        for (const [cx, x] of [[-46, -52], [-6, 8], [44, 36]]) inkStroke(g, Array.from({ length: 9 }, (_, i) => { const t = i / 8, m = 1 - t; return [2 * m * t * cx + t * t * x, 190 * m * m + 2 * m * t * 165]; }), 4, 6, wood);
        for (const x of [-30, -8, 16, 32]) inkStroke(g, [[0, 182], [x, 108]], 1.8, 1.8, cane);              // the slings
        g.fillStyle = '#a98a58'; g.beginPath(); g.ellipse(0, 108, 36, 18, 0, Math.PI, Math.PI * 2); g.ellipse(0, 108, 36, 8, 0, 0, Math.PI); g.fill();
        for (let x = -30; x <= 30; x += 7) inkStroke(g, [[x, 112], [x * 0.75, 94]], 1.6, 1.6, cane);
        for (const [y, rx] of [[108, 36], [99, 32]]) { g.strokeStyle = cane; g.lineWidth = 3; g.beginPath(); g.ellipse(0, y, rx, 8, 0, Math.PI, Math.PI * 2); g.stroke(); }
        inkStroke(g, [[-5, 184], [5, 186]], 6, 6, wood); inkStroke(g, [[0, 186], [0, 196]], 4, 3, wood);      // the lashing
      });
      parallelHinge(K, [cutout(K, tri, box, 1 / 34)], 10350, 545, { sway: 0.05, height: 6 }); }
    K.card(10398, 498, [[[-0.75, 0], [-0.5, 0], [-0.4, 0.7], [0.4, 0.7], [0.5, 0], [0.75, 0], [0.62, 0.75], [0.85, 0.8], [0.85, 1.1], [-0.85, 1.1], [-0.85, 0.8], [-0.62, 0.75]], (P) => { P.fill(C.wood); P.layer(rectAt(0, 0.82, 1.7, 0.28), shade(C.wood, 0.18)); }]);
    K.card(10500, 700, GEAR.planks());
    { const [x, z] = full(10400, 590); K.folk('squat', { x, z }, { flip: false }); }   // the second wheelwright, down at his work
    { const [x, z] = full(10310, 578); K.folk('bend', { x, z }, { flip: true, hat: 'bun', top: C.cream }); }   // the first, bent over the wheel's rim
    for (const [X, Y, s] of [[10560, 780, 0.7], [11130, 345, 0.6]]) bales(`bank${s}`, { x: full(X, Y)[0], z: full(X, Y)[1], scale: s });
    yield;

    // ---- calm life ------------------------------------------------------------------------------------------------------
    const moored = [m3, m6, u2].map((v) => ({ v, p: rnd() * 6 }));
    const { cup, waver } = innNode.userData;
    K.onStep((t) => {
      for (const { v, p } of moored) { v.deck.parent.rotation.x = 0.022 * Math.sin(t * 1.3 + p); v.deck.parent.position.y = 0.05 * Math.sin(t * 1.7 + p); }
      cup.rotation.z = 0.5 * ss(0.55, 0.9, Math.sin(t * 0.9));
      if (!K.film) u1.deck.parent.rotation.x = 0.03 * Math.sin(t * 1.5);
    });
  },

  film(H, K) {
    const { THREE, full } = K, inn = K.ref.inn, node = inn.pivot.children[0], { waver } = node.userData, arm = waver.userData.arm, u1 = K.ref.boat;
    const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    // the boat's way, painting px: from where it is painted, round the bend, to lie level along the bank behind the inn
    const way = [full(12028, 300), full(12360, 390), full(12265, 590)], yaw0 = u1.yaw, yaw1 = Math.atan2(full(11000, 700)[1] - full(12000, 700)[1], 1000);
    const cam = (t) => { const k = ss(0.5, 9, t), [x, z] = full(11800 + 430 * k, 850 + 40 * k); return { x, z, dist: 72 - 20 * k }; };
    const lit = new THREE.Vector3(1e9, 0, 0); let blur;
    H.setCameraController((t, dt, c) => {
      const { x, z, dist } = cam(t), p = (41 + 5 * ss(4, 8, t)) * Math.PI / 180;            // a little higher: the boat clears the ridge
      c.target.set(x, 2.6, z); c.camera.position.set(x, 2.6 + Math.sin(p) * dist, z + Math.cos(p) * dist); c.camera.lookAt(c.target);
      // the lens follows the boat in, then comes down to the balcony
      const f = ss(3.4, 5, t) * (1 - ss(6.4, 7.4, t)), e = ss(6.4, 7.4, t), g = u1.hd.group.position, [bx, bz] = full(12290, 850);
      // the boat and the balcony are a street apart: a shallower blur at the end keeps both readable
      blur ??= c.post.o.maxBlur; c.post.o.maxBlur = blur * (1 - 0.6 * ss(3.4, 5, t) - 0.25 * ss(6.4, 8, t));
      c.setFocus(x + (g.x - x) * f * 0.4 + (bx - x) * e, 2.6 + 1.4 * e, z + (g.z - z) * f * 0.4 + (bz - z) * e);
      if (lit.distanceTo(c.target) > 4) fitShadow(c.lights, lit.copy(c.target));
    });
    H.onRestart(() => lit.set(1e9, 0, 0));

    // fold up west to east; what stands on something (crews, cabins, the mast) rises after it
    const at = new THREE.Vector3(), all = H.hinges.map((h) => { let up = 0; for (let o = h.group.parent; o; o = o.parent) if (H.hinges.some((q) => q.pivot === o)) up++; return { h, up, x: h.group.getWorldPosition(at).x }; });
    const xs = all.map((a) => a.x), lo = Math.min(...xs), span = Math.max(...xs) - lo;
    H.cue(0.02, () => { for (const { h, up, x } of all) H.fold(h, true, h === inn ? 1.1 : 0.45 + (x - lo) / span * 2.6 + up * 0.35 + h.jit * 6); });
    for (const [s, size] of [[2.35, 0.8], [3.5, 0.95]]) H.cue(s, () => H.recordFlap({ size, up: true, key: `floor${s}` }));
    H.onStep((t) => {
      node.userData.follow(ss(1.1, 4.6, t));                                  // the 脚店 floor by floor, slower than a card
      const k = ss(3.6, 7.8, t), [a, b, c] = way, q = (i) => (1 - k) * (1 - k) * a[i] + 2 * k * (1 - k) * b[i] + k * k * c[i];
      u1.hd.group.position.x = q(0); u1.hd.group.position.z = q(1); u1.hd.group.rotation.y = yaw0 + (yaw1 - yaw0) * ss(0.25, 1, k);
      // a small nudge against the bank, dying away
      u1.deck.parent.rotation.x = 0.03 * Math.sin(t * 1.5) * (1 - ss(7, 8, t)) + (t > 7.8 ? 0.05 * Math.sin((t - 7.8) * 7) * Math.exp(-(t - 7.8) * 2.5) : 0);
      const w = ss(6.8, 7.4, t) * (1 - ss(9.5, 10, t) * 0.3); arm.rotation.z = 2.35 + w * (0.3 * Math.sin(t * 7) - 2.35);
      for (const { h } of all) h.group.visible = h === inn ? node.userData.p > 0.03 : h.p > 0.015;   // lying flat it is the painting again
    });
  },
};
