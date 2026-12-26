/* ?tour: the people. folk(H, part, K, tour) returns step(T) for one built part: everyone breathes, a few walkers
   cross the frame as the lens passes, the camels go through the gate. Every pose is a function of film time alone.
   The times and the lens are the calling film's (tour.path). A path with SHOTS is cut: there the walking is laid out a
   shot at a time, at one pace from cut to cut, and a walker is back on a new line at the next one. */
import { ss } from './tour-path.js';
import { full, toPainting } from './kit.js';
import { foot, MOVES } from './stroll.js';

const BRIDGE = await (await fetch(new URL('./assets/people.json', import.meta.url))).json();
// painted feet, for the pieces that carry no data. A group moves as one; dir +1 walks to the right
const GROUPS = {
  country: [{ what: 'donkey train, boy and driver', dir: 1, at: [[28565, 620], [28683, 650], [28806, 681], [28922, 710], [29034, 739], [28505, 594], [29112, 748]] }],
  village: [{ what: 'sedan party', dir: 1, at: [[24190, 455], [24124, 462], [24256, 448], [24346, 296], [24266, 265], [24200, 242]] }],
  city: [{ what: 'sedan and bearers A', dir: 1, at: [[2838, 1008], [2758, 1012], [2870, 954], [2923, 1047], [2965, 1082]] },
    { what: 'sedan and bearers B', dir: 1, at: [[3190, 1008], [3087, 1057], [3290, 1012], [3282, 1057]] }],
  street: [{ what: 'two porters', dir: -1, at: [[8292, 676], [8340, 650]] }, ...[[7682, 840, 1], [7468, 1000, 1], [7542, 795, -1], [7135, 1292, -1], [8318, 884, 1], [7466, 866, 1]]
    .map(([X, Y, dir]) => ({ what: 'walker', dir, at: [[X, Y]] }))],
};
const STRIDE = 0.8, RAMP = 1.5, MAX = 8, MIN = 3, MOST = 8;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** distance factor of an eased start and stop: the integral of ss(s, s + RAMP, t) * (1 - ss(e - RAMP, e, t)) */
const I = (u) => u ** 6 - 3 * u ** 5 + 2.5 * u ** 4;
const eased = (t, s, e) => {
  const up = clamp((t - s) / RAMP, 0, 1), down = clamp((t - e + RAMP) / RAMP, 0, 1);
  return RAMP * I(up) + clamp(t - s - RAMP, 0, e - s - 2 * RAMP) + RAMP * (down - I(down));
};

let lens = null;                                     // the film's camera every half second
function track(THREE, { camAt, DURATION, FOV, AIM_Y }) {
  return lens ||= Array.from({ length: Math.floor(DURATION * 2) + 1 }, (_, i) => {
    const c = camAt(i / 2), [tx, tz] = full(c.X, c.Y), r = Math.PI / 180, flat = Math.cos(c.pitch * r) * c.dist, y = c.h ?? AIM_Y;
    const cam = new THREE.PerspectiveCamera(c.fov ?? FOV, 16 / 9, 0.5, 2000);
    cam.position.set(tx + Math.sin(c.yaw * r) * flat, y + Math.sin(c.pitch * r) * c.dist, tz + Math.cos(c.yaw * r) * flat);
    cam.lookAt(tx, y, tz); cam.updateMatrixWorld();
    return cam;
  });
}

