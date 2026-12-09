/* Fowling Pond cache: cache-first for versioned files (?v=...) and the pinned A-Frame build, network for everything else.
   A newer ?v= replaces the older copy of the same file, so the cache never grows past one copy per file. */
const CACHE = 'fp-live-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fp-live-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
function cacheable(u) {
  if (u.origin === self.location.origin) {
    if (!/[?&]v=/.test(u.search) || /[?&](nocache|t)=/.test(u.search)) return false;
    if (/\.(html?)$|\/$/.test(u.pathname) || /\/priv\/|\.enc$|\/api\//.test(u.pathname)) return false;
    return true;
  }
  return u.host === 'aframe.io' && /^\/releases\/\d/.test(u.pathname);
}
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || q.mode === 'navigate' || q.destination === 'document' || q.headers.has('range')) return;
  let u; try { u = new URL(q.url); } catch (x) { return; } if (!cacheable(u)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(q, {ignoreVary: true}).then(hit => hit || fetch(q).then(res => {
    if (res && res.ok && res.type !== 'opaque') { const copy = res.clone();
      c.keys().then(ks => Promise.all(ks.filter(k => { const ku = new URL(k.url); return ku.origin === u.origin && ku.pathname === u.pathname && k.url !== q.url; }).map(k => c.delete(k)))).then(() => c.put(q, copy)).catch(() => {}); }
    return res; }))));
});
