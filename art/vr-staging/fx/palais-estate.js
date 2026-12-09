/* Palais de l'Étang du Roi - estate: Windsor ward (Round Tower keep on a motte, curtain walls, gatehouse, St George's-style chapel),
   French Gothic church (Chartres/Reims spirit), the temple terrace (Vestal temple + Vestal house cloned from the live world, plus a new
   Egyptian pylon temple). Staging only; procedural; merged kits; far-culled. */
(function () {
  'use strict';
  const P = window.FP_PALAIS; if (!P || !P.register) return; const W3D = window.W3D = window.W3D || {}, LITE = !!window.JFVR_LITE, {X, Z, Y0} = P;
  const GO = 0xd9b24c, ST = 0xefe8d8, KS = 0xcdbf9f;
  const th = (a, b) => W3D.terrainH(X(a), Z(b));
  const AB = (K, key, col, a0, a1, b0, b1, y0, y1) => K.wbox(key, col, X(Math.max(a0, a1)), X(Math.min(a0, a1)), y0, y1, Z(Math.min(b0, b1)), Z(Math.max(b0, b1)));
  const CW = (a0, a1, b0, b1, y0, y1) => P.wall(X(a1), X(a0), Z(b0), Z(b1), y0, y1);
  function gable(K, key, col, a0, a1, b0, b1, yb, h, alongA) { const sh = new THREE.Shape(); const w = alongA ? (b1 - b0) : (a1 - a0), L = alongA ? (a1 - a0) : (b1 - b0); sh.moveTo(-w / 2 - 0.5, 0); sh.lineTo(w / 2 + 0.5, 0); sh.lineTo(0, h); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth: L, bevelEnabled: false}); if (alongA) K.add(key, g, col, X(a1), yb, (Z(b0) + Z(b1)) / 2, 0, Math.PI / 2, 0); else K.add(key, g, col, X((a0 + a1) / 2), yb, Z(b0), 0, 0, 0); }
  function crenel(K, col, a0, b0, a1, b1, y, step) { const L = Math.hypot(a1 - a0, b1 - b0), n = Math.max(2, Math.floor(L / (step || 1.7))); for (let i = 0; i < n; i += 2) { const t = (i + 0.5) / n; K.box('rust', col, X(a0 + (a1 - a0) * t), y + 0.45, Z(b0 + (b1 - b0) * t), a1 === a0 ? 2.5 : 0.9, 0.9, b1 === b0 ? 2.5 : 0.9); } }
  function wallRun(K, a0, b0, a1, b1, thick, h, gaps) { const L = Math.hypot(a1 - a0, b1 - b0), n = Math.max(1, Math.round(L / 4)); const alongA = b0 === b1;
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, ma = a0 + (a1 - a0) * (t0 + t1) / 2, mb = b0 + (b1 - b0) * (t0 + t1) / 2; if (gaps && gaps.some(g => Math.abs((alongA ? ma : mb) - g[0]) < g[1])) continue;
      const y = th(ma, mb), A0 = alongA ? a0 + (a1 - a0) * t0 : ma - thick / 2, A1 = alongA ? a0 + (a1 - a0) * t1 : ma + thick / 2, B0 = alongA ? mb - thick / 2 : b0 + (b1 - b0) * t0, B1 = alongA ? mb + thick / 2 : b0 + (b1 - b0) * t1;
      AB(K, 'rust', KS, A0, A1, B0, B1, y - 2.5, y + h); CW(A0, A1, B0, B1, y - 2.5, y + h);
      const m = (i % 2) ? 0.0 : 1; if (m) { /* merlon on both faces */ } crenelSeg(K, A0, A1, B0, B1, y + h, alongA); } }
  function crenelSeg(K, A0, A1, B0, B1, y, alongA) { const L = alongA ? A1 - A0 : B1 - B0, n = Math.max(2, Math.round(L / 1.6)); for (let i = 0; i < n; i += 2) { const t = (i + 0.5) / n; if (alongA) { const a = A0 + (A1 - A0) * t; AB(K, 'rust', KS, a - 0.4, a + 0.4, B0, B1, y, y + 0.95); } else { const b = B0 + (B1 - B0) * t; AB(K, 'rust', KS, A0, A1, b - 0.4, b + 0.4, y, y + 0.95); } } }
  function tower(K, a, b, r, h, cap) { const y = th(a, b), x = X(a), z = Z(b); K.cyl('rust', KS, x, y + (h - 3) / 2, z, r, r + 0.5, h + 3, LITE ? 12 : 20); K.cyl('rust', 0xbfb292, x, y + h + 0.3, z, r + 0.9, r + 0.9, 0.6, LITE ? 12 : 20);
    const n = LITE ? 8 : 12; for (let i = 0; i < n; i++) { const an = i / n * 6.283; K.box('rust', KS, x + Math.cos(an) * (r + 0.55), y + h + 1.2, z + Math.sin(an) * (r + 0.55), 0.9, 1.0, 1.1, -an); }
    if (cap) { K.add('slate', new THREE.ConeGeometry(r + 0.4, r * 1.4, LITE ? 12 : 20), 0xffffff, x, y + h + 0.6 + r * 0.7, z); }
    for (let k = 0; k < 3; k++) K.box('glass', 0xffffff, x - r * 0.98, y + h * (0.35 + k * 0.22), z, 0.2, 1.4, 0.5);   // arrow slits (facing the pond side)
    CW(a - r, a + r, b - r, b + r, y - 2, y + h); }
  function lancet(K, key, side, u, y0, y1, w, off) { /* a pointed-arch window on a wall: side = {ax:'a'|'b', c, n}; flat coloured pane + pointed top */
    const g = new THREE.Shape(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.lineTo(w / 2, y1 - y0 - w * 0.6); g.quadraticCurveTo(w / 2, y1 - y0 - w * 0.1, 0, y1 - y0); g.quadraticCurveTo(-w / 2, y1 - y0 - w * 0.1, -w / 2, y1 - y0 - w * 0.6); g.closePath(); const geo = new THREE.ShapeGeometry(g);
    if (side.ax === 'a') K.add(key, geo, 0xffffff, X(side.c + side.n * off), y0, Z(u), 0, side.n > 0 ? -Math.PI / 2 : Math.PI / 2, 0); else K.add(key, geo, 0xffffff, X(u), y0, Z(side.c + side.n * off), 0, side.n > 0 ? 0 : Math.PI, 0); }
  const GL = ['glr', 'glb', 'gly', 'glg', 'glb', 'glr', 'glp', 'gly'];

  /* ======================= Windsor ward ======================= */
  P.register('windsor', 50, function () {
    const K = P.Kit(), g = new THREE.Group(); g.name = 'palais-windsor'; g.userData.palais = 1; const A0 = 14, A1 = 106, B0 = -212, B1 = -152;
    // ward floor: gravel + lawn
    const yw = th(60, -182); // keep-mound top is higher; ward ground follows terrain
    wallRun(K, A0, B0, A1, B0, 2.4, 9, null); wallRun(K, A0, B1, A1, B1, 2.4, 9, [[60, 4]]); wallRun(K, A0, B0, A0, B1, 2.4, 9, null); wallRun(K, A1, B0, A1, B1, 2.4, 9, null);
    [[A0, B0], [A1, B0], [A0, B1], [A1, B1]].forEach(([a, b]) => tower(K, a, b, 5.5, 14, true)); [[60, B0], [A0, -182], [A1, -182], [34, B1], [86, B1]].forEach(([a, b]) => tower(K, a, b, 4.2, 12, false));
    // gatehouse (south wall, facing the palace): two drum towers, arch lintel, portcullis
    tower(K, 53.5, B1, 5.2, 16, true); tower(K, 66.5, B1, 5.2, 16, true); const gy = th(60, B1);
    AB(K, 'rust', KS, 53.5, 66.5, B1 - 1.4, B1 + 1.4, gy + 6.4, gy + 12.5); crenelSeg(K, 53.5, 66.5, B1 - 1.4, B1 + 1.4, gy + 12.5, true); CW(53.5, 66.5, B1 - 1.4, B1 + 1.4, gy + 6.4, gy + 12.5);
    for (let i = 0; i < 9; i++) K.box('glass', 0xffffff, X(57.7 + i * 0.58), gy + 5.4, Z(B1), 0.1, 2.0, 0.1);
    { const s = P.label(["WINDSOR WARD", "Tour Ronde · Chapelle Saint-Georges"], 6, 1.2, {bg: 'rgba(30,30,34,0.92)', color: '#e6c25c'}); s.rotation.y = Math.PI / 2; s.position.set(X(60), gy + 4.8, Z(B1 + 5.5)); s.rotation.y = Math.PI / 2; g.add(s); }
    // Round Tower on the motte
    { const tcx = 60, tcb = -182, ty = th(tcx, tcb), r = 10.5, x = X(tcx), z = Z(tcb);
      K.cyl('rust', KS, x, ty + 8, z, r + 1.2, r + 3, 20, LITE ? 20 : 32);                       // revetment shell
      K.cyl('rust', 0xd2c7ab, x, ty + 20, z, r, r + 0.7, 16, LITE ? 20 : 32);                    // upper tower
      K.cyl('rust', 0xbfb292, x, ty + 28.4, z, r + 1.3, r + 1.3, 1.0, LITE ? 20 : 32); const n = LITE ? 16 : 24; for (let i = 0; i < n; i += 1) { if (i % 2) continue; const an = i / n * 6.283; K.box('rust', KS, x + Math.cos(an) * (r + 1.0), ty + 29.4, z + Math.sin(an) * (r + 1.0), 1.5, 1.4, 1.2, -an); }
      K.cyl('rust', 0xd8cfb8, x, ty + 33, z, 6.5, 6.9, 7.5, 20); for (let i = 0; i < 12; i += 2) { const an = i / 12 * 6.283; K.box('rust', KS, x + Math.cos(an) * 7.2, ty + 37.3, z + Math.sin(an) * 7.2, 1.3, 1.1, 1.1, -an); }
      K.cyl('wood', 0xffffff, x, ty + 42, z, 0.1, 0.1, 10, 6); { const fl = P.label(["R"], 3.2, 2, {bg: '#b0242c', color: '#e8c25a'}); fl.position.set(x + 1.7, ty + 45, z); fl.rotation.y = Math.PI / 2; g.add(fl); }
      for (let k = 0; k < 4; k++) { const an = k * 1.57 + 0.78; K.box('glass', 0xffffff, x + Math.cos(an) * (r + 0.3), ty + 14, z + Math.sin(an) * (r + 0.3), 0.4, 3.2, 1.0, -an); K.box('glass', 0xffffff, x + Math.cos(an) * 6.9, ty + 33, z + Math.sin(an) * 6.9, 0.3, 2.4, 0.9, -an); }
      K.box('gold', GO, x + r + 0.55, ty + 8.4 + 0, z, 0.3, 4.2, 3.0); CW(tcx - r, tcx + r, tcb - r, tcb + r, ty - 2, ty + 28); P.stats.windsorKeepTop = +(ty + 45 - Y0).toFixed(1); }
    // St George's-style Perpendicular chapel (a 82..102, b -210..-186): grid of tall lancets, buttresses, pinnacles, crenellated parapet, coloured light inside
    { const ca0 = 82, ca1 = 102, cb0 = -210, cb1 = -186, y = th(92, -198) + 0.15, H = 15, T = 1.2;
      AB(K, 'marble', 0xffffff, ca0, ca1, cb0, cb1, y - 0.3, y);
      // walls with a south door (b = -186 side, at a = 92)
      AB(K, 'rust', 0xe6dcc2, ca0, ca0 + T, cb0, cb1, y, y + H); AB(K, 'rust', 0xe6dcc2, ca1 - T, ca1, cb0, cb1, y, y + H); AB(K, 'rust', 0xe6dcc2, ca0, ca1, cb0, cb0 + T, y, y + H);
      AB(K, 'rust', 0xe6dcc2, ca0, 90, cb1 - T, cb1, y, y + H); AB(K, 'rust', 0xe6dcc2, 94, ca1, cb1 - T, cb1, y, y + H); AB(K, 'rust', 0xe6dcc2, 90, 94, cb1 - T, cb1, y + 5.2, y + H);
      CW(ca0, ca0 + T, cb0, cb1, y, y + H); CW(ca1 - T, ca1, cb0, cb1, y, y + H); CW(ca0, ca1, cb0, cb0 + T, y, y + H); CW(ca0, 90, cb1 - T, cb1, y, y + H); CW(94, ca1, cb1 - T, cb1, y, y + H);
      gable(K, 'slate', 0xffffff, ca0 - 0.5, ca1 + 0.5, cb0 - 0.5, cb1 + 0.5, y + H, 5.5, false); crenelSeg(K, ca0, ca1, cb0, cb0 + T, y + H, true);
      for (let i = 0; i < 4; i++) { const b = cb0 + 3.4 + i * 5.1; for (const s of [ {ax: 'a', c: ca0, n: -1}, {ax: 'a', c: ca1, n: 1} ]) { lancet(K, GL[i * 2 % 8], s, b, y + 3.4, y + 12.4, 2.4, 0.04); lancet(K, GL[(i * 2 + 1) % 8], s, b, y + 3.4, y + 12.4, 2.4, -0.04 * s.n); AB(K, 'rust', 0xd8ceb4, s.n < 0 ? ca0 - 0.6 : ca1, s.n < 0 ? ca0 : ca1 + 0.6, b - 2.45, b - 2.0, y, y + H + 1); } }
      lancet(K, 'glb', {ax: 'b', c: cb0, n: -1}, 92, y + 3, y + 13.6, 9, 0.04); lancet(K, 'glb', {ax: 'b', c: cb0 + T, n: 1}, 92, y + 3, y + 13.6, 9, 0.04);
      for (let i = 0; i < 6; i++) { const b = cb0 + 2.5 + i * 3.5; K.box('wood', 0x5a3a20, X(84), y + 0.9, Z(b), 0.9, 1.8, 3.0); K.box('wood', 0x5a3a20, X(100), y + 0.9, Z(b), 0.9, 1.8, 3.0); if (i < 5) { K.box('light', 0xffffff, X(92), y + 13.4, Z(b), 0.3, 0.3, 0.3); } }
      for (let i = 0; i < 5; i++) K.add('gold', new THREE.CylinderGeometry(0.02, 0.02, 3.5, 4), GO, X(92), y + 12.8, Z(cb0 + 3 + i * 4.6));
      K.box('gold', GO, X(92), y + 1.0, Z(cb0 + 1.8), 3.2, 2.0, 1.2); { const fl = P.label(["Chapelle Saint-Georges"], 7, 0.8, {bg: 'rgba(0,0,0,0)', color: '#e6c25c'}); fl.rotation.y = Math.PI / 2 + Math.PI; fl.position.set(X(92), y + 8.5, Z(cb1 - 0.6)); fl.rotation.y = Math.PI; g.add(fl); }
      for (const a of [ca0, ca1]) for (const b of [cb0, cb1]) { K.cyl('rust', 0xd8ceb4, X(a), y + H + 1.6, Z(b), 0.3, 0.55, 3.2, 6); K.add('rust', new THREE.ConeGeometry(0.6, 1.4, 6), 0xd8ceb4, X(a), y + H + 4.0, Z(b)); }
      P.windsorChapel = {x: X(92), y, z: Z(-192)}; }
    // ward paving + lawn
    const wf = P.Kit(); wf.wbox('gravel', 0xffffff, X(A1 - 1.2), X(A0 + 1.2), th(60, -170) + 0.02, th(60, -170) + 0.06, Z(-166), Z(-158)); g.add(wf.build('ward-path'));
    g.add(K.build('windsor-mass')); W3D.root.add(g); P.windsorGroup = g; P.addLOD(g, 1500, X(60), Z(-182)); P.zones.push({x0: X(112), x1: X(8), z0: Z(-218), z1: Z(-146), note: 'windsor'}); P.clear(8, 112, -218, -146, 2);
    P.addSpot('palais-windsor', ['windsor', 'palais-tour-ronde', 'palais-chateau'], X(60), 'ground', Z(-140), 0, "Palais de l'Étang du Roi: Windsor ward gate", {menu: 'Windsor ward (Tour Ronde)'});
    P.addSpot('palais-windsor-chapelle', ['windsor-chapel', 'palais-chapelle'], X(92), 'ground', Z(-190), 0, 'Chapelle Saint-Georges', {menu: 'Windsor chapel'});
  });

  /* ======================= French Gothic church ======================= */
  P.register('eglise', 52, function () {
    const K = P.Kit(), g = new THREE.Group(); g.name = 'palais-eglise'; g.userData.palais = 1; const Y = Y0 + 0.05, cb = 167;
    const S = 0xe4dccb;
    const bx = (key, col, a0, a1, b0, b1, y0, y1) => AB(K, key, col, a0, a1, b0, b1, Y + y0, Y + y1);
    // floor and plinth
    bx('marbled', 0xffffff, 40, 112, 145.5, 188.5, -0.4, 0.05); bx('stone', S, 38.5, 113.5, 144, 190, -0.5, -0.3);
    // aisle outer walls (b = 156 / 178) with lancets; nave clerestory (b = 161.5 / 172.5), west facade, transept
    const wallsB = [[52, 112, 155.8, 157], [52, 112, 177, 178.2]]; wallsB.forEach(([a0, a1, b0, b1]) => { bx('stone', S, a0, a1, b0, b1, 0, 10); CW(a0, a1, b0, b1, Y, Y + 10); });
    bx('stone', S, 52, 112, 161.2, 162.2, 10, 22); bx('stone', S, 52, 112, 171.8, 172.8, 10, 22);                               // clerestory over the arcade
    for (let a = 54; a <= 110; a += 6) for (const b of [161.7, 172.3]) { K.cyl('marble', 0xffffff, X(a), Y + 5.2, Z(b), 0.55, 0.65, 10.4, 10); K.cyl('gold', GO, X(a), Y + 10.2, Z(b), 0.8, 0.6, 0.4, 10); }
    for (let a = 55; a < 112; a += 6) for (const b of [161.7, 172.3]) { /* pointed arcade arches: lintel */ }
    bx('stone', S, 52, 112, 161.2, 162.2, 8.6, 10); bx('stone', S, 52, 112, 171.8, 172.8, 8.6, 10);
    // aisle roofs (lean-to) and nave roof (gable) + ridge crest
    for (const [b0, b1] of [[155.5, 161.4], [172.6, 178.5]]) K.add('slate', new THREE.BoxGeometry(60.4, 0.35, 6.2), 0xffffff, X(82), Y + 11.2, Z((b0 + b1) / 2), (b0 < 160 ? 0.14 : -0.14), 0, 0);
    gable(K, 'slate', 0xffffff, 52, 112, 161.2, 172.8, Y + 22, 9.5, true); 
    // flying buttresses + pinnacles every 6 m
    for (let a = 55; a <= 109; a += 6) for (const s of [-1, 1]) { const bout = cb + s * 13.7, bin = cb + s * 5.8; K.box('stone', S, X(a), Y + 8, Z(bout), 0.9, 16, 1.2); K.add('stone', new THREE.ConeGeometry(0.75, 3.4, 4), S, X(a), Y + 17.7, Z(bout), 0, Math.PI / 4, 0);
      const mid = (bout + bin) / 2, run = Math.abs(bout - bin), ang = Math.atan2(5.5, run); K.add('stone', new THREE.BoxGeometry(0.7, 0.8, Math.hypot(run, 5.5)), S, X(a), Y + 14.8, Z(mid), s * ang, 0, 0); K.box('stone', S, X(a), Y + 11.2, Z((bout + bin) / 2 + s * 0.6), 0.7, 3.4, 0.7); }
    // stained-glass lancets in aisles and clerestory
    for (let a = 56, i = 0; a <= 108; a += 6, i++) { for (const [c, n] of [[155.8, -1], [178.2, 1]]) { lancet(K, GL[i % 8], {ax: 'b', c, n}, a, Y + 3, Y + 9.2, 2.4, 0.05); lancet(K, GL[(i + 3) % 8], {ax: 'b', c: c + (n > 0 ? -1.2 : 1.2), n: -n}, a, Y + 3, Y + 9.2, 2.4, 0.05); }
      for (const [c, n] of [[161.2, -1], [172.8, 1]]) { lancet(K, GL[(i + 1) % 8], {ax: 'b', c, n}, a, Y + 12, Y + 20.5, 2.6, 0.05); lancet(K, GL[(i + 5) % 8], {ax: 'b', c: c + (n > 0 ? -1 : 1), n: -n}, a, Y + 12, Y + 20.5, 2.6, 0.05); } }
    // transept (a 64..76, b 146..188) with rose windows on the arms, crossing tower + flèche
    for (const [b0, b1, n] of [[146, 147.2, -1], [186.8, 188, 1]]) { bx('stone', S, 64, 76, b0, b1, 0, 20); gable(K, 'slate', 0xffffff, 64, 76, b0, b1, Y + 20, 7, false); CW(64, 76, b0, b1, Y, Y + 20); const bc = n < 0 ? b0 : b1;
      K.add('glr', new THREE.CircleGeometry(3.2, 24), 0xffffff, X(70), Y + 14, Z(bc + n * 0.06), 0, n > 0 ? 0 : Math.PI, 0); K.add('glb', new THREE.RingGeometry(1.1, 2.4, 24), 0xffffff, X(70), Y + 14, Z(bc + n * 0.08), 0, n > 0 ? 0 : Math.PI, 0); for (let k = 0; k < 8; k++) { const an = k / 8 * 6.283; K.box('stone', S, X(70) + Math.cos(an) * 1.6, Y + 14 + Math.sin(an) * 1.6, Z(bc + n * 0.1), 0.15, 0.15, 3.2 * 0.5, an * 0 ); } }
    bx('stone', S, 64, 76, 147.2, 156, 0, 10); bx('stone', S, 64, 76, 178, 186.8, 0, 10); gable(K, 'slate', 0xffffff, 64, 76, 147.2, 186.8, Y + 22, 9.5, false);
    CW(64, 76, 146, 147.2, Y, Y + 20);
    // crossing tower + flèche (spire)
    { const x = X(70), z = Z(cb), ty = Y + 22; K.cyl('stone', S, x, ty + 7, z, 4.6, 4.8, 14, 8); for (let k = 0; k < 8; k++) { const an = k / 8 * 6.283 + 0.39; lancet(K, 'glw', {ax: 'a', c: 70, n: 1}, 167, ty + 3, ty + 11, 1.8, 0); }
      for (let k = 0; k < 4; k++) { const an = k * 1.5708; K.box('glass', 0xffffff, x + Math.cos(an) * 4.7, ty + 7, z + Math.sin(an) * 4.7, 0.3, 6, 2, -an); }
      K.add('copper', new THREE.ConeGeometry(4.6, 28, 8), 0xffffff, x, ty + 14 + 14, z, 0, Math.PI / 8, 0); for (let k = 0; k < 8; k++) { const an = k / 8 * 6.283 + 0.39; K.add('stone', new THREE.ConeGeometry(0.35, 3.0, 4), S, x + Math.cos(an) * 4.3, ty + 15.3, z + Math.sin(an) * 4.3); } K.cyl('gold', GO, x, ty + 44, z, 0.05, 0.12, 3.4, 6); K.box('gold', GO, x, ty + 45.4, z, 0.2, 1.4, 0.2); K.box('gold', GO, x, ty + 45.6, z, 0.2, 0.2, 0.9); P.stats.churchSpireTop = +(ty + 46 - Y0).toFixed(1); }
    // west facade: three portals, rose window, gallery, twin towers with spires
    { const fa0 = 111, fa1 = 113; for (const [b0, b1] of [[155.8, 157.6], [160.4, 164.9], [169.1, 173.6], [177.2, 178.2], [157.6, 158.2]]) { }
      const doorsB = [[167, 4.4, 8], [159.7, 2.8, 6], [174.3, 2.8, 6]]; let cur = 155.8; const gaps = doorsB.slice().sort((p, q) => p[0] - q[0]);
      gaps.forEach(([c, w, h]) => { bx('stone', S, fa0, fa1, cur, c - w / 2, 0, 24); bx('stone', S, fa0, fa1, c - w / 2, c + w / 2, h, 24); CW(fa0, fa1, cur, c - w / 2, Y, Y + 24); cur = c + w / 2;
        K.add('gold', new THREE.TorusGeometry(w / 2, 0.18, 6, 14, Math.PI), GO, X(fa1 + 0.15), Y + h - 0.2, Z(c), 0, -Math.PI / 2, 0); }); bx('stone', S, fa0, fa1, cur, 178.2, 0, 24); CW(fa0, fa1, cur, 178.2, Y, Y + 24);
      // rose window
      const rx = X(fa1 + 0.12), rz = Z(167), ry = Y + 17; K.add('glr', new THREE.CircleGeometry(4.6, 32), 0xffffff, rx, ry, rz, 0, -Math.PI / 2, 0); K.add('glb', new THREE.RingGeometry(1.6, 3.6, 32), 0xffffff, rx + 0.04, ry, rz, 0, -Math.PI / 2, 0); K.add('gly', new THREE.CircleGeometry(1.1, 16), 0xffffff, rx + 0.05, ry, rz, 0, -Math.PI / 2, 0);
      for (let k = 0; k < 12; k++) { const an = k / 12 * 6.283; K.add('stone', new THREE.BoxGeometry(0.2, 0.2, 4.6), S, rx + 0.08, ry + Math.sin(an) * 2.3, rz + Math.cos(an) * 2.3, an, 0, 0); } K.add('stone', new THREE.TorusGeometry(4.7, 0.3, 6, 32), S, rx + 0.1, ry, rz, 0, -Math.PI / 2, 0);
      for (let k = 0; k < 14; k++) { K.box('stone', S, X(fa1 + 0.25), Y + 12.4, Z(157.5 + k * 1.1 + 4.5), 0.45, 1.8, 0.7); }                // gallery of kings
      for (const b0 of [155.2, 169.9]) { const bb = b0 + 4.7; bx('stone', S, 106, 114, b0, b0 + 9.4 + (b0 > 160 ? 0.8 : 0), 0, 38); CW(106, 114, b0, b0 + 9.4, Y, Y + 38); const x = X(110), z = Z(bb + (b0 > 160 ? 0.4 : 0)); for (let k = 0; k < 3; k++) K.add('glass', new THREE.BoxGeometry(0.3, 5, 1.6), 0xffffff, X(114.1), Y + 28, Z(bb + (k - 1) * 2.8), 0, 0, 0);
        K.add('copper', new THREE.ConeGeometry(5.6, 26, 8), 0xffffff, x, Y + 38 + 13, z, 0, Math.PI / 8, 0); K.box('gold', GO, x, Y + 64.6, z, 0.2, 1.8, 0.2); K.box('gold', GO, x, Y + 64.8, z, 0.2, 0.2, 1.0); for (let k = 0; k < 4; k++) K.add('stone', new THREE.ConeGeometry(0.6, 3, 4), S, x + (k % 2 ? 4.4 : -4.4), Y + 39.5, z + (k < 2 ? 4.4 : -4.4)); }
      P.stats.churchFacadeTowerTop = 64.6; }
    // apse (semicircular chevet, 7 chapels) a 40..52
    { const n = 7; for (let k = 0; k < n; k++) { const t0 = Math.PI / 2 + k * Math.PI / n, t1 = Math.PI / 2 + (k + 1) * Math.PI / n, a0 = 52 - Math.cos(t0 - Math.PI / 2 + 0) * 0, x0 = 52 - Math.sin(t0 - Math.PI / 2 + Math.PI / 2 * 0) * 0; const th0 = (k / n) * Math.PI, ac = 52 - Math.sin(th0 + Math.PI / n / 2) * 12.5, bc = cb - Math.cos(th0 + Math.PI / n / 2) * 12.5, rot = th0 + Math.PI / n / 2;
        K.box('stone', S, X(ac), Y + 10, Z(bc), 1.2, 20, 7.2, rot - Math.PI / 2 + Math.PI / 2 * 0); lancet(K, GL[k % 8], {ax: 'a', c: ac - 1.0, n: -1}, bc, Y + 5, Y + 17, 2.2, 0); K.add('stone', new THREE.ConeGeometry(0.7, 3, 4), S, X(ac - 0.5), Y + 21.4, Z(bc)); }
      K.add('slate', new THREE.ConeGeometry(14, 8, 7, 1, false, 0, Math.PI), 0xffffff, X(52), Y + 23.5, Z(cb), 0, Math.PI / 2 * 0, 0); }
    // interior: barrel vault, altar, pews, candle glow, coloured light pools
    { K.add('vd', new THREE.CylinderGeometry(5.5, 5.5, 60, 14, 1, true, 0, Math.PI), 0xe6e0cf, X(82), Y + 15.5, Z(cb), 0, 0, Math.PI / 2); for (let a = 54; a <= 110; a += 6) K.add('gold', new THREE.TorusGeometry(5.5, 0.18, 5, 14, Math.PI), GO, X(a), Y + 15.5, Z(cb), 0, Math.PI / 2, 0);
      for (let i = 0; i < 12; i++) for (const b of [163.4, 170.6]) { K.box('wood', 0x4a3220, X(98 - i * 2.3), Y + 0.45, Z(b), 1.0, 0.9, 5.2); K.box('wood', 0x4a3220, X(98 - i * 2.3 + 0.5), Y + 1.0, Z(b), 0.15, 0.9, 5.2); }
      K.box('marble', 0xffffff, X(46), Y + 0.5, Z(cb), 1.6, 1.0, 4.4); K.box('gold', GO, X(44), Y + 1.6, Z(cb), 0.3, 3.0, 0.3); K.box('gold', GO, X(44), Y + 2.4, Z(cb), 0.3, 0.3, 1.6); for (const d of [-2.2, 2.2]) K.box('light', 0xffffff, X(46), Y + 1.4, Z(cb + d), 0.15, 0.4, 0.15);
      for (let i = 0; i < 8; i++) { const col = ['glr', 'glb', 'gly', 'glg'][i % 4]; K.add(col, new THREE.PlaneGeometry(2, 4.5), 0xffffff, X(58 + (i % 4) * 12), Y + 0.07, Z(i < 4 ? 158.8 : 175.2), -Math.PI / 2, 0, 0); } }
    g.add(K.build('eglise-mass')); W3D.root.add(g); P.egliseGroup = g; P.addLOD(g, 1600, X(76), Z(cb)); P.zones.push({x0: X(116), x1: X(36), z0: Z(142), z1: Z(192), note: 'eglise'}); P.clear(36, 116, 142, 192, 2);
    P.floor(X(112), X(40), Z(145.5), Z(188.5), Y + 0.05);
    P.addSpot('eglise', ['palais-eglise', 'church', 'cathedrale', 'palais-cathedrale'], X(138), 'ground', Z(cb), -90, "Église du Palais (French Gothic)", {menu: 'Église (French Gothic church)'});
    P.addSpot('eglise-nef', ['palais-eglise-nef', 'church-nave', 'eglise-interieur'], X(106), Y + 0.05, Z(cb), -90, 'Église: la nef', {menu: 'Église: the nave'});
    P.addSpot('eglise-aerien', ['palais-eglise-aerien'], X(150), Y0 + 38, Z(cb + 40), -120, 'Église: aerial', {fly: true, menu: 'Église: aerial'});
  });
})();
