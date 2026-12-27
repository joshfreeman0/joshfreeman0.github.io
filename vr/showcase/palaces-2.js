/* Public VR Showcase: Royal Palaces Collection (Part 2 — 10 Palaces) */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const hud = m => { if (W3D.toast) W3D.toast(m, 4500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); };

  const SITES = {
    windsor:    { id: 'windsor-court',     name: 'Windsor Court Estate',            x: -1460, z: -1700, r: 58 },
    biltmore:   { id: 'biltmore-estate',   name: 'Biltmore Estate',                 x: -1300, z: -820,  r: 60 },
    imperial:   { id: 'imperial-hotel',    name: 'Imperial Hotel, Tokyo (FLW)',     x: 1100,  z: -2340, r: 62 },
    sater:      { id: 'sater-villa',       name: 'Sater Courtyard Villa',           x: 1500,  z: -2500, r: 56 },
    octagonal:  { id: 'octagonal-palace',  name: 'Octagonal-Rotunda Palace',        x: -2420, z: -2020, r: 58 },
    thornfield: { id: 'thornfield-hall',   name: 'Thornfield Hall',                 x: 1340,  z: -2260, r: 54 },
    artsind:    { id: 'arts-industries',   name: 'Arts and Industries Building',    x: 860,   z: -2180, r: 62 },
    grandapse:  { id: 'grand-apse-estate', name: 'Grand Apse & Rotunda Estate',     x: -2260, z: -1780, r: 56 },
    royalstate: { id: 'royal-state-palace',name: 'Royal State Palace',              x: -660,  z: -2420, r: 58 },
    atrium:     { id: 'atrium-villa',      name: 'Double-Stair Atrium Villa',       x: 620,   z: -2340, r: 52 }
  };

  /* Register keepOut & tree-clearing maskHooks immediately (before world.js builds trees/grass) */
  W3D.keepOut = (W3D.keepOut || []).concat(
    Object.values(SITES).map(s => ({ x: s.x, z: s.z, r: s.r + 10, name: s.name }))
  );
  (W3D.maskHooks = W3D.maskHooks || []).push(h => {
    try {
      for (const s of Object.values(SITES)) {
        const R = s.r + 4;
        h.poly([[s.x - R, s.z - R], [s.x + R, s.z - R], [s.x + R, s.z + R], [s.x - R, s.z + R], [s.x - R, s.z - R]]);
      }
    } catch (e) {}
  });

  const tH = (x, z) => { const y = W3D.terrainH ? W3D.terrainH(x, z) : 20; return isFinite(y) ? y : 20; };
  function siteBaseY(cx, cz, halfW, halfD) {
    let mx = -1e9;
    for (let dx = -halfW; dx <= halfW; dx += 12) {
      for (let dz = -halfD; dz <= halfD; dz += 12) {
        const y = tH(cx + dx, cz + dz);
        if (y > mx) mx = y;
      }
    }
    return mx + 0.55;
  }

  /* ---------- Procedural Canvas Textures ---------- */
  function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function mkTex(c, rx, ry) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx || 1, ry || 1);
    t.anisotropy = LITE ? 2 : 8;
    return t;
  }

  function makeMaterials() {
    const S = LITE ? 256 : 512;
    // Limestone ashlar
    const cStone = mkCanvas(S, S), gS = cStone.getContext('2d');
    gS.fillStyle = '#e8dfd0'; gS.fillRect(0, 0, S, S);
    for (let r = 0; r < 8; r++) {
      const off = (r % 2) * (S / 8);
      for (let c = -1; c <= 4; c++) {
        const v = 224 + ((r * 37 + c * 19) % 16);
        gS.fillStyle = 'rgb(' + v + ',' + (v - 8) + ',' + (v - 20) + ')';
        gS.fillRect(c * (S / 4) + off + 2, r * (S / 8) + 2, S / 4 - 4, S / 8 - 4);
      }
    }
    // Red-terracotta Victorian/FLW brick
    const cBrick = mkCanvas(S, S), gB = cBrick.getContext('2d');
    gB.fillStyle = '#8f4735'; gB.fillRect(0, 0, S, S);
    for (let r = 0; r < 16; r++) {
      const off = (r % 2) * (S / 16);
      for (let c = -1; c <= 8; c++) {
        const v = (r * 23 + c * 13) % 24;
        gB.fillStyle = 'rgb(' + (138 + v) + ',' + (66 + (v >> 1)) + ',' + (48 + (v >> 2)) + ')';
        gB.fillRect(c * (S / 8) + off + 2, r * (S / 16) + 2, S / 8 - 3, S / 16 - 3);
      }
    }
    // Warm sandstone / Oya stone (FLW Imperial Hotel)
    const cOya = mkCanvas(S, S), gO = cOya.getContext('2d');
    gO.fillStyle = '#c8b692'; gO.fillRect(0, 0, S, S);
    for (let r = 0; r < 10; r++) {
      gO.fillStyle = r % 2 ? '#bfa982' : '#d2c09d';
      gO.fillRect(0, r * (S / 10) + 2, S, S / 10 - 3);
    }
    // Checkered Royal Marble
    const cMarb = mkCanvas(S, S), gM = cMarb.getContext('2d'), q = S / 4;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      gM.fillStyle = (r + c) % 2 === 0 ? '#1f2d45' : '#f4f0e8';
      gM.fillRect(c * q, r * q, q, q);
      gM.strokeStyle = 'rgba(197,155,39,0.28)'; gM.lineWidth = 2; gM.strokeRect(c * q + 2, r * q + 2, q - 4, q - 4);
    }
    // White gold-veined marble
    const cWMarb = mkCanvas(S, S), gW = cWMarb.getContext('2d');
    gW.fillStyle = '#f6f3ec'; gW.fillRect(0, 0, S, S);
    gW.strokeStyle = 'rgba(197,155,39,0.24)'; gW.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      gW.beginPath(); gW.moveTo((i * 73) % S, 0);
      gW.bezierCurveTo((i * 131) % S, S * 0.35, (i * 59 + 90) % S, S * 0.65, (i * 97 + 40) % S, S); gW.stroke();
    }
    // Crimson & gold royal carpet
    const cCarp = mkCanvas(S, S), gC = cCarp.getContext('2d');
    gC.fillStyle = '#8b172c'; gC.fillRect(0, 0, S, S);
    gC.strokeStyle = '#c59b27'; gC.lineWidth = S * 0.05; gC.strokeRect(S * 0.07, S * 0.07, S * 0.86, S * 0.86);
    gC.lineWidth = S * 0.015; gC.strokeRect(S * 0.14, S * 0.14, S * 0.72, S * 0.72);
    // Coffered ceiling
    const cCeil = mkCanvas(S, S), gCl = cCeil.getContext('2d'), cq = S / 4;
    gCl.fillStyle = '#f2ece0'; gCl.fillRect(0, 0, S, S);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      gCl.fillStyle = '#e5dccb'; gCl.fillRect(c * cq + 8, r * cq + 8, cq - 16, cq - 16);
      gCl.strokeStyle = '#c59b27'; gCl.lineWidth = 3; gCl.strokeRect(c * cq + 12, r * cq + 12, cq - 24, cq - 24);
    }
    // Hardwood parquet / court
    const cWood = mkCanvas(S, S), gWd = cWood.getContext('2d');
    gWd.fillStyle = '#b98952'; gWd.fillRect(0, 0, S, S);
    for (let i = 0; i < 16; i++) {
      gWd.fillStyle = i % 2 ? '#ad7d47' : '#c2925b';
      gWd.fillRect(0, i * (S / 16), S, S / 16 - 1);
    }
    // Gravel paver
    const cGrav = mkCanvas(S, S), gG = cGrav.getContext('2d');
    gG.fillStyle = '#ddd3be'; gG.fillRect(0, 0, S, S);
    for (let i = 0; i < 1400; i++) {
      gG.fillStyle = i % 3 === 0 ? '#c8bda6' : (i % 3 === 1 ? '#ece4d4' : '#b7ab93');
      gG.fillRect((i * 97 + (i % 7) * 31) % S, (i * 53 + (i % 11) * 19) % S, 3, 3);
    }

    function signTex(title, sub) {
      const c = mkCanvas(512, 160), g = c.getContext('2d');
      g.fillStyle = '#13294B'; g.fillRect(0, 0, 512, 160);
      g.strokeStyle = '#C59B27'; g.lineWidth = 7; g.strokeRect(10, 10, 492, 140);
      g.lineWidth = 2; g.strokeRect(18, 18, 476, 124);
      g.fillStyle = '#F7F3E8'; g.font = 'bold 30px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(title, 256, 60);
      g.fillStyle = '#E5C66B'; g.font = 'italic 18px Georgia, serif';
      g.fillText(sub, 256, 112);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }

    return {
      limestone:     new THREE.MeshStandardMaterial({ map: mkTex(cStone, 6, 3), roughness: 0.78, metalness: 0.04 }),
      limestoneTrim: new THREE.MeshStandardMaterial({ color: '#f3ede0', roughness: 0.62, metalness: 0.06 }),
      brick:         new THREE.MeshStandardMaterial({ map: mkTex(cBrick, 6, 3), roughness: 0.82, metalness: 0.04 }),
      oya:           new THREE.MeshStandardMaterial({ map: mkTex(cOya, 5, 3), roughness: 0.80, metalness: 0.05 }),
      stucco:        new THREE.MeshStandardMaterial({ color: '#f1e5cf', roughness: 0.75, metalness: 0.03 }),
      terracotta:    new THREE.MeshStandardMaterial({ color: '#a84f34', roughness: 0.72, metalness: 0.06 }),
      plinth:        new THREE.MeshStandardMaterial({ color: '#cfc5b2', roughness: 0.85, metalness: 0.04 }),
      marbleChk:     new THREE.MeshStandardMaterial({ map: mkTex(cMarb, 6, 6), roughness: 0.25, metalness: 0.08 }),
      marbleWht:     new THREE.MeshStandardMaterial({ map: mkTex(cWMarb, 4, 4), roughness: 0.22, metalness: 0.08 }),
      wood:          new THREE.MeshStandardMaterial({ map: mkTex(cWood, 4, 4), roughness: 0.50, metalness: 0.08 }),
      oak:           new THREE.MeshStandardMaterial({ color: '#5c3d24', roughness: 0.65, metalness: 0.08 }),
      slate:         new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.64, metalness: 0.14 }),
      blueSlate:     new THREE.MeshStandardMaterial({ color: '#2b4463', roughness: 0.58, metalness: 0.18 }),
      copper:        new THREE.MeshStandardMaterial({ color: '#4d8a7a', roughness: 0.45, metalness: 0.35 }),
      gold:          new THREE.MeshStandardMaterial({ color: '#c59b27', roughness: 0.28, metalness: 0.78 }),
      navy:          new THREE.MeshStandardMaterial({ color: '#13294b', roughness: 0.55, metalness: 0.12 }),
      crimson:       new THREE.MeshStandardMaterial({ map: mkTex(cCarp, 1, 4), roughness: 0.82, metalness: 0.04 }),
      ceiling:       new THREE.MeshStandardMaterial({ map: mkTex(cCeil, 4, 4), roughness: 0.55, metalness: 0.08, side: THREE.DoubleSide }),
      gravel:        new THREE.MeshStandardMaterial({ map: mkTex(cGrav, 10, 10), roughness: 0.92, metalness: 0.02 }),
      lawn:          new THREE.MeshStandardMaterial({ color: '#3b6b3a', roughness: 0.9, metalness: 0.02 }),
      hedge:         new THREE.MeshStandardMaterial({ color: '#264d29', roughness: 0.88, metalness: 0.02 }),
      water:         new THREE.MeshStandardMaterial({ color: '#2c7da0', roughness: 0.12, metalness: 0.32, transparent: true, opacity: 0.86 }),
      lagoon:        new THREE.MeshStandardMaterial({ color: '#2aa6b8', roughness: 0.10, metalness: 0.28, transparent: true, opacity: 0.85 }),
      glass:         new THREE.MeshStandardMaterial({ color: '#bfe2f7', roughness: 0.1, metalness: 0.25, transparent: true, opacity: 0.42, side: THREE.DoubleSide }),
      winDark:       new THREE.MeshStandardMaterial({ color: '#1f334a', roughness: 0.18, metalness: 0.45 }),
      warmGlow:      new THREE.MeshBasicMaterial({ color: '#ffebb8' }),
      signTex
    };
  }

  /* ---------- Shared Architectural Kit (direct 10m columns + InstancedMesh boundingSphere fix) ---------- */
  const COL_GEO = new THREE.CylinderGeometry(0.46, 0.5, 10, 12);
  const CAP_GEO = new THREE.BoxGeometry(1.25, 0.42, 1.25);

  function makeKit(M, cx, cz, baseY) {
    const G = new THREE.Group();
    G.position.set(cx, baseY, cz);
    const balSpecs = [], winSpecs = [];

    function addFloor(lx0, lx1, lz0, lz1, ly) {
      if (!W3D.floors) return;
      W3D.floors.push({ x0: cx + Math.min(lx0, lx1), x1: cx + Math.max(lx0, lx1), z0: cz + Math.min(lz0, lz1), z1: cz + Math.max(lz0, lz1), y: baseY + ly });
    }
    function addWallCol(lx, lz, w, d, ly0, ly1) {
      if (!W3D.walls) return;
      W3D.walls.push({ x0: cx + lx - w / 2, x1: cx + lx + w / 2, z0: cz + lz - d / 2, z1: cz + lz + d / 2, y0: baseY + ly0, y1: baseY + ly1 });
    }
    function box(mat, lx, ly, lz, w, h, d, collide, ry) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(lx, ly, lz); if (ry) m.rotation.y = ry;
      m.castShadow = !LITE && h > 1.2; m.receiveShadow = true; G.add(m);
      if (collide && !ry) addWallCol(lx, lz, w, d, ly - h / 2, ly + h / 2);
      return m;
    }
    function cyl(mat, lx, ly, lz, rt, rb, h, seg) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 16), mat);
      m.position.set(lx, ly, lz); m.castShadow = !LITE && h > 1.2; m.receiveShadow = true; G.add(m);
      return m;
    }
    function column(lx, ly0, lz, r, h, mat) {
      const R = r || 0.45, H = h || 9;
      const s = new THREE.Mesh(COL_GEO, mat || M.limestoneTrim);
      s.position.set(lx, ly0 + H / 2, lz); s.scale.set(R / 0.5, H / 10, R / 0.5); s.castShadow = !LITE; s.receiveShadow = true; G.add(s);
      const c = new THREE.Mesh(CAP_GEO, M.gold); c.position.set(lx, ly0 + H - 0.15, lz); c.scale.set(R / 0.5, 1, R / 0.5); G.add(c);
      const b = new THREE.Mesh(CAP_GEO, mat || M.limestoneTrim); b.position.set(lx, ly0 + 0.21, lz); b.scale.set(R / 0.5, 1, R / 0.5); G.add(b);
    }
    function balustrade(x0, z0, x1, z1, y0, h) {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.floor(L / 1.3)), ang = Math.atan2(x1 - x0, z1 - z0);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.15, L), M.limestoneTrim);
      rail.position.set((x0 + x1) / 2, y0 + (h || 1.0), (z0 + z1) / 2); rail.rotation.y = ang; G.add(rail);
      for (let i = 0; i <= n; i++) { const t = i / n; balSpecs.push({ x: x0 + (x1 - x0) * t, y: y0 + 0.1, z: z0 + (z1 - z0) * t, h: (h || 1.0) - 0.15 }); }
    }
    function win(lx, ly, lz, w, h, ry) { winSpecs.push({ x: lx, y: ly, z: lz, w: w || 1.7, h: h || 3.2, ry: ry || 0 }); }
    function pediment(lx, ly, lz, w, h, d, ry) {
      const shp = new THREE.Shape(); shp.moveTo(-w / 2, 0); shp.lineTo(w / 2, 0); shp.lineTo(0, h); shp.closePath();
      const geo = new THREE.ExtrudeGeometry(shp, { depth: d || 1.2, bevelEnabled: false }); geo.translate(0, 0, -(d || 1.2) / 2);
      const m = new THREE.Mesh(geo, M.limestoneTrim); m.position.set(lx, ly, lz); m.rotation.y = ry || 0; G.add(m);
      const cr = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.26, h * 0.26, (d || 1.2) + 0.18, 16), M.gold);
      cr.rotation.x = Math.PI / 2; cr.position.set(lx, ly + h * 0.38, lz); if (ry) cr.rotation.z = -ry; G.add(cr);
    }
    function chandelier(lx, ly, lz, sc) {
      sc = sc || 1;
      const cg = new THREE.Group(); cg.position.set(lx, ly, lz);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * sc, 0.06 * sc, 2.0 * sc, 8), M.gold); rod.position.y = sc; cg.add(rod);
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.35 * sc, 0.08 * sc, 8, 20), M.gold); r1.rotation.x = Math.PI / 2; cg.add(r1);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.15 * sc, 8, 6), M.warmGlow);
        b.position.set(Math.cos(a) * 1.35 * sc, 0.14 * sc, Math.sin(a) * 1.35 * sc); cg.add(b);
      }
      const pl = new THREE.PointLight(0xffe0a8, LITE ? 1.1 : 1.7, 28 * sc, 1.4); pl.position.set(0, -0.4 * sc, 0); cg.add(pl);
      G.add(cg);
    }
    function fountain(lx, ly, lz, r) {
      const R = r || 4.0;
      cyl(M.limestoneTrim, lx, ly + 0.4, lz, R, R + 0.2, 0.8, 22);
      cyl(M.water, lx, ly + 0.72, lz, R - 0.3, R - 0.3, 0.1, 22);
      cyl(M.limestoneTrim, lx, ly + 1.35, lz, 0.65, 0.95, 1.6, 14);
      cyl(M.limestoneTrim, lx, ly + 2.2, lz, R * 0.4, R * 0.2, 0.4, 16);
      cyl(M.gold, lx, ly + 2.85, lz, 0.2, 0.4, 1.0, 10);
    }
    function signPost(lx, ly, lz, title, sub, ry) {
      const sg = new THREE.Group(); sg.position.set(lx, ly, lz); sg.rotation.y = ry || 0;
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 8), M.gold); p1.position.set(-1.5, 1.1, 0); sg.add(p1);
      const p2 = p1.clone(); p2.position.x = 1.5; sg.add(p2);
      const bd = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 0.12), new THREE.MeshBasicMaterial({ map: M.signTex(title, sub), toneMapped: false }));
      bd.position.set(0, 1.85, 0); sg.add(bd); G.add(sg);
    }
    function flushInstances() {
      const dummy = new THREE.Object3D();
      const bs = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 85);
      if (balSpecs.length) {
        const bm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.1, 1, 6), M.limestoneTrim, balSpecs.length);
        balSpecs.forEach((b, i) => { dummy.position.set(b.x, b.y + b.h / 2, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, b.h, 1); dummy.updateMatrix(); bm.setMatrixAt(i, dummy.matrix); });
        bm.instanceMatrix.needsUpdate = true; bm.frustumCulled = false; bm.boundingSphere = bs.clone(); G.add(bm);
      }
      if (winSpecs.length) {
        const wm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.14), M.winDark, winSpecs.length);
        const fr = new THREE.InstancedMesh(new THREE.BoxGeometry(1.14, 1.1, 0.08), M.gold, winSpecs.length);
        winSpecs.forEach((w, i) => {
          dummy.position.set(w.x, w.y, w.z); dummy.rotation.set(0, w.ry, 0); dummy.scale.set(w.w, w.h, 1); dummy.updateMatrix(); wm.setMatrixAt(i, dummy.matrix); fr.setMatrixAt(i, dummy.matrix);
        });
        [fr, wm].forEach(m => { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; m.boundingSphere = bs.clone(); });
        G.add(fr, wm);
      }
    }
    return { G, box, cyl, column, balustrade, win, pediment, chandelier, fountain, signPost, addFloor, addWallCol, flushInstances };
  }

  /* ============================================================================
     1. WINDSOR COURT ESTATE (Plans 01 & 09) — (-1460, -1700)
     ============================================================================ */
  function buildWindsor(M) {
    const S = SITES.windsor, baseY = siteBaseY(S.x, S.z, 52, 46);
    const K = makeKit(M, S.x, S.z, baseY);
    K.box(M.plinth, 0, -2.2, 0, 104, 4.4, 92, false);
    K.box(M.gravel, 0, 0.05, 18, 98, 0.1, 48, false);
    K.addFloor(-52, 52, -46, 46, 0.12);

    // Main Manor House (center-east) with Covered Entry Loggia, Grand Foyer, Curved Apse Ballroom & Conservatory
    const H = 11.5;
    K.box(M.marbleWht, 8, 0.35, -8, 52, 0.5, 32, false);
    K.addFloor(-18, 34, -24, 8, 0.62);
    K.box(M.crimson, 8, 0.64, -8, 4.4, 0.04, 28, false);
    // Front wall (z=8) with 6m central foyer entry
    K.box(M.limestone, -6.5, H / 2 + 0.6, 8, 23, H, 0.9, true);
    K.box(M.limestone, 22.5, H / 2 + 0.6, 8, 23, H, 0.9, true);
    K.box(M.limestone,  8.0, H - 1.4,     8,  6.4, 4.0, 0.9, false);
    // Back wall (z=-24) with terrace arch
    K.box(M.limestone, -6.5, H / 2 + 0.6, -24, 23, H, 0.9, true);
    K.box(M.limestone, 22.5, H / 2 + 0.6, -24, 23, H, 0.9, true);
    K.box(M.limestone,  8.0, H - 1.4,     -24,  6.4, 4.0, 0.9, false);
    // West wall (-18) & East curved Ballroom Apse (+34)
    K.box(M.limestone, -18, H / 2 + 0.6, -8, 0.9, H, 32, true);
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i + 0.5) * Math.PI / 10;
      const sx = 34 + Math.cos(a) * 11, sz = -8 + Math.sin(a) * 11;
      K.box(M.limestone, sx, H / 2 + 0.6, sz, 3.6, H, 0.8, false, -a + Math.PI / 2);
    }
    K.box(M.ceiling, 8, H + 0.45, -8, 51.6, 0.3, 31.6, false);
    // Hipped slate roof + cupola (from Plan 09 elevation!)
    const rf = new THREE.Mesh(new THREE.CylinderGeometry(16, 28, 5.0, 4), M.slate);
    rf.rotation.y = Math.PI / 4; rf.scale.set(1.35, 1, 0.95); rf.position.set(8, H + 3.0, -8); K.G.add(rf);
    K.cyl(M.limestoneTrim, 8, H + 6.8, -8, 1.8, 1.8, 3.2, 8);
    K.cyl(M.gold, 8, H + 9.2, -8, 0.1, 1.9, 2.2, 8);
    // Covered Entry Loggia & Pediment
    for (let i = 0; i < 4; i++) K.column(3.5 + i * 3.0, 0.6, 12.2, 0.42, 9.2);
    K.box(M.limestoneTrim, 8, 10.2, 10.2, 12.6, 0.9, 5.2, false);
    K.pediment(8, 10.7, 12.4, 12.6, 3.0, 1.1, 0);
    // Grand Foyer curved staircase & Ballroom wood dance floor
    for (let i = 0; i < 12; i++) {
      const a = i * 0.22;
      K.box(M.marbleWht, 14 + Math.cos(a) * 3.4, 0.8 + i * 0.38, -2 + Math.sin(a) * 3.4, 2.4, 0.28, 0.9, false, -a);
    }
    K.box(M.wood, 26, 0.64, -8, 14, 0.04, 18, false); // Ballroom parquet
    // West Open Motor Court & Porte Cochere + 5-car Carriage Wing
    K.box(M.limestone, -33, 4.4, -8, 28, 8.8, 6.5, true); // North 3-car wing
    K.box(M.limestone, -45, 4.4,  8,  6.5, 8.8, 28, true); // West 2-car wing
    K.box(M.slate, -33, 9.2, -8, 28.6, 1.0, 7.0, false);
    K.box(M.slate, -45, 9.2,  8,  7.0, 1.0, 28.6, false);
    // Porte Cochere arch
    K.box(M.limestone, -33, 6.8, 20, 14, 2.6, 4.2, false);
    K.column(-38, 0.1, 20, 0.45, 5.6); K.column(-28, 0.1, 20, 0.45, 5.6);
    // Glass Conservatory Pavilion (NE corner)
    K.box(M.glass, 26, 4.2, -29, 12, 7.2, 10, false);
    K.box(M.gold, 26, 7.9, -29, 12.2, 0.3, 10.2, false);
    // Chandeliers, windows, fountain, sign
    K.chandelier(8, 9.6, -4, 1.3); K.chandelier(25, 9.6, -8, 1.25); K.chandelier(-6, 9.2, -8, 1.0);
    K.fountain(-31, 0.12, 8, 3.6);
    for (const x of [-12, -6, 0, 16, 22, 28]) { K.win(x, 3.8, 8.5, 1.7, 3.2, 0); K.win(x, 8.4, 8.5, 1.7, 2.8, 0); }
    K.signPost(-6, 0.12, 30, 'WINDSOR COURT ESTATE', 'Motor Court · Grand Foyer · Curved Ballroom', 0);
    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     2. BILTMORE ESTATE (Plan 04) — (-1300, -820)
     ============================================================================ */
  function buildBiltmore(M) {
    const S = SITES.biltmore, baseY = siteBaseY(S.x, S.z, 54, 46);
    const K = makeKit(M, S.x, S.z, baseY);
    K.box(M.plinth, 0, -2.5, 0, 108, 5.0, 90, false);
    K.box(M.gravel, 0, 0.06, 22, 102, 0.12, 36, false);
    K.addFloor(-54, 54, -45, 45, 0.14);

    // French Châteauesque limestone facade (88m wide!) with twin pyramidal-roof corner & center towers
    const H = 14.0;
    K.box(M.marbleWht, 0, 0.35, -8, 76, 0.5, 24, false);
    K.addFloor(-38, 38, -20, 4, 0.62);
    K.box(M.crimson, 0, 0.64, -8, 5.0, 0.04, 22, false);
    // Front wall (z=4) with grand central entrance into Winter Garden Rotunda
    K.box(M.limestone, -20.5, H / 2 + 0.6, 4, 35, H, 1.0, true);
    K.box(M.limestone,  20.5, H / 2 + 0.6, 4, 35, H, 1.0, true);
    K.box(M.limestone,   0.0, H - 1.8,     4,  6.4, 4.8, 1.0, false);
    // Back wall (z=-20)
    K.box(M.limestone, -20.5, H / 2 + 0.6, -20, 35, H, 1.0, true);
    K.box(M.limestone,  20.5, H / 2 + 0.6, -20, 35, H, 1.0, true);
    K.box(M.limestone,   0.0, H - 1.8,     -20,  6.4, 4.8, 1.0, false);
    // End walls (x=±38)
    K.box(M.limestone, -38, H / 2 + 0.6, -8, 1.0, H, 24, true);
    K.box(M.limestone,  38, H / 2 + 0.6, -8, 1.0, H, 24, true);
    // Interior grand arches separating Winter Garden (center), Banquet Hall (east), Library & Gallery (west)
    for (const sx of [-13, 13]) {
      K.box(M.limestoneTrim, sx, H / 2 + 0.6, -1, 0.8, H, 9.5, true);
      K.box(M.limestoneTrim, sx, H / 2 + 0.6, -15, 0.8, H, 9.5, true);
      K.box(M.limestoneTrim, sx, H - 1.6, -8, 0.8, 4.4, 6.2, false);
    }
    // Coffered ceiling + steep French château slate roof + 4 iconic pyramidal Châteauesque towers!
    K.box(M.ceiling, -25.5, H + 0.45, -8, 24.4, 0.3, 23.4, false);
    K.box(M.ceiling,  25.5, H + 0.45, -8, 24.4, 0.3, 23.4, false);
    // Central Octagonal Winter Garden Glass Dome!
    const wgDome = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.5, 5.2, 8, 1, false), M.glass);
    wgDome.position.set(0, H + 3.0, -8); K.G.add(wgDome);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + Math.PI / 8;
      K.column(Math.cos(a) * 8.2, 0.6, -8 + Math.sin(a) * 8.2, 0.38, H - 1.0);
    }
    K.fountain(0, 0.62, -8, 2.8);
    // Steep château slate roofs on east & west wings
    for (const side of [-1, 1]) {
      const sr = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 13.5, 7.5, 4), M.blueSlate);
      sr.rotation.y = Math.PI / 4; sr.scale.set(1.6, 1, 1.1); sr.position.set(side * 25.5, H + 4.2, -8); K.G.add(sr);
      K.box(M.gold, side * 25.5, H + 8.1, -8, 18, 0.35, 1.2, false);
    }
    // Four tall Châteauesque pyramidal towers (Plan 04 silhouette!)
    for (const [tx, tz, th] of [[-37, 3, 20], [-10, 5, 22], [10, 5, 22], [37, 3, 20]]) {
      K.box(M.limestone, tx, th / 2, tz, 7.2, th, 7.2, false);
      const py = new THREE.Mesh(new THREE.ConeGeometry(5.6, 9.5, 4), M.blueSlate);
      py.rotation.y = Math.PI / 4; py.position.set(tx, th + 4.75, tz); K.G.add(py);
      K.cyl(M.gold, tx, th + 10.4, tz, 0.1, 0.28, 2.2, 8);
    }
    // Grand Banquet Hall table (East wing) & Library shelves (West wing)
    K.box(M.oak, 25, 1.4, -8, 14, 0.9, 3.6, false);
    K.box(M.oak, -36.8, 5.2, -8, 1.2, 8.6, 18, false);
    // Front colonnaded loggia & formal Italian terrace
    for (let x = -32; x <= 32; x += 4) if (Math.abs(x) > 3.5) K.win(x, 4.5, 4.55, 1.8, 3.6, 0);
    for (let x = -32; x <= 32; x += 4) K.win(x, 10.2, 4.55, 1.8, 3.2, 0);
    K.chandelier(0, 12.2, -8, 1.3); K.chandelier(25, 11.4, -8, 1.4); K.chandelier(-25, 11.4, -8, 1.25);
    K.box(M.lawn, -24, 0.16, 26, 32, 0.1, 20, false); K.box(M.lawn, 24, 0.16, 26, 32, 0.1, 20, false);
    K.signPost(-11, 0.14, 34, 'BILTMORE ESTATE', 'French Châteauesque · Winter Garden & Banquet Hall', 0);
    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     3. IMPERIAL HOTEL, TOKYO — FRANK LLOYD WRIGHT (Plan 02) — (1100, -2340)
     ============================================================================ */
  function buildImperial(M) {
    const S = SITES.imperial, baseY = siteBaseY(S.x, S.z, 54, 54);
    const K = makeKit(M, S.x, S.z, baseY);
    K.box(M.plinth, 0, -2.2, 0, 108, 4.4, 106, false);
    K.box(M.gravel, 0, 0.05, 0, 102, 0.1, 100, false);
    K.addFloor(-54, 54, -53, 53, 0.12);

    // Iconic Frank Lloyd Wright Entrance Reflecting Pool (south) & Flanking Sunk Gardens & Pools!
    K.box(M.oya, 0, 0.18, 36, 18, 0.36, 24, false);
    K.box(M.water, 0, 0.32, 36, 16, 0.12, 22, false);
    for (const side of [-1, 1]) {
      K.box(M.lawn, side * 24, 0.12, 14, 16, 0.1, 28, false);
      K.box(M.water, side * 19, 0.16, 14, 5.0, 0.1, 20, false);
      // Long symmetrical E/W Guest Wings (Frank Lloyd Wright horizontal Prairie/Oya stone bands!)
      K.box(M.brick, side * 40, 4.6, 4, 12, 9.2, 82, true);
      K.box(M.oya, side * 40, 9.4, 4, 13.8, 0.9, 84, false); // cantilevered horizontal Prairie eaves!
      K.box(M.copper, side * 40, 10.2, 4, 12.4, 0.7, 82, false);
      // North & South Bridges connecting central hall to guest wings
      K.box(M.oya, side * 24, 4.8, 8, 22, 3.2, 5.2, false);
      K.column(side * 20, 0.12, 8, 0.45, 3.4, M.oya); K.column(side * 28, 0.12, 8, 0.45, 3.4, M.oya);
    }
    // Central Walkable Main Entrance & Main Dining Room (z = -24..+18)
    const H = 11.5;
    K.box(M.marbleWht, 0, 0.35, -4, 24, 0.5, 42, false);
    K.addFloor(-12, 12, -25, 17, 0.62);
    K.box(M.crimson, 0, 0.64, -4, 4.8, 0.04, 38, false);
    // Main Entrance facade (z=17) with cantilevered Prairie porte-cochere
    K.box(M.brick, -7.8, H / 2 + 0.6, 17, 8.4, H, 1.0, true);
    K.box(M.brick,  7.8, H / 2 + 0.6, 17, 8.4, H, 1.0, true);
    K.box(M.oya,    0,   H - 1.5,     17, 7.6, 4.2, 1.2, false);
    K.box(M.oya,    0,   5.6,         21, 16, 1.1, 8.0, false); // dramatic FLW cantilevered entry slab!
    K.column(-6.5, 0.6, 23.5, 0.5, 4.6, M.oya); K.column(6.5, 0.6, 23.5, 0.5, 4.6, M.oya);
    // East & West Dining Room walls with rhythmic Oya stone piers
    K.box(M.brick, -12, H / 2 + 0.6, -4, 1.0, H, 42, true);
    K.box(M.brick,  12, H / 2 + 0.6, -4, 1.0, H, 42, true);
    K.box(M.brick,   0, H / 2 + 0.6, -25, 24, H, 1.0, true);
    for (const sx of [-8.8, 8.8]) for (let z = -20; z <= 12; z += 6.4) K.column(sx, 0.6, z, 0.48, H - 1.0, M.oya);
    // Layered horizontal cantilevered FLW roof & Upper Cabaret crown (north)
    K.box(M.ceiling, 0, H + 0.45, -4, 23.4, 0.3, 41.4, false);
    K.box(M.oya, 0, H + 1.0, -4, 28, 1.0, 46, false);
    K.box(M.copper, 0, H + 2.4, -18, 22, 2.2, 18, false);
    K.chandelier(0, 9.8, 6, 1.25); K.chandelier(0, 9.8, -8, 1.35); K.chandelier(0, 9.8, -18, 1.2);
    for (let z = -30; z <= 36; z += 7) { K.win(-33.8, 4.5, z, 2.2, 2.6, Math.PI / 2); K.win(33.8, 4.5, z, 2.2, 2.6, Math.PI / 2); }
    K.signPost(-13, 0.12, 46, 'IMPERIAL HOTEL, TOKYO', 'Frank Lloyd Wright · Sunk Gardens & Dining Hall', 0);
    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     4. SATER DESIGN COURTYARD VILLA (Plan 03) — (1500, -2500)
     ============================================================================ */
  function buildSater(M) {
    const S = SITES.sater, baseY = siteBaseY(S.x, S.z, 48, 48);
    const K = makeKit(M, S.x, S.z, baseY);
    K.box(M.plinth, 0, -2.2, 0, 96, 4.4, 94, false);
    K.box(M.gravel, 0, 0.05, 0, 90, 0.1, 88, false);
    K.addFloor(-48, 48, -47, 47, 0.12);

    // Central Turquoise Lagoon Pool & Courtyard surrounded by angled resort wings!
    K.box(M.limestoneTrim, -4, 0.16, 4, 34, 0.28, 22, false);
    K.box(M.lagoon, -4, 0.28, 4, 31, 0.1, 19, false);
    K.fountain(-4, 0.28, 4, 2.6);
    // Koi Pond (West Master Garden)
    K.box(M.lagoon, -30, 0.24, -14, 14, 0.1, 16, false);

    // South Columned Portico & Twin Angled Guest Suites
    for (let i = 0; i < 4; i++) K.column(-4.5 + i * 3.0, 0.14, 32, 0.42, 6.2);
    K.box(M.limestoneTrim, 0, 6.6, 29, 13, 0.9, 8.0, false);
    K.pediment(0, 7.1, 32.2, 13, 2.6, 1.0, 0);
    // Twin angled Guest Suite wings (±45 deg)
    K.box(M.stucco, -18, 3.6, 26, 18, 7.2, 9.5, false, Math.PI / 4);
    K.box(M.terracotta, -18, 7.8, 26, 19, 1.4, 10.5, false, Math.PI / 4);
    K.box(M.stucco,  18, 3.6, 26, 18, 7.2, 9.5, false, -Math.PI / 4);
    K.box(M.terracotta,  18, 7.8, 26, 19, 1.4, 10.5, false, -Math.PI / 4);

    // North Walkable Veranda & Vaulted Gathering Room + Leisure/Dining Wing
    const H = 9.5;
    K.box(M.marbleWht, 0, 0.32, -16, 46, 0.5, 22, false);
    K.addFloor(-23, 23, -27, -5, 0.58);
    K.box(M.crimson, 0, 0.60, -16, 4.4, 0.04, 18, false);
    // Open Veranda colonnade facing the Lagoon Pool (z = -5)
    for (let x = -20; x <= 20; x += 4.0) if (Math.abs(x) > 3.0) K.column(x, 0.58, -5.5, 0.38, 7.8);
    K.box(M.stucco, -23, H / 2 + 0.58, -16, 0.9, H, 22, true);
    K.box(M.stucco,  23, H / 2 + 0.58, -16, 0.9, H, 22, true);
    K.box(M.stucco,   0, H / 2 + 0.58, -27, 46, H, 0.9, true);
    K.box(M.ceiling,  0, H + 0.42,     -16, 45.4, 0.3, 21.4, false);
    // Terracotta Mediterranean hipped roof over Gathering Room & Master Retreat
    const mr = new THREE.Mesh(new THREE.CylinderGeometry(10, 22, 4.5, 4), M.terracotta);
    mr.rotation.y = Math.PI / 4; mr.scale.set(1.6, 1, 0.95); mr.position.set(0, H + 2.6, -16); K.G.add(mr);
    // West Master Suite Wing overlooking Koi Pond
    K.box(M.stucco, -28, 3.8, -24, 16, 7.6, 14, true);
    K.box(M.terracotta, -28, 8.2, -24, 17, 1.6, 15, false);
    K.chandelier(0, 8.2, -16, 1.25); K.chandelier(15, 8.2, -16, 1.0); K.chandelier(-15, 8.2, -16, 1.0);
    K.signPost(-12, 0.12, 39, 'SATER COURTYARD VILLA', 'Lagoon Pool · Radiating Wings · Gathering Room', 0);
    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     5. OCTAGONAL-ROTUNDA CLASSICAL PALACE (Plan 07) — (-2420, -2020)
     ============================================================================ */
  function buildOctagonal(M) {
    const S = SITES.octagonal, baseY = siteBaseY(S.x, S.z, 52, 48);
    const K = makeKit(M, S.x, S.z, baseY);
    K.box(M.plinth, 0, -2.2, 0, 104, 4.4, 94, false);
    K.box(M.gravel, 0, 0.05, 18, 96, 0.1, 46, false);
    K.addFloor(-52, 52, -47, 47, 0.12);

    // Sweeping Curved Carriage Forecourt & Central Fountain
    K.fountain(0, 0.12, 26, 4.2);
    // Main Classical Palace with Central Domed Octagonal Rotunda + Symmetrical Flanking Galleries
    const H = 12.0;
    K.box(M.marbleChk, 0, 0.35, -8, 80, 0.5, 22, false);
    K.addFloor(-40, 40, -19, 3, 0.62);
    K.box(M.crimson, 0, 0.64, -8, 4.6, 0.04, 21, false);
    // Front & Back walls (z=3, z=-19) with wide central portals into Octagonal Rotunda
    K.box(M.limestone, -22, H / 2 + 0.6,   3, 36, H, 0.9, true);
    K.box(M.limestone,  22, H / 2 + 0.6,   3, 36, H, 0.9, true);
    K.box(M.limestone,   0, H - 1.6,       3,  8.4, 4.4, 0.9, false);
    K.box(M.limestone, -22, H / 2 + 0.6, -19, 36, H, 0.9, true);
    K.box(M.limestone,  22, H / 2 + 0.6, -19, 36, H, 0.9, true);
    K.box(M.limestone,   0, H - 1.6,     -19,  8.4, 4.4, 0.9, false);
    K.box(M.limestone, -40, H / 2 + 0.6,  -8, 0.9, H, 22, true);
    K.box(M.limestone,  40, H / 2 + 0.6,  -8, 0.9, H, 22, true);
    K.box(M.ceiling, 0, H + 0.45, -8, 79.4, 0.3, 21.4, false);
    K.box(M.slate, 0, H + 1.0, -8, 81, 0.9, 23, false);
    K.balustrade(-40, 3, 40, 3, H + 1.45, 1.1);
    // Central Octagonal Rotunda Drum, 8 Interior Corinthian Columns & Gilded Dome!
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + Math.PI / 8;
      K.column(Math.cos(a) * 7.8, 0.62, -8 + Math.sin(a) * 7.8, 0.42, H - 1.0);
    }
    K.cyl(M.limestoneTrim, 0, H + 3.6, -8, 9.6, 10.0, 5.2, 8);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(9.5, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.blueSlate);
    dome.position.set(0, H + 6.2, -8); K.G.add(dome);
    K.cyl(M.gold, 0, H + 16.5, -8, 0.14, 0.6, 2.2, 10);
    // Hexastyle South Portico & Pediment
    for (let i = 0; i < 6; i++) K.column(-7.5 + i * 3.0, 0.6, 8.2, 0.48, 10.4);
    K.box(M.limestoneTrim, 0, 11.4, 5.8, 17.6, 1.0, 5.8, false);
    K.pediment(0, 11.9, 8.4, 17.6, 3.8, 1.2, 0);
    // End Pavilion projections (x = ±36, z = 6)
    for (const side of [-1, 1]) {
      K.box(M.limestone, side * 36, H / 2 + 0.6, 7.5, 9.0, H, 9.0, true);
      K.pediment(side * 36, H + 0.8, 12.2, 9.0, 2.4, 0.9, 0);
    }
    K.chandelier(0, 10.6, -8, 1.5); K.chandelier(-24, 10.2, -8, 1.15); K.chandelier(24, 10.2, -8, 1.15);
    for (const x of [-28, -22, -16, 16, 22, 28]) { K.win(x, 4.2, 3.55, 1.8, 3.4, 0); K.win(x, 9.0, 3.55, 1.8, 2.8, 0); }
    K.signPost(-13, 0.12, 36, 'OCTAGONAL-ROTUNDA PALACE', 'Domed Classical Rotunda · Grand Galleries', 0);
    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     6. THORNFIELD HALL — JANE EYRE (Plan 08) — (1340, -2260)
     ============================================================================ */
  function buildThornfield(M) {
    const S = SITES.thornfield, baseY = siteBaseY(S.x, S.z, 46, 42);
    const K = makeKit(M, S.x, S.z, baseY);
    K.box(M.plinth, 0, -2.2, 0, 92, 4.4, 84, false);
    K.box(M.lawn, 0, 0.04, 0, 88, 0.08, 80, false);
    K.box(M.gravel, 0, 0.08, 22, 20, 0.08, 38, false);
    K.addFloor(-46, 46, -42, 42, 0.12);

    // Classic 3-Story English Georgian Manor (Central Hall + Oak Grand Stair + Gallery + Drawing & Dining Rooms)
    const H = 13.5;
    K.box(M.wood, 0, 0.35, -6, 62, 0.5, 22, false);
    K.addFloor(-31, 31, -17, 5, 0.62);
    K.box(M.crimson, 0, 0.64, -6, 4.0, 0.04, 21, false);
    // Front & Back Georgian brick-and-limestone walls
    K.box(M.limestone, -17, H / 2 + 0.6,   5, 28, H, 0.9, true);
    K.box(M.limestone,  17, H / 2 + 0.6,   5, 28, H, 0.9, true);
    K.box(M.limestone,   0, H - 2.0,       5,  6.4, 5.2, 0.9, false);
    K.box(M.limestone,   0, H / 2 + 0.6, -17, 62, H, 0.9, true);
    K.box(M.limestone, -31, H / 2 + 0.6,  -6, 0.9, H, 22, true);
    K.box(M.limestone,  31, H / 2 + 0.6,  -6, 0.9, H, 22, true);
    // Interior hall dividers separating Servant's Hall (center), Drawing/Gallery (west), Dining/Parlor (east)
    for (const sx of [-9, 9]) {
      K.box(M.limestoneTrim, sx, H / 2 + 0.6, 0, 0.7, H, 9.5, true);
      K.box(M.limestoneTrim, sx, H / 2 + 0.6, -12, 0.7, H, 9.5, true);
      K.box(M.limestoneTrim, sx, H - 1.8, -6, 0.7, 4.6, 5.2, false);
    }
    // Iconic Central Oak Grand Staircase (from Thornfield Hall First & Second Floor plan!)
    for (let i = 0; i < 14; i++) K.box(M.oak, 0, 0.78 + i * 0.36, -6.5 - i * 0.55, 5.2, 0.32, 0.6, false);
    K.box(M.oak, 0, 5.8, -14.8, 17, 0.36, 3.8, false); // upper gallery landing
    K.balustrade(-8.2, -13.0, 8.2, -13.0, 6.0, 1.0);
    // Coffered ceiling, Georgian cornice, crenellated parapet & chimneys
    K.box(M.ceiling, 0, H + 0.45, -6, 61.4, 0.3, 21.4, false);
    K.box(M.slate, 0, H + 1.0, -6, 63, 1.0, 23, false);
    K.balustrade(-31, 5, 31, 5, H + 1.5, 1.15);
    for (const cx of [-26, -12, 12, 26]) K.box(M.limestone, cx, H + 3.4, -6, 2.2, 4.2, 2.2, false);
    // Georgian Tetrastyle Front Porch & Pediment
    for (let i = 0; i < 4; i++) K.column(-4.5 + i * 3.0, 0.6, 8.8, 0.38, 7.6);
    K.box(M.limestoneTrim, 0, 8.5, 7.0, 11.4, 0.8, 4.4, false);
    K.pediment(0, 8.9, 8.9, 11.4, 2.6, 1.0, 0);
    // 3-story Georgian windows
    for (const x of [-25, -19, -13, 13, 19, 25]) {
      K.win(x, 3.2, 5.5, 1.6, 2.8, 0);
      K.win(x, 7.4, 5.5, 1.6, 2.8, 0);
      K.win(x, 11.4, 5.5, 1.6, 2.4, 0);
    }
    K.chandelier(0, 11.6, -2, 1.3); K.chandelier(-20, 11.0, -6, 1.1); K.chandelier(20, 11.0, -6, 1.1);
    K.signPost(-10, 0.12, 28, 'THORNFIELD HALL', 'English Georgian Manor · Grand Stair & Gallery', 0);
    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     7. ARTS AND INDUSTRIES BUILDING — U.S. NATIONAL MUSEUM (Plan 10) — (860, -2180)
     ============================================================================ */
  function buildArtsInd(M) {
    const S = SITES.artsind, baseY = siteBaseY(S.x, S.z, 54, 54);
    const K = makeKit(M, S.x, S.z, baseY);
    K.box(M.plinth, 0, -2.2, 0, 108, 4.4, 108, false);
    K.box(M.gravel, 0, 0.05, 0, 102, 0.1, 102, false);
    K.addFloor(-54, 54, -54, 54, 0.12);

    // Greek-Cross Cruciform Pavilion Palace: Central Rotunda + 4 Cardinal Halls + 4 Corner Courts + 4 Corner Pavilions + 4 Cardinal Towers!
    const H = 13.0;
    // Cruciform interior marble floor (North-South Hall + East-West Hall)
    K.box(M.marbleChk, 0, 0.35, 0, 18, 0.5, 84, false);
    K.box(M.marbleChk, 0, 0.35, 0, 84, 0.5, 18, false);
    K.addFloor(-42, 42, -42, 42, 0.62);
    K.box(M.crimson, 0, 0.64, 0, 4.4, 0.04, 80, false);
    K.box(M.crimson, 0, 0.64, 0, 80, 0.04, 4.4, false);

    // Central Octagonal Rotunda Fountain & Soaring Domed Lantern!
    K.fountain(0, 0.62, 0, 3.6);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + Math.PI / 8;
      K.column(Math.cos(a) * 9.5, 0.62, Math.sin(a) * 9.5, 0.48, H - 0.8);
    }
    K.cyl(M.brick, 0, H + 4.0, 0, 11.2, 11.8, 6.2, 8);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(11.0, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.blueSlate);
    dome.position.set(0, H + 7.1, 0); K.G.add(dome);
    K.cyl(M.gold, 0, H + 19.2, 0, 0.16, 0.7, 2.8, 10);

    // 4 Cardinal Hall roofs & 4 Cardinal Entrance Towers (North, South, East, West)
    K.box(M.ceiling, 0, H + 0.4, 0, 17.6, 0.3, 82, false);
    K.box(M.ceiling, 0, H + 0.4, 0, 82, 0.3, 17.6, false);
    K.box(M.blueSlate, 0, H + 1.0, 0, 19, 1.0, 84, false);
    K.box(M.blueSlate, 0, H + 1.0, 0, 84, 1.0, 19, false);
    for (const [tx, tz, rot] of [[0, 42, 0], [0, -42, Math.PI], [42, 0, Math.PI / 2], [-42, 0, -Math.PI / 2]]) {
      // Twin flanking tower piers leaving a wide 6.4m cardinal archway!
      const dx = rot === 0 || rot === Math.PI ? 5.6 : 0, dz = rot === 0 || rot === Math.PI ? 0 : 5.6;
      K.box(M.brick, tx - dx, 9.5, tz - dz, 4.8, 19, 4.8, true);
      K.box(M.brick, tx + dx, 9.5, tz + dz, 4.8, 19, 4.8, true);
      K.box(M.limestoneTrim, tx, 14.5, tz, rot === 0 || rot === Math.PI ? 16.4 : 5.2, 5.0, rot === 0 || rot === Math.PI ? 5.2 : 16.4, false);
      K.pediment(tx, 17.0, tz, 14.0, 3.6, 4.8, rot);
    }
    // 4 Corner Pavilions & 4 Open Formal Garden Courts (NE, NW, SE, SW)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      K.box(M.lawn, sx * 24, 0.64, sz * 24, 24, 0.08, 24, false);
      K.fountain(sx * 24, 0.68, sz * 24, 2.2);
      // Outer Range walls & Corner Pavilion with pyramidal roof
      K.box(M.brick, sx * 42, 6.2, sz * 42, 12, 12.4, 12, true);
      const cp = new THREE.Mesh(new THREE.ConeGeometry(9.2, 5.8, 4), M.blueSlate);
      cp.rotation.y = Math.PI / 4; cp.position.set(sx * 42, 15.3, sz * 42); K.G.add(cp);
      K.cyl(M.gold, sx * 42, 18.8, sz * 42, 0.12, 0.3, 1.8, 8);
      // Outer range connector walls
      K.box(M.brick, sx * 24, 5.2, sz * 42, 24, 10.4, 2.2, true);
      K.box(M.brick, sx * 42, 5.2, sz * 24, 2.2, 10.4, 24, true);
    }
    K.chandelier(0, 11.4, 22, 1.25); K.chandelier(0, 11.4, -22, 1.25);
    K.chandelier(22, 11.4, 0, 1.25); K.chandelier(-22, 11.4, 0, 1.25);
    K.signPost(-13, 0.12, 50, 'ARTS & INDUSTRIES BUILDING', 'Cruciform Rotunda Palace · 4 Courts & Towers', 0);
    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     8. GRAND APSE & ROTUNDA ESTATE (Plan 12) — (-2260, -1780)
     ============================================================================ */
  function buildGrandApse(M) {
    const S = SITES.grandapse, baseY = siteBaseY(S.x, S.z, 50, 46);
    const K = makeKit(M, S.x, S.z, baseY);
    K.box(M.plinth, 0, -2.2, 0, 100, 4.4, 90, false);
    K.box(M.gravel, 0, 0.05, 18, 94, 0.1, 44, false);
    K.addFloor(-50, 50, -45, 45, 0.12);

    // Grand Classical Mansion with Sweeping Double-Curved Fountain Rotunda Staircase & Rear Apsidal Salon + Indoor Pool Wing
    const H = 12.2;
    K.box(M.marbleWht, 0, 0.35, -6, 72, 0.5, 28, false);
    K.addFloor(-36, 36, -20, 8, 0.62);
    K.box(M.crimson, 0, 0.64, -6, 4.6, 0.04, 26, false);
    // Front wall (z=8) with wide 6.4m entry
    K.box(M.limestone, -19.5, H / 2 + 0.6, 8, 33, H, 0.9, true);
    K.box(M.limestone,  19.5, H / 2 + 0.6, 8, 33, H, 0.9, true);
    K.box(M.limestone,   0,   H - 1.6,     8,  6.8, 4.4, 0.9, false);
    // Rear wall (z=-20) with sweeping North Curved Apse Salon!
    K.box(M.limestone, -23.5, H / 2 + 0.6, -20, 25, H, 0.9, true);
    K.box(M.limestone,  23.5, H / 2 + 0.6, -20, 25, H, 0.9, true);
    for (let i = 0; i < 10; i++) {
      const a = Math.PI + (i + 0.5) * Math.PI / 10;
      K.box(M.limestone, Math.cos(a) * 11, H / 2 + 0.6, -20 + Math.sin(a) * 11, 3.6, H, 0.8, false, -a + Math.PI / 2);
    }
    K.box(M.limestone, -36, H / 2 + 0.6, -6, 0.9, H, 28, true);
    K.box(M.limestone,  36, H / 2 + 0.6, -6, 0.9, H, 28, true);
    K.box(M.ceiling, 0, H + 0.45, -6, 71.4, 0.3, 27.4, false);
    K.box(M.slate, 0, H + 1.0, -6, 73, 1.0, 29, false);
    K.balustrade(-36, 8, 36, 8, H + 1.5, 1.1);
    // Central Circular Fountain & Double-Curved Imperial Staircase wrapping it (signature feature of Plan 12!)
    K.fountain(0, 0.62, -4, 3.0);
    for (let i = 0; i < 14; i++) {
      const t = i / 13, ang = -Math.PI * 0.4 + t * Math.PI * 0.85, sy = 0.8 + i * 0.35;
      for (const side of [-1, 1]) {
        K.box(M.marbleWht, side * (5.2 + Math.cos(ang) * 2.4), sy, -5 + Math.sin(ang) * 6.2, 2.4, 0.3, 0.9, false);
      }
    }
    // East Indoor Natatorium Pool Pavilion (from Plan 12 lower/east wing)
    K.box(M.marbleWht, 24, 0.64, -6, 18, 0.08, 22, false);
    K.box(M.water, 24, 0.68, -6, 10, 0.08, 16, false);
    // Front Portico & Pediment
    for (let i = 0; i < 4; i++) K.column(-4.5 + i * 3.0, 0.6, 12.2, 0.46, 10.4);
    K.box(M.limestoneTrim, 0, 11.4, 10.0, 13.6, 1.0, 5.2, false);
    K.pediment(0, 11.9, 12.4, 13.6, 3.2, 1.1, 0);
    K.chandelier(0, 10.4, -4, 1.45); K.chandelier(-22, 10.0, -6, 1.1); K.chandelier(24, 10.0, -6, 1.1);
    for (const x of [-28, -22, -16, 16, 22, 28]) { K.win(x, 4.2, 8.5, 1.8, 3.4, 0); K.win(x, 9.0, 8.5, 1.8, 2.8, 0); }
    K.signPost(-12, 0.12, 30, 'GRAND APSE & ROTUNDA ESTATE', 'Fountain Rotunda Stair · Apse Salon & Pool', 0);
    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     9. ROYAL STATE PALACE — 180'x225' (Plan 13) — (-660, -2420)
     ============================================================================ */
  function buildRoyalState(M) {
    const S = SITES.royalstate, baseY = siteBaseY(S.x, S.z, 50, 54);
    const K = makeKit(M, S.x, S.z, baseY);
    K.box(M.plinth, 0, -2.2, 0, 100, 4.4, 106, false);
    K.box(M.gravel, 0, 0.05, 0, 94, 0.1, 100, false);
    K.addFloor(-50, 50, -53, 53, 0.12);

    // Patterned Stone Motor Court (south, z = +16..+44) flanked by State Motor House (west) & Carriage House (east)
    K.box(M.marbleWht, 0, 0.10, 30, 36, 0.08, 26, false);
    K.box(M.limestone, -31, 4.2, 30, 22, 8.4, 24, true);
    K.box(M.limestone,  31, 4.2, 30, 18, 8.4, 20, true);
    K.box(M.slate, -31, 8.8, 30, 22.8, 1.0, 24.8, false);
    K.box(M.slate,  31, 8.8, 30, 18.8, 1.0, 20.8, false);

    // Main Royal State Palace Block (Grand Arrival Foyer w/ Twin Curved Stairs -> Grand Central Gallery -> Great Ballroom, State Dining, Library)
    const H = 12.0;
    K.box(M.marbleWht, 0, 0.35, -2, 72, 0.5, 32, false);
    K.addFloor(-36, 36, -18, 14, 0.62);
    K.box(M.crimson, 0, 0.64, -2, 5.2, 0.04, 30, false);
    K.box(M.wood, 0, 0.63, -8, 22, 0.03, 16, false); // Great Ballroom parquet
    // Front wall (z=14) & North Lanai wall (z=-18) with wide axial portals
    K.box(M.limestone, -19.5, H / 2 + 0.6,  14, 33, H, 0.9, true);
    K.box(M.limestone,  19.5, H / 2 + 0.6,  14, 33, H, 0.9, true);
    K.box(M.limestone,   0,   H - 1.6,      14,  6.8, 4.4, 0.9, false);
    K.box(M.limestone, -19.5, H / 2 + 0.6, -18, 33, H, 0.9, true);
    K.box(M.limestone,  19.5, H / 2 + 0.6, -18, 33, H, 0.9, true);
    K.box(M.limestone,   0,   H - 1.6,     -18,  6.8, 4.4, 0.9, false);
    K.box(M.limestone, -36, H / 2 + 0.6, -2, 0.9, H, 32, true);
    K.box(M.limestone,  36, H / 2 + 0.6, -2, 0.9, H, 32, true);
    K.box(M.ceiling, 0, H + 0.45, -2, 71.4, 0.3, 31.4, false);
    K.box(M.slate, 0, H + 1.0, -2, 73, 1.0, 33, false);
    K.balustrade(-36, 14, 36, 14, H + 1.5, 1.1);
    // Twin curved arrival staircases in Grand Arrival Foyer
    for (let i = 0; i < 10; i++) {
      const a = i * 0.25, sy = 0.78 + i * 0.36;
      K.box(M.marbleWht, -5.2 - Math.sin(a) * 2.6, sy, 8 - i * 0.55, 2.4, 0.28, 0.85, false);
      K.box(M.marbleWht,  5.2 + Math.sin(a) * 2.6, sy, 8 - i * 0.55, 2.4, 0.28, 0.85, false);
    }
    // Covered Colonnaded Lanai (north, z=-24) overlooking Resort Pool, Spa & Formal Hedge Maze!
    for (let x = -16; x <= 16; x += 4.0) K.column(x, 0.6, -24, 0.44, 8.8);
    K.box(M.limestoneTrim, 0, 9.8, -21, 35, 1.0, 7.2, false);
    // Resort Pool & Spa (north, z=-36) + Formal Hedge Maze (NE)
    K.box(M.limestoneTrim, 0, 0.18, -36, 22, 0.32, 16, false);
    K.box(M.lagoon, 0, 0.32, -36, 20, 0.1, 14, false);
    for (let r = 0; r < 3; r++) {
      K.box(M.hedge, 24, 0.85, -30 - r * 5, 14, 1.5, 0.9, false);
      K.box(M.hedge, 18 + r * 5, 0.85, -35, 0.9, 1.5, 12, false);
    }
    K.chandelier(0, 10.4, 6, 1.35); K.chandelier(0, 10.4, -8, 1.45); K.chandelier(-22, 10.0, -4, 1.15);
    for (const x of [-28, -20, -12, 12, 20, 28]) { K.win(x, 4.2, 14.5, 1.8, 3.4, 0); K.win(x, 9.0, 14.5, 1.8, 2.8, 0); }
    K.signPost(-13, 0.12, 46, 'ROYAL STATE PALACE', 'Grand Foyer · Great Ballroom · Lanai & Maze', 0);
    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     10. DOUBLE-STAIR ATRIUM VILLA (Plan 15) — (620, -2340)
     ============================================================================ */
  function buildAtriumVilla(M) {
    const S = SITES.atrium, baseY = siteBaseY(S.x, S.z, 44, 40);
    const K = makeKit(M, S.x, S.z, baseY);
    K.box(M.plinth, 0, -2.2, 0, 88, 4.4, 78, false);
    K.box(M.gravel, 0, 0.05, 14, 82, 0.1, 40, false);
    K.addFloor(-44, 44, -39, 39, 0.12);

    // Symmetrical Neoclassical Villa with Triple Semi-Circular Colonnaded Front Balconies & Central Open Double-Stair Atrium!
    const H = 11.6;
    K.box(M.marbleWht, 0, 0.35, -4, 52, 0.5, 28, false);
    K.addFloor(-26, 26, -18, 10, 0.62);
    K.box(M.crimson, 0, 0.64, -4, 4.2, 0.04, 26, false);
    // Front wall (z=10) & Back wall (z=-18)
    K.box(M.limestone, -14.5, H / 2 + 0.6,  10, 23, H, 0.9, true);
    K.box(M.limestone,  14.5, H / 2 + 0.6,  10, 23, H, 0.9, true);
    K.box(M.limestone,   0,   H - 1.5,      10,  6.4, 4.2, 0.9, false);
    K.box(M.limestone,   0,   H / 2 + 0.6, -18, 52, H, 0.9, true);
    K.box(M.limestone, -26,   H / 2 + 0.6,  -4, 0.9, H, 28, true);
    K.box(M.limestone,  26,   H / 2 + 0.6,  -4, 0.9, H, 28, true);
    K.box(M.ceiling, 0, H + 0.45, -4, 51.4, 0.3, 27.4, false);
    K.box(M.slate, 0, H + 1.0, -4, 53, 1.0, 29, false);
    K.balustrade(-26, 10, 26, 10, H + 1.5, 1.05);

    // Triple Semi-Circular Colonnaded Front Balconies (Signature facade of Plan 15!)
    for (const [bx, br] of [[-17, 6.2], [0, 7.6], [17, 6.2]]) {
      const slab = new THREE.Mesh(new THREE.CylinderGeometry(br, br, 0.45, 20, 1, false, -Math.PI / 2, Math.PI), M.limestoneTrim);
      slab.position.set(bx, 6.2, 10); K.G.add(slab);
      for (let i = 0; i <= 4; i++) {
        const a = -Math.PI * 0.4 + (i / 4) * Math.PI * 0.8;
        K.column(bx + Math.sin(a) * (br - 0.6), 0.6, 10 + Math.cos(a) * (br - 0.6), 0.34, 5.4);
      }
    }
    // Twin Semi-Circular Side Spa Pavilions (x = ±26, z = -4)
    for (const side of [-1, 1]) {
      K.cyl(M.limestoneTrim, side * 28.5, 3.2, -4, 4.6, 4.6, 5.4, 18);
      const sd = new THREE.Mesh(new THREE.SphereGeometry(4.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.blueSlate);
      sd.position.set(side * 28.5, 5.9, -4); K.G.add(sd);
    }
    // Central Open Double-Stair Atrium with Wrap-Around Gilded Gallery (Plan 15 centerpiece!)
    for (let i = 0; i < 12; i++) {
      const sy = 0.78 + i * 0.42;
      K.box(M.marbleWht, -8.2, sy, 4 - i * 0.8, 2.6, 0.3, 0.85, false);
      K.box(M.marbleWht,  8.2, sy, 4 - i * 0.8, 2.6, 0.3, 0.85, false);
    }
    K.box(M.limestoneTrim, 0, 5.8, -11, 20, 0.4, 6.2, false);
    K.balustrade(-9.5, -8.0, 9.5, -8.0, 6.0, 1.0);
    // Skylight lantern over central atrium
    const sky = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.5, 2.6, 16), M.glass);
    sky.position.set(0, H + 2.6, -3); K.G.add(sky);
    K.chandelier(0, 10.2, -3, 1.35); K.chandelier(-17, 9.6, -4, 1.0); K.chandelier(17, 9.6, -4, 1.0);
    for (const x of [-20, -14, 14, 20]) { K.win(x, 3.8, 10.5, 1.7, 3.0, 0); K.win(x, 8.6, 10.5, 1.7, 2.8, 0); }
    K.signPost(-12, 0.12, 30, 'DOUBLE-STAIR ATRIUM VILLA', 'Triple Curved Balconies · Open Grand Atrium', 0);
    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     BUILD & WIRE TEN PALACES INTO PUBLIC SHOWCASE
     ============================================================================ */
  const BUILT = {};
  let mounted = false;

  function buildAll() {
    if (mounted || !W3D.root || !W3D.terrainH || !window.THREE) return;
    mounted = true;
    const M = makeMaterials();
    const root = new THREE.Group();
    root.name = 'ps-palaces-2-root';
    BUILT.windsor    = buildWindsor(M);
    BUILT.biltmore   = buildBiltmore(M);
    BUILT.imperial   = buildImperial(M);
    BUILT.sater      = buildSater(M);
    BUILT.octagonal  = buildOctagonal(M);
    BUILT.thornfield = buildThornfield(M);
    BUILT.artsind    = buildArtsInd(M);
    BUILT.grandapse  = buildGrandApse(M);
    BUILT.royalstate = buildRoyalState(M);
    BUILT.atrium     = buildAtriumVilla(M);
    for (const k of Object.keys(BUILT)) root.add(BUILT[k].G);
    root.traverse(o => { if (o.userData) o.userData.noFar = true; });
    W3D.root.add(root);
    W3D.showcasePalaces2 = { SITES, BUILT, root };
    try { console.log('SHOWCASE_PALACES_2 built 10 palaces:', Object.keys(BUILT).map(k => k + '@y=' + BUILT[k].baseY.toFixed(1)).join(', ')); } catch (e) {}
  }

  W3D.showcasePalaces2Build = buildAll;
  W3D.showcasePalaces2Sites = SITES;
})();
