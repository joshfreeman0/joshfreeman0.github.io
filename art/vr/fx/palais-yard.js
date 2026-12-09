/* Palais de l'Étang du Roi — pit shop yard ("chantier") at the real King Philip St
   working yard, west of the palace hill. Layout from Josh's Nov 2026 photos;
   placement from Esri World Imagery of the shop yard west of the road
   (not Google 3D tiles). Staging only. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {}, P = window.FP_PALAIS, THREE = window.THREE;
  if (!P || !P.register) return;

  /* World origin of the yard local frame: south facade of the garage, mid-door.
     Long axis of the garage is ~17° north of east, matching the real building. */
  /* The real shop yard is at about x=360,z=-32 (west of King Philip St), but the
     restored Fowling Pond in this world covers that land (water y=16.5, ground 13.5).
     The yard is therefore placed on the dry west toe of the palace hill, just inland
     of the VR shoreline, still on the King Philip St side. */
  const CX = 590.0, CZ = -8.0;
  const YPAD = 21.5;                       // flat pad, above the pond (16.5) and the OSM road
  const ANG = -17.3 * Math.PI / 180;
  const CL = Math.cos(ANG), SL = Math.sin(ANG);
  const Lx = CL, Lz = SL;                 // along the facade, left→right when facing the doors (mostly east, a little north)
  const Nx = -SL, Nz = CL;                // out of the doors, into the yard (mostly south)
  const W = (lx, lz) => ({x: CX + lx * Lx + lz * Nx, z: CZ + lx * Lz + lz * Nz});
  const RY = ANG;                         // yaw that aligns a box's local +x with L

  P.yard = {CX, CZ, ANG, YPAD};
  P.inYard = function (x, z) { return x > 505 && x < 690 && z > -95 && z < 80; };
  function padLift(x, z, base) {
    const dx = Math.max(0, 505 - x, x - 690) / 14, dz = Math.max(0, -95 - z, z - 80) / 14;
    const w = Math.max(0, 1 - Math.max(dx, dz));
    if (w <= 0) return base;
    const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
    return base + Math.max(0, YPAD - base) * sm(w);
  }

  function th(x, z) { return W3D.terrainH ? W3D.terrainH(x, z) : 18; }

  function hideWorld(x0, x1, z0, z1) {
    const zero = new THREE.Matrix4().makeScale(0, 0, 0), m4 = new THREE.Matrix4(), p = new THREE.Vector3();
    const box = new THREE.Box3(new THREE.Vector3(x0, -50, z0), new THREE.Vector3(x1, 80, z1));
    const scratch = new THREE.Box3();
    let n = 0;
    const roots = [W3D.root];
    const sc = document.querySelector('a-scene');
    if (sc && sc.object3D && roots.indexOf(sc.object3D) < 0) roots.push(sc.object3D);
    roots.forEach(root => root.traverse(o => {
      if (o.userData && o.userData.palais) return;
      if (o.isInstancedMesh) {
        let ch = false;
        const world = new THREE.Matrix4();
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m4); world.multiplyMatrices(o.matrixWorld, m4); p.setFromMatrixPosition(world);
          if (p.x < x0 - 12 || p.x > x1 + 12 || p.z < z0 - 12 || p.z > z1 + 12) continue;
          o.setMatrixAt(i, zero); ch = true; n++;
        }
        if (ch) o.instanceMatrix.needsUpdate = true;
        return;
      }
      if (!o.isMesh) return;
      const nm = (o.name || '') + ' ' + ((o.parent && o.parent.name) || '');
      if (/palais|hill|terrain|realearth|tile|chantier|pond|lake|water|river|bank/i.test(nm)) return;
      scratch.setFromObject(o);
      if (!scratch.intersectsBox(box)) return;
      const sx = scratch.max.x - scratch.min.x, sz = scratch.max.z - scratch.min.z;
      if (sx > 80 || sz > 80) return;           // leave long roads and huge world meshes
      o.visible = false; n++;
    }));
    P.stats.yardHidden = n;
  }

  function bareTree(K, x, z, h, seed) {
    const y = th(x, z), trunk = 0x5a4634;
    K.cyl('wood', trunk, x, y + h * 0.32, z, 0.18 + h * 0.01, 0.28 + h * 0.014, h * 0.64, 6);
    for (let i = 0; i < 5; i++) {
      const a = seed * 1.7 + i * 2.15, len = h * (0.22 + (i % 3) * 0.08);
      const by = y + h * (0.45 + (i % 4) * 0.08);
      const mx = x + Math.cos(a) * len * 0.42, mz = z + Math.sin(a) * len * 0.42;
      K.add('wood', new THREE.BoxGeometry(0.08, len, 0.08), 0x6a5440, mx, by + Math.sin(0.7) * len * 0.15, mz, 0.55, -a, 0);
    }
  }

  function pine(K, x, z, h) {
    const y = th(x, z);
    K.cyl('wood', 0x3a2c22, x, y + h * 0.22, z, 0.14, 0.22, h * 0.44, 5);
    for (let i = 0; i < 4; i++) {
      const t = 0.35 + i * 0.16, r = (1.1 - i * 0.2) * h * 0.22;
      K.add('v', new THREE.ConeGeometry(r, h * 0.28, 6), 0x2d4a2e, x, y + h * t, z, 0, 0, 0);
    }
  }

  function sapling(K, x, z, h, seed) {
    const y = th(x, z);
    K.cyl('wood', 0x5a4634, x, y + h * 0.4, z, 0.04, 0.07, h * 0.8, 4);
    for (let i = 0; i < 3; i++) {
      const a = seed + i * 2.1, len = h * 0.35;
      K.add('wood', new THREE.CylinderGeometry(0.02, 0.035, len, 3), 0x6a5440,
        x + Math.cos(a) * len * 0.25, y + h * 0.55, z + Math.sin(a) * len * 0.25, 0.6, a, 0);
    }
  }

  function brushPile(K, x, z, s, seed) {
    const y = th(x, z);
    for (let i = 0; i < 14; i++) {
      const a = seed + i * 1.9, r = (0.3 + (i % 5) * 0.15) * s;
      const col = (i % 3 === 0) ? 0x4a5a32 : (i % 3 === 1) ? 0x6a5a3a : 0x8a7a52;
      const bx = x + Math.cos(a) * r * 0.4, bz = z + Math.sin(a) * r * 0.4;
      const len = s * (0.5 + (i % 4) * 0.2), thick = 0.04 + (i % 3) * 0.03;
      K.add('wood', new THREE.CylinderGeometry(thick * 0.5, thick, len, 4), col,
        bx, y + 0.2 + (i % 5) * 0.12 * s, bz, 0.3 + (i % 4) * 0.3, a, (i % 5) * 0.4);
    }
    K.add('v', new THREE.IcosahedronGeometry(s * 0.45, 0), 0x4a5530, x, y + s * 0.28, z, 0, seed, 0, 1.2, 0.7, 1.1);
    K.add('v', new THREE.IcosahedronGeometry(s * 0.35, 0), 0x6b5a38, x + s * 0.2, y + s * 0.22, z - s * 0.1, 0.4, seed * 2, 0.2);
  }

  function jersey(K, x, y, z, ry) {
    K.box('concrete', 0x9a9a96, x, y + 0.32, z, 0.45, 0.64, 3.05, ry);
    K.box('concrete', 0xa8a8a4, x, y + 0.72, z, 0.28, 0.22, 3.05, ry);
  }

  function lego(K, x, y, z, w, d, h, col) {
    const u = 0.75;
    for (let iy = 0; iy < h; iy++) for (let ix = 0; ix < w; ix++) for (let iz = 0; iz < d; iz++) {
      const jitter = ((ix * 3 + iz * 7 + iy * 5) % 5) * 0.01;
      K.box('concrete', col || (iy % 2 ? 0x5a584e : 0x4e4c44),
        x + (ix - (w - 1) / 2) * u, y + 0.35 + iy * 0.7, z + (iz - (d - 1) / 2) * u,
        0.72, 0.66, 0.72, jitter);
    }
  }

  function pile(K, x, y, z, r, h, col) {
    K.add('sand', new THREE.ConeGeometry(r, h, 8), col || 0xc8b888, x, y + h * 0.45, z, 0, 0, 0);
  }

  function tank(K, x, y, z, len, rad, ry) {
    K.add('silver', new THREE.CylinderGeometry(rad, rad, len, 14), 0xd8dce0, x, y + rad, z, Math.PI / 2, ry, 0);
    for (const s of [-1, 1]) {
      const dx = Math.cos(ry) * s * (len * 0.32), dz = -Math.sin(ry) * s * (len * 0.32);
      K.box('concrete', 0x8a8880, x + dx, y + 0.28, z + dz, 0.55, 0.56, rad * 1.3, ry);
    }
    K.cyl('silver', 0xc8ccd0, x, y + rad * 2 + 0.15, z, 0.18, 0.18, 0.35, 8);
    K.box('v', 0x4a4e52, x, y + rad * 2 + 0.4, z, 0.5, 0.12, 0.5, ry);
  }

  function loader(K, x, y, z, ry, plow) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const p = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z + -lx * s + lz * c];
    let q;
    q = p(0, 1.15, 0); K.box('v', 0xd4c01a, q[0], q[1], q[2], 2.6, 1.3, 1.7, ry);
    q = p(-0.9, 2.0, 0); K.box('v', 0xc8b818, q[0], q[1], q[2], 1.1, 1.0, 1.5, ry);
    q = p(-0.7, 2.15, 0.45); K.box('glass', 0x8ab4c8, q[0], q[1], q[2], 0.7, 0.55, 0.08, ry);
    for (const [lx, lz] of [[0.8, 0.7], [0.8, -0.7], [-0.9, 0.7], [-0.9, -0.7]]) {
      q = p(lx, 0.55, lz); K.cyl('v', 0x222222, q[0], q[1], q[2], 0.55, 0.55, 0.4, 8, ry);
    }
    if (plow) { q = p(2.0, 0.7, 0); K.box('v', 0xc8c8c4, q[0], q[1], q[2], 0.25, 1.1, 2.4, ry); }
    else { q = p(2.1, 0.55, 0); K.box('v', 0xd4c01a, q[0], q[1], q[2], 0.8, 0.2, 1.8, ry); q = p(2.45, 0.25, 0); K.box('v', 0x888880, q[0], q[1], q[2], 0.15, 0.5, 1.8, ry); }
  }

  function dump(K, x, y, z, ry) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const p = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z + -lx * s + lz * c];
    let q;
    q = p(-1.6, 1.2, 0); K.box('v', 0xb01818, q[0], q[1], q[2], 2.0, 1.5, 2.2, ry);
    q = p(-1.5, 2.15, 0.5); K.box('glass', 0x8ab4c8, q[0], q[1], q[2], 1.0, 0.55, 0.08, ry);
    q = p(1.3, 1.6, 0); K.box('v', 0xa01414, q[0], q[1], q[2], 3.4, 1.6, 2.1, ry);
    q = p(2.9, 0.85, 0); K.box('v', 0xc8c8c4, q[0], q[1], q[2], 0.2, 1.3, 2.3, ry);
    for (const [lx, lz] of [[-1.5, 0.85], [-1.5, -0.85], [1.6, 0.85], [1.6, -0.85]]) {
      q = p(lx, 0.5, lz); K.cyl('v', 0x222222, q[0], q[1], q[2], 0.5, 0.5, 0.4, 8, ry);
    }
  }

  function tractor(K, x, y, z, ry) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const p = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z + -lx * s + lz * c];
    let q;
    q = p(0, 1.0, 0); K.box('v', 0x2a2a28, q[0], q[1], q[2], 2.4, 1.2, 1.5, ry);
    q = p(-0.5, 1.85, 0); K.box('v', 0x333330, q[0], q[1], q[2], 1.0, 0.8, 1.3, ry);
    q = p(1.8, 0.7, 0); K.box('v', 0xb0b0aa, q[0], q[1], q[2], 0.2, 1.1, 2.2, ry);
    q = p(-0.7, 0.6, 0.7); K.cyl('v', 0x1a1a1a, q[0], q[1], q[2], 0.6, 0.6, 0.4, 8, ry);
    q = p(-0.7, 0.6, -0.7); K.cyl('v', 0x1a1a1a, q[0], q[1], q[2], 0.6, 0.6, 0.4, 8, ry);
    q = p(0.8, 0.45, 0.6); K.cyl('v', 0x1a1a1a, q[0], q[1], q[2], 0.4, 0.4, 0.35, 8, ry);
    q = p(0.8, 0.45, -0.6); K.cyl('v', 0x1a1a1a, q[0], q[1], q[2], 0.4, 0.4, 0.35, 8, ry);
  }

  function hoopBldg(K, key, col, lx, lz, length, radius, y0, alongL) {
    const n = 10, c = W(lx, lz);
    const prX = alongL ? Nx : Lx, prZ = alongL ? Nz : Lz;
    const yaw = alongL ? RY : RY + Math.PI / 2;
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI, a1 = (i + 1) / n * Math.PI, a = (a0 + a1) / 2;
      const px = c.x + prX * Math.cos(a) * radius;
      const pz = c.z + prZ * Math.cos(a) * radius;
      const py = y0 + Math.sin(a) * radius;
      const seg = (a1 - a0) * radius + 0.08;
      K.add(key, new THREE.BoxGeometry(length + 0.2, 0.16, seg), col, px, py, pz, a - Math.PI / 2, yaw, 0);
    }
  }

  P.register('chantier', 28, function () {
    const g = new THREE.Group(); g.name = 'palais-chantier'; g.userData.palais = 1;
    const K = P.Kit();

    if (!P._yardWrapped) {
      P._yardWrapped = true;
      const prev = W3D.terrainH;
      W3D.terrainH = (x, z) => padLift(x, z, prev(x, z));
    }
    const Y = YPAD;
    P.yard.Y = Y;

    /* ---- ground: asphalt yard and dirt lot ---- */
    /* asphalt ~ 95 x 70 m, facade at lz=0, yard mostly +lz (south) and +lx (east) */
    const aw = 100, ad = 72;
    const ac = W(18, 28);
    K.box('asphalt', 0xffffff, ac.x, (16.8 + Y + 0.12) / 2, ac.z, aw, (Y + 0.12) - 16.8, ad, RY);
    P.floor(ac.x - 55, ac.x + 55, ac.z - 45, ac.z + 45, Y + 0.08);

    /* dirt / chip lot south of the fence (and a little west) */
    const dc = W(8, 62);
    K.box('chip', 0xffffff, dc.x, (16.8 + Y + 0.1) / 2, dc.z, 120, (Y + 0.1) - 16.8, 56, RY);
    /* west dirt apron by the woods */
    const wc = W(-28, 20);
    K.box('chip', 0xeeeeee, wc.x, (16.8 + Y + 0.1) / 2, wc.z, 32, (Y + 0.1) - 16.8, 86, RY);
    /* mud puddle */
    const pud = W(-4, 68);
    K.box('dirt', 0x4a4034, pud.x, Y + 0.03, pud.z, 8, 0.04, 4.5, RY);

    /* sand / dirt mounds on the hill side of the yard (the pit wall) */
    for (const [lx, lz, r, h, col] of [[88, 0, 7, 3.8, 0xc8b888], [92, 22, 6, 3.2, 0xb8a070], [90, -20, 8, 4.2, 0xc0a878]]) {
      const p = W(lx, lz); pile(K, p.x, Y, p.z, r, h, col);
    }

    /* ---- garage: 30 x 15 x 6 m, doors face +N (into the yard) ---- */
    const GW = 30, GD = 15, GH = 6.0;
    const gcx = 0, gcz = -GD / 2;          // center of the garage in local xz, facade at lz=0
    const gp = W(gcx, gcz);
    const gy = Y;
    /* walls (white corrugated) — leave door openings on the south facade */
    const WT = 0.22;
    /* back (north) wall */
    const back = W(gcx, gcz - GD / 2);
    K.box('corrug', 0xf0eeea, back.x, gy + GH / 2, back.z, GW + 0.2, GH, WT, RY);
    /* east and west walls */
    const west = W(gcx - GW / 2, gcz), east = W(gcx + GW / 2, gcz);
    K.box('corrug', 0xeeece8, west.x, gy + GH / 2, west.z, WT, GH, GD, RY);
    K.box('corrug', 0xeeece8, east.x, gy + GH / 2, east.z, WT, GH, GD, RY);
    /* south facade: left office bay + three door openings + right jambs */
    /* left section 7.5 m, then 3 doors 4.1 m with 0.35 m mullions, right wall ~3.5 m */
    const doors = [-4.6, 0.0, 4.6];        // door centers in local x (right of the left bay)
    const doorW = 4.1, doorH = 4.5, leftBay = 7.5;
    /* solid south wall as one slab, then we'll "cut" visually with door slabs in front */
    const south = W(gcx, 0);
    /* left bay wall */
    const leftC = W(gcx - GW / 2 + leftBay / 2, 0);
    K.box('corrug', 0xf2f0ec, leftC.x, gy + GH / 2, leftC.z, leftBay, GH, WT, RY);
    /* lintel over the doors (from top of doors to roof) */
    const lintelC = W(0, 0);
    K.box('corrug', 0xf2f0ec, lintelC.x, gy + doorH + (GH - doorH) / 2, lintelC.z, GW, GH - doorH, WT, RY);
    /* mullions and right end */
    const rightW = GW / 2 - (4.6 + doorW / 2);
    const rightC = W(4.6 + doorW / 2 + rightW / 2, 0);
    K.box('corrug', 0xf2f0ec, rightC.x, gy + doorH / 2, rightC.z, Math.max(0.4, rightW), doorH, WT, RY);
    for (let i = 0; i < 2; i++) {
      const mx = (doors[i] + doors[i + 1]) / 2;
      const mp = W(mx, 0);
      K.box('corrug', 0xf0eeea, mp.x, gy + doorH / 2, mp.z, 0.38, doorH, WT, RY);
    }
    /* left jamb of first door */
    const lj = W(doors[0] - doorW / 2 - 0.18, 0);
    K.box('corrug', 0xf0eeea, lj.x, gy + doorH / 2, lj.z, 0.36, doorH, WT, RY);

    /* concrete base strip */
    const base = W(gcx, gcz);
    K.box('concrete', 0x9a9892, base.x, gy + 0.4, base.z, GW + 0.3, 0.8, GD + 0.3, RY);
    /* door kick plates */
    doors.forEach(dx => {
      const p = W(dx, 0.02);
      K.box('concrete', 0x8e8c86, p.x, gy + 0.45, p.z, doorW - 0.1, 0.9, 0.18, RY);
    });

    /* three white overhead doors with window rows */
    doors.forEach(dx => {
      const frame = W(dx, 0.04);
      K.box('v', 0x6a6a68, frame.x, gy + doorH / 2, frame.z, doorW, doorH, 0.12, RY);
      const p = W(dx, 0.12);
      K.box('corrug', 0xf7f7f4, p.x, gy + 0.95 + (doorH - 1.05) / 2, p.z, doorW - 0.28, doorH - 1.15, 0.1, RY);
      for (let k = 0; k < 4; k++) {
        const wx = dx - 1.35 + k * 0.9;
        const wp = W(wx, 0.2);
        K.box('v', 0x5a5a58, wp.x, gy + 3.55, wp.z, 0.82, 0.64, 0.04, RY);
        K.box('glass', 0x9ab0c0, wp.x, gy + 3.55, wp.z, 0.7, 0.52, 0.07, RY);
      }
    });

    /* personnel door + red sign + small windows on the left bay */
    const pd = W(gcx - GW / 2 + 1.4, 0.1);
    K.box('v', 0xe8e6e2, pd.x, gy + 1.25, pd.z, 1.0, 2.2, 0.08, RY);
    K.box('v', 0x888880, pd.x, gy + 1.25, pd.z, 1.08, 2.28, 0.04, RY);
    const sign = W(gcx - GW / 2 + 3.6, 0.12);
    K.box('v', 0xb43a20, sign.x, gy + 2.15, sign.z, 1.6, 1.1, 0.06, RY);
    for (let k = 0; k < 3; k++) {
      const wp = W(gcx - GW / 2 + 5.4 + k * 0.7, 0.12);
      K.box('glass', 0x9ab0c0, wp.x, gy + 3.4, wp.z, 0.5, 0.5, 0.05, RY);
    }

    /* low-pitch roof + dark fascia */
    const ridge = W(gcx, gcz);
    K.box('corrugd', 0x6a6c70, ridge.x, gy + GH + 0.35, ridge.z, GW + 0.8, 0.18, GD + 0.8, RY);
    /* slight pitch: two slabs */
    const rf1 = W(gcx, gcz + GD * 0.2);
    const rf2 = W(gcx, gcz - GD * 0.2);
    K.add('corrugd', new THREE.BoxGeometry(GW + 0.9, 0.14, GD / 2 + 0.5), 0x5e6064,
      rf1.x, gy + GH + 0.55, rf1.z, 0.12, RY, 0);
    K.add('corrugd', new THREE.BoxGeometry(GW + 0.9, 0.14, GD / 2 + 0.5), 0x5e6064,
      rf2.x, gy + GH + 0.7, rf2.z, -0.12, RY, 0);
    /* fascia band */
    const fas = W(gcx, 0.05);
    K.box('corrugd', 0x4a4c50, fas.x, gy + GH - 0.15, fas.z, GW + 0.4, 0.4, 0.2, RY);

    /* garage colliders (AABB approximations) */
    const gbb = [gp.x - 16, gp.x + 16, gp.z - 10, gp.z + 10];
    P.wall(west.x - 0.4, west.x + 0.4, west.z - 8, west.z + 8, gy, gy + GH);
    P.wall(east.x - 0.4, east.x + 0.4, east.z - 8, east.z + 8, gy, gy + GH);
    P.wall(back.x - 16, back.x + 16, back.z - 0.4, back.z + 0.4, gy, gy + GH);
    P.floor(gbb[0], gbb[1], gbb[2], gbb[3], gy + 0.12);

    /* ---- hoop / fabric storage, behind and right of the garage ---- */
    const hoopLx = 28, hoopLz = -6, hoopLen = 30, hoopR = 8;
    hoopBldg(K, 'corrug', 0xf4f2ea, hoopLx, hoopLz, hoopLen, hoopR, gy, true);
    /* end walls */
    const he1 = W(hoopLx - hoopLen / 2, hoopLz), he2 = W(hoopLx + hoopLen / 2, hoopLz);
    K.box('corrug', 0xf0eeea, he1.x, gy + 3.2, he1.z, 0.16, 6.4, hoopR * 2, RY);
    K.box('corrug', 0xf0eeea, he2.x, gy + 3.2, he2.z, 0.16, 6.4, hoopR * 2, RY);
    const mouth = W(hoopLx, hoopLz + hoopR - 0.15);
    K.box('v', 0x2a2a28, mouth.x, gy + 2.6, mouth.z, 8, 5.0, 0.08, RY);
    P.wall(Math.min(he1.x, he2.x) - 2, Math.max(he1.x, he2.x) + 2, Math.min(he1.z, he2.z) - 2, Math.max(he1.z, he2.z) + 2, gy, gy + 2);
    P.floor(Math.min(he1.x, he2.x) - 2, Math.max(he1.x, he2.x) + 2, Math.min(he1.z, he2.z) - 8, Math.max(he1.z, he2.z) + 8, gy + 0.1);

    /* ---- equipment in front of the hoop ---- */
    const l1 = W(22, 10), l2 = W(27, 12), tr = W(32, 11), du = W(24, 16);
    loader(K, l1.x, gy, l1.z, RY + Math.PI * 0.05, false);
    loader(K, l2.x, gy, l2.z, RY - Math.PI * 0.08, true);
    dump(K, du.x, gy, du.z, RY + Math.PI * 0.92);
    tractor(K, tr.x, gy, tr.z, RY + Math.PI * 0.15);

    /* ---- lego-block bins + sand/salt, right of the loaders ---- */
    const bins = [[40, 2], [44, 2], [48, 2], [52, 2], [56, 1], [40, -2], [48, -2]];
    bins.forEach(([lx, lz], i) => {
      const p = W(lx, lz);
      lego(K, p.x, gy, p.z, 3, 2, 3 + (i % 2), i % 2 ? 0x4a4840 : 0x58564e);
    });
    const sa1 = W(44, 0.2), sa2 = W(52, 0.4);
    pile(K, sa1.x, gy, sa1.z, 3.2, 2.8, 0xd2c49a);
    pile(K, sa2.x, gy, sa2.z, 2.6, 2.2, 0xe8e0d0);

    /* lone bare tree behind the bins */
    const tree = W(46, -8);
    bareTree(K, tree.x, tree.z, 14, 3.2);

    /* ---- fuel tanks, Quonset, container, jersey barriers (east side) ---- */
    const t1 = W(62, 8), t2 = W(70, 14);
    /* tanks long axis roughly along local Z (N–S), so we look along them when facing the hill (east) */
    const tankYaw = RY + Math.PI / 2;
    tank(K, t1.x, gy, t1.z, 6.2, 1.35, tankYaw);
    tank(K, t2.x, gy, t2.z, 10.2, 1.55, tankYaw);
    /* pump stand between them */
    const pump = W(66, 11);
    K.box('v', 0x4a4a48, pump.x, gy + 0.7, pump.z, 0.8, 1.4, 0.6, RY);
    K.box('v', 0xc8a020, pump.x, gy + 1.5, pump.z, 0.5, 0.2, 0.4, RY);

    /* Quonset behind the small tank */
    const qn = W(62, 2);
    hoopBldg(K, 'corrug', 0xc8ccd0, 62, 2, 12, 3.6, gy, true);
    const qf = W(62, 2 + 3.5);
    K.box('v', 0xe6dcb8, qf.x, gy + 1.8, qf.z, 7, 3.6, 0.14, RY);
    K.box('v', 0x2a2a28, qf.x, gy + 1.5, qf.z, 2.4, 2.6, 0.08, RY);

    /* white container to the right of the large tank */
    const ct = W(76, 18);
    K.box('corrug', 0xe8ecee, ct.x, gy + 1.3, ct.z, 6.1, 2.6, 2.45, tankYaw);
    /* doors on the near end */
    const ctd = W(76, 18 + 1.15);
    K.box('v', 0xd0d4d8, ctd.x, gy + 1.3, ctd.z, 2.3, 2.2, 0.08, RY);
    K.box('v', 0x4a5060, ctd.x - Lx * 0.6, gy + 1.3, ctd.z - Lz * 0.6, 1.0, 2.05, 0.06, RY);
    K.box('v', 0x4a5060, ctd.x + Lx * 0.6, gy + 1.3, ctd.z + Lz * 0.6, 1.0, 2.05, 0.06, RY);

    /* jersey barriers in front of the tanks */
    for (let i = 0; i < 7; i++) {
      const p = W(58 + i * 0.15, 6 + i * 2.2);
      jersey(K, p.x, gy, p.z, tankYaw);
    }
    /* a few more along the east edge */
    for (let i = 0; i < 4; i++) {
      const p = W(80, 8 + i * 3.2);
      jersey(K, p.x, gy, p.z, RY);
    }
    /* orange cones */
    for (const [lx, lz] of [[56, 10], [60, 16], [78, 22]]) {
      const p = W(lx, lz);
      K.add('v', new THREE.ConeGeometry(0.18, 0.7, 6), 0xe06010, p.x, gy + 0.4, p.z, 0, 0, 0);
    }

    /* ---- chain-link fence around the yard ---- */
    const fenceRuns = [
      /* south fence, with a gate gap near lx=8 */
      [-30, 48, 4, 48], [14, 48, 78, 48],
      /* east fence (toward the road / hill) */
      [78, 48, 78, -8],
      /* north fence, behind the garage and hoop */
      [78, -18, 16, -18], [-16, -18, -30, -18],
      /* west fence */
      [-30, -18, -30, 48]
    ];
    function fencePost(x, z, h) {
      const y0 = th(x, z);
      K.cyl('v', 0x2a2a2a, x, y0 + h / 2, z, 0.045, 0.045, h, 5);
    }
    fenceRuns.forEach(([ax, az, bx, bz]) => {
      const a = W(ax, az), b = W(bx, bz);
      const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(2, Math.round(L / 2.6));
      const h = 1.85;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        fencePost(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, h);
      }
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      const yaw = Math.atan2(b.x - a.x, b.z - a.z);
      K.box('v', 0x2e2e2e, mx, Y + 0.08, mz, 0.04, 0.04, L, yaw);
      K.box('v', 0x2e2e2e, mx, Y + h * 0.5, mz, 0.03, 0.03, L, yaw);
      K.box('v', 0x2e2e2e, mx, Y + h - 0.06, mz, 0.04, 0.04, L, yaw);
    });
    /* a couple of leaning posts on the south fence */
    const lean = W(-12, 48);
    K.add('v', new THREE.CylinderGeometry(0.045, 0.045, 2.0, 5), 0x2a2a2a, lean.x + 0.25, Y + 0.85, lean.z, 0.35, RY, 0);

    /* ---- utility pole, far right ---- */
    const pole = W(84, 30);
    K.cyl('wood', 0x5a4a32, pole.x, Y + 5, pole.z, 0.16, 0.2, 10, 6);
    K.box('wood', 0x4a3a28, pole.x, Y + 9.2, pole.z, 2.4, 0.1, 0.1, RY);

    /* ---- woods on the left (west/northwest) of the garage, bare hardwoods + pines ---- */
    const woods = [
      [-22, -6, 11, 1], [-28, -2, 13, 2], [-25, 6, 10, 3], [-32, 8, 12, 4],
      [-30, 16, 9, 5], [-36, 4, 14, 6], [-24, -14, 12, 7], [-34, -10, 11, 8],
      [-40, 0, 15, 9], [-38, 18, 10, 10], [-22, 18, 8, 11], [-18, -16, 9, 12]
    ];
    woods.forEach(([lx, lz, h, seed], i) => {
      const p = W(lx, lz);
      if (i % 4 === 2) pine(K, p.x, p.z, h * 0.85);
      else bareTree(K, p.x, p.z, h, seed);
    });
    /* pines along the far east (hill / road edge) */
    for (let i = 0; i < 8; i++) {
      const p = W(86 + (i % 3) * 3, -10 + i * 8);
      pine(K, p.x, p.z, 9 + (i % 3) * 2);
    }

    /* saplings along the south fence, on the dirt-lot side */
    for (let i = 0; i < 14; i++) {
      const p = W(-26 + i * 7.2 + (i % 3) * 0.8, 50 + (i % 2) * 2.5);
      sapling(K, p.x, p.z, 2.2 + (i % 4) * 0.4, i * 1.3);
    }

    /* brush / branch piles in the dirt lot */
    const piles = [[-16, 64, 3.2, 1], [6, 70, 2.6, 2], [22, 66, 3.8, 3], [-8, 74, 2.2, 4]];
    piles.forEach(([lx, lz, s, seed]) => { const p = W(lx, lz); brushPile(K, p.x, p.z, s, seed); });

    /* a yellow machine just visible at the far right of the exterior view */
    const ym = W(82, 40);
    loader(K, ym.x, gy, ym.z, RY + Math.PI * 0.6, false);

    g.add(K.build('chantier-mass'));
    W3D.root.add(g);
    P.yardGroup = g;
    P.addLOD(g, 1800, CX, CZ);
    P.clearWorld(505, 690, -95, 80, 4);
    P.zones.push({x0: 505, x1: 690, z0: -95, z1: 80, note: 'chantier'});
    const hide = () => hideWorld(500, 700, -110, 100);
    hide();
    setTimeout(hide, 2000);
    setTimeout(hide, 6000);
    setTimeout(hide, 12000);

    /* spots: chantier = inside the yard looking at the garage (photo 5);
       terrain = dirt lot outside the fence looking in (photo 1) */
    const ch = W(2, 28);
    const te = W(2, 66);
    /* yaw ~ 17° looks toward the garage (north-northwest, along -N) */
    const lookGarage = 17.3;
    P.addSpot('palais-chantier', ['chantier', 'palais-yard', 'pit-yard', 'palais-garage'],
      ch.x, 'ground', ch.z, lookGarage, "Chantier du Palais: the shop yard", {menu: 'Chantier (shop yard)'});
    P.addSpot('palais-terrain', ['terrain', 'palais-lot', 'pit-lot'],
      te.x, 'ground', te.z, lookGarage, "Terrain du Palais: the dirt lot outside the fence", {menu: 'Terrain (dirt lot)'});

    P.stats.chantier = {Y, CX, CZ, ANG, YPAD, placed: 'dry-toe-of-hill (real yard is under the restored pond)'};
  });
})();
