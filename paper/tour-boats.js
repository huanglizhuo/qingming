// ?tour: the boats' performance (haul, bridge passage, the boat drawing in at the inn) and small flights of swallows.
// Every pose is a function of the film time T alone. Numbers and movers are film.js's and the segments' film()s.
import { armUp } from './pieces.js';
import { ss, curve } from './tour-path.js';

const lerp = (a, b, k) => a + (b - a) * k, clamp01 = (x) => Math.min(1, Math.max(0, x));

export default function boats(H, id, K, { path }) {
  const passes = (path.PASSES ?? PASSES)[id], own = { bridge, wharf, inn }[id]?.(H, K, path), birds = passes && flock(H, passes, path);
  return own || birds ? (T, dt) => { own?.(T, dt); birds?.(T, K.full); } : null;
}

// ---- the great boat under the arch ----------------------------------------------------------------------------------
// film.js's searched way, [x, z, yaw] at s = 0, 2 .. 10
const PATH = [[13.38, 4.73, -0.42], [8.5, 2.88, -0.55], [5.55, 0.93, -0.7], [1.13, -2.63, -0.73], [-2.9, -7.3, -0.48], [-9.4, -11.5, 0.05]];
const along = PATH[0].map((_, i) => curve(PATH.map((_, j) => j * 2), PATH.map((k) => k[i])));
const settle = (tau) => (tau > 0 ? 0.07 * Math.exp(-1.8 * tau) * (1 - Math.cos(7 * tau)) : 0);

function bridge(H, K, { MAST_DOWN, PASSAGE, MAST_UP, CROWD }) {
  // gets under way gently, keeps way on under the arch, glides to rest in the far reach as the mast is going up
  const END = PASSAGE[1] + 2, [shout, hush] = CROWD ?? [MAST_DOWN[0] - 9, PASSAGE[1] + 2];
  const sOf = (T) => { const x = clamp01((T - PASSAGE[0]) / (END - PASSAGE[0])); return 10 * (0.5 * x * (1 - x) * (1 - x) + x * x * (3 - 2 * x)); };
  const mastAt = (T) => (T < MAST_UP[0] ? Math.PI / 2 * (1 - ss(...MAST_DOWN, T)) + settle(T - MAST_DOWN[1]) : Math.PI / 2 * ss(...MAST_UP, T));
  const { THREE } = H, R = K.ref, { ship, mast, bridgeLocal } = R;
  const shipH = H.hinges.find((h) => h.pivot.children[0] === ship);
  // the far-bank vane pole stands back a step, clear of the stays as the mast goes up again
  const p = new THREE.Vector3();
  for (const h of H.hinges) { h.group.getWorldPosition(p); if (!h.stoodBack && Math.hypot(p.x + 5.92, p.z + 16.37) < 0.5) { h.group.position.z -= 1.6; h.stoodBack = true; } }
  // one man fewer on the roofs: the aftermost lay straight across the path of a rib
  const crew = [...R.crew, ...R.roofers], after = crew[18]; if (R.roofers.includes(after)) after.group.parent.remove(after.group);
  // built for a film (K.film set) the wavers have no arm printed on: pin one that swings (bridge.js's film())
  const arm = (w) => {
    const [pts, m] = K.stamp(`arm${w.h.top}${w.h.flip}`, () => armUp(w.h.top, w.h.flip)), a = H.popup(pts, null, { materials: m, edge: 0.05 }), mesh = a.pivot.children[0];
    H.hinges.pop(); a.group.removeFromParent();
    mesh.position.set(w.h.flip ? 0.34 : -0.34, 2.26, 0.1); w.h.pivot.children[0].add(mesh); return mesh;
  };
  // tour-folk.js, called after this, breathes every figure through h.sway: these are ours, so it can't write over them
  const hold = (h) => { let v = 0; Object.defineProperty(h, 'sway', { configurable: true, get: () => v, set() {} }); return (x) => { v = x; }; };
  const leans = crew.map(hold);
  const wavers = R.wavers.map((w, i) => ({ h: w.h, lean: hold(w.h), arm: K.film !== null && w.act !== 'lean' ? (w.arm ||= arm(w)) : null, ph: i * 2.4 }));
  return (T) => {
    const s = sOf(T), [x, z, yaw] = along.map((f) => f(s)), c = Math.cos(yaw), k = Math.sin(yaw);
    shipH.group.position.x = x; shipH.group.position.z = z; shipH.group.rotation.y = yaw;
    for (const w of R.wake) { w.h.group.position.x = x + w.dx * c + w.dz * k; w.h.group.position.z = z - w.dx * k + w.dz * c; w.h.group.rotation.y = yaw * w.turn; }
    mast.userData.setAngle(mastAt(T));
    const during = (a, b) => ss(a - 0.5, a + 0.5, T) * (1 - ss(b - 0.5, b + 0.5, T));
    const hauling = during(MAST_DOWN[0], MAST_DOWN[1] + 0.8) + during(MAST_UP[0], MAST_UP[1]);   // harder while the mast moves
    const busy = 1 - ss(END - 1, END + 2, T), going = ss(shout, shout + 2, T) * (1 - ss(hush - 4, hush, T));
    for (const { h, lean, arm, ph } of wavers) { lean(going * 0.07 * Math.sin(T * 3.25 + ph)); if (arm) arm.rotation.z = going * (0.1 + 0.32 * Math.sin(T * 6.5 + ph)) * (h.flip ? -1 : 1); }
    ship.updateWorldMatrix(true, true);
    crew.forEach((h, i) => {
      const work = (0.09 + 0.11 * hauling) * Math.sin(T * 4.4 - i * 0.35) * busy;
      if (R.roofers.includes(h)) { leans[i](lerp(work, 1.56, ss(2, 3.1, s) * (1 - ss(9.3, 10, s)))); return; }   // lie flat as the mast comes over
      h.group.getWorldPosition(p); const [u, w] = bridgeLocal(p.x, p.z), near = 1 - ss(7.5, 10, Math.abs(w));
      const clear = (9.3 - 1.65) * Math.max(0, 1 - ((Math.abs(u) + 1.8) / 12.7) ** 2) - 3.8;                   // timbers above this man's head
      leans[i](lerp(work, (h.group.position.z > 0 ? -1 : 1) * Math.max(0.3, Math.acos(clamp01(clear / 4))), near));   // stoop to pass under
    });
  };
}

