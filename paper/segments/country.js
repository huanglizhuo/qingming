// 1 郊野 (X 26200-29587 of source/scroll.png): the misty opening of 清明上河图. Contract: SEGMENTS.md.
//
// BRIEF    Early spring morning in the country: tall slender bare grove trees with crow's nests over thatched huts and
//          a hedge, a farmstead (thatch, a tiled roof behind, a far gable, a post awning with bare tables and benches),
//          an old leaning pollard willow and paler willows, pale mist willows, big crooked bare trees, five charcoal-
//          laden donkeys on the path with a leading boy and a following man, an open plank bridge with a brushwood rail,
//          an empty punt, low sandy banks and rocks along calm wide water, collectors' seals left clear on the page.
// SUBJECT  grove and farm on the left, the donkey train and bridge at the heart; wide open water stays open.
// STOCK    cream cotton cardstock (H.paper), muted layered ink prints, thin dark cut edges, no rims on fold lines.
// PALETTE  page #dbc9a8; weathered straw #ab9874; grey-brown tile #7b7d77 mixed #8c7d66; walls pale ochre mud and wood
//          #855e48; bark dark #5b4333, mid #786351, pale #9f8f79, mist #b8ab95; shrubs grey-olive #8c8868 and dry
//          #8d8768; charcoal #2e2b28; clothes 石青 #7496a3, 赭石 #b0795a, cream #ecdfc2. No red roofs or walls, no smoke,
//          no extra text. Red seals stay on the ground uncovered.
// LENS     shared LIGHT and LENS of kit.js: fov 26, pitch 41, dist 74 at home (heart centre-right, farm left).
// TYPES    houses and gable huts: box folds (boxFold) with thatch/tile roofs; awning, bridge, rack: open constructions
//          on posts (posts upright in the group plane, decks/roofs hinged from flat to level); punt: folded boat
//          volume; bare trees: alpha-cut crab-claw branch cards (imageCard, fitted crowns); willows: puff-brush
//          cards of short strokes on limbs; people, donkeys, bushes, rocks, jars, benches: cards facing camera; banks: H.stack
//          of nested low cards stepped in value.
// LIFE     donkeys nod their heads on neck creases, the empty punt rocks on the pond, two crows glide in slow circles
//          over the grove. All through K.onStep on the harness clock and folding with their hinges.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { boxFold, makeCard, imageCard } from 'papercraft/lib/paperkit-3d.js';
import { C, dining, person } from '../pieces.js';
import { TURN, full, SHORE } from '../kit.js';
import { willow, willowCrown, catmull, sheetCanvas, bezPts, inkStroke } from '../lib/willow.js';

const { shade, mix, rgba } = P2;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rectAt = (cx, y0, w, h) => P2.shape.rect(w, h).map(([a, b]) => [a + cx, b + y0]);
const LEVEL = -TURN, GY = -Math.PI / 2 - TURN;
const oval = (x, y, rx, ry, n = 12) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
const batchEll = (g, list) => { g.beginPath(); for (const [x, y, rx, ry] of list) { g.moveTo(x + rx, y); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); } g.fill(); };
const polyFill = (g, pts) => { g.beginPath(); polyPath(g, pts); g.fill(); };
const polyPath = (g, pts) => { g.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) g.lineTo(x, y); g.closePath(); };
const rectFill = (g, x, y, w, h) => { g.beginPath(); g.rect(x, y, w, h); g.fill(); };

// tapered curved limb polygon appended to current path, with rounded caps at both ends (one fill per batch)
const limbPath = (g, x0, y0, cx, cy, x1, y1, w0, w1, n = 8) => {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, mt = 1 - t, x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1, y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
    const dx = 2 * mt * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * mt * (cy - y0) + 2 * t * (y1 - cy), dl = Math.hypot(dx, dy) || 1, hw = (w0 + (w1 - w0) * t) / 2;
    L.push([x - dy / dl * hw, y + dx / dl * hw]); R.push([x + dy / dl * hw, y - dx / dl * hw]);
  }
  let pts = [...L, ...R.reverse()];
  let area = 0; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; area += ax * by - bx * ay; }
  if (area < 0) pts = pts.slice().reverse();
  g.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) g.lineTo(x, y);
  g.closePath();
  const r0 = w0 / 2, r1 = w1 / 2;
  g.moveTo(x0 + r0, y0); g.arc(x0, y0, r0, 0, Math.PI * 2, false);
  g.moveTo(x1 + r1, y1); g.arc(x1, y1, r1, 0, Math.PI * 2, false);
};
const limbDraw = (g, ink, args, col) => { g.fillStyle = ink(col); P2.fillLimb(g, ...args); };
const batchLimbs = (g, ink, list, col) => { g.fillStyle = ink(col); g.beginPath(); for (const b of list) limbPath(g, ...b); g.fill(); };
const STRAW = mix(C.straw, '#8f7d62', 0.58), STRAW_PALE = mix(C.straw, '#b3a17d', 0.52);
const TILE_BROWN = mix(C.tile, '#8d7d66', 0.38);
// ---- trees: ink printed on canvas and cut by alpha (as village.js does), so only the ink is paper ----------------
const btRng = (seed) => P2.rng(seed * 977 + 5);
const TREE_U = 1 / 35;                                            // world units per painted px
/** tapered ink stroke along [[x, y, width]] */
function ink(g, pts, col) {
  g.strokeStyle = col; g.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) { g.lineWidth = Math.max(1.3, (pts[i - 1][2] + pts[i][2]) / 2); g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke(); }
}
/** a standing alpha-cut card: box in painted px (y up from the foot); returns { node, height } */
function sheetCard(H, box, draw, k = 1.5, opts = {}) {
  const [x0, x1, y0, y1] = box, u = TREE_U;
  const ic = imageCard(sheetCanvas(box, Math.min(k, 1500 / Math.max(x1 - x0, y1 - y0)), draw), { height: (y1 - y0) * u, paper: H.paper, thickness: 0.05, back: 'mirror', edgeColor: '#4a4238', alphaTest: 0.3, contact: 0.08, tooth: 0.4, maxPx: 1600, rim: 0, ...opts });
  ic.position.set((x0 + x1) / 2 * u, y0 * u, 0);
  const node = new H.THREE.Group(); node.add(ic);
  return { node, height: y1 * u };
}
const boundsOf = (pts, pad) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return [Math.min(...xs) - pad, Math.max(...xs) + pad, -10, Math.max(...ys) + pad]; };

/** one flat cluster of short upward twigs at (x, y), r wide either side */
function twigCluster(g, r, x, y, rx, col) {
  rx *= 1.2;
  for (const s of [-1, 1, -0.6, 0.6]) {
    const lift = Math.abs(s) < 1 ? 0.3 : 0, p = [[x, y, 4.4], [x + s * rx * 0.45, y + rx * (r() * 0.22 - 0.04 + lift * 0.6), 3], [x + s * rx * (0.8 + r() * 0.35), y + rx * (r() * 0.3 - 0.1 + lift), 1.5]];
    ink(g, p, col);
    for (const [px, py] of [p[1], p[2], [(x + p[1][0]) / 2, (y + p[1][1]) / 2]]) {
      const a = 1.57 - s * (0.1 + r() * 0.8), L = 7 + r() * rx * 0.3, mx = px + Math.cos(a) * L * 0.6, my = py + Math.sin(a) * L * 0.6;
      ink(g, [[px, py, 3], [mx, my, 2.1], [mx + Math.cos(a - s * 0.9) * L * 0.55, my + Math.sin(a - s * 0.9) * L * 0.55, 1.2]], col);
      if (r() < 0.6) ink(g, [[mx, my, 1.6], [mx + Math.cos(a + s * 0.8) * L * 0.45, my + Math.sin(a + s * 0.8) * L * 0.45, 1.2]], col);
    }
  }
}
/**
 * A bare tree. lines: [[x, y, width], ...] trunk and limbs, clusters: [x, y, half width], both in painted px with y up
 * from the foot. Each cluster hangs on a thin branch from the nearest limb.
 */
function bareDraw(g, { lines, clusters, stump = null, nest = null }, tone, seed) {
  const r = btRng(seed), sm = lines.map((l) => catmull(l));
  const [fx, , fw] = lines[0][0];
  sm[0] = sm[0].filter((pt) => pt[1] > fw * 0.55);                    // the trunk stops in the flare, not at the card's edge
  sm[0].unshift([fx, fw * 0.55, fw]);
  let i0 = 0; while (i0 < sm[0].length - 1 && sm[0][i0][1] < fw * 1.5) i0++;
  const [hx, hy] = sm[0][i0];                                          // the flare leaves the trunk itself
  for (const [side, len, up] of [[-1, 2, 1], [1, 1.8, 0], [-0.45, 1.1, -4], [0.5, 2.4, 2]]) {
    ink(g, catmull([[hx, hy, fw * 0.45], [fx + side * fw * 0.55, fw * 0.95, fw * 0.4], [fx + side * fw * len * 0.7, fw * 0.45 + up, fw * 0.26], [fx + side * fw * len, up, 2]]), tone.bark);
  }
  for (let i = 0; i < 26; i++) {                                      // low tuft gripping the foot
    const x = fx + (r() - 0.5) * fw * 4.2, y = -5 + r() * 5;
    ink(g, [[x, y, 3.4], [x + (r() - 0.5) * 12, y + 4 + r() * 12, 1.3]], i % 3 ? '#5c5138' : '#3f382a');
  }
  for (const l of sm) {
    let run = 10;
    for (let i = 1; i < l.length; i++) {                              // thorny short twigs along the limbs
      const [x, y, w] = l[i];
      run += Math.hypot(x - l[i - 1][0], y - l[i - 1][1]);
      if (run < 26 || w > 16) continue;
      run = r() * 10;
      const a = 1.57 + (r() - 0.5) * 2.2, L = 8 + r() * 12, mx = x + Math.cos(a) * L, my = y + Math.sin(a) * L;
      ink(g, [[x, y, 4], [mx, my, 2.3], [mx + (r() - 0.5) * 12, my + 3 + r() * 6, 1.2]], tone.twig);
    }
  }
  for (const [x, y, rx = 28] of clusters) {
    let best = null, bd = 1e9;
    for (const l of sm) for (const p of l) { if (p[2] > 18) continue; const d = Math.hypot(p[0] - x, (p[1] - (y - 10)) * 1.3); if (d < bd) { bd = d; best = p; } }
    if (best && bd < 120) {
      const [bx, by, bw] = best, mx = (bx + x) / 2 + (r() - 0.5) * bd * 0.3, my = (by + y) / 2 + bd * 0.16 + (r() - 0.5) * 8;
      ink(g, catmull([[bx, by, Math.min(6.5, bw)], [mx, my, 4.2], [x, y, 2.6]], 4), tone.twig);
    }
    twigCluster(g, r, x, y, rx, tone.twig);
  }
  for (const l of sm) ink(g, l, l[0][2] > 14 ? tone.bark : tone.limb);
  for (const l of sm) {                                               // knots and worn bark on the thick wood
    for (let i = 1; i < l.length; i++) {
      const [x, y, w] = l[i];
      if (w < 16) continue;
      if (r() < 0.35) { const s = r() < 0.5 ? -1 : 1; g.fillStyle = tone.bark; g.beginPath(); g.ellipse(x + s * w * 0.42, y, w * 0.2 + r() * 2, w * 0.26 + r() * 3, 0, 0, 6.29); g.fill(); }
      if (r() < 0.7) ink(g, [[x + (r() - 0.5) * w * 0.55, y, 2.4], [x + (r() - 0.5) * w * 0.55, y + 8 + r() * 14, 2.2]], tone.pale);
    }
  }
  if (stump) {                                                        // the broken stump: thick, splintered top
    const [a, b] = stump, mid = [(a[0] + b[0]) / 2 + 3, (a[1] + b[1]) / 2];
    ink(g, [[...a, 30], [...mid, 20], [...b, 17]], tone.limb);
    ink(g, [[...mid, 7], [...b, 8]], '#8d8470');
    for (const [dx, up] of [[-8, 30], [-2, 9], [4, 20], [9, 5]]) ink(g, [[b[0] + dx * 0.7, b[1] - 4, 9], [b[0] + dx, b[1] + up, 2.2]], tone.limb);
    for (let i = 0; i < 9; i++) { const t = r(), x = a[0] + (b[0] - a[0]) * t + (r() - 0.5) * 16, y = a[1] + (b[1] - a[1]) * t; ink(g, [[x, y, 3], [x + (r() - 0.5) * 6, y + 6 + r() * 10, 2.2]], tone.bark); }
  }
  if (nest) {
    const [x, y] = nest; g.fillStyle = '#2e2a26'; g.beginPath(); g.ellipse(x, y, 14, 9, 0, 0, 6.29); g.fill();
    for (let i = 0; i < 14; i++) { const a = i * 0.45; ink(g, [[x + Math.cos(a) * 8, y + Math.sin(a) * 5, 2.2], [x + Math.cos(a) * 21, y + Math.sin(a) * 12, 2.1]], '#38332d'); }
  }
}
const BARE_TONES = {                                                  // grey-black ink, paler further back
  ink:  { bark: '#605848', limb: '#574f41', twig: '#5b5345', pale: '#857c6a' },
  mid:  { bark: '#6c665b', limb: '#645f55', twig: '#6a645a', pale: '#9a9282' },
  pale: { bark: '#928b7c', limb: '#8c8577', twig: '#948d7e', pale: '#b0a896' },
};
/** tree traced on a 2x crop of the painting: origin = [X0, Y0] of the crop, foot [X, Y]; lines in crop px, widths crop px */
function traced({ origin: [X0, Y0], k = 2, foot: [fx, fy], lines, clusters, stump, nest }) {
  const p = ([cx, cy]) => [X0 + cx / k - fx, fy - (Y0 + cy / k)];
  return { lines: lines.map((l) => l.map(([cx, cy, w]) => [...p([cx, cy]), w / k])), clusters: clusters.map(([cx, cy, w = 56]) => [...p([cx, cy]), w / k]), stump: stump && stump.map(p), nest: nest && p(nest) };
}
function bareCardOf(H, tree, tone, seed) {
  const dy = -tree.lines[0][0][1], up = (pt) => pt && [pt[0], pt[1] + dy, ...pt.slice(2)];   // trunk base on the ground
  tree = { lines: tree.lines.map((l) => l.map(up)), clusters: tree.clusters.map(up), stump: tree.stump && tree.stump.map(up), nest: up(tree.nest) };
  const box = boundsOf([...tree.lines.flat(), ...tree.clusters, ...(tree.stump || [])], 55);
  return sheetCard(H, box, (g) => bareDraw(g, tree, BARE_TONES[tone], seed));
}

