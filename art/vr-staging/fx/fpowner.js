/* Owner pass (staging only): unlock the FP_PRIVATE areas with Josh's passphrase.
   The passphrase is not stored here. We compare a PBKDF2-SHA-256 hash (SubtleCrypto).
   Reuses window.FP_OWNER / FP_PRIVATE.isOwner() so every existing keep-out hook applies.
   Persist: localStorage fp.owner=1. Lock clears it (and the companion pass, so talks reset too). */
(function () {
  'use strict';
  const KEY = 'fp.owner';
  const SALT = '36d312ac41e6f35954ec66423a50df71';
  const HASH = 'b7487777a9b85f65f65c45bdf57eb271bf407fea99be79359a482452410bd75e';
  const ITER = 200000;
  const API = window.FP_OWNER_PASS = window.FP_OWNER_PASS || {};
  let weSet = false, busy = false, typed = '', vrBox = null;

  function normPass(s) {
    return String(s || '').replace(/[\u2018\u2019\u201A\u201B]/g, "'").replace(/[\u201C\u201D\u201E]/g, '"')
      .replace(/[\u00A0\u202F\u2007\u2009\u200A\s]+/g, ' ').trim().toLowerCase();
  }
  function hexBuf(h) {
    const a = new Uint8Array(h.length / 2);
    for (let i = 0; i < a.length; i++) a[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
    return a.buffer;
  }
  function bufHex(buf) {
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  function same(a, b) {
    if (a.length !== b.length) return false;
    let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return x === 0;
  }
  async function derive(p) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({name: 'PBKDF2', salt: hexBuf(SALT), iterations: ITER, hash: 'SHA-256'}, key, 256);
    return bufHex(bits);
  }
  async function verify(p) {
    p = normPass(p); if (!p || !window.crypto || !crypto.subtle) return false;
    try { return same(await derive(p), HASH); } catch (e) { return false; }
  }
  function unlocked() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function emit() {
    try { window.dispatchEvent(new CustomEvent('fp-owner-change', {detail: {unlocked: unlocked()}})); } catch (e) {}
    labelBtns();
  }
  function grant(pass) {
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
    window.FP_OWNER = true; weSet = true;
    if (pass) { try { localStorage.setItem('fpc.pass', normPass(pass)); } catch (e) {} }
    emit();
    if (pass && window.FP_PRIV && FP_PRIV.unlocked) FP_PRIV.unlocked(normPass(pass));   // fx/fppriv.js: derive the content key, then reload once
  }
  function lock() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    try { localStorage.removeItem('fpc.pass'); } catch (e) {}
    if (weSet || window.FP_OWNER === true) window.FP_OWNER = false;
    weSet = false; emit();
    if (window.FP_PRIV && FP_PRIV.locked) FP_PRIV.locked();
  }
  function restore() { if (unlocked()) { window.FP_OWNER = true; weSet = true; } }

  function hookIsOwner() {
    const pr = window.FP_PRIVATE; if (!pr || pr._ownerPassHook || typeof pr.isOwner !== 'function') return false;
    const prev = pr.isOwner.bind(pr);
    pr.isOwner = function () { return !!(unlocked() || prev()); };
    pr._ownerPassHook = true; return true;
  }
  (function waitHook(n) { if (hookIsOwner() || n > 80) return; setTimeout(() => waitHook(n + 1), 250); })(0);

  function inXR() { const sc = document.querySelector('a-scene'); return !!(sc && sc.is && sc.is('vr-mode')); }
  function hud(msg) { if (window.JFVR && JFVR.hud) JFVR.hud(msg); }

  async function tryUnlock(p, onFail, onOk) {
    if (busy) return; const v = normPass(p); if (!v) { if (onFail) onFail('Enter the passphrase.'); return; }
    busy = true; if (onFail) onFail('Checking…');
    const ok = await verify(v); busy = false;
    if (!ok) { if (onFail) onFail('That passphrase was not right. Try again.'); return false; }
    grant(v); hidePrompt(); hideVr(); if (onOk) onOk(); hud('Owner unlocked. You can enter the private areas.'); return true;
  }

  /* ---------- 2D / Quest browser overlay (also has an on-screen keyboard) ---------- */
  function hidePrompt() { const el = document.getElementById('fp-owner-prompt'); if (el) el.remove(); }
  function showPrompt() {
    if (unlocked()) { lock(); hud('Owner access locked.'); return; }
    if (inXR()) { showVr(); return; }
    hidePrompt();
    const wrap = document.createElement('div'); wrap.id = 'fp-owner-prompt'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-label', 'Owner unlock');
    wrap.innerHTML = '<style>#fp-owner-prompt{position:fixed;inset:0;z-index:10001;display:flex;align-items:center;justify-content:center;background:rgba(8,10,16,.8);font:18px/1.35 system-ui,sans-serif;color:#fff;padding:20px;-webkit-tap-highlight-color:transparent}' +
      '#fp-owner-prompt .box{background:rgba(20,20,26,.97);border:1px solid #c9a24a;border-radius:14px;padding:20px;width:min(460px,94vw);text-align:center}' +
      '#fp-owner-prompt h2{margin:0 0 8px;font-size:22px;color:#ffe9a8}#fp-owner-prompt p{margin:0 0 12px;font-size:16px}' +
      '#fp-owner-prompt .pw{width:100%;box-sizing:border-box;font:20px/1.3 system-ui,sans-serif;padding:14px 12px;border-radius:8px;border:1px solid #c9a24a;background:#111;color:#fff}' +
      '#fp-owner-prompt .row{display:flex;gap:8px;margin-top:12px}#fp-owner-prompt .row button{flex:1;min-height:44px;font:18px/1.2 system-ui,sans-serif;padding:12px;border-radius:8px;border:1px solid #c9a24a;font-weight:700}' +
      '#fp-owner-prompt .ok{background:#c9a24a;color:#1a1408}#fp-owner-prompt .no{background:#222;color:#ffe9a8}' +
      '#fp-owner-prompt .kb{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;margin-top:12px}' +
      '#fp-owner-prompt .kb b{flex:0 0 calc(9.5% - 4px);min-width:28px;min-height:42px;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;border:1px solid #8a7440;background:#2a2418;color:#ffe9a8;font:16px/1 system-ui,sans-serif;padding:0}' +
      '#fp-owner-prompt .kb b.wide{flex-basis:30%}</style>' +
      '<div class="box"><h2>Owner unlock</h2><p class="hint">Enter your passphrase to walk into the private areas. This stays saved on this device until you lock it.</p>' +
      '<input class="pw" type="text" inputmode="text" enterkeyhint="done" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">' +
      '<div class="kb" aria-hidden="true"></div><div class="row"><button type="button" class="ok">Unlock</button><button type="button" class="no">Cancel</button></div></div>';
    const inp = wrap.querySelector('.pw'), hint = wrap.querySelector('.hint'), kb = wrap.querySelector('.kb');
    const setFail = t => { hint.textContent = t; };
    const go = () => tryUnlock(inp.value, setFail);
    wrap.querySelector('.ok').onclick = go; wrap.querySelector('.no').onclick = hidePrompt;
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); go(); } });
    'QWERTYUIOPASDFGHJKLZXCVBNM'.split('').forEach(ch => {
      const b = document.createElement('b'); b.textContent = ch; b.onclick = () => { inp.value += ch.toLowerCase(); };
      kb.appendChild(b);
    });
    const sp = document.createElement('b'); sp.className = 'wide'; sp.textContent = 'space'; sp.onclick = () => { inp.value += ' '; }; kb.appendChild(sp);
    const bk = document.createElement('b'); bk.className = 'wide'; bk.textContent = '⌫'; bk.onclick = () => { inp.value = inp.value.slice(0, -1); }; kb.appendChild(bk);
    (document.body || document.documentElement).appendChild(wrap);
    setTimeout(() => { try { inp.focus(); inp.click(); } catch (e) {} }, 40);
  }

  /* ---------- in-headset keyboard (Quest) ---------- */
  function hideVr() {
    typed = '';
    if (!vrBox) return;
    try { if (vrBox.parentNode) vrBox.parentNode.removeChild(vrBox); } catch (e) {}
    vrBox = null;
  }
  function mkPlane(parent, id, label, color, w, h, x, y, z, fn) {
    const p = document.createElement('a-plane'); p.id = id; p.className = 'btn';
    p.setAttribute('width', w); p.setAttribute('height', h);
    p.setAttribute('position', x + ' ' + y + ' ' + z);
    p.setAttribute('material', 'shader:flat;color:' + color);
    const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center');
    t.setAttribute('color', '#111'); t.setAttribute('width', Math.max(w * 1.6, 1)); t.setAttribute('position', '0 0 0.01');
    p.appendChild(t); if (fn) p.addEventListener('click', ev => { ev.stopPropagation(); fn(); });
    parent.appendChild(p); return p;
  }
  function paintVr() {
    if (!vrBox) return;
    const t = vrBox.querySelector('#fpown-typed');
    if (t) t.setAttribute('value', typed ? typed.replace(/./g, '•') : '…');
    const h = vrBox.querySelector('#fpown-hint');
    if (h && h.getAttribute('value') === 'Checking…') return;
  }
  function showVr() {
    hideVr(); typed = '';
    const sc = document.querySelector('a-scene'); if (!sc) { showPrompt(); return; }
    const box = document.createElement('a-entity'); box.id = 'fp-owner-kb'; vrBox = box;
    const bg = document.createElement('a-plane'); bg.className = 'btn'; bg.dataset.blocker = '1';
    bg.setAttribute('width', 2.5); bg.setAttribute('height', 1.85);
    bg.setAttribute('position', '0 0 -0.04'); bg.setAttribute('material', 'shader:flat;color:#0b1d26;opacity:0.92;transparent:true');
    box.appendChild(bg);
    const title = document.createElement('a-text'); title.setAttribute('value', 'Owner unlock'); title.setAttribute('align', 'center');
    title.setAttribute('color', '#ffe9a8'); title.setAttribute('width', 3.2); title.setAttribute('position', '0 0.78 0'); box.appendChild(title);
    const hint = document.createElement('a-text'); hint.id = 'fpown-hint'; hint.setAttribute('value', 'Type your passphrase, then Unlock.');
    hint.setAttribute('align', 'center'); hint.setAttribute('color', '#fff'); hint.setAttribute('width', 2.8); hint.setAttribute('position', '0 0.62 0'); box.appendChild(hint);
    const shown = document.createElement('a-text'); shown.id = 'fpown-typed'; shown.setAttribute('value', '…');
    shown.setAttribute('align', 'center'); shown.setAttribute('color', '#c9a24a'); shown.setAttribute('width', 2.8); shown.setAttribute('position', '0 0.48 0'); box.appendChild(shown);
    const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
    rows.forEach((row, ri) => {
      const n = row.length, dx = 0.2, x0 = -((n - 1) / 2) * dx, y = 0.28 - ri * 0.22;
      for (let i = 0; i < n; i++) {
        const ch = row[i];
        mkPlane(box, 'fpown-k-' + ch, ch, '#e6d2a0', 0.18, 0.18, x0 + i * dx, y, 0, () => { typed += ch.toLowerCase(); paintVr(); });
      }
    });
    mkPlane(box, 'fpown-sp', 'space', '#d4c4a0', 0.7, 0.18, -0.55, -0.4, 0, () => { typed += ' '; paintVr(); });
    mkPlane(box, 'fpown-bk', '⌫', '#d4c4a0', 0.4, 0.18, 0.15, -0.4, 0, () => { typed = typed.slice(0, -1); paintVr(); });
    mkPlane(box, 'fpown-ok', 'Unlock', '#c9a24a', 0.55, 0.2, 0.7, -0.4, 0, () => {
      const h = document.querySelector('#fpown-hint'); if (h) h.setAttribute('value', 'Checking…');
      tryUnlock(typed, msg => { const el = document.querySelector('#fpown-hint'); if (el) el.setAttribute('value', msg); }, () => {});
    });
    mkPlane(box, 'fpown-no', 'Cancel', '#888', 0.5, 0.18, 0, -0.68, 0, hideVr);
    sc.appendChild(box);
    const place = () => { if (window.JFVR && JFVR.placeInFront) JFVR.placeInFront(box, 1.55, -0.05); };
    setTimeout(place, 50);
    setTimeout(() => document.querySelectorAll('[raycaster]').forEach(r => r.components.raycaster && r.components.raycaster.refreshObjects()), 80);
  }

  /* ---------- menu buttons ---------- */
  function labelBtns() {
    const on = unlocked();
    const a = document.getElementById('fpownerbtn'); if (a) a.textContent = on ? 'Lock owner access' : 'Unlock as owner';
    const v = document.getElementById('fpownervr'), tx = v && v.querySelector('a-text');
    if (tx) tx.setAttribute('value', on ? 'Lock owner access' : 'Unlock as owner');
  }
  function onClick(ev) { if (ev) ev.stopPropagation(); if (unlocked()) { lock(); hud('Owner access locked.'); } else showPrompt(); }
  function menu2D() {
    const ui = document.getElementById('ui'); if (!ui || document.getElementById('fpownerbtn')) { labelBtns(); return; }
    const inbox = document.getElementById('jf-inbox') || ui;
    const b = document.createElement('button'); b.id = 'fpownerbtn'; b.type = 'button'; b.style.background = '#ffd9a0';
    b.addEventListener('click', onClick); inbox.appendChild(b); labelBtns();
  }
  function menuVR() {
    const bar = document.getElementById('vrbar'); if (!bar || document.getElementById('fpownervr')) { labelBtns(); return; }
    const p = document.createElement('a-plane'); p.id = 'fpownervr'; p.className = 'btn';
    p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#ffd9a0');
    const t = document.createElement('a-text'); t.setAttribute('value', 'Unlock as owner'); t.setAttribute('align', 'center');
    t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005');
    p.appendChild(t); p.addEventListener('click', onClick); bar.appendChild(p); labelBtns();
  }
  function menus() { menu2D(); menuVR(); }
  function boot() {
    restore(); menus();
    const sc = document.querySelector('a-scene');
    if (sc) { sc.addEventListener('enter-vr', () => { menus(); }); sc.addEventListener('exit-vr', hideVr); }
  }

  API.verify = verify; API.unlock = async p => !!(await tryUnlock(p)); API.lock = lock;
  API.unlocked = unlocked; API.prompt = showPrompt; API.version = 1;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  setInterval(menus, 3000);
  restore();
})();
