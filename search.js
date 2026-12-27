/* joshfreeman.org site search — zero-dependency client-side search.
   Drop <script src="/search.js" defer><\/script> into any page.
   Mount points: <div data-site-search="hero"></div> or <div data-site-search="nav"></div>.
   Without a mount point, a compact floating search button is added (top-right). */
(function () {
  'use strict';
  if (window.__jfSearchLoaded) return;
  window.__jfSearchLoaded = true;

  var INDEX_URL = '/search-index.json';
  var indexPromise = null;
  var instances = [];
  var uid = 0;

  var CSS = [
    '.jfs{position:relative;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;text-align:left;box-sizing:border-box}',
    '.jfs *,.jfs *::before,.jfs *::after{box-sizing:border-box}',
    '.jfs-hero{margin:1.15rem 0 0;max-width:640px}',
    '.jfs-nav{flex:1 1 260px;min-width:200px;max-width:420px}',
    '.jfs-field{position:relative;display:flex;align-items:center}',
    '.jfs-ico{position:absolute;left:13px;width:18px;height:18px;pointer-events:none;color:#13294b;opacity:.75}',
    '.jfs input.jfs-input{width:100%;height:48px;padding:0 44px 0 40px;border-radius:12px;border:2px solid #c59b27;background:#fff;color:#1f2630;font-size:16px;line-height:1.2;outline:none;box-shadow:0 4px 14px rgba(0,0,0,.12);-webkit-appearance:none;appearance:none}',
    '.jfs-nav input.jfs-input{height:40px;border-radius:10px;font-size:15px;border-width:1.5px}',
    '.jfs input.jfs-input:focus{border-color:#f0d078;box-shadow:0 0 0 3px rgba(197,155,39,.35),0 4px 14px rgba(0,0,0,.12)}',
    '.jfs input.jfs-input::-webkit-search-cancel-button{display:none}',
    '.jfs input.jfs-input::placeholder{color:#6b7480}',
    '.jfs-clear{position:absolute;right:6px;width:36px;height:36px;border:0;border-radius:8px;background:transparent;color:#525d6b;font-size:20px;line-height:1;cursor:pointer;display:none;align-items:center;justify-content:center}',
    '.jfs-clear:hover{background:#f1ede3}',
    '.jfs.has-text .jfs-clear{display:inline-flex}',
    '.jfs-hint{position:absolute;right:12px;font-size:12px;color:#8a8272;border:1px solid #dfd9cc;border-radius:5px;padding:1px 6px;pointer-events:none;background:#faf8f3}',
    '.jfs.has-text .jfs-hint,.jfs.focused .jfs-hint{display:none}',
    '@media (pointer:coarse){.jfs-hint{display:none}}',
    '.jfs-panel{position:absolute;z-index:2147483000;left:0;right:0;top:calc(100% + 6px);background:#fff;color:#1f2630;border:1px solid #dfd9cc;border-top:3px solid #c59b27;border-radius:12px;box-shadow:0 16px 40px rgba(19,41,75,.22);max-height:min(62vh,520px);overflow-y:auto;-webkit-overflow-scrolling:touch;display:none}',
    '.jfs.open .jfs-panel{display:block}',
    '.jfs-nav .jfs-panel{min-width:min(92vw,380px);left:auto;right:0;width:max(100%,min(92vw,420px))}',
    '.jfs-list{list-style:none;margin:0;padding:6px}',
    '.jfs-item{display:block;padding:10px 12px;border-radius:9px;text-decoration:none;color:#1f2630;min-height:44px;cursor:pointer}',
    '.jfs-item:hover,.jfs-item.active{background:#f6f1e4}',
    '.jfs-item.active{box-shadow:inset 3px 0 0 #9e1b32}',
    '.jfs-row{display:flex;align-items:center;gap:8px;justify-content:space-between}',
    '.jfs-title{font-weight:650;font-size:15px;color:#13294b;line-height:1.3}',
    '.jfs-title mark,.jfs-ex mark{background:#f8ecc9;color:inherit;border-radius:3px;padding:0 1px}',
    '.jfs-badge{flex:none;font-size:10.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;padding:3px 7px;border-radius:999px;white-space:nowrap}',
    '.jfs-badge.vr{background:#e3ecf6;color:#13294b}',
    '.jfs-badge.research{background:#f4e2e5;color:#9e1b32}',
    '.jfs-badge.map{background:#e6f1ea;color:#1d5a3a}',
    '.jfs-badge.slides{background:#f8ecc9;color:#7a5406}',
    '.jfs-badge.page{background:#ebe6da;color:#3d4652}',
    '.jfs-ex{font-size:13px;color:#525d6b;margin-top:2px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.jfs-url{font-size:11.5px;color:#8a8272;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.jfs-empty,.jfs-status{padding:14px 16px;color:#525d6b;font-size:14px}',
    '.jfs-foot{padding:7px 14px;border-top:1px solid #eee8dc;font-size:11.5px;color:#8a8272;display:flex;gap:10px;flex-wrap:wrap}',
    '.jfs-fab{position:fixed;top:10px;right:10px;z-index:2147482000}',
    'body.jfs-fab-bottom .jfs-fab{top:auto;bottom:64px}',
    'body.jfs-fab-bottom .jfs-fab .jfs-panel{top:auto;bottom:calc(100% + 6px)}',
    '.jfs-fab-btn{display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 13px;border-radius:999px;border:1.5px solid #c59b27;background:#13294b;color:#fff;font-weight:600;font-size:14px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)}',
    '.jfs-fab-btn svg{width:16px;height:16px}',
    '.jfs-fab .jfs-box{display:none;width:min(92vw,380px)}',
    '.jfs-fab.open-fab .jfs-box{display:block}',
    '.jfs-fab.open-fab .jfs-fab-btn{display:none}',
    '@media (max-width:640px){.jfs-nav{flex:1 1 100%;max-width:none;order:9}.jfs-fab-btn span{display:none}.jfs-fab-btn{padding:0;width:40px;justify-content:center}}',
    '@media (prefers-color-scheme:dark){.jfs-panel{background:#1d232e;border-color:#2c3545;color:#e9edf2}.jfs-item{color:#e9edf2}.jfs-item:hover,.jfs-item.active{background:#283244}.jfs-title{color:#dce8f8}.jfs-ex{color:#a4b0be}.jfs-title mark,.jfs-ex mark{background:#4a3c14}}'
  ].join('\n');

  function injectCSS() {
    if (document.getElementById('jfs-css')) return;
    var s = document.createElement('style');
    s.id = 'jfs-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetch(INDEX_URL, { credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw new Error('index ' + r.status); return r.json(); })
        .then(function (arr) {
          arr = withUnitedStates(arr);
          return arr.map(function (e) {
            var t = norm(e.title), k = norm(e.keywords || ''), x = norm(e.excerpt || '');
            return { title: e.title, url: e.url, category: e.category || 'Page', excerpt: e.excerpt || '', _t: t, _k: k, _x: x, _tw: words(t), _kw: words(k), _depth: e.url.indexOf('#') >= 0 ? 1 : 0, _art: /^art gallery painting/.test(k) ? 1 : 0 };
          });
        })
        .catch(function (err) { indexPromise = null; throw err; });
    }
    return indexPromise;
  }

  var US_PAGE = {
    title: 'United States',
    url: '/us/',
    category: 'Research',
    excerpt: 'Independent research and outreach on the expansion and future growth of the United States. Not affiliated with the United States government.',
    keywords: 'us usa united states america american infrastructure cities government space energy propulsion ai digital government history growth'
  };
  var US_QUERY = { us: 1, usa: 1, 'united states': 1, 'united states of america': 1 };

  function withUnitedStates(arr) {
    var found = false;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && (arr[i].url === '/us/' || arr[i].url === '/us')) {
        found = true;
        arr[i].keywords = ((arr[i].keywords || '') + ' ' + US_PAGE.keywords).replace(/\s+/g, ' ').trim();
        if (!arr[i].excerpt) arr[i].excerpt = US_PAGE.excerpt;
      }
    }
    if (!found) arr = [US_PAGE].concat(arr);
    return arr;
  }

  function collapseAbbrev(s) {
    s = String(s || '');
    s = s.replace(/\bU\.?\s*S\.?\s*A\.?\b/gi, 'USA');
    s = s.replace(/\bU\.?\s*S\.?\b/gi, 'US');
    return s;
  }

  function norm(s) {
    s = collapseAbbrev(s).toLowerCase();
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s.replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function words(s) { return s ? s.split(' ') : []; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hasWord(list, tok) { for (var i = 0; i < list.length; i++) if (list[i] === tok) return true; return false; }
  function hasWordText(text, tok) { return (' ' + text + ' ').indexOf(' ' + tok + ' ') >= 0; }

  function highlight(text, tokens) {
    text = String(text || '');
    if (!tokens.length) return esc(text);
    var re = new RegExp('(' + tokens.map(function (t) {
      var safe = t.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&');
      return t.length <= 2 ? '\\b' + safe + '\\b' : safe;
    }).join('|') + ')', 'ig');
    var out = '', last = 0, m;
    while ((m = re.exec(text))) {
      out += esc(text.slice(last, m.index)) + '<mark>' + esc(m[0]) + '</mark>';
      last = m.index + m[0].length;
      if (m[0].length === 0) re.lastIndex++;
    }
    out += esc(text.slice(last));
    return out;
  }

  function startsWord(list, tok) { for (var i = 0; i < list.length; i++) if (list[i].indexOf(tok) === 0) return true; return false; }

  function tokenScore(e, tok) {
    var s = 0;
    if (tok.length <= 2) {
      if (hasWord(e._tw, tok)) s += 40;
      if (hasWord(e._kw, tok)) s += 14;
      if (hasWordText(e._x, tok)) s += 4;
      return s;
    }
    if (startsWord(e._tw, tok)) s += 40;
    else if (e._t.indexOf(tok) >= 0) s += 22;
    if (startsWord(e._kw, tok)) s += 14;
    else if (e._k.indexOf(tok) >= 0) s += 7;
    if (e._x.indexOf(tok) >= 0) s += 4;
    return s;
  }

  function search(index, query) {
    var q = norm(query);
    if (!q) return [];
    var tokens = q.split(' ');
    var res = [];
    for (var i = 0; i < index.length; i++) {
      var e = index[i], score = 0, ok = true;
      for (var j = 0; j < tokens.length; j++) {
        var s = tokenScore(e, tokens[j]);
        if (!s) { ok = false; break; }
        score += s;
      }
      if (!ok) continue;
      if (e._t === q) score += 120;
      else if (e._t.indexOf(q) === 0) score += 70;
      else if (e._t.indexOf(q) >= 0) score += 40;
      if (e._k.indexOf(q) >= 0) score += 10;
      if (e._depth) score -= 3;
      if (e._art) score -= 6;
      if (US_QUERY[q] && (e.url === '/us/' || e.url === '/us')) score += 400;
      res.push({ e: e, score: score });
    }
    res.sort(function (a, b) { return b.score - a.score || a.e.title.length - b.e.title.length; });
    return res.slice(0, 12).map(function (r) { return r.e; });
  }

  var BADGE = { 'VR Build': 'vr', 'Research': 'research', 'Map': 'map', 'Slides/PDF': 'slides', 'Page': 'page' };
  var ICON = '<svg class="jfs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';

  function makeWidget(kind) {
    var id = 'jfs-' + (++uid);
    var root = document.createElement('div');
    root.className = 'jfs jfs-' + kind;
    root.setAttribute('role', 'search');
    root.innerHTML =
      '<div class="jfs-field">' + ICON +
      '<input class="jfs-input" type="search" placeholder="Search joshfreeman.org…" aria-label="Search joshfreeman.org" autocomplete="off" autocorrect="off" spellcheck="false" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="' + id + '-list">' +
      '<span class="jfs-hint" aria-hidden="true">/</span>' +
      '<button class="jfs-clear" type="button" aria-label="Clear search" tabindex="-1">&times;</button>' +
      '</div>' +
      '<div class="jfs-panel"><ul class="jfs-list" id="' + id + '-list" role="listbox" aria-label="Search results"></ul><div class="jfs-foot"><span>↑↓ to move · Enter to open · Esc to close</span></div></div>';
    var input = root.querySelector('.jfs-input');
    var list = root.querySelector('.jfs-list');
    var clear = root.querySelector('.jfs-clear');
    var results = [], active = -1, seq = 0;

    function close() { root.classList.remove('open'); input.setAttribute('aria-expanded', 'false'); active = -1; }
    function open() { root.classList.add('open'); input.setAttribute('aria-expanded', 'true'); }

    function render(status) {
      if (status) { list.innerHTML = '<li class="jfs-status">' + esc(status) + '</li>'; open(); return; }
      var q = input.value;
      var tokens = norm(q).split(' ').filter(Boolean);
      if (!results.length) {
        list.innerHTML = '<li class="jfs-empty">No results for “' + esc(q.trim()) + '”. Try “South Coast Rail”, “Rome” or “Danubia”.</li>';
        open(); return;
      }
      list.innerHTML = results.map(function (e, i) {
        var b = BADGE[e.category] || 'page';
        return '<li role="option" id="' + id + '-o' + i + '" aria-selected="' + (i === active) + '">' +
          '<a class="jfs-item' + (i === active ? ' active' : '') + '" href="' + esc(e.url) + '" data-i="' + i + '">' +
          '<div class="jfs-row"><span class="jfs-title">' + highlight(e.title, tokens) + '</span><span class="jfs-badge ' + b + '">' + esc(e.category) + '</span></div>' +
          (e.excerpt ? '<div class="jfs-ex">' + highlight(e.excerpt, tokens) + '</div>' : '') +
          '<div class="jfs-url">' + esc(e.url) + '</div></a></li>';
      }).join('');
      open();
    }

    function update() {
      var q = input.value;
      root.classList.toggle('has-text', !!q);
      if (!q.trim()) { results = []; close(); return; }
      var my = ++seq;
      loadIndex().then(function (index) {
        if (my !== seq) return;
        results = search(index, q);
        active = -1;
        render();
      }).catch(function () { if (my === seq) render('Search is unavailable right now.'); });
    }

    function setActive(n) {
      if (!results.length) return;
      active = (n + results.length) % results.length;
      var items = list.querySelectorAll('.jfs-item');
      for (var i = 0; i < items.length; i++) {
        items[i].classList.toggle('active', i === active);
        items[i].parentNode.setAttribute('aria-selected', i === active);
      }
      if (items[active]) { items[active].scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', id + '-o' + active); }
    }

    function go(i) {
      var e = results[i];
      if (!e) return;
      var target = e.url;
      var hashAt = target.indexOf('#');
      if (hashAt >= 0 && target.slice(0, hashAt) === location.pathname + location.search) {
        var h = target.slice(hashAt);
        if (location.hash === h) { try { window.dispatchEvent(new HashChangeEvent('hashchange')); } catch (x) {} }
        else location.hash = h;
        close();
        input.blur();
        return;
      }
      location.href = target;
    }

    input.addEventListener('focus', function () { root.classList.add('focused'); loadIndex().catch(function () {}); if (input.value.trim()) update(); });
    input.addEventListener('blur', function () { root.classList.remove('focused'); });
    input.addEventListener('input', update);
    input.addEventListener('keydown', function (ev) {
      ev.stopPropagation(); // keep slide decks (arrow/space keys) from changing slides while typing
      if (ev.key === 'ArrowDown') { ev.preventDefault(); if (!root.classList.contains('open')) update(); else setActive(active + 1); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); setActive(active - 1); }
      else if (ev.key === 'Enter') { if (results.length) { ev.preventDefault(); go(active >= 0 ? active : 0); } }
      else if (ev.key === 'Escape') {
        ev.preventDefault();
        if (root.classList.contains('open')) close();
        else { input.value = ''; root.classList.remove('has-text'); input.blur(); }
        var fab = root.closest('.jfs-fab'); if (fab && !root.classList.contains('open')) fab.classList.remove('open-fab');
      }
    });
    clear.addEventListener('click', function () { input.value = ''; root.classList.remove('has-text'); results = []; close(); input.focus(); });
    list.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
    list.addEventListener('click', function (ev) {
      var a = ev.target.closest ? ev.target.closest('a.jfs-item') : null;
      if (!a) return;
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button === 1) return;
      ev.preventDefault();
      go(+a.getAttribute('data-i'));
    });
    document.addEventListener('click', function (ev) {
      if (root.contains(ev.target)) return;
      close();
      var fab = root.closest('.jfs-fab');
      if (fab && !fab.contains(ev.target)) fab.classList.remove('open-fab');
    });

    instances.push({ root: root, input: input, kind: kind });
    return root;
  }

  function isTyping(el) {
    if (!el) return false;
    var t = (el.tagName || '').toLowerCase();
    return t === 'input' || t === 'textarea' || t === 'select' || el.isContentEditable;
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key !== '/' || ev.ctrlKey || ev.metaKey || ev.altKey || isTyping(document.activeElement)) return;
    var pick = null;
    for (var i = 0; i < instances.length; i++) {
      var r = instances[i].root.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) { pick = instances[i]; if (instances[i].kind === 'hero') break; }
    }
    if (!pick) {
      var fab = document.querySelector('.jfs-fab');
      if (fab) { fab.classList.add('open-fab'); for (var k = 0; k < instances.length; k++) if (fab.contains(instances[k].root)) pick = instances[k]; }
    }
    if (pick) { ev.preventDefault(); pick.input.focus(); pick.input.select(); }
  });

  function init() {
    injectCSS();
    var mounts = document.querySelectorAll('[data-site-search]');
    for (var i = 0; i < mounts.length; i++) {
      var m = mounts[i];
      if (m.querySelector('.jfs')) continue;
      var kind = m.getAttribute('data-site-search') === 'hero' ? 'hero' : 'nav';
      m.appendChild(makeWidget(kind));
    }
    if (!mounts.length && !document.querySelector('.jfs-fab')) {
      var fab = document.createElement('div');
      fab.className = 'jfs-fab';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'jfs-fab-btn';
      btn.setAttribute('aria-label', 'Search joshfreeman.org');
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>Search</span>';
      var box = document.createElement('div');
      box.className = 'jfs-box';
      var w = makeWidget('nav');
      box.appendChild(w);
      fab.appendChild(btn);
      fab.appendChild(box);
      btn.addEventListener('click', function () { fab.classList.add('open-fab'); w.querySelector('input').focus(); });
      document.body.appendChild(fab);
      if (/^\/(danubia|albion|nordia)\//.test(location.pathname) && !/^\/danubia\/parliament/.test(location.pathname)) document.body.classList.add('jfs-fab-bottom');
      if (/^\/vr\//.test(location.pathname) && window.matchMedia('(max-width: 640px)').matches) fab.style.display = 'none'; // VR phones: keep zoom/info controls clear
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
