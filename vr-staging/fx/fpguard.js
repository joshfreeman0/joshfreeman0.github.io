/* Private-area guard (public). Visitors are kept out of the owner-only areas; nothing about what is inside lives here.
   The areas' content is in fx/private.enc (AES-GCM), decrypted by fx/fppriv.js only after the owner pass.
   API (unchanged for other modules): window.FP_PRIVATE = {zones, isPrivate(x, z), isOwner()}, window.FP_PRIVATE_ZONES.
   Owner: window.FP_OWNER === true, an admin/owner FPA account, or the owner pass (FP_OWNER_PASS.unlocked()). */
(function () {
  'use strict';
  const PRIV = window.FP_PRIVATE = window.FP_PRIVATE || {};
  const ZONES = PRIV.zones = window.FP_PRIVATE_ZONES = window.FP_PRIVATE_ZONES || [];
  /* Keep-out outlines in world metres (x, z). Neutral ids on purpose. */
  const AREAS = [
    {id: 'private-1', poly: [[-850, 675], [-740, 662], [-700, 662], [-670, 675], [-640, 700], [-616, 718], [-540, 758], [-500, 785], [-470, 800], [-545, 1008], [-560, 1040], [-640, 1140], [-700, 1155], [-800, 1154], [-850, 1150]]},
    {id: 'private-2', poly: [[1092.2, 58.7], [1063.8, 58.7], [1063.8, 96], [971.8, 96], [971.8, 120.3], [1063.8, 120.3], [1063.8, 127.4], [1092.2, 127.4]]}
  ];
  AREAS.forEach(a => { const xs = a.poly.map(p => p[0]), zs = a.poly.map(p => p[1]);
    a.x0 = Math.min.apply(null, xs); a.x1 = Math.max.apply(null, xs); a.z0 = Math.min.apply(null, zs); a.z1 = Math.max.apply(null, zs); addZone(a); });

  const OWNER_EMAILS = ['josh@joshfreeman.org'];
  function accountOwner() {
    const me = window.FPA && FPA.me; if (!me) return false;
    if (me.admin === true || me.is_admin === true || me.owner === true) return true;
    const role = String(me.role || '').toLowerCase(); if (role === 'admin' || role === 'owner') return true;
    return OWNER_EMAILS.indexOf(String(me.email || me.verified_email || me.mail || '').trim().toLowerCase()) >= 0;
  }
  function passOwner() { try { return !!(window.FP_OWNER_PASS && typeof FP_OWNER_PASS.unlocked === 'function' && FP_OWNER_PASS.unlocked()); } catch (e) { return false; } }
  function isOwner() { return window.FP_OWNER === true || accountOwner() || passOwner(); }
  function inPoly(pts, x, z) { let n = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-12) + xi) n = !n; }
    return n; }
  function inZone(q, x, z) { return q.poly ? inPoly(q.poly, x, z) : (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1); }
  function isPrivate(x, z) { for (let i = 0; i < ZONES.length; i++) if (inZone(ZONES[i], x, z)) return ZONES[i]; return null; }
  function addZone(q) { for (let i = 0; i < ZONES.length; i++) if (ZONES[i].id === q.id) { ZONES[i] = q; return q; } ZONES.push(q); return q; }
  function nearestOut(x, z, q) {
    if (q.poly && q.poly.length > 2) { const pts = q.poly; let best = 1e9, px = x, pz = z, nx = 0, nz = 1;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const ax = pts[j][0], az = pts[j][1], ex = pts[i][0] - ax, ez = pts[i][1] - az, L2 = ex * ex + ez * ez || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)), qx = ax + ex * t, qz = az + ez * t, d = Math.hypot(x - qx, z - qz), L = Math.sqrt(L2);
        if (d < best) { best = d; px = qx; pz = qz; nx = ez / L; nz = -ex / L; } }
      if (inPoly(pts, px + nx * 2, pz + nz * 2)) { nx = -nx; nz = -nz; } return {x: px + nx * 1.2, z: pz + nz * 1.2}; }
    const dl = x - q.x0, dr = q.x1 - x, dt = z - q.z0, db = q.z1 - z, m = Math.min(dl, dr, dt, db), pad = 0.8;
    if (m === dl) return {x: q.x0 - pad, z}; if (m === dr) return {x: q.x1 + pad, z}; if (m === dt) return {x, z: q.z0 - pad}; return {x, z: q.z1 + pad}; }
  function eject() {
    if (isOwner() || !window.W3D || !W3D.teleportTo) return; const rig = document.querySelector('#rig'); if (!rig || !rig.object3D) return;
    const p = rig.object3D.position, hit = isPrivate(p.x, p.z); if (!hit) return; const o = nearestOut(p.x, p.z, hit);
    const y = (W3D.groundAt && W3D.groundAt(o.x, o.z, p.y)) || p.y; W3D._fpPrivSkip = true; W3D.teleportTo(o.x, y, o.z); W3D._fpPrivSkip = false; }
  function wire() {   // same flags the older module used, so nothing hooks twice
    if (!window.W3D) return; W3D.bHooks = W3D.bHooks || [];
    if (!W3D.bHooks._fpPriv) { const h = (x, z) => (!PRIV.isOwner() && !!PRIV.isPrivate(x, z)); h._fpPriv = true; W3D.bHooks._fpPriv = true; W3D.bHooks.push(h); }
    if (W3D.teleportTo && !W3D.teleportTo._fpPriv) { const prev = W3D.teleportTo;
      W3D.teleportTo = function (x, y, z, yaw) { if (!W3D._fpPrivSkip && !PRIV.isOwner()) { const hit = PRIV.isPrivate(x, z); if (hit) { const o = nearestOut(x, z, hit); x = o.x; z = o.z; y = undefined; } } return prev.call(this, x, y, z, yaw); };
      W3D.teleportTo._fpPriv = true; } }
  PRIV.isPrivate = isPrivate; PRIV.isOwner = isOwner; PRIV.addZone = addZone; PRIV.guard = 1;
  wire(); setInterval(() => { wire(); eject(); }, 200);
})();
