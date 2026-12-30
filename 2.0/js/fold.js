// The tabs change like the leaves of a goshuin book: the page is pleated like a fan. One page gathers up pleat by pleat, and where it was the next one opens.
import { stillness } from './shared.js?v=6c16';

const TIME = 1150, LATE = .5, STEPS = 60, PLEAT = 105;   // a pleat's width at most, about
const box = (name, ...inside) => { const el = document.createElement('div'); el.className = name; el.append(...inside); return el; };
let finish = null;

/** What the window doesn't show stays out of the copy; its place is kept. */
function spare(el, twin, area) {
  const own = [...el.children], theirs = [...twin.children];
  own.forEach((a, i) => {
    const at = a.getBoundingClientRect(), b = theirs[i];
    if (getComputedStyle(a).display === 'none') { b.replaceChildren(); b.dataset.spared = ''; for (const k of ['src', 'srcset']) b.removeAttribute(k); return; }   // nor does it fetch pictures nobody sees
    if (!at.width || !at.height) return;
    const away = at.right < area.x - 90 || at.left > area.x + area.width + 90 || at.bottom < area.y - 90 || at.top > area.y + area.height + 90;
    if (!away) spare(a, b, area);
    else if (a.childElementCount && !getComputedStyle(a).display.startsWith('inline')) {
      b.replaceChildren(); b.dataset.spared = ''; Object.assign(b.style, { boxSizing: 'border-box', flex: 'none', width: at.width + 'px', height: at.height + 'px', minWidth: 0, minHeight: 0 });
    }
  });
}

/** Copies are cut to size in here: in a document that is shown nowhere no picture is fetched. */
const drawer = document.implementation.createHTMLDocument('');
/** A copy that looks as the original does just now: what is drawn, typed and chosen isn't in the markup. */
function copy(el, area) {
  const twin = drawer.importNode(el, true); spare(el, twin, area);
  const from = [], to = [], pair = (a, b) => { from.push(a); to.push(b); if (b.dataset.spared == null) [...a.children].forEach((c, i) => pair(c, b.children[i])); }; pair(el, twin);
  from.forEach((a, i) => {
    const b = to[i];
    if (a.localName === 'canvas' && a.width) { try { b.getContext('2d').drawImage(a, 0, 0); } catch { /* it stays empty */ } }
    if (a.matches('input, textarea, select')) { b.removeAttribute('name'); if (a.type !== 'file') b.value = a.value; if (a.checked != null) b.checked = a.checked; }
    b.removeAttribute('autofocus');
  });
  // What is on its way, or goes by how far the page is scrolled, stays as it is.
  for (const { effect } of el.getAnimations?.({ subtree: true }) ?? []) {
    const i = effect.pseudoElement ? -1 : from.indexOf(effect.target); if (i < 0) continue;
    const s = getComputedStyle(effect.target); Object.assign(to[i].style, { transform: s.transform, translate: s.translate, rotate: s.rotate, opacity: s.opacity });
  }
  return twin;
}
/** What a canvas shows and what is typed is in no copy of a copy. */
function ink(from, to) {
  const b = to.querySelectorAll('canvas, input, textarea, select');
  from.querySelectorAll('canvas, input, textarea, select').forEach((a, i) => {
    if (a.localName === 'canvas') { if (a.width) try { b[i].getContext('2d').drawImage(a, 0, 0); } catch { /* it stays empty */ } }
    else { if (a.type !== 'file') b[i].value = a.value; if (a.checked != null) b[i].checked = a.checked; }
  });
}
function place(el, at, area) { Object.assign(el.style, { position: 'absolute', inset: 'auto', margin: 0, boxSizing: 'border-box', left: at.x - area.x + 'px', top: at.y - area.y + 'px', width: at.width + 'px', height: at.height + 'px' }); }

/** Where the window's light and the leaves stand now. What goes by the scrolling learns only with the next frame that the page was scrolled: it is asked for the place it will have. */
function light(room) {
  const long = document.documentElement.scrollHeight - innerHeight, at = long > 0 ? Math.min(1, scrollY / long) : null;
  const asked = at == null ? [] : room.getAnimations({ subtree: true }).filter(a => a.timeline !== document.timeline).map(a => { const p = a.effect.target.animate(a.effect.getKeyframes(), { duration: 1, fill: 'both' }); p.pause(); p.currentTime = at; return p; });
  const all = [...room.querySelectorAll('div, i')].map(el => { const s = getComputedStyle(el); return { animation: 'none', transform: s.transform, translate: s.translate }; });
  for (const p of asked) p.cancel();
  return all;
}

