// the page's own controls, for the whole scroll and for one part alone: 操作说明 (top left) and the 折叠 button (top
// right) with the 动作 switch (H.setMotion) under it. Styles: index.html. rows: [what you do, what happens]. fold(bool) is
// asked for by the button; it reports back through the function returned here. Nothing on a capture, the tour or a film.
export function ui(rows, fold, H) {
  const q = new URLSearchParams(location.search), help = document.createElement('details'), b = document.createElement('button');
  const show = (folded) => { b.textContent = folded ? '立起' : '折叠'; b.setAttribute('aria-pressed', folded); };
  if (['capture', 'tour', 'film'].some((k) => q.has(k))) return show;
  rows = [...rows, ['右上角「动作」', '关闭 / 部分 / 全部，电脑吃力时选部分或关闭']];
  help.className = 'qm'; help.open = innerWidth > 600;   // a narrow screen starts with it closed
  help.innerHTML = `<summary>操作说明</summary><dl>${rows.map(([does, gets]) => `<dt>${does}</dt><dd>${gets}</dd>`).join('')}</dl>`;
  b.className = 'qm'; show(false);
  b.onclick = () => { b.blur(); fold(b.getAttribute('aria-pressed') !== 'true'); };   // blurred: the keys stay the page's
  const m = document.createElement('div');
  m.className = 'qm qm-motion'; m.setAttribute('role', 'group'); m.setAttribute('aria-label', '动作');
  m.innerHTML = `<span>动作</span>${['关闭', '部分', '全部'].map((t) => `<button type="button">${t}</button>`).join('')}`;
  const keys = [...m.querySelectorAll('button')], set = (v) => { H.setMotion(v); keys.forEach((k, i) => k.setAttribute('aria-pressed', i === v)); };
  // the last choice; else everything moves, unless the reader asked the system for less motion
  let kept = null; try { kept = localStorage.getItem('qm-motion'); } catch { /* storage blocked */ }
  set(['0', '1', '2'].includes(kept) ? +kept : matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2);
  keys.forEach((k, i) => { k.onclick = () => { k.blur(); set(i); try { localStorage.setItem('qm-motion', i); } catch { /* storage blocked */ } }; });
  document.body.append(help, b, m);
  return show;
}
