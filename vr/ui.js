// Interface layer: searchable destination picker, Layers button, shorter info panel.
// It drives the existing controls, so app.js behaves as before.
const $ = (id) => document.getElementById(id);
const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const hud = $('hud'), select = $('explore-select');

const open = make('button', { type: 'button', textContent: 'Places' });
hud.prepend(open);

const dlg = make('dialog', { id: 'picker' });
dlg.setAttribute('aria-label', 'Choose a place');
const head = make('header');
const search = make('input', { type: 'search', placeholder: 'Search places' });
search.setAttribute('aria-label', 'Search places');
const close = make('button', { type: 'button', textContent: 'Close' });
head.append(search, close);
const list = make('div');
const none = make('p', { textContent: 'No places match. Try a city or palace name.', hidden: true });
dlg.append(head, list, none);
document.body.append(dlg);

const groups = [];
function addGroup(title, options) {
  const box = make('section');
  if (title) box.append(make('h2', { textContent: title }));
  for (const o of options) {
    const b = make('button', { type: 'button', className: 'item', textContent: o.textContent });
    b.onclick = () => { dlg.close(); select.value = o.value; select.dispatchEvent(new Event('change')); };
    box.append(b);
  }
  list.append(box); groups.push(box);
}
addGroup('', [...select.children].filter((c) => c.tagName === 'OPTION' && c.value));
for (const g of select.querySelectorAll('optgroup')) addGroup(g.label, [...g.children]);

const STROKES = { 'ł': 'l', 'ø': 'o', 'đ': 'd', 'ð': 'd', 'þ': 'th', 'æ': 'ae', 'œ': 'oe', 'ß': 'ss', 'ħ': 'h', 'ŧ': 't' };
const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[łøđðþæœßħŧ]/g, (c) => STROKES[c]);
search.oninput = () => {
  const q = plain(search.value.trim());
  let total = 0;
  for (const box of groups) {
    let n = 0;
    for (const b of box.querySelectorAll('.item')) { b.hidden = !plain(b.textContent).includes(q); if (!b.hidden) n++; }
    box.hidden = !n; total += n;
  }
  none.hidden = total > 0;
};
open.onclick = () => { search.value = ''; search.oninput(); dlg.showModal(); };
close.onclick = () => dlg.close();
dlg.addEventListener('keydown', (e) => e.stopPropagation()); // keep flight keys from firing while typing

const layers = make('button', { type: 'button', className: 'world-only', textContent: 'Layers' });
layers.setAttribute('aria-expanded', 'false');
layers.onclick = () => layers.setAttribute('aria-expanded', document.body.classList.toggle('layers-open'));
$('roads-toggle').before(layers);

// Keep each place's first paragraph visible; fold the rest.
function fold(el, label, keep) {
  const rest = [...el.children].slice(keep);
  if (!rest.length) return;
  const d = make('details');
  d.append(make('summary', { textContent: label }), ...rest);
  el.append(d);
}
for (const el of document.querySelectorAll('#info > [id^="info-"]')) {
  if (!['info-toggle', 'info-head', 'info-more'].includes(el.id)) fold(el, 'Read more', 1);
}
fold($('info-more'), 'Related links', 0);
