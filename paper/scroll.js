/* ?scroll: the whole painting as one world, travelled from the country (right) to the city (left). Parts near the view
   are built a few groups a frame and stand (they rise if in view), until the button folds them; far ones are thrown away.
   ?scroll&at=<X> starts at a painting px. The reader may zoom, turn and tilt a little. Test hook: window.__scroll. */
import { createHarness } from './harness.js';
import { fitShadow, PRINTS } from './lib/paperkit-3d.js';
import { strolls } from './stroll.js';
import { C } from './pieces.js';
import { ui } from './ui.js';
import { compare } from './compare.js';
import { kit, full, toPainting, TURN, LIGHT, LENS, loadSegment, groundTiles, beyond, disposeObject } from './kit.js';

const IDS = ['city', 'gate', 'street', 'inn', 'bridge', 'wharf', 'village', 'country'];   // left to right
const X0 = 1100, X1 = 28500;             // the ends of the travel, painting px
const LOAD = 4500, DROP = 6500;          // a part is built within LOAD px of the view and thrown away beyond DROP
const SEEN = 1300, NEAR = 2000;          // px from the middle of the view: a part within SEEN is about to be seen; pieces
                                         // within NEAR may be in sight, so they move; beyond, they are simply there
const BUDGET = 12, HURRY = 18;           // ms of building a frame; HURRY when the part is about to be seen
const STROLL = 4, DUE = 2500;            // 漫步: STROLL ms a frame, so the stroll stays smooth, while nothing within DUE px is unbuilt

const S = await Promise.all(IDS.map(async (id, index) => ({ ...(await import(`./segments/${id}.js`)).default, index, state: 'out', hinges: [], objects: [], stats: null })));
// the camera's path: through every part's home [X, Y]. A part may give its own `path` for the travel instead:
// [X, Y, view?] points, a point without view keeping the part's own
const PATH = S.map((s) => s.home || [(s.x[0] + s.x[1]) / 2, 700]);
const TRACK = S.flatMap((s, i) => s.path || [PATH[i]]).sort((a, b) => a[0] - b[0]);
/** piecewise linear through [X, value] points, level past both ends */
const along = (pts, X) => {
  const i = pts.findIndex((p) => p[0] >= X);
  if (i <= 0) return (i < 0 ? pts[pts.length - 1] : pts[0])[1];
  const [a, b] = [pts[i - 1], pts[i]]; return a[1] + (b[1] - a[1]) * (X - a[0]) / (b[0] - a[0]);
};
const yAt = (X) => along(TRACK, X);
const clampX = (X) => Math.min(X1, Math.max(X0, X));
// each part's own view (the one it was accepted at), held over its middle and blended across the seams
const P = { pitch: 41, dist: 65, fov: 26, yaw: 0 };
const VIEWS = Object.fromEntries(['pitch', 'dist', 'yaw'].map((k) => [k, S.flatMap((s) => { const m = Math.min(1000, (s.x[1] - s.x[0]) / 3), v = s.view?.[k] ?? P[k]; return s.path ? [[s.x[0] + m, v], ...s.path.map((p) => [p[0], p[2]?.[k] ?? v])] : [[s.x[0] + m, v], [s.x[1] - m, v]]; }).sort((a, b) => a[0] - b[0])]));
const viewAt = (X) => ({ pitch: along(VIEWS.pitch, X), dist: along(VIEWS.dist, X), yaw: along(VIEWS.yaw, X) });
const asked = Number(new URLSearchParams(location.search).get('at'));
let x = clampX(asked || X1), goal = x;

const [sx, sz] = full(x, yAt(x));
const H = createHarness({ ground: C.page, view: { ...P, ...viewAt(x), target: [sx, 2.6, sz] }, bounds: { x0: -470, x1: 470, z0: -110, z1: 110 },
  roam: true, focus: [sx, 2.6, sz], autoOpen: false, light: LIGHT, lens: LENS });
beyond(H);

