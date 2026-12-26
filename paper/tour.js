/* ?tour: the player of the film of the whole scroll. The storyboard is tour-path.js; the parts of the world are built
   synchronously inside the step that needs them and thrown away when far, so the fixed clock gives the same frames every
   run. &from=SEC starts the clock there (stills, previews). Test hook: window.__tour.
   ?cinema plays another film with it: cinema.js leaves its path and its own rules (R) in globalThis.__film. */
import { createHarness } from './harness.js';
import { fitShadow } from './lib/paperkit-3d.js';
import { polarCameraPos } from './lib/paper-motion.js';
import { renderScoreOffline } from './lib/paper-music.js';
import { C } from './pieces.js';
import { kit, full, toPainting, LIGHT, LENS, loadSegment, groundTiles, beyond, disposeObject } from './kit.js';

const R = globalThis.__film ?? {};
const path = R.path ?? await import('./tour-path.js');
const { camAt, timeAt, ss, DURATION, FOV, AIM_Y, FOLD_UP, FOLD_DOWN } = path;
const IDS = ['city', 'gate', 'street', 'inn', 'bridge', 'wharf', 'village', 'country'];   // left to right
const LOAD = 4500, DROP = 6500;   // a part is built within LOAD px of the lens and thrown away beyond DROP
const EDGE = -1, NEAR = -1.45;    // a piece ahead rises as it comes in at the frame's left edge (-1); one close to the lens before that
const SOAK = 0.2;                 // seconds a flat piece takes to come out of the silk, or to sink into it, foot first
const AHEAD = 2600;               // but never farther than this ahead of the lens, px (more as the lens stands farther off)

const S = await Promise.all(IDS.map(async (id, index) => {
  const s = { ...(await import(`./segments/${id}.js`)).default, index, in: false, hinges: [], objects: [], steps: [] };
  s.data = await loadSegment(s);
  return s;
}));
const optional = (file) => import(file).catch((e) => { console.error(file, e); return {}; });
const [boats, folk, score] = await Promise.all(['./tour-boats.js', './tour-folk.js', R.path ? './cinema-score.js' : './tour-score.js'].map(optional));

const FROM = Math.max(0, Number(new URLSearchParams(location.search).get('from')) || 0);
let T = FROM, flapAt = -1;

const rad = Math.PI / 180;
/** the camera position and target at film time t */
function lens(t) {
  if (R.lens) return R.lens(t);
  const c = camAt(t), [x, z] = full(c.X, c.Y), target = [x, AIM_Y, z];
  const drift = 0.12 * ss(0, 6, t) * ss(0, 6, DURATION - t);
  return { c, target, pos: polarCameraPos({ target, azim: c.yaw * rad, pitchDeg: c.pitch, dist: c.dist, time: t, drift }) };
}

const first = lens(0);   // whatever from= is: the harness takes its bounds, and so the height a piece stands at, from this view
const H = createHarness({ ground: C.page, view: { pitch: first.c.pitch, dist: first.c.dist, fov: FOV, yaw: first.c.yaw, target: first.target, ...R.view },
  bounds: { x0: -470, x1: 470, z0: -110, z1: 110 }, roam: true, focus: first.target, autoOpen: false, light: LIGHT, lens: LENS });
beyond(H);
document.getElementById('hint')?.remove();

// ---- parts ------------------------------------------------------------------------------------------------------------
const away = (s, X) => Math.max(0, s.x[0] - X, X - s.x[1]);
const keep = new H.THREE.Vector3(), at = new H.THREE.Vector3(), box = new H.THREE.Box3();
const eye = new H.THREE.PerspectiveCamera(), v3 = new H.THREE.Vector3(), HALF = Math.tan(FOV * Math.PI / 360) * 16 / 9;