// the five large trees and the pale tall one, each traced from the painting
const HERO = {
  A: { origin: [27900, 180], foot: [28140, 870], lines: [
    [[505,1415,58],[545,1340,46],[610,1210,40],[635,1100,36],[620,1000,30],[570,880,24],[520,790,20],[470,700,17],[415,610,14],[370,520,11],[300,470,8],[200,480,5],[140,450,4]],
    [[590,930,18],[515,875,13],[420,845,11],[330,835,8],[250,860,6],[175,885,4]],
    [[490,745,14],[475,650,10],[485,560,8],[440,460,6],[370,385,4],[300,320,3]],
    [[420,610,10],[330,620,7],[250,600,5],[190,530,3]] ],
    clusters: [[180,490],[130,440],[250,415],[300,325],[360,385],[440,455],[165,880,70],[255,850],[330,775],[330,905],[255,895],[420,830],[300,620],[195,525],[400,700],[480,560]] },
  B: { origin: [27900, 180], foot: [28210, 940], lines: [
    [[640,1530,60],[735,1420,48],[790,1320,40],[778,1200,38],[785,1085,36],[835,995,30],[900,945,26],[962,890,22],[1015,800,18],[1025,660,14],[1050,500,12],[1050,360,9],[1030,250,7],[1000,180,5],[950,120,3]],
    [[790,1085,22],[735,975,17],[695,860,14],[690,725,11],[700,600,8],[680,505,6],[640,420,4]],
    [[850,975,14],[790,865,11],[750,790,9],[655,755,7],[565,720,5],[500,690,3]],
    [[1035,600,9],[950,520,7],[870,480,5],[800,490,3]] ],
    clusters: [[945,115],[895,75],[1005,180],[640,415],[690,480],[560,715],[500,690],[505,630],[600,600],[710,600],[760,800],[800,490],[875,780],[1090,330]] },
  C: { origin: [27900, 180], foot: [28215, 918], lines: [
    [[950,1425,40],[945,1250,26],[945,1080,23],[955,900,21],[975,700,19],[992,500,16],[982,335,13],[958,200,9],[920,130,6],[865,90,3]],
    [[988,500,11],[900,385,9],[800,345,7],[700,330,6],[610,370,4],[560,435,3]],
    [[982,335,10],[1080,255,8],[1145,150,6],[1190,90,4],[1225,50,3]],
    [[992,520,9],[1075,470,7],[1180,430,5],[1240,380,3]],
    [[975,690,10],[880,610,7],[840,520,5],[780,455,3]] ],
    clusters: [[860,90],[1000,75],[1190,90],[1225,50],[1150,150],[1085,250],[1240,380],[1180,432],[1095,405],[700,325],[600,352],[560,435],[780,290],[885,285],[780,450],[1050,135]] },
  D: { origin: [28430, 240], foot: [29020, 748], lines: [
    [[800,1100,56],[766,1035,44],[735,940,40],[724,840,40],[702,760,34],[645,722,30],[606,690,28],[588,620,23],[545,545,20],[500,490,18],[452,432,14],[402,382,12],[338,335,10],[300,280,7],[250,230,5],[180,225,3]],
    [[590,640,18],[555,505,16],[600,445,15],[652,380,13],[702,330,11],[782,298,8],[832,238,6],[862,170,4]],
    [[600,690,14],[540,595,12],[460,560,9],[375,570,7],[300,600,5],[225,570,3]],
    [[452,432,12],[360,392,9],[282,420,8],[200,500,6],[140,560,4],[90,620,3]],
    [[500,490,13],[512,380,12],[498,250,9],[466,150,7],[420,100,5],[368,68,3]],
    [[652,380,9],[762,398,8],[842,442,6],[890,505,4]],
    [[782,298,8],[900,322,6],[980,300,4],[1065,335,3]],
    [[648,722,14],[668,640,10],[720,590,7],[805,570,4]] ],
    clusters: [[395,70],[480,110],[565,90],[350,250],[200,225],[150,300],[80,420],[90,610],[145,555],[230,470],[320,430],[300,600],[420,600],[430,520],[545,300],[600,210],[775,170],[855,180],[935,160],[805,275],[945,300],[1060,320],[1015,380],[880,425],[895,500],[780,420],[700,560],[805,565],[720,245],[625,330],[245,345]] },
  E: { origin: [28940, 150], foot: [29210, 730], lines: [
    [[560,1170,58],[530,1105,50],[492,1040,44],[492,965,42]],
    [[492,965,32],[530,865,28],[556,798,24],[540,740,19],[570,645,16],[575,570,14],[522,500,9],[492,420,6],[450,378,4]],
    [[500,968,30],[580,900,28],[650,830,24],[690,760,22],[702,700,19],[742,650,18],[802,620,15],[862,560,13],[900,532,11],[962,502,9],[1060,490,7],[1140,500,5],[1215,478,3]],
    [[892,540,10],[902,452,8],[890,382,6],[870,320,5],[830,298,3]],
    [[576,572,10],[620,520,8],[692,480,5],[745,470,3]],
    [[690,765,13],[640,650,9],[590,560,6],[545,520,3]],
    [[590,1055,11],[642,992,8],[722,968,5],[795,940,3]] ],
    stump: [[466,995], [412,894]],
    clusters: [[450,370],[500,420],[470,605],[465,720],[505,735],[625,450],[692,480],[752,490],[860,295],[935,355],[990,375],[905,440],[825,305],[1100,478],[1195,450],[1190,522],[1080,558],[800,945],[820,890],[700,965],[560,475],[765,665]] },
  F: { origin: [28940, 150], foot: [29110, 650], lines: [
    [[340,1000,40],[380,900,32],[402,780,28],[405,640,26],[382,520,28],[370,420,24],[376,300,19],[352,232,14],[312,192,9],[250,175,7],[170,192,5],[100,222,3]],
    [[376,300,16],[386,200,12],[390,130,9],[380,72,5],[370,40,3]],
    [[380,352,9],[450,312,6],[522,290,3]] ],
    clusters: [[85,232],[150,180],[232,148],[300,100],[340,50],[420,48],[500,55],[440,130],[455,300],[520,290],[300,320],[75,270],[200,250],[400,350]] },
};

// the grove: five dark trunks in front, traced; open, slim, the farm shows between them
const G = (foot, lines, clusters, nest) => ({ origin: [26150, 100], k: 1.2, foot, lines, clusters: clusters.map(([x, y]) => [x, y, 30]), nest });
const GROVE_FRONT = [
  G([26205, 642], [[[125,650,17],[112,540,13],[95,450,11],[55,350,9],[30,290,6],[8,255,3]], [[80,410,8],[95,310,6],[140,250,4],[185,235,2.5]], [[55,345,6],[60,250,5],[100,180,3],[150,150,2.5]]],
    [[20,255],[65,285],[190,230],[150,150],[105,175],[125,245]]),
  G([26515, 750], [[[438,750,19],[446,640,14],[436,520,12],[432,400,10],[412,300,8],[382,230,6],[345,185,3]], [[432,420,8],[470,330,6],[500,260,5],[480,200,3]], [[415,310,6],[340,270,4],[280,285,2.5]], [[500,265,4],[560,220,3],[610,215,2.5]]],
    [[345,180],[380,200],[280,285],[318,262],[480,198],[520,240],[605,213],[455,290]], [350,190]),
  G([26600, 752], [[[540,766,20],[590,668,16],[660,562,14],[732,492,11],[830,458,8],[942,474,6],[1060,552,3]], [[732,492,9],[768,396,7],[792,304,5],[858,232,3]], [[660,562,7],[724,604,5],[812,594,4],[894,618,2.5]], [[830,458,5],[900,392,3],[968,372,2.5]]],
    [[1060,552],[1000,510],[940,474],[858,232],[820,260],[780,330],[894,618],[815,594],[968,372],[905,390],[640,520]], [800,350]),
  G([27105, 752], [[[1195,760,20],[1172,620,15],[1166,500,13],[1138,390,11],[1095,310,8],[1055,240,6],[990,215,3]], [[1140,395,8],[1180,300,6],[1180,220,4],[1135,160,3]], [[1100,315,5],[1030,300,3],[960,285,2.5]], [[1165,500,6],[1240,430,4],[1300,410,2.5]]],
    [[990,215],[1030,190],[960,285],[1005,265],[1135,158],[1185,190],[1075,215],[1300,408],[1250,385]], [1082,236]),
  G([27195, 788], [[[1275,740,17],[1310,640,13],[1325,520,11],[1330,380,9],[1322,260,7],[1328,180,5],[1300,125,2.5]], [[1328,390,7],[1385,330,5],[1470,300,4],[1545,310,2.5]], [[1324,270,6],[1380,200,4],[1470,180,2.5]], [[1328,330,5],[1260,260,3],[1220,230,2.5]]],
    [[1298,122],[1350,135],[1470,178],[1420,185],[1545,305],[1490,290],[1225,228],[1400,330]], [1310,135]),
];
/** the thinner trees behind: a slim trunk, three level limbs at different heights */
const GROVE_BACK = [ // [foot x, foot y, height, lean, tone]
  [26396, 590, 500, 14, 'mid'], [26440, 566, 440, -10, 'pale'], [26700, 582, 530, -16, 'mid'], [26872, 590, 470, 12, 'pale'],
  [26300, 620, 380, -12, 'pale'], [26535, 572, 560, 8, 'pale'], [26612, 560, 420, 18, 'mid'], [26790, 556, 500, -6, 'pale'], [27150, 566, 520, 10, 'pale'],
  [26940, 680, 450, 20, 'pale'], [27040, 712, 540, -8, 'mid'], [27282, 598, 480, -22, 'pale'] ];
function slimTree(height, lean, seed) {
  const r = btRng(seed), at = (t) => [lean * t * t * 3 + Math.sin(t * 7 + seed) * 7, height * t];
  const lines = [[0, 0.22, 0.45, 0.68, 0.86, 1].map((t) => [...at(t), 13 * (1 - t) + 2])], clusters = [[...at(1), 30]];
  [0.55, 0.7, 0.84].forEach((t, i) => {
    const s = (i + seed) % 2 ? 1 : -1, [x, y] = at(t), L = 55 + r() * 60;
    const end = [x + s * L, y + 26 + r() * 34];
    lines.push([[x, y, 6 - i], [x + s * L * 0.45, y + 26 + r() * 10, 3.6], [...end, 2.2]]);
    clusters.push([...end, 28], [x + s * L * 0.5, y + 42, 20]);
  });
  return { lines, clusters };
}

