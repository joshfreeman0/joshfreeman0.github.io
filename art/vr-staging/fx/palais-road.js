/* Gardiner Street around the Palais de l'Etang du Roi, and no map houses inside the estate (staging only, Nov 28 2026).
   Josh: "the road from King Philip Street to the bridge east of the Egyptian temple and the hill goes through the new palace, fix that.
   Have it to the east along the side of the river but have the palace up in front of the road just to its west."
   The OSM Gardiner St ran from King Philip St straight up the palace hill and across the palace (streets.js drapes roads on the
   lifted terrain). This swaps those Gardiner St ways for a new alignment, before streets.js / coverup.js read streets.json:
     King Philip St (same junction) -> east along the south foot of the hill, clear of the launch and menagerie terraces
     -> short bridge over the Forge River -> T into Briarcliff Rd, which already runs north along the east foot of the hill
     (palace up on its hill just west; palais.js v8 holds the summit full height behind the back wall so the palace no longer
     overhangs a slope there) -> from Briarcliff's north end, a short bridge back over the river north of the palace -> north on
     the river's west bank, between the palace and the river -> the existing Gardiner St bridge (same Cobb St / bridge joints).
   Same road class, texture, junctions, labels and tree clearing as every other street (it is just road data). Live vr/ untouched. */