// ---- camera -----------------------------------------------------------------------------------------------------------
const rad = Math.PI / 180, lit = { x: 1e9, z: 0 }, lim = (v, a, b) => Math.min(b, Math.max(a, v));
// the reader's own view, on top of the part's: yaw and pitch (deg added), zoom (x dist), up (world units along the ground,
// away from the camera). own: where it is going; view: where it is
const HOME = { yaw: 0, pitch: 0, zoom: 1, up: 0 }, TINY = { yaw: 0.02, pitch: 0.02, zoom: 5e-4, up: 0.005 }, own = { ...HOME }, view = { ...HOME };
const lowest = (zoom) => 30 + 12 * lim((1 - zoom) / 0.6, 0, 1);   // close in, a low camera would sit behind the roofs
const pitchAt = (X, o) => lim(viewAt(X).pitch + o.pitch, lowest(o.zoom), 60);
// how far left the view may turn, by X: further, and the flat figures of these streets stand edge-on. The reader's turn is
// kept, so it comes back past such a stretch
const LEFT = [[1500, -7], [2500, -20], [12000, -20], [12700, -7], [13700, -7], [14400, -20]];
const yawAt = (X, o) => Math.max(o.yaw, along(LEFT, X));
// how far up the painting the view's centre may go (painting Y, 0 = top) and how far down
// NEARTREE: close in (zoom under 0.6), where the far side stops instead, short of the crowns the camera would pass through
const FAR = 150, NEARBY = 1250, NEARTREE = [[1600, 370], [2300, FAR], [19900, FAR], [20500, 450], [21200, 450], [21800, FAR], [26600, FAR], [27000, 250], [27300, 250], [27700, FAR]];
/** [lowest, highest] `up` at X */
const upRange = (X, zoom) => {
  const [tx, tz] = full(X, yAt(X)), a = viewAt(X).yaw * rad, y = toPainting(tx, tz)[1];
  const per = toPainting(tx - Math.sin(a), tz - Math.cos(a))[1] - y;   // < 0
  const far = FAR + (along(NEARTREE, X) - FAR) * lim((0.6 - zoom) / 0.2, 0, 1);
  return [Math.min(0, (NEARBY - y) / per), Math.max(0, (far - y) / per)];
};
const upAt = (X, o) => lim(o.up, ...upRange(X, o.zoom));   // the reader's `up` is kept, as the turn is
/** what the camera looks at: the path, moved by `up` */
const spot = (X, o) => {
  const [tx, tz] = full(X, yAt(X)), u = upAt(X, o), a = viewAt(X).yaw * rad;
  return [tx - Math.sin(a) * u, tz - Math.cos(a) * u];
};
const eye = (X, v, o = HOME) => {
  const [tx, tz] = spot(X, o), { dist, yaw } = viewAt(X), pitch = pitchAt(X, o), a = (yaw + yawAt(X, o)) * rad, flat = Math.cos(pitch * rad) * dist * o.zoom;
  return v.set(tx + Math.sin(a) * flat, 2.6 + Math.sin(pitch * rad) * dist * o.zoom, tz + Math.cos(a) * flat);
};
let hazed = 1, sharp;
/** haze and sharp band for a view `zoom` times the part's distance, `steep` times its tan(pitch) */
const lens = (c, zoom, steep) => {
  if (zoom !== hazed) { hazed = zoom; c.post.o.hazeStart = LENS.hazeStart * hazed; c.post.o.hazeEnd = LENS.hazeEnd * hazed; c.post.apply(); }   // the haze keeps its place in the frame
  // the lens's sharp band is a share of the focus distance, and narrower the steeper it looks: widened to match, or a
  // close or steep view is blurred all over
  sharp ??= [c.post.o.focusBand, c.post.o.ramp];
  const deep = Math.min(5, Math.max(1, 1 / zoom) * Math.max(1, steep));
  c.post.o.focusBand = sharp[0] * deep; c.post.o.ramp = sharp[1] * deep;
};
/** the key light's shadow follows what is looked at */
const light = (c) => { if (Math.hypot(c.target.x - lit.x, c.target.z - lit.z) > 2) { lit.x = c.target.x; lit.z = c.target.z; fitShadow(c.lights, c.target); } };
let walking = null;          // 漫步 (walk.js), loaded when first asked for; it takes the camera while it is on
// click to focus: `picked` is where the lens was asked to focus (null: it follows the target). It eases there, or back,
// from `from` in half a second; `shown` is where it is
let picked = null, eased = 1, post;
const shown = new H.THREE.Vector3(), from = new H.THREE.Vector3(), follow = new H.THREE.Vector3();
const focusOn = (p) => { if (!p && !picked) return; from.copy(shown); picked = p; eased = 0; };
H.setCameraController((t, dt, c) => {
  post = c.post; post.grade.uniforms.uFocusW.value = c.target;   // haze and light falloff stay with the view, not the focus
  if (walking?.camera(c, dt)) return light(c);
  const k = 1 - Math.exp(-dt * 5);
  x += (goal - x) * k;
  for (const i in view) view[i] = Math.abs(own[i] - view[i]) < TINY[i] ? own[i] : view[i] + (own[i] - view[i]) * k;
  const [tx, tz] = spot(x, view);
  c.target.set(tx, 2.6, tz); eye(x, c.camera.position, view); c.camera.lookAt(c.target);
  follow.set(tx, 2.6, tz + 0.6); shown.copy(picked || follow);
  if (eased < 1) { eased = Math.min(1, eased + dt / 0.5); shown.lerpVectors(from, picked || follow, eased * eased * (3 - 2 * eased)); H.touch(); }   // the harness does not see the lens move
  c.setFocus(shown.x, shown.y, shown.z);
  lens(c, view.zoom, Math.tan(pitchAt(x, view) * rad) / Math.tan(viewAt(x).pitch * rad));
  light(c);
});

