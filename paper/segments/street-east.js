// 6 城外街市, east half (X 8550-10300 of source/scroll.png). Joined with street-west.js by street.js.
// Everything stands on its painted spot (full scroll px -> K.full). Buildings, gate, ox carts and sedan chair are folded
// 3D paper volumes with roofs; people, animals, bundles and bushes are cards facing the camera. Painting stays on ground.
import { makeCard, imageCard } from 'papercraft/lib/paperkit-3d.js';
import { willow, sheetCanvas, cutout, parallelHinge, inkStroke, bezPts, oval as dot, catmull } from '../lib/willow.js';
import { POSE, TURN } from '../kit.js';
import { C, person, dining, table, donkey, MAT } from '../pieces.js';

const ROOFS = {"hallTop":{"x":-181.809,"z":-44.899,"FL":[-3.694,2.797,-0.438],"FR":[3.694,2.797,0.438],"BL":[-0.897,2.797,-7.155],"BR":[6.492,2.797,-6.279],"RL":[-1.224,4.248,-3.368],"RR":[5.924,4.248,-2.52],"yE":2.797,"yR":4.248},"gate":{"x":-178.933,"z":-40.813,"FL":[-2.893,3.413,-0.45],"FR":[2.893,3.413,0.45],"BL":[-1.826,3.413,-3.118],"BR":[3.961,3.413,-2.217],"RL":[-1.548,4.314,-1.253],"RR":[3.129,4.314,-0.525],"yE":3.413,"yR":4.314},"teller":{"x":-169.338,"z":-32.657,"FL":[-4.018,3.154,-0.825],"FR":[4.018,3.154,0.825],"BL":[-2.858,3.154,-3.853],"BR":[5.177,3.154,-2.204],"RL":[-1.814,4.184,-1.597],"RR":[3.329,4.184,-0.542],"yE":3.154,"yR":4.184},"greathouse":{"x":-154.205,"z":-24.384,"FL":[-8.791,5.037,-2.634],"FR":[8.791,5.037,2.634],"BL":[-8.117,5.037,-7.86],"BR":[9.465,5.037,-2.592],"RL":[-2.258,8.095,-4.226],"RR":[2.574,8.095,-2.778],"yE":5.037,"yR":8.095,"skirt":{"SB_L":[-8.791,5.037,-2.634],"SB_R":[8.791,5.037,2.634],"SL_L":[-8.825,4.955,-1.885],"SL_R":[8.757,4.955,3.383],"hSkT":5.037,"hSkLip":4.955,"vh":0.62},"skirtDir":[0.0451,-0.999],"tables":[[-6.829,-3.43],[-4.244,-2.717],[-0.423,-2.115],[2.854,-1.078],[5.595,-1.122],[7.198,-0.065],[-5.674,-2.403],[-1.306,-1.507]],"backWallLocal":[-8.329,-4.63,8.698,-4.63],"frontPosts":[[-8.839,-1.585],[-6.641,-0.927],[-4.443,-0.268],[-2.245,0.39],[-0.048,1.049],[2.15,1.707],[4.348,2.366],[6.546,3.024],[8.743,3.683]]},"shopW":{"x":-146.614,"z":-36.746,"FL":[-1.932,2.383,0.823],"FR":[1.932,2.383,-0.823],"BL":[-1.163,2.383,-3.689],"BR":[2.701,2.383,-5.335],"RL":[-0.286,2.796,-1.672],"RR":[3.547,2.796,-3.304],"yE":2.383,"yR":2.796},"shopE":{"x":-139.207,"z":-38.103,"FL":[-3.66,1.523,0.327],"FR":[3.66,1.523,-0.327],"BL":[-3.168,1.523,-3.131],"BR":[4.152,1.523,-3.784],"RL":[-2.321,2.147,-0.998],"RR":[3.697,2.147,-1.535],"yE":1.523,"yR":2.147},"longAwn":{"x":-164.948,"z":-24.579,"FL":[-2.552,1.583,-0.315],"FR":[2.552,1.583,0.315],"BL":[-1.94,1.583,-2.607],"BR":[3.163,1.583,-1.978],"RL":[-1.486,1.959,-1.342],"RR":[2.415,1.959,-0.861],"yE":1.583,"yR":1.959},"roofA":{"x":-187.508,"z":-16.371,"FL":[-2.655,6.287,-0.465],"FR":[2.655,6.287,0.465],"BL":[0.852,6.287,-8.582],"BR":[6.162,6.287,-7.653],"RL":[0.551,8.824,-4.37],"RR":[5.015,8.824,-3.589],"yE":6.287,"yR":8.824},"roofB":{"x":-177.024,"z":-15.612,"FL":[-8.293,5.028,-1.702],"FR":[8.293,5.028,1.702],"BL":[-5.54,5.028,-8.385],"BR":[11.045,5.028,-4.981],"RL":[-5.816,7.524,-4.563],"RR":[9.793,7.524,-1.359],"yE":5.028,"yR":7.524},"roofC":{"x":-165.235,"z":-10.562,"FL":[-6.287,6.863,1.951],"FR":[6.287,6.863,-1.951],"BL":[-11.031,6.863,-3.907],"BR":[1.544,6.863,-7.808],"RL":[-9.546,9.034,-1.017],"RR":[1.956,9.034,-4.586],"yE":6.863,"yR":9.034},"roofBR":{"x":-146.323,"z":-8.072,"FL":[-4.161,3.526,1.437],"FR":[4.161,3.526,-1.437],"BL":[-4.364,3.526,-1.878],"BR":[3.957,3.526,-4.752],"RL":[-3.061,4.839,-0.213],"RR":[3.959,4.839,-2.637],"yE":3.526,"yR":4.839},"roofBRlow":{"x":-146.908,"z":-3.397,"FL":[-3.819,2.616,0.093],"FR":[3.819,2.616,-0.093],"BL":[-3.269,2.616,-4.122],"BR":[4.369,2.616,-4.308],"RL":[-2.712,3.384,-1.735],"RR":[3.929,3.384,-1.896],"yE":2.616,"yR":3.384},"roofD":{"x":-162.943,"z":-10.092,"FL":[-6.563,6.006,2.03],"FR":[6.563,6.006,-2.03],"BL":[-8.421,6.006,-0.431],"BR":[4.705,6.006,-4.491],"RL":[-7.867,6.701,0.968],"RR":[5.038,6.701,-3.024],"yE":6.006,"yR":6.701},"cart1":{"ox":-157.5515,"oz":-22.5535,"yaw":2.97604,"W":4.2,"hd":2.0,"yE":2.611,"yR":3.843,"L":8.82,"axleX":1.147,"wheelR":1.32,"ridgeW":7.056,"zNearSign":-1,"shaftLocal":[[4.452,1.85,-1.281],[6.478,1.85,-0.915],[4.236,1.85,-1.755],[6.263,1.85,-1.389]]},"cart2":{"ox":-153.2885,"oz":-11.6364,"yaw":-0.23102,"W":4.6,"hd":2.45,"yE":5.294,"yR":7.118,"L":8.803,"axleX":1.144,"wheelR":1.98,"ridgeW":7.042,"zNearSign":1,"shaftLocal":[[3.718,2.3,-0.083],[6.549,2.3,-1.952],[3.47,2.3,-0.653],[6.246,2.3,-2.463]]},"sedan":{"x":-152.161,"z":-21.768,"FL":[-1.112,3.022,-0.228],"FR":[1.112,3.022,0.228],"BL":[-0.763,3.022,-2.454],"BR":[1.46,3.022,-1.997],"RL":[-0.48,3.222,-0.864],"RR":[0.573,3.222,-0.648],"yE":3.022,"yR":3.222,"poles":[[0.456,1.75,-0.002],[3.698,1.75,0.604],[0.362,1.75,0.455],[3.604,1.75,1.061]]}};
const PEOPLE_DATA = [
{"act":"squat","u":8566,"v":443,"back":false,"flip":false,"s":0.72,"look":{"hat":"cloth","top":"c"}},
{"act":"sit","u":8650,"v":428,"back":false,"flip":false,"s":0.75,"look":{"hat":"bun","top":"c"}},
{"act":"sit","u":8683,"v":412,"back":false,"flip":false,"s":0.75,"look":{"hat":"cloth","top":"t"}},
{"act":"squat","u":8845,"v":433,"back":false,"flip":true,"s":0.78,"look":{"hat":"cloth","top":"t"}},
{"act":"squat","u":8875,"v":488,"back":true,"flip":true,"s":0.66,"look":{"hat":"cloth","top":"t"}},
{"act":"stand","u":9016,"v":563,"back":false,"flip":false,"s":0.78,"look":{"hat":"cloth","top":"o"}},
{"act":"point","u":9053,"v":550,"back":false,"flip":false,"s":0.78,"look":{"hat":"cloth","top":"t"}},
{"act":"stand","u":9056,"v":582,"back":true,"flip":false,"s":0.8,"look":{"hat":"cloth","top":"t","long":true}},
{"act":"sit","u":9108,"v":582,"back":false,"flip":false,"s":0.8,"look":{"hat":"cloth","top":"c"}},
{"act":"sit","u":9184,"v":572,"back":false,"flip":false,"s":0.8,"look":{"hat":"bun","top":"t","long":true}},
{"act":"stand","u":9286,"v":590,"back":false,"flip":false,"s":0.74,"look":{"hat":"cloth","top":"c"}},
{"act":"sit","u":9422,"v":708,"back":false,"flip":true,"s":0.82,"foot":[9424,772],"look":{"hat":"cloth","top":"c"}},
{"act":"stand","u":9914,"v":276,"back":false,"flip":false,"s":0.76,"look":{"hat":"cloth","top":"c"}},
{"act":"stand","u":10126,"v":232,"back":false,"flip":true,"s":0.76,"look":{"hat":"cloth","top":"t"}},
{"act":"sit","u":9950,"v":394,"back":false,"flip":false,"s":0.76,"look":{"hat":"bun","top":"t","long":true}},
{"act":"stand","u":9912,"v":356,"back":false,"flip":false,"s":0.75,"look":{"hat":"cloth","top":"c"}},
{"act":"lean","u":9918,"v":374,"back":true,"flip":false,"s":0.72,"look":{"hat":"cloth","top":"c"}},
{"act":"stand","u":9934,"v":342,"back":false,"flip":false,"s":0.75,"look":{"hat":"cloth","top":"c"}},
{"act":"stand","u":9952,"v":346,"back":false,"flip":false,"s":0.75,"look":{"hat":"cloth","top":"c"}},
{"act":"lean","u":9974,"v":362,"back":false,"flip":true,"s":0.72,"look":{"hat":"cloth","top":"r"}},
{"act":"stand","u":10022,"v":333,"back":false,"flip":false,"s":0.78,"look":{"hat":"cloth","top":"c"}},
{"act":"talk","u":9990,"v":347,"back":false,"flip":false,"s":0.7,"look":{"hat":"cloth","top":"o"}},
{"act":"stand","u":10072,"v":350,"back":false,"flip":true,"s":0.76,"look":{"hat":"cloth","top":"r"}},
{"act":"stand","u":10098,"v":358,"back":false,"flip":true,"s":0.75,"look":{"hat":"cloth","top":"o"}},
{"act":"stand","u":10062,"v":402,"back":true,"flip":false,"s":0.78,"life":"listener","look":{"hat":"bun","top":"c"}},
{"act":"stand","u":10104,"v":384,"back":true,"flip":false,"s":0.78,"look":{"hat":"cloth","top":"c","long":true}},
{"act":"stand","u":10128,"v":388,"back":true,"flip":true,"s":0.78,"look":{"hat":"cloth","top":"o","long":true}},
{"act":"stand","u":10086,"v":370,"back":true,"flip":true,"s":0.72,"look":{"hat":"bun","top":"c","long":true}},
{"act":"lean","u":9930,"v":362,"back":false,"flip":false,"s":0.7,"look":{"hat":"cloth","top":"c"}},
{"act":"stand","u":10046,"v":362,"back":true,"flip":false,"s":0.7,"look":{"hat":"bun","top":"c"}},
{"act":"talk","u":10042,"v":418,"back":true,"flip":false,"s":0.7,"look":{"hat":"cloth","top":"c"}},
{"act":"stand","u":10114,"v":404,"back":true,"flip":false,"s":0.72,"look":{"hat":"cloth","top":"o","long":true}},
{"act":"stand","u":10082,"v":744,"back":false,"flip":false,"s":0.8,"foot":[10078,858],"look":{"hat":"cloth","top":"c","long":true}},
{"act":"stand","u":10122,"v":764,"back":false,"flip":false,"s":0.78,"foot":[10118,866],"look":{"hat":"cloth","top":"o"}},
{"act":"stand","u":10154,"v":778,"back":true,"flip":false,"s":0.64,"foot":[10205,855],"look":{"hat":"bun","top":"c"}},
{"act":"lean","u":10185,"v":749,"back":true,"flip":false,"s":0.78,"foot":[10155,876],"look":{"hat":"cloth","top":"o"}},
{"act":"lean","u":10236,"v":768,"back":false,"flip":true,"s":0.72,"foot":[10268,857],"look":{"hat":"cloth","top":"o"}},
{"act":"walk","u":10085,"v":958,"back":true,"flip":false,"s":0.78,"look":{"hat":"bun","top":"c"}},
{"act":"sack","u":9815,"v":1245,"back":false,"flip":true,"s":0.94,"foot":[9815,1335],"look":{"hat":"cloth","top":"c"}},
{"act":"stand","u":9965,"v":1230,"back":false,"flip":false,"s":0.86,"foot":[9965,1318],"look":{"hat":"cloth","top":"c"}},
{"act":"stand","u":9865,"v":1235,"back":true,"flip":false,"s":0.9,"foot":[9865,1335],"look":{"hat":"cloth","top":"c"}},
{"act":"stand","u":9572,"v":1278,"back":true,"flip":false,"s":0.94,"look":{"hat":"bun","top":"c"}},
{"act":"lean","u":9112,"v":840,"back":false,"flip":true,"s":0.68,"look":{"hat":"cloth","top":"c"}},
{"act":"sit","u":9518,"v":677,"back":false,"flip":false,"s":0.7,"house":1,"look":{"hat":"cloth","top":"c"}},
{"act":"stand","u":9658,"v":696,"back":false,"flip":false,"s":0.62,"house":1,"look":{"hat":"cloth","top":"t"}},
{"act":"sit","u":9772,"v":735,"back":false,"flip":false,"s":0.66,"house":1,"look":{"hat":"bun","top":"c"}},
{"act":"sit","u":10040,"v":708,"back":true,"flip":true,"s":0.68,"house":1,"look":{"hat":"broad","top":"c"}},
{"act":"stand","u":10025,"v":694,"back":false,"flip":true,"s":0.64,"house":1,"look":{"hat":"bun","top":"c"}}];

