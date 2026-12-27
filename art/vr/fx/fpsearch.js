/* Place search for the Fowling Pond VR world. Walker Memorial always lands through W3D.walker.go()
   so search, the menu, and ?spot=walker share the same sidewalk spawn. */
(function () {
  'use strict';
  if (window.FP_SEARCH) return;
  const EXTRA = [
    {label: 'Walker Memorial (Boston)', w: 'walker', kw: 'walker memorial mit building 50 cambridge memorial drive'},
    {label: 'Walker Memorial', w: 'walker-memorial', kw: 'walker memorial'},
    {label: 'MIT', w: 'bos-mit', kw: 'mit massachusetts institute of technology cambridge'},
    {label: 'Boston University', w: 'bos-bu', kw: 'bu boston university charles river campus'},
    {label: 'Downtown Boston', w: 'bos-downtown', kw: 'downtown boston financial district downtown crossing'}
  ];
  const CSS = '#fps{position:fixed;top:10px;right:12px;z-index:40;font:15px system-ui,sans-serif}'
    + '#fps .fps-btn,#fps input{border:0;border-radius:10px;background:rgba(16,22,30,.92);color:#ffe9a8}'
    + '#fps .fps-btn{padding:10px 12px;cursor:pointer}'
    + '#fps .fps-box{display:none;align-items:center;gap:6px;background:rgba(16,22,30,.96);padding:6px;border-radius:12px;min-width:280px}'
    + '#fps.open .fps-btn{display:none}#fps.open .fps-box{display:flex}'
    + '#fps input{flex:1;padding:8px 10px;outline:none}'
    + '#fps-list{display:none;position:absolute;right:0;top:46px;width:min(360px,92vw);max-height:50vh;overflow:auto;margin:0;padding:6px;list-style:none;background:rgba(16,22,30,.96);border-radius:10px}'
    + '#fps.open #fps-list{display:block}#fps-list li{padding:8px 10px;border-radius:8px;color:#fff;cursor:pointer}'
    + '#fps-list li[aria-selected=true],#fps-list li:hover{background:#2d6a8a}';
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function items() {
    const out = EXTRA.slice();
    document.querySelectorAll('#ui button[data-w], #ui button[data-room]').forEach(b => {
      const label = (b.textContent || '').trim(); if (!label) return;
      out.push({label, w: b.dataset.w || null, room: b.dataset.room || null, elm: b, kw: label});
    });
    return out;
  }
  function go(it) {
    if (!it) return;
    if (it.w === 'walker' || it.w === 'walker-memorial') {
      if (window.W3D && W3D.walker && W3D.walker.go) { W3D.walker.go(); return; }
      if (typeof window.goWorld === 'function') { window.goWorld('walker'); return; }
    }
    if (it.elm && it.elm.isConnected) { it.elm.click(); return; }
    if (it.w && typeof window.goWorld === 'function') { window.goWorld(it.w); return; }
    if (it.w) location.assign('/art/vr/?spot=' + encodeURIComponent(it.w === 'walker-memorial' ? 'walker' : it.w));
  }
  function boot() {
    if (document.getElementById('fps')) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const root = document.createElement('div'); root.id = 'fps';
    root.innerHTML = '<button type="button" class="fps-btn" aria-label="Search places">Search places</button>'
      + '<div class="fps-box" role="search"><input type="search" placeholder="Search places…" aria-label="Search places" autocomplete="off"></div>'
      + '<ul id="fps-list" role="listbox"></ul>';
    document.body.appendChild(root);
    const input = root.querySelector('input'), list = root.querySelector('#fps-list');
    let hits = [], sel = 0;
    function render() {
      const q = norm(input.value); hits = items().filter(it => !q || norm(it.label + ' ' + (it.kw || '')).indexOf(q) >= 0).slice(0, 12);
      sel = 0; list.innerHTML = hits.map((it, i) => '<li role="option" data-i="' + i + '"' + (i === 0 ? ' aria-selected="true"' : '') + '>' + it.label + '</li>').join('');
    }
    function open() { root.classList.add('open'); input.focus(); render(); }
    function close() { root.classList.remove('open'); }
    root.querySelector('.fps-btn').onclick = open;
    input.addEventListener('input', render);
    input.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (hits.length) { sel = (sel + 1) % hits.length; [...list.children].forEach((li, i) => li.setAttribute('aria-selected', i === sel ? 'true' : 'false')); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) { sel = (sel - 1 + hits.length) % hits.length; [...list.children].forEach((li, i) => li.setAttribute('aria-selected', i === sel ? 'true' : 'false')); } }
      else if (e.key === 'Enter') { e.preventDefault(); go(hits[sel]); close(); }
    });
    list.addEventListener('click', e => { const li = e.target.closest('li'); if (!li) return; go(hits[+li.dataset.i]); close(); });
    window.FP_SEARCH = {open, close, goWalker: () => go(EXTRA[0])};
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