// ---- parts: fetch, ground, build in slices, dispose --------------------------------------------------------------------
const away = (s, X) => Math.max(0, s.x[0] - X, X - s.x[1]);   // px from the view to the part
let job = null;                                                // the one part being built
const fetched = (s) => s.pre ||= loadSegment(s);               // art and people, asked for one part ahead

async function begin(s) {
  s.state = 'fetching';
  const t0 = performance.now(), data = await fetched(s).catch((e) => { console.error(e); return null; });
  s.pre = null;
  if (!data) { s.state = 'failed'; job = null; return; }
  s.data = data; s.state = 'ground'; s.jobs = []; s.next = 0; s.hidden = []; s.stats = { t0, ms: 0, slices: 0, worst: 0, ground: 0, wall: 0 };
}

const keep = new H.THREE.Vector3(), at = new H.THREE.Vector3();
function slice(s) {
  const t = performance.now();
  if (s.state === 'ground') {                                   // a tile of the strip drawn, then uploaded: a frame each
    if (!s.strip) { s.strip = new H.THREE.Group(); s.strip.visible = false; s.tiles = groundTiles(H, s, s.data.art, { ppu: 22, index: s.index }); H.scene.add(s.strip); s.objects.push(s.strip); }
    if (s.tile) { H.renderer.initTexture(s.tile.material.map); s.strip.add(s.tile); s.tile = null; }
    else if (!(s.tile = s.tiles.next().value)) { s.strip.visible = true; s.K = kit(H, { seed: s.seed, data: s.data }); s.gen = s.build(s.K); s.state = 'building'; }
    s.stats.ground = Math.max(s.stats.ground, performance.now() - t); return;
  }
  // First build() runs through, only cutting: each print goes on s.jobs. Then the prints are inked one at a time. An
  // object stays hidden until every print queued before it was made is done. (No initTexture for the cards: a print is
  // uploaded when it is first seen, so what is never seen takes no GPU memory)
  const ease = walking?.on && !S.some((p) => p.state !== 'in' && away(p, x) < DUE);   // the stroll is slow: parts start far ahead of it
  const budget = ease ? STROLL : away(s, x) < SEEN ? HURRY : BUDGET;
  keep.copy(H.camera.position); eye((s.home || [(s.x[0] + s.x[1]) / 2])[0], H.camera.position);   // pieces turn to the part's own view
  do {
    const a = performance.now();
    if (s.gen) {
      const had = new Set(H.scene.children), hinges = H.hinges.length;
      PRINTS.queue = s.jobs;
      try { if (s.gen.next().done) s.gen = null; } catch (e) { console.error(e); s.gen = null; }
      PRINTS.queue = null; s.stats.slices++;
      const made = H.scene.children.filter((o) => !had.has(o));
      s.objects.push(...made);
      // hinges too: a piece on a deck goes under a parent that may be showing already
      for (const o of [...made, ...H.hinges.slice(hinges).map((h) => h.group)]) if (o.visible) { o.visible = false; s.hidden.push([o, s.jobs.length]); }
    } else if (s.next < s.jobs.length) {
      try {
        s.run ||= s.jobs[s.next]();
        const step = s.run.next();
        if (step.done) { s.jobs[s.next++] = null; s.run = null; }
      } catch (e) { console.error(e); s.jobs[s.next++] = null; s.run = null; }
    }
    s.stats.worst = Math.max(s.stats.worst, performance.now() - a);
    while (!s.gen && s.hidden.length && s.hidden[0][1] <= s.next) s.hidden.shift()[0].visible = true;
  } while ((s.gen || s.next < s.jobs.length) && performance.now() - t < budget);
  H.camera.position.copy(keep);
  for (let i = H.hinges.length - 1; i >= 0 && !H.hinges[i].seg; i--) { H.hinges[i].seg = s; s.hinges.push(H.hinges[i]); }
  s.stats.ms += performance.now() - t;
  if (!s.gen && s.next >= s.jobs.length) {
    s.stats.prints = s.jobs.length;
    H.scene.updateMatrixWorld();
    for (const h of s.hinges) { h.group.getWorldPosition(at); h.X = toPainting(at.x, at.z)[0]; h.want = 0; }
    pose(s); s.state = 'in'; stroll.add(s, s.hinges, s.K); s.stats.wall = performance.now() - s.stats.t0; s.data = s.jobs = null; job = null;
  }
}

