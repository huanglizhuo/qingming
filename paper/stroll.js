/* A few walkers of every built part really walk (motion "all" only): out along a clear line, a stop, a turn about the
   vertical, back, a stop. They start and end on their painted spot; when motion is turned down they walk home. */
import { toPainting } from './kit.js';
import { people as westOfStreet } from './segments/street-west.js';
import { people as eastOfStreet } from './segments/street-east.js';

export const MOVES = ['walk', 'carry', 'shoulder', 'sack', 'ride', 'push'];
const MOST = 8, SHORT = 3, LONG = 8, TURN_S = 1.1, BOB = 0.022, STRIDE = 0.8;

/** a hinge's footprint below head height, in its own group's frame: what a walker may not cross */
export function foot(THREE, h) {
  const child = h.pivot.children[0], box = new THREE.Box3(), v = new THREE.Vector3();
  let top = 0, wide = 0;
  child.userData.follow?.(1);
  const eat = (o, m) => {
    const here = new THREE.Matrix4().multiplyMatrices(m, (o.updateMatrix(), o.matrix)), p = o.isMesh && o.geometry.attributes.position;
    if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(here); top = Math.max(top, v.y); wide = Math.max(wide, Math.abs(v.x)); if (v.y < 2.2) box.expandByPoint(v); }
    for (const c of o.children) eat(c, here);
  };
  eat(child, new THREE.Matrix4());
  child.userData.follow?.(h.p);
  return { box, top, wide };
}

// find the lines of one part; yields often, so that no frame is held up
function* plan(H, hinges, K, walkers) {
  const { THREE } = H, v = new THREE.Vector3(), info = [];
  for (const h of hinges) {
    if (h.group.parent !== H.scene) continue;                     // riders of decks and boats stay with them
    h.group.updateWorldMatrix(true, false);
    const m = h.group.matrixWorld;
    const pos = new THREE.Vector3().setFromMatrixPosition(m);
    info.push({ h, pos, px: toPainting(pos.x, pos.z), inv: m.clone().invert(), axis: new THREE.Vector3().setFromMatrixColumn(m, 0).setY(0).normalize(), ...foot(THREE, h) });
    yield;
  }
  const inside = (o, p, r) => {                                   // p within r of o's footprint
    v.copy(p).applyMatrix4(o.inv);
    return v.x > o.box.min.x - r && v.x < o.box.max.x + r && v.z > Math.min(o.box.min.z, -0.2) - 0.15 && v.z < Math.max(o.box.max.z, 0.2) + 0.15;
  };
  const still = info.filter((q) => !q.box.isEmpty() && q.top > 0.5);
  // who walks: the movers of the people json, by their figure or (parts that draw their own) the small one standing on the painted spot;
  // the bridge's json counts from its own left edge.
  // Only a jointed figure: it is printed on both faces, so it may turn round. A pusher stays at his cart.
  const who = new Map();
  for (const d of new Set([...(K.data.people || []), ...info.map((o) => o.h.data).filter(Boolean), ...westOfStreet, ...eastOfStreet])) {   // the street's halves keep their own lists
    if (d.back || d.crew || d.skip || !((MOVES.includes(d.act) && d.act !== 'push') || d.style === 'runner')) continue;
    const X = d.fx ?? d.fu ?? d.u + ('crew' in d ? 12600 : 0), Y = d.fy ?? d.fv ?? d.foot ?? d.v + 95, off = (q) => Math.hypot(q.px[0] - X, q.px[1] - Y);
    const q = info.find((o) => o.h.data === d) || info.filter((o) => !o.h.data && o.top < 8 && o.wide < 4 && off(o) < 40).sort((a, b) => off(a) - off(b))[0];
    const c = q?.h.pivot.children[0];
    if (c?.isMesh && c.customDepthMaterial && Math.abs(q.pos.y) < 0.3) who.set(q, !!(q.h.flip ?? d.flip));
  }
  const taken = [], p = new THREE.Vector3();                       // spots along the lines already given out
  let n = 0;
  for (const [q, flip] of who) {
    if (n >= MOST) break;
    const r = Math.min(0.45, q.wide * 0.4), facing = flip ? -1 : 1;
    const near = still.filter((s) => s !== q && s.pos.distanceTo(q.pos) < 30 && !inside(s, q.pos, r));   // the painted crowding stays
    const reach = (dir) => {
      let d = 0.4;
      for (; d <= LONG; d += 0.4) {
        p.copy(q.pos).addScaledVector(q.axis, dir * d);
        if ((K.wet(p.x, p.z) && !K.wet(q.pos.x, q.pos.z)) || near.some((s) => inside(s, p, r)) || taken.some((t) => t.distanceTo(p) < 0.9)) break;
      }
      return Math.min(LONG, d - 0.4);
    };
    let dir = facing, L = reach(dir);                              // on the way he faces; else he turns first
    if (L < SHORT) { dir = -facing; L = reach(dir); }
    yield;
    if (L < SHORT) continue;
    for (let d = 0; d <= L; d += 0.4) taken.push(q.pos.clone().addScaledVector(q.axis, dir * d));
    const jit = (q.h.id * 0.618) % 1;
    walkers.push({ h: q.h, mesh: q.h.pivot.children[0], home: q.pos.clone(), axis: q.axis.clone().multiplyScalar(dir), yaw: q.h.group.rotation.y, away: dir !== facing,
      L, speed: 0.5 + 0.2 * ((q.h.id * 0.382) % 1), d: 0, k: 0, at: 'home', wait: 1 + jit * 9, jit });
    n++;
  }
}

