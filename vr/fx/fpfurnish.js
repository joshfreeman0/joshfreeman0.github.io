/* Family-home upstairs furnishings (staging only, 2037 house). Waits for window.FP_HOUSE
   and parents low-poly furniture into each room via addFurniture. Does not
   edit B's house files. Local frame: y=0 is the room floor, -z is the pond.
   This is the 2037 family home, not Josh's life today. */
(function () {
  'use strict';
  if (window.FP_FURNISH && FP_FURNISH.version >= 2) return;
  const F = window.FP_FURNISH = {ready: false, version: 2, year: 2037, rooms: {}};
  const C = {
    wood: '#c08a55', dark: '#3b2f28', cream: '#efe4cc', linen: '#f4eee4',
    trim: '#fbfaf5', floor: '#b4865a', rug: '#9a4a36', rug2: '#e6cf9f',
    brass: '#c4a35a', shade: '#f3e2b5', leaf: '#5e9440', pot: '#b0583a',
    frame: '#7a5434', pillow: '#efe6d4', seat: '#7f9e88', blanket: '#8a4e3c',
    blue: '#6ea4d0', yellow: '#f2c230', red: '#d2453a', green: '#4f9a5a',
    teal: '#4f9b8f', coral: '#e07a62', purple: '#8a6ea8', mint: '#b7d4c4',
    blush: '#e8b7b0', sage: '#8faa94', sky: '#9ec9e8', natural: '#e6cf9f'
  };

  function Parts() {
    const list = [];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eul = new THREE.Euler();
    const col = new THREE.Color(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
    function add(geo, color, x, y, z, ry, sy) {
      eul.set(0, ry || 0, 0, 'YXZ'); q.setFromEuler(eul);
      scl.set(1, sy || 1, 1); m4.compose(pos.set(x, y, z), q, scl);
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.applyMatrix4(m4); if (!g.attributes.normal) g.computeVertexNormals();
      list.push([g, color]); geo.dispose();
    }
    return {
      box(w, h, d, x, y, z, color, ry) { add(new THREE.BoxGeometry(w, h, d), color, x, y, z, ry); },
      cyl(r0, r1, h, seg, x, y, z, color) { add(new THREE.CylinderGeometry(r0, r1, h, seg || 8, 1, false), color, x, y, z); },
      ball(r, det, x, y, z, color, sy) { add(new THREE.IcosahedronGeometry(r, det || 0), color, x, y, z, 0, sy); },
      empty() { return !list.length; },
      mesh(name, kind) {
        let n = 0; for (const [g] of list) n += g.attributes.position.count;
        const P = new Float32Array(n * 3), N = new Float32Array(n * 3), V = new Float32Array(n * 3);
        let o = 0;
        for (const [g, c] of list) {
          const p = g.attributes.position, nn = g.attributes.normal; col.set(c);
          for (let i = 0; i < p.count; i++, o++) {
            P[o * 3] = p.getX(i); P[o * 3 + 1] = p.getY(i); P[o * 3 + 2] = p.getZ(i);
            N[o * 3] = nn.getX(i); N[o * 3 + 1] = nn.getY(i); N[o * 3 + 2] = nn.getZ(i);
            V[o * 3] = col.r; V[o * 3 + 1] = col.g; V[o * 3 + 2] = col.b;
          }
          g.dispose();
        }
        list.length = 0;
        const G = new THREE.BufferGeometry();
        G.setAttribute('position', new THREE.BufferAttribute(P, 3));
        G.setAttribute('normal', new THREE.BufferAttribute(N, 3));
        G.setAttribute('color', new THREE.BufferAttribute(V, 3));
        G.computeBoundingSphere();
        const mat = kind === 'glow'
          ? new THREE.MeshBasicMaterial({vertexColors: true, toneMapped: false})
          : new THREE.MeshLambertMaterial({vertexColors: true});
        const m = new THREE.Mesh(G, mat); m.name = name; m.castShadow = false; m.receiveShadow = false;
        return m;
      }
    };
  }

  function artTex() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    const slots = [
      () => { /* pond at dusk */
        const sk = g.createLinearGradient(0, 0, 0, 128); sk.addColorStop(0, '#f3c98a'); sk.addColorStop(0.45, '#d9896a'); sk.addColorStop(1, '#6a7d8a');
        g.fillStyle = sk; g.fillRect(0, 0, 128, 128);
        g.fillStyle = '#3e6a58'; g.beginPath(); g.moveTo(0, 90); g.lineTo(30, 70); g.lineTo(58, 88); g.lineTo(90, 64); g.lineTo(128, 86); g.lineTo(128, 128); g.lineTo(0, 128); g.fill();
        g.fillStyle = 'rgba(255,220,140,0.85)'; g.beginPath(); g.arc(96, 28, 12, 0, 7); g.fill();
      },
      () => { /* trees */
        g.fillStyle = '#d7e6ef'; g.fillRect(128, 0, 128, 128);
        g.fillStyle = '#b7c99a'; g.fillRect(128, 88, 128, 40);
        for (const [x, h, col] of [[150, 70, '#4f7a3a'], [178, 86, '#3f6a32'], [206, 64, '#5a8a44'], [232, 78, '#456c34']]) {
          g.fillStyle = '#6b5038'; g.fillRect(x - 3, 88, 6, 18);
          g.fillStyle = col; g.beginPath(); g.moveTo(x, 128 - 18 - h); g.lineTo(x + 16, 90); g.lineTo(x - 16, 90); g.fill();
        }
      },
      () => { /* abstract fields */
        g.fillStyle = '#efe4cc'; g.fillRect(256, 0, 128, 128);
        g.fillStyle = '#c9a15a'; g.fillRect(256, 70, 128, 58);
        g.fillStyle = '#7f9e88'; g.fillRect(256, 92, 128, 36);
        g.fillStyle = '#8faac0'; g.beginPath(); g.ellipse(320, 44, 28, 14, 0, 0, 7); g.fill();
      },
      () => { /* soft hills */
        const sk = g.createLinearGradient(384, 0, 384, 128); sk.addColorStop(0, '#f7efe0'); sk.addColorStop(1, '#b7c8d4');
        g.fillStyle = sk; g.fillRect(384, 0, 128, 128);
        g.fillStyle = '#8aaa78'; g.beginPath(); g.ellipse(430, 110, 50, 28, 0, 0, 7); g.fill();
        g.fillStyle = '#6e9460'; g.beginPath(); g.ellipse(490, 118, 44, 24, 0, 0, 7); g.fill();
        g.fillStyle = '#f0d48a'; g.beginPath(); g.arc(470, 30, 10, 0, 7); g.fill();
      }
    ];
    slots.forEach(fn => fn());
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; t.needsUpdate = true;
    return t;
  }

  function picture(group, x, y, z, w, h, nx, nz, slot, tex) {
    const P = Parts();
    const ry = Math.atan2(nx, nz);
    P.box(w + 0.08, h + 0.08, 0.03, 0, 0, 0, C.frame, ry);
    group.add(P.mesh('fp-art-frame', 'solid'));
    const g = new THREE.PlaneGeometry(w, h);
    const u0 = slot / 4 + 0.006, u1 = (slot + 1) / 4 - 0.006;
    const uv = g.attributes.uv;
    uv.setXY(0, u0, 1); uv.setXY(1, u1, 1); uv.setXY(2, u0, 0); uv.setXY(3, u1, 0);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({map: tex, color: 0xffffff}));
    const off = 0.02;
    m.position.set(x + nx * off, y, z + nz * off);
    m.rotation.y = ry;
    m.name = 'fp-art-paint';
    /* frame sits just behind the painting */
    group.children[group.children.length - 1].position.set(x, y, z);
    group.add(m);
  }

  function lamp(S, G, x, y, z) {
    S.cyl(0.045, 0.05, 0.03, 8, x, y + 0.02, z, C.dark);
    S.cyl(0.012, 0.012, 0.22, 6, x, y + 0.14, z, C.brass);
    S.cyl(0.09, 0.07, 0.12, 8, x, y + 0.30, z, C.shade);
    G.cyl(0.06, 0.05, 0.04, 8, x, y + 0.28, z, '#ffe7b0');
  }
  function plant(S, x, z, scale) {
    const k = scale || 1;
    S.cyl(0.11 * k, 0.08 * k, 0.16 * k, 8, x, 0.08 * k, z, C.pot);
    S.ball(0.18 * k, 0, x, 0.28 * k, z, C.leaf, 1.05);
    S.ball(0.12 * k, 0, x + 0.08 * k, 0.34 * k, z + 0.04 * k, '#6ba646');
    S.ball(0.10 * k, 0, x - 0.07 * k, 0.32 * k, z - 0.03 * k, '#558a3a');
  }
  function rug(S, w, d, x, z, c1, c2) {
    S.box(w, 0.015, d, x, 0.01, z, c2 || C.rug2);
    S.box(w - 0.14, 0.02, d - 0.14, x, 0.016, z, c1 || C.rug);
  }
  function bed(S, x, z, len, wid, headX, sheet, blanket, hx) {
    /* headX = -1 if the headboard faces -x, +1 if +x. Mattress centred on (x,z). */
    const hb = 0.07, h = 0.40, mh = 0.18;
    S.box(len + 0.04, 0.10, wid + 0.04, x, 0.20, z, C.wood);
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      S.box(0.06, 0.16, 0.06, x + sx * (len / 2 - 0.08), 0.08, z + sz * (wid / 2 - 0.08), C.dark);
    S.box(len, mh, wid, x, h, z, sheet);
    S.box(len * 0.55, 0.05, wid - 0.04, x - headX * len * 0.12, h + mh / 2 + 0.02, z, blanket);
    S.box(hb, hx || 0.78, wid + 0.06, x + headX * (len / 2 + hb / 2), 0.55, z, C.wood);
    const px = x + headX * (len / 2 - 0.22);
    S.box(0.28, 0.10, wid * 0.36, px, h + mh / 2 + 0.08, z - wid * 0.18, C.pillow);
    S.box(0.28, 0.10, wid * 0.36, px, h + mh / 2 + 0.08, z + wid * 0.18, C.pillow);
  }
  function nightstand(S, x, z) {
    S.box(0.30, 0.44, 0.26, x, 0.24, z, C.wood);
    S.box(0.24, 0.08, 0.02, x, 0.28, z + 0.125, C.dark);
    S.box(0.32, 0.03, 0.28, x, 0.47, z, C.wood);
  }
  function dresser(S, x, z, face) {
    /* face is the direction the drawers look: '-x', '+x', '-z', or '+z'. */
    const alongZ = face === '-x' || face === '+x';
    const w = alongZ ? 0.36 : 0.90, d = alongZ ? 0.90 : 0.36;
    const fx = face === '+x' ? 1 : face === '-x' ? -1 : 0;
    const fz = face === '+z' ? 1 : face === '-z' ? -1 : 0;
    S.box(w, 0.80, d, x, 0.42, z, C.wood);
    for (let i = 0; i < 3; i++) {
      const y = 0.22 + i * 0.22;
      S.box(alongZ ? 0.02 : 0.78, 0.18, alongZ ? 0.78 : 0.02, x + fx * 0.19, y, z + fz * 0.19, C.dark);
      S.box(alongZ ? 0.03 : 0.08, 0.02, alongZ ? 0.08 : 0.03, x + fx * 0.21, y, z + fz * 0.21, C.brass);
    }
    S.box(w + 0.04, 0.04, d + 0.04, x, 0.84, z, C.wood);
  }
  function windowSeat(S, x, z, len) {
    S.box(len, 0.34, 0.40, x, 0.19, z, C.wood);
    S.box(len - 0.06, 0.07, 0.36, x, 0.40, z, C.seat);
    S.box(0.20, 0.12, 0.20, x - len * 0.28, 0.50, z, C.pillow);
    S.box(0.18, 0.10, 0.18, x + len * 0.22, 0.49, z, '#d9a441');
  }
  function bunk(S, x, z, len, wid, accent) {
    const postH = 1.38, rail = 0.08;
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      S.box(0.06, postH, 0.06, x + sx * (len / 2 - 0.03), postH / 2, z + sz * (wid / 2 - 0.03), C.wood);
    S.box(len, 0.06, wid, x, 0.32, z, C.wood);
    S.box(len - 0.06, 0.12, wid - 0.06, x, 0.40, z, accent);
    S.box(0.22, 0.08, wid * 0.4, x - len / 2 + 0.22, 0.50, z, C.pillow);
    S.box(len, 0.06, wid, x, 0.95, z, C.wood);
    S.box(len - 0.06, 0.12, wid - 0.06, x, 1.03, z, accent);
    S.box(0.22, 0.08, wid * 0.4, x - len / 2 + 0.22, 1.13, z, C.pillow);
    S.box(len, rail, 0.04, x, 1.22, z - wid / 2 + 0.02, C.wood);
    S.box(len, rail, 0.04, x, 1.22, z + wid / 2 - 0.02, C.wood);
    /* ladder at the foot (+x), kept inside the bed's z span */
    const lx = x + len / 2 + 0.03, lz = z;
    S.box(0.04, 1.20, 0.04, lx, 0.62, lz - 0.12, C.wood);
    S.box(0.04, 1.20, 0.04, lx, 0.62, lz + 0.12, C.wood);
    for (let i = 0; i < 4; i++) S.box(0.04, 0.03, 0.28, lx, 0.28 + i * 0.28, lz, C.wood);
  }
  function crib(S, x, z, len, wid) {
    S.box(len, 0.08, wid, x, 0.28, z, C.trim);
    S.box(len - 0.08, 0.10, wid - 0.08, x, 0.34, z, C.mint);
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      S.box(0.04, 0.72, 0.04, x + sx * (len / 2 - 0.02), 0.38, z + sz * (wid / 2 - 0.02), C.trim);
    for (const sz of [-1, 1]) {
      for (let i = 0; i < 5; i++) S.box(0.025, 0.42, 0.025, x - len / 2 + 0.12 + i * ((len - 0.24) / 4), 0.52, z + sz * (wid / 2 - 0.02), C.trim);
      S.box(len, 0.04, 0.04, x, 0.74, z + sz * (wid / 2 - 0.02), C.trim);
    }
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 3; i++) S.box(0.025, 0.42, 0.025, x + sx * (len / 2 - 0.02), 0.52, z - wid / 2 + 0.12 + i * ((wid - 0.24) / 2), C.trim);
      S.box(0.04, 0.04, wid, x + sx * (len / 2 - 0.02), 0.74, z, C.trim);
    }
  }
  function toys(S, x, z) {
    S.box(0.42, 0.22, 0.28, x, 0.13, z, C.red);
    S.box(0.36, 0.04, 0.24, x, 0.25, z, C.yellow);
    S.box(0.07, 0.07, 0.07, x - 0.08, 0.30, z, C.blue);
    S.box(0.07, 0.07, 0.07, x + 0.02, 0.30, z + 0.04, C.green);
    S.box(0.07, 0.07, 0.07, x + 0.10, 0.30, z - 0.05, C.yellow);
    S.ball(0.08, 0, x + 0.22, 0.12, z + 0.22, C.coral);
    S.ball(0.09, 0, x - 0.18, 0.34, z, '#f4e0c0'); /* stuffed head */
    S.ball(0.07, 0, x - 0.18, 0.26, z, C.coral, 1.2);
  }

  function master(S, G, tex, group) {
    /* 2037 master. Pond-side room 3.63 x 1.75. King along x, head at west wall; seat at the foot, pond wall. */
    rug(S, 2.30, 1.28, -0.35, 0.08, C.rug, C.rug2);
    bed(S, -0.48, 0.10, 2.00, 1.16, -1, C.linen, C.blanket, 0.82);
    nightstand(S, -1.58, -0.62);
    nightstand(S, -1.58, 0.62);
    lamp(S, G, -1.58, 0.48, -0.62);
    lamp(S, G, -1.58, 0.48, 0.62);
    windowSeat(S, 1.15, -0.60, 1.16);
    dresser(S, 1.55, 0.12, '-x');
    S.cyl(0.07, 0.05, 0.10, 8, 1.55, 0.92, 0.12, C.trim);
    S.ball(0.05, 0, 1.55, 1.02, 0.12, '#f6d34a');
    picture(group, -0.20, 1.15, 0.78, 0.62, 0.40, 0, -1, 0, tex);
  }
  function kidsBunk(S, G, tex, group) {
    /* 2037 kids' room (Linnea and Oskar). Pond-side east room. Bunk along the hall wall, clear of the west door. */
    rug(S, 2.20, 1.10, 0.15, -0.05, C.blue, C.yellow);
    bunk(S, 0.25, 0.36, 1.95, 0.76, C.sky);
    toys(S, -1.20, -0.45);
    S.box(0.36, 0.70, 0.22, 1.50, 0.37, -0.50, C.wood); /* low bookcase */
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++)
      S.box(0.08, 0.14, 0.06, 1.38 + k * 0.10, 0.18 + i * 0.22, -0.40, [C.red, C.yellow, C.blue, C.green][(i + k) % 4]);
    S.box(0.50, 0.32, 0.28, -0.90, 0.18, 0.50, C.green); /* toy bench near the bunk foot aisle */
    S.ball(0.09, 0, -0.90, 0.42, 0.50, C.yellow);
    S.ball(0.07, 0, -0.78, 0.40, 0.42, C.red);
    picture(group, 0.40, 1.05, 0.78, 0.50, 0.36, 0, -1, 1, tex);
  }
  function kidsTwins(S, G, tex, group) {
    /* Back room 3.63 x 1.20: two twins end-to-end against the back wall, aisle toward the hall/door. */
    rug(S, 2.80, 0.80, 0, -0.10, C.purple, C.coral);
    bed(S, -0.90, 0.16, 1.62, 0.66, -1, C.teal, C.yellow, 0.62);
    bed(S, 0.90, 0.16, 1.62, 0.66, 1, C.coral, C.sky, 0.62);
    S.box(0.28, 0.36, 0.22, 0, 0.20, 0.16, C.wood); /* shared cubby between the beds */
    S.box(0.16, 0.08, 0.14, 0, 0.42, 0.16, C.yellow);
    toys(S, -0.20, -0.38);
    S.ball(0.08, 0, 0.35, 0.10, -0.40, C.blue);
    S.box(0.10, 0.10, 0.10, 0.50, 0.07, -0.32, C.green);
    picture(group, 0, 1.05, 0.52, 0.48, 0.32, 0, -1, 2, tex);
  }
  function nursery(S, G, tex, group) {
    /* Back east room: guest daybed + crib. */
    rug(S, 2.40, 0.80, -0.10, -0.08, C.sage, C.blush);
    bed(S, -0.72, 0.16, 1.70, 0.66, -1, C.linen, C.blush, 0.58);
    crib(S, 0.67, 0.16, 1.10, 0.62);
    S.box(0.32, 0.70, 0.70, 1.56, 0.37, -0.12, C.sage); /* changing table on the east wall, aisle side, clear of the west door */
    S.box(0.28, 0.04, 0.62, 1.56, 0.74, -0.12, C.trim);
    S.box(0.14, 0.04, 0.20, 1.56, 0.78, -0.12, C.blush);
    plant(S, -1.55, -0.35, 0.75);
    /* soft mobile over the crib */
    S.cyl(0.004, 0.004, 0.28, 4, 0.67, 1.20, 0.16, C.dark);
    S.cyl(0.10, 0.10, 0.015, 8, 0.67, 1.06, 0.16, C.trim);
    S.ball(0.035, 0, 0.76, 0.98, 0.16, C.blush);
    S.ball(0.035, 0, 0.58, 0.98, 0.16, C.mint);
    S.ball(0.035, 0, 0.67, 0.96, 0.07, C.yellow);
    picture(group, -0.55, 1.00, 0.52, 0.44, 0.30, 0, -1, 3, tex);
  }
  function hall(S, G, tex, group) {
    /* Wide short hall. Stair arrives at +x, -z; keep that corner clear. */
    S.box(3.90, 0.016, 0.58, -0.10, 0.012, 0.22, C.rug2);
    S.box(3.70, 0.022, 0.44, -0.10, 0.018, 0.22, C.rug);
    plant(S, -1.95, 0.32, 1.05);
    picture(group, -1.10, 1.20, 0.58, 0.52, 0.38, 0, -1, 0, tex);
    picture(group, 0.15, 1.20, 0.58, 0.52, 0.38, 0, -1, 2, tex);
    picture(group, 1.35, 1.20, 0.58, 0.48, 0.36, 0, -1, 3, tex);
    /* a second plant would crowd the stair; one only, plus a low bowl on the runner's west end */
    S.cyl(0.08, 0.07, 0.05, 8, -1.40, 0.04, 0.22, C.wood);
  }

  const BUILD = {sw: master, se: kidsBunk, nw: kidsTwins, ne: nursery, hall: hall};
  const LABELS = {
    sw: "Josh's master, 2037 (king bed, nightstands, lamps, rug, dresser, pond window seat)",
    se: "Kids' room, 2037 (bunk bed, toys, bookcase, bright colors; Linnea 8 and Oskar 6)",
    nw: "Kids' room, 2037 (twin beds, toys, bright colors)",
    ne: 'Guest / nursery, 2037 (daybed, crib, changing table, mobile)',
    hall: 'Hall, 2037 (runner, landscape art, plant)'
  };

  let hooked = null, tex = null;
  function furnish() {
    const H = window.FP_HOUSE;
    if (!H || typeof H.addFurniture !== 'function' || !H.rooms) return false;
    if (hooked === H && F.ready) return true;
    if (!window.THREE) return false;
    hooked = H;
    tex = tex || artTex();
    const report = [];
    for (const room of H.rooms) {
      const id = room.id, build = BUILD[id];
      if (!build) continue;
      const S = Parts(), G = Parts();
      const group = new THREE.Group(); group.name = 'fp-furnish-' + id;
      build(S, G, tex, group);
      if (!S.empty()) group.add(S.mesh('fp-furnish-' + id + '-solid', 'solid'));
      if (!G.empty()) group.add(G.mesh('fp-furnish-' + id + '-glow', 'glow'));
      if (!H.addFurniture(id, group)) {
        console.warn('fp-furnish: addFurniture failed for', id);
        continue;
      }
      group.updateMatrixWorld(true);
      F.rooms[id] = {name: room.name, label: LABELS[id], meshes: group.children.length};
      report.push(id);
    }
    F.ready = report.length > 0;
    F.list = report;
    if (F.ready) console.log('fp-furnish: 2037 house furnished', report.join(', '));
    return F.ready;
  }
  function wait() {
    if (furnish()) return;
    const on = () => furnish();
    window.addEventListener('fp-home-ready', on);
    const sc = document.querySelector('a-scene');
    if (sc) sc.addEventListener('fp-home-ready', on);
    const t0 = Date.now();
    const iv = setInterval(() => { if (furnish() || Date.now() - t0 > 180000) clearInterval(iv); }, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wait);
  else wait();
})();
