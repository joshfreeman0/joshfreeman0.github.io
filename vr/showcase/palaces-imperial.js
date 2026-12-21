/* ============================================================================
   IMPERIAL & PAPAL PALACES — PUBLIC 3D/VR ARCHITECTURE SHOWCASE
   1. The Hofburg Palace (Vienna, Austria) — Imperial Habsburg Residence (1731)
   2. Laxenburg Palaces (Lower Austria) — Blauer Hof, Imperial Park & Franzensburg
   3. The Papal Residence in Rome — St. Peter's Square, Apostolic Palace & Quirinal Note
   ============================================================================ */
(function () {
  const THREE = window.THREE;
  const W3D = window.W3D;
  if (!THREE || !W3D) return;

  const SITES = {
    hofburg:   { id: 'hofburg-palace',    name: 'The Hofburg Palace (Vienna)',    x: -360, z: 240, r: 95  },
    laxenburg: { id: 'laxenburg-palaces', name: 'Laxenburg Palaces & Franzensburg', x: 240, z: 240, r: 105 },
    papal:     { id: 'papal-residence',   name: 'Papal Residence in Rome',        x: 860,  z: 240, r: 115 }
  };

  W3D.showcasePalacesImperialSites = SITES;
  W3D.keepOut = (W3D.keepOut || []).concat(
    Object.values(SITES).map(s => ({ x: s.x, z: s.z, r: s.r + 12, name: s.name }))
  );

  const LITE = !!W3D.lite;
  const tH = (x, z) => (W3D.terrainH ? W3D.terrainH(x, z) : 22.0);
  const BUILT = {};

  function mkCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function mkTex(c, rx, ry) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx || 1, ry || 1);
    t.anisotropy = LITE ? 2 : 8;
    return t;
  }

  function makePlaque(title, line1, line2, bgHex = '#13294b', borderHex = '#c59b27') {
    const c = mkCanvas(1024, 320);
    const g = c.getContext('2d');
    g.fillStyle = bgHex;
    g.fillRect(0, 0, 1024, 320);
    g.strokeStyle = borderHex;
    g.lineWidth = 14;
    g.strokeRect(12, 12, 1000, 296);
    g.fillStyle = '#f6df98';
    g.font = 'bold 46px Georgia, serif';
    g.textAlign = 'center';
    g.fillText(title, 512, 92);
    g.fillStyle = '#ffffff';
    g.font = '28px system-ui, sans-serif';
    g.fillText(line1, 512, 168);
    g.fillStyle = '#d9e3f0';
    g.font = '24px system-ui, sans-serif';
    g.fillText(line2, 512, 224);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.08 });
    const grp = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: '#3b332b', roughness: 0.6, metalness: 0.4 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.2, 0.16), mat);
    board.position.y = 2.5;
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.5, 8), postMat);
    p1.position.set(-2.6, 1.25, 0);
    const p2 = p1.clone();
    p2.position.x = 2.6;
    grp.add(board, p1, p2);
    return grp;
  }

  function makeLabelSprite(text, subtext, bg = 'rgba(19,41,75,0.88)', fg = '#ffffff') {
    const c = mkCanvas(1024, 192);
    const g = c.getContext('2d');
    g.clearRect(0, 0, 1024, 192);
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(16, 16, 992, 160, 32);
    g.fill();
    g.strokeStyle = '#c59b27';
    g.lineWidth = 8;
    g.stroke();
    g.fillStyle = fg;
    g.font = 'bold 48px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 512, 76);
    g.fillStyle = '#f2d98d';
    g.font = '600 28px system-ui, sans-serif';
    g.fillText(subtext, 512, 134);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.set(28, 5.25, 1);
    return sp;
  }

  function makeMaterials() {
    const S = LITE ? 256 : 512;

    // 1. Viennese Baroque Cream/Ochre Ashlar Plaster
    const cVien = mkCanvas(S, S), gV = cVien.getContext('2d');
    gV.fillStyle = '#ece0c6'; gV.fillRect(0, 0, S, S);
    const rows = 8, cols = 4, rh = S / rows, cw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = 228 + ((r * 29 + c * 17) % 14);
        gV.fillStyle = 'rgb(' + v + ',' + (v - 12) + ',' + (v - 34) + ')';
        gV.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
    gV.strokeStyle = 'rgba(130,115,90,0.22)'; gV.lineWidth = 2;
    for (let r = 0; r <= rows; r++) { gV.beginPath(); gV.moveTo(0, r * rh); gV.lineTo(S, r * rh); gV.stroke(); }

    // 2. Roman Travertine Ashlar
    const cTrav = mkCanvas(S, S), gT = cTrav.getContext('2d');
    gT.fillStyle = '#e5d8c0'; gT.fillRect(0, 0, S, S);
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = 218 + ((r * 41 + c * 23) % 18);
        gT.fillStyle = 'rgb(' + v + ',' + (v - 11) + ',' + (v - 27) + ')';
        gT.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
    gT.strokeStyle = 'rgba(115,100,82,0.28)'; gT.lineWidth = 2;
    for (let r = 0; r <= rows; r++) { gT.beginPath(); gT.moveTo(0, r * rh); gT.lineTo(S, r * rh); gT.stroke(); }

    // 3. Cobblestone Courtyard
    const cCob = mkCanvas(S, S), gC = cCob.getContext('2d');
    gC.fillStyle = '#8b8378'; gC.fillRect(0, 0, S, S);
    for (let r = 0; r < 16; r++) {
      for (let c = 0; c < 16; c++) {
        const v = 132 + ((r * 31 + c * 17) % 34);
        gC.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 10) + ')';
        gC.fillRect(c * (S / 16) + 2, r * (S / 16) + 2, S / 16 - 4, S / 16 - 4);
      }
    }

    // 4. Sandstone Medieval Ashlar (Franzensburg)
    const cSand = mkCanvas(S, S), gF = cSand.getContext('2d');
    gF.fillStyle = '#c8b496'; gF.fillRect(0, 0, S, S);
    for (let r = 0; r < 10; r++) {
      const off = (r % 2) * (S / 10);
      for (let c = -1; c <= 5; c++) {
        const v = 186 + ((r * 23 + c * 37) % 24);
        gF.fillStyle = 'rgb(' + v + ',' + (v - 18) + ',' + (v - 42) + ')';
        gF.fillRect(c * (S / 5) + off + 2, r * (S / 10) + 2, S / 5 - 4, S / 10 - 4);
      }
    }

    // 5. Windowed Baroque Facade (Hofburg / Laxenburg)
    function makeWindowTex(wallHex, trimHex, winHex, colsN, rowsN) {
      const c = mkCanvas(S, S), g = c.getContext('2d');
      g.fillStyle = wallHex; g.fillRect(0, 0, S, S);
      const cw2 = S / colsN, rh2 = S / rowsN;
      // Horizontal cornice bands
      g.fillStyle = trimHex;
      for (let r = 0; r < rowsN; r++) g.fillRect(0, r * rh2, S, 5);
      for (let r = 0; r < rowsN; r++) {
        for (let k = 0; k < colsN; k++) {
          const x = k * cw2 + cw2 * 0.26;
          const y = r * rh2 + rh2 * 0.24;
          const w = cw2 * 0.48, h = rh2 * 0.56;
          // White Baroque surround & pediment
          g.fillStyle = trimHex;
          g.fillRect(x - 5, y - 8, w + 10, h + 12);
          g.beginPath();
          g.moveTo(x - 7, y - 8); g.lineTo(x + w / 2, y - 20); g.lineTo(x + w + 7, y - 8);
          g.closePath(); g.fill();
          // Window glass
          g.fillStyle = winHex;
          g.fillRect(x, y, w, h);
          // Mullions
          g.strokeStyle = trimHex; g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h);
          g.moveTo(x, y + h * 0.45); g.lineTo(x + w, y + h * 0.45);
          g.stroke();
        }
      }
      return mkTex(c, 3, 1);
    }

    return {
      viennaStone:   new THREE.MeshStandardMaterial({ map: mkTex(cVien, 4, 2), roughness: 0.72, metalness: 0.04 }),
      viennaFacade:  new THREE.MeshStandardMaterial({ map: makeWindowTex('#ede0c4', '#faf6ec', '#223347', 4, 3), roughness: 0.68, metalness: 0.05 }),
      ochreFacade:   new THREE.MeshStandardMaterial({ map: makeWindowTex('#e6c98e', '#faf4e6', '#25364a', 4, 3), roughness: 0.70, metalness: 0.05 }),
      blueCourtWall: new THREE.MeshStandardMaterial({ map: makeWindowTex('#dce4ea', '#f7f9fb', '#243548', 4, 2), roughness: 0.68, metalness: 0.05 }),
      romanFacade:   new THREE.MeshStandardMaterial({ map: makeWindowTex('#e2c9a2', '#f3ead8', '#2a2d36', 4, 3), roughness: 0.74, metalness: 0.04 }),
      travertine:    new THREE.MeshStandardMaterial({ map: mkTex(cTrav, 4, 2), roughness: 0.74, metalness: 0.04 }),
      travertineTrim:new THREE.MeshStandardMaterial({ color: '#f3ebdc', roughness: 0.62, metalness: 0.05 }),
      sandstone:     new THREE.MeshStandardMaterial({ map: mkTex(cSand, 3, 2), roughness: 0.82, metalness: 0.03 }),
      cobble:        new THREE.MeshStandardMaterial({ map: mkTex(cCob, 10, 10), roughness: 0.88, metalness: 0.02 }),
      piazzaStone:   new THREE.MeshStandardMaterial({ map: mkTex(cTrav, 12, 12), roughness: 0.82, metalness: 0.03 }),
      copper:        new THREE.MeshStandardMaterial({ color: '#4c907c', roughness: 0.40, metalness: 0.38 }),
      leadDome:      new THREE.MeshStandardMaterial({ color: '#6b7785', roughness: 0.46, metalness: 0.34 }),
      slate:         new THREE.MeshStandardMaterial({ color: '#2f3e4f', roughness: 0.62, metalness: 0.16 }),
      terracotta:    new THREE.MeshStandardMaterial({ color: '#b55b3c', roughness: 0.74, metalness: 0.05 }),
      gold:          new THREE.MeshStandardMaterial({ color: '#d4aa37', roughness: 0.25, metalness: 0.82 }),
      crimson:       new THREE.MeshStandardMaterial({ color: '#8f1d2c', roughness: 0.72, metalness: 0.08 }),
      darkBronze:    new THREE.MeshStandardMaterial({ color: '#3a342c', roughness: 0.48, metalness: 0.52 }),
      plinth:        new THREE.MeshStandardMaterial({ color: '#cdc3b0', roughness: 0.84, metalness: 0.04 }),
      lawn:          new THREE.MeshStandardMaterial({ color: '#3e6e3b', roughness: 0.90, metalness: 0.02 }),
      hedge:         new THREE.MeshStandardMaterial({ color: '#264d28', roughness: 0.88, metalness: 0.02 }),
      gravel:        new THREE.MeshStandardMaterial({ color: '#d5cbb8', roughness: 0.92, metalness: 0.02 }),
      water:         new THREE.MeshStandardMaterial({ color: '#2a7b9b', roughness: 0.10, metalness: 0.36, transparent: true, opacity: 0.88 }),
      fountainSpray: new THREE.MeshBasicMaterial({ color: '#e4f6ff', transparent: true, opacity: 0.72 }),
      winDark:       new THREE.MeshStandardMaterial({ color: '#1b2c40', roughness: 0.16, metalness: 0.45 }),
      graniteRed:    new THREE.MeshStandardMaterial({ color: '#9c5c4a', roughness: 0.58, metalness: 0.08 })
    };
  }

  function addBox(parent, w, h, d, x, y, z, mat, cast = true, recv = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast && !LITE;
    m.receiveShadow = recv;
    parent.add(m);
    return m;
  }

  function addColumnRow(parent, x0, z0, x1, z1, baseY, h, r, count, mat, capMat) {
    const colGeo = new THREE.CylinderGeometry(r * 0.88, r, h, LITE ? 8 : 14);
    const baseGeo = new THREE.BoxGeometry(r * 2.5, r * 0.8, r * 2.5);
    const capGeo = new THREE.BoxGeometry(r * 2.6, r * 0.7, r * 2.6);
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const col = new THREE.Mesh(colGeo, mat);
      col.position.set(x, baseY + h / 2, z);
      col.castShadow = !LITE;
      parent.add(col);
      const b = new THREE.Mesh(baseGeo, capMat || mat);
      b.position.set(x, baseY + r * 0.4, z);
      parent.add(b);
      const cp = new THREE.Mesh(capGeo, capMat || mat);
      cp.position.set(x, baseY + h - r * 0.35, z);
      parent.add(cp);
    }
  }

  function addMansard(parent, w, d, roofH, x, topY, z, mat, trimMat) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.44, Math.max(w, d) * 0.66, roofH, 4), mat);
    r.rotation.y = Math.PI / 4;
    r.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    r.position.set(x, topY + roofH / 2, z);
    r.castShadow = !LITE;
    parent.add(r);
    if (trimMat) {
      addBox(parent, w + 0.9, 0.55, d + 0.9, x, topY + 0.25, z, trimMat, false, true);
    }
  }

  function addImperialDome(parent, x, baseY, z, radius, drumH, domeMat, trimMat, goldMat) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.04, drumH, LITE ? 14 : 24), trimMat);
    drum.position.set(x, baseY + drumH / 2, z);
    drum.castShadow = !LITE;
    parent.add(drum);
    const cornice = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.08, radius * 1.08, 0.65, LITE ? 14 : 24), trimMat);
    cornice.position.set(x, baseY + drumH + 0.25, z);
    parent.add(cornice);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(radius, LITE ? 14 : 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), domeMat);
    cup.scale.set(1, 1.18, 1);
    cup.position.set(x, baseY + drumH + 0.4, z);
    cup.castShadow = !LITE;
    parent.add(cup);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.25, radius * 0.42, 10), trimMat);
    lantern.position.set(x, baseY + drumH + radius * 1.18 + radius * 0.16, z);
    parent.add(lantern);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.14, radius * 0.55, 8), goldMat);
    spire.position.set(x, baseY + drumH + radius * 1.18 + radius * 0.60, z);
    parent.add(spire);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.12, 10, 10), goldMat);
    orb.position.set(x, baseY + drumH + radius * 1.18 + radius * 0.88, z);
    parent.add(orb);
  }

  /* ==========================================================================
     1. THE HOFBURG PALACE (VIENNA, AUSTRIA) — IMPERIAL HABSBURG RESIDENCE
     ========================================================================== */
  function buildHofburg(M) {
    const S = SITES.hofburg;
    const baseY = tH(S.x, S.z) + 0.25;
    const g = new THREE.Group();
    g.name = 'hofburg-palace';
    g.position.set(S.x, baseY, S.z);

    // Grand stone terrace & Michaelerplatz forecourt (+Z)
    const terrace = addBox(g, 168, 0.5, 162, 0, 0.25, -4, M.cobble, false, true);
    W3D.floors.push(terrace);
    addBox(g, 168, 0.4, 2.2, 0, 0.6, 76, M.travertineTrim, false, true);

    // Michaelertrakt — Iconic concave Baroque entrance wing facing +Z (Michaelerplatz)
    const arcR = 46;
    const segs = 9;
    for (let i = 0; i < segs; i++) {
      const a = -0.68 + (i / (segs - 1)) * 1.36;
      const sx = Math.sin(a) * arcR;
      const sz = 66 - Math.cos(a) * (arcR - 28);
      const isCenter = (i === 4);
      const segW = isCenter ? 16.5 : 10.6;
      const segH = isCenter ? 19.5 : 15.5;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(segW, segH, 10.5), isCenter ? M.viennaStone : M.viennaFacade);
      seg.position.set(sx, 0.5 + segH / 2, sz);
      seg.rotation.y = -a;
      seg.castShadow = !LITE;
      seg.receiveShadow = true;
      g.add(seg);
      if (!isCenter) {
        const roof = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.5, 3.6, 10.8), M.slate);
        roof.position.set(sx, 0.5 + segH + 1.8, sz);
        roof.rotation.y = -a;
        g.add(roof);
      }
    }

    // Central Michaelertrakt Triumphal Portal & Grand Copper Michaelerkuppel Dome
    addBox(g, 18.5, 4.2, 13.5, 0, 21.8, 38, M.travertineTrim);
    addColumnRow(g, -7.2, 44.5, 7.2, 44.5, 0.5, 16.5, 0.68, 6, M.travertineTrim, M.gold);
    // Triple triumphal portal arches (dark recessed portal + gilded crown crest)
    addBox(g, 4.6, 8.2, 12.2, 0, 4.6, 38.2, M.winDark, false, false);
    addBox(g, 2.8, 6.2, 12.0, -5.2, 3.6, 38.2, M.winDark, false, false);
    addBox(g, 2.8, 6.2, 12.0,  5.2, 3.6, 38.2, M.winDark, false, false);
    addBox(g, 5.2, 1.8, 1.2, 0, 19.6, 44.6, M.gold);
    // Iconic green oxidized-copper Michaelerkuppel dome
    addImperialDome(g, 0, 23.6, 38, 10.5, 6.5, M.copper, M.travertineTrim, M.gold);

    // Side domed corner pavilions flanking Michaelerplatz
    addImperialDome(g, -34, 17.5, 42, 5.6, 3.4, M.copper, M.travertineTrim, M.gold);
    addImperialDome(g,  34, 17.5, 42, 5.6, 3.4, M.copper, M.travertineTrim, M.gold);

    // In der Burg / Schweizerhof — 4-sided Inner Imperial Courtyard (x in [-44,44], z in [-28, 34])
    // West Wing (Amalienburg / Reichskanzleitrakt)
    addBox(g, 13, 15.5, 66, -42, 8.25, 2, M.viennaFacade);
    addMansard(g, 13.5, 66, 4.5, -42, 16.0, 2, M.slate, M.travertineTrim);
    // East Wing (Schweizertrakt / Imperial Treasury)
    addBox(g, 13, 15.5, 66,  42, 8.25, 2, M.ochreFacade);
    addMansard(g, 13.5, 66, 4.5,  42, 16.0, 2, M.slate, M.travertineTrim);
    // South Main Wing (Leopoldinischer Trakt — Charles VI's State Apartments)
    addBox(g, 96, 17.0, 15, 0, 9.0, -32, M.viennaFacade);
    addMansard(g, 96.5, 15.5, 5.2, 0, 17.5, -32, M.slate, M.travertineTrim);
    addColumnRow(g, -14, -23.8, 14, -23.8, 0.5, 15.5, 0.62, 8, M.travertineTrim, M.gold);
    // Central triangular pediment over State Apartments
    const ped = new THREE.Mesh(new THREE.ConeGeometry(12.5, 5.5, 3), M.travertineTrim);
    ped.rotation.y = Math.PI / 6;
    ped.scale.set(1.4, 1, 0.28);
    ped.position.set(0, 20.2, -24.2);
    g.add(ped);

    // Renaissance Schweizertor (Swiss Gate) in crimson & gold on East Courtyard Wing
    addBox(g, 3.2, 11.0, 10.5, 35.0, 6.0, 8, M.crimson);
    addBox(g, 3.6, 1.4, 11.2, 35.0, 11.8, 8, M.gold);
    addBox(g, 3.8, 6.5, 4.8, 35.0, 3.75, 8, M.winDark, false, false);

    // Central Imperial Monument in In der Burg Courtyard (Emperor's Plinth)
    addBox(g, 8.5, 1.2, 8.5, 0, 1.1, 4, M.plinth);
    addBox(g, 4.6, 4.6, 4.6, 0, 4.0, 4, M.travertineTrim);
    const stat = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 4.2, 10), M.darkBronze);
    stat.position.set(0, 8.4, 4);
    g.add(stat);
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), M.gold);
    crown.position.set(0, 11.2, 4);
    g.add(crown);

    // Neue Burg / Heldenplatz Semicircular Wing behind the Leopoldinischer Trakt (-Z)
    const nbR = 54;
    for (let i = 0; i < 9; i++) {
      const a = -0.64 + (i / 8) * 1.28;
      const nx = Math.sin(a) * nbR;
      const nz = -44 - Math.cos(a) * 28;
      const wing = new THREE.Mesh(new THREE.BoxGeometry(12.2, 16.5, 11.5), M.travertine);
      wing.position.set(nx, 8.75, nz);
      wing.rotation.y = a;
      wing.castShadow = !LITE;
      g.add(wing);
    }
    // Heldenplatz formal lawn & imperial parterre
    addBox(g, 92, 0.2, 36, 0, 0.55, -56, M.lawn, false, true);
    addBox(g, 84, 0.35, 3, 0, 0.65, -56, M.gravel, false, true);

    // Historical plaque & floating title
    const plaque = makePlaque(
      'THE HOFBURG PALACE · VIENNA',
      'Imperial Residence of the Habsburg Holy Roman Emperors (Charles VI, 1731)',
      'Michaelertrakt Copper Dome · In der Burg · Schweizertor · Heldenplatz · Heart of Danubia'
    );
    plaque.position.set(-14, 0.5, 68);
    plaque.rotation.y = 0.22;
    g.add(plaque);

    const lbl = makeLabelSprite('THE HOFBURG PALACE · VIENNA', 'Habsburg Imperial Residence · Michaelertrakt & Heldenplatz');
    lbl.position.set(0, 48, 22);
    g.add(lbl);

    W3D.root.add(g);
    BUILT.hofburg = { group: g, baseY };
  }

  /* ==========================================================================
     2. LAXENBURG PALACES (LOWER AUSTRIA) — BLAUER HOF & FRANZENSBURG ISLAND
     ========================================================================== */
  function buildLaxenburg(M) {
    const S = SITES.laxenburg;
    const baseY = tH(S.x, S.z) + 0.25;
    const g = new THREE.Group();
    g.name = 'laxenburg-palaces';
    g.position.set(S.x, baseY, S.z);

    // Imperial Landscaped Park Grounds base
    const park = addBox(g, 200, 0.35, 196, 0, 0.18, -8, M.lawn, false, true);
    W3D.floors.push(park);

    // Formal Gravel Promenade & Parterre Forecourt (+Z)
    addBox(g, 118, 0.18, 42, 0, 0.42, 62, M.gravel, false, true);
    addBox(g, 18, 0.2, 54, 0, 0.44, 24, M.gravel, false, true);
    // Sculpted imperial hedges flanking the Blauer Hof forecourt
    addBox(g, 32, 1.8, 3.2, -34, 1.25, 74, M.hedge);
    addBox(g, 32, 1.8, 3.2,  34, 1.25, 74, M.hedge);
    addBox(g, 26, 1.5, 2.6, -34, 1.1, 56, M.hedge);
    addBox(g, 26, 1.5, 2.6,  34, 1.1, 56, M.hedge);

    // BLAUER HOF (BLUE COURT / NEUES SCHLOSS) — Habsburg Summer Residence (+Z = +40)
    // Long symmetrical Austrian Baroque main wing in ochre/cream & pale blue-court trim
    addBox(g, 76, 12.5, 14.5, 0, 6.6, 40, M.blueCourtWall);
    addMansard(g, 77, 15, 4.2, 0, 12.85, 40, M.terracotta, M.travertineTrim);
    // Central Baroque pavilion with pediment & gilded Habsburg crest
    addBox(g, 20, 15.2, 16.5, 0, 7.95, 40, M.ochreFacade);
    addMansard(g, 21, 17, 4.8, 0, 15.55, 40, M.slate, M.travertineTrim);
    addColumnRow(g, -7.2, 49.0, 7.2, 49.0, 0.35, 12.5, 0.52, 6, M.travertineTrim, M.gold);
    addBox(g, 6.2, 1.4, 0.8, 0, 14.8, 49.2, M.gold);
    // East & West Courtyard Wings (forming the Blue Court) + Altes Schloss pavilion
    addBox(g, 13, 11.2, 28, -36, 5.95, 55, M.ochreFacade);
    addMansard(g, 13.6, 28.5, 3.6, -36, 11.55, 55, M.terracotta, M.travertineTrim);
    addBox(g, 13, 11.2, 28,  36, 5.95, 55, M.ochreFacade);
    addMansard(g, 13.6, 28.5, 3.6,  36, 11.55, 55, M.terracotta, M.travertineTrim);

    // IMPERIAL CASTLE LAKE (SCHLOSSTEICH) — behind Blauer Hof (-Z = -38)
    // Stone embankment rim
    addBox(g, 136, 0.75, 96, 0, 0.38, -38, M.plinth, false, true);
    const lake = new THREE.Mesh(new THREE.BoxGeometry(130, 0.45, 90), M.water);
    lake.position.set(0, 0.62, -38);
    lake.receiveShadow = true;
    g.add(lake);

    // Stone Arched Footbridge & Ferry Pier from South Park Shore to Franzensburg Island
    const bridge = addBox(g, 6.4, 1.1, 34, 0, 1.35, -2, M.sandstone, true, true);
    W3D.floors.push(bridge);
    addBox(g, 0.6, 1.2, 34, -3.0, 2.4, -2, M.travertineTrim);
    addBox(g, 0.6, 1.2, 34,  3.0, 2.4, -2, M.travertineTrim);
    // Ferry wooden pier to the east
    addBox(g, 5.0, 0.5, 11, 24, 1.0, 6, M.darkBronze);

    // FRANZENSBURG CASTLE ISLAND (centered at x = 0, z = -40)
    const island = addBox(g, 56, 1.4, 48, 0, 1.0, -40, M.lawn, false, true);
    W3D.floors.push(island);
    addBox(g, 58, 1.1, 50, 0, 0.75, -40, M.sandstone, false, true);

    // Franzensburg Neo-Gothic Water Castle — Crenellated Curtain Walls & Cloister Courtyard
    const cz = -40;
    addBox(g, 42, 1.0, 34, 0, 2.0, cz, M.cobble, false, true);
    // North, South (gatehouse), East, West castle wings
    addBox(g, 40, 11.5, 7.5, 0, 7.45, cz - 14, M.sandstone);
    addBox(g, 14, 10.5, 7.5, -13, 6.95, cz + 14, M.sandstone);
    addBox(g, 14, 10.5, 7.5,  13, 6.95, cz + 14, M.sandstone);
    addBox(g, 12, 12.5, 8.5,   0, 7.95, cz + 14, M.sandstone); // Gatehouse
    addBox(g, 4.6, 6.5, 9.2,   0, 4.95, cz + 14, M.winDark, false, false); // Gate arch
    addBox(g, 7.5, 10.5, 28, -17, 6.95, cz, M.sandstone);
    addBox(g, 7.5, 10.5, 28,  17, 6.95, cz, M.sandstone);

    // Gothic Crenellations along curtain walls
    for (let x = -18; x <= 18; x += 4.5) {
      addBox(g, 2.1, 1.5, 1.2, x, 13.8, cz - 17.2, M.sandstone);
      addBox(g, 2.1, 1.5, 1.2, x, 13.0, cz + 17.2, M.sandstone);
    }

    // 4 Corner Turrets with conical slate spires
    const turretCoords = [[-20, cz - 16], [20, cz - 16], [-20, cz + 16], [20, cz + 16]];
    for (const [tx, tz] of turretCoords) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.4, 17.5, 12), M.sandstone);
      t.position.set(tx, 10.4, tz);
      t.castShadow = !LITE;
      g.add(t);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(3.6, 8.5, 12), M.slate);
      spire.position.set(tx, 23.2, tz);
      spire.castShadow = !LITE;
      g.add(spire);
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), M.gold);
      fin.position.set(tx, 27.6, tz);
      g.add(fin);
    }

    // Tall Iconic Franzensburg Central Keep & Spire Clocktower
    addBox(g, 11.5, 28.0, 11.5, -7, 15.7, cz - 9, M.sandstone);
    const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 11.5, 4), M.slate);
    keepRoof.rotation.y = Math.PI / 4;
    keepRoof.position.set(-7, 35.4, cz - 9);
    g.add(keepRoof);
    const keepGold = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 4.5, 8), M.gold);
    keepGold.position.set(-7, 42.5, cz - 9);
    g.add(keepGold);
    // Illuminated clock faces on the keep
    addBox(g, 2.8, 2.8, 0.3, -7, 25.5, cz - 3.1, M.travertineTrim);
    addBox(g, 2.8, 2.8, 0.3, -7, 25.5, cz - 14.9, M.travertineTrim);

    // Habsburg Crimson & Gold Banners on Gatehouse
    addBox(g, 0.16, 6.0, 0.16, -4.5, 16.5, cz + 17.5, M.gold);
    addBox(g, 2.8, 1.5, 0.12, -3.1, 18.2, cz + 17.5, M.crimson);
    addBox(g, 0.16, 6.0, 0.16,  4.5, 16.5, cz + 17.5, M.gold);
    addBox(g, 2.8, 1.5, 0.12,  5.9, 18.2, cz + 17.5, M.gold);

    // Classical Garden Temple Pavilion in the Imperial Park (West Shore)
    const tem = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.0, 1.0, 12), M.travertineTrim);
    tem.position.set(-66, 0.85, 4);
    g.add(tem);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 6.2, 8), M.travertineTrim);
      c.position.set(-66 + Math.cos(a) * 4.4, 4.4, 4 + Math.sin(a) * 4.4);
      g.add(c);
    }
    addImperialDome(g, -66, 7.5, 4, 4.8, 1.2, M.copper, M.travertineTrim, M.gold);

    const plaque = makePlaque(
      'LAXENBURG PALACES · LOWER AUSTRIA',
      'Habsburg Imperial Summer Residence · Blauer Hof & Altes Schloss',
      'Landscaped Imperial Park · Castle Lake (Schlossteich) · Franzensburg Island Castle'
    );
    plaque.position.set(-16, 0.4, 78);
    plaque.rotation.y = 0.2;
    g.add(plaque);

    const lbl = makeLabelSprite('LAXENBURG PALACES · LOWER AUSTRIA', 'Blauer Hof Summer Palace & Franzensburg Lake Island');
    lbl.position.set(0, 48, -12);
    g.add(lbl);

    W3D.root.add(g);
    BUILT.laxenburg = { group: g, baseY };
  }

  /* ==========================================================================
     3. THE PAPAL RESIDENCE IN ROME — VATICAN, ST. PETER'S SQUARE & QUIRINAL
     ========================================================================== */
  function buildPapalResidence(M) {
    const S = SITES.papal;
    const baseY = tH(S.x, S.z) + 0.25;
    const g = new THREE.Group();
    g.name = 'papal-residence-rome';
    g.position.set(S.x, baseY, S.z);

    // Grand Roman Travertine Piazza Base
    const piazzaBase = addBox(g, 196, 0.5, 206, 0, 0.25, -4, M.piazzaStone, false, true);
    W3D.floors.push(piazzaBase);

    // Oval St. Peter's Square radial travertine paving bands (centered at x = 0, z = +26)
    const pz = 26;
    const ovalRing = new THREE.Mesh(new THREE.RingGeometry(42, 45, 48), M.travertineTrim);
    ovalRing.rotation.x = -Math.PI / 2;
    ovalRing.scale.set(1.18, 0.88, 1);
    ovalRing.position.set(0, 0.54, pz);
    g.add(ovalRing);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 44), M.travertineTrim);
      spoke.position.set(Math.sin(a) * 24, 0.54, pz + Math.cos(a) * 19);
      spoke.rotation.y = a;
      g.add(spoke);
    }

    // BERNINI'S ELLIPTICAL COLONNADE (Twin sweeping semicircular travertine arms)
    const colGeo = new THREE.CylinderGeometry(0.62, 0.72, 11.5, LITE ? 8 : 12);
    const statGeo = new THREE.CylinderGeometry(0.32, 0.42, 2.3, 6);
    for (const side of [-1, 1]) {
      const steps = LITE ? 14 : 22;
      for (let i = 0; i <= steps; i++) {
        const a = -0.92 + (i / steps) * 1.84; // sweep around side
        for (const rOff of [0, 5.2, 10.4]) {
          const rx = (47 + rOff);
          const rz = (35 + rOff * 0.85);
          const cx = side * Math.cos(a) * rx;
          const cz = pz + Math.sin(a) * rz;
          const col = new THREE.Mesh(colGeo, M.travertine);
          col.position.set(cx, 6.25, cz);
          col.castShadow = !LITE;
          g.add(col);
        }
        // Continuous curved entablature segment + roofline saint statue
        const ex = side * Math.cos(a) * 52.2;
        const ez = pz + Math.sin(a) * 39.4;
        const ent = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.2, 6.2), M.travertineTrim);
        ent.position.set(ex, 13.0, ez);
        ent.rotation.y = -side * a;
        g.add(ent);
        if (i % 2 === 0) {
          const st = new THREE.Mesh(statGeo, M.travertineTrim);
          st.position.set(side * Math.cos(a) * 47.2, 15.2, pz + Math.sin(a) * 35.2);
          g.add(st);
        }
      }
      // Straight corridor arms connecting colonnade to Basilica facade
      addBox(g, 6.5, 13.5, 30, side * 46, 7.25, -18, M.travertine);
    }

    // EGYPTIAN OBELISK AT CENTER OF ST. PETER'S SQUARE
    addBox(g, 6.4, 1.4, 6.4, 0, 1.2, pz, M.travertineTrim);
    addBox(g, 4.2, 4.4, 4.2, 0, 4.1, pz, M.travertine);
    const obShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.22, 18.5, 4), M.graniteRed);
    obShaft.rotation.y = Math.PI / 4;
    obShaft.position.set(0, 15.5, pz);
    obShaft.castShadow = !LITE;
    g.add(obShaft);
    const obTip = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.8, 4), M.gold);
    obTip.rotation.y = Math.PI / 4;
    obTip.position.set(0, 25.6, pz);
    g.add(obTip);

    // TWIN BAROQUE FOUNTAINS (Maderno & Bernini)
    for (const fx of [-24, 24]) {
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.0, 1.1, 20), M.travertineTrim);
      basin.position.set(fx, 1.05, pz);
      g.add(basin);
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.1, 0.35, 20), M.water);
      pool.position.set(fx, 1.5, pz);
      g.add(pool);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.2, 4.2, 10), M.travertine);
      stem.position.set(fx, 3.4, pz);
      g.add(stem);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 1.2, 1.0, 16), M.travertineTrim);
      cup.position.set(fx, 5.4, pz);
      g.add(cup);
      const jet = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.4, 12), M.fountainSpray);
      jet.position.set(fx, 7.5, pz);
      g.add(jet);
    }

    // ST. PETER'S BASILICA — Ceremonial Steps, Maderno Facade & Michelangelo's Great Dome
    // Triple-flight ceremonial steps
    addBox(g, 66, 0.7, 14, 0, 0.85, -24, M.travertineTrim, false, true);
    addBox(g, 62, 0.7, 10, 0, 1.55, -26, M.travertineTrim, false, true);
    addBox(g, 58, 0.7,  6, 0, 2.25, -28, M.travertineTrim, false, true);

    // Monumental Maderno Baroque Travertine Facade
    addBox(g, 74, 26.0, 14, 0, 15.6, -38, M.travertine);
    addBox(g, 76, 3.8, 15, 0, 30.2, -38, M.travertineTrim); // Attic story
    addColumnRow(g, -30, -30.4, 30, -30.4, 2.6, 25.0, 1.05, 10, M.travertineTrim, M.gold);
    // Central triangular pediment
    const bPed = new THREE.Mesh(new THREE.ConeGeometry(16.5, 6.2, 3), M.travertineTrim);
    bPed.rotation.y = Math.PI / 6;
    bPed.scale.set(1.5, 1, 0.25);
    bPed.position.set(0, 31.0, -30.8);
    g.add(bPed);
    // Central Benediction Loggia & Bronze Doors
    addBox(g, 6.5, 9.5, 1.2, 0, 7.4, -30.9, M.darkBronze);
    addBox(g, 5.2, 5.8, 1.2, 0, 19.0, -30.9, M.winDark);
    // Roofline statues along the attic
    for (let sx = -32; sx <= 32; sx += 8) {
      const st = new THREE.Mesh(statGeo, M.travertineTrim);
      st.scale.set(1.2, 1.35, 1.2);
      st.position.set(sx, 33.8, -31.2);
      g.add(st);
    }

    // Basilica Nave & Transepts behind facade
    addBox(g, 52, 24.0, 48, 0, 14.5, -66, M.travertine);
    addBox(g, 78, 22.0, 26, 0, 13.5, -72, M.travertine);

    // MICHELANGELO'S GREAT DOME (Colonnaded Drum, Ribbed Cupola, Gilded Lantern & Cross)
    const dx = 0, dz = -68, dBase = 26.5, dR = 16.5;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(dR, dR * 1.03, 14.5, LITE ? 16 : 28), M.travertine);
    drum.position.set(dx, dBase + 7.25, dz);
    drum.castShadow = !LITE;
    g.add(drum);
    // Paired drum buttress columns around Michelangelo's drum
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const butt = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 13.5, 8), M.travertineTrim);
      butt.position.set(dx + Math.cos(a) * (dR + 0.6), dBase + 7.0, dz + Math.sin(a) * (dR + 0.6));
      g.add(butt);
    }
    const cupola = new THREE.Mesh(new THREE.SphereGeometry(dR, LITE ? 16 : 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), M.leadDome);
    cupola.scale.set(1, 1.28, 1);
    cupola.position.set(dx, dBase + 14.2, dz);
    cupola.castShadow = !LITE;
    g.add(cupola);
    // Cupola ribs
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.TorusGeometry(dR + 0.15, 0.28, 6, 16, Math.PI * 0.5), M.travertineTrim);
      rib.scale.set(1, 1.28, 1);
      rib.position.set(dx, dBase + 14.2, dz);
      rib.rotation.y = a;
      g.add(rib);
    }
    // Gilded Lantern & Cross
    const lant = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 8.5, 12), M.travertineTrim);
    lant.position.set(dx, dBase + 36.5, dz);
    g.add(lant);
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 5.0, 12), M.gold);
    lCap.position.set(dx, dBase + 43.2, dz);
    g.add(lCap);
    // Papal Cross
    addBox(g, 0.45, 4.6, 0.45, dx, dBase + 47.6, dz, M.gold);
    addBox(g, 2.6, 0.45, 0.45, dx, dBase + 48.6, dz, M.gold);

    // Flanking Side Domes
    addImperialDome(g, -28, 25.5, -56, 6.2, 4.5, M.leadDome, M.travertineTrim, M.gold);
    addImperialDome(g,  28, 25.5, -56, 6.2, 4.5, M.leadDome, M.travertineTrim, M.gold);

    // VATICAN APOSTOLIC PALACE WINGS (rising to the east/right of St. Peter's Square)
    addBox(g, 28, 23.5, 58, 64, 12.25, -42, M.romanFacade);
    addMansard(g, 29, 59, 4.2, 64, 24.0, -42, M.terracotta, M.travertineTrim);
    // Papal Apartments Block overlooking Piazza San Pietro
    addBox(g, 22, 26.0, 26, 62, 13.5, -20, M.ochreFacade);
    addMansard(g, 23, 27, 4.0, 62, 26.5, -20, M.terracotta, M.travertineTrim);
    // Cortile di San Damaso arcaded loggia wing
    addBox(g, 24, 19.5, 22, 76, 10.25, -60, M.romanFacade);
    addColumnRow(g, 50.5, -52, 50.5, -30, 0.5, 18.0, 0.55, 6, M.travertineTrim, M.travertineTrim);

    // QUIRINAL PALACE (1731 PAPAL RESIDENCE) HISTORICAL PAVILION & PLAQUE (West Piazza Edge)
    addBox(g, 22, 15.5, 28, -68, 8.25, -28, M.ochreFacade);
    addMansard(g, 23, 29, 3.6, -68, 16.0, -28, M.terracotta, M.travertineTrim);
    addBox(g, 7.5, 22.0, 7.5, -68, 11.5, -18, M.ochreFacade); // Quirinal Torre del Torrino clock tower
    addBox(g, 3.0, 3.0, 0.3, -68, 19.5, -14.1, M.travertineTrim);

    const plaqueMain = makePlaque(
      'THE PAPAL RESIDENCE IN ROME',
      'Vatican Apostolic Palace · St. Peter’s Basilica & Bernini’s Colonnade',
      'Note: In 1731 (reign of Charles VI), the Quirinal Palace also served as the Pope’s primary Roman residence',
      '#481218', '#e5be53'
    );
    plaqueMain.position.set(16, 0.5, 76);
    plaqueMain.rotation.y = -0.22;
    g.add(plaqueMain);

    const lbl = makeLabelSprite('THE PAPAL RESIDENCE · ROME', 'Vatican Apostolic Palace · St. Peter’s Square · Quirinal 1731');
    lbl.position.set(0, 82, -48);
    g.add(lbl);

    W3D.root.add(g);
    BUILT.papal = { group: g, baseY };
  }

  function buildAll() {
    const M = makeMaterials();
    buildHofburg(M);
    buildLaxenburg(M);
    buildPapalResidence(M);
    W3D.showcasePalacesImperial = { SITES, BUILT };
  }

  W3D.showcasePalacesImperialBuild = buildAll;
})();