/** far grove: a tall slender straight trunk and a rounded crown in the fine-twig print of the willows */
const MIST_TONES = [['#554d3b', '#6b6450', '#7e7762'], ['#7d7663', '#8f8874', '#a09984']]; // [limb, shoot, twig]: near, back row
function mistWillowDraw(g, h, seed, cols) {
  const r = btRng(seed), tx = (r() - 0.5) * h * 0.07, ty = h * 0.6;
  inkStroke(g, [[0, 0], [tx * 0.3, ty * 0.5], [tx, ty]], h * 0.03, h * 0.02, cols[0]);
  const s = seed % 2 ? 1 : -1, bx = tx + s * h * 0.13, by = h * (0.6 + r() * 0.06);
  inkStroke(g, [[tx * 0.6, h * 0.42], [bx - s * h * 0.04, h * 0.51], [bx, by]], h * 0.016, h * 0.01, cols[0]);
  willowCrown(g, r, bx, by, h * 0.19, h * 0.24, cols, 0.55, 5);
  willowCrown(g, r, tx, ty, h * 0.29, h * 0.37, cols, 0.65, 8);
}
/** radiating fine shoots from a limb end */
function shoots(g, r, x, y, R, a0, a1, n, col, lw) {
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * (i + r()) / n, L = R * (0.6 + r() * 0.5);
    ink(g, [[x, y, lw * 1.2], [x + Math.cos(a) * L * 0.55, y + Math.sin(a) * L * 0.55, lw], [x + Math.cos(a) * L, y + Math.sin(a) * L - L * 0.06, lw]], col);
  }
}
// [X, foot y, top y, drawing]
const MW_SPOTS = [ // [X, foot y, top y, drawing 0..5]
  [27860, 566, 156, 0], [27942, 558, 140, 1], [28028, 552, 168, 2], [28118, 540, 144, 3], [28210, 528, 170, 4], [28308, 516, 158, 5],
  [27990, 585, 185, 3], [28162, 570, 192, 0],
  [28618, 530, 150, 4],   // the one faint tree apart; nothing more is painted east of it
];

const BLD_DEFS = [
  { id: 'hutFar', X: 26262, Y: 566, w: 4.4, d: 2.4, yawOff: 0.22 },
  { id: 'hutLow', X: 26366, Y: 694, w: 5.4, d: 2.9, yawOff: -0.42 },
  { id: 'hutTall', X: 26668, Y: 648, w: 6.0, d: 3.2, yawOff: -0.52 },
  { id: 'gableFar', X: 27368, Y: 486, w: 4.8, d: 2.6, yawOff: 0.2 },
  { id: 'tiled', X: 27446, Y: 578, w: 8.0, d: 3.3, yawOff: 0.3 },
  { id: 'farm', X: 27262, Y: 700, w: 8.8, d: 3.5, yawOff: -0.34 },
  { id: 'awning', X: 27606, Y: 692, w: 4.8, d: 2.5, yawOff: 0.08 },
];

// clone a Group/Mesh tree sharing geometry, materials and customDepthMaterial (three's Mesh.copy drops customDepthMaterial)
function cloneCardTree(src) {
  const c = new src.constructor();
  c.copy(src, false);
  if (src.customDepthMaterial) c.customDepthMaterial = src.customDepthMaterial;
  for (const ch of src.children) c.add(cloneCardTree(ch));
  return c;
}

// Loose shrub clump: ~26 small irregular foliage tufts scattered in a low dome (no nested concentric rows).
function bushCard(k, dry = false) {
  const r = P2.rng(551 + k * 19 + (dry ? 101 : 0));
  const base = dry ? '#8f8969' : '#8a8b68', midC = dry ? '#a29a7a' : '#9b9c78', hi = dry ? '#b6ad8c' : '#b2b08a', dark = dry ? '#6e694f' : '#6b6f51';
  const tufts = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI + (r() - 0.5) * 0.2, rad = Math.sqrt(r()) * 1.35;
    const x = Math.cos(a) * rad * 1.05, y = 0.25 + Math.sin(a) * rad * 1.05 + (r() - 0.5) * 0.25, rx = 0.3 + r() * 0.22, ry = 0.26 + r() * 0.2;
    tufts.push([x, Math.max(ry * 1.1 + 0.08, Math.min(2.25 - ry, y)), rx, ry]);
  }
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(base); rectFill(g, -1.3, 0, 2.6, 0.45);
    g.fillStyle = ink(dark); batchEll(g, tufts.map(([x, y, rx, ry]) => [x + 0.05, y - 0.06, rx * 1.05, ry * 1.02]));
    g.fillStyle = ink(base); batchEll(g, tufts.map(([x, y, rx, ry]) => [x, y, rx, ry]));
    g.fillStyle = ink(midC); batchEll(g, tufts.filter((_, i) => i % 3 !== 0).map(([x, y, rx, ry]) => [x - 0.04, y + 0.08, rx * 0.68, ry * 0.64]));
    g.fillStyle = ink(hi, 'print'); batchEll(g, tufts.filter((_, i) => i % 4 === 0).map(([x, y, rx]) => [x - 0.06, y + 0.14, rx * 0.4, 0.12]));
    g.strokeStyle = ink(dark, 'print'); g.lineWidth = 0.04; g.beginPath();
    for (let i = 0; i < 14; i++) { const x = -1.3 + i * 2.6 / 13; g.moveTo(x * 0.5, 0.04); g.lineTo(x + ((i % 3) - 1) * 0.2, 1.1 + (i % 4) * 0.25); }
    g.stroke();
  }, { w: 4.8, h: 3.0, res: 52, simplify: 0.85, layer: { lip: 0, rim: 0, shadow: 0.35, depth: 0.5 }, name: 'bush' });
}

/** alpha-cut card drawn in world units (box [x0, x1, y0, y1], y up): no die-cut outline, only the drawing is paper */
function unitCard(H, box, draw, k = 150, opts = {}) {
  const [x0, x1, y0, y1] = box;
  const ic = imageCard(sheetCanvas(box, Math.min(k, 1400 / (x1 - x0)), draw), { height: y1 - y0, paper: H.paper, thickness: 0.05, back: 'mirror', edgeColor: '#6a5a42', alphaTest: 0.3, contact: 0.08, tooth: 0.4, maxPx: 1400, rim: 0, ...opts });
  ic.position.set((x0 + x1) / 2, y0, 0);
  const g = new H.THREE.Group(); g.add(ic);
  return g;
}
const stroke = (g, pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const blob = (g, x, y, rx, ry, col, rot = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 6.2832); g.fill(); };

// pack donkeys: three gaits and loads; head low, on its own card so it can nod
const DONKEY_HEAD_Y = [-0.2, -0.45, 0.02];
const DONKEY_LEGS = [ // [hip x, knee x, knee y, hoof x, hoof y, far side]
  [[-0.72, -0.98, 0.56, -1.0, 0.06, 1], [0.52, 0.78, 0.6, 0.98, 0.1, 1], [-0.6, -0.42, 0.55, -0.4, 0.04, 0], [0.62, 0.55, 0.55, 0.42, 0.04, 0]],
  [[-0.66, -0.5, 0.55, -0.34, 0.04, 1], [0.6, 0.5, 0.55, 0.3, 0.06, 1], [-0.7, -0.9, 0.56, -0.98, 0.05, 0], [0.54, 0.7, 0.55, 0.8, 0.04, 0]],
  [[-0.7, -0.84, 0.55, -0.82, 0.05, 1], [0.56, 0.6, 0.55, 0.58, 0.04, 1], [-0.58, -0.5, 0.55, -0.62, 0.04, 0], [0.64, 1.0, 0.78, 0.92, 0.36, 0]],
];
function donkeyDraw(g, k) {
  const r = btRng(50 + k), c = ['#7d766c', '#6e675f', '#8a8175'][k], d = '#4f4941';
  const leg = ([x, kx, ky, hx, hy, far]) => { const col = far ? d : c; stroke(g, [[x, 1.05], [kx, ky]], 0.17, col); stroke(g, [[kx, ky], [hx, hy]], 0.11, col); blob(g, hx + 0.03, hy, 0.09, 0.055, '#34302b'); };
  DONKEY_LEGS[k].filter((l) => l[5]).forEach(leg);
  stroke(g, [[-0.95, 1.3], [-1.2, 1.05], [-1.18, 0.7]], 0.07, d); blob(g, -1.18, 0.64, 0.07, 0.14, d);
  blob(g, -0.08, 1.14, 0.98, 0.42, c); blob(g, -0.66, 1.17, 0.44, 0.42, c); blob(g, -0.05, 0.9, 0.62, 0.14, '#a99f8f');
  DONKEY_LEGS[k].filter((l) => !l[5]).forEach(leg);
  stroke(g, [[0.66, 1.24], [0.9, 1.3 + DONKEY_HEAD_Y[k] * 0.3]], 0.38, c);
  if (k === 1) {                                        // two charcoal baskets
    for (const [bx, by] of [[-0.46, 1.6], [0.28, 1.54]]) {
      g.fillStyle = '#3f3931'; g.beginPath(); g.moveTo(bx - 0.36, by + 0.44); g.lineTo(bx + 0.36, by + 0.44); g.lineTo(bx + 0.27, by - 0.36); g.lineTo(bx - 0.27, by - 0.36); g.fill();
      for (let i = -3; i <= 3; i++) { stroke(g, [[bx + i * 0.1, by + 0.42], [bx + i * 0.075, by - 0.33]], 0.03, '#776a55'); if (i < 3) stroke(g, [[bx - 0.33, by + i * 0.13], [bx + 0.33, by + i * 0.13 + 0.02]], 0.028, '#231f1b'); }
      for (let i = 0; i < 16; i++) blob(g, bx + (r() - 0.5) * 0.6, by + 0.46 + r() * 0.2, 0.06 + r() * 0.06, 0.05 + r() * 0.05, r() < 0.8 ? '#26221f' : '#55504a', r() * 3);
    }
  } else {                                              // a heap of dark brushwood
    const ry = k ? 0.42 : 0.52;
    blob(g, -0.1, 1.82, 0.62, ry * 0.7, '#3c3329');
    for (let i = 0; i < 150; i++) {
      const a = r() * 6.28, q = Math.sqrt(r()), x = -0.1 + Math.cos(a) * q * 0.72, y = 1.84 + Math.sin(a) * q * ry, t = (r() - 0.5) * 1.1, L = 0.18 + r() * 0.28;
      stroke(g, [[x - Math.cos(t) * L, y - Math.sin(t) * L * 0.7], [x, y + 0.03], [x + Math.cos(t) * L, y + Math.sin(t) * L * 0.7]], 0.022 + r() * 0.02, i % 11 === 0 ? '#bba983' : i % 3 ? '#362e25' : '#645642');
    }
  }
  for (const x of [-0.5, 0.34]) stroke(g, [[x, 2.02], [x + 0.03, 0.92]], 0.04, '#a58d63');
}
function donkeyHeadDraw(g, k) {                         // origin at the neck pivot
  const y = DONKEY_HEAD_Y[k], c = ['#7d766c', '#6e675f', '#8a8175'][k];
  stroke(g, [[-0.06, 0.02], [0.3, y + 0.12]], 0.28, c);
  blob(g, 0.46, y + 0.04, 0.3, 0.17, c, -0.65); blob(g, 0.62, y - 0.1, 0.13, 0.11, '#cfc4ae', -0.65);
  for (const [dx, t] of [[0.22, 0.3], [0.36, -0.05]]) stroke(g, [[dx, y + 0.2], [dx - t * 0.35, y + 0.55]], 0.085, '#4f4941');
  blob(g, 0.44, y + 0.11, 0.035, 0.035, '#1d1a17');
  stroke(g, [[0.3, y + 0.04], [0.62, y - 0.02]], 0.03, '#6e3a2c');
  stroke(g, [[-0.14, 0.14], [0.16, y + 0.34]], 0.07, '#3d3832');
}

/** low earth wave: a dark uneven tufted crest, the print thinning to nothing below (a blended card, no lower edge) */
function bankDraw(g, w, h, seed) {
  const r = btRng(seed), n = 44, ph = r() * 6, skew = 0.6 + r() * 0.9;
  const line = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, e = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, skew))), 0.7); return [u * w - w / 2, h * e * (0.66 + 0.24 * Math.sin(u * 9 + ph) + 0.16 * r()) + 0.05]; });
  for (let i = 0; i < n; i++) {                                       // columns, each fading from its own crest
    const [x, y] = line[i], [x2, y2] = line[i + 1], end = Math.min(1, Math.min(i + 0.5, n - i - 0.5) / 9);
    const grad = g.createLinearGradient(0, (y + y2) / 2, 0, 0);
    grad.addColorStop(0, `rgba(88,66,36,${end})`); grad.addColorStop(0.55, `rgba(120,94,54,${0.65 * end})`); grad.addColorStop(1, 'rgba(160,132,84,0)');
    g.fillStyle = grad; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y); g.lineTo(x2 + 0.012, y2); g.lineTo(x2 + 0.012, 0); g.fill();
  }
  for (let i = 3; i < n - 3; i++) {
    const [x, y] = line[i];
    if (r() < 0.55) stroke(g, [[x, y - 0.05], [line[i + 1][0], line[i + 1][1] - 0.04]], 0.05 + r() * 0.13, r() < 0.5 ? '#5a492e' : '#75603c');
    if (r() < 0.3) for (let k = 0, m = 2 + r() * 5; k < m; k++) { const bx = x + (r() - 0.5) * 0.3; stroke(g, [[bx, y - 0.1], [bx + (r() - 0.5) * 0.22, y + 0.06 + r() * 0.28]], 0.03 + r() * 0.025, '#4c3f29'); }
    if (r() < 0.5) stroke(g, [[x, y * (0.45 + 0.3 * r())], [x + 0.1 + r() * 0.35, y * (0.4 + 0.3 * r())]], 0.025 + r() * 0.03, 'rgba(96,76,44,0.7)');
  }
}
function bankNode(H, w, h, seed) { // a bare printed plane, not a card: no cut edge or back layer to draw an outline
  const T = H.THREE, map = new T.CanvasTexture(sheetCanvas([-w / 2, w / 2, 0, h * 1.35], Math.min(70, 1400 / w), (c) => bankDraw(c, w, h, seed)));
  map.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(new T.PlaneGeometry(w, h * 1.35), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide, roughness: 1 }));
  m.position.y = h * 0.675; m.receiveShadow = true;
  const node = new T.Group(); node.add(m);
  return node;
}