// ---- the haul ---------------------------------------------------------------------------------------------------------
// The trackers are flat cards, so they walk as paper does: a card stands planted, then lifts, rocks forward and is set
// down one stride on. It only moves while off the ground, so no foot slides.
const STRIDES = 8, PLANT = 0.3;
function wharf(H, K, { HAUL, TOW }) {
  const { THREE } = H, { great, mast, mastH, trackers, lines, setHaul } = K.ref, { full } = K;
  const HX = full(18890, 900)[0] - full(18620, 900)[0], HZ = full(18890, 900)[1] - full(18620, 900)[1];
  const X = new THREE.Vector3(1, 0, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3(), d = new THREE.Vector3();
  const stretch = (g, a, b) => { g.visible = true; g.position.copy(a); d.subVectors(b, a); const l = d.length(); g.quaternion.setFromUnitVectors(X, d.divideScalar(l)); g.scale.set(l, 0.8, 0.8); };
  const shoulder = (q, out) => lines.worldToLocal(out.copy(q.h.group.position).add(d.set(0.1, 1.25, 0.12)));
  // the line's own hinge stands at the world's origin, so the player would take it for a thing out of sight: ours to keep up
  const own = H.hinges.find((h) => h.pivot.children[0] === lines); own.own = true; own.reset(1);
  return (T) => {
    own.group.visible = true;
    const haul = ss(...HAUL, T), k = 1 - haul;
    setHaul(haul);
    great.h.group.position.x = great.x + HX * k; great.h.group.position.z = great.z + HZ * k;
    trackers.forEach((q, i) => {
      const u = haul * STRIDES + ((i * 0.23) % 1) * Math.sin(Math.PI * haul), n = Math.floor(u), f = clamp01((u - n - PLANT) / (1 - PLANT));
      const at = 1 - (n + f * f * (3 - 2 * f)) / STRIDES, up = Math.sin(Math.PI * f);
      const way = TOW ? at * TOW[0] + TOW[1] : at;
      q.h.group.position.set(q.x + HX * way, 0.02 + 0.18 * up, q.z + HZ * way);
      q.h.group.rotation.z = 0.09 * up;
    });
    // the line again, to where they stand now, whole. It shows whenever they stand: the player folds the great boat once
    // the lens has left it, and they must not be left pulling at nothing
    lines.visible = trackers.every((q) => q.h.p > 0.6);
    if (!lines.visible) return;
    const cords = lines.children, c = Math.cos(1.48), tense = ss(HAUL[0] - 1.5, HAUL[0] + 0.5, T) * (1 - ss(HAUL[1] - 0.5, HAUL[1] + 1.5, T));
    lines.updateWorldMatrix(true, false);
    // the mast head as it stands, worked out on the hull so that a folded boat does not drag it down
    great.h.group.updateWorldMatrix(true, false);
    great.h.group.localToWorld(A.set(mastH.group.position.x + c * 15, great.height + 2.4 + Math.sin(1.48) * 15, mastH.group.position.z)); lines.worldToLocal(A);
    M.copy(A).lerp(shoulder(trackers[0], B), 0.5); M.y -= lerp(0.8, 0.12, tense);
    stretch(cords[0], A, M); stretch(cords[1], M, B);
    for (let i = 0; i + 1 < trackers.length; i++) stretch(cords[i + 2], shoulder(trackers[i], A), shoulder(trackers[i + 1], B));
    cords[cords.length - 1].visible = false;
  };
}

// ---- the boat drawing in behind the inn (inn.js film()) ---------------------------------------------------------------
function inn(H, K, { INN_BOAT }) {
  const { full } = K, { waver } = K.ref.inn.pivot.children[0].userData, arm = waver.userData.arm, u1 = K.ref.boat;
  const way = [full(12028, 300), full(12360, 390), full(12265, 590)], yaw0 = u1.yaw, yaw1 = Math.atan2(full(11000, 700)[1] - full(12000, 700)[1], 1000);
  const [t0, t1] = INN_BOAT;
  return (T) => {
    const k = ss(t0, t1, T), [a, b, c] = way, q = (i) => (1 - k) * (1 - k) * a[i] + 2 * k * (1 - k) * b[i] + k * k * c[i];
    u1.hd.group.position.x = q(0); u1.hd.group.position.z = q(1); u1.hd.group.rotation.y = yaw0 + (yaw1 - yaw0) * ss(0.25, 1, k);
    const bump = T - t1;                                                   // a small nudge against the bank, dying away
    u1.deck.parent.rotation.x = 0.03 * Math.sin(T * 1.5) * (1 - ss(t1 - 1, t1, T)) + (bump > 0 ? 0.05 * Math.sin(bump * 7) * Math.exp(-bump * 2.5) : 0);
    const w = ss(t0 - 3, t0 - 2, T) * (1 - ss(t1 + 0.5, t1 + 2, T));
    arm.rotation.z = 2.35 + w * (0.3 * Math.sin(T * 7) - 2.35);
  };
}

// ---- swallows (film.js's flock) ---------------------------------------------------------------------------------------
// per part, [from, to, height, units beyond the lens's target]: high in the frame, clear of what is being looked at
const PASSES = { country: [18.5, 27.5, 9, 1], wharf: [62.5, 71, 10, 1], bridge: [117.5, 126, 11, 2], gate: [169.5, 178, 8.5, 1] };
function flock(H, [a, b, height, back], { camAt, AIM_Y }) {
  const { THREE } = H, g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: '#35302c', side: THREE.DoubleSide });
  const wing = (s) => { const sh = new THREE.Shape([[0.55, 0], [0.1, s * 0.35], [-0.35, s * 1.25], [-0.2, s * 0.3], [-0.75, s * 0.28], [-0.45, 0]].map(([x, y]) => new THREE.Vector2(x, y))); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), mat); m.castShadow = true; return m; };
  const birds = [[0, 0, 0], [-2.2, 0.5, 1.4], [-3.4, -0.3, -1.1], [-5.6, 0.8, 0.5], [-6.3, 0.1, -2.3]].map(([x, y, z], i) => { const b = new THREE.Group(), l = wing(1), r = wing(-1); b.add(l, r); b.position.set(x, y, z); g.add(b); return { b, l, r, y, i }; });
  g.scale.setScalar(0.75); g.visible = false; H.scene.add(g);
  return (T, full) => {
    g.visible = T > a && T < b; if (!g.visible) return;
    const k = (T - a) / (b - a), c = camAt(T), yaw = c.yaw * Math.PI / 180, [tx, tz] = full(c.X, c.Y);
    // across the frame from right to left, carried with the lens, so they are inside it however fast it travels
    const half = c.dist * Math.tan(13 * Math.PI / 180) * 16 / 9 + 5, side = half * (1 - 2 * k);
    g.position.set(tx + Math.cos(yaw) * side - Math.sin(yaw) * back, AIM_Y - 2.6 + height + k, tz - Math.sin(yaw) * side - Math.cos(yaw) * back);
    g.rotation.y = yaw + Math.PI + 0.1;
    for (const { b, l, r, y, i } of birds) { const f = Math.sin(T * 9 + i * 1.7) * 0.7; l.rotation.x = -f; r.rotation.x = f; b.position.y = y + Math.sin(T * 1.3 + i) * 0.25; }
  };
}
