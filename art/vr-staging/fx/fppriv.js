/* Owner-only content loader (public). The private areas' builders ship only as ciphertext in fx/private.enc
   (AES-256-GCM; key = PBKDF2-SHA-256 of the owner passphrase, salt + iterations in the file). Visitors never fetch it.
   After the owner pass: derive the key in this browser, cache the raw key in localStorage 'fp.okey' (cleared by Lock),
   decrypt and run the bundle before the palace and the private areas are built. A fresh unlock reloads the page once so
   everything builds in the normal order. window.FP_PRIV_WAIT resolves when this is settled (palais-boot waits on it). */
(function () {
  'use strict';
  const ME = (document.currentScript && document.currentScript.src) || '/art/vr-staging/fx/fppriv.js', KC = 'fp.okey';
  const SRC = new URL('private.enc?v=1', ME).href;   // next to this file (vr-staging/fx or vr/fx)
  const API = window.FP_PRIV = {loaded: false, error: null, version: 1};
  const ls = {get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} }};
  const hexBuf = h => { const a = new Uint8Array(h.length / 2); for (let i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; };
  const bufHex = b => Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  const b64Buf = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const norm = s => String(s || '').replace(/[\u2018\u2019\u201A\u201B]/g, "'").replace(/[\u201C\u201D\u201E]/g, '"').replace(/[\u00A0\u202F\u2007\u2009\u200A\s]+/g, ' ').trim().toLowerCase();
  const owner = () => ls.get('fp.owner') === '1';
  let meta = null, rawKey = null; const blobs = {};
  async function getMeta() { if (meta) return meta; const r = await fetch(SRC, {cache: 'no-cache'}); if (!r.ok) throw new Error('private bundle ' + r.status); return (meta = await r.json()); }
  async function derive(pass, m) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(norm(pass)), 'PBKDF2', false, ['deriveBits']);
    return bufHex(await crypto.subtle.deriveBits({name: 'PBKDF2', salt: hexBuf(m.salt), iterations: m.iter, hash: 'SHA-256'}, k, 256)); }
  async function open(m, rawHex) {
    const key = await crypto.subtle.importKey('raw', hexBuf(rawHex), {name: 'AES-GCM'}, false, ['decrypt']);
    return new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: hexBuf(m.iv)}, key, b64Buf(m.ct))); }
  async function keyFor(m, pass) {   // cached key for this salt, else derive from the passphrase given (or the one the owner pass saved)
    try { const c = JSON.parse(ls.get(KC) || 'null'); if (c && c.s === m.salt && c.k) return c.k; } catch (e) {}
    const p = pass || ls.get('fpc.pass'); if (!p) return null; const k = await derive(p, m); ls.set(KC, JSON.stringify({s: m.salt, k})); return k; }
  function run(src) { const s = document.createElement('script'); s.textContent = src + '\n//# sourceURL=fp-private.js'; document.head.appendChild(s); s.remove(); }
  const domReady = () => new Promise(r => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r, {once: true}) : r());
  async function boot() {
    if (!owner() || !window.crypto || !crypto.subtle) return false;
    const m = await getMeta(), k = await keyFor(m); if (!k) return false;
    let src; try { src = await open(m, k); rawKey = k; } catch (e) { ls.del(KC); throw new Error('owner key did not open the private bundle'); }
    await domReady(); run(src); API.loaded = true; return true; }
  const wait = boot().catch(e => { API.error = String(e && e.message || e); console.warn('[fppriv]', API.error); return false; });
  window.FP_PRIV_WAIT = Promise.race([wait, new Promise(r => setTimeout(() => r(false), 20000))]);
  /* called by the owner pass on a fresh unlock (with the typed passphrase) and on Lock */
  API.unlocked = async function (pass) {
    if (API.loaded) return true;
    try { const m = await getMeta(), k = await keyFor(m, pass); if (!k) return false; await open(m, k); }
    catch (e) { ls.del(KC); API.error = 'unlock: ' + (e && e.message || e); return false; }
    if (window.JFVR && JFVR.hud) JFVR.hud('Opening private areas…'); setTimeout(() => location.reload(), 600); return true; };
  /* owner-only binary assets (avatars): src URL -> decrypted blob URL; anything not in the owner manifest is returned unchanged */
  API.assetURL = function (src) {
    const A = window.FP_PRIV_ASSETS, f = String(src || '').split('?')[0].split('/').pop();
    if (!API.loaded || !rawKey || !A || !A[f]) return Promise.resolve(src);
    return blobs[f] || (blobs[f] = (async () => {
      const b = new Uint8Array(await (await fetch(A[f])).arrayBuffer());
      const key = await crypto.subtle.importKey('raw', hexBuf(rawKey), {name: 'AES-GCM'}, false, ['decrypt']);
      const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: b.subarray(0, 12)}, key, b.subarray(12));
      return URL.createObjectURL(new Blob([pt], {type: /\.glb$/i.test(f) ? 'model/gltf-binary' : 'application/octet-stream'}));
    })().catch(e => { delete blobs[f]; console.warn('[fppriv] asset', e); return src; }));
  };
  API.locked = function () { ls.del(KC); if (API.loaded) setTimeout(() => location.reload(), 400); };
})();