/** thatch roof slope: rounded shaggy outline, eave ends hanging down (frame of boxFold's slope card) */
function thatchOutline(half, y0, y1, seed) {
  const r = btRng(seed), pts = [[-half - 0.28, y0 - 0.16]];
  for (let x = -half + 0.05, i = 0; x < half; x += 0.2, i++) { const end = Math.pow(Math.abs(x) / half, 4); pts.push([x, y0 + 0.14 - end * 0.2 - (i % 2 ? r() * 0.05 : 0.07 + r() * 0.08)]); }
  pts.push([half + 0.28, y0 - 0.16], [half + 0.12, y0 + 0.2], [half - 0.12, y1 - 0.45], [half - 0.5, y1 - 0.06]);
  for (let x = half - 0.9, i = 0; x > -half + 0.7; x -= 0.55, i++) pts.push([x, y1 + (i % 2 ? 0.07 : -0.03) + r() * 0.05]);
  pts.push([-half + 0.5, y1 - 0.06], [-half + 0.12, y1 - 0.45], [-half - 0.12, y0 + 0.2]);
  return pts;
}

/** low brushwood: forked bare twigs from a tight base, a few dry leaves; only the strokes are paper */
function brushDraw(g, seed) {
  const r = btRng(seed), cols = ['#3f372a', '#5a4e38', '#6e6248'];
  const twig = (x, y, a, len, w, depth, col) => {
    const ex = x + Math.cos(a) * len, ey = Math.max(0.02, y + Math.sin(a) * len);
    stroke(g, [[x, y], [(x + ex) / 2 + (r() - 0.5) * len * 0.3, (y + ey) / 2 + (r() - 0.5) * len * 0.2], [ex, ey]], w, col);
    if (depth) for (const s of [-1, 1]) twig(ex, ey, a + s * (0.35 + r() * 0.5), len * (0.6 + r() * 0.25), w * 0.68, depth - 1, col);
  };
  for (let i = 0; i < 17; i++) { const u = i / 16 - 0.5; twig(u * 2.1 + (r() - 0.5) * 0.2, 0, 1.57 - u * 1.3 + (r() - 0.5) * 0.7, 0.34 + r() * 0.34 - Math.abs(u) * 0.2, 0.085, 3, cols[i % 3]); }
  for (let i = 0; i < 150; i++) { const a = r() * Math.PI, d = Math.sqrt(r()), x = Math.cos(a) * d * 1.15, y = Math.sin(a) * d * 0.95 + 0.05; blob(g, x, y, 0.05 + r() * 0.04, 0.022, r() < 0.5 ? '#77704f' : '#55513a', r() * 3); }
}
/** the threshing floor: a flat pale print of swept, beaten earth */
function floorNode(H, w, d) {
  const T = H.THREE, map = new T.CanvasTexture(sheetCanvas([-w / 2, w / 2, -d / 2, d / 2], 60, (g) => {
    const r = btRng(91);
    for (const [k, col] of [[1, 'rgba(150,122,78,0.30)'], [0.9, 'rgba(232,214,174,0.55)'], [0.7, 'rgba(238,222,184,0.45)']]) blob(g, 0, 0, w / 2 * k, d / 2 * k, col);
    for (let i = 0; i < 130; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.86, x = Math.cos(a) * q * w / 2, y = Math.sin(a) * q * d / 2; stroke(g, [[x, y], [x + 0.14 + r() * 0.3, y + (r() - 0.5) * 0.08]], 0.025, 'rgba(120,96,58,0.5)'); }
  }));
  map.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.035; m.receiveShadow = true;
  const node = new T.Group(); node.add(m);
  node.userData.follow = (p) => { m.visible = p > 0.02; m.material.opacity = ss(0, 0.6, p); };
  return node;
}

function leadBoy() {
  return P2.drawnPiece((g, ink) => {
    const top = mix(C.blue, C.cream, 0.45);
    limbDraw(g, ink, [-0.16, 1.1, -0.36, 0.6, -0.44, 0.12, 0.3, 0.22], C.cream);
    limbDraw(g, ink, [0.16, 1.1, 0.32, 0.65, 0.42, 0.12, 0.3, 0.22], C.cream);
    g.fillStyle = ink(shade(C.straw, -0.2)); rectFill(g, -0.7, 0.02, 0.46, 0.16); rectFill(g, 0.24, 0.02, 0.46, 0.16);
    g.fillStyle = ink(C.cream); polyFill(g, [[-0.44, 1.3], [0.42, 1.3], [0.48, 0.6], [0.2, 0.6], [0.0, 0.95], [-0.2, 0.6], [-0.52, 0.6]]);
    limbDraw(g, ink, [0.42, 2.25, 1.35, 2.85, 2.15, 2.25, 0.14, 0.09], shade(C.wood, -0.12));
    g.fillStyle = ink(top); polyFill(g, [[-0.55, 1.25], [0.54, 1.25], [0.48, 1.95], [0.32, 2.55], [-0.3, 2.55], [-0.5, 1.95]]);
    g.fillStyle = ink(C.ink, 'print'); rectFill(g, -0.5, 1.62, 1.0, 0.12);
    g.fillStyle = ink(C.cream); polyFill(g, [[-0.18, 2.55], [0.24, 2.55], [0.08, 2.15]]);
    limbDraw(g, ink, [-0.42, 2.4, -0.72, 2.05, -0.62, 1.85, 0.32, 0.24], shade(top, -0.14));
    limbDraw(g, ink, [0.4, 2.4, 0.58, 2.3, 0.64, 2.2, 0.3, 0.24], shade(top, 0.05));
    g.fillStyle = ink(C.skin); batchEll(g, [[0.62, 2.2, 0.14, 0.14], [-0.62, 1.84, 0.12, 0.12]]);
    const y = 2.92;
    limbDraw(g, ink, [0.04, 2.4, 0.04, 2.55, 0.04, 2.75, 0.3, 0.3], C.skin);
    ink.part('head', 0.04, 2.6, { deg: 5, hz: 0.25, kind: 'now' }, () => {
    g.fillStyle = ink(C.skin); batchEll(g, [[0.04, y, 0.33, 0.38]]);
    g.fillStyle = ink(C.ink); P2.fillLimb(g, 0.04, y + 0.02, 0.04, y + 0.24, 0.04, y + 0.4, 0.76, 0.62);
    g.strokeStyle = ink(C.ink, 'print'); g.lineWidth = 0.05; g.lineCap = 'round'; g.beginPath();
    g.moveTo(-0.04, y + 0.02); g.lineTo(0.03, y); g.moveTo(0.16, y + 0.02); g.lineTo(0.23, y); g.moveTo(0.06, y - 0.17); g.lineTo(0.16, y - 0.16); g.stroke();
    });
    g.strokeStyle = ink('#5b4a38', 'print'); g.lineWidth = 0.055; g.beginPath();
    g.moveTo(-0.62, 1.84); g.quadraticCurveTo(-1.5, 1.55, -2.5, 2.05); g.stroke();
  }, { w: 5.8, h: 3.7, res: 64, layer: { lip: 0, rim: 0, shadow: 0.4, depth: 0.5 }, name: 'leading boy', rock: { deg: 0.8, hz: 0.5 } });
}

function grazingAnimal() {
  const c = '#8d8374', d = shade(c, -0.22);
  return P2.drawnPiece((g, ink) => {
    limbDraw(g, ink, [-0.45, 1.0, -0.52, 0.5, -0.48, 0.08, 0.22, 0.13], d);
    limbDraw(g, ink, [0.78, 1.0, 0.9, 0.55, 0.95, 0.08, 0.22, 0.13], d);
    ink.part('tail', 0.98, 1.1, { deg: 12, hz: 0.8, kind: 'now', back: true }, () => limbDraw(g, ink, [0.92, 1.14, 1.14, 0.92, 1.1, 0.56, 0.14, 0.09], d));
    g.fillStyle = ink(c); batchEll(g, [[0.2, 1.1, 0.85, 0.4]]);
    limbDraw(g, ink, [-0.4, 1.0, -0.42, 0.5, -0.36, 0.08, 0.24, 0.14], c);
    limbDraw(g, ink, [0.62, 1.0, 0.58, 0.5, 0.56, 0.08, 0.24, 0.14], c);
    ink.part('head', -0.5, 1.08, { deg: 6, hz: 0.14, kind: 'dip' }, () => {
      limbDraw(g, ink, [-0.45, 1.12, -0.92, 1.05, -1.08, 0.62, 0.44, 0.28], c);
      limbDraw(g, ink, [-1.0, 0.58, -1.1, 0.48, -1.16, 0.38, 0.3, 0.22], c);
      limbDraw(g, ink, [-0.9, 0.76, -0.82, 0.94, -0.8, 1.06, 0.14, 0.09], c);
      g.fillStyle = ink('#d8ccb8'); batchEll(g, [[-1.2, 0.3, 0.1, 0.09]]);
      g.fillStyle = ink(C.ink, 'print'); batchEll(g, [[-1.08, 0.56, 0.04, 0.04]]);
    });
  }, { w: 3.4, h: 2.0, res: 64, layer: { lip: 0, rim: 0, shadow: 0.4, depth: 0.5 }, name: 'grazing donkey', rock: { deg: 0.4, hz: 0.2 } });
}
// ---- small prop prints ----------------------------------------------------------------------------------------------

// Brushed straw thatch: soft gradient and felt, ~260 curved straw strokes printed flat in three muted tones (no tile lips).
const thatchPaint = (col = STRAW) => (P) => {
  const b = P.box;
  P.gradient(shade(col, -0.08), shade(col, -0.26), 0.3); P.felt(0.7);
  // thick short straw strokes in 4 passes (layered for relief, lip 0 so no white scallops) + fine printed streaks
  for (let pass = 0; pass < 4; pass++) {
    const tone = [0.1, -0.02, -0.14, 0.16][pass];
    P.layer((g) => {
      g.lineCap = 'round'; g.lineWidth = pass === 3 ? 0.05 : 0.085; g.beginPath();
      for (let i = 0; i < 150; i++) {
        const u = (i * 0.618034 + pass * 0.23) % 1, v = (i * 0.754878 + pass * 0.41) % 1;
        const x = b.x0 - 0.1 + u * (b.w + 0.2), y = b.y0 + v * (b.h + 0.4), len = 0.2 + (i % 3) * 0.1;
        g.moveTo(x, Math.min(b.y1 + 0.1, y + len)); g.quadraticCurveTo(x + 0.03, y + len * 0.5, x + 0.06, Math.max(b.y0 - 0.05, y));
      }
      g.stroke();
    }, pass === 3 ? mix(col, C.cream, 0.35) : shade(col, tone), { depth: 0.45, lip: 0, rim: 0, shadow: 0.3 });
  }
  P.draw((g) => { const r = btRng(5); for (let y = b.y0 + 0.2, j = 0; y < b.y1 - 0.2; y += 0.5, j++) for (let x = b.x0; x < b.x1; x += 0.11) if (r() < 0.6) { const yy = y + Math.sin(x * 1.7 + j * 2) * 0.1 + (r() - 0.5) * 0.14; stroke(g, [[x, yy + 0.08], [x + (r() - 0.5) * 0.08, yy - 0.08 - r() * 0.08]], 0.035, 'rgba(58,46,32,0.6)'); } });
};

/** grey tile roof as the scroll draws it: close rows of small scales */
const tilePaint = (col) => (P) => {
  const b = P.box;
  P.gradient(shade(col, 0.06), shade(col, -0.18), 0.3); P.felt(0.6);
  P.draw((g) => {
    for (let y = b.y0 + 0.1, j = 0; y < b.y1; y += 0.17, j++) for (let x = b.x0 + (j % 2) * 0.11; x < b.x1; x += 0.22) stroke(g, [[x - 0.09, y + 0.09], [x, y], [x + 0.09, y + 0.09]], 0.035, 'rgba(40,36,30,0.65)');
  });
};

function mudFront(w, wh) {
  return (P) => {
    P.gradient(mix(C.plaster, C.ochre, 0.26), mix(C.plaster, C.ochre, 0.42), 0.7); P.felt();
    P.layer(rectAt(0, 0, w, 0.32), mix(C.ochre, C.straw, 0.4), { depth: 0.4, lip: 0 });
    const doorH = Math.min(2.0, wh - 0.2), dx = -w * 0.12;
    P.layer(rectAt(dx, 0.03, 1.2, doorH), shade(C.wood, -0.28), { depth: 0.6, lip: 0 });
    P.layer(rectAt(dx + 0.28, 0.03, 0.44, doorH - 0.05), C.wood, { depth: 0.4, lip: 0 });
    if (wh > 1.2) {
      const ww = Math.min(0.9, wh - 0.5);
      P.layer(rectAt(w * 0.27, 0.4, 1.15, ww), shade(C.wood, -0.25), { depth: 0.5, lip: 0 });
      P.draw((g) => { g.fillStyle = C.cream; for (let x = w * 0.27 - 0.45; x < w * 0.27 + 0.48; x += 0.28) g.fillRect(x, 0.42, 0.07, ww - 0.04); });
    }
    for (const x of [-w / 2 + 0.14, -w * 0.3, w * 0.1, w / 2 - 0.14]) P.layer(rectAt(x, 0, 0.22, wh), C.wood);
    P.layer(rectAt(0, wh - 0.22, w, 0.22), C.wood);
  };
}