function drop(s) {
  H.hinges.splice(0, H.hinges.length, ...H.hinges.filter((h) => h.seg !== s));
  for (const o of s.objects) disposeObject(H, o);
  s.K?.dispose();
  stroll.drop(s);
  s.objects = []; s.hinges = []; s.K = s.gen = s.data = s.strip = s.tiles = s.tile = null; s.state = 'out';
}

// ---- standing and folded ------------------------------------------------------------------------------------------------
const stroll = strolls(H);
let folded = false, flapAt = 0, sliced = -1;
/** how much more of the painting the frame holds than at the part's own view */
const wide = () => {
  const flat = (a) => Math.sin(a * rad) / Math.sin((a - P.fov / 2) * rad);
  return lim(view.zoom * flat(pitchAt(x, view)) / flat(viewAt(x).pitch) * (1 + Math.abs(yawAt(x, view)) / 60), 1, 2.2);
};
function pose(s) {
  const want = folded ? 0 : 1;
  for (const h of s.hinges) {
    if (h.want === want) continue;
    h.want = want; const d = Math.abs(h.X - x) / wide();
    if (d >= NEAR) { h.reset(want); continue; }
    h.set(want, want ? d / SEEN * 0.7 + h.jit * 8 : h.jit * 4);
    const t = performance.now();
    if (t - flapAt > 500) { flapAt = t; H.recordFlap({ size: h.size, up: !!want, pan: Math.sign(h.X - x) * 0.6, distance: 2, seed: h.id }); }   // one flap a gesture, not one a piece
  }
}
function fold(f) { folded = !!f; H.sound.unlock(); for (const s of S) if (s.state === 'in') pose(s); show(folded); }
const show = ui([['滚轮 / 拖动', '沿画卷前行（滚轮向下、向右拖：进城；反向：出城）；上下拖看后排或前排，不用放大'],
  ['对焦', '单击画面，点哪里哪里清楚；再拖动画面后恢复自动对焦'],
  ['缩放', 'Ctrl / Cmd + 滚轮，或在触控板、触屏上双指捏合'], ['转动视角', '右键拖动，或 Shift + 左键拖动：左右转、上下俯仰；触屏：双指旋转、双指上下滑'],
  ['复位', '双击画面，或右上角「复位」（停在原处）'], ['← →', '走一小段'], ['PageUp / PageDown', '走一大段'],
  ['Home / End', '回到郊外卷首 / 直达城内'], ['底部地名', '直达该段'], ['右上角「折叠」', '收起或立起整卷']], fold, H);

// ---- the loading notice (index.html): the part being built and how far it is -----------------------------------------
const note = document.getElementById('qm-load');
if (note) note.dataset.live = 1;
const due = () => S.filter((s) => s.state === 'out' && Math.min(away(s, x), away(s, goal)) < LOAD).sort((a, b) => away(a, goal) - away(b, goal));
let said = '';
function tell() {
  if (!note) return;
  if (!job && due().length) return;   // between two parts: the next one begins in the next step
  let text = '', far = '';
  const lost = !job && S.find((s) => s.state === 'failed' && Math.min(away(s, x), away(s, goal)) < SEEN);
  if (job) {
    text = `正在加载 ${job.name}…`;
    far = job.state === 'fetching' ? '读取' : job.state === 'ground' ? '铺地' : job.gen ? '剪裁' : `印制 ${Math.floor(100 * job.next / (job.jobs?.length || 1))}%`;
  } else if (lost) text = `${lost.name} 加载失败，请刷新页面`;
  if (text + far === said) return;
  said = text + far; note.hidden = !text;
  if (note.firstChild.textContent !== text) note.firstChild.textContent = text;   // read out once a part, not each percent
  note.lastChild.textContent = far;
}

