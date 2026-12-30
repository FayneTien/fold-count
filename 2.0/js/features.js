// The features: a row of tabs within the tab, each with its own address (#features/themes).
import { rtl } from './shared.js?v=6c16';
import { fold } from './fold.js?v=6c16';
let row, tabs, boxes;
export function features() {
  row = document.querySelector('.feature-tabs'); tabs = [...row.querySelectorAll('button')]; boxes = [...document.querySelectorAll('.feature')];
  const wide = matchMedia('(min-width: 860px)'), turn = () => row.setAttribute('aria-orientation', wide.matches ? 'vertical' : 'horizontal'); turn(); wide.addEventListener('change', turn);
  for (const t of tabs) t.addEventListener('click', () => { feature(t.value, true); history.replaceState(history.state, '', '#features/' + t.value); });
  row.addEventListener('keydown', e => {
    const i = tabs.indexOf(document.activeElement), ahead = rtl ? -1 : 1, to = { ArrowRight: i + ahead, ArrowDown: i + 1, ArrowLeft: i - ahead, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (i < 0 || to == null) return; e.preventDefault(); const t = tabs[(to + tabs.length) % tabs.length]; t.focus(); t.click();
  });
  const looks = [...document.querySelectorAll('.swatches button')], pictures = [...document.querySelectorAll('.theme')];
  for (const b of looks) b.addEventListener('click', () => { for (const k of looks) k.setAttribute('aria-pressed', k === b); for (const p of pictures) p.classList.toggle('on', p.dataset.theme === b.value); });
}
export function feature(name, animated = false) {
  const was = tabs.find(t => t.getAttribute('aria-selected') === 'true'), t = tabs.find(t => t.value === name) ?? was ?? tabs[0];
  for (const k of tabs) { k.setAttribute('aria-selected', k === t); k.tabIndex = k === t ? 0 : -1; }
  const over = t.offsetLeft - (row.clientWidth - t.offsetWidth) / 2; if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: over, behavior: 'instant' });
  const next = boxes.find(b => b.id === 'feature-' + t.value), old = boxes.find(b => b.classList.contains('on')), foot = document.querySelector('.foot');
  const change = () => { for (const b of boxes) b.classList.toggle('on', b === next); };
  if (!animated || !old || old === next) { change(); return; }
  // The box folds, with a little of the wall around it, as far down as the window shows it.
  const at = old.getBoundingClientRect(), wide = document.documentElement.clientWidth, x = Math.max(0, at.x - 24), y = Math.max(0, at.y - 12);
  fold({ area: { x, y, width: Math.min(wide, at.right + 24) - x, height: innerHeight - y }, parts: () => [old.classList.contains('on') ? old : next, foot], change, back: boxes.indexOf(next) < boxes.indexOf(old) });
}
