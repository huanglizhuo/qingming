// 漫步: a camera stroll along the painted road, by itself or steered. Loaded only when asked for (scroll.js).
import * as THREE from 'three';
import { full, toPainting } from './kit.js';
import { LANE, ENDS, KEYS, VIEWS, at, makeLane } from './walk-path.js';

const SPEED = 4.5, RUN = 1.8, ACCEL = 18;
const EASE = 4.5;                    // how fast the travel by itself sets out and draws up
const BACK = 1.5;                    // s: from where the camera was steered to, back onto the road
const BAND = [150, 1200];            // painting Y the steered camera stays in (from beyond it, only back)
const PMAX = 56;                     // how steep the camera track may go, past the 55 the user may
const AHEAD = 0.7;                   // seconds: how far ahead the track is read, to cancel the lag of the follows
const rad = Math.PI / 180, lim = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (t) => t * t * (3 - 2 * t);
/** a critically damped follow: s = { v, d } goes to `to` */
const damp = (s, to, om, dt) => { const k = om * om * (to - s.v) - 2 * om * s.d; s.d += k * dt; s.v += s.d * dt; return s.v; };

export function walk(api) {
  const { H } = api;
  const pos = new THREE.Vector3(), vel = new THREE.Vector2(), off = new THREE.Vector2(), keys = new Set();   // pos: the point looked at, y the ground's height
  // free: steered off the road's track; back: 0..1 of the way back onto the road; mix: 0 the walk's view, 1 the scroll's
  let on = false, dir = 'in', auto = false, ready = false, free = false, laneS = 0, railV = 0, back = 1, mix = 1;
  const cam = { x: { v: 0, d: 0 }, y: { v: 0, d: 0 }, z: { v: 0, d: 0 }, yaw: { v: 18, d: 0 }, pitch: { v: 30, d: 0 }, dist: { v: 38, d: 0 } }, camF = { y: 0, p: 0, sy: 0, sp: 0 };
  const user = { yaw: 0, pitch: 0, zoom: 1 };
  const stick = { x: 0, y: 0 };    // the touch stick, up = away; length 0..1
  const X = () => toPainting(pos.x, pos.z)[0];
  /** 0..1 from painting X a to b, eased over `ramp` px inside each end */
  const span = (px, a, b, ramp) => smooth(lim((px - a) / ramp, 0, 1)) * smooth(lim((b - px) / ramp, 0, 1));

  /** the ground is level but for the 虹桥's deck (its profile, fading off its sides) */
  function height(x, z) {
    const ref = api.K('bridge')?.ref; if (!ref?.bridgeLocal) return 0;
    const [u, v] = ref.bridgeLocal(x, z), q = Math.min(1, Math.abs(u) / ref.HS);
    return 9.3 * 0.5 * (1 - q * q + 0.5 + 0.5 * Math.cos(Math.PI * q)) * smooth(lim((8 - Math.abs(v)) / 3.5, 0, 1));
  }

  // ---- the road (LANE) and moving --------------------------------------------------------------------------------------
  const laneCache = {};
  const laneData = (d) => laneCache[d] ||= makeLane((d === 'in' ? LANE.slice().reverse() : LANE).map(([X, Y]) => full(X, Y)));
  function sAtX(ld, px) { let best = 1e9, bs = 0, acc = 0; // arc length on the lane at painting X
    for (let i = 0; i < ld.pts.length; i++) { const p = ld.pts[i]; if (i) acc += Math.hypot(p[0] - ld.pts[i - 1][0], p[1] - ld.pts[i - 1][1]); const d = Math.abs(toPainting(p[0], p[1])[0] - px); if (d < best) { best = d; bs = acc; } } return bs; }
  /** onto the road at painting X */
  function place(px) { laneS = sAtX(laneData(dir), px); const [x, z] = laneData(dir).at(laneS); pos.set(x, height(x, z), z); vel.set(0, 0); off.set(0, 0); free = false; railV = 0; }
  function setAuto(v) {
    if (v) { const ld = laneData(dir); laneS = ld.proj(pos.x, pos.z).s; const [x, z] = ld.at(laneS); off.set(pos.x - x, pos.z - z); back = railV = 0; free = false; }
    auto = v; autoButton.setAttribute('aria-pressed', v);
  }
  function move(dt) {
    const key = (...c) => (c.some((k) => keys.has(k)) ? 1 : 0);
    let h = key('ArrowRight', 'KeyD') - key('ArrowLeft', 'KeyA'), v = key('ArrowUp', 'KeyW') - key('ArrowDown', 'KeyS');
    const push = h || v ? 1 : Math.hypot(stick.x, stick.y);   // the stick is analog: its length is the share of the pace
    if (!h && !v) { h = stick.x; v = stick.y; }
    if (push) { free = true; if (auto) setAuto(false); }
    const x0 = pos.x, z0 = pos.z;
    if (auto) {
      const ld = laneData(dir);
      railV = Math.min(SPEED, railV + EASE * dt, Math.sqrt(2 * EASE * (ld.L - laneS)) + 0.05); laneS = Math.min(ld.L, laneS + railV * dt);
      back = Math.min(1, back + dt / BACK);
      const [x, z] = ld.at(laneS), k = 1 - smooth(back); pos.x = x + off.x * k; pos.z = z + off.y * k;
      vel.set((pos.x - x0) / dt, (pos.z - z0) / dt);
      if (laneS >= ld.L - 0.05) setAuto(false);
    } else {
      // steered, or coming to rest: relative to the camera's yaw
      const a = cam.yawNow * rad, top = push ? SPEED * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? RUN : 1) * push / Math.hypot(h, v) : 0;
      const tx = (h * Math.cos(a) - v * Math.sin(a)) * top, tz = (-h * Math.sin(a) - v * Math.cos(a)) * top;
      const gap = Math.hypot(tx - vel.x, tz - vel.y), k = gap > ACCEL * dt ? ACCEL * dt / gap : 1;
      vel.x += (tx - vel.x) * k; vel.y += (tz - vel.y) * k; railV = Math.max(0, railV - ACCEL * dt);
      pos.x += vel.x * dt; pos.z += vel.y * dt;
      const [px, py] = toPainting(pos.x, pos.z), [qx, qy] = toPainting(x0, z0);
      const cx = lim(px, Math.min(ENDS.out, qx), Math.max(ENDS.in, qx)), cy = lim(py, Math.min(BAND[0], qy), Math.max(BAND[1], qy));
      if (cx !== px || cy !== py) [pos.x, pos.z] = full(cx, cy);
    }
    pos.y = height(pos.x, pos.z);
  }

  H.onStep((_, dt) => {
    if (!on) return;
    api.followX(X());
    if (!ready) { // the parts round about are built before the camera sets out
      if (api.S.some((s) => s.state !== 'in' && s.state !== 'failed' && Math.max(0, s.x[0] - X(), X() - s.x[1]) < 1500)) return;
      ready = true; pos.y = height(pos.x, pos.z); setAuto(auto); snap(); }
    if (dt > 0) move(dt);
    if (vel.lengthSq() > 1e-6 || Math.abs(cam.x.d) + Math.abs(cam.y.d) + Math.abs(cam.z.d) + Math.abs(cam.yaw.d) + Math.abs(cam.pitch.d) + Math.abs(cam.dist.d) > 0.01) H.touch();
  });

  // ---- the camera -----------------------------------------------------------------------------------------------------
  /** where the camera wants to be: the road's own track, or the free view by X when steered */
  function frame() {
    const px = X(), view = api.viewAt(px), s = laneS + railV * AHEAD;
    const look = free ? at(KEYS, px, 3) : at(VIEWS[dir], s, 1), pitch = free ? at(KEYS, px, 1) : at(VIEWS[dir], s, 2), dist = free ? at(KEYS, px, 2) : at(VIEWS[dir], s, 3);
    // over the city gate it draws off and up, to pass the tower from well above; at the 脚店 (roofs) and beyond the
    // village (brush) things stand before the road, so it looks farther back to bring the road down the picture, past them
    const over = span(px, 3900, 6100, 900), past = Math.max(span(px, 10200, 12200, 800), span(px, 23700, 25700, 800));
    const yaw = view.yaw + lim(Math.max(look + user.yaw, api.left(px)), -30, 30);
    return { view, yaw, pitch: lim(pitch + user.pitch, 22, free ? 55 : PMAX), dist: dist * (1 + 0.45 * over) * user.zoom, y: pos.y + 2.6 + 5 * over, z: pos.z - 7 * past };
  }
  const eyeAt = (v, yaw, pitch, dist, x, y, z) => v.set(x + Math.sin(yaw * rad) * Math.cos(pitch * rad) * dist, y + Math.sin(pitch * rad) * dist, z + Math.cos(yaw * rad) * Math.cos(pitch * rad) * dist);
  const snap = () => { const f = frame(); for (const [k, v] of Object.entries({ x: pos.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.pitch, dist: f.dist })) Object.assign(cam[k], { v, d: 0 }); cam.yawNow = f.yaw; Object.assign(camF, { y: f.yaw, p: f.pitch, sy: 0, sp: 0 }); };

  const out = { eye: new THREE.Vector3(), target: new THREE.Vector3() };
  /** the camera controller while the mode holds it; false: the scroll's own again */
  function camera(c, dt) {
    if ((!on || !ready) && mix >= 1) return false;
    const f = frame(), h = Math.min(dt, 1 / 30);
    if (on) {
      damp(cam.x, pos.x, 6, h); damp(cam.y, f.y, 4, h); damp(cam.z, f.z, 6, h);
      damp(cam.yaw, f.yaw, free ? 2.2 : 4, h);                        // the track is already calm: follow it closely
      damp(cam.pitch, f.pitch, free ? 2.5 : 4, h);
      damp(cam.dist, f.dist, 4, h);
    }
    const ty = cam.yaw.v, tp = lim(cam.pitch.v, 22, PMAX);
    if (dt > 0) {   // yaw+pitch <= 0.5 deg a 60th (0.1 on the track), and that speed changes by <= 0.08 a 60th: camF.sy, sp are deg a 60th
      const k = dt * 60, easeK = (1 - Math.exp(-dt * 5)) / k;
      let nsy = (ty - camF.y) * easeK, nsp = (tp - camF.p) * easeK, nl = Math.abs(nsy) + Math.abs(nsp), cap = free || fingers.size ? 0.5 : 0.1;
      if (nl > cap) { nsy *= cap / nl; nsp *= cap / nl; }
      let ex = nsy - camF.sy, ez = nsp - camF.sp, el = Math.abs(ex) + Math.abs(ez), cl = 0.08 * k;
      if (el > cl) { ex *= cl / el; ez *= cl / el; }
      camF.sy += ex; camF.sp += ez; camF.y += camF.sy * k; camF.p += camF.sp * k;
      if (Math.abs(camF.sy) + Math.abs(camF.sp) > 0.002) H.touch();
    } else camF.sy = camF.sp = 0;
    const yaw = camF.y, pitch = camF.p; cam.yawNow = yaw;
    out.target.set(cam.x.v, cam.y.v, cam.z.v); eyeAt(out.eye, yaw, pitch, cam.dist.v, cam.x.v, cam.y.v, cam.z.v);
    let zoom = cam.dist.v / f.view.dist, steep = Math.tan(pitch * rad) / Math.tan(f.view.pitch * rad);
    mix = lim(mix + (on ? -dt : dt) / 0.9, 0, 1);
    if (mix > 0) {                                   // ease from the scroll's view at this X, and back to it
      const e = smooth(mix), n = api.normal();
      out.target.lerp(n.target, e); out.eye.lerp(n.eye, e); zoom += (1 - zoom) * e; steep += (1 - steep) * e;
      H.touch();
    }
    c.target.copy(out.target); c.camera.position.copy(out.eye); c.camera.lookAt(c.target);
    c.setFocus(out.target.x, out.target.y, out.target.z + 0.6);
    api.lens(c, zoom, steep);
    return true;
  }

  // ---- entry, exit, input ---------------------------------------------------------------------------------------------
  const el = H.renderer.domElement, box = document.createElement('div');
  box.className = 'qm-walking';
  const help = document.querySelector('details.qm-help'), panel = document.querySelector('.qm-panel'); let helped = false, shown = true;
  box.innerHTML = '<button type="button" data-do="auto" aria-pressed="false">自动前行</button><button type="button" data-do="stop">退出漫步</button>';
  const autoButton = box.firstChild;
  box.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; b.blur(); H.sound.unlock(); if (b.dataset.do === 'stop') stop(); else setAuto(!auto); };

  // 操作说明 while walking
  const list = help?.querySelector('dl'), usual = list?.innerHTML;
  const rows = [...(matchMedia('(pointer: coarse)').matches
    ? [['左下摇杆', '移动镜头；推得越远移得越快'], ['单指拖动', '稍稍转动视角'], ['双指捏合', '拉近拉远'], ['双击', '视角复原'], ['「自动前行」', '镜头沿路走到头；一碰摇杆就停，由你移动'], ['底部地名', '去那一段'], ['「退出漫步」', '回到画卷']]
    : [['方向键 / WASD', '移动镜头'], ['按住 Shift', '移得快'], ['空格', '开始或停止自动前行；一按方向键就由你移动'], ['拖动', '稍稍转动视角'], ['滚轮', '拉近拉远'], ['双击', '视角复原'], ['底部地名', '去那一段'], ['Esc', '退出漫步']]),
  ['右上角「设置」', '收起或展开'], ['右上角「画质」', '自动 / 高 / 中 / 流畅，不够流畅时调低'], ['右上角「景深」', '远近虚化，开或关']].map(([does, gets]) => `<dt>${does}</dt><dd>${gets}</dd>`).join('');

  // the touch stick (index.html shows it to coarse pointers only)
  const pad = document.createElement('div'), REACH = 44;   // screen px from the middle to full pace
  pad.className = 'qm-stick'; pad.innerHTML = '<i></i>'; pad.setAttribute('aria-hidden', true);
  let thumb = null;
  const tip = (x, y) => {
    const d = Math.hypot(x, y), k = d > 1 ? 1 / d : 1, dead = d < 0.18;
    pad.firstChild.style.transform = `translate(${x * k * REACH}px, ${y * k * REACH}px)`;
    stick.x = dead ? 0 : x * k; stick.y = dead ? 0 : -y * k;
  };
  pad.onpointerdown = (e) => { e.preventDefault(); if (thumb !== null) return; thumb = e.pointerId; pad.setPointerCapture(thumb); H.sound.unlock(); if (auto) setAuto(false); pad.onpointermove(e); };
  pad.onpointermove = (e) => { if (e.pointerId !== thumb) return; const r = pad.getBoundingClientRect(); tip((e.clientX - r.x - r.width / 2) / REACH, (e.clientY - r.y - r.height / 2) / REACH); };
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = (e) => { if (e.pointerId === thumb) { thumb = null; tip(0, 0); } };
  pad.oncontextmenu = (e) => e.preventDefault();

  /** dir: 'in' (to the city) or 'out'; px: where to start, painting px */
  function start(to = 'in', px) {
    dir = to === 'out' ? 'out' : 'in';
    px = lim(px ?? ENDS[dir], ENDS.out, ENDS.in);
    api.unfold(); on = true; if (help) { helped = help.open; help.open = false; } ready = false; mix = 1; keys.clear();
    Object.assign(user, { yaw: 0, pitch: 0, zoom: 1 });
    place(px); panel.querySelector('.qm-row').after(box); shown = panel.open; panel.open = true; document.body.classList.add('walking');   // the way out in sight
    api.followX(px); setAuto(true); H.touch();
    document.body.append(pad); if (list) list.innerHTML = rows;
  }
  function stop() {
    if (!on) return;
    on = false; if (!ready) mix = 1; release(); auto = false; pad.remove(); if (list) list.innerHTML = usual; api.followX(X());
    box.remove(); panel.open = shown; if (help) help.open = helped; document.body.classList.remove('walking');
    H.touch();
  }

  const MOVE = /^(Arrow(Up|Down|Left|Right)|Key[WASD]|Shift(Left|Right))$/;
  const eat = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  const take = (type, fn, opts) => addEventListener(type, (e) => { if (on) fn(e); }, { capture: true, ...opts });
  take('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape') { eat(e); stop(); } else if (e.code === 'Space' && e.target.tagName !== 'SUMMARY') { eat(e); H.sound.unlock(); if (!e.repeat) setAuto(!auto); }
    else if (MOVE.test(e.code)) { eat(e); H.sound.unlock(); keys.add(e.code); }
    else if (['Home', 'End', 'PageUp', 'PageDown'].includes(e.code)) eat(e);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  const fingers = new Map(); let pinch = 1;   // on the picture: one drags the view, two pinch; the stick's finger is not one of them
  /** nothing stays held: the window left, or the screen turned */
  const release = () => { keys.clear(); fingers.clear(); thumb = null; tip(0, 0); };
  for (const type of ['blur', 'resize', 'orientationchange']) addEventListener(type, release);
  document.addEventListener('visibilitychange', release);
  take('wheel', (e) => { if (e.target !== el) return; eat(e); user.zoom = lim(user.zoom * Math.exp(lim(e.deltaY * (e.deltaMode ? 16 : 1), -25, 25) * 0.004), 0.7, 1.4); H.touch(); }, { passive: false });
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; };
  take('pointerdown', (e) => {
    if (e.target !== el) return; eat(e); if (fingers.size > 1) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); H.sound.unlock(); if (fingers.size === 2) pinch = spread();
  });
  take('pointermove', (e) => {
    if (e.target !== el) return; eat(e);
    const f = fingers.get(e.pointerId); if (!f) return;
    const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY;
    if (fingers.size === 2) { const d = spread(); user.zoom = lim(user.zoom * pinch / d, 0.7, 1.4); pinch = d; }
    else { user.yaw = lim(user.yaw - dx * 0.15, -20, 20); user.pitch = lim(user.pitch + dy * 0.15, -8, 20); }
    H.touch();
  });
  for (const up of ['pointerup', 'pointercancel', 'lostpointercapture']) take(up, (e) => { fingers.delete(e.pointerId); });
  take('dblclick', (e) => { if (e.target !== el) return; eat(e); Object.assign(user, { yaw: 0, pitch: 0, zoom: 1 }); H.touch(); });
  // the place names take the camera there
  api.bar.addEventListener('click', (e) => {
    const i = [...api.bar.children].indexOf(e.target); if (!on || i < 0) return;
    eat(e); e.target.blur();
    const px = lim(api.PATH[i][0], ENDS.out, ENDS.in);
    place(px); ready = false; mix = 1; api.followX(px);
  }, true);

  window.__walk = {
    get x() { return X(); }, get auto() { return auto; }, set auto(v) { setAuto(v); },
    get ready() { return on && ready; }, get on() { return on; }, start, stop,
    get cam() { return { yaw: cam.yawNow, pitch: camF.p, dist: cam.dist.v }; },
  };
  return { start, stop, camera, get on() { return on; } };
}
