// Always-visible VR button for public 3D pages (/vr/, /vr/2026/, /dc-vr/).
// - Headset / WebXR immersive-vr supported: acts as ENTER VR / EXIT VR (requests an immersive-vr session).
// - No WebXR (iPhone, most phones, plain desktops): still shows "VR"; a tap opens a short note
//   explaining this browser can't enter VR and to open the same page in the Quest browser, with Copy link.
// - Handles isSessionSupported rejecting, missing, or being slow (button is shown immediately).
// - Placed just left of the floating Search button so it never overlaps Search, zoom controls or the bottom bar.

const CSS = `
#VRButton.vr-always{position:fixed!important;top:calc(var(--vr-header-h, 132px) + 10px + env(safe-area-inset-top))!important;right:calc(var(--vr-right, 62px) + env(safe-area-inset-right, 0px))!important;left:auto!important;bottom:auto!important;transform:none!important;width:auto!important;min-width:46px;height:40px;padding:0 13px!important;border-radius:999px!important;border:1.5px solid #C59B27!important;background:#9E1B32!important;color:#fff!important;font:700 14px system-ui,-apple-system,Segoe UI,Roboto,sans-serif!important;letter-spacing:.04em;opacity:1!important;cursor:pointer;z-index:8!important;display:inline-flex!important;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.25)}
#VRButton.vr-always.vr-supported{background:#13294B!important}
#VRButton.vr-always.vr-active{background:#C59B27!important;color:#13294B!important}
body.in-xr #VRButton.vr-always,#VRButton.vr-always[hidden]{display:none!important}
#vr-note{position:fixed;inset:0;z-index:2147482500;display:none;align-items:center;justify-content:center;background:rgba(8,16,30,.55);padding:18px}
#vr-note.open{display:flex}
#vr-note .vr-card{background:#fffaf0;color:#13294B;border:2px solid #C59B27;border-radius:16px;max-width:340px;width:100%;padding:18px 18px 14px;box-shadow:0 18px 50px rgba(0,0,0,.35);font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
#vr-note h2{margin:0 0 8px;font-size:18px;color:#9E1B32}
#vr-note p{margin:0 0 10px}
#vr-note .vr-url{font-size:12.5px;word-break:break-all;background:#f1ead9;border-radius:8px;padding:6px 8px;margin-bottom:12px;color:#3a3326}
#vr-note .vr-actions{display:flex;gap:8px;justify-content:flex-end}
#vr-note button{border:0;border-radius:999px;padding:9px 14px;font-weight:700;font-size:14px;cursor:pointer}
#vr-note .vr-copy{background:#13294B;color:#fff;border:1.5px solid #C59B27}
#vr-note .vr-close{background:#e9e2d2;color:#13294B}
`;

function injectCss() {
  if (document.getElementById('vr-always-css')) return;
  const s = document.createElement('style');
  s.id = 'vr-always-css';
  s.textContent = CSS;
  document.head.appendChild(s);
}

function pageLink() {
  try { const u = new URL(location.href); return u.origin + u.pathname + u.search; } catch (e) { return location.href; }
}

function ensureNote() {
  let n = document.getElementById('vr-note');
  if (n) return n;
  n = document.createElement('div');
  n.id = 'vr-note';
  n.setAttribute('role', 'dialog');
  n.setAttribute('aria-modal', 'true');
  n.innerHTML = '<div class="vr-card"><h2>VR isn\u2019t available in this browser</h2>' +
    '<p>This browser can\u2019t enter VR. To walk this world in VR, open this same page in the browser on your Meta Quest headset.</p>' +
    '<div class="vr-url"></div>' +
    '<div class="vr-actions"><button type="button" class="vr-close">Close</button><button type="button" class="vr-copy">Copy link</button></div></div>';
  document.body.appendChild(n);
  n.querySelector('.vr-url').textContent = pageLink();
  n.addEventListener('click', (e) => { if (e.target === n) n.classList.remove('open'); });
  n.querySelector('.vr-close').addEventListener('click', () => n.classList.remove('open'));
  n.querySelector('.vr-copy').addEventListener('click', async () => {
    const link = pageLink();
    const b = n.querySelector('.vr-copy');
    let ok = false;
    try { await navigator.clipboard.writeText(link); ok = true; } catch (e) {}
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = link; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove();
      } catch (e) {}
    }
    b.textContent = ok ? 'Copied!' : 'Copy failed';
    setTimeout(() => { b.textContent = 'Copy link'; }, 1800);
  });
  return n;
}

