// The feedback letter. How it is sent is set in feedback-config.js: by the visitor's own mail app, or as JSON.
import config from '../feedback-config.js?v=6c16';
import { word, lang, number, stillness } from './shared.js?v=6c16';
import { Paper } from './paper.js?v=6c16';

export function feedback() {
  const form = document.getElementById('letter'), thanks = document.getElementById('thanks'), posts = config.send === 'post' && config.post, LONG = 1500;
  const f = name => form.elements[name], wrong = name => document.getElementById('wrong-' + name), count = form.querySelector('.count'), button = form.querySelector('[type=submit]');
  form.noValidate = true;
  const service = posts && (config.postName[lang] || config.postName.en || new URL(config.post).host);
  form.querySelector('.what').textContent = word(posts ? 'what_post' : 'what_mail', { service });
  if (posts) button.textContent = word('send');

  const measure = () => { const n = [...f('message').value].length; count.textContent = `${number(n)} / ${number(LONG)}`; count.classList.toggle('near', n > LONG); return n; };
  const check = name => {
    let text = '';
    if (name === 'kind' && !f('kind').value) text = word('no_kind');
    if (name === 'message') { const n = measure(); if (!f('message').value.trim()) text = word('no_message'); else if (n > LONG) text = word('too_long', { n: n - LONG }); }
    if (name === 'email') { const v = f('email').value.trim(); if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) text = word('no_email'); }
    wrong(name).textContent = text;
    const box = name === 'kind' ? [...form.querySelectorAll('[name=kind]')] : [f(name)]; for (const b of box) text ? b.setAttribute('aria-invalid', 'true') : b.removeAttribute('aria-invalid');
    return !text;
  };
  f('message').addEventListener('input', () => { measure(); if (wrong('message').textContent) check('message'); });
  f('email').addEventListener('change', () => check('email'));
  form.addEventListener('change', e => { if (e.target.name === 'kind') check('kind'); });
  measure();

  const chosen = name => f(name).selectedOptions[0]?.value ? f(name).selectedOptions[0].textContent : '';
  const letter = () => {
    const kind = form.querySelector('[name=kind]:checked').closest('label').textContent.trim(), lines = [f('message').value.trim(), '', '—', `${word('kind')}: ${kind}`];
    for (const [name, label] of [['app', word('version')], ['device', form.querySelector('[for=f-device]').textContent], ['ios', word('system')]]) if (chosen(name)) lines.push(`${label}: ${chosen(name)}`);
    if (f('email').value.trim()) lines.push(`${word('answer_to')}: ${f('email').value.trim()}`);
    return { subject: `Fold Count+ · ${kind}`, body: lines.join('\n') };
  };
  const mailto = () => { const l = letter(); return `mailto:${config.mail}?subject=${encodeURIComponent(l.subject)}&body=${encodeURIComponent(l.body.replace(/\n/g, '\r\n'))}`; };

  const paper = new Paper(thanks.querySelector('.turn'));
  async function done(kind) {
    for (const p of thanks.querySelectorAll('[data-if]')) p.hidden = !p.dataset.if.split(' ').includes(kind);
    if (!stillness()) { form.classList.add('going'); await new Promise(r => setTimeout(r, 480)); form.classList.remove('going'); }
    form.hidden = true; thanks.hidden = false; const top = thanks.getBoundingClientRect().top; if (top < 70 || top > innerHeight * .5) scrollTo({ top: scrollY + top - 100, behavior: 'instant' });
    thanks.querySelector(`h3[data-if~=${kind}]`).focus({ preventScroll: true });
    paper.show('ltd.2027.friendship', { fold: kind !== 'failed' });
  }
  async function post() {
    const stop = new AbortController(), clock = setTimeout(() => stop.abort(), config.seconds * 1000);
    try {
      const r = await fetch(config.post, { method: 'POST', signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ kind: f('kind').value, message: f('message').value.trim(), email: f('email').value.trim(), app: f('app').value, device: f('device').value, system: f('ios').value, language: lang }) });
      return r.ok;
    } catch { return false; } finally { clearTimeout(clock); }
  }
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (button.disabled) return;
    const bad = ['kind', 'message', 'email'].filter(n => !check(n));
    if (bad.length) { (bad[0] === 'kind' ? form.querySelector('[name=kind]') : f(bad[0])).focus(); return; }
    if (!posts) { location.href = mailto(); done('mail'); return; }
    if (f('website').value) { done('posted'); return; }                       // only a machine fills this in
    const words = button.textContent; button.disabled = true; button.textContent = word('sending');
    const ok = await post(); button.disabled = false; button.textContent = words; done(ok ? 'posted' : 'failed');
  });
  for (const b of document.querySelectorAll('.copy')) b.addEventListener('click', async () => {
    if (b.closest('form') && ['kind', 'message', 'email'].filter(n => !check(n)).length) { form.querySelector('[aria-invalid]')?.focus(); return; }
    const l = letter(), text = `${config.mail}\n${l.subject}\n\n${l.body}`, was = b.dataset.was ??= b.textContent; let ok = true;
    try { await navigator.clipboard.writeText(text); } catch { const t = Object.assign(document.createElement('textarea'), { value: text }); b.after(t); t.select(); ok = document.execCommand('copy'); t.remove(); b.focus(); }
    b.textContent = word(ok ? 'copied' : 'not_copied'); setTimeout(() => { b.textContent = was; }, 3500);
  });
  thanks.querySelector('.reopen').addEventListener('click', () => { location.href = mailto(); });
  for (const b of thanks.querySelectorAll('.back, .another')) b.addEventListener('click', () => {
    if (b.classList.contains('another')) { form.reset(); measure(); }
    paper.close(); thanks.hidden = true; form.hidden = false; f('message').focus();
  });
}
