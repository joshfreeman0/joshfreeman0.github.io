/* Palais de l'Étang du Roi - terraces, stairs, balustrades, parterres, basins, allées, trees. Staging only. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {}, P = window.FP_PALAIS; if (!P || !P.register) return;
  const LITE = !!window.JFVR_LITE, {XB, ZC, Y0, X, Z, sm} = P, TR = P.terraces, ST = 0xefe8d8, GO = 0xd9b24c;
  let sd = 31; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  function broderieTex() {
    const S = LITE ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    g.fillStyle = '#cbb890'; g.fillRect(0, 0, S, S);                                                  // gravel ground
    for (let i = 0; i < S * 10; i++) { g.fillStyle = 'rgba(' + (rnd() < 0.5 ? '90,70,40' : '250,240,210') + ',' + rnd() * 0.12 + ')'; g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1 + rnd() * 2); }
    const q = S / 2;   // 2 x 2 panels mirrored: lawn cut-work with dark box-hedge scrolls and red brick dust
    for (let ix = 0; ix < 2; ix++) for (let iy = 0; iy < 2; iy++) { g.save(); g.translate(ix * q + q / 2, iy * q + q / 2); g.scale(ix ? -1 : 1, iy ? -1 : 1);
      g.fillStyle = '#5b8a3e'; g.beginPath(); g.roundRect ? g.roundRect(-q * 0.4, -q * 0.4, q * 0.8, q * 0.8, q * 0.06) : g.rect(-q * 0.4, -q * 0.4, q * 0.8, q * 0.8); g.fill();
      g.strokeStyle = '#1f3b1a'; g.lineWidth = q * 0.028; g.lineCap = 'round';
      for (let k = 0; k < 3; k++) { g.beginPath(); const r0 = q * (0.1 + k * 0.1); g.moveTo(-q * 0.36, -q * 0.36 + k * q * 0.06); g.bezierCurveTo(-q * 0.1, -q * 0.36 + r0, q * 0.1, q * 0.0 - r0, q * 0.36, -q * 0.05 + k * q * 0.08); g.stroke(); }
      g.beginPath(); g.arc(0, 0, q * 0.12, 0, 7); g.stroke(); g.fillStyle = '#9a4b33'; g.beginPath(); g.arc(0, 0, q * 0.085, 0, 7); g.fill();
      g.strokeStyle = '#1f3b1a'; g.strokeRect(-q * 0.4, -q * 0.4, q * 0.8, q * 0.8);
      g.fillStyle = '#b36b4a'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(-q * 0.28 + (k % 2) * q * 0.56, -q * 0.28 + (k >> 1) * q * 0.56, q * 0.05, 0, 7); g.fill(); }
      g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
  function tiledPlane(tex, tile, x0, x1, z0, z1, y, name) { const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0), g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * d / tile);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({map: tex})); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.name = name; return m; }
  function stairs(K, a0, a1, yTop, yBot, b0, b1, wide) {   // monumental stair: wedge of steps going down toward +a (west)
    const run = a1 - a0, n = Math.max(4, Math.round((yTop - yBot) / 0.17)), tread = run / n, rise = (yTop - yBot) / n;
    for (let i = 0; i < n; i++) { const aa0 = a0 + i * tread, aa1 = aa0 + tread, top = yTop - (i + 1) * rise; K.wbox('stone', ST, X(aa1), X(aa0), Y0 + (yBot - Y0) - 1.2 + 0, top + 0.0, Z(b0), Z(b1)); }
    P.ramp(X(a1), X(a0), Z(b0), Z(b1), yBot, yTop, 'x');
    for (const s of [b0 - 0.9, b1]) { K.wbox('stone', 0xe3dac6, X(a1), X(a0), yBot - 1.2, yTop + 1.1, Z(s), Z(s + 0.9)); for (let i = 0; i < 8; i++) { const aa = a0 + (i + 0.5) * run / 8; K.cyl('stone', ST, X(aa), yTop + 1.2 - (i + 0.5) * (yTop - yBot) / 8 - 0.05 + 0.1, Z(s + 0.45), 0.2, 0.17, 0.0, 6); } }
  }
  function balustrade(K, inst, x, z0, z1, y, alongZ, step) {   // rail + instanced baluster list
    K.wbox('stone', ST, x - 0.45, x + 0.45, y + 0.9, y + 1.15, z0, z1); K.wbox('stone', ST, x - 0.5, x + 0.5, y, y + 0.28, z0, z1);
    for (let z = z0 + 1; z < z1; z += step) { inst.push(P.mtx(x, y + 0.28, z, 0, 1)); if (Math.round((z - z0) / step) % 6 === 0) K.wbox('stone', ST, x - 0.4, x + 0.4, y, y + 1.3, z - 0.4, z + 0.4); } }

  P.register('gardens', 30, function () {
    const K = P.Kit(), g = new THREE.Group(); g.name = 'palais-gardens'; g.userData.palais = 1; const hw = TR.halfW - 4;
    const gravel = P.tex('gravel'), lawn = P.tex('lawn'), bro = broderieTex();
    // T1 parterre d'eau
    { const [a0, a1, y] = TR.T1, ym = y + 0.04; g.add(tiledPlane(gravel, 6, X(a1), X(a0), Z(-hw), Z(hw), ym, 'T1-gravel'));
      for (const bc of [-70, 70]) { const wa0 = 156, wa1 = 193, wb0 = bc - 40, wb1 = bc + 40; K.wbox('stone', ST, X(wa1 + 1.4), X(wa0 - 1.4), y, y + 0.5, Z(wb0 - 1.4), Z(wb1 + 1.4)); const w = new THREE.Mesh(new THREE.PlaneGeometry(wa1 - wa0, wb1 - wb0), P.mat('water')); w.rotation.x = -Math.PI / 2; w.position.set(X((wa0 + wa1) / 2), y + 0.42, Z(bc)); g.add(w);
        K.wbox('goldv' === 'x' ? 'gold' : 'v', 0x1a1a1e, X(wa1 + 1.4), X(wa0 - 1.4), y, y + 0.001, Z(wb0), Z(wb0)); P.wall(X(wa1 + 1.4), X(wa0 - 1.4), Z(wb0 - 1.4), Z(wb1 + 1.4), y + 0.2, y + 0.5);
        for (let i = 0; i < 4; i++) { const jb = bc - 30 + i * 20; K.cyl('gold', GO, X(175), y + 1.2, Z(jb), 0.12, 0.3, 1.6, 8); K.add('gold', new THREE.SphereGeometry(0.4, 8, 6), GO, X(175), y + 2.2, Z(jb)); } }
      for (const bc of [-14, 14]) for (const a of [160, 190]) { K.box('stone', ST, X(a), y + 1.0, Z(bc), 1.4, 2.0, 1.4); K.add('gold', new THREE.SphereGeometry(0.55, 8, 6), GO, X(a), y + 2.5, Z(bc)); } }
    // T2 parterre de broderie + Latona fountain
    { const [a0, a1, y] = TR.T2, ym = y + 0.04; g.add(tiledPlane(gravel, 6, X(a1), X(a0), Z(-hw), Z(hw), ym - 0.01, 'T2-gravel')); const mp = tiledPlane(bro, 32, X(a1 - 5), X(a0 + 5), Z(-130), Z(130), ym + 0.02, 'T2-broderie'); g.add(mp);
      g.add(tiledPlane(gravel, 4, X(a1), X(a0), Z(-7), Z(7), ym + 0.035, 'T2-axis'));
      const ca = (a0 + a1) / 2; for (let k = 0; k < 3; k++) { K.cyl('stone', ST, X(ca), y + 0.35 + k * 0.9, Z(0), 7.5 - k * 2.2, 8 - k * 2.2, 0.9, 28); } const wm = new THREE.Mesh(new THREE.CircleGeometry(7.4, 28), P.mat('water')); wm.rotation.x = -Math.PI / 2; wm.position.set(X(ca), y + 0.82, Z(0)); g.add(wm);
      K.cyl('gold', GO, X(ca), y + 4.4, Z(0), 0.6, 0.9, 3.0, 8); K.add('gold', new THREE.SphereGeometry(0.8, 10, 8), GO, X(ca), y + 6.4, Z(0)); P.wall(X(ca - 8), X(ca + 8), Z(-8), Z(8), y, y + 1.2);
      for (const b of [-125, 125]) for (let a = a0 + 8; a < a1; a += 14) { K.box('stone', ST, X(a), y + 0.9, Z(b), 1.0, 1.8, 1.0); K.add('gold', new THREE.ConeGeometry(0.4, 1.2, 8), GO, X(a), y + 2.4, Z(b)); } }
    // T3 tapis vert + bassin d'Apollon
    { const [a0, a1, y] = TR.T3, ym = y + 0.04; g.add(tiledPlane(lawn, 6, X(a1), X(a0), Z(-hw), Z(hw), ym, 'T3-lawn')); g.add(tiledPlane(gravel, 5, X(a1), X(a0), Z(-52), Z(-44), ym + 0.02, 'T3-allee1')); g.add(tiledPlane(gravel, 5, X(a1), X(a0), Z(44), Z(52), ym + 0.02, 'T3-allee2'));
      const bm = new THREE.Mesh(new THREE.CircleGeometry(25, 36), P.mat('water')); bm.rotation.x = -Math.PI / 2; bm.position.set(X(350), y + 0.34, Z(0)); g.add(bm); K.cyl('stone', ST, X(350), y + 0.15, Z(0), 27, 27.6, 0.7, 40); P.wall(X(378), X(322), Z(-27.6), Z(27.6), y, y + 0.35);
      for (let k = 0; k < 4; k++) K.cyl('gold', GO, X(350), y + 1.4 + k * 0.1, Z(0), 1.8 - k * 0.3, 2.2 - k * 0.3, 2.6, 10); K.add('gold', new THREE.SphereGeometry(1.1, 10, 8), GO, X(350), y + 3.4, Z(0)); }
    // staircases down every riser (centre 44 m wide, two side stairs 12 m wide)
    TR.ramps.forEach(([ra0, ra1], i) => { const yTop = [Y0, 52, 46][i], yBot = [52, 46, 40][i];
      stairs(K, ra0, ra1, yTop, yBot, -22, 22); stairs(K, ra0, ra1, yTop, yBot, -112, -100); stairs(K, ra0, ra1, yTop, yBot, 100, 112); });
    // balustrades along each terrace edge (with gaps at the stairs)
    const inst = [];
    [[132, Y0], [203, 52], [288, 46]].forEach(([a, y]) => { const x = X(a - 0.5);
      for (const [z0, z1] of [[-hw, -112.9], [-99.1, -22.9], [22.9, 99.1], [112.9, hw]]) { balustrade(K, inst, x, Z(z0), Z(z1), y, true, 1.7); P.wall(x - 0.5, x + 0.5, Z(z0), Z(z1), y, y + 1.2); } });
    const bal = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.13, 0.62, 6), P.mat('stone').clone(), inst.length); bal.material.vertexColors = false; inst.forEach((m, i) => bal.setMatrixAt(i, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.6, 0)))); bal.instanceMatrix.needsUpdate = true; bal.frustumCulled = false; bal.userData.palais = 1; g.add(bal);
    // pairs of statues / urns on pedestals along the cour balustrade edge and the T3 end
    for (let b = -160; b <= 160; b += 20) { if (Math.abs(b) < 25) continue; K.box('stone', ST, X(131), Y0 + 0.9, Z(b), 1.0, 1.8, 1.0); K.add('gold', new THREE.SphereGeometry(0.42, 8, 6), GO, X(131), Y0 + 2.2, Z(b)); K.cyl('gold', GO, X(131), Y0 + 1.7 + 0.5, Z(b), 0.3, 0.12, 0.7, 7); }
    // zone footprints so the walk hooks are alive over the terraces
    P.zones.push({x0: X(380), x1: X(125), z0: Z(-175), z1: Z(175), note: 'terraces'});
    g.add(K.build('gardens-mass')); P.gardensGroup = g; W3D.root.add(g); P.addLOD(g, 1400, X(250), Z(0));
    P.clear(130, 380, -175, 175, 4);
  });

  /* ---------- trees: instanced low-poly lindens/conifers on the slopes and allées (built last) ---------- */
  P.register('trees', 90, function () {
    const N0 = LITE ? 380 : 1100, list = [], zones = P.keepClear;
    const inClear = (x, z) => { for (const q of zones) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) return true; return false; };
    const trunk = new THREE.CylinderGeometry(0.28, 0.4, 3.2, 5); trunk.translate(0, 1.6, 0); const f1 = new THREE.IcosahedronGeometry(2.3, 0); f1.translate(0, 4.6, 0); const f2 = new THREE.IcosahedronGeometry(1.7, 0); f2.translate(0.4, 6.4, 0.2);
    const tree = (() => { const gs = [[trunk, 0x5a4330], [f1, 0xffffff], [f2, 0xffffff]], P_ = [], C_ = []; gs.forEach(([gg, c], k) => { const n = gg.toNonIndexed(); P_.push(n.attributes.position.array); const cc = new THREE.Color(c); const arr = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < arr.length; i += 3) { arr[i] = cc.r; arr[i + 1] = cc.g; arr[i + 2] = cc.b; } C_.push(arr); gg.dispose(); n.computeVertexNormals(); P_[P_.length - 1] = n; });
      const tot = P_.reduce((s, n) => s + n.attributes.position.count, 0), pos = new Float32Array(tot * 3), nor = new Float32Array(tot * 3), col = new Float32Array(tot * 3); let o = 0; P_.forEach((n, k) => { pos.set(n.attributes.position.array, o * 3); nor.set(n.attributes.normal.array, o * 3); col.set(C_[k], o * 3); o += n.attributes.position.count; });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; })();
    // allées: double rows along the tapis vert and the two long sides of each terrace
    for (let a = 306; a < 372; a += 9) for (const b of [-58, -66, 58, 66]) list.push([X(a), Z(b), 1.0]);
    for (let b = -166; b <= 166; b += 14) if (Math.abs(b) > 112 || Math.abs(b) < 100) { /* skip stairs */ } 
    for (let a = 150; a < 202; a += 12) for (const b of [-150, -138, 138, 150]) list.push([X(a), Z(b), 0.9]);
    for (let a = 222; a < 288; a += 12) for (const b of [-150, -138, 138, 150]) list.push([X(a), Z(b), 0.9]);
    let tries = 0; while (list.length < N0 && tries++ < 20000) { const x = 548 + rnd() * 662, z = -330 + rnd() * 600; if (!P.inPoly(x, z) || P.distEdge(x, z) < 6) continue; if (inClear(x, z)) continue; const b = P.groundBase(x, z), l = P.liftAt(x, z, b); if (l < 0.8) continue; list.push([x, z, 0.8 + rnd() * 0.9]); }
    const im = new THREE.InstancedMesh(tree, new THREE.MeshLambertMaterial({vertexColors: true}), list.length), m4 = new THREE.Matrix4(), col = new THREE.Color();
    list.forEach(([x, z, s], i) => { const y = W3D.terrainH(x, z); m4.compose(new THREE.Vector3(x, y - 0.2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6.28, 0)), new THREE.Vector3(s, s * (0.9 + rnd() * 0.5), s)); im.setMatrixAt(i, m4); col.setHSL(0.24 + rnd() * 0.07, 0.4 + rnd() * 0.15, 0.2 + rnd() * 0.12); im.setColorAt(i, col); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.userData.palais = 1; im.name = 'palais-trees'; im.frustumCulled = false; W3D.root.add(im); P.treesMesh = im; P.stats.trees = list.length; P.addLOD(im, 1800, 880, 0);
  });
})();
