// 城内 (X 0-3900): 赵太丞家, the well under the old willow, the umbrella stalls, the storytellers, the side street with
// its mule carts and 孙羊正店 behind its 彩楼欢门. All positions are full-scroll px (SEGMENTS.md).

import { sedanChair, folkPaint } from './street-west.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { C, person, donkey, table } from '../pieces.js';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { sheetCanvas, cutout, parallelHinge, bezPts, inkStroke, oval, poly } from '../lib/willow.js';

const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export default {
  id: 'city', name: '城内', x: [0, 3900], home: [3010, 800], seed: 101, people: './assets/people/city.json',
  view: { dist: 68 },

  *build(K) {
    const { H, B, P2, THREE, full, rnd } = K;
    const { mix, shade, draw2: D } = P2, rectAt = (cx, y0, w, h) => [[cx - w / 2, y0], [cx + w / 2, y0], [cx + w / 2, y0 + h], [cx - w / 2, y0 + h]];
    const G = () => new THREE.Group();
    const card = (pts, paint, pr, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: pr.pxPerUnit, effects: pr.effects, seed: pr.seed + (pr.n = (pr.n || 0) + 1), ...o });
    const put = (m, x, y, z, parent, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };
    const yawOf = (a, b) => { const [x0, z0] = full(...a), [x1, z1] = full(...b); return Math.atan2(z0 - z1, x1 - x0); };
    const level = yawOf([1000, 700], [3000, 700]);                 // a line that runs along the painting
    const word = (k, x, y, ch, size, ink = C.ink) => { k.save(); k.translate(x, y); k.scale(size / 100, -size / 100); k.fillStyle = ink; k.font = 'bold 100px "QM Kai"'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(ch, 0, 0); k.restore(); };
    /** a construction at a painted spot: make(cardOpts) => Group */
    const node = (X, Y, make, { yaw = level, ...o } = {}) => { const [x, z] = full(X, Y); const pr = H.cardOpts(x, z); return H.popup(null, null, { node: make(pr), x, z, yaw, height: 5, ...o }); };
    const TILE = mix(C.tile, C.ochre, 0.36), BROWN = mix(C.tile, C.ochre, 0.42), SLATE = shade(TILE, 0.08), DUN = mix(C.tile, C.ochre, 0.37);   // the street's roof mix
    const wood = (c = C.wood) => (P) => { P.fill(c); P.felt(0.4); };

    // ---- sign boards: a board of characters on two feet -----------------------------------------------------------------
    const sign = (X, Y, text, { h = 7, w = 1.3, bg = C.cream, frame = C.wood, ink, yaw = 0.05 } = {}) => node(X, Y, (pr) => {
      const g = G(), n = [...text].length, step = (h - 1.2) / n;
      g.add(card(rectAt(0, 0, w + 0.5, 0.45), wood(shade(frame, -0.2)), pr));
      put(card([[-w / 2, 0.35], [w / 2, 0.35], [w / 2, h - 0.3], [w / 2 + 0.25, h - 0.2], [0, h + 0.35], [-w / 2 - 0.25, h - 0.2], [-w / 2, h - 0.3]], (P) => {
        P.fill(frame); P.layer(rectAt(0, 0.6, w - 0.34, h - 1.05), bg);
        P.draw((k) => [...text].forEach((c, i) => word(k, 0, h - 0.65 - step * (i + 0.5), c, Math.min(w - 0.42, step * 0.95), ink)));
      }, pr), 0, 0, 0.05, g);
      return g;
    }, { yaw });

    // ---- a mule cart: bed, two wheels, rails, shafts, a load. dir: +1 the shafts point right ----------------------------
    const wheel = (pr, r) => card(Array.from({ length: 24 }, (_, i) => [Math.cos(i / 24 * 6.283) * r, r + Math.sin(i / 24 * 6.283) * r]), (P) => {
      P.fill(shade(C.wood, -0.25)); P.layer((g) => D.ell(g, 0, r, r * 0.8, r * 0.8), shade(C.straw, -0.05));
      P.draw((k) => { k.strokeStyle = shade(C.wood, -0.35); k.lineWidth = 0.17; for (let i = 0; i < 8; i++) { k.beginPath(); k.moveTo(0, r); k.lineTo(Math.cos(i / 8 * 6.283) * r * 0.82, r + Math.sin(i / 8 * 6.283) * r * 0.82); k.stroke(); } });
      P.layer((g) => D.ell(g, 0, r, r * 0.18, r * 0.18), C.wood);
    }, pr, { back: 'mirror' });
    const barrel = (pr, w, h) => card([[-w * 0.38, 0], [w * 0.38, 0], [w / 2, h * 0.28], [w / 2, h * 0.7], [w * 0.4, h * 0.94], [w * 0.22, h * 1.06], [-w * 0.22, h * 1.06], [-w * 0.4, h * 0.94], [-w / 2, h * 0.7], [-w / 2, h * 0.28]], (P) => {
      P.fill(mix(C.straw, C.wood, 0.35)); P.felt(0.5); for (let x = -w / 2 + 0.3; x < w / 2; x += 0.45) P.layer(rectAt(x, 0, 0.08, h), shade(C.wood, -0.05), { depth: 0.3 });
      for (const y of [h * 0.08, h * 0.45, h * 0.8]) P.layer(rectAt(0, y, w, h * 0.1), shade(C.wood, -0.15));
      P.layer((g) => D.ell(g, 0, h * 0.93, w * 0.38, h * 0.11), shade(C.wood, -0.3)); P.layer((g) => D.ell(g, 0, h * 0.94, w * 0.3, h * 0.075), mix(C.straw, C.cream, 0.3));
    }, pr, { back: 'mirror' });
    const cart = (X, Y, { dir = 1, load = 'sacks', yaw = 0, w = 5.6 } = {}) => node(X, Y, (pr) => {
      const g = G(), a = w / 2;
      for (const s of [-1, 1]) put(wheel(pr, 1.35), -0.3 * dir, 0, s * 1.35, g);
      const bed = card(rectAt(0, -1.2, w, 2.4), (P) => { P.fill(C.beam); for (let x = -a + 0.35; x < a; x += 0.7) P.layer(rectAt(x, -1.2, 0.5, 2.4), shade(C.beam, 0.12)); }, pr, { back: 'mirror', folds: [] });
      bed.rotation.x = -Math.PI / 2; put(bed, 0, 1.5, 0, g);
      const holes = []; for (let x = -a + 0.25; x < a - 0.6; x += 0.8) holes.push([[x, 0.3], [x + 0.55, 0.3], [x + 0.55, 0.8], [x, 0.8]]);
      for (const z of [-1.15, 1.15]) put(card(rectAt(0, 0, w, 1.05), wood(mix(C.wood, C.ochre, 0.3)), pr, { holes, back: 'mirror' }), 0, 1.5, z, g);
      for (const z of [-0.8, 0.8]) put(card(rectAt(dir * (a + 1.6), 1.25, 3.4, 0.24), wood(), pr, { back: 'mirror' }), 0, 0, z, g);   // shafts
      if (load === 'sacks') for (const [x, y, z, k] of [[-1.6, 0, 0.2, 0], [0.1, 0, -0.3, 1], [1.6, 0, 0.3, 2], [-0.7, 1.1, 0, 2], [0.9, 1.1, 0.1, 0]]) put(card([[-0.95, 0], [0.95, 0], [1.05, 0.7], [0.55, 1.35], [-0.55, 1.35], [-1.05, 0.7]], (P) => { P.fill([C.straw, C.cream, DUN][k]); P.felt(0.6); P.layer(rectAt(0, 0.55, 2.1, 0.14), shade(C.wood, 0.05)); P.layer(rectAt(0, 0.1, 0.12, 1.2), shade(C.wood, 0.1)); }, pr, { back: 'mirror' }), x, 1.55 + y, z, g);
      return g;
    }, { yaw });
    const mule = (X, Y, flip, k = 0) => { const [x, z] = full(X, Y); return K.prop(`mule${flip}${k}`, () => donkey({ c: ['#8c7f74', '#6f5848', '#a58a6c'][k], sack: false, flip }), { x, z, scale: 1.12 }); };

    // ---- goods stall: trestle table heaped with round things -----------------------------------------------------------
    const goods = (X, Y, a, b, w = 3.4, k = 0) => { const [x, z] = full(X, Y); return K.prop(`goods${a}${w}${k}`, () => [[[-w / 2, 0], [-w / 2 + 0.25, 0], [-w / 2 + 0.25, 0.9], [w / 2 - 0.25, 0.9], [w / 2 - 0.25, 0], [w / 2, 0], [w / 2, 1.35], [w * 0.36, 1.9], [w * 0.12, 1.75], [-w * 0.1, 2.05], [-w * 0.36, 1.85], [-w / 2, 1.35]], (P) => {
      P.fill(C.wood); P.layer(rectAt(0, 1.15, w, 0.95), mix(C.straw, C.wood, 0.25));
      P.layer((g) => { for (let i = 0; i < w * 2.2; i++) D.ell(g, -w / 2 + 0.35 + i * 0.45, 1.45 + 0.22 * (i % 2), 0.22, 0.2); }, a);
      P.layer((g) => { for (let i = 1; i < w * 2; i += 2) D.ell(g, -w / 2 + 0.4 + i * 0.45, 1.28, 0.2, 0.18); }, b);
      P.layer(rectAt(0, 0.95, w, 0.22), C.ochre); }], { x, z }); };

    // ---- 赵太丞家: stepped roofs, the gate, the open front with its name board ------------------------------------------
    node(330, 415, (pr) => B.house(pr, { w: 8.5, d: 4.6, wh: 3.8, rh: 2.6, c: SLATE })); yield;
    node(625, 250, (pr) => B.house(pr, { w: 11, d: 6, wh: 4.4, rh: 4.4, c: TILE }), { yaw: level + 0.22 }); yield;
    node(1265, 265, (pr) => B.house(pr, { w: 12.5, d: 6.4, wh: 4.2, rh: 4.4, c: BROWN }), { yaw: level - 0.24 }); yield;
    // the dark clump of bamboo between the two big roofs
    // bent culms, their tips bowing over, sprays of thin leaves hanging from them
    const bamboo = () => P2.drawnPiece((c, ink) => {
      const dark = mix(C.green, C.ink, 0.66), lit = mix(C.green, C.ink, 0.3);
      c.fillStyle = ink(dark); D.poly(c, [[-1.5, 0], [1.4, 0], [1.1, 1.0], [2.0, 2.4], [1.0, 2.9], [1.0, 4.3], [0, 3.8], [-1.0, 4.4], [-1.1, 3.0], [-2.0, 2.3], [-1.0, 1.2]]);
      for (const [i, [x0, mx, x1, h]] of [[-1.1, -1.4, -2.9, 4.3], [-0.6, -0.6, -1.5, 6.1], [0, 0.1, 0.9, 6.6], [0.5, 0.5, -0.1, 5.2], [1.0, 1.4, 2.9, 4.6]].entries()) {
        c.fillStyle = ink(lit); P2.fillLimb(c, x0, 0.18, mx, h * 0.8, x1, h, 0.3, 0.1);
        for (let j = 0; j < 8; j++) {
          const t = 0.38 + j * 0.088, u = 1 - t, x = u * u * x0 + 2 * u * t * mx + t * t * x1, y = u * u * 0.2 + 2 * u * t * h * 0.8 + t * t * h;
          for (const [k, a] of [-2.5, -1.9, -1.2, -0.6].entries()) { if ((i + j + k) % 3 === 0) continue;
            const r = 0.5 + ((i * 7 + j * 3 + k) % 4) * 0.07;
            c.fillStyle = ink((i + j + k) % 2 ? lit : dark); c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, r, 0.11, a, 0, 6.283); c.fill(); }
        }
      }
    }, { w: 8, h: 7.6, name: 'bamboo clump' });
    for (const [X, Y, s] of [[870, 150, 0.85], [975, 120, 1], [1075, 165, 0.9], [935, 205, 0.7]]) { const [x, z] = full(X, Y); K.prop('bamboo', bamboo, { x, z, scale: s, yaw: (rnd() - 0.5) * 0.5, sway: 0.15 }); }
    yield;
    node(560, 505, (pr) => B.house(pr, { w: 9, d: 3.4, wh: 3.2, rh: 1.9, c: BROWN })); yield;
    node(625, 668, (pr) => {                                        // open front: counter and cabinet far back, the empty chair, four people
      const g = B.eatery(pr, { w: 8.4, d: 3.2, h: 3.9, rh: 1.6, lip: 1.0, c: TILE, lattice: false }), name = '家丞太趙';
      put(card(rectAt(0, 0, 6.4, 0.85), (P) => { P.fill(shade(C.wood, -0.35)); for (let i = 0; i < 4; i++) P.layer(rectAt(-2.1 + i * 1.4, 0.06, 0.73, 0.73), C.cream); P.draw((k) => [...name].forEach((c, i) => word(k, -2.1 + i * 1.4, 0.43, c, 0.66))); }, pr), 0, 3.35, 1.1, g);
      put(card(rectAt(0, 0, 3.6, 1.35), (P) => { P.fill(mix(C.wood, C.ochre, 0.3)); P.layer(rectAt(0, 1.15, 3.6, 0.2), C.ochre); P.draw((k) => { k.fillStyle = shade(C.wood, -0.3); for (let x = -1.6; x < 1.8; x += 0.55) k.fillRect(x, 0.1, 0.07, 1.0); }); }, pr), 1.5, 0, -0.9, g);
      put(card([[-0.7, 0], [-0.52, 0], [-0.52, 0.85], [0.52, 0.85], [0.52, 0], [0.7, 0], [0.7, 1.9], [0.85, 2.35], [0.55, 2.55], [0, 2.7], [-0.55, 2.55], [-0.85, 2.35], [-0.7, 1.9]], (P) => { P.fill(mix(C.wood, C.ochre, 0.25)); P.layer(rectAt(0, 1.2, 1.0, 0.95), shade(C.wood, -0.45)); P.layer(rectAt(0, 1.2, 0.26, 0.95), C.ochre); }, pr, { back: 'mirror' }), 1.45, 0, 0.55, g);
      for (const [o, x, z, s] of [[{ pose: 'sit', top: C.cream, low: C.ochre, long: true, hat: 'woman' }, -1.9, 0.75, 0.84], [{ pose: 'fold', top: C.ochre, hat: 'bun', child: true }, -1.25, 0.95, 0.6], [{ pose: 'fold', top: C.cream, low: C.blue, long: true, hat: 'woman' }, -0.8, 0.25, 0.86], [{ pose: 'fold', top: C.tile, long: true, hat: 'cloth', flip: true }, 0.25, 0.9, 0.9]]) put(card(...person(o), pr), x, 0, z, g).scale.setScalar(s);
      return g;
    }); yield;
    node(340, 690, (pr) => {                                        // the gate: two posts and a small roof, the passage open, a screen inside
      const g = G();
      for (const x of [-2.9, 2.9]) put(card(rectAt(0, 0, 0.6, 4.8), wood(), pr), x, 0, 0, g);
      put(card(rectAt(0, 0, 3.4, 3.2), (P) => { P.fill(shade(C.wood, -0.1)); P.layer(rectAt(0, 0.35, 2.95, 2.55), mix(C.plaster, C.ochre, 0.2)); P.layer(rectAt(0, 0.35, 0.14, 2.55), C.wood); P.layer(rectAt(0, 1.6, 2.95, 0.14), C.wood); }, pr, { back: 'mirror' }), 0.5, 0, -2.2, g);
      put(card(rectAt(0, 0, 5.8, 0.4), wood(), pr), 0, 3.95, 0, g);
      const roof = card([[-4, 0], [4, 0], [3.2, 1.5], [-3.2, 1.5]], (P) => { P.fill(shade(TILE, -0.25)); for (let x = -3.8; x < 4; x += 0.5) P.layer(rectAt(x, 0.1, 0.26, 1.4), shade(TILE, 0.05)); P.layer(rectAt(0, 0, 8, 0.2), shade(C.wood, 0.1)); }, pr, { back: 'mirror', folds: [] });
      roof.rotation.x = -0.7; put(roof, 0, 4.5, 0.6, g);
      return g;
    });
    node(362, 735, (pr) => { const g = G();                          // the visitor: a cloth bundle slung on his back, a small box in his hand
      put(card(...person({ pose: 'walk', top: C.tile, low: C.cream, hat: 'cloth' }), pr), 0, 0, 0, g);
      put(card([[-0.75, 0.2], [0.1, 0], [0.55, 0.45], [0.5, 1.15], [0.15, 1.45], [0.32, 1.8], [-0.05, 1.7], [-0.6, 1.3], [-0.9, 0.75]], (P) => { P.fill(C.cream); P.felt(0.7); P.layer([[0.1, 1.4], [0.3, 1.75], [0.05, 1.72], [-0.5, 0.6], [-0.3, 0.5]], shade(C.straw, -0.15)); }, pr, { back: 'mirror' }), -0.65, 1.2, 0.08, g);
      put(card(rectAt(0, 0, 0.62, 0.5), (P) => { P.fill(C.wood); P.layer(rectAt(0, 0.34, 0.62, 0.12), C.ochre); }, pr, { back: 'mirror' }), 0.85, 1.05, 0.12, g);
      return g; }, { yaw: 0 });
    { const [x, z] = full(362, 735); K.claim(x, z); }
    sign(444, 790, '治酒所傷真方集香丸', { h: 9.5, w: 1.2 });
    sign(488, 740, '趙太丞家統理男婦兒科', { h: 11, w: 1.2 });
    sign(528, 735, '五勞七傷調理科', { h: 6.2, w: 1.1, yaw: -0.1 });
    sign(766, 742, '大理中丸醫腸胃冷', { h: 8.5, w: 1.2, yaw: -0.15 }); yield;
    node(136, 672, (pr) => { const g = G(); g.add(card(rectAt(0, 1.0, 5.2, 0.22), wood(), pr)); g.add(card(rectAt(0, 0.45, 5.2, 0.18), wood(), pr)); for (const x of [-2.5, -0.85, 0.85, 2.5]) put(card(rectAt(0, 0, 0.26, 1.5), wood(shade(C.wood, -0.1)), pr), x, 0, 0.05, g); return g; });
    for (const [X, Y] of [[183, 690], [246, 668]]) node(X, Y, (pr) => { const g = G(); put(card(rectAt(0, 0, 1.3, 0.9), (P) => { P.fill(shade(C.wood, 0.02)); P.layer(rectAt(0, 0.62, 1.4, 0.2), shade(C.wood, -0.25)); }, pr), 0, 0, -0.15, g); return g; });

    // ---- the well: the white wall with its tiled top, the grid mouth, buckets -------------------------------------------
    node(1022, 642, (pr) => { const g = G();
      g.add(card(rectAt(0, 0, 7.8, 3.6), (P) => { P.gradient(shade(C.cream, 0.04), shade(C.plaster, -0.06), 0.5); P.felt(); P.layer(rectAt(0, 0, 7.8, 0.45), shade(C.tile, 0.05)); }, pr, { back: 'mirror' }));
      put(card([[-4.3, 0], [4.3, 0], [4.0, 0.8], [-4.0, 0.8]], (P) => { P.fill(shade(TILE, -0.25)); for (let x = -4.1; x < 4.2; x += 0.46) P.layer(rectAt(x, 0.05, 0.24, 0.75), shade(C.tile, 0.08)); }, pr), 0, 3.5, 0.12, g);
      return g; }); yield;
    node(1035, 756, (pr) => { const g = G();
      const deck = card(rectAt(0, -1.8, 6.2, 3.6), (P) => { P.fill(mix(C.wood, C.straw, 0.35)); for (let x = -2.9; x < 3; x += 0.75) P.layer(rectAt(x, -1.8, 0.62, 3.6), mix(C.wood, C.straw, 0.5), { depth: 0.4 }); P.layer(rectAt(0, -1.25, 3.9, 2.5), shade(C.wood, -0.1)); for (const x of [-0.95, 0.95]) for (const y of [-0.62, 0.62]) P.layer(rectAt(x, y - 0.46, 1.5, 0.92), shade(C.wood, -0.62));
        P.draw((k) => { k.strokeStyle = mix(C.wood, C.tile, 0.5); k.lineWidth = 0.05; for (const x of [-0.95, 0.95]) for (const y of [-0.62, 0.62]) for (const d of [-0.18, 0.14]) { k.beginPath(); k.moveTo(x - 0.55, y + d); k.quadraticCurveTo(x, y + d + 0.16, x + 0.55, y + d); k.stroke(); } }); }, pr, { folds: [] });
      deck.rotation.x = -Math.PI / 2; put(deck, 0, 0.12, 0, g);
      for (const z of [-1.8, 1.8]) put(card(rectAt(0, 0, 6.2, 0.36), wood(shade(C.wood, -0.1)), pr), 0, 0, z, g);
      return g; });
    const bucketPts = [[-0.45, 0], [0.45, 0], [0.55, 0.9], [-0.55, 0.9]], bucketPaint = (P) => { P.fill(mix(C.straw, C.wood, 0.3)); for (const y of [0.12, 0.65]) P.layer(rectAt(0, y, 1.2, 0.13), shade(C.wood, -0.2)); };
    for (const [X, Y] of [[888, 690], [922, 696], [868, 752], [1134, 690]]) { const [x, z] = full(X, Y); K.prop('bucket', () => [bucketPts, bucketPaint], { x, z }); }
    const drawn = [[975, 708, 0], [1085, 712, 2.4]].map(([X, Y, ph]) => { let m; node(X, Y, (pr) => { const g = G(); m = G(); m.add(card(bucketPts, bucketPaint, pr)); put(card(rectAt(0, 0.85, 0.05, 1.1), wood(shade(C.wood, -0.3)), pr), 0, 0, 0.02, m); m.position.y = 0.4; g.add(m); return g; }, { yaw: 0 }); return { m, ph }; });
    yield;

    node(850, 738, (pr) => card([[0.55, 0], [0.73, 0.06], [-1.75, 3.75], [-1.93, 3.69]], wood(shade(C.wood, -0.2)), pr, { back: 'mirror', folds: [] }), { yaw: 0 });

    // ---- the weeping willow at the scroll's left edge: boughs, and long strands hanging from them -------------------------
    function* weeping() {
      const box = [-3.6, 9.5, 0, 16], r = P2.rng(77);
      const sheet = (back) => cutout(K, sheetCanvas(box, 62, (g) => {
        const boughs = [[0.2, 7, 1.5, 13.5, 4.5, 12.5], [0, 8, -1, 14.5, -2.6, 11], [0.3, 9, 2.8, 16.3, 6.8, 11.5], [0.1, 6, 2.6, 10, 6.4, 8.6], [0, 9.5, 0.6, 15.5, 2.2, 14.6]];
        if (!back) { inkStroke(g, bezPts(0, 0, -0.9, 4, 0.2, 8.5, 12), 1.25, 0.6, '#4a3b2c'); inkStroke(g, bezPts(-0.3, 0.4, -0.9, 4, 0, 8, 12), 0.3, 0.15, '#80694e'); }
        for (const [x0, y0, cx, cy, x1, y1] of boughs) {
          const p = bezPts(x0, y0, cx, cy, x1, y1, 14);
          if (!back) inkStroke(g, p, 0.38, 0.09, '#4a3b2c');
          for (let i = 3; i < p.length; i++) for (let j = 0; j < (back ? 3 : 4); j++) {
            const x = p[i][0] + (r() - 0.5) * 0.8, y = p[i][1] + (r() - 0.5) * 0.3, L = Math.min(y - 1.6, 2.5 + r() * 5), dx = (r() - 0.3) * 1.4;
            const q = bezPts(x, y, x + dx, y - L * 0.25, x + dx * 1.15, y - L, 7), col = back ? ['#8f9470', '#a5a983'][j % 2] : ['#5a5c3c', '#737650', '#868a62'][j % 3];
            inkStroke(g, q, 0.075, 0.035, col);
            for (let k = 2; k < q.length; k++) oval(g, q[k][0] + (k % 2 ? 0.09 : -0.09), q[k][1], 0.05, 0.19, col, k % 2 ? 0.35 : -0.35);
          }
        }
      }), box, 1);
      parallelHinge(K, [sheet(true), sheet(false)], 40, 690, { gap: 0.6, sway: 0.35, height: 15 }).sight = false;
    }

    // ---- the old willow and the umbrella stalls --------------------------------------------------------------------------
    K.pollard(1168, 575, 1.5, 0); yield;
    for (const [X, Y, r, c] of [[1300, 625, 2.6, '#7c6150'], [1245, 690, 2.9, '#8a6a50'], [1405, 668, 2.9, '#7c6150'], [1545, 712, 2.6, '#8a6a50']]) { K.umbrella(X, Y, { r, c }); yield; }
    goods(1272, 728, C.cream, C.red, 3.6); goods(1375, 726, C.ochre, C.cream, 3.2); goods(1500, 690, C.blue, C.cream, 2.6);
    yield* weeping(); yield;
    K.bareTree(130, 990, 0.85, 0); yield; for (const [X, Y, s, k] of [[60, 1220, 0.95, 1], [235, 1580, 1.4, 2], [420, 1470, 0.88, 0], [580, 1500, 0.66, 1]]) { K.pollard(X, Y, s, k); yield; }

    // ---- the big steep roof with the pole-frame front, its tall sign; the shops of the side street -----------------------
    node(1700, 400, (pr) => B.house(pr, { w: 13, d: 7, wh: 4.6, rh: 4.2, c: BROWN })); yield;
    node(1730, 432, (pr) => { const g = G();
      for (let i = 0; i < 7; i++) { const x = -3.6 + i * 1.2, h = 6.4 + 1.6 * Math.sin(Math.PI * i / 6) + (i % 2) * 0.6; put(card([[-0.12, 0], [0.12, 0], [0.1, h], [0, h + 0.7], [-0.1, h]], wood(), pr), x, 0, (i % 2) * 0.1, g); }
      for (const y of [3.9, 5.4]) put(card(rectAt(0, y, 7.8, 0.22), wood(shade(C.wood, -0.1)), pr), 0, 0, 0.16, g);
      return g; });
    sign(1847, 455, '劉家上色沉檀揀香', { h: 8, w: 1.25 });
    node(2030, 60, (pr) => B.house(pr, { w: 7, d: 4, wh: 3.2, rh: 1.9, c: SLATE })); yield;
    node(2270, 45, (pr) => { const g = B.house(pr, { w: 8, d: 4, wh: 3.4, rh: 2.0, c: TILE }), x = (i) => (i - 3) * 1.1;
      put(card(rectAt(0, 0, 7.7, 1.05), (P) => { P.fill(shade(C.wood, -0.45)); for (let i = 0; i < 7; i++) P.layer(rectAt(x(i), 0.09, 0.87, 0.87), C.cream); P.draw((k) => [...'鋪帛疋明羅家王'].forEach((c, i) => word(k, x(i), 0.53, c, 0.8))); }, pr, { back: 'mirror', folds: [] }), 0.4, 1.62, 1.5, g);   // hangs from the eave's lip, clear of the neighbour's eave
      return g; }); yield;
    node(2520, 20, (pr) => B.house(pr, { w: 7, d: 4, wh: 3.0, rh: 1.8, c: DUN })); yield;
    K.table(2210, 100, 0); K.table(2350, 98, 1);
    sign(2090, 140, '疋帛鋪', { h: 3.8, w: 1.2, frame: shade(C.wood, -0.45) });
    sign(2665, 90, '楊家應症', { h: 4.6, w: 1.1 });
    node(1990, 215, (pr) => B.stall(pr, { w: 4.6, goods: true }), { yaw: level + 0.3 }); yield;

    // ---- the mule carts on the side street, the barrel cart, the loaded cart by the inn ---------------------------------
    cart(2045, 240, { dir: 1, load: 'sacks', yaw: level - 0.2, w: 4.6 }); mule(2180, 280, false, 0); mule(2255, 295, false, 1); mule(2215, 260, false, 2); yield;
    cart(2262, 385, { dir: -1, load: 'sacks', yaw: level + 0.35, w: 5 }); mule(2105, 505, true, 1); mule(2175, 488, true, 0); mule(2225, 530, true, 2); mule(2158, 530, true, 1); yield;
    node(1600, 1265, (pr) => { const g = G();                        // two round lidded tubs lying close, a brush basket, the wheel at the right
      for (const z of [-1.7, 1.2]) put(wheel(pr, 1.75), 1.4, 0, z, g);
      put(card(rectAt(0, 0.75, 5.4, 0.3), wood(), pr, { back: 'mirror' }), -0.4, 0, 0.9, g);
      for (const z of [-0.8, 0.6]) put(card(rectAt(3.6, 1.05, 3.4, 0.22), wood(), pr, { back: 'mirror' }), 0, 0, z, g);   // shafts
      put(B.tub(pr, { r: 1.4, h: 2.1 }), -0.5, 0.9, -1.5, g);
      put(B.tub(pr, { r: 1.5, h: 2.1 }), -1.4, 0.7, 0.7, g);
      put(B.brushBasket(pr, { r: 0.95 }), -2.6, 0, 2.1, g);
      return g;
    }, { yaw: level + 0.3 }); mule(1760, 1140, false, 2); mule(1838, 1128, false, 0); yield;
    cart(3815, 880, { dir: -1, load: 'sacks', yaw: level - 0.05, w: 5.4 }); mule(3560, 868, true, 1); mule(3645, 850, true, 0); mule(3600, 812, true, 2); mule(3690, 885, true, 1); yield;
    mule(3885, 712, true, 1);

    // ---- the butcher's corner shop: tiled roof, banner 孙羊店; the storyteller's table; the pale umbrella and stands -----
    node(2575, 455, (pr) => B.house(pr, { w: 13.4, d: 4.4, wh: 4.2, rh: 2.5, c: TILE })); yield;
    node(2440, 576, (pr) => {                                       // the butcher's: meat on the eave, the cutter behind the table, the price slip
      const g = B.eatery(pr, { w: 9, d: 3, h: 4.8, rh: 1.2, lip: 0.7, c: BROWN, lattice: false });
      const meat = (x, w, l, c) => { put(card(rectAt(0, -0.3, 0.05, 0.34), wood(), pr, { folds: [] }), x, 4.8, 0.75, g);
        put(card([[-w * 0.2, -0.28], [w * 0.25, -0.28], [w / 2, -l * 0.45], [w * 0.2, -l * 0.7], [w * 0.38, -l], [-w * 0.1, -l - 0.18], [-w / 2, -l * 0.75], [-w * 0.3, -l * 0.45]], (P) => { P.fill(c); P.felt(0.8); P.layer(rectAt(0.02, -l * 0.85, w * 0.14, l * 0.55), mix(c, C.straw, 0.4)); }, pr, { back: 'mirror' }), x, 4.8, 0.77, g); };
      const FLESH = mix(mix(C.red, C.wood, 0.7), C.tile, 0.2);
      for (const [x, w, l, k] of [[-2.5, 0.3, 1.15, 0], [-2.0, 0.26, 1.4, -0.1], [-0.15, 0.34, 1.6, 0.06], [0.45, 0.3, 1.35, -0.06], [1.05, 0.26, 1.55, 0], [1.75, 0.3, 1.2, -0.1], [2.4, 0.24, 1.4, 0.06]]) meat(x, w, l, shade(FLESH, k));
      put(card(rectAt(0, -2.4, 0.72, 2.4), (P) => { P.fill(C.cream); P.draw((k) => [...'斤六十足'].forEach((c, i) => word(k, 0, -0.33 - i * 0.57, c, 0.55))); }, pr, { back: 'mirror' }), -1.15, 4.7, 0.85, g);
      put(card(...person({ pose: 'reach', top: C.ochre, low: C.cream, hat: 'cloth' }), pr), 1.9, 0, -0.35, g).scale.setScalar(0.82);
      put(card(...table(0, false), pr), 1.5, 0, 0.55, g).scale.setScalar(0.85);
      put(card([[-0.8, 0], [0.7, 0], [0.9, 0.3], [0.2, 0.55], [-0.5, 0.4]], (P) => { P.fill(mix(C.red, C.cream, 0.4)); P.layer(rectAt(0, 0.12, 1.2, 0.12), C.cream); }, pr), 1.4, 1.1, 0.6, g);
      return g;
    }); yield;
    const banner = G();
    node(2672, 640, (pr) => { const g = G(); g.add(card(rectAt(0, 0, 0.24, 8.4), wood(), pr)); banner.position.set(0, 8, 0.1); g.add(banner);
      banner.add(card(rectAt(1.0, -4.6, 1.9, 4.6), (P) => { P.fill(C.cream); for (const x of [0.2, 1.8]) P.layer(rectAt(x, -4.6, 0.3, 4.6), C.blue); P.draw((k) => [...'孫羊店'].forEach((c, i) => word(k, 1.0, -0.95 - i * 1.38, c, 1.15))); }, pr, { back: 'mirror', folds: [] }));
      put(card(rectAt(0.9, -0.1, 2.0, 0.2), wood(), pr), 0, 0, 0.02, banner);
      return g; });
    sign(2496, 160, '羅錦匹帛鋪', { h: 7, w: 1.4, bg: shade(C.wood, -0.5), frame: shade(C.wood, -0.3), ink: mix(C.red, C.cream, 0.35) });
    K.umbrella(2775, 735, { r: 3.2, c: mix(C.straw, C.cream, 0.35) }); yield;
    for (const [X, Y, r] of [[2648, 788, 1.4], [2742, 802, 1.3], [2862, 804, 1.05], [2575, 735, 0.7]]) node(X, Y, (pr) => B.tray(pr, { r }));
    node(2798, 806, (pr) => B.tub(pr, { r: 0.65, h: 1.6, open: true })); yield;

    // ---- 孙羊正店: the two-storey house behind -----------------------------------------------------------------------------
    node(3420, 545, (pr) => B.tower(pr, { w: 29, d: 4.4, h1: 7.6, h2: 4.4, rh: 3.2, c: TILE, sign: null, rail: mix(C.wood, C.red, 0.18), floor: mix(C.wood, C.straw, 0.4) })); yield;
    node(3060, 330, (pr) => B.house(pr, { w: 12, d: 5, wh: 5, rh: 3, c: BROWN })); yield;
    node(3785, 565, (pr) => B.house(pr, { w: 7.2, d: 3, wh: 3.4, rh: 1.8, c: SLATE })); yield;
    for (const [X, Y] of [[3735, 690], [3790, 694], [3845, 692], [3888, 700]]) { const [x, z] = full(X, Y); H.popup(null, null, { node: barrel(H.cardOpts(x, z), 1.7, 1.9), x, z, yaw: 0, height: 2 }); }
    yield;

    // ---- 彩楼欢门: a scaffold front in six layers, each hinged at the ground and raised in turn -----------------------------
    const lantern = [], gateX = 3295, gateY = 688;
    let scaffold;
    const gateH = node(gateX, gateY, (pr) => {
      const g = G(), parts = [], layer = (z, a, b) => { const pv = G(); pv.position.z = z; g.add(pv); parts.push({ pv, a, b }); return pv; };
      const lx = (X) => (X - gateX) / 33;
      // thin dark poles, dull orange-red edging, mat skirts
      const POLE = mix(C.ink, C.wood, 0.35), EDGE = mix(mix(C.red, C.ochre, 0.55), C.wood, 0.25), DULL = mix(C.red, C.wood, 0.65);
      // posts, the red fence at the door, the two shop signs, the tall vase lamps
      const posts = layer(0, 0, 0.2);
      for (const [x, h] of [[-12.6, 10.4], [-8.4, 11.2], [-3.6, 11.4], [2.2, 11.4], [7.6, 11.2], [12.4, 10.4]]) put(card(rectAt(0, 0, 0.26, h), (P) => { P.fill(POLE); for (const y of [5.6, h - 0.7]) P.layer(rectAt(0, y, 0.26, 0.2), EDGE); }, pr, { back: 'mirror' }), x, 0, 0, posts);
      for (const [x0, x1] of [[lx(2880), lx(2945)], [lx(3000), lx(3130)], [lx(3200), lx(3440)], [lx(3515), lx(3690)]]) {
        const w = x1 - x0, holes = []; for (let x = -w / 2 + 0.12; x < w / 2 - 0.3; x += 0.42) holes.push([[x, 0.22], [x + 0.22, 0.22], [x + 0.22, 1.2], [x, 1.2]]);
        put(card(rectAt(0, 0, w, 1.6), wood(mix(C.red, C.wood, 0.75)), pr, { holes, back: 'mirror' }), (x0 + x1) / 2, 0, 0.35, posts);
      }
      for (const [X, text, up] of [[2972, '正店', 0.6], [3080, '孫羊', 1.3], [3482, '香醪', 0]]) put(card([[-0.95, 0], [0.95, 0], [0.95, 3.9 + up], [1.15, 4.1 + up], [0, 4.5 + up], [-1.15, 4.1 + up], [-0.95, 3.9 + up]], (P) => { P.fill(C.wood); P.layer(rectAt(0, 0.5, 1.5, 3.3 + up), C.cream); P.draw((k) => [...text].forEach((c, i) => word(k, 0, 2.95 + up - i * 1.55, c, 1.32))); }, pr), lx(X), 0.35, 3.25, posts);
      for (const X of [2900, 3125, 3390, 3615]) put(card([[-0.2, 0], [0.2, 0], [0.2, 1.4], [0.55, 2.1], [0.5, 2.8], [0.15, 3.4], [0.2, 3.8], [-0.2, 3.8], [-0.15, 3.4], [-0.5, 2.8], [-0.55, 2.1], [-0.2, 1.4]], (P) => { P.fill(mix(C.ochre, C.wood, 0.35)); P.layer(rectAt(0, 2.0, 1.2, 0.8), mix(C.straw, C.wood, 0.3)); P.layer(rectAt(0, 0, 0.4, 1.4), C.wood); }, pr), lx(X), 0, 0.85, posts);
      // cloth bands: soft vertical folds in dull olive between narrow ochre and faded-red strips; unbroken round the bow
      const OLIVE = '#6e6747', GOLD = mix(C.ochre, C.straw, 0.55), FADED = mix(C.red, C.ochre, 0.45);
      const awning = (w, parent, x, y, z, ry) => {
        const turn = G(), tip = G(); turn.position.set(x, y, z); turn.rotation.y = ry; parent.add(turn); turn.add(tip);
        const flare = 0.34;                                          // closes the wedge at an outward corner
        tip.add(card([[-w / 2 - 0.04, 0], [w / 2 + 0.04, 0], [w / 2 + flare, -1.7], [-w / 2 - flare, -1.7]], (P) => {
          P.fill(OLIVE); P.felt(0.6); P.draw((k) => { for (let i = -w / 2 - 0.2, n = 0; i < w / 2 + 0.3; i += 0.3 + 0.22 * Math.abs(Math.sin(n * 2.7)), n++) { k.fillStyle = n % 2 ? 'rgba(45,38,18,0.17)' : 'rgba(205,188,138,0.11)'; D.ell(k, i, -0.85 - 0.12 * Math.sin(n * 1.9), 0.07 + 0.08 * Math.abs(Math.sin(n * 4.1)), 0.9); } });
          for (const [sy, c] of [[-0.13, GOLD], [-0.29, FADED], [-1.54, FADED], [-1.7, GOLD]]) P.layer(rectAt(0, sy, w + 0.8, 0.15), c);
        }, pr, { back: 'mirror', folds: [], edgeWidth: 0.02 }));
        return tip;
      };
      const rail = (w, parent, x, y, z, ry = 0) => { const holes = []; for (let i = -w / 2 + 0.14; i < w / 2 - 0.4; i += 0.46) holes.push([[i, 0.16], [i + 0.34, 0.16], [i + 0.34, 0.74], [i, 0.74]]);
        put(card(rectAt(0, 0, w, 0.95), (P) => { P.fill(POLE); P.layer(rectAt(0, 0.79, w, 0.12), EDGE); }, pr, { holes, back: 'mirror' }), x, y, z, parent, ry); };
      const low = layer(0.15, 0.14, 0.38), tips = [];
      const bayX = lx(3245) + 1.6;                                        // the disc and the middle of both bows
      // both bands run from the left wing, round the bowed middle, to the right wing: [x, z] corners
      const LOWER = [[-12.8, -0.3], [bayX - 6.2, 1.3], [bayX - 3.5, 3.0], [bayX + 3.5, 3.0], [bayX + 6.2, 1.3], [13, -0.3]];
      const UPPER = [[-12.6, -0.4], [bayX - 6.4, 0.6], [bayX - 3.4, 1.15], [bayX + 3.4, 1.15], [bayX + 6.4, 0.6], [12.8, -0.4]];
      const runs = (path) => path.slice(1).map(([x1, z1], i) => { const [x0, z0] = path[i]; return [Math.hypot(x1 - x0, z1 - z0), (x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(z0 - z1, x1 - x0)]; });
      for (const [w, x, z, ry] of runs(LOWER)) tips.push([awning(w, low, x, 6.3, z, ry), -0.62, low]);
      for (const s of [-1, 1]) put(card(rectAt(0, 0, 0.22, 6.3), wood(POLE), pr), bayX + s * 3.5, 0, 2.9, low);
      // the pale gold disc in the middle of the bowed band
      put(card(Array.from({ length: 20 }, (_, i) => [Math.cos(i / 20 * 6.283) * 0.85, Math.sin(i / 20 * 6.283) * 0.85]), (P) => { P.fill(mix(C.straw, C.cream, 0.55)); P.layer(rectAt(0, -0.85, 0.09, 1.7), C.wood); P.layer(rectAt(0, -0.05, 1.7, 0.09), C.wood); }, pr, { back: 'mirror', folds: [] }), bayX, 5.45, 3.95, low);
      // the upper frame: a close lattice of lashed poles with cross braces
      const up = layer(-0.1, 0.32, 0.56);
      { const w = 25.4, holes = []; for (let i = -w / 2 + 0.2; i < w / 2 - 1.1; i += 1.15) for (const y of [6.4, 8.45]) {
          const x1 = i + 1.0, y1 = y + 1.9;
          holes.push([[i, y + 0.2], [i, y1], [x1 - 0.16, y1]], [[i + 0.16, y], [x1, y], [x1, y1 - 0.2]]); }
        up.add(card(rectAt(0, 6.2, w, 4.4), (P) => { P.fill(POLE); P.felt(0.5); P.draw((k) => { k.fillStyle = DULL; for (let i = -w / 2 + 0.12; i < w / 2; i += 1.15) for (const y of [6.3, 8.37, 10.4]) D.ell(k, i, y, 0.1, 0.1); }); }, pr, { holes, back: 'mirror', folds: [] }));
        for (const x of [-12.5, 12.5]) put(card(rectAt(0, 0, 0.24, 6.4), wood(POLE), pr), x, 0, 0, up); }
      for (const [w, x, z, ry] of runs(LOWER)) rail(w, up, x, 6.3, z - 0.15, ry);
      const high = layer(0.2, 0.5, 0.7);
      for (const [w, x, z, ry] of runs(UPPER)) { tips.push([awning(w, high, x, 11.2, z, ry), -0.62, high]); rail(w, high, x, 11.15, z - 0.12, ry); }
      for (const s of [-1, 1]) put(card(rectAt(0, 0, 0.22, 11.2), wood(POLE), pr), bayX + s * 4.9, 0, 0.95, high);
      // loose garlands of knotted silk, uneven, some running out into a bare pole
      const spikes = layer(-0.35, 0.62, 0.86);
      const hash = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
      const garland = (v) => K.stamp(`garland${v}`, () => {
        const H5 = [4.4, 3.4, 2.6, 3.9][v], bare = [0.2, 1.1, 0.3, 0.9][v];
        return P2.drawnPiece((g, ink) => {
          g.fillStyle = ink(POLE); D.rect(g, -0.07, 0, 0.14, H5 + bare);
          const n = Math.round(H5 / 0.3);
          for (let i = 0; i < n; i++) { const y = 0.25 + i * (H5 - 0.3) / n, sp = (1 - 0.6 * i / n) * 0.55, x = (hash(v * 31 + i) - 0.5) * 2 * sp;
            g.strokeStyle = ink(POLE); g.lineWidth = 0.07; g.beginPath(); g.moveTo(0, y + 0.18); g.quadraticCurveTo(x * 0.5, y + 0.3, x, y); g.stroke();
            g.fillStyle = ink(['#5c5a38', mix(C.red, C.wood, 0.45), '#474830', mix(C.ochre, C.wood, 0.45)][(i + v) % 4]);
            D.ell(g, x, y, 0.2 + hash(i + v) * 0.14, 0.14 + hash(i * 3 + v) * 0.09, hash(i * 7) * 3); D.ell(g, -x * 0.35, y + 0.12, 0.17, 0.15); }
        }, { w: 2, h: 5.8, name: `garland${v}` });
      });
      const hang = (X, y, z, v, parent, k = 1) => { const [pts, materials] = garland(v), s = makeCard(pts, { materials, paper: H.paper, thickness: 0.05, seed: X }); s.scale.setScalar(k); put(s, lx(X), y, z, parent); };
      [2990, 3080, 3160, 3225, 3280, 3360, 3430, 3500, 3590].forEach((X, i) => hang(X, 10.3, 0.1 + (i % 2) * 0.14, [1, 2, 0, 3, 0, 1, 2, 3, 1][i], spikes));
      [[2965, 2, 1.5], [3155, 1, 2.3], [3232, 0, 2.3], [3312, 3, 2.3], [3425, 2, 1.8], [3495, 1, 1.5]].forEach(([X, v, z]) => hang(X, 6.6, z, v, up, 0.8));
      for (const x of [-11.6, -4.6, 2.3, 9.3]) put(card(rectAt(0, 0, 0.12, 10), wood(POLE), pr), x + 1.1, 0, -0.05, spikes);
      // lanterns under the lower awnings
      const lamps = layer(0.5, 0.78, 1);
      for (const [X, y, diamond] of [[3026, 4.6, 0], [3230, 4.8, 1], [3400, 4.6, 0], [3575, 4.5, 1], [2915, 4.4, 0]]) {
        const pv = G(); pv.position.set(lx(X), y, 3.3 - Math.abs(lx(X) - bayX) * 0.07); lamps.add(pv); lantern.push(pv);
        pv.scale.setScalar(0.62);                                    // small openwork straw lanterns
        put(card(rectAt(0, -0.5, 0.13, 0.55), wood(POLE), pr), 0, 0, 0, pv);
        pv.add(card(diamond ? [[0, -0.4], [0.75, -1.15], [0, -1.9], [-0.75, -1.15]] : Array.from({ length: 16 }, (_, i) => [Math.cos(i / 16 * 6.283) * 0.68, -1.1 + Math.sin(i / 16 * 6.283) * 0.68]), (P) => { P.fill(mix(C.straw, C.wood, 0.3)); P.layer(rectAt(0, -1.2, 1.6, 0.16), POLE); P.layer(rectAt(0, -1.95, 0.14, 1.7), POLE); }, pr, { back: 'mirror', folds: [] }));
      }
      for (const s of [-1, 1]) put(card(rectAt(0, 0, 0.14, 5), wood(POLE), pr), bayX + s * 3.2, 0, 1.4, lamps);
      g.userData.follow = (p) => {
        g.userData.p = p;
        for (const { pv, a, b } of parts) { const k = ss(a, b, p); pv.rotation.x = -Math.PI / 2 * (1 - k); pv.visible = k > 0.004; }
        for (const [tip, angle, owner] of tips) { const { a, b } = parts.find((q) => q.pv === owner); tip.rotation.x = angle * ss(b - 0.06, b + 0.08, p); }
      };
      g.userData.follow(1);
      scaffold = g;
      return g;
    }, { self: true, level: true, height: 14 });
    let raised = 0;                                                // storey by storey, at its own pace, after the hinge opens
    scaffold.userData.follow(0);
    K.onStep((t, dt = 0) => { raised += Math.max(-dt / 1.2, Math.min(dt / 2.6, Math.min(1, gateH.p) - raised)); scaffold.userData.follow(raised); });
    yield;

    // ---- the lower edge: the near roofs, the story awning, the restaurant -------------------------------------------------
    for (const [X, Y, w, rh, wh, c, dy] of [
      [510, 1110, 6.4, 1.2, 2.0, SLATE, 0], [700, 1375, 13, 3.6, 3.8, TILE, 0.12],
      [2060, 1470, 9, 2.8, 3.2, TILE, 0.1], [2870, 1500, 9, 2.0, 2.6, DUN, 0.14], [3420, 1420, 12, 2.8, 3.0, TILE, -0.06],
      [3830, 1345, 11, 3.0, 3.6, BROWN, 0.08], [3120, 1540, 9, 2.2, 2.6, SLATE, -0.1]]) { node(X, Y, (pr) => B.house(pr, { w, d: 5, wh, rh, c }), { yaw: level + dy }); yield; }
    node(1040, 1112, (pr) => B.shed(pr, { w: 11.5, d: 3.4, h: 2.8 })); yield;
    node(2460, 1345, (pr) => { const g = B.xieshan(pr, { w: 14, d: 3, wh: 4.6, rh: 3.6, c: TILE });
      const [pts, paint] = person({ pose: 'sit', top: C.cream, low: C.blue, half: true }); put(card(pts, paint, pr), -3.6, 1.0, 0.16, g);
      return g; }); yield;
    // the pawnshop's A-frame boards, one with 解, and its full barrel
    const aboard = (X, Y, h, text) => node(X, Y, (pr) => card([[-1.7, 0], [1.7, 0], [0.3, h], [-0.3, h]], (P) => {
      P.fill(shade(C.wood, -0.05)); P.felt(0.5); P.layer([[-1.25, h * 0.2], [1.25, h * 0.2], [0.12, h * 0.93], [-0.12, h * 0.93]], mix(C.wood, C.straw, 0.45));
      P.layer(rectAt(0, h * 0.2, 2.6, 0.2), shade(C.wood, -0.25));
      if (text) { P.layer(rectAt(0, h * 0.36, 1.7, 1.7), C.cream); P.draw((k) => word(k, 0, h * 0.36 + 0.85, text, 1.4)); } }, pr, { back: 'mirror' }), { yaw: level + 0.1 });
    aboard(980, 1390, 7, '解'); aboard(815, 1400, 4.6);
    { const [x, z] = full(915, 1372); H.popup(null, null, { node: barrel(H.cardOpts(x, z), 2.1, 3), x, z, yaw: level, height: 3 }); }
    K.person('horse', { x: full(1185, 1360)[0], z: full(1185, 1360)[1], solid: 0 }, { flip: false, coat: '#7a5d44' }); yield;
    // the rider going up the side street, seen from behind
    K.person('horseback', { x: full(2030, 720)[0], z: full(2030, 720)[1], solid: 0 }, { coat: '#8c7458', rider: { hat: 'cloth', top: C.cream, long: true } });
    // the two brushwood baskets at the wine house door
    for (const [X, Y] of [[2995, 835], [3338, 862]]) node(X, Y, (pr) => B.brushBasket(pr, { r: 1.85 }));
    sign(2226, 1045, '李家輸賣上', { h: 6, w: 1.2 });
    yield;
    sign(1962, 1190, '久住王員外家', { h: 6.2, w: 1.15 });
    K.table(1105, 1190, 1);
    K.umbrella(1825, 1285, { r: 2.6, c: '#7c6150', h: 3 }); K.umbrella(1725, 1360, { r: 2.4, c: '#8a6a50', h: 3 }); yield;
    // the drink sellers' cards, on cords from the umbrellas' rims (x, y, z: the rim point from the umbrella's foot)
    const boards = [];                                             // hung boards: they swing about their top edge
    const hang = (X, Y, [x, y, z], h, text) => node(X, Y, (pr) => { const g = G(), n = [...text].length, step = (h - 0.2) / n;
      put(card(rectAt(0, -0.55, 0.06, 0.59), wood(shade(C.wood, -0.3)), pr, { folds: [] }), x, y, z, g);
      put(card(rectAt(0, -h, 0.95, h), (P) => { P.fill(shade(C.wood, -0.35)); P.layer(rectAt(0, 0.08 - h, 0.76, h - 0.16), C.cream); P.draw((k) => [...text].forEach((c, i) => word(k, 0, -0.1 - step * (i + 0.5), c, Math.min(0.68, step * 0.95)))); }, pr, { back: 'mirror', folds: [] }), x, y - 0.5, z + 0.02, g);
      boards.push(g.children[g.children.length - 1]);
      return g; }, { yaw: 0 });
    hang(1725, 1360, [-2.05, 2.55, 0.95], 1.95, '香飲子');
    hang(1825, 1285, [0.6, 2.45, 2.35], 1.55, '飲子');
    K.umbrella(2790, 1085, { r: 2.1, c: '#6e5640', h: 2.2 }); yield;
    // the big near willows: crowns stay under the sedan bearers' feet
    for (const [X, Y, s, k] of [[1990, 1510, 0.66, 2], [2140, 1520, 0.74, 0], [3200, 1540, 0.95, 1], [3440, 1560, 0.9, 0]]) { K.pollard(X, Y, s, k); yield; }
    K.pollard(3880, 180, 0.8, 1); yield;

    // ---- on the bare road below the right sedan: small pole tripods and a sign post -------------------------------------
    for (const [X, Y, h] of [[3215, 1130, 3.0], [3278, 1140, 2.6], [3340, 1128, 2.8], [3392, 1142, 2.3]]) { node(X, Y, (pr) => { const g = G(), leg = [[-0.8, 0], [-0.62, 0], [0, h - 0.45], [0.62, 0], [0.8, 0], [0.12, h - 0.1], [0.2, h + 0.35], [0.04, h + 0.35], [0, h], [-0.04, h + 0.35], [-0.2, h + 0.35], [-0.12, h - 0.1]];
      for (const ry of [0.25, 1.75]) put(card(leg, wood(shade(C.wood, -0.1)), pr, { back: 'mirror', folds: [] }), 0, 0, 0, g, ry);
      return g; }); }
    node(3458, 1135, (pr) => { const g = G(); g.add(card([[-0.42, 0], [0.42, 0], [0.42, 3.0], [0, 3.5], [-0.42, 3.0]], (P) => { P.fill(C.wood); P.layer(rectAt(0, 0.4, 0.56, 2.5), C.cream); P.draw((k) => { k.fillStyle = C.ink; for (let i = 0; i < 5; i++) { k.fillRect(-0.16, 0.65 + i * 0.44, 0.32, 0.07); k.fillRect(-0.04 + 0.08 * (i % 2), 0.55 + i * 0.44, 0.07, 0.3); } }); }, pr)); return g; });
    yield;

    // ---- the people, last, so they stand clear of what was claimed ---------------------------------------------------------
    const all = K.data.people || [], crowd = { teller1: 0.6, teller2: 0.6, stall: 0.75, door: 0.8, doctor: 0.6, bearers2: 0.2, cartmen: 0.6 };
    const handles = []; let dropped = 0;
    for (let i = 0; i < all.length; i += 3) {
      for (const p of all.slice(i, i + 3)) {
        if (p.u === 3392 && p.v === 935) { const [x, z] = full(p.u, p.v + 70); K.claim(x, z); handles.push(Object.assign(K.person(p.act, { x, z, solid: 0 }, { flip: p.flip, back: p.back, ...p.look }), { data: p })); continue; }   // the child
        if (p.g?.startsWith('bearers') && !p.look?.child) continue;              // drawn at their poles above
        const got = K.people([p], { space: crowd[p.g] ?? 0.9, drop: p.act === 'sit' || p.act === 'squat' ? 70 : 92 }); handles.push(...got.handles); dropped += got.dropped.length ?? got.dropped; }
      yield;
    }
    K.ref.people = handles;
    console.log(`city: ${handles.length} figures, ${dropped} dropped of ${all.length}`);

    node(2552, 942, (pr) => card(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return [0.5 * Math.cos(a), 2.15 + 0.4 * Math.sin(a)]; }), wood(mix(C.wood, C.tile, 0.4)), pr, { back: 'mirror', folds: [] }), { yaw: 0 });
    K.person('horse', { x: full(2590, 975)[0], z: full(2590, 975)[1], solid: 0 }, { flip: false, coat: '#6e5a46' }).group.scale.setScalar(0.72); yield;   // only a small one

    // ---- the two sedan chairs: a latticed paper box under a curved roof on two long poles --------------------------------------
    // bearers are drawn here, not by K.people: their hands have to close on the poles. [lx, lz, look] along the chair
    const sedan = (X, Y, face, bearers) => { const [x, z] = full(X, Y); H.popup(null, null, { node: sedanChair(H, H.cardOpts(x, z), { face, dome: true, w: 1.8, d: 1.6, wallH: 3.8, arch: 0.95, lift: 0.35, poleY: 2.3 }), x, z, yaw: level, height: 5.6, self: true, level: true });
      for (const [lx, lz, look] of bearers) {
        const o = { pose: 'bearerPole', handY: lz > 0 ? 2.76 : 2.6, low: C.ochre, ...look }, wx = x + lx * Math.cos(level) + lz * Math.sin(level), wz = z - lx * Math.sin(level) + lz * Math.cos(level);
        K.prop('city-bearer:' + JSON.stringify(o), () => folkPaint(o), { x: wx, z: wz, yaw: level, edge: 0.06 }); K.claim(wx, wz);
      } };
    sedan(2838, 1008, true, [[-4.1, 1.2, { top: C.cream, hat: 'bun' }], [3.4, 1.2, { top: C.cream, hat: 'bun', low: C.blue }], [-3.7, -0.86, { top: C.red, hat: 'cloth' }], [2.3, -0.86, { top: C.cream, hat: 'bun', beard: true }]]);
    sedan(3190, 1008, false, [[-3.6, 1.2, { top: C.cream, hat: 'bun' }], [2.9, -0.86, { top: C.cream, hat: 'straw', low: C.blue }]]);
    yield;

    // ---- what some of them carry: the monk's pack frame with its little canopy, the wheelbarrow, the drawn bow ----------
    // the travelling monk: a tall narrow rattan frame of scrolls on his back, a small flat canopy over his face, trinkets on its rim
    node(1000, 978, (pr) => { const g = G(), LINE = shade(C.wood, -0.35), RATTAN = mix(C.wood, C.ochre, 0.5), back = { back: 'mirror' };
      put(card([[-1.5, 1.2], [-0.55, 1.2], [-0.5, 4.4], [0.1, 4.85], [-0.1, 5.05], [-0.8, 4.85], [-1.5, 4.5]], (P) => {
        P.fill(RATTAN); P.felt(0.5);
        for (const [y, x] of [[2.0, -1.2], [2.75, -0.85], [3.5, -1.15], [4.15, -0.9]]) P.layer((k) => D.ell(k, x, y, 0.27, 0.27), mix(C.straw, C.cream, 0.3));
        P.draw((k) => { k.strokeStyle = LINE; k.lineWidth = 0.07; k.beginPath(); for (let y = 1.45; y < 4.5; y += 0.36) { k.moveTo(-1.55, y); k.lineTo(-0.5, y + 0.05); } for (const x of [-1.4, -0.65]) { k.moveTo(x, 1.2); k.lineTo(x, 4.6); } k.stroke();
          for (const [y, x] of [[2.0, -1.2], [2.75, -0.85], [3.5, -1.15], [4.15, -0.9]]) for (const r of [0.27, 0.11]) { k.beginPath(); k.arc(x, y, r, 0, 7); k.stroke(); } });
      }, pr, back), 0, 0, -0.14, g);
      put(card(...person({ pose: 'walk', top: mix(C.ochre, C.wood, 0.3), low: mix(C.ochre, C.wood, 0.5), hat: 'monk', long: true }), pr), 0.05, 0, 0.02, g);
      for (const [x, d] of [[0.75, 0.55], [1.12, 0.85], [1.48, 0.45]]) put(card([[-0.03, 4.95], [-0.03, 5.0 - d], [-0.14, 4.85 - d], [0, 4.62 - d], [0.14, 4.85 - d], [0.03, 5.0 - d], [0.03, 4.95]], wood(LINE), pr, { ...back, folds: [] }), x, 0, 0.1, g);
      put(card([[-0.9, 4.88], [1.7, 4.88], [1.3, 5.14], [0.4, 5.32], [-0.5, 5.14]], (P) => { P.fill(mix(C.wood, C.ochre, 0.3)); P.layer(rectAt(0.4, 4.88, 2.6, 0.13), LINE); }, pr, back), 0, 0, 0.08, g);
      return g; }, { yaw: 0 });
    { const [x, z] = full(1000, 978); K.claim(x, z); }
    node(1915, 486, (pr) => { const g = G();
      put(wheel(pr, 0.95), 0.4, 0, 0, g);
      put(card([[-1.5, 0.9], [1.6, 0.9], [2.0, 1.8], [-1.7, 1.8]], wood(mix(C.wood, C.ochre, 0.3)), pr, { back: 'mirror' }), 0.2, 0, 0.4, g);
      put(card(rectAt(0, 0, 2.6, 0.9), (P) => { P.fill(C.cream); P.felt(0.6); for (const x of [-0.7, 0.6]) P.layer(rectAt(x, 0, 0.14, 0.9), shade(C.wood, 0.1)); }, pr, { back: 'mirror' }), 0.2, 1.75, 0.3, g);
      put(card(rectAt(-2.0, 1.45, 1.6, 0.2), wood(), pr, { back: 'mirror' }), 0, 0, 0.45, g);
      return g; });
    node(3782, 654, (pr) => { const g = G(), arc = Array.from({ length: 13 }, (_, i) => -1.2 + i * 0.2);
      put(card([...arc.map((a) => [-Math.cos(a) * 1.5, Math.sin(a) * 1.5]), ...arc.slice().reverse().map((a) => [-Math.cos(a) * 1.25, Math.sin(a) * 1.3])], wood(shade(C.wood, -0.25)), pr, { back: 'mirror', folds: [] }), 0.2, 2.6, 0.1, g);
      put(card(rectAt(-0.34, 1.2, 0.07, 2.8), wood(C.cream), pr, { back: 'mirror', folds: [] }), 0, 0, 0.12, g);
      return g; });
    yield;

    // ---- life: buckets rise and fall, lanterns and the banner sway, a porter walks up the street, turns and comes back ---
    const porter = handles.find((h) => h.data.u === 2335), px = porter?.group.position.x, pz = porter?.group.position.z, ry = porter?.group.rotation.y;
    K.onStep((t) => {
      for (const { m, ph } of drawn) m.position.y = 0.4 + 0.75 * (0.5 - 0.5 * Math.cos(t * 1.7 + ph));
      boards.forEach((b, i) => { b.rotation.z = 0.035 * Math.sin(t * 1.5 + i * 2.1); });
      lantern.forEach((p, i) => { p.rotation.z = 0.09 * Math.sin(t * 1.9 + i * 1.3); });
      banner.rotation.y = 0.16 * Math.sin(t * 1.3) + 0.05 * Math.sin(t * 3.1);
      if (porter) {                                                // 7 s each way; at each end he turns about his own upright
        const c = t % 14, s = c < 7 ? c / 7 : 2 - c / 7, left = c < 7 ? ss(0, 0.7, c) : 1 - ss(7, 7.7, c);   // painted facing left
        const d = -3 * s;
        porter.group.position.x = px + d * Math.cos(level); porter.group.position.z = pz - d * Math.sin(level);
        const back = left < 0.5;                                   // past edge-on the print's mirror image faces us, never the bare back
        porter.group.rotation.y = ry + (back ? -left : 1 - left) * Math.PI; porter.group.scale.x = Math.abs(porter.group.scale.x) * (back ? -1 : 1);
        porter.group.position.y = 0.02 + 0.14 * Math.abs(Math.sin(t * 5.4));
      }
    });
  },
};
