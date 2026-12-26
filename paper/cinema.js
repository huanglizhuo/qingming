/* ?cinema: the film of cinema-path.js, 25 shots cut on the bar. The player is tour.js; this hands it the film's rules:
   which parts a shot needs, which way each card is turned (once, as it is built), when pieces rise and lie down, and the
   lens. &from=SEC starts the clock there. Test hook: window.__cinema. */
import * as THREE from 'three';
import * as path from './cinema-path.js';
import { full, toPainting, LENS } from './kit.js';

const { SHOTS, camAt, eyeAt, shotAt, ss, FOLD_UP, FOLD_DOWN } = path;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rad = Math.PI / 180;
const hazed = (c) => Math.max(0.6, c.dist / 65);   // the haze keeps its place in the frame

/** the camera of lens c (a 16:9 frame) */
function camera(c, cam = new THREE.PerspectiveCamera()) {
  const [x, z] = full(c.X, c.Y);
  cam.fov = c.fov; cam.aspect = 16 / 9; cam.near = 0.5; cam.far = 2000; cam.updateProjectionMatrix();
  cam.position.fromArray(eyeAt(c)); cam.lookAt(x, c.h, z); cam.updateMatrixWorld();
  return cam;
}
/** the ground the frame holds, as far as the haze lets it be seen */
function footprint(c, cam) {
  const pts = [], p = cam.position, d = new THREE.Vector3(), reach = LENS.hazeEnd * hazed(c);
  for (const nx of [-1.05, 0, 1.05]) for (const ny of [-1.05, 0, 1.05]) {
    d.set(nx, ny, 0.5).unproject(cam).sub(p).normalize();
    pts.push(d.clone().multiplyScalar(d.y < 0 ? Math.min(reach, -p.y / d.y) : reach).add(p));
  }
  return pts;
}

// every shot's lens twice a second: what a card may be seen by
const VIEWS = SHOTS.map((s) => Array.from({ length: Math.round((s.b - s.a) * 2) + 1 }, (_, i) => {
  const c = camAt(Math.min(s.b - 1e-3, s.a + i / 2), s);
  return { c, cam: camera(c) };
}));
// painting columns a shot holds
const SPANS = VIEWS.map((views) => {
  const X = views.flatMap((v) => footprint(v.c, v.cam).map((p) => toPainting(p.x, p.z)[0]));
  return [Math.min(...X) - 300, Math.max(...X) + 300];
});
const meets = (s, [a, b]) => s.x[1] > a && s.x[0] < b;

/** the way a card standing at (x, z) should face: the lenses that see it, the nearest counting most */
const v3 = new THREE.Vector3();
function facing(x, z) {
  let sin = 0, cos = 0;
  for (const views of VIEWS) for (const { cam } of views) {
    v3.set(x, 1.5, z).project(cam);
    if (Math.abs(v3.x) > 1.1 || Math.abs(v3.y) > 1.1 || v3.z > 1) continue;
    const dx = cam.position.x - x, dz = cam.position.z - z, d = Math.hypot(dx, dz), w = (1.3 - Math.abs(v3.x)) / d ** 4;
    sin += w * dx / d; cos += w * dz / d;
  }
  return sin || cos ? Math.atan2(sin, cos) : null;
}

const box = { half: 0, at: new THREE.Vector3(1e9, 0, 0) };
let base = null;