export default function folk(H, id, K, tour) {
  const { CAMELS, SHOTS, TURN_CAMELS } = tour.path;
  const { THREE } = H, hinges = H.hinges.filter((h) => h.seg === tour.part);
  const info = hinges.map((h) => {
    h.group.updateWorldMatrix(true, false);
    const m = h.group.matrixWorld, pos = new THREE.Vector3().setFromMatrixPosition(m);
    return { h, pos, inv: m.clone().invert(), axis: new THREE.Vector3().setFromMatrixColumn(m, 0).setY(0).normalize(), px: toPainting(pos.x, pos.z),
      top: h.group.parent === H.scene, ...foot(THREE, h) };
  });
  const near = ([X, Y], r = 9) => info.filter((q) => q.top && Math.hypot(q.px[0] - X, q.px[1] - Y) < r);

  // ---- who could walk ------------------------------------------------------------------------------------------------
  const taken = new Set(), wanted = [];
  const want = (what, members, dir, run) => { members = members.filter((q) => !taken.has(q)); if (!members.length) return; members.forEach((q) => taken.add(q)); wanted.push({ what, members, dir, run }); };
  // cut film: in the shot that pans after it, the bolting donkey and the men behind it run ([shot, units a second])
  if (SHOTS && id === 'village') want('bolting donkey and chasers', [[23605, 652], [23748, 615], [23872, 608], [24012, 518]].flatMap((p) => near(p)), -1, [5, 2.6]);
  for (const g of GROUPS[id] || []) want(g.what, g.at.flatMap((p) => near(p)), g.dir);
  const json = id === 'bridge' ? BRIDGE.filter((p) => !p.crew && !p.skip).map((p) => ({ ...p, fu: 12600 + p.u, fv: p.v + 95 })) : K.data.people || [];
  for (const p of json) {
    if (p.back || !(MOVES.includes(p.act) || p.style === 'runner')) continue;
    const q = info.find((o) => o.top && o.h.data === p) || (p.fu != null && near([p.fu, p.fv], 40).find((o) => o.top && o.top < 8 && o.wide < 4));
    if (q) want(`${p.style || p.act}`, [q], (q.h.flip ?? p.flip) ? -1 : 1);
  }

  // ---- their lines: clear of water and of everything else at every half second ------------------------------------------
  const cams = track(THREE, tour.path), v = new THREE.Vector3();
  const seen = (p, from = 0, to = Infinity) => {     // film seconds the spot is in the frame, and how central at best
    let a = null, b = null, mid = 9;
    cams.forEach((cam, i) => { if (i / 2 < from || i / 2 >= to) return; v.copy(p).setY(1.2).project(cam); if (Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.85 && v.z < 1) { a ??= i / 2; b = i / 2; mid = Math.min(mid, Math.hypot(v.x, v.y)); } });
    return a === null ? null : { a, b, mid };
  };
  const walks = [];
  const offset = (w, T) => w.speed * (SHOTS ? T - w.tm : eased(T, w.s, w.e) - eased(w.tm, w.s, w.e)) + w.shift;
  const where = (q, w, T, out) => out.copy(q.pos).addScaledVector(w.axis, w.dir * offset(w, T));
  const still = info.filter((q) => !q.box.isEmpty() && q.top !== false && q.box.max.y > 0 && q.h.group.name !== 'walker' && q.h.pivot.children[0].name !== 'walker' && q.top > 0.5);
  const inside = (o, p, r) => {                      // p within r of o's footprint
    v.copy(p).applyMatrix4(o.inv);
    return v.x > o.box.min.x - r && v.x < o.box.max.x + r && v.z > Math.min(o.box.min.z, -0.2) - 0.15 && v.z < Math.max(o.box.max.z, 0.2) + 0.15;
  };
  const clear = (w) => {
    const p = new THREE.Vector3(), o = new THREE.Vector3(), mine = new Set(w.members);
    for (const q of w.members) {
      const r = Math.min(0.45, q.wide * 0.4);
      const obstacles = still.filter((s) => !mine.has(s) && !inside(s, q.pos, r) && s.pos.distanceTo(q.pos) < 30);   // the painted crowding stays
      for (let T = w.s; T <= w.e + 0.5; T += 0.5) {
        where(q, w, T, p);
        if (K.wet(p.x, p.z) && !K.wet(q.pos.x, q.pos.z)) return false;
        if (obstacles.some((s) => !walks.some((x) => x.members.includes(s)) && inside(s, p, r))) return false;
        for (const x of walks) for (const s of x.members) if (s.pos.distanceTo(q.pos) > 0.8 && where(s, x, T, o).distanceTo(p) < 0.8) return false;
      }
    }
    return true;
  };
  if (!SHOTS) for (const g of wanted) {
    const c = g.members.reduce((s, q) => s.add(q.pos), new THREE.Vector3()).divideScalar(g.members.length), win = seen(c);
    if (win) Object.assign(g, win, { axis: g.members[0].axis });
  }
  if (!SHOTS) for (const g of wanted.filter((g) => g.axis).sort((a, b) => b.members.length - a.members.length || a.mid - b.mid)) {
    if (walks.length >= MOST) break;
    const full_ = Math.min(g.b - g.a + 6, 17), tm = (g.a + g.b) / 2;
    search: for (let D = full_; D >= 7; D -= 2) {
      const speed = clamp(MAX / (D - RAMP), 0.5, 0.75), length = speed * (D - RAMP);
      if (length < MIN) continue;
      // passing the painted spot mid frame; else ending on it, or setting out from it
      for (const shift of [0, -length / 2, length / 2]) {
        const w = { ...g, s: tm - D / 2, e: tm + D / 2, tm, speed, shift, length };
        if (clear(w)) { walks.push(w); break search; }
      }
    }
  }

  // cut film: for each shot, the groups it sees walk from cut to cut, through the painted spot mid shot or near it
  const cuts = (SHOTS || []).map((shot) => {
    walks.length = 0;                                  // clear() looks at the walks of this shot only
    const here = wanted.map((g) => ({ ...g, axis: g.members[0].axis, ...seen(g.members.reduce((s, q) => s.add(q.pos), new THREE.Vector3()).divideScalar(g.members.length), shot.a, shot.b) })).filter((g) => g.mid !== undefined);
    for (const g of here.sort((a, b) => a.mid - b.mid || b.members.length - a.members.length)) {
      if (walks.length >= MOST) break;
      const D = shot.b - shot.a, pace = Math.min(0.65, MAX / D);
      search: for (const speed of g.run?.[0] === shot.n ? [g.run[1]] : [pace, pace * 0.6, pace * 0.35]) for (const shift of [0, -speed * D / 2, speed * D / 2]) {
        const w = { ...g, s: shot.a, e: shot.b, tm: shot.a + D / 2, speed, shift, length: speed * D };
        if (clear(w)) { walks.push(w); break search; }
      }
    }
    return { shot, walks: walks.slice() };
  });
  if (SHOTS) walks.length = 0;
  const inShot = (T) => cuts.findLast((c) => T >= c.shot.a - 1e-6)?.walks ?? [];
  const all = [...new Set((SHOTS ? cuts.flatMap((c) => c.walks) : walks).flatMap((w) => w.members))];

  // ---- breathing: every figure, slow and small, each in its own time ---------------------------------------------------
  // ponytail: the street's figures are unmarked cards, told by their size; a narrow prop that size sways too, unseen at 0.018 rad
  const sized = (q) => id === 'street' && q.h.pivot.children[0].userData.card && q.top > 2.2 && q.top < 3.4 && q.wide > 0.35 && q.wide < 1;
  const figures = info.filter((q) => q.h.data || 'flip' in q.h || taken.has(q) || sized(q)).map(({ h }) => ({ h, f: 0.22 + (h.id * 0.618 % 1) * 0.14, phase: h.id * 2.399,
    amp: ['shout', 'point', 'pull', 'haul', 'wave'].includes(h.data?.act) ? 0.032 : 0.018 }));
  if (SHOTS) for (const s of figures) {                // a part built at another cut has other ids: keep each one's time by its spot
    const at = s.h.group.position, k = Math.abs(Math.round(at.x * 31 + at.z * 17));
    s.f = 0.22 + (k * 0.618 % 1) * 0.14; s.phase = k * 2.399;
  }

  // ---- the gate: camels and porter, while the lens is in the gateway ---------------------------------------------------
  // the camel cards turned part of the way to the lens of the take through the gate, once: they still walk the lane
  if (id === 'gate' && TURN_CAMELS && K.ref.train) {
    for (const c of K.ref.train) c.g.rotation.y = TURN_CAMELS * Math.PI / 180;
    for (const h of hinges) if (h.group.userData.driver) h.group.parent.rotation.y = TURN_CAMELS * Math.PI / 180;
  }
  const porter = id === 'gate' && info.map((q) => q.h.pivot.children[0]).map((c) => c.getObjectByName?.('porter')).find(Boolean);

  const p = new THREE.Vector3();
  const step = (T) => {
    for (const q of figures) q.h.sway = q.amp * Math.sin(T * q.f * 2 * Math.PI + q.phase);
    if (SHOTS) for (const q of all) { q.h.group.position.copy(q.pos); q.h.group.rotation.z = 0; }   // who has no line this shot stands on the painted spot
    for (const w of SHOTS ? inShot(T) : walks) {
      const d = offset(w, T), gone = d - offset(w, SHOTS ? w.s : 0), moving = SHOTS ? 1 : ss(w.s, w.s + RAMP, T) * (1 - ss(w.e - RAMP, w.e, T)), beat = Math.sin(Math.PI * gone / STRIDE);
      for (const q of w.members) {
        where(q, w, T, p);
        const small = q.wide > 1.6 || q.h.pivot.children[0].userData.card !== true ? 0.5 : 1;      // beasts, chairs: less
        q.h.group.position.set(p.x, q.pos.y + 0.065 * small * moving * Math.abs(beat), p.z);
        q.h.group.rotation.z = 0.045 * small * moving * beat;
      }
    }
    if (id === 'gate' && K.ref.march) {
      const [a, b] = CAMELS, u = clamp((T - a) / (b - a), 0, 1), go = u * u * (3 - 2 * u), stride = ss(a, a + 1, T) * (1 - ss(b - 1, b, T));
      K.ref.march(-6 + 14 * go, undefined, 14.4, stride, T);
      if (porter) { const x = clamp((T - a + 2) * 0.8, 0, 21.5); porter.position.x = -10.5 + x; porter.position.y = x > 0 && x < 21.5 ? 0.08 * Math.abs(Math.sin(x * 7.5)) : 0; }
    }
  };
  step.walks = (SHOTS ? cuts.flatMap((c) => c.walks) : walks).map((w) => ({ what: w.what, n: w.members.length, from: toPainting(...xz(where(w.members[0], w, w.s, p))).map(Math.round), to: toPainting(...xz(where(w.members[0], w, w.e, p))).map(Math.round),
    s: +w.s.toFixed(1), e: +w.e.toFixed(1), seen: [w.a, w.b], length: +w.length.toFixed(1), speed: +w.speed.toFixed(2) }));
  step.tried = wanted.length; step.figures = figures.length;
  return step;
}
const xz = (v) => [v.x, v.z];
