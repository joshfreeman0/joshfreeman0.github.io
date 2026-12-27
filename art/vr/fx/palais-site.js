/* Palais de l'Étang du Roi - site build: hill mesh, palace shell (instanced bays), dome, cour, terraces, gardens, trees, spots, menu, culling.
   Needs fx/palais.js first. Staging only. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {}, P = window.FP_PALAIS; if (!P) return;
  const LITE = !!window.JFVR_LITE, {XB, ZC, Y0, POLY, LV, X, Z, sm, plan} = P;
  const parts = []; P.register = (name, order, fn) => parts.push({name, order, fn});
  P.status = {parts: {}, errors: []}; P.lods = []; P.keepClear = []; P.stats = {}; P.interiors = [];
  P.clear = (a0, a1, b0, b1, pad) => P.keepClear.push({x0: X(Math.max(a0, a1)) - (pad || 0), x1: X(Math.min(a0, a1)) + (pad || 0), z0: Z(Math.min(b0, b1)) - (pad || 0), z1: Z(Math.max(b0, b1)) + (pad || 0)});
  P.clearWorld = (x0, x1, z0, z1, pad) => P.keepClear.push({x0: x0 - (pad || 0), x1: x1 + (pad || 0), z0: z0 - (pad || 0), z1: z1 + (pad || 0)});
  P.addLOD = (obj, far, cx, cz) => { P.lods.push({obj, far, cx, cz}); };

  /* ---------- spots (registered at load so ?spot= works while the world is still building) ---------- */
  P.spotDefs = {};
  P.addSpot = function (key, aliases, x, y, z, yaw, label, opts) {
    const def = P.spotDefs[key] = {key, aliases: aliases || [], x, y, z, yaw, label, opts: opts || {}};
    const go = () => { if (!P.ready) return setTimeout(go, 400); const d = P.spotDefs[key];
      if (window.JFVR) { const want = !!d.opts.fly; if (JFVR.fly !== want) { JFVR.fly = want; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: ' + (want ? 'ON' : 'OFF')); } }
      const gy = (d.y === 'ground' || d.y == null) ? W3D.terrainH(d.x, d.z) : d.y; W3D.teleportTo(d.x, gy, d.z, d.yaw); P.hud(d.label); };
    W3D.spots = W3D.spots || {}; W3D.spots[key] = go; def.aliases.forEach(al => { W3D.spots[al] = go; }); return go; };
  P.addSpot('palais', ['palais-forecourt', 'palais-cour', 'palace', 'palais-etang-du-roi'], X(150), 'ground', Z(0), -90, "Palais de l'Étang du Roi: forecourt");
  P.addSpot('palais-colline', ['palais-hill', 'palais-aerial'], X(330), Y0 + 60, Z(-40), -90, "Palais de l'Étang du Roi: aerial over the hill", {fly: true});

  /* ---------- hill mesh ---------- */
  function loadOrtho() { return new Promise(res => {
    const ox = 520, oz = -380, w = 720, h = 680, img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => { try { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const S = img.width / 4096; g.drawImage(img, (ox + 2048) * S, (oz + 2048) * S, w * S, h * S, 0, 0, w, h); P._ortho = {data: g.getImageData(0, 0, w, h).data, w, h, ox, oz}; } catch (e) { P._ortho = null; } res(); };
    img.onerror = () => { P._ortho = null; res(); }; img.src = '/art/vr/w3d/' + (LITE ? 'ortho_t_lite.jpg?v=7' : 'ortho_t.jpg?v=6'); }); }
  function buildHill() {
    const step = LITE ? 5 : 3; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; POLY.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
    x0 = Math.floor(x0 / step) * step; z0 = Math.floor(z0 / step) * step; const nx = Math.ceil((x1 - x0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1, O = P._ortho;
    const colAt = (x, z) => { if (!O) return [0.2, 0.3, 0.15]; const px = Math.max(0, Math.min(O.w - 1, Math.floor(x - O.ox))), pz = Math.max(0, Math.min(O.h - 1, Math.floor(z - O.oz))), i = (pz * O.w + px) * 4; return [O.data[i] / 255, O.data[i + 1] / 255, O.data[i + 2] / 255]; };
    const hh = new Float32Array(nx * nz), lf = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * step, z = z0 + j * step, b = P.groundBase(x, z), l = P.liftAt(x, z, b); hh[j * nx + i] = b + l + 0.06; lf[j * nx + i] = l; }
    const pos = [], col = [], idx = [], map = new Int32Array(nx * nz).fill(-1);
    function vert(i, j) { const k = j * nx + i; if (map[k] >= 0) return map[k]; const x = x0 + i * step, z = z0 + j * step, y = hh[k], l = lf[k]; map[k] = pos.length / 3; pos.push(x, y, z);
      const o = colAt(x, z), a = XB - x, b = z - ZC, n = (Math.sin(x * 0.21) * Math.cos(z * 0.17) + Math.sin(x * 0.07 + z * 0.11)) * 0.035;
      const sl = Math.abs(hh[Math.min(nz - 1, j + 1) * nx + i] - y) / step + Math.abs(hh[j * nx + Math.min(nx - 1, i + 1)] - y) / step;
      const formal = a > -30 && a < 380 && Math.abs(b) < 185 && y > 38;
      let g;
      if (a < 130 && a > -8 && Math.abs(b) < 150) g = [0.74, 0.69, 0.58];
      else if (a <= -8 && a > -52 && Math.abs(b) < 190) g = [0.31 + n, 0.40 + n, 0.21 + n * 0.8];   // east bank above Gardiner St / Briarcliff Rd: mown grass
      else if (formal && sl < 0.55) g = [0.34 + n, 0.42 + n, 0.24 + n];
      else { g = [0.50 + n * 1.4, 0.46 + n, 0.34 + n]; if (sl > 0.45) g = [0.47 + n, 0.43 + n, 0.33 + n]; if (y < 28) g = [0.48 + n, 0.42 + n, 0.30 + n]; }
      const w = (a <= -8 && a > -52 && Math.abs(b) < 190) ? sm(l / 2) : sm(l / 6); const L2 = v => Math.pow(Math.max(0, v), 1.9); col.push(L2(o[0] * (1 - w) + g[0] * w), L2(o[1] * (1 - w) + g[1] * w), L2(o[2] * (1 - w) + g[2] * w)); return map[k]; }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const cx = x0 + (i + 0.5) * step, cz = z0 + (j + 0.5) * step; if (!P.inPoly(cx, cz)) continue;
      if (Math.max(lf[j * nx + i], lf[j * nx + i + 1], lf[(j + 1) * nx + i], lf[(j + 1) * nx + i + 1]) < 0.1) continue;
      const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1); idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({vertexColors: true})); mesh.name = 'palais-hill'; W3D.root.add(mesh); P.hill = mesh; P.stats.hillTris = idx.length / 3; P.stats.hillStep = step; }
  function wrapTerrain() { if (P._wrapped) return; P._wrapped = true; const prev = W3D.terrainH; P.groundBase = (x, z) => prev(x, z); W3D.terrainH = (x, z) => { const b = prev(x, z); return b + P.liftAt(x, z, b); }; }
  function cullInstanced() {
    let removed = 0; const zero = new THREE.Matrix4().makeScale(0, 0, 0), m4 = new THREE.Matrix4(), p = new THREE.Vector3(), ks = [];
    W3D.root.traverse(o => { if (o.isInstancedMesh && !(o.userData && o.userData.palais) && o.count >= 8) ks.push(o); });
    ks.forEach(o => { let ch = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (p.x < 540 || p.x > 1220 || p.z < -340 || p.z > 280) continue; if (m4.elements[0] === 0 && m4.elements[5] === 0) continue; if (!(P.inPoly(p.x, p.z) || P.distEdge(p.x, p.z) < 8)) continue; o.setMatrixAt(i, zero); ch = true; removed++; } if (ch) o.instanceMatrix.needsUpdate = true; });
    P.stats.instancesRemoved = removed; }
  function maskTiles() { W3D.maskHooks = W3D.maskHooks || []; if (!W3D.maskHooks._palais) { W3D.maskHooks.push(({poly}) => { poly(POLY.concat([POLY[0]])); }); W3D.maskHooks._palais = 1; }
    const re = window.RE || W3D.realEarth; if (re && re.rebuildMask) { try { re.rebuildMask(); } catch (e) {} } }
  P.register('terrain', 5, async function () { await loadOrtho(); wrapTerrain(); cullInstanced(); maskTiles(); buildHill(); });

  /* ---------- frustum (hipped roof) in plan coordinates ---------- */
  function frustum(K, key, color, a0, a1, b0, b1, inset, yb, yt) {
    const x0 = X(a1), x1 = X(a0), z0 = Z(b0), z1 = Z(b1), ix0 = x0 + inset, ix1 = x1 - inset, iz0 = z0 + inset, iz1 = z1 - inset, v = (x, y, z) => new THREE.Vector3(x, y, z);
    const c = [v(x0, yb, z0), v(x1, yb, z0), v(x1, yb, z1), v(x0, yb, z1), v(ix0, yt, iz0), v(ix1, yt, iz0), v(ix1, yt, iz1), v(ix0, yt, iz1)];
    const tri = [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [4, 5, 6], [4, 6, 7]], arr = [];
    const cen = v((x0 + x1) / 2, (yb + yt) / 2, (z0 + z1) / 2);
    tri.forEach(t => { let A = c[t[0]], B = c[t[1]], C = c[t[2]]; const n = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A)), f = new THREE.Vector3().addVectors(A, B).add(C).multiplyScalar(1 / 3).sub(cen); if (n.dot(f) < 0) { const tmp = B; B = C; C = tmp; } arr.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); (K.parts[key] = K.parts[key] || []).push([g, new THREE.Color(color)]); }


  /* ---------- palace shell ---------- */
  const ST = 0xefe8d8, GO = 0xd9b24c, WT = 1.4, HR = LV.roof;
  // door gaps in the exterior walls: {ax:'a'|'b', c: wall line coordinate, at: position along the wall, w, h}
  P.shell = {doors: [
    {ax: 'a', c: 48, at: 0, w: 8, h: 9}, {ax: 'a', c: 48, at: -16, w: 5, h: 7.2}, {ax: 'a', c: 48, at: 16, w: 5, h: 7.2},       // main portals
    {ax: 'a', c: 28, at: -78, w: 5, h: 7}, {ax: 'a', c: 28, at: 78, w: 4, h: 4.6},                                              // bank door / family door (south wing, private)
    {ax: 'b', c: -96, at: 60, w: 4, h: 4.6}, {ax: 'b', c: -96, at: 90, w: 4, h: 4.6}, {ax: 'b', c: 96, at: 60, w: 4, h: 4.6}, {ax: 'b', c: 96, at: 90, w: 4, h: 4.6},   // fw wings
    {ax: 'a', c: 0, at: 0, w: 6, h: 6}                                                                                           // garden door (back)
  ]};
  // plan edges: [axis, c, r0, r1, outward sign]
  const EDGES = [['a', 0, -128, 128, -1], ['b', 128, 0, 28, 1], ['a', 28, 120, 128, 1], ['b', 120, 28, 120, 1], ['a', 120, 96, 120, 1], ['b', 96, 28, 120, -1], ['a', 28, 60, 96, 1], ['b', 60, 28, 48, 1], ['a', 48, -60, 60, 1], ['b', -60, 28, 48, -1],
    ['a', 28, -96, -60, 1], ['b', -96, 28, 120, 1], ['a', 120, -120, -96, 1], ['b', -120, 28, 120, -1], ['a', 28, -128, -120, 1], ['b', -128, 0, 28, -1]];
  function wallSlab(K, e, y1, collide) {
    const [ax, c, r0, r1, s] = e, doors = P.shell.doors.filter(d => d.ax === ax && d.c === c && d.at >= r0 && d.at <= r1).sort((p, q) => p.at - q.at);
    const piece = (u0, u1, ya, yb) => { if (u1 - u0 < 0.01) return; let A0, A1, B0, B1;
      if (ax === 'a') { const inner = s > 0 ? c - WT : c, outer = s > 0 ? c : c + WT; A0 = inner; A1 = outer; B0 = u0; B1 = u1; } else { const inner = s > 0 ? c - WT : c, outer = s > 0 ? c : c + WT; B0 = inner; B1 = outer; A0 = u0; A1 = u1; }
      const xa = X(Math.max(A0, A1)), xb = X(Math.min(A0, A1)), za = Z(Math.min(B0, B1)), zb = Z(Math.max(B0, B1)); K.wbox('stone', ST, xa, xb, Y0 + ya, Y0 + yb, za, zb); if (collide) P.wall(xa, xb, za, zb, Y0 + ya, Y0 + yb); };
    let cur = r0; doors.forEach(d => { const g0 = d.at - d.w / 2, g1 = d.at + d.w / 2; piece(cur, g0, 0, y1); piece(g0, g1, d.h, y1); cur = g1; }); piece(cur, r1, 0, y1); }
  const DIR = {a: {1: -Math.PI / 2, '-1': Math.PI / 2}, b: {1: 0, '-1': Math.PI}};
  function bayMatrices(skipFn) {
    const list = []; P.bayList = [];
    EDGES.forEach(e => { const [ax, c, r0, r1, s] = e; let lo = r0, hi = r1; const segs = skipFn ? skipFn(e) : [[lo, hi]];
      segs.forEach(([u0, u1]) => { const len = u1 - u0, n = Math.max(1, Math.round(len / 9)), sx = len / (n * 9); for (let i = 0; i < n; i++) { const u = u0 + (i + 0.5) * len / n; let wa, wb; if (ax === 'a') { wa = c; wb = u; } else { wa = u; wb = c; }
        P.bayList.push({ax, c, u, s, sx}); const m = P.mtx(X(wa), Y0, Z(wb), DIR[ax][s]); const sc = new THREE.Matrix4().makeScale(sx, 1, 1); m.multiply(sc); list.push(m); } }); });
    return list; }
  P.register('shell', 20, function () {
    const K = P.Kit(), g = new THREE.Group(); g.name = 'palais-shell'; g.userData.palais = 1;
    EDGES.forEach(e => wallSlab(K, e, HR, true));
    // roofs (slate mansards) and balustrade deck pads
    const slate = 0xffffff, mk = (a0, a1, b0, b1, inset, y0, y1) => frustum(K, 'slate', slate, a0, a1, b0, b1, inset, y0, y1);
    mk(0, 28, -128, 128, 2.4, HR + 1.0, HR + 6.4); mk(28, 120, -120, -96, 2.4, HR + 1.0, HR + 6.4); mk(28, 120, 96, 120, 2.4, HR + 1.0, HR + 6.4);
    mk(0, 48, -60, 60, 2.6, HR + 1.0, HR + 5.2);
    K.wbox('stone', 0xe0d8c6, X(48), X(0), Y0 + HR, Y0 + HR + 1.0, Z(-128), Z(128));
    // copper pavilion roofs on the six corner / end pavilions
    const pav = [[0, 28, -128, -100], [0, 28, 100, 128], [96, 120, -120, -96], [96, 120, 96, 120], [28, 48, -60, -40], [28, 48, 40, 60]];
    pav.forEach(q => frustum(K, 'copper', 0xffffff, q[0], q[1], q[2], q[3], 7.5, HR + 1.0, HR + 12.5));
    pav.forEach(q => { const cx = X((q[0] + q[1]) / 2), cz = Z((q[2] + q[3]) / 2); K.cyl('gold', GO, cx, Y0 + HR + 13.6, cz, 0.05, 0.35, 2.4, 6); K.add('gold', new THREE.SphereGeometry(0.55, 8, 6), GO, cx, Y0 + HR + 15, cz); });
    // dome: drum + shell + lantern
    const dA = plan.domeA || 22, dX = X(dA), dZ = Z(0), r = 16.5, yd = Y0 + HR + 5.2;
    K.cyl('stone', ST, dX, yd + 4.5, dZ, r, r + 0.6, 9, 40); K.cyl('stone', 0xe4dccb, dX, yd + 9.2, dZ, r + 1.1, r + 1.1, 0.9, 40); K.cyl('stone', ST, dX, yd + 0.5, dZ, r + 1.6, r + 1.6, 1.0, 40);
    for (let i = 0; i < 24; i++) { const an = i / 24 * Math.PI * 2, cx = dX + Math.cos(an) * (r + 0.55), cz = dZ + Math.sin(an) * (r + 0.55); K.cyl('stone', ST, cx, yd + 4.8, cz, 0.42, 0.42, 7.2, 8); K.box('gold', GO, cx, yd + 8.5, cz, 1.0, 0.45, 1.0, -an);
      const wa = an + Math.PI / 24, wx = dX + Math.cos(wa) * (r + 0.15), wz = dZ + Math.sin(wa) * (r + 0.15); K.box('glass', 0xffffff, wx, yd + 4.6, wz, 0.35, 5.4, 1.5, -wa + Math.PI / 2); }
    const prof = [], N = LITE ? 14 : 24, H = 17, yb = yd + 9.65; for (let i = 0; i <= N; i++) { const t = i / N * Math.PI / 2; prof.push(new THREE.Vector2(Math.max(0.02, r * Math.cos(t) * (1 - 0.0 * t)), H * Math.sin(t) * (1 - 0.0))); }
    K.add('copper', new THREE.LatheGeometry(prof, LITE ? 24 : 40), 0xffffff, dX, yb, dZ);
    for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2; for (let i = 0; i < N; i++) { const t0 = i / N * Math.PI / 2, t1 = (i + 1) / N * Math.PI / 2, tm = (t0 + t1) / 2, dr = r * (Math.cos(t1) - Math.cos(t0)), dy = H * (Math.sin(t1) - Math.sin(t0)), len = Math.hypot(dr, dy) + 0.06;
      K.add('gold', new THREE.BoxGeometry(0.34, len, 0.34), GO, dX + Math.cos(an) * (r * Math.cos(tm) + 0.14), yb + H * Math.sin(tm), dZ + Math.sin(an) * (r * Math.cos(tm) + 0.14), 0, -an, Math.asin(-dr / len)); } }
    // lantern
    const yl = yb + H; K.cyl('stone', ST, dX, yl + 0.4, dZ, 2.9, 3.3, 0.8, 16); K.cyl('glass', 0xffffff, dX, yl + 3.0, dZ, 2.3, 2.3, 4.4, 16); for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2; K.cyl('gold', GO, dX + Math.cos(an) * 2.45, yl + 3.0, dZ + Math.sin(an) * 2.45, 0.18, 0.18, 4.6, 6); }
    K.cyl('stone', ST, dX, yl + 5.5, dZ, 2.9, 2.9, 0.7, 16); K.cyl('copper', 0xffffff, dX, yl + 7.3, dZ, 0.1, 2.5, 3.0, 16); K.cyl('gold', GO, dX, yl + 10.2, dZ, 0.05, 0.3, 3.2, 6); K.add('gold', new THREE.SphereGeometry(0.7, 10, 8), GO, dX, yl + 8.9, dZ);
    P.stats.domeTop = +(yl + 11.8).toFixed(1); P.stats.domeTopAboveCour = +(yl + 11.8 - Y0).toFixed(1);
    // central avant-corps on the main front (a=48): paired Corinthian columns, pediment, balcony, name
    const a1 = 48, ay = 57.5; K.wbox('rust', 0xe0d6c0, X(57), X(48), Y0, Y0 + 8.6, Z(-27), Z(27));
    P.wall(X(57), X(51), Z(-27), Z(-9.4), Y0, Y0 + 8.6); P.wall(X(57), X(51), Z(9.4), Z(27), Y0, Y0 + 8.6);   // porch walls leave the 3 portals open (the wall slab behind carries the doors)
    // porch floor/ceiling are inside the shell: portals are real 8 m arches in the avant-corps flank walls
    for (const b of [-6.1, -8.9, 6.1, 8.9, -20.8, -23.6, 20.8, 23.6]) { K.cyl('stone', ST, X(55.2), Y0 + 8.6 + 5.0, Z(b), 0.78, 0.92, 10.0, 14); K.box('stone', 0xfff8ea, X(55.2), Y0 + 8.6 + 10.5, Z(b), 2.1, 0.7, 2.1); K.box('gold', GO, X(55.2), Y0 + 8.6 + 10.0, Z(b), 1.6, 0.5, 1.6); K.box('stone', ST, X(55.2), Y0 + 8.6 + 0.3, Z(b), 2.0, 0.6, 2.0); }
    K.wbox('stone', ST, X(57.8), X(48.5), Y0 + 8.6, Y0 + 9.0, Z(-27.4), Z(27.4));                // balcony deck
    K.wbox('stone', ST, X(57.4), X(49), Y0 + 19.3, Y0 + 21.2, Z(-27.2), Z(27.2));               // entablature
    K.wbox('stone', 0xe9e1cf, X(57.9), X(57.2), Y0 + 19.5, Y0 + 21.0, Z(-26.8), Z(26.8));
    K.wbox('stone', ST, X(58.4), X(48.8), Y0 + 21.2, Y0 + 22.3, Z(-28), Z(28));
    for (let i = 0; i < 24; i++) { const b = -26 + i * 52 / 23; K.cyl('stone', ST, X(57.6), Y0 + 22.9, Z(b), 0.18, 0.15, 1.2, 6); } K.wbox('stone', ST, X(57.9), X(57.3), Y0 + 23.5, Y0 + 23.8, Z(-27), Z(27));
    const ped = new THREE.Shape(); ped.moveTo(-27, 0); ped.lineTo(27, 0); ped.lineTo(0, 6.5); ped.lineTo(-27, 0); const pg = new THREE.ExtrudeGeometry(ped, {depth: 1.6, bevelEnabled: false}); pg.rotateY(Math.PI / 2); K.add('stone', pg, ST, X(57.4) - 0.8 + 0.0, Y0 + 22.2, Z(0));
    for (const b of [-26, -13, 13, 26]) { K.cyl('stone', ST, X(56.8), Y0 + 24.1, Z(b), 0.5, 0.65, 1.6, 8); K.cyl('gold', GO, X(56.8), Y0 + 25.3, Z(b), 0.3, 0.45, 1.8, 8); K.add('gold', new THREE.SphereGeometry(0.4, 8, 6), GO, X(56.8), Y0 + 26.6, Z(b)); }
    // portals: arch tops inside the avant-corps
    for (const [b, w, h] of [[0, 8, 9], [-16, 5, 7.2], [16, 5, 7.2]]) K.add('stone', new THREE.TorusGeometry(w / 2 + 0.2, 0.28, 6, 14, Math.PI), 0xf3ecdc, X(48 + 0.25), Y0 + h - w / 2 + 0.2 + (w / 2), Z(b), 0, -Math.PI / 2, 0);
    // name carved in the frieze
    const lab = P.label(["PALAIS DE L'ÉTANG DU ROI"], 38, 1.35, {px: 2048, color: '#4c4636', engrave: true, stone: true, bold: true, font: "Georgia, 'Times New Roman', serif"}); lab.rotation.y = -Math.PI / 2; lab.position.set(X(57.95), Y0 + 20.1, Z(0)); g.add(lab);
    const lab2 = P.label(["PALAIS DE L'ÉTANG DU ROI", 'Raynham · MMXXXVII'], 24, 2.6, {px: 2048, color: '#e8d9a8', bg: '#27324a', bold: true}); lab2.rotation.y = -Math.PI / 2; lab2.position.set(X(122.4), Y0 + 6.4, Z(0)); g.add(lab2);
    // iron fence + gates at the cour
    for (let b = -96; b <= 96.01; b += 3) { K.cyl('goldv' === 'x' ? 'gold' : 'v', 0x1c1c20, X(122), Y0 + 1.7, Z(b), 0.07, 0.07, 3.4, 5); K.add('gold', new THREE.ConeGeometry(0.16, 0.5, 4), GO, X(122), Y0 + 3.6, Z(b)); }
    K.wbox('v', 0x1c1c20, X(122.1), X(121.9), Y0 + 0.6, Y0 + 0.7, Z(-96), Z(96)); K.wbox('v', 0x1c1c20, X(122.1), X(121.9), Y0 + 2.9, Y0 + 3.0, Z(-96), Z(96));
    for (const b of [-96, -8, 8, 96]) { K.box('stone', ST, X(122), Y0 + 2.6, Z(b), 2.2, 5.2, 2.2); K.add('gold', new THREE.SphereGeometry(0.9, 8, 6), GO, X(122), Y0 + 6.0, Z(b)); }
    P.wall(X(123), X(121), Z(-96), Z(-8), Y0, Y0 + 3.5); P.wall(X(123), X(121), Z(8), Z(96), Y0, Y0 + 3.5);           // fence blocks, gate open between b -8..8
    // cour floor
    const cf = P.Kit(); cf.wbox('stone', 0xffffff, X(122), X(28), Y0, Y0 + 0.03, Z(-96), Z(96)); cf.wbox('marble', 0xffffff, X(100), X(52), Y0 + 0.03, Y0 + 0.05, Z(-40), Z(40)); cf.wbox('gravel', 0xffffff, X(150), X(122), Y0, Y0 + 0.03, Z(-12), Z(12));
    g.add(K.build('shell-mass')); g.add(cf.build('cour'));
    // bays: instanced along every facade except the avant-corps front
    const skip = e => { if (e[0] === 'a' && e[1] === 48) return [[-60, -27], [27, 60]]; if (e[0] === 'a' && e[1] === 0) return [[-128, 128]]; return [[e[2], e[3]]]; };
    const mats = bayMatrices(skip); const bk = P.bayKit(LITE); const inst = P.instance(bk, 'bays', mats); inst.userData.detail = 1; g.add(inst); P.stats.bays = mats.length;
    P.shellGroup = g; W3D.root.add(g); P.addLOD(inst, 950, X(60), Z(0));
    P.zones.push({x0: X(125), x1: X(-16), z0: Z(-132), z1: Z(132), note: 'palace'});
    P.clear(-60, 135, -135, 135, 6);
  });
  P.runAll = async function () {
    if (P._running) return; P._running = true; const t0 = performance.now();
    for (const pt of parts.slice().sort((a, b) => a.order - b.order)) { const t1 = performance.now();
      try { await pt.fn(); P.status.parts[pt.name] = Math.round(performance.now() - t1); } catch (e) { P.status.errors.push(pt.name + ': ' + (e && e.stack || e)); console.error('palais part ' + pt.name, e); }
      await new Promise(r => setTimeout(r, 30)); }
    try { P.installHooks(); } catch (e) { P.status.errors.push('hooks: ' + e); }
    P.ready = true; P.status.ms = Math.round(performance.now() - t0); window.dispatchEvent(new Event('fp-palais-ready')); console.log('palais ready', JSON.stringify(P.status));
  };
  P.frustum = frustum; P.EDGES = EDGES; window.FP_PALAIS_SITE = {frustum, EDGES};
  window.__palaisParts = parts;
})();
