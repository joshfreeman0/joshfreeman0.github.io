/* Fowling Pond guide: guest session helper (staging, guest-safeguards v1).
   Visitors pass Cloudflare Turnstile once, get a short-lived session from the Worker, and send it as X-FP-Guest.
   An optional invite code (from Josh) raises the daily allowance. Owner (passphrase) traffic never needs this.
   Usage: const g = guestSession({worker, sitekey, mountEl}); await g.fetch('/chat', body) -> {status, data} */
export function guestSession({ worker, sitekey, mountEl, onStatus }) {
  const say = t => { try { onStatus && onStatus(t); } catch (e) {} };
  let widgetId = null, session = sessionStorage.getItem('fpg.session') || '';
  const invite = () => (localStorage.getItem('fpg.invite') || '').trim();
  function loadTs() {
    if (window.turnstile) return Promise.resolve();
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true; s.onload = res; s.onerror = () => rej(new Error('turnstile load')); document.head.appendChild(s); });
  }
  async function tsToken() {
    await loadTs();
    return new Promise((res, rej) => {
      const opts = { sitekey, callback: t => res(t), 'error-callback': () => rej(new Error('turnstile error')), 'expired-callback': () => {}, 'before-interactive-callback': () => say('Tick the box to show you are a person, then your message goes through.'), appearance: 'interaction-only' };
      if (widgetId !== null) { try { window.turnstile.remove(widgetId); } catch (e) {} }
      widgetId = window.turnstile.render(mountEl, opts);
    });
  }
  async function start() {
    say('Checking you are not a bot...');
    const t = await tsToken();
    const r = await fetch(worker + '/guest/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ turnstile: t, invite: invite() || undefined }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { if (d.error === 'invite') { localStorage.removeItem('fpg.invite'); say(d.why || 'That invite code did not work.'); return start(); } throw new Error(d.why || d.error || 'session failed'); }
    session = d.session; sessionStorage.setItem('fpg.session', session);
    say(d.invite ? 'Invite code accepted' + (d.invite.label ? ' (' + d.invite.label + ')' : '') + ': up to ' + d.invite.perDay + ' messages a day.' : 'Visitor mode: a few free messages a day.');
    return d;
  }
  async function call(path, body, retried) {
    if (!session) await start();
    const r = await fetch(worker + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-FP-Guest': session }, body: JSON.stringify(body) });
    const ct = r.headers.get('content-type') || '';
    const data = /json/.test(ct) ? await r.json().catch(() => ({})) : r;
    if (r.status === 401 && data.error === 'guest-session' && !retried) { session = ''; sessionStorage.removeItem('fpg.session'); return call(path, body, true); }
    if (r.status === 403 && data.error === 'invite-revoked') { localStorage.removeItem('fpg.invite'); session = ''; sessionStorage.removeItem('fpg.session'); }
    return { status: r.status, data };
  }
  return {
    fetch: call, start,
    setInvite(code) { code = String(code || '').trim(); if (code) localStorage.setItem('fpg.invite', code); else localStorage.removeItem('fpg.invite'); session = ''; sessionStorage.removeItem('fpg.session'); },
    invite,
  };
}
