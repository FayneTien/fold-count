import site from '../site-config.js?v=6c16';
const root = document.documentElement, words = JSON.parse(document.getElementById('words')?.textContent ?? '{}');
export const lang = root.lang, rtl = root.dir === 'rtl';
const plural = new Intl.PluralRules(lang);
export const number = n => n.toLocaleString(lang);
/** What a script says, in the page's language: it stands in the page (#words), put there by site-source/make.py. With plurals, `n` decides. */
export function word(key, values = {}) {
  const w = words[key] ?? '', text = typeof w === 'string' ? w : w[plural.select(values.n)] ?? w.other;
  return text.replace(/\{(\w+)\}/g, (all, k) => k in values ? typeof values[k] === 'number' ? number(values[k]) : values[k] : all);
}
/** The folder with css/, js/ and art/: one up from here. */
export const art = path => new URL('../art/' + path, import.meta.url).href;
const quiet = matchMedia('(prefers-reduced-motion: reduce)');
export const stillness = () => quiet.matches;
export const whenStillness = f => quiet.addEventListener('change', f);

/** The hinge bends while it moves and is flat again when it arrives. */
export function hinge(el, from, to) {
  const [a, b] = el.querySelectorAll('i'), time = { duration: 620, easing: 'cubic-bezier(.4,0,.15,1)' };
  if (from !== to) el.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], time);
  a.animate([{ rotate: '0deg' }, { rotate: '-52deg', offset: .45 }, { rotate: '0deg' }], time);
  b.animate([{ rotate: '0deg' }, { rotate: '52deg', offset: .45 }, { rotate: '0deg' }], time);
}

/** Puts the number of awards, kept in site-config.js, where the text speaks of it. */
export function awardsIn(place) {
  for (const el of place.querySelectorAll('[data-awards]')) { el.textContent = el.dataset.awards.replace('#', site.awards); el.hidden = false; }
}
export { site };
