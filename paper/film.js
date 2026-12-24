// The film (?film, 40 s) and the mast clip (?film=mast, 10 s): timeline, camera and the things that move.
// Everything moves by turning about a crease, or travels as a whole (the boat, its wake, the birds).
import { fitShadow, cardClips } from 'papercraft/lib/paperkit-3d.js';

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (6 * t - 15) + 10); };
const lerp = (a, b, k) => a + (b - a) * k;
// a smooth monotone-safe curve through (xs, ys) (Fritsch-Carlson), flat outside
function curve(xs, ys) {
  const d = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i])), m = ys.map((_, i) => (!i ? d[0] : i === ys.length - 1 ? d[i - 1] : d[i - 1] * d[i] > 0 ? 2 / (1 / d[i - 1] + 1 / d[i]) : 0));
  return (x) => {
    x = Math.min(xs[xs.length - 1], Math.max(xs[0], x));
    let i = 0; while (i < xs.length - 2 && x >= xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, u = 1 - t;
    return ys[i] * (1 + 2 * t) * u * u + m[i] * h * t * u * u + ys[i + 1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u;
  };
}

export function film(H, R) {
  const { THREE } = H, { ship, mast, bridge, BYAW, SYAW, HS, onBridge, bridgeLocal } = R, clip = R.mode === 'mast';
  const hingeOf = (node) => H.hinges.find((h) => h.pivot.children[0] === node);
  const shipH = hingeOf(ship), bridgeH = hingeOf(bridge);
  const has = (h, node) => { for (let o = h.group.parent; o; o = o.parent) if (o === node) return true; return false; };

  // ---- the passage, s in 0..10: the boat leaves the spot where it is painted, swings square to the arch, goes under and
  // comes out in the far reach, turning west. Keys [x, z, yaw] every 2 s, searched for: cabins, posts and lowered mast
  // inside the arch, hull on the water (a corner brushes the far bank), no moored boat hit.
  const PATH = [[13.38, 4.73, -0.42], [8.5, 2.88, -0.55], [5.55, 0.93, -0.7], [1.13, -2.63, -0.73], [-2.9, -7.3, -0.48], [-9.4, -11.5, 0.05]];
  const along = PATH[0].map((_, i) => curve(PATH.map((_, j) => j * 2), PATH.map((k) => k[i])));
  const voyage = (s) => ({ x: along[0](s), z: along[1](s), yaw: along[2](s) });
  const clipS = curve([2.0, 5.8, 8.8], [0, 2.7, 10]);
  const sOf = (t) => { if (clip) return clipS(t); const x = Math.min(1, Math.max(0, (t - 18) / 15)); return 5 * (x * x * (2 - x) + x); };   // eases away, keeps way on

  // ---- the mast: upright, let down by the crew on a soft spring, raised again beyond the bridge ---------------------
  const [DOWN0, DOWN1, UP0, UP1] = clip ? [1.6, 6.3, 8.2, 9.9] : [17.8, 23.4, 32.6, 36.4];
  const settle = (tau) => (tau > 0 ? 0.07 * Math.exp(-1.8 * tau) * (1 - Math.cos(7 * tau)) : 0);
  const mastAt = (t) => (t < UP0 ? Math.PI / 2 * (1 - ss(DOWN0, DOWN1, t)) + settle(t - DOWN1) : Math.PI / 2 * ss(UP0, UP1, t));

  // ---- the camera: [t, target x, y, z, pitch, dist], eased key to key ---------------------------------------------
  const OPEN = [-4, 0, 4, 64, 61];
  const KEYS = clip
    ? [[0, 3, 3, 1, 40, 64], [2.8, 3, 3, 1, 39, 63], [6.5, 1.5, 3, -1, 33, 58], [9.4, -11, 1, -10, 62, 60], [10, -11, 1, -10, 62, 60]]
    : [[0, ...OPEN], [3.4, ...OPEN], [8.6, -21, 3, 1, 50, 56], [12.4, 1, 3, -1, 42, 66], [17.8, 2, 3, -0.5, 40, 62],
      [22.5, 3, 3, 0, 33, 58], [25.5, 1, 3, -1.5, 36, 58], [31, -10, 2, -9, 56, 58], [36.4, -10, 4, -10, 55, 60], [39.6, ...OPEN], [40, ...OPEN]];
  function camAt(t) {
    let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], k = ss(a[0], b[0], t), v = a.map((x, j) => lerp(x, b[j], k));
    return { target: [v[1], v[2], v[3]], pitchDeg: v[4], dist: v[5] };
  }
  const eyeAt = (t) => { const { target: [x, y, z], pitchDeg, dist } = camAt(t), p = pitchDeg * Math.PI / 180; return [x, y + Math.sin(p) * dist, z + Math.cos(p) * dist]; };
  const lit = new THREE.Vector3(1e9, 0, 0); let blur;
  H.setCameraController((t, dt, c) => {
    const [x, y, z] = camAt(t).target;
    c.target.set(x, y, z); c.camera.position.set(...eyeAt(t)); c.camera.lookAt(c.target); c.setFocus(x, y, z);
    blur ??= c.post.o.maxBlur; const beyond = clip ? ss(7.6, 9.4, t) : ss(27, 31, t) * (1 - ss(36.4, 39.6, t));         // the near bridge stays readable over the boat
    c.post.o.maxBlur = lerp(clip ? blur : lerp(3, blur, ss(3.6, 7, t) * (1 - ss(37.5, 39.6, t))), 4, beyond);   // the flat painting is read sharp
    if (lit.distanceTo(c.target) > 2) fitShadow(c.lights, lit.copy(c.target));
  });
  H.onRestart(() => lit.set(1e9, 0, 0));

  // ---- the folds: flat painting, the west rises as the camera comes, the bridge in stages, the crowd, the boat -----
  // the bridge is driven by hand: abutments, ribs, deck, railings over SPAN seconds, then its people from the ends in
  const [B0, SPAN, CROWD, RUSH] = clip ? [0.1, 2.3, 1.6, 1.1] : [12.2, 4.4, 15.1, 2.6];
  const bridgeP = (t) => Math.min(1, Math.max(0, (t - B0) / SPAN)) * (clip ? 1 : 1 - Math.min(1, Math.max(0, (t - 37.8) / 1.5)));
  const rank = (h) => (h === bridgeH ? 'bridge' : has(h, bridge) ? 'crowd' : h === shipH || R.wake.some((w) => w.h === h) ? 'ship' : has(h, ship) ? 'aboard' : 'land');
  const all = H.hinges.map((h) => ({ h, kind: rank(h), x: h.group.getWorldPosition(new THREE.Vector3()).x, u: Math.abs(h.group.parent.position.x || 0), j: (h.id * 0.618) % 1 }));
  H.cue(0, () => {
    for (const { h, kind, x, u, j } of all) {
      if (kind === 'bridge') { h.reset(1); continue; }
      if (clip && (kind === 'land')) { h.reset(1); continue; }
      if (clip) h.reset(0);
      const gate = x < -48 && x > -68, up = { land: gate ? 7 + j * 0.9 : 4.2 + Math.max(0, x + 72) / 106 * 6.4 + j * 0.5, crowd: CROWD + (1 - Math.min(1, u / HS)) * RUSH + j * 0.25, ship: clip ? 1.5 : 16, aboard: clip ? 1.7 + j * 0.4 : 16.5 + j }[kind];
      H.fold(h, true, up);
    }
  });
  if (!clip) H.cue(37, () => {
    for (const { h, kind, x, u, j } of all) if (kind !== 'bridge') H.fold(h, false, { crowd: u / HS * 0.6 + j * 0.2, aboard: j * 0.5, ship: 0.8, land: 0.5 + Math.max(0, x + 72) / 106 * 1.2 + j * 0.2 }[kind]);
  });
  // the bridge's stages, the mast and the men lying down make paper sounds too
  const sound = (t, size, up, key) => H.cue(t, () => H.recordFlap({ size, up, key }));
  [[0.02, 0.8], [0.2, 0.9], [0.34, 0.7], [0.46, 1], [0.74, 0.8]].forEach(([q, size], i) => sound(B0 + q * SPAN, size, true, `bridge${i}`));
  if (!clip) sound(37.9, 1, false, 'bridgeDown');
  [[DOWN0, 0.9], [(DOWN0 + DOWN1) / 2, 0.45], [DOWN1, 0.7], [UP0 + 0.1, 0.7]].forEach(([t, size], i) => sound(t, size, i === 3, `mast${i}`));

  // ---- the flat painting keeps its painted bridge and boats: cut from the print as it was before the river went over
  // them, laid on the page, and soaked away only once the paper one stands on the spot
  const painted = R.painted.map(({ group, mesh }) => ({ mesh, keep: clip
    ? (t) => ({ bridge: 1 - ss(2.6, 3.5, t), ship: 1 - ss(1.7, 2.6, t), boats: 0 }[group])
    : (t) => { const [a, b] = { bridge: [15.8, 17], ship: [17, 18], boats: [11.5, 13] }[group]; return Math.max(1 - ss(a, b, t), ss(38.6, 39.5, t)); } }));
  // the far-bank skiff (not one of the painting's) is left out of the film: it lies where the big boat comes through
  if (R.skiff) R.skiff.group.parent.remove(R.skiff.group);
  // the far-bank vane pole stands back a step, clear of the stays as the mast goes up again
  for (const h of H.hinges) { const p = h.group.getWorldPosition(new THREE.Vector3()); if (Math.hypot(p.x + 5.92, p.z + 16.37) < 0.5) h.group.position.z -= 1.6; }
  // flat cards turn with the lens: never more than 30 degrees off facing it
  const yawOf = (o) => { let y = 0; for (; o; o = o.parent) y += o.rotation.y; return y; };
  const wakes = new Set(R.wake.map((w) => w.h));
  const faces = H.hinges.filter((h) => { const c = h.pivot.children[0]; return c.isMesh && c.userData.card && !wakes.has(h); }).map((h) => ({ h, yaw: h.group.rotation.y }));
  const wp = new THREE.Vector3(), LIMIT = 30 * Math.PI / 180;
  function face(t) {
    const [ex, , ez] = eyeAt(t);
    for (const { h, yaw } of faces) {
      h.group.getWorldPosition(wp);
      const base = yawOf(h.group.parent) + yaw, az = Math.atan2(ex - wp.x, ez - wp.z), d = Math.atan2(Math.sin(base - az), Math.cos(base - az));
      h.group.rotation.y = yaw + Math.min(LIMIT, Math.max(-LIMIT, d)) - d;
    }
  }

  // ---- the movers ------------------------------------------------------------------------------------------------
  const wavers = R.wavers.map((w, i) => ({ ...w, arm: w.act === 'lean' ? null : R.arm(w), ph: i * 2.4 }));
  const crew = [...R.crew, ...R.roofers], p = new THREE.Vector3();
  // one man fewer on the roofs: the aftermost lay straight across the path of a rib
  const after = crew[18]; if (R.roofers.includes(after)) after.group.parent.remove(after.group);
  const birds = flock(H);
  H.onStep((t) => {
    const s = sOf(t), v = voyage(s), c = Math.cos(v.yaw), k = Math.sin(v.yaw);
    shipH.group.position.x = v.x; shipH.group.position.z = v.z; shipH.group.rotation.y = v.yaw;
    for (const w of R.wake) { w.h.group.position.x = v.x + w.dx * c + w.dz * k; w.h.group.position.z = v.z - w.dx * k + w.dz * c; w.h.group.rotation.y = v.yaw * w.turn; }
    mast.userData.setAngle(mastAt(t));
    const q = bridgeP(t); bridge.userData.follow(q);
    for (const { mesh, keep } of painted) { mesh.material.opacity = keep(t); mesh.visible = mesh.material.opacity > 0.01; }
    const hauling = (t > DOWN0 && t < DOWN1 + 0.8) || (t > UP0 && t < UP1) ? 1 : 0;
    ship.updateWorldMatrix(true, true);
    const going = ss(17, 18.5, clip ? t + 18 : t);                     // the shouting starts with the boat
    for (const { h, arm, ph } of wavers) { const beat = Math.sin(t * 6.5 + ph); h.sway = going * 0.07 * Math.sin(t * 3.25 + ph); if (arm) arm.rotation.z = going * (0.1 + 0.32 * beat) * (h.flip ? -1 : 1); }
    crew.forEach((h, i) => {
      const work = (hauling ? 0.2 : 0.09) * Math.sin(t * 4.4 - i * 0.35) * (s > 0 || hauling ? 1 : 0);
      if (R.roofers.includes(h)) { const lie = ss(2, 3.1, s) * (1 - ss(9.3, 10, s)); h.sway = lerp(work, 1.56, lie); return; }   // lie flat on the roofs as the mast comes over
      h.group.getWorldPosition(p); const [u, w] = bridgeLocal(p.x, p.z), near = 1 - ss(7.5, 10, Math.abs(w));
      const room = 9.3 - 1.65; const clear = room * Math.max(0, 1 - ((Math.abs(u) + 1.8) / 12.7) ** 2) - 3.8;   // timbers above this man's head
      h.sway = lerp(work, (h.group.position.z > 0 ? -1 : 1) * Math.max(0.3, Math.acos(Math.max(0, Math.min(1, clear / 4)))), near);   // stoop to pass under
    });
    birds(t);
    face(t);
    for (const { h } of all) h.group.visible = h === bridgeH ? q > 0 : h.p > 0.015;   // lying flat it is the painting again
  });

  window.__film = { voyage, sOf, camAt, mastAt, ship, bridge, mast, crew, scene: H.scene, hinges: H.hinges, camera: H.camera, clips: () => cardClips(ship), cardClips };
}

