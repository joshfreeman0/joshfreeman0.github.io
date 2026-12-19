/* Public VR Showcase: Royal Palaces Collection (Part 1 — 4 Palaces) */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const hud = m => { if (W3D.toast) W3D.toast(m, 4500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); };

  const SITES = {
    blenheim:  { id: 'blenheim-palace',       name: 'Blenheim Palace',        x: -480,  z: -1620, r: 66 },
    bordeaux:  { id: 'chateau-bordeaux',      name: 'Château de Bordeaux',    x: -1320, z: 840,   r: 58 },
    orangerie: { id: 'orangerie-palace',      name: 'Orangerie Palace',       x: -1620, z: 960,   r: 60 },
    courtyard: { id: 'royal-courtyard-palace',name: 'Royal Courtyard Palace', x: 960,   z: -1800, r: 62 }
  };

  /* Register keepOut & tree-clearing maskHooks immediately (before world.js builds trees/grass) */
  W3D.keepOut = (W3D.keepOut || []).concat(
    Object.values(SITES).map(s => ({ x: s.x, z: s.z, r: s.r + 10, name: s.name }))
  );
  (W3D.maskHooks = W3D.maskHooks || []).push(h => {
    try {
      for (const s of Object.values(SITES)) {
        const R = s.r + 4;
        h.poly([
          [s.x - R, s.z - R], [s.x + R, s.z - R],
          [s.x + R, s.z + R], [s.x - R, s.z + R], [s.x - R, s.z - R]
        ]);
      }
    } catch (e) {}
  });

  const tH = (x, z) => { const y = W3D.terrainH ? W3D.terrainH(x, z) : 22; return isFinite(y) ? y : 22; };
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

  function makeTextures() {
    const S = LITE ? 256 : 512;
    // 1. Warm Limestone Ashlar
    const cStone = mkCanvas(S, S), gS = cStone.getContext('2d');
    gS.fillStyle = '#e8dfd0'; gS.fillRect(0, 0, S, S);
    const rows = 8, cols = 4, rh = S / rows, cw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = 224 + ((r * 37 + c * 19) % 16);
        gS.fillStyle = 'rgb(' + v + ',' + (v - 8) + ',' + (v - 20) + ')';
        gS.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
    gS.strokeStyle = 'rgba(120,108,90,0.28)'; gS.lineWidth = 2;
    for (let r = 0; r <= rows; r++) { gS.beginPath(); gS.moveTo(0, r * rh); gS.lineTo(S, r * rh); gS.stroke(); }

    // 2. Checkered Royal Marble (White & Navy-Charcoal with Gold Accent)
    const cMarb = mkCanvas(S, S), gM = cMarb.getContext('2d');
    const q = S / 4;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const dark = (r + c) % 2 === 0;
      gM.fillStyle = dark ? '#1f2d45' : '#f4f0e8';
      gM.fillRect(c * q, r * q, q, q);
      gM.strokeStyle = 'rgba(197,155,39,0.28)'; gM.lineWidth = 2;
      gM.strokeRect(c * q + 2, r * q + 2, q - 4, q - 4);
    }

    // 3. White Gold-Veined Marble
    const cWMarb = mkCanvas(S, S), gW = cWMarb.getContext('2d');
    gW.fillStyle = '#f6f3ec'; gW.fillRect(0, 0, S, S);
    gW.strokeStyle = 'rgba(197,155,39,0.24)'; gW.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      gW.beginPath();
      gW.moveTo((i * 73) % S, 0);
      gW.bezierCurveTo((i * 131) % S, S * 0.35, (i * 59 + 90) % S, S * 0.65, (i * 97 + 40) % S, S);
      gW.stroke();
    }

    // 4. Slate Mansard Roof
    const cRoof = mkCanvas(S, S), gR = cRoof.getContext('2d');
    gR.fillStyle = '#334155'; gR.fillRect(0, 0, S, S);
    for (let r = 0; r < 16; r++) {
      const y = r * (S / 16);
      gR.fillStyle = r % 2 ? '#2c394b' : '#3a495e';
      gR.fillRect(0, y, S, S / 16 - 2);
      gR.strokeStyle = 'rgba(20,26,35,0.45)'; gR.lineWidth = 1.5;
      for (let c = 0; c < 8; c++) {
        const x = (c + (r % 2) * 0.5) * (S / 8);
        gR.beginPath(); gR.moveTo(x, y); gR.lineTo(x, y + S / 16); gR.stroke();
      }
    }

    // 5. Crimson & Gold Royal Carpet
    const cCarp = mkCanvas(S, S), gC = cCarp.getContext('2d');
    gC.fillStyle = '#8b172c'; gC.fillRect(0, 0, S, S);
    gC.strokeStyle = '#c59b27'; gC.lineWidth = S * 0.05;
    gC.strokeRect(S * 0.07, S * 0.07, S * 0.86, S * 0.86);
    gC.lineWidth = S * 0.015;
    gC.strokeRect(S * 0.14, S * 0.14, S * 0.72, S * 0.72);
    gC.fillStyle = 'rgba(197,155,39,0.22)';
    for (let i = 0; i < 4; i++) {
      gC.beginPath(); gC.arc(S * 0.5, S * (0.2 + i * 0.2), S * 0.06, 0, Math.PI * 2); gC.fill();
    }

    // 6. Coffered Vaulted Ceiling
    const cCeil = mkCanvas(S, S), gCl = cCeil.getContext('2d');
    gCl.fillStyle = '#f2ece0'; gCl.fillRect(0, 0, S, S);
    const cq = S / 4;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      gCl.fillStyle = '#e5dccb'; gCl.fillRect(c * cq + 8, r * cq + 8, cq - 16, cq - 16);
      gCl.strokeStyle = '#c59b27'; gCl.lineWidth = 3;
      gCl.strokeRect(c * cq + 12, r * cq + 12, cq - 24, cq - 24);
      gCl.fillStyle = '#c59b27';
      gCl.beginPath(); gCl.arc(c * cq + cq * 0.5, r * cq + cq * 0.5, 6, 0, Math.PI * 2); gCl.fill();
    }

    // 7. Gravel Courtyard Paver
    const cGrav = mkCanvas(S, S), gG = cGrav.getContext('2d');
    gG.fillStyle = '#ddd3be'; gG.fillRect(0, 0, S, S);
    for (let i = 0; i < 1800; i++) {
      const x = (i * 97 + (i % 7) * 31) % S, y = (i * 53 + (i % 11) * 19) % S;
      gG.fillStyle = i % 3 === 0 ? '#c8bda6' : (i % 3 === 1 ? '#ece4d4' : '#b7ab93');
      gG.fillRect(x, y, 3, 3);
    }

    // 8. Palace Sign Helper
    function signTex(title, sub) {
      const c = mkCanvas(512, 160), g = c.getContext('2d');
      g.fillStyle = '#13294B'; g.fillRect(0, 0, 512, 160);
      g.strokeStyle = '#C59B27'; g.lineWidth = 7; g.strokeRect(10, 10, 492, 140);
      g.lineWidth = 2; g.strokeRect(18, 18, 476, 124);
      g.fillStyle = '#F7F3E8'; g.font = 'bold 34px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(title, 256, 62);
      g.fillStyle = '#E5C66B'; g.font = 'italic 20px Georgia, serif';
      g.fillText(sub, 256, 112);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }

    return {
      limestone:  new THREE.MeshStandardMaterial({ map: mkTex(cStone, 6, 3), roughness: 0.78, metalness: 0.04 }),
      limestoneTrim: new THREE.MeshStandardMaterial({ color: '#f3ede0', roughness: 0.62, metalness: 0.06 }),
      plinth:     new THREE.MeshStandardMaterial({ color: '#cfc5b2', roughness: 0.85, metalness: 0.04 }),
      marbleChk:  new THREE.MeshStandardMaterial({ map: mkTex(cMarb, 6, 6), roughness: 0.25, metalness: 0.08 }),
      marbleWht:  new THREE.MeshStandardMaterial({ map: mkTex(cWMarb, 4, 4), roughness: 0.22, metalness: 0.08 }),
      slate:      new THREE.MeshStandardMaterial({ map: mkTex(cRoof, 5, 3), roughness: 0.68, metalness: 0.14 }),
      blueSlate:  new THREE.MeshStandardMaterial({ color: '#2b4463', roughness: 0.58, metalness: 0.18 }),
      gold:       new THREE.MeshStandardMaterial({ color: '#c59b27', roughness: 0.28, metalness: 0.78 }),
      navy:       new THREE.MeshStandardMaterial({ color: '#13294b', roughness: 0.55, metalness: 0.12 }),
      crimson:    new THREE.MeshStandardMaterial({ map: mkTex(cCarp, 1, 4), roughness: 0.82, metalness: 0.04 }),
      crimsonVel: new THREE.MeshStandardMaterial({ color: '#9e1b32', roughness: 0.82, metalness: 0.05 }),
      ceiling:    new THREE.MeshStandardMaterial({ map: mkTex(cCeil, 4, 4), roughness: 0.55, metalness: 0.08 }),
      gravel:     new THREE.MeshStandardMaterial({ map: mkTex(cGrav, 10, 10), roughness: 0.92, metalness: 0.02 }),
      lawn:       new THREE.MeshStandardMaterial({ color: '#3b6b3a', roughness: 0.9, metalness: 0.02 }),
      hedge:      new THREE.MeshStandardMaterial({ color: '#264d29', roughness: 0.88, metalness: 0.02 }),
      water:      new THREE.MeshStandardMaterial({ color: '#2c7da0', roughness: 0.12, metalness: 0.32, transparent: true, opacity: 0.86 }),
      glass:      new THREE.MeshStandardMaterial({ color: '#bfe2f7', roughness: 0.1, metalness: 0.25, transparent: true, opacity: 0.42, side: THREE.DoubleSide }),
      winDark:    new THREE.MeshStandardMaterial({ color: '#1f334a', roughness: 0.18, metalness: 0.45 }),
      warmGlow:   new THREE.MeshBasicMaterial({ color: '#ffebb8' }),
      oak:        new THREE.MeshStandardMaterial({ color: '#5c3d24', roughness: 0.65, metalness: 0.08 }),
      signTex
    };
  }

  /* ---------- Geometry Builders (with Instanced Columns & Walkable Collision) ---------- */
  function makeKit(M, cx, cz, baseY) {
    const G = new THREE.Group();
    G.position.set(cx, baseY, cz);
    const colSpecs = []; // {x, y, z, r, h}
    const balSpecs = []; // {x, y, z, h}
    const winSpecs = []; // {x, y, z, w, h, ry}

    function addFloor(lx0, lx1, lz0, lz1, ly) {
      if (!W3D.floors) return;
      W3D.floors.push({
        x0: cx + Math.min(lx0, lx1), x1: cx + Math.max(lx0, lx1),
        z0: cz + Math.min(lz0, lz1), z1: cz + Math.max(lz0, lz1),
        y: baseY + ly
      });
    }
    function addWallCol(lx, lz, w, d, ly0, ly1) {
      if (!W3D.walls) return;
      W3D.walls.push({
        x0: cx + lx - w / 2, x1: cx + lx + w / 2,
        z0: cz + lz - d / 2, z1: cz + lz + d / 2,
        y0: baseY + ly0, y1: baseY + ly1
      });
    }
    function box(mat, lx, ly, lz, w, h, d, collide) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(lx, ly, lz);
      m.castShadow = !LITE && h > 1.2;
      m.receiveShadow = true;
      G.add(m);
      if (collide) addWallCol(lx, lz, w, d, ly - h / 2, ly + h / 2);
      return m;
    }
    function cyl(mat, lx, ly, lz, rt, rb, h, seg) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 16), mat);
      m.position.set(lx, ly, lz);
      m.castShadow = !LITE && h > 1.2;
      m.receiveShadow = true;
      G.add(m);
      return m;
    }
    const colGeo = new THREE.CylinderGeometry(0.46, 0.5, 10, 12);
    const capGeo = new THREE.BoxGeometry(2.5, 0.45, 2.5);
    function column(lx, ly0, lz, r, h) {
      const R = r || 0.45, H = h || 9;
      const s = new THREE.Mesh(colGeo, M.limestoneTrim);
      s.position.set(lx, ly0 + H / 2, lz); s.scale.set(R / 0.5, H / 10, R / 0.5); s.castShadow = !LITE; s.receiveShadow = true; G.add(s);
      const c = new THREE.Mesh(capGeo, M.gold);
      c.position.set(lx, ly0 + H - 0.15, lz); c.scale.set(R, 1, R); G.add(c);
      const b = new THREE.Mesh(capGeo, M.limestoneTrim);
      b.position.set(lx, ly0 + 0.22, lz); b.scale.set(R, 1, R); G.add(b);
    }
    function balustrade(x0, z0, x1, z1, y0, h) {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.floor(L / 1.1));
      const ang = Math.atan2(x1 - x0, z1 - z0);
      // top & bottom rail
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, L), M.limestoneTrim);
      rail.position.set((x0 + x1) / 2, y0 + (h || 1.05), (z0 + z1) / 2);
      rail.rotation.y = ang; G.add(rail);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, L), M.limestoneTrim);
      base.position.set((x0 + x1) / 2, y0 + 0.07, (z0 + z1) / 2);
      base.rotation.y = ang; G.add(base);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        balSpecs.push({ x: x0 + (x1 - x0) * t, y: y0 + 0.14, z: z0 + (z1 - z0) * t, h: (h || 1.05) - 0.18 });
      }
    }
    function win(lx, ly, lz, w, h, ry) {
      winSpecs.push({ x: lx, y: ly, z: lz, w: w || 1.7, h: h || 3.2, ry: ry || 0 });
    }
    function pediment(lx, ly, lz, w, h, d, ry) {
      const shp = new THREE.Shape();
      shp.moveTo(-w / 2, 0); shp.lineTo(w / 2, 0); shp.lineTo(0, h); shp.closePath();
      const geo = new THREE.ExtrudeGeometry(shp, { depth: d || 1.2, bevelEnabled: false });
      geo.translate(0, 0, -(d || 1.2) / 2);
      const m = new THREE.Mesh(geo, M.limestoneTrim);
      m.position.set(lx, ly, lz); m.rotation.y = ry || 0;
      m.castShadow = !LITE; G.add(m);
      // Gold crest medallion
      const crest = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.28, h * 0.28, (d || 1.2) + 0.18, 16), M.gold);
      crest.rotation.x = Math.PI / 2;
      crest.position.set(lx, ly + h * 0.38, lz);
      if (ry) crest.rotation.z = -ry;
      G.add(crest);
    }
    function chandelier(lx, ly, lz, scale) {
      const sc = scale || 1;
      const cg = new THREE.Group(); cg.position.set(lx, ly, lz);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * sc, 0.06 * sc, 2.2 * sc, 8), M.gold);
      rod.position.y = 1.1 * sc; cg.add(rod);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4 * sc, 0.09 * sc, 8, 20), M.gold);
      ring.rotation.x = Math.PI / 2; cg.add(ring);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.8 * sc, 0.07 * sc, 8, 16), M.gold);
      ring2.rotation.x = Math.PI / 2; ring2.position.y = -0.55 * sc; cg.add(ring2);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.16 * sc, 8, 6), M.warmGlow);
        b.position.set(Math.cos(a) * 1.4 * sc, 0.14 * sc, Math.sin(a) * 1.4 * sc);
        cg.add(b);
      }
      const pl = new THREE.PointLight(0xffe0a8, LITE ? 1.2 : 1.8, 30 * sc, 1.4);
      pl.position.set(0, -0.4 * sc, 0);
      cg.add(pl);
      G.add(cg);
    }
    function fountain(lx, ly, lz, r) {
      const R = r || 4.5;
      cyl(M.limestoneTrim, lx, ly + 0.45, lz, R, R + 0.25, 0.9, 24);
      cyl(M.water, lx, ly + 0.78, lz, R - 0.35, R - 0.35, 0.12, 24);
      cyl(M.limestoneTrim, lx, ly + 1.4, lz, 0.75, 1.1, 1.8, 16);
      cyl(M.limestoneTrim, lx, ly + 2.35, lz, R * 0.42, R * 0.22, 0.45, 18);
      cyl(M.gold, lx, ly + 3.05, lz, 0.25, 0.45, 1.1, 12);
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.6, 10), M.glass);
      jet.position.set(lx, ly + 4.1, lz); G.add(jet);
    }
    function signPost(lx, ly, lz, title, sub, ry) {
      const sg = new THREE.Group(); sg.position.set(lx, ly, lz); sg.rotation.y = ry || 0;
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 8), M.gold); p1.position.set(-1.5, 1.1, 0); sg.add(p1);
      const p2 = p1.clone(); p2.position.x = 1.5; sg.add(p2);
      const bd = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.1, 0.12), new THREE.MeshBasicMaterial({ map: M.signTex(title, sub), toneMapped: false }));
      bd.position.set(0, 1.85, 0); sg.add(bd);
      G.add(sg);
    }
    function flushInstances() {
      const dummy = new THREE.Object3D();
      if (colSpecs.length) {
        const shaft = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.92, 1.0, 1, 12), M.limestoneTrim, colSpecs.length);
        const cap = new THREE.InstancedMesh(new THREE.BoxGeometry(2.5, 0.45, 2.5), M.gold, colSpecs.length);
        const base = new THREE.InstancedMesh(new THREE.BoxGeometry(2.5, 0.45, 2.5), M.limestoneTrim, colSpecs.length);
        colSpecs.forEach((c, i) => {
          dummy.position.set(c.x, c.y + c.h / 2, c.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(c.r, c.h, c.r); dummy.updateMatrix(); shaft.setMatrixAt(i, dummy.matrix);
          dummy.position.set(c.x, c.y + c.h - 0.15, c.z); dummy.scale.set(c.r, 1, c.r); dummy.updateMatrix(); cap.setMatrixAt(i, dummy.matrix);
          dummy.position.set(c.x, c.y + 0.22, c.z); dummy.scale.set(c.r, 1, c.r); dummy.updateMatrix(); base.setMatrixAt(i, dummy.matrix);
        });
        shaft.castShadow = !LITE; shaft.receiveShadow = true;
        const bs = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 85);
        [shaft, cap, base].forEach(m => { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; m.boundingSphere = bs.clone(); m.userData.noFarCull = true; });
        G.add(shaft, cap, base);
      }
      if (balSpecs.length) {
        const bm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.11, 1, 6), M.limestoneTrim, balSpecs.length);
        balSpecs.forEach((b, i) => {
          dummy.position.set(b.x, b.y + b.h / 2, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, b.h, 1); dummy.updateMatrix(); bm.setMatrixAt(i, dummy.matrix);
        });
        bm.instanceMatrix.needsUpdate = true; bm.frustumCulled = false; bm.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 85); bm.userData.noFarCull = true;
        G.add(bm);
      }
      if (winSpecs.length) {
        const wm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.14), M.winDark, winSpecs.length);
        const fr = new THREE.InstancedMesh(new THREE.BoxGeometry(1.14, 1.1, 0.08), M.gold, winSpecs.length);
        winSpecs.forEach((w, i) => {
          dummy.position.set(w.x, w.y, w.z); dummy.rotation.set(0, w.ry, 0); dummy.scale.set(w.w, w.h, 1); dummy.updateMatrix(); wm.setMatrixAt(i, dummy.matrix);
          dummy.position.set(w.x, w.y, w.z); dummy.rotation.set(0, w.ry, 0); dummy.scale.set(w.w, w.h, 1); dummy.updateMatrix(); fr.setMatrixAt(i, dummy.matrix);
        });
        [fr, wm].forEach(m => { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 85); m.userData.noFarCull = true; });
        G.add(fr, wm);
      }
    }
    return { G, box, cyl, column, balustrade, win, pediment, chandelier, fountain, signPost, addFloor, addWallCol, flushInstances };
  }

  /* ============================================================================
     PALACE 1: BLENHEIM PALACE (English Baroque — Plan 11)
     ============================================================================ */
  function buildBlenheim(M) {
    const S = SITES.blenheim;
    const baseY = siteBaseY(S.x, S.z, 54, 50);
    const K = makeKit(M, S.x, S.z, baseY);

    // 1. Broad Stone Estate Plinth & Great Court Pavers (extends 4.5m underground so zero floating)
    K.box(M.plinth, 0, -2.25, 2, 108, 4.5, 98, false);
    K.box(M.gravel, 0, 0.04, 12, 54, 0.08, 52, false); // Great Court
    K.addFloor(-54, 54, -47, 51, 0.1);

    // 2. Main Corps-de-Logis (hollow walkable Great Hall, State Salon, Great Gallery)
    // Interior marble floor raised +0.4m with ceremonial front steps
    K.box(M.marbleChk, 0, 0.2, -24, 48, 0.4, 24, false);
    K.addFloor(-24, 24, -36, -12, 0.42);
    // Ceremonial steps from Great Court into Portico
    for (let i = 0; i < 4; i++) K.box(M.limestoneTrim, 0, 0.05 + i * 0.1, -9.2 - i * 0.65, 14, 0.12, 0.7, false);
    // Crimson royal carpet running through Great Hall -> State Salon
    K.box(M.crimson, 0, 0.43, -24, 4.6, 0.04, 23, false);

    // Exterior & Interior Walls of Corps-de-Logis (leaving grand 6m south entry, 5.5m hall->salon arch, 4.5m north garden arch, & side gallery portals)
    const H = 13.0;
    // South front wall (z = -12) with 6m wide central Great Hall portal
    K.box(M.limestone, -13.5, H / 2, -12, 21, H, 1.0, true);
    K.box(M.limestone,  13.5, H / 2, -12, 21, H, 1.0, true);
    K.box(M.limestone,  0,    H - 2.2, -12, 6.2, 4.4, 1.0, false); // portal lintel
    // North garden wall (z = -36) with 4.8m central garden archway
    K.box(M.limestone, -13.2, H / 2, -36, 21.6, H, 1.0, true);
    K.box(M.limestone,  13.2, H / 2, -36, 21.6, H, 1.0, true);
    K.box(M.limestone,  0,    H - 2.2, -36, 5.0, 4.4, 1.0, false);
    // East & West outer walls (x = ±24)
    K.box(M.limestone, -24, H / 2, -24, 1.0, H, 24, true);
    K.box(M.limestone,  24, H / 2, -24, 1.0, H, 24, true);
    // Interior partition separating Great Hall (z=-12..-24) from State Salon (z=-24..-36) with grand central arch
    K.box(M.limestoneTrim, -6.0, H / 2, -24, 5.2, H, 0.8, true);
    K.box(M.limestoneTrim,  6.0, H / 2, -24, 5.2, H, 0.8, true);
    K.box(M.limestoneTrim,  0,   H - 2.0, -24, 7.2, 4.0, 0.8, false);
    // Side walls framing Great Hall & Salon (x = ±8.5) with wide portals into West Great Gallery & East Apartments
    K.box(M.limestoneTrim, -8.5, H / 2, -15, 0.7, H, 6.0, true);
    K.box(M.limestoneTrim, -8.5, H / 2, -33, 0.7, H, 6.0, true);
    K.box(M.limestoneTrim,  8.5, H / 2, -15, 0.7, H, 6.0, true);
    K.box(M.limestoneTrim,  8.5, H / 2, -33, 0.7, H, 6.0, true);
    // Great Hall interior gilded colonnade
    for (const sx of [-7.3, 7.3]) for (const lz of [-15, -18.5, -22, -26.5, -30, -33.5]) K.column(sx, 0.4, lz, 0.36, H - 1.2);
    // Coffered ceiling & roof slab + crowning parapet balustrade
    K.box(M.ceiling, 0, H - 0.15, -24, 47.4, 0.3, 23.4, false);
    K.box(M.slate, 0, H + 0.4, -24, 49, 0.9, 25, false);
    K.balustrade(-24, -12, 24, -12, H + 0.85, 1.2);
    K.balustrade(-24, -36, 24, -36, H + 0.85, 1.2);

    // 3. Giant Hexastyle Corinthian South Portico & Pediment
    for (let i = 0; i < 6; i++) K.column(-7.5 + i * 3.0, 0.4, -7.8, 0.55, 11.4);
    K.box(M.limestoneTrim, 0, 12.2, -9.8, 17.6, 1.2, 5.2, false);
    K.pediment(0, 12.8, -7.4, 17.6, 4.2, 1.4, 0);
    // North garden portico
    for (let i = 0; i < 4; i++) K.column(-4.5 + i * 3.0, 0.4, -39.5, 0.48, 10.8);
    K.box(M.limestoneTrim, 0, 11.6, -38.0, 12.4, 1.0, 4.4, false);
    K.pediment(0, 12.1, -39.8, 12.4, 3.0, 1.2, Math.PI);

    // 4. Four Iconic Corner Belvedere Towers (rising to 21m with finials!)
    for (const [tx, tz] of [[-22.5, -13.5], [22.5, -13.5], [-22.5, -34.5], [22.5, -34.5]]) {
      K.box(M.limestone, tx, H + 3.2, tz, 6.2, 6.4, 6.2, false);
      K.box(M.limestoneTrim, tx, H + 6.7, tz, 6.8, 0.6, 6.8, false);
      for (const [fx, fz] of [[-2.6,-2.6],[2.6,-2.6],[-2.6,2.6],[2.6,2.6]]) K.cyl(M.gold, tx + fx, H + 8.0, tz + fz, 0.14, 0.32, 2.1, 8);
      K.cyl(M.gold, tx, H + 8.2, tz, 0.18, 0.45, 2.6, 10);
    }

    // 5. Flanking Quadrant Colonnades, Kitchen Court (West) & Stable Court (East) + Twin Clock Towers
    for (const side of [-1, 1]) {
      // Quadrant connector from corps-de-logis to court wing
      K.box(M.limestone, side * 26, 4.5, -4, 3.5, 9.0, 18, true);
      for (let z = -10; z <= 4; z += 3.5) K.column(side * 23.6, 0.1, z, 0.38, 7.8);
      // U-shaped Court Wing (Kitchen Court west, Stable Court east)
      K.box(M.limestone, side * 38, 4.5, 4,  24, 9.0, 5.5, true);  // North wing
      K.box(M.limestone, side * 49, 4.5, 18, 5.5, 9.0, 28, true);  // Outer flank
      K.box(M.limestone, side * 38, 4.5, 32, 24, 9.0, 5.5, true);  // South wing
      K.box(M.slate, side * 38, 9.5, 4,  24.6, 1.0, 6.0, false);
      K.box(M.slate, side * 49, 9.5, 18, 6.0, 1.0, 28.6, false);
      K.box(M.slate, side * 38, 9.5, 32, 24.6, 1.0, 6.0, false);
      K.box(M.gravel, side * 37, 0.06, 18, 20, 0.08, 22, false);   // Inner court floor
      // Inner Clock Tower gate overlooking Great Court
      K.box(M.limestone, side * 26.5, 6.5, 18, 6.0, 13.0, 7.5, true);
      K.box(M.limestoneTrim, side * 26.5, 14.5, 18, 4.8, 3.2, 4.8, false);
      K.cyl(M.gold, side * 26.5, 17.5, 18, 0.15, 1.6, 3.2, 12); // gilded cupola
      // Clock face facing Great Court
      const clk = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.18, 20), M.warmGlow);
      clk.rotation.z = Math.PI / 2; clk.position.set(side * 23.45, 11.0, 18); K.G.add(clk);
      // Flanking Italian Gardens (north of Kitchen & Stable Courts)
      K.box(M.lawn, side * 39, 0.06, -20, 20, 0.08, 26, false);
      K.box(M.hedge, side * 39, 0.55, -20, 16, 0.9, 1.0, false);
      K.box(M.hedge, side * 39, 0.55, -20, 1.0, 0.9, 22, false);
      K.fountain(side * 39, 0.1, -20, 2.4);
    }

    // 6. Great Court Central Fountain, Windows, Chandeliers, Sign
    K.fountain(0, 0.08, 14, 5.2);
    K.chandelier(0, 9.8, -18, 1.35);
    K.chandelier(0, 9.8, -30, 1.25);
    K.chandelier(-16, 9.4, -24, 1.0);
    K.chandelier(16, 9.4, -24, 1.0);
    // Facade windows
    for (const x of [-20, -16, -12, 12, 16, 20]) {
      K.win(x, 4.2, -11.45, 1.8, 3.6, 0);
      K.win(x, 9.2, -11.45, 1.8, 3.0, 0);
      K.win(x, 4.2, -36.55, 1.8, 3.6, Math.PI);
    }
    K.signPost(-11, 0.1, 36, 'BLENHEIM PALACE', 'English Baroque · Great Hall & Courts', 0);

    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     PALACE 2: CHÂTEAU DE BORDEAUX (Water-Moated French Château — Plan 14)
     ============================================================================ */
  function buildBordeaux(M) {
    const S = SITES.bordeaux;
    const baseY = siteBaseY(S.x, S.z, 46, 48);
    const K = makeKit(M, S.x, S.z, baseY);

    // 1. Stone Basin Quay & Reflecting Water on 3 sides (Plan item 12: REFLECTING WATER)
    K.box(M.plinth, 0, -2.5, 4, 92, 4.2, 92, false);
    // Reflecting water surface at y = -0.35 inside stone quay walls
    K.box(M.water, 0, -0.32, -2, 84, 0.15, 64, false);
    // Stone quay rim around reflecting pool
    K.box(M.limestoneTrim, -43, 0.1, -2, 2.2, 1.1, 66, true);
    K.box(M.limestoneTrim,  43, 0.1, -2, 2.2, 1.1, 66, true);
    K.box(M.limestoneTrim,  0,  0.1, -35, 88, 1.1, 2.2, true);
    K.box(M.limestoneTrim, -25, 0.1, 31, 38, 1.1, 2.2, true);
    K.box(M.limestoneTrim,  25, 0.1, 31, 38, 1.1, 2.2, true);

    // 2. South Forecourt Plaza, Circular Fountain & Axial Stone Bridge across Reflecting Water
    K.box(M.gravel, 0, 0.06, 40, 88, 0.14, 18, false);
    K.addFloor(-44, 44, 30, 49, 0.14);
    K.fountain(0, 0.14, 40, 4.8);
    // Axial Bridge from z=31 to z=16 (over the reflecting water)
    K.box(M.limestoneTrim, 0, 0.1, 23.5, 11.0, 0.9, 16, false);
    K.addFloor(-5.5, 5.5, 15, 32, 0.56);
    K.balustrade(-5.2, 16, -5.2, 31, 0.56, 1.0);
    K.balustrade( 5.2, 16,  5.2, 31, 0.56, 1.0);

    // 3. Château Island Plinth & Walkable Ground Floor Marble Deck (y = 0.55)
    K.box(M.plinth, 0, -0.3, -2, 68, 1.7, 38, false);
    K.box(M.marbleWht, 0, 0.56, -2, 66, 0.12, 36, false);
    K.addFloor(-33, 33, -20, 16, 0.62);

    // 4. Full Ground-Floor Arched Colonnade Arcade (front & flanks) + 2nd-Floor Terrace (item 13)
    for (let x = -30; x <= 30; x += 4.0) {
      K.column(x, 0.6, 14.8, 0.42, 5.6);
      K.column(x, 0.6, -18.8, 0.42, 5.6);
    }
    for (let z = -15; z <= 11; z += 4.0) {
      K.column(-31.8, 0.6, z, 0.42, 5.6);
      K.column( 31.8, 0.6, z, 0.42, 5.6);
    }
    // Ground-floor arcade entablature & continuous 2nd-floor balustraded Terrace
    K.box(M.limestoneTrim, 0, 6.4, 13.8, 66, 0.85, 4.4, false);
    K.box(M.limestoneTrim, 0, 6.4, -17.8, 66, 0.85, 4.4, false);
    K.balustrade(-32.5, 15.6, 32.5, 15.6, 6.85, 1.05);
    K.balustrade(-32.5, -19.6, 32.5, -19.6, 6.85, 1.05);

    // 5. Hollow Walkable Main Château Body (Central Grand Stair Atrium + Rest Lounge + Flanking Salons)
    const H1 = 12.2;
    // South wall (z = 11.5) with wide 6.4m arched portal into Rest Lounge (10)
    K.box(M.limestone, -17.5, H1 / 2 + 0.6, 11.5, 28.6, H1, 0.9, true);
    K.box(M.limestone,  17.5, H1 / 2 + 0.6, 11.5, 28.6, H1, 0.9, true);
    K.box(M.limestone,   0,   H1 - 1.6,     11.5,  6.8, 4.4, 0.9, false);
    // North wall (z = -15.5) with garden portal
    K.box(M.limestone, -17.5, H1 / 2 + 0.6, -15.5, 28.6, H1, 0.9, true);
    K.box(M.limestone,  17.5, H1 / 2 + 0.6, -15.5, 28.6, H1, 0.9, true);
    K.box(M.limestone,   0,   H1 - 1.6,     -15.5,  6.8, 4.4, 0.9, false);
    // East & West walls (x = ±29.5)
    K.box(M.limestone, -29.5, H1 / 2 + 0.6, -2, 0.9, H1, 27, true);
    K.box(M.limestone,  29.5, H1 / 2 + 0.6, -2, 0.9, H1, 27, true);
    // Interior walls dividing Central Atrium (x:-10..10) from West & East Salons (wide 5m archways)
    for (const sx of [-10, 10]) {
      K.box(M.limestoneTrim, sx, H1 / 2 + 0.6,  6.8, 0.7, H1, 9.0, true);
      K.box(M.limestoneTrim, sx, H1 / 2 + 0.6, -10.8, 0.7, H1, 9.0, true);
      K.box(M.limestoneTrim, sx, H1 - 1.4, -2.0, 0.7, 3.8, 8.8, false);
    }

    // 6. Central Grand Double-Curved Imperial Staircase (item 15: GRAND STAIR) & Upper Gallery
    K.box(M.crimson, 0, 0.64, 3.5, 4.4, 0.04, 15, false);
    // Two sweeping curved stair flights rising symmetrically on West & East sides of the atrium
    for (let i = 0; i < 14; i++) {
      const t = i / 13, ang = -Math.PI * 0.45 + t * Math.PI * 0.9;
      const sy = 0.78 + i * 0.36;
      for (const side of [-1, 1]) {
        const sx = side * (4.4 + Math.cos(ang) * 2.2), sz = -2.5 + Math.sin(ang) * 4.8;
        K.box(M.marbleWht, sx, sy, sz, 2.6, 0.32, 0.95, false);
        K.cyl(M.gold, sx - side * 1.15, sy + 0.55, sz, 0.06, 0.06, 0.95, 6);
      }
    }
    // Upper Gallery Landing at y = 5.8
    K.box(M.limestoneTrim, 0, 5.8, -10.5, 18.8, 0.4, 6.2, false);
    K.balustrade(-9.2, -7.5, 9.2, -7.5, 6.0, 1.0);
    // Crimson salon carpets in East & West Salons (item 1: SALON)
    K.box(M.crimson, -19.5, 0.64, -2, 11, 0.04, 16, false);
    K.box(M.crimson,  19.5, 0.64, -2, 11, 0.04, 16, false);

    // 7. Coffered Ceiling & Iconic Stepped French Slate Mansard Roof + Pediment
    K.box(M.ceiling, 0, H1 + 0.45, -2, 58.6, 0.3, 26.6, false);
    // Central tall mansard crown (x: -11..+11)
    K.box(M.limestone, 0, H1 + 2.4, -2, 22, 3.6, 26, false);
    K.pediment(0, H1 + 4.0, 11.4, 12.6, 3.2, 1.2, 0);
    const mansard = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 14.5, 5.2, 4), M.slate);
    mansard.rotation.y = Math.PI / 4; mansard.scale.set(1.2, 1, 1.35);
    mansard.position.set(0, H1 + 6.8, -2); K.G.add(mansard);
    K.box(M.gold, 0, H1 + 9.5, -2, 11.5, 0.35, 13.0, false); // gilded ridge cresting
    // Flanking hipped slate roofs
    for (const side of [-1, 1]) {
      const hr = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 11.5, 3.8, 4), M.slate);
      hr.rotation.y = Math.PI / 4; hr.scale.set(1.1, 1, 1.45);
      hr.position.set(side * 20, H1 + 2.5, -2); K.G.add(hr);
    }

    // 8. Chandeliers, Facade Windows, Sign
    K.chandelier(0, 10.6, -2, 1.45);
    K.chandelier(-19.5, 10.0, -2, 1.15);
    K.chandelier( 19.5, 10.0, -2, 1.15);
    for (const x of [-25, -20, -15, -6, 6, 15, 20, 25]) {
      K.win(x, 9.6, 12.0, 1.8, 3.2, 0);
      K.win(x, 9.6, -16.0, 1.8, 3.2, Math.PI);
    }
    K.signPost(-10, 0.14, 34, 'CHÂTEAU DE BORDEAUX', 'Water-Moated French Château · Grand Stair Hall', 0);

    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     PALACE 3: ORANGERIE PALACE (Twin-Pavilion French Château — Plan 06)
     ============================================================================ */
  function buildOrangerie(M) {
    const S = SITES.orangerie;
    const baseY = siteBaseY(S.x, S.z, 54, 48);
    const K = makeKit(M, S.x, S.z, baseY);

    // 1. Broad Limestone Estate Plinth & Formal South Parterre + Axial Reflecting Pool
    K.box(M.plinth, 0, -2.2, 4, 108, 4.4, 94, false);
    K.box(M.gravel, 0, 0.04, 18, 102, 0.08, 62, false);
    K.addFloor(-54, 54, -43, 51, 0.1);
    // Axial rectangular reflecting pool (directly matching Plan 06 elevation!)
    K.box(M.limestoneTrim, 0, 0.18, 28, 11.4, 0.36, 28.4, false);
    K.box(M.water, 0, 0.32, 28, 10.0, 0.12, 27.0, false);
    for (let z = 18; z <= 38; z += 5) {
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.5, 8), M.glass);
      jet.position.set(0, 1.05, z); K.G.add(jet);
    }
    // Symmetrical formal parterre lawns flanking the reflecting pool
    for (const side of [-1, 1]) {
      K.box(M.lawn, side * 26, 0.08, 28, 32, 0.1, 26, false);
      K.box(M.hedge, side * 26, 0.45, 15.5, 32, 0.7, 0.7, false);
      K.box(M.hedge, side * 26, 0.45, 40.5, 32, 0.7, 0.7, false);
      K.box(M.hedge, side * 10.5, 0.45, 28, 0.7, 0.7, 26, false);
      K.box(M.hedge, side * 41.5, 0.45, 28, 0.7, 0.7, 26, false);
    }

    // 2. Elevated Palace Terrace & Curved Fan Stairs (y = 0.65)
    K.box(M.marbleWht, 0, 0.32, -4, 98, 0.65, 28, false);
    K.addFloor(-49, 49, -18, 10, 0.66);
    // Semi-circular grand front steps at center Rotunda & both Pavilions
    for (const sx of [-31, 0, 31]) {
      const r0 = sx === 0 ? 9.8 : 6.2;
      for (let i = 0; i < 4; i++) {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(r0 - i * 0.7, r0 - i * 0.7, 0.16, 24, 1, false, -Math.PI / 2, Math.PI), M.limestoneTrim);
        st.position.set(sx, 0.08 + i * 0.16, 10.0); K.G.add(st);
      }
    }

    // 3. Central Colonnaded Orangerie & Glass Conservatory Gallery (x: -20..+20, z: -12..+8)
    // Monumental front limestone colonnade (10 columns)
    for (let i = 0; i < 10; i++) {
      const lx = -18 + i * 4.0;
      if (Math.abs(lx) < 2.2) continue; // wide central entrance into Oval Rotunda
      K.column(lx, 0.65, 7.6, 0.42, 6.4);
    }
    K.box(M.limestoneTrim, 0, 7.25, 7.6, 40, 0.75, 1.4, false);
    K.balustrade(-20, 7.8, 20, 7.8, 7.65, 1.0);
    // Back limestone arcade wall of Orangerie (z = -12) with central north garden arch
    K.box(M.limestone, -11.5, 4.2, -12, 17, 7.2, 0.8, true);
    K.box(M.limestone,  11.5, 4.2, -12, 17, 7.2, 0.8, true);
    K.box(M.limestone,   0,   6.8, -12,  6.2, 2.0, 0.8, false);
    // Soaring Glazed Conservatory Barrel Vault + Central Glass Dome!
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.6, 38, 20, 1, true, 0, Math.PI), M.glass);
    vault.rotation.z = Math.PI / 2; vault.rotation.x = -Math.PI / 2;
    vault.position.set(0, 7.5, -2.0); K.G.add(vault);
    // Steel/gold conservatory arch ribs
    for (let x = -18; x <= 18; x += 4.5) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(8.65, 0.14, 8, 24, Math.PI), M.gold);
      rib.rotation.y = Math.PI / 2; rib.position.set(x, 7.5, -2.0); K.G.add(rib);
    }
    // Central Oval Rotunda Salon (directly matching Plan 06!)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(7.2, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.glass);
    dome.scale.set(1.22, 0.85, 0.96); dome.position.set(0, 11.2, -2.0); K.G.add(dome);
    K.cyl(M.gold, 0, 17.6, -2.0, 0.15, 0.6, 1.4, 12);
    // Oval Rotunda perimeter marble colonnade (12 columns in ellipse)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      if (Math.abs(Math.sin(a) - 1) < 0.18 || Math.abs(Math.sin(a) + 1) < 0.18) continue; // open N/S axis
      K.column(Math.cos(a) * 8.6, 0.65, -2.0 + Math.sin(a) * 6.4, 0.34, 6.4);
    }
    // Oval floor medallion & central fountain/urn table
    K.cyl(M.marbleChk, 0, 0.68, -2.0, 7.6, 7.6, 0.04, 28);
    K.cyl(M.gold, 0, 1.45, -2.0, 1.35, 0.8, 1.4, 16);
    K.chandelier(0, 11.6, -2.0, 1.35);

    // 4. Two Symmetrical French Mansard Limestone Pavilions (West & East: x = ±31, width 22m, depth 24m)
    const PH = 12.6;
    for (const side of [-1, 1]) {
      const px = side * 31;
      // Front wall (z = 10) with 4.2m arched doorway
      K.box(M.limestone, px - 6.5, PH / 2 + 0.65, 10, 9.0, PH, 0.9, true);
      K.box(M.limestone, px + 6.5, PH / 2 + 0.65, 10, 9.0, PH, 0.9, true);
      K.box(M.limestone, px,       PH - 1.5,      10, 4.4, 4.2, 0.9, false);
      // Back wall (z = -14)
      K.box(M.limestone, px, PH / 2 + 0.65, -14, 22, PH, 0.9, true);
      // Outer flank wall (x = side * 42)
      K.box(M.limestone, side * 42, PH / 2 + 0.65, -2, 0.9, PH, 24, true);
      // Inner wall connecting to Orangerie (x = side * 20) with grand 5.6m archway!
      K.box(M.limestone, side * 20, PH / 2 + 0.65,  5.5, 0.9, PH, 9.0, true);
      K.box(M.limestone, side * 20, PH / 2 + 0.65, -9.5, 0.9, PH, 9.0, true);
      K.box(M.limestone, side * 20, PH - 1.4,      -2.0, 0.9, 4.0, 6.4, false);
      // Coffered ceiling, pediment, steep French slate mansard roof
      K.box(M.ceiling, px, PH + 0.5, -2, 21.4, 0.3, 23.4, false);
      K.pediment(px, PH + 0.7, 10.4, 10.0, 2.5, 1.0, 0);
      const mr = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 13.8, 4.6, 4), M.slate);
      mr.rotation.y = Math.PI / 4; mr.scale.set(1.15, 1, 1.25);
      mr.position.set(px, PH + 2.9, -2); K.G.add(mr);
      K.box(M.gold, px, PH + 5.3, -2, 9.6, 0.3, 10.6, false);
      // End-wing low extension (x = side * 46)
      K.box(M.limestone, side * 46, 3.6, -2, 8.0, 6.0, 16, true);
      K.balustrade(side * 42, 6, side * 50, 6, 6.65, 1.0);
      // Interior royal crimson carpet & chandelier
      K.box(M.crimson, px, 0.68, -2, 12, 0.04, 16, false);
      K.chandelier(px, 10.2, -2, 1.2);
      // Facade windows
      for (const wx of [px - 7.2, px - 3.6, px + 3.6, px + 7.2]) {
        K.win(wx, 4.0, 10.5, 1.7, 3.2, 0);
        K.win(wx, 9.2, 10.5, 1.7, 3.0, 0);
      }
    }
    K.signPost(-13, 0.1, 42, 'ORANGERIE PALACE', 'Twin-Pavilion Château · Oval Glass Rotunda', 0);

    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     PALACE 4: ROYAL COURTYARD PALACE (Four-Tower Fantasy Palace — Plan 05)
     ============================================================================ */
  function buildRoyalCourtyard(M) {
    const S = SITES.courtyard;
    const baseY = siteBaseY(S.x, S.z, 48, 52);
    const K = makeKit(M, S.x, S.z, baseY);

    // 1. Stone Estate Plinth & Courtyard Deck
    K.box(M.plinth, 0, -2.3, -2, 96, 4.6, 102, false);
    K.box(M.gravel, 0, 0.05, 18, 86, 0.1, 44, false);
    K.addFloor(-48, 48, -52, 48, 0.12);

    // 2. Six Iconic Circular Stone Towers (4 corner + 2 mid-flank) with Conical Blue-Slate Roofs & Gold Spires!
    const TOWERS = [
      [-43, -46, 5.2, 22], [43, -46, 5.2, 22],   // North-West & North-East corner towers
      [-43,  -4, 4.4, 20], [43,  -4, 4.4, 20],   // Mid-West & Mid-East flank towers
      [-43,  38, 4.6, 19], [43,  28, 4.6, 19]    // South-West & South-East corner towers
    ];
    for (const [tx, tz, tr, th] of TOWERS) {
      K.cyl(M.limestone, tx, th / 2, tz, tr, tr + 0.3, th, 20);
      K.cyl(M.limestoneTrim, tx, th + 0.4, tz, tr + 0.5, tr + 0.3, 0.8, 20);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tr + 0.65, 8.2, 20), M.blueSlate);
      cone.position.set(tx, th + 4.9, tz); cone.castShadow = !LITE; K.G.add(cone);
      K.cyl(M.gold, tx, th + 9.8, tz, 0.08, 0.25, 2.2, 8);
    }

    // 3. South Grand Hexastyle Portico & Ceremonial Entrance Steps (z = +36..+46)
    K.box(M.marbleWht, 0, 0.35, 38, 24, 0.7, 10, false);
    for (let i = 0; i < 4; i++) K.box(M.limestoneTrim, 0, 0.1 + i * 0.15, 43.2 + i * 0.6, 18, 0.16, 0.65, false);
    for (let i = 0; i < 6; i++) K.column(-7.5 + i * 3.0, 0.7, 42.2, 0.5, 9.6);
    K.box(M.limestoneTrim, 0, 10.6, 39.2, 18.6, 1.1, 7.6, false);
    K.pediment(0, 11.2, 42.5, 18.6, 3.8, 1.2, 0);

    // 4. Grand Entrance Court (x: -16..+16, z: +8..+35) framed by Vaulted Side Arcades & Twin Curved Imperial Stairs!
    K.box(M.marbleWht, 0, 0.14, 21.5, 32, 0.1, 28, false);
    for (const side of [-1, 1]) {
      K.box(M.limestone, side * 18.5, 4.6, 21.5, 3.2, 9.2, 28, true);
      for (let z = 10; z <= 33; z += 3.8) K.column(side * 16.0, 0.14, z, 0.36, 7.6);
      K.box(M.limestoneTrim, side * 16.8, 8.2, 21.5, 4.8, 0.8, 28, false);
    }
    // Twin symmetrical curved imperial staircases sweeping up from Entrance Court to Throne Hall Terrace (y = 1.6)
    for (let i = 0; i < 10; i++) {
      const t = i / 9, ang = t * Math.PI * 0.55;
      const sy = 0.22 + i * 0.15;
      for (const side of [-1, 1]) {
        const sx = side * (10.5 - Math.sin(ang) * 4.2), sz = 14.5 - Math.cos(ang) * 4.8;
        K.box(M.limestoneTrim, sx, sy, sz, 3.2, 0.2, 1.0, false);
      }
    }
    // Central direct ceremonial steps into Throne Hall
    for (let i = 0; i < 8; i++) K.box(M.limestoneTrim, 0, 0.16 + i * 0.18, 11.4 - i * 0.45, 7.6, 0.2, 0.5, false);

    // 5. Central Walkable Royal Throne Hall & Apsidal Sanctuary (x: -14..+14, z: -18..+8, floor y = 1.6)
    const TY = 1.6, TH = 13.5;
    K.box(M.plinth, 0, TY / 2, -5, 32, TY, 28, false);
    K.box(M.marbleWht, 0, TY + 0.04, -5, 29, 0.08, 26, false);
    K.addFloor(-15, 15, -18, 9, TY + 0.08);
    // Deep crimson processional carpet
    K.box(M.crimson, 0, TY + 0.09, -4.5, 4.8, 0.04, 24, false);
    // Throne Hall walls (wide 6.6m south entrance + north apse arch + side state chambers)
    K.box(M.limestone, -9.2, TY + TH / 2,  8, 10.6, TH, 1.0, true);
    K.box(M.limestone,  9.2, TY + TH / 2,  8, 10.6, TH, 1.0, true);
    K.box(M.limestone,   0,  TY + TH - 2.2, 8,  7.8, 4.4, 1.0, false);
    K.box(M.limestone, -14.5, TY + TH / 2, -5, 1.0, TH, 26, true);
    K.box(M.limestone,  14.5, TY + TH / 2, -5, 1.0, TH, 26, true);
    // North Apsidal Sanctuary (12-segment semi-circular apse behind the Throne at -z, 100% solid & unambiguous!)
    for (let i = 0; i < 12; i++) {
      const a0 = Math.PI + (i / 12) * Math.PI, a1 = Math.PI + ((i + 1) / 12) * Math.PI, am = (a0 + a1) / 2;
      const sx = Math.cos(am) * 8.5, sz = -14 + Math.sin(am) * 8.5;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(2.4, TH, 0.9), M.limestone);
      seg.position.set(sx, TY + TH / 2, sz);
      seg.rotation.y = -am + Math.PI / 2;
      K.G.add(seg);
    }
    K.box(M.limestone, -11.5, TY + TH / 2, -14, 6.2, TH, 1.0, true);
    K.box(M.limestone,  11.5, TY + TH / 2, -14, 6.2, TH, 1.0, true);
    const apseCeilMat = M.ceiling.clone(); apseCeilMat.side = THREE.DoubleSide;
    const apseCeil = new THREE.Mesh(new THREE.CircleGeometry(8.7, 24, 0, Math.PI), apseCeilMat); apseCeil.rotation.x = -Math.PI / 2; apseCeil.position.set(0, TY + TH - 0.15, -14); K.G.add(apseCeil);
    const apseDome = new THREE.Mesh(new THREE.SphereGeometry(8.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.blueSlate);
    apseDome.position.set(0, TY + TH, -14); K.G.add(apseDome);
    K.cyl(M.gold, 0, TY + TH + 9.2, -14, 0.12, 0.45, 2.4, 10);
    // Coffered Throne Hall ceiling & roof
    K.box(M.ceiling, 0, TY + TH - 0.15, -3, 28.4, 0.3, 22, false);
    K.box(M.blueSlate, 0, TY + TH + 0.5, -3, 30, 1.0, 23, false);
    // Interior gilded Corinthian colonnade
    for (const sx of [-9.5, 9.5]) for (const lz of [4, 0, -4, -8, -12]) K.column(sx, TY + 0.08, lz, 0.42, TH - 1.2);
    // Raised Royal Dais & Gilded Navy/Crimson Throne!
    K.box(M.marbleChk, 0, TY + 0.3, -12.5, 7.2, 0.6, 4.8, false);
    K.box(M.crimsonVel, 0, TY + 0.64, -12.5, 5.4, 0.08, 3.8, false);
    // Throne chair & golden canopy
    K.box(M.gold, 0, TY + 1.35, -13.2, 1.8, 1.3, 1.4, false);
    K.box(M.crimsonVel, 0, TY + 1.85, -13.1, 1.4, 0.4, 1.1, false);
    K.box(M.navy, 0, TY + 2.9, -13.7, 1.9, 2.4, 0.32, false);
    K.box(M.gold, 0, TY + 4.3, -13.7, 2.1, 0.45, 0.4, false);
    for (const [cx, cz] of [[-2.6,-11.2],[2.6,-11.2],[-2.6,-14.4],[2.6,-14.4]]) K.cyl(M.gold, cx, TY + 3.4, cz, 0.12, 0.14, 5.6, 10);
    K.box(M.navy, 0, TY + 6.3, -12.8, 5.8, 0.65, 3.8, false);
    K.box(M.gold, 0, TY + 6.68, -12.8, 6.0, 0.18, 4.0, false);
    K.chandelier(0, TY + 10.6, 1, 1.4);
    K.chandelier(0, TY + 10.6, -8, 1.4);

    // 6. North Cloister & Three Formal Fountain Garden Courtyards (z = -46..-20)
    // Outer north palace wall & battlements
    K.box(M.limestone, 0, 5.5, -46, 86, 11.0, 3.8, true);
    K.balustrade(-42, -44, 42, -44, 11.05, 1.1);
    for (const [gx, gw] of [[-26, 18], [0, 22], [26, 18]]) {
      K.box(M.lawn, gx, 0.08, -32, gw, 0.1, 20, false);
      K.fountain(gx, 0.14, -32, gx === 0 ? 3.2 : 2.5);
      // Cloister columns along north edge of each garden court
      for (let lx = gx - gw / 2 + 2; lx <= gx + gw / 2 - 2; lx += 3.6) K.column(lx, 0.12, -42.5, 0.32, 6.2);
    }

    // 7. East & West Walled Formal Water Gardens (x = ±31, z = -4..+26)
    for (const side of [-1, 1]) {
      K.box(M.limestone, side * 43, 4.2, 12, 1.6, 8.4, 46, true);
      K.box(M.lawn, side * 31, 0.08, 12, 19, 0.1, 32, false);
      K.box(M.limestoneTrim, side * 31, 0.18, 12, 7.6, 0.32, 18.6, false);
      K.box(M.water, side * 31, 0.30, 12, 6.8, 0.1, 17.8, false);
      K.fountain(side * 31, 0.14, 12, 2.2);
    }
    K.signPost(-13, 0.12, 46, 'ROYAL COURTYARD PALACE', 'Four-Tower Palace · Throne Hall & Cloister Gardens', 0);

    K.flushInstances();
    return { G: K.G, baseY };
  }

  /* ============================================================================
     BUILD & WIRE FOUR PALACES INTO PUBLIC SHOWCASE
     ============================================================================ */
  const BUILT = {};
  let mounted = false;

  function buildAll() {
    if (mounted || !W3D.root || !W3D.terrainH || !window.THREE) return;
    mounted = true;
    const M = makeTextures();
    const root = new THREE.Group();
    root.name = 'showcase-palaces-1';
    BUILT.blenheim  = buildBlenheim(M);
    BUILT.bordeaux  = buildBordeaux(M);
    BUILT.orangerie = buildOrangerie(M);
    BUILT.courtyard = buildRoyalCourtyard(M);
    for (const k of Object.keys(BUILT)) root.add(BUILT[k].G);
    root.traverse(o => { if (o.userData) o.userData.noFar = true; });
    W3D.root.add(root);
    W3D.showcasePalaces1 = { SITES, BUILT, root };
    // Clear any world.js InstancedMesh tree instances inside the 4 palace footprints
    try {
      const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
      let cleared = 0;
      (document.querySelector('a-scene')?.object3D || W3D.root).traverse(o => {
        if (!o.isInstancedMesh || o.parent === root || (o.parent && o.parent.parent === root)) return;
        let dirty = false;
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m4);
          if (m4.elements[0] === 0 && m4.elements[5] === 0) continue;
          p.set(m4.elements[12], m4.elements[13], m4.elements[14]);
          for (const s of Object.values(SITES)) {
            if (Math.hypot(p.x - s.x, p.z - s.z) < s.r + 6) {
              o.setMatrixAt(i, zero); dirty = true; cleared++; break;
            }
          }
        }
        if (dirty) o.instanceMatrix.needsUpdate = true;
      });
      console.log('SHOWCASE_PALACES_1 built 4 palaces:', Object.keys(BUILT).map(k => k + '@y=' + BUILT[k].baseY.toFixed(1)).join(', '), 'clearedTrees=' + cleared);
    } catch (e) {}
  }

  W3D.showcasePalaces1Build = buildAll;
  W3D.showcasePalaces1Sites = SITES;
})();
