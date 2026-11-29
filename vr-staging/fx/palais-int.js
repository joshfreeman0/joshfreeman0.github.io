/* Palais de l'Étang du Roi - interior: rooms, partitions, floors, ceilings, windows, stairs, ballroom, bank, family wing rooms. Staging only.
   Rooms are declared as rectangles in plan coordinates (a = forward from the back wall, b = across); partitions are derived from shared
   edges, doors are declared as room pairs. Interiors are one merged group per palace, hidden unless you are at the palace. */
(function () {
  'use strict';
  const P = window.FP_PALAIS; if (!P || !P.register) return;
  const W3D = window.W3D = window.W3D || {}, LITE = !!window.JFVR_LITE, {X, Z, Y0} = P;
  const F = [0.3, 8.6, 19.2], C = [8.0, 18.6, 24.6], WT = 1.4, PT = 0.5, GO = 0xd9b24c, CR = 0xf3ecd8;
  const R = (K, key, col, a0, a1, b0, b1, y0, y1) => K.wbox(key, col, X(Math.max(a0, a1)), X(Math.min(a0, a1)), Y0 + y0, Y0 + y1, Z(Math.min(b0, b1)), Z(Math.max(b0, b1)));
  const COL = (a0, a1, b0, b1, y0, y1) => P.wall(X(a1), X(a0), Z(b0), Z(b1), Y0 + y0, Y0 + y1);
  const rooms = [], byId = {}, doors = [];
  function room(id, name, lv, a0, a1, b0, b1, type, o) { const r = Object.assign({id, name, lv, a0, a1, b0, b1, type, floor: 'parquet', wall: 'cream', ceil: 'paint', priv: false}, o || {}); rooms.push(r); byId[id] = r; return r; }
  const door = (A, B, w, h, at, o) => doors.push(Object.assign({A, B, w: w || 3.2, h: h || 4.4, at}, o || {}));
  const rn = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  /* ============================== room table ============================== */
  const AL = [1.4, 7.25, 36.75, 46.6], WN = 26.6, FWE = 118.6;
  // ---- level 0, public main block
  room('gal0', "Galerie du Jardin", 0, 1.4, 7.25, -58.6, 58.6, 'gal', {floor: 'marbled', wall: 'sage'});
  room('ball', "Grand salon de bal (la Rotonde)", 0, 7.25, 36.75, -14.75, 14.75, 'ball', {floor: 'parquet', wall: 'cream', dome: true});
  room('vest', "Vestibule d'honneur", 0, 36.75, 46.6, -30, 30, 'vest', {floor: 'checker', wall: 'cream'});
  room('stN', "Escalier d'honneur (nord)", 0, 7.25, 36.75, -44, -14.75, 'hall', {floor: 'marble', wall: 'cream', stair: 'N'});
  room('stS', "Escalier d'honneur (sud)", 0, 7.25, 36.75, 14.75, 44, 'hall', {floor: 'marble', wall: 'cream', stair: 'S'});
  room('salN', "Salon de la Paix", 0, 7.25, 36.75, -58.6, -44, 'salon', {wall: 'blue'});
  room('salS', "Salon de la Guerre", 0, 7.25, 36.75, 44, 58.6, 'salon', {wall: 'rose'});
  room('gdN', "Salle des Gardes (nord)", 0, 36.75, 46.6, -58.6, -30, 'guard', {floor: 'marble', wall: 'stone'});
  room('gdS', "Salle des Gardes (sud)", 0, 36.75, 46.6, 30, 58.6, 'guard', {floor: 'marble', wall: 'stone'});
  // ---- level 0, north wing: Bank of the United States + dining + games
  room('bank', "Bank of the United States - Banking Hall", 0, 1.4, WN, -97.4, -58.6, 'bank', {floor: 'checker', wall: 'cream', h2: true, ceil: 'coffer'});
  room('vault', "Bank of the United States - Vault Chamber", 0, 1.4, WN, -112, -97.4, 'vault', {floor: 'concrete', wall: 'concrete', ceil: 'plain'});
  room('bkoff', "Bank - Directeur's Office", 0, 1.4, WN, -126.6, -112, 'study', {wall: 'green'});
  room('dine', "Salle à manger", 0, WN, 72, -118.6, -97.4, 'dining', {wall: 'rose'});
  room('games', "Salon de jeux", 0, 72, FWE, -118.6, -97.4, 'salon', {wall: 'green'});
  // ---- level 0, south wing: PRIVATE family wing
  room('famH', "Vestibule de la famille", 0, 1.4, WN, 58.6, 82, 'vest', {floor: 'marble', priv: true, wall: 'cream'});
  room('famS', "Salon de famille", 0, 1.4, WN, 82, 97.4, 'salon', {priv: true, wall: 'sage'});
  room('kit', "Cuisine de la famille", 0, 1.4, WN, 97.4, 112, 'kitchen', {floor: 'brick', priv: true, wall: 'cream', ceil: 'plain'});
  room('nurs', "Crèche & salle d'étude des enfants", 0, 1.4, WN, 112, 126.6, 'kids', {priv: true, wall: 'ochre'});
  room('cS0', "Corridor des appartements (rez-de-chaussée)", 0, WN, FWE, 97.4, 102, 'corr', {priv: true, floor: 'marble'});
  for (let k = 0; k < 8; k++) room('apt' + (k + 1), "Appartement de l'Épouse " + roman(k + 1), 0, WN + 11.5 * k, WN + 11.5 * (k + 1), 102, 118.6, 'apt', {priv: true, wall: ['rose', 'sage', 'blue', 'cream'][k % 4]});
  // ---- level 1
  room('gal1', "Galerie des Glaces", 1, 1.4, 7.25, -58.6, 58.6, 'gal', {floor: 'parquet', wall: 'cream', mirrors: true});
  room('hrc', "Salon d'Hercule", 1, 36.75, 46.6, -30, 30, 'salon', {wall: 'rose', tall: true});
  room('mars', "Salon de Mars", 1, 36.75, 46.6, -58.6, -30, 'salon', {wall: 'red'});
  room('venus', "Salon de Vénus", 1, 36.75, 46.6, 30, 58.6, 'salon', {wall: 'blue'});
  room('king', "Chambre du Roi", 1, 7.25, 36.75, -58.6, -44, 'bed', {wall: 'blue', big: true});
  room('cab', "Cabinet d'étude du Roi", 1, 7.25, 36.75, 44, 58.6, 'study', {wall: 'green'});
  room('stN1', "Escalier d'honneur - palier nord", 1, 7.25, 36.75, -44, -14.75, 'hall', {floor: 'marble', stair: 'N', holes: [[10.25, 34.75, -33, -26]]});
  room('stS1', "Escalier d'honneur - palier sud", 1, 7.25, 36.75, 14.75, 44, 'hall', {floor: 'marble', stair: 'S', holes: [[10.25, 34.75, 26, 33]]});
  const gs = [['gN', 7.25, 36.75, -14.75, -12.55, 'b1'], ['gS', 7.25, 36.75, 12.55, 14.75, 'b0'], ['gW', 7.25, 9.45, -12.55, 12.55, 'a1'], ['gE', 34.55, 36.75, -12.55, 12.55, 'a0']];
  for (let lv = 1; lv <= 2; lv++) gs.forEach(([id, a0, a1, b0, b1, rail]) => room(id + lv, "Galerie de la Rotonde", lv, a0, a1, b0, b1, 'strip', {floor: 'marble', rail: [rail], wall: 'cream'}));
  room('lib', "Bibliothèque du Roi", 1, 1.4, WN, -126.6, -97.4, 'lib', {wall: 'wood'});
  room('batl', "Galerie des Batailles", 1, WN, FWE, -118.6, -97.4, 'gal', {wall: 'cream', paint: true});
  room('josh', "Suite de Josh - salon", 1, 1.4, WN, 58.6, 78, 'suite', {priv: true, wall: 'blue', big: true});
  room('joshB', "Suite de Josh - chambre", 1, 1.4, WN, 78, 97.4, 'bed', {priv: true, wall: 'rose', big: true});
  for (let k = 0; k < 4; k++) room('kid' + (k + 1), "Chambre d'enfants " + (k + 1), 1, 1.4, WN, 97.4 + 7.3 * k, 97.4 + 7.3 * (k + 1), 'kids', {priv: true, wall: ['ochre', 'sage', 'rose', 'blue'][k]});
  room('cS1', "Corridor des appartements (étage)", 1, WN, FWE, 97.4, 102, 'corr', {priv: true, floor: 'marble'});
  for (let k = 0; k < 8; k++) room('apt' + (k + 9), "Appartement de l'Épouse " + roman(k + 9), 1, WN + 11.5 * k, WN + 11.5 * (k + 1), 102, 118.6, 'apt', {priv: true, wall: ['blue', 'cream', 'rose', 'sage'][k % 4]});
  // ---- level 2 (attic bedrooms)
  room('stN2', "Escalier d'honneur - galerie nord", 2, 7.25, 36.75, -44, -14.75, 'hall', {floor: 'marble', stair: 'N', holes: [[10.25, 34.75, -33, -26]]});
  room('stS2', "Escalier d'honneur - galerie sud", 2, 7.25, 36.75, 14.75, 44, 'hall', {floor: 'marble', stair: 'S', holes: [[10.25, 34.75, 26, 33]]});
  room('gal2', "Galerie haute", 2, 1.4, 7.25, -58.6, 58.6, 'gal', {floor: 'parquet', wall: 'cream'});
  [-58.6, -30, 0, 30].forEach((b, k) => room('gb' + k, "Chambre d'hôte " + (k + 1), 2, 36.75, 46.6, b, b + (k === 1 || k === 2 ? 30 : 28.6), 'bed', {wall: ['blue', 'sage', 'rose', 'cream'][k]}));
  [-126.6, -112, -97.4].forEach((b, k) => room('gw' + k, "Chambre d'hôte (aile nord) " + (k + 1), 2, 1.4, WN, b, b + (k === 0 ? 14.6 : (k === 1 ? 14.6 : 38.8)), 'bed', {wall: ['rose', 'blue', 'sage'][k]}));
  for (let k = 0; k < 6; k++) room('gf' + k, "Chambre d'hôte (aile des gardes) " + (k + 1), 2, WN + k * 15.33, WN + (k + 1) * 15.33, -118.6, -97.4, 'bed', {wall: ['cream', 'blue', 'rose', 'sage', 'blue', 'rose'][k]});
  for (let k = 0; k < 4; k++) room('kk' + k, "Chambre d'enfants (mansarde) " + (k + 5), 2, 1.4, WN, 58.6 + 17 * k, k === 3 ? 126.6 : 58.6 + 17 * (k + 1), 'kids', {priv: true, wall: ['ochre', 'sage', 'rose', 'blue'][k]});
  function roman(n) { const m = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of m) while (n >= v) { s += r; n -= v; } return s; }
  // ---- doors (by room pair; the opening is centred on the shared wall unless 'at' (b or a) is given)
  const D = (A, B, w, h, at) => door(A, B, w, h, at);
  D('gal0', 'ball', 6, 7, 0); D('gal0', 'stN', 4, 4.8, -29.4); D('gal0', 'stS', 4, 4.8, 29.4); D('gal0', 'salN', 3.4, 4.6); D('gal0', 'salS', 3.4, 4.6);
  D('ball', 'vest', 9, 7.4, 0); D('ball', 'stN', 5, 5.2); D('ball', 'stS', 5, 5.2);
  D('vest', 'gdN', 4, 4.8, -44); D('vest', 'gdS', 4, 4.8, 44); D('stN', 'salN', 4, 4.8); D('stS', 'salS', 4, 4.8); D('stN', 'gdN', 3.4, 4.6, -37); D('stS', 'gdS', 3.4, 4.6, 37);
  D('salN', 'gdN', 3.4, 4.6); D('salS', 'gdS', 3.4, 4.6);
  D('bank', 'vault', 4.4, 4.4, null); D('vault', 'bkoff', 3, 4.2, 14); D('bank', 'dine', 3.2, 4.4, -102); D('bkoff', 'dine', 3.2, 4.4, -118);
  D('vault', 'dine', 3.2, 4.2, -104); D('dine', 'games', 4, 4.8, -108);
  D('gal0', 'bank', 3.6, 4.6, -58.6);   // placeholder, pair has no shared wall; ignored
  D('famH', 'famS', 4, 4.8); D('famS', 'kit', 3.4, 4.6, 12); D('kit', 'nurs', 3, 4.4, 12); D('kit', 'cS0', 3, 4.4, 100); D('famS', 'nurs', 3, 4.4, 4);
  for (let k = 0; k < 8; k++) D('cS0', 'apt' + (k + 1), 2.6, 4.2);
  D('gal1', 'hrc', 3.6, 5, 0); D('gal1', 'king', 3.4, 4.8); D('gal1', 'cab', 3.4, 4.8); D('hrc', 'mars', 3.6, 5.4, -44); D('hrc', 'venus', 3.6, 5.4, 44);
  D('stN1', 'king', 4, 5); D('stS1', 'cab', 4, 5); D('stN1', 'mars', 3.4, 4.8, -37); D('stS1', 'venus', 3.4, 4.8, 37); D('gal1', 'stN1', 4, 4.8, -29.4); D('gal1', 'stS1', 4, 4.8, 29.4);
  D('gN1', 'stN1', 5, 5); D('gS1', 'stS1', 5, 5); D('gW1', 'gN1', 3, 4.4); D('gW1', 'gS1', 3, 4.4); D('gE1', 'gN1', 3, 4.4); D('gE1', 'gS1', 3, 4.4); D('gal1', 'gW1', 4, 5, 0); D('hrc', 'gE1', 4, 5, 0);
  D('lib', 'batl', 4, 5, -108); D('josh', 'joshB', 4, 4.8); D('josh', 'gal1', 4, 4.8, null); D('josh', 'kid1', 3, 4.4, 14); D('joshB', 'kid1', 3, 4.4, 14); D('cS1', 'josh', 2.8, 4.4, 100);
  for (let k = 0; k < 3; k++) D('kid' + (k + 1), 'kid' + (k + 2), 2.6, 4.2);
  D('kid3', 'cS1', 2.6, 4.2, 100); for (let k = 0; k < 8; k++) D('cS1', 'apt' + (k + 9), 2.6, 4.2);
  D('stN2', 'gb0', 3.4, 4.6, -37); D('stS2', 'gb3', 3.4, 4.6, 37); D('gal2', 'stN2', 4, 4.8, -29.4); D('gal2', 'stS2', 4, 4.8, 29.4); D('gN2', 'stN2', 5, 5); D('gS2', 'stS2', 5, 5);
  D('gW2', 'gN2', 3, 4.4); D('gW2', 'gS2', 3, 4.4); D('gE2', 'gN2', 3, 4.4); D('gE2', 'gS2', 3, 4.4); D('gal2', 'gW2', 4, 5, 0); D('stN2', 'gb1', 3.4, 4.6, -37); D('stS2', 'gb2', 3.4, 4.6, 37);
  D('gb1', 'gb2', 3, 4.4); D('gb0', 'gb1', 3, 4.4); D('gb2', 'gb3', 3, 4.4);

  /* ============================== geometry helpers ============================== */
  function slabs(r, holes) { const out = []; (function rec(r, hs) { hs = hs.filter(h => h[0] < r[1] - 0.001 && h[1] > r[0] + 0.001 && h[2] < r[3] - 0.001 && h[3] > r[2] + 0.001);
      if (!hs.length) { if (r[1] - r[0] > 0.02 && r[3] - r[2] > 0.02) out.push(r); return; } const h = hs[0], c = [Math.max(h[0], r[0]), Math.min(h[1], r[1]), Math.max(h[2], r[2]), Math.min(h[3], r[3])];
      rec([r[0], c[0], r[2], r[3]], hs); rec([c[1], r[1], r[2], r[3]], hs); rec([c[0], c[1], r[2], c[2]], hs); rec([c[0], c[1], c[3], r[3]], hs); })(r, holes || []); return out; }
  const EXT = []; // exterior inner faces: {ax, c, u0, u1}
  function extList() { if (EXT.length) return EXT; (P.EDGES || []).forEach(e => { let [ax, c, r0, r1, s] = e; if (ax === 'b') { if (r0 === 28) r0 = 26.6; if (r1 === 28 && r0 === 0) r1 = 28; } EXT.push({ax, c: c - s * WT, u0: r0, u1: r1}); }); return EXT; }
  const sides = r => [{ax: 'a', c: r.a0, u0: r.b0, u1: r.b1, k: 'a0', n: 1}, {ax: 'a', c: r.a1, u0: r.b0, u1: r.b1, k: 'a1', n: -1}, {ax: 'b', c: r.b0, u0: r.a0, u1: r.a1, k: 'b0', n: 1}, {ax: 'b', c: r.b1, u0: r.a0, u1: r.a1, k: 'b1', n: -1}];
  const top = r => r.h2 ? C[r.lv + 1] : C[r.lv];
  function subtractExt(sd) { let segs = [[sd.u0, sd.u1]]; const ex = [];
    extList().forEach(e => { if (e.ax !== sd.ax || Math.abs(e.c - sd.c) > 0.07) return; ex.push([e.u0, e.u1]); const nx = []; segs.forEach(([a, b]) => { if (e.u1 <= a || e.u0 >= b) { nx.push([a, b]); return; } if (e.u0 > a) nx.push([a, e.u0]); if (e.u1 < b) nx.push([e.u1, b]); }); segs = nx; });
    return {segs: segs.filter(s => s[1] - s[0] > 0.05), ex}; }
  function room_at(lv, a, b) { for (const r of rooms) if (r.lv === lv && a > r.a0 - 0.01 && a < r.a1 + 0.01 && b > r.b0 - 0.01 && b < r.b1 + 0.01 && r.type !== 'strip') return r; for (const r of rooms) if (r.lv === lv && a > r.a0 - 0.01 && a < r.a1 + 0.01 && b > r.b0 - 0.01 && b < r.b1 + 0.01) return r; return null; }
  P.roomAt = room_at; P.rooms = rooms;

  /* ============================== decor primitives (plan coordinates) ============================== */
  function chand(K, a, b, yTop, sc) { sc = sc || 1; yTop += Y0; const x = X(a), z = Z(b); K.cyl('gold', GO, x, yTop - 0.9 * sc, z, 0.05, 0.05, 1.8 * sc, 5); K.add('gold', new THREE.TorusGeometry(0.9 * sc, 0.06 * sc, 5, 14), GO, x, yTop - 1.9 * sc, z, Math.PI / 2, 0, 0);
    K.add('gold', new THREE.TorusGeometry(0.5 * sc, 0.05 * sc, 5, 10), GO, x, yTop - 1.5 * sc, z, Math.PI / 2, 0, 0); K.cyl('gold', GO, x, yTop - 2.1 * sc, z, 0.02, 0.22 * sc, 0.5 * sc, 6);
    for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283; K.box('light', 0xffffff, x + Math.cos(an) * 0.9 * sc, yTop - 1.75 * sc, z + Math.sin(an) * 0.9 * sc, 0.14 * sc, 0.28 * sc, 0.14 * sc); } }
  function column(K, a, b, y0, y1, r, key) { y0 += Y0; y1 += Y0; const x = X(a), z = Z(b); K.cyl('stone', 0xf4efe2, x, y0 + 0.2, z, r * 1.35, r * 1.4, 0.4, 10); K.cyl(key || 'marble', 0xffffff, x, (y0 + y1) / 2, z, r * 0.88, r, y1 - y0 - 0.9, 14); K.box('gold', GO, x, y1 - 0.32, z, r * 2.5, 0.28, r * 2.5); K.cyl('gold', GO, x, y1 - 0.62, z, r * 1.5, r * 0.9, 0.4, 10); }
  function frame(K, side, u, y0, y1, w, key, col) { // gold frame + panel on a wall side; side = {ax,c,n,off}
    const off = side.off, c = side.c + side.n * off, t = 0.07, k = side.ax === 'a'; const bx = (uu0, uu1, yy0, yy1, k2, col2) => { if (k) K.wbox(k2, col2, X(c + t), X(c - t), Y0 + yy0, Y0 + yy1, Z(uu0), Z(uu1)); else K.wbox(k2, col2, X(uu1), X(uu0), Y0 + yy0, Y0 + yy1, Z(c - t), Z(c + t)); };
    bx(u - w / 2, u + w / 2, y0, y1, key || 'mirror', col || 0xffffff); const e = 0.16; bx(u - w / 2 - e, u - w / 2, y0 - e, y1 + e, 'gold', GO); bx(u + w / 2, u + w / 2 + e, y0 - e, y1 + e, 'gold', GO); bx(u - w / 2, u + w / 2, y1, y1 + e, 'gold', GO); bx(u - w / 2, u + w / 2, y0 - e, y0, 'gold', GO); }
  const PAINT = ['rose', 'blue', 'sage', 'ochre', 'green', 'red'];
  function wallFrames(K, r, o) { o = o || {}; const y0 = F[r.lv] + (o.low || 1.4), y1 = F[r.lv] + (o.hi || (C[r.lv] - F[r.lv]) * 0.7), step = o.step || 4.2; let n = 0;
    sides(r).forEach(sd => { if (r.rail && r.rail.indexOf(sd.k) >= 0) return; const L = sd.u1 - sd.u0, cnt = Math.floor(L / step); if (cnt < 1) return; const ex = subtractExt(sd).ex.length > 0; const side = {ax: sd.ax, c: sd.c, n: sd.n, off: ex ? 0.12 : 0.32};
      const dl = doors.filter(d => d.lv === r.lv && d.ax === sd.ax && Math.abs(d.c - sd.c) < 0.05);
      for (let i = 0; i < cnt; i++) { const u = sd.u0 + (i + 0.5) * L / cnt; if (dl.some(d => Math.abs(d.at - u) < d.w / 2 + 1.4)) continue; if (ex && P.bayList && P.bayList.some(by => by.ax === sd.ax && Math.abs(by.c - (sd.ax === 'a' ? sd.c + (sd.n > 0 ? WT : -WT) * 0 : sd.c)) < 3 && Math.abs(by.u - u) < 2.2)) continue;
        frame(K, side, u, y0, y1, Math.min(2.6, L / cnt - 1.2), o.mirror ? 'mirror' : (o.paint || PAINT[(n++ + (r.lv * 3)) % PAINT.length]), o.mirror ? 0xffffff : 0xffffff); } }); }
  function cornice(K, r) { const y = top(r), a0 = r.a0, a1 = r.a1, b0 = r.b0, b1 = r.b1, t = 0.25; R(K, 'gold', GO, a0, a1, b0, b0 + t, y - 0.35, y); R(K, 'gold', GO, a0, a1, b1 - t, b1, y - 0.35, y); R(K, 'gold', GO, a0, a0 + t, b0, b1, y - 0.35, y); R(K, 'gold', GO, a1 - t, a1, b0, b1, y - 0.35, y);
    const f = F[r.lv]; R(K, 'gold', GO, a0, a1, b0, b0 + 0.12, f, f + 0.4); R(K, 'gold', GO, a0, a1, b1 - 0.12, b1, f, f + 0.4); R(K, 'gold', GO, a0, a0 + 0.12, b0, b1, f, f + 0.4); R(K, 'gold', GO, a1 - 0.12, a1, b0, b1, f, f + 0.4); }
  function rug(K, a0, a1, b0, b1, y, key, col) { R(K, key || 'red', col || 0xffffff, a0, a1, b0, b1, y, y + 0.03); R(K, 'gold', GO, a0 + 0.3, a1 - 0.3, b0 + 0.3, b0 + 0.38, y + 0.03, y + 0.05); R(K, 'gold', GO, a0 + 0.3, a1 - 0.3, b1 - 0.38, b1 - 0.3, y + 0.03, y + 0.05); }
  function table(K, a, b, l, w, h, key, along) { const a0 = a - (along === 'a' ? l : w) / 2, a1 = a + (along === 'a' ? l : w) / 2, b0 = b - (along === 'a' ? w : l) / 2, b1 = b + (along === 'a' ? w : l) / 2; return {a0, a1, b0, b1, y: h, key, draw(K, y) { R(K, key || 'wood', 0xffffff, a0, a1, b0, b1, y + h - 0.12, y + h); [[a0 + 0.2, b0 + 0.2], [a1 - 0.3, b0 + 0.2], [a0 + 0.2, b1 - 0.3], [a1 - 0.3, b1 - 0.3]].forEach(([x, z]) => R(K, 'wood', 0xffffff, x, x + 0.1, z, z + 0.1, y, y + h - 0.12)); }}; }
  function chair(K, a, b, y, dirA, dirB, col) { R(K, 'wood', 0xffffff, a - 0.25, a + 0.25, b - 0.25, b + 0.25, y + 0.42, y + 0.5); R(K, 'red', col || 0xffffff, a - 0.22, a + 0.22, b - 0.22, b + 0.22, y + 0.5, y + 0.56); R(K, 'wood', 0xffffff, a - 0.25 + (dirA > 0 ? 0.42 : 0), a + 0.25 - (dirA < 0 ? 0.42 : 0), b - 0.25 + (dirB > 0 ? 0.42 : 0), b + 0.25 - (dirB < 0 ? 0.42 : 0), y + 0.5, y + 1.15);
    [[-0.22, -0.22], [0.2, -0.22], [-0.22, 0.2], [0.2, 0.2]].forEach(([da, db]) => R(K, 'wood', 0xffffff, a + da, a + da + 0.05, b + db, b + db + 0.05, y, y + 0.42)); }
  function sofa(K, a, b, l, y, alongA, back) { const w = 0.9; const a0 = a - (alongA ? l : w) / 2, a1 = a + (alongA ? l : w) / 2, b0 = b - (alongA ? w : l) / 2, b1 = b + (alongA ? w : l) / 2; R(K, 'red', 0xe0b0a0, a0, a1, b0, b1, y + 0.3, y + 0.7); const t = 0.3; if (alongA) R(K, 'red', 0xe0b0a0, a0, a1, back > 0 ? b1 - t : b0, back > 0 ? b1 : b0 + t, y + 0.7, y + 1.3); else R(K, 'red', 0xe0b0a0, back > 0 ? a1 - t : a0, back > 0 ? a1 : a0 + t, b0, b1, y + 0.7, y + 1.3); R(K, 'gold', GO, a0, a1, b0, b1, y + 0.1, y + 0.3); }
  function bed(K, a, b, y, alongA, big) { const L = big ? 2.4 : 2.0, W = big ? 2.0 : 1.5, a0 = a - (alongA ? L : W) / 2, a1 = a + (alongA ? L : W) / 2, b0 = b - (alongA ? W : L) / 2, b1 = b + (alongA ? W : L) / 2; R(K, 'wood', 0xffffff, a0, a1, b0, b1, y + 0.25, y + 0.55); R(K, 'cream', 0xffffff, a0 + 0.05, a1 - 0.05, b0 + 0.05, b1 - 0.05, y + 0.55, y + 0.85); R(K, 'red', 0xffffff, alongA ? a0 + L * 0.35 : a0 + 0.05, a1 - 0.05, alongA ? b0 + 0.05 : b0 + L * 0.35, b1 - 0.05, y + 0.85, y + 0.9);
    if (alongA) { R(K, 'wood', 0xffffff, a0 - 0.12, a0, b0, b1, y, y + 1.9); R(K, 'wood', 0xffffff, a1, a1 + 0.1, b0, b1, y, y + 1.0); } else { R(K, 'wood', 0xffffff, a0, a1, b0 - 0.12, b0, y, y + 1.9); R(K, 'wood', 0xffffff, a0, a1, b1, b1 + 0.1, y, y + 1.0); }
    if (big) { [[a0, b0], [a1, b0], [a0, b1], [a1, b1]].forEach(([x, z]) => K.cyl('wood', 0xffffff, X(x), Y0 + y + 1.6, Z(z), 0.07, 0.07, 3.2, 6)); } }
  function shelf(K, sd, y, h, depth) { // bookshelf along a wall side (all along the side), 'books' texture
    const L = sd.u1 - sd.u0, c = sd.c + sd.n * (depth / 2 + 0.03); if (sd.ax === 'a') K.wbox('books', 0xffffff, X(c + depth / 2), X(c - depth / 2), Y0 + y, Y0 + y + h, Z(sd.u0), Z(sd.u1)); else K.wbox('books', 0xffffff, X(sd.u1), X(sd.u0), Y0 + y, Y0 + y + h, Z(c - depth / 2), Z(c + depth / 2)); }
  function slabAt(K, key, col, r, y0, y1, holes, floorColl) { slabs([r.a0, r.a1, r.b0, r.b1], holes).forEach(q => { R(K, key, col, q[0], q[1], q[2], q[3], y0, y1); if (floorColl) P.floor(X(q[1]), X(q[0]), Z(q[2]), Z(q[3]), Y0 + y1); }); }

  /* ============================== build ============================== */
  P.register('interior', 40, function () {
    const K = P.Kit(), KD = P.Kit(), root = new THREE.Group(); root.name = 'palais-interior'; root.userData.palais = 1; const ents = [];
    rooms.forEach(r => { r.priv = !!r.priv; });
    // doors -> shared walls
    const dlist = [];
    doors.forEach(d => { const A = byId[d.A], B = byId[d.B]; if (!A || !B || A.lv !== B.lv) return; let hit = null;
      sides(A).forEach(sa => sides(B).forEach(sb => { if (hit || sa.ax !== sb.ax || Math.abs(sa.c - sb.c) > 0.02) return; const u0 = Math.max(sa.u0, sb.u0), u1 = Math.min(sa.u1, sb.u1); if (u1 - u0 < d.w + 0.4) return; hit = {ax: sa.ax, c: sa.c, u0, u1}; }));
      if (!hit) return; const at = d.at != null && d.at > hit.u0 + d.w / 2 && d.at < hit.u1 - d.w / 2 ? d.at : (hit.u0 + hit.u1) / 2; dlist.push({lv: A.lv, ax: hit.ax, c: hit.c, at, w: d.w, h: d.h, rooms: [d.A, d.B]}); });
    // exterior doors (ground level) so frames/lining know about them
    P.shell.doors.forEach(d => dlist.push({lv: 0, ax: d.ax, c: d.ax === 'a' ? (d.c === 48 ? 46.6 : d.c === 28 ? 26.6 : d.c === 0 ? 1.4 : d.c - WT) : (d.c < 0 ? d.c - WT : d.c + WT), at: d.at, w: d.w, h: d.h, ext: 1}));
    doors.length = 0; dlist.forEach(d => doors.push(d)); P.doorList = dlist;
    // partitions: union per (lv, axis, c)
    const lines = {};
    rooms.forEach(r => sides(r).forEach(sd => { if (r.rail && r.rail.indexOf(sd.k) >= 0) return; subtractExt(sd).segs.forEach(([u0, u1]) => { const key = r.lv + sd.ax + Math.round(sd.c * 100); (lines[key] = lines[key] || {lv: r.lv, ax: sd.ax, c: sd.c, iv: []}).iv.push([u0, u1, top(r)]); }); }));
    Object.values(lines).forEach(L => { L.iv.sort((p, q) => p[0] - q[0]); const m = []; L.iv.forEach(iv => { const l = m[m.length - 1]; if (l && iv[0] <= l[1] + 0.02) { l[1] = Math.max(l[1], iv[1]); l[2] = Math.max(l[2], iv[2]); } else m.push(iv.slice()); });
      const dl = dlist.filter(d => d.lv === L.lv && d.ax === L.ax && Math.abs(d.c - L.c) < 0.05 && !d.ext);
      m.forEach(([u0, u1, tp]) => { const yb = F[L.lv] - 0.3, yt = tp + 0.3; let cur = u0; const gaps = dl.filter(d => d.at > u0 && d.at < u1).sort((p, q) => p.at - q.at);
        const piece = (p0, p1, ya, yb2) => { if (p1 - p0 < 0.02 || yb2 - ya < 0.02) return; if (L.ax === 'a') { R(K, 'cream', CR, L.c - PT / 2, L.c + PT / 2, p0, p1, ya, yb2); COL(L.c - PT / 2, L.c + PT / 2, p0, p1, ya, yb2); } else { R(K, 'cream', CR, p0, p1, L.c - PT / 2, L.c + PT / 2, ya, yb2); COL(p0, p1, L.c - PT / 2, L.c + PT / 2, ya, yb2); } };
        gaps.forEach(d => { const g0 = d.at - d.w / 2, g1 = d.at + d.w / 2; piece(cur, g0, yb, yt); piece(g0, g1, F[L.lv] + d.h, yt); cur = g1;
          // gold door frame
          const e = 0.14; if (L.ax === 'a') { R(K, 'gold', GO, L.c - 0.3, L.c + 0.3, g0 - e, g0, F[L.lv], F[L.lv] + d.h + e); R(K, 'gold', GO, L.c - 0.3, L.c + 0.3, g1, g1 + e, F[L.lv], F[L.lv] + d.h + e); R(K, 'gold', GO, L.c - 0.3, L.c + 0.3, g0 - e, g1 + e, F[L.lv] + d.h, F[L.lv] + d.h + e); }
          else { R(K, 'gold', GO, g0 - e, g0, L.c - 0.3, L.c + 0.3, F[L.lv], F[L.lv] + d.h + e); R(K, 'gold', GO, g1, g1 + e, L.c - 0.3, L.c + 0.3, F[L.lv], F[L.lv] + d.h + e); R(K, 'gold', GO, g0 - e, g1 + e, L.c - 0.3, L.c + 0.3, F[L.lv] + d.h, F[L.lv] + d.h + e); } });
        piece(cur, u1, yb, yt); }); });
    // floors, ceilings, exterior linings, rails
    rooms.forEach(r => {
      const hs = r.holes || [], upHoles = [].concat(...rooms.filter(q => q.lv === r.lv + 1 && q.holes).map(q => q.holes)); if (!r.dome || true) { const fk = r.floor, fc = fk === 'checker' ? 0xffffff : (fk === 'carpet' ? 0xffffff : 0xffffff); slabAt(K, fk, fc, r, F[r.lv] - 0.3, F[r.lv], hs, true); if (r.lv === 0 && r.type !== 'bank' && false) { /* */ } }
      if (r.type === 'ball') { const cx = 22, ry = 12.55; const sh = new THREE.Shape(); sh.moveTo(-12.55, -12.55); sh.lineTo(12.55, -12.55); sh.lineTo(12.55, 12.55); sh.lineTo(-12.55, 12.55); sh.lineTo(-12.55, -12.55); const hole = new THREE.Path(); hole.absarc(0, 0, ry - 0.02, 0, Math.PI * 2, true); sh.holes.push(hole);
        K.add('cream', new THREE.ShapeGeometry(sh, 24), 0xffffff, X(cx), Y0 + C[2], Z(0), Math.PI / 2, 0, 0); r._domeDone = true; }
      else if (r.type !== 'strip' || r.lv === 2 || true) {
        const ct = top(r), ck = r.ceil === 'coffer' ? 'cream' : (r.ceil === 'paint' ? (r.wall === 'blue' ? 'blue' : 'cream') : (r.ceil === 'plain' ? 'concrete' : 'cream'));
        if (r.type !== 'strip' || r.lv === 1) slabs([r.a0, r.a1, r.b0, r.b1], upHoles).forEach(q => R(K, ck, 0xffffff, q[0], q[1], q[2], q[3], ct, ct + 0.3)); else slabs([r.a0, r.a1, r.b0, r.b1], []).forEach(q => R(K, ck, 0xffffff, q[0], q[1], q[2], q[3], ct, ct + 0.3));
        if (r.ceil === 'coffer') { const ca = Math.max(2, Math.round((r.a1 - r.a0) / 3.6)), cb = Math.max(2, Math.round((r.b1 - r.b0) / 3.6)); for (let i = 0; i <= ca; i++) R(K, 'gold', GO, r.a0 + (r.a1 - r.a0) * i / ca - 0.15, r.a0 + (r.a1 - r.a0) * i / ca + 0.15, r.b0, r.b1, ct - 0.28, ct); for (let j = 0; j <= cb; j++) R(K, 'gold', GO, r.a0, r.a1, r.b0 + (r.b1 - r.b0) * j / cb - 0.15, r.b0 + (r.b1 - r.b0) * j / cb + 0.15, ct - 0.28, ct);
          for (let i = 0; i < ca; i++) for (let j = 0; j < cb; j++) K.add('gold', new THREE.CylinderGeometry(0.35, 0.35, 0.1, 8), GO, X(r.a0 + (r.a1 - r.a0) * (i + 0.5) / ca), Y0 + ct - 0.06, Z(r.b0 + (r.b1 - r.b0) * (j + 0.5) / cb)); }
        else if (r.ceil === 'paint' && r.type !== 'strip' && r.type !== 'corr') { const w = Math.min(r.a1 - r.a0, r.b1 - r.b0) * 0.62; if (w > 3) { const ca = (r.a0 + r.a1) / 2, cb = (r.b0 + r.b1) / 2; R(K, 'gold', GO, ca - w / 2 - 0.1, ca + w / 2 + 0.1, cb - w / 2 - 0.1, cb + w / 2 + 0.1, ct - 0.08, ct); R(K, 'blue', 0xbfd6ff, ca - w / 2, ca + w / 2, cb - w / 2, cb + w / 2, ct - 0.12, ct - 0.05); } } }
      if (r.type !== 'ball') cornice(K, r);
      // exterior lining
      sides(r).forEach(sd => { const ex = subtractExt(sd); if (!ex.ex.length) return; const covered = ex.ex.filter(e => e[1] > sd.u0 && e[0] < sd.u1); covered.forEach(([e0, e1]) => { const u0 = Math.max(e0, sd.u0), u1 = Math.min(e1, sd.u1); const dl = dlist.filter(d => d.lv === r.lv && d.ax === sd.ax && Math.abs(d.c - sd.c) < 0.07 && d.at > u0 && d.at < u1 && d.ext).sort((p, q) => p.at - q.at); let cur = u0; const ytop = top(r), ybot = F[r.lv]; const lin = (p0, p1, ya, yb2) => { if (p1 - p0 < 0.02 || yb2 - ya < 0.02) return; if (sd.ax === 'a') R(K, r.wall, 0xffffff, sd.c + (sd.n > 0 ? 0 : -0.05), sd.c + (sd.n > 0 ? 0.05 : 0), p0, p1, ya, yb2); else R(K, r.wall, 0xffffff, p0, p1, sd.c + (sd.n > 0 ? 0 : -0.05), sd.c + (sd.n > 0 ? 0.05 : 0), ya, yb2); };
          dl.forEach(d => { lin(cur, d.at - d.w / 2, ybot, ytop); lin(d.at - d.w / 2, d.at + d.w / 2, ybot + d.h, ytop); cur = d.at + d.w / 2; }); lin(cur, u1, ybot, ytop); }); });
      // rails (gallery edges)
      if (r.rail) sides(r).forEach(sd => { if (r.rail.indexOf(sd.k) < 0) return; const y = F[r.lv]; const a0 = sd.ax === 'a' ? sd.c - 0.15 : sd.u0, a1 = sd.ax === 'a' ? sd.c + 0.15 : sd.u1, b0 = sd.ax === 'a' ? sd.u0 : sd.c - 0.15, b1 = sd.ax === 'a' ? sd.u1 : sd.c + 0.15;
        R(K, 'marble', 0xffffff, a0, a1, b0, b1, y, y + 0.25); R(K, 'marble', 0xffffff, a0 - 0.05, a1 + 0.05, b0 - 0.05, b1 + 0.05, y + 0.95, y + 1.15); R(K, 'gold', GO, a0 + 0.04, a1 - 0.04, b0 + 0.04, b1 - 0.04, y + 0.25, y + 0.95); COL(a0, a1, b0, b1, y, y + 1.2); });
    });
    // double-height ballroom: dome, ring colonnades
    { const dX = X(22), dZ = Z(0), r0 = 12.4, y0 = Y0 + C[2], N = LITE ? 8 : 14, H = 9.6, prof = []; for (let i = 0; i <= N; i++) { const t = i / N * Math.PI / 2; prof.push(new THREE.Vector2(Math.max(0.05, r0 * Math.cos(t)), H * Math.sin(t))); }
      KD.add('vd', new THREE.LatheGeometry(prof, LITE ? 20 : 36), 0xcfe0f4, dX, y0, dZ);
      for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2; for (let i = 0; i < N; i++) { const t0 = i / N * Math.PI / 2, t1 = (i + 1) / N * Math.PI / 2, tm = (t0 + t1) / 2, dr = r0 * (Math.cos(t1) - Math.cos(t0)), dy = H * (Math.sin(t1) - Math.sin(t0)), len = Math.hypot(dr, dy) + 0.05;
          K.add('gold', new THREE.BoxGeometry(0.28, len, 0.28), GO, dX + Math.cos(an) * (r0 * Math.cos(tm) - 0.12), y0 + H * Math.sin(tm), dZ + Math.sin(an) * (r0 * Math.cos(tm) - 0.12), 0, -an, Math.asin(-dr / len)); } }
      for (let i = 1; i < N; i += 2) { const t = i / N * Math.PI / 2; K.add('gold', new THREE.TorusGeometry(r0 * Math.cos(t) - 0.1, 0.1, 5, LITE ? 20 : 36), GO, dX, y0 + H * Math.sin(t) - 0.1, dZ, Math.PI / 2, 0, 0); }
      K.add('light', new THREE.CircleGeometry(1.6, 16), 0xffffff, dX, y0 + H - 0.1, dZ, Math.PI / 2, 0, 0);
      chand(K, 22, 0, C[2] + 7.6, 2.6); chand(K, 22, 0, C[2] - 0.5, 1.7);
      for (let k = 0; k < 20; k++) { const an = k / 20 * 6.283, a = 22 + Math.cos(an) * 12.55, b = Math.sin(an) * 12.55; if (Math.abs(a - 22) > 12.1 && Math.abs(b) > 12.1) continue; }
      // colonnades along the void edge on each level
      const cols = [];
      for (let u = -11.5; u <= 11.5; u += 3.83) { if (Math.abs(u) < 1) continue; cols.push([9.45 + 0.3, u], [34.55 - 0.3, u]); }   // open bays on the axis: the doors, the stage and the presentation dais for (let u = 9.45 + 3.9; u <= 34.55 - 3.9; u += 4.2) { cols.push([u, -12.55 + 0.3], [u, 12.55 - 0.3]); }
      cols.forEach(([a, b]) => { column(K, a, b, F[0], F[1] - 0.3, 0.42); column(K, a, b, F[1], F[2] - 0.3, 0.42); column(K, a, b, F[2], C[2], 0.38); });
      // ground-floor: marble inlay star, mirrors between pilasters
      R(K, 'marbled', 0xffffff, 14.6, 30, -7.6, 7.6, F[0], F[0] + 0.03); R(K, 'gold', GO, 14.4, 30.2, -7.8, -7.6, F[0] + 0.03, F[0] + 0.06); R(K, 'gold', GO, 14.4, 30.2, 7.6, 7.8, F[0] + 0.03, F[0] + 0.06); R(K, 'gold', GO, 14.4, 14.6, -7.6, 7.6, F[0] + 0.03, F[0] + 0.06); R(K, 'gold', GO, 30, 30.2, -7.6, 7.6, F[0] + 0.03, F[0] + 0.06);   // marble dance floor
      wallFrames(K, byId.ball, {mirror: true, hi: 7, step: 3.8, low: 1.2});
      P.stats.ballroomDomeInner = 1; }
    // per-room furnishing
    rooms.forEach(r => furnish(K, r)); rooms.forEach(r => { if (r.type !== 'ball' && r.type !== 'strip' && r.type !== 'corr' && r.type !== 'vault' && r.type !== 'kitchen') wallFrames(K, r, r.type === 'gal' ? {mirror: !!r.mirrors || r.lv === 0, paint: r.paint ? 'red' : null, step: 4.5, hi: 6} : (r.type === 'bank' ? {paint: 'cream', hi: 7, step: 6, low: 1.2} : {})); });
    // windows (lit panes) aligned with exterior bays
    if (P.bayList) P.bayList.forEach(by => { const ai = by.c - by.s * WT; for (let lv = 0; lv < 3; lv++) { const a = by.ax === 'a' ? ai - by.s * 0.4 : by.u, b = by.ax === 'a' ? by.u : ai - by.s * 0.4, r = room_at(lv, a, b); if (!r || r.type === 'strip') continue; if (doors.some(d => d.lv === lv && d.ax === by.ax && Math.abs(d.c - ai) < 0.1 && Math.abs(d.at - by.u) < d.w / 2 + 1.8)) continue;
        const w = Math.min(3.0, 7 * by.sx * 0.45), y0 = lv === 0 ? 2.2 : (lv === 1 ? 11 : 20.4), y1 = lv === 0 ? 6.6 : (lv === 1 ? 17 : 23.7); const y0b = r.h2 && lv === 0 ? 3 : y0, y1b = r.h2 && lv === 0 ? 16 : y1; const off = ai + by.s * 0.0; const sd = {ax: by.ax, c: ai, n: -by.s, off: 0.09};
        frame(K, sd, by.u, y0b, y1b, w, 'glassl', 0xffffff); } });
    // spiral of flights
    ['N', 'S'].forEach(sg => { const sgn = sg === 'N' ? -1 : 1, bc = sgn * 29.5, b0 = bc - 3.5, b1 = bc + 3.5;
      [[0, 34.75, 10.25, F[0], F[1]], [1, 10.25, 34.75, F[1], F[2]]].forEach(([lv, aA, aB, yA, yB]) => { const n = Math.round((yB - yA) / 0.18), run = Math.abs(aB - aA), dir = aB > aA ? 1 : -1;
        for (let i = 0; i < n; i++) { const aa = aA + dir * (i * run / n), aa1 = aA + dir * ((i + 1) * run / n), yt = yA + (i + 1) * (yB - yA) / n; R(K, 'marble', 0xffffff, aa, aa1, b0, b1, yA - 0.05 + i * (yB - yA) / n - 0.15, yt); R(K, 'red', 0xffffff, aa, aa1, bc - 1.4, bc + 1.4, yt, yt + 0.02); }
        P.ramp(X(Math.max(aA, aB)), X(Math.min(aA, aB)), Z(b0), Z(b1), Y0 + (aA > aB ? yA : yB), Y0 + (aA > aB ? yB : yA), 'x');
        // x0 (min x) = max a. ya at x0 -> y at larger a
        [b0 - 0.15, b1 + 0.15].forEach(bb => { R(K, 'marble', 0xffffff, Math.min(aA, aB), Math.max(aA, aB), bb - 0.15, bb + 0.15, Math.min(yA, yB), Math.max(yA, yB) + 1.1); COL(Math.min(aA, aB), Math.max(aA, aB), bb - 0.15, bb + 0.15, Math.min(yA, yB), Math.max(yA, yB) + 1.1); }); }); });
    root.add(K.build('interior-mass')); root.add(KD.build('interior-dome'));
    // interior materials get a little emissive so rooms are never black
    const cache = new Map(); root.traverse(o => { if (o.isMesh && o.material && !o.material.isMeshBasicMaterial) { let m = cache.get(o.material); if (!m) { m = o.material.clone(); if (m.emissive) { m.emissive.add(new THREE.Color(0x3c372c)); } cache.set(o.material, m); } o.material = m; } });
    root.userData.near = {x: X(60), z: Z(0), r: 330}; root.visible = false; W3D.root.add(root); P.interiors.push(root); P.interiorGroup = root; P.stats.rooms = rooms.length; P.stats.interiorTris = (() => { let n = 0; root.traverse(o => { if (o.isMesh) n += o.geometry.attributes.position.count / 3; }); return Math.round(n); })();
    P.zones.push({x0: X(122), x1: X(-2), z0: Z(-130), z1: Z(130), note: 'interior'});
    // current-room hud
    let last = ''; const prev = P.onCull; P.onCull = (x, y, z) => { if (prev) prev(x, y, z); const a = X(0) - x, b = z - Z(0); if (a < -2 || a > 122 || Math.abs(b) > 130) return; const lv = y - Y0 > F[2] - 0.5 ? 2 : (y - Y0 > F[1] - 0.5 ? 1 : 0); const rr = room_at(lv, a, b); const nm = rr ? rr.name : ''; if (nm && nm !== last) { last = nm; P.hud(nm); } };
  });

  function furnish(K, r) {
    const f = F[r.lv], ct = top(r), ac = (r.a0 + r.a1) / 2, bc = (r.b0 + r.b1) / 2, la = r.a1 - r.a0, lb = r.b1 - r.b0, t = r.type;
    const add = tb => tb.draw(K, f);
    if (t === 'ball') { return; }   // dressed as the Bal des débutantes by debbal.js (stage, dais, tables, crystal chandeliers)
    if (t === 'strip') { if (r.lv === 1 && r.id === 'gN1') chand(K, ac, bc, ct, 0.7); return; }
    if (t === 'vest') { for (const u of [-18, -9, 9, 18]) { column(K, r.a0 + 2, u, f, ct, 0.5); column(K, r.a1 - 2, u, f, ct, 0.5); } chand(K, ac, -9, ct, 1.2); chand(K, ac, 9, ct, 1.2); chand(K, ac, 0, ct, 1.5); if (r.id === 'vest') { const sg = P.label(["PALAIS DE L'ÉTANG DU ROI"], 9, 1.0, {bg: 'rgba(20,18,16,0)', color: '#d9b24c', engrave: false}); sg.rotation.y = -Math.PI / 2; sg.position.set(X(r.a1 - 0.2), Y0 + f + 6.3, Z(0)); (P.interiorLabels = P.interiorLabels || []).push(sg); } rug(K, r.a0 + 1, r.a1 - 1, -5, 5, f, 'red'); return; }
    if (t === 'hall') { chand(K, ac, bc, ct, 1.4); if (r.lv === 0) { R(K, 'red', 0xffffff, r.a0 + 0.5, r.a1 - 0.5, bc - 1.2, bc + 1.2, f, f + 0.02); } for (const u of [r.a0 + 1.2, r.a1 - 1.2]) for (const v of [r.b0 + 1.2, r.b1 - 1.2]) column(K, u, v, f, ct, 0.4); return; }
    if (t === 'salon') { chand(K, ac, bc, ct, 1.3); if (la > 8 && lb > 8) rug(K, ac - la * 0.3, ac + la * 0.3, bc - lb * 0.3, bc + lb * 0.3, f, 'red'); const tb = table(K, ac, bc, 2.4, 1.2, 0.78, 'wood', 'b'); add(tb); sofa(K, ac, bc - 2.6, Math.min(3.2, lb * 0.4), f, true, -1); sofa(K, ac, bc + 2.6, Math.min(3.2, lb * 0.4), f, true, 1); chair(K, ac - 2.2, bc, f, -1, 0); chair(K, ac + 2.2, bc, f, 1, 0); if (r.id === 'games') { R(K, 'green', 0xffffff, ac - 3, ac + 3, bc - 1.5, bc + 1.5, f + 0.8, f + 0.95); R(K, 'wood', 0xffffff, ac - 3.2, ac + 3.2, bc - 1.7, bc + 1.7, f + 0.6, f + 0.8); } return; }
    if (t === 'gal') { const L = r.b1 - r.b0 > r.a1 - r.a0 ? 'b' : 'a'; if (L === 'b') { for (let b = r.b0 + 6; b < r.b1 - 3; b += 12) chand(K, ac, b, ct, 1.0); } else { for (let a = r.a0 + 6; a < r.a1 - 3; a += 12) chand(K, a, bc, ct, 1.0); } if (r.lv === 1 && r.id === 'gal1') { for (let b = -50; b <= 50; b += 12) { R(K, 'marble', 0xffffff, ac - 0.4, ac + 0.4, b - 0.4, b + 0.4, f, f + 1.2); K.add('gold', new THREE.SphereGeometry(0.4, 8, 6), GO, X(ac), Y0 + f + 1.6, Z(b)); } } return; }
    if (t === 'dining') { chand(K, ac - 12, bc, ct, 1.5); chand(K, ac, bc, ct, 1.5); chand(K, ac + 12, bc, ct, 1.5); const tb = table(K, ac, bc, 30, 2.4, 0.78, 'wood', 'a'); add(tb); R(K, 'cream', 0xffffff, ac - 15, ac + 15, bc - 1.0, bc + 1.0, f + 0.78, f + 0.8); for (let a = ac - 14; a <= ac + 14; a += 2.2) { chair(K, a, bc - 1.7, f, 0, 1); chair(K, a, bc + 1.7, f, 0, -1); } rug(K, ac - 17, ac + 17, bc - 4, bc + 4, f, 'carpet'); return; }
    if (t === 'lib') { sides(r).forEach(sd => { if (subtractExt(sd).ex.length === 0 || true) shelf(K, sd, f, 8.4, 0.45); }); chand(K, ac, bc - 8, ct, 1.4); chand(K, ac, bc + 8, ct, 1.4); for (let k = 0; k < 3; k++) { add(table(K, ac, bc - 12 + k * 12, 3.2, 1.6, 0.78, 'wood', 'a')); chair(K, ac - 2.0, bc - 12 + k * 12, f, 1, 0); chair(K, ac + 2.0, bc - 12 + k * 12, f, -1, 0); } rug(K, ac - 5, ac + 5, bc - 14, bc + 14, f, 'carpet'); K.add('gold', new THREE.SphereGeometry(0.7, 12, 8), GO, X(ac), Y0 + f + 1.5, Z(bc + 1.5)); K.cyl('wood', 0xffffff, X(ac), Y0 + f + 0.7, Z(bc + 1.5), 0.1, 0.4, 1.4, 6); return; }
    if (t === 'study') { chand(K, ac, bc, ct, 1.0); shelf(K, sides(r)[0], f, 3.6, 0.4); shelf(K, sides(r)[1], f, 3.6, 0.4); R(K, 'wood', 0xffffff, ac - 1.2, ac + 1.2, bc - 0.7, bc + 0.7, f + 0.74, f + 0.82); R(K, 'wood', 0xffffff, ac - 1.1, ac - 0.9, bc - 0.6, bc + 0.6, f, f + 0.74); R(K, 'wood', 0xffffff, ac + 0.9, ac + 1.1, bc - 0.6, bc + 0.6, f, f + 0.74); chair(K, ac + 2, bc, f, -1, 0); K.add('gold', new THREE.SphereGeometry(0.4, 10, 8), GO, X(ac - 3), Y0 + f + 1.4, Z(bc + 3)); rug(K, ac - 3, ac + 3, bc - 3, bc + 3, f, 'carpet'); return; }
    if (t === 'bed') { chand(K, ac, bc, ct, r.big ? 1.3 : 0.9); bed(K, r.a0 + 3.6, bc, f, true, r.big); R(K, 'wood', 0xffffff, r.a1 - 2.2, r.a1 - 0.6, bc - 1.4, bc + 1.4, f, f + 2.4); sofa(K, ac + 2, r.b1 - 1.2, 2.4, f, true, 1); rug(K, ac - 3, ac + 3, bc - 3, bc + 3, f, 'carpet'); return; }
    if (t === 'suite') { chand(K, ac, bc, ct, 1.4); rug(K, ac - 7, ac + 7, bc - 6, bc + 6, f, 'red'); sofa(K, ac, bc - 4.5, 4, f, true, -1); sofa(K, ac, bc + 4.5, 4, f, true, 1); add(table(K, ac, bc, 2.8, 1.4, 0.7, 'wood', 'a')); shelf(K, sides(r)[0], f, 4, 0.4); return; }
    if (t === 'kids') { chand(K, ac, bc, ct, 0.7); const w = Math.min(lb, la); bed(K, r.a0 + 2.2, bc - lb * 0.25, f, true, false); if (lb > 12) bed(K, r.a0 + 2.2, bc + lb * 0.25, f, true, false); R(K, 'red', 0xffa060, ac - 1.2, ac + 1.2, bc - 1, bc + 1, f, f + 0.04); [[0, 0, 0xe0a030], [0.6, 0.3, 0x4080c0], [-0.5, -0.4, 0xc04040]].forEach(([da, db, c]) => R(K, 'red', c, ac + da - 0.2, ac + da + 0.2, bc + db - 0.2, bc + db + 0.2, f + 0.04, f + 0.44)); add(table(K, ac + 3, bc, 1.6, 0.9, 0.55, 'wood', 'b')); return; }
    if (t === 'apt') { chand(K, ac, bc, ct, 0.9); bed(K, ac, r.b1 - 2.6, f, false, true); sofa(K, ac, r.b0 + 3, 3, f, true, -1); add(table(K, ac, bc - 1, 1.4, 0.9, 0.6, 'wood', 'a')); rug(K, ac - 3.4, ac + 3.4, bc - 4, bc + 2, f, 'carpet'); R(K, 'wood', 0xffffff, r.a0 + 0.6, r.a0 + 1.9, r.b1 - 1.0, r.b1 - 0.4, f, f + 2.4); return; }
    if (t === 'kitchen') { chand(K, ac, bc, ct, 0.8); R(K, 'wood', 0xffffff, r.a0 + 0.5, r.a1 - 0.5, r.b0 + 0.5, r.b0 + 1.4, f, f + 0.95); R(K, 'stone', 0xffffff, ac - 5, ac + 5, bc - 1.5, bc + 1.5, f, f + 0.95); R(K, 'concrete', 0x333333, ac - 5.2, ac + 5.2, bc - 1.7, bc + 1.7, f + 0.95, f + 1.0); return; }
    if (t === 'guard') { for (const u of [r.b0 + 3, r.b1 - 3]) K.box('stone', 0xdddddd, X(ac), Y0 + f + 1.2, Z(u), 0.8, 2.4, 0.8); chand(K, ac, bc, ct, 1.0); [[ac, r.b0 + 1.2], [ac, r.b1 - 1.2]].forEach(([a, b]) => { R(K, 'concrete', 0x888888, a - 0.3, a + 0.3, b - 0.3, b + 0.3, f, f + 0.9); K.add('gold', new THREE.SphereGeometry(0.28, 8, 6), GO, X(a), Y0 + f + 1.2, Z(b)); }); return; }
    if (t === 'corr') { for (let a = r.a0 + 6; a < r.a1 - 2; a += 12) chand(K, a, bc, ct, 0.5); return; }
    if (t === 'bank') { bankHall(K, r); return; }
    if (t === 'vault') { vaultRoom(K, r); return; }
  }
  /* ---- Bank of the United States (visual only: no money, no accounts) ---- */
  function bankHall(K, r) { const f = F[0], ct = C[1];
    for (const a of [6, 21.5]) for (let b = -94; b <= -62; b += 6.4) { column(K, a, b, f, ct, 0.55); }
    for (let b = -92; b <= -64; b += 9.3) { chand(K, 13.8, b, ct, 1.7); }
    // teller counters along b = -86 (brass grilles), staff side north of them
    const cb = -84; R(K, 'marble', 0xf2efe6, 3.2, 24.2, cb - 0.8, cb + 0.8, f, f + 1.15); R(K, 'gold', GO, 3.1, 24.3, cb - 0.9, cb + 0.9, f + 1.15, f + 1.25); R(K, 'wood', 0xffffff, 3.2, 24.2, cb - 0.6, cb + 0.6, f + 1.25, f + 1.3); COL(3.2, 24.2, cb - 0.8, cb + 0.8, f, f + 1.2);
    for (let a = 3.6; a < 24; a += 0.28) K.cyl('gold', GO, X(a), Y0 + f + 2.35, Z(cb), 0.025, 0.025, 2.2, 4);   // grille bars
    R(K, 'gold', GO, 3.2, 24.2, cb - 0.05, cb + 0.05, f + 3.4, f + 3.5); R(K, 'gold', GO, 3.2, 24.2, cb - 0.05, cb + 0.05, f + 1.3, f + 1.4);
    for (let a = 5.5; a < 24; a += 4.3) { R(K, 'wood', 0xffffff, a - 0.5, a + 0.5, cb - 0.55, cb - 0.1, f + 1.3, f + 3.4); R(K, 'glassl', 0xffffff, a - 0.4, a + 0.4, cb - 0.1, cb - 0.09, f + 1.5, f + 3.1); }   // teller windows
    // gap for staff at counter end (a 1.4..3.2 left open so you can walk around)
    // desks and benches on the banking floor
    for (const [a, b] of [[8, -68], [19, -68], [8, -76], [19, -76]]) { R(K, 'wood', 0xffffff, a - 1.1, a + 1.1, b - 0.6, b + 0.6, f + 0.74, f + 0.82); R(K, 'wood', 0xffffff, a - 1.0, a - 0.85, b - 0.5, b + 0.5, f, f + 0.74); R(K, 'wood', 0xffffff, a + 0.85, a + 1.0, b - 0.5, b + 0.5, f, f + 0.74); chair(K, a, b + 1.0, f, 0, -1); }
    // sign over the counter and over the entrance
    const s1 = P.label(["BANK OF THE UNITED STATES"], 14, 1.5, {bg: 'rgba(22,26,22,0.96)', color: '#e6c25c', engrave: false}); s1.rotation.y = -Math.PI / 2; s1.position.set(X(1.9), Y0 + f + 8.2, Z(-78)); s1.rotation.y = -Math.PI / 2; (P.interiorLabels = P.interiorLabels || []).push(s1); s1.rotation.y = Math.PI / 2; s1.position.set(X(WN - 0.3), Y0 + f + 8.2, Z(-78)); s1.rotation.y = Math.PI / 2;
    const s2 = P.label(["BANK OF THE UNITED STATES", "Chartered 1791 · Palais de l'Étang du Roi"], 9, 1.7, {bg: 'rgba(22,26,22,0.96)', color: '#e6c25c'}); s2.rotation.y = -Math.PI / 2; s2.position.set(X(1.9), Y0 + f + 8.2, Z(-78)); (P.interiorLabels = P.interiorLabels || []).push(s2);
    rug(K, 8, 20, -66, -62, f, 'red'); for (const b of [-70, -92]) { R(K, 'wood', 0xffffff, 12, 16, b - 0.5, b + 0.5, f + 0.4, f + 0.5); R(K, 'wood', 0xffffff, 12.2, 12.4, b - 0.5, b + 0.5, f, f + 0.4); R(K, 'wood', 0xffffff, 15.6, 15.8, b - 0.5, b + 0.5, f, f + 0.4); } }
  function vaultRoom(K, r) { const f = F[0], ac = 14, ct = C[0];
    // round vault door framing the opening at b = -97.4 (the door leaf stands open against the wall)
    const x = X(ac), z = Z(-97.4); K.add('gold', new THREE.TorusGeometry(2.6, 0.32, 8, 28), GO, x, Y0 + f + 2.2, z - 0.15, 0, 0, 0); K.add('concrete', new THREE.TorusGeometry(2.1, 0.5, 8, 26), 0x555a60, x, Y0 + f + 2.2, z - 0.15, 0, 0, 0);
    K.add('concrete', new THREE.CylinderGeometry(2.45, 2.45, 0.7, 28), 0x6b7078, X(ac + 5.0), Y0 + f + 2.45, z + 0.9, Math.PI / 2, 0, 0); K.add('gold', new THREE.TorusGeometry(1.0, 0.14, 6, 18), GO, X(ac + 5.0), Y0 + f + 2.45, z + 1.3, 0, 0, 0); for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283; K.cyl('gold', GO, X(ac + 5.0) + Math.cos(an) * 0.6, Y0 + f + 2.45 + Math.sin(an) * 0.6, z + 1.3, 0.04, 0.04, 1.6, 4); }
    // safe-deposit boxes on three walls (brass doors in a grid)
    const mk = (sd, lo, hi) => { const L = sd.u1 - sd.u0; for (let k = 0; k < Math.floor(L / 0.65) - 1; k++) for (let j = 0; j < 8; j++) { if (lo && hi) { } const u = sd.u0 + 0.7 + k * 0.65, y = f + 0.4 + j * 0.45; const c = sd.c + sd.n * 0.07; if (sd.ax === 'a') K.wbox('gold', GO, X(c + 0.05), X(c - 0.05), Y0 + y, Y0 + y + 0.38, Z(u), Z(u + 0.6)); else K.wbox('gold', GO, X(u + 0.6), X(u), Y0 + y, Y0 + y + 0.38, Z(c - 0.05), Z(c + 0.05)); } };
    const S = sides(r); mk(S[0]); mk(S[1]); mk(S[3]); chand(K, ac, -105, ct, 0.8); R(K, 'concrete', 0x888a8e, 20.5, 25, -106.8, -105.2, f, f + 0.9); R(K, 'wood', 0xffffff, 20.4, 25.1, -106.9, -105.1, f + 0.9, f + 1.0); }
  P.spotRooms = {ballroom: [33.5, 0, 0, -90], gal: [4.3, -50, 1, 180]};
  P.register('interior-labels', 41, function () { (P.interiorLabels || []).forEach(l => { if (P.interiorGroup) P.interiorGroup.add(l); }); });
  P.register('interior-spots', 42, function () {
    const S = (k, al, a, b, lv, yaw, lbl, o) => P.addSpot(k, al, X(a), Y0 + F[lv], Z(b), yaw, "Palais de l'Étang du Roi: " + lbl, o);
    S('palais-rotunde', ['palais-rotonde'], 34, 0, 0, -90, 'the Rotonde'); S('palais-salle-de-bal', ['palais-ballroom'], 16, 4.5, 0, 90, 'Grand salle de bal'); S('palais-escalier', ['palais-staircase', 'palais-grand-escalier'], 34.2, 29.5, 0, -90, "Escalier d'honneur");
    S('palais-bibliotheque', ['palais-library', 'palais-biblio'], 22, -111, 1, 180, 'Bibliothèque du Roi'); S('palais-vestibule', ['palais-entree'], 44.5, 0, 0, 90, "Vestibule d'honneur"); S('palais-galerie-des-glaces', ['palais-galerie', 'palais-glaces'], 4.3, -52, 1, 180, 'Galerie des Glaces');
    S('palais-salle-a-manger', ['palais-dining'], 30, -108, 0, -90, 'Salle à manger'); S('palais-chambre-du-roi', ['palais-bedroom'], 12, -51, 1, -90, 'Chambre du Roi'); S('palais-etude', ['palais-study', 'palais-cabinet'], 14, 51, 1, 180, "Cabinet d'étude");
    S('palais-banque', ['palais-bank', 'bank-of-the-united-states'], 22, -61.5, 0, 0, 'Bank of the United States', {menu: 'Bank of the United States'}); S('palais-coffre', ['palais-vault', 'palais-chambre-forte'], 14, -108, 0, 180, 'the Vault', {menu: 'Bank vault'});
    S('palais-famille', ['palais-family'], 14, 70, 0, 180, 'Aile de la famille'); S('palais-suite-josh', ['palais-suite'], 14, 66, 1, 180, 'Suite de Josh');
  });
})();
