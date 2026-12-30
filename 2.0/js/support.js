// Support: find an answer by a word, and the way to Shortcuts on an iPhone.
import { word } from './shared.js?v=6c16';
export function support() {
  const panel = document.getElementById('support'), field = panel.querySelector('.find input'), list = [...panel.querySelectorAll('.answers details')], news = panel.querySelector('.found');
  const plain = s => s.toLowerCase().replace(/[’‘“”"'「」]/g, '').normalize('NFKC');
  const look = () => {
    const words = plain(field.value).split(/\s+/).filter(Boolean); let n = 0; const ranges = [];
    for (const d of list) {
      const hit = words.every(w => plain(d.textContent + ' ' + (d.dataset.also ?? '')).includes(w));
      d.hidden = !hit; if (hit) n++; d.open = hit && words.length > 0 && words.join('').length > 1 && (n < 4);
      if (hit && words.length && globalThis.Highlight) for (const node of texts(d)) for (const w of words) for (let i = -1, s = node.data.toLowerCase(); (i = s.indexOf(w, i + 1)) >= 0;) { const r = new Range(); r.setStart(node, i); r.setEnd(node, i + w.length); ranges.push(r); }
    }
    if (globalThis.Highlight) { if (ranges.length) CSS.highlights.set('found', new Highlight(...ranges)); else CSS.highlights.delete('found'); }
    news.textContent = words.length && n ? word('found', { n }) : '';
    panel.querySelector('.none').hidden = n > 0; panel.querySelector('.answers').hidden = n === 0;
  };
  field.addEventListener('input', look);
  field.addEventListener('keydown', e => { if (e.key === 'Escape' && field.value) { field.value = ''; look(); } });
  // Links into the Shortcuts app are links only on an iPhone. Unfolded, an iPhone Duo may ask for pages as a Mac does.
  const inner = [screen.width, screen.height].sort((a, b) => a - b).every((v, i) => Math.abs(v - [669, 951][i]) < 34);
  if (/iPhone/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 && inner)) for (const a of panel.querySelectorAll('[data-iphone]')) { a.href = a.dataset.iphone; a.hidden = false; }
}
function* texts(el) { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w.nextNode()) yield w.currentNode; }
