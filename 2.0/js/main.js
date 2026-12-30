// The tabs: each has its own address (#awards), the back button works, arrow keys move.
import { stillness, hinge, awardsIn, rtl } from './shared.js?v=6c16';
import { rise } from './rise.js?v=6c16';
import { openAward, closeAward, awards } from './awards.js?v=6c16';
import { feature, features } from './features.js?v=6c16';
import { support } from './support.js?v=6c16';
import { feedback } from './feedback.js?v=6c16';
import { duo } from './duo.js?v=6c16';
import { papers } from './papers.js?v=6c16';
import { fold, unfolded } from './fold.js?v=6c16';
import './languages.js?v=6c16';

const foot = document.querySelector('.foot'), root = document.documentElement, bar = document.querySelector('.tabs'), tabs = [...bar.querySelectorAll('a')];
const names = tabs.map(t => t.hash.slice(1)), marker = bar.querySelector('.hinge'), places = {};
const address = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };   // “#%” is no address
const parse = () => { const [name, ...rest] = address().split('/'); return { name: names.includes(name) ? name : names[0], rest: rest.join('/') }; };
let now = document.querySelector('.panel.on').id;

bar.setAttribute('role', 'tablist');
for (const t of tabs) {
  t.setAttribute('role', 'tab'); t.id = 'tab-' + t.hash.slice(1); t.setAttribute('aria-controls', t.hash.slice(1));
  const panel = document.getElementById(t.hash.slice(1));
  panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', t.id); panel.tabIndex = -1;
}

function mark(animated) {
  const tab = tabs[names.indexOf(now)], words = tab.firstElementChild, x = tab.offsetLeft + words.offsetLeft + words.offsetWidth / 2, was = marker.x;
  // only the bar, sideways: the page stays where it is
  const left = tab.offsetLeft - 24, right = tab.offsetLeft + tab.offsetWidth + 24;
  if (left < bar.scrollLeft) bar.scrollLeft = left; else if (right > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = right - bar.clientWidth;
  edges();
  marker.x = x; marker.style.transform = `translateX(${x}px)`;
  if (animated && was != null && !stillness()) hinge(marker, was, x);
}

/** Where the bar goes on beyond its edge, it says so. */
function edges() { const more = bar.scrollWidth - bar.clientWidth, gone = Math.abs(bar.scrollLeft); bar.classList.toggle('more-before', more > 4 && gone > 4); bar.classList.toggle('more-after', more > 4 && gone < more - 4); }
/** Long words: on a phone the bar is set smaller before it has to be scrolled; the band gives up names before it takes two lines. */
function fit() {
  const band = bar.closest('.band'), line = bar.parentElement, long = () => bar.scrollWidth > bar.clientWidth + 1, two = () => line.lastElementChild.offsetTop >= line.firstElementChild.offsetTop + line.firstElementChild.offsetHeight || bar.offsetTop >= line.firstElementChild.offsetTop + line.firstElementChild.offsetHeight;
  bar.classList.remove('tight', 'tighter'); band.classList.remove('full', 'fuller');
  if (getComputedStyle(bar).position === 'fixed') {
    if (long()) { bar.classList.add('tight'); if (long()) bar.classList.add('tighter'); }
    if (line.lastElementChild.offsetTop >= line.firstElementChild.offsetTop + line.firstElementChild.offsetHeight) band.classList.add('full');
  }
  else if (two()) { band.classList.add('full'); if (two()) band.classList.add('fuller'); }
  mark(false);
}
bar.addEventListener('scroll', edges, { passive: true });

function show(name, { animated = true, top = 0, ready = () => {} } = {}) {
  if (name === now) { tidy(); mark(false); ready(animated); return; }
  const back = names.indexOf(name) < names.indexOf(now), panel = document.getElementById(name), old = document.getElementById(now);
  places[now] = scrollY; now = name;
  const change = () => {
    for (const p of document.querySelectorAll('main > .panel')) p.classList.toggle('on', p === panel); root.dataset.wall = panel.dataset.is; root.dataset.tab = now;
    ready(false); tidy(); scrollTo({ top, behavior: 'instant' });
  };
  // Whoever plays something in the panel begins once it lies flat.
  const done = () => dispatchEvent(new CustomEvent('panel', { detail: name }));
  if (animated) fold({ area: { x: 0, y: 0, width: root.clientWidth, height: innerHeight }, parts: () => [now === name && panel.classList.contains('on') ? panel : old, foot], change, back, done }); else { unfolded(); change(); done(); }
  mark(animated);
}
function tidy() {
  for (const t of tabs) { const on = t.hash.slice(1) === now; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; }
  document.title = document.getElementById(now).dataset.title;
}

function follow(kind) {
  const { name, rest } = parse();
  if (location.hash && !names.includes(address().split('/')[0])) history.replaceState(history.state, '', location.pathname + location.search);   // a broken link: Overview, and its address
  show(name, { top: kind === 'back' ? places[name] ?? 0 : 0, animated: kind !== 'first', ready: animated => { if (name === 'features') feature(rest || null, animated); } });
  if (name === 'awards' && rest) openAward(rest); else closeAward();
}
addEventListener('popstate', () => follow('back'));
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.classList.contains('skip') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  const name = a.hash.slice(1).split('/')[0];
  if (!names.includes(name)) return;
  e.preventDefault();
  if (a.hash === location.hash || (!location.hash && a.hash === '#' + names[0])) { if (name === a.hash.slice(1)) scrollTo({ top: 0, behavior: stillness() ? 'instant' : 'smooth' }); return; }
  history.pushState({ from: 'page' }, '', a.hash === '#' + names[0] ? location.pathname + location.search : a.hash);
  follow('click');
});
bar.addEventListener('keydown', e => {
  const i = tabs.indexOf(document.activeElement), ahead = rtl ? -1 : 1, to = { ArrowRight: i + ahead, ArrowLeft: i - ahead, Home: 0, End: tabs.length - 1 }[e.key];
  if (i < 0 || to == null) { if (e.key === ' ' && i >= 0) { e.preventDefault(); tabs[i].click(); } return; }
  e.preventDefault(); const t = tabs[(to + tabs.length) % tabs.length]; t.focus(); t.click();
});
new ResizeObserver(fit).observe(bar.parentElement);
history.scrollRestoration = 'manual';

awardsIn(document); papers(); awards(); features(); support(); feedback(); duo(); rise(document.getElementById('rise'));
follow('first');
clearTimeout(root.late); root.classList.add('js');                // (index.html waits for this)