/** The light in a page as it stands now. */
function lit(sheet) { const stands = light(document.querySelector('body > .room')); sheet.firstElementChild.querySelectorAll('div, i').forEach((el, i) => Object.assign(el.style, stands[i])); }

/** The part of the page within `area`: the wall with its light, and before it the elements given. Nothing in it moves by itself. */
function page(area, elements) {
  const sheet = box('fold-page'), room = document.querySelector('body > .room'), wall = room.cloneNode(true);
  sheet.dataset.wall = document.documentElement.dataset.wall ?? '';
  place(wall, { x: 0, y: 0, width: document.documentElement.clientWidth, height: innerHeight }, area);
  sheet.append(wall); lit(sheet);
  for (const el of elements) { const twin = copy(el, area); place(twin, el.getBoundingClientRect(), area); sheet.append(twin); }
  Object.assign(sheet.style, { width: area.width + 'px', height: area.height + 'px' });
  return sheet;
}

/** Ends a fold that is still under way, at once. */
export function unfolded() { finish?.(); }
addEventListener('resize', unfolded);

/** How far a pair of pleats has gathered up at `t`, from 0, flat, to 1, shut; `late`: how long it waits for the ones before it. */
function gathered(t, late) { const u = Math.min(1, Math.max(0, (t - late) / (1 - LATE))); return u * u * u * (u * (6 * u - 15) + 10); }

/**
 * Folds from what is there to what is there after `change`.
 * `area`: the rectangle that folds, in the window. `parts`: gives the elements in it, before and after. `back`: the other way round.
 */
export function fold({ area, parts, change, back = false, done = () => {} }) {
  unfolded();
  if (stillness() || document.hidden || area.width < 40 || area.height < 40) { change(); done(); return; }
  if (document.dir === 'rtl') back = !back;
  // On whole pixels, or the words would move at the end.
  const x = Math.floor(area.x), y = Math.floor(area.y); area = { x, y, width: Math.ceil(area.x + area.width) - x, height: Math.ceil(area.y + area.height) - y };
  // The leaves hold still meanwhile, or they would jump at the end.
  const swaying = document.querySelector('body > .room').getAnimations({ subtree: true }).filter(a => a.timeline === document.timeline && a.playState === 'running'); for (const a of swaying) a.pause();
  const old = page(area, parts()); change(); const next = page(area, parts());
  if (area.width < document.documentElement.clientWidth) lit(old);   // around a box the light already goes by the new length of the page
  const pairs = area.width < 600 ? 4 : Math.max(4, Math.min(8, Math.round(area.width / PLEAT / 2))), edge = i => Math.round(area.width * i / pairs / 2);

  // Two pages of pleats, side by side: together they are always as wide as the page. Forward the next one is on the right and opens from there.
  const strip = box('fold-strip'), times = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS), time = { duration: TIME, fill: 'both' };
  const pleats = sheet => Array.from({ length: pairs * 2 }, (_, i) => {
    const twin = sheet.cloneNode(true), el = box('fold-pleat ' + (i % 2 ? 'fold-lit' : 'fold-dim'), twin, box('fold-shade'));
    ink(sheet, twin); twin.style.left = -edge(i) + 'px'; el.style.width = edge(i + 1) - edge(i) + 1 + 'px'; strip.append(el); return el;
  });
  const sides = [{ all: pleats(old), opens: false }, { all: pleats(next), opens: true }]; if (back) sides.reverse();
  const frames = new Map(sides.flatMap(s => s.all).map(el => [el, []]));
  for (const t of times) {
    let x = 0;
    for (const { all, opens } of sides) for (let k = 0; k < pairs; k++) {
      const shut = gathered(t, LATE * (back ? k : pairs - 1 - k) / (pairs - 1)), wide = opens ? shut : 1 - shut, angle = Math.acos(wide), deep = Math.sin(angle);
      const a = edge(2 * k + 1) - edge(2 * k), b = edge(2 * k + 2) - edge(2 * k + 1), turn = angle * 180 / Math.PI;
      frames.get(all[2 * k]).push([`translate3d(${x}px, 0, 0) rotateY(${turn}deg)`, deep]);
      frames.get(all[2 * k + 1]).push([`translate3d(${x + a * wide}px, 0, ${-a * deep}px) rotateY(${-turn}deg)`, deep]);
      x += (a + b) * wide;
    }
  }
  const whole = box('fold', strip); whole.inert = true; whole.setAttribute('aria-hidden', 'true');
  Object.assign(whole.style, { left: area.x + 'px', top: area.y + 'px', width: area.width + 'px', height: area.height + 'px', perspective: Math.max(900, area.width) + 'px' });
  document.body.append(whole);
  let last;
  for (const [el, steps] of frames) {
    last = el.animate(steps.map(([transform]) => ({ transform })), time);
    el.lastElementChild.animate(steps.map(([, opacity]) => ({ opacity })), time);
  }

  const root = document.documentElement; root.classList.add('folding');
  const mine = finish = () => { finish = null; clearTimeout(latest); last.cancel(); whole.remove(); root.classList.remove('folding'); for (const a of swaying) a.play(); done(); };
  const end = () => { if (finish === mine) mine(); }, latest = setTimeout(end, TIME + 400);   // a window that isn't painted finishes no animation
  last.finished.then(end, () => {});
}