H.onStep(() => {
  if (!job) {
    const next = due()[0];
    if (next) { job = next; begin(next); }
  } else if ((job.state === 'ground' || job.state === 'building') && sliced !== frameNo) { sliced = frameNo; slice(job); H.touch(); }   // once a drawn frame: after a slow one the harness runs several steps
  for (const s of S) {
    if (Math.min(away(s, x), away(s, goal)) <= DROP) continue;
    if (s.state === 'in') drop(s);
    s.pre = null;   // asked for ahead, then left behind
  }
  const log = window.__papercraft?.flapEvents; if (log && log.length > 200) log.length = 0;   // an endless visit keeps no score
  if (job && job.state !== 'fetching') { const after = due()[0]; if (after) fetched(after).catch(() => {}); }
  tell();
  mark();
});

// ---- input ------------------------------------------------------------------------------------------------------------
const go = (X) => { focusOn(null); goal = clampX(X); if (Math.abs(goal - x) > 4000) x = goal - Math.sign(goal - x) * 900; };   // a long jump lands near and glides in
const el = H.renderer.domElement;
const perPx = () => 33 * 2 * viewAt(x).dist * view.zoom * Math.tan(P.fov / 2 * rad) / el.clientHeight;   // painting px per screen px at the target
const reset = document.createElement('button');
reset.type = 'button'; reset.className = 'qm-reset'; reset.textContent = '复位'; reset.hidden = true;
const panel = document.querySelector('.qm-panel');   // ui.js makes none on a capture, the tour or a film
panel?.querySelector('.qm-link').before(reset);
// 对比: the original painting beside the model (compare.js); while it is on the view is not turned
const comparing = panel ? compare({ H, row: panel.querySelector('.qm-row'), turn: () => aim({}) }) : null;
/** a new goal for the reader's view (missing keys stay), inside the limits */
function aim(v) {
  Object.assign(own, v);
  const base = viewAt(x).pitch;
  own.zoom = lim(own.zoom, 0.4, 1.3); own.yaw = lim(own.yaw, v && 'yaw' in v ? along(LEFT, x) : -20, 20); own.pitch = lim(own.pitch, 30 - base, 60 - base);
  if (v && 'up' in v) own.up = upAt(x, own);
  if (comparing?.on) own.yaw = own.pitch = 0;
  reset.hidden = Object.keys(HOME).every((i) => own[i] === HOME[i]);
}
/** tilt by `dy` screen px from the pitch offset `from`; down raises the camera */
const tilt = (from, dy) => {
  if (!dy) return;
  const base = viewAt(x).pitch, low = lowest(own.zoom) - base;
  aim({ pitch: lim(Math.max(from, low) + dy * 0.15, low, 60 - base) });
};
/** the ground follows the hand: along the painting, and up and down the picture */
const haul = (dx, dy) => {
  focusOn(null);
  const k = perPx() / 33, d = yawAt(x, view) * rad, a = dx * k, b = dy * k / Math.sin(pitchAt(x, view) * rad);
  goal = clampX(goal - (a * Math.cos(d) + b * Math.sin(d)) * 33);
  aim({ up: upAt(x, own) - a * Math.sin(d) + b * Math.cos(d) });
};
/** 复位 and double click: the part's own view, the lens following it again */
const home = () => { focusOn(null); aim(HOME); };