export function installAlwaysVrButton(renderer) {
  injectCss();
  let btn = document.getElementById('VRButton');
  if (btn && btn.dataset.vrAlways) return btn;
  btn = document.createElement('button');
  btn.id = 'VRButton';
  btn.dataset.vrAlways = '1';
  btn.className = 'vr-always';
  btn.type = 'button';
  btn.textContent = 'VR';
  btn.title = 'VR';
  btn.setAttribute('aria-label', 'VR');
  document.body.appendChild(btn);

  let supported = false, checked = false, session = null;
  const sessionInit = { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers'] };

  const onStarted = async (s) => {
    session = s;
    s.addEventListener('end', () => { session = null; btn.textContent = 'ENTER VR'; btn.classList.remove('vr-active'); });
    try { await renderer.xr.setSession(s); btn.textContent = 'EXIT VR'; btn.classList.add('vr-active'); }
    catch (e) { session = null; }
  };

  btn.addEventListener('click', () => {
    if (session) { session.end(); return; }
    if (supported && navigator.xr && navigator.xr.requestSession) {
      navigator.xr.requestSession('immersive-vr', sessionInit).then(onStarted).catch(() => {
        if (btn.dataset.quiet === '1') { btn.dataset.quiet = ''; return; }
        ensureNote().classList.add('open');
      });
      return;
    }
    const note = ensureNote();
    note.querySelector('.vr-url').textContent = pageLink();
    note.classList.add('open');
  });

  const markSupported = (ok) => {
    checked = true;
    supported = !!ok;
    if (supported) { btn.classList.add('vr-supported'); btn.textContent = 'ENTER VR'; btn.title = 'Enter VR'; btn.setAttribute('aria-label', 'Enter VR'); }
  };
  try {
    if (navigator.xr && typeof navigator.xr.isSessionSupported === 'function') {
      Promise.resolve(navigator.xr.isSessionSupported('immersive-vr')).then(markSupported).catch(() => markSupported(false));
    } else {
      markSupported(false);
    }
  } catch (e) { markSupported(false); }

  // Keep the button just left of the floating Search button, whatever width Search has
  // (40px icon on phones, wider "Search" pill on desktop) and when Search moves to the bottom.
  const place = () => {
    const fab = document.querySelector('.jfs-fab .jfs-fab-btn') || document.querySelector('.jfs-fab');
    const fabBox = document.querySelector('.jfs-fab');
    let right = 62;
    if (fab && fabBox && !document.body.classList.contains('jfs-fab-bottom')) {
      const r = fab.getBoundingClientRect();
      if (r.width > 0 && r.top < 80) right = Math.max(62, Math.round(window.innerWidth - r.left + 10));
    }
    btn.style.setProperty('--vr-right', right + 'px');
  };
  place();
  window.addEventListener('resize', place);
  window.addEventListener('orientationchange', place);
  if (window.ResizeObserver) { try { new ResizeObserver(place).observe(document.body); } catch (e) {} }
  let tries = 0;
  const poll = setInterval(() => { place(); if (++tries > 40) clearInterval(poll); }, 250);
  try {
    new MutationObserver(place).observe(document.body, { childList: true, subtree: false, attributes: true, attributeFilter: ['class'] });
  } catch (e) {}

  window.__vrButtonState = () => ({ supported, checked, presenting: !!session });
  return btn;
}