function build(s) {
  const had = new Set(H.scene.children), h0 = H.hinges.length;
  H.seedByPlace(1000 * (s.index + 1));
  keep.copy(H.camera.position);
  H.camera.position.fromArray(R.home ? R.home(s) : lens(path.timeAt(s.home?.[0] ?? (s.x[0] + s.x[1]) / 2)).pos);   // pieces turn to the film's own view of the part
  const done = R.turn?.(H);
  const strip = new H.THREE.Group();
  for (const tile of groundTiles(H, s, s.data.art, { ppu: 22, index: s.index })) strip.add(tile);
  H.scene.add(strip);
  s.K = kit(H, { seed: s.seed, data: structuredClone({ people: s.data.people }),
    film: s.id === 'bridge' ? 'tour' : null });   // the bridge's wavers get their arms as separate pieces (bridge.js's only use of it)
  try { for (const _ of s.build(s.K)); } catch (e) { console.error(e); }
  H.camera.position.copy(keep);
  const claim = () => {
    H.scene.updateMatrixWorld();
    for (let i = H.hinges.length - 1; i >= h0; i--) {
      const h = H.hinges[i]; if (h.seg) continue;
      h.group.getWorldPosition(at); h.X = toPainting(at.x, at.z)[0]; h.seg = s; s.hinges.push(h);
      // where it is and how wide, standing
      h.reset(1); H.scene.updateMatrixWorld(); box.setFromObject(h.group); h.reset(0);
      h.mid = box.isEmpty() ? at.clone() : box.getCenter(new H.THREE.Vector3()); h.wide = box.isEmpty() ? 0 : Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
    }
  };
  claim();
  const tour = { path, part: s };
  s.steps = [folk, boats].map((m) => { try { return m.default?.(H, s.id, s.K, tour); } catch (e) { console.error(e); return null; } }).filter(Boolean);
  claim();   // the cast's own pieces
  done?.();
  s.objects = H.scene.children.filter((o) => !had.has(o));
  s.in = true;
}

function drop(s) {
  H.hinges.splice(0, H.hinges.length, ...H.hinges.filter((h) => h.seg !== s));
  for (const o of s.objects) disposeObject(H, o);
  s.K.dispose();
  s.objects = []; s.hinges = []; s.steps = []; s.K = null; s.in = false;
}

// ---- folding: a function of film time alone ----------------------------------------------------------------------------
const clamp01 = (k) => Math.min(1, Math.max(0, k));
const openX = camAt(FOLD_UP[0]).X, endX = camAt(DURATION).X;   // (the tour's own wanted())
/** has its right side come in at the left edge of the frame? (eye = the lens at T, a 16:9 frame) */
function seen(h, dist) {
  v3.copy(h.mid).applyMatrix4(eye.matrixWorldInverse);
  return v3.z > -1 || (v3.x + h.wide * 0.8) / (-v3.z * HALF) > EDGE + (NEAR - EDGE) * clamp01((0.95 - -v3.z / dist) / 0.12);
}
/** 1 = hinge h should be standing at film time t (eye set for t): no history, so &from= and stepping agree */
function wanted(h, t, cam) {
  const d = cam.X - h.X, far = Math.max(1, cam.dist / 40);   // d > 0: still ahead of the lens (it travels to smaller X)
  if (d < -1600 * far) return 0;
  if (t < FOLD_UP[0] + (FOLD_UP[1] - FOLD_UP[0] - 0.8) * clamp01((openX + 900 - h.X) / 2000)) return 0;       // the opening wave
  if (t >= FOLD_DOWN[0] + (FOLD_DOWN[1] - FOLD_DOWN[0] - 1.4) * clamp01((endX + 1900 - h.X) / 3600)) return 0;   // and the closing one, right to left
  return d <= 0 || (d < AHEAD * far && seen(h, cam.dist)) ? 1 : 0;
}

/** lying flat a piece is not there, the painting on the silk shows: it comes out of the silk before it rises and sinks into it once down */
function soak(h, want, dt) {
  const out = want ? Math.min(1, h.out + dt / SOAK) : h.p < 0.015 || h.out < 1 ? Math.max(0, h.out - dt / SOAK) : 1;
  h.group.visible = out > 0;
  if (out === h.out) return;
  h.out = out;
  const k = 1 - ss(0, 1, out);
  h.group.position.y = h.y0 - 0.3 * k; h.group.rotation.x = 0.03 * k;
}