// a still click: the lens focuses on what is under the pointer, the camera stays
const ray = new H.THREE.Raycaster(), ground = new H.THREE.Plane(new H.THREE.Vector3(0, 1, 0), 0), ndc = new H.THREE.Vector2();
const texel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
texel.canvas.width = texel.canvas.height = 1;
/** false where the ray went through a hole of a print */
const solid = ({ object, face, uv }) => {
  const m = [object.material].flat()[face.materialIndex] || object.material, t = m.alphaMap || m.map;
  if (!m.visible) return false;
  if (!(m.alphaTest > 0 || m.transparent) || !t?.image || !uv) return true;
  t.updateMatrix();
  const p = t.transformUv(uv.clone()), img = t.image;
  texel.clearRect(0, 0, 1, 1); texel.drawImage(img, Math.min(img.width - 1, p.x * img.width | 0), Math.min(img.height - 1, p.y * img.height | 0), 1, 1, 0, 0, 1, 1);
  return texel.getImageData(0, 0, 1, 1).data[m.alphaMap ? 1 : 3] / 255 > (m.alphaTest || 0.1);
};
function click(e) {
  if (walking?.on || !post?.dof.visible || comparing?.covers(e.clientX)) return;   // no lens, or the flat painting is there
  const r = el.getBoundingClientRect(), meshes = [];
  ray.setFromCamera(ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), H.camera);
  H.scene.traverseVisible((o) => { if (o.isMesh) meshes.push(o); });
  const hit = ray.intersectObjects(meshes, false).find(solid), p = hit ? hit.point : ray.ray.intersectPlane(ground, new H.THREE.Vector3());
  if (p) focusOn(p);
}
el.style.touchAction = 'none';
el.addEventListener('wheel', (e) => {                            // down / left swipe: on toward the city; with Ctrl/Cmd (and a pinch): zoom
  e.preventDefault(); const unit = e.deltaMode ? 16 : 1, k = unit * perPx();
  if (e.ctrlKey || e.metaKey) return aim({ zoom: own.zoom * Math.exp(lim(e.deltaY * unit, -25, 25) * 0.01) });
  focusOn(null);
  goal = clampX(goal + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : -e.deltaY) * k);
}, { passive: false });
const fingers = new Map(); let two = null, slid = [0, 0];       // slid: how far the last two presses moved (a double click is two still ones)
const pair = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(b.x - a.x, b.y - a.y) || 1, a: Math.atan2(b.y - a.y, b.x - a.x), y: (a.y + b.y) / 2 }; };
const past = (v, dead) => Math.sign(v) * Math.max(0, Math.abs(v) - dead);   // a pinch alone neither turns nor tilts
el.addEventListener('pointerdown', (e) => {
  if (fingers.size > 1) return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, turn: e.button === 2 || e.shiftKey });
  el.setPointerCapture(e.pointerId); H.sound.unlock(); slid = [slid[1], 0];
  if (fingers.size === 2) { two = { ...pair(), zoom: own.zoom, yaw: yawAt(x, own), pitch: own.pitch }; slid[1] = 99; }
});
el.addEventListener('pointermove', (e) => {
  const f = fingers.get(e.pointerId); if (!f) return;
  const dx = e.clientX - f.x, dy = e.clientY - f.y;
  if (fingers.size === 1 && slid[1] < 6 && Math.hypot(dx, dy) < 6) return;   // a tap's jitter moves nothing (nothing is lost: f stays put)
  f.x = e.clientX; f.y = e.clientY; slid[1] += Math.abs(dx) + Math.abs(dy);
  if (fingers.size === 2) {
    const now = pair(), twist = Math.atan2(Math.sin(now.a - two.a), Math.cos(now.a - two.a)) / rad;
    aim({ zoom: two.zoom * two.d / now.d, ...(past(twist, 4) && { yaw: two.yaw + past(twist, 4) }) }); tilt(two.pitch, past(now.y - two.y, 12));
  } else if (f.turn) { if (dx) aim({ yaw: yawAt(x, own) - dx * 0.15 }); tilt(own.pitch, dy); }
  else haul(dx, dy);
});
el.addEventListener('pointerup', (e) => { const f = fingers.get(e.pointerId); if (f && !f.turn && e.button === 0 && fingers.size === 1 && slid[1] < 6) click(e); });
for (const up of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(up, (e) => { fingers.delete(e.pointerId); });
el.addEventListener('contextmenu', (e) => e.preventDefault());
el.addEventListener('dblclick', () => { if (Math.max(...slid) < 6) home(); });
reset.onclick = () => { reset.blur(); home(); };
addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -500, ArrowRight: 500, PageDown: -2000, PageUp: 2000, Home: 1e9, End: -1e9 }[e.code];
  if (step === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault(); H.sound.unlock(); go(goal + step);
});

