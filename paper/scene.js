/* 清明上河图 · 纸雕: the entry. No query (or ?scroll, ?at=<X>): the whole painting as one world (scroll.js). ?tour: the
   guided tour. ?seg=<name>: one part alone (segments/<name>.js), &film: its 10 s clip (&film=<mode> for a part with more
   than one); ?film without seg is the 虹桥's. ?cinema: the film in 25 shots (cinema.js). */
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { createHarness } from './harness.js';
import { C } from './pieces.js';
import { fitShadow } from './lib/paperkit-3d.js';
import { kit, full, TURN, LIGHT, LENS, loadSegment, groundStrip, beyond, viewer, defaultFilm } from './kit.js';
import { ui } from './ui.js';
import { strolls } from './stroll.js';

const q = new URLSearchParams(location.search);
// signs are drawn on canvas: their font has to be there before the first print
if (!(await document.fonts.load('bold 100px "QM Kai"', '店')).length) console.error('the sign font did not load');
if (q.has('tour')) await import('./tour.js');
else if (q.has('cinema')) await import('./cinema.js');
else if (q.has('seg') || q.has('film')) await single(q.get('seg') || 'bridge', q.get('film'));
else await import('./scroll.js');

async function single(id, film) {
  if (!/^[a-z]+$/.test(id)) throw new Error(`no segment "${id}"`);
  const s = (await import(`./segments/${id}.js`)).default;
  const data = await loadSegment(s, { art: !s.ground });
  const [x0, x1] = s.x, corners = [full(x0, 0), full(x1, 0), full(x0, 1400), full(x1, 1400)], xs = corners.map((p) => p[0]), zs = corners.map((p) => p[1]);
  const bounds = s.bounds || { x0: Math.min(...xs) - 12, x1: Math.max(...xs) + 12, z0: Math.min(...zs) - 12, z1: Math.max(...zs) + 12 };
  const [hx, hz] = full(...(s.home || [(x0 + x1) / 2, 700])), target = s.target || [hx, 2.6, hz], focus = s.focus || [target[0], 2.6, target[2] + 0.6];
  const H = createHarness({ ground: C.page, view: { pitch: 41, dist: 65, fov: 26, ...s.view, target }, bounds,
    roam: true, focus, autoOpen: film === null, light: LIGHT, lens: LENS });
  const K = kit(H, { seed: s.seed, film, data });
  if (s.ground) await s.ground(H, K);
  else { beyond(H); H.scene.add(groundStrip(H, s, data.art, { ppu: 33 })); }
  for (const _ of s.build(K));                       // the page shown alone builds in one go
  if (film !== null) (s.film || defaultFilm)(H, K, film);
  H.start();
  document.getElementById('qm-load')?.remove();   // built in one go: no progress to tell
  // the harness centres its shadow map near the world's origin: move it to the part (the bridge page keeps its own)
  if (!s.ground && !H.cameraController) fitShadow(H.lights, { x: target[0], y: 0, z: target[2] });
  if (film !== null) return;
  const stroll = strolls(H); stroll.add(id, H.hinges, K); window.__stroll = stroll;
  viewer(H, focus, { slope: s.slope ?? Math.tan(TURN), ...limitsFor(s), ...s.limits });
  const show = ui([['左键拖动', '转动视角'], ['右键拖动 / 方向键 / WASD', '平移'], ['滚轮', '拉近拉远'], ['双击', '回到初始视角'],
    ['触屏', '单指转动，双指平移、缩放'], ['右上角「折叠」', '收起或立起']], (folded) => { H.sound.unlock(); H.setOpen(!folded); show(folded); }, H);
}
// how far a part wider than the frame lets the view travel, unless it says so itself
function limitsFor(s) { const spare = Math.max(0, (s.x[1] - s.x[0]) / 66 - 22); return { west: spare, east: spare }; }