/**
 * A sheet by itself, the pop-up for the languages: it opens from its middle, pleat by pleat, or closes the same way.
 * It lies in `sheet`'s parent; the promise is kept when it is flat, or shut.
 */
export function leaf(sheet, shut = false) {
  const at = sheet.getBoundingClientRect(); if (stillness() || document.hidden || at.width < 40) return Promise.resolve();
  const pairs = at.width < 600 ? 2 : 4, edge = i => Math.round(at.width * i / pairs / 2), half = (pairs - 1) / 2, time = { duration: shut ? 420 : 720, fill: 'both' };
  const page = copy(sheet, at), strip = box('fold-strip'), whole = box('fold leaf', strip); place(page, at, at); page.style.maxHeight = 'none'; page.style.opacity = 1;
  const pleats = Array.from({ length: pairs * 2 }, (_, i) => {
    const twin = page.cloneNode(true), el = box('fold-pleat ' + (i % 2 ? 'fold-lit' : 'fold-dim'), twin, box('fold-shade'));
    twin.style.left = -edge(i) + 'px'; el.style.width = edge(i + 1) - edge(i) + 1 + 'px'; strip.append(el); return [el, []];
  });
  for (let n = 0; n <= 40; n++) {
    const wide = Array.from({ length: pairs }, (_, k) => { const g = gathered(n / 40, .25 * Math.abs(k - half) / half); return shut ? 1 - g : g; });
    let x = (at.width - wide.reduce((sum, w, k) => sum + w * (edge(2 * k + 2) - edge(2 * k)), 0)) / 2;
    wide.forEach((w, k) => {
      const a = edge(2 * k + 1) - edge(2 * k), b = edge(2 * k + 2) - edge(2 * k + 1), angle = Math.acos(w), deep = Math.sin(angle), turn = angle * 180 / Math.PI;
      pleats[2 * k][1].push([`translate3d(${x}px, 0, 0) rotateY(${turn}deg)`, deep]);
      pleats[2 * k + 1][1].push([`translate3d(${x + a * w}px, 0, ${-a * deep}px) rotateY(${-turn}deg)`, deep]);
      x += (a + b) * w;
    });
  }
  whole.inert = true; whole.setAttribute('aria-hidden', 'true');
  Object.assign(whole.style, { left: at.x + 'px', top: at.y + 'px', width: at.width + 'px', height: at.height + 'px', perspective: Math.max(900, at.width) + 'px' });
  sheet.parentElement.querySelector('.leaf')?.remove(); sheet.parentElement.append(whole); sheet.style.opacity = 0;                  // it is there for the keyboard, unseen
  for (const el of whole.querySelectorAll('.fold-pleat > :first-child')) el.scrollTop = sheet.scrollTop;
  let last;
  for (const [el, steps] of pleats) {
    last = el.animate(steps.map(([transform]) => ({ transform })), time);
    el.lastElementChild.animate(steps.map(([, opacity]) => ({ opacity })), time);
  }
  const end = () => { if (!shut && whole.isConnected) sheet.style.opacity = ''; if (!shut) whole.remove(); };
  return Promise.race([last.finished, new Promise(done => setTimeout(done, time.duration + 300))]).then(end, end);
}