// a few swallows: two ink wings creased along the body, flapping; they cross high over the far bank
function flock(H) {
  const { THREE } = H, g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: '#35302c', side: THREE.DoubleSide });
  const wing = (s) => { const sh = new THREE.Shape([[0.55, 0], [0.1, s * 0.35], [-0.35, s * 1.25], [-0.2, s * 0.3], [-0.75, s * 0.28], [-0.45, 0]].map(([x, y]) => new THREE.Vector2(x, y))); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), mat); m.castShadow = true; return m; };
  const birds = [[0, 0, 0], [-2.2, 0.5, 1.4], [-3.4, -0.3, -1.1], [-5.6, 0.8, 0.5], [-6.3, 0.1, -2.3]].map(([x, y, z], i) => { const b = new THREE.Group(), l = wing(1), r = wing(-1); b.add(l, r); b.position.set(x, y, z); g.add(b); return { b, l, r, y, i }; });
  H.scene.add(g);
  return (t) => {                                                       // two passes: as the street rises, and as the lens pulls back
    const k = t < 20 ? (t - 8) / 9 : (t - 29) / 7;
    g.visible = k > 0 && k < 1; if (!g.visible) return;
    g.position.set((t < 20 ? -55 : -30) + k * 62, 9.5 + k * 2, -9 - k * 5); g.rotation.y = 0.12;
    for (const { b, l, r, y, i } of birds) { const a = Math.sin(t * 9 + i * 1.7) * 0.7; l.rotation.x = -a; r.rotation.x = a; b.position.y = y + Math.sin(t * 1.3 + i) * 0.25; }
  };
}
