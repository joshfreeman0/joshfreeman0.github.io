/* Palais de l'Étang du Roi - temple terrace (Vestal temple + house cloned, new Egyptian pylon temple), Ménagerie du Palais (SE terrace),
   Mars launch complex (SW, King Philip St side). Staging only; procedural; merged; far-culled. */
(function () {
  'use strict';
  const P = window.FP_PALAIS; if (!P || !P.register) return; const W3D = window.W3D = window.W3D || {}, LITE = !!window.JFVR_LITE, {X, Z, Y0} = P;
  const GO = 0xd9b24c, ST = 0xefe8d8, IRON = 0x2a2a2e;
  const th = (a, b) => W3D.terrainH(X(a), Z(b));
  const AB = (K, key, col, a0, a1, b0, b1, y0, y1) => K.wbox(key, col, X(Math.max(a0, a1)), X(Math.min(a0, a1)), y0, y1, Z(Math.min(b0, b1)), Z(Math.max(b0, b1)));
  const CW = (a0, a1, b0, b1, y0, y1) => P.wall(X(a1), X(a0), Z(b0), Z(b1), y0, y1);
  function pavilion(K, a, b, w, d, h, y, roofCol) { AB(K, 'stone', ST, a - w / 2, a + w / 2, b - d / 2, b + d / 2, y, y + h); AB(K, 'rust', 0xe0d6bc, a - w / 2 - 0.3, a + w / 2 + 0.3, b - d / 2 - 0.3, b + d / 2 + 0.3, y, y + 1.0); CW(a - w / 2, a + w / 2, b - d / 2, b + d / 2, y, y + h);
    for (let i = 0; i <= Math.round(w / 3.4); i++) { const x = a - w / 2 + i * w / Math.round(w / 3.4); for (const s of [-1, 1]) { K.cyl('marble', 0xffffff, X(x), y + h / 2 + 0.4, Z(b + s * (d / 2 + 0.55)), 0.3, 0.35, h - 0.8, 8); K.box('gold', GO, X(x), y + h - 0.3, Z(b + s * (d / 2 + 0.55)), 0.8, 0.3, 0.8); } }
    for (let i = 0; i < Math.round(w / 3.4); i++) { const x = a - w / 2 + (i + 0.5) * w / Math.round(w / 3.4); for (const s of [-1, 1]) K.box('glb', 0xffffff, X(x), y + h * 0.5, Z(b + s * (d / 2 + 0.02)), 1.5, h * 0.55, 0.12); }
    P.frustum(K, 'copper', roofCol || 0xffffff, a - w / 2 - 0.6, a + w / 2 + 0.6, b - d / 2 - 0.6, b + d / 2 + 0.6, Math.min(w, d) * 0.3, y + h, y + h + Math.min(w, d) * 0.28); }
  function fence(K, x0, z0, x1, z1, y, gap, h) { h = h || 2.2; const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.4)), ang = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i <= n; i++) { const t = i / n; if (gap && t > gap[0] && t < gap[1]) continue; const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y0 = W3D.terrainH(x, z); K.cyl('v', IRON, x, y0 + h / 2, z, 0.06, 0.06, h, 5); }
    for (const hy of [0.5, 1.2, h - 0.1]) { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; K.box('v', IRON, mx, W3D.terrainH(mx, mz) + hy, mz, L, 0.06, 0.06, ang); } }
  function pen(K, cx, cz, w, d, ground, gate) { fence(K, cx - w / 2, cz - d / 2, cx + w / 2, cz - d / 2, 0, gate === 'n' ? [0.4, 0.6] : null); fence(K, cx - w / 2, cz + d / 2, cx + w / 2, cz + d / 2, 0, gate === 's' ? [0.4, 0.6] : null); fence(K, cx - w / 2, cz - d / 2, cx - w / 2, cz + d / 2, 0, null); fence(K, cx + w / 2, cz - d / 2, cx + w / 2, cz + d / 2, 0, null);
    const y = W3D.terrainH(cx, cz); K.wbox(ground, 0xffffff, cx - w / 2, cx + w / 2, y + 0.02, y + 0.07, cz - d / 2, cz + d / 2); for (const [x0, x1, z0, z1] of [[cx - w / 2 - 0.4, cx + w / 2 + 0.4, cz - d / 2 - 0.4, cz - d / 2], [cx - w / 2 - 0.4, cx + w / 2 + 0.4, cz + d / 2, cz + d / 2 + 0.4], [cx - w / 2 - 0.4, cx - w / 2, cz - d / 2, cz + d / 2], [cx + w / 2, cx + w / 2 + 0.4, cz - d / 2, cz + d / 2]]) { K.wbox('rust', 0xe0d6bc, x0, x1, y, y + 0.7, z0, z1); P.wall(x0, x1, z0, z1, y, y + 2.2); } }
  /* low-poly animals; local frame: +x forward, y up */
  function A(K, ox, oz, yaw, s) { const oy = W3D.terrainH(ox, oz), c = Math.cos(yaw), si = Math.sin(yaw); const wp = (x, y, z) => [ox + (x * c + z * si) * s, oy + y * s, oz + (-x * si + z * c) * s];
    return {box(col, x, y, z, sx, sy, sz, ry) { const p = wp(x, y, z); K.box('v', col, p[0], p[1], p[2], sx * s, sy * s, sz * s, yaw + (ry || 0)); }, ell(col, x, y, z, rx, ry2, rz) { const p = wp(x, y, z); K.add('v', new THREE.SphereGeometry(1, 8, 6), col, p[0], p[1], p[2], 0, yaw, 0, rx * s, ry2 * s, rz * s); }, cyl(col, x, y, z, r, h) { const p = wp(x, y, z); K.cyl('v', col, p[0], p[1], p[2], r * s, r * s, h * s, 6); }}; }
  const animals = {
    elephant(K, x, z, yaw, s) { const a = A(K, x, z, yaw, s), g = 0x7d7a78; a.ell(g, 0, 2.6, 0, 2.7, 1.7, 1.3); a.ell(g, 2.7, 3.2, 0, 1.0, 1.1, 0.9); a.box(g, 3.4, 2.0, 0, 0.5, 2.0, 0.5); a.box(g, 3.5, 0.8, 0, 0.45, 1.3, 0.45); a.box(0x8a8683, 2.5, 3.4, 1.2, 0.12, 1.6, 1.5); a.box(0x8a8683, 2.5, 3.4, -1.2, 0.12, 1.6, 1.5); a.box(0xf2ecd8, 3.3, 2.5, 0.5, 0.7, 0.14, 0.14); a.box(0xf2ecd8, 3.3, 2.5, -0.5, 0.7, 0.14, 0.14); for (const [lx, lz] of [[1.6, 0.8], [1.6, -0.8], [-1.6, 0.8], [-1.6, -0.8]]) a.cyl(g, lx, 0.9, lz, 0.42, 1.8); a.box(g, -2.8, 2.4, 0, 0.1, 1.6, 0.1); },
    giraffe(K, x, z, yaw, s) { const a = A(K, x, z, yaw, s), g = 0xd8a74a, d = 0x7a4b1e; a.box(g, 0, 3.6, 0, 2.4, 1.2, 0.8); for (const [lx, lz] of [[0.9, 0.3], [0.9, -0.3], [-0.9, 0.3], [-0.9, -0.3]]) a.box(g, lx, 1.7, lz, 0.18, 3.4, 0.18); a.box(g, 1.3, 5.8, 0, 0.45, 3.6, 0.45, 0); a.box(g, 1.6, 7.8, 0, 1.1, 0.5, 0.42); a.box(d, 1.2, 7.3, 0, 0.5, 0.2, 0.5); a.box(d, 1.9, 8.2, 0.15, 0.08, 0.35, 0.08); a.box(d, 1.9, 8.2, -0.15, 0.08, 0.35, 0.08); for (let i = 0; i < 7; i++) { a.box(d, -0.8 + (i % 4) * 0.55, 3.7 + (i > 3 ? 0.2 : 0), (i % 2 ? 0.42 : -0.42), 0.4, 0.4, 0.05); } for (let i = 0; i < 4; i++) a.box(d, 1.3 + 0, 4.2 + i * 0.8, 0.24, 0.3, 0.3, 0.05); },
    zebra(K, x, z, yaw, s) { const a = A(K, x, z, yaw, s), w = 0xf1efe8, k = 0x1c1c1e; a.box(w, 0, 1.45, 0, 2.0, 0.9, 0.7); for (let i = 0; i < 6; i++) a.box(k, -0.8 + i * 0.32, 1.45, 0, 0.1, 0.92, 0.72); for (const [lx, lz] of [[0.7, 0.25], [0.7, -0.25], [-0.7, 0.25], [-0.7, -0.25]]) a.box(w, lx, 0.55, lz, 0.14, 1.1, 0.14); a.box(w, 1.2, 2.0, 0, 0.5, 0.9, 0.35); a.box(w, 1.55, 2.35, 0, 0.7, 0.35, 0.3); a.box(k, 1.2, 2.0, 0, 0.1, 0.9, 0.36); a.box(k, 1.0, 2.4, 0, 0.1, 0.4, 0.1); },
    lion(K, x, z, yaw, s) { const a = A(K, x, z, yaw, s), t = 0xc89a54, m = 0x6a4020; a.box(t, 0, 1.0, 0, 1.8, 0.7, 0.65); a.ell(m, 1.1, 1.3, 0, 0.55, 0.55, 0.55); a.box(t, 1.45, 1.2, 0, 0.35, 0.3, 0.35); for (const [lx, lz] of [[0.7, 0.22], [0.7, -0.22], [-0.7, 0.22], [-0.7, -0.22]]) a.box(t, lx, 0.35, lz, 0.18, 0.7, 0.18); a.box(t, -1.15, 1.0, 0, 0.9, 0.08, 0.08); a.box(m, -1.6, 1.0, 0, 0.18, 0.18, 0.18); },
    bear(K, x, z, yaw, s) { const a = A(K, x, z, yaw, s), b = 0x4a3020; a.ell(b, 0, 1.0, 0, 1.2, 0.85, 0.8); a.ell(b, 1.1, 1.35, 0, 0.45, 0.4, 0.4); a.box(0x2a1a10, 1.5, 1.25, 0, 0.2, 0.18, 0.2); for (const [lx, lz] of [[0.6, 0.4], [0.6, -0.4], [-0.6, 0.4], [-0.6, -0.4]]) a.cyl(b, lx, 0.35, lz, 0.2, 0.7); },
    monkey(K, x, z, yaw, s) { const a = A(K, x, z, yaw, s), b = 0x6a4a30; a.ell(b, 0, 0.6, 0, 0.3, 0.4, 0.25); a.ell(0xe0c8a0, 0.1, 1.1, 0, 0.2, 0.2, 0.2); a.box(b, -0.4, 0.5, 0, 0.6, 0.06, 0.06); a.box(b, 0.1, 0.6, 0.3, 0.06, 0.5, 0.06); a.box(b, 0.1, 0.6, -0.3, 0.06, 0.5, 0.06); },
    flamingo(K, x, z, yaw, s) { const a = A(K, x, z, yaw, s), p = 0xee8fa0; a.ell(p, 0, 1.35, 0, 0.55, 0.38, 0.3); a.box(0xd6728a, 0.1, 0.65, 0.08, 0.05, 1.3, 0.05); a.box(0xd6728a, 0.1, 0.65, -0.08, 0.05, 1.3, 0.05); a.box(p, 0.5, 2.0, 0, 0.1, 1.0, 0.1); a.box(p, 0.65, 2.55, 0, 0.35, 0.1, 0.1); a.box(0x222222, 0.9, 2.5, 0, 0.18, 0.06, 0.06); },
  };
  const roman = n => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][n] || '';

  /* ======================= temple terrace ======================= */
  P.register('temples', 55, async function () {
    const g = new THREE.Group(); g.name = 'palais-temples'; g.userData.palais = 1; const K = P.Kit();
    // --- Vestal temple + house of the Vestals: clone of the live W3D.vesta group (temple, garden, house), moved onto the hill
    let tries = 0; while (!(W3D.vesta && W3D.vestaHouse) && tries++ < 40) await new Promise(r => setTimeout(r, 500));
    const tA = 355, tB = -246;
    if (W3D.vesta) { const src = W3D.vesta, box = new THREE.Box3(new THREE.Vector3(868, -1e3, -338), new THREE.Vector3(1012, 1e3, -262)), cen = new THREE.Vector3(940, 0, -300), sz = box.getSize(new THREE.Vector3());
      const gx = X(tA), gz = Z(tB), y0 = P.groundBase(985, -318), yT = th(tA, tB), dy = yT - y0; const cl = src.clone(true); cl.name = 'palais-vesta-clone'; cl.visible = true; cl.position.set(gx - cen.x, dy, gz - cen.z); g.add(cl); P.vestaClone = cl;
      const L = (W3D.lib && W3D.lib.walls) ? W3D.lib : W3D; let nw = 0, nf = 0; const dx = gx - cen.x, dz = gz - cen.z; const inb = r => r.x1 > box.min.x - 2 && r.x0 < box.max.x + 2 && r.z1 > box.min.z - 2 && r.z0 < box.max.z + 2;
      (L.walls || []).forEach(w => { if (inb(w)) { P.wall(w.x0 + dx, w.x1 + dx, w.z0 + dz, w.z1 + dz, w.y0 + dy, w.y1 + dy); nw++; } }); (L.floors || []).forEach(f => { if (inb(f)) { P.floor(f.x0 + dx, f.x1 + dx, f.z0 + dz, f.z1 + dz, f.y + dy); nf++; } });
      P.stats.vestaClone = {size: [+sz.x.toFixed(0), +sz.z.toFixed(0)], walls: nw, floors: nf, dy: +dy.toFixed(1)}; P.vestaSpot = {x: gx + (985 + 24 - cen.x - 0), z: gz + (-318 - cen.z), y: yT}; const tx = 985 - cen.x + gx, tz = -318 - cen.z + gz;
      P.addSpot('palais-vesta', ['vestal-temple', 'palais-temple-de-vesta', 'temple-vesta', 'palais-vestale'], tx + 24, 'ground', tz, 90, 'Temple de Vesta (Vestal Temple)', {menu: 'Vestal Temple'});
      const hx = 926 - cen.x + gx, hz = -297 - cen.z + gz; P.addSpot('palais-maison-des-vestales', ['vestal-house', 'palais-maison-vestales'], hx, 'ground', hz + 22, 180, 'Maison des Vestales (Vestal house)', {menu: 'Vestal house'}); }
    // --- Egyptian pylon temple (new; the live "Egyptian" gold bank/sphinx complex cannot be duplicated): axis along a, entrance facing the pond
    { const ba = 196 * 0 - 194 + 0, c = -194, y = th(392, c) + 0.1, SD = 0xd8bf8a, RED = 0xb4442c;
      AB(K, 'stone', 0xe8d8b0, 360, 430, c - 15, c + 15, y - 0.4, y); P.floor(X(430), X(360), Z(c - 15), Z(c + 15), y);
      for (const s of [-1, 1]) { P.frustum(K, 'stone', SD, 411, 419, c + s * 2.6 - (s > 0 ? 0 : 9), c + s * 2.6 + (s > 0 ? 9 : 0), 1.1, y, y + 22); AB(K, 'gold', GO, 410.8, 419.2, c + s * 2.6 - (s > 0 ? 0 : 9), c + s * 2.6 + (s > 0 ? 9 : 0), y + 21.6, y + 22.2); CW(411, 419, c + s * 2.6 - (s > 0 ? 0 : 9), c + s * 2.6 + (s > 0 ? 9 : 0), y, y + 22);
        for (let k = 0; k < 3; k++) K.box('v', RED, X(419.3), y + 5 + k * 5, Z(c + s * 7.1), 0.2, 3.2, 3.0); K.cyl('stone', SD, X(402), y + 14, Z(c + s * 8.5), 1.3, 1.5, 28, 4, Math.PI / 4); K.add('gold', new THREE.ConeGeometry(1.0, 2.6, 4), GO, X(402), y + 29.3, Z(c + s * 8.5), 0, Math.PI / 4, 0); K.box('stone', SD, X(402), y + 0.7, Z(c + s * 8.5), 3.2, 1.4, 3.2); CW(400.4, 403.6, c + s * 8.5 - 1.6, c + s * 8.5 + 1.6, y, y + 28);
        for (let i = 0; i < 4; i++) { const a = 424 + 0, b = c + s * (6 + i * 0.0); } }
      AB(K, 'stone', SD, 411, 419, c - 2.6, c + 2.6, y + 8.4, y + 22); AB(K, 'gold', GO, 410.8, 419.2, c - 2.6, c + 2.6, y + 8.2, y + 8.6); K.add('gold', new THREE.CircleGeometry(1.6, 16), GO, X(419.1), y + 15, Z(c), 0, -Math.PI / 2, 0);
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const a = 440 - i * 0.0, b = c + s * 5.2; }
      // processional court + papyrus columns
      for (let a = 396; a >= 384; a -= 4) for (const s of [-1, 1]) { const x = X(a), z = Z(c + s * 6.5); K.cyl('stone', 0xe8d8b0, x, y + 3.5, z, 0.55, 0.65, 7, 10); K.add('stone', new THREE.ConeGeometry(0.95, 1.6, 8), 0x7aa078, x, y + 7.8, z, Math.PI, 0, 0); K.box('stone', SD, x, y + 8.8, z, 1.6, 0.5, 1.6); P.wall(x - 0.6, x + 0.6, z - 0.6, z + 0.6, y, y + 8); }
      AB(K, 'stone', SD, 360, 410, c - 13.6, c - 12.4, y, y + 9); AB(K, 'stone', SD, 360, 410, c + 12.4, c + 13.6, y, y + 9); CW(360, 410, c - 13.6, c - 12.4, y, y + 9); CW(360, 410, c + 12.4, c + 13.6, y, y + 9);
      // hypostyle hall with roof slab and clerestory
      AB(K, 'stone', SD, 360, 380, c - 13.6, c + 13.6, y + 9, y + 10.4); for (let a = 378; a >= 362; a -= 4.5) for (const b of [-9, -4.5, 0, 4.5, 9]) { const x = X(a), z = Z(c + b); K.cyl('stone', 0xe8d8b0, x, y + 4.5, z, 0.8, 0.9, 9, 12); K.box('v', RED, x, y + 8.3, z, 1.9, 0.5, 1.9); P.wall(x - 0.8, x + 0.8, z - 0.8, z + 0.8, y, y + 9); }
      AB(K, 'stone', SD, 358.6, 360, c - 13.6, c + 13.6, y, y + 10.4); CW(358.6, 360, c - 13.6, c + 13.6, y, y + 10.4); K.box('gold', GO, X(361), y + 1.2, Z(c), 1.8, 2.4, 1.2);
      // sphinx avenue (four per side) in front of the pylons
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = 424.5 + 0, b = c + s * 5.5; if (i > 0) continue; }
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const x = X(421 + i * 3.6 * 0 + 0), z = Z(c + s * (7 + i * 0)); }
      const sp = (a, b, yaw) => { const x = X(a), z = Z(b); K.box('stone', SD, x, y + 0.9, z, 4.2, 1.8, 1.5, yaw); K.add('stone', new THREE.SphereGeometry(0.7, 8, 6), SD, x + Math.cos(yaw) * 1.6 * -1, y + 2.4, z + Math.sin(yaw) * 0); K.box('gold', GO, x - 1.7, y + 2.3, z, 0.6, 0.35, 0.9); };
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) sp(424.2 + i * 2.2 * 0, c + s * (5.2 + i * 0), 0);
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) K.box('stone', SD, X(425.6), y + 0.9, Z(c + s * (4.2 + i * 3.2)), 3.8, 1.8, 1.4);
      { const sg = P.label(["TEMPLE D'AMON", "Egyptian pylon temple (palace copy)"], 7, 1.2, {bg: 'rgba(60,40,20,0.9)', color: '#f0d890'}); sg.rotation.y = Math.PI / 2; sg.position.set(X(419.4), y + 6.0, Z(c + 0)); sg.rotation.y = Math.PI / 2; g.add(sg); }
      P.addSpot('palais-temple-egyptien', ['egyptian-temple', 'palais-egypte', 'palais-temple-egypte'], X(442), 'ground', Z(c), -90, 'Temple égyptien', {menu: 'Egyptian temple'}); }
    g.add(K.build('temples-mass')); W3D.root.add(g); P.templesGroup = g; P.addLOD(g, 1500, X(360), Z(-240)); P.zones.push({x0: X(436), x1: X(292), z0: Z(-296), z1: Z(-170), note: 'temples'}); P.clear(292, 436, -296, -170, 0);
    P.addSpot('palais-temples', ['temples'], X(445), 'ground', Z(-230), -90, 'Terrasse des temples (Egyptian, Vestal, Vesta)', {menu: 'Temple terrace'});
  });

  /* ======================= Ménagerie du Palais (SE terrace) ======================= */
  P.register('menagerie', 56, function () {
    const g = new THREE.Group(); g.name = 'palais-menagerie'; g.userData.palais = 1; const K = P.Kit(); const cA = 250, cB = 207, cx = X(cA), cz = Z(cB), yc = th(cA, cB);
    // paths: ring + eight spokes + entrance avenue
    K.add('gravel', new THREE.RingGeometry(26, 31, LITE ? 24 : 48), 0xffffff, cx, yc + 0.06, cz, -Math.PI / 2, 0, 0);
    for (let k = 0; k < 8; k++) { const an = k / 8 * Math.PI * 2 + Math.PI / 8; const L = 36, mx = cx + Math.cos(an) * (31 + L / 2), mz = cz + Math.sin(an) * (31 + L / 2); K.box('gravel', 0xffffff, mx, W3D.terrainH(mx, mz) + 0.07, mz, L, 0.05, 4.2, -an); }
    K.box('gravel', 0xffffff, X(cA - 41), yc + 0.07, cz, 40, 0.05, 6.5, 0);                       // entrance avenue west to the gate
    // central pavilion (octagonal rotunda) with fountain
    { const r = 7.2, h = 6; K.cyl('stone', ST, cx, yc + h / 2, cz, r, r + 0.3, h, 8); K.cyl('rust', 0xe0d6bc, cx, yc + 0.5, cz, r + 0.9, r + 0.9, 1.0, 8); for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + 0.39; K.cyl('marble', 0xffffff, cx + Math.cos(an) * (r + 0.5), yc + h / 2 + 0.4, cz + Math.sin(an) * (r + 0.5), 0.35, 0.4, h - 0.8, 8); K.box('glb', 0xffffff, cx + Math.cos(an + 0.39) * (r + 0.1), yc + 3, cz + Math.sin(an + 0.39) * (r + 0.1), 0.2, 3.4, 1.8, -an - 0.39); }
      K.add('copper', new THREE.SphereGeometry(r + 0.7, 16, 8, 0, 6.283, 0, 1.45), 0xffffff, cx, yc + h, cz); K.cyl('gold', GO, cx, yc + h + r * 0.95 + 1.2, cz, 0.12, 0.3, 2.4, 6); K.add('gold', new THREE.SphereGeometry(0.5, 8, 6), GO, cx, yc + h + r * 0.95 + 2.6, cz); P.wall(cx - 7.4, cx + 7.4, cz - 7.4, cz + 7.4, yc, yc + h);
      for (const [s, nm] of [[0, 'MÉNAGERIE DU PALAIS']]) { const l = P.label([nm, 'Fondée par le Roi · MMXXXVII'], 8, 1.4, {bg: 'rgba(24,36,28,0.94)', color: '#e6c25c'}); l.position.set(cx - r - 1.2, yc + 3.4, cz); l.rotation.y = Math.PI / 2 * -1; l.rotation.y = -Math.PI / 2; g.add(l); } }
    // enclosures on the ring: [angle index, kind, pen size, ground]
    const pens = [['elephants', 'elephant', 3, 30, 24, 'dirt'], ['girafes', 'giraffe', 4, 26, 22, 'lawn'], ['zèbres', 'zebra', 6, 26, 20, 'lawn'], ['lions', 'lion', 3, 24, 20, 'sand'], ['ours', 'bear', 3, 22, 20, 'dirt'], ['singes', 'monkey', 9, 22, 20, 'lawn'], ['flamants', 'flamingo', 14, 26, 20, 'sand'], ['maison des reptiles', null, 0, 26, 18, 'stone']]; let spawnA = null;
    pens.forEach(([name, kind, n, w, d, ground], i) => { const an = i / 8 * Math.PI * 2 + Math.PI / 8 + Math.PI / 8 * 0, R = 68, px = cx + Math.cos(an) * R, pz = cz + Math.sin(an) * R; if (Math.abs(px - cx) > 78 || Math.abs(pz - cz) > 62) return;
      if (kind) { pen(K, px, pz, w, d, ground, 's'); let sd = 11 + i; const r2 = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let k = 0; k < n; k++) animals[kind](K, px + (r2() - 0.5) * (w - 7), pz + (r2() - 0.5) * (d - 6), r2() * 6.283, kind === 'monkey' ? 1 : (kind === 'flamingo' ? 1 : 1));
        if (kind === 'elephant') { const y = W3D.terrainH(px, pz); K.add('water', new THREE.RingGeometry(w / 2 + 0.6, w / 2 + 3.4, 4, 1, Math.PI / 4), 0x6aa0c0, px, y + 0.03, pz, -Math.PI / 2, 0, 0); }
        if (kind === 'flamingo') { const y = W3D.terrainH(px, pz); K.add('water', new THREE.CircleGeometry(7, 20), 0xffffff, px, y + 0.09, pz, -Math.PI / 2, 0, 0); } }
      else { pavilion(K, px, pz, w, d, 7, W3D.terrainH(px, pz), 0xffffff); K.box('glass', 0xffffff, px - 0, W3D.terrainH(px, pz) + 3, pz, 0.1, 0.1, 0.1); }
      const l = P.label([name.toUpperCase()], 4.6, 0.7, {bg: 'rgba(24,36,28,0.92)', color: '#e6c25c'}); const lx = cx + Math.cos(an) * (R - d / 2 - 2), lz = cz + Math.sin(an) * (R - d / 2 - 2); l.position.set(lx, W3D.terrainH(lx, lz) + 2.2, lz); l.rotation.y = Math.atan2(-(Math.cos(an) * -1), 0) * 0 + (Math.PI / 2 - an); g.add(l); K.cyl('v', IRON, lx, W3D.terrainH(lx, lz) + 1.1, lz, 0.05, 0.05, 2.2, 5); });
    // great aviary (wire dome) beside the avenue
    { const ax = X(cA - 22), az = Z(cB - 52), y = th(cA - 22, cB - 52); K.add('glw', new THREE.SphereGeometry(10, 14, 8, 0, 6.283, 0, 1.5), 0xffffff, ax, y, az); for (let k = 0; k < 8; k++) K.add('v', new THREE.TorusGeometry(10, 0.07, 4, 16, Math.PI), IRON, ax, y, az, 0, k * 0.39, 0); K.cyl('rust', 0xe0d6bc, ax, y + 0.6, az, 10.4, 10.6, 1.2, 20);
      for (let k = 0; k < 6; k++) { const an = k * 1.05; K.add('v', new THREE.SphereGeometry(0.28, 6, 5), [0xd0302a, 0x2a70d0, 0xe0c030][k % 3], ax + Math.cos(an) * 5, y + 4 + (k % 3), az + Math.sin(an) * 5); } }
    // gate: two stone piers, iron gate, sign arch
    { const gx = X(cA - 62 + 0 - 8), y = th(cA - 62 - 8, cB); for (const s of [-1, 1]) { K.box('stone', ST, gx, y + 3.5, cz + s * 5.2, 2.2, 7, 2.2); K.add('gold', new THREE.SphereGeometry(0.9, 8, 6), GO, gx, y + 7.8, cz + s * 5.2); } K.box('stone', ST, gx, y + 7.2, cz, 2.0, 1.1, 12.6);
      const l = P.label(["MÉNAGERIE DU PALAIS", "Entrée · Jardin zoologique du Roi"], 11, 1.6, {bg: 'rgba(20,36,26,0.96)', color: '#e6c25c'}); l.position.set(gx - 1.05, y + 7.2, cz); l.rotation.y = -Math.PI / 2; g.add(l); const l2 = l.clone(); l2.position.set(gx + 1.05, y + 7.2, cz); l2.rotation.y = Math.PI / 2; g.add(l2);
      for (let k = 0; k < 10; k++) K.cyl('v', IRON, gx, y + 1.8, cz - 3.4 + k * 0.76, 0.05, 0.05, 3.6, 5); P.wall(gx - 1.1, gx + 1.1, cz - 6.3, cz - 4.1, y, y + 7); P.wall(gx - 1.1, gx + 1.1, cz + 4.1, cz + 6.3, y, y + 7); P.zoo = {gx, cx, cz, yc}; }
    g.add(K.build('menagerie-mass')); W3D.root.add(g); P.zooGroup = g; P.addLOD(g, 1400, cx, cz); P.zones.push({x0: X(334), x1: X(160), z0: Z(138), z1: Z(276), note: 'menagerie'}); P.clear(160, 334, 138, 276, 0);
    // the live zoo (clip 21, at the Kings Pond bend) is hidden on staging so the Ménagerie is the one zoo on the estate
    const hideOld = () => { if (W3D.zoo && W3D.zoo.root) { W3D.zoo.root.visible = false; P.status.oldZooHidden = true; } else setTimeout(hideOld, 1500); }; hideOld();
    P.addSpot('zoo-entree', ['menagerie-entree', 'palais-zoo-entree', 'zoo-gate'], P.zoo.gx - 14, 'ground', cz, -90, 'Ménagerie du Palais: entrée', {menu: 'Ménagerie: entrance'});
    P.addSpot('zoo', ['menagerie', 'palais-zoo', 'palais-menagerie'], cx + 12, 'ground', cz - 28 * 0, 90, 'Ménagerie du Palais', {menu: 'Ménagerie du Palais (zoo)'});
    P.addSpot('zoo-elephants', ['palais-elephants'], cx + Math.cos(Math.PI / 8) * 44, 'ground', cz + Math.sin(Math.PI / 8) * 44, 90 - Math.PI / 8 * 57.3 * -1 * 0 - 22.5 + 0, 'Ménagerie: éléphants', {menu: 'Ménagerie: elephants'}); });

  /* ======================= Mars launch complex (SW, near King Philip St) ======================= */
  P.register('lancement', 57, function () {
    const g = new THREE.Group(); g.name = 'palais-lancement'; g.userData.palais = 1; const K = P.Kit(); const pA = 425, pB = 179, y = th(pA, pB) + 0.1, px = X(pA), pz = Z(pB);
    const STEEL = 0xcfd3d6;
    K.cyl('stone', 0xd8cfb8, px, y + 2, pz, 15, 16.5, 4.4, 28); K.cyl('concrete', 0xbdbab2, px, y + 4.5, pz, 14, 14, 0.4, 28); K.cyl('rust', 0xd8cfb8, px, y + 4.9, pz, 15.4, 15.4, 0.6, 28); P.wall(px - 15, px + 15, pz - 15, pz + 15, y, y + 5); P.floor(px - 14.5, px + 14.5, pz - 14.5, pz + 14.5, y + 5.2);
    // ramp up to the pad deck from the south-west gate
    for (let i = 0; i < 10; i++) K.box('stone', ST, px - 8 + 0, y + 0.25 + i * 0.5, pz + 21 - i * 0.9 * 0.0 - i * 0.55, 8, 0.5 + 0, 0.6 * 0 + 0.55);
    K.box('stone', ST, px - 0, y + 2.4, pz + 22.4, 8, 5, 6.5); P.ramp(px - 4, px + 4, pz + 15.4, pz + 25.6, y + 5.2, y, 'z'); P.floor(px - 4, px + 4, pz + 15.4 - 0.2, pz + 15.6, y + 5.2);
    // launch mount + flame trench (dark channel exiting east)
    K.cyl('v', 0x3a3d40, px, y + 7.4, pz, 4.4, 5.2, 2.6, 16); K.box('v', 0x14151a, px + 11, y + 5.15, pz, 22, 0.15, 5.2); K.box('v', 0x14151a, px + 20, y + 4.9, pz, 8, 0.5, 7);
    // Starship-style rocket: stainless body, nose, fins, legs, MARS livery
    const rh = 52, ry = y + 8.7; K.cyl('v', STEEL, px, ry + rh / 2, pz, 4.5, 4.5, rh, 20); K.add('v', new THREE.CylinderGeometry(0.4, 4.5, 14, 20), 0xe2e5e7, px, ry + rh + 7, pz); K.cyl('v', 0x2a2a2e, px, ry + rh * 0.55, pz, 4.52, 4.52, 3.4, 20);
    for (let k = 0; k < 3; k++) { const an = k * 2.094; K.box('v', 0x9a9ea2, px + Math.cos(an) * 5.6, ry + 1.8, pz + Math.sin(an) * 5.6, 3.2, 6, 0.4, -an); K.box('v', 0x9a9ea2, px + Math.cos(an + 1.05) * 4.9, ry + rh - 4, pz + Math.sin(an + 1.05) * 4.9, 2.6, 5, 0.3, -an - 1.05); }
    { const mk = P.label(["MARS", "Palais de l'Étang du Roi"], 7, 3, {bg: 'rgba(0,0,0,0)', color: '#c8362a', bold: true}); mk.position.set(px - 4.7, ry + rh * 0.35, pz); mk.rotation.y = -Math.PI / 2; g.add(mk); const mk2 = mk.clone(); mk2.position.set(px + 4.7, ry + rh * 0.35, pz); mk2.rotation.y = Math.PI / 2; g.add(mk2); }
    P.wall(px - 5, px + 5, pz - 5, pz + 5, y + 5, y + 12);
    // service tower: four lattice columns + cross-bracing every 6 m + arms
    const tx = px + 0, tz = pz + 13.5, TH = 82, S = 3.4; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box('v', 0xc0392b, tx + sx * S, y + 5 + TH / 2, tz + sz * S, 0.9, TH, 0.9);
    for (let h = 0; h < TH; h += 6) { for (const [x0, z0, x1, z1] of [[-S, -S, S, -S], [-S, S, S, S]]) { K.box('v', 0xc0392b, tx + (x0 + x1) / 2, y + 5 + h, tz + z0, 2 * S, 0.35, 0.35); K.box('v', 0xc0392b, tx + (x0 + x1) / 2, y + 5 + h + 3, tz + z0, 2 * S * 1.15, 0.25, 0.25, Math.atan2(6, 2 * S) * 0 + 0.0); } for (const sx of [-S, S]) { K.box('v', 0xc0392b, tx + sx, y + 5 + h, tz, 0.35, 0.35, 2 * S); K.box('v', 0xc0392b, tx + sx, y + 5 + h + 3, tz - 0.0, 0.25, 0.25, 2 * S * 1.15); } }
    for (const hy of [56, 70]) K.box('v', 0xa83226, px, y + hy + 1, (pz + tz) / 2, 3, 2.4, tz - pz - 4.6); K.box('v', 0xa83226, tx, y + 5 + TH + 1.2, tz, 9, 2.4, 9); K.cyl('v', 0xa83226, tx, y + 5 + TH + 5, tz, 0.15, 0.15, 6, 5); K.add('light', new THREE.SphereGeometry(0.5, 6, 5), 0xffffff, tx, y + 5 + TH + 8.2, tz);
    P.wall(tx - S - 0.5, tx + S + 0.5, tz - S - 0.5, tz + S + 0.5, y + 5, y + 5 + TH);
    // cryogenic tanks (stone-clad bases) + spheres
    for (let i = 0; i < 3; i++) { const bx = px + 34, bz = pz - 14 + i * 12; K.cyl('stone', ST, bx, y + 1.6, bz, 5.2, 5.4, 3.2, 20); K.cyl('v', 0xeeeeee, bx, y + 10, bz, 4.6, 4.6, 14, 20); K.add('v', new THREE.SphereGeometry(4.6, 14, 8, 0, 6.283, 0, 1.57), 0xeeeeee, bx, y + 17, bz); P.wall(bx - 5, bx + 5, bz - 5, bz + 5, y, y + 17); }
    for (let i = 0; i < 2; i++) { const bx = px + 48, bz = pz - 8 + i * 14; K.add('v', new THREE.SphereGeometry(5, 14, 10), 0xe8e8e8, bx, y + 8.4, bz); K.cyl('stone', ST, bx, y + 2, bz, 4.2, 5, 4, 12); P.wall(bx - 5, bx + 5, bz - 5, bz + 5, y, y + 13); }
    for (let i = 0; i < 6; i++) K.cyl('v', 0x8a8e92, px + 20 + i * 2.5 * 0 + 14, y + 0.7, pz - 15 + i * 0 + 0, 0.25, 0.25, 12 * 0.2 + 0.1, 6);
    // control building: stone pavilion with copper roof and dark glass band
    pavilion(K, pA - 35, pB - 24 + 0, 26, 14, 8, y, 0xffffff); pavilion(K, pA - 35, pB + 40 - 20, 14, 10, 6, y, 0xffffff);
    // perimeter: low stone wall + gate piers + sign
    for (const [a0, b0, a1, b1] of [[352, 120, 498, 120], [352, 238, 498, 238], [352, 120, 352, 238], [498, 120, 498, 238]]) { const L = Math.hypot(a1 - a0, b1 - b0), n = Math.round(L / 3); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, aa = a0 + (a1 - a0) * t0, bb = b0 + (b1 - b0) * t0, a2 = a0 + (a1 - a0) * t1, b2 = b0 + (b1 - b0) * t1; if (a0 === 352 && a1 === 352 && Math.abs((bb + b2) / 2 - 179) < 6) continue; const my = th((aa + a2) / 2, (bb + b2) / 2); AB(K, 'rust', 0xe0d6bc, Math.min(aa, a2) - (a0 === a1 ? 0.5 : 0), Math.max(aa, a2) + (a0 === a1 ? 0.5 : 0), Math.min(bb, b2) - (b0 === b1 ? 0.5 : 0), Math.max(bb, b2) + (b0 === b1 ? 0.5 : 0), my - 1, my + 1.7); } }
    { const gx = 352, gy = th(gx, 179); for (const s of [-1, 1]) { K.box('stone', ST, X(gx), gy + 2.5, Z(179 + s * 6), 1.8, 5, 1.8); K.add('gold', new THREE.SphereGeometry(0.7, 8, 6), GO, X(gx), gy + 5.6, Z(179 + s * 6)); }
      const l = P.label(["AIRE DE LANCEMENT · MARS", "Palais de l'Étang du Roi"], 8, 1.4, {bg: 'rgba(28,28,34,0.95)', color: '#e6c25c'}); l.position.set(X(gx - 0.2), gy + 4.2, Z(179)); l.rotation.y = -Math.PI / 2; g.add(l); }
    g.add(K.build('lancement-mass')); W3D.root.add(g); P.launchGroup = g; P.addLOD(g, 2200, px, pz); P.zones.push({x0: X(504), x1: X(346), z0: Z(114), z1: Z(244), note: 'lancement'}); P.clear(346, 504, 114, 244, 0);
    // rocket click proxy -> same Mars-trip entry as the Bridgewater pad (W3D.goMars), with a short on-site countdown
    const sc = document.querySelector('a-scene'); let busy = false;
    const rocket = new THREE.Group(); P.rocketPos = {x: px, y: ry, z: pz};
    const launch = () => { if (busy) return; busy = true; const hud = P.hud, T = [5, 4, 3, 2, 1]; let i = 0; const tick = () => { if (i < T.length) { hud('T-' + T[i++] + '…'); setTimeout(tick, 900); } else { hud('Liftoff - Mars'); const t0 = performance.now(), flame = new THREE.Mesh(new THREE.ConeGeometry(3.4, 14, 10), new THREE.MeshBasicMaterial({color: 0xffa040, transparent: true, opacity: 0.85})); flame.rotation.x = Math.PI; flame.position.set(px, ry - 6, pz); W3D.root.add(flame);
          const body = g.children.find(c => /lancement-mass/.test(c.name)); const anim = () => { const t = (performance.now() - t0) / 1000; flame.scale.set(1 + 0.15 * Math.sin(t * 30), 1 + 0.4 * Math.random(), 1); flame.position.y = ry - 6 + Math.pow(t, 2) * 4; if (t < 4) setTimeout(anim, 16); else { W3D.root.remove(flame); const go = window.W3D && W3D.goMars; if (typeof go === 'function') go(); else hud('Red Planet Lounge is not available right now - you are still in Fowling Pond'); busy = false; } }; anim(); } }; tick(); };
    P.launchToMars = launch;
    if (sc) { const e = document.createElement('a-entity'); e.setAttribute('class', 'btn'); e.setAttribute('id', 'palais-rocket'); e.setAttribute('position', px + ' ' + (ry + rh / 2) + ' ' + pz); e.setAttribute('geometry', 'primitive: cylinder; radius: 5; height: ' + rh); e.setAttribute('material', 'shader: flat; transparent: true; opacity: 0; depthWrite: false'); e.addEventListener('click', ev => { const ce = ev.detail && ev.detail.cursorEl, lc = ce && ce.getAttribute && ce.getAttribute('laser-controls'); if (lc && /left/.test(typeof lc === 'string' ? lc : lc.hand)) return; launch(); }); sc.appendChild(e); P.rocketEl = e; }
    P.addSpot('palais-lancement', ['lancement', 'palais-launch', 'palais-fusee', 'palais-mars'], X(344), 'ground', Z(179), -90, "Aire de lancement · Mars (click the rocket to launch)", {menu: 'Mars launch complex'});
    P.addSpot('palais-lancement-pad', ['launch-pad-palace'], px - 2, th(pA, pB) + 5.3, pz + 14, 180, 'Launch deck (click the rocket)', {menu: 'Launch deck'});
  });
})();
