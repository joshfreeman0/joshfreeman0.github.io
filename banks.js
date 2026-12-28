(function () {
  var box = document.getElementById('lightbox');
  if (box) {
    var img = document.getElementById('lightboxImg');
    var cap = document.getElementById('lightboxCap');
    var closeBtn = document.getElementById('lightboxClose');
    var lastFocus = null;
    function openBox(src, alt, caption) {
      lastFocus = document.activeElement;
      img.src = src;
      img.alt = alt || '';
      cap.textContent = caption || '';
      box.hidden = false;
      box.classList.add('open');
      closeBtn.focus();
    }
    function closeBox() {
      box.classList.remove('open');
      box.hidden = true;
      img.removeAttribute('src');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    document.querySelectorAll('figure.shot button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var picture = btn.querySelector('img');
        openBox(btn.getAttribute('data-full'), picture ? picture.alt : '', btn.getAttribute('data-caption'));
      });
    });
    closeBtn.addEventListener('click', closeBox);
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target === img) closeBox();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && box.classList.contains('open')) closeBox();
    });
  }
})();
