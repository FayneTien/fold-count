// The pop-up to choose the language. The languages are ordinary links; without this script it opens by its address, #languages.
import { lang } from './shared.js?v=6c16';
import { leaf } from './fold.js?v=6c16';

const root = document.documentElement, dialog = document.getElementById('languages'), sheet = dialog.firstElementChild, title = dialog.querySelector('h2');
const have = new Map([...dialog.querySelectorAll('.languages-region a')].map(a => [a.hreflang, a]));
let from = null, leaves = false;
root.classList.add('js');                                      // the privacy page has no other script

/** The language on this site for one of the browser's: “pt-AO” is pt-PT, “zh-HK” zh-Hant. */
function match(wish) {
  try {
    const l = new Intl.Locale(wish).maximize(), is = /^n[on]$/.test(l.language) ? 'nb' : l.language;
    return [is, `${is}-${l.script}`, is === 'pt' && l.region === 'BR' ? 'pt-BR' : `${is}-PT`].find(c => have.has(c));
  } catch { return undefined; }
}
/** On top one or two of the visitor's own languages, if the page isn't in them. */
function suggest() {
  const own = dialog.querySelector('.languages-own'), found = [...new Set((navigator.languages ?? [navigator.language]).map(match))].filter(c => c && c !== lang).slice(0, 2);
  own.hidden = !found.length || dialog.classList.contains('few');
  own.querySelector('ul').replaceChildren(...found.map(c => have.get(c).parentElement.cloneNode(true)));
}

function open(e) {
  e.preventDefault(); if (dialog.open) return;
  from = e.currentTarget; suggest();
  for (const a of dialog.querySelectorAll('a[hreflang]')) a.hash = location.hash;       // the same tab, feature or award there
  dialog.classList.remove('leaves'); dialog.showModal(); sheet.scrollTop = 0; title.focus({ preventScroll: true }); leaf(sheet);
}
async function close(e) {
  e?.preventDefault(); if (leaves || !dialog.open) return;
  leaves = true; dialog.classList.add('leaves'); await leaf(sheet, true); leaves = false;
  dialog.close(); sheet.style.opacity = ''; dialog.querySelector('.leaf')?.remove(); from?.focus({ preventScroll: true });
}

for (const a of document.querySelectorAll('[data-languages], [data-close]')) {            // links that do something here are buttons
  a.setAttribute('role', 'button'); a.addEventListener('click', 'close' in a.dataset ? close : open);
  a.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); a.click(); } });
  if ('languages' in a.dataset) a.setAttribute('aria-haspopup', 'dialog');
}
dialog.addEventListener('cancel', close);
dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
