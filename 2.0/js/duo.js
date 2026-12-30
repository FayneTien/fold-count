// On an iPhone Duo the page counts too: every time it is unfolded or folded while it is open. Kept only until the page closes.
import { word, hinge, stillness } from './shared.js?v=6c16';
const INNER = [669, 951], OUTER = [466, 678];           // points, from the app's FoldLayout.swift
export function duo() {
  const like = (a, b) => Math.abs(a - b) <= b * .035, touch = matchMedia('(any-pointer: coarse)');
  const display = () => { if (!touch.matches) return null; const s = [screen.width, screen.height].sort((a, b) => a - b); return s.every((v, i) => like(v, INNER[i])) ? 'inner' : s.every((v, i) => like(v, OUTER[i])) ? 'outer' : null; };
  let was = display(), unfolds = 0, folds = 0, note, timer;
  const look = () => {
    const is = display(); if (!is || is === was) return;
    if (was) { is === 'inner' ? unfolds++ : folds++; tell(is); } was = is;
  };
  const tell = is => {
    note ??= document.querySelector('.opened'); const text = is === 'inner' ? word('unfolded', { n: unfolds }) : word('folded', { n: folds });
    note.hidden = false; note.querySelector('p').textContent = text; if (!stillness()) hinge(note.querySelector('.hinge'), 0, 0);
    clearTimeout(timer); timer = setTimeout(() => { note.hidden = true; }, 3200);
  };
  addEventListener('resize', () => setTimeout(look, 120)); screen.orientation?.addEventListener?.('change', () => setTimeout(look, 120));
}
