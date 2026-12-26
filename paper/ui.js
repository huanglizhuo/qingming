import { quality } from './quality.js';
// the page's own controls, for the whole scroll and for one part alone: 操作说明 (top left) and the 设置 panel (top
// right): the 折叠 button, the switches 动作 (H.setMotion), 画质 and 景深 (quality.js) and the GitHub link; scroll.js and walk.js
// add theirs to it. Both fold. Styles: index.html. rows: [what you do, what happens]. fold(bool) is
// asked for by the button; it reports back through the function returned here. Nothing on a capture, the tour or a film.
// the GitHub mark (Octicons, MIT)
const MARK = '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';
/** a labelled row of choices: [element, press(index)] */
function group(name, label, names, pick) {
  const m = document.createElement('div');
  m.className = `qm-group qm-${name}`; m.setAttribute('role', 'group'); m.setAttribute('aria-label', label);
  m.innerHTML = `<span>${label}</span>${names.map((t) => `<button type="button">${t}</button>`).join('')}`;
  const keys = [...m.querySelectorAll('button')];
  keys.forEach((k, i) => { k.onclick = () => { k.blur(); pick(i); }; });   // blurred: the keys stay the page's
  return [m, (v) => keys.forEach((k, i) => k.setAttribute('aria-pressed', i === v))];
}
export function ui(rows, fold, H) {
  const q = new URLSearchParams(location.search), help = document.createElement('details'), b = document.createElement('button');
  const show = (folded) => { b.textContent = folded ? '立起' : '折叠'; b.setAttribute('aria-pressed', folded); };
  if (['capture', 'tour', 'film'].some((k) => q.has(k))) return show;
  rows = [...rows, ['右上角「设置」', '收起或展开'], ['右上角「动作」', '起初关闭（画面静止），可改为部分或全部；电脑吃力时调回'], ['右上角「画质」', '自动 / 高 / 中 / 流畅，不够流畅时调低'], ['右上角「景深」', '远近虚化，开或关']];
  if (!q.has('seg') && !q.has('film')) rows.push(['右上角「对比」', '左边原画、右边纸雕，拖动中间的线比较']);   // scroll.js has the button
  help.className = 'qm qm-help'; help.open = innerWidth > 600;   // a narrow screen starts with it closed
  help.innerHTML = `<summary>操作说明</summary><dl>${rows.map(([does, gets]) => `<dt>${does}</dt><dd>${gets}</dd>`).join('')}</dl>`;
  b.type = 'button'; b.className = 'qm-fold'; show(false);
  b.onclick = () => { b.blur(); fold(b.getAttribute('aria-pressed') !== 'true'); };   // blurred: the keys stay the page's
  const [m, press] = group('motion', '动作', ['关闭', '部分', '全部'], (i) => { set(i); try { localStorage.setItem('qm-motion', i); } catch { /* storage blocked */ } });
  const set = (v) => { H.setMotion(v); press(v); };
  // the last choice; else nothing moves until the reader turns it on
  let kept = null; try { kept = localStorage.getItem('qm-motion'); } catch { /* storage blocked */ }
  set(['0', '1', '2'].includes(kept) ? +kept : 0);
  const panel = document.createElement('details'), row = document.createElement('div');
  panel.className = 'qm qm-panel'; panel.open = true; panel.innerHTML = '<summary>设置</summary>';   // open on every load
  row.className = 'qm-row'; row.append(b);
  panel.append(row, m, ...quality(H, (label, names, pick) => group(label === '画质' ? 'quality' : 'dof', label, names, pick)));
  panel.insertAdjacentHTML('beforeend', `<a class="qm-link" href="https://github.com/huanglizhuo/qingming" target="_blank" rel="noopener">${MARK}GitHub</a>`);
  // after a pointer click the focus goes back to the page; by keyboard it stays
  for (const e of panel.querySelectorAll('summary, a')) e.onclick = (c) => { if (c.detail) e.blur(); };
  document.body.append(help, panel);
  return show;
}