function move(w, dt, live) {
  w.wait -= dt;
  const go = (at, wait = 0) => { w.at = at; w.wait = wait; };
  // k: how far round he is (0 as painted, 1 turned about); a walker whose line starts behind him turns before setting out
  const turn = (to, then, wait) => { w.k = to > w.k ? Math.min(to, w.k + dt / TURN_S) : Math.max(to, w.k - dt / TURN_S); if (w.k === to) go(then, wait); };
  const step = () => w.speed * Math.min(1, 0.25 + Math.min(w.d, w.L - w.d) / 0.6) * dt;
  if (w.at === 'home') { if (live && w.wait <= 0) go(w.away ? 'turnOut' : 'out'); }
  else if (w.at === 'turnOut') turn(1, 'out');
  else if (w.at === 'out') { if (!live) go('turnBack'); else { w.d = Math.min(w.L, w.d + step()); if (w.d >= w.L) go('far', 1.5 + w.jit * 3); } }
  else if (w.at === 'far') { if (w.wait <= 0 || !live) go('turnBack'); }
  else if (w.at === 'turnBack') turn(w.away ? 0 : 1, 'back');
  else if (w.at === 'back') { w.d = Math.max(0, w.d - step()); if (w.d <= 0) go('near', live ? 1 + w.jit * 2 : 0); }
  else if (w.at === 'near') { if (w.wait <= 0) go('turnHome'); }
  else turn(0, 'home', 4 + w.jit * 8);                             // turnHome: as painted again
}

/** strolls(H).add(key, hinges, K) when a part is built, .drop(key) when it goes */
export function strolls(H) {
  const parts = new Map();
  if (H.filmed) return { add() {}, drop() {}, walkers: () => [] };
  H.onStep((_, dt) => {
    for (const part of parts.values()) {
      if (part.plan) { const t = performance.now(); while (performance.now() - t < 2) if (part.plan.next().done) { part.plan = null; break; } continue; }
      for (const w of part.walkers) {
        if (w.h.p < 0.98 || (w.at === 'home' && H.motion < 2)) continue;   // folded flat, or resting at home
        const before = w.d, k0 = w.k;
        move(w, dt, H.motion === 2);
        if (w.d === before && w.k === k0) continue;
        const g = w.h.group, e = w.k * w.k * (3 - 2 * w.k);
        g.position.copy(w.home).addScaledVector(w.axis, w.d);
        g.position.y += BOB * Math.abs(Math.sin(Math.PI * w.d / STRIDE));
        g.rotation.y = w.yaw + Math.PI * e;
        w.mesh.scale.z = Math.abs(w.mesh.scale.z) * (w.k > 0.5 ? -1 : 1);   // edge-on: the layers swap over, so the near side is in front again
        if (!H.motion) H.touch();
      }
    }
  });
  return {
    add(key, hinges, K) { const walkers = []; parts.set(key, { walkers, plan: plan(H, hinges, K, walkers) }); },
    drop(key) { parts.delete(key); },
    walkers: () => [...parts.values()].flatMap((part) => part.walkers),
  };
}