globalThis.__film = {
  path,
  view: { pitch: 40, dist: 60, fov: path.FOV, yaw: 0 },   // the harness's own: the same whatever from= is
  lens(t) {
    const c = camAt(t), [x, z] = full(c.X, c.Y);
    return { c, target: [x, c.h, z], pos: eyeAt(c) };
  },
  need: (s, t) => meets(s, SPANS[SHOTS.indexOf(shotAt(t))]),
  keep(s, t) { const i = SHOTS.indexOf(shotAt(t)); return meets(s, SPANS[i]) || (i + 1 < SPANS.length && meets(s, SPANS[i + 1])); },
  /** where the camera stands while a part builds, for whatever reads it outside popup */
  home: (s) => { const [X, Y] = s.home || [(s.x[0] + s.x[1]) / 2, 700]; return eyeAt({ X, Y, pitch: 30, dist: 60, yaw: 10, h: path.AIM_Y }); },
  /** while a part is built: every loose card is turned to the lenses that see it. Returns the undo */
  turn(H) {
    H.turnsNear = true;   // kit's turnNear is for a lens that only travels: here every card is turned below
    const popup = H.popup, eye = H.camera.position;
    H.popup = (pts, paint, o = {}) => {
      const x = o.x ?? 0, z = o.z ?? 0, az = o.node || o.parent || o.yaw != null ? null : facing(x, z);
      if (az === null) return popup(pts, paint, o);
      const was = eye.clone();
      eye.set(x + Math.sin(az) * 300, was.y, z + Math.cos(az) * 300);
      try { return popup(pts, paint, o); } finally { eye.copy(was); }
    };
    return () => { H.popup = popup; };
  },
  /** shot 2's wave raises the pieces and shot 25's lays them down, both right to left; else everything stands */
  wanted(h, t) {
    if (t < FOLD_UP[0] + (FOLD_UP[1] - FOLD_UP[0] - 0.8) * clamp((29600 - h.X) / 2400, 0, 1)) return 0;
    // the sweep ends at the last frame's left edge (X 1200), so the last pieces seen lie down as it ends
    if (t >= FOLD_DOWN[0] + (FOLD_DOWN[1] - FOLD_DOWN[0] - 1.4) * clamp((5400 - h.X) / 4200, 0, 1)) return 0;
    return 1;
  },
  look(t, v, c, fitShadow) {
    const cam = c.camera, o = c.post.o, i = SHOTS.indexOf(shotAt(t)), haze = hazed(v.c);
    if (cam.fov !== v.c.fov) { cam.fov = v.c.fov; cam.updateProjectionMatrix(); }
    c.setFocus(...[full(v.c.focus[0], v.c.focus[1])].map(([x, z]) => [x, v.c.focus[2], z])[0]);
    base ??= [o.focusBand, o.ramp, o.maxBlur, o.exposure, o.contrast, o.saturation, o.hazeAmount];
    o.focusBand = base[0] * v.c.band; o.ramp = base[1] * v.c.band;
    // the last image is the print itself, with no cards to give it depth: as the city lies down, no blur and no haze, and
    // the flat sheet is printed darker (the diorama's exposure washes a flat lit ground out to the page's own value)
    const flat = ss(FOLD_DOWN[0] + 2, FOLD_DOWN[1], t);
    o.maxBlur = base[2] * v.c.blur * (1 - flat); o.hazeAmount = base[6] * (1 - flat);
    o.exposure = base[3] - 0.4 * flat; o.contrast = base[4] + 0.28 * flat; o.saturation = base[5] - 0.2 * flat;
    o.hazeStart = LENS.hazeStart * haze; o.hazeEnd = LENS.hazeEnd * haze; c.post.apply();
    // the shadow box: one size a shot (the widest it gets), centred on the ground in frame, its depth scaled with it so
    // the penumbra stays what it was
    const spread = (pts) => { const b = new THREE.Box3().setFromPoints(pts); return { mid: b.getCenter(new THREE.Vector3()), r: Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2 }; };
    const half = clamp(Math.max(...VIEWS[i].map((w) => spread(footprint(w.c, w.cam)).r)), 50, 170), key = c.lights.key.shadow.camera, k = half / 50;
    const { mid } = spread(footprint(v.c, camera(v.c)));
    mid.set(Math.round(mid.x / 4) * 4, path.AIM_Y, Math.round(mid.z / 4) * 4);
    if (half !== box.half || !box.at.equals(mid)) {
      key.left = key.bottom = -half; key.right = key.top = half; key.near = 100 - 60 * k; key.far = 100 + 60 * k; key.updateProjectionMatrix();
      box.half = half; fitShadow(c.lights, box.at.copy(mid));
    }
  },
  reset() { box.half = 0; },
};

await import('./tour.js');
window.__cinema = {
  get T() { return window.__tour.T; },
  get shot() { return shotAt(window.__tour.T).n; },
  state: () => window.__tour.state(),
  memory: () => window.__tour.memory(),
};
