/* Palais de l'Étang du Roi - the family lives here: private wing zones, spawns exposed through FP_HOME / FP_HOUSE (same shapes), and the old
   house + cottages relabelled "Logis des Hôtes" (guest lodgings) once the palace zones are verified. Staging only. Uses B's FP_PRIVATE API. */
(function () {
  'use strict';
  const P = window.FP_PALAIS; if (!P || !P.register) return; const W3D = window.W3D = window.W3D || {}, {X, Z, Y0} = P;
  const F = [0.3, 8.6, 19.2];
  const LP = [[-0.2, 58.7], [28.2, 58.7], [28.2, 96], [120.2, 96], [120.2, 120.3], [28.2, 120.3], [28.2, 127.4], [-0.2, 127.4]].map(([a, b]) => [X(a), Z(b)]);   // one L-shaped zone: wing + forward wing (south of the cour)
  const ZONES = [{id: 'palais-famille', kind: 'palace-family', poly: LP, x0: Math.min.apply(null, LP.map(p => p[0])), x1: Math.max.apply(null, LP.map(p => p[0])), z0: Math.min.apply(null, LP.map(p => p[1])), z1: Math.max.apply(null, LP.map(p => p[1]))}];
  P.privateZones = ZONES;
  const pt = (a, b, lv, yaw) => ({position: [+X(a).toFixed(2), +(Y0 + F[lv]).toFixed(2), +Z(b).toFixed(2)], rotationY: yaw});
  function roman(n) { const m = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of m) while (n >= v) { s += r; n -= v; } return s; }
  function spawns() {
    const S = {porch: {position: [+X(32).toFixed(2), +Y0.toFixed(2), Z(78)], rotationY: -90}, wife: pt(6 + 26.6 + 0.1, 108, 0, 180), kids: [pt(14, 101, 1, 180), pt(14, 108.3, 1, 180), pt(14, 115.6, 1, 180)], yard: pt(14, 70, 0, 180), play: pt(14, 119, 0, 0), kitchen: pt(14, 105, 0, 90), living: pt(14, 90, 0, 90)};
    const wives = [], kids = [], rm = P.rooms || [];
    for (let k = 1; k <= 16; k++) { const r = rm.find(q => q.id === 'apt' + k); if (r) wives.push(Object.assign({id: 'wife-' + k, name: "Épouse " + roman(k), room: r.id}, pt((r.a0 + r.a1) / 2, (r.b0 + r.b1) / 2 - 1.5, r.lv, 180))); }
    rm.filter(q => /^(kid\d|kk\d)$/.test(q.id)).forEach((r, i) => kids.push(Object.assign({id: 'kid-' + (i + 1), name: r.name, room: r.id}, pt((r.a0 + r.a1) / 2, (r.b0 + r.b1) / 2, r.lv, 90))));
    const jo = rm.find(q => q.id === 'josh'), jb = rm.find(q => q.id === 'joshB');
    S.wives = wives; S.kidRooms = kids; S.josh = pt(14, 68, 1, 180); S.joshBedroom = pt(14, 88, 1, 180); S.famHall = pt(14, 66, 0, 180); return S;
  }
  const bounds = () => ({x0: X(26.6), x1: X(1.4), z0: Z(58.6), z1: Z(126.6)}), porch = () => ({x0: X(34), x1: X(28), z0: Z(70), z1: Z(86)});
  function houseRooms() { const R = P.rooms || []; return R.filter(r => r.priv).map(r => ({id: r.id, name: r.name, box: {x0: +X(r.a1).toFixed(2), x1: +X(r.a0).toFixed(2), z0: +Z(r.b0).toFixed(2), z1: +Z(r.b1).toFixed(2)}, floorY: +(Y0 + F[r.lv]).toFixed(2), level: r.lv})); }
  P.register('family', 60, function () {
    window.FP_PRIVATE_ZONES = window.FP_PRIVATE_ZONES || []; const priv = window.FP_PRIVATE = window.FP_PRIVATE || {zones: window.FP_PRIVATE_ZONES};
    ZONES.forEach(z => { const zz = window.FP_PRIVATE_ZONES; let done = false; for (let i = 0; i < zz.length; i++) if (zz[i].id === z.id) { zz[i] = z; done = true; } if (!done) zz.push(z); });
    // spawns / bounds / rooms with FP_HOME + FP_HOUSE shapes
    const sp = spawns(), H = window.FP_HOME = window.FP_HOME || {ready: false};
    const palace = {spawns: sp, bounds: bounds(), porchBounds: porch(), site: {x: X(14), y: Y0, z: Z(90), floorY: +(Y0 + F[0]).toFixed(2), side: "Palais de l'Étang du Roi, aile de la famille (private, owner only)", year: 2037, id: 'palais'}};
    const groups = {}, rooms = houseRooms();
    rooms.forEach(r => { const g = new THREE.Group(); g.name = 'palais-room-' + r.id; g.position.set((r.box.x0 + r.box.x1) / 2, r.floorY, (r.box.z0 + r.box.z1) / 2); g.userData.palais = 1; groups[r.id] = g; if (P.interiorGroup) P.interiorGroup.add(g); });
    const house = {floors: 3, rooms, origin: {x: X(14), y: Y0, z: Z(90)}, Y2: +(Y0 + F[1]).toFixed(3), version: 1, year: 2037, site: 'palais',
      addFurniture(roomId, el) { const g = groups[roomId]; if (!g || !el) return false; if (el.parent) el.parent.remove(el); g.add(el); return true; }};   // el positioned relative to the room centre on its floor
    P.home = palace; P.house = house; H.palace = palace; (window.FP_HOUSE = window.FP_HOUSE || {}).palace = house;
    H.useSite = function (name) { if (name === 'palace') { if (!H.legacy) H.legacy = {spawns: H.spawns, bounds: H.bounds, porchBounds: H.porchBounds, site: H.site, house: window.FP_HOUSE && Object.assign({}, window.FP_HOUSE)}; H.spawns = palace.spawns; H.bounds = palace.bounds; H.porchBounds = palace.porchBounds; H.site = palace.site; H.active = 'palace'; }
      else if (H.legacy) { H.spawns = H.legacy.spawns; H.bounds = H.legacy.bounds; H.porchBounds = H.legacy.porchBounds; H.site = H.legacy.site; H.active = 'legacy'; } return H.active; };
    P.verifyPrivacy = verify;
    // companions pinned to the palace wing: the same api the house uses (FP_COMPANION.setHome), only when palace is the active site
    P.status.privacy = verify();
  });
  /* verification: visitor path (isPrivate truthy where family/kids are; falsy on the public side), owner path (isOwner true => hooks skip). */
  function verify() {
    const pr = window.FP_PRIVATE; if (!pr || !pr.isPrivate) return {ok: false, why: 'FP_PRIVATE missing'};
    const out = {visitorBlocked: [], visitorOpen: [], ownerOk: null}; const must = [], open = [];
    (P.rooms || []).forEach(r => { const a = (r.a0 + r.a1) / 2, b = (r.b0 + r.b1) / 2; (r.priv ? must : open).push([r.id, X(a), Z(b)]); });
    must.forEach(([id, x, z]) => { if (!pr.isPrivate(x, z)) out.visitorOpen.push(id); }); open.forEach(([id, x, z]) => { if (pr.isPrivate(x, z)) out.visitorBlocked.push(id); });
    const was = window.FP_OWNER; window.FP_OWNER = true; out.ownerOk = !!pr.isOwner(); window.FP_OWNER = was;
    out.ok = !out.visitorOpen.length && !out.visitorBlocked.length && out.ownerOk; out.n = {private: must.length, public: open.length}; return out; }
  /* guest lodgings: the old family house + cottages become "Logis des Hôtes" once the palace wing is verified private */
  const LODGE = z => z && (z.id === 'house' || z.id === 'grounds' || /^cottage-/.test(z.id || ''));
  P.register('lodging', 95, function () {
    if (/[?&]lodging=0\b/.test(location.search)) { P.status.lodging = 'off (?lodging=0)'; return; }
    const v = P.status.privacy || verify(); if (!v.ok) { P.status.lodging = 'NOT lifted: privacy check failed ' + JSON.stringify(v).slice(0, 200); return; }
    const zz = window.FP_PRIVATE_ZONES, lifted = []; for (let i = zz.length - 1; i >= 0; i--) if (LODGE(zz[i])) lifted.push(zz.splice(i, 1)[0].id);
    const push = zz.push; if (!zz._palaisPush) { zz._palaisPush = 1; zz.push = function () { return push.apply(this, Array.prototype.filter.call(arguments, z => !LODGE(z))); }; }
    const priv = window.FP_PRIVATE; P.lodging = {lifted, ts: Date.now()}; P.status.lodging = 'lifted ' + lifted.length + ' zone(s): ' + lifted.join(','); signs(); });
  function signs() {
    const sites = []; let tries = 0; const go = () => { const C = window.FP_COMPOUND, Hm = window.FP_HOME;
      const list = []; if (C && C.cottages) C.cottages.forEach(c => list.push([c.x, c.z, 'cottage ' + c.id])); const hs = Hm && Hm.legacy ? Hm.legacy.site : (Hm && Hm.site && Hm.site.id !== 'palais' ? Hm.site : null); if (hs) list.push([hs.x, hs.z, 'house']);
      if (!list.length && tries++ < 60) return setTimeout(go, 2000); if (P._signs) return; P._signs = 1;
      const K = P.Kit(); const g = new THREE.Group(); g.name = 'palais-logis-signs'; g.userData.palais = 1;
      list.forEach(([x, z], i) => { const y = W3D.terrainH(x, z); const m = P.label(["Logis des Hôtes", "Palais de l'Étang du Roi"], 3.2, 1.1, {bg: 'rgba(36,32,26,0.94)', color: '#e6c25c'}); m.position.set(x, y + 2.6, z - 6); g.add(m); K.cyl('wood', 0xffffff, x - 1.4, y + 1.2, z - 6.1, 0.06, 0.06, 2.4, 6); K.cyl('wood', 0xffffff, x + 1.4, y + 1.2, z - 6.1, 0.06, 0.06, 2.4, 6); });
      g.add(K.build('logis-posts')); W3D.root.add(g); P.status.lodgingSigns = list.length; };
    go(); }
})();
