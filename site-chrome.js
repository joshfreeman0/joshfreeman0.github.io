/* Search toggle for the shared site header. Safe to load on every page that uses it. */
(function () {
  var t = document.getElementById('searchToggle');
  var p = document.getElementById('navSearch');
  if (!t || !p) return;
  function setOpen(o) {
    p.classList.toggle('open', o);
    t.setAttribute('aria-expanded', o ? 'true' : 'false');
    var i = p.querySelector('input');
    if (o && i) i.focus();
  }
  t.addEventListener('click', function () { setOpen(!p.classList.contains('open')); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && p.classList.contains('open')) { setOpen(false); t.focus(); }
    if (e.key === '/' && !p.classList.contains('open')) {
      var a = document.activeElement, n = a && a.tagName;
      if (n !== 'INPUT' && n !== 'TEXTAREA') setOpen(true);
    }
  });
})();
