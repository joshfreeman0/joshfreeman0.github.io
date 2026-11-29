/* Debutante ballrooms (staging only, Nov 28 2026, Josh: "add a debutante ballroom inside the Palais de l'Etang du Roi AND one inside the
   Versailles chateau"). One shared builder (FP_DEBBAL.build) draws a formal ballroom in a local frame (x along the room: orchestra at -x,
   presentation entrance at +x; z across; y up from the finished floor), and two adapters place it:
   - Palais: dresses the Rotonde (the public double-height grand salon de bal, NOT in the private wing): orchestra stage at the garden
     gallery end, a presentation dais with steps at the Vestibule d'honneur doors, round tables in white linen down both sides, crystal
     chandeliers, marble dance floor. Spot palais-bal. Also the long banquet tables in the Vestibule d'honneur (cotillion Thursday).
   - Versailles: a 50 x 38 m, 15 m high ballroom inside the Aile du Nord (s -79..-41, p 150..200; the wing is s -80..-40), parquet de
     Versailles dance floor in a marble surround, tall arched windows on the garden wall facing arched mirrors, coffered gilt ceiling,
     a balcony with a grand staircase for the presentation, an orchestra stage, and a garden door at p 183. Spot versailles-bal.
   Lean: every ballroom is a few merged meshes (one per material), no real lights (emissive candles, crystals and panes); built on approach,
   hidden when far. No names anywhere; plaques blank. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const GOLD = 0xd6ad4a, IVORY = 0xfbf8f1, LINEN = 0xfdfcf8, CREAM = 0xf1e8d4, BLACK = 0x18161a, BRASS = 0xc9a24a;
  const hud = m => { if (W3D.toast) W3D.toast(m, 3500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); };

  /* ---------------- textures ---------------- */
  const TX = {};
  function canvasTex(T, w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace || t.colorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = LITE ? 2 : 4; return t; }
  function parquetTex(T) { return TX.parq || (TX.parq = canvasTex(T, 256, 256, (g, w, h) => {      // parquet de Versailles: lattice of diagonal strips in a square panel
    g.fillStyle = '#9a6a3c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = ['#a8743f', '#8f5f33', '#b07d48', '#9c6b3a'][i % 4]; g.fillRect(0, i * 10, w, 9); }
    g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 4); g.strokeStyle = 'rgba(60,35,15,0.55)'; g.lineWidth = 6;
    for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(k * 45, -200); g.lineTo(k * 45, 200); g.stroke(); g.beginPath(); g.moveTo(-200, k * 45); g.lineTo(200, k * 45); g.stroke(); }
    g.restore(); g.strokeStyle = '#6e4524'; g.lineWidth = 10; g.strokeRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,210,0.08)'; g.fillRect(0, 0, w, h / 2); })); }
  function marbleTex(T) { return TX.marb || (TX.marb = canvasTex(T, 256, 256, (g, w, h) => {       // cream and grey marble squares set on the diagonal
    g.fillStyle = '#efe9dc'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#8d8f93'; g.beginPath(); g.moveTo(w / 2, h / 2 - 34); g.lineTo(w / 2 + 34, h / 2); g.lineTo(w / 2, h / 2 + 34); g.lineTo(w / 2 - 34, h / 2); g.fill();
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) { g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x + 34, y); g.lineTo(x, y + 34); g.lineTo(x - 34, y); g.fill(); }
    g.strokeStyle = 'rgba(150,140,120,0.35)'; g.lineWidth = 1; for (let i = 0; i < 14; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 50; y += Math.random() * 30; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(120,110,95,0.5)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); })); }
  function ceilTex(T) { return TX.ceil || (TX.ceil = canvasTex(T, 512, 256, (g, w, h) => {          // painted sky for the ceiling panel
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#9cc0e4'); gr.addColorStop(1, '#d9e6f2'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,250,240,' + (0.25 + Math.random() * 0.35) + ')'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 60, 10 + Math.random() * 25, Math.random(), 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,215,140,0.25)'; g.beginPath(); g.ellipse(w / 2, h / 2, 90, 50, 0, 0, 7); g.fill(); })); }
  function doorTex(T) { return TX.door || (TX.door = canvasTex(T, 64, 128, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#ffe2a8'); gr.addColorStop(1, '#fff6e2'); g.fillStyle = gr; g.fillRect(0, 0, w, h); })); }

  /* ---------------- merged kit: buckets by material, planar UVs in metres ---------------- */
  function Kit(T) {
    const parts = {}, m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3();
    const K = {
      add(key, g, color, x, y, z, rx, ry, rz, sx, sy, sz) { e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); v.set(x || 0, y || 0, z || 0); s3.set(sx || 1, sy || sx || 1, sz || sx || 1);
        m4.compose(v, q, s3); const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose(); n.applyMatrix4(m4); (parts[key] = parts[key] || []).push([n, new T.Color(color)]); },
      box(key, color, x0, x1, y0, y1, z0, z1, ry) { K.add(key, new T.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), color, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, ry || 0, 0); },
      cyl(key, color, x, y, z, rt, rb, h, seg, open) { K.add(key, new T.CylinderGeometry(rt, rb, h, seg || 10, 1, !!open), color, x, y, z); },
      build(name, mats) { const grp = new T.Group(); grp.name = name;
        Object.keys(parts).forEach(key => { const list = parts[key]; let n = 0; list.forEach(([g]) => { n += g.attributes.position.count; });
          const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0; const tile = mats[key].userData.tile || 4;
          list.forEach(([g, c]) => { const p = g.attributes.position.array, nn = g.attributes.normal.array, cnt = g.attributes.position.count; pos.set(p, o * 3); nor.set(nn, o * 3);
            for (let i = 0; i < cnt; i++) { const j = (o + i) * 3; col[j] = c.r; col[j + 1] = c.g; col[j + 2] = c.b; const ax = Math.abs(nn[i * 3]), ay = Math.abs(nn[i * 3 + 1]), az = Math.abs(nn[i * 3 + 2]);
              let u, w; if (ay >= ax && ay >= az) { u = p[i * 3]; w = p[i * 3 + 2]; } else if (ax >= az) { u = p[i * 3 + 2]; w = p[i * 3 + 1]; } else { u = p[i * 3]; w = p[i * 3 + 1]; } uv[(o + i) * 2] = u / tile; uv[(o + i) * 2 + 1] = w / tile; }
            o += cnt; g.dispose(); });
          const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3));
          out.setAttribute('color', new T.BufferAttribute(col, 3)); out.setAttribute('uv', new T.BufferAttribute(uv, 2)); out.computeBoundingSphere();
          const me = new T.Mesh(out, mats[key]); me.name = name + ':' + key; me.receiveShadow = false; me.castShadow = false; grp.add(me); });
        Object.keys(parts).forEach(k => delete parts[k]); return grp; } };
    return K;
  }
  let MATS = null;
  function mats(T) { if (MATS) return MATS; const L = o => new T.MeshLambertMaterial(Object.assign({vertexColors: true}, o));
    MATS = {
      v: L({emissive: 0x403a30}),                                       // plaster, linen, wood, velvet (vertex colour), lifted so interiors never go black
      gold: L({emissive: 0x5a4210}), vd: L({emissive: 0x403a30, side: T.DoubleSide}),
      glow: new T.MeshBasicMaterial({vertexColors: true}),             // candles, crystals, lit panes, mirrors
      parq: L({map: parquetTex(T), emissive: 0x2a1c10}), marb: L({map: marbleTex(T), emissive: 0x3a362e}),
      ceil: new T.MeshBasicMaterial({map: ceilTex(T), side: T.DoubleSide})
    };
    MATS.parq.userData.tile = 2.4; MATS.marb.userData.tile = 1.6; MATS.v.userData.tile = 4; MATS.vd.userData.tile = 4; MATS.gold.userData.tile = 4; MATS.glow.userData.tile = 4;
    return MATS; }

  /* ---------------- furniture ---------------- */
  function chair(K, T, x, z, face, y) { y = y || 0; const c = Math.cos(face), s = Math.sin(face), bx = x - c * 0.2, bz = z - s * 0.2;   // gold Chiavari chair facing angle 'face'
    K.add('gold', new T.BoxGeometry(0.4, 0.44, 0.4), GOLD, x, y + 0.22, z, 0, -face, 0, 1, 1, 1);
    K.add('v', new T.BoxGeometry(0.42, 0.06, 0.42), IVORY, x, y + 0.47, z, 0, -face, 0);
    K.add('gold', new T.BoxGeometry(0.05, 0.5, 0.4), GOLD, bx, y + 0.74, bz, 0, -face, 0); }
  function roundTable(K, T, x, z, y, seats, rose) { y = y || 0; seats = seats || 8;
    K.cyl('v', LINEN, x, y + 0.765, z, 0.86, 0.86, 0.03, 18);                          // white linen top
    K.cyl('v', LINEN, x, y + 0.38, z, 0.86, 0.92, 0.76, 18, true);                     // floor-length skirt
    K.cyl('gold', GOLD, x, y + 0.98, z, 0.03, 0.09, 0.42, 6);                           // candelabra
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; K.cyl('glow', 0xfff3cf, x + Math.cos(a) * 0.14, y + 1.25, z + Math.sin(a) * 0.14, 0.018, 0.018, 0.14, 5); }
    K.add('v', new T.SphereGeometry(0.16, 8, 6), rose || 0xf4cdd4, x, y + 0.86, z, 0, 0, 0, 1, 0.55, 1);   // low flower ring
    for (let i = 0; i < seats; i++) { const a = i / seats * 6.283 + 0.2; K.cyl('v', 0xffffff, x + Math.cos(a) * 0.55, y + 0.79, z + Math.sin(a) * 0.55, 0.12, 0.12, 0.01, 10); chair(K, T, x + Math.cos(a) * 1.18, z + Math.sin(a) * 1.18, a + Math.PI, y); } }
  function longTable(K, T, x0, x1, z, y, w) { y = y || 0; w = w || 1.3;                // banquet table along x
    K.box('v', LINEN, x0, x1, y + 0.74, y + 0.78, z - w / 2, z + w / 2); K.box('v', LINEN, x0 - 0.01, x1 + 0.01, y, y + 0.74, z - w / 2 - 0.01, z - w / 2 + 0.01); K.box('v', LINEN, x0 - 0.01, x1 + 0.01, y, y + 0.74, z + w / 2 - 0.01, z + w / 2 + 0.01);
    K.box('v', LINEN, x0 - 0.01, x0 + 0.01, y, y + 0.74, z - w / 2, z + w / 2); K.box('v', LINEN, x1 - 0.01, x1 + 0.01, y, y + 0.74, z - w / 2, z + w / 2);
    for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.75) { chair(K, T, x, z - w / 2 - 0.45, Math.PI / 2, y); chair(K, T, x, z + w / 2 + 0.45, -Math.PI / 2, y);
      K.cyl('v', 0xffffff, x, y + 0.79, z - w / 2 + 0.28, 0.12, 0.12, 0.01, 10); K.cyl('v', 0xffffff, x, y + 0.79, z + w / 2 - 0.28, 0.12, 0.12, 0.01, 10); }
    for (let x = x0 + 1.5; x < x1 - 1; x += 3) { K.cyl('gold', GOLD, x, y + 1.0, z, 0.03, 0.1, 0.45, 6); for (const d of [-0.15, 0, 0.15]) K.cyl('glow', 0xfff3cf, x + d, y + 1.3, z, 0.018, 0.018, 0.16, 5);
      K.add('v', new T.SphereGeometry(0.2, 8, 6), x % 2 ? 0xc9824a : 0xe8b04a, x + 0.75, y + 0.88, z, 0, 0, 0, 1.4, 0.6, 1); } }   // candelabra + autumn flowers
  function chandelier(K, T, x, z, yb, s, top) {                                         // crystal chandelier, bottom finial at yb
    const ring = (r, y, n, drops) => { K.add('gold', new T.TorusGeometry(r, 0.035 * s, 4, 18), GOLD, x, y, z, Math.PI / 2, 0, 0);
      for (let i = 0; i < n; i++) { const a = i / n * 6.283; K.add('glow', new T.OctahedronGeometry(0.075 * s, 0), 0xeaf2ff, x + Math.cos(a) * r, y - 0.12 * s, z + Math.sin(a) * r, 0, a, 0, 1, 1.8, 1);
        if (drops) K.add('glow', new T.OctahedronGeometry(0.05 * s, 0), 0xdde8ff, x + Math.cos(a) * r, y - 0.32 * s, z + Math.sin(a) * r, 0, a, 0, 1, 1.6, 1); } };
    K.add('glow', new T.OctahedronGeometry(0.16 * s, 0), 0xeaf2ff, x, yb + 0.16 * s, z, 0, 0, 0, 1, 1.8, 1);
    K.cyl('gold', GOLD, x, yb + 1.3 * s, z, 0.05 * s, 0.07 * s, 2.4 * s, 6);
    ring(1.15 * s, yb + 0.9 * s, LITE ? 12 : 18, true); ring(0.82 * s, yb + 1.45 * s, LITE ? 10 : 14, true); ring(0.48 * s, yb + 1.95 * s, 10, false);
    for (let i = 0; i < (LITE ? 8 : 12); i++) { const a = i / (LITE ? 8 : 12) * 6.283 + 0.13; K.cyl('glow', 0xfff1c4, x + Math.cos(a) * 1.15 * s, yb + 1.06 * s, z + Math.sin(a) * 1.15 * s, 0.03 * s, 0.03 * s, 0.22 * s, 5); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; K.cyl('glow', 0xfff1c4, x + Math.cos(a) * 0.82 * s, yb + 1.6 * s, z + Math.sin(a) * 0.82 * s, 0.028 * s, 0.028 * s, 0.2 * s, 5); }
    K.add('glow', new T.SphereGeometry(0.3 * s, 8, 6), 0xfff4d6, x, yb + 1.0 * s, z);    // the glowing heart
    if (top > yb + 2.6 * s) K.cyl('gold', BRASS, x, (top + yb + 2.5 * s) / 2, z, 0.025, 0.025, top - yb - 2.5 * s, 4); }
  function stage(K, T, x0, x1, zh, h, shell) {                                          // orchestra stage against the -x end, apron toward +x
    const ap = 1.3; K.box('v', 0x5a1420, x0, x1, 0, h, -zh, zh); K.add('v', new T.CylinderGeometry(zh, zh, h, 24, 1, false, 0, Math.PI), 0x5a1420, x1, h / 2, 0, 0, 0, 0, ap / zh, 1, 1);
    K.box('parq', 0xffffff, x0, x1, h, h + 0.02, -zh, zh); K.add('parq', new T.CylinderGeometry(zh, zh, 0.02, 24, 1, false, 0, Math.PI), 0xffffff, x1, h + 0.01, 0, 0, 0, 0, ap / zh, 1, 1);
    K.box('gold', GOLD, x0, x1, h - 0.1, h, zh - 0.04, zh + 0.03); K.box('gold', GOLD, x0, x1, h - 0.1, h, -zh - 0.03, -zh + 0.04);
    for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI; K.cyl('glow', 0xfff1c4, x1 + Math.sin(t) * ap * 1.01, h - 0.15, Math.cos(t) * zh * 1.0, 0.035, 0.035, 0.05, 5); }   // footlights
    if (shell) { const prof = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI / 2; prof.push(new T.Vector2(Math.max(0.05, zh * Math.cos(t)), shell * Math.sin(t))); }
      const sc0 = x1 - 0.2, ks = (x1 - x0 - 0.4) / zh; K.add('vd', new T.LatheGeometry(prof, 16, Math.PI, Math.PI), CREAM, sc0, h, 0, 0, 0, 0, ks, 1, 1);   // half-dome sound shell open toward +x
      for (let k = 0; k <= 8; k++) { const a = Math.PI + k / 8 * Math.PI, cx = sc0 + Math.sin(a) * zh * ks * 0.97, cz = Math.cos(a) * zh * 0.97; K.box('gold', GOLD, cx - 0.08, cx + 0.08, h, h + shell * 0.55, cz - 0.08, cz + 0.08); } }
    // orchestra in arcs round the conductor at the front: chairs + music stands, grand piano, harp, double basses
    const y = h + 0.02, depth = x1 - x0, cf = x1 - 0.5, r1 = depth * 0.42, r2 = depth * 0.75, zs = (zh - 0.8) / r2;
    [[r1, 7], [r2, 11]].forEach(([r, n]) => { for (let i = 0; i < n; i++) { const a = -1.2 + i / (n - 1) * 2.4, px = cf - Math.cos(a) * r, pz = Math.sin(a) * r * zs, f = Math.atan2(-pz, cf - px);
      chair(K, T, px, pz, f, y); const sx = px + Math.cos(f) * 0.6, sz = pz + Math.sin(f) * 0.6; K.cyl('v', BLACK, sx, y + 0.5, sz, 0.012, 0.012, 1.0, 4); K.add('v', new T.BoxGeometry(0.04, 0.3, 0.44), BLACK, sx, y + 1.05, sz, 0, -f, 0.35); } });
    const pz = -zh + 1.3, px0 = x0 + 0.5; K.box('v', BLACK, px0, px0 + 1.8, y + 0.62, y + 0.92, pz - 0.72, pz + 0.72); K.add('v', new T.BoxGeometry(1.7, 0.03, 1.4), BLACK, px0 + 0.95, y + 1.28, pz + 0.25, 0.55, 0, 0);
    for (const [dx, dz] of [[0.25, -0.55], [0.25, 0.55], [1.6, 0]]) K.cyl('v', BLACK, px0 + dx, y + 0.31, pz + dz, 0.05, 0.05, 0.62, 5);
    const hz = zh - 1.2, hx = x0 + 0.8; K.add('gold', new T.BoxGeometry(0.08, 1.75, 0.08), GOLD, hx, y + 0.88, hz, 0, 0, 0.16); K.add('gold', new T.BoxGeometry(0.9, 0.08, 0.08), GOLD, hx + 0.35, y + 1.7, hz, 0, 0, -0.35);
    K.add('v', new T.BoxGeometry(0.12, 1.4, 0.12), 0x8a5a2c, hx + 0.6, y + 0.9, hz, 0, 0, -0.55);
    for (const bz of [hz - 1.0, hz - 1.7]) { K.add('v', new T.SphereGeometry(0.32, 8, 6), 0x6a3a1a, hx - 0.3, y + 0.55, bz, 0, 0, 0, 0.6, 1.4, 0.5); K.cyl('v', BLACK, hx - 0.3, y + 1.4, bz, 0.03, 0.03, 0.9, 4); }
    K.box('v', 0x5a1420, cf - 0.3, cf + 0.3, y, y + 0.25, -0.35, 0.35); K.cyl('v', BLACK, cf + 0.25, y + 0.75, 0, 0.015, 0.015, 1.0, 4); }
  function mirrorPanel(K, T, x, z, y0, y1, w, nz, glassCol) {                           // arched mirror or window on a wall facing +z (nz=1) or -z (nz=-1)
    const zz = z + nz * 0.02, r = w / 2; K.box('glow', glassCol, x - r, x + r, y0, y1 - r, zz - 0.02, zz + 0.02);
    K.add('glow', new T.CircleGeometry(r, 12, 0, Math.PI), glassCol, x, y1 - r, zz + nz * 0.021, 0, nz > 0 ? 0 : Math.PI, 0);
    for (let k = 1; k < 4; k++) K.box('gold', GOLD, x - r, x + r, y0 + (y1 - r - y0) * k / 4 - 0.025, y0 + (y1 - r - y0) * k / 4 + 0.025, zz + nz * 0.02, zz + nz * 0.05);
    K.box('gold', GOLD, x - 0.025, x + 0.025, y0, y1 - r, zz + nz * 0.02, zz + nz * 0.05);
    K.box('gold', GOLD, x - r - 0.14, x - r, y0 - 0.14, y1 - r, zz, zz + nz * 0.08); K.box('gold', GOLD, x + r, x + r + 0.14, y0 - 0.14, y1 - r, zz, zz + nz * 0.08); K.box('gold', GOLD, x - r - 0.14, x + r + 0.14, y0 - 0.14, y0, zz, zz + nz * 0.08);
    K.add('gold', new T.TorusGeometry(r + 0.07, 0.07, 4, 12, Math.PI), GOLD, x, y1 - r, zz + nz * 0.04, 0, 0, 0); }
  function sconce(K, T, x, y, z, nz) { K.box('gold', GOLD, x - 0.08, x + 0.08, y - 0.3, y + 0.1, z, z + nz * 0.12); for (const d of [-0.2, 0, 0.2]) K.cyl('glow', 0xfff1c4, x + d, y + 0.2, z + nz * 0.2, 0.025, 0.025, 0.18, 5); }

  /* ---------------- room builder (local frame) ----------------
     o: {L, W, H, shell, doors:[{x,w,h}] on the z- wall, stage:{x0,x1,zh,h,shell}, tables:[[x,z]], chand:[[x,z,yb,s,top]], dance:[x0,x1,z0,z1,key],
         dais:{x0,x1,zh,h,steps}, mezz:{x0,h,stairX,stairW}} */
  function build(T, o) {
    const M = mats(T), K = Kit(T), walls = [], floors = [], ramps = []; let ceilMesh = null;
    const L2 = o.L / 2, W2 = o.W / 2, H = o.H;
    if (o.shell) {
      K.box('marb', 0xffffff, -L2, L2, -0.06, 0, -W2, W2);
      const wallBox = (x0, x1, z0, z1, gaps) => { const along = Math.abs(x1 - x0) > Math.abs(z1 - z0); if (!along) { K.box('v', CREAM, x0, x1, 0, H, z0, z1); walls.push({x0, x1, z0, z1, y0: -1, y1: H}); return; }
        let cur = x0; (gaps || []).slice().sort((a, b) => a.x - b.x).forEach(g => { K.box('v', CREAM, cur, g.x - g.w / 2, 0, H, z0, z1); walls.push({x0: cur, x1: g.x - g.w / 2, z0, z1, y0: -1, y1: H});
          K.box('v', CREAM, g.x - g.w / 2, g.x + g.w / 2, g.h, H, z0, z1); cur = g.x + g.w / 2; }); K.box('v', CREAM, cur, x1, 0, H, z0, z1); walls.push({x0: cur, x1, z0, z1, y0: -1, y1: H}); };
      wallBox(-L2 - 0.4, L2 + 0.4, -W2 - 0.4, -W2, o.doors); wallBox(-L2 - 0.4, L2 + 0.4, W2, W2 + 0.4); wallBox(-L2 - 0.4, -L2, -W2, W2); wallBox(L2, L2 + 0.4, -W2, W2);
      // dado, cornice, coffered ceiling with the painted sky
      for (const sz of [-1, 1]) { K.box('v', 0xe6dcc4, -L2, L2, 0, 1.0, sz * W2 - sz * 0.08, sz * W2); K.box('gold', GOLD, -L2, L2, 1.0, 1.08, sz * W2 - sz * 0.1, sz * W2); K.box('gold', GOLD, -L2, L2, H - 0.7, H - 0.4, sz * W2 - sz * 0.35, sz * W2); }
      for (const sx of [-1, 1]) { K.box('gold', GOLD, sx * L2 - sx * 0.35, sx * L2, H - 0.7, H - 0.4, -W2, W2); }
      K.box('glow', 0xe6dcc4, -L2, L2, H, H + 0.3, -W2, W2);
      const cw = 4.2; for (let x = -L2; x <= L2 + 0.01; x += o.L / Math.round(o.L / cw)) K.box('gold', GOLD, x - 0.12, x + 0.12, H - 0.35, H, -W2, W2);
      for (let z = -W2; z <= W2 + 0.01; z += o.W / Math.round(o.W / cw)) K.box('gold', GOLD, -L2, L2, H - 0.35, H, z - 0.12, z + 0.12);
      ceilMesh = new T.Mesh(new T.PlaneGeometry(o.L * 0.5, o.W * 0.45), M.ceil); ceilMesh.rotation.x = Math.PI / 2; ceilMesh.position.y = H - 0.45; K.box('gold', GOLD, -o.L * 0.25 - 0.2, o.L * 0.25 + 0.2, H - 0.42, H - 0.36, -o.W * 0.225 - 0.2, o.W * 0.225 + 0.2);
      // pilasters + windows (garden wall, z-) facing mirrors (z+)
      const step = o.L / Math.round(o.L / 4.6);
      for (let x = -L2 + step / 2; x < L2; x += step) { for (const sz of [-1, 1]) { K.box('v', 0xf6f0e2, x - step / 2 - 0.35, x - step / 2 + 0.35, 0, H - 0.7, sz * W2 - sz * 0.25, sz * W2); K.box('gold', GOLD, x - step / 2 - 0.4, x - step / 2 + 0.4, H - 1.5, H - 0.7, sz * W2 - sz * 0.3, sz * W2); }
        const nearDoor = (o.doors || []).some(d => Math.abs(d.x - x) < d.w / 2 + 1.4), inMezz = o.mezz && x > o.mezz.x0 - 1.2;
        if (!nearDoor) mirrorPanel(K, T, x, -W2, 1.4, inMezz ? o.mezz.h - 0.4 : H - 2.4, step - 1.8, 1, 0xd8e8f6);   // tall arched windows (lit panes)
        mirrorPanel(K, T, x, W2, 1.4, inMezz ? o.mezz.h - 0.4 : H - 2.4, step - 1.8, -1, 0xb8c6d0);                  // arched mirrors opposite
        sconce(K, T, x - step / 2, 3.2, -W2 + 0.25, 1); sconce(K, T, x - step / 2, 3.2, W2 - 0.25, -1); }
      (o.doors || []).forEach(d => { K.box('gold', GOLD, d.x - d.w / 2 - 0.25, d.x - d.w / 2, 0, d.h + 0.25, -W2 + 0.02, -W2 + 0.1); K.box('gold', GOLD, d.x + d.w / 2, d.x + d.w / 2 + 0.25, 0, d.h + 0.25, -W2 + 0.02, -W2 + 0.1); K.box('gold', GOLD, d.x - d.w / 2 - 0.25, d.x + d.w / 2 + 0.25, d.h, d.h + 0.6, -W2 + 0.02, -W2 + 0.12); });
    }
    if (o.dance) { const [x0, x1, z0, z1] = o.dance; K.box(o.dance[4] || 'parq', 0xffffff, x0, x1, 0, 0.012, z0, z1); K.box('gold', GOLD, x0 - 0.12, x1 + 0.12, 0, 0.016, z0 - 0.12, z0); K.box('gold', GOLD, x0 - 0.12, x1 + 0.12, 0, 0.016, z1, z1 + 0.12); K.box('gold', GOLD, x0 - 0.12, x0, 0, 0.016, z0, z1); K.box('gold', GOLD, x1, x1 + 0.12, 0, 0.016, z0, z1); }
    if (o.stage) { const s = o.stage; stage(K, T, s.x0, s.x1, s.zh, s.h, s.shell); walls.push({x0: s.x0, x1: s.x1 + 1.2, z0: -s.zh, z1: s.zh, y0: -1, y1: s.h}); }
    (o.tables || []).forEach(([x, z, c]) => { roundTable(K, T, x, z, 0, 8, c); walls.push({x0: x - 0.95, x1: x + 0.95, z0: z - 0.95, z1: z + 0.95, y0: -1, y1: 0.8}); });
    (o.longTables || []).forEach(([x0, x1, z]) => { longTable(K, T, x0, x1, z, 0); walls.push({x0, x1, z0: z - 0.7, z1: z + 0.7, y0: -1, y1: 0.8}); });
    (o.chand || []).forEach(c => chandelier(K, T, c[0], c[1], c[2], c[3], c[4]));
    if (o.dais) {                                                                       // presentation dais at +x: steps down to the room and up from the doors
      const d = o.dais, n = d.steps || 4, rh = d.h / n, fr = d.front || 1.4, bk = d.back || 1.4;
      K.box('marb', 0xffffff, d.x0, d.x1, 0, d.h, -d.zh, d.zh); K.box('v', 0x7e1f2a, d.x0 - fr, d.x1 + bk, d.h + 0.001, d.h + 0.012, -1.3, 1.3);
      for (let i = 0; i < n; i++) { const ya = rh * (i + 1); K.box('marb', 0xffffff, d.x0 - fr + fr * i / n, d.x0, 0, ya, -d.zh, d.zh); K.box('v', 0x7e1f2a, d.x0 - fr + fr * i / n, d.x0 - fr + fr * (i + 1) / n, ya, ya + 0.012, -1.3, 1.3);
        K.box('marb', 0xffffff, d.x1, d.x1 + bk - bk * i / n, 0, ya, -d.zh, d.zh); }
      for (const sz of [-1, 1]) { K.box('marb', 0xffffff, d.x0 - fr, d.x1 + bk, d.h, d.h + 0.15, sz * d.zh - 0.12, sz * d.zh + 0.12);
        for (let x = d.x0 - fr + 0.2; x < d.x1 + bk; x += 0.32) K.cyl('marb', 0xffffff, x, d.h + 0.55, sz * d.zh, 0.05, 0.07, 0.8, 6);
        K.box('marb', 0xffffff, d.x0 - fr, d.x1 + bk, d.h + 0.95, d.h + 1.05, sz * d.zh - 0.12, sz * d.zh + 0.12); K.cyl('gold', GOLD, d.x0 - fr, d.h + 1.4, sz * d.zh, 0.06, 0.06, 0.9, 6); K.cyl('glow', 0xfff1c4, d.x0 - fr, d.h + 1.95, sz * d.zh, 0.12, 0.12, 0.25, 8);
        walls.push({x0: d.x0 - fr, x1: d.x1 + bk, z0: sz * d.zh - 0.15, z1: sz * d.zh + 0.15, y0: -1, y1: d.h + 1.05}); }
      floors.push({x0: d.x0, x1: d.x1, z0: -d.zh, z1: d.zh, y: d.h}); ramps.push({x0: d.x0 - fr, x1: d.x0, z0: -d.zh, z1: d.zh, ya: 0, yb: d.h}); ramps.push({x0: d.x1, x1: d.x1 + bk, z0: -d.zh, z1: d.zh, ya: d.h, yb: 0}); }
    if (o.mezz) {                                                                       // balcony across the +x end + the grand staircase down the middle
      const m = o.mezz, h = m.h, x0 = m.x0, sx = m.stairX, sw = m.stairW, n = Math.round(h / 0.18);
      K.box('v', CREAM, x0, L2, h - 0.5, h, -W2, W2); K.box('marb', 0xffffff, x0, L2, h, h + 0.02, -W2, W2); K.box('gold', GOLD, x0 - 0.05, x0 + 0.05, h - 0.5, h, -W2, W2);
      for (const z of [-W2 + 2, -sw / 2 - 2, sw / 2 + 2, W2 - 2]) { K.cyl('marb', 0xffffff, x0 + 0.4, (h - 0.5) / 2, z, 0.32, 0.36, h - 0.5, 12); K.box('gold', GOLD, x0 + 0.05, x0 + 0.75, h - 0.85, h - 0.5, z - 0.35, z + 0.35); }
      for (const [z0, z1] of [[-W2, -sw / 2], [sw / 2, W2]]) { K.box('marb', 0xffffff, x0, x0 + 0.24, h, h + 0.12, z0, z1); K.box('marb', 0xffffff, x0, x0 + 0.24, h + 0.95, h + 1.05, z0, z1);
        for (let z = z0 + 0.15; z < z1; z += 0.3) K.cyl('marb', 0xffffff, x0 + 0.12, h + 0.53, z, 0.05, 0.07, 0.82, 6); walls.push({x0: x0 - 0.1, x1: x0 + 0.3, z0, z1, y0: h - 0.2, y1: h + 1.05}); }
      K.box('v', 0xd8cbb0, L2 - 0.02, L2, h, h + 5.2, -2.4, 2.4); K.add('glow', new T.PlaneGeometry(3.4, 4.6), 0xfff0cc, L2 - 0.03, h + 2.3, 0, 0, -Math.PI / 2, 0);   // presentation doors (lit)
      K.box('gold', GOLD, L2 - 0.15, L2, h, h + 5.0, -2.0, -1.7); K.box('gold', GOLD, L2 - 0.15, L2, h, h + 5.0, 1.7, 2.0); K.box('gold', GOLD, L2 - 0.15, L2, h + 4.6, h + 5.4, -2.0, 2.0);
      K.box('v', 0xffffff, L2 - 0.12, L2 - 0.02, h + 5.5, h + 6.4, -1.0, 1.0); K.box('gold', GOLD, L2 - 0.14, L2 - 0.1, h + 5.45, h + 6.45, -1.05, 1.05);   // blank cartouche
      for (let i = 0; i < n; i++) { const xa = sx + (x0 - sx) * i / n, xb = sx + (x0 - sx) * (i + 1) / n, yt = h * (i + 1) / n, flare = Math.max(0, (6 - i) * 0.35), ww = sw / 2 + flare;   // marble flight, flaring at the foot
        K.box('marb', 0xffffff, xa, x0, Math.max(0, yt - 0.18 - 0.3), yt, -ww, ww); K.box('v', 0x7e1f2a, xa, xb, yt, yt + 0.012, -sw / 2 + 0.8, sw / 2 - 0.8); }
      for (const sz of [-1, 1]) { const ww = sw / 2; for (let i = 0; i <= n; i += 2) { const x = sx + (x0 - sx) * i / n, yt = h * i / n, wz = ww + Math.max(0, (6 - i) * 0.35); K.cyl('marb', 0xffffff, x, yt + 0.5, sz * wz, 0.05, 0.07, 0.85, 6); }
        const len = Math.hypot(x0 - sx, h), ang = Math.atan2(h, x0 - sx); K.add('marb', new T.BoxGeometry(len, 0.12, 0.26), 0xffffff, (sx + x0) / 2, h / 2 + 0.98, sz * ww, 0, 0, ang);
        K.cyl('gold', GOLD, sx - 0.2, 0.7, sz * (ww + 2.1), 0.1, 0.16, 1.4, 8); K.cyl('glow', 0xfff1c4, sx - 0.2, 1.65, sz * (ww + 2.1), 0.16, 0.16, 0.4, 8);   // newel lamps
        walls.push({x0: sx - 0.2, x1: x0, z0: sz * ww - 0.15, z1: sz * ww + 0.15, y0: -1, y1: h + 1.1}); }
      floors.push({x0, x1: L2, z0: -W2, z1: W2, y: h}); ramps.push({x0: sx, x1: x0, z0: -sw / 2, z1: sw / 2, ya: 0, yb: h}); }
    const g = K.build(o.name || 'debbal', M); if (ceilMesh) g.add(ceilMesh); g.userData.tris = (() => { let t = 0; g.traverse(m => { if (m.isMesh) t += m.geometry.attributes.position.count / 3; }); return Math.round(t); })();
    return {group: g, walls, floors, ramps};
  }
  const API = window.FP_DEBBAL = {build, Kit, mats, roundTable, longTable, chandelier, chair, status: {}};

  /* ======================= Palais adapter (Rotonde = grand salon de bal) ======================= */
  const P = window.FP_PALAIS;
  if (P && P.register) {
    P.register('debutante-ballroom', 43, function () {
      const T = THREE, {X, Z, Y0} = P, F0 = 0.3;
      // local x = a - 22 (stage at the garden gallery end, dais at the Vestibule doors), local z = -b, y from the floor (Y0 + 0.3)
      const tables = []; for (const lx of [-5.6, -1.6, 2.4, 6.4]) for (const lz of [-10, 10]) tables.push([lx, lz, (lx + lz) % 3 ? 0xf4cdd4 : 0xfdf2f4]);
      const r = build(T, {name: 'palais-debutante', L: 29, W: 29, H: 24,
        stage: {x0: -11.9, x1: -8.0, zh: 6.4, h: 0.75, shell: 5.2}, tables,
        dais: {x0: 9.6, x1: 12.9, zh: 3.25, h: 0.72, steps: 4, front: 1.5, back: 1.5},
        chand: [[-4.5, -4.5, 7.4, 1.1, 24.4], [-4.5, 4.5, 7.4, 1.1, 24.4], [4.5, -4.5, 7.4, 1.1, 24.4], [4.5, 4.5, 7.4, 1.1, 24.4], [-13.4, -13.4, 5.2, 0.6, 7.7], [-13.4, 13.4, 5.2, 0.6, 7.7], [13.4, -13.4, 5.2, 0.6, 7.7], [13.4, 13.4, 5.2, 0.6, 7.7]]});
      const g = r.group; g.position.set(X(22), Y0 + F0, Z(0)); g.rotation.y = Math.PI; g.userData.palais = 1;
      // Thursday banquet: two long tables in the Vestibule d'honneur (a 36.75..46.6, b -30..30), centre aisle left clear for the doors
      const rb = build(T, {name: 'palais-banquet', L: 10, W: 60, H: 8, longTables: [[-26.5, -7.5, 0], [7.5, 26.5, 0]], chand: []});
      const gb = rb.group; gb.position.set(X(41.7), Y0 + F0, Z(0)); gb.rotation.y = -Math.PI / 2; gb.userData.palais = 1;   // local x -> +b (world +z), local z -> +a
      const host = P.interiorGroup || W3D.root; host.add(g); host.add(gb);
      const W1 = (lx, lz) => [X(22) - lx, Z(0) - lz];
      r.walls.forEach(w => { const [xa, za] = W1(w.x0, w.z0), [xb, zb] = W1(w.x1, w.z1); P.wall(xa, xb, za, zb, Y0 + F0 + Math.max(w.y0, -0.3), Y0 + F0 + w.y1); });
      r.floors.forEach(f => { const [xa, za] = W1(f.x0, f.z0), [xb, zb] = W1(f.x1, f.z1); P.floor(xa, xb, za, zb, Y0 + F0 + f.y); });
      r.ramps.forEach(q => { const [xa, za] = W1(q.x0, q.z0), [xb, zb] = W1(q.x1, q.z1); P.ramp(xa, xb, za, zb, Y0 + F0 + q.yb, Y0 + F0 + q.ya, 'x'); });   // world x runs opposite to local x
      const W2f = (lx, lz) => [X(41.7) + lz * 0 - lz, Z(0) + lx];   // banquet frame: rotation -90: local x -> world +z, local z -> world -x
      rb.walls.forEach(w => { const [xa, za] = W2f(w.x0, w.z0), [xb, zb] = W2f(w.x1, w.z1); P.wall(xa, xb, za, zb, Y0 + F0, Y0 + F0 + w.y1); });
      P.addSpot('palais-bal', ['palais-debutante', 'palais-bal-des-debutantes', 'debutante-ballroom'], X(33.4), Y0 + F0 + 0.72, Z(0), -90, "Palais de l'Étang du Roi: Bal des débutantes (la Rotonde)", {menu: 'Bal des débutantes'});
      API.status.palais = {tris: g.userData.tris + gb.userData.tris, walls: r.walls.length, ok: true};
    });
  }

  /* ======================= Versailles adapter (Aile du Nord) ======================= */
  const VC = {sc: -60, pc: 175, L: 50, W: 38, H: 15, door: 8, built: false, grp: null};
  function V() { const v = window.JFVR_versailles; if (v && !v.UX) { const AZ = 291.84 * Math.PI / 180; v.UX = Math.sin(AZ); v.UZ = -Math.cos(AZ); } return v; }
  const toLocal = (x, z) => { const [s, p] = V().toL(x, z); return [p - VC.pc, VC.sc - s]; };          // local x = p - 175, local z = -60 - s
  let VR = null;
  function inside(lx, lz) { return (Math.abs(lx) < VC.L / 2 + 0.5 && Math.abs(lz) < VC.W / 2 + 0.5) || (Math.abs(lx - VC.door) < 1.75 && lz < -VC.W / 2 && lz > -VC.W / 2 - 1.7); }
  function vBuild() {
    const T = THREE, v = V(), L2 = VC.L / 2, W2 = VC.W / 2, dx = VC.door;
    const tables = []; for (let x = -15; x <= 12.1; x += 4.5) for (const z of [-15.6, 15.6]) if (!(z < 0 && Math.abs(x - dx) < 3)) tables.push([x, z]);
    for (let x = -12.75; x <= 9.8; x += 4.5) for (const z of [-12, 12]) if (!(z < 0 && Math.abs(x - dx) < 3)) tables.push([x, z, 0xfdf2f4]);
    VR = build(T, {name: 'versailles-debutante', shell: true, L: VC.L, W: VC.W, H: VC.H, doors: [{x: dx, w: 3.4, h: 5.6}],
      dance: [-17.2, 10.6, -9.6, 9.6, 'parq'], stage: {x0: -24.9, x1: -20.2, zh: 7.5, h: 0.9, shell: 6.5}, tables,
      chand: [[-10, 0, 8.6, 1.5, VC.H], [0, 0, 8.6, 1.5, VC.H], [10, 0, 8.6, 1.5, VC.H], [-10, -14, 10.4, 0.85, VC.H], [0, -14, 10.4, 0.85, VC.H], [-10, 14, 10.4, 0.85, VC.H], [0, 14, 10.4, 0.85, VC.H]],
      mezz: {x0: 21, h: 4.5, stairX: 12.8, stairW: 8}});
    // garden door passage through the facade, and the lit doorway seen from the terrace
    const K = Kit(T), M = mats(T), dz0 = -W2 - 0.4, dz1 = -W2 - 1.02;
    for (const sx of [-1, 1]) K.box('v', CREAM, dx + sx * 1.7, dx + sx * 1.9, 0, 5.6, dz1, dz0); K.box('v', CREAM, dx - 1.9, dx + 1.9, 5.6, 6.2, dz1, dz0); K.box('marb', 0xffffff, dx - 1.7, dx + 1.7, -0.06, 0.004, dz1 - 0.6, dz0);
    for (const sx of [-1, 1]) K.box('gold', GOLD, dx + sx * 1.7 - 0.2, dx + sx * 1.7 + 0.2, 0, 6.0, -W2 - 1.32, -W2 - 1.0); K.box('gold', GOLD, dx - 2.0, dx + 2.0, 5.6, 6.4, -W2 - 1.32, -W2 - 1.0);
    K.box('v', 0xe8dcc0, dx - 2.6, dx + 2.6, 6.4, 7.0, -W2 - 1.5, -W2 - 1.0);
    const gd = K.build('versailles-debutante-door', M);
    const lit = new T.Mesh(new T.PlaneGeometry(3.4, 5.6), new T.MeshBasicMaterial({map: doorTex(T), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4}));
    lit.position.set(dx, 2.8, -W2 - 1.04); lit.rotation.y = Math.PI; lit.name = 'versailles-debutante-doorway';
    const root = new T.Group(); root.name = 'versailles-debutante-root'; root.position.set(v.GX, 14.6, v.GZ); root.rotation.y = -Math.atan2(v.UZ, v.UX);
    const g = new T.Group(); g.name = 'versailles-debutante-frame'; g.position.set(VC.sc, 0.12, VC.pc); g.rotation.y = -Math.PI / 2; g.add(VR.group, gd, lit); root.add(g);
    (W3D.root || document.querySelector('a-scene').object3D).add(root); VC.grp = root; VC.built = true;
    VC.y0 = 14.6 + 0.12; API.status.versailles = {tris: VR.group.userData.tris, walls: VR.walls.length};
  }
  function vGround(x, z, y) { if (!VC.built || !VC.grp.visible) return null; const [lx, lz] = toLocal(x, z); if (!inside(lx, lz)) return null;
    let best = VC.y0; for (const f of VR.floors) if (lx >= f.x0 && lx <= f.x1 && lz >= f.z0 && lz <= f.z1 && VC.y0 + f.y <= y + 0.7) best = Math.max(best, VC.y0 + f.y);
    for (const r of VR.ramps) if (lx >= r.x0 && lx <= r.x1 && lz >= r.z0 && lz <= r.z1) { const yy = VC.y0 + r.ya + (r.yb - r.ya) * (lx - r.x0) / (r.x1 - r.x0); if (yy <= y + 0.7) best = Math.max(best, yy); }
    return best; }
  function vBlocked(x, z, y) { if (!VC.built || !VC.grp.visible) return false; const [lx, lz] = toLocal(x, z); if (!inside(lx, lz)) return false; const fy = y - VC.y0;
    for (const w of VR.walls) if (lx > w.x0 - 0.28 && lx < w.x1 + 0.28 && lz > w.z0 - 0.28 && lz < w.z1 + 0.28 && w.y1 > fy + 0.4 && w.y0 < fy + 1.7) return true;
    const dx = VC.door; if (lz < -VC.W / 2 - 0.3 && Math.abs(lx - dx) > 1.45) return true; return false; }
  function hooks() {   // our ground hook runs last (so the terrace floor does not flatten the stairs); the palace block collider lets us through our own interior
    const G = W3D.gHooks = W3D.gHooks || [], B = W3D.bHooks = W3D.bHooks || [];
    const gi = G.indexOf(vGround); if (gi !== G.length - 1) { if (gi >= 0) G.splice(gi, 1); G.push(vGround); }
    if (B.indexOf(vBlocked) < 0) B.unshift(vBlocked);
    for (let i = 0; i < B.length; i++) { const h = B[i]; if (h._debbal || h === vBlocked) continue; const src = Function.prototype.toString.call(h); if (src.indexOf('BLDG') < 0) continue;
      const w = function (x, z, y) { if (VC.built && VC.grp.visible) { const [lx, lz] = toLocal(x, z); if (inside(lx, lz)) return false; } return h(x, z, y); }; w._debbal = 1; B[i] = w; } }
  const _c = {x: 0, y: 0, z: 0};
  setInterval(() => { try {
    if (!window.W3D_READY || !W3D.root || !V() || !V().toL) return; const sc = document.querySelector('a-scene'), cam = sc && sc.camera; if (!cam) return;
    const e = cam.matrixWorld.elements; _c.x = e[12]; _c.z = e[14]; const [s, p] = V().toL(_c.x, _c.z), d = Math.hypot(s - VC.sc, p - VC.pc);
    if (!VC.built && d < 1500 && !W3D.inRoom) vBuild(); if (!VC.built) return;
    const vis = d < 700 && !W3D.inRoom && W3D.active !== false; if (VC.grp.visible !== vis) VC.grp.visible = vis; if (vis) hooks();
  } catch (err) { API.status.vErr = String(err && err.stack || err); } }, 600);
  function goVers(lx, lz, y, faceX, faceZ, label) { const v = V(); if (!v) return setTimeout(() => goVers(lx, lz, y, faceX, faceZ, label), 400);
    const s = VC.sc - lz, p = VC.pc + lx, [x, z] = v.toW(s, p);   // facing: local (fx,fz) -> world
    const dxw = faceX * (-v.UZ) + (-faceZ) * v.UX, dzw = faceX * v.UX + (-faceZ) * v.UZ, yaw = Math.atan2(-dxw, -dzw) * 180 / Math.PI;
    const t = () => { if (!W3D.inRoom) W3D.teleportTo(x, 14.72 + y, z, yaw); }; t(); setTimeout(t, 1500); setTimeout(t, 4000); setTimeout(() => { t(); hud(label); }, 7000); }
  API.goVersailles = goVers; API.VC = VC; API.toLocal = (x, z) => toLocal(x, z);
  const SP = {'versailles-bal': () => goVers(22.6, 0, 4.5, -1, 0, 'Château de Versailles - Salle de bal (presentation balcony)'),
    'versailles-bal-door': () => goVers(VC.door, -VC.W / 2 - 6, 0, 0, 1, 'Château de Versailles - Salle de bal, garden door')};
  SP['versailles-ballroom'] = SP['versailles-bal'];
  (function reg() { if (!W3D.spots) return setTimeout(reg, 300); Object.assign(W3D.spots, SP); })();
})();