// ---- the position bar -------------------------------------------------------------------------------------------------
const bar = document.createElement('nav');
bar.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:2px;padding:4px 8px;border-radius:999px;background:rgba(244,234,208,0.78);font:15px "QM Kai",serif;z-index:10;white-space:nowrap;max-width:96vw;overflow-x:auto';
const names = S.map((s, i) => {
  const b = document.createElement('button'); b.textContent = s.name; b.onclick = () => { b.blur(); H.sound.unlock(); go(PATH[i][0]); aim({ up: 0 }); };   // a named place: its composed view
  b.style.cssText = 'border:0;background:none;color:#4a3d33;font:inherit;padding:3px 7px;border-radius:999px;cursor:pointer';
  bar.appendChild(b); return b;
});
if (!new URLSearchParams(location.search).has('capture')) { document.body.appendChild(bar); document.getElementById('hint')?.remove(); }

// ---- 漫步 -------------------------------------------------------------------------------------------------------------
async function enter(dir, X) {
  const mode = await import('./walk.js');
  walking ??= mode.walk({ H, S, PATH, bar, viewAt, lens, left: (X) => along(LEFT, X), K: (id) => S.find((s) => s.id === id)?.K,
    followX(X) { x = goal = clampX(X); }, unfold() { if (folded) fold(false); Object.assign(own, HOME); Object.assign(view, HOME); reset.hidden = true; },
    normal: () => ({ target: new H.THREE.Vector3(spot(x, view)[0], 2.6, spot(x, view)[1]), eye: eye(x, new H.THREE.Vector3(), view) }) });
  comparing?.off(); shut(); picked = null; eased = 1; walking.start(dir, X);
}
const stride = document.createElement('button'), menu = document.createElement('div');
stride.type = 'button'; stride.className = 'qm-walk'; stride.textContent = '漫步'; stride.setAttribute('aria-expanded', false);
menu.className = 'qm-menu'; menu.hidden = true; menu.setAttribute('role', 'group'); menu.setAttribute('aria-label', '漫步');
const shut = () => { menu.hidden = true; stride.setAttribute('aria-expanded', false); };
addEventListener('pointerdown', (e) => { if (e.target !== stride && !menu.contains(e.target)) shut(); }, true);
addEventListener('keydown', (e) => { if (e.code === 'Escape' && !menu.hidden) { shut(); stride.focus(); } });
menu.innerHTML = '<button type="button">进城</button><button type="button">出城</button><button type="button">从这里开始</button>';
stride.onclick = (e) => {
  menu.hidden = !menu.hidden; stride.setAttribute('aria-expanded', !menu.hidden);
  if (!menu.hidden && !e.detail) menu.firstChild.focus(); else stride.blur();   // by keyboard the focus goes in
};
[...menu.children].forEach((b, i) => { b.onclick = () => { b.blur(); H.sound.unlock(); shut(); enter(i === 1 ? 'out' : 'in', i === 2 ? x : undefined); }; });
const asks = new URLSearchParams(location.search);
if (panel) {
  const row = panel.querySelector('.qm-row');
  row.prepend(stride); row.after(menu);
  if (asks.has('stroll')) enter(asks.get('stroll'), asked || undefined);
}
let current = -1;
function mark() {
  const i = S.findIndex((s) => x < s.x[1]), n = i < 0 ? S.length - 1 : i;
  if (n === current) return;
  if (current >= 0) Object.assign(names[current].style, { background: 'none', color: '#4a3d33' });
  Object.assign(names[n].style, { background: '#b8442c', color: '#f7f0e2' }); current = n;
}

let frameNo = 0;   // counted per drawn frame, not per step: a slow frame runs several steps
(function count() { frameNo++; requestAnimationFrame(count); })();

H.start();

window.__scroll = {
  walkers: () => stroll.walkers(),
  go, snap(X) { x = goal = clampX(X); }, fold,
  look(v) { aim(v || HOME); Object.assign(view, own); },
  get view() { return { yaw: yawAt(x, view), pitch: pitchAt(x, view) - viewAt(x).pitch, zoom: view.zoom, up: upAt(x, view) }; },
  get focus() { return picked ? picked.toArray() : null; },
  get folded() { return folded; },
  get x() { return x; },
  get busy() { return !!job || S.some((s) => s.state === 'out' && away(s, goal) < LOAD); },
  state: () => S.map((s) => `${s.id}:${s.state}`),
  stats: () => Object.fromEntries(S.filter((s) => s.stats).map((s) => [s.id, s.stats])),
  memory: () => ({ ...H.renderer.info.memory, hinges: H.hinges.length, scene: H.scene.children.length, hooks: H.stepHooks.length }),
};