/**
 * Thatched hut with a hip roof and a small open gable under the ridge end: sagging ridge, ragged eaves near the ground.
 * Front and back slopes are one card each (hinged as boxFold), the two hips and the gable triangles swing out of the
 * wall plane, so shut the whole hut is flat. gab = [left end, right end].
 */
function hipHutNode(H, pr, { w, d, wh, rh, run = rh * 0.7, gab = [0, 1], sag = 0.3, tone = 0, roof = thatchPaint, col: tint, rag = 1 }) {
  const T = H.THREE, g = new T.Group(), r = btRng(pr.seed);
  const col = tint || mix(tone ? mix(STRAW, STRAW_PALE, tone) : STRAW, '#6d5f4c', 0.42);
  const card = (pts, paint, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.02, pxPerUnit: pr.pxPerUnit, effects: pr.effects, back: 'kraft', seed: pr.seed + (pr.n = (pr.n || 0) + 1), ...o });
  const phi = Math.atan2(rh, d / 2), S = Math.hypot(d / 2, rh), ov = 0.6, L = S + ov, W = w / 2 + 0.5;
  const ye = wh - ov * Math.sin(phi), Dz = d / 2 + ov * Math.cos(phi), H2 = wh + rh - ye;
  const ends = gab.map((on) => { const f = on ? 0.46 : 1, xg = W - run * f; return { on, f, xg, rx: xg + (on ? 0.14 : 0) }; });
  const ragged = (a, b, y) => { const out = [], n = Math.max(6, Math.round((b - a) / 0.2)); for (let i = 1; i < n; i++) out.push([a + (b - a) * i / n, y + rag * (i % 2 ? 0.08 + r() * 0.1 : -0.04 - r() * 0.09)]); return out; };
  // front slope outline, y up the slope from the wall-top hinge
  const [le, re] = ends, at = (t) => -le.rx + (le.rx + re.rx) * t;
  const ridgeY = (t) => S - sag * Math.sin(Math.PI * t) + (t > 0 && t < 1 ? (r() - 0.5) * 0.07 : 0.06);
  const top = Array.from({ length: 13 }, (_, i) => [at(1 - i / 12), ridgeY(1 - i / 12)]);
  const front = [[-W - 0.06, -ov - 0.1], ...ragged(-W, W, -ov), [W + 0.06, -ov - 0.1]];
  if (re.on) front.push([re.xg, -ov + re.f * L]);
  front.push(...top);
  if (le.on) front.push([-le.xg, -ov + le.f * L]);
  const roofF = new T.Group(); roofF.position.set(0, wh, 0.09); g.add(roofF);
  roofF.add(card(front, roof(col), { folds: ['top'] }));
  const roll = card([...top.map(([x, y]) => [x, y + 0.16]), ...top.slice().reverse().map(([x, y]) => [x, y - 0.2 - r() * 0.08])], roof(shade(col, -0.2)));
  roll.position.z = 0.07; roofF.add(roll);
  const roofB = new T.Group(); roofB.position.set(0, S, 0); roofF.add(roofB);
  roofB.add(card(front.map(([x, y]) => [x, S - y]).reverse(), roof(shade(col, -0.1)), { folds: ['bottom'] }));
  // walls
  const fw = card(P2.shape.rect(w, wh), mudFront(w, wh), { folds: ['bottom'] }); g.add(fw);
  const sides = [-1, 1].map((s) => {
    const pts = P2.shape.rect(d, wh).map(([x, y]) => [x + s * d / 2, y]);
    const pv = new T.Group(); pv.position.set(s * w / 2, 0, -0.09); g.add(pv);
    pv.add(card(pts, (P) => { P.fill(mix(C.plaster, C.ochre, 0.45)); P.felt(); P.layer(rectAt(s * d / 2, 0, 0.2, wh), C.wood, { lip: 0 }); P.layer(rectAt(s * d / 2, wh - 0.2, d, 0.2), C.wood, { lip: 0 }); }));
    return pv;
  });
  // hips and gable triangles: flat behind the front wall when shut
  const swings = [];
  const swing = (mesh, origin, u, v, flat) => {
    const U = new T.Vector3(...u).normalize(), V = new T.Vector3(...v).normalize();
    const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(U, V, new T.Vector3().crossVectors(U, V)));
    const pv = new T.Group(); pv.add(mesh); g.add(pv);
    swings.push({ pv, q, o: new T.Vector3(...origin), f: new T.Vector3(...flat) });
  };
  ends.forEach((e, i) => {
    const s = i ? 1 : -1, gz = (1 - e.f) * Dz, hr = W - e.xg, Sh = Math.hypot(hr, e.f * H2);
    const hip = [[-Dz - 0.05, -0.1], ...ragged(-Dz, Dz, 0), [Dz + 0.05, -0.1], ...(e.on ? [[gz, Sh], [-gz, Sh]] : [[0, Sh]])];
    swing(card(hip, roof(shade(col, -0.13))), [s * W, ye, -d / 2], [0, 0, -s], [-s * hr, e.f * H2, 0], [s * Math.max(0, w / 2 - Dz), 0.1, -0.14]);
    if (!e.on) return;
    const hg = (1 - e.f) * H2, lean = e.rx - e.xg;
    const tri = card([[-gz, 0], [gz, 0], [0, Math.hypot(lean, hg)]], (P) => {
      P.fill(mix(C.plaster, C.cream, 0.35)); P.felt(0.5);
      P.layer([[-gz * 0.42, 0.06], [gz * 0.42, 0.06], [0, hg * 0.56]], '#3a3028', { lip: 0 });
      P.layer(rectAt(0, 0, 0.09, hg), C.wood, { lip: 0 });
      P.layer(rectAt(0, 0, gz * 2, 0.12), C.wood, { lip: 0 });
      P.draw((d2) => { for (const k of [-1, 1]) stroke(d2, [[k * gz, 0.02], [0, hg + 0.02]], 0.16, shade(C.wood, -0.15)); });
    });
    swing(tri, [s * (e.xg + 0.03), ye + e.f * H2, -d / 2], [0, 0, -s], [s * lean, hg, 0], [s * (w / 2 - gz), wh, -0.2]);
  });
  const sm = (a, b, x) => ss(a, b, x), I = new T.Quaternion();
  g.userData.follow = (p) => {
    const k1 = sm(0.1, 0.6, p), k2 = sm(0.45, 0.95, p), k3 = sm(0.3, 0.9, p);
    sides[0].rotation.y = -Math.PI + (Math.PI / 2) * k1; sides[1].rotation.y = Math.PI - (Math.PI / 2) * k1;
    roofF.rotation.x = -(Math.PI / 2 - phi) * k2; roofB.rotation.x = -2 * phi * k2;
    for (const o of swings) { o.pv.quaternion.slerpQuaternions(I, o.q, k3); o.pv.position.lerpVectors(o.f, o.o, k3); }
  };
  g.userData.follow(1);
  return g;
}

function thatchAwningNode(H, pr, { w = 6.4, d = 2.6, hF = 1.85, rise = 0.7 } = {}) {
  const g = new H.THREE.Group();
  const card = (pts, paint, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: pr.pxPerUnit, effects: pr.effects, seed: pr.seed + (pr.n = (pr.n || 0) + 1), ...o });
  const woodPaint = (P) => { P.fill(C.wood); P.layer(rectAt(0.05, 0, 0.07, P.box.h), shade(C.wood, 0.18), { depth: 0.4, lip: 0 }); };
  for (const u of [-w / 2 + 0.3, 0, w / 2 - 0.3]) {
    for (const [z, h] of [[-0.25, hF], [-d + 0.25, hF + rise]]) { const p = card(rectAt(0, 0, 0.26, h), woodPaint); p.position.set(u, 0, z); g.add(p); }
  }
  for (const [y, z] of [[hF - 0.22, -0.25], [hF + rise - 0.22, -d + 0.25]]) { const b = card(rectAt(0, y, w, 0.22), woodPaint); b.position.z = z; g.add(b); }
  const run = d + 0.5, riseAll = rise + 0.15, Ls = Math.hypot(run, riseAll), hw = w / 2 + 0.45;
  const outline = thatchOutline(hw - 0.2, 0, Ls, pr.seed + 21);
  const rp = new H.THREE.Group(); rp.position.set(0, hF - 0.15, 0.3); g.add(rp);
  rp.add(card(outline, thatchPaint(mix(C.straw, C.tile, 0.45)), { back: 'mirror', edgeWidth: 0.02 }));
  g.userData.follow = (p) => { rp.rotation.x = -Math.atan2(run, riseAll) * ss(0.3, 0.95, p); };
  g.userData.follow(1);
  return g;
}

function rackTroughNode(H, pr) {
  const g = new H.THREE.Group();
  const card = (pts, paint, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: pr.pxPerUnit, effects: pr.effects, seed: pr.seed + (pr.n = (pr.n || 0) + 1), ...o });
  const wood = (P) => { P.fill(C.wood); P.layer(rectAt(0, 0.08, P.box.w, 0.1), shade(C.wood, 0.2), { depth: 0.4, lip: 0 }); };
  for (const u of [-1.15, -0.2, 1.05]) { const p = card(rectAt(0, 0, 0.18, 1.45), wood); p.position.z = -0.35; g.add(p); }
  const top = card(rectAt(0, 1.28, 2.6, 0.16), wood); top.position.z = -0.3; g.add(top);
  const troughPaint = (P) => { P.fill(shade(C.wood, -0.05)); P.layer(rectAt(0, 0.25, 2.5, 0.14), shade(C.wood, 0.18), { lip: 0 }); };
  const fb = card(rectAt(0, 0.32, 2.5, 0.48), troughPaint); fb.position.z = -0.08; g.add(fb);
  const bb = card(rectAt(0, 0.32, 2.5, 0.48), troughPaint); bb.position.z = -0.78; g.add(bb);
  const floor = card(rectAt(0, 0, 2.5, 0.7), (P) => P.fill(shade(C.straw, -0.25)), { back: 'mirror' });
  const fp = new H.THREE.Group(); fp.position.set(0, 0.34, -0.08); fp.add(floor); g.add(fp);
  g.userData.follow = (p) => { fp.rotation.x = -Math.PI / 2 * ss(0.3, 0.9, p); };
  g.userData.follow(1);
  return g;
}

const rockCard = (k) => () => {
  const r = P2.rng(211 + k * 43), w = 2.4 + (k % 3) * 0.45;
  const peaks = Array.from({ length: 6 }, (_, i) => [-w / 2 + 0.15 + i * (w - 0.3) / 5, 0.5 + Math.sin(i * 1.4 + k) * 0.25 + (i === 2 || i === 3 ? 0.45 : 0) + r() * 0.15]);
  const outline = [[-w / 2 + 0.1, 0], ...peaks, [w / 2 - 0.1, 0]];
  return [outline, (P) => {
    P.fill('#8e8778'); P.felt(0.6);
    P.layer(outline.map(([x, y]) => [x * 0.78 - 0.15, y * 0.78]), '#a59d8c', { depth: 0.7, lip: 0 });
    P.layer(outline.map(([x, y]) => [x * 0.48 + 0.15, y * 0.5]), '#6f695d', { depth: 0.5, lip: 0 });
    P.draw((g) => {
      g.strokeStyle = '#565044'; g.lineWidth = 0.05; g.beginPath();
      for (let i = 0; i < 6; i++) { const x = -w * 0.35 + i * w * 0.14; g.moveTo(x, 0.2); g.lineTo(x + 0.3, 0.8); }
      g.stroke();
      g.strokeStyle = '#b6a97c'; g.lineWidth = 0.06; g.beginPath();
      for (let i = 0; i < 8; i++) { const x = -0.8 + i * 0.22; g.moveTo(x, 0.75); g.lineTo(x + (i % 2 ? 0.2 : -0.2), 1.15); }
      g.stroke();
    });
  }];
};

