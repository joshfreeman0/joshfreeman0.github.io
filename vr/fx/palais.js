/* Palais de l'Étang du Roi (staging only, Nov 28 2026) - core: site, hill, gardens, palace shell, hooks, spots.
   Pronounced pah-LAY duh lay-TAHN doo RWAH ("Palace of the King's Pond"). Beaux-Arts at Versailles scale, with Madrid's white
   stone and balustraded rooflines and Blenheim / Buckingham massing, on the Aggregate Industries pit between the restored
   Fowling Pond (Kings Pond arm) and N Main St, Raynham.
   Geography: the site polygon is the plateau east of the restored lake's ring road, west of N Main St, south of Kings Pond
   (OSM landuse=quarry has no way here; the pit was traced from the world's own lake mask, ring road, streets and ortho).
   Frame: world x = XB - a (a = distance forward from the palace back wall, the palace faces WEST toward the pond), z = ZC + b.
   Pieces: palais.js (this file, API FP_PALAIS.kit), palais-int.js (rooms, family wing, bank), palais-estate.js (temples, Windsor
   ward, church, menagerie, launch complex). All procedural; instanced bays; far-culled. Does not touch live vr/. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const QS = new URLSearchParams(location.search);
  const XB = 1092, ZC = 0, Y0 = 58;                  // back wall x, axis z, cour / terrace level (m)
  const POLY = [[660,-330],[760,-300],[860,-262],[1000,-250],[1130,-262],[1190,-235],[1210,-150],[1205,-40],[1180,60],[1140,170],[1125,235],[1050,262],[930,268],[800,262],[690,240],[610,200],[578,120],[568,20],[556,-100],[548,-200],[600,-270]];
  const LV = {floor0: 0.3, floor1: 8.6, floor2: 19.2, roof: 26.4, ceil0: 8.0, ceil1: 18.6, ceil2: 24.6};   // levels above Y0
  const P = W3D.palais = window.FP_PALAIS = window.FP_PALAIS || {};
  Object.assign(P, {XB, ZC, Y0, POLY, LV, ready: false, version: 1});
  const X = a => XB - a, Z = b => ZC + b;            // local -> world
  const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const hud = m => { try { if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };
  P.X = X; P.Z = Z; P.sm = sm; P.hud = hud;

  /* ---------- polygon helpers ---------- */
  function inPoly(x, z, pts) { pts = pts || POLY; let n = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-12) + xi) n = !n; } return n; }
  function distEdge(x, z, pts) { pts = pts || POLY; let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const ax = pts[j][0], az = pts[j][1], bx = pts[i][0], bz = pts[i][1], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)); d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t)); } return d; }
  P.inPoly = inPoly; P.distEdge = distEdge;

  /* ---------- hill model: lift above the world's own terrain ---------- */
  const T_LV = [Y0, 52, 46, 40];                      // cour, parterre d'eau, parterre de broderie, tapis vert
    P.terraces = {T0: [-30, 132, Y0], T1: [146, 203, 52], T2: [217, 288, 46], T3: [302, 372, 40], halfW: 170, ramps: [[132, 146], [203, 217], [288, 302]]};
  function axialLevel(a) {
    if (a <= 132) return Y0;
    if (a < 146) return Y0 + (52 - Y0) * sm((a - 132) / 14);
    if (a <= 203) return 52;
    if (a < 217) return 52 + (46 - 52) * sm((a - 203) / 14);
    if (a <= 288) return 46;
    if (a < 302) return 46 + (40 - 46) * sm((a - 288) / 14);
    if (a <= 372) return 40;
    return -1;                                         // beyond: slope handled by falloff
  }
  function rectMask(a, b, a0, a1, b0, b1, fa, fb) { const da = Math.min(a - a0, a1 - a) / fa, db = Math.min(b - b0, b1 - b) / fb; return sm(Math.min(da, db) + 0); }
  function liftTarget(x, z, base) {
    const a = XB - x, b = z - ZC; let S = base;
    const wb = sm((170 + 46 - Math.abs(b)) / 46);
    // summit plateau (palace, Windsor ward north, church south); falls away west of the cour except on the axial band
    // east side (Gardiner St runs along the foot): the summit holds full height to 8 m behind the back wall, then a short bank
    // down to the road (toe 48 m behind), so the palace stands up on its hill instead of overhanging a slope
    const eh = sm((a + 48) / 40) * sm((185 - Math.abs(b)) / 35);
    const pa = a <= 132 ? Math.max(sm((a + 28) / 70), eh) : sm((187 - a) / 55) * (1 - wb);
    S = Math.max(S, base + (Y0 - base) * pa * sm((b + 246) / 36) * sm((262 - b) / 58));
    // axial terraces
    if (a > 132 && a <= 372) S = Math.max(S, base + (axialLevel(a) - base) * wb);
    else if (a > 372) { const L = 40 + (base - 40) * sm((a - 372) / 110); S = Math.max(S, base + (L - base) * wb); }
    // flank spur from summit to the zoo terrace and launch terrace
    S = Math.max(S, base + (36 - base) * rectMask(a, b, 168, 330, 142, 272, 28, 28));         // menagerie terrace (SE)
    S = Math.max(S, base + (25 - base) * rectMask(a, b, 350, 500, 118, 240, 24, 24));         // launch complex terrace (SW)
    S = Math.max(S, base + (33 - base) * rectMask(a, b, 298, 428, -292, -172, 12, 12));       // temple terrace (small slope portion, NW)
    { const d = Math.hypot(a - 60, b + 182); if (d < 20) S = Math.max(S, Y0 + 12 * sm(1 - d / 20)); }   // Windsor motte (Round Tower mound), north crest
    return S;
  }
  P.liftAt = (x, z, base) => { const w = inPoly(x, z) ? sm(distEdge(x, z) / 44) : 0; return w > 0 ? (liftTarget(x, z, base) - base) * w : 0; };
  let _baseH = null;
  P.groundBase = (x, z) => _baseH ? _baseH(x, z) : 0;
  P.hillH = (x, z) => { const b = P.groundBase(x, z); return b + P.liftAt(x, z, b); };

  /* ---------- textures (canvas, procedural) ---------- */
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function mkTex(c, rep) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LITE ? 2 : 8; return t; }
  function noise(g, w, h, n, a) { for (let i = 0; i < n; i++) { const v = (rnd() - 0.5) * a; g.fillStyle = v > 0 ? 'rgba(255,250,235,' + v + ')' : 'rgba(60,50,35,' + -v + ')'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } }
  function ashlar(base, mortar, rows, cols, groove) { const S = LITE ? 256 : 512, c = cnv(S, S), g = c.getContext('2d'); g.fillStyle = mortar; g.fillRect(0, 0, S, S);
    const rh = S / rows, cw = S / cols; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const off = (r % 2) * cw / 2, x = k * cw - off, t = 0.93 + rnd() * 0.12; g.fillStyle = shade(base, t); g.fillRect(x + groove, r * rh + groove, cw - groove * 2, rh - groove * 2); g.fillRect(x + S + groove, r * rh + groove, cw - groove * 2, rh - groove * 2); }
    noise(g, S, S, S * 6, 0.07); return mkTex(c); }
  function shade(hex, t) { const n = parseInt(hex.slice(1), 16), r = Math.min(255, (n >> 16) * t | 0), gg = Math.min(255, (n >> 8 & 255) * t | 0), b = Math.min(255, (n & 255) * t | 0); return 'rgb(' + r + ',' + gg + ',' + b + ')'; }
  function plainTex(base, amp, n) { const S = 256, c = cnv(S, S), g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, S, S); noise(g, S, S, n || 3000, amp || 0.1); return mkTex(c); }
  function slateTex() { const S = 256, c = cnv(S, S), g = c.getContext('2d'); g.fillStyle = '#4a525c'; g.fillRect(0, 0, S, S); for (let r = 0; r < 16; r++) for (let k = 0; k < 16; k++) { const t = 0.8 + rnd() * 0.35; g.fillStyle = shade('#59626d', t); g.fillRect(k * 16 + (r % 2) * 8 - 8, r * 16, 15, 14.5); } return mkTex(c); }
  function marbleTex(dark) { const S = LITE ? 256 : 512, c = cnv(S, S), g = c.getContext('2d'); const q = S / 4; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { g.fillStyle = (r + k) % 2 ? (dark ? '#2d2a2e' : '#e9e3d6') : (dark ? '#6b6258' : '#f6f2ea'); g.fillRect(k * q, r * q, q, q); }
    g.globalAlpha = 0.18; g.strokeStyle = '#8c8272'; for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(rnd() * S, rnd() * S); g.bezierCurveTo(rnd() * S, rnd() * S, rnd() * S, rnd() * S, rnd() * S, rnd() * S); g.stroke(); } g.globalAlpha = 1; noise(g, S, S, 4000, 0.05); return mkTex(c); }
  function parquetTex() { const S = 256, c = cnv(S, S), g = c.getContext('2d'); const q = 32; for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { g.fillStyle = shade('#a36e3c', 0.8 + rnd() * 0.3); g.save(); g.translate(k * q, r * q); if ((r + k) % 2) { g.fillRect(1, 1, q - 2, q / 2 - 1); g.fillRect(1, q / 2 + 1, q - 2, q / 2 - 2); } else { g.fillRect(1, 1, q / 2 - 1, q - 2); g.fillRect(q / 2 + 1, 1, q / 2 - 2, q - 2); } g.restore(); } return mkTex(c); }
  function plasterTex(base) { const S = 256, c = cnv(S, S), g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, S, S); noise(g, S, S, 2500, 0.06); g.strokeStyle = 'rgba(0,0,0,0.06)'; g.strokeRect(8, 8, S - 16, S - 16); return mkTex(c); }

  function booksTex() { const S = 256, c = cnv(S, S), g = c.getContext('2d'); g.fillStyle = '#3a2614'; g.fillRect(0, 0, S, S); const cols = ['#7a2a2a', '#2b4a6b', '#3f5e3a', '#8a6a2a', '#5a3a5e', '#a88b52', '#243034', '#6b3a22'];
    for (let r = 0; r < 8; r++) { let x = 0; const y = r * 32; g.fillStyle = '#2a1a0c'; g.fillRect(0, y + 29, S, 3); while (x < S) { const w = 5 + rnd() * 8, h = 20 + rnd() * 8; g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y + 29 - h, w, h); g.fillStyle = 'rgba(220,190,110,0.7)'; g.fillRect(x, y + 29 - h + 4, w, 1.5); x += w + 0.6; } } return mkTex(c); }
  function checkerTex() { const S = 256, c = cnv(S, S), g = c.getContext('2d'); for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) { g.fillStyle = (r + k) % 2 ? '#2b2a2c' : '#ece6d8'; g.fillRect(k * 128, r * 128, 128, 128); } noise(g, S, S, 3000, 0.06); return mkTex(c); }
  function cobbleTex() { const S = 256, c = cnv(S, S), g = c.getContext('2d'); g.fillStyle = '#6f685c'; g.fillRect(0, 0, S, S); for (let i = 0; i < 90; i++) { const x = rnd() * S, y = rnd() * S; g.fillStyle = shade('#a29a88', 0.75 + rnd() * 0.4); g.beginPath(); g.ellipse(x, y, 11 + rnd() * 6, 8 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); } return mkTex(c); }
  function asphaltTex() { const S = 256, c = cnv(S, S), g = c.getContext('2d'); g.fillStyle = '#3c3d3f'; g.fillRect(0, 0, S, S); noise(g, S, S, 7000, 0.16); g.strokeStyle = 'rgba(20,20,20,0.22)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { const cx = rnd() * S, cy = rnd() * S, r = 20 + rnd() * 70; g.beginPath(); g.arc(cx, cy, r, rnd() * 6, rnd() * 6); g.stroke(); } for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(25,25,25,' + (0.12 + rnd() * 0.12) + ')'; g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 8 + rnd() * 18, 3 + rnd() * 6, rnd() * 3, 0, 7); g.fill(); } return mkTex(c); }
  function corrugTex(base, dark) { const S = 256, c = cnv(S, S), g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, S, S); for (let i = 0; i < 32; i++) { const x = i * 8; g.fillStyle = shade(dark || base, i % 2 ? 0.92 : 1.08); g.fillRect(x, 0, 5, S); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, 0, 1, S); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 4, 0, 1, S); } noise(g, S, S, 1500, 0.05); return mkTex(c); }
  function chipTex() { const S = 256, c = cnv(S, S), g = c.getContext('2d'); g.fillStyle = '#7a6a52'; g.fillRect(0, 0, S, S); for (let i = 0; i < 220; i++) { g.fillStyle = shade(['#8a7350', '#5c4a32', '#c4b48a', '#3a3228', '#9a8a6a'][rnd() * 5 | 0], 0.85 + rnd() * 0.3); g.save(); g.translate(rnd() * S, rnd() * S); g.rotate(rnd() * 6); g.fillRect(-3 - rnd() * 5, -1, 5 + rnd() * 8, 1 + rnd() * 2); g.restore(); } for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(40,35,30,' + (0.25 + rnd() * 0.35) + ')'; g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 12 + rnd() * 28, 8 + rnd() * 16, rnd(), 0, 7); g.fill(); } noise(g, S, S, 2000, 0.1); return mkTex(c); }
  const TEX = {}; function tex(k) { if (TEX[k]) return TEX[k]; const m = {
      stone: () => ashlar('#e9e2d1', '#c8bfa8', 8, 4, 1), rust: () => ashlar('#e2d9c4', '#9d927c', 5, 4, 3), slate: slateTex, copper: () => plainTex('#5d9a8a', 0.14, 4000), marble: () => marbleTex(false), marbled: () => marbleTex(true),
      books: booksTex, checker: checkerTex, cobble: cobbleTex, dirt: () => plainTex('#7a6244', 0.2, 5000), sand: () => plainTex('#d8c690', 0.14, 4000), concrete: () => plainTex('#a9a69e', 0.1, 4000), green: () => plasterTex('#58785a'), ochre: () => plasterTex('#d9b774'),
      parquet: parquetTex, cream: () => plasterTex('#efe6d0'), rose: () => plasterTex('#e8c9c0'), sage: () => plasterTex('#c9d6bf'), blue: () => plasterTex('#b9c8dc'), wood: () => plainTex('#6e4a2c', 0.14, 3500), red: () => plainTex('#7e1f2a', 0.12, 3000), carpet: () => plainTex('#7a2230', 0.1, 3000),
      gravel: () => plainTex('#cdbb96', 0.2, 6000), lawn: () => plainTex('#5d8a42', 0.2, 5000), brick: () => ashlar('#b0654a', '#c9b9a6', 14, 6, 1), water: () => plainTex('#3d6b8c', 0.05, 800), asphalt: asphaltTex, corrug: () => corrugTex('#e6e4de', '#d4d2cc'), corrugd: () => corrugTex('#6a6c70', '#5a5c60'), chip: chipTex, silver: () => plainTex('#c5c8cc', 0.1, 3000)
    }[k]; TEX[k] = m(); return TEX[k]; }
  P.tex = tex;

  /* ---------- merged-geometry kit (bucketed by material, world-scale UVs) ---------- */
  const MATS = {};
  function mat(key) {
    if (MATS[key]) return MATS[key]; let m;
    const def = {stone: ['stone', 3.5], rust: ['rust', 3.5], slate: ['slate', 4], copper: ['copper', 4], marble: ['marble', 5], marbled: ['marbled', 5], parquet: ['parquet', 4], cream: ['cream', 5], rose: ['rose', 5], sage: ['sage', 5], blue: ['blue', 5], wood: ['wood', 3], red: ['red', 4], carpet: ['carpet', 4], gravel: ['gravel', 5], lawn: ['lawn', 6], brick: ['brick', 3], books: ['books', 3], checker: ['checker', 8], cobble: ['cobble', 4], dirt: ['dirt', 5], sand: ['sand', 5], concrete: ['concrete', 5], green: ['green', 5], ochre: ['ochre', 5], asphalt: ['asphalt', 10], corrug: ['corrug', 2.2], corrugd: ['corrugd', 2.2], chip: ['chip', 6], silver: ['silver', 4]}[key];
    if (key === 'gold') m = new THREE.MeshLambertMaterial({color: 0xd9b24c, emissive: 0x4a3606});
    else if (key === 'goldv') m = new THREE.MeshLambertMaterial({vertexColors: true, emissive: 0x3a2a06});
    else if (key === 'glass') m = new THREE.MeshLambertMaterial({color: 0x24323f, emissive: 0x10161c});
    else if (key === 'glassl') m = new THREE.MeshBasicMaterial({color: 0xcfe3f2});        // lit window panes (interior view)
    else if (/^gl[rbgypw]$/.test(key)) m = new THREE.MeshBasicMaterial({color: {r: 0xc23a3a, b: 0x2f56b8, g: 0x2f9a58, y: 0xe0b83a, p: 0x7b3fa0, w: 0xdfeaf2}[key[2]], side: THREE.DoubleSide, transparent: true, opacity: 0.92});
    else if (key === 'light') m = new THREE.MeshBasicMaterial({color: 0xfff1c8});
    else if (key === 'water') m = new THREE.MeshLambertMaterial({color: 0x4a7a9a, emissive: 0x0e2230, transparent: true, opacity: 0.88});
    else if (key === 'mirror') m = new THREE.MeshBasicMaterial({color: 0xaebfcc});
    else if (key === 'v') m = new THREE.MeshLambertMaterial({vertexColors: true});
    else if (key === 'vd') m = new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide});
    else m = new THREE.MeshLambertMaterial({map: tex(def[0]), vertexColors: true});
    m.userData.tile = def ? def[1] : 4; MATS[key] = m; return m;
  }
  P.mat = mat;
  function Kit() {
    const parts = {}, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
    const API = {
      parts,
      add(key, g, color, x, y, z, rx, ry, rz, sx, sy, sz) {
        e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); q.setFromEuler(e); v.set(x || 0, y || 0, z || 0); s3.set(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz);
        m4.compose(v, q, s3); const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose(); n.applyMatrix4(m4); (parts[key] = parts[key] || []).push([n, new THREE.Color(color == null ? 0xffffff : color)]); },
      box(key, color, cx, cy, cz, sx, sy, sz, ry) { API.add(key, new THREE.BoxGeometry(sx, sy, sz), color, cx, cy, cz, 0, ry || 0, 0); },
      cyl(key, color, cx, cy, cz, rt, rb, h, seg, ry) { API.add(key, new THREE.CylinderGeometry(rt, rb, h, seg || 10), color, cx, cy, cz, 0, ry || 0, 0); },
      plane(key, color, cx, cy, cz, w, h, rx, ry, rz) { API.add(key, new THREE.PlaneGeometry(w, h), color, cx, cy, cz, rx || 0, ry || 0, rz || 0); },
      /* axis-aligned world box from min/max corners */
      wbox(key, color, x0, x1, y0, y1, z0, z1) { API.box(key, color, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)); },
      build(name, opts) {
        opts = opts || {}; const grp = new THREE.Group(); grp.name = name || 'kit';
        Object.keys(parts).forEach(key => { const list = parts[key]; let n = 0; list.forEach(([g]) => { n += g.attributes.position.count; });
          const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0; const tile = mat(key).userData.tile || 4;
          list.forEach(([g, c]) => { const p = g.attributes.position.array, nn = g.attributes.normal.array, cnt = g.attributes.position.count; pos.set(p, o * 3); nor.set(nn, o * 3);
            for (let i = 0; i < cnt; i++) { const j = (o + i) * 3; col[j] = c.r; col[j + 1] = c.g; col[j + 2] = c.b; const ax = Math.abs(nn[i * 3]), ay = Math.abs(nn[i * 3 + 1]), az = Math.abs(nn[i * 3 + 2]), px = p[i * 3], py = p[i * 3 + 1], pz = p[i * 3 + 2];
              let u, w; if (ay >= ax && ay >= az) { u = px; w = pz; } else if (ax >= az) { u = pz; w = py; } else { u = px; w = py; } uv[(o + i) * 2] = u / tile; uv[(o + i) * 2 + 1] = w / tile; }
            o += cnt; g.dispose(); });
          const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
          out.computeBoundingSphere(); const mesh = new THREE.Mesh(out, mat(key)); mesh.name = (name || 'kit') + ':' + key; if (opts.noCull) mesh.frustumCulled = false; grp.add(mesh); });
        Object.keys(parts).forEach(k => delete parts[k]); return grp; }
    }; return API;
  }
  P.Kit = Kit;
  P.instance = function (kit, name, matrices) {      // bay-like module: one InstancedMesh per material bucket
    const grp = new THREE.Group(); grp.name = name; const built = kit.build(name);
    built.children.slice().forEach(me => { const im = new THREE.InstancedMesh(me.geometry, me.material, matrices.length); matrices.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; im.name = me.name; im.frustumCulled = false; grp.add(im); });
    return grp; };
  P.mtx = function (x, y, z, ry, s) { const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s || 1, s || 1, s || 1)); return m; };
  /* text on a plane (canvas) */
  P.label = function (txt, w, h, opts) { opts = opts || {}; const c = cnv(opts.px || 1024, Math.round((opts.px || 1024) * h / w)), g = c.getContext('2d'); g.fillStyle = opts.bg || 'rgba(0,0,0,0)'; if (opts.bg) g.fillRect(0, 0, c.width, c.height);
    const lines = Array.isArray(txt) ? txt : [txt]; const fs = opts.fs || c.height / (lines.length + 0.7); g.font = (opts.bold === false ? '' : 'bold ') + fs + 'px ' + (opts.font || 'Georgia, serif'); g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => { const y = c.height * (i + 0.6) / (lines.length + 0.2); if (opts.engrave) { g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillText(l, c.width / 2 + 2, y + 2); } g.fillStyle = opts.color || '#2a2a2a'; g.fillText(l, c.width / 2, y); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), opts.stone ? new THREE.MeshLambertMaterial({map: t, transparent: true}) : new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false})); return m; };

  /* ---------- colliders (world axis-aligned; the palace faces west so every wall is axis-aligned) ---------- */
  const COL = P.col = {walls: [], floors: [], ramps: [], box: {x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9}};
  P.wall = (x0, x1, z0, z1, y0, y1) => { COL.walls.push({x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1}); };
  P.floor = (x0, x1, z0, z1, y) => { COL.floors.push({x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y}); };
  P.ramp = (x0, x1, z0, z1, ya, yb, axis) => { COL.ramps.push({x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), ya, yb, axis}); };  // axis 'x': ya at x0 .. yb at x1; 'z' likewise
  P.zones = [];   // [{x0,x1,z0,z1,note}] where hooks are active (palace footprint, terraces, temples)
  P.activeZone = (x, z) => { for (const q of P.zones) if (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1) return true; return false; };
  function gHook(x, z, y, g) {
    if (!P.activeZone(x, z)) return null; let best = null;
    for (const f of COL.floors) if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1 && f.y <= y + 0.7 && (best === null || f.y > best)) best = f.y;
    for (const r of COL.ramps) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) { const t = r.axis === 'x' ? (x - r.x0) / ((r.x1 - r.x0) || 1) : (z - r.z0) / ((r.z1 - r.z0) || 1), yy = r.ya + (r.yb - r.ya) * t; if (yy <= y + 0.7 && (best === null || yy > best)) best = yy; }
    if (best !== null && best > g) return best; return null; }
  function bHook(x, z, y) {
    if (!P.activeZone(x, z)) return false;
    for (const w of COL.walls) if (x > w.x0 - 0.28 && x < w.x1 + 0.28 && z > w.z0 - 0.28 && z < w.z1 + 0.28 && w.y1 > y + 0.4 && w.y0 < y + 1.7) return true;
    return false; }
  P.installHooks = function () { W3D.gHooks = W3D.gHooks || []; W3D.bHooks = W3D.bHooks || []; if (W3D.gHooks.indexOf(gHook) < 0) W3D.gHooks.push(gHook); if (W3D.bHooks.indexOf(bHook) < 0) W3D.bHooks.push(bHook); };

  /* ---------- the facade bay module (9 m): rusticated arcade, tall arched windows between pilasters, entablature, attic, balustrade ---------- */
  const BW = 9;
  function arch(w, h, depth) { const s = new THREE.Shape(); const r = w / 2; s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0); s.lineTo(-r, 0); return new THREE.ShapeGeometry(s, LITE ? 6 : 10); }
  function bayKit(lite) {
    const K = Kit(), ST = 0xf2ecde, RU = 0xe6dcc6, GO = 0xd9b24c;
    // rustication
    K.box('rust', RU, 0, 4.0, 0.2, BW, 8.0, 0.4);
    for (const s of [-1, 1]) K.box('rust', 0xdad0b8, s * 3.55, 3.6, 0.5, 1.9, 7.2, 0.35);
    K.add('glass', arch(3.3, 5.8), 0xffffff, 0, 0.9, 0.62);  K.add('stone', new THREE.TorusGeometry(1.75, 0.16, 5, lite ? 8 : 14, Math.PI), 0xf0e8d6, 0, 4.55, 0.6, 0, 0, 0, 1, 1, 0.5);
    K.box('stone', ST, 0, 6.82, 0.62, 0.6, 0.9, 0.5);       // keystone
    K.box('stone', ST, 0, 0.45, 0.6, 3.9, 0.5, 0.35);       // sill
    // string course
    K.box('stone', ST, 0, 8.25, 0.45, BW, 0.5, 0.9);
    // nobile: wall relief, window, pilaster, capital
    K.box('stone', 0xf4eee0, 0, 13.7, 0.12, BW, 10.9, 0.24);
    K.add('glass', arch(3.6, 8.2), 0xffffff, 0, 9.3, 0.3);  K.add('gold', new THREE.TorusGeometry(1.95, 0.1, 4, lite ? 8 : 14, Math.PI), GO, 0, 15.55, 0.34, 0, 0, 0, 1, 1, 0.6);
    for (const s of [-1, 1]) K.box('gold', GO, s * 1.88, 12.2, 0.34, 0.1, 5.8, 0.1);
    K.box('stone', ST, 0, 8.9, 0.5, 4.2, 0.4, 0.5); K.box('stone', ST, 0, 9.35, 0.7, 4.0, 0.3, 0.3);           // window sill + balcon
    for (let i = 0; i < (lite ? 3 : 6); i++) K.cyl('stone', ST, -1.55 + i * (lite ? 1.55 : 0.62), 9.85, 0.78, 0.09, 0.07, 0.7, 5);
    K.box('stone', ST, 0, 10.25, 0.78, 4.0, 0.12, 0.34);
    // pediment over every window (triangle) - sculptural
    const tri = new THREE.Shape(); tri.moveTo(-2.3, 0); tri.lineTo(2.3, 0); tri.lineTo(0, 1.15); tri.lineTo(-2.3, 0);
    K.add('stone', new THREE.ExtrudeGeometry(tri, {depth: 0.4, bevelEnabled: false}), ST, 0, 17.55, 0.28);
    K.box('stone', ST, -4.2, 13.6, 0.55, 0.85, 10.6, 0.55);                                                  // pilaster (left edge; neighbours share)
    K.box('stone', 0xfff6e2, -4.2, 18.35, 0.6, 1.2, 0.5, 0.66);                                               // capital
    K.box('gold', GO, -4.2, 18.0, 0.64, 1.0, 0.3, 0.7);
    // entablature
    K.box('stone', ST, 0, 19.0, 0.45, BW, 0.7, 0.8); K.box('stone', 0xe9e1cf, 0, 19.7, 0.5, BW, 0.8, 0.9); K.box('stone', ST, 0, 20.4, 0.9, BW, 0.55, 1.5); K.box('stone', ST, 0, 20.8, 1.1, BW, 0.28, 1.9);
    // attic
    K.box('stone', 0xf1eadb, 0, 23.0, 0.15, BW, 4.4, 0.3);
    K.box('glass', 0xffffff, 0, 22.7, 0.34, 1.9, 2.5, 0.06); K.box('stone', ST, 0, 24.0, 0.4, 2.3, 0.28, 0.3); K.box('stone', ST, 0, 21.4, 0.4, 2.3, 0.22, 0.4);
    for (const s of [-1, 1]) K.box('stone', ST, s * 1.1, 22.75, 0.36, 0.14, 2.6, 0.16);
    K.box('stone', ST, 0, 25.0, 0.7, BW, 0.8, 1.4); K.box('stone', ST, 0, 25.5, 0.95, BW, 0.35, 1.9);
    // balustrade
    K.box('stone', ST, 0, 26.0, 0.75, BW, 0.28, 0.7); K.box('stone', ST, 0, 27.15, 0.75, BW, 0.26, 0.6);
    for (let i = 0; i < (lite ? 4 : 8); i++) K.cyl('stone', ST, -3.9 + i * (lite ? 2.4 : 1.12), 26.65, 0.75, 0.16, 0.13, 0.95, 6);
    K.box('stone', ST, -4.4, 26.6, 0.75, 0.5, 1.5, 0.5);
    return K;
  }
  P.bayKit = bayKit;

  /* ---------- palace plan (local a,b): the shared constants other files use ---------- */
  const PLAN = P.plan = {
    main: {a0: 0, a1: 48, b0: -60, b1: 60},
    wingN: {a0: 0, a1: 28, b0: -128, b1: -60}, wingS: {a0: 0, a1: 28, b0: 60, b1: 128},
    fwN: {a0: 28, a1: 120, b0: -120, b1: -96}, fwS: {a0: 28, a1: 120, b0: 96, b1: 120},
    cour: {a0: 28, a1: 122, b0: -96, b1: 96}, domeA: 22, domeB: 0, domeR: 15
  };
  P.local = (a, b, y) => ({x: X(a), y: Y0 + (y || 0), z: Z(b)});
  P.wp = (a, b, y) => new THREE.Vector3(X(a), Y0 + (y || 0), Z(b));

  P.status = {parts: {}};
  P.register = (name, fn) => { (P._parts = P._parts || []).push([name, fn]); };
  window.FP_PALAIS_INTERNALS = {inPoly, distEdge, liftTarget, axialLevel};
})();
