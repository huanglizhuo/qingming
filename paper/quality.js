// 画质 and 景深 (ui.js puts the buttons up): picture quality traded for smoothness, all from outside the harness. 高 is
// the page as it is, and what a fixed clock (__papercraft.step) always gets. 自动 starts there and only steps down.

// ratio: pixel ratio at most; taps: share of the lens's taps; every: shadows drawn at every n-th of the harness's updates
const STEPS = [
  { ratio: Infinity, dof: true, taps: 1, samples: 4, map: 1, every: 1 },      // 高
  { ratio: 1.5, dof: true, taps: 0.6, samples: 2, map: 0.5, every: 1 },       // 中
  { ratio: 1, dof: false, taps: 0.6, samples: 2, map: 0.5, every: 2 },        // 流畅
];
const WARMUP = 6000, FIRST = 3000, SETTLE = 1500, WINDOW = 3000, SLOW = 22, GAIN = 0.9;     // ms; SLOW: median frame; GAIN: mean after / before
const RUN = 10;                                                               // frames drawn one after another before they count
const BUSY = 40;                                                              // SLOW while parts are built: they take their time of each frame

const kept = (k) => { try { return localStorage.getItem(k); } catch { return null; /* storage blocked */ } };
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };

/** group(label, names, pick) is ui.js's button row; it returns [element, press(index)] */
export function quality(H, group) {
  const names = ['auto', 'high', 'mid', 'smooth'];
  let choice = names.includes(kept('qm-quality')) ? kept('qm-quality') : 'auto';
  let dof = ['on', 'off'].includes(kept('qm-dof')) ? kept('qm-dof') : null;   // null: as the step has it
  let auto = 0, fixed = false, apply = () => {};
  const level = () => (fixed ? 0 : choice === 'auto' ? auto : names.indexOf(choice) - 1);
  const blurred = () => (fixed ? true : dof ? dof === 'on' : STEPS[level()].dof);
  const [qualities, pressQuality] = group('画质', ['自动', '高', '中', '流畅'], (i) => { choice = names[i]; keep('qm-quality', choice); apply(); });
  const [depth, pressDepth] = group('景深', ['开', '关'], (i) => { dof = i ? 'off' : 'on'; keep('qm-dof', dof); apply(); });
  const press = () => { pressQuality(names.indexOf(choice)); pressDepth(blurred() ? 0 : 1); };
  press();

  // after H.start() (scroll.js calls ui() before it), still before the first frame
  queueMicrotask(() => {
    const P = window.__papercraft, { post, scene } = P, { renderer } = H;
    const key = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
    const MAP = key.shadow.mapSize.x, TAPS = post.o.taps, BLUR = post.o.maxBlur;

    // the harness sets the pixel ratio at every resize: capped here, `full` is what it asked for
    const ratio = renderer.setPixelRatio.bind(renderer);
    let full = renderer.getPixelRatio();
    renderer.setPixelRatio = (r) => { full = r; ratio(Math.min(r, STEPS[level()].ratio)); };
    // 流畅 skips shadow updates; `redraw`: a new map is filled before it is first used, whatever the harness says
    const shadows = renderer.shadowMap.render;
    let redraw = false, asked = 0;
    renderer.shadowMap.render = function (...a) {
      const sm = renderer.shadowMap;
      if (!a[0].length) return shadows.apply(this, a);                      // the lens's quads: no lights to draw
      if (redraw) { sm.needsUpdate = true; redraw = false; }
      else if (sm.needsUpdate && ++asked % STEPS[level()].every) return;
      return shadows.apply(this, a);
    };

    let now = '';
    apply = () => {
      press();
      const s = STEPS[level()], on = blurred(), want = [level(), on].join();
      if (want === (now || '0,true')) { now = want; return; }
      now = want;
      ratio(Math.min(full, s.ratio));
      if (post.rtScene.samples !== s.samples) { post.rtScene.samples = s.samples; post.rtScene.dispose(); }
      post.o.taps = TAPS * s.taps; post.o.maxBlur = on ? BLUR : 0;          // no blur: the grade must not think it is there
      post.dof.visible = on;                                                // and the lens's pass is not drawn
      post.grade.uniforms.tColor.value = (on ? post.rtDof : post.rtScene).texture;
      post.setSize(H.frame.w, H.frame.h);
      if (key.shadow.mapSize.x !== MAP * s.map) { key.shadow.mapSize.setScalar(MAP * s.map); key.shadow.dispose(); key.shadow.map = null; }  // the light stays put
      redraw = true; H.touch();
      post.render(performance.now() / 1000);                                // at once: a resized canvas is blank
    };
    apply();

    // a fixed clock (checks, films) gets the full picture
    const step = P.step, resume = P.resume;
    P.step = (...a) => { fixed = true; apply(); return step(...a); };
    P.resume = () => { fixed = false; apply(); resume(); };

    // 自动: the median frame of a few seconds; one step down at a time, never up again; a step that gains nothing (a 30 Hz
    // screen, battery saving, a slow CPU) is taken back and that is the end of it. A step taken while building is judged by the
    // next window with building in it: no gain, and it is taken back, with no more steps while building (quiet ones go on)
    let frames = [], total = 0, last = 0, after = WARMUP, tried = null, done = false, built = false, shown = false;
    let old = null, held = false;                        // old: mean before a step taken while building
    let drawn = 0, ran = false, run = [];                // with motion off or in part the harness leaves frames out
    (function watch(t) {
      requestAnimationFrame(watch);
      const d = t - last; last = t;
      const drew = P.draws > drawn, next = drew && ran; drawn = P.draws; ran = drew;   // next: a drawn frame after a drawn one
      if (choice !== 'auto') tried = old = null;
      // the first seconds count from the first picture: a loading page is not a slow one
      if (!shown && (shown = !window.__scroll || window.__scroll.state().some((s) => s.endsWith(':in')))) after = Math.max(after, t + FIRST);
      const busy = !!window.__scroll?.busy;
      if (busy !== built) { built = busy; frames = []; total = 0; old = null; }  // a window is all building or none
      // not while hidden
      if (choice !== 'auto' || done || fixed || document.hidden || !shown || !(d < 1000) || t < after) { frames = []; total = 0; run = []; return; }
      // only runs of drawn frames: a still picture, and the frames left out on purpose, say nothing about this computer
      if (!next) { run = []; return; }
      run.push(d);
      if (run.length < RUN) return;
      for (const ms of run.length === RUN ? run : [d]) { frames.push(ms); total += ms; }
      if (total < WINDOW) return;
      const median = frames.sort((a, b) => a - b)[frames.length >> 1], mean = total / frames.length;
      frames = []; total = 0;
      if (busy && old !== null) {
        const gained = mean <= old * GAIN; old = null;
        if (!gained) { auto--; held = true; apply(); return; }
      }
      if (busy ? median <= BUSY || held || tried !== null : median <= SLOW) { if (!busy) tried = null; return; }  // tried: wait for a quiet window
      if (!busy && tried !== null && mean > tried * GAIN) { auto--; done = true; }
      else if (auto < STEPS.length - 1) { auto++; if (busy) old = mean; else tried = mean; after = t + SETTLE; }
      else return;
      apply();
    })(0);
  });
  return [qualities, depth];
}