const stoneRoller = () => { // a fluted stone cylinder lying in its wooden frame, one end face showing, the draw pole out
  const pts = [[-2.25, 0], [-2.05, 0], [-0.95, 0.55], [-0.95, 0.28], [-0.72, 0.06], [0.72, 0.06], [0.98, 0.28], [1.08, 0.66], [0.98, 1.04], [0.72, 1.26], [-0.72, 1.26], [-0.95, 1.04], [-1.02, 0.72], [-2.25, 0.08]];
  return [pts, (P) => {
    P.fill(C.wood); P.felt(0.5);
    P.layer([[-0.72, 0.06], [0.72, 0.06], [0.98, 0.28], [1.08, 0.66], [0.98, 1.04], [0.72, 1.26], [-0.72, 1.26], [-0.95, 1.04], [-1.02, 0.66], [-0.95, 0.28]], '#a9a294', { depth: 0.8 });
    P.layer(oval(0.74, 0.66, 0.31, 0.57, 16), '#c2bbab', { depth: 0.6 });
    P.draw((g) => {
      for (let i = 0; i < 6; i++) { const y = 0.16 + i * 0.2; stroke(g, [[-0.93, y + 0.04], [-0.4, y], [0.4, y + 0.02]], 0.055, '#6f695c'); }
      stroke(g, oval(0.74, 0.66, 0.31, 0.57, 16).concat([[1.05, 0.66]]), 0.045, '#5b554b');
    });
    P.layer(oval(0.74, 0.66, 0.09, 0.13, 10), C.wood, { depth: 0.4, lip: 0 });
  }];
};

const bench = () => [[[-0.95, 0], [-0.95, 0.72], [0.95, 0.72], [0.95, 0], [0.68, 0], [0.68, 0.48], [-0.68, 0.48], [-0.68, 0]], (P) => {
  P.fill(C.wood); P.felt(0.5); P.layer(rectAt(0, 0.46, 1.9, 0.26), mix(C.wood, C.straw, 0.3), { depth: 0.7, lip: 0 });
  P.layer(rectAt(0, 0.18, 1.4, 0.1), shade(C.wood, -0.15), { depth: 0.4, lip: 0 });
}];
const fence = () => [rectAt(0, 0, 3.8, 1.25), (P) => {
  P.fill(C.wood); P.felt(0.5);
  for (let x = -1.75; x <= 1.75; x += 0.32) P.layer(rectAt(x, 0, 0.2, 1.15), shade(C.wood, (Math.abs(Math.round(x * 10)) % 3) * 0.06), { depth: 0.4, lip: 0 });
  P.layer(rectAt(0, 0.92, 3.8, 0.16), mix(C.wood, C.ochre, 0.5)); P.layer(rectAt(0, 0.22, 3.8, 0.14), mix(C.wood, C.ochre, 0.5));
}];
const pigCard = () => {
  const pts = [[-0.5, 0], [0.5, 0], [0.56, 0.35], [0.4, 0.52], [0.1, 0.58], [-0.4, 0.5], [-0.58, 0.3]];
  return [pts, (P) => { P.fill('#5c5248'); P.felt(0.6); P.layer(oval(0, 0.3, 0.38, 0.16), '#726659', { lip: 0 }); P.draw((g) => { g.fillStyle = C.ink; g.fillRect(-0.32, 0.34, 0.05, 0.05); }); }];
};
const crowCard = (k) => () => {
  const pts = k
    ? [[-1.05, 0.55], [-0.4, 0.78], [-0.1, 0.88], [0, 1.02], [0.12, 0.98], [0.16, 0.86], [0.48, 0.76], [1.08, 0.45], [0.65, 0.38], [0.18, 0.45], [0.28, 0.2], [-0.26, 0.2], [-0.16, 0.44], [-0.68, 0.36]]
    : [[-1.05, 0.85], [-0.42, 0.85], [-0.1, 0.9], [0, 1.05], [0.14, 1.02], [0.18, 0.9], [0.5, 0.85], [1.05, 0.78], [0.66, 0.52], [0.16, 0.56], [0.3, 0.28], [-0.26, 0.28], [-0.16, 0.56], [-0.66, 0.55]];
  return [pts, (P) => {
    P.fill('#33302d'); P.layer(oval(0.02, 0.62, 0.32, 0.14), '#4c4742', { depth: 0.4, lip: 0 });
    P.draw((g) => { g.strokeStyle = '#211e1c'; g.lineWidth = 0.05; g.beginPath(); for (const s of [-1, 1]) for (let i = 1; i < 4; i++) { g.moveTo(s * 0.2, 0.62); g.lineTo(s * (0.35 + i * 0.18), 0.55 + i * 0.06); } g.stroke(); });
  }];
};

// ---- Round 2 arched dark bridge over its own torn water print, and low slender punt ------------------------------------

function* makeBridgeWithWater(H, THREE, bcx, bcz, bYaw, bL, Dp = 1.85) {
  const card = (pts, paint, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.07, edgeWidth: 0.035, pxPerUnit: 46, effects: 1, seed: 410 + (card.n = (card.n || 0) + 1), back: 'mirror', ...o });
  const flatCard = (pts, paint, o = {}) => { const m = card(pts, paint, { folds: [], ...o }); m.rotation.x = -Math.PI / 2; return m; };
  const G = () => new THREE.Group();
  const bridge = G(), deckRoot = G();
  bridge.add(deckRoot);

  // 2. slightly arched dark deck from 7 hinged segments
  const N = 7, h0 = 1.02, arch = 1.06;
  const joints = Array.from({ length: N + 1 }, (_, i) => { const u = -bL / 2 + i * bL / N; return [u, h0 + arch * Math.sin(Math.PI * i / N)]; });
  const deckPaint = (P) => {
    const b = P.box, r = btRng(7 + (deckPaint.n = (deckPaint.n || 0) + 1)); P.fill('#66563f'); P.felt(0.8);
    P.draw((k) => {
      for (let i = 0; i < 70; i++) blob(k, b.x0 + r() * b.w, b.y0 + r() * b.h, 0.08 + r() * 0.3, 0.05 + r() * 0.16, ['#4a3d2c', '#7d6b4c', '#574833', '#8b7856'][i % 4], r() * 3);
      for (let i = 0; i < 110; i++) { const x = b.x0 + r() * b.w, y = b.y0 + r() * b.h, a = r() * 3.14, L = 0.1 + r() * 0.3; stroke(k, [[x, y], [x + Math.cos(a) * L, y + Math.sin(a) * L]], 0.02 + r() * 0.025, i % 5 === 0 ? '#b29d74' : '#35291c'); }
    });
  };
  const ragged = (w, d, seed) => { const r = btRng(seed), pts = []; for (let i = 0; i <= 6; i++) pts.push([i * w / 6, -d / 2 - (i % 6 ? r() * 0.14 : 0)]); for (let i = 6; i >= 0; i--) pts.push([i * w / 6, d / 2 + (i % 6 ? r() * 0.14 : 0)]); return pts; };
  const segs = [], rails = [], posts = [];
  for (let i = 0; i < N; i++) {
    const [x0, y0] = joints[i], [x1, y1] = joints[i + 1], segL = Math.hypot(x1 - x0, y1 - y0), ang = Math.atan2(y1 - y0, x1 - x0);
    const sg = G(); deckRoot.add(sg);
    sg.add(flatCard(ragged(segL + 0.04, Dp, 61 + i), deckPaint, { back: 'mirror', edgeWidth: 0.012 }));
    // dark stringer beam on front face
    const beam = card(rectAt(segL / 2, -0.22, segL + 0.04, 0.24), (P) => { P.fill('#574736'); P.felt(0.4); });
    beam.position.set(0, 0, 0.02); sg.add(beam);
    // low brushwood rails front and back on hinges, with twig fringe hanging over the edge
    for (const [zz, tag] of [[0.04, 'f'], [-Dp - 0.04, 'b']]) {
      const rp = G(); rp.position.set(0, 0.0, zz); sg.add(rp);
      const rr = btRng(900 + i * 2 + (tag === 'f' ? 0 : 1));
      rp.add(unitCard(H, [-0.1, segL + 0.1, -0.34, 0.42], (g) => {
        for (let n = 0; n < 34; n++) {
          const x = rr() * segL, y = rr() * 0.1, a = (rr() - 0.5) * 1.5 + (rr() < 0.5 ? 0 : 3.14), L = 0.12 + rr() * 0.22;
          stroke(g, [[x, y], [x + Math.cos(a) * L, y + 0.02 + Math.abs(Math.sin(a)) * L * (tag === 'f' && n % 3 === 0 ? -1.1 : 0.8)]], 0.022 + rr() * 0.022, ['#3b2f22', '#5d4c36', '#8d774f'][n % 3]);
        }
        stroke(g, [[-0.05, 0.03], [segL * 0.5, 0.05 + rr() * 0.04], [segL + 0.05, 0.03]], 0.07, '#4a3b2a');
      }, 110));
      rails.push({ pv: rp, idx: i });
    }
    segs.push({ g: sg, flatX: x0, archX: x0, archY: y0, ang, i });
    if (i % 2) yield;
  }

  // posts in twos and threes, slightly splayed
  const postPaint = (P) => { const b = P.box; P.fill('#4d3f30'); P.felt(0.5); P.layer(rectAt(-0.02, 0, 0.04, b.h), '#77644a', { depth: 0.3, lip: 0 }); };
  [[0.07, 3], [0.2, 2], [0.36, 3], [0.53, 2], [0.66, 3], [0.82, 2], [0.93, 2]].forEach(([t, n], j) => {
    const u = -bL / 2 + t * bL, topY = h0 + arch * Math.sin(Math.PI * t);
    for (const z of [-0.2, -Dp + 0.2]) for (let q = 0; q < (z < -1 ? 2 : n); q++) {
      const pv = G(); pv.position.set(u + (q - (n - 1) / 2) * 0.26, 0, z + (q % 2) * 0.12); bridge.add(pv);
      const pc = card(rectAt(0, 0, 0.13, topY + ((q + j) % 3) * 0.07), postPaint, { edgeWidth: 0.012 });
      pc.rotation.z = (q - (n - 1) / 2) * 0.07 + Math.sin(j * 3 + q) * 0.03;
      pv.add(pc); posts.push(pv);
    }
  });

  bridge.userData.follow = (p) => {
    const k = ss(0.04, 0.68, p), r = ss(0.52, 0.95, p);
    for (const s of segs) {
      s.g.position.set(s.flatX, 0.035, 0);
      if (k > 0.001) { s.g.position.x = s.flatX; s.g.position.y = 0.035 + (s.archY - 0.035) * k; }
      s.g.rotation.z = s.ang * k;
      s.g.visible = p > 0.015;
    }
    for (const rl of rails) { rl.pv.rotation.x = -(Math.PI / 2) * (1 - r); rl.pv.visible = p > 0.02; }
    for (const pv of posts) { pv.rotation.x = -(Math.PI / 2) * (1 - k); pv.visible = p > 0.03; }
  };
  bridge.userData.follow(1);
  return bridge;
}

/**
 * The empty skiff as a folded paper hull: each side is one strip creased into five facets, so the plan curves to a
 * pointed, raised bow (+x) and a narrow rounded stern; thin ribs and two thwarts. Shut, the sides lie out flat.
 */
function makeSkiffNode(H, THREE, L = 6.8, B = 1.5) {
  const card = (pts, paint, o = {}) => makeCard(pts, { paint, paper: H.paper, thickness: 0.05, edgeWidth: 0.025, pxPerUnit: 52, effects: 1, seed: 520 + (card.n = (card.n || 0) + 1), back: 'mirror', ...o });
  const hull = new THREE.Group(), rock = new THREE.Group(); hull.add(rock);
  const PLAN = [[-0.5, 0.14], [-0.41, 0.34], [-0.2, 0.5], [0.08, 0.5], [0.3, 0.36], [0.5, 0]].map(([u, v]) => [u * L, v * B]);
  const sheer = (x) => { const t = x / (L / 2); return 0.36 + 0.42 * Math.pow(Math.max(0, t), 3) + 0.14 * Math.pow(Math.max(0, -t), 3); };
  const keel = (x) => 0.3 * Math.pow(Math.max(0, (x / (L / 2) - 0.5) * 2), 2);
  const wood = '#8d7a5e';
  const sides = [];
  const facet = (a, b, s) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), at = new THREE.Group();
    at.position.set((a[0] + b[0]) / 2, 0.04, s * (a[1] + b[1]) / 2); at.rotation.y = -s * Math.atan2(b[1] - a[1], b[0] - a[0]); rock.add(at);
    const n = 5, xs = Array.from({ length: n + 1 }, (_, i) => i / n), X = (u) => a[0] + (b[0] - a[0]) * u, S = (u) => -len / 2 + len * u;
    const low = xs.map((u) => [S(u), keel(X(u))]), up = xs.map((u) => [S(u), sheer(X(u))]);
    const pv = new THREE.Group(); at.add(pv);
    pv.add(card([...low, ...up.slice().reverse()], (P) => {
      P.fill(shade(wood, s > 0 ? -0.04 : -0.16)); P.felt(0.55);
      P.draw((g) => { stroke(g, up.map(([x, y]) => [x, y - 0.05]), 0.1, shade(wood, -0.42)); stroke(g, up.map(([x, y], i) => [x, (y + low[i][1]) * 0.5]), 0.03, shade(wood, -0.34)); });
    }, { folds: ['bottom'] }));
    sides.push({ pv, s });
  };
  for (const s of [1, -1]) for (let i = 0; i + 1 < PLAN.length; i++) facet(PLAN[i], PLAN[i + 1], s);
  facet([PLAN[0][0], -PLAN[0][1]], PLAN[0], 1); // the little stern board
  const plan = [...PLAN.map(([x, z]) => [x, z]), ...PLAN.slice(0, -1).reverse().map(([x, z]) => [x, -z])];
  const floor = card(plan, (P) => {
    P.fill('#b3a284'); P.felt(0.5);
    P.draw((g) => {
      for (let x = -L * 0.42; x < L * 0.4; x += 0.42) stroke(g, [[x, -B * 0.5], [x + 0.14, 0], [x, B * 0.5]], 0.05, '#5c4e3a');
      stroke(g, [[-L * 0.47, 0], [L * 0.46, 0]], 0.04, '#6c5d46');
    });
  }, { folds: [], edgeWidth: 0.015 });
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.05; rock.add(floor);
  const thwarts = [-0.22, 0.14].map((u) => { const m = card(rectAt(0, -B * 0.47, 0.16, B * 0.94), (P) => P.fill(shade(wood, 0.12)), { folds: [] }); m.rotation.x = -Math.PI / 2; m.position.x = u * L; rock.add(m); return m; });
  hull.userData.follow = (p) => {
    const k = ss(0.12, 0.85, p);
    floor.visible = p > 0.02;
    for (const t of thwarts) { t.position.y = 0.06 + 0.22 * k; t.visible = p > 0.03; }
    for (const o of sides) { o.pv.rotation.x = o.s * ((Math.PI / 2) * (1 - k) + 0.2 * k); o.pv.visible = p > 0.03; }
  };
  hull.userData.follow(1);
  hull.userData.rock = rock;
  return hull;
}