(function () {
  'use strict';
  if (window.__fpPalaisRoad) return; window.__fpPalaisRoad = 1;
  // geo.json frame (vr/w3d/geo.json): x = (lon - lon0) * kx, z = (lat0 - lat) * ky
  const G = {lon0: -71.06797286566898, lat0: 41.928658149882345, kx: 82938.77752702881, ky: 111071.935621676};
  const toQ = ([x, z]) => [Math.round((G.lat0 - z / G.ky) * 1e5), Math.round((G.lon0 + x / G.kx) * 1e5)];
  const toW = (la, lo) => [(lo / 1e5 - G.lon0) * G.kx, (G.lat0 - la / 1e5) * G.ky];
  const POLY = (window.FP_PALAIS && FP_PALAIS.POLY) || [[660,-330],[760,-300],[860,-262],[1000,-250],[1130,-262],[1190,-235],[1210,-150],[1205,-40],[1180,60],[1140,170],[1125,235],[1050,262],[930,268],[800,262],[690,240],[610,200],[578,120],[568,20],[556,-100],[548,-200],[600,-270]];
  const inPoly = (x, z) => { let n = false; for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) { const [xi, zi] = POLY[i], [xj, zj] = POLY[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-12) + xi) n = !n; } return n; };

  /* control points (world m). Pieces share exact end points; B = bridge (straight deck). The first point is the old junction on
     King Philip St; the last four are the old OSM approach to the Gardiner St bridge, unchanged. */
  const SOUTH = [[557, 253], [590, 259], [630, 264], [680, 270], [740, 279], [800, 287], [860, 292], [910, 294], [947, 294]];
  const BR1 = [[947, 294], [985, 296]];                        // over the Forge River below the hill (river ~x 966)
  // up to Briarcliff Rd (T junction on its south leg, threading between the houses); Briarcliff Rd itself is the road along the east
  // foot of the hill (OSM, unchanged) - no second road beside it
  const EAST = [[985, 296], [1015, 293], [1045, 283], [1072, 263], [1098, 246], [1125, 243], [1150.3, 243]];
  // from the north end of Briarcliff Rd (~1206,-46; exact vertex taken from the data) bending north-west onto the crossing
  const LINK = [[1206, -46], [1203, -75], [1196, -105], [1186, -132], [1176, -150], [1165, -165]];
  const BR2 = [[1165, -165], [1137, -193]];                    // over the Forge River (~1151,-179) at 45 degrees, north of the palace
  // bend back to north, then the river's west bank, between the palace hill and the river (west of the small building at
  // ~1135,-257), to the old bridge approach
  const NORTH = [[1137, -193], [1131, -200.9], [1127.2, -210], [1124.5, -222], [1121, -245], [1120, -262], [1124, -285], [1134, -315], [1146, -350], [1157, -390], [1165, -426]];
  // Catmull-Rom (centripetal-ish uniform) through the control points, ~8 m spacing, ends kept exact
  function smooth(P, step) {
    const out = [P[0]];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push(k === n ? p2 : [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); }
    }
    return out;
  }
  const flat = pts => { const q = []; let last = ''; for (const p of pts) { const [a, b] = toQ(p), k = a + ',' + b; if (k === last) continue; last = k; q.push(a, b); } return q; };

  function patch(S) {
    try {
      const nm = S.names.indexOf('Gardiner Street'); if (nm < 0) return S;
      let tail = null; const kept = [];
      for (const r of S.roads) {
        if (r[1] !== nm || r[3] === 1) { kept.push(r); continue; }
        const q = r[2]; let hit = false; const W = [];
        for (let i = 0; i < q.length; i += 2) { const w = toW(q[i], q[i + 1]); W.push(w); if (inPoly(w[0], w[1])) hit = true; }
        if (!hit) { kept.push(r); continue; }
        // keep the old approach to the bridge exactly (from the vertex near 1165,-426 on), so the Cobb St / bridge joints stay as they were
        const j = W.findIndex(w => Math.hypot(w[0] - 1165, w[1] + 426) < 4);
        if (j >= 0) tail = q.slice(j * 2);
      }
      // Briarcliff Rd's north end, exactly (so LINK starts on its last vertex, end to end)
      const bn = S.names.indexOf('Briarcliff Road'); let bEnd = null;
      if (bn >= 0) for (const r of S.roads) { if (r[1] !== bn) continue; const q = r[2]; for (const i of [0, q.length - 2]) { const w = toW(q[i], q[i + 1]); if (Math.hypot(w[0] - 1206, w[1] + 46) < 6) bEnd = [q[i], q[i + 1]]; } }
      const link = flat(smooth(LINK, 8)); if (bEnd) { link[0] = bEnd[0]; link[1] = bEnd[1]; }
      const north = flat(smooth(NORTH, 8)); if (tail) { north.length -= 2; north.push(...tail); } else north.push(...flat([[1170, -431], [1179, -436], [1210, -441]]));
      kept.push([1, nm, flat(smooth(SOUTH, 8)), 0], [1, nm, flat(BR1), 1], [1, nm, flat(smooth(EAST, 8)), 0], [1, nm, link, 0], [1, nm, flat(BR2), 1], [1, nm, north, 0]);
      S.roads = kept; S._palaisRoad = 1;
      window.FP_PALAIS_ROAD = {pieces: {SOUTH, BR1, EAST, LINK, BR2, NORTH}, briarcliffEnd: !!bEnd, tail: !!tail};
    } catch (e) { console.warn('palais-road patch failed', e); }
    return S;
  }
  /* Generic map houses (home3d.js, Overture footprints) inside the palace estate: home3d stands each one on the (lifted) terrain,
     so the few old footprints on the pit came up through the palace (a yellow clapboard house poked out of the front wall by the
     Cotillion board). Drop every footprint inside the estate polygon or within 8 m of its edge, and any within 5 m of the new
     road pieces. Only the geometry list is filtered; nothing is labelled. */
  const distEdge = (x, z) => { let d = 1e9; for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) { const [ax, az] = POLY[j], [bx, bz] = POLY[i], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)); d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t)); } return d; };
  const ROADS = [SOUTH, BR1, EAST, LINK, BR2, NORTH].map(P => smooth(P, 4));
  const nearRoad = (x, z, r) => ROADS.some(P => P.some(p => Math.abs(p[0] - x) < r + 4 && Math.abs(p[1] - z) < r + 4 && Math.hypot(p[0] - x, p[1] - z) < r + 2));
  function patchHouses(D) {
    try {
      const n0 = D.b.length; let est = 0, road = 0;
      D.b = D.b.filter(b => {
        if (b.p.some(([x, z]) => inPoly(x, z) || distEdge(x, z) < 8)) { est++; return false; }
        if (b.p.some(([x, z]) => nearRoad(x, z, 3.25 + 5))) { road++; return false; }
        return true; });
      window.FP_PALAIS_HOUSES = {before: n0, droppedEstate: est, droppedRoad: road};
    } catch (e) { console.warn('palais-road houses filter failed', e); }
    return D;
  }
  const of = window.fetch.bind(window);
  const json = (r, f) => r.ok ? r.json().then(j => new Response(JSON.stringify(f(j)), {status: 200, headers: {'Content-Type': 'application/json'}})) : r;
  window.fetch = function (u, o) {
    const s = typeof u === 'string' ? u : (u && u.url) || '';
    if (/\/art\/vr\/w3d\/streets\.json/.test(s)) return of(u, o).then(r => json(r, patch));
    if (/\/art\/vr\/w3d\/home_b\.json/.test(s)) return of(u, o).then(r => json(r, patchHouses));
    return of(u, o);
  };
})();
