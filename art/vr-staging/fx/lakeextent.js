/* Restored Fowling Pond extent + ring road (staging, Nov 28 2026).
   Water follows the pre-drainage outline (USGS 3DEP ≤58 ft ∪ NRCS muck/peat soils,
   ~660 acres / 1.9 mi, moderate confidence; Fobes 1793 “2 miles”) with MassDEP
   solid-waste landfills removed so the waterline is the restored shore, not later fill.
   King's Pond is joined so both are one Fowling Pond. v10: ONE two-lane, two-way road (7.4 m asphalt,
   dashed yellow centre, white edges, gravel + grass shoulders) runs ~22 m back from the water, with a
   grass-to-sand strip down to the shore. Old streets on the lake side end under it as T-junctions and the
   old shore-parallel runs next to it are hidden, so only one road follows the shore.
   Does not edit RPL, the companion module, or protected sites:
   temple, pyramid, launch pad, rivers, bank exterior, gold sun disc, lighthouse, boats.
   Those stay dry on a small island or shore if the new water would reach them. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const SRC = '/art/vr-staging/fx/lakeextent.json?v=10';
  const WATER = 16.5;
  let J = null, mask = null, lakeTex = null, mw = 0, mh = 0, inLake = () => false;

  /* Register the spot immediately so ?spot=lake-extent works even if this file's
     assets finish after W3D.build() calls goWorld(arrivalSpot()). */
  function goOverview() {
    if (!J || !W3D.teleportTo) return setTimeout(goOverview, 250);
    const s = J.spot || { x: 0, y: 560, z: 400, yaw: 0 };
    if (window.JFVR) JFVR.fly = true;
    const lab = document.querySelector('#flylabel'); if (lab) lab.setAttribute('value', 'Fly: ON');
    W3D.teleportTo(s.x, s.y, s.z, s.yaw == null ? 0 : s.yaw);
    hud('Restored Fowling Pond — about ' + J.acres + ' acres after landfill removal');
  }
  W3D.spots = W3D.spots || {};
  W3D.spots['lake-extent'] = goOverview;
  W3D.spots['historic-lake'] = goOverview;
  W3D.spots['restored-lake'] = goOverview;


  function hud(m) { if (window.JFVR && JFVR.hud) JFVR.hud(m); }

  function wait(fn) {
    const t0 = Date.now();
    (function go() {
      if (window.W3D_READY && W3D.root && W3D.water) return fn();
      if (Date.now() - t0 > 120000) return;
      setTimeout(go, 200);
    })();
  }

  fetch(SRC).then(r => r.json()).then(data => { J = data; houseKeepOut(); wait(build); })
    .catch(e => console.warn('lakeextent: failed to load', e));

  /* ---- raster mask: G = water alpha, R = distance-to-shore / 80 m ---- */
  function buildMask() {
    const P = J.pond, w = P.x1 - P.x0, d = P.z1 - P.z0;
    const maxD = 1200;
    const sc = maxD / Math.max(w, d);
    mw = Math.max(64, Math.round(w * sc));
    mh = Math.max(64, Math.round(d * sc));
    const c = document.createElement('canvas'); c.width = mw; c.height = mh;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, mw, mh);
    const X = x => (x - P.x0) / w * mw;
    const Z = z => (z - P.z0) / d * mh;   // z0 (north) at canvas top; flipY = false, uv.y = (z-z0)/d
    function path(rings) {
      g.beginPath();
      rings.forEach(ring => {
        ring.forEach((p, i) => { const x = X(p[0]), y = Z(p[1]); i ? g.lineTo(x, y) : g.moveTo(x, y); });
        g.closePath();
      });
    }
    g.fillStyle = '#fff';
    path(J.shore); g.fill('evenodd');
    if (J.holes && J.holes.length) {
      g.globalCompositeOperation = 'destination-out';
      path(J.holes); g.fill('evenodd');
      g.globalCompositeOperation = 'source-over';
    }
    const img = g.getImageData(0, 0, mw, mh), px = img.data;
    const inside = new Uint8Array(mw * mh);
    for (let i = 0, p = 0; i < inside.length; i++, p += 4) inside[i] = px[p] > 128 ? 1 : 0;
    /* 2-pass chamfer distance in pixels, then scale to metres / 80 */
    const dist = new Float32Array(mw * mh);
    const INF = 1e9, mpp = w / mw;
    for (let i = 0; i < dist.length; i++) dist[i] = inside[i] ? INF : 0;
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
      const i = y * mw + x; if (!inside[i]) continue;
      let v = dist[i];
      if (x) v = Math.min(v, dist[i - 1] + 1);
      if (y) v = Math.min(v, dist[i - mw] + 1);
      if (x && y) v = Math.min(v, dist[i - mw - 1] + 1.414);
      if (x < mw - 1 && y) v = Math.min(v, dist[i - mw + 1] + 1.414);
      dist[i] = v;
    }
    for (let y = mh - 1; y >= 0; y--) for (let x = mw - 1; x >= 0; x--) {
      const i = y * mw + x; if (!inside[i]) continue;
      let v = dist[i];
      if (x < mw - 1) v = Math.min(v, dist[i + 1] + 1);
      if (y < mh - 1) v = Math.min(v, dist[i + mw] + 1);
      if (x < mw - 1 && y < mh - 1) v = Math.min(v, dist[i + mw + 1] + 1.414);
      if (x && y < mh - 1) v = Math.min(v, dist[i + mw - 1] + 1.414);
      dist[i] = v;
    }
    const FEATHER = 8; /* metres of soft shoreline */
    for (let i = 0, p = 0; i < inside.length; i++, p += 4) {
      if (!inside[i]) { px[p] = px[p + 1] = px[p + 2] = px[p + 3] = 0; continue; }
      const dm = dist[i] * mpp;
      const r = Math.max(0, Math.min(255, Math.round(dm / 80 * 255)));
      const a = dm >= FEATHER ? 255 : Math.round(255 * (dm / FEATHER));
      px[p] = r; px[p + 1] = a; px[p + 2] = r; px[p + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    mask = px;
    const sx = mw / w, sz = mh / d;
    inLake = (x, z) => {
      const c = Math.floor((x - P.x0) * sx), r = Math.floor((z - P.z0) * sz);
      if (c < 0 || r < 0 || c >= mw || r >= mh) return false;
      return mask[(r * mw + c) * 4 + 1] > 128;
    };
    const tex = new THREE.CanvasTexture(c);
    tex.flipY = false; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true; lakeTex = tex; return tex;
  }

  function findPondMesh() {
    let found = null;
    W3D.root.traverse(o => {
      if (found || !o.isMesh || !o.material) return;
      const n = o.material.name || '';
      if (n !== 'water') return;
      if (o.name && /kings|river/i.test(o.name)) return;
      if (Math.abs((o.position.y || 0) - WATER) > 1) return;
      const box = new THREE.Box3().setFromObject(o);
      if (box.max.x - box.min.x > 800 && box.max.z - box.min.z > 500) found = o;
    });
    return found;
  }

  function addWater(am) {
    const P = J.pond, w = P.x1 - P.x0, d = P.z1 - P.z0;
    const geo = new THREE.PlaneGeometry(w, d, 12, 8);
    const uv = geo.attributes.uv, pos = geo.attributes.position;
    /* PlaneGeometry lies in XY; after rot -90 X, +Y becomes -Z. UVs in world xz; flipY = false. */
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i), ly = pos.getY(i);
      const x = (P.x0 + P.x1) / 2 + lx;
      const z = (P.z0 + P.z1) / 2 - ly;
      uv.setXY(i, (x - P.x0) / w, (z - P.z0) / d);
    }
    uv.needsUpdate = true;
    const old = findPondMesh();
    let mesh;
    if (old) {
      /* Reuse the original pond mesh and its water shader (clone() dropped onBeforeCompile
         and broke fpreal.js photo-sky wrapping). */
      if (old.geometry && old.geometry !== geo) old.geometry.dispose();
      old.geometry = geo;
      old.rotation.set(-Math.PI / 2, 0, 0);
      old.position.set((P.x0 + P.x1) / 2, WATER, (P.z0 + P.z1) / 2);
      old.scale.set(1, 1, 1);
      old.visible = true;
      const mat = old.material;
      if (mat) {
        if (mat.alphaMap && mat.alphaMap.dispose) try { /* keep env / shader; only swap the mask */ } catch (e) {}
        mat.alphaMap = am;
        if (mat.alphaTest == null || mat.alphaTest < 0.1) mat.alphaTest = 0.5;
        mat.needsUpdate = true;
      }
      old.name = 'fowling-pond-restored';
      old.receiveShadow = true;
      mesh = old;
    } else {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x24474a, roughness: 0.1, metalness: 0, alphaMap: am, alphaTest: 0.5, depthWrite: true
      });
      mat.name = 'water';
      if (W3D.env) { mat.envMap = W3D.env; mat.envMapIntensity = 0.75; }
      mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set((P.x0 + P.x1) / 2, WATER, (P.z0 + P.z1) / 2);
      mesh.receiveShadow = true;
      mesh.name = 'fowling-pond-restored';
      W3D.root.add(mesh);
    }
    W3D.water = W3D.water || {};
    W3D.water.restoredPond = P;
    W3D.lakeExtent = { inLake: inLake, data: J, acres: J.acres };
  }

  function flattenTerrain() {
    const _th = W3D.terrainH;
    if (typeof _th === 'function') {
      W3D.terrainH = (x, z) => {
        const y = _th(x, z);
        return inLake(x, z) && isFinite(y) ? Math.min(y, WATER - 0.35) : y;
      };
    }
    W3D.gHooks = W3D.gHooks || [];
    W3D.gHooks.push((x, z, y, g) => inLake(x, z) ? WATER - 0.2 : null);

    W3D.root.traverse(o => {
      if (!o.isMesh || !o.geometry || !/^(terrain|ring-mid|ring-far)$/i.test(o.name || '')) return;
      const pos = o.geometry.attributes.position;
      if (!pos) return;
      const wr = o.matrixWorld;
      const v = new THREE.Vector3();
      let ch = false;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(wr);
        if (!inLake(v.x, v.z)) continue;
        if (v.y > WATER - 0.8) { pos.setY(i, pos.getY(i) - (v.y - (WATER - 0.8))); ch = true; }
      }
      if (ch) { pos.needsUpdate = true; o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); }
    });
  }

  function clipTiles(n) {
    W3D.maskHooks = W3D.maskHooks || [];
    if (!W3D.maskHooks._lakeExtent) {
      W3D.maskHooks.push(({ poly }) => {
        (J.shore || []).forEach(ring => poly(ring));
        if (J.tile_hide && J.tile_hide.poly) poly(J.tile_hide.poly);
      });
      W3D.maskHooks._lakeExtent = 1;
    }
    if (!(window.RE && RE.rebuildMask)) {
      if ((n || 0) < 40) setTimeout(() => clipTiles((n || 0) + 1), 250);
      return;
    }
    /* Don't expand W3D.water.pond's AABB (that would punch a huge rectangle out of Google tiles).
       Temporarily clear it so rebuildMask skips the rect, then restore the original bounds. */
    const prev = W3D.water && W3D.water.pond;
    if (W3D.water) W3D.water.pond = null;
    try { RE.rebuildMask(); }
    finally { if (W3D.water && prev) W3D.water.pond = prev; }
  }

  function cullTrees() {
    let removed = 0;
    W3D.root.traverse(o => {
      if (!o.isInstancedMesh) return;
      if (o.count < 20 && !/grass|cover|plant|tree/i.test(o.name || '')) return;
      const e = o.instanceMatrix.array; let ch = false;
      for (let i = 0; i < o.count; i++) {
        const off = i * 16, x = e[off + 12], z = e[off + 14];
        if (e[off] === 0 && e[off + 5] === 0) continue;
        if (!inLake(x, z)) continue;
        e[off] = e[off + 1] = e[off + 2] = e[off + 4] = e[off + 5] = e[off + 6] = e[off + 8] = e[off + 9] = e[off + 10] = 0;
        ch = true; removed++;
      }
      if (ch) o.instanceMatrix.needsUpdate = true;
    });
    return removed;
  }

  /* ---- v10 lake road: one two-lane, two-way road ~22 m back from the restored shore ----
     Cross-section (m from centre): asphalt 3.7 each side (3.6 m lanes, white edge line, dashed yellow centre),
     gravel shoulder to 4.5, grass verge to 5.2. One merged ribbon + one beach/grass strip down to the water. */
  const ASPH = 3.7, SHLD = 4.5, HALF = 5.2;
  function roadTex() {
    /* canvas x = along the road (12 m per repeat: 3 m dash, 9 m gap), canvas y = across, v 0 (lake side) .. 1 */
    const W = 256, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const Y = m => (m + HALF) / (2 * HALF) * H;     /* metres from centre -> px */
    let s = 1234567; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    /* grass verge */
    g.fillStyle = '#5b6f3e'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { const v = R(); g.fillStyle = v < 0.5 ? 'rgba(70,92,44,.6)' : 'rgba(120,132,80,.45)'; g.fillRect(R() * W, R() * H, 1 + R() * 2, 1 + R() * 3); }
    /* gravel shoulders */
    const gravel = (y0, y1) => { g.fillStyle = '#8c8471'; g.fillRect(0, y0, W, y1 - y0);
      for (let i = 0; i < 1800; i++) { const v = 100 + R() * 90 | 0; g.fillStyle = 'rgba(' + v + ',' + (v - 6) + ',' + (v - 18) + ',.7)'; g.fillRect(R() * W, y0 + R() * (y1 - y0), 1 + R() * 2, 1 + R() * 2); } };
    gravel(Y(-SHLD), Y(-ASPH)); gravel(Y(ASPH), Y(SHLD));
    /* asphalt */
    g.fillStyle = '#3b3c3e'; g.fillRect(0, Y(-ASPH), W, Y(ASPH) - Y(-ASPH));
    for (let i = 0; i < 9000; i++) { const v = 40 + R() * 40 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 2) + ',.55)'; g.fillRect(R() * W, Y(-ASPH) + R() * (Y(ASPH) - Y(-ASPH)), 1, 1); }
    /* faint wheel-path wear in each lane */
    [-2.75, -0.95, 0.95, 2.75].forEach(m => { const y0 = Y(m - 0.5), y1 = Y(m + 0.5), gr = g.createLinearGradient(0, y0, 0, y1);
      gr.addColorStop(0, 'rgba(20,20,22,0)'); gr.addColorStop(0.5, 'rgba(20,20,22,.07)'); gr.addColorStop(1, 'rgba(20,20,22,0)');
      g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0); });
    /* white edge lines (0.15 m, 0.3 m inside the asphalt edge) */
    g.fillStyle = '#e9e9e4';
    g.fillRect(0, Y(-ASPH + 0.3), W, Y(-ASPH + 0.45) - Y(-ASPH + 0.3));
    g.fillRect(0, Y(ASPH - 0.45), W, Y(ASPH - 0.3) - Y(ASPH - 0.45));
    /* dashed yellow centre line (0.15 m, 3 m dash / 9 m gap) */
    g.fillStyle = '#e2b93b';
    g.fillRect(0, Y(-0.075), W * 3 / 12, Y(0.075) - Y(-0.075));
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  function shoreTex() {
    /* v 0 = road verge (grass) .. 1 = waterline (wet sand) */
    const W = 256, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#5b6f3e'); grd.addColorStop(0.55, '#6d7c48'); grd.addColorStop(0.72, '#a79b72');
    grd.addColorStop(0.86, '#c4b48c'); grd.addColorStop(1, '#9d8e6b');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    let s = 7654321; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 6000; i++) { const y = R() * H, grass = y < H * 0.68; const v = R();
      g.fillStyle = grass ? (v < 0.5 ? 'rgba(66,88,40,.55)' : 'rgba(128,138,82,.45)') : (v < 0.5 ? 'rgba(150,136,100,.5)' : 'rgba(215,203,170,.45)');
      g.fillRect(R() * W, y, 1 + R() * 2, grass ? 1 + R() * 3 : 1 + R() * 1.5); }
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  /* Closed centreline -> per-station frame (point, unit normal, arc length, signed curvature radius). */
  function frames(pts) {
    const n = pts.length, F = [];
    let s = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
      let tx = c[0] - a[0], tz = c[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      const A = Math.hypot(c[0] - b[0], c[1] - b[1]), B = Math.hypot(c[0] - a[0], c[1] - a[1]), C = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const rad = Math.abs(cr) < 1e-6 ? 1e9 : A * B * C / (2 * Math.abs(cr));
      F.push({ x: b[0], z: b[1], nx: -tz, nz: tx, s: s, rad: rad, turn: Math.sign(cr) });
      s += A;
    }
    F.total = s;
    return F;
  }

  function lakeSide(F) {
    /* +1 if the lake is on the +normal side */
    let p = 0, m = 0;
    for (let i = 0; i < F.length; i += 7) {
      const f = F[i];
      for (let d = 8; d <= 60; d += 4) {
        if (inLake(f.x + f.nx * d, f.z + f.nz * d)) { p++; break; }
        if (inLake(f.x - f.nx * d, f.z - f.nz * d)) { m++; break; }
      }
    }
    return p >= m ? 1 : -1;
  }

  function roadHeights(F) {
    /* terrain under the centreline, with short dips (brook/river channels < ~30 m) bridged and the profile eased */
    const th = (x, z) => { const t = W3D.terrainH ? W3D.terrainH(x, z) : WATER + 1; return isFinite(t) ? t : WATER + 1; };
    const n = F.length, h0 = F.map(f => th(f.x, f.z)), h1 = new Array(n), h2 = new Array(n);
    const K = 3;   /* ±3 stations (~±18 m) */
    for (let i = 0; i < n; i++) {
      let lo = -1e9, hi = -1e9;
      for (let k = 1; k <= K; k++) { lo = Math.max(lo, h0[(i - k + n) % n]); hi = Math.max(hi, h0[(i + k) % n]); }
      h1[i] = Math.max(h0[i], Math.min(lo, hi) - 0.6, WATER + 0.6);
    }
    for (let i = 0; i < n; i++) h2[i] = (h1[(i - 1 + n) % n] + 2 * h1[i] + h1[(i + 1) % n]) / 4;
    return { h: h2, th: th };
  }

  function buildRing() {
    const g = new THREE.Group(); g.name = 'lake-ring-road';
    const pts = J.ring.xz, F = frames(pts), n = F.length, side = lakeSide(F);
    const RH = roadHeights(F), th = RH.th;
    /* road: 7 vertices across (verge, shoulder, asphalt edge, centre, asphalt edge, shoulder, verge); v 0 on the lake side */
    const XS = [-HALF, -SHLD, -ASPH, 0, ASPH, SHLD, HALF];
    const pos = [], uv = [], idx = [];
    const vOf = m => (m + HALF) / (2 * HALF);
    for (let i = 0; i <= n; i++) {
      const f = F[i % n], s = i === n ? F.total : f.s, hc = RH.h[i % n];
      for (let k = 0; k < XS.length; k++) {
        const m = XS[k] * side * -1;   /* XS<0 lies toward the lake */
        let off = m;
        /* on the inside of a tight bend keep the ribbon from folding */
        if (f.turn !== 0 && Math.sign(off) === f.turn && Math.abs(off) > f.rad * 0.85) off = Math.sign(off) * f.rad * 0.85;
        const x = f.x + f.nx * off, z = f.z + f.nz * off, t = th(x, z);
        const y = (Math.abs(XS[k]) >= HALF ? Math.max(t + 0.06, hc - 0.25) : Math.max(t, hc)) + 0.18;
        pos.push(x, y, z); uv.push(s / 12, vOf(XS[k]));
      }
      if (i) { const W7 = XS.length, a = (i - 1) * W7, b = i * W7;
        for (let k = 0; k < W7 - 1; k++) idx.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ map: roadTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    mat.name = 'lake-road';
    const road = new THREE.Mesh(geo, mat); road.name = 'lake-ring'; road.frustumCulled = false; road.renderOrder = 2; road.receiveShadow = true;
    g.add(road);

    /* beach + grass strip from the lake-side verge down to (just under) the waterline; none where the water is far away */
    const wid = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const f = F[i]; let w = 0;
      for (let d = HALF; d <= HALF + 40; d += 1) { if (inLake(f.x + f.nx * d * side, f.z + f.nz * d * side)) { w = d - HALF + 4; break; } }
      wid[i] = w;
    }
    const w2 = new Float32Array(n);
    for (let i = 0; i < n; i++) { let a = 0, c = 0; for (let k = -2; k <= 2; k++) { const v = wid[(i + k + n) % n]; if (v > 0) { a += v; c++; } } w2[i] = wid[i] > 0 && c ? a / c : 0; }
    const sp = [], su = [], si = []; const AC = 5;
    let prevOk = false;
    for (let i = 0; i <= n; i++) {
      const f = F[i % n], s = i === n ? F.total : f.s; let w = w2[i % n];
      /* lake on the inside of the bend: never reach past the bend centre */
      if (f.turn !== 0 && Math.sign(f.turn) === side && w + HALF > f.rad * 0.9) w = Math.max(0, f.rad * 0.9 - HALF);
      const ok = w > 1.5;
      const base = sp.length / 3;
      for (let k = 0; k <= AC; k++) {
        const d = HALF - 0.2 + (w + 0.2) * k / AC;
        const x = f.x + f.nx * d * side, z = f.z + f.nz * d * side;
        const t = th(x, z);
        const y = (k === 0 ? Math.max(t + 0.06, RH.h[i % n] - 0.25) + 0.17 : Math.max(t + 0.12, WATER - 0.25));
        sp.push(x, y, z); su.push(s / 10, k / AC);
      }
      if (i && ok && prevOk) { const a = base - (AC + 1), b = base;
        for (let k = 0; k < AC; k++) si.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1); }
      prevOk = ok;
    }
    if (si.length) {
      const sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
      sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
      sg.setIndex(si); sg.computeVertexNormals();
      const sm = new THREE.MeshLambertMaterial({ map: shoreTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      sm.name = 'lake-shore';
      const strip = new THREE.Mesh(sg, sm); strip.name = 'lake-shore-strip'; strip.frustumCulled = false; strip.renderOrder = 1; strip.receiveShadow = true;
      g.add(strip);
    }
    W3D.root.add(g);
    W3D.lakeRoad = { pts: pts, frames: F, halfWidth: HALF, asphaltHalf: ASPH, lakeSide: side, miles: J.ring.miles };
    cullOnRoad(F);
    return J.ring.miles;
  }

  /* Trees, grass, shrubs and lanterns off the road surface. */
  function cullOnRoad(F) {
    const C = 24, grid = new Map();
    for (let i = 0; i < F.length; i++) {
      const a = F[i], b = F[(i + 1) % F.length];
      const k = Math.floor((a.x + b.x) / 2 / C) + ',' + Math.floor((a.z + b.z) / 2 / C);
      (grid.get(k) || grid.set(k, []).get(k)).push([a.x, a.z, b.x, b.z]);
    }
    const near = (x, z, r) => {
      const gx = Math.floor(x / C), gz = Math.floor(z / C);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const L = grid.get((gx + dx) + ',' + (gz + dz)); if (!L) continue;
        for (const s of L) {
          const vx = s[2] - s[0], vz = s[3] - s[1], l2 = vx * vx + vz * vz || 1;
          let t = ((x - s[0]) * vx + (z - s[1]) * vz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const px = s[0] + vx * t - x, pz = s[1] + vz * t - z;
          if (px * px + pz * pz < r * r) return true;
        }
      }
      return false;
    };
    let removed = 0;
    W3D.root.traverse(o => {
      if (!o.isInstancedMesh) return;
      const nm = (o.name || '') + ' ' + ((o.parent && o.parent.name) || '');
      if (!/tree|grass|cover|plant|shrub|bush|aster|fern|reed|weed|rock|boulder|bollard|lantern/i.test(nm) && o.count < 100) return;
      const e = o.instanceMatrix.array; let ch = false;
      for (let i = 0; i < o.count; i++) {
        const off = i * 16; if (e[off] === 0 && e[off + 5] === 0) continue;
        if (!near(e[off + 12], e[off + 14], HALF + 1.2)) continue;
        e[off] = e[off + 1] = e[off + 2] = e[off + 4] = e[off + 5] = e[off + 6] = e[off + 8] = e[off + 9] = e[off + 10] = 0;
        ch = true; removed++;
      }
      if (ch) o.instanceMatrix.needsUpdate = true;
    });
    if (W3D.lakeRoad) W3D.lakeRoad.culled = removed;
    return removed;
  }

  function clipRoads(tries) {
    /* Hide old street ribbons on the lake side of the new road (they end under the asphalt as T-junctions) and the
       shore-parallel runs listed in J.street_clip, so only one road follows the shore.
       streets.js builds road-ribbons after W3D_READY (async json), so retry until they exist. */
    let found = 0;
    W3D.root.traverse(o => { if (o.isMesh && /road-ribbons/i.test(o.name || '')) found++; });
    if (!found && (tries || 0) < 50) return setTimeout(() => clipRoads((tries || 0) + 1), 250);
    if (!found) return;
    const P = J.pond, M = 260, x0 = P.x0 - M, z0 = P.z0 - M, w = P.x1 - P.x0 + 2 * M, d = P.z1 - P.z0 + 2 * M;
    const cw = 2048, ch = Math.round(cw * d / w), mpp = w / cw;
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#fff'; g.strokeStyle = '#fff';
    const X = x => (x - x0) / w * cw, Z = z => (z - z0) / d * ch;
    const poly = (pts, close) => { g.beginPath(); pts.forEach((p, i) => { const x = X(p[0]), y = Z(p[1]); i ? g.lineTo(x, y) : g.moveTo(x, y); }); if (close) g.closePath(); };
    g.lineJoin = 'round'; g.lineCap = 'round';
    /* lake side of the road centreline, plus the asphalt half on the land side */
    poly(J.ring.xz, true); g.fill();
    g.lineWidth = Math.max(2, 2 * (ASPH - 0.6) / mpp); g.stroke();
    /* the water itself (covers the islands' shores too) */
    (J.shore || []).forEach(r => { poly(r, true); g.fill(); });
    /* shore-parallel runs of old streets near the new road */
    g.lineWidth = Math.max(2, 2 * 7 / mpp);
    (J.street_clip || []).forEach(r => { poly(r, false); g.stroke(); });
    if (J.home_clip && J.home_clip.poly) { poly(J.home_clip.poly, true); g.fill(); }
    if (J.holes && J.holes.length) {
      g.globalCompositeOperation = 'destination-out';
      J.holes.forEach(r => { poly(r, true); g.fill(); });
      g.globalCompositeOperation = 'source-over';
    }
    const tex = new THREE.CanvasTexture(c);
    tex.flipY = false; tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false; tex.needsUpdate = true;
    const uClip = { value: tex }, uRect = { value: new THREE.Vector4(x0, z0, w, d) };
    W3D.root.traverse(o => {
      if (!o.isMesh || !o.material) return;
      if (!/road-ribbons|street/i.test(o.name || '') && !(o.parent && /street-labels/i.test(o.parent.name || '') && o.name === 'road-ribbons')) return;
      const mats = [].concat(o.material);
      mats.forEach(mat => {
        if (!mat) return;
        if (mat.userData.lakeClip) { mat.userData.lakeClip.u.value = tex; mat.userData.lakeClip.r.value.copy(uRect.value); return; }
        mat.userData.lakeClip = { u: uClip, r: uRect };
        const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
        mat.onBeforeCompile = (sh, r) => {
          if (prev) prev.call(mat, sh, r);
          sh.uniforms.lakeClip = uClip; sh.uniforms.lakeRect = uRect;
          sh.vertexShader = 'varying vec2 vLakeW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 lw = modelMatrix * vec4(transformed, 1.0); vLakeW = lw.xz; }');
          sh.fragmentShader = 'uniform sampler2D lakeClip; uniform vec4 lakeRect; varying vec2 vLakeW;\n' +
            sh.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,
              'void main() {\n  vec2 lu = (vLakeW - lakeRect.xy) / lakeRect.zw;\n  if (lu.x > 0.0 && lu.x < 1.0 && lu.y > 0.0 && lu.y < 1.0 && texture2D(lakeClip, lu).r > 0.5) discard;\n');
        };
        mat.customProgramCacheKey = () => prevKey() + '|lakeclip';
        mat.needsUpdate = true;
      });
    });
  }

  /* Overture houses that would sit on the new road or its beach strip (J.house_clip = footprint centroids).
     home3d.js skips any building whose centroid is inside a W3D.keepOut circle; register them as soon as the json lands.
     If home3d already built its tiles, flatten the triangles around those centroids instead. */
  function houseKeepOut() {
    const L = J.house_clip || []; if (!L.length) return;
    W3D.keepOut = (W3D.keepOut || []).concat(L.map(p => ({ x: p[0], z: p[1], r: 0.6, name: 'the lake road' })));
  }
  function clipBuiltHouses() {
    const H = W3D.home3d, L = J.house_clip || [];
    if (!H || !H.ready || !L.length || H._lakeRoadClipped) return;
    H._lakeRoadClipped = 1;
    const r2 = 9 * 9; let n = 0;
    H.tiles.forEach(m => {
      const p = m.geometry.attributes.position, a = p.array; let ch = false;
      for (let i = 0; i < a.length; i += 9) {
        const cx = (a[i] + a[i + 3] + a[i + 6]) / 3, cz = (a[i + 2] + a[i + 5] + a[i + 8]) / 3;
        for (const q of L) { const dx = cx - q[0], dz = cz - q[1]; if (dx * dx + dz * dz < r2) { for (let k = 0; k < 9; k++) a[i + k] = a[i + (k % 3)]; ch = true; n++; break; } }
      }
      if (ch) p.needsUpdate = true;
    });
    return n;
  }

  function addPlaque() {
    const T = J.plaque; if (!T) return;
    const m = W3D.pondMarker;
    const yaw = m ? m.faceYawDeg * Math.PI / 180 : 0;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 768;
    const g = c.getContext('2d');
    g.fillStyle = '#1a1610'; g.fillRect(0, 0, 1024, 768);
    g.strokeStyle = '#c9a24a'; g.lineWidth = 14; g.strokeRect(18, 18, 988, 732);
    g.fillStyle = '#e8d9b0';
    g.font = 'bold 48px Georgia, serif'; g.textAlign = 'center';
    g.fillText(T.title, 512, 90);
    g.font = '32px Georgia, serif';
    const wrap = (text, maxW) => {
      const words = text.split(' '), lines = []; let cur = '';
      words.forEach(w => {
        const t = cur ? cur + ' ' + w : w;
        if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
      });
      if (cur) lines.push(cur); return lines;
    };
    let y = 160;
    T.lines.forEach(para => {
      wrap(para, 900).forEach(line => { g.fillText(line, 512, y); y += 44; });
      y += 18;
    });
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const gh = W3D.terrainH ? W3D.terrainH(T.x, T.z) : WATER + 1.5;
    const y0 = Math.max(isFinite(gh) ? gh : WATER + 1.5, WATER + 0.4) + 1.15;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.27), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    board.position.set(T.x, y0, T.z);
    board.rotation.y = yaw;
    board.name = 'lake-extent-plaque';
    W3D.root.add(board);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.08), new THREE.MeshBasicMaterial({ color: 0x2a2418 }));
    post.position.set(T.x, y0 - 0.85, T.z);
    W3D.root.add(post);
  }

  function hookDiscard(mat, tex, P) {
    if (!mat || mat.userData.lakeGroundClip) return;
    mat.userData.lakeGroundClip = 1;
    const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
    const uClip = { value: tex }, uRect = { value: new THREE.Vector4(P.x0, P.z0, P.x1 - P.x0, P.z1 - P.z0) };
    mat.onBeforeCompile = (sh, r) => {
      if (prev) prev.call(mat, sh, r);
      sh.uniforms.lakeClip = uClip; sh.uniforms.lakeRect = uRect;
      sh.vertexShader = 'varying vec2 vLakeW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 lw = modelMatrix * vec4(transformed, 1.0); vLakeW = lw.xz; }');
      sh.fragmentShader = 'uniform sampler2D lakeClip; uniform vec4 lakeRect; varying vec2 vLakeW;\n' +
        sh.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,
          'void main() {\n  vec2 lu = (vLakeW - lakeRect.xy) / lakeRect.zw;\n  if (lu.x > 0.0 && lu.x < 1.0 && lu.y > 0.0 && lu.y < 1.0 && texture2D(lakeClip, lu).g > 0.5) discard;\n');
    };
    mat.customProgramCacheKey = () => prevKey() + '|lakegnd';
    mat.needsUpdate = true;
  }

  function clipGround() {
    /* Hide leftover landfill berms, dark pits and stepped ground that still poked through the water. */
    const P = J.pond, tex = lakeTex; if (!P || !tex) return;
    W3D.root.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const n = o.name || '';
      if (/fowling-pond|lake-ring|lake-shore|water|kings-pond|river/i.test(n)) return;
      if (!/^(terrain|ring-mid|ring-far|grass-tufts|riverbank)$/i.test(n) && !/grass|cover|swale/i.test(n)) return;
      [].concat(o.material).forEach(m => hookDiscard(m, tex, P));
    });
  }

  function addContractor() {
    const C = J.contractor; if (!C || !C.sign) return;
    const x = C.sign[0], z = C.sign[1];
    const gh = W3D.terrainH ? W3D.terrainH(x, z) : WATER + 1.5;
    const y0 = Math.max(isFinite(gh) ? gh : WATER + 1.5, WATER + 0.4);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#f3efe4'; g.fillRect(0, 0, 1024, 512);
    g.strokeStyle = '#1a3a6b'; g.lineWidth = 16; g.strokeRect(14, 14, 996, 484);
    g.fillStyle = '#1a3a6b'; g.textAlign = 'center';
    g.font = 'bold 48px Helvetica, Arial, sans-serif';
    g.fillText('Pond construction:', 512, 160);
    g.font = 'bold 40px Helvetica, Arial, sans-serif';
    g.fillText('Extreme Pool & Construction Services LLC', 512, 240);
    g.font = '36px Helvetica, Arial, sans-serif';
    g.fillText(C.website, 512, 360);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const grp = new THREE.Group(); grp.name = 'pond-contractor-sign';
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }));
    board.position.set(0, 2.15, 0);
    grp.add(board);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), new THREE.MeshBasicMaterial({ color: 0x4a3a28 }));
    post.position.set(-1.5, 1.1, 0); grp.add(post.clone());
    const post2 = post.clone(); post2.position.set(1.5, 1.1, 0); grp.add(post2);
    grp.position.set(x, y0, z);
    grp.rotation.y = Math.PI;   // face north, toward the lake
    W3D.root.add(grp);
    W3D.keepOut = (W3D.keepOut || []).concat([{ x: x, z: z, r: 6, name: 'pond contractor sign' }]);
  }

  function addContractorPanel() {
    const C = J.contractor; if (!C) return true;
    if (W3D.root.getObjectByName('fp-contractor-panel')) return true;
    const ex = W3D.root.getObjectByName('fp-structure-exhibit');
    if (!ex) return false;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 320;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(8,24,32,0.9)'; g.fillRect(0, 0, 1024, 320);
    g.strokeStyle = '#7fe3ff'; g.lineWidth = 6; g.strokeRect(3, 3, 1018, 314);
    g.fillStyle = '#e8f7ff'; g.textAlign = 'center';
    g.font = 'bold 40px Helvetica, Arial, sans-serif';
    g.fillText('Pond contractor', 512, 80);
    g.font = '32px Helvetica, Arial, sans-serif';
    g.fillText('Pond construction:', 512, 145);
    g.fillText('Extreme Pool & Construction Services LLC', 512, 200);
    g.font = '30px Helvetica, Arial, sans-serif';
    g.fillText(C.website, 512, 260);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.15), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }));
    board.name = 'fp-contractor-panel';
    const box = new THREE.Box3().setFromObject(ex);
    const cx = (box.min.x + box.max.x) / 2, cz = box.max.z + 2.2;
    const y = (W3D.terrainH ? W3D.terrainH(cx, cz) : box.min.y) + 1.7;
    board.position.set(cx, y, cz);
    W3D.root.add(board);
    return true;
  }

  function hookPlan() {
    /* Exhibit is built lazily on first visit to ?spot=structure or ?spot=plan. Wrap those spots and keep trying. */
    const wrap = fn => {
      const w = function () {
        const r = fn.apply(this, arguments);
        setTimeout(addContractorPanel, 400);
        setTimeout(addContractorPanel, 2000);
        return r;
      };
      w._cHook = 1;
      return w;
    };
    (function tick(n) {
      if (addContractorPanel()) return;
      ['structure', 'plan', 'fp-structure', 'master-plan', 'timeline'].forEach(k => {
        const fn = W3D.spots && W3D.spots[k];
        if (typeof fn === 'function' && !fn._cHook) W3D.spots[k] = wrap(fn);
      });
      if ((n || 0) < 60) setTimeout(() => tick((n || 0) + 1), 500);
    })(0);
  }

  function addSpot() {
    const s = J.spot || { x: 0, y: 520, z: 400, yaw: 0 };
    const go = () => {
      if (window.JFVR) JFVR.fly = true;
      const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: ON');
      W3D.teleportTo(s.x, s.y, s.z, s.yaw == null ? 0 : s.yaw);
      hud('Restored Fowling Pond — about ' + J.acres + ' acres after landfill removal');
    };
    W3D.spots = W3D.spots || {};
    W3D.spots['lake-extent'] = go;
    W3D.spots['historic-lake'] = go;
    W3D.spots['restored-lake'] = go;
    const grp = document.getElementById('go-pond');
    if (grp && !document.getElementById('lakeextentbtn')) {
      const b = document.createElement('button');
      b.id = 'lakeextentbtn'; b.setAttribute('data-w', 'lake-extent');
      b.textContent = 'Restored lake overview';
      grp.appendChild(b);
    }
    const tools = document.querySelector('#ui .tools');
    if (tools && !document.getElementById('lakeextenttool')) {
      const b = document.createElement('button'); b.id = 'lakeextenttool';
      b.textContent = 'Restored lake'; b.onclick = e => { e.stopPropagation(); go(); };
      tools.appendChild(b);
    }
  }

  function build() {
    if (!J || !window.THREE) return;
    const am = buildMask();
    addWater(am);
    flattenTerrain();
    W3D.root.traverse(o => { if (o.name === 'kings-pond') o.visible = false; });
    clipTiles();
    cullTrees();
    buildRing();
    clipRoads();
    clipBuiltHouses();
    addPlaque();
    addContractor();
    hookPlan();
    clipGround();
    addSpot();
    console.log('lakeextent: ' + J.acres + ' ac, ring ' + J.ring.miles + ' mi, landfills removed: ' +
      (J.landfills_removed || []).map(l => l.name).join(', '));
  }
})();