export const people = PEOPLE_DATA.map((p) => ({ act: p.act, u: p.u, v: p.v, back: p.back, flip: p.flip, kind: 0, s: p.s, house: p.house || 0, look: p.look }));

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function* build(K) {
  const { H, B, P2, THREE, full, rnd, pick } = K, C = K.C, { shade, mix, rgba, draw2: D } = P2;
  const G = () => new THREE.Group();
  const shape = P2.shape, rectAt = (cx, y0, w, h) => shape.rect(w, h).map(([a, b]) => [a + cx, b + y0]);
  const oval = (cx, cy, rx, ry, n = 28) => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos(i * Math.PI * 2 / n), cy + ry * Math.sin(i * Math.PI * 2 / n)]);
  const CAN = [-164.093, 47.4241, 24.8692];
  const wp = (X, Y, h) => { const [gx, gz] = full(X, Y), s = (h - CAN[1]) / -CAN[1]; return [CAN[0] + s * (gx - CAN[0]), h, CAN[2] + s * (gz - CAN[2])]; };
  const footUnder = (X, Y, h) => { const p = wp(X, Y, h); return [p[0], p[2]]; };
  // the near roofs stand lower than first measured, each grown about the canonical camera so it keeps its painted outline
  const hAt = {};
  for (const [name, yE] of [['roofA', 4.7], ['roofB', 4.1], ['roofC', 4.6]]) {
    const r = ROOFS[name], k = (CAN[1] - yE) / (CAN[1] - r.yE), h = (y) => CAN[1] + k * (y - CAN[1]), n = { x: CAN[0] + k * (r.x - CAN[0]), z: CAN[2] + k * (r.z - CAN[2]), yE, yR: h(r.yR) };
    for (const c of ['FL', 'FR', 'BL', 'BR', 'RL', 'RR']) n[c] = [r[c][0] * k, h(r[c][1]), r[c][2] * k];
    ROOFS[name] = n; hAt[name] = h;
  }
  const yawOf = (a, b) => { const [x0, z0] = full(...a), [x1, z1] = full(...b); return Math.atan2(z0 - z1, x1 - x0); };

  const BROWN = mix(C.tile, C.ochre, 0.36), WARM = mix(C.tile, C.ochre, 0.42), DARKT = shade(BROWN, -0.12),
    SLATE = mix(C.blue, C.ink, 0.3), BLUEGREY = mix(C.blue, C.tile, 0.5);

  let cardSeed = 7001;
  const card = (pts, paint, pr, o = {}) => {
    const opts = { paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: pr ? pr.pxPerUnit : 40, effects: pr ? pr.effects : 1, back: 'mirror', seed: pr ? pr.seed + (pr.n = (pr.n || 0) + 1) : cardSeed++, paint, ...o };
    if (opts.materials) delete opts.paint;
    return makeCard(pts, opts);
  };
  const word = (k, x, y, ch, size) => { k.save(); k.translate(x, y); k.scale(size / 100, -size / 100); k.fillStyle = C.ink; k.font = 'bold 100px "QM Kai"'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(ch, 0, 0); k.restore(); };

  // ---- prints ------------------------------------------------------------------------------------------------------
  const tiles = (c = BROWN, course = 0.54, eave = true) => (P) => {
    const b = P.box, PT = 0.54, n = Math.floor(b.w / 2 / PT) + 2, rows = Math.ceil(b.h / course);
    P.gradient(shade(c, -0.2), shade(c, -0.28), 0); P.felt(0.55);
    P.layer((g) => { for (let x = b.x0 + 0.15; x < b.x1 + 0.2; x += PT) for (let k = 0; k < rows; k++) { g.fillStyle = shade(c, 0.02 + 0.08 * (P.r() - 0.5)); g.beginPath(); g.roundRect(x - 0.15, b.y0 + k * course + 0.03, 0.3, course - 0.02, 0.06); g.fill(); } }, c, { depth: 0.55, lip: 0.6, shade: 0.65 });
    P.draw((g) => { g.strokeStyle = rgba(shade(c, -0.42), 0.3); g.lineWidth = 0.035; for (let x = b.x0 + 0.42; x < b.x1; x += PT) { g.beginPath(); g.moveTo(x, b.y0); g.lineTo(x, b.y1); g.stroke(); } });
    if (eave) { P.layer(rectAt((b.x0 + b.x1) / 2, b.y0 - 0.02, b.w, 0.14), shade(C.wood, 0.06)); P.layer((g) => { for (let x = b.x0 + 0.2; x < b.x1; x += PT) D.ell(g, x, b.y0 + 0.18, 0.095, 0.095); }, mix(c, C.cream, 0.32), { depth: 0.45, lip: 0.6 }); }
  };
  const thatchCross = (P) => {
    const b = P.box; P.gradient(shade(C.straw, -0.1), shade(C.straw, -0.26), 0); P.felt(0.6);
    P.layer((g) => { for (let y = b.y0, row = 0; y < b.y1; y += 0.62, row++) { g.fillStyle = shade(C.straw, 0.05 - 0.05 * (row % 2)); for (let x = b.x0; x < b.x1; x += 0.55) { g.beginPath(); g.moveTo(x - 0.24, y + 0.6); g.lineTo(x + 0.26, y + 0.6); g.lineTo(x + 0.18, y); g.lineTo(x - 0.2, y); g.closePath(); g.fill(); } } }, C.straw, { depth: 0.5 });
    P.draw((g) => { g.lineWidth = 0.05; for (const [ang, col] of [[0.62, rgba(shade(C.straw, -0.42), 0.65)], [-0.62, rgba(mix(C.straw, C.cream, 0.3), 0.6)]]) { g.strokeStyle = col; g.save(); g.translate(0, (b.y0 + b.y1) / 2); g.rotate(ang); for (let i = -45; i <= 45; i++) { g.beginPath(); g.moveTo(i * 0.62, -b.h * 1.6); g.lineTo(i * 0.62, b.h * 1.6); g.stroke(); } g.restore(); } });
  };
  // the teller's roof: split-bamboo mats, fine cross hatching between battens
  const matHatch = (P) => {
    const b = P.box, base = MAT; P.gradient(shade(base, 0.05), shade(base, -0.1), 0); P.felt(0.5);
    P.draw((g) => {
      g.save(); g.beginPath(); g.rect(b.x0, b.y0, b.w, b.h); g.clip(); g.lineWidth = 0.035;
      for (const [s, col] of [[1, rgba(shade(base, -0.55), 0.75)], [-1, rgba(shade(base, -0.45), 0.65)]]) { g.strokeStyle = col; for (let x = b.x0 - b.h; x < b.x1 + b.h; x += 0.17) { g.beginPath(); g.moveTo(x, b.y0); g.lineTo(x + s * b.h, b.y1); g.stroke(); } }
      g.restore();
    });
    P.layer((g) => { for (let y = b.y0 + 0.05; y < b.y1; y += 0.62) g.fillRect(b.x0, y, b.w, 0.09); for (let x = b.x0 + 0.05; x < b.x1; x += 0.95) g.fillRect(x, b.y0, 0.07, b.h); }, shade(base, -0.34), { depth: 0.3 });
  };
  const strawHood = (tone = 0, bands = []) => (P) => {
    const b = P.box, base = mix(C.straw, C.wood, 0.62 + tone);
    P.gradient(shade(base, 0.04), shade(base, -0.16), 0); P.felt(0.65);
    P.layer((g) => { for (let y = b.y0, r2 = 0; y < b.y1; y += 0.9, r2++) { g.fillStyle = shade(base, 0.04 - 0.05 * (r2 % 2)); g.fillRect(b.x0, y, b.w, 0.88); } }, base, { depth: 0.4 });
    P.draw((g) => { g.lineCap = 'round'; for (let i = 0; i < b.w * 85; i++) { const x = b.x0 + P.r() * b.w, y = b.y0 + P.r() * b.h, l = 0.35 + P.r() * 1.2, dx = (P.r() - 0.5) * 0.16;
      g.strokeStyle = P.r() < 0.55 ? rgba(shade(base, -0.32), 0.42) : rgba(mix(base, C.straw, 0.28), 0.38); g.lineWidth = 0.035 + P.r() * 0.03; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx * 0.5, y + l * 0.5, x + dx, y + l); g.stroke(); } });
    for (const bx of bands) P.layer([[bx - 0.13, b.y0], [bx + 0.13, b.y0], [bx + 0.16, b.y1], [bx - 0.16, b.y1]], mix(C.wood, C.ink, 0.2), { depth: 0.6 });
  };
  const woodPost = (c = C.wood) => (P) => { P.fill(c); P.felt(0.4); P.layer(rectAt(-0.06, 0, 0.09, P.box.h), shade(c, 0.16), { depth: 0.4 }); };
  const latticeWall = (dark = false) => (P) => {
    const b = P.box; P.fill(shade(C.wood, dark ? -0.32 : -0.1)); P.felt(0.5);
    const n = Math.max(1, Math.round(b.w / 2.4)), bw = b.w / n, hh = Math.max(0.6, Math.min(2.1, b.h - 1.35));
    for (let i = 0; i < n; i++) {
      const x = b.x0 + (i + 0.5) * bw;
      P.layer(rectAt(x, 1.1, bw - 0.42, hh), dark ? mix(C.plaster, C.wood, 0.4) : C.cream, { depth: 0.6 });
      P.draw((k) => { k.fillStyle = shade(C.wood, 0.05); const w = bw - 0.5, nx = Math.max(2, Math.round(w / 0.3)), ny = Math.max(2, Math.round(hh / 0.32)); for (let a = 0; a <= nx; a++) k.fillRect(x - w / 2 + a * w / nx - 0.03, 1.1, 0.06, hh); for (let j = 0; j <= ny; j++) k.fillRect(x - w / 2, 1.1 + j * hh / ny - 0.03, w, 0.06); });
      P.layer(rectAt(x, 0.12, bw - 0.4, 0.8), shade(C.ochre, dark ? -0.2 : 0.05), { depth: 0.6 });
    }
    P.layer(rectAt(0, b.h - 0.3, b.w, 0.3), shade(C.wood, -0.05), { depth: 0.7 });
  };
  const gablePaint = (c = C.plaster) => (P) => {
    const b = P.box; P.gradient(shade(c, 0.03), shade(c, -0.12), 0.5); P.felt();
    P.layer(rectAt(0, 0, 0.26, b.h), C.wood); P.layer(rectAt(0, b.y0 + 0.05, b.w, 0.26), C.wood);
    P.layer([[-0.15, b.h * 0.22], [0.15, b.h * 0.22], [0.12, b.h * 0.4], [0, b.h * 0.44], [-0.12, b.h * 0.4]], mix(C.red, C.wood, 0.45), { depth: 0.5 });
  };
  const plasterWall = (c = mix(C.plaster, C.ochre, 0.18)) => (P) => { P.gradient(shade(c, 0.03), shade(c, -0.08), 0.5); P.felt(0.25); P.layer(rectAt(0, 0, P.box.w, 0.35), shade(C.wood, 0.05)); };
  const valancePaint = (P) => {
    const b = P.box; P.fill(BLUEGREY); P.felt(0.5);
    P.layer(rectAt(0, b.y0 + 0.04, b.w, 0.12), shade(BLUEGREY, -0.24), { depth: 0.5 });
    P.draw((k) => { k.strokeStyle = rgba(shade(BLUEGREY, -0.3), 0.6); k.lineWidth = 0.045; for (let x = b.x0 + 0.2; x < b.x1; x += 0.34) { k.beginPath(); k.moveTo(x, b.y0 + 0.2); k.lineTo(x + 0.04, b.y1 - 0.08); k.stroke(); } k.strokeStyle = rgba(mix(BLUEGREY, C.cream, 0.45), 0.5); k.lineWidth = 0.035; for (let x = b.x0 + 0.37; x < b.x1; x += 0.68) { k.beginPath(); k.moveTo(x, b.y0 + 0.25); k.lineTo(x + 0.04, b.y1 - 0.1); k.stroke(); } });
  };
  const matAwning = (P) => {
    const b = P.box; P.fill(shade(MAT, -0.06)); P.felt(0.35);
    P.layer(rectAt(0, b.y0 + 0.04, b.w, 0.14), C.wood);
    P.draw((k) => { k.lineWidth = 0.045; for (const [ang, col] of [[0.8, rgba(C.wood, 0.6)], [-0.8, rgba(shade(MAT, 0.12), 0.5)]]) { k.strokeStyle = col; k.save(); k.translate(0, (b.y0 + b.y1) / 2); k.rotate(ang); for (let i = -55; i < 55; i++) { k.beginPath(); k.moveTo(i * 0.45, -b.h * 1.8); k.lineTo(i * 0.45, b.h * 1.8); k.stroke(); } k.restore(); } });
  };
  const ridgePaint = (c = BROWN) => (P) => { P.fill(mix(c, C.cream, 0.42)); P.felt(0.4); P.layer(rectAt(0, 0.02, P.box.w, 0.16), shade(c, -0.2)); P.draw((k) => { k.fillStyle = rgba(C.cream, 0.7); for (let x = P.box.x0 + 0.3; x < P.box.x1 - 0.2; x += 0.6) k.fillRect(x, 0.24, 0.28, 0.08); }); };

  // ---- folded structure engine: self: true node; all parts drawn upward from y = 0 and hinge from their base ---------
  const lifeItems = [];   // { obj, prop, amp, freq, phase, open }
  const makeStruct = (x, z, height, o = {}) => {
    const pr = H.cardOpts(x, z), g = G(), ticks = []; let stackN = 0, openP = 1;
    const S = { g, pr, x, z, open: () => openP, life: lifeItems };
    S.tick = (fn) => ticks.push(fn);
    // universal bottom-hinge panel: card local y in [0, hDraw], scale s -> height H = hDraw*s above yBase at p = 1.
    S.panel = (parent, pts, o = {}) => {
      const s = stackN++, flatY = o.flatY ?? (0.05 + (s % 10) * 0.028), zOff = o.zOff ?? (0.025 + (s % 4) * 0.01);
      const scale = o.scale || 1, hDraw = o.h || 1, Hc = hDraw * scale, hangTop = !!o.life, yBase = o.yBase || 0;
      const m = card(pts, o.paint, pr, { folds: o.folds || ['bottom'], ...(o.holes ? { holes: o.holes } : {}), ...(o.edgeWidth != null ? { edgeWidth: o.edgeWidth } : {}), ...(o.contactNull ? { contact: null } : {}), ...(o.materials ? { materials: o.materials } : {}) });
      m.scale.setScalar(scale);
      const turn = G(), pv = G(), sway = G();
      turn.position.set(o.x || 0, yBase, o.z || 0); turn.rotation.y = o.ry || 0; turn.add(pv); pv.add(sway); sway.add(m); (parent || g).add(turn);
      sway.position.y = hangTop ? Hc : 0; m.position.set(o.offX || 0, hangTop ? -Hc : 0, zOff);
      if (o.life) lifeItems.push({ obj: sway, prop: o.lifeAxis || 'rotation.x', amp: o.life.amp, freq: o.life.freq, phase: o.life.phase || 0, open: S.open, base: 0 });
      const fs = o.foldSign ?? -1, rx1 = o.rx1 || 0, range = o.range || [0, 1];
      ticks.push((p) => { const k = ss(range[0], range[1], p), kl = ss(range[0], range[0] + (range[1] - range[0]) * 0.75, p);
        turn.position.y = flatY * (1 - kl) + yBase * kl; pv.rotation.x = fs * (Math.PI / 2) * (1 - k) + rx1 * k; });
      return { turn, pv, sway, m };
    };
    S.wallL = (parent, cx, yBase, cz, ry, w, h, paint, range = [0, 1], wo = {}) => S.panel(parent, rectAt(0, 0, w, h), { ...wo, x: cx, yBase, z: cz, ry, h, paint, range });
    S.wallSeg = (parent, A, B, h, paint, range = [0, 1], wo = {}) => {
      const dx = B[0] - A[0], dz = B[1] - A[1], w = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
      return S.panel(parent, wo.pts || rectAt(0, 0, w + (wo.ext || 0), h), { ...wo, x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, ry, h: wo.hDraw || h, paint: wo.paint || paint, range });
    };
    S.slope = (parent, E0in, E1in, R0in, R1in, paint, range = [0, 1], wo = {}) => {
      let E0 = E0in, E1 = E1in, R0 = R0in, R1 = R1in;
      let ux = E1[0] - E0[0], uz = E1[2] - E0[2], wE = Math.hypot(ux, uz); ux /= wE; uz /= wE;
      const lzOf = () => (R0[0] - E0[0]) * (-uz) + (R0[2] - E0[2]) * ux;
      if (lzOf() > 0.02) { [E0, E1] = [E1, E0]; [R0, R1] = [R1, R0]; ux = -ux; uz = -uz; }
      const zAxis = [-uz, 0, ux], psi = Math.atan2(-uz, ux);
      const rel = (P) => { const dx = P[0] - E0[0], dz = P[2] - E0[2]; return [dx * ux + dz * uz, P[1] - E0[1], dx * zAxis[0] + dz * zAxis[2]]; };
      const l0 = rel(R0), l1 = rel(R1), isTri = !!wo.tri || Math.hypot(R0[0] - R1[0], R0[2] - R1[2]) < 0.02;
      const ly = isTri ? l0[1] : (l0[1] + l1[1]) / 2, lz = isTri ? l0[2] : (l0[2] + l1[2]) / 2;
      const t = Math.max(0.05, Math.hypot(ly, lz)), rx1 = Math.atan2(lz, ly), ov = wo.ov ?? 0.07;
      let pts = isTri ? [[-ov, 0], [wE + ov, 0], [l0[0], t + 0.04]] : [[-ov, 0], [wE + ov, 0], [l1[0] + ov, t + 0.04], [l0[0] - ov, t + 0.04]];
      if (wo.fringe) {
        const f = wo.fringe, N = Math.max(14, Math.round(wE / 0.14)), saw = [];
        for (let i = 0; i < N; i++) { const x0 = -ov + (wE + 2 * ov) * i / N, x1 = -ov + (wE + 2 * ov) * (i + 1) / N, dpth = f * (0.45 + 0.55 * ((i * 7) % 5) / 4); saw.push([x0, 0], [(x0 + x1) / 2, -dpth]); }
        saw.push([wE + ov, 0]);
        pts = isTri ? [...saw, [l0[0], t + 0.04]] : [...saw, [l1[0] + ov, t + 0.04], [l0[0] - ov, t + 0.04]];
      }
      const s = stackN++, flatY = wo.flatY ?? (0.08 + (s % 8) * 0.038), zOff = wo.zOff ?? (0.02 + (s % 5) * 0.016);
      const m = card(pts, paint, pr, { folds: () => true, contact: null, back: 'mirror' });
      const turn = G(), pv = G(); turn.position.set(E0[0], E0[1], E0[2]); turn.rotation.y = psi; turn.add(pv); pv.add(m); m.position.z = zOff; (parent || g).add(turn);
      ticks.push((p) => { const k = ss(range[0], range[1], p), kl = ss(range[0], range[0] + (range[1] - range[0]) * 0.7, p);
        turn.position.y = flatY * (1 - kl) + E0[1] * kl; pv.rotation.x = -Math.PI / 2 * (1 - k) + rx1 * k; });
      return { turn, pv, m, rx1, wE };
    };
    S.ridge = (parent, A, B, c = BROWN, range = [0.3, 0.95], ornaments = false, thick = 1, paint) => {
      const dx = B[0] - A[0], dz = B[2] - A[2], w = Math.hypot(dx, dz) + 0.35, ry = Math.atan2(-dz, dx), a = w / 2 - 0.35;
      const pts = ornaments ? [[-w / 2 - 0.05, -0.12], [w / 2 + 0.05, -0.12], [w / 2 + 0.12, 0.82], [w / 2 - 0.12, 0.88], [w / 2 - 0.3, 0.42], [a, 0.28], [-a, 0.28], [-w / 2 + 0.3, 0.42], [-w / 2 + 0.12, 0.88], [-w / 2 - 0.12, 0.82]] : [[-w / 2, -0.1], [w / 2, -0.1], [w / 2 - 0.12, 0.42], [a, 0.3], [-a, 0.3], [-w / 2 + 0.12, 0.42]];
      return S.panel(parent, pts.map(([x, y]) => [x, y * thick]), { paint: paint || ridgePaint(c), x: (A[0] + B[0]) / 2, yBase: A[1] - 0.12, z: (A[2] + B[2]) / 2, ry, h: 0.5 * thick, range, zOff: 0.06 });
    };
    S.rods = (parent, rods, range, rw = 0.16, paint) => {
      const rg = G(); (parent || g).add(rg); let minY = Infinity;
      for (const [A, B, r] of rods) { addRod(rg, A, B, r || rw, paint || woodPost(C.wood), pr); minY = Math.min(minY, A[1], B[1]) - (r || rw) / 2; }
      const lift = Math.max(0, minY - 0.08);
      ticks.push((p) => { const k = ss(range[0], range[1], p); rg.position.y = -lift * (1 - k); });
      return rg;
    };
    S.finish = (popupExtra = {}) => {
      if (S.h) return S;
      g.userData.follow = (p) => { openP = p; for (const f of ticks) f(p); };
      g.userData.follow(1);
      S.h = H.popup(null, null, { node: g, x, z, yaw: o.yaw ?? 0, height, self: true, level: true, ...popupExtra });
      return S;
    };
    return S;
  };
  const UPV = new THREE.Vector3(0, 1, 0), _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Z = new THREE.Vector3(), _M = new THREE.Matrix4();
  const addRod = (parent, A, B, w, paint, pr) => {
    const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), L = d.length();
    if (L < 1e-3) return null;
    const m = card(rectAt(L / 2, -w / 2, L, w), paint, pr, { folds: [], contact: null, back: 'mirror' });
    _X.copy(d).normalize(); _Z.crossVectors(_X, UPV); if (_Z.lengthSq() < 1e-6) _Z.set(0, 0, 1); _Z.normalize(); _Y.crossVectors(_Z, _X).normalize();
    m.quaternion.setFromRotationMatrix(_M.makeBasis(_X, _Y, _Z)); m.position.copy(a); parent.add(m); return m;
  };

  const claimSpec = (spec, pad = 0.4) => {
    const xs = [spec.FL[0], spec.FR[0], spec.BL[0], spec.BR[0]], zs = [spec.FL[2], spec.FR[2], spec.BL[2], spec.BR[2]];
    const w = Math.max(...xs) - Math.min(...xs) + pad, d = Math.max(...zs) - Math.min(...zs) + pad;
    K.claimArea(spec.x + (Math.max(...xs) + Math.min(...xs)) / 2, spec.z + (Math.max(...zs) + Math.min(...zs)) / 2, w, d);
  };

  const hipHouse = (spec, o = {}) => {
    const S = makeStruct(spec.x, spec.z, o.height || 7, o), { FL, FR, BL, BR, RL, RR } = spec;
    const bdx = BL[0] - FL[0], bdz = BL[2] - FL[2], bl = Math.hypot(bdx, bdz), bnx = bdx / bl, bnz = bdz / bl;
    const sideRunL = Math.abs((RL[0] - FL[0]) * bnz + (RL[2] - FL[2]) * (-bnx));
    const hipEnds = sideRunL > 0.85;
    const rp = o.roofPaint || tiles(o.c || BROWN), bp = o.backRoofPaint || tiles(o.backC || shade(o.c || BROWN, -0.06));
    S.slope(S.g, FL, FR, RL, RR, rp, o.ranges?.[0] || [0.18, 0.86], { fringe: o.fringe, zOff: 0.06 });
    S.slope(S.g, BR, BL, RR, RL, bp, o.ranges?.[1] || [0.12, 0.8], { fringe: o.fringe, zOff: 0.04 });
    S.slope(S.g, FL, BL, RL, RL, o.endPaint || rp, o.ranges?.[2] || [0.15, 0.82], { tri: true, zOff: 0.05 });
    S.slope(S.g, FR, BR, RR, RR, o.endPaint || rp, o.ranges?.[2] || [0.15, 0.82], { tri: true, zOff: 0.03 });
    if (o.ridge !== false) S.ridge(S.g, RL, RR, o.c || BROWN, [0.35, 0.95], !!o.ornaments, o.ridgeThick, o.ridgePaint);
    const fA = [FL[0], FL[2]], fB = [FR[0], FR[2]], bA = [BL[0], BL[2]], bB = [BR[0], BR[2]], hW = o.wallH ?? spec.yE - 0.12;
    if (o.posts !== false) {
      const np = o.nPosts ?? 4;
      for (let i = 0; i <= np; i++) { const t = i / np, px = fA[0] + (fB[0] - fA[0]) * t, pz = fA[1] + (fB[1] - fA[1]) * t;
        S.wallL(S.g, px, 0, pz, 0, 0.28, hW, woodPost(o.postC || C.wood), [0, 0.46]); }
      for (const [px, pz] of [bA, bB]) S.wallL(S.g, px, 0, pz, 0, 0.26, hW, woodPost(), [0, 0.44]);
    }
    if (o.backWall !== false) S.wallSeg(S.g, bA, bB, hW, o.backPaint || latticeWall(true), [0, 0.52]);
    if (o.sideWalls) { S.wallSeg(S.g, fA, bA, hW, o.sidePaint || plasterWall(), [0, 0.5]); S.wallSeg(S.g, bB, fB, hW, o.sidePaint || plasterWall(), [0, 0.5]); }
    if (o.claim !== false) claimSpec(spec, o.pad ?? 0.5);
    return S.finish();
  };

  const placeStamp = (key, make, lx, ly, scale, TX, TY, o = {}) => {
    const [pts, m] = K.stamp(key, make), yaw = o.yaw ?? 0, W = wp(TX, TY, ly * scale + 0.03);
    const x = W[0] - lx * scale * Math.cos(yaw), z = W[2] + lx * scale * Math.sin(yaw), rest = { ...o }; delete rest.yaw;
    return H.popup(pts, null, { materials: m, x, z, scale, yaw, edge: 0.06, ...rest });
  };

  // ---- drawn pieces --------------------------------------------------------------------------------------------------
  const dp = (draw, w, h, name, rock) => P2.drawnPiece(draw, { w, h, res: 60, name, rock });

  const OXPOSE = {   // [knee, hoof] of near fore, near hind, far fore, far hind; drop: how far the head hangs
    pull: { drop: 0.15, nf: [[1.42, 0.82], [1.02, 0.12]], nh: [[-2.12, 0.88], [-2.55, 0.12]], ff: [[1.72, 0.88], [2.12, 0.12]], fh: [[-1.02, 0.82], [-0.86, 0.12]] },
    step: { drop: -0.1, nf: [[1.86, 1.0], [1.4, 0.48]], nh: [[-1.46, 0.86], [-1.32, 0.12]], ff: [[0.62, 0.86], [0.58, 0.12]], fh: [[-2.16, 0.9], [-2.34, 0.12]] },
    brace: { drop: 0.5, nf: [[1.55, 0.82], [1.95, 0.12]], nh: [[-1.95, 0.98], [-1.6, 0.12]], ff: [[0.85, 0.76], [0.72, 0.12]], fh: [[-2.5, 0.9], [-2.75, 0.12]] },
    trudge: { drop: 0.02, nf: [[1.05, 0.8], [1.2, 0.12]], nh: [[-1.6, 0.92], [-1.95, 0.12]], ff: [[1.8, 1.02], [1.6, 0.42]], fh: [[-1.2, 0.86], [-1.05, 0.12]] },
  };
  const oxSide = ({ c = '#8c6a4c', pose = 'pull', noTail = false } = {}) => {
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
    return P2.drawnPiece(draw, { w: 7.2, h: 4.6, res: 64, layered: false, name: 'ox-side-' + pose, rock: { deg: 0.4, hz: 0.2 } });
  };

  // the side view above is the west half's ox (street-west.js oxPrint), so both halves of the street draw one breed
  // ox 1: seen from behind its haunches, head turned back over the near shoulder to us, long lyre horns
  const oxTurned = (c = '#a9804f') => {
    const d = shade(c, -0.3), lit = shade(c, 0.22), far = shade(c, -0.48), line = shade(c, -0.55), hoof = '#33261d', horn = '#e4d3ae';
    return P2.drawnPiece((g, ink) => {
      const leg = (hx, hy, kx, ky, fx, fy, w, col) => { g.fillStyle = ink(col); P2.fillLimb(g, hx, hy, (hx + kx) / 2, (hy + ky) / 2, kx, ky, w, 0.34); P2.fillLimb(g, kx, ky, (kx + fx) / 2, (ky + fy) / 2, fx, fy, 0.34, 0.23); D.ell(g, kx, ky, 0.19, 0.2);
        g.fillStyle = ink(hoof); D.poly(g, [[fx - 0.2, fy - 0.11], [fx + 0.26, fy - 0.11], [fx + 0.13, fy + 0.14], [fx - 0.13, fy + 0.14]]); };
      leg(0.05, 1.9, 0.12, 1.0, 0.35, 0.2, 0.6, far); leg(1.5, 2.0, 1.35, 1.1, 1.2, 0.24, 0.66, far);
      const body = () => { g.beginPath(); g.moveTo(-1.0, 3.25);
        g.bezierCurveTo(-0.55, 3.8, 0.1, 3.55, 0.55, 3.5); g.bezierCurveTo(1.0, 3.55, 1.35, 4.0, 1.95, 3.9);
        g.bezierCurveTo(2.75, 3.75, 2.9, 2.95, 2.8, 2.3); g.bezierCurveTo(2.72, 1.55, 2.3, 1.35, 1.8, 1.35);
        g.bezierCurveTo(1.0, 1.1, 0.2, 1.05, -0.45, 1.45); g.bezierCurveTo(-1.1, 1.75, -1.25, 2.6, -1.0, 3.25); g.closePath(); };
      g.fillStyle = ink(c); body(); g.fill(); g.save(); body(); g.clip();
      g.fillStyle = ink(d, 'print'); D.ell(g, 0.5, 1.2, 1.7, 0.6); D.ell(g, 2.85, 2.0, 0.45, 1.1);
      g.fillStyle = ink(lit, 'print'); D.ell(g, 1.75, 3.55, 0.8, 0.4, -0.1); D.ell(g, 0.1, 3.3, 0.7, 0.22, 0.12);
      g.strokeStyle = ink(line, 'print'); g.lineWidth = 0.07; g.lineCap = 'round';
      g.beginPath(); g.moveTo(1.0, 3.45); g.quadraticCurveTo(0.7, 2.5, 1.15, 1.45); g.stroke();   // haunch
      g.beginPath(); g.moveTo(1.95, 3.75); g.quadraticCurveTo(2.15, 2.8, 1.95, 1.9); g.stroke();   // the cleft of the rump
      g.restore();
      leg(-0.65, 1.95, -0.6, 1.05, -0.75, 0.14, 0.72, shade(c, -0.08)); leg(2.15, 1.95, 2.55, 1.15, 2.3, 0.14, 0.8, shade(c, -0.08));
      ink.part('tail', 2.1, 3.55, { deg: 8, hz: 0.6, kind: 'now' }, () => { g.fillStyle = ink(d); P2.fillLimb(g, 2.1, 3.6, 2.4, 2.8, 2.05, 1.5, 0.22, 0.11); g.fillStyle = ink(line); D.ell(g, 2.03, 1.35, 0.14, 0.32, 0.15); });
      // neck and head, turned to the viewer
      ink.part('head', -0.55, 2.95, { deg: 4, hz: 0.25, kind: 'now' }, () => {
        g.fillStyle = ink(d); P2.fillLimb(g, -0.3, 2.85, -0.9, 3.15, -1.55, 3.0, 1.3, 0.85);
        g.fillStyle = ink(c); g.beginPath(); g.moveTo(-2.2, 3.35); g.bezierCurveTo(-2.0, 3.7, -1.2, 3.7, -1.02, 3.35); g.bezierCurveTo(-1.0, 2.8, -1.3, 2.4, -1.34, 2.05);
        g.bezierCurveTo(-1.42, 1.7, -1.9, 1.7, -1.98, 2.05); g.bezierCurveTo(-2.0, 2.4, -2.25, 2.85, -2.2, 3.35); g.closePath(); g.fill();
        g.fillStyle = ink(d); D.poly(g, [[-2.1, 3.3], [-2.75, 3.22], [-2.68, 3.02], [-2.1, 3.02]]); D.poly(g, [[-1.1, 3.3], [-0.45, 3.22], [-0.52, 3.02], [-1.1, 3.02]]);
        g.fillStyle = ink(horn); for (const k of [-1, 1]) { const x = -1.62 + k * 0.34;
          P2.fillLimb(g, x, 3.48, x + k * 0.3, 3.72, x + k * 0.28, 4.22, 0.24, 0.08); }
        g.fillStyle = ink(mix(C.skin, c, 0.4)); D.ell(g, -1.66, 2.02, 0.29, 0.24);
        g.fillStyle = ink('#1e140e', 'print'); D.ell(g, -1.93, 2.95, 0.09, 0.075); D.ell(g, -1.33, 2.95, 0.09, 0.075); D.ell(g, -1.78, 2.0, 0.055, 0.05); D.ell(g, -1.54, 2.0, 0.055, 0.05);
      });
    }, { w: 7.2, h: 5.6, res: 60, layered: false, name: 'ox-turned', rock: { deg: 0.4, hz: 0.18 } });
  };
  const lyingHorse = () => dp((g, ink) => {
    const c = '#d8c9ae', d = shade(c, -0.18), mane = '#5e4a3c';
    g.fillStyle = ink(d); P2.fillLimb(g, 1.4, 0.7, 1.95, 0.55, 2.2, 0.18, 0.5, 0.34); P2.fillLimb(g, -0.9, 0.55, -1.5, 0.35, -1.9, 0.18, 0.42, 0.3);
    ink.part('tail', 1.9, 0.8, { deg: 8, hz: 0.6, kind: 'now', back: true }, () => { g.fillStyle = ink(mane); P2.fillLimb(g, 1.85, 0.82, 2.35, 0.5, 2.4, 0.2, 0.38, 0.2); });
    g.fillStyle = ink(c); D.ell(g, 0.25, 0.92, 1.68, 0.62); D.ell(g, 1.3, 0.78, 0.85, 0.55);
    g.fillStyle = ink(d); P2.fillLimb(g, -0.6, 0.75, -0.2, 0.4, 0.65, 0.3, 0.42, 0.32); P2.fillLimb(g, -1.2, 0.7, -1.65, 0.5, -1.35, 0.25, 0.36, 0.28);
    ink.part('head', -1.05, 1.0, { deg: 4, hz: 0.25, kind: 'now' }, () => {
      g.fillStyle = ink(c); P2.fillLimb(g, -1.0, 0.95, -1.45, 1.45, -1.72, 1.62, 0.68, 0.44); D.ell(g, -1.95, 1.66, 0.46, 0.28, 0.28);
      g.fillStyle = ink(C.cream); D.ell(g, -2.24, 1.56, 0.2, 0.16);
      g.fillStyle = ink(mane); P2.fillLimb(g, -0.95, 1.3, -1.3, 1.85, -1.62, 1.98, 0.24, 0.16);
      P2.fillLimb(g, -1.7, 1.85, -1.68, 2.05, -1.6, 2.16, 0.14, 0.08); P2.fillLimb(g, -1.88, 1.88, -1.88, 2.08, -1.82, 2.18, 0.14, 0.08);
      g.fillStyle = ink(C.ink, 'print'); D.ell(g, -2.02, 1.72, 0.05, 0.05);
    });
    g.fillStyle = ink(shade(C.straw, 0.1)); D.rect(g, -0.7, 0.55, 1.4, 0.7, 0.12);
    g.fillStyle = ink(shade(C.straw, -0.3), 'print'); D.rect(g, -0.7, 0.84, 1.4, 0.08);
  }, 6.0, 3.0, 'lying horse', { deg: 0.2, hz: 0.18 });

  const saddledPackHorse = ({ pack = true, flip = false } = {}) => dp((g, ink) => {
    if (flip) g.scale(-1, 1);
    const c = '#7e6a57', d = shade(c, -0.22), mane = shade(c, -0.45);
    g.fillStyle = ink(d); P2.fillLimb(g, -0.9, 2.0, -1.35, 1.1, -1.05, 0.18, 0.46, 0.22); P2.fillLimb(g, 0.95, 2.0, 1.5, 1.2, 1.45, 0.18, 0.4, 0.2);
    ink.part('tail', -1.4, 2.4, { deg: 11, hz: 0.7, kind: 'now', back: true }, () => { g.fillStyle = ink(mane); P2.fillLimb(g, -1.35, 2.4, -2.3, 2.1, -2.0, 0.75, 0.46, 0.14); });
    g.fillStyle = ink(c); D.ell(g, 0, 2.15, 1.55, 0.72); D.ell(g, -0.85, 2.25, 0.8, 0.72);
    P2.fillLimb(g, -1.1, 2.0, -1.0, 1.0, -1.5, 0.2, 0.54, 0.24); P2.fillLimb(g, 0.9, 2.0, 1.0, 1.1, 0.75, 0.18, 0.46, 0.22);
    ink.part('head', 1.15, 2.5, { deg: 4, hz: 0.18, kind: 'dip' }, () => {
    g.fillStyle = ink(c);
      P2.fillLimb(g, 0.95, 2.3, 1.45, 3.1, 1.8, 3.6, 0.96, 0.5);
      g.fillStyle = ink(mane); P2.fillLimb(g, 0.75, 2.75, 1.0, 3.45, 1.75, 3.95, 0.24, 0.3); P2.fillLimb(g, 1.75, 3.85, 1.73, 3.98, 1.77, 4.12, 0.2, 0.06); P2.fillLimb(g, 2.0, 3.85, 2.03, 3.98, 2.12, 4.08, 0.2, 0.06);
      g.fillStyle = ink(c); D.ell(g, 2.18, 3.42, 0.66, 0.32, -0.62); D.ell(g, 2.52, 3.12, 0.24, 0.2);
      g.fillStyle = ink(C.ink, 'print'); D.ell(g, 2.05, 3.62, 0.07, 0.07);
    });
    g.fillStyle = ink(BLUEGREY); D.poly(g, [[-0.95, 2.9], [0.55, 2.9], [0.68, 1.78], [-1.05, 1.78]]);
    if (pack) ink.part('load', 0, 3, { deg: 0 }, () => {
      g.fillStyle = ink(mix(C.blue, C.ink, 0.52)); D.ell(g, -0.15, 3.35, 1.55, 1.02);
      g.fillStyle = ink(mix(C.blue, C.ink, 0.42)); D.ell(g, -0.2, 3.55, 1.35, 0.55);
      g.fillStyle = ink(mix(C.straw, C.wood, 0.32), 'print'); D.ell(g, 0.45, 4.05, 0.85, 0.35, 0.1);
      g.strokeStyle = ink(shade(C.ink, 0.05), 'print'); g.lineWidth = 0.11; for (const x of [-1.1, -0.2, 0.7]) { g.beginPath(); g.moveTo(x, 2.7); g.lineTo(x - 0.1, 4.8); g.stroke(); }
    }); else {
      g.fillStyle = ink(shade(C.wood, -0.22)); D.poly(g, [[-0.8, 2.75], [0.5, 2.75], [0.62, 3.18], [0.25, 3.0], [-0.5, 3.0], [-0.95, 3.2]]);
    }
    g.fillStyle = ink(shade(C.straw, -0.1)); D.rect(g, -0.96, 1.82, 1.62, 0.13);
  }, 7.8, 6.8, 'saddled pack horse', { deg: 0.4, hz: 0.2 });

  // a man walking with a long stick: over the shoulder with a dark bag behind (bag), else held up as a driver's switch
  const stickManPiece = ({ bag = true, low = shade(C.wood, -0.28), flip = false } = {}) => dp((g, ink) => {
    if (flip) g.scale(-1, 1);
    const top = mix(C.cream, C.plaster, 0.5), limb = (c, ...a) => { g.fillStyle = ink(c); P2.fillLimb(g, ...a); };
    if (bag) {
      limb(shade(C.wood, -0.25), -1.55, 1.9, -0.55, 2.4, 0.55, 2.85, 0.11, 0.11);
      g.fillStyle = ink(shade(C.wood, -0.4)); D.ell(g, -0.88, 1.9, 0.3, 0.6, -0.22);
      g.strokeStyle = ink(C.ink, 'print'); g.lineWidth = 0.05; g.beginPath(); g.moveTo(-0.95, 2.35); g.lineTo(-0.8, 1.45); g.moveTo(-1.1, 2.1); g.lineTo(-0.98, 1.5); g.stroke();
    } else limb(shade(C.wood, -0.25), 0.55, 1.7, 0.1, 2.8, -0.55, 4.1, 0.1, 0.07);
    // bare legs mid-stride, black shoes
    limb(C.skin, -0.18, 1.35, -0.3, 0.75, -0.55, 0.2, 0.26, 0.18); limb(C.skin, 0.2, 1.35, 0.34, 0.8, 0.5, 0.22, 0.28, 0.2);
    g.fillStyle = ink(C.ink); D.ell(g, -0.48, 0.12, 0.26, 0.12, -0.2); D.ell(g, 0.66, 0.14, 0.27, 0.12);
    g.fillStyle = ink(low); D.poly(g, [[-0.46, 1.78], [0.4, 1.78], [0.62, 0.98], [0.06, 1.08], [-0.56, 0.9]]);
    g.fillStyle = ink(top); D.poly(g, [[-0.42, 1.7], [0.4, 1.7], [0.48, 2.3], [0.34, 2.75], [-0.22, 2.8], [-0.5, 2.4]]);
    limb(shade(top, -0.1), 0.05, 2.55, 0.42, 2.05, 0.74, 2.45, 0.36, 0.22);
    g.fillStyle = ink(C.skin); D.ell(g, 0.78, 2.5, 0.14, 0.13);
    ink.part('head', 0.12, 2.8, { deg: 4, hz: 0.25, kind: 'now' }, () => {
      g.fillStyle = ink(C.skin); D.ell(g, 0.16, 3.06, 0.29, 0.32);
      g.fillStyle = ink(C.ink); D.ell(g, 0.04, 3.27, 0.34, 0.2, 0.15); D.ell(g, -0.1, 3.08, 0.17, 0.25); limb(C.ink, 0.3, 3.3, 0.45, 3.36, 0.6, 3.5, 0.08, 0.05);
      g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.3, 3.08, 0.045, 0.045);
      if (bag) D.poly(g, [[0.18, 2.85], [0.4, 2.85], [0.28, 2.66]]); else D.rect(g, 0.2, 2.92, 0.24, 0.05);   // a porter's short beard, a driver's moustache
    });
  }, 4, 4.6, bag ? 'man with stick and bag' : 'donkey driver', { deg: 1.4, hz: 0.8 });

  const bucketManPiece = () => dp((g, ink) => {
    const top = mix(C.ochre, C.cream, 0.2);
    g.fillStyle = ink(C.skin); P2.fillLimb(g, -0.18, 1.25, -0.3, 0.65, -0.36, 0.24, 0.34, 0.24); P2.fillLimb(g, 0.25, 1.25, 0.34, 0.65, 0.4, 0.24, 0.34, 0.24);
    g.fillStyle = ink(C.ink); D.rect(g, -0.58, 0, 0.44, 0.2, 0.06); D.rect(g, 0.22, 0, 0.44, 0.2, 0.06);
    g.fillStyle = ink('#748289'); D.poly(g, [[-0.48, 1.55], [0.46, 1.55], [0.52, 0.95], [0.02, 0.95], [-0.5, 0.95]]);
    g.fillStyle = ink(top); D.poly(g, [[-0.56, 1.25], [0.54, 1.25], [0.5, 2.68], [-0.48, 2.7]]);
    g.fillStyle = ink(C.wood, 'print'); D.rect(g, -0.54, 1.65, 1.08, 0.16);
    g.fillStyle = ink(shade(top, -0.1)); P2.fillLimb(g, 0.46, 2.6, 0.82, 2.3, 0.9, 2.0, 0.4, 0.28);
    ink.part('head', 0.22, 2.7, { deg: 4, hz: 0.25, kind: 'now' }, () => {
      g.fillStyle = ink(C.skin); D.ell(g, 0.22, 2.98, 0.29, 0.33);
      g.fillStyle = ink(C.ink); D.ell(g, 0.2, 3.16, 0.31, 0.19);
      g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.36, 2.98, 0.04, 0.04); D.rect(g, 0.28, 2.82, 0.2, 0.05);
    });
    ink.part('load', -0.6, 2.4, { deg: 0 }, () => {
      // one stack of three wooden tubs on his back, rising over the head
      for (let i = 0; i < 3; i++) {
        const bx = -0.56 - i * 0.04, y0 = 2.35 + i * 0.84, w1 = 0.6, c = shade(C.wood, 0.02 + i * 0.07);
        g.fillStyle = ink(c); D.poly(g, [[bx - w1 * 0.9, y0], [bx + w1 * 0.9, y0], [bx + w1, y0 + 0.82], [bx - w1, y0 + 0.82]]);
        g.fillStyle = ink(shade(C.ink, 0.06), 'print'); D.rect(g, bx - w1, y0 + 0.16, w1 * 2, 0.1); D.rect(g, bx - w1, y0 + 0.62, w1 * 2, 0.1);
        g.fillStyle = ink(shade(C.straw, 0.2)); D.ell(g, bx, y0 + 0.84, w1 + 0.03, 0.12);
      }
    });
    // the wooden stand he carries: two legs, a top bar, a brace
    g.fillStyle = ink(shade(C.wood, -0.12)); P2.fillLimb(g, 1.15, 2.0, 1.05, 1.0, 0.96, 0.06, 0.14, 0.14); P2.fillLimb(g, 2.0, 1.9, 1.82, 1.0, 1.66, 0.06, 0.14, 0.14);
    P2.fillLimb(g, 0.85, 2.03, 1.55, 1.95, 2.25, 1.86, 0.18, 0.18);
    g.fillStyle = ink(C.skin); D.ell(g, 0.9, 2.0, 0.15, 0.15);
  }, 5.0, 5.8, 'bucket stack carrier', { deg: 1, hz: 0.45 });

  const riderWideHatPiece = () => dp((g, ink) => {
    const c = '#8a6c4c', d = shade(c, -0.2);
    g.fillStyle = ink(d); P2.fillLimb(g, -1.2, 1.8, -1.45, 0.9, -1.3, 0.2, 0.46, 0.22); P2.fillLimb(g, 1.0, 1.8, 1.35, 0.9, 1.5, 0.2, 0.42, 0.22);
    ink.part('tail', -1.6, 2.35, { deg: 11, hz: 0.7, kind: 'now', back: true }, () => { g.fillStyle = ink(shade(C.ink, 0.1)); P2.fillLimb(g, -1.55, 2.35, -2.05, 1.4, -1.95, 0.4, 0.45, 0.2); });
    g.fillStyle = ink(c); D.ell(g, 0, 2.05, 1.65, 0.78); D.ell(g, -1.0, 2.12, 0.85, 0.75);
    P2.fillLimb(g, -1.0, 1.9, -0.95, 1.0, -0.85, 0.2, 0.52, 0.24); P2.fillLimb(g, 1.2, 1.9, 1.55, 1.0, 1.75, 0.2, 0.46, 0.22);
    ink.part('head', 1.3, 2.3, { deg: 4, hz: 0.18, kind: 'dip' }, () => {
      g.fillStyle = ink(c); P2.fillLimb(g, 1.15, 2.2, 1.85, 2.65, 2.35, 2.5, 0.92, 0.55); D.ell(g, 2.58, 2.32, 0.55, 0.28, -0.4);
      g.fillStyle = ink(shade(C.ink, 0.12)); P2.fillLimb(g, 1.25, 2.75, 1.85, 3.0, 2.3, 2.78, 0.26, 0.16); D.poly(g, [[2.05, 2.85], [2.1, 3.2], [2.3, 2.85]]);
      g.fillStyle = ink(C.ink, 'print'); D.ell(g, 2.75, 2.25, 0.06, 0.05);
    });
    g.fillStyle = ink(C.blue); D.poly(g, [[-0.85, 2.75], [0.45, 2.75], [0.52, 2.35], [-0.9, 2.35]]); g.fillStyle = ink(C.cream); D.poly(g, [[-0.82, 2.55], [0.45, 2.55], [0.55, 4.1], [-0.45, 4.18]]);
    g.fillStyle = ink(shade(C.cream, -0.14)); P2.fillLimb(g, -0.25, 2.5, 0.45, 2.0, 0.55, 1.45, 0.44, 0.3); P2.fillLimb(g, 0.3, 3.95, 0.85, 3.5, 1.35, 3.2, 0.36, 0.26);
    ink.part('hat', 0.05, 4.0, { deg: 4, hz: 0.25, kind: 'now' }, () => {
      g.fillStyle = ink(C.skin); D.ell(g, 0.08, 4.2, 0.3, 0.32);
      g.fillStyle = ink(C.ink); D.poly(g, [[-1.4, 4.18], [1.46, 4.22], [0.4, 5.05], [-0.34, 5.08]]);
    });
  }, 7.4, 6.0, 'wide-hat rider', { deg: 0.5, hz: 0.25 });

  // thin plain poles with a small dark head; lean: the top sits this far right of the foot
  const spearPiece = (lean) => dp((g, ink) => {
    g.fillStyle = ink(C.wood); P2.fillLimb(g, -lean / 2, 0.05, 0, 3.2, lean / 2, 6.2, 0.11, 0.09);
    g.fillStyle = ink(shade(C.wood, -0.35)); D.poly(g, [[lean / 2 - 0.1, 6.05], [lean / 2 + 0.07, 6.65], [lean / 2 + 0.1, 6.1]]); D.ell(g, lean / 2, 6.0, 0.09, 0.14);
  }, 1.7, 7.0, `spear${lean}`);

  const furledPiece = () => dp((g, ink) => {   // the big closed umbrella, dark blue-grey, its pole on the ground
    const c = mix(C.ink, SLATE, 0.45);
    g.fillStyle = ink(C.wood); P2.fillLimb(g, 0, 0.05, 0, 1.8, 0, 3.4, 0.15, 0.14);
    g.fillStyle = ink(c); D.poly(g, [[-0.62, 2.95], [0.66, 2.95], [0.45, 4.6], [0.2, 6.55], [0, 6.75], [-0.2, 6.5], [-0.42, 4.7]]);
    g.fillStyle = ink(shade(c, 0.14)); D.poly(g, [[-0.5, 3.0], [-0.15, 2.95], [-0.02, 6.5], [-0.2, 6.3]]);
    g.fillStyle = ink(shade(c, -0.35), 'print'); for (const [a, b] of [[-0.3, -0.05], [0.12, 0.02], [0.45, 0.08]]) D.poly(g, [[a, 2.98], [a + 0.07, 2.98], [b + 0.04, 6.3], [b, 6.3]]);
  }, 1.7, 6.9, 'furled umbrella');

  const plainTablePiece = () => dp((g, ink) => {
    const c = mix(C.wood, C.ochre, 0.3);
    g.fillStyle = ink(c); D.poly(g, [[-1.0, 0], [-0.76, 0], [-0.76, 1.22], [0.76, 1.22], [0.76, 0], [1.0, 0], [1.0, 1.52], [-1.0, 1.52]]);
    g.fillStyle = ink(shade(c, -0.2), 'print'); D.rect(g, -0.76, 1.06, 1.52, 0.18);
    g.fillStyle = ink(shade(c, 0.14), 'print'); D.rect(g, -0.98, 1.36, 1.96, 0.16);
    g.fillStyle = ink(shade(C.ink, 0.2), 'print'); D.rect(g, -1.0, 1.26, 2.0, 0.05);
  }, 2.8, 2.1, 'plain table');

  const benchPiece = () => dp((g, ink) => {
    const c = mix(C.wood, C.ochre, 0.3);
    g.fillStyle = ink(c); D.poly(g, [[-0.75, 0], [-0.55, 0], [-0.55, 0.5], [0.55, 0.5], [0.55, 0], [0.75, 0], [0.75, 0.72], [-0.75, 0.72]]);
  }, 2.0, 1.0, 'bench');

  const bundlePiece = (tone = 0) => dp((g, ink) => {
    const c = mix(C.straw, C.cream, 0.3 + tone);
    g.fillStyle = ink(shade(C.wood, -0.1)); D.rect(g, -1.25, 0, 2.5, 0.38, 0.06);
    g.fillStyle = ink(c); D.ell(g, -0.45, 0.85, 0.95, 0.68); D.ell(g, 0.65, 0.95, 0.88, 0.78, -0.1); D.ell(g, -0.1, 1.45, 0.95, 0.62);
    g.strokeStyle = ink(shade(C.wood, -0.15), 'print'); g.lineWidth = 0.1; g.beginPath(); g.moveTo(-1.1, 0.6); g.quadraticCurveTo(-0.1, 1.5, 1.2, 0.7); g.stroke();
  }, 3.4, 2.5, 'covered packs');

  const cratePiece = () => dp((g, ink) => {
    g.fillStyle = ink(mix(C.straw, C.wood, 0.5)); D.rect(g, -0.68, 0, 1.36, 2.05, 0.04);
    g.fillStyle = ink(C.wood, 'print'); for (let x = -0.46; x <= 0.5; x += 0.24) D.rect(g, x, 0.12, 0.08, 1.8);
    D.rect(g, -0.68, 0.15, 1.36, 0.2); D.rect(g, -0.68, 1.7, 1.36, 0.2);
  }, 2.0, 2.5, 'basket crate');

  const dogPiece = () => dp((g, ink) => {
    g.fillStyle = ink('#6e5b49'); P2.fillLimb(g, -0.45, 0.55, -0.5, 0.2, -0.52, 0.06, 0.14, 0.1); P2.fillLimb(g, 0.38, 0.55, 0.42, 0.2, 0.45, 0.06, 0.14, 0.1);
    D.ell(g, 0, 0.58, 0.62, 0.3);
    ink.part('head', 0.44, 0.62, { deg: 6, hz: 0.3, kind: 'now' }, () => {
      g.fillStyle = ink('#6e5b49'); P2.fillLimb(g, 0.42, 0.6, 0.68, 0.85, 0.78, 0.95, 0.32, 0.24); D.ell(g, 0.86, 0.92, 0.2, 0.14);
      g.fillStyle = ink(C.ink); D.poly(g, [[0.65, 1.02], [0.62, 1.25], [0.8, 1.06]]);
    });
    ink.part('tail', -0.5, 0.68, { deg: 14, hz: 1.4, kind: 'now', back: true }, () => { g.fillStyle = ink('#6e5b49'); P2.fillLimb(g, -0.42, 0.66, -0.85, 0.95, -0.95, 1.05, 0.14, 0.08); });
  }, 2.6, 1.6, 'little dog', { deg: 0.6, hz: 0.3 });

  const roundTrayTablePiece = () => dp((g, ink) => {
    const c = mix(C.wood, C.ochre, 0.3);
    g.fillStyle = ink(c); D.poly(g, [[-1.55, 0], [-1.3, 0], [-1.3, 1.15], [1.3, 1.15], [1.3, 0], [1.55, 0], [1.55, 1.4], [-1.55, 1.4]]);
    g.fillStyle = ink(shade(c, -0.25), 'print'); D.rect(g, -1.3, 0.32, 2.6, 0.14);
    g.fillStyle = ink(shade(C.straw, -0.12)); D.ell(g, 0, 1.58, 1.15, 0.28);
    g.fillStyle = ink(C.cream, 'print'); for (const [x, y] of [[-0.55, 1.64], [-0.2, 1.7], [0.2, 1.7], [0.55, 1.62], [0, 1.56]]) D.ell(g, x, y, 0.18, 0.11);
    g.fillStyle = ink('#8fa693', 'print'); D.ell(g, -0.32, 1.6, 0.12, 0.09); D.ell(g, 0.32, 1.6, 0.12, 0.09);
  }, 4.0, 2.4, 'table with round tray');
  const trayPiece = () => dp((g, ink) => {
    g.fillStyle = ink(shade(C.straw, -0.2)); D.ell(g, 0, 0.42, 1.35, 0.4); D.ell(g, 0, 0.62, 1.42, 0.34);
    g.fillStyle = ink(mix(C.straw, C.cream, 0.35)); D.ell(g, 0, 0.68, 1.2, 0.24);
    g.fillStyle = ink(C.cream); for (const x of [-0.6, 0, 0.6]) D.ell(g, x, 0.78, 0.26, 0.18);
    g.fillStyle = ink('#8fa693'); D.ell(g, -0.3, 0.85, 0.2, 0.16); D.ell(g, 0.3, 0.85, 0.2, 0.16);
  }, 3.2, 1.3, 'round tray of goods');

  const kettlePiece = () => dp((g, ink) => {
    g.fillStyle = ink(C.wood, 'print'); D.rect(g, -0.04, 1.0, 0.08, 1.3);
    g.fillStyle = ink('#5d6266'); D.ell(g, 0, 0.6, 0.48, 0.52); D.rect(g, -0.22, 1.02, 0.44, 0.12);
    g.fillStyle = ink(C.wood, 'print'); D.rect(g, -0.3, 1.08, 0.6, 0.06);
  }, 1.4, 2.4, 'hanging kettle');

  // bare tree: knotted crooked trunk, thin forking limbs, clusters of fine twigs; alpha-cut card (as village.js bareCard)
  // trunk [[X,Y,halfWidth]], limbs [[[X,Y],...]] in painted px; the card stands at the trunk's foot
  const bareTree = (trunk, limbs, seed, forks = []) => {
    const [fx, fy] = trunk[0], r = P2.rng(seed), at = ([X, Y]) => [X - fx, fy - Y];
    const all = [...trunk, ...limbs.flat()].map(at), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const box = [Math.min(...xs) - 40, Math.max(...xs) + 40, -6, Math.max(...ys) + 40], k = Math.min(2.4, 1200 / Math.max(box[1] - box[0], box[3]));
    const cv = document.createElement('canvas'); cv.width = Math.ceil((box[1] - box[0]) * k); cv.height = Math.ceil((box[3] - box[2]) * k);
    const g = cv.getContext('2d'); g.setTransform(k, 0, 0, -k, -box[0] * k, box[3] * k); g.lineCap = 'round'; g.lineJoin = 'round';
    const BARK = '#6e5941', DARK = '#33261a', PALE = '#a58e6c';
    const line = (pts, w0, w1, col) => { g.strokeStyle = col; for (let i = 1; i < pts.length; i++) { g.lineWidth = w0 + (w1 - w0) * (i - 0.5) / (pts.length - 1); g.beginPath(); g.moveTo(...pts[i - 1]); g.lineTo(...pts[i]); g.stroke(); } };
    const crook = (pts, amp) => { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i]; for (let j = 1; j <= 4; j++) { const t = j / 4, q = j < 4 ? (r() - 0.5) * amp : 0; out.push([a + (c - a) * t + q, b + (d - b) * t + q * 0.6]); } } return out; };
    const blob = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, f = 0.7 + r() * 0.55; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * f, y + Math.sin(a) * ry * f); } g.fill(); };
    const twig = (x, y, a, len, w, d) => {
      const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
      line(crook([[x, y], [x1, y1]], len * 0.35), w, w * 0.75, DARK);
      if (d <= 0) return;
      for (const s of [-1, 1]) twig(x1, y1, a + s * (0.5 + r() * 0.45) + (1.57 - a) * 0.12, len * (0.6 + r() * 0.3), Math.max(0.9, w * 0.65), d - 1);
    };
    for (const lim of limbs) {
      const p = crook(lim.map(at), 9);
      line(p, 7.5, 2, DARK); line(p, 3.8, 0.8, BARK);
      for (let i = 3; i < p.length; i++) { const [x, y] = p[i], [u, v] = p[i - 2], a = Math.atan2(y - v, x - u); twig(x, y, a + (i % 4 < 2 ? 1 : -1) * (0.75 + r() * 0.5), 10 + r() * 12, 2, 2); }
      const [x, y] = p[p.length - 1], [u, v] = p[p.length - 3], a = Math.atan2(y - v, x - u);
      for (const s of [-0.7, 0, 0.7]) twig(x, y, a + s + (r() - 0.5) * 0.3, 11 + r() * 10, 1.9, 2);
    }
    // trunk and its forks: one crooked outline each, furrows along the bark, a few knot holes, roots at the foot
    const stems = [trunk, ...forks].map((st) => { const q = st.map((v) => [...at(v), v[2]]), out = [q[0]];
      for (let i = 1; i < q.length; i++) for (let j = 1; j <= 3; j++) { const f = j / 3, A = q[i - 1], B = q[i], wob = j < 3 ? (r() - 0.5) * A[2] * 0.45 : 0; out.push([A[0] + (B[0] - A[0]) * f + wob, A[1] + (B[1] - A[1]) * f, (A[2] + (B[2] - A[2]) * f) * (0.82 + r() * 0.36)]); }
      return out; });
    for (const [col, grow] of [[DARK, 3.5], [BARK, 0]]) for (const t of stems) {
      g.fillStyle = col; g.beginPath(); for (const [x, y, w] of t) g.lineTo(x - w - grow, y); for (let i = t.length - 1; i >= 0; i--) g.lineTo(t[i][0] + t[i][2] + grow, t[i][1]); g.closePath(); g.fill();
    }
    for (const t of stems) {
      for (const [f, col, lw] of [[-0.5, DARK, 3.2], [0.05, PALE, 2.6], [0.45, DARK, 2.2]]) for (let i = 1; i < t.length; i++) if (r() < 0.8) line(crook([[t[i - 1][0] + f * t[i - 1][2], t[i - 1][1]], [t[i][0] + f * t[i][2], t[i][1]]], 7), lw, lw * 0.6, col);
      for (let i = 2; i < t.length; i += 4) { const [x, y, w] = t[i]; blob(x + (r() - 0.5) * w, y, w * 0.3, w * 0.42, DARK); }
    }
    const root = stems[0][0]; for (const s of [-1, 1, 0.4]) line([[root[0] + s * 4, 26], [root[0] + s * (26 + r() * 16), 2]], root[2] * 0.7, 4, BARK);
    const u = 1 / 38, card = imageCard(cv, { height: (box[3] - box[2]) * u, paper: H.paper, thickness: 0.05, back: 'mirror', edgeColor: '#5a4a38', alphaTest: 0.3, contact: 0.08, tooth: 0.4, maxPx: 1600 });
    card.position.set((box[0] + box[1]) / 2 * u, box[2] * u, 0);
    const node = G(), pv = G(); node.add(pv); pv.add(card);
    node.userData.follow = (p) => { const q = ss(0.05, 0.88, p); pv.position.y = 0.03 * (1 - q) + 0.01 * q; pv.rotation.x = -Math.PI / 2 * (1 - q); };
    node.userData.follow(1);
    const [x, z] = full(fx, fy); K.claim(x, z);
    return H.popup(null, null, { node, x, z, yaw: -TURN, height: box[3] * u, self: true, level: true, sway: 0.18 });
  };

  // ---- 1. Tiled hall corner top left (X 8550-8850 Y 0-200) ------------------------------------------------------------
  const hallSpec = ROOFS.hallTop;
  const hall = hipHouse(hallSpec, { c: BROWN, backWall: false, nPosts: 4, wallH: hallSpec.yE - 0.15, height: 7, claim: false });
  hall.wallSeg(hall.g, [hallSpec.FL[0], hallSpec.FL[2]], [hallSpec.FR[0], hallSpec.FR[2]], hallSpec.yE - 0.2, latticeWall(false), [0, 0.5]);
  claimSpec(hallSpec, 0.5);
  placeStamp('yardbasket', () => bundlePiece(0.1), 0, 0.8, 0.62, 8795, 198, { yaw: 0.1 });
  yield;

  // ---- 2. Reed-topped fence wall (left & right of gate house) ----------------------------------------------------------
  const paleWall = (P) => { const b = P.box, c = mix(C.plaster, C.straw, 0.14); P.gradient(shade(c, 0.05), shade(c, -0.07), 0.5); P.felt(0.3);
    P.layer(rectAt(0, 0, b.w, 0.42), mix(C.wood, C.straw, 0.55)); P.layer(rectAt(0, b.y1 - 0.2, b.w, 0.2), shade(C.wood, 0.12));
    P.draw((k) => { k.strokeStyle = rgba(C.wood, 0.3); k.lineWidth = 0.05; for (let x = b.x0 + 0.9; x < b.x1; x += 1.9) { k.beginPath(); k.moveTo(x, 0.45); k.lineTo(x + 0.12, b.y1 - 0.25); k.stroke(); } }); };
  const reeds = (P) => { const b = P.box; P.fill(mix(C.straw, C.wood, 0.5)); P.felt(0.5); P.draw((k) => { k.lineWidth = 0.045; for (let x = b.x0; x < b.x1; x += 0.11) { k.strokeStyle = P.r() < 0.5 ? rgba(shade(C.wood, -0.3), 0.8) : rgba(shade(C.straw, 0.2), 0.8); k.beginPath(); k.moveTo(x, b.y0); k.lineTo(x + (P.r() - 0.5) * 0.3, b.y1); k.stroke(); } }); P.layer(rectAt(0, 0.12, b.w, 0.1), C.wood); };
  const fenceWall = (A, B, hWall) => {
    const [ax, az] = full(...A), [bx, bz] = full(...B), x = (ax + bx) / 2, z = (az + bz) / 2, L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
    const S = makeStruct(x, z, 6, { yaw });
    S.wallL(S.g, 0, 0, 0, 0, L, hWall, paleWall, [0, 0.55]);
    const saw = [[L / 2, 0]], n = Math.round(L / 0.16), r = P2.rng(Math.round(A[0]));
    saw.unshift([-L / 2, 0]);
    for (let i = n; i >= 0; i--) { const u = -L / 2 + L * i / n; saw.push([u + 0.06, 0.55 + 0.65 * r()], [u - 0.05, 0.3]); }
    S.panel(S.g, saw, { paint: reeds, x: 0, z: 0.04, yBase: hWall - 0.12, h: 1.2, range: [0.2, 0.8] });
    for (let u = -L / 2 + 0.6, i = 0; u < L / 2 - 0.3; u += 1.55, i++) { const lean = (i % 3 - 1) * 0.35, top = hWall + 0.5 + (i % 2) * 0.5;
      S.panel(S.g, [[-0.07, 0], [0.07, 0], [lean + 0.05, top], [lean - 0.05, top]], { paint: woodPost(), x: u, z: 0.3, h: top, range: [0.25, 0.85], folds: [] }); }
    K.claimArea(x, z, Math.abs(Math.cos(yaw)) * L + 1, Math.abs(Math.sin(yaw)) * L + 2);
    return S.finish();
  };
  fenceWall([8555, 454], [8688, 450], 4.35);
  fenceWall([8898, 448], [9072, 442], 4.3);
  yield;

  // ---- 3. Gate house (tiled hip roof, posts, open doorway, one open studded red-brown door) ---------------------------
  const gateSpec = ROOFS.gate;
  const gate = hipHouse(gateSpec, { c: WARM, backWall: false, sideWalls: true, nPosts: 4, wallH: gateSpec.yE - 0.12, height: 6 });
  {
    const { FL, FR, yE } = gateSpec, S = gate, fx0 = FL[0], fz0 = FL[2], dx = FR[0] - FL[0], dz = FR[2] - FL[2];
    const atT = (t) => [fx0 + dx * t, fz0 + dz * t], ryF = Math.atan2(-dz, dx), doorH = yE - 0.85;
    S.wallSeg(S.g, atT(0.02), atT(0.17), yE - 0.15, latticeWall(false), [0, 0.5]);
    S.wallSeg(S.g, atT(0.76), atT(0.99), yE - 0.15, plasterWall(), [0, 0.5]);
    S.wallSeg(S.g, atT(0.15), atT(0.78), 0.42, woodPost(), [0.1, 0.6], { yBase: yE - 0.58 });
    const wDoor = Math.hypot(dx, dz) * 0.42;
    const doorPts = [[0, 0], [wDoor, 0], [wDoor, doorH], [0, doorH]];
    S.panel(S.g, doorPts, { paint: (P) => {
      P.fill(mix(C.red, C.wood, 0.7)); P.felt(0.45);
      P.layer(rectAt(wDoor / 2, 0.1, wDoor - 0.18, doorH * 0.58), mix(C.red, C.wood, 0.62), { depth: 0.5 });
      // the notice pasted askew on the leaf: tiny columns of strokes
      P.layer([[0.3, doorH * 0.6], [wDoor - 0.45, doorH * 0.68], [wDoor - 0.22, doorH * 0.96], [0.45, doorH * 0.9]], C.cream, { depth: 0.5 });
      P.draw((k) => { k.fillStyle = C.ink; for (let r = 0; r < 4; r++) for (let c2 = 0; c2 < 4; c2++) { k.beginPath(); k.arc(wDoor * (0.2 + c2 * 0.2), doorH * (0.17 + r * 0.12), 0.06, 0, 6.3); k.fill(); } for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if ((i * 5 + j * 3) % 7) k.fillRect(0.52 + i * 0.23, doorH * (0.695 + j * 0.042) + i * 0.02, 0.07, 0.065); });
    }, x: atT(0.17)[0], z: atT(0.17)[1], ry: ryF - 1.05, h: doorH, range: [0.12, 0.72] });
  }
  yield;

  // yard extras: pale lying horse, furled standard, spears, covered packs
  placeStamp('lyinghorse', lyingHorse, 0.1, 1.0, 1.0, 8892, 156, { yaw: 0.04 });
  K.claim(...full(8908, 188));
  placeStamp('furledstd', furledPiece, 0, 0, 1, 8892, 508, { yaw: 0 });   // pole planted beside the dozing man
  // six painted, four leaning on the wall behind the resting men and two by the tree; [head X, head Y, lean]
  for (const [X, Y, lean] of [[8487, 312, 0.7], [8537, 314, 0.7], [8603, 312, 0.45], [8630, 326, 0.45], [8937, 318, 0.1], [9044, 352, 0.1]]) placeStamp(`spear${lean}`, () => spearPiece(lean), lean / 2, 6.6, 0.64, X, Y, { yaw: 0 });
  placeStamp('gatebox', () => dp((g, ink) => { g.fillStyle = ink(mix(C.tile, C.wood, 0.45)); D.rect(g, -0.45, 0, 0.9, 1.0, 0.05); g.fillStyle = ink(mix(C.tile, C.cream, 0.3)); D.rect(g, -0.45, 0.78, 0.9, 0.22); }, 1.0, 1.1, 'gate box'), 0, 0, 1, 9026, 500, { yaw: -0.1 });
  // the dark cloth bundle on its box, between the umbrella pole and the trunk
  placeStamp('clothbox', () => dp((c, ink) => {
    c.fillStyle = ink(mix(C.wood, C.straw, 0.25)); D.rect(c, -0.8, 0, 1.6, 0.85);
    c.fillStyle = ink(shade(C.wood, -0.3), 'print'); D.rect(c, -0.8, 0.62, 1.6, 0.1);
    c.fillStyle = ink(mix(C.wood, C.tile, 0.45)); D.ell(c, -0.05, 1.22, 0.9, 0.45); D.ell(c, 0.25, 1.62, 0.28, 0.22);
    c.strokeStyle = shade(C.wood, -0.45); c.lineWidth = 0.08; c.beginPath(); c.moveTo(-0.7, 1.1); c.quadraticCurveTo(0, 1.55, 0.25, 1.6); c.moveTo(0.25, 1.6); c.quadraticCurveTo(0.35, 1.2, 0.6, 0.98); c.stroke();
  }, 2.2, 2.0, 'clothbox'), 0, 0, 1, 8920, 500, { yaw: -0.05 });
  yield;

  // the men resting at the open gate: on boxes and a bench, dozing on the ground, one crouched behind the tree
  const SKIN = mix(C.cream, C.ochre, 0.3);
  const headAt = (g, ink, x, y, tilt, cap = false) => { g.save(); g.translate(x, y); g.rotate(tilt);
    g.fillStyle = ink(SKIN); D.ell(g, 0, 0, 0.34, 0.36);
    g.fillStyle = ink(shade(C.ink, 0.04)); D.ell(g, -0.04, 0.2, 0.36, 0.22); if (cap) D.rect(g, -0.3, 0.18, 0.52, 0.3, 0.1); else D.ell(g, -0.06, 0.46, 0.13, 0.13);
    g.strokeStyle = ink(C.ink, 'print'); g.lineWidth = 0.05; g.beginPath(); for (const u of [0, 0.19]) { g.moveTo(u - 0.04, -0.03); g.lineTo(u + 0.08, -0.05); } g.moveTo(0.04, -0.2); g.lineTo(0.15, -0.2); g.stroke(); g.restore(); };
  const fold = (g, ink, c, pts) => { g.strokeStyle = ink(shade(c, -0.4), 'print'); g.lineWidth = 0.05; g.beginPath(); pts.forEach(([x, y], i) => i % 2 ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  const box = (g, ink, x, y, w, h) => { const c = mix(C.tile, C.wood, 0.45); g.fillStyle = ink(c); D.rect(g, x - w / 2, y, w, h, 0.05); g.fillStyle = ink(shade(c, 0.18)); D.rect(g, x - w / 2, y + h - 0.2, w, 0.2); };
  const guardPiece = (pose, top, low, flip) => dp((g, ink) => {
    if (flip) g.scale(-1, 1);
    const d = shade(top, -0.16), shoe = shade(C.ink, 0.12);
    const limb = (c, ...a) => { g.fillStyle = ink(c); P2.fillLimb(g, ...a); };
    const blob = (c, x, y, rx, ry, a = 0) => { g.fillStyle = ink(c); D.ell(g, x, y, rx, ry, a); };
    const turns = (x, y, tilt, cap, more) => ink.part('head', x, y - 0.3, { deg: 5, hz: 0.25, kind: 'now' }, () => { headAt(g, ink, x, y, tilt, cap); more?.(); });
    const lip = (x, y) => () => { g.fillStyle = ink(shade(C.ink, 0.1), 'print'); D.rect(g, x - 0.04, y - 0.16, 0.26, 0.06); };   // a moustache, so the waiting men differ
    if (pose === 'slump') {   // on the ground, knees up, head fallen forward on them
      blob(low, -0.35, 0.35, 0.6, 0.35); limb(low, -0.3, 0.4, 0.45, 1.3, 0.75, 0.2, 0.55, 0.36); blob(shoe, 0.95, 0.14, 0.3, 0.14);
      limb(top, -0.5, 0.45, -0.45, 1.45, 0.1, 1.7, 0.95, 0.7); blob(top, -0.3, 1.25, 0.62, 0.68);
      headAt(g, ink, 0.45, 1.75, -0.55);
      limb(d, -0.15, 1.45, 0.2, 0.95, 0.85, 1.3, 0.42, 0.3); blob(SKIN, 0.9, 1.34, 0.14, 0.14);
      fold(g, ink, top, [[-0.75, 0.9], [-0.35, 0.55], [-0.55, 1.45], [-0.1, 1.3]]);
    } else if (pose === 'boxsit') {   // facing us on a low box, knees apart, hands together between them
      for (const k of [-1, 1]) { limb(low, k * 0.3, 1.0, k * 1.0, 1.05, k * 0.85, 0.15, 0.46, 0.26); blob(shoe, k * 0.9, 0.12, 0.26, 0.12); }
      box(g, ink, 0, 0, 1.7, 0.8);
      limb(top, 0, 0.95, 0, 1.5, 0, 2.05, 1.2, 0.95); turns(0, 2.6, -0.1, false, lip(0, 2.6));
      for (const k of [-1, 1]) limb(d, k * 0.5, 2.0, k * 0.85, 1.35, k * 0.08, 1.15, 0.4, 0.26);
      blob(SKIN, 0, 1.12, 0.2, 0.17); fold(g, ink, top, [[-0.3, 1.9], [0, 1.6], [0.3, 1.9], [0, 1.6]]);
    } else if (pose === 'bench') {   // sitting along a long bench, one leg hanging
      box(g, ink, 0.1, 0.45, 2.1, 0.55); for (const x of [-0.8, 1.0]) { g.fillStyle = ink(shade(C.wood, -0.2)); D.rect(g, x, 0, 0.16, 0.5); }
      limb(low, -0.7, 1.15, -0.1, 1.2, 0.1, 0.2, 0.42, 0.24); blob(shoe, 0.18, 0.14, 0.24, 0.13);
      limb(top, -0.75, 1.05, -0.8, 1.6, -0.75, 2.1, 0.9, 0.7); turns(-0.75, 2.6, -0.15, true);
      limb(d, -0.65, 1.9, -0.3, 1.3, 0.15, 1.35, 0.36, 0.24); blob(SKIN, 0.2, 1.35, 0.13, 0.12);
    } else if (pose === 'knee') {   // bearded, on a box, one knee drawn up and held in both hands
      box(g, ink, 0.55, 0, 1.3, 0.95);
      limb(shade(low, -0.15), 0.3, 1.1, -0.35, 1.05, -0.5, 0.12, 0.42, 0.24); blob(shoe, -0.6, 0.11, 0.26, 0.12);
      limb(top, 0.5, 1.05, 0.55, 1.7, 0.3, 2.45, 1.15, 0.85);
      limb(low, 0.3, 1.1, -0.45, 2.1, -0.85, 1.0, 0.5, 0.32); limb(SKIN, -0.85, 1.0, -0.95, 0.7, -1.1, 0.35, 0.24, 0.2); blob(shoe, -1.2, 0.3, 0.3, 0.13, 0.25);
      turns(0.2, 2.95, 0.15, true, () => { g.fillStyle = ink(shade(C.ink, 0.1)); D.poly(g, [[-0.05, 2.75], [0.3, 2.72], [0.08, 2.3]]); });
      limb(d, 0.55, 2.25, 0.35, 1.45, -0.6, 1.7, 0.42, 0.28); blob(SKIN, -0.68, 1.72, 0.16, 0.14);
      fold(g, ink, top, [[0.2, 2.2], [0.75, 1.45], [0.5, 2.4], [0.9, 1.9]]);
    } else if (pose === 'doze') {   // on the ground, bare knees drawn up to one side, head sunk out of sight
      limb(SKIN, 0.2, 0.55, -0.5, 1.15, -0.95, 0.15, 0.36, 0.2); limb(shade(SKIN, -0.12), 0.3, 0.35, -0.25, 0.75, -0.55, 0.12, 0.34, 0.2); blob(shoe, -1.1, 0.11, 0.28, 0.11); blob(shoe, -0.65, 0.08, 0.24, 0.09);
      blob(low, 0.25, 0.45, 0.6, 0.4); blob(top, 0.7, 0.95, 0.72, 0.85, 0.3);
      blob(shade(C.ink, 0.08), 0.45, 1.7, 0.62, 0.36, -0.2); blob(shade(C.ink, 0.22), 0.4, 1.82, 0.4, 0.18, -0.2);
      limb(d, 0.8, 1.35, 0.55, 0.65, -0.1, 0.85, 0.42, 0.28);
      fold(g, ink, top, [[0.45, 1.3], [0.9, 0.55], [0.95, 1.4], [1.2, 0.8]]);
    } else if (pose === 'recline') {   // propped against the willow root, one knee up, feet to the right
      limb(low, -0.4, 0.45, 0.5, 0.35, 1.6, 0.18, 0.55, 0.26); blob(shoe, 1.82, 0.16, 0.3, 0.13);
      limb(low, -0.4, 0.55, 0.15, 1.6, 0.45, 0.5, 0.48, 0.26);
      limb(top, -0.3, 0.5, -0.9, 0.7, -1.45, 0.95, 0.8, 0.75); turns(-1.7, 1.45, 0.45, true, lip(-1.7, 1.45));
      limb(d, -1.35, 1.05, -0.8, 0.45, -0.2, 0.85, 0.36, 0.24); blob(SKIN, -0.15, 0.88, 0.13, 0.12);
      fold(g, ink, top, [[-1.2, 0.9], [-0.7, 0.7], [-0.9, 1.05], [-0.4, 0.85]]);
    } else {   // a small figure crouched behind the tree
      blob(low, 0, 0.35, 0.45, 0.32); blob(top, 0.05, 0.8, 0.48, 0.55, -0.3); turns(-0.2, 1.3, 0.45, true); limb(d, 0.05, 1.0, -0.35, 0.55, -0.55, 0.65, 0.3, 0.2); blob(shoe, -0.25, 0.1, 0.3, 0.1);
    }
  }, 4.8, 3.8, `guard-${pose}-${top}-${flip ? 1 : 0}`, { deg: 0.5, hz: 0.18 });
  const GREY = mix(C.wood, '#8a8378', 0.6), DARK = mix(C.ink, C.tile, 0.45);
  for (const [i, [X, Y, pose, top, low, flip, sc]] of [
    [8565, 524, 'recline', GREY, C.cream, false, 0.95], [8570, 478, 'slump', C.blue, C.cream, false, 0.95], [8655, 522, 'boxsit', C.cream, C.ochre, false, 1.0], [8710, 500, 'bench', DARK, C.cream, false, 0.95],
    [8840, 530, 'knee', DARK, GREY, false, 1.0], [8875, 550, 'doze', GREY, C.tile, false, 1.0], [8998, 512, 'peek', mix(C.wood, C.ochre, 0.3), C.tile, false, 1.0]].entries()) {
    placeStamp(`guard${i}`, () => guardPiece(pose, top, low, flip), 0, 0.7, sc, X, Y - 22, { yaw: (i % 3 - 1) * 0.08 });
    K.claim(...full(X, Y));
    if (i % 2) yield;
  }
  yield;

  // ---- 4. Irregular ditch printed flat, the low timber wall over it with a dark mossy hump at its left end -----------
  {
    const [bx, bz] = full(8870, 625);
    const D0 = makeStruct(bx, bz, 1, { yaw: 0 }), rel = ([X, Y]) => { const q = full(X, Y); return [q[0] - bx, -(q[1] - bz)]; };
    const water = card([[8772, 622], [8880, 626], [8998, 618], [8998, 632], [8930, 642], [8860, 650], [8810, 661], [8756, 660], [8772, 648]].map(rel), (P) => {
      P.fill(mix('#8b9086', C.ochre, 0.18)); P.felt(0.6);
      P.draw((k) => { k.strokeStyle = rgba(C.ink, 0.25); k.lineWidth = 0.05; for (const q of [[8800, 645], [8850, 638], [8910, 632], [8825, 653]]) { const [x, y] = rel(q); k.beginPath(); k.moveTo(x - 0.4, y); k.quadraticCurveTo(x, y + 0.14, x + 0.4, y); k.stroke(); } });
    }, D0.pr, { back: 'mirror', folds: [], contact: null });
    water.rotation.x = -Math.PI / 2; const wg = G(); wg.add(water); D0.g.add(wg); D0.tick((p) => { wg.position.y = 0.045 * ss(0, 0.5, p); });
    D0.finish();
    const S = makeStruct(bx, bz, 2, { yaw: yawOf([8790, 618], [8940, 608]) });
    const at = (X, Y) => [(X - 8870) / 33, (625 - Y) / 33];
    // planks on four posts, running right from the hump; the hump a low mound of earth and brushwood, soft at both ends
    const PLANK = mix(C.wood, '#837762', 0.45);
    const planks = [[8815, 625], [8815, 592], [8985, 592], [8985, 625]].map(([X, Y]) => at(X, Y));
    S.panel(S.g, planks, { x: 0, z: 0, h: 1.2, range: [0, 0.6], paint: (P) => {
      P.fill(PLANK); P.felt(0.5);
      P.draw((k) => { k.strokeStyle = shade(C.wood, -0.45); k.lineWidth = 0.06; for (const Y of [600, 608, 617]) { k.beginPath(); k.moveTo(...at(8815, Y)); k.lineTo(...at(8985, Y)); k.stroke(); } });
    } });
    for (const X of [8822, 8875, 8928, 8980]) S.panel(S.g, [[X - 4, 627], [X - 4, 583], [X + 4, 583], [X + 4, 627]].map(([x, y]) => at(x, y)), { x: 0, z: 0.08, h: 1.4, range: [0.1, 0.65], paint: (P) => { P.fill(shade(PLANK, -0.22)); P.felt(0.4); } });
    const hump = [[8748, 626], [8756, 612], [8768, 604], [8772, 592], [8786, 588], [8794, 578], [8808, 580], [8818, 572], [8832, 577], [8846, 575], [8856, 585], [8872, 588], [8884, 598], [8862, 600], [8838, 606], [8826, 626]].map(([X, Y]) => at(X, Y));
    S.panel(S.g, hump, { x: 0, z: 0.16, h: 1.6, range: [0.1, 0.7], paint: (P) => {
      P.fill('#7b7a62'); P.felt(0.8);
      P.draw((k) => { for (let i = 0; i < 170; i++) { const X = 8756 + ((i * 0.618) % 1) * 112, Y = 582 + ((i * 0.381) % 1) * 42, [x, y] = at(X, Y); k.strokeStyle = ['#4a4c38', shade(C.wood, -0.35), '#98957a'][i % 3]; k.lineWidth = 0.06; k.beginPath(); k.moveTo(x - 0.12, y - 0.08); k.lineTo(x + 0.14 * Math.cos(i), y + 0.14); k.stroke(); } });
    } });
    S.finish();
    K.claimArea(bx, bz, 6.5, 3.2);
  }
  yield;

  // ---- 5. Striped banner on a pole (LIFE: banner) ---------------------------------------------------------------------
  {
    const [bx, bz] = full(8897, 882), S = makeStruct(bx, bz, 7, { yaw: 0 });
    const poleH = 5.95, clothW = 2.35, clothH = 4.55;
    const polePts = [[-0.12, 0], [0.12, 0], [0.12, poleH - 0.45], [0.56, poleH - 0.4], [0.56, poleH - 0.24], [0.12, poleH - 0.22], [0.12, poleH], [-0.12, poleH], [-0.12, poleH - 0.22], [-1.0, poleH - 0.18], [-1.06, poleH - 0.42], [-0.12, poleH - 0.44]];
    S.panel(S.g, polePts, { paint: woodPost(), x: 0, z: 0, h: poleH, range: [0, 0.65] });
    const clothPaint = (P) => {
      P.fill(mix('#c9b48a', C.straw, 0.45)); P.felt(0.5);
      for (const [x, w, col] of [[0.24, 0.3, '#6f5f48'], [0.78, 0.22, '#8d7750'], [1.24, 0.32, '#6f5f48'], [1.84, 0.22, '#8d7750']]) P.layer(rectAt(x, 0.08, w, clothH - 0.18), col, { depth: 0.4 });
      P.layer(rectAt(clothW / 2 + 0.08, 0.04, clothW, 0.18), '#6f5f48', { depth: 0.5 });
    };
    S.panel(S.g, rectAt(clothW / 2 + 0.08, 0, clothW, clothH), { paint: clothPaint, x: 0, z: 0.05, yBase: 0.45, h: clothH, range: [0.1, 0.75], folds: [], life: { amp: 0.15, freq: 0.85, phase: 0 }, lifeAxis: 'rotation.y' });
    S.finish();
    K.claim(bx, bz);
  }
  yield;

  // ---- 6. Fortune teller's thatched stall + 3 signs + desk -------------------------------------------------------------
  const tellerSpec = ROOFS.teller;
  const teller = hipHouse(tellerSpec, { roofPaint: matHatch, c: C.straw, fringe: 0.14, gablePaint: plasterWall(mix(C.straw, C.cream, 0.4)), nPosts: 1, wallH: tellerSpec.yE - 0.12, backPaint: matAwning, height: 6 });
  {
    const S = teller, ox = S.x, oz = S.z;
    // painted left to right: 決疑, 看命, 神課
    [['決', '疑'], ['看', '命'], ['神', '課']].forEach((t, i) => {
      const [Xs, Ys] = [[9148, 553], [9205, 551], [9244, 553]][i], wS = 0.82, hS = 1.3, yTopH = tellerSpec.yE - 0.12, W = wp(Xs, Ys, yTopH - hS / 2);
      S.panel(S.g, rectAt(0, 0, wS, hS), { paint: (P) => { P.fill(C.cream); P.felt(0.35); P.layer(rectAt(0, 0.05, wS - 0.08, hS - 0.1), mix(C.plaster, C.cream, 0.6), { depth: 0.3 }); P.draw((k) => { word(k, 0, hS * 0.71, t[0], 0.68); word(k, 0, hS * 0.29, t[1], 0.68); }); }, x: W[0] - ox, yBase: yTopH - hS, z: W[2] - oz, ry: 0, h: hS, range: [0.3, 0.86], life: { amp: 0.05, freq: 1.1, phase: i * 1.4 }, lifeAxis: 'rotation.x', zOff: 0.1 + i * 0.01, folds: [] });
    });
  }
  // desk on ground so tabletop lands on painted desk Y ~590
  {
    const [dx, dz] = footUnder(9192, 596, 1.5), dS = makeStruct(dx, dz, 2, { yaw: 0 });
    dS.panel(dS.g, rectAt(0, 0, 4.2, 1.52), { paint: (P) => {
      P.fill(C.wood); P.felt(0.5); P.layer(rectAt(0, 0.32, 3.6, 1.0), shade(C.wood, -0.25)); P.layer(rectAt(0, 1.32, 4.25, 0.22), mix(C.wood, C.ochre, 0.4));
      P.layer(rectAt(-0.6, 1.5, 1.2, 0.2), C.cream); P.layer(rectAt(0.65, 1.48, 0.8, 0.26), C.cream); P.layer((g) => { for (let i = 0; i < 5; i++) D.ell(g, -1.5 + i * 0.7, 1.6, 0.16, 0.11); }, C.blue);
    }, x: 0, z: 0, h: 1.52, range: [0, 0.8] });
    dS.finish();
  }
  K.claimArea(...full(9192, 630), 4.6, 2.0);
  yield;

  // ---- 7. Trees: the great burled willow, one soft willow behind the stall, knotted bare trees ------------------------
  // the great tree: an old leaning willow bole with burls, six bending limbs, long fine upward shoots; same species as the
  // shared willows, printed for its own spot on two facing cards. Traced from the painting at 2x: (px, py) -> full below
  {
    const FX = 9315, FY = 765, u = 1 / 38, box = [-320, 530, -20, 760];
    const P = (px, py) => [9040 + px / 2 - FX, FY - 40 - py / 2];
    const bole = catmull([[545, 1462, 90], [575, 1350, 72], [640, 1215, 66], [690, 1085, 54], [724, 970, 52], [706, 880, 54], [648, 818, 50], [598, 752, 62], [592, 690, 70], [612, 645, 48]].map(([x, y, w]) => [...P(x, y), w * 0.6]), 10);
    const burls = [[465, 1240, 56], [452, 1312, 48], [505, 1180, 42], [525, 1385, 60], [468, 1430, 38], [628, 1440, 34], [590, 1122, 48], [560, 1175, 42], [578, 655, 48], [645, 648, 52], [694, 706, 32], [556, 742, 36], [628, 795, 36], [538, 622, 26], [672, 628, 24], [800, 932, 36], [778, 888, 28], [760, 850, 20], [735, 1040, 22]].map(([x, y, q]) => [...P(x, y), q / 2]);
    // limbs: painted course from the trunk outward, width at the root
    const limbs = [
      [15, [[570, 700], [470, 686], [380, 640], [270, 628], [160, 560]]],
      [21, [[575, 660], [520, 560], [500, 470], [400, 420], [330, 330], [215, 290]]],
      [23, [[622, 645], [590, 540], [600, 450], [520, 360], [500, 270], [430, 180]]],
      [22, [[712, 890], [770, 760], [850, 640], [835, 500], [895, 360], [870, 220]]],
      [19, [[790, 915], [900, 840], [960, 750], [1080, 715], [1140, 600], [1260, 500], [1300, 390]]],
      [17, [[772, 955], [890, 965], [1000, 920], [1120, 915], [1230, 830], [1330, 800], [1400, 730]]],
    ].map(([w, l]) => ({ w, pts: catmull(l.map(([x, y]) => [...P(x, y), 0]), 8) }));
    const print = (back) => sheetCanvas(box, back ? 1.2 : 1.7, (g) => {
      const r = P2.rng(back ? 617 : 613), cols = back ? ['#77735a', '#8c8d6b', '#a0a37f'] : ['#433c2a', '#59563a', '#707150'];
      const path = (q, col) => { g.fillStyle = col; g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
      const knot = (x, y, rx, ry, col) => path(Array.from({ length: 15 }, (_, i) => { const t = i / 15 * 6.283, f = 0.7 + r() * 0.52; return [x + Math.cos(t) * rx * f, y + Math.sin(t) * ry * f]; }), col);
      const shoot = (x0, y0, a, L, w) => {                              // long fine shoot, bowed upward, two side twigs
        let dx = Math.cos(a) * L, dy = Math.sin(a) * L;
        const fit = Math.min(1, ...[dx > 0 ? (box[1] - 10 - x0) / dx : (box[0] + 10 - x0) / dx, dy > 0 ? (box[3] - 24 - y0) / dy : 1].map((v) => Math.max(0.2, v)));
        dx *= fit; dy *= fit;
        const bow = L * fit * (0.12 + r() * 0.2), q = bezPts(x0, y0, x0 + dx * 0.45, y0 + dy * 0.5 + bow, x0 + dx, y0 + dy - bow * 0.25, 8);
        inkStroke(g, q, w, w * 0.45, cols[r() < 0.45 ? 0 : 1]);
        for (const t of [3, 5]) { const s = a + (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.3), l = L * fit * (0.2 + r() * 0.22), [px, py] = q[t]; inkStroke(g, bezPts(px, py, px + Math.cos(s) * l * 0.5, py + Math.sin(s) * l * 0.62, px + Math.cos(s) * l, py + Math.sin(s) * l, 4), w * 0.6, w * 0.4, cols[2]); }
      };
      const fan = (q, i0, n, len, w) => {                                // shoots along the outer part of a course
        for (let i = 0; i < n; i++) {
          const k = i0 + Math.floor(r() * (q.length - 1 - i0)), [x, y] = q[k], [nx, ny] = q[k + 1];
          let a = Math.atan2(ny - y, nx - x) + (r() - 0.5) * 2.3 + (back ? 0.14 : 0);
          a += (1.57 - Math.atan2(Math.sin(a), Math.cos(a))) * 0.16;
          shoot(x, y, a, len * (0.45 + r() * 0.65), w);
        }
      };
      for (const l of limbs) {
        const n = l.pts.length, w0 = l.w * (back ? 0.6 : 1);
        if (!back) inkStroke(g, l.pts, w0, 2.2, '#3e3124');
        if (!back) for (let i = 0; i < 70; i++) { const k = Math.floor(r() * r() * (n - 3)), [x, y] = l.pts[k], w = w0 + (2.2 - w0) * k / n; inkStroke(g, [[x + (r() - 0.5) * w * 0.7, y + (r() - 0.5) * w * 0.7], [(x + l.pts[k + 2][0]) / 2, (y + l.pts[k + 2][1]) / 2]], 2.4, 1, ['#2b2015', '#655238', '#554430'][i % 3]); }
        for (const [t, side] of [[0.3, 1], [0.48, -1], [0.66, 1], [0.8, -1]]) {
          const k = Math.floor(t * (n - 2)), [x, y] = l.pts[k], [nx, ny] = l.pts[k + 1], a = Math.atan2(ny - y, nx - x) + side * (0.55 + r() * 0.35), L = 70 + r() * 55;
          const q = bezPts(x, y, x + Math.cos(a) * L * 0.55, y + Math.sin(a) * L * 0.55, x + Math.cos(a) * L * 0.9, y + Math.sin(a) * L * 0.8 + L * 0.35, 8);
          inkStroke(g, q, w0 * 0.34, 1.6, back ? cols[0] : '#473a2b');
          fan(q, 2, 17, 105, 2.3);
        }
        fan(l.pts, Math.floor(n * 0.45), 26, 135, 2.5);
        if (back) for (let i = 0; i < 260; i++) { const [x, y] = l.pts[Math.floor(n * 0.4 + r() * n * 0.6)], a = r() * 3.14, f = r() * 75; dot(g, x + Math.cos(a) * f, y + Math.sin(a) * f, 6 + r() * 8, 1.4 + r(), r() < 0.5 ? '#959874' : '#a9ab88', 0.5 + r() * 2.1); }
      }
      if (back) return;
      // bole: ragged silhouette (no outline round it), then bark in small ink dabs of several tones
      const L = [], R = [];
      bole.forEach(([x, y, hw], i) => {
        const p0 = bole[Math.max(0, i - 1)], p1 = bole[Math.min(bole.length - 1, i + 1)], dx = p1[0] - p0[0], dy = p1[1] - p0[1], d = Math.hypot(dx, dy) || 1;
        const q = () => hw * (1 + 0.15 * Math.sin(i * 0.33) + 0.1 * Math.sin(i * 0.9 + 1.3) + (r() - 0.5) * 0.36);
        const a = q(), b = q(); L.push([x - dy / d * a, y + dx / d * a]); R.push([x + dy / d * b, y - dx / d * b]);
      });
      path([...L, ...R.reverse()], '#5d4c39');
      for (const [x, y, q] of burls) knot(x, y, q * 1.08, q, '#57473a');
      for (const [sx, len] of [[-1, 74], [1, 66], [-1, 42]]) inkStroke(g, bezPts(sx * 14, 30, sx * len * 0.55, 6, sx * len, -4, 8), 24, 3, '#453628');
      g.save(); g.globalCompositeOperation = 'source-atop';
      const flank = (off, col, w) => inkStroke(g, bole.map(([x, y, hw], i) => [x + hw * (off + 0.12 * Math.sin(i * 0.8 + off * 7)), y]), w, w * 0.75, col);
      flank(0.75, '#43342590', 26); flank(1.0, '#2c2118', 10); flank(-0.62, '#887359a0', 17); flank(-0.9, '#a08b6c', 6);
      const TONES = ['#2e2418', '#3f3224', '#4e3f2e', '#695945', '#7a6a53', '#605949'];
      const blobs = [...bole.filter((_, i) => i % 3 === 0), ...burls];
      for (let i = 0; i < 1700; i++) {
        const [x, y, q] = blobs[Math.floor(r() * blobs.length)], px = x + (r() - 0.5) * q * 2.2, py = y + (r() - 0.5) * q * 1.6;
        const lit = px < x - q * 0.35, t = Math.floor(r() * r() * 6);
        dot(g, px, py, 0.7 + r() * 1.5, 2.5 + r() * 5, TONES[lit ? 5 - Math.min(t, 3) : t], (r() - 0.5) * 0.8);
      }
      for (const [x, y, q] of burls) {                                   // each burl: shadow under it, torn light lip above
        inkStroke(g, bezPts(x - q * 0.8, y - q * 0.3, x, y - q * 1.15, x + q * 0.85, y - q * 0.15, 7), 3.5, 1.2, '#32261a');
        inkStroke(g, bezPts(x - q * 0.75, y + q * 0.15, x - q * 0.45, y + q * 0.85, x + q * 0.25, y + q * 0.7, 6), 3, 1.2, '#9a8566');
      }
      for (let i = 0; i < 16; i++) {                                     // dark jagged clefts along the grain
        const k = Math.floor(r() * (bole.length - 9)), o = (r() - 0.45) * 1.3;
        inkStroke(g, bole.slice(k, k + 4 + Math.floor(r() * 5)).map(([x, y, hw]) => [x + hw * o + (r() - 0.5) * 5, y]), 4, 1.2, '#241a11');
      }
      for (const [px, py, rx, ry] of [[628, 1250, 17, 58], [655, 868, 9, 32]]) { const [x, y] = P(px, py); knot(x - 2.5, y, rx * 0.62, ry * 0.62, '#94805f'); knot(x + 1.5, y, rx / 2, ry / 2, '#22180f'); }
      g.restore();
      for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 150; inkStroke(g, [[x, -6], [x + (r() - 0.5) * 16, 4 + r() * 18]], 2.6, 1, r() < 0.5 ? '#5d5a3a' : '#3b2f20'); }
    });
    const cards = [];
    for (const back of [true, false]) { cards.push(cutout(K, print(back), box, u)); yield; }
    parallelHinge(K, cards, FX, FY, { gap: 0.6, scale: 1, sway: 0.25, height: box[3] * u });
  }
  bareTree([[8948, 548, 22], [8966, 505, 15], [8964, 470, 18], [8978, 420, 15], [8970, 372, 14], [8956, 320, 12], [8962, 262, 11], [8952, 215, 9]],
    [[[8952, 215], [8930, 170], [8938, 110]], [[8952, 215], [8975, 160], [8968, 95], [8985, 50]], [[9022, 290], [9048, 250], [9045, 200]], [[8962, 262], [8920, 235], [8890, 195]], [[9022, 290], [9055, 275], [9072, 240]], [[8970, 372], [8935, 340], [8905, 305]], [[8952, 215], [9000, 190], [9022, 140]]], 41,
    [[[8978, 430, 11], [9008, 395, 10], [9012, 345, 9], [9030, 318, 7], [9022, 290, 5]]]); yield;
  bareTree([[9850, 338, 17], [9844, 300, 12], [9852, 265, 13], [9860, 235, 10], [9850, 200, 9]],
    [[[9850, 200], [9828, 165], [9820, 120], [9798, 90]], [[9850, 200], [9874, 155], [9868, 100], [9884, 62]], [[9860, 235], [9896, 205], [9918, 160], [9950, 140]], [[9918, 160], [9922, 115], [9944, 82]], [[9846, 285], [9815, 258], [9792, 222]], [[9820, 120], [9840, 75], [9836, 45]]], 77); yield;

  // ---- 8. GREAT HOUSE (large open eating house) -----------------------------------------------------------------------
  const NEARW_GH = mix(C.tile, C.ochre, 0.36);
  const clothWave = (P) => { const b = P.box, c = mix(BLUEGREY, C.ink, 0.22); P.fill(c); P.felt(0.5);
    P.layer(rectAt(0, b.y1 - 0.16, b.w, 0.16), shade(c, -0.3), { depth: 0.4 });
    P.draw((k) => { k.lineWidth = 0.06; for (const [y, col] of [[0.45, rgba(shade(c, -0.45), 0.75)], [0.58, rgba(mix(c, C.cream, 0.5), 0.6)], [0.85, rgba(shade(c, -0.45), 0.65)]]) { k.strokeStyle = col; k.beginPath(); for (let x = b.x0; x <= b.x1 + 0.1; x += 0.1) k.lineTo(x, y + 0.09 * Math.sin((x - b.x0) / b.w * Math.PI * 4)); k.stroke(); } }); };
  const ghSpec = ROOFS.greathouse;
  {
    const S = makeStruct(ghSpec.x, ghSpec.z, 10, {}), ox = S.x, oz = S.z, sk = ghSpec.skirt;
    S.slope(S.g, sk.SL_L, sk.SL_R, sk.SB_L, sk.SB_R, tiles(shade(NEARW_GH, -0.06), 0.46), [0.24, 0.88], { zOff: 0.09 });
    const spanL = Math.hypot(sk.SL_R[0] - sk.SL_L[0], sk.SL_R[2] - sk.SL_L[2]), dxu = (sk.SL_R[0] - sk.SL_L[0]) / spanL, dzu = (sk.SL_R[2] - sk.SL_L[2]) / spanL, yawV = Math.atan2(-dzu, dxu), nV = 6, segW = spanL / nV;
    for (let i = 0; i < nV; i++) {
      const sd = ghSpec.skirtDir, cx = sk.SL_L[0] + dxu * segW * (i + 0.5) - sd[0] * 0.24, cz = sk.SL_L[2] + dzu * segW * (i + 0.5) - sd[1] * 0.24, vh = 1.05, w = segW + 0.04;
      // the wavy cloth: a scalloped lower edge and two folds lines that run on from one length to the next
      const pts = [[w / 2, vh], [-w / 2, vh]];
      for (let k = 0; k <= 12; k++) pts.push([-w / 2 + w * k / 12, 0.13 - 0.13 * Math.cos(k / 12 * Math.PI * 4)]);
      S.panel(S.g, pts, { paint: clothWave, x: cx, yBase: sk.hSkLip - vh + 0.12, z: cz, ry: yawV, h: vh, range: [0.24, 0.88], life: { amp: 0.03, freq: 0.75, phase: i * 0.9 }, lifeAxis: 'rotation.x', zOff: 0.05 });
    }
    // front posts end on the ground at the painted feet, under the deep eave
    const fP = ghSpec.frontPosts.map((_, i) => { const t = i / 8, q = footUnder(9478 + 608 * t, 748 + 28 * t, 0); return [q[0] - ox, q[1] - oz]; });
    for (const [px, pz] of fP) S.wallL(S.g, px, 0, pz, 0, 0.3, sk.hSkLip - 0.06, woodPost(), [0, 0.48]);
    // the tea house's notice, hung under the valance: three circles across the top, columns of tiny brushwork
    { const lx = wp(9775, 700, 3.0)[0] - ox, t = (lx - sk.SL_L[0]) / (sk.SL_R[0] - sk.SL_L[0]), lz = sk.SL_L[2] + (sk.SL_R[2] - sk.SL_L[2]) * t - ghSpec.skirtDir[1] * 0.24 + 0.2;
      S.panel(S.g, [[-0.775, 0], [0.775, 0], [0.775, 1.95], [0.05, 1.95], [0.05, 2.3], [-0.05, 2.3], [-0.05, 1.95], [-0.775, 1.95]], { paint: (P) => { P.fill(shade(C.wood, -0.35)); P.layer(rectAt(0, 0.1, 1.35, 1.75), C.cream);
        P.draw((k) => { k.strokeStyle = k.fillStyle = C.ink; k.lineWidth = 0.055; for (const x of [-0.4, 0, 0.4]) { k.beginPath(); k.arc(x, 1.56, 0.14, 0, 7); k.stroke(); }
          for (let i = 0; i < 7; i++) for (let j = 0; j < 8; j++) if ((i * 3 + j * 5) % 9) k.fillRect(-0.54 + i * 0.17, 0.22 + j * 0.14, 0.06 + 0.02 * ((i + j) % 2), 0.085); }); },
        x: lx, yBase: 2.2, z: lz, ry: yawV, h: 2.3, range: [0.4, 0.92] }); }
    // xieshan roof: a tiled skirt running round four sides up to the foot of a gable roof whose ridge runs back from
    // the street; its front end is an open triangle set back under the overhang, bargeboards along both edges
    {
      const { FL, FR, BL, BR, yE } = ghSpec, hg = 6.7, hr = 9.0, tg = 0.24, tb = 0.84, sL = 0.36, sR = 0.64, sM = 0.49;
      const Q = (a, t, h) => [FL[0] + (FR[0] - FL[0]) * a + (BL[0] - FL[0]) * t, h, FL[2] + (FR[2] - FL[2]) * a + (BL[2] - FL[2]) * t];
      const IFL = Q(sL, tg, hg), IFR = Q(sR, tg, hg), IBL = Q(sL, tb, hg), IBR = Q(sR, tb, hg);
      const rp = tiles(NEARW_GH), ep = tiles(shade(NEARW_GH, 0.05)), bp = tiles(shade(NEARW_GH, -0.08));
      S.slope(S.g, FL, FR, IFL, IFR, rp, [0.18, 0.66], { zOff: 0.06 });
      S.slope(S.g, BR, BL, IBR, IBL, bp, [0.12, 0.62], { zOff: 0.04 });
      S.slope(S.g, BL, FL, IBL, IFL, ep, [0.15, 0.64], { zOff: 0.05 });
      S.slope(S.g, FR, BR, IFR, IBR, bp, [0.15, 0.64], { zOff: 0.03 });
      // upper roof, its front edge 0.13 of the depth proud of the gable wall
      const AF = Q(sM, tg - 0.15, hr), AB = Q(sM, tb, hr), OL = Q(sL - 0.012, tg - 0.15, hg - 0.05), OR = Q(sR + 0.012, tg - 0.15, hg - 0.05);
      S.slope(S.g, Q(sL - 0.012, tb, hg - 0.05), OL, AB, AF, ep, [0.4, 0.9], { zOff: 0.05, ov: 0 });
      S.slope(S.g, OR, Q(sR + 0.012, tb, hg - 0.05), AF, AB, rp, [0.4, 0.9], { zOff: 0.05, ov: 0 });
      const gable = (P) => { const b = P.box, dark = shade(C.wood, -0.62); P.fill(dark); P.felt(0.4); P.draw((k) => {
        k.strokeStyle = shade(C.wood, -0.05); k.lineWidth = 0.13;
        for (let x = b.x0 + 0.55; x < b.x1 - 0.3; x += 0.5) { k.beginPath(); k.moveTo(x, 0); k.lineTo(x, b.y1); k.stroke(); }
        k.strokeStyle = mix(C.wood, C.straw, 0.55); k.lineWidth = 0.22; k.beginPath(); k.moveTo(b.x0, b.y1 * 0.34); k.lineTo(b.x1, b.y1 * 0.34); k.moveTo(b.x0, 0.1); k.lineTo(b.x1, 0.1); k.stroke(); }); };
      const gA = Q(sL + 0.01, tg, hg), gB = Q(sR - 0.01, tg, hg), gw = Math.hypot(gB[0] - gA[0], gB[2] - gA[2]), gh = hr - hg - 0.15, ax = -gw / 2 + gw * (sM - sL - 0.01) / (sR - sL - 0.02);
      S.wallSeg(S.g, [gA[0], gA[2]], [gB[0], gB[2]], gh, gable, [0.5, 0.92], { yBase: hg, pts: [[-gw / 2, 0], [gw / 2, 0], [ax, gh]] });
      // bargeboards, hip ridges and the main ridge
      const lift = (q, d = 0.12) => [q[0], q[1] + d, q[2]];
      S.rods(S.g, [[lift(OL), lift(AF), 0.42], [lift(AF), lift(OR), 0.42]], [0.55, 0.95], 0.4, woodPost(mix(C.wood, C.straw, 0.45)));
      S.rods(S.g, [[lift(FL, 0.08), lift(IFL), 0.26], [lift(FR, 0.08), lift(IFR), 0.26], [lift(BL, 0.08), lift(IBL), 0.22], [lift(BR, 0.08), lift(IBR), 0.22]], [0.45, 0.9], 0.24, woodPost(shade(NEARW_GH, -0.25)));
      // the gable pendant under the apex
      S.rods(S.g, [[[AF[0], AF[1] - 0.05, AF[2] + 0.04], [AF[0], AF[1] - 0.85, AF[2] + 0.04], 0.3]], [0.6, 0.98], 0.3, woodPost(shade(C.wood, 0.1)));
      S.ridge(S.g, AF, AB, NEARW_GH, [0.55, 0.96], true, 1.1);
    }
    S.wallSeg(S.g, fP[0], fP[8], 0.38, woodPost(), [0.05, 0.55], { yBase: sk.hSkLip - 0.38 });
    const bw = ghSpec.backWallLocal, bwLen = Math.hypot(bw[2] - bw[0], bw[3] - bw[1]);
    S.wallSeg(S.g, [bw[0], bw[1]], [bw[2], bw[3]], 2.75, (P) => {
      latticeWall(true)(P);
      const b = P.box, nx = (b.x1 - b.x0) * 0.72;
      P.layer(rectAt(nx, 1.5, 1.05, 1.4), C.cream, { depth: 0.6 });
      P.draw((k) => { k.fillStyle = C.ink; for (let r = 0; r < 4; r++) for (const dx of [-0.18, 0.12]) k.fillRect(nx + dx - 0.06, 1.72 + r * 0.26, 0.13, 0.15); });
    }, [0, 0.55]);
    const stampTbl = (i) => K.stamp(`ghtab${i}`, i === 0 ? () => dining(0) : i === 1 ? () => dining(1) : i === 2 ? () => table(0) : () => dining(1));
    ghSpec.tables.forEach(([tx, tz], i) => {
      const [pts, m] = stampTbl(i % 4);
      S.panel(S.g, pts, { materials: m, x: tx, yBase: 0, z: tz, ry: (i % 3 - 1) * 0.06, h: 2.0, scale: 0.86, range: [0.3, 0.9] });
      const [bp, bm] = K.stamp('ghbench', benchPiece);
      S.panel(S.g, bp, { materials: bm, x: tx + (i % 2 ? 1.25 : -1.25), yBase: 0, z: tz - 0.6, ry: 0.1, h: 1.0, scale: 0.85, range: [0.3, 0.9] });
    });
    const guestLooks = [[C.cream, 'sit'], [C.blue, 'fold'], [C.ochre, 'eat'], [C.cream, 'sit'], [C.blue, 'sit'], [C.ochre, 'fold']];
    PEOPLE_DATA.filter((q) => q.house).forEach((p, i) => {
      const yc = p.act === 'sit' || p.act === 'eat' ? 2.41 : 2.96, s = p.s, W = wp(p.u, p.v, yc * s), [topC, pose] = guestLooks[i % 6];
      const set = K.dress(p.look || {});
      const [pts, m] = K.stamp(`ghguest${i % 6}${JSON.stringify(set)}`, () => person({ pose, top: topC, low: C.tile, hat: 'cloth', ...set, flip: !!p.flip, back: !!p.back }));
      S.panel(S.g, pts, { materials: m, x: W[0] - ox, yBase: 0, z: W[2] - oz, ry: (i % 3 - 1) * 0.08, h: 4.4, scale: s, range: [0.32, 0.92] });
    });
    S.finish();
  }
  claimSpec(ghSpec, 1.0);
  yield;

  // ---- 9. Shop row at top right with racks/counters --------------------------------------------------------------------
  {
    const u = [Math.cos(TURN), Math.sin(TURN)], n = [Math.sin(TURN), -Math.cos(TURN)];
    const level = (M, w, d, yE, yR) => { const pt = (a, b, y) => [u[0] * a + n[0] * b, y, u[1] * a + n[1] * b];
      return { x: M[0], z: M[1], FL: pt(-w / 2, 0, yE), FR: pt(w / 2, 0, yE), BL: pt(-w / 2, d, yE), BR: pt(w / 2, d, yE), RL: pt(-w / 2 + 0.55, d / 2, yR), RR: pt(w / 2 - 0.55, d / 2, yR), yE, yR }; };
    const rack = () => (P) => { const b = P.box; P.fill(shade(C.wood, -0.12)); P.felt(0.4);   // bare shelves: no wares painted here
      for (const y of [0.55, 1.2]) P.layer(rectAt(0, y - 0.1, b.w, 0.12), mix(C.wood, C.straw, 0.55)); };
    for (const [i, [M, w, c, np]] of [[[-146.55, -37.9], 4.6, DARKT, 3], [[-139.6, -36.5], 6.6, BROWN, 4]].entries()) {
      const spec = level(M, w, 3.4, 2.55, 3.35), S = hipHouse(spec, { c, nPosts: np, sideWalls: i === 0, height: 5 });
      const A = [spec.FL[0] * 0.82 + n[0] * 0.3, spec.FL[2] * 0.82 + n[1] * 0.3], B = [spec.FR[0] * 0.82 + n[0] * 0.3, spec.FR[2] * 0.82 + n[1] * 0.3];
      S.wallSeg(S.g, A, B, 1.7, rack(), [0.1, 0.6]);
    }
  }
  yield;
  // counters with goods trays and round baskets along the shop row
  placeStamp('traytab1', roundTrayTablePiece, 0, 1.75, 0.95, 10175, 276, { yaw: 0.03 });
  placeStamp('traytab3', plainTablePiece, 0, 1.75, 0.85, 10242, 222, { yaw: 0.05 });
  yield;

  // ---- 10. The two thatch-roofed 3D ox carts with real spoked wheels, shafts and oxen ----------------------------------
  function thatchCart(key, c) {
    const S = makeStruct(c.ox, c.oz, 7, { yaw: c.yaw }), L = c.L, hd = c.hd, yE = c.yE, yR = c.yR, rw = c.ridgeW, bedY = c.wheelR + 0.55;
    // shaggy saddle-shaped thatch: hip slopes, a crest along the ridge that sags and rises into rounded horns, dark
    // piping on ridge and end curves, and a long straw fringe all round
    const PIPE = shade(C.ink, 0.12), hair = (tone) => (P) => {
      const b = P.box, base = shade(mix('#665c4c', C.straw, 0.12), tone); P.fill(base); P.felt(0.7);
      P.draw((g) => { g.lineCap = 'round'; const n = b.w * Math.max(b.h, 0.6) * 24;
        for (let i = 0; i < n; i++) { const x = b.x0 + P.r() * b.w, y = b.y0 + P.r() * b.h, l = 0.3 + P.r() * 0.55, dx = (P.r() - 0.5) * 0.22, q = P.r();
          g.strokeStyle = q < 0.55 ? rgba(shade(base, -0.55), 0.85) : rgba(mix(base, '#a89a7e', q < 0.85 ? 0.35 : 0.75), 0.8); g.lineWidth = 0.04 + P.r() * 0.035; g.beginPath(); g.moveTo(x, y + l); g.quadraticCurveTo(x + dx, y + l * 0.5, x + dx * 0.4, y); g.stroke(); } });
    };
    const piped = (paint, lines, w = 0.13) => (P) => { paint(P); P.draw((g) => { g.strokeStyle = PIPE; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; for (const l of lines) { g.beginPath(); l.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } }); };
    { // saddle cover: one face a side from the eave to a ridge that dips between two rounded end humps; no rows, the fibres run down it
      const hr = yR - yE, half = L / 2 + 0.05;
      const h = (a) => hr * (0.6 + 0.75 * ss(0.3, 0.68, a)) * Math.sqrt(1 - 0.75 * Math.pow(Math.max(0, a - 0.68) / 0.32, 2));
      const top = [], foot = [];
      for (let i = 0; i <= 32; i++) { const x = -half + i / 16 * half; top.push([x, h(Math.abs(x) / half)]); foot.push([x, -0.05]); }
      for (const side of [1, -1]) {
        const { m } = S.panel(S.g, [...foot, ...[...top].reverse()], { paint: piped(hair(-0.09), [top.map(([x, y]) => [x * 0.98, y - 0.12])], 0.2), x: 0, yBase: yE, z: side * hd, ry: side > 0 ? 0 : Math.PI, h: hr * 1.35, range: [0.2, 0.9], zOff: 0, edgeWidth: 0 });
        const meshes = []; m.traverse((o) => { o.receiveShadow = false; if (o.geometry) meshes.push([o.geometry, o.geometry.attributes.position.array.slice()]); });
        let last = -1;
        S.tick((p) => { const k = ss(0.35, 0.95, p); if (k === last) return; last = k;   // the face leans in to the ridge as it rises
          for (const [geo, base] of meshes) { const pos = geo.attributes.position;
            for (let i = 0; i < pos.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; pos.setZ(i, base[i * 3 + 2] - hd * k * Math.min(1, Math.max(0, y / h(Math.min(1, Math.abs(x) / half))))); }
            pos.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); } });
      }
      const he = h(1);
      for (const sx of [-1, 1]) S.panel(S.g, [[-hd, -0.05], [hd, -0.05], [0, he]], { paint: piped(hair(-0.04), [[[-hd, 0], [0, he - 0.08], [hd, 0]]], 0.16), x: sx * half, yBase: yE, z: 0, ry: Math.PI / 2, h: he, range: [0.2, 0.9], zOff: 0 });
    }
    { // fringe
      const hf = (yR - yE) * 0.75 + 0.05;
      const fr = (w, seed) => { const n = Math.round(w / 0.16), pts = [[-w / 2, hf + 0.06]]; for (let k = 0; k <= n; k++) { const x = -w / 2 + w * k / n; pts.push([x, 0.2 + ((k * 3 + seed) % 4) * 0.06], [x + w / n / 2, ((k * 7 + seed) % 5) * 0.05]); } pts.push([w / 2, hf + 0.06]); return pts; };
      const C4 = [[-L / 2 - 0.05, hd + 0.04], [L / 2 + 0.05, hd + 0.04], [L / 2 + 0.05, -hd - 0.04], [-L / 2 - 0.05, -hd - 0.04]];
      for (let k = 0; k < 4; k++) { const A = C4[k], B = C4[(k + 1) % 4], w = Math.hypot(B[0] - A[0], B[1] - A[1]);
        S.wallSeg(S.g, A, B, hf, piped(hair(-0.04 + (k % 2) * 0.03), [[[-w / 2, hf], [w / 2, hf]]], 0.1), [0.3, 0.9], { pts: fr(w, k), yBase: yE - hf, hDraw: hf }); }
      // corner posts and side rails carry the hood down to the bed, so nothing floats
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.wallL(S.g, sx * (L / 2 - 1), bedY, sz * (c.W - 1.3) / 2, 0, 0.22, yE - bedY + 0.1, woodPost(shade(C.wood, -0.12)), [0.3, 0.8]);
    }
    // bed / chassis lifting from ground to bedY
    const bedG = G(); S.g.add(bedG);
    S.tick((p) => { const k = ss(0.08, 0.72, p); bedG.position.y = 0.05 + (bedY - 0.05) * k; });
    const Lb = L - 1.8, Wb = c.W - 1.3;
    const floorM = card(rectAt(0, 0, Lb, Wb), woodPost(shade(C.wood, -0.12)), S.pr, { folds: [] }); floorM.rotation.x = -Math.PI / 2; floorM.position.z = Wb / 2; bedG.add(floorM);
    for (const s of [-1, 1]) {
      const railH = 0.62; const rail = card(rectAt(0, 0, Lb, railH), (P) => { P.fill(shade(C.wood, -0.1)); for (let x = -Lb / 2 + 0.2; x < Lb / 2; x += 0.42) P.layer(rectAt(x, 0.06, 0.3, railH - 0.16), mix(C.wood, C.ochre, 0.15), { depth: 0.4 }); P.layer(rectAt(0, railH - 0.16, Lb, 0.14), shade(C.wood, 0.08)); }, S.pr, { folds: ['bottom'], back: 'mirror' });
      const pv = G(), turn = G(); turn.position.set(0, 0, s * Wb / 2); turn.add(pv); pv.add(rail); bedG.add(turn); rail.position.z = 0.04;
      S.tick((p) => { const k = ss(0.25, 0.85, p); pv.rotation.x = (s > 0 ? -1 : 1) * (Math.PI / 2) * (1 - k); });
    }
    // real spoked wheels on ground hinges: circle outline with 10 wedge holes cut between spokes
    const r = c.wheelR, pts = oval(0, r, r, r, 32), holes = [], NS = 10;
    for (let i = 0; i < NS; i++) {
      const a0 = (i + 0.14) * Math.PI * 2 / NS, a1 = (i + 0.86) * Math.PI * 2 / NS, r0 = r * 0.29, r1 = r * 0.78, h = [];
      for (let j = 0; j <= 4; j++) { const a = a0 + (a1 - a0) * j / 4; h.push([r1 * Math.cos(a), r + r1 * Math.sin(a)]); }
      for (let j = 4; j >= 0; j--) { const a = a0 + (a1 - a0) * j / 4; h.push([r0 * Math.cos(a), r + r0 * Math.sin(a)]); }
      holes.push(h);
    }
    const [wpPts, wm] = K.stamp(`cartwheel-${r.toFixed(2)}`, () => [pts, (P) => {
      P.fill(C.wood); P.felt(0.5);
      P.layer(oval(0, r, r * 0.97, r * 0.97, 32).map(([x, y]) => [x, y]), shade(C.wood, -0.2), { depth: 0.5 });
      P.layer(oval(0, r, r * 0.9, r * 0.9, 32), mix(C.straw, C.wood, 0.4), { depth: 0.5 });
      P.layer(oval(0, r, r * 0.78, r * 0.78, 28), C.wood, { depth: 0.3 });
      P.layer(oval(0, r, r * 0.32, r * 0.32, 20), mix(C.wood, C.ochre, 0.4), { depth: 0.8 });
      P.layer(oval(0, r, r * 0.17, r * 0.17, 14), C.ochre, { depth: 0.9 });
    }], { holes });
    for (const s of [1, -1]) {
      const turn = G(), pv = G(); turn.position.set(c.axleX, 0.06, s * c.W / 2); turn.add(pv); S.g.add(turn);
      const m = makeCard(wpPts, { materials: wm, paper: H.paper, thickness: 0.08, holes, back: 'mirror', seed: 3 });
      pv.add(m); const flatY = s > 0 ? 0.06 : 0.2;
      S.tick((p) => { const k = ss(0.05, 0.68, p); turn.position.y = flatY * (1 - k) + 0.01 * k; pv.rotation.x = (s > 0 ? -1 : 1) * Math.PI / 2 * (1 - k); });
    }
    // axle beam rising to wheel hubs
    S.rods(S.g, [[[c.axleX, r, -c.W / 2], [c.axleX, r, c.W / 2], 0.3]], [0.05, 0.7], 0.3, woodPost());
    // long shafts and yoke: extend back end into cart so they meet the bed cleanly
    const usePts = c.shaftLocal, rods = [];
    const exStart = (A, B) => { const dx = A[0] - B[0], dz = A[2] - B[2], l = Math.hypot(dx, dz) || 1; return [A[0] + dx / l * 1.4, A[1], A[2] + dz / l * 1.4]; };
    for (let i = 0; i < usePts.length; i += 2) { const a = usePts[i], b = usePts[i + 1]; rods.push([exStart(a, b), b, 0.22]); }
    if (usePts.length >= 4) { const e0 = usePts[1], e1 = usePts[3]; rods.push([[e0[0] * 0.35 + e1[0] * 0.65, e0[1], e0[2] * 0.35 + e1[2] * 0.65 - 0.3], [e0[0] * 0.35 + e1[0] * 0.65, e0[1], e0[2] * 0.35 + e1[2] * 0.65 + 0.6], 0.18]); }
    S.rods(S.g, rods, [0.15, 0.85], 0.2, woodPost(shade(C.wood, -0.1)));
    K.claimArea(c.ox, c.oz, Math.abs(L * Math.cos(c.yaw)) + Math.abs(c.W * Math.sin(c.yaw)) + 1, Math.abs(L * Math.sin(c.yaw)) + Math.abs(c.W * Math.cos(c.yaw)) + 1);
    return S.finish();
  }
  // the hood keeps its painted place on the canonical view when its height changes
  const lowered = (r, yE, yR) => { const k = (CAN[1] - yE) / (CAN[1] - r.yE); return { ...r, yE, yR, ox: CAN[0] + (r.ox - CAN[0]) * k, oz: CAN[2] + (r.oz - CAN[2]) * k }; };
  thatchCart('cart1', lowered(ROOFS.cart1, 2.9, 4.0));
  yield;
  thatchCart('cart2', lowered(ROOFS.cart2, 4.0, 5.35));
  yield;

  // cart 2's two oxen: one standing ahead on the traces with its head turned to us, one in the yoke, head low
  placeStamp('oxTurned', () => oxTurned(), 0.7, 0.14, 1.34, 10208, 1078, { yaw: 0.02 });
  placeStamp('oxYoke', () => oxSide({ c: '#8a6444', pose: 'brace' }), -0.1, 0.12, 1.1, 10060, 1192, { yaw: 0.2 });
  K.claimArea(...full(10060, 1185), 7.5, 3.5); K.claimArea(...full(10185, 1100), 5.6, 3);
  {
    // traces from the lead ox back to the cart, and the driver walking beside it
    const [ox0, oz0] = full(10120, 1150), S = makeStruct(ox0, oz0, 4, {});
    const P = (X, Y, h) => { const q = footUnder(X, Y, h); return [q[0] - ox0, h, q[1] - oz0]; };
    S.rods(S.g, [[P(10165, 1025, 2.6), P(9995, 1115, 2.6), 0.08], [P(10255, 1025, 2.5), P(10055, 1175, 2.4), 0.08]], [0.5, 0.95], 0.08, woodPost(shade(C.wood, -0.3)));
    S.finish();
    const [x, z] = full(10040, 1050), [pts, m] = K.stamp('oxdriver', () => person({ pose: 'walk', top: C.cream, low: C.ochre, hat: 'bun', back: true }));
    H.popup(pts, null, { materials: m, x, z, scale: 0.86, yaw: 0, edge: 0.06, solid: 0 }); K.claim(x, z);
  }
  yield;

  // ---- 11. Sedan chair (folded 3D box chair with domed dark roof, wood panels, lattice window and long poles) ----------
  {
    const sd = ROOFS.sedan, S = makeStruct(sd.x, sd.z, 4, {});
    const { FL, FR, BL, BR, yE } = sd, fA = [FL[0], FL[2]], fB = [FR[0], FR[2]], bA = [BL[0], BL[2]], bB = [BR[0], BR[2]];
    const sedWall = (P) => {
      const b = P.box; P.fill(mix(C.wood, C.ochre, 0.25)); P.felt(0.5);
      P.layer(rectAt(0, 0.22, b.w * 0.46, b.h * 0.46), shade(C.ochre, 0.05), { depth: 0.5 });
      P.layer(rectAt(b.w * 0.25, b.h * 0.56, b.w * 0.4, b.h * 0.32), C.cream, { depth: 0.5 });
      P.draw((k) => { k.fillStyle = shade(C.wood, -0.1); for (let x = b.w * 0.06; x < b.w * 0.44; x += 0.18) k.fillRect(x, b.h * 0.56, 0.05, b.h * 0.32); for (let y = b.h * 0.56; y < b.h * 0.88; y += 0.2) k.fillRect(b.w * 0.05, y, b.w * 0.4, 0.05); });
      P.layer(rectAt(0, b.h - 0.18, b.w, 0.2), shade(C.wood, -0.2), { depth: 0.6 });
    };
    S.wallSeg(S.g, fA, fB, sd.yE - 0.05, sedWall, [0, 0.55]);
    S.wallSeg(S.g, fA, bA, sd.yE - 0.05, sedWall, [0, 0.55]);
    S.wallSeg(S.g, bA, bB, sd.yE - 0.05, sedWall, [0, 0.5]);
    S.wallSeg(S.g, bB, fB, sd.yE - 0.05, sedWall, [0, 0.55]);
    // one smooth domed lid with a flared brim and a small knob: a turned profile over a rounded-square plan
    {
      const THREE = K.THREE, cv = document.createElement('canvas'); cv.width = cv.height = 256;
      const g = cv.getContext('2d'), r = P2.rng(41); g.fillStyle = shade(mix(C.ink, C.wood, 0.3), 0.04); g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? rgba(C.cream, 0.02) : rgba(C.ink, 0.12); g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 3 + r() * 9); }
      g.fillStyle = rgba(C.cream, 0.35); g.fillRect(0, 252, 256, 4);                                         // the lit cut edge of the brim
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const prof = [[1.14, 0.02], [1.05, 0.03], [0.93, 0.08], [0.86, 0.17], [0.82, 0.32], [0.73, 0.48], [0.58, 0.6], [0.36, 0.68], [0.14, 0.72], [0.09, 0.73], [0.08, 0.8], [0.13, 0.86], [0.11, 0.93], [0.001, 0.96]];
      const geo = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 48), v = geo.attributes.position;
      const cx = (FL[0] + FR[0] + BL[0] + BR[0]) / 4, cz = (FL[2] + FR[2] + BL[2] + BR[2]) / 4;
      for (let i = 0; i < v.count; i++) {
        let x = v.getX(i), z = v.getZ(i); const rad = Math.hypot(x, z);
        if (rad > 0.3) { const ux = x / rad, uz = z / rad, sq = Math.pow(ux ** 4 + uz ** 4, -0.25); x *= sq; z *= sq; }   // round knob, squarish lid
        v.setXYZ(i, cx + x * (FR[0] - FL[0]) / 2 + z * (FL[0] - BL[0]) / 2, yE - 0.08 + v.getY(i) * 0.5, cz + x * (FR[2] - FL[2]) / 2 + z * (FL[2] - BL[2]) / 2);
      }
      geo.computeVertexNormals();
      const lid = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 1, side: THREE.DoubleSide }));
      lid.castShadow = lid.receiveShadow = true; S.g.add(lid);
    }
    // long carrying poles along painted lines, lifted from ground
    const pl = sd.poles, pm = woodPost(shade(C.wood, -0.12));
    S.rods(S.g, [[pl[0], pl[1], 0.17], [pl[2], pl[3], 0.17]], [0.15, 0.85], 0.17, pm);
    K.claimArea(S.x, S.z, 4.2, 4.2);
    S.finish();
  }
  yield;

  const motherPiece = () => dp((g, ink) => {
    const robe = mix(C.ochre, C.cream, 0.45), limb = (c, ...a) => { g.fillStyle = ink(c); P2.fillLimb(g, ...a); };
    g.fillStyle = ink(robe); D.poly(g, [[-0.62, 0], [0.55, 0], [0.34, 1.6], [0.4, 2.55], [-0.4, 2.55], [-0.36, 1.5]]);
    g.fillStyle = ink(mix(C.blue, C.cream, 0.2)); D.poly(g, [[-0.42, 1.75], [0.4, 1.75], [0.4, 2.55], [-0.4, 2.55]]);
    ink.part('head', 0.02, 2.52, { deg: 4, hz: 0.22, kind: 'now' }, () => {
      g.fillStyle = ink(C.skin); D.ell(g, 0.02, 2.82, 0.33, 0.36);
      g.fillStyle = ink(C.ink); D.ell(g, -0.04, 3.2, 0.42, 0.24); D.ell(g, -0.2, 3.46, 0.2, 0.17); D.ell(g, 0.22, 3.44, 0.14, 0.12);
      g.strokeStyle = ink(C.ink, 'print'); g.lineWidth = 0.05; g.beginPath(); g.moveTo(-0.08, 2.98); g.lineTo(-0.01, 2.98); g.moveTo(0.11, 2.98); g.lineTo(0.18, 2.98); g.stroke();
    });
    g.fillStyle = ink(mix(C.blue, C.cream, 0.15)); D.poly(g, [[0.35, 0.3], [0.95, 0.3], [0.88, 1.15], [0.42, 1.15]]); g.fillStyle = ink(C.cream); D.rect(g, 0.42, 0, 0.18, 0.34); D.rect(g, 0.7, 0, 0.18, 0.34);
    g.fillStyle = ink(C.skin); D.ell(g, 0.66, 1.36, 0.28, 0.3);
    g.fillStyle = ink(C.ink); D.ell(g, 0.66, 1.65, 0.27, 0.13); D.ell(g, 0.45, 1.75, 0.11, 0.11); D.ell(g, 0.87, 1.75, 0.11, 0.11);
    limb(shade(robe, -0.12), 0.28, 2.3, 0.75, 1.75, 0.72, 1.05, 0.4, 0.24);
    g.strokeStyle = ink(C.ink, 'print'); g.lineWidth = 0.05; g.beginPath(); for (const [x, y, u] of [[0.66, 1.46, 0.16]]) { g.moveTo(x - 0.1, y); g.lineTo(x - 0.03, y); g.moveTo(x + u - 0.1, y); g.lineTo(x + u - 0.03, y); } g.stroke();
  }, 2.6, 3.8, 'woman and child', { deg: 0.6, hz: 0.2 });
  placeStamp('mother', motherPiece, 0.1, 0.0, 1.05, 9945, 925, { yaw: 0.04 });
  yield;

  // ---- 12. Saddled horse with dark pack cloth, donkey foal, archer, bucket carrier, crates ------------------------------
  placeStamp('packhorse1', () => saddledPackHorse({ pack: false, flip: true }), 0, 0, 0.84, 10140, 858, { yaw: 0.03 });
  placeStamp('foaldonkey', () => donkey({ c: '#8a7c70', sack: false, flip: true }), 0, 0, 0.62, 10205, 872, { yaw: -0.04 });
  placeStamp('packmule-top', () => donkey({ c: '#6f5a48', wicker: true, down: true, flip: true }), 0, 0, 0.8, 10303, 345, { yaw: 0.08 });
  placeStamp('driver-top', () => stickManPiece({ bag: false, low: mix(C.ochre, C.wood, 0.4), flip: true }), 0, 0, 0.66, 10238, 376, { yaw: 0.0 });
  placeStamp('stickman1', stickManPiece, 0, 0, 0.84, 10215, 528, { yaw: 0.0 });
  placeStamp('bucketman1', bucketManPiece, 0, 0, 0.82, 10122, 662, { yaw: 0.02 });
  placeStamp('riderhat1', riderWideHatPiece, 0.0, 4.95, 1.0, 9692, 1224, { yaw: 0 });
  placeStamp('crate-b1', cratePiece, 0, 1.0, 0.95, 9520, 1385, { yaw: 0.05 });
  placeStamp('crate-b2', cratePiece, 0, 1.0, 0.88, 9642, 1315, { yaw: -0.06 });
  placeStamp('dog1', dogPiece, 0, 0.6, 0.62, 9175, 878, { yaw: 0.05 });
    yield;


  // ---- 13. Four joined near tiled roofs with ridge ornaments, open eating room & open shop front ----------------------
  const NEAR = mix(C.tile, C.ochre, 0.36), NEARW = shade(NEAR, 0.06);
  const nearRidge = (P) => { const b = P.box; P.fill(shade(NEAR, -0.34)); P.felt(0.4); P.draw((k) => { k.fillStyle = rgba(C.cream, 0.38); k.fillRect(b.x0, 0.2, b.w, 0.06); for (let x = b.x0 + 0.3; x < b.x1; x += 0.42) k.fillRect(x, 0.36, 0.1, 0.12); }); };
  const nearOpts = (c) => ({ c, ridgeThick: 1.7, ridgePaint: nearRidge, posts: false, backWall: false });
  const whiteWall = (P) => { const b = P.box; P.gradient(shade(C.plaster, 0.04), shade(C.plaster, -0.1), 0.5); P.felt(0.3);
    P.layer(rectAt(0, 0, b.w, 0.5), shade(C.wood, 0.02)); P.layer(rectAt(0, b.y1 - 0.3, b.w, 0.3), C.wood);
    const n = Math.max(1, Math.round(b.w / 2.1)), bw = b.w / n, top = b.y1 - 0.55;
    for (let i = 0; i < n; i++) { const x = b.x0 + (i + 0.5) * bw, door = i % 4 === 2;
      P.layer(rectAt(x - bw / 2, 0, 0.18, b.h), C.wood);
      const y0 = door ? 0 : b.h * 0.26, w = bw * (door ? 0.5 : 0.7), hh = top - y0;
      P.layer(rectAt(x, y0, w, hh), door ? shade(C.wood, -0.45) : shade(C.wood, 0.04), { depth: 0.6 });
      if (!door) { P.layer(rectAt(x, y0 + 0.1, w - 0.2, hh - 0.2), mix(C.cream, C.ochre, 0.18), { depth: 0.3 });
        P.draw((k) => { k.fillStyle = shade(C.wood, -0.05); for (let u = x - w / 2 + 0.22; u < x + w / 2 - 0.1; u += 0.22) k.fillRect(u, y0 + 0.08, 0.07, hh - 0.16); k.fillRect(x - w / 2, y0 + hh * 0.5, w, 0.07); }); } } };
  // wall standing on the line A-B of a roof spec (world offsets from the structure), with a wooden floor edge
  const front = (S, A, B, h, paint, range = [0, 0.55]) => S.wallSeg(S.g, [A[0], A[2]], [B[0], B[2]], h, paint, range);
  // Roof A (leftmost): ornamental ridge, mat eave, open eating room on the left, white wall with lattice on the right
  const rA = hipHouse(ROOFS.roofA, { ...nearOpts(NEAR), height: 8, ornaments: true });
  {
    const sA = ROOFS.roofA, S = rA, { FL, FR, BL, BR, yE } = sA, oxl = S.x, ozl = S.z;
    const local = (X, Y, h) => { const q = footUnder(X, Y, h); return [q[0] - oxl, h, q[1] - ozl]; };
    const yLip = yE - 1.5, k = 0.42;   // mat eave: hangs forward and below the tiled eave
    const off = (P) => [P[0] - (BL[0] - FL[0]) * 0.16, yLip, P[2] - (BL[2] - FL[2]) * 0.16];
    S.slope(S.g, off(FL), off(FR), [FL[0], yE - 0.3, FL[2]], [FR[0], yE - 0.3, FR[2]], matAwning, [0.2, 0.86], { zOff: 0.08, fringe: 0.22 });
    const at = (t, back) => [FL[0] + (FR[0] - FL[0]) * t + (BL[0] - FL[0]) * back, 0, FL[2] + (FR[2] - FL[2]) * t + (BL[2] - FL[2]) * back];
    front(S, at(k, 0), at(1, 0), yE - 0.2, whiteWall);
    front(S, at(0, 0.34), at(k, 0.34), yE - 0.2, latticeWall(false), [0, 0.5]);   // back of the eating room
    front(S, at(k, 0), at(k, 0.34), yE - 0.2, whiteWall);
    for (const t of [0, k / 2]) { const q = at(t, 0); S.wallL(S.g, q[0], 0, q[2], 0, 0.3, yE - 0.15, woodPost(), [0, 0.5]); }
    // the small ridge with curled ends behind (8690-8875, 815)
    const R0 = local(8694, 826, hAt.roofA(9.4)), R1 = local(8874, 826, hAt.roofA(9.4)), E0 = local(8694, 900, hAt.roofA(7.6)), E1 = local(8874, 900, hAt.roofA(7.6));
    S.slope(S.g, E0, E1, R0, R1, tiles(NEAR), [0.3, 0.9], { zOff: 0.02 });
    S.ridge(S.g, R0, R1, NEAR, [0.4, 0.95], true, 1.5, nearRidge);
  }
  yield;
  // Long roof X 8123-8840, one unbroken ridge running into roof A, mat eave in front, the left half behind the willow
  {
    const yE = 4.4, yR = 6.7, c = mix(C.tile, C.ochre, 0.36), o = footUnder(8450, 1095, yE), S = makeStruct(o[0], o[1], 8);
    const local = (X, Y, h) => { const q = footUnder(X, Y, h); return [q[0] - S.x, h, q[1] - S.z]; };
    const E0 = local(8150, 1095, yE), E1 = local(8712, 1098, yE), R0 = local(8123, 858, yR), R1 = local(8800, 862, yR);
    S.slope(S.g, E0, E1, R0, R1, tiles(c), [0.2, 0.86], { zOff: 0.06 });
    S.ridge(S.g, R0, R1, c, [0.4, 0.95], true, 1.5);
    S.slope(S.g, local(8380, 1192, yE - 1.2), local(8712, 1192, yE - 1.2), local(8380, 1100, yE - 0.15), local(8712, 1100, yE - 0.15), matAwning, [0.2, 0.86], { zOff: 0.1, fringe: 0.2 });
    front(S, local(8560, 1095, yE), E1, yE - 0.2, whiteWall);
    for (const X of [8160, 8290, 8430]) { const q = local(X, 1095, yE); S.wallL(S.g, q[0], 0, q[2], 0, 0.3, yE - 0.1, woodPost(), [0, 0.5]); }
    S.finish();
    K.claimArea(S.x, S.z - 3, 18, 6);
  }
  yield;
  // Roof B (long middle tiled roof, lower mat skirt band over white walls with lattice windows)
  const rB = hipHouse(ROOFS.roofB, { ...nearOpts(NEAR), height: 8 });
  {
    const sB = ROOFS.roofB, S = rB, oxl = S.x, ozl = S.z;
    const yLip = sB.yE - 1.0, L0 = footUnder(8705, 1158, yLip), L1 = footUnder(9320, 1158, yLip);
    S.slope(S.g, [L0[0] - oxl, yLip, L0[1] - ozl], [L1[0] - oxl, yLip, L1[1] - ozl], sB.FL, sB.FR, matAwning, [0.2, 0.86], { zOff: 0.08, fringe: 0.22 });
    front(S, sB.FL, sB.FR, sB.yE - 0.15, whiteWall);
    front(S, sB.FL, sB.BL, sB.yE - 0.15, plasterWall(), [0, 0.5]);
  }
  yield;
  // Roof C (big right tiled roof) with the open gable and boards at its left end (9060,1130)
  const rC = hipHouse(ROOFS.roofC, { ...nearOpts(NEARW), height: 9 });
  {
    const sC = ROOFS.roofC, S = rC, { FL, FR, BL, BR, yE } = sC;
    const local = (X, Y, h) => { const q = footUnder(X, Y, h); return [q[0] - sC.x, h, q[1] - sC.z]; };
    const G0 = local(8952, 1186, hAt.roofC(7.0)), G1 = local(9180, 1212, hAt.roofC(8.0)), GA = local(9056, 1096, hAt.roofC(9.3));
    const gable = (P) => { const b = P.box; P.fill(mix(C.plaster, C.ochre, 0.2)); P.felt(0.35); P.draw((k) => { k.strokeStyle = shade(C.wood, -0.2); k.lineCap = 'round';
      const ax = b.x0 + b.w * 0.47; k.lineWidth = 0.42; k.beginPath(); k.moveTo(b.x0, 0); k.lineTo(ax, b.y1); k.lineTo(b.x1, 0); k.stroke();
      k.lineWidth = 0.14; k.beginPath(); k.moveTo(ax, b.y1); k.lineTo(ax, 0); k.moveTo(b.x0 + b.w * 0.2, b.y1 * 0.3); k.lineTo(b.x0 + b.w * 0.76, b.y1 * 0.3); k.stroke(); }); };
    S.slope(S.g, G0, G1, GA, GA, gable, [0.4, 0.95], { tri: true, zOff: 0.14 });
    S.wallSeg(S.g, [G0[0], G0[2]], [G1[0], G1[2]], hAt.roofC(6.8), whiteWall, [0, 0.55]);
    const openShop = (P) => {
      const b = P.box; P.fill(shade(C.wood, -0.42)); P.felt(0.5);
      const n = Math.max(3, Math.round(b.w / 2.6)), bw = b.w / n;   // bare shelves and benches, as painted
      P.draw((k) => {
        for (let i = 0; i < n; i++) {
          const x = b.x0 + i * bw;
          for (const [j, y] of [1.45, 2.35].entries()) { k.fillStyle = mix(C.wood, C.straw, 0.45); k.fillRect(x + 0.2, y, bw - 0.4, 0.13); }
          k.fillStyle = shade(C.wood, 0.22); k.fillRect(x + 0.35, 0.72, bw - 0.7, 0.2); k.fillRect(x + 0.45, 0, 0.13, 0.72); k.fillRect(x + bw - 0.58, 0, 0.13, 0.72);
          k.fillStyle = shade(C.wood, 0.02); k.fillRect(x - 0.1, 0, 0.2, b.y1);
        }
      });
      P.layer(rectAt(0, b.h - 0.3, b.w, 0.3), shade(C.wood, -0.05), { depth: 0.7 });
    };
    front(S, FL, FR, yE - 0.15, openShop);
  }
  // Roof D (lower tiled eave over the open shop front): posts, bare counters
  {
    const sC = ROOFS.roofC, S = rC, yLip = sC.yE - 1.3;
    const lA = footUnder(9310, 1290, yLip), lB = footUnder(9750, 1052, yLip);
    const LL = [lA[0] - sC.x, yLip, lA[1] - sC.z], LR = [lB[0] - sC.x, yLip, lB[1] - sC.z];
    S.slope(S.g, LL, LR, sC.FL, sC.FR, tiles(NEARW), [0.22, 0.88], { zOff: 0.1 });
    for (let i = 0; i <= 4; i++) { const f = i / 4, px = LL[0] + (LR[0] - LL[0]) * f, pz = LL[2] + (LR[2] - LL[2]) * f;
      S.wallL(S.g, px, 0, pz, 0, 0.24, yLip, woodPost(), [0, 0.5]); }
    const counter = (P) => { const b = P.box; P.fill(shade(C.wood, 0.08)); P.felt(0.4);
      P.layer(rectAt(0, 0.95, b.w, 0.18), mix(C.wood, C.straw, 0.5));
      P.draw((k) => { k.strokeStyle = shade(C.wood, -0.3); k.lineWidth = 0.05; for (let x = b.x0 + 0.35; x < b.x1; x += 0.45) { k.beginPath(); k.moveTo(x, 0.05); k.lineTo(x, 0.95); k.stroke(); } }); };
    const lerp = (f, d) => [LL[0] + (LR[0] - LL[0]) * f + (sC.FL[0] - LL[0]) * d, 0, LL[2] + (LR[2] - LL[2]) * f + (sC.FL[2] - LL[2]) * d];
    for (const [i, f] of [0.3, 0.55, 0.8].entries()) { const A = lerp(f - 0.1, -0.12), B = lerp(f + 0.09, -0.12);
      S.wallSeg(S.g, [A[0], A[2]], [B[0], B[2]], 1.13, counter, [0.1, 0.6], { pts: [[-1.2, 0], [1.2, 0], [1.2, 1.13], [-1.2, 1.13]] }); }
  }
  yield;
  // open eating room tables under left roofs (X 8550-8640 Y 1150-1300)
  placeStamp('ptable1', plainTablePiece, 0, 1.5, 0.84, 8492, 1238, { yaw: 0.05 });
  placeStamp('ptable2', plainTablePiece, 0, 1.5, 0.78, 8538, 1202, { yaw: -0.04 });
  placeStamp('ptable3', plainTablePiece, 0, 1.5, 0.84, 8572, 1248, { yaw: 0.03 });
  // open shop front tables on right gable (X 9400-9750) + hanging kettle
  placeStamp('ptable4', plainTablePiece, 0, 1.5, 1.15, 9590, 1190, { yaw: 0.02 });
  placeStamp('ptable5', plainTablePiece, 0, 1.5, 1.05, 9712, 1150, { yaw: -0.05 });
  placeStamp('ptable6', plainTablePiece, 0, 1.5, 1.2, 9430, 1300, { yaw: 0.04 });
  placeStamp('ptable7', plainTablePiece, 0, 1.5, 1.05, 9668, 1232, { yaw: -0.03 });
  placeStamp('crate-s3', cratePiece, 0, 1.0, 0.9, 9505, 1268, { yaw: 0.03 });
  placeStamp('crate-s4', cratePiece, 0, 1.0, 0.7, 9505, 1205, { yaw: -0.02 });
  placeStamp('kettle1', kettlePiece, 0, 1.0, 0.85, 9636, 1155, { yaw: 0 });
  yield;

  // big flat umbrella X 9700-9880 Y 940-980 (folded umbrella builder, canopy centre placed on painted spot)
  {
    const h = 2.6, W = wp(9785, 958, h + 0.5);
    H.popup(null, null, { node: B.umbrella(H.cardOpts(W[0], W[2]), { r: 2.8, h, c: mix(C.tile, C.ink, 0.28) }), x: W[0], z: W[2] - 0.1, yaw: 0.08, height: 4 });
  }
  // 飲子 card on a short cord from the umbrella's right rim (rim 2.56 out, 1.9 up)
  {
    const W = wp(9785, 958, 3.1);
    H.popup([[-0.47, 0.35], [0.47, 0.35], [0.47, 1.85], [-0.33, 1.85], [-0.33, 2.02], [-0.43, 2.02], [-0.43, 1.85], [-0.47, 1.85]], (P) => { P.fill(shade(C.wood, -0.4)); P.layer(rectAt(0, 0.46, 0.76, 1.28), C.cream); P.draw((k) => { word(k, 0, 1.42, '飲', 0.6); word(k, 0, 0.8, '子', 0.6); }); }, { x: W[0] + 2.95, z: W[2] - 1.0 });
  }
  // long dark awning umbrella X 9320-9500 Y 765-870
  const clothAwn = (P) => { const b = P.box; P.gradient(mix(C.blue, C.ink, 0.66), mix(C.blue, C.ink, 0.78), 0); P.felt(0.55); P.layer(rectAt(0, b.y0 + 0.04, b.w, 0.14), shade(C.ink, 0.05)); P.draw((k) => { k.strokeStyle = rgba(mix(C.blue, C.cream, 0.35), 0.45); k.lineWidth = 0.05; for (let x = b.x0 + 0.4; x < b.x1; x += 0.85) { k.beginPath(); k.moveTo(x, b.y0); k.lineTo(x + 0.1, b.y1); k.stroke(); } }); };
  hipHouse(ROOFS.longAwn, { roofPaint: clothAwn, c: SLATE, backRoofPaint: clothAwn, ridge: false, posts: false, backWall: false, nPosts: 0, height: 4, claim: true });
  {
    // single pole under the oblong awning down to its painted foot (X ~9455 Y ~878)
    const S = makeStruct(...full(9452, 878), 3, { yaw: 0 });
    const Ptop = wp(9445, 826, 1.5), hP = 1.5;
    S.wallL(S.g, Ptop[0] - S.x, 0, Ptop[2] - S.z, 0, 0.18, hP, woodPost(), [0, 0.7]);
    S.finish();
  }
  yield;

  // near willows: their painted feet are cut off by the bottom edge of the sheet, so they stand on that edge (Y 1398),
  // each with a real trunk and a patch of earth and grass under it
  for (const [i, [X, h, r]] of [[8760, 290, 1.65], [8885, 260, 1.6], [9105, 370, 1.55], [9290, 310, 1.55]].entries()) {
    const Y = X > 9000 ? 1458 : 1398;   // the two east ones stand clear in front of the corner roof
    K.earth(X, Y, 40 + i);
    yield* willow(K, X, Y, { seed: 650 + i * 13, height: h, top: Y - h, ratio: r, tone: i % 2 ? 'olive' : 'grey', gap: 0.5, res: 1.3, limbs: 7, burls: [[-1, Y - h * 0.07, 11, 13]], trunk: [[X, Y, 12], [X + (i % 2 ? 7 : -6), Y - h * 0.18, 11], [X + (i % 2 ? 2 : -2), Y - h * 0.36, 10]] });
  }
  // bottom-right roof corners X 10050-10300 Y 1080-1400
  hipHouse({ ...ROOFS.roofBR, x: ROOFS.roofBR.x - 0.62, z: ROOFS.roofBR.z + 3.0 }, { c: BROWN, posts: true, nPosts: 3, backWall: false, sideWalls: true, sidePaint: plasterWall(mix(C.plaster, C.ochre, 0.3)), height: 6 });
  hipHouse({ ...ROOFS.roofBRlow, x: ROOFS.roofBRlow.x - 0.35, z: ROOFS.roofBRlow.z + 1.7 }, { c: DARKT, posts: false, backWall: false, sideWalls: true, height: 5 });
  yield;

  // ---- 14. All figures of people (outdoor on ground, guests already placed in the great house) -------------------------
  const HEAD_L = { stand: [0, 2.96], talk: [0.05, 2.96], walk: [0.06, 2.96], lean: [0.52, 2.84], point: [0.05, 2.96], shout: [0.05, 2.96], offer: [0.35, 2.9], carry: [0, 2.96], sit: [0, 2.41], eat: [0, 2.41], squat: [0, 2.14], sack: [0, 3.0] };
  const castLooks = [
    { top: C.blue, low: C.cream, hat: 'cloth' }, { top: C.ochre, low: C.cream, hat: 'cloth' },
    { top: C.cream, low: C.tile, hat: 'cloth' }, { top: mix(C.blue, C.cream, 0.35), low: C.cream, hat: 'bun' },
    { top: C.blue, low: C.plaster, hat: 'bun' }, { top: shade(C.ochre, 0.08), low: C.cream, hat: 'cloth' },
    { top: C.cream, low: C.ochre, hat: 'cloth' }, { top: shade(C.blue, -0.12), low: C.cream, hat: 'cloth' },
    { top: C.ochre, low: C.blue, hat: 'straw' }, { top: C.blue, low: C.cream, hat: 'cloth' },
  ];
  const castPerson = (act, x, z, scale, yaw, flip, back, i, look = {}) => {
    if (act === 'sack' || !POSE[act]) return K.person(act, { x, z, scale, yaw, solid: 0 }, { flip, back, ...look });
    const set = K.dress(look);
    const pose = POSE[act] || 'fold', idx = (i * 3 + (flip ? 2 : 0) + (back ? 5 : 0)) % castLooks.length, lk = castLooks[idx];
    const key = `${pose}-${idx}-${flip ? 1 : 0}-${back ? 1 : 0}${JSON.stringify(set)}`;
    if (!castCache.has(key)) {
      const [sp, m] = K.stamp('cast-' + key, () => person({ pose, top: lk.top, low: lk.low, hat: lk.hat, long: pose === 'fold' && i % 3 === 0, belt: i % 11 === 5 ? C.red : C.ink, ...set, flip: !!flip, back: !!back }));
      castCache.set(key, [sp, m]);
    }
    const [sp, m] = castCache.get(key);
    return H.popup(sp, null, { materials: m, x, z, scale, yaw, edge: 0.06, solid: 0 });
  };
  const castCache = new Map();
  const fPlaced = [], listenerMeshes = [];
  const outdoor = PEOPLE_DATA.slice(5).filter((p) => !p.house);   // the first five are the guards, drawn in section 3
  for (let i = 0; i < outdoor.length; i++) {
    const p = outdoor[i], yaw = p.foot ? 0 : (rnd() - 0.5) * 0.22, s = p.s || 0.76;
    let x, z;
    if (p.foot) [x, z] = full(p.foot[0], p.foot[1]);
    else {
      const [xh, yc] = HEAD_L[p.act] || [0, 2.96], W = wp(p.u, p.v, yc * s);
      const hx = xh * (p.flip ? -1 : 1); x = W[0] - hx * s * Math.cos(yaw); z = W[2] + hx * s * Math.sin(yaw);
    }
    const offs = [[0, 0], [0.85, 0], [-0.85, 0], [0, 0.95], [0, -0.95], [1.5, 0.7], [-1.5, 0.7], [2.2, 1.1], [-2.2, 1.1], [0, 1.8], [0, -1.8], [2.8, 0]];
    const spot = !p.foot && offs.map(([a, b]) => [x + a, z + b]).find(([cx, cz]) => fPlaced.every(([fx, fz]) => Math.hypot(fx - cx, (fz - cz) * 1.2) > 0.92));
    const [px, pz] = spot || [x, z];
    fPlaced.push([px, pz]); K.claim(px, pz);
    const h = castPerson(p.act, px, pz, s, yaw, p.flip, p.back, i, p.look);
    if (p.life === 'listener' && h && h.pivot) listenerMeshes.push(h);
    if (i % 5 === 4) yield;
  }
  // one listener turns gently toward the storyteller
  const lifeLis = listenerMeshes[0];
  if (lifeLis) {
    const inner = lifeLis.pivot.children[0];
    if (inner) K.onStep((t) => { inner.rotation.y = 0.16 * Math.sin(t * 0.62) * ss(0.75, 1, lifeLis.p); });
  }
  // banner, signs and valance sways (tracked through fold openness so flat pages stay still)
  K.onStep((t) => {
    for (const it of lifeItems) {
      const v = it.base + it.amp * Math.sin(t * it.freq + it.phase) * ss(0.7, 1, it.open());
      if (it.prop === 'rotation.y') it.obj.rotation.y = v; else it.obj.rotation.x = v;
    }
  });

  Object.assign(K.ref, { eastPeople: people.length, eastHinges: fPlaced.length });
}
