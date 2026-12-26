import { quality } from './quality.js';
// the page's own controls, for the whole scroll and for one part alone: 操作说明 (top left) and the 折叠 button (top
// right) with the switches under it: 动作 (H.setMotion), 画质 and 景深 (quality.js). Styles: index.html. rows: [what you do, what happens]. fold(bool) is
// asked for by the button; it reports back through the function returned here. Nothing on a capture, the tour or a film.
/** a labelled row of choices: [element, press(index)] */
function group(name, label, names, pick) {
  const m = document.createElement('div');
  m.className = `qm qm-group qm-${name}`; m.setAttribute('role', 'group'); m.setAttribute('aria-label', label);
  m.innerHTML = `<span>${label}</span>${names.map((t) => `<button type="button">${t}</button>`).join('')}`;
  const keys = [...m.querySelectorAll('button')];
  keys.forEach((k, i) => { k.onclick = () => { k.blur(); pick(i); }; });   // blurred: the keys stay the page's
  return [m, (v) => keys.forEach((k, i) => k.setAttribute('aria-pressed', i === v))];
}
export function ui(rows, fold, H) {
  const q = new URLSearchParams(location.search), help = document.createElement('details'), b = document.createElement('button');
  const show = (folded) => { b.textContent = folded ? '立起' : '折叠'; b.setAttribute('aria-pressed', folded); };
  if (['capture', 'tour', 'film'].some((k) => q.has(k))) return show;
  rows = [...rows, ['右上角「动作」', '关闭 / 部分 / 全部，电脑吃力时选部分或关闭'], ['右上角「画质」', '自动 / 高 / 中 / 流畅，不够流畅时调低'], ['右上角「景深」', '远近虚化，开或关']];
  help.className = 'qm'; help.open = innerWidth > 600;   // a narrow screen starts with it closed
  help.innerHTML = `<summary>操作说明</summary><dl>${rows.map(([does, gets]) => `<dt>${does}</dt><dd>${gets}</dd>`).join('')}</dl>`;
  b.className = 'qm'; show(false);
  b.onclick = () => { b.blur(); fold(b.getAttribute('aria-pressed') !== 'true'); };   // blurred: the keys stay the page's
  const [m, press] = group('motion', '动作', ['关闭', '部分', '全部'], (i) => { set(i); try { localStorage.setItem('qm-motion', i); } catch { /* storage blocked */ } });
  const set = (v) => { H.setMotion(v); press(v); };
  // the last choice; else everything moves, unless the reader asked the system for less motion
  let kept = null; try { kept = localStorage.getItem('qm-motion'); } catch { /* storage blocked */ }
  set(['0', '1', '2'].includes(kept) ? +kept : matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2);
  const side = document.createElement('div');
  side.className = 'qm-side'; side.append(m, ...quality(H, (label, names, pick) => group(label === '画质' ? 'quality' : 'dof', label, names, pick)));
  document.body.append(help, b, side);
  return show;
}