/** build and drop round the lens, then raise and lower; jump: pieces are set where they should be, no motion */
function update(jump, dt = 0) {
  const cam = camAt(T), v = lens(T);
  eye.position.fromArray(v.pos); eye.lookAt(...v.target); eye.updateMatrixWorld();
  const fresh = new Set();
  for (const s of S) {
    if (!s.in && (R.need ? R.need(s, T) : away(s, cam.X) < LOAD)) { build(s); fresh.add(s); }
    else if (s.in && (R.keep ? !R.keep(s, T) : away(s, cam.X) > DROP)) drop(s);
  }
  for (const s of S) {
    if (!s.in) continue;
    const settle = R.need && fresh.has(s);
    for (const h of s.hinges) {
      if (h.own) continue;
      if (fresh.has(s)) h.want = 0;
      const want = (R.wanted ?? wanted)(h, T, cam);
      if (fresh.has(s)) { h.out = 0; h.y0 = h.group.position.y; }
      if ((jump || R.need) && fresh.has(s)) { h.want = want; h.reset(want); h.group.visible = !!want; h.out = want; continue; }
      soak(h, want, dt);
      if (want === h.want) continue;
      h.want = want; h.set(want, want ? SOAK + h.jit * 8 : h.jit * 4);
      if (T - flapAt > 0.5) {
        flapAt = T;
        H.recordFlap({ size: h.size * 0.6, up: !!want, pan: Math.sign(h.X - cam.X) * 0.6, distance: 2, seed: Math.round(h.X) });
        const e = window.__papercraft?.flapEvents.at(-1); if (e && FROM) e.t -= FROM;   // the log keeps clip time
      }
    }
    // a cut film builds a part in view: what follows a hinge at its own pace (city's scaffold) is there at once
    if (settle) for (const f of s.K.steps) f(T, 10);
  }
}

// H.stepHooks run before the camera controller, and a part's own K.onStep hooks are appended after this one: so the
// order in a step is build/fold, the parts' hooks, the camera, the cast
H.onStep((t, dt) => { T = t; update(false, dt); });

const lit = new H.THREE.Vector3(1e9, 0, 0);
let blur = null;
H.setCameraController((_t, dt, c) => {
  const v = lens(T);
  c.target.fromArray(v.target); c.camera.position.fromArray(v.pos); c.camera.lookAt(c.target); c.setFocus(...v.target);
  if (R.look) R.look(T, v, c, fitShadow); else follow(v, c);
  for (const s of S) for (const step of s.steps) step(T, dt);
});

/** the tour's blur and shadow box */
function follow(v, c) {
  blur ??= c.post.o.maxBlur; c.post.o.maxBlur = blur * v.c.blur;
  // a low lens sees far past its target and little before it, so the shadow box (100 units) sits ahead of the target.
  // Snapped to a 2-unit grid: the same box however t was reached
  const ahead = 20 * clamp01((50 - v.c.pitch) / 25), yaw = v.c.yaw * rad;
  at.set(Math.round((v.target[0] - Math.sin(yaw) * ahead) / 2) * 2, AIM_Y, Math.round((v.target[2] - Math.cos(yaw) * ahead) / 2) * 2);
  if (!lit.equals(at)) fitShadow(c.lights, lit.copy(at));
}

H.onRestart(() => {
  for (const s of S) if (s.in) drop(s);
  T = FROM; flapAt = -1; lit.set(1e9, 0, 0); R.reset?.();
  update(FROM > 0);
});

if (score.SCORE) H.setMusicRenderer((sec, sampleRate, from) => renderScoreOffline(score.SCORE, sec, { sampleRate, from }));
H.t0 = FROM;
update(FROM > 0);
H.start();

window.__tour = {
  get T() { return T; },
  state: () => S.map((s) => `${s.id}:${s.in ? 'in' : 'out'}`),
  memory: () => ({ ...H.renderer.info.memory, hinges: H.hinges.length, scene: H.scene.children.length, hooks: H.stepHooks.length }),
};
