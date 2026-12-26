// 对比: the original painting (tools/make_original.py) over the left of the canvas, the paper model to the right, a
// divider between them. The painting is shown square-on, at the 3D view's own place and scale at the camera's target.
// The layer takes no pointer: drag, wheel and pinch on either side still move the picture. Off: no layer, no loop.
// Styles: index.html. Scroll page only (scroll.js).
import { C } from './pieces.js';
import { full, toPainting, SCROLL_W } from './kit.js';

const TILE = 2048, N = Math.ceil(SCROLL_W / TILE), D = 100;   // D: painting px either side of the target, to measure the scale
const END = 12;                                               // px from an edge: the divider goes all the way (hard to hit by finger)

/** row: the panel's button row. turn(): the view has to settle anew (turning is off while `on`) */
export function compare({ H, row, turn }) {
  const el = H.renderer.domElement, { Vector3 } = H.THREE, a = new Vector3(), b = new Vector3(), o = new Vector3();
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'qm-compare'; btn.textContent = '对比'; btn.setAttribute('aria-pressed', false);
  row.append(btn);

  const layer = document.createElement('div'), sheet = document.createElement('div'), split = document.createElement('div');
  layer.className = 'qm-original'; layer.style.background = C.page;
  layer.innerHTML = '<small>故宫博物院藏</small>'; layer.prepend(sheet);
  split.className = 'qm-split'; split.tabIndex = 0; split.setAttribute('role', 'slider'); split.setAttribute('aria-label', '原图与折纸的分界');
  split.setAttribute('aria-valuemin', 0); split.setAttribute('aria-valuemax', 100);
  split.innerHTML = '<i></i><b>◀▶</b><span>原图</span><span>折纸</span>';
  const [line, knob, was, now] = split.children;

  let on = false, share = 0.5, frame = 0, drawn = '';
  const lay = () => {
    const W = innerWidth, x = share * W, left = Math.min(W - 44, Math.max(0, x - 22)), at = Math.min(W - 1, Math.max(1, x)) - left, pc = Math.round(share * 100);
    layer.style.clipPath = `inset(0 ${W - x}px 0 0)`;
    split.style.left = `${left}px`; line.style.left = `${at - 1}px`;
    was.style.right = `${44 - at + 8}px`; now.style.left = `${at + 8}px`;
    was.hidden = x < 60; now.hidden = W - x < 60;
    split.setAttribute('aria-valuenow', pc); split.setAttribute('aria-valuetext', `原图 ${pc}%`);
  };
  const move = (v) => { share = Math.min(1, Math.max(0, v)); lay(); };

  // ---- the painting: tiles in view and one each side; the rest leave the page, so memory stays small ----
  const tiles = new Map(), failed = new Array(N).fill(0);   // failed: 1 = try once more when next wanted, 2 = twice, no more
  const load = (i0, i1) => {
    for (const [i, img] of tiles) if (i < i0 || i > i1) { img?.remove(); tiles.delete(i); }
    for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) {
      if (tiles.has(i) || failed[i] > 1) continue;
      const img = new Image();
      img.alt = ''; img.decoding = 'async'; img.style.left = `${i * TILE}px`;
      img.onerror = () => { failed[i]++; img.remove(); if (tiles.get(i) === img) tiles.set(i, null); };   // null: paper until it has left
      img.src = `./assets/original/${String(i).padStart(2, '0')}.webp`;
      tiles.set(i, img); sheet.append(img);
    }
  };
  // every frame while on, after the harness has moved the camera (this loop is asked for after its own, so runs after it)
  const draw = () => {
    frame = requestAnimationFrame(draw);
    const t = H.target, cam = H.camera, r = el.getBoundingClientRect();
    const [X, Y] = toPainting(t.x, t.z), [x0, z0] = full(X - D, Y), [x1, z1] = full(X + D, Y);
    a.set(x0, t.y, z0).project(cam); b.set(x1, t.y, z1).project(cam); o.copy(t).project(cam);
    const s = Math.hypot((b.x - a.x) * r.width, (b.y - a.y) * r.height) / 4 / D;   // screen px a painting px
    const px = r.left + (o.x + 1) / 2 * r.width - s * X, py = r.top + (1 - o.y) / 2 * r.height - s * Y;
    const css = `translate(${px.toFixed(2)}px,${py.toFixed(2)}px) scale(${s.toFixed(5)})`;
    if (css !== drawn) sheet.style.transform = drawn = css;
    load(Math.floor(-px / s / TILE) - 1, Math.floor((innerWidth - px) / s / TILE) + 1);
  };

  function set(v) {
    if (v === on) return;
    on = v; btn.setAttribute('aria-pressed', on);
    if (on) {
      const help = document.querySelector('.qm-help'); if (help) help.open = false;   // open, it lies over the painting and the handle
      document.body.append(layer, split); lay(); turn(); draw(); return;
    }
    cancelAnimationFrame(frame); load(1, 0); layer.remove(); split.remove(); drawn = '';
  }
  btn.onclick = () => { btn.blur(); set(!on); };
  addEventListener('resize', () => { if (on) lay(); });
  let held = null;
  split.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); held = e.pointerId; split.setPointerCapture(held); });   // no focus from a pointer: the keys stay the page's
  split.addEventListener('pointermove', (e) => { if (e.pointerId === held) move(e.clientX < END ? 0 : e.clientX > innerWidth - END ? 1 : e.clientX / innerWidth); });
  split.addEventListener('lostpointercapture', () => { held = null; });
  split.addEventListener('keydown', (e) => {
    const v = { ArrowLeft: share - 0.05, ArrowRight: share + 0.05, Home: 0, End: 1 }[e.code];
    if (v === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault(); e.stopPropagation(); move(v);
  });
  // the strip takes the pointer, not the wheel: passed on to the picture
  split.addEventListener('wheel', (e) => { e.preventDefault(); el.dispatchEvent(new WheelEvent('wheel', e)); }, { passive: false });

  return { get on() { return on; }, off: () => set(false), covers: (clientX) => on && clientX < share * innerWidth };
}
