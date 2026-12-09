/* Fowling Pond Art Gallery (staging only, Nov 28 2026). A walk-through exhibition: Josh Freeman's paintings from the gallery on
   joshfreeman.org (downscaled copies in /art/vr-staging/gallery/img, manifest art.json) hung on white walls over a wood floor, with track
   lights, benches and a small label by every work, plus an empty 'Guest artists' wing (art.json "guest": [] - each guest work carries a
   credit label and is shown only with the artist's consent). Public site: low ground NW of the palace hill, near the temple terrace
   (not in any private zone, nowhere near the family home or road). Textures load by proximity and are released when you walk away.
   Local frame: u = world x - CX (east), v = world z - CZ (south). The entrance (portico) faces east. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const CX = 610, CZ = -285;
  const BASE = '/art/vr-staging/gallery/';
  const QS = new URLSearchParams(location.search);
  const U0 = -28, U1 = 24, V0 = -22, V1 = 22;          // outer footprint (local)
  const WH = 4.4, TK = 0.4;                              // interior height, wall thickness
  const EYE = 1.62;                                      // centre height of every work
  const ALIASES = {gallery: 'gallery', 'art-gallery': 'gallery', artgallery: 'gallery', art: 'gallery', exhibition: 'gallery', 'gallery-inside': 'gallery-inside',
    'gallery-hall': 'gallery-inside', 'gallery-guests': 'gallery-guests', 'guest-artists': 'gallery-guests', 'guest-gallery': 'gallery-guests'};
  let site = null, GY = 19, ART = [], loaded = 0, stats = {};
  const added = {floors: [], walls: []};

  const hud = m => { try { if (W3D.toast) W3D.toast(m, 3000); else if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };
  const X = u => CX + u, Z = v => CZ + v;
  const tH = (x, z) => { const y = W3D.terrainH ? W3D.terrainH(x, z) : 0; return isFinite(y) ? y : 0; };
  function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  /* ---------- merged vertex-coloured box kit (one draw call for the whole shell) ---------- */
  function kit(T) {
    const parts = [], m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3();
    function g(geo, color, x, y, z, rx, ry, rz) {
      e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); v.set(x, y, z); sc.set(1, 1, 1); m4.compose(v, q, sc);
      const n = geo.index ? geo.toNonIndexed() : geo; if (n !== geo) geo.dispose(); n.applyMatrix4(m4); parts.push([n, new T.Color(color)]);
    }
    const box = (x0, x1, y0, y1, z0, z1, color) => g(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), color, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    function build() {
      let n = 0; parts.forEach(([p]) => { n += p.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
      parts.forEach(([p, c]) => { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3);
        for (let i = 0; i < p.attributes.position.count; i++) {   // baked face shading (unlit material: same look by day, night and in the headset)
          const nx = p.attributes.normal.array[i * 3], ny = p.attributes.normal.array[i * 3 + 1], nz = p.attributes.normal.array[i * 3 + 2];
          const k = ny > 0.5 ? 1.0 : ny < -0.5 ? 0.86 : (Math.abs(nx) > Math.abs(nz) ? 0.93 : 0.82);
          col[(o + i) * 3] = c.r * k; col[(o + i) * 3 + 1] = c.g * k; col[(o + i) * 3 + 2] = c.b * k; }
        o += p.attributes.position.count; p.dispose(); });
      parts.length = 0; const out = new T.BufferGeometry();
      out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('color', new T.BufferAttribute(col, 3));
      out.computeBoundingSphere(); return out;
    }
    return {g, box, build};
  }

  function woodTex(T) {
    const c = cnv(512, 512), x = c.getContext('2d'); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 8; i++) {
      const t = 0.85 + r() * 0.3, base = [214 * t, 182 * t, 138 * t];
      x.fillStyle = 'rgb(' + base.map(b => Math.min(255, b | 0)).join(',') + ')'; x.fillRect(0, i * 64, 512, 64);
      for (let k = 0; k < 40; k++) { x.strokeStyle = 'rgba(110,70,35,' + (0.05 + r() * 0.1) + ')'; x.beginPath(); const yy = i * 64 + r() * 64; x.moveTo(0, yy); x.lineTo(512, yy + (r() - 0.5) * 4); x.stroke(); }
      x.fillStyle = 'rgba(70,45,20,0.55)'; x.fillRect(0, i * 64, 512, 1.5);
      const off = r() * 400; x.fillRect(off, i * 64, 1.5, 64); x.fillRect((off + 260) % 512, i * 64, 1.5, 64);
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = LITE ? 2 : 8; return t;
  }

  /* text plate: lines = [{t, size, color, bold}] */
  function plate(T, lines, w, h, o) {
    o = o || {}; const px = 160, c = cnv(Math.round(w * px), Math.round(h * px)), x = c.getContext('2d');
    x.fillStyle = o.bg || '#f4f1ea'; x.fillRect(0, 0, c.width, c.height);
    if (o.border !== false) { x.strokeStyle = o.line || '#b8975a'; x.lineWidth = 5; x.strokeRect(8, 8, c.width - 16, c.height - 16); }
    const total = lines.reduce((a, l) => a + (l.size || 30) * 1.25, 0); let y = (c.height - total) / 2;
    lines.forEach(l => { const sz = l.size || 30; x.font = (l.bold ? '700 ' : '400 ') + sz + 'px Georgia, "Times New Roman", serif'; x.fillStyle = l.color || '#1d1b18'; x.textAlign = 'center'; x.textBaseline = 'top';
      let txt = l.t; while (x.measureText(txt).width > c.width - 40 && txt.length > 4) txt = txt.slice(0, -2); if (txt !== l.t) txt = txt.replace(/\s+$/, '') + '…';
      x.fillText(txt, c.width / 2, y); y += sz * 1.25; });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: t, side: T.FrontSide})); m.userData.gallery = 1; return m;
  }

  /* ---------- wall segments you can hang on: start (u,v), unit direction along the wall, normal into the room ---------- */
  function seg(u, v, du, dv, nu, nv, len, room) { return {u, v, du, dv, nu, nv, len, room}; }

  function layout() {
    const S = {hall: [], guest: []};
    const H = S.hall, G = S.guest, m = 0.9;                       // m = clear margin at each end of a segment
    // hall: x-divider (u=12, hall side faces west, normal -u), south wall, west wall, north wall, partitions
    const f = TK / 2;                                              // wall faces sit half a wall thickness off the wall centre line
    H.push(seg(12 - f, -10, 0, 1, -1, 0, 7, 'hall'));              // divider, north of the foyer opening (v -10..-3)
    H.push(seg(12 - f, 3, 0, 1, -1, 0, 19, 'hall'));               // divider, south of the opening (v 3..22)
    H.push(seg(12, 22 - f, -1, 0, 0, -1, 40, 'hall'));             // south wall, walking west (u 12 -> -28)
    H.push(seg(-28 + f, 22, 0, -1, 1, 0, 32, 'hall'));             // west wall, walking north
    H.push(seg(-28, -10 + f, 1, 0, 0, 1, 19, 'hall'));             // north wall, west part (u -28..-9)
    H.push(seg(-4, -10 + f, 1, 0, 0, 1, 16, 'hall'));              // north wall, east part (u -4..12)
    for (const pu of [-20, -12, -4, 4]) {                          // freestanding partitions, v -2..14
      H.push(seg(pu - f, -2, 0, 1, -1, 0, 16, 'hall')); H.push(seg(pu + f, 14, 0, -1, 1, 0, 16, 'hall'));
    }
    G.push(seg(-28, -22 + f, 1, 0, 0, 1, 40, 'guest'));            // north wall u -28..12 (the placard sits in the middle)
    G.push(seg(-28 + f, -10, 0, -1, 1, 0, 12, 'guest'));           // west wall, walking north
    G.push(seg(-28, -10 - f, 1, 0, 0, -1, 19, 'guest'));           // divider, west part
    G.push(seg(-4, -10 - f, 1, 0, 0, -1, 16, 'guest'));            // divider, east part
    S.margin = m; return S;
  }

  /* place works along segments in order; returns [{item, u, v, nu, nv, w, h}] and how many fit */
  function place(items, segs, maxH, maxW, gap, skip) {
    const out = []; let si = 0, off = 0;
    const dim = it => { const a = it.w / it.h; let h = Math.min(maxH, maxW / a); return {w: h * a, h}; };
    for (const it of items) {
      const d = dim(it);
      while (si < segs.length) {
        const s = segs[si]; let start = off === 0 ? 0.9 : off + gap;
        // keep clear of the guest-wing placard zone on the north wall
        if (skip && skip(s, start, d.w)) { off = start + d.w; continue; }
        if (start + d.w <= s.len - 0.9) { out.push({it, u: s.u + s.du * (start + d.w / 2), v: s.v + s.dv * (start + d.w / 2), nu: s.nu, nv: s.nv, w: d.w, h: d.h}); off = start + d.w; break; }
        si++; off = 0;
      }
      if (si >= segs.length) break;
    }
    return out;
  }

  function build(data) {
    if (site || !W3D.root || typeof THREE === 'undefined') return;
    const T = THREE, K = kit(T);
    // ground: stand the building on a plinth above the highest ground in its footprint (+ forecourt)
    let gmax = -1e9, gmin = 1e9;
    for (let u = U0 - 4; u <= U1 + 22; u += 4) for (let v = V0 - 4; v <= V1 + 4; v += 4) { const h = tH(X(u), Z(v)); gmax = Math.max(gmax, h); gmin = Math.min(gmin, h); }
    const gB = gmax;                                  // forecourt level base
    GY = Math.max(16.5 + 0.8, gmax + 0.5);
    const grp = new T.Group(); grp.name = 'art-gallery'; grp.userData.gallery = 1; grp.position.set(CX, GY, CZ);   // local y = height above plinth top
    const WHITE = 0xf5f2ea, STONE = 0xf0ebdd, TRIM = 0xcfc6b2, DARK = 0x2a2119, GOLD = 0xc9a24a, RAIL = 0x2b2b2e, WOOD = 0x7b522f;

    /* plinth (down to below the lowest ground) and the front steps */
    K.box(U0 - 0.6, U1, gmin - 2.5 - GY, -0.03, V0 - 0.6, V1 + 0.6, 0xbfb6a2);
    const stepY = [0.34, 0.17];                      // heights above the ground base of the two outer steps
    // outer walls (interior faces white, exterior stone)
    const F = W3D.floors, WL = W3D.walls;
    const fl = (u0, u1, v0, v1, y) => { const o = {x0: X(u0), x1: X(u1), z0: Z(v0), z1: Z(v1), y}; F.push(o); added.floors.push(o); };
    const wa = (u0, u1, v0, v1, y1) => { const o = {x0: X(Math.min(u0, u1)), x1: X(Math.max(u0, u1)), z0: Z(Math.min(v0, v1)), z1: Z(Math.max(v0, v1)), y0: GY, y1: GY + (y1 || WH)}; WL.push(o); added.walls.push(o); };
    function wallV(u, a, b, gaps, h, col, collide) {          // wall at fixed u along v from a to b, gaps = [[g0,g1],...]
      const pts = [a]; gaps.slice().sort((p, q) => p[0] - q[0]).forEach(g => { pts.push(g[0], g[1]); }); pts.push(b);
      for (let i = 0; i < pts.length; i += 2) { const s0 = pts[i], s1 = pts[i + 1]; if (s1 - s0 < 0.05) continue; K.box(u - TK / 2, u + TK / 2, 0, h, s0, s1, col); if (collide !== false) wa(u - TK / 2, u + TK / 2, s0, s1, h); }
      gaps.forEach(g => K.box(u - TK / 2, u + TK / 2, 3.35, WH, g[0], g[1], col));          // lintel over each opening
    }
    function wallU(v, a, b, gaps, h, col, collide) {
      const pts = [a]; gaps.slice().sort((p, q) => p[0] - q[0]).forEach(g => { pts.push(g[0], g[1]); }); pts.push(b);
      for (let i = 0; i < pts.length; i += 2) { const s0 = pts[i], s1 = pts[i + 1]; if (s1 - s0 < 0.05) continue; K.box(s0, s1, 0, h, v - TK / 2, v + TK / 2, col); if (collide !== false) wa(s0, s1, v - TK / 2, v + TK / 2, h); }
      gaps.forEach(g => K.box(g[0], g[1], 3.35, WH, v - TK / 2, v + TK / 2, col));
    }
    const OW = WH + 0.8;                                                                        // exterior wall height (parapet above the ceiling)
    wallU(V0, U0, U1, [], OW, STONE); wallU(V1, U0, U1, [], OW, STONE); wallV(U0, V0, V1, [], OW, STONE);
    wallV(U1, V0, V1, [[-2.5, 2.5]], OW, STONE);                                                // front wall, 5 m door
    K.box(U1 - TK / 2, U1 + TK / 2, 3.7, OW, -2.5, 2.5, STONE);
    // cornice, string course
    K.box(U0 - 0.35, U1 + 0.35, OW, OW + 0.3, V0 - 0.35, V0 + 0.15, TRIM); K.box(U0 - 0.35, U1 + 0.35, OW, OW + 0.3, V1 - 0.15, V1 + 0.35, TRIM);
    K.box(U0 - 0.35, U0 + 0.15, OW, OW + 0.3, V0, V1, TRIM); K.box(U1 - 0.15, U1 + 0.35, OW, OW + 0.3, V0, V1, TRIM);
    K.box(U0 - 0.25, U1 + 0.25, 0.9, 1.1, V0 - 0.25, V0, TRIM); K.box(U0 - 0.25, U1 + 0.25, 0.9, 1.1, V1, V1 + 0.25, TRIM); K.box(U0 - 0.25, U0, 0.9, 1.1, V0, V1, TRIM);
    // roof slab and ceiling
    K.box(U0, U1, WH, WH + 0.25, V0, V1, WHITE);
    // interior partitions: divider at u=12 (foyer opening v -3..3, guest door v -17..-13), hall/guest divider at v=-10 (opening u -9..-4)
    wallV(12, V0 + TK / 2, V1 - TK / 2, [[-3, 3], [-17, -13]], WH, WHITE);
    wallU(-10, U0 + TK / 2, 12 - TK / 2, [[-9, -4]], WH, WHITE);
    for (const pu of [-20, -12, -4, 4]) { K.box(pu - TK / 2, pu + TK / 2, 0, 3.5, -2, 14, WHITE); wa(pu - TK / 2, pu + TK / 2, -2, 14, 3.5); }
    // interior face colour: paint a slightly warm white over outer walls' inside via thin panels (skirting + picture rail)
    const skirt = (u0, u1, v0, v1) => K.box(u0, u1, 0, 0.14, v0, v1, 0xd9d2c2);
    skirt(U0 + TK / 2, U1 - TK / 2, V0 + TK / 2, V0 + TK / 2 + 0.03); skirt(U0 + TK / 2, U1 - TK / 2, V1 - TK / 2 - 0.03, V1 - TK / 2);
    skirt(U0 + TK / 2, U0 + TK / 2 + 0.03, V0, V1);
    // exterior: windows (dark glass, pale frames) on north, south and west faces
    for (const fixed of [V0 - TK / 2, V1 + TK / 2]) for (let u = U0 + 5; u < U1 - 4; u += 6) { K.box(u - 1.1, u + 1.1, 1.3, 3.9, fixed - 0.06, fixed + 0.06, 0xf0ece0); K.box(u - 0.95, u + 0.95, 1.45, 3.75, fixed - 0.09, fixed + 0.09, 0x6f8294); }
    for (let v = V0 + 5; v < V1 - 3; v += 6) { K.box(U0 - TK / 2 - 0.06, U0 - TK / 2 + 0.06, 1.3, 3.9, v - 1.1, v + 1.1, 0xf0ece0); K.box(U0 - TK / 2 - 0.09, U0 - TK / 2 + 0.09, 1.45, 3.75, v - 0.95, v + 0.95, 0x6f8294); }

    /* portico (east): columns, entablature, pediment, steps */
    const PU1 = U1 + 5.2;
    fl(U1, PU1, -11, 11, GY); K.box(U1, PU1, -2.5, 0, -11.2, 11.2, 0xd8d0bd);
    for (const v of [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5]) wa(PU1 - 1.2, PU1 - 0.2, v - 0.5, v + 0.5, 6);
    for (const v of [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5]) { K.g(new T.CylinderGeometry(0.42, 0.46, 5.6, 14), 0xf0ebdf, PU1 - 0.7, 3.0, v); K.box(PU1 - 1.25, PU1 - 0.15, 0.06, 0.3, v - 0.55, v + 0.55, TRIM); K.box(PU1 - 1.2, PU1 - 0.2, 5.8, 6.1, v - 0.55, v + 0.55, TRIM); }
    K.box(U1, PU1, 6.1, 7.2, -11.3, 11.3, STONE);                                    // entablature / frieze
    K.box(U1, PU1, 7.2, 7.5, -11.6, 11.6, TRIM);
        { const sh = new T.Shape(); sh.moveTo(-11.6, 0); sh.lineTo(11.6, 0); sh.lineTo(0, 2.9); sh.lineTo(-11.6, 0);
      const pg = new T.ExtrudeGeometry(sh, {depth: PU1 - U1, bevelEnabled: false}); pg.rotateY(Math.PI / 2); pg.translate(U1, 7.5, 0); K.g(pg, STONE, 0, 0, 0); }
    // steps (each rise <= 0.2 m so the walking ground follows)
    const g0 = gB - GY;                                                                // ground base relative to plinth top (negative)
    const stepsU = [[PU1, PU1 + 1.4, GY - 0.17], [PU1 + 1.4, PU1 + 2.8, GY - 0.34]];
    stepsU.forEach(([a, b, y]) => { K.box(a, b, -2.5, y - GY, -11, 11, 0xd8d0bd); fl(a, b, -11, 11, y); });
    // forecourt paving
    const padTop = gB + 0.05; K.box(PU1 + 2.8, U1 + 22, gmin - 2 - GY, padTop - GY, -16, 16, 0xcfc8b8); fl(PU1 + 2.8, U1 + 22, -16, 16, padTop);

    /* interior floor (wood) and ceiling light */
    const wt = woodTex(T); wt.repeat.set((U1 - U0) / 4, (V1 - V0) / 4);
    const floor = new T.Mesh(new T.PlaneGeometry(U1 - U0 - TK, V1 - V0 - TK), new T.MeshBasicMaterial({map: wt, color: 0xd8d2c6})); floor.rotation.x = -Math.PI / 2; floor.position.set((U0 + U1) / 2, 0.03, (V0 + V1) / 2); grp.add(floor);
    fl(U0 + TK / 2, U1 - TK / 2, V0 + TK / 2, V1 - TK / 2, GY + 0.03);
    // runner mats at the door
    K.box(U1 - 4, U1 - 0.2, 0.03, 0.045, -2.2, 2.2, 0x7a1f26);

    /* hang the work */
    const lay = layout();
    const mine = data.items.map(i => Object.assign({}, i, {artist: data.artist, key: 'j'}));
    const guest = (data.guest || []).map(i => Object.assign({}, i, {key: 'g'}));
    let hung = [], gh = 0;
    const maxHs = [1.25, 1.15, 1.05, 0.95]; let hungHall = [];
    for (const mh of maxHs) { hungHall = place(mine, lay.hall, mh, 1.7, 1.0); if (hungHall.length === mine.length) break; }
    const hungGuest = place(guest, lay.guest, 1.2, 1.7, 1.2, (s, start, w) => s.room === 'guest' && s.nv === 1 && s.dv === 0 && (s.u + start + w) > -12.5 && (s.u + start) < -3.5);
    hung = hungHall.concat(hungGuest);

    const artMeshes = [];
    const frameC = 0x2a1f16, matC = 0xf1ede2;
    hung.forEach((p, idx) => {
      const nu = p.nu, nv = p.nv, yaw = Math.atan2(nu, nv), y = EYE;
      const mk = (w, h, d, off, col) => { // oriented box centred at (p.u + nu*off, y, p.v + nv*off)
        const cu = p.u + nu * off, cv = p.v + nv * off; const along = Math.abs(nu) > 0.5; // wall normal along u => wall runs along v
        if (along) K.box(cu - d / 2, cu + d / 2, y - h / 2, y + h / 2, cv - w / 2, cv + w / 2, col); else K.box(cu - w / 2, cu + w / 2, y - h / 2, y + h / 2, cv - d / 2, cv + d / 2, col); };
      mk(p.w + 0.14, p.h + 0.14, 0.05, 0.025, frameC); mk(p.w + 0.05, p.h + 0.05, 0.05, 0.03, matC);
      const m = new T.Mesh(new T.PlaneGeometry(p.w, p.h), new T.MeshBasicMaterial({color: 0xe9e5da}));
      m.position.set(p.u + nu * 0.058, y, p.v + nv * 0.058); m.rotation.y = yaw; m.userData = {gallery: 1, idx, loaded: false, loading: false, p}; grp.add(m); artMeshes.push(m);
      // museum label slot (texture made on demand)
      const lb = new T.Mesh(new T.PlaneGeometry(0.9, 0.34), new T.MeshBasicMaterial({color: 0xf4f1ea}));
      const along = Math.abs(nu) > 0.5, lo = y - p.h / 2 - 0.27;
      lb.position.set(p.u + nu * 0.035, lo, p.v + nv * 0.035); lb.rotation.y = yaw; lb.userData = {gallery: 1}; grp.add(lb); m.userData.label = lb;
    });

    /* track lights: a small spot at the ceiling beside every other work, aimed at the wall */
    hung.forEach((p, i) => {
      if (i % 2) return; const nu = p.nu, nv = p.nv, lu = p.u + nu * 0.9, lv = p.v + nv * 0.9;
      K.box(lu - 0.02, lu + 0.02, WH - 0.12, WH, lv - 0.02, lv + 0.02, RAIL);
      K.g(new T.CylinderGeometry(0.05, 0.07, 0.17, 8), 0x1d1d20, lu - nu * 0.05, WH - 0.2, lv - nv * 0.05, nv * 0.5, 0, -nu * 0.5);
      K.g(new T.SphereGeometry(0.045, 6, 4), 0xfff1c4, lu - nu * 0.13, WH - 0.27, lv - nv * 0.13);
    });

    /* benches */
    const bench = (u, v, alongU) => { const L = 1.9, D = 0.5;
      if (alongU) { K.box(u - L / 2, u + L / 2, 0.42, 0.49, v - D / 2, v + D / 2, WOOD); K.box(u - L / 2 + 0.1, u - L / 2 + 0.16, 0, 0.42, v - D / 2 + 0.05, v + D / 2 - 0.05, DARK); K.box(u + L / 2 - 0.16, u + L / 2 - 0.1, 0, 0.42, v - D / 2 + 0.05, v + D / 2 - 0.05, DARK); }
      else { K.box(u - D / 2, u + D / 2, 0.42, 0.49, v - L / 2, v + L / 2, WOOD); K.box(u - D / 2 + 0.05, u + D / 2 - 0.05, 0, 0.42, v - L / 2 + 0.1, v - L / 2 + 0.16, DARK); K.box(u - D / 2 + 0.05, u + D / 2 - 0.05, 0, 0.42, v + L / 2 - 0.16, v + L / 2 - 0.1, DARK); } };
    for (const u of [-24, -16, -8, 0, 8]) bench(u, 6, false);
    for (const u of [-16, -4, 8]) bench(u, 17.5, true);
    bench(18, -10, false); bench(18, 12, false); bench(-16, -16, true); bench(2, -16, true);

    const shell = new T.Mesh(K.build(), new T.MeshBasicMaterial({vertexColors: true})); shell.name = 'gallery-shell'; grp.add(shell);

    /* signs and plaques */
    const sgn = (mesh, u, y, v, rotY) => { mesh.position.set(u, y, v); mesh.rotation.y = rotY; grp.add(mesh); return mesh; };
    sgn(plate(T, [{t: 'FOWLING POND', size: 46, bold: true, color: '#c9a24a'}, {t: 'ART GALLERY', size: 34, color: '#f2ead2'}], 9, 1.0, {bg: '#1f2a44', line: '#c9a24a'}), PU1 + 0.03, 6.65, 0, Math.PI / 2);
    const front = sgn(plate(T, [{t: 'Welcome', size: 40, bold: true}, {t: 'Fowling Pond Art Gallery', size: 26}, {t: 'Josh Freeman: ' + mine.length + ' paintings, hung in the order of the', size: 17}, {t: 'gallery on joshfreeman.org. Walk west into the main hall.', size: 17},
      {t: 'Guest artists are in the north wing, through the first door on your right.', size: 17}], 5.2, 2.3), 12.23, 2.1, 9.3, Math.PI / 2);
    sgn(plate(T, [{t: 'JOSH FREEMAN', size: 30, bold: true}, {t: 'Paintings, 2014 to 2026', size: 22}, {t: '(main hall, west)', size: 17, color: '#6b6258'}], 3.2, 1.0), 12.23, 3.88, 0, Math.PI / 2);
    sgn(plate(T, [{t: 'GUEST ARTISTS', size: 30, bold: true}, {t: 'north wing, this way', size: 20}], 3.2, 0.9), 12.23, 3.88, -15, Math.PI / 2);
    // above the hall's north-wall opening, and the guest wing's wall placard
    sgn(plate(T, [{t: 'GUEST ARTISTS', size: 34, bold: true, color: '#c9a24a'}], 3.6, 0.7, {bg: '#1f2a44'}), -6.5, 3.88, -9.77, 0);
    sgn(plate(T, [{t: 'GUEST ARTISTS', size: 54, bold: true, color: '#c9a24a'}, {t: 'Art by other artists will hang in this wing.', size: 26, color: '#f2ead2'}, {t: 'Every work carries a credit label with the artist\'s name,', size: 24, color: '#f2ead2'},
      {t: 'and is shown only with the artist\'s consent.', size: 24, color: '#f2ead2'}, {t: 'Coming soon.', size: 24, bold: true, color: '#c9a24a'}], 7.2, 2.6, {bg: '#1f2a44', line: '#c9a24a'}), -8, 2.2, -21.76, 0);

    W3D.root.add(grp); site = grp;
    ART = artMeshes; stats = {hung: hungHall.length, guest: hungGuest.length, total: mine.length, maxH: hungHall.length ? Math.max.apply(null, hungHall.map(p => p.h)) : 0};
    // public site: no keep-out needed (not a private zone)
    W3D.keepOut = W3D.keepOut || []; W3D.keepOut.push({x: X(8), z: Z(0), r: 46, name: 'the Art Gallery'});
    clearTrees(T); setTimeout(() => clearTrees(T), 3000); setTimeout(() => clearTrees(T), 9000); setTimeout(() => clearTrees(T), 20000);
    wireMenus(); wireSpots(); startStreaming(T);
    console.log('gallery: built at', CX, GY.toFixed(1), CZ, 'works hung', stats.hung, '/', stats.total, 'guest', stats.guest);
  }

  /* woodland trees inside the lot (building + forecourt) are scaled to zero; fpreal.js re-syncs its photo trees from these source meshes */
  function clearTrees(T) {
    const x0 = X(U0 - 5), x1 = X(U1 + 26), z0 = Z(V0 - 5), z1 = Z(V1 + 5), m4 = new T.Matrix4(), p = new T.Vector3(), zero = new T.Matrix4().makeScale(0, 0, 0); let n = 0;
    W3D.root.traverse(o => { if (!o.isInstancedMesh || !/^(trees|trees-pitchpine|trees-pitchpine-trunk|trees-scruboak|trees-bluestem|trees-swale-rush|trees-checkdam|shore-pine|shore-pine2|shore-crowns|shore-trunks|palais-trees)$/.test(o.name)) return; let ch = 0;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) { o.setMatrixAt(i, zero); ch++; } }
      if (ch) { o.instanceMatrix.needsUpdate = true; n += ch; } });
    return n;
  }

  /* ---------- lazy texture streaming by distance ---------- */
  function startStreaming(T) {
    const camEl = document.querySelector('[camera]'), wp = new T.Vector3(), loader = new T.TextureLoader(); loader.crossOrigin = 'anonymous';
    let busy = 0; const LOAD = 20, DROP = 42;
    function labelTex(p) {
      const it = p.it, c = cnv(512, 194), x = c.getContext('2d'); x.fillStyle = '#f6f3ec'; x.fillRect(0, 0, 512, 194); x.strokeStyle = '#b8975a'; x.lineWidth = 4; x.strokeRect(4, 4, 504, 186);
      const fit = (txt, font, max) => { x.font = font; let t = txt; while (x.measureText(t).width > max && t.length > 4) t = t.slice(0, -2); return t === txt ? t : t.replace(/\s+$/, '') + '…'; };
      x.textAlign = 'left'; x.textBaseline = 'top'; x.fillStyle = '#1d1b18';
      let ts = 50; x.font = '700 ' + ts + 'px Georgia, serif'; while (x.measureText(it.t).width > 470 && ts > 30) { ts -= 2; x.font = '700 ' + ts + 'px Georgia, serif'; }
      const lines = [[it.t, '700 ' + ts + 'px Georgia, serif', '#1d1b18'], [it.artist || it.credit || '', 'italic 34px Georgia, serif', '#3a352e'], [[it.m, it.y].filter(Boolean).join(', '), '32px Georgia, serif', '#5a4f43']];
      if (it.key === 'g') lines.push(['Shown with the artist\'s permission', '24px Georgia, serif', '#7a6f60']);
      let y = 14; lines.forEach(l => { if (!l[0]) return; x.font = l[1]; x.fillStyle = l[2]; x.fillText(fit(l[0], l[1], 470), 20, y); y += parseInt(l[1].match(/(\d+)px/)[1], 10) * 1.22; });
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
    }
    function load(m) {
      const d = m.userData; d.loading = true; busy++;
      loader.load(BASE + 'img/' + d.p.it.f, tex => {
        busy--; if (!site) { tex.dispose(); return; }
        tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = LITE ? 2 : 4; m.material.map = tex; m.material.color.set(0xffffff); m.material.needsUpdate = true;
        const lb = d.label; lb.material.map = labelTex(d.p); lb.material.color.set(0xffffff); lb.material.needsUpdate = true; d.loaded = true; d.loading = false; loaded++;
      }, undefined, () => { busy--; d.loading = false; d.failed = (d.failed || 0) + 1; });
    }
    function unload(m) {
      const d = m.userData, lb = d.label; if (m.material.map) { m.material.map.dispose(); m.material.map = null; m.material.color.set(0xe9e5da); m.material.needsUpdate = true; }
      if (lb.material.map) { lb.material.map.dispose(); lb.material.map = null; lb.material.color.set(0xf4f1ea); lb.material.needsUpdate = true; } d.loaded = false; loaded--;
    }
    setInterval(() => {
      if (!site || !camEl || !camEl.object3D) return; camEl.object3D.getWorldPosition(wp);
      const dg = Math.hypot(wp.x - CX, wp.z - CZ); site.visible = dg < 520; if (!site.visible) { for (const m of ART) if (m.userData.loaded) unload(m); return; }
      const cand = [];
      for (const m of ART) { const d = m.userData; const dd = Math.hypot(wp.x - (CX + d.p.u), wp.z - (CZ + d.p.v));
        if (d.loaded) { if (dd > DROP) unload(m); } else if (!d.loading && dd < LOAD && (d.failed || 0) < 3 && Math.abs(wp.y - GY) < 9) cand.push([dd, m]); }
      cand.sort((a, b) => a[0] - b[0]); for (const [, m] of cand) { if (busy >= 3) break; load(m); }
    }, 300);
  }

  /* ---------- spots + menus ---------- */
  function wireSpots() {
    const at = (u, v, yaw, msg) => () => { if (!site) return setTimeout(() => at(u, v, yaw, msg)(), 300); const inside = u < U1 - 1; W3D.teleportTo(X(u), inside ? GY + 0.05 : undefined, Z(v), yaw); hud(msg); };
    W3D.spots = W3D.spots || {};
    W3D.spots.gallery = at(U1 + 19, 0, 90, 'Fowling Pond Art Gallery: front steps');
    W3D.spots['gallery-inside'] = at(18, 0, 90, 'Art Gallery: foyer. Walk west into the main hall');
    W3D.spots['gallery-guests'] = at(-8, -13.5, 0, 'Art Gallery: Guest artists wing');
  }
  function wireMenus() {
    const enter = ev => { if (ev) ev.preventDefault(); if (typeof window.goWorld === 'function') window.goWorld('gallery'); else if (W3D.spots.gallery) W3D.spots.gallery(); };
    const pond = document.querySelector('#gs-pond .jf-body') || document.getElementById('go-far') || document.getElementById('ui');
    if (pond && !document.getElementById('gallerylink')) {
      const b = document.createElement('button'); b.id = 'gallerylink'; b.type = 'button'; b.textContent = 'Art Gallery'; b.addEventListener('click', enter); pond.appendChild(b);
      const home = () => { const body = document.querySelector('#gs-pond .jf-body'); if (body && b.parentNode !== body) body.appendChild(b); };
      setTimeout(home, 800); setTimeout(home, 2500);
    }
    const bar = document.getElementById('vrbar');
    if (bar && !document.getElementById('jfv-gallery')) {
      const p = document.createElement('a-plane'); p.id = 'jfv-gallery'; p.className = 'btn'; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#FFD700');
      const t = document.createElement('a-text'); t.setAttribute('value', 'Art Gallery'); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005');
      p.appendChild(t); p.addEventListener('click', enter); bar.appendChild(p);
    }
  }

  /* ?spot=gallery (and aliases) when the page is opened with it: the page lands on the terrace first, then we step in */
  function arrive() {
    const sp = ALIASES[(QS.get('spot') || '').toLowerCase()]; if (!sp) return;
    const go = () => { if (!site || !window.W3D_READY) return setTimeout(go, 300); setTimeout(() => W3D.spots[sp] && W3D.spots[sp](), 700); };
    go();
  }

  function start() {
    if (!W3D.root || !W3D.terrainH) return setTimeout(start, 400);
    fetch(BASE + 'art.json?v=2').then(r => r.json()).then(d => { try { build(d); } catch (e) { console.error('gallery build', e && e.stack || e); } }).catch(e => console.error('gallery art.json', e));
  }
  (function attach() {
    const sc = document.querySelector('a-scene'); if (!sc) return setTimeout(attach, 300);
    if (window.W3D_READY) start(); else { const iv = setInterval(() => { if (window.W3D_READY) { clearInterval(iv); start(); } }, 400); setTimeout(() => clearInterval(iv), 180000); }
    wireSpots(); arrive();
  })();

  window.FP_GALLERY = {go: () => W3D.spots.gallery && W3D.spots.gallery(), built: () => !!site, origin: {x: CX, z: CZ}, gy: () => GY, stats: () => Object.assign({loaded}, stats), art: () => ART, spots: ['gallery', 'gallery-inside', 'gallery-guests']};
})();
