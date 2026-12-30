// The gallery: families, and an award taken in the hand.
import { Paper } from './paper.js?v=6c16';
import { stillness, rtl } from './shared.js?v=6c16';
import { recolored } from './papers.js?v=6c16';

const all = new Map();
let stage, paper, shown = null, pushed = false, order = [], sorted = '';

export function awards() {
  const panel = document.getElementById('awards');
  for (const a of panel.querySelectorAll('.shelf a')) all.set(a.hash.slice(8), a);
  const chips = [...panel.querySelectorAll('.chips button')], families = [...panel.querySelectorAll('.family')];
  for (const c of chips) c.addEventListener('click', () => {
    const change = () => { for (const k of chips) k.setAttribute('aria-pressed', k === c); for (const f of families) f.hidden = !f.querySelector('a') || c.value !== '' && f.dataset.family !== c.value; sorted = c.value; };
    change(); c.scrollIntoView({ block: 'nearest', inline: 'center', behavior: stillness() ? 'instant' : 'smooth' });
    const top = panel.querySelector('.chips').offsetTop + panel.offsetTop - 70; if (scrollY > top) scrollTo({ top, behavior: 'instant' });
  });
  // While the row of families sticks to the top, a wall stands behind it.
  const row = panel.querySelector('.chips'), phone = matchMedia('(max-width: 639px)'); let eye;
  const watch = () => { eye?.disconnect(); const top = parseFloat(getComputedStyle(row).top) || 0; eye = new IntersectionObserver(all => { const e = all.at(-1); row.classList.toggle('stuck', e.intersectionRatio > 0 && e.boundingClientRect.top < top + 1); }, { rootMargin: `-${top + 1}px 0px 0px`, threshold: [0, .5, 1] }); eye.observe(row); };
  watch(); phone.addEventListener('change', watch);

  stage = document.querySelector('.stage'); paper = new Paper(stage.querySelector('.turn')); recolored(() => paper.recolor());
  stage.querySelector('.close').addEventListener('click', leave);
  stage.querySelector('.again').addEventListener('click', () => paper.show(shown));
  stage.querySelector('.flip').addEventListener('click', () => paper.flip());
  stage.querySelector('.before').addEventListener('click', () => step(-1));
  stage.querySelector('.after').addEventListener('click', () => step(1));
  stage.addEventListener('cancel', e => { e.preventDefault(); leave(); });
  stage.addEventListener('keydown', e => { if (e.target.matches('input')) return; const ahead = rtl ? -1 : 1; if (e.key === 'ArrowLeft') step(-ahead); if (e.key === 'ArrowRight') step(ahead); });
  if (stillness()) stage.querySelector('.again').hidden = true;
}
function step(by) {
  order = [...all.keys()].filter(id => !sorted || all.get(id).closest('.family')?.dataset.family === sorted);
  const id = order[(order.indexOf(shown) + by + order.length) % order.length];
  history.replaceState(history.state, '', '#awards/' + id); fill(id);
}
function leave() { if (pushed) history.back(); else { history.replaceState(null, '', '#awards'); closeAward(); } }

function fill(id) {
  const a = all.get(id), text = q => stage.querySelector(q); shown = id;
  text('h2').textContent = a.dataset.name; text('.line').textContent = a.dataset.line; text('.more').textContent = a.dataset.more ?? ''; text('.kind').textContent = a.dataset.kind ?? '';
  text('.more').hidden = !a.dataset.more; stage.querySelector('.turn').setAttribute('aria-label', a.dataset.name);
  paper.show(id); stage.scrollTop = 0; text('h2').focus({ preventScroll: true });
}
export function openAward(id) {
  if (!all.has(id)) { closeAward(); return; }
  if (stage.open && shown === id) return;
  pushed = history.state?.from === 'page';
  if (!stage.open) stage.showModal();
  fill(id);
}
export function closeAward() { if (!stage?.open) return; const id = shown; paper.close(); shown = null; stage.close(); all.get(id)?.focus({ preventScroll: true }); }
