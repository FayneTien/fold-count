// The awards' colors: one choice for the whole site, Kasumi (art/) or Washi (art/washi/), the same as in the app's settings.
// The script in the page's head reads it before the first paint and turns the pictures' addresses while the page is read.
import { stillness } from './shared.js?v=6c16';

const root = document.documentElement, WASHI = 'original', users = [];
let run = 0;
const washi = () => root.dataset.paper === WASHI;
/** The path of an award's picture or film in the colors chosen: grid/…, still/…, back/…, turn/…, film/…, rise/…. */
export const inPaper = path => washi() ? 'washi/' + path : path;
/** `f` is called once other colors are chosen. It gives back what it waits for and what then changes, with everything else at once. */
export const recolored = f => users.push(f);

const turned = url => url.replace(/\bart\/(washi\/)?(?=(grid|rise)\/)/, () => 'art/' + inPaper(''));
const load = url => { const im = new Image(); im.src = url; return im.decode().catch(() => { /* it comes when it comes */ }); };
const soon = (work, most) => Promise.race([work, new Promise(done => setTimeout(done, most))]);

/** The pictures in the page. Those in view are fetched first, so that none is missing for a moment. */
function pictures() {
  const all = [...document.querySelectorAll('img, source')].filter(e => !('own' in e.dataset) && /\bart\/(washi\/)?(grid|rise)\//.test(e.getAttribute('src') ?? e.getAttribute('srcset') ?? ''));
  const seen = all.filter(e => { if (!e.currentSrc) return false; const b = e.getBoundingClientRect(); return b.width && b.bottom > 0 && b.top < innerHeight; });
  return [Promise.all(seen.map(e => load(turned(e.currentSrc)))), () => {
    for (const e of all) for (const a of ['src', 'srcset']) if (e.hasAttribute(a)) e.setAttribute(a, turned(e.getAttribute(a)));
    return Promise.all(seen.map(e => e.decode().catch(() => {})));
  }];
}

function mark() { for (const i of document.querySelectorAll('.paper-choice input')) i.checked = i.value === (washi() ? WASHI : 'bokashi'); }

async function choose(id) {
  if ((id === WASHI) === washi()) return;
  const mine = ++run;
  if (id === WASHI) root.dataset.paper = id; else delete root.dataset.paper;
  try { localStorage.awardPaper = id; } catch { /* for this page only */ }
  mark();
  const parts = [pictures, ...users].map(f => f()).filter(Boolean);
  await soon(Promise.all(parts.map(p => p[0])), 2500); if (mine !== run) return;
  const change = () => soon(Promise.all(parts.map(p => p[1]())), 300);
  if (stillness() || document.hidden || !document.startViewTransition) { change(); return; }
  root.classList.add('recolors');
  const t = document.startViewTransition(change); t.ready.catch(() => { /* changed at once */ });
  t.finished.finally(() => { if (mine === run) root.classList.remove('recolors'); });
}

export function papers() {
  mark();
  for (const i of document.querySelectorAll('.paper-choice input')) i.addEventListener('change', () => choose(i.value));
  // Should a picture be missing in Washi, the one in Kasumi stands in.
  addEventListener('error', e => { const el = e.target; if (el.localName === 'img' && !('own' in el.dataset) && el.getAttribute('src')?.includes('art/washi/')) { el.dataset.own = ''; el.src = el.getAttribute('src').replace('art/washi/', 'art/'); } }, true);
}