// flat redrawn collectors' seals on the ground where ground-edge fade washed them out (redrawn, never scan pixels)
function makeSealGroundCard(H, THREE, X0, Y0, X1, Y1, seed = 61) {
  const w = (X1 - X0) / 33, h = (Y1 - Y0) / 33, cw = Math.round(w * 42), ch = Math.round(h * 42);
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const g = cv.getContext('2d'), kx = cw / (X1 - X0), ky = ch / (Y1 - Y0);
  // 2 columns x 2 rows of square seals inside the block (or 1 block if narrow rect)
  const cols = (X1 - X0) > 120 ? 2 : 1, rows = (Y1 - Y0) > 100 ? 2 : 1, r = btRng(seed);
  for (let ci = 0; ci < cols; ci++) for (let ri = 0; ri < rows; ri++) {
    const cellW = (X1 - X0) / cols, cellH = (Y1 - Y0) / rows, pad = 5;
    const sx = (ci * cellW + pad), sy = (ri * cellH + pad), sw = cellW - pad * 2, sh = cellH - pad * 2;
    g.save(); g.strokeStyle = '#b95a49'; g.fillStyle = '#b95a49';
    g.globalAlpha = 0.74; g.lineWidth = 3.6 * kx;
    g.strokeRect(sx * kx, sy * ky, sw * kx, sh * ky);
    // squared seal-script strokes (abstract spirals, redrawn geometric lines like carved seal characters)
    g.lineWidth = 2.6 * kx; g.globalAlpha = 0.8;
    for (let q = 0; q < 4; q++) {
      const qx = sx + 7 + (q % 2) * (sw * 0.42), qy = sy + 7 + Math.floor(q / 2) * (sh * 0.42), qw = sw * 0.34, qh = sh * 0.34;
      g.beginPath();
      g.moveTo(qx * kx, (qy + qh) * ky); g.lineTo(qx * kx, qy * ky); g.lineTo((qx + qw) * kx, qy * ky); g.lineTo((qx + qw) * kx, (qy + qh) * ky);
      g.lineTo((qx + qw * 0.3) * kx, (qy + qh) * ky); g.lineTo((qx + qw * 0.3) * kx, (qy + qh * 0.4) * ky); g.lineTo((qx + qw * 0.75) * kx, (qy + qh * 0.4) * ky);
      g.stroke();
    }
    // slight ink wear: tiny clear specks so stamp looks printed not flat plastic
    g.globalCompositeOperation = 'destination-out';
    for (let d = 0; d < 40; d++) { g.globalAlpha = 0.5 + r() * 0.4; g.beginPath(); g.arc((sx + r() * sw) * kx, (sy + r() * sh) * ky, (0.8 + r() * 1.6) * kx, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  const ic = imageCard(cv, { height: h, paper: H.paper, thickness: 0.04, back: false, tooth: 0.35, alphaTest: 0.4, rim: 0, contact: 0, maxPx: 1200, cross: false });
  ic.rotation.x = -Math.PI / 2;
  ic.position.set(w / 2, 0.035, h);
  const gWrap = new THREE.Group(); gWrap.add(ic);
  const [wx, wz] = full(X0, Y0);
  return { node: gWrap, x: wx, z: wz };
}
export default {
  id: 'country', name: '郊野', x: [26200, 29587], home: [28420, 740], seed: 107,
  people: './assets/people/country.json',
  view: { pitch: 40, dist: 68, fov: 26 },

  *build(K) {
    const { H, B, rnd, full, THREE } = K;
    const h0 = H.hinges.length;

    const putNode = (X, Y, make, o = {}) => { const [x, z] = full(X, Y); return H.popup(null, null, { node: make(H.cardOpts(x, z)), x, z, yaw: LEVEL, height: 5, level: true, ...o }); };
    const yardYaw = (a, b) => { const [x0, z0] = full(...a), [x1, z1] = full(...b); return Math.atan2(z0 - z1, x1 - x0); };
    const placeCardAt = (key, make, X, Y, o = {}) => { const [x, z] = full(X, Y); return K.prop(key, make, { x, z, yaw: LEVEL + (o.turn || 0), ...o }); };
    const warmTree = (h, sx, sy, r = 1.06, g = 1.03, b = 0.9) => {
      h.group.traverse((o) => { if (o.isMesh && o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { if (m.color && !m.userData.warmed) { m.color.multiply(new THREE.Color(r, g, b)); m.userData.warmed = true; } } });
      h.pivot.children[0].scale.set(sx, sy, sx);
      return h;
    };

    // building footprints (shared exact specs between placement search and houses built here)
    const yawBld = (def) => LEVEL + (def.yawOff || 0);
    const BLDS_WORLD = BLD_DEFS.map((d) => ({ ...d, yaw: yawBld(d), cx: full(d.X, d.Y)[0], cz: full(d.X, d.Y)[1] }));
    const inBldFoot = (x, z, pad = 0.45) => {
      for (const b of BLDS_WORLD) {
        const dx = x - b.cx, dz = z - b.cz, c = Math.cos(b.yaw), s = Math.sin(b.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
        const hw = b.w / 2 + 0.4 + pad;
        if (lx > -hw && lx < hw && lz > -(b.d + 0.4) - pad && lz < 0.4 + pad) return b.id;
      }
      return null;
    };
    const isWetHere = (X, Y) => { const [x, z] = full(X, Y); return K.wet(x, z); };

    // ---- 1. huts, farmstead, roller and rack (positions from painting, footprints registered) -----------------------
    const bldById = Object.fromEntries(BLD_DEFS.map((d) => [d.id, d]));
    const buildHut = (id, o) => {
      const d = bldById[id];
      putNode(d.X, d.Y, (pr) => hipHutNode(H, pr, { w: d.w, d: d.d, ...o }), { yaw: yawBld(d), height: o.wh + o.rh + 0.5 });
      const [x, z] = full(d.X, d.Y); K.claimArea(x, z - 1.3, d.w, d.d);
    };
    buildHut('hutFar', { wh: 1.0, rh: 1.6, tone: 0.55, gab: [0, 1], sag: 0.2 }); yield;
    buildHut('hutLow', { wh: 0.95, rh: 2.0, tone: 0, gab: [0, 1], sag: 0.34 }); yield;
    buildHut('hutTall', { wh: 1.25, rh: 3.0, tone: 0.18, gab: [0, 1], sag: 0.38 }); yield;
    buildHut('gableFar', { wh: 1.45, rh: 1.6, tone: 0.45, gab: [0, 1], sag: 0.18 }); yield;
    buildHut('tiled', { wh: 2.5, rh: 2.0, roof: tilePaint, col: mix(C.tile, C.ochre, 0.36), rag: 0.15, gab: [1, 0], sag: 0.08, run: 1.9 }); yield;
    buildHut('farm', { wh: 2.1, rh: 2.6, tone: 0.06, gab: [0, 1], sag: 0.36, run: 2.0 }); yield;

    { const d = bldById.awning; putNode(d.X, d.Y, (pr) => thatchAwningNode(H, pr, { w: d.w, d: d.d, hF: 2.05, rise: 0.62 }), { yaw: yawBld(d), height: 3.5 });
      K.claimArea(...full(27606, 686), 4.6, 2.8); }
    placeCardAt('dining0', () => dining(0), 27556, 682, { scale: 0.72, turn: 0.05 });
    placeCardAt('dining1', () => dining(1), 27620, 678, { scale: 0.68, turn: -0.08 });
    placeCardAt('bench', bench, 27566, 694, { scale: 0.85 });
    placeCardAt('bench', bench, 27636, 692, { scale: 0.9, turn: 0.06 });
    placeCardAt('bench', bench, 27648, 666, { scale: 0.8, turn: -0.1 });
    placeCardAt('bench', bench, 27425, 678, { scale: 0.8, turn: 0.08 });
    yield;

    placeCardAt('roller', stoneRoller, 26915, 604, { turn: -0.06, scale: 1.3, height: 2 });
    { const [x, z] = full(26925, 618); H.popup(null, null, { node: floorNode(H, 7.6, 3.4), x, z, yaw: LEVEL, height: 0.1, self: true, level: true }); }
    K.claim(...full(26915, 604));
    putNode(26828, 706, (pr) => rackTroughNode(H, pr), { yaw: LEVEL + 0.04, height: 2 });
    K.card(26868, 668, grazingAnimal(), { scale: 0.95, yaw: LEVEL + 0.08 });
    placeCardAt('pig', pigCard, 26850, 681, { scale: 0.9, turn: 0.12 });
    placeCardAt('pig', pigCard, 26878, 684, { scale: 0.8, turn: -0.08 });
    K.claim(...full(26828, 706)); yield;

    // ---- 2. trees ----------------------------------------------------------------------------------------------------
    H.camera.updateMatrixWorld();
    const cam = H.camera, fw = (H.frame && H.frame.w) || 1920, fh = (H.frame && H.frame.h) || 1080;
    const projectW = (wx, wy, wz) => { const v = new THREE.Vector3(wx, wy, wz).project(cam); return [(v.x + 1) * 0.5 * fw, (1 - v.y) * 0.5 * fh]; };
    const screenBoxOfCard = (X, Y, s, lx0, lx1, ly1, yaw = LEVEL) => {
      const [x, z] = full(X, Y), baseY = 0.02 + (z - H.bounds.z0) * 0.0006, c = Math.cos(yaw), k = Math.sin(yaw);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const lx of [lx0, lx1]) for (const ly of [0, ly1]) {
        const p = projectW(x + lx * c * s, baseY + ly * s, z - lx * k * s);
        x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
      }
      return [x0, y0, x1, y1];
    };
    const people = K.data.people || [];
    const boyP = people.find((p) => p.lead), manP = people.find((p) => p.man);
    const boyFoot = boyP ? boyP.foot : 748, manFoot = manP ? manP.foot : 594;
    const padBox = (b, p) => [b[0] - p, b[1] - p, b[2] + p, b[3] + p];
    const boyBox = padBox(screenBoxOfCard(boyP ? boyP.u : 29112, boyFoot, boyP ? boyP.scale : 0.88, -0.44, 0.48, 2.9), 14);
    const manBox = padBox(screenBoxOfCard(manP ? manP.u : 28505, manFoot, manP ? manP.scale : 0.625, -0.34, 0.34, 2.05), 14);
    const SEAL_RECTS = [[29400, 610, 29560, 782], [29345, 190, 29535, 265], [29440, 900, 29587, 995]];
    const sealBoxes = SEAL_RECTS.map(([X0, Y0, X1, Y1]) => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const [X, Y] of [[X0, Y0], [X1, Y0], [X0, Y1], [X1, Y1]]) { const [wx, wz] = full(X, Y), p = projectW(wx, 0.05, wz); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      return [x0 - 10, y0 - 10, x1 + 10, y1 + 10];
    });
    const donkCoreBoxes = [[28565,620,1.19],[28683,650,1.19],[28806,681,1.27],[28922,710,1.19],[29034,739,1.28]].map(([X, Y, s]) => padBox(screenBoxOfCard(X, Y, s, -1.1, 1.35, 2.15, -0.52), 6));
    const inBoxPt = (p, b) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];

    const placeBareNode = (template, fx, fy, o = {}) => {
      const [x, z] = full(fx, fy), s = o.scale ?? 1;
      const h = H.popup(null, null, { node: cloneCardTree(template.node), x, z, scale: s, yaw: o.yaw ?? LEVEL, level: true, height: template.height * s, sway: o.sway ?? 0.05 });
      K.claim(x, z);
      return h;
    };
    for (const [name, def] of Object.entries(HERO)) {
      placeBareNode(bareCardOf(H, traced(def), name === 'F' ? 'pale' : 'ink', 301 + name.charCodeAt(0)), ...def.foot);
      yield;
    }
    const fronts = [];
    for (let i = 0; i < GROVE_FRONT.length; i++) {
      fronts.push(bareCardOf(H, traced(GROVE_FRONT[i]), 'ink', 401 + i));
      placeBareNode(fronts[i], ...GROVE_FRONT[i].foot);
      yield;
    }
    // the same drawings again, smaller, to fill the painted rhythm of dark trunks: [drawing, X, Y, scale]
    for (const [i, X, Y, sc] of [[1, 26338, 728, 0.76], [3, 26748, 726, 0.8], [0, 27268, 752, 0.72]]) placeBareNode(fronts[i], X, Y, { scale: sc });
    for (let i = 0; i < GROVE_BACK.length; i++) {
      let [fx, fy, h, lean, tone] = GROVE_BACK[i];
      while (inBldFoot(...full(fx, fy), 0.2)) fy -= 12;            // behind the hut, never through it
      placeBareNode(bareCardOf(H, slimTree(h, lean, 11 + i), tone, 501 + i), fx, fy);
      yield;
    }
    // the big willow by the farm house: thick trunk leaning right, an extra stem, three round brush crowns
    yield* willow(K, 27605, 604, { height: 292, top: 337, seed: 541, ratio: 1.9, burls: [],
      trunk: [[27605, 604, 17], [27603, 565, 13], [27614, 522, 11], [27642, 484, 11]], second: [[27606, 558, 9], [27660, 530, 8], [27712, 502, 7]] });
    yield* willow(K, 27465, 560, { height: 340, seed: 31, tone: 'grey', girth: 0.6, burls: [] });
    K.claim(...full(27605, 604));
    // willows in the mist along the back: four drawings, placed many times
    const mwCache = new Map();
    for (const [X, fy, ty, v] of MW_SPOTS) {
      const tone = fy < 545 ? 1 : 0, key = v + 6 * tone;
      if (!mwCache.has(key)) { const h = 340 + v * 9; mwCache.set(key, { ...sheetCard(H, [-0.6 * h, 0.6 * h, -10, 1.16 * h], (g) => mistWillowDraw(g, h, 61 + v, MIST_TONES[tone]), 1.4, { thickness: 0.006, edgeColor: MIST_TONES[tone][1], tooth: 0, alphaTest: 0.2 }), h }); yield; }
      const t = mwCache.get(key);
      placeBareNode(t, X, fy, { scale: (fy - ty) / t.h, sway: 0.04 });
    }
    yield;
    // ---- 3. hedges and shrubs (low hedge along hut fronts, clear of roller/rack and door gaps) -------------------------
    const brushes = [];
    for (let i = 0; i < 4; i++) { brushes.push({ node: unitCard(H, [-1.5, 1.5, -0.02, 1.5], (g) => brushDraw(g, 131 + i), 90, { edgeColor: '#4a4030', tooth: 0.2 }), height: 1.5 }); yield; }
    const BRUSH = [ // [X, Y, scale]: in front of the two huts, the hedge round the yard, along the farm front
      [26244, 712, 0.8], [26282, 718, 1.0], [26322, 714, 0.85], [26372, 724, 0.7], [26418, 716, 0.75], [26462, 722, 0.6],
      [26572, 700, 0.65], [26640, 694, 0.8], [26692, 700, 0.95], [26738, 690, 0.75],
      [26938, 640, 0.8], [26975, 634, 1.0], [27018, 642, 0.9], [27058, 636, 0.95], [27096, 646, 0.75],
      [26946, 704, 0.8], [26978, 704, 1.05], [27012, 694, 1.0], [27052, 704, 1.15], [27094, 696, 0.9],
      [27130, 728, 0.8], [27170, 736, 0.95], [27214, 732, 0.7], [27360, 742, 0.75], [27404, 734, 0.9], [27446, 724, 0.65],
      [27690, 708, 0.7], [27718, 716, 0.55] ];
    for (const [i, [X, Y, sc]] of BRUSH.entries()) {
      if (isWetHere(X, Y)) continue;
      placeBareNode(brushes[(i * 7) % 4], X, Y, { scale: sc, yaw: LEVEL + (rnd() - 0.5) * 0.25, sway: 0.08 });
      if (i % 6 === 5) yield;
    }
    yield;

    // ---- 4. low nested earth banks, tufts and rocks in groups along painted dark strokes (item 7) --------------------
    const bankStack = (X, Y, w, k, h = 1.15) => {
      const [x, z] = full(X, Y);
      H.popup(null, null, { node: bankNode(H, w, h, 30 + k), x, z, yaw: LEVEL, height: h, level: true });
    };
    const BANK_SPOTS = [ // [X, Y, length, height]
      [26430, 822, 8, 1.3], [26900, 818, 15, 0.95], [27640, 915, 7, 0.8], [28040, 1000, 12, 1.5],
    ];
    let banksMade = 0;
    for (let i = 0; i < BANK_SPOTS.length; i++) {
      let [X, Y] = BANK_SPOTS[i], t = 0;
      while (isWetHere(X, Y) && t < 8) { Y -= 22; t++; }
      if (isWetHere(X, Y) || inBldFoot(...full(X, Y), 0.1)) continue;
      bankStack(X, Y, BANK_SPOTS[i][2], i, BANK_SPOTS[i][3]); banksMade++;
      if (banksMade % 3 === 0) yield;
    }
    // ~18 tufts and rocks in groups following painted dark strokes
    const TUFTS = [
      [26300, 824, 'r'], [26336, 828, 't'], [26522, 826, 't'], [26558, 830, 'r'], [26962, 822, 't'], [26998, 826, 'r'],
      [27492, 914, 't'], [27528, 920, 't'], [27568, 910, 'r'], [27692, 918, 't'], [27728, 912, 't'], [27822, 916, 't'], [27862, 920, 'r'],
      [26720, 1002, 'r'], [26762, 1006, 't'], [27120, 998, 't'], [27162, 1002, 'r'],
      [26740, 1225, 'r'], [26810, 1235, 'r'], [26865, 1220, 't'],
    ];
    let tuftsMade = 0;
    for (let i = 0; i < TUFTS.length; i++) {
      let [X, Y, kind] = TUFTS[i], t = 0;
      while ((isWetHere(X, Y) || inBldFoot(...full(X, Y), 0.1)) && t < 5) { Y -= 20; t++; }
      if (isWetHere(X, Y) || inBldFoot(...full(X, Y), 0.1)) continue;
      if (kind === 'r') placeCardAt(`rock${i % 3}`, rockCard(i % 3), X, Y, { scale: 0.48 + (i % 3) * 0.08, turn: (rnd() - 0.5) * 0.25 });
      else placeCardAt(`bush${i % 6}-d`, () => bushCard(i % 6, true), X, Y, { scale: 0.34 + (i % 3) * 0.05, turn: (rnd() - 0.5) * 0.2 });
      tuftsMade++;
    }
    // rocks on near sand bank
    for (let i = 0; i < 7; i++) {
      const X = 26700 + i * 62, Y = 1255 + (i % 3) * 22; if (isWetHere(X, Y)) continue;
      placeCardAt(`rock${i % 3}`, rockCard(i % 3), X, Y, { scale: 0.62 + (i % 2) * 0.14 });
    }
    yield;

    // ---- 5. donkey train (1.35x, spread along painted path) and people ---------------------------------------------
    const donkeySpots = [
      [28565, 620, 1.19, 0], [28683, 650, 1.19, 1], [28806, 681, 1.27, 2], [28922, 710, 1.19, 3], [29034, 739, 1.28, 4],
    ];
    const nodders = [];
    const donkeyPrints = [0, 1, 2].map((k) => ({ body: unitCard(H, [-1.35, 1.25, -0.02, 2.6], (g) => donkeyDraw(g, k), 140), head: unitCard(H, [-0.3, 0.9, -0.75, 0.65], (g) => donkeyHeadDraw(g, k), 140) }));
    yield;
    donkeySpots.forEach(([X, Y, s], i) => {
      const k = i % 3, [x, z] = full(X, Y), node = new THREE.Group(), neck = new THREE.Group();
      neck.position.set(0.86, 1.3 + DONKEY_HEAD_Y[k] * 0.3, 0.07); neck.add(cloneCardTree(donkeyPrints[k].head));
      node.add(cloneCardTree(donkeyPrints[k].body), neck);
      const h = H.popup(null, null, { node, x, z, scale: s, yaw: -0.52, level: true, height: 2.5 * s });
      nodders.push({ neck, phase: i * 1.37, h });
      K.claim(x, z);
    });
    yield;
    let figCount = 0, dropped = 0;
    for (const p of people) {
      const fy = p.foot || p.v + 70, s = p.scale || (fy - p.v) / (38 * 2.96);
      let [x, z] = full(p.u, fy);
      if (K.wet(x, z)) [x, z] = full(p.u, fy - 25);
      if (K.wet(x, z)) { dropped++; continue; }
      if (p.lead) K.card(p.u, fy, leadBoy(), { scale: s, yaw: LEVEL + 0.05 });
      else {
        const top = p.man ? mix(C.blue, C.cream, 0.25) : C.ochre, low = p.man ? C.cream : mix(C.ochre, C.straw, 0.35);
        const [pts, m] = K.stamp(`fig-r2-${p.man ? 'm' : 'h'}${p.flip ? 1 : 0}`, () => person({ pose: p.act === 'walk' ? 'walk' : 'fold', top, low, hat: 'cloth', flip: p.flip }));
        H.popup(pts, null, { materials: m, edge: 0.05, x, z, scale: s, yaw: p.yaw != null ? p.yaw : LEVEL + 0.05, sway: 0.08 });
      }
      K.claim(x, z); figCount++;
    }
    yield;

    for (const [i, rect] of [[29408, 610, 29552, 780]].entries()) {
      const [X0, Y0, X1, Y1] = rect, sc = makeSealGroundCard(H, THREE, X0, Y0, X1, Y1, 61 + i * 7);
      H.popup(null, null, { node: sc.node, x: sc.x, z: sc.z, yaw: LEVEL, self: true, level: true, height: 0.3 });
    }

    // ---- 6. pond water + arched plank bridge + low flat punt + crows -------------------------------------------------
    const ba = [28380, 822], bb = [28840, 816], bYaw = yardYaw(ba, bb), [bcx, bcz] = full(28595, 865);
    const bNode = yield* makeBridgeWithWater(H, THREE, bcx, bcz, bYaw, 14.4, 1.85);
    H.popup(null, null, { node: bNode, x: bcx, z: bcz, yaw: bYaw, height: 2.4, self: true, level: true });
    K.claimArea(bcx, bcz - 0.8, 13, 2.2); yield;
    bankStack(28372, 834, 4.6, 41, 0.7); bankStack(28868, 830, 4.6, 43, 0.7); yield;   // both ends run into the bank

    let puntNode = null;
    { const [x, z] = full(28555, 926), py = yardYaw([28450, 912], [28655, 932]);
      const punt = makeSkiffNode(H, THREE, 6.8, 1.5);
      H.popup(null, null, { node: punt, x, z, yaw: py, height: 0.5, self: true, level: true });
      puntNode = punt.userData.rock; }

    const crows = [];
    for (let i = 0; i < 2; i++) {
      const [cx, cz] = full(26650 + i * 180, 560 + i * 40);
      const h = K.prop(`crow${i}`, crowCard(i), { x: cx, z: cz, yaw: 0.12, edge: 0.04 });
      h.group.rotation.order = 'YXZ';
      crows.push({ h, cx, cz, yH: 12.4 + i * 1.5, rx: 7.5 + i * 2.5, rz: 5.0 + i, phase: i * 2.4 });
    }

    K.onStep((t) => {
      for (const n of nodders) {
        const wave = Math.max(0, Math.sin(t * 0.58 + n.phase)) ** 4;
        n.neck.rotation.z = -0.3 * wave * ss(0.8, 1, n.h.p);
      }
      if (puntNode && puntNode.parent) {
        puntNode.rotation.z = Math.sin(t * 0.9) * 0.028;
        puntNode.position.y = 0.02 * Math.sin(t * 1.2);
      }
      for (const c of crows) {
        const a = t * 0.22 + c.phase, p = c.h.p, open = ss(0.85, 1, p);
        c.h.group.position.set(c.cx + Math.cos(a) * c.rx, (c.yH + 0.25 * Math.sin(t * 2.0 + c.phase)) * open + 0.03, c.cz + Math.sin(a) * c.rz);
        c.h.group.rotation.z = Math.sin(a) * 0.1 * open;
      }
    });

    Object.assign(K.ref, {
      hingeCount: H.hinges.length - h0, figures: figCount, droppedFigures: dropped,
      banksMade, tuftsMade, groveCount: GROVE_FRONT.length + 3 + GROVE_BACK.length,
      boxCountTrees: Object.keys(HERO).length, mistWillowVariants: mwCache.size,
      boyBox: boyBox.map(Math.round), manBox: manBox.map(Math.round),
    });
  },
};
