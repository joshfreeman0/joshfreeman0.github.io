/* Market Basket + ALDI grocery stores (staging only).
   Josh, Nov 27: "Also add Market Basket and Aldi to the world along with shopping for food
   and the whole system of where it's best to buy."
   Placed on their real Raynham footprints in the geo.json frame. Interiors are simple
   walk-in aisles with shelf prices and a "Where it's best to buy" guide, taken from
   /workspace/grocery-savings/report.md and weekly-list.md (Nov 27, 2026). Prices are
   estimates; shelf prices are what count. Eggs are omitted (Josh keeps chickens).
   Does not edit live /art/vr, the family house, compound, private zones, or the companion. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;

  /* Public store locations only. World metres from geo.json (x east, z south). */
  /* Market Basket #52, 240 Broadway, Raynham — OSM way 215785446 (building=supermarket). */
  /* Main rectangle of OSM way 215785446 (long east and south walls), not the dock jogs. */
  const MB_RECT = [
    [-1389.61, -871.61], [-1327.01, -840.55], [-1288.96, -916.18], [-1351.56, -947.24]
  ];
  const MB_LAT = 41.9368512, MB_LON = -71.0840595;
  /* ALDI, 600 South St W, Raynham — OSM shop node 8786693490 inside Cape Roads Plaza
     (way 215781115). Frontage follows the plaza wall nearest the shop node (~64 m edge). */
  const AL_A = [1882.72, 2659.16], AL_B = [1849.22, 2604.62];
  const AL_LAT = 41.9050791, AL_LON = -71.0454329;
  const AL_FRONT = 36, AL_DEPTH = 28;

  /* Weekly list and guide figures, copied from weekly-list.md / report.md.
     Eggnog and any egg items were stripped. Treat totals were re-summed after that drop. */
  const ALDI_ITEMS = {
    Bakery: [
      ['Specially Selected sourdough loaf', '~$3.49', '(swap for $5.99 MB sourdough)'],
      ["L'oven Fresh sub/hoagie rolls, 6 ct", '~$2.29', '(for home chicken parm subs)']
    ],
    Produce: [
      ['Green leaf lettuce, 1 head', '~$1.69', ''],
      ['Broccoli crowns, ~1 lb', '~$1.89', ''],
      ['Navel oranges, 3-lb bag', '~$2.99', ''],
      ['Carrots, 2-lb bag (soup)', '~$1.49', ''],
      ['Celery, 1 bunch (soup)', '~$1.69', ''],
      ['Yellow onions, 3-lb bag', '~$2.49', '(soup, lasts 2-3 weeks)']
    ],
    Meat: [
      ['Kirkwood boneless chicken breasts, ~2 lb', '~$4.00', '(half parm, half soup)']
    ],
    Dairy: [
      ['Friendly Farms yogurt cups, 6', '~$3.30', '(swap for Stonyfield)'],
      ['Happy Farms shredded mozzarella, 8 oz', '~$2.19', '(subs)']
    ],
    Frozen: [
      ["Season's Choice shredded hash browns, family size", '~$2.79', '(swap for Ore-Ida)']
    ],
    Pantry: [
      ["Chef's Cupboard chicken broth, 32 oz x2", '~$2.78', '(soup)'],
      ['Reggano pasta sauce, 24 oz', '~$1.49', '(subs)'],
      ['Wide noodles, 12-16 oz (soup)', '~$1.49', ''],
      ['Italian bread crumbs (cutlets)', '~$1.29', '']
    ],
    'Paper goods': [
      ['Willow toilet paper, 12 mega rolls', '~$8.79', '(or Boulder paper towels 6 ct, ~$5.95)']
    ]
  };
  const ALDI_TREATS = [
    ['ALDI ice cream, 1.5 qt', '~$3.49', "(swap for Ben & Jerry's)"],
    ["ALDI Baker's Corner chocolate chips", '~$2.29', ''],
    ['ALDI Southern Grove dried cranberries', '~$2.49', '(swap for the cranberry snack)'],
    ['ALDI pudding cups', '~$1.99', '(swap for Kozy Shack)']
  ];
  const MB_ITEMS = {
    Deli: [
      ['MB house roast beef, about 3/4 lb', '~$6.47', '(swap for Cabot brand)']
    ],
    'Dairy (store brand already beats ALDI)': [
      ['MB white American singles, 16 ct', '~$2.39', ''],
      ['MB 1% milk, gallon', '~$2.59', ''],
      ['MB calcium OJ jug', '~$3.59', ''],
      ['MB unsalted butter quarters', '~$2.49', '']
    ],
    Drinks: [
      ['Polar seltzer 12 pk', '~$4.00', ''],
      ['Bottle deposit (returned with the cans)', '~$0.60', '(you get it back)']
    ],
    Household: [
      ['MB free & clear HE laundry', '~$2.99', '']
    ]
  };

  const C = h => new THREE.Color(h);
  const MB_RED = 0xb71c1c, MB_WALL = 0xe6d7b8, MB_ROOF = 0xe6e1d6, MB_TRIM = 0xf4f1ea;
  const AL_NAVY = 0x001e4a, AL_ORANGE = 0xe87722, AL_WALL = 0xd8d9db, AL_ROOF = 0xe6e1d6;
  const ASPHALT = 0x4a4c50, CEMENT = 0xc5c0b4, SHELF = 0x8a8e93, FLOOR_MB = 0xd9d3c6, FLOOR_AL = 0xe8e6e1;

  let sites = {mb: null, aldi: null}, cuts = {};

  function hud(m) { if (W3D.toast) W3D.toast(m, 3500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); }
  function gnd(x, z) { const y = W3D.groundAt ? W3D.groundAt(x, z, 9999) : (W3D.terrainH ? W3D.terrainH(x, z) : 0); return isFinite(y) ? y : 0; }
  function clip(m) { if (W3D.realEarth && W3D.realEarth.clipOurs) W3D.realEarth.clipOurs(m); return m; }
  function ccw(P) { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; }
  function inPoly(L, x, z) { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const a = L[i], b = L[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1] + 1e-12) + a[0]) c = !c; } return c; }
  function segD(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); }
  function nearPoly(L, x, z, m) { if (inPoly(L, x, z)) return true; for (let i = 0; i < L.length; i++) if (segD(x, z, L[i], L[(i + 1) % L.length]) < m) return true; return false; }
  function centroid(P) { let x = 0, z = 0; for (const p of P) { x += p[0]; z += p[1]; } return [x / P.length, z / P.length]; }
  function yawLook(dx, dz) { return Math.atan2(-dx, -dz) * 180 / Math.PI; } /* 0 = north (-z), 90 = west (-x) */
  function dispose(o) { o.traverse(c => { if (c.geometry) c.geometry.dispose(); if (c.material) { const ms = [].concat(c.material); ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } }); }

  function Geo() { this.p = []; this.c = []; this.uv = []; }
  Geo.prototype.tri = function (a, b, c, col, ua, ub, uc) { this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.c.push(col.r, col.g, col.b); this.uv.push(...(ua || [0, 0]), ...(ub || [0, 0]), ...(uc || [0, 1])); };
  Geo.prototype.quad = function (a, b, c, d, col, uv) { uv = uv || [[0, 0], [1, 0], [1, 1], [0, 1]]; this.tri(a, b, c, col, uv[0], uv[1], uv[2]); this.tri(a, c, d, col, uv[0], uv[2], uv[3]); };
  Geo.prototype.box = function (x, y, z, sx, sy, sz, col) {
    const x0 = x - sx / 2, x1 = x + sx / 2, y0 = y, y1 = y + sy, z0 = z - sz / 2, z1 = z + sz / 2;
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col);
  };
  Geo.prototype.mesh = function (mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = !LITE; m.receiveShadow = true;
    m.userData.tris = this.p.length / 9; return m;
  };

  function canvasTex(w, h, fn) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  }
  function signPlane(tex, w, h, x, y, z, ry, name) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), clip(new THREE.MeshBasicMaterial({map: tex, toneMapped: false, side: THREE.DoubleSide, transparent: true})));
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name || 'fpgrocery-sign'; return m;
  }
  function storeSign(text, bg, fg, w, h) {
    return canvasTex(w, h, (g, W, H) => {
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = Math.floor(H * 0.55); g.font = 'bold ' + fs + 'px Arial, Helvetica, sans-serif';
      while (g.measureText(text).width > W * 0.92 && fs > 16) { fs -= 2; g.font = 'bold ' + fs + 'px Arial, Helvetica, sans-serif'; }
      g.fillText(text, W / 2, H / 2 + 2);
    });
  }
  function shelfCard(title, lines, bg, accent) {
    return canvasTex(512, 640, (g, W, H) => {
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = accent; g.fillRect(0, 0, W, 64);
      g.fillStyle = '#fff'; g.font = 'bold 32px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(title, W / 2, 34);
      g.textAlign = 'left'; g.fillStyle = '#1a1a1a';
      let y = 92;
      lines.forEach(row => {
        const [name, price, note] = row;
        g.font = 'bold 22px Arial, Helvetica, sans-serif';
        const wrap = (t, maxW) => { const out = []; let line = ''; t.split(' ').forEach(w => { const n = line ? line + ' ' + w : w; if (g.measureText(n).width > maxW && line) { out.push(line); line = w; } else line = n; }); if (line) out.push(line); return out; };
        wrap(name, 360).forEach(ln => { g.fillText(ln, 18, y); y += 26; });
        g.font = 'bold 24px Arial, Helvetica, sans-serif'; g.textAlign = 'right'; g.fillStyle = accent; g.fillText(price, W - 16, y - 26);
        g.textAlign = 'left'; g.fillStyle = '#1a1a1a';
        if (note) { g.font = '16px Arial, Helvetica, sans-serif'; g.fillStyle = '#444'; g.fillText(note, 18, y); y += 22; g.fillStyle = '#1a1a1a'; }
        y += 10; g.strokeStyle = 'rgba(0,0,0,0.08)'; g.beginPath(); g.moveTo(16, y - 6); g.lineTo(W - 16, y - 6); g.stroke();
      });
      g.font = '14px Arial, Helvetica, sans-serif'; g.fillStyle = '#555'; g.textAlign = 'center';
      g.fillText('Estimates, Nov 2026. Shelf prices are what count.', W / 2, H - 22);
    });
  }
  function guideTex() {
    return canvasTex(1024, 1536, (g, W, H) => {
      g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#001e4a'; g.fillRect(0, 0, W, 120);
      g.fillStyle = '#e87722'; g.fillRect(0, 120, W, 10);
      g.fillStyle = '#fff'; g.font = 'bold 54px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText("Where it's best to buy", W / 2, 52);
      g.font = '22px Arial, Helvetica, sans-serif';
      g.fillText('Raynham weekly list  ·  estimates from the Nov 27, 2026 Market Basket receipt', W / 2, 96);
      const line = (t, x, y, fs, col, align, bold) => { g.fillStyle = col || '#1a1a1a'; g.textAlign = align || 'left'; g.font = (bold ? 'bold ' : '') + (fs || 22) + 'px Arial, Helvetica, sans-serif'; g.fillText(t, x, y); };
      let y = 160;
      line('Plan: Market Basket for fresh, deli and seafood. ALDI for staples.', 40, y, 24, '#111', 'left', true); y += 36;
      line('MB store-brand milk, butter, OJ and singles already beat ALDI — buy those at MB.', 40, y, 22); y += 30;
      line('Last MB basket $112.30. Two-stop weekly list, no treats: ~$71.26 (about $41 less).', 40, y, 22); y += 30;
      line('With optional ALDI treats (pick 1-2): ~$81.52. Prices vary; shelf prices count.', 40, y, 22); y += 44;

      const colHead = (title, x, color) => { g.fillStyle = color; g.fillRect(x - 8, y - 8, 470, 44); line(title, x + 227, y + 16, 24, '#fff', 'center', true); };
      colHead('Buy at ALDI  ·  600 South St W  ·  ~$46.14', 40, '#001e4a');
      colHead('Buy at Market Basket  ·  240 Broadway  ·  ~$25.12', 530, '#b71c1c');
      y += 56;
      const dump = (items, x, y0) => {
        let yy = y0;
        Object.keys(items).forEach(sec => {
          line(sec, x, yy, 20, '#333', 'left', true); yy += 26;
          items[sec].forEach(row => {
            line('• ' + row[0], x, yy, 18, '#1a1a1a');
            line(row[1], x + 454, yy, 18, '#111', 'right', true);
            yy += 24;
          });
          yy += 8;
        });
        return yy;
      };
      const yL = dump(ALDI_ITEMS, 40, y);
      dump(MB_ITEMS, 530, y);
      y = yL + 8;
      line('Optional treats at ALDI (pick 1–2, not every week)  ·  ~$10.26 if you get all four', 40, y, 22, '#111', 'left', true); y += 30;
      ALDI_TREATS.forEach(row => { line('• ' + row[0] + '  ' + row[2], 40, y, 18); line(row[1], 980, y, 18, '#111', 'right', true); y += 24; });
      y += 16;
      g.fillStyle = '#eee8dc'; g.fillRect(28, y, W - 56, 210);
      y += 28;
      line('Tips', 44, y, 24, '#111', 'left', true); y += 30;
      line('• Bring a quarter for the ALDI cart and your own bags. ALDI does not take manufacturer coupons.', 44, y, 18); y += 24;
      line('• Return the Polar cans to get the $0.60 bottle deposit back.', 44, y, 18); y += 24;
      line('• Home chicken soup (4-5 bowls): chicken, broth, carrots, celery, onion, noodles. About $7, ~$1.50 a bowl vs $3.99 MB soup.', 44, y, 18); y += 24;
      line("• Home chicken parm subs (3): bread crumbs, sauce and mozzarella on sub rolls. About $2.50 each vs $6.99 at MB.", 44, y, 18); y += 24;
      line('• Clams and chestnuts ($16.24 last trip) are holiday extras, not on the weekly list. Food is untaxed in MA;', 44, y, 18); y += 24;
      line('  tax applies to toilet paper, laundry and seltzer, about +$1.', 44, y, 18);
      line('Source: grocery-savings weekly list and report, Nov 27 2026. Estimates only.', W / 2, H - 28, 16, '#555', 'center');
    });
  }

  function matVC(hex) { return clip(new THREE.MeshLambertMaterial({color: hex, vertexColors: true, side: THREE.DoubleSide, emissive: new THREE.Color(0x3a3a3a)})); }
  function matFlat(hex) { return clip(new THREE.MeshLambertMaterial({color: hex, vertexColors: true, side: THREE.DoubleSide, emissive: new THREE.Color(0x3a3a3a)})); }

  function faceToward(P, tx, tz) {
    let best = null, bs = -1e9; const c = centroid(P);
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 8) continue;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
      if (nx * (mx - c[0]) + nz * (mz - c[1]) < 0) { nx = -nx; nz = -nz; }
      const s = nx * (tx - mx) + nz * (tz - mz); if (s > bs) { bs = s; best = {a, b, nx, nz, L, mx, mz}; }
    }
    return best;
  }
  function extrudeOpen(G, P, y0, y1, wall, roof, door) {
    if (ccw(P) > 0) P = P.slice().reverse();
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const isDoor = door && ((Math.hypot(a[0] - door.a[0], a[1] - door.a[1]) < 0.8 && Math.hypot(b[0] - door.b[0], b[1] - door.b[1]) < 0.8) ||
        (Math.hypot(a[0] - door.b[0], a[1] - door.b[1]) < 0.8 && Math.hypot(b[0] - door.a[0], b[1] - door.a[1]) < 0.8));
      if (isDoor) {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
        const u0 = (L - door.w) / 2, u1 = u0 + door.w, dh = door.h, sill = door.sill != null ? door.sill : y0;
        const p0 = [a[0], a[1]], p1 = [a[0] + ux * u0, a[1] + uz * u0], p2 = [a[0] + ux * u1, a[1] + uz * u1], p3 = [b[0], b[1]];
        G.quad([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]], wall);
        G.quad([p2[0], y0, p2[1]], [p3[0], y0, p3[1]], [p3[0], y1, p3[1]], [p2[0], y1, p2[1]], wall);
        G.quad([p1[0], y0, p1[1]], [p2[0], y0, p2[1]], [p2[0], sill, p2[1]], [p1[0], sill, p1[1]], wall);
        G.quad([p1[0], sill + dh, p1[1]], [p2[0], sill + dh, p2[1]], [p2[0], y1, p2[1]], [p1[0], y1, p1[1]], wall);
        door.p1 = p1; door.p2 = p2; door.y0 = sill; door.y1 = sill + dh;
      } else {
        G.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], wall);
      }
    }
    const tr = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []);
    for (const [i, j, k] of tr) { const A = P[i], B = P[j], K = P[k]; G.tri([A[0], y1, A[1]], [K[0], y1, K[1]], [B[0], y1, B[1]], roof); }
    return {y0, y1, P};
  }
  function floorPoly(G, P, y, col) {
    const tr = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []);
    for (const [i, j, k] of tr) { const A = P[i], B = P[j], K = P[k]; G.tri([A[0], y, A[1]], [B[0], y, B[1]], [K[0], y, K[1]], col); }
  }
  function padRect(G, x, z, w, d, yaw, y, col) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const cor = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const a = cor(-w / 2, -d / 2), b = cor(w / 2, -d / 2), c2 = cor(w / 2, d / 2), d2 = cor(-w / 2, d / 2);
    G.quad([a[0], y, a[1]], [b[0], y, b[1]], [c2[0], y, c2[1]], [d2[0], y, d2[1]], col);
  }

  function clearTrees(areas, cx, cz, rad) {
    if (!W3D.root) return 0; let n = 0;
    const hit = (x, z) => areas.some(L => Array.isArray(L[0]) ? nearPoly(L, x, z, 3) : Math.hypot(x - L.x, z - L.z) < L.r);
    for (const im of W3D.root.children) {
      if (!im.isInstancedMesh || im.count < 200) continue; const e = im.instanceMatrix.array; let ch = false;
      for (let i = 0; i < im.count; i++) {
        const o = i * 16, x = e[o + 12], z = e[o + 14];
        if (Math.abs(x - cx) > rad || Math.abs(z - cz) > rad || (e[o] === 0 && e[o + 5] === 0)) continue;
        if (hit(x, z)) { e[o] = e[o + 1] = e[o + 2] = e[o + 4] = e[o + 5] = e[o + 6] = e[o + 8] = e[o + 9] = e[o + 10] = 0; ch = true; n++; }
      }
      if (ch) im.instanceMatrix.needsUpdate = true;
    }
    return n;
  }

  function glassDoor(door, nx, nz, name) {
    const mx = (door.p1[0] + door.p2[0]) / 2, mz = (door.p1[1] + door.p2[1]) / 2;
    const w = Math.hypot(door.p2[0] - door.p1[0], door.p2[1] - door.p1[1]);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, door.h * 0.92),
      clip(new THREE.MeshPhongMaterial({color: 0xa8c4d8, transparent: true, opacity: 0.28, shininess: 80, specular: 0xddf0ff, side: THREE.DoubleSide})));
    g.position.set(mx + nx * 0.12, door.y0 + door.h * 0.5, mz + nz * 0.12);
    g.rotation.y = Math.atan2(nx, nz);
    g.name = name; return g;
  }

  function aisleUnit(G, x, y, z, alongX, alongZ, len, deep, h, col) {
    /* a long gondola: base + deck + backboard, aligned with (alongX, alongZ) */
    const ux = alongX, uz = alongZ, rx = uz, rz = -ux;
    const box = (cx, cy, cz, sx, sy, sz, colr) => {
      const P = (lx, ly, lz) => [cx + ux * lx + rx * lz, cy + ly, cz + uz * lx + rz * lz];
      const a = P(-sx / 2, 0, -sz / 2), b = P(sx / 2, 0, -sz / 2), q = P(sx / 2, 0, sz / 2), d = P(-sx / 2, 0, sz / 2);
      const e = P(-sx / 2, sy, -sz / 2), f = P(sx / 2, sy, -sz / 2), g2 = P(sx / 2, sy, sz / 2), h2 = P(-sx / 2, sy, sz / 2);
      G.quad(a, b, f, e, colr); G.quad(b, q, g2, f, colr); G.quad(q, d, h2, g2, colr); G.quad(d, a, e, h2, colr); G.quad(e, f, g2, h2, colr);
    };
    box(x, y, z, len, 0.12, deep, C(0x5a5c60));
    box(x, y + 0.12, z, len, h - 0.12, 0.06, col);
    for (const v of [0.7, 1.4, h - 0.15]) box(x, y + v, z, len - 0.1, 0.04, deep - 0.05, C(0xb0b3b8));
  }

  function aldiPoly() {
    const dx = AL_B[0] - AL_A[0], dz = AL_B[1] - AL_A[1], L = Math.hypot(dx, dz);
    const ux = dx / L, uz = dz / L;
    /* inward = rotate the front direction so it points toward the shop node */
    let ix = -uz, iz = ux;
    const node = [1869.44, 2618.97], mid = [(AL_A[0] + AL_B[0]) / 2, (AL_A[1] + AL_B[1]) / 2];
    if (ix * (node[0] - mid[0]) + iz * (node[1] - mid[1]) < 0) { ix = -ix; iz = -iz; }
    /* project node onto the edge, center a 36 m frontage there, inset 0.4 m */
    let t = ((node[0] - AL_A[0]) * dx + (node[1] - AL_A[1]) * dz) / (L * L); t = Math.max(0.2, Math.min(0.8, t));
    const fx = AL_A[0] + t * dx, fz = AL_A[1] + t * dz;
    const hx = ux * (AL_FRONT / 2), hz = uz * (AL_FRONT / 2);
    const ox = ix * 0.4, oz = iz * 0.4;
    const dxI = ix * AL_DEPTH, dzI = iz * AL_DEPTH;
    const p0 = [fx - hx + ox, fz - hz + oz];
    const p1 = [fx + hx + ox, fz + hz + oz];
    const p2 = [p1[0] + dxI, p1[1] + dzI];
    const p3 = [p0[0] + dxI, p0[1] + dzI];
    return {poly: [p0, p1, p2, p3], front: [p0, p1], inward: [ix, iz], along: [ux, uz], doorMid: [fx + ox, fz + oz], node, fx, fz};
  }

  const GUIDE = {tex: null};
  function getGuide() { return GUIDE.tex || (GUIDE.tex = guideTex()); }

  function addKeep(list) { W3D.keepOut = (W3D.keepOut || []).concat(list); }
  function addCut(key, lat, lon, half, re) {
    if (cuts[key] || !W3D.realEarth || !W3D.realEarth.addCut) return;
    W3D.realEarth.addCut({lat, lon, half, need: re}); cuts[key] = 1;
  }

  function buildMB() {
    if (sites.mb) return sites.mb;
    const P = MB_RECT.map(p => p.slice());
    const c = centroid(P);
    /* front faces Broadway (east of the store, toward the Dunkin' plaza) */
    const front = faceToward(P, -1180, -930);
    const frontG = Math.max(gnd(front.a[0], front.a[1]), gnd(front.b[0], front.b[1]), gnd(front.mx, front.mz));
    const fy0 = frontG + 0.08, y0 = fy0 - 1.4, y1 = fy0 + 7.6;
    const door = {a: front.a, b: front.b, w: 4.6, h: 3.3, sill: fy0};
    const G = new Geo(), F = new Geo(), I = new Geo();
    const ext = extrudeOpen(G, P, y0, y1, C(MB_WALL), C(MB_ROOF), door);
    /* red fascia band along the front edge */
    const ux = (front.b[0] - front.a[0]) / front.L, uz = (front.b[1] - front.a[1]) / front.L;
    const bandY0 = ext.y1 - 1.8, bandY1 = ext.y1 - 0.15;
    G.quad(
      [front.a[0] + front.nx * 0.08, bandY0, front.a[1] + front.nz * 0.08],
      [front.b[0] + front.nx * 0.08, bandY0, front.b[1] + front.nz * 0.08],
      [front.b[0] + front.nx * 0.08, bandY1, front.b[1] + front.nz * 0.08],
      [front.a[0] + front.nx * 0.08, bandY1, front.a[1] + front.nz * 0.08],
      C(MB_RED)
    );
    /* parking apron outside the front */
    const lotC = [front.mx + front.nx * 22, front.mz + front.nz * 22];
    const lotYaw = Math.atan2(front.nx, front.nz);
    const padY = Math.min(gnd(lotC[0], lotC[1]), frontG) + 0.04;
    padRect(F, lotC[0], lotC[1], Math.min(front.L + 8, 52), 36, lotYaw, padY, C(ASPHALT));
    /* sidewalk strip */
    padRect(F, front.mx + front.nx * 4, front.mz + front.nz * 4, Math.min(front.L, 44), 7, lotYaw, Math.max(padY, fy0 - 0.02), C(CEMENT));
    const fy = fy0;
    floorPoly(F, P, fy, C(FLOOR_MB));

    /* interior: aisles inward from the door, right-handed frame (right = along front) */
    const ix = -front.nx, iz = -front.nz; /* into the store */
    const rx = ux, rz = uz;
    const doorMid = [(door.p1[0] + door.p2[0]) / 2, (door.p1[1] + door.p2[1]) / 2];
    const at = (u, w) => [doorMid[0] + rx * u + ix * w, doorMid[1] + rz * u + iz * w];
    const cats = Object.keys(MB_ITEMS);
    const aisleXs = [-8, -3.5, 3.5, 8];
    aisleXs.forEach((u, i) => {
      const p = at(u, 14); aisleUnit(I, p[0], fy, p[1], ix, iz, 18, 1.1, 2.15, C(SHELF));
    });
    /* deli counter on the left as you walk in */
    { const p = at(-11, 8); I.box(p[0], fy, p[1], 1.4, 1.15, 6, C(0xcfc8bc)); }

    const grp = new THREE.Group(); grp.name = 'fpgrocery-mb';
    const mWall = G.mesh(matVC(MB_WALL), 'fpgrocery-mb-walls');
    const mFloor = F.mesh(matFlat(FLOOR_MB), 'fpgrocery-mb-floor');
    const mIn = I.mesh(matFlat(SHELF), 'fpgrocery-mb-aisles');
    grp.add(mWall, mFloor, mIn);
    if (door.p1) grp.add(glassDoor(door, front.nx, front.nz, 'fpgrocery-mb-door'));

    /* fascia lettering + pylon + aisle cards + guide */
    const fascia = storeSign('MARKET BASKET', '#b71c1c', '#ffffff', 2048, 256);
    grp.add(signPlane(fascia, Math.min(front.L * 0.7, 28), 1.5, front.mx + front.nx * 0.2, (bandY0 + bandY1) / 2, front.mz + front.nz * 0.2, Math.atan2(front.nx, front.nz), 'fpgrocery-mb-fascia'));
    const pylonAt = [lotC[0] + front.nx * 8, lotC[1] + front.nz * 8];
    const py = gnd(pylonAt[0], pylonAt[1]);
    const PG = new Geo(); PG.box(pylonAt[0], py, pylonAt[1], 0.35, 7.2, 0.35, C(0x333333)); PG.box(pylonAt[0], py + 5.4, pylonAt[1], 3.6, 1.6, 0.28, C(MB_RED));
    grp.add(PG.mesh(matVC(MB_RED), 'fpgrocery-mb-pylon'));
    grp.add(signPlane(storeSign('MARKET BASKET', '#b71c1c', '#ffffff', 1024, 256), 3.4, 1.35, pylonAt[0] + front.nx * 0.2, py + 6.2, pylonAt[1] + front.nz * 0.2, Math.atan2(front.nx, front.nz), 'fpgrocery-mb-pylon-sign'));

    cats.forEach((cat, i) => {
      const u = aisleXs[i % aisleXs.length];
      const p = at(u + (u > 0 ? 0.7 : -0.7), 8 + (i * 3) % 10);
      const ry = Math.atan2((u > 0 ? -rx : rx), (u > 0 ? -rz : rz));
      grp.add(signPlane(shelfCard(cat, MB_ITEMS[cat], '#fff8ee', '#b71c1c'), 1.35, 1.7, p[0], fy + 1.5, p[1], ry, 'fpgrocery-mb-card'));
    });
    const gp = at(7.5, 5.5);
    grp.add(signPlane(getGuide(), 2.6, 3.9, gp[0], fy + 2.05, gp[1], Math.atan2(-ix, -iz) + Math.PI, 'fpgrocery-mb-guide'));
    /* backer so the guide is readable from both sides of the foyer */
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.7, 4.0, 0.08), clip(new THREE.MeshLambertMaterial({color: 0x3a2a22})));
    back.position.set(gp[0] - ix * 0.06, fy + 2.05, gp[1] - iz * 0.06); back.rotation.y = Math.atan2(-ix, -iz) + Math.PI; back.name = 'fpgrocery-mb-guide-back';
    grp.add(back);

    const cleared = clearTrees([P, {x: lotC[0], z: lotC[1], r: 24}], c[0], c[1], 120);
    addKeep([{x: c[0], z: c[1], r: 80, name: 'Market Basket'}, {x: lotC[0], z: lotC[1], r: 22, name: 'Market Basket lot'}]);
    addCut('mb', MB_LAT, MB_LON, 90, /fpgrocery-mb/);
    W3D.root.add(grp);
    const ux2 = (front.b[0] - front.a[0]) / front.L, uz2 = (front.b[1] - front.a[1]) / front.L;
    const stand = (out, side) => { const x = front.mx + front.nx * out + ux2 * side, z = front.mz + front.nz * out + uz2 * side; return {x, z, y: Math.max(gnd(x, z), padY) + 0.05, yaw: yawLook(-front.nx, -front.nz)}; };
    const spot = stand(24, -9);
    const facade = stand(28, 12);
    const inside = {x: doorMid[0] + ix * 5.5, z: doorMid[1] + iz * 5.5, y: fy + 0.05, yaw: yawLook(ix, iz)};
    const gpY = fy + 2.05, guideRy = Math.atan2(-ix, -iz) + Math.PI;
    const guide = {x: gp[0] + Math.sin(guideRy) * 4.8, z: gp[1] + Math.cos(guideRy) * 4.8, y: fy + 0.05, yaw: yawLook(-Math.sin(guideRy), -Math.cos(guideRy))};
    sites.mb = {grp, spot, facade, inside, guide, door: doorMid, front, fy, cleared, tris: (mWall.userData.tris || 0) + (mFloor.userData.tris || 0) + (mIn.userData.tris || 0)};
    console.log('fpgrocery: Market Basket built, ' + sites.mb.tris + ' tris, ' + cleared + ' trees cleared');
    return sites.mb;
  }

  function buildALDI() {
    if (sites.aldi) return sites.aldi;
    const A = aldiPoly();
    const P = A.poly;
    const front = {a: A.front[0], b: A.front[1], nx: -A.inward[0], nz: -A.inward[1], L: AL_FRONT,
      mx: (A.front[0][0] + A.front[1][0]) / 2, mz: (A.front[0][1] + A.front[1][1]) / 2};
    const frontG = Math.max(gnd(front.a[0], front.a[1]), gnd(front.b[0], front.b[1]), gnd(front.mx, front.mz));
    const fy0 = frontG + 0.08, y0 = fy0 - 1.4, y1 = fy0 + 6.4;
    const door = {a: A.front[0], b: A.front[1], w: 3.8, h: 3.1, sill: fy0};
    const G = new Geo(), F = new Geo(), I = new Geo();
    const ext = extrudeOpen(G, P, y0, y1, C(AL_WALL), C(AL_ROOF), door);
    const bandY0 = ext.y1 - 1.5, bandY1 = ext.y1 - 0.1;
    G.quad(
      [front.a[0] + front.nx * 0.08, bandY0, front.a[1] + front.nz * 0.08],
      [front.b[0] + front.nx * 0.08, bandY0, front.b[1] + front.nz * 0.08],
      [front.b[0] + front.nx * 0.08, bandY1, front.b[1] + front.nz * 0.08],
      [front.a[0] + front.nx * 0.08, bandY1, front.a[1] + front.nz * 0.08],
      C(AL_NAVY)
    );
    /* thin orange underline */
    G.quad(
      [front.a[0] + front.nx * 0.09, bandY0 - 0.16, front.a[1] + front.nz * 0.09],
      [front.b[0] + front.nx * 0.09, bandY0 - 0.16, front.b[1] + front.nz * 0.09],
      [front.b[0] + front.nx * 0.09, bandY0, front.b[1] + front.nz * 0.09],
      [front.a[0] + front.nx * 0.09, bandY0, front.a[1] + front.nz * 0.09],
      C(AL_ORANGE)
    );
    const lotC = [front.mx + front.nx * 18, front.mz + front.nz * 18];
    const lotYaw = Math.atan2(front.nx, front.nz);
    const padY = Math.min(gnd(lotC[0], lotC[1]), frontG) + 0.04;
    padRect(F, lotC[0], lotC[1], 42, 30, lotYaw, padY, C(ASPHALT));
    padRect(F, front.mx + front.nx * 4, front.mz + front.nz * 4, 34, 6, lotYaw, Math.max(padY, fy0 - 0.02), C(CEMENT));
    const fy = fy0;
    floorPoly(F, P, fy, C(FLOOR_AL));

    const ix = A.inward[0], iz = A.inward[1], rx = A.along[0], rz = A.along[1];
    const doorMid = A.doorMid;
    const at = (u, w) => [doorMid[0] + rx * u + ix * w, doorMid[1] + rz * u + iz * w];
    [-7, -2.4, 2.4, 7].forEach(u => { const p = at(u, 12); aisleUnit(I, p[0], fy, p[1], ix, iz, 14, 1.05, 2.05, C(SHELF)); });

    const grp = new THREE.Group(); grp.name = 'fpgrocery-aldi';
    const mWall = G.mesh(matVC(AL_WALL), 'fpgrocery-aldi-walls');
    const mFloor = F.mesh(matFlat(FLOOR_AL), 'fpgrocery-aldi-floor');
    const mIn = I.mesh(matFlat(SHELF), 'fpgrocery-aldi-aisles');
    grp.add(mWall, mFloor, mIn);
    if (door.p1) grp.add(glassDoor(door, front.nx, front.nz, 'fpgrocery-aldi-door'));

    grp.add(signPlane(storeSign('ALDI', '#001e4a', '#ffffff', 1024, 256), Math.min(AL_FRONT * 0.5, 16), 1.2,
      front.mx + front.nx * 0.2, (bandY0 + bandY1) / 2, front.mz + front.nz * 0.2, Math.atan2(front.nx, front.nz), 'fpgrocery-aldi-fascia'));
    const pylonAt = [lotC[0] + front.nx * 6, lotC[1] + front.nz * 6];
    const py = gnd(pylonAt[0], pylonAt[1]);
    const PG = new Geo(); PG.box(pylonAt[0], py, pylonAt[1], 0.3, 6.4, 0.3, C(0x333333)); PG.box(pylonAt[0], py + 4.6, pylonAt[1], 2.8, 1.5, 0.24, C(AL_NAVY));
    grp.add(PG.mesh(matVC(AL_NAVY), 'fpgrocery-aldi-pylon'));
    grp.add(signPlane(storeSign('ALDI', '#001e4a', '#ffffff', 1024, 256), 2.6, 1.25, pylonAt[0] + front.nx * 0.18, py + 5.35, pylonAt[1] + front.nz * 0.18, Math.atan2(front.nx, front.nz), 'fpgrocery-aldi-pylon-sign'));

    const cats = Object.keys(ALDI_ITEMS);
    const aisleXs = [-7, -2.4, 2.4, 7];
    cats.forEach((cat, i) => {
      const u = aisleXs[i % aisleXs.length];
      const p = at(u + (u > 0 ? 0.65 : -0.65), 6 + (i * 2.4) % 8);
      const ry = Math.atan2((u > 0 ? -rx : rx), (u > 0 ? -rz : rz));
      grp.add(signPlane(shelfCard(cat, ALDI_ITEMS[cat], '#f4f6fa', '#001e4a'), 1.3, 1.65, p[0], fy + 1.45, p[1], ry, 'fpgrocery-aldi-card'));
    });
    const tp = at(-7, 16);
    grp.add(signPlane(shelfCard('Optional treats', ALDI_TREATS, '#fff6e8', '#e87722'), 1.3, 1.65, tp[0], fy + 1.45, tp[1], Math.atan2(-rx, -rz), 'fpgrocery-aldi-treats'));
    const gp = at(6.5, 4.5);
    grp.add(signPlane(getGuide(), 2.4, 3.6, gp[0], fy + 1.95, gp[1], Math.atan2(-ix, -iz) + Math.PI, 'fpgrocery-aldi-guide'));
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.7, 0.08), clip(new THREE.MeshLambertMaterial({color: 0x001e4a})));
    back.position.set(gp[0] - ix * 0.06, fy + 1.95, gp[1] - iz * 0.06); back.rotation.y = Math.atan2(-ix, -iz) + Math.PI; back.name = 'fpgrocery-aldi-guide-back';
    grp.add(back);
    /* cart-quarter reminder by the door */
    const qp = at(-4.2, 2.2);
    grp.add(signPlane(storeSign('Carts take a quarter  ·  bring your own bags', '#001e4a', '#ffffff', 1024, 256), 2.4, 0.55, qp[0], fy + 2.3, qp[1], Math.atan2(-ix, -iz) + Math.PI, 'fpgrocery-aldi-quarter'));

    const c = centroid(P);
    const cleared = clearTrees([P, {x: lotC[0], z: lotC[1], r: 22}], c[0], c[1], 90);
    addKeep([{x: c[0], z: c[1], r: 36, name: 'ALDI'}, {x: lotC[0], z: lotC[1], r: 20, name: 'ALDI lot'}]);
    addCut('aldi', AL_LAT, AL_LON, 50, /fpgrocery-aldi/);
    W3D.root.add(grp);
    const stand = (out, side) => { const x = front.mx + front.nx * out + A.along[0] * side, z = front.mz + front.nz * out + A.along[1] * side; return {x, z, y: Math.max(gnd(x, z), padY) + 0.05, yaw: yawLook(-front.nx, -front.nz)}; };
    const spot = stand(22, -7);
    const facade = stand(26, 10);
    const inside = {x: doorMid[0] + ix * 5, z: doorMid[1] + iz * 5, y: fy + 0.05, yaw: yawLook(ix, iz)};
    const guideRy = Math.atan2(-ix, -iz) + Math.PI;
    const guide = {x: gp[0] + Math.sin(guideRy) * 4.6, z: gp[1] + Math.cos(guideRy) * 4.6, y: fy + 0.05, yaw: yawLook(-Math.sin(guideRy), -Math.cos(guideRy))};
    sites.aldi = {grp, spot, facade, inside, guide, door: doorMid, front, fy, cleared, tris: (mWall.userData.tris || 0) + (mFloor.userData.tris || 0) + (mIn.userData.tris || 0)};
    console.log('fpgrocery: ALDI built, ' + sites.aldi.tris + ' tris, ' + cleared + ' trees cleared');
    return sites.aldi;
  }

  function ensure(which) {
    if (!W3D.root || !W3D.terrainH) return null;
    try { return which === 'aldi' ? buildALDI() : buildMB(); }
    catch (e) { console.error('fpgrocery build ' + which, e && e.stack || e); return null; }
  }

  function goTo(which, where) {
    const s = ensure(which); if (!s) return setTimeout(() => goTo(which, where), 300);
    const p = (typeof where === 'string' ? s[where] : where ? s.inside : s.spot) || s.spot;
    if (window.JFVR) JFVR.fly = false;
    const lab = document.querySelector('#flylabel'); if (lab) lab.setAttribute('value', 'Fly: OFF');
    W3D.teleportTo(p.x, undefined, p.z, p.yaw);
    hud(which === 'aldi' ? 'ALDI — 600 South St W, Raynham' : 'Market Basket — 240 Broadway, Raynham');
  }

  W3D.spots = W3D.spots || {};
  W3D.spots['market-basket'] = () => goTo('mb', 'spot');
  W3D.spots.marketbasket = W3D.spots['market-basket'];
  W3D.spots['market-basket-in'] = () => goTo('mb', 'inside');
  W3D.spots['market-basket-guide'] = () => goTo('mb', 'guide');
  W3D.spots.aldi = () => goTo('aldi', 'spot');
  W3D.spots['aldi-raynham'] = W3D.spots.aldi;
  W3D.spots['aldi-in'] = () => goTo('aldi', 'inside');
  W3D.spots['aldi-guide'] = () => goTo('aldi', 'guide');

  function wireMenus() {
    const enter = (spot) => ev => { if (ev) ev.preventDefault(); if (typeof window.goWorld === 'function') window.goWorld(spot); else if (W3D.spots[spot]) W3D.spots[spot](); };
    const pond = document.querySelector('#gs-pond .jf-body') || document.getElementById('go-far') || document.getElementById('ui');
    const add2d = (id, label, spot) => {
      if (!pond || document.getElementById(id)) return;
      const b = document.createElement('button'); b.id = id; b.type = 'button'; b.textContent = label;
      b.addEventListener('click', enter(spot)); pond.appendChild(b);
      const home = () => { const body = document.querySelector('#gs-pond .jf-body'); if (body && b.parentNode !== body) body.appendChild(b); };
      setTimeout(home, 800); setTimeout(home, 2500); setTimeout(home, 6000);
    };
    add2d('marketbasketlink', 'Market Basket (Broadway, Raynham)', 'market-basket');
    add2d('aldilink', 'ALDI (South St W, Raynham)', 'aldi');
    const bar = document.getElementById('vrbar');
    const addVR = (id, label, color, spot) => {
      if (!bar || document.getElementById(id)) return;
      const p = document.createElement('a-plane'); p.id = id; p.className = 'btn';
      p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:' + color);
      const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#fff'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005');
      p.appendChild(t); p.addEventListener('click', enter(spot)); bar.appendChild(p);
    };
    addVR('jfv-marketbasket', 'Market Basket', '#b71c1c', 'market-basket');
    addVR('jfv-aldi', 'ALDI', '#001e4a', 'aldi');
  }

  const BUILD_D = 900, DROP_D = 1400;
  const _v = new THREE.Vector3();
  function tick() {
    if (!window.W3D_READY || !W3D.root || !W3D.terrainH || !W3D.active) return;
    const cam = document.querySelector('a-scene') && document.querySelector('a-scene').camera; if (!cam) return;
    cam.getWorldPosition(_v);
    const want = (cx, cz, key, build) => {
      const d = Math.hypot(_v.x - cx, _v.z - cz);
      if (!sites[key] && d < BUILD_D) build();
      else if (sites[key] && d > DROP_D) { W3D.root.remove(sites[key].grp); dispose(sites[key].grp); sites[key] = null; }
    };
    /* centroids used only for distance culling */
    want(-1318, -932, 'mb', buildMB);
    const A = aldiPoly(), c = centroid(A.poly);
    want(c[0], c[1], 'aldi', buildALDI);
  }

  (function attach() {
    wireMenus(); setTimeout(wireMenus, 2000); setTimeout(wireMenus, 8000);
    const sc = document.querySelector('a-scene'); if (!sc) return setTimeout(attach, 300);
    const start = () => { if (!W3D.root || !W3D.terrainH) return setTimeout(start, 400); setInterval(tick, 700); tick(); };
    if (window.W3D_READY) start(); else { const iv = setInterval(() => { if (window.W3D_READY) { clearInterval(iv); start(); } }, 400); setTimeout(() => clearInterval(iv), 180000); }
  })();

  window.FP_GROCERY = {
    goMB: () => goTo('mb', 'spot'), goALDI: () => goTo('aldi', 'spot'),
    goMBIn: () => goTo('mb', 'inside'), goALDIIn: () => goTo('aldi', 'inside'),
    goMBGuide: () => goTo('mb', 'guide'), goALDIGuide: () => goTo('aldi', 'guide'),
    goMBFacade: () => goTo('mb', 'facade'), goALDIFacade: () => goTo('aldi', 'facade'),
    built: () => ({mb: !!sites.mb, aldi: !!sites.aldi}),
    sites: () => sites
  };
})();
