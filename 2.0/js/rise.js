// The count that folds paper. Five awards stand on the line. When Overview is first seen they are folded one after the other, each
// finished when the number reaches it; it is shown, then flies down to its place on the line while the next sheet comes.
// Everything seen is a function of two values, the award (k) and the seconds since its sheet came (x), so that the line leads through it both ways.
import { art, word, number as written, stillness, whenStillness } from './shared.js?v=6c16';
import { blend } from './paper.js?v=6c16';
import { inPaper, recolored } from './papers.js?v=6c16';

const N = [1, 10, 50, 100, 1000], FOLD = [.8, .85, 1, .9, 1.8];           // the counts; how long each film lasts
const HOLD = .56, FLY = .6, NEAR = 1.07, TILT = -3, LAST = N.length - 1;  // the moment of an award; the way down; how much nearer it comes; degrees
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = u => u - Math.sin(2 * Math.PI * u) / (2 * Math.PI) * .6;     // the number and the knob: gently off, gently in
const unease = v => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (ease(m) < v) a = m; else b = m; } return (a + b) / 2; };
const glide = u => u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2;

export function rise(section) {
  const root = document.documentElement, $ = s => section.querySelector(s);
  const paper = $('.paper'), canvas = $('.reel'), now = $('.now'), line = $('.track'), slider = $('input'), number = $('output'), again = $('.again');
  const marks = [...section.querySelectorAll('.mark')], names = [...section.querySelectorAll('.names > *')], at = marks.map(m => +m.style.getPropertyValue('--at'));
  const crane = now.querySelector('picture'), big = marks.map((m, i) => { if (i === LAST) return crane.querySelector('img'); const p = m.querySelector('picture').cloneNode(true); now.insertBefore(p, crane); return p.querySelector('img'); });
  const small = matchMedia('(max-width: 699px)').matches ? 'small' : 'large', films = [];
  let k = 0, x = 0, away = 0, mode = 'wait', begun = false, flies = true, stand = false, waited = 0;  // wait, play, one, hand, rest
  let knob = 0, slides = false, aim = 0, running = false, before = 0, reel = null, drawn = -1, filmed = -1, text = '', places = null;

  const live = () => section.classList.contains('live');
  const placeOf = (i, s) => { const from = i ? at[i - 1] : 0; return from + (at[i] - from) * ease(clamp(s / FOLD[i])); };
  const find = p => { const i = Math.max(0, at.findIndex(a => p <= a + .004)), from = i ? at[i - 1] : 0; return at[i] - p < .004 ? [i, FOLD[i] + HOLD / 2] : [i, FOLD[i] * unease(clamp((p - from) / (at[i] - from)))]; };

  /* The films: each is fetched while the one before plays, all at once for somebody who drags. */
  const load = i => films[i] ??= (() => {
    const film = { ready: false };
    film.done = (async () => {
      const r = await fetch(art(inPaper(`rise/${N[i]}-${small}.mp4`))); if (!r.ok) throw 0;
      const v = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto' }); v.setAttribute('playsinline', '');
      const can = new Promise((done, fail) => { v.oncanplay = done; v.onerror = fail; }); v.src = URL.createObjectURL(await r.blob()); v.load(); await can;
      reel ??= blend(canvas); if (!reel) throw 0;
      film.video = v; film.ready = true; v.addEventListener('seeked', wake); wake();
    })().catch(() => { /* its picture stands in */ });
    return film;
  })();
  const chain = async () => { for (let i = 0; i <= LAST; i++) await load(i).done; };
  const put = v => { if (v.readyState < 2 || v.seeking || drawn === k && v.currentTime === filmed) return; reel(v); filmed = v.currentTime; drawn = k; };

  /* Where the big one stands and where its place on the line is, in the paper's own measure. */
  const measure = () => {
    const a = paper.getBoundingClientRect();
    places = marks.map(m => { const b = m.querySelector('.pic').getBoundingClientRect(); return { x: b.x + b.width / 2 - a.x - a.width / 2, y: b.y + b.height / 2 - a.y - a.height / 2, s: b.width / a.width }; });
  };
  function show() {
    const u = clamp(x / FOLD[k]), lit = u >= 1, gone = Math.max(x, away), flying = !lit && flies && k > 0 && gone < FLY, blank = stand || !films[k]?.ready || mode === 'hand' && drawn !== k;
    const late = mode === 'hand' && !stand && films[k]?.ready && drawn >= 0 && drawn !== k;   // its frame isn't there yet: the last one stays
    const n = lit ? N[k] : Math.floor((k ? N[k - 1] : 0) + (N[k] - (k ? N[k - 1] : 0)) * ease(u)), label = written(n);
    if (label !== text) number.textContent = text = label;
    slider.value = Math.round((mode === 'hand' ? aim : knob) * 1000); slider.setAttribute('aria-valuetext', lit ? word('reached', { count: label, award: marks[k].getAttribute('aria-label') }) : label);
    section.style.setProperty('--p', knob.toFixed(4)); if (lit) now.style.setProperty('--sheet-now', `url("${big[k].currentSrc || big[k].src}")`); section.classList.toggle('lit', lit); section.classList.toggle('end', lit && k === LAST);
    marks.forEach((m, i) => { m.classList.toggle('got', n >= N[i]); m.classList.toggle('here', lit && i === k); });
    names.forEach((el, i) => el.classList.toggle('on', lit ? i === k : flying && i === k - 1));
    canvas.style.opacity = late ? 1 : drawn === k && !blank ? mode === 'hand' ? 1 : clamp(x / .14) : 0;           // the sheet comes out of the light
    big.forEach((im, i) => {
      const goes = flying && i === k - 1; im.classList.toggle('on', lit && i === k); im.classList.toggle('goes', goes);
      if (goes) { if (!places) measure(); const e = glide(gone / FLY), to = places[i]; im.style.transform = `translate(${to.x * e}px, ${to.y * e ** 1.25}px) rotate(${TILT * (1 - e)}deg) scale(${NEAR * (to.s / NEAR) ** e})`; }
      else im.style.transform = '';
      im.style.transition = mode === 'hand' ? 'none' : '';                        // under a finger it is there at once, not grown back from the line
      im.style.opacity = !lit && i === k && blank && !late ? clamp(u * 2.4 - .5) : '';
    });
    const does = mode === 'play' || mode === 'one' || mode === 'wait' ? 'pause' : lit && k === LAST ? 'again' : 'play';
    if (again.dataset.does !== does) { again.dataset.does = does; const t = word(does); again.querySelector('span').textContent = t; again.setAttribute('aria-label', t); }
  }

  function step(dt) {                                        // the films run by themselves, the rest by the clock
    const film = films[k], v = film?.video; away += dt;       // the one that leaves doesn't wait for the next film
    if (x < FOLD[k]) {
      if (!film?.ready && !stand) { waited += dt; if (k || waited > 1) { stand = true; waited = 0; } else return; }
      if (stand) { waited += dt; if (big[k].complete && big[k].naturalWidth || waited > 1) x += dt; }
      else {
        if (v.paused && !v.ended && !film.asked) { film.asked = true; if (Math.abs(v.currentTime - x) > .02 || v.ended) v.currentTime = x; v.play().catch(() => { stand = true; }).finally(() => { film.asked = false; }); }
        x = v.ended ? FOLD[k] : Math.max(x, Math.min(FOLD[k], v.currentTime)); put(v);
        if (v.ended) x = FOLD[k];
      }
      x = Math.min(x, FOLD[k]);
    } else {
      x += dt;
      if (x >= FOLD[k] + HOLD) { if (mode === 'one' || k === LAST) mode = 'rest'; else enter(k + 1, 0, true); }
    }
  }
  const enter = (i, s, fly) => { films[k]?.video?.pause(); k = i; x = s; away = 0; flies = fly; stand = false; waited = 0; const v = films[i]?.video; if (v && Math.abs(v.currentTime - s) > .01) { v.currentTime = s; drawn = -1; } };
  function frame(time) {
    running = false; if (!live() || !section.offsetParent) return;
    const dt = Math.min(.05, (time - before) / 1000 || .016); before = time; let more = false;
    if (mode === 'play' || mode === 'one') { step(dt); more = true; }
    if (mode === 'hand') {
      const next = knob + (aim - knob) * (1 - Math.exp(-dt * 14)); knob = Math.abs(aim - next) < .0004 ? aim : next; more = knob !== aim;
      const [i, s] = find(knob); if (i !== k) { k = i; flies = true; stand = false; } x = s; away = 0;
      const v = films[k]?.video;
      if (v && x < FOLD[k]) { const t = Math.min(x, v.duration - .01); if (!v.seeking) { if (Math.abs(v.currentTime - t) > .008) v.currentTime = t; else put(v); } }
    } else {
      const to = placeOf(k, x); if (slides) { knob += (to - knob) * (1 - Math.exp(-dt * 14)); if (Math.abs(to - knob) < .002) slides = false; else more = true; } if (!slides) knob = to;
    }
    show(); if (more) wake();
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(frame); } }

  /* It begins when the page has been painted and is at rest for a few pictures; at once, but not unseen. */
  const settled = () => new Promise(done => { let last = 0, good = 0; const end = performance.now() + 1200, look = t => { good = t - last < 40 ? good + 1 : 0; last = t; if (good > 5 || t > end) done(); else requestAnimationFrame(look); }; requestAnimationFrame(look); });
  const halt = () => { for (const f of films) f?.video?.pause(); };
  const rest = i => { halt(); mode = 'rest'; k = i; x = FOLD[i] + HOLD; slides = true; wake(); };
  async function begin() {
    if (begun || !section.offsetParent || !live()) return; begun = true; clearTimeout(window.riseWait);
    if (scrollY > section.offsetHeight * .7) { rest(LAST); return; }
    chain(); await settled();
    if (document.hidden) await new Promise(done => document.addEventListener('visibilitychange', done, { once: true }));
    if (mode !== 'wait') return;
    try { sessionStorage.risen = 1; } catch { /* then it plays again */ }
    mode = 'play'; wake();
  }
  const play = () => { chain(); if (k === LAST && x >= FOLD[k]) { enter(0, 0, false); slides = true; } else enter(k, x, true); mode = 'play'; wake(); };
  const lead = p => { if (mode !== 'hand') { begun = true; halt(); mode = 'hand'; for (let i = 0; i <= LAST; i++) load(i); } aim = clamp(p); wake(); };

  again.addEventListener('click', () => { if (mode === 'play' || mode === 'one' || mode === 'wait') { begun = true; halt(); mode = 'rest'; wake(); } else play(); });
  marks.forEach((m, i) => { m.disabled = false; m.addEventListener('click', () => {
    if (!live()) { k = i; x = FOLD[i]; knob = at[i]; show(); return; }
    begun = true; load(i); enter(i, 0, false); slides = true; mode = 'one'; wake();
  }); });
  slider.addEventListener('input', () => { const p = slider.value / 1000, near = at.find(a => Math.abs(a - p) < .012); lead(near ?? p); });
  slider.addEventListener('keydown', e => {
    const by = { ArrowRight: .02, ArrowUp: .02, ArrowLeft: -.02, ArrowDown: -.02 }[e.key], from = mode === 'hand' ? aim : knob;
    const next = up => up ? at.find(a => a > from + .001) ?? 1 : at.findLast(a => a < from - .001) ?? 0;
    if (by) { e.preventDefault(); const stop = next(by > 0); lead(by > 0 ? Math.min(from + by, stop) : Math.max(from + by, stop)); }
    else if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); lead(next(e.key === 'PageUp')); }
  });
  let hold = null;
  paper.addEventListener('pointerdown', e => { if (!live() || e.button) return; hold = { x: e.clientX, p: null }; paper.setPointerCapture(e.pointerId); paper.classList.add('held'); });
  paper.addEventListener('pointermove', e => {
    if (!hold || hold.p == null && Math.abs(e.clientX - hold.x) < 4) return;
    if (hold.p == null) { hold.p = knob; hold.x = e.clientX; }
    lead(hold.p + (e.clientX - hold.x) / (paper.offsetWidth * 2));
  });
  for (const end of ['pointerup', 'pointercancel']) paper.addEventListener(end, () => { hold = null; paper.classList.remove('held'); });

  /* Whoever scrolls on doesn't wait: the page moves as ever, and everything is folded. */
  addEventListener('scroll', () => { root.classList.toggle('past', scrollY > 16); if (scrollY > 24 && (mode === 'play' || mode === 'wait' && begun)) rest(LAST); }, { passive: true });
  addEventListener('resize', () => { places = null; wake(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); else wake(); });
  addEventListener('panel', () => { places = null; halt(); begin(); if (begun && x < FOLD[k] && !films[k]) refold(); wake(); });
  /* Other colors, chosen in another tab: the films are fetched anew, and one that was stopped half way stands there again. */
  recolored(() => [null, () => { halt(); for (const f of films) if (f?.video) URL.revokeObjectURL(f.video.src); films.length = 0; drawn = -1; }]);
  const refold = async () => {
    if (mode === 'play') { chain(); return; }
    const film = load(k), at = k; await film.done; const v = film.video; if (!v || k !== at || mode === 'play' || mode === 'one') return;
    v.addEventListener('seeked', () => { if (k === at) { put(v); wake(); } }, { once: true }); v.currentTime = Math.min(x, v.duration - .01);
  };
  const finished = () => { begun = true; k = LAST; x = FOLD[LAST] + HOLD; knob = 1; mode = 'rest'; show(); };
  whenStillness(() => { const still = stillness(); root.classList.toggle('moves', !still); section.classList.toggle('live', !still); halt(); finished(); });

  if (stillness() || navigator.connection?.saveData) { finished(); return; }
  if (!live()) { section.classList.add('live'); finished(); return; }       // seen before in this visit, or the page had stopped waiting
  show(); begin();
}
