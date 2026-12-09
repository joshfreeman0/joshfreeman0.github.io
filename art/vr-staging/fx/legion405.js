/* American Legion Post 405, 291 Mill Street, Raynham, MA (staging only).
   Photo-rebuild of the lodge, lot, back grounds and field to match Josh's
   November 2026 reference photos (not republished). MassGIS roofprint
   centroid 536.7, -718.3; long axis ~19 degrees. Generic unnamed figures
   only; named people go in legion405-people.json. Plaques are blank. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const CX = 536.70, CZ = -718.26;
  const YAW = 19.14 * Math.PI / 180;
  const WHITE = 0xf4f1ea, BLUE = 0x16408a, NAVY = 0x152a58, TRIM = 0xf7f4ee;
  const SHINGLE = 0x9b9ca1, BRICK = 0x8a5340, ASPHALT = 0x323230, GRASS = 0x6a7a4a;
  const CEMENT = 0xc6c1b5, WOOD = 0x6b4a2e, BAR = 0x3d2a1a, SKIN = 0xe0b089;
  const CEDAR = 0x8a6236, STEEL = 0x6a6e72, PAVER = 0x8a8a8a;
  let site = null, added = {floors: [], walls: []}, GY = 20;

  function hud(m) { if (W3D.toast) W3D.toast(m, 3000); else if (window.JFVR && JFVR.hud) JFVR.hud(m); }
  function tH(x, z) { const y = W3D.terrainH ? W3D.terrainH(x, z) : 0; return isFinite(y) ? y : 0; }
  function kit(T) {
    const parts = [], m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3();
    function add(g, color, x, y, z, rx, ry, rz, sx, sy, sz) {
      e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); v.set(x || 0, y || 0, z || 0);
      sc.set(sx || 1, sy == null ? (sx || 1) : sy, sz == null ? (sx || 1) : sz);
      m4.compose(v, q, sc); const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose();
      n.applyMatrix4(m4); parts.push([n, new T.Color(color)]);
    }
    function build() {
      let n = 0; parts.forEach(([g]) => { n += g.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
      parts.forEach(([g, c]) => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
        for (let i = 0; i < g.attributes.position.count; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; }
        o += g.attributes.position.count; g.dispose(); });
      parts.length = 0; const out = new T.BufferGeometry();
      out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3));
      out.setAttribute('color', new T.BufferAttribute(col, 3)); out.computeBoundingSphere(); return out;
    }
    return {add, build};
  }
  function tex(T, w, h, fn, clamp) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace || t.colorSpace; t.anisotropy = 4;
    if (clamp) { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; } else { t.wrapS = t.wrapT = T.RepeatWrapping; }
    return t;
  }
  function worldXZ(lx, lz) {
    const c = Math.cos(YAW), s = Math.sin(YAW);
    return {x: CX + lx * c + lz * s, z: CZ - lx * s + lz * c};
  }
  function groundY(lx, lz) {
    const p = worldXZ(lx, lz);
    return tH(p.x, p.z) - GY;
  }
  function padGeom(T, x0, x1, z0, z1, nx, nz, lift) {
    const geo = new T.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
    geo.rotateX(-Math.PI / 2);
    geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, groundY(pos.getX(i), pos.getZ(i)) + lift);
    }
    pos.needsUpdate = true; geo.computeVertexNormals(); return geo;
  }
  function box(g, mat, w, h, d, x, y, z, rx, ry, rz) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0); g.add(m); return m;
  }

  function clapboard(T) {
    return tex(T, 256, 256, (x, w, h) => {
      x.fillStyle = '#f3f0e8'; x.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        x.fillStyle = y % 32 ? '#ece9e0' : '#f6f3ec';
        x.fillRect(0, y, w, 14);
        x.fillStyle = 'rgba(80,70,60,0.18)'; x.fillRect(0, y + 14, w, 2);
      }
    });
  }
  function shingles(T) {
    return tex(T, 256, 256, (x, w, h) => {
      x.fillStyle = '#8d8e93'; x.fillRect(0, 0, w, h);
      for (let y = 0, r = 0; y < h; y += 14, r++) {
        const off = (r % 2) * 10;
        for (let i = -1; i < 14; i++) {
          const g0 = 132 + ((i * 7 + r * 3) % 22);
          x.fillStyle = 'rgb(' + g0 + ',' + (g0 + 1) + ',' + (g0 + 6) + ')';
          x.fillRect(i * 20 + off + 1, y + 1, 18, 12);
          x.fillStyle = 'rgba(40,40,45,0.18)'; x.fillRect(i * 20 + off + 1, y + 12, 18, 1);
        }
      }
    });
  }
  function brickTex(T) {
    return tex(T, 256, 256, (x, w, h) => {
      x.fillStyle = '#7a4a3a'; x.fillRect(0, 0, w, h);
      for (let y = 0, r = 0; y < h; y += 16, r++) {
        const off = (r % 2) * 16;
        for (let i = -1; i < 10; i++) {
          x.fillStyle = 'rgb(' + (130 + ((i * 11 + r) % 28)) + ',' + (70 + ((i * 5) % 16)) + ',' + (52 + (r % 10)) + ')';
          x.fillRect(i * 32 + off + 1, y + 1, 30, 13);
        }
        x.fillStyle = '#c9c0b4'; x.fillRect(0, y + 14, w, 2);
      }
    });
  }
  function flagTex(T) {
    return tex(T, 640, 336, (g) => {
      const sh = 336 / 13;
      for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 === 0 ? '#bf0a30' : '#fff'; g.fillRect(0, i * sh, 640, sh + 0.5); }
      g.fillStyle = '#002868'; g.fillRect(0, 0, 256, sh * 7);
      g.fillStyle = '#fff';
      const rows = [6, 5, 6, 5, 6, 5, 6, 5, 6];
      for (let r = 0; r < 9; r++) {
        const n = rows[r], y = (r + 0.7) * (sh * 7) / 9;
        for (let s = 0; s < n; s++) {
          const x = ((s + 0.5) / n) * 248 + 4;
          g.beginPath();
          for (let k = 0; k < 5; k++) {
            const a = -Math.PI / 2 + k * 4 * Math.PI / 5;
            (k ? g.lineTo : g.moveTo).call(g, x + Math.cos(a) * 7, y + Math.sin(a) * 7);
          }
          g.closePath(); g.fill();
        }
      }
    }, true);
  }
  function woodFlagTex(T) {
    return tex(T, 320, 168, (g) => {
      const sh = 168 / 13;
      for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 === 0 ? '#8a2a2a' : '#d8cbb0'; g.fillRect(0, i * sh, 320, sh + 0.4); }
      g.fillStyle = '#2a3a68'; g.fillRect(0, 0, 128, sh * 7);
      g.strokeStyle = 'rgba(40,30,20,0.35)'; g.lineWidth = 2;
      for (let y = 0; y < 168; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(320, y); g.stroke(); }
    }, true);
  }
  function buntingTex(T) {
    return tex(T, 512, 280, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const cx = w / 2, cy = 16, R = 250, n = 18;
      for (let i = 0; i < n; i++) {
        const a0 = Math.PI + i * Math.PI / n, a1 = Math.PI + (i + 1) * Math.PI / n;
        g.beginPath(); g.moveTo(cx, cy);
        g.arc(cx, cy, R, a0, a1); g.closePath();
        g.fillStyle = i % 3 === 0 ? '#bf0a30' : (i % 3 === 1 ? '#f4f4f4' : '#002868');
        g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 1; g.stroke();
      }
    }, true);
  }
  function awningTex(T) {
    return tex(T, 512, 160, (x, w, h) => {
      x.fillStyle = '#1a4a96'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#163e80'; for (let i = 0; i < w; i += 28) x.fillRect(i, 0, 10, h);
      x.fillStyle = '#fff'; x.font = 'bold 64px Helvetica, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('POST 405', w / 2, h / 2);
    }, true);
  }
  function lotTex(T) {
    return tex(T, 2048, 1024, (x, w, h) => {
      x.fillStyle = '#2e2e30'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 8000; i++) {
        const n = 36 + ((i * 17) % 18);
        x.fillStyle = 'rgb(' + n + ',' + n + ',' + (n + 1) + ')';
        x.fillRect((i * 47) % w, (i * 29) % h, 3, 2);
      }
      x.strokeStyle = '#f2f2f0'; x.lineWidth = 5;
      const rowY = [180, 520];
      rowY.forEach((y0, ri) => {
        const stallH = 260, stallW = 90, start = 80;
        for (let i = 0; i < 20; i++) x.strokeRect(start + i * stallW, y0, stallW, stallH);
        if (ri === 0) {
          x.beginPath();
          for (let k = 0; k < 14; k++) {
            const hx = 80 + k * 14;
            x.moveTo(hx, y0); x.lineTo(hx + 40, y0 + stallH);
          }
          x.stroke();
        }
      });
      x.lineWidth = 8;
      function arrow(ax, ay, dir) {
        x.beginPath();
        x.moveTo(ax - 40 * dir, ay); x.lineTo(ax + 40 * dir, ay);
        x.moveTo(ax + 16 * dir, ay - 18); x.lineTo(ax + 40 * dir, ay); x.lineTo(ax + 16 * dir, ay + 18);
        x.stroke();
      }
      arrow(900, 470, 1); arrow(1400, 470, 1); arrow(500, 470, -1);
    }, true);
  }
  function ledgeTex(T) {
    return tex(T, 256, 256, (x, w, h) => {
      x.fillStyle = '#6a6c70'; x.fillRect(0, 0, w, h);
      for (let y = 0, r = 0; y < h; y += 14, r++) {
        let xx = (r % 2) * -16;
        while (xx < w) {
          const ww = 28 + ((xx + r * 9) % 36);
          const g0 = 86 + ((xx * 3 + r * 7) % 28);
          x.fillStyle = 'rgb(' + g0 + ',' + (g0 + 1) + ',' + (g0 + 3) + ')';
          x.fillRect(xx + 1, y + 1, ww - 2, 12);
          x.fillStyle = 'rgba(30,30,32,0.25)'; x.fillRect(xx, y + 12, ww, 1);
          xx += ww;
        }
      }
    });
  }
  function plankTex(T) {
    return tex(T, 256, 256, (x, w, h) => {
      x.fillStyle = '#c4a06a'; x.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        x.fillStyle = y % 64 ? '#c8a572' : '#b89560';
        x.fillRect(0, y, w, 30);
        x.fillStyle = 'rgba(60,40,20,0.25)'; x.fillRect(0, y + 30, w, 2);
        for (let k = 0; k < 8; k++) {
          x.fillStyle = 'rgba(80,50,20,0.12)';
          x.fillRect((k * 37 + y) % w, y + 4, 2, 22);
        }
      }
    });
  }
  function panelTex(T) {
    return tex(T, 1024, 1400, (x, w, h) => {
      x.fillStyle = '#1a2740'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#c9a227'; x.lineWidth = 10; x.strokeRect(18, 18, w - 36, h - 36);
      const lines = [
        ['American Legion Post 405', 52, 70],
        ['291 Mill Street, Raynham, Massachusetts', 28, 130],
        ['Post 405 stands on Raynham assessor parcel 8-240A,', 24, 200],
        ['a 4.93-acre lot. The town records the one-story lodge', 24, 236],
        ['as built in 1979, with about 10,760 square feet of', 24, 272],
        ['building area. An adjoining 1.26-acre lot at 0 Mill', 24, 308],
        ['Street (parcel 8-239A) is also held by the post.', 24, 344],
        ['The American Legion was founded in 1919 for veterans', 24, 416],
        ['of the U.S. Armed Forces who served on active duty.', 24, 452],
        ['Post 405 is a non-smoking meeting place for members', 24, 488],
        ['and is also open to the public. Member meetings are', 24, 524],
        ['held on the first Thursday of each month. The kitchen', 24, 560],
        ['is open Wednesday through Sunday.', 24, 596],
        ['The Sgt. 1st Class Jared C. Monti Function Room was', 24, 668],
        ['dedicated here on Veterans Day 2010. It honors Army', 24, 704],
        ['Sgt. 1st Class Jared C. Monti, a Medal of Honor', 24, 740],
        ['recipient. The hall has a dance floor and stage and', 24, 776],
        ['seats about 120 guests.', 24, 812],
        ['The athletic field on the grounds is named the Carl T.', 24, 884],
        ['Sherman Memorial Athletic Field. It is a 300 by 200', 24, 920],
        ['foot grass field used for youth soccer. In this world', 24, 956],
        ['the south edge is held short of the ring road.', 24, 992],
        ['Public facts from the post website, Raynham assessor', 24, 1064],
        ['records, and contemporary news coverage. Member names', 24, 1100],
        ['and families are not shown here.', 24, 1136]
      ];
      x.fillStyle = '#f4f0e6'; x.textAlign = 'left';
      lines.forEach(([t, size, y]) => { x.font = (size > 40 ? 'bold ' : '') + size + 'px Helvetica, Arial, sans-serif'; x.fillText(t, 48, y); });
    }, true);
  }
  function fieldSignTex(T) {
    return tex(T, 768, 192, (x, w, h) => {
      x.fillStyle = '#1a2740'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#c9a227'; x.lineWidth = 8; x.strokeRect(8, 8, w - 16, h - 16);
      x.fillStyle = '#f4f0e6'; x.textAlign = 'center';
      x.font = 'bold 36px Helvetica, Arial, sans-serif'; x.fillText('Carl T. Sherman Memorial Athletic Field', w / 2, 80);
      x.font = '28px Helvetica, Arial, sans-serif'; x.fillText('American Legion Post 405  ·  Raynham', w / 2, 130);
    }, true);
  }

  function defaultPeople() {
    return [
      {id: 'bar-1', role: 'member', outfit: 'legion-cap', lx: -14.5, lz: 0.4, yaw: 90},
      {id: 'bar-2', role: 'guest', outfit: 'casual', lx: -14.5, lz: 2.2, yaw: 90},
      {id: 'table-1', role: 'member', outfit: 'legion-cap', lx: -4.2, lz: 1.0, yaw: 200},
      {id: 'table-2', role: 'guest', outfit: 'casual', lx: -2.4, lz: 1.6, yaw: 20},
      {id: 'table-3', role: 'sal', outfit: 'sal-cap', lx: 5.2, lz: -4.2, yaw: 160},
      {id: 'table-4', role: 'sal', outfit: 'sal-vest', lx: 6.8, lz: -3.5, yaw: -20},
      {id: 'hall-1', role: 'guest', outfit: 'casual', lx: 10.5, lz: -1.0, yaw: -90}
    ];
  }
  function addPerson(T, g, p) {
    const K = kit(T);
    const shirt = p.outfit === 'sal-vest' ? 0x1d3a6e : (p.role === 'sal' ? 0x2c4a2c : (p.role === 'member' ? 0x2a2a32 : 0x4a5a6a));
    const pants = 0x2a2a28;
    K.add(new T.BoxGeometry(0.42, 0.55, 0.24), shirt, 0, 1.25, 0);
    K.add(new T.BoxGeometry(0.4, 0.7, 0.22), pants, 0, 0.62, 0);
    K.add(new T.BoxGeometry(0.12, 0.5, 0.12), shirt, -0.28, 1.2, 0);
    K.add(new T.BoxGeometry(0.12, 0.5, 0.12), shirt, 0.28, 1.2, 0);
    K.add(new T.BoxGeometry(0.11, 0.08, 0.28), 0x222220, -0.12, 0.22, 0.02);
    K.add(new T.BoxGeometry(0.11, 0.08, 0.28), 0x222220, 0.12, 0.22, 0.02);
    K.add(new T.BoxGeometry(0.22, 0.26, 0.22), SKIN, 0, 1.66, 0);
    if (p.outfit === 'legion-cap' || p.outfit === 'sal-cap') {
      const cap = p.outfit === 'sal-cap' ? 0x2a4a2a : 0x1a1a22;
      K.add(new T.CylinderGeometry(0.16, 0.16, 0.08, 10), cap, 0, 1.84, 0);
      K.add(new T.BoxGeometry(0.18, 0.03, 0.12), cap, 0, 1.80, 0.14);
    }
    if (p.outfit === 'sal-vest') {
      K.add(new T.BoxGeometry(0.44, 0.4, 0.08), 0xc9a227, 0, 1.3, 0.12);
    }
    const mesh = new T.Mesh(K.build(), new T.MeshLambertMaterial({vertexColors: true}));
    mesh.position.set(p.lx || 0, (p.ly || 0) + 0.02, p.lz || 0);
    mesh.rotation.y = ((p.yaw || 0) * Math.PI) / 180;
    g.add(mesh);
  }
  function addPeople(T, g, list) {
    (list || []).forEach(p => { if (p && p.skip) return; try { addPerson(T, g, p); } catch (e) { console.warn('legion405 figure', e); } });
  }

  function pine(g, mats, x, z, h) {
    const T = THREE;
    const tr = new T.Mesh(new T.CylinderGeometry(0.16, 0.22, h * 0.35, 6), mats.bark);
    const gy = groundY(x, z);
    tr.position.set(x, gy + h * 0.17, z); g.add(tr);
    const c1 = new T.Mesh(new T.ConeGeometry(h * 0.28, h * 0.55, 7), mats.pine);
    c1.position.set(x, gy + h * 0.55, z); g.add(c1);
    const c2 = new T.Mesh(new T.ConeGeometry(h * 0.18, h * 0.35, 7), mats.pine);
    c2.position.set(x, gy + h * 0.82, z); g.add(c2);
  }
  function bareOak(g, mats, x, z, h) {
    const T = THREE;
    const tr = new T.Mesh(new T.CylinderGeometry(0.22, 0.32, h * 0.7, 6), mats.bark);
    const gy = groundY(x, z);
    tr.position.set(x, gy + h * 0.35, z); g.add(tr);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2, br = new T.Mesh(new T.BoxGeometry(0.08, h * 0.35, 0.08), mats.bark);
      br.position.set(x + Math.cos(a) * 0.6, gy + h * 0.7, z + Math.sin(a) * 0.6);
      br.rotation.z = Math.cos(a) * 0.7; br.rotation.x = Math.sin(a) * 0.5; g.add(br);
    }
  }
  function car(g, x, z, yaw, color) {
    const T = THREE, K = kit(T);
    K.add(new T.BoxGeometry(4.4, 1.1, 1.8), color, 0, 0.7, 0);
    K.add(new T.BoxGeometry(2.4, 0.7, 1.7), 0x9aa3aa, 0.2, 1.5, 0);
    K.add(new T.BoxGeometry(0.08, 0.5, 1.5), 0x7a8a96, -0.9, 1.45, 0);
    K.add(new T.BoxGeometry(0.08, 0.5, 1.5), 0x7a8a96, 1.2, 1.45, 0);
    const wheel = 0x1a1a1a;
    K.add(new T.CylinderGeometry(0.32, 0.32, 0.22, 8), wheel, 1.4, 0.32, 0.85, Math.PI / 2, 0, 0);
    K.add(new T.CylinderGeometry(0.32, 0.32, 0.22, 8), wheel, 1.4, 0.32, -0.85, Math.PI / 2, 0, 0);
    K.add(new T.CylinderGeometry(0.32, 0.32, 0.22, 8), wheel, -1.4, 0.32, 0.85, Math.PI / 2, 0, 0);
    K.add(new T.CylinderGeometry(0.32, 0.32, 0.22, 8), wheel, -1.4, 0.32, -0.85, Math.PI / 2, 0, 0);
    const m = new T.Mesh(K.build(), new T.MeshLambertMaterial({vertexColors: true}));
    m.position.set(x, groundY(x, z), z); m.rotation.y = yaw; g.add(m);
  }
  function motorcycle(g, x, z, yaw, color) {
    const T = THREE, K = kit(T);
    K.add(new T.CylinderGeometry(0.28, 0.28, 0.12, 10), 0x1a1a1a, 0.7, 0.28, 0, 0, 0, Math.PI / 2);
    K.add(new T.CylinderGeometry(0.28, 0.28, 0.12, 10), 0x1a1a1a, -0.65, 0.28, 0, 0, 0, Math.PI / 2);
    K.add(new T.BoxGeometry(1.1, 0.16, 0.18), 0x333333, 0.05, 0.38, 0);
    K.add(new T.BoxGeometry(0.5, 0.22, 0.28), color, 0.05, 0.55, 0);
    K.add(new T.BoxGeometry(0.36, 0.1, 0.28), 0x2a2a28, -0.35, 0.62, 0);
    K.add(new T.BoxGeometry(0.04, 0.4, 0.3), 0x444444, 0.7, 0.7, 0);
    const m = new T.Mesh(K.build(), new T.MeshLambertMaterial({vertexColors: true}));
    m.position.set(x, groundY(x, z), z); m.rotation.y = yaw; g.add(m);
  }
  function colonial(g, mats, x, z, yaw, body, hasGarage) {
    const T = THREE, K = kit(T);
    K.add(new T.BoxGeometry(10, 6.2, 8), body, 0, 3.1, 0);
    K.add(new T.BoxGeometry(0.4, 1.9, 0.12), 0x4a3020, 0, 1.0, 4.06);
    K.add(new T.BoxGeometry(1.1, 1.3, 0.08), 0x88aacc, -2.4, 2.2, 4.05);
    K.add(new T.BoxGeometry(1.1, 1.3, 0.08), 0x88aacc, 2.4, 2.2, 4.05);
    K.add(new T.BoxGeometry(1.1, 1.1, 0.08), 0x88aacc, -2.4, 4.6, 4.05);
    K.add(new T.BoxGeometry(1.1, 1.1, 0.08), 0x88aacc, 2.4, 4.6, 4.05);
    if (hasGarage) {
      K.add(new T.BoxGeometry(6, 3.2, 6), 0xf2f0ea, 8.2, 1.6, 0.4);
      K.add(new T.BoxGeometry(2.4, 2.1, 0.1), 0x888888, 8.2, 1.2, 3.45);
    }
    const gy = groundY(x, z);
    const m = new T.Mesh(K.build(), new T.MeshLambertMaterial({vertexColors: true}));
    m.position.set(x, gy, z); m.rotation.y = yaw; g.add(m);
    const rise = 2.0, plen = Math.hypot(4.2, rise), ang = Math.atan2(rise, 4.2);
    const p1 = new T.Mesh(new T.PlaneGeometry(10.8, plen), mats.shin);
    p1.position.set(x, gy + 6.2 + rise / 2, z); p1.rotation.set(-ang, yaw, 0); g.add(p1);
    const p2 = p1.clone(); p2.rotation.x = ang; g.add(p2);
  }
  function fan(g, mats, x, y, z) {
    const T = THREE;
    const hub = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.08, 8), mats.steel);
    hub.position.set(x, y, z); g.add(hub);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      const bl = new T.Mesh(new T.BoxGeometry(1.1, 0.02, 0.16), mats.wood);
      bl.position.set(x + Math.cos(a) * 0.55, y, z + Math.sin(a) * 0.55);
      bl.rotation.y = a; g.add(bl);
    }
  }

  function build() {
    if (site) return;
    const T = THREE;
    GY = Math.max(tH(CX, CZ), 16.5) + 0.15;
    const root = new T.Group(); root.name = 'post-405';
    root.position.set(CX, GY, CZ); root.rotation.y = YAW;
    const g = root;

    const clap = clapboard(T); clap.repeat.set(2.4, 2);
    const shinMap = shingles(T); shinMap.repeat.set(5, 3);
    const brickMap = brickTex(T); brickMap.repeat.set(1.2, 4);
    const ledgeMap = ledgeTex(T); ledgeMap.repeat.set(2, 2);
    const plankMap = plankTex(T); plankMap.repeat.set(2, 2);
    const mats = {
      clap: new T.MeshLambertMaterial({map: clap, color: 0xf4f2ec}),
      shin: new T.MeshLambertMaterial({map: shinMap, color: 0xc4c6cc, side: T.DoubleSide}),
      brick: new T.MeshLambertMaterial({map: brickMap, color: 0xffffff}),
      white: new T.MeshLambertMaterial({color: WHITE}),
      trim: new T.MeshLambertMaterial({color: TRIM}),
      blue: new T.MeshLambertMaterial({color: BLUE}),
      navy: new T.MeshLambertMaterial({color: NAVY}),
      wood: new T.MeshLambertMaterial({color: WOOD}),
      cedar: new T.MeshLambertMaterial({color: CEDAR}),
      cement: new T.MeshLambertMaterial({color: CEMENT}),
      asph: new T.MeshLambertMaterial({color: ASPHALT}),
      grass: new T.MeshLambertMaterial({color: GRASS}),
      steel: new T.MeshLambertMaterial({color: STEEL}),
      paver: new T.MeshLambertMaterial({color: PAVER}),
      bark: new T.MeshLambertMaterial({color: 0x4a3728}),
      pine: new T.MeshLambertMaterial({color: 0x2f4a32}),
      dry: new T.MeshLambertMaterial({color: 0x8a7a50}),
      water: new T.MeshLambertMaterial({color: 0x3a4a48, transparent: true, opacity: 0.85}),
      ledge: new T.MeshLambertMaterial({map: ledgeMap, color: 0xffffff}),
      plank: new T.MeshLambertMaterial({map: plankMap, color: 0xffffff}),
      black: new T.MeshLambertMaterial({color: 0x1a1a1a}),
      gravel: new T.MeshLambertMaterial({color: 0x8a8680}),
      tan: new T.MeshLambertMaterial({color: 0xc4b08a}),
      dump: new T.MeshLambertMaterial({color: 0x1a4a9a})
    };
    const winMat = new T.MeshLambertMaterial({color: 0x7a92a8});
    const glow = new T.MeshLambertMaterial({color: 0xf0e6c0, emissive: 0x554411});

    // GROUND: dark asphalt lot draped on the real terrain (the lot rises toward Mill St)
    const lotMesh = new T.Mesh(padGeom(T, -24, 26, 7.5, 32, 18, 14, 0.14), mats.asph);
    g.add(lotMesh);
    const lotPaint = new T.Mesh(padGeom(T, -23.7, 25.7, 7.7, 31.8, 18, 14, 0.16), new T.MeshLambertMaterial({map: lotTex(T), color: 0xffffff}));
    g.add(lotPaint);
    // back lawn, also draped so it is not a floating slab
    g.add(new T.Mesh(padGeom(T, -34, 28, -54, 7.5, 16, 16, 0.04), mats.grass));
    g.add(new T.Mesh(padGeom(T, -90, -24, -28, 18, 12, 10, 0.04), mats.grass));
    const walk = new T.Mesh(padGeom(T, -5, 12, 11, 15, 6, 4, 0.18), mats.cement);
    g.add(walk);

    // TALL FRONT-GABLE BLOCK
    const GX0 = -4, GX1 = 9, GZ0 = 3, GZ1 = 11, GH = 5.4, GR = 3.0;
    const GXC = (GX0 + GX1) / 2, GZC = (GZ0 + GZ1) / 2, GW = GX1 - GX0, GD = GZ1 - GZ0;
    box(g, mats.clap, GW, GH, GD, GXC, GH / 2, GZC);
    const gHalf = GW / 2 + 0.3, gPlen = Math.hypot(gHalf, GR), gAng = Math.atan2(GR, gHalf);
    const gR1 = new T.Mesh(new T.PlaneGeometry(GD + 1.0, gPlen + 0.1), mats.shin);
    gR1.position.set(GXC + gHalf / 2, GH + GR / 2, GZC); gR1.rotation.set(0, Math.PI / 2, gAng); g.add(gR1);
    const gR2 = new T.Mesh(new T.PlaneGeometry(GD + 1.0, gPlen + 0.1), mats.shin);
    gR2.position.set(GXC - gHalf / 2, GH + GR / 2, GZC); gR2.rotation.set(0, Math.PI / 2, -gAng); g.add(gR2);
    function gablePoly(atZ, flip) {
      const shp = new T.Shape(); shp.moveTo(-gHalf, 0); shp.lineTo(gHalf, 0); shp.lineTo(0, GR); shp.closePath();
      const mesh = new T.Mesh(new T.ShapeGeometry(shp), mats.clap);
      mesh.position.set(GXC, GH, atZ + (flip ? -0.02 : 0.02)); if (flip) mesh.rotation.y = Math.PI; g.add(mesh);
    }
    gablePoly(GZ1, false); gablePoly(GZ0, true);
    box(g, winMat, 1.1, 1.2, 0.08, -2.4, 2.4, GZ1 + 0.06);
    box(g, mats.trim, 1.2, 1.3, 0.04, -2.4, 2.4, GZ1 + 0.08);
    box(g, winMat, 1.1, 1.0, 0.08, 1.0, 4.4, GZ1 + 0.06);
    box(g, mats.trim, 1.2, 1.1, 0.04, 1.0, 4.4, GZ1 + 0.08);

    // LOWER LONG WING
    const WX0 = -17.5, WX1 = 16, WZ0 = -15.5, WZ1 = 4, WH = 4.2, WR = 2.3;
    const WXC = (WX0 + WX1) / 2, WZC = (WZ0 + WZ1) / 2, WW = WX1 - WX0, WD = WZ1 - WZ0;
    box(g, mats.clap, WW, WH, WD, WXC, WH / 2, WZC);
    const wHalf = WD / 2 + 0.3, wPlen = Math.hypot(wHalf, WR), wAng = Math.atan2(WR, wHalf);
    const wR1 = new T.Mesh(new T.PlaneGeometry(WW + 1.0, wPlen + 0.1), mats.shin);
    wR1.position.set(WXC, WH + WR / 2, WZC + wHalf / 2); wR1.rotation.x = -wAng; g.add(wR1);
    const wR2 = new T.Mesh(new T.PlaneGeometry(WW + 1.0, wPlen + 0.1), mats.shin);
    wR2.position.set(WXC, WH + WR / 2, WZC - wHalf / 2); wR2.rotation.x = wAng; g.add(wR2);
    for (let i = 0; i < 4; i++) {
      const wx = -15 + i * 2.8;
      box(g, winMat, 1.2, 1.1, 0.08, wx, 2.1, WZ1 + 0.06);
      box(g, mats.trim, 1.3, 1.2, 0.04, wx, 2.1, WZ1 + 0.08);
    }
    for (let i = 0; i < 3; i++) {
      const wx = 10.2 + i * 1.8;
      if (wx < 15.2) box(g, winMat, 1.1, 1.1, 0.08, wx, 2.1, WZ1 + 0.06);
    }
    for (let i = 0; i < 6; i++) box(g, winMat, 1.2, 1.1, 0.08, -14 + i * 4.4, 2.1, WZ0 - 0.06);

    // POST OFFICE WING
    const PX0 = 16, PX1 = 23.5, PZ0 = -1, PZ1 = 8, PH = 3.6, PR = 1.6;
    const PXC = (PX0 + PX1) / 2, PZC = (PZ0 + PZ1) / 2, PW = PX1 - PX0, PD = PZ1 - PZ0;
    box(g, mats.clap, PW, PH, PD, PXC, PH / 2, PZC);
    const pHalf = PD / 2 + 0.2, pPlen = Math.hypot(pHalf, PR), pAng = Math.atan2(PR, pHalf);
    const pR1 = new T.Mesh(new T.PlaneGeometry(PW + 0.6, pPlen + 0.08), mats.shin);
    pR1.position.set(PXC, PH + PR / 2, PZC + pHalf / 2); pR1.rotation.x = -pAng; g.add(pR1);
    const pR2 = pR1.clone(); pR2.position.z = PZC - pHalf / 2; pR2.rotation.x = pAng; g.add(pR2);
    box(g, mats.blue, 1.1, 2.15, 0.08, PXC, 1.15, PZ1 + 0.06);
    const awn = new T.Mesh(new T.BoxGeometry(2.8, 0.08, 1.35), new T.MeshLambertMaterial({map: awningTex(T), color: 0xffffff}));
    awn.position.set(PXC, 2.7, PZ1 + 0.85); g.add(awn);
    box(g, mats.black, 0.06, 0.7, 0.06, PXC - 1.2, 2.35, PZ1 + 1.4);
    box(g, mats.black, 0.06, 0.7, 0.06, PXC + 1.2, 2.35, PZ1 + 1.4);
    box(g, mats.steel, 0.08, 8.2, 0.08, PXC + 3.4, 4.1, PZ1 + 2.2);
    const flag = new T.Mesh(new T.PlaneGeometry(2.2, 1.15), new T.MeshLambertMaterial({map: flagTex(T), side: T.DoubleSide}));
    flag.position.set(PXC + 4.5, 7.2, PZ1 + 2.2); g.add(flag);
    for (let i = 0; i < 5; i++) {
      const shb = new T.Mesh(new T.SphereGeometry(0.45 + (i % 2) * 0.1, 8, 6), new T.MeshLambertMaterial({color: 0x3a6a38}));
      shb.position.set(PXC - 2.2 + i * 1.1, 0.45, PZ1 + 1.5); g.add(shb);
    }

    // CHIMNEYS
    box(g, mats.brick, 0.95, 9.4, 0.75, 9.35, 4.7, 2.4);
    box(g, mats.brick, 1.15, 0.22, 0.95, 9.35, 9.5, 2.4);
    box(g, mats.brick, 0.7, 0.28, 0.5, 9.35, 9.7, 2.4);
    box(g, mats.brick, 0.7, 6.6, 0.6, 5.5, 3.3, -11.5);
    box(g, mats.brick, 0.88, 0.18, 0.76, 5.5, 6.7, -11.5);

    // VESTIBULE + raised wooden stair door
    box(g, mats.clap, 3.1, 2.85, 2.5, 0.4, 1.425, GZ1 + 1.25);
    const vR = 0.9, vHalf = 1.7, vPlen = Math.hypot(vHalf, vR), vAng = Math.atan2(vR, vHalf);
    const v1 = new T.Mesh(new T.PlaneGeometry(2.8, vPlen), mats.shin);
    v1.position.set(0.4 + vHalf / 2, 2.85 + vR / 2, GZ1 + 1.25); v1.rotation.set(0, Math.PI / 2, vAng); g.add(v1);
    const v2 = new T.Mesh(new T.PlaneGeometry(2.8, vPlen), mats.shin);
    v2.position.set(0.4 - vHalf / 2, 2.85 + vR / 2, GZ1 + 1.25); v2.rotation.set(0, Math.PI / 2, -vAng); g.add(v2);
    box(g, mats.blue, 1.05, 2.15, 0.08, 0.4, 1.15, GZ1 + 2.54);
    box(g, mats.trim, 1.2, 2.3, 0.04, 0.4, 1.15, GZ1 + 2.58);
    box(g, glow, 0.12, 0.16, 0.16, 1.2, 2.2, GZ1 + 2.55);

    const doorX = 6.2;
    box(g, mats.blue, 1.05, 2.15, 0.08, doorX, 1.95, GZ1 + 0.06);
    box(g, mats.trim, 1.2, 2.3, 0.04, doorX, 1.95, GZ1 + 0.10);
    box(g, mats.wood, 2.2, 0.12, 1.6, doorX, 0.86, GZ1 + 0.9);
    for (let i = 0; i < 4; i++) box(g, mats.wood, 2.0, 0.1, 0.36, doorX, 0.18 + i * 0.18, GZ1 + 1.8 + i * 0.32);
    box(g, mats.wood, 0.08, 1.0, 0.08, doorX - 1.0, 1.4, GZ1 + 0.3);
    box(g, mats.wood, 0.08, 1.0, 0.08, doorX + 1.0, 1.4, GZ1 + 0.3);
    box(g, mats.wood, 0.08, 1.0, 0.08, doorX - 1.0, 1.15, GZ1 + 2.5);
    box(g, mats.wood, 0.08, 1.0, 0.08, doorX + 1.0, 1.15, GZ1 + 2.5);
    box(g, mats.wood, 2.1, 0.06, 0.06, doorX, 1.9, GZ1 + 0.3);
    box(g, mats.wood, 0.06, 0.06, 2.3, doorX - 1.0, 1.7, GZ1 + 1.4);
    box(g, mats.wood, 0.06, 0.06, 2.3, doorX + 1.0, 1.7, GZ1 + 1.4);
    const bun = new T.Mesh(new T.PlaneGeometry(1.6, 0.9), new T.MeshBasicMaterial({map: buntingTex(T), transparent: true, side: T.DoubleSide}));
    bun.position.set(doorX, 1.45, GZ1 + 0.45); g.add(bun);
    box(g, glow, 0.12, 0.16, 0.16, doorX - 0.8, 3.15, GZ1 + 0.16);

    // REAR deck, flat overhang, navy awning
    box(g, mats.cement, 14, 0.12, 4.2, 0, 0.1, WZ0 - 2.0);
    box(g, mats.trim, 14.4, 0.12, 4.4, 0, 3.15, WZ0 - 2.0);
    for (let i = 0; i < 5; i++) box(g, mats.wood, 0.14, 3.1, 0.14, -6 + i * 3, 1.55, WZ0 - 3.9);
    box(g, mats.navy, 6.5, 0.08, 1.6, 0, 2.75, WZ0 - 0.9);
    box(g, mats.black, 0.06, 0.55, 0.06, -3, 2.45, WZ0 - 1.55);
    box(g, mats.black, 0.06, 0.55, 0.06, 3, 2.45, WZ0 - 1.55);
    box(g, mats.blue, 1.05, 2.15, 0.08, 0, 1.15, WZ0 - 0.06);
    for (let i = 0; i < 5; i++) box(g, mats.wood, 1.4, 0.1, 0.34, -7.4, 0.08 + i * 0.12, WZ0 - 4.3 - i * 0.3);
    box(g, mats.wood, 0.08, 0.9, 0.08, -8.05, 0.7, WZ0 - 4.4);
    box(g, mats.wood, 0.08, 0.9, 0.08, -6.75, 0.7, WZ0 - 4.4);

    // Blue commercial dumpster
    const dY = groundY(21.5, 13.5);
    box(g, mats.dump, 2.4, 1.5, 1.5, 21.5, dY + 0.8, 13.5);
    box(g, mats.dump, 2.5, 0.08, 0.8, 21.5, dY + 1.62, 13.1);
    box(g, mats.dump, 2.5, 0.08, 0.8, 21.5, dY + 1.62, 13.9);

    // INTERIOR
    box(g, new T.MeshLambertMaterial({color: 0x6a5340}), 31.5, 0.12, 18.5, -1, 0.16, -5.5);
    box(g, new T.MeshLambertMaterial({color: BAR}), 0.7, 1.1, 8.5, -15.6, 0.7, 0.5);
    box(g, new T.MeshLambertMaterial({color: 0x2a1a10}), 0.74, 0.08, 8.6, -15.6, 1.28, 0.5);
    for (let i = 0; i < 5; i++) {
      const st = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 0.7, 8), mats.wood);
      st.position.set(-14.7, 0.5, -2.6 + i * 1.5); g.add(st);
    }
    [[-4, 1.0], [6, -3.8], [2, -8]].forEach(function (t) {
      box(g, mats.wood, 1.6, 0.08, 1.6, t[0], 0.76, t[1]);
      box(g, mats.wood, 0.1, 0.72, 0.1, t[0], 0.36, t[1]);
    });
    const panel = new T.Mesh(new T.PlaneGeometry(2.4, 3.2), new T.MeshBasicMaterial({map: panelTex(T)}));
    panel.position.set(-16.9, 2.1, -6); panel.rotation.y = Math.PI / 2; g.add(panel);
    for (let i = 0; i < 4; i++) box(g, glow, 0.3, 0.08, 0.3, -10 + i * 7, 3.9, -6);

    // LOT poles, cars, motorcycles
    function lightPole(x, z) {
      const gy = groundY(x, z);
      box(g, mats.steel, 0.12, 6.4, 0.12, x, gy + 3.2, z);
      box(g, glow, 0.5, 0.12, 0.3, x, gy + 6.35, z);
    }
    lightPole(-16, 22); lightPole(-2, 26); lightPole(12, 24); lightPole(22, 16);
    // cars and bikes kept out of the front arrival sightline
    car(g, -14, 20, Math.PI / 2, 0x3a3a40);
    car(g, -10, 26, Math.PI / 2, 0x5a2020);
    car(g, 18, 24, -Math.PI / 2, 0xd8d4cc);
    motorcycle(g, 16.5, 18.2, 0.3, 0x1a1a22);
    motorcycle(g, 17.4, 19.0, 0.15, 0x4a1a1a);

    // Generic houses across the road (no names)
    colonial(g, mats, 8, 70, Math.PI, 0x8a8a8c, false);
    colonial(g, mats, 24, 73, Math.PI, 0xf2f0ea, true);

    // BACK GROUNDS — pavilion
    const pav = new T.Group(); pav.position.y = groundY(-6, -26); g.add(pav);
    const pavX = -6, pavZ = -26;
    box(pav, mats.cement, 8.5, 0.12, 6.5, pavX, 0.06, pavZ);
    const darkPost = new T.MeshLambertMaterial({color: 0x2a2a28});
    [[-3.6, -2.6], [3.6, -2.6], [-3.6, 2.6], [3.6, 2.6], [0, -2.6], [0, 2.6]].forEach(function (p) {
      box(pav, darkPost, 0.16, 3.1, 0.16, pavX + p[0], 1.6, pavZ + p[1]);
    });
    // hip roof (four planes)
    const pavW = 9.0, pavD = 7.0, pavRise = 1.5, pavEave = 3.2;
    const plenZ = Math.hypot(pavD / 2, pavRise), angZ = Math.atan2(pavRise, pavD / 2);
    const pf = new T.Mesh(new T.PlaneGeometry(pavW, plenZ), mats.shin);
    pf.position.set(pavX, pavEave + pavRise / 2, pavZ + pavD / 4); pf.rotation.x = -angZ; pav.add(pf);
    const pb = pf.clone(); pb.position.z = pavZ - pavD / 4; pb.rotation.x = angZ; pav.add(pb);
    const plenX = Math.hypot(pavW / 2, pavRise), angX = Math.atan2(pavRise, pavW / 2);
    const pr = new T.Mesh(new T.PlaneGeometry(pavD, plenX), mats.shin);
    pr.position.set(pavX + pavW / 4, pavEave + pavRise / 2, pavZ);
    pr.rotation.set(0, Math.PI / 2, angX); pav.add(pr);
    const pl = pr.clone(); pl.position.x = pavX - pavW / 4; pl.rotation.set(0, Math.PI / 2, -angX); pav.add(pl);
    // underside string lights + fan + blank plaque
    for (let i = 0; i < 8; i++) {
      const sl = new T.Mesh(new T.SphereGeometry(0.05, 6, 4), new T.MeshLambertMaterial({color: 0xffe8a0, emissive: 0x665522}));
      sl.position.set(pavX - 3 + i * 0.85, 3.05, pavZ); pav.add(sl);
    }
    fan(pav, mats, pavX, 3.05, pavZ - 1.2);
    box(pav, new T.MeshLambertMaterial({color: 0x6a5a3a}), 0.5, 0.35, 0.03, pavX, 2.4, pavZ - 3.25);
    // mesh patio tables + colorful sling chairs
    function patioTable(x, z) {
      const top = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.05, 10), mats.steel);
      top.position.set(x, 0.74, z); pav.add(top);
      box(pav, mats.steel, 0.08, 0.7, 0.08, x, 0.35, z);
    }
    function sling(x, z, yaw, color) {
      box(pav, new T.MeshLambertMaterial({color: color}), 0.55, 0.06, 0.5, x, 0.45, z, 0, yaw, 0);
      box(pav, new T.MeshLambertMaterial({color: color}), 0.55, 0.45, 0.06, x - Math.sin(yaw) * 0.22, 0.7, z - Math.cos(yaw) * 0.22, 0, yaw, 0);
      box(pav, mats.black, 0.04, 0.45, 0.04, x - 0.22, 0.22, z - 0.18);
      box(pav, mats.black, 0.04, 0.45, 0.04, x + 0.22, 0.22, z + 0.18);
    }
    patioTable(pavX - 2, pavZ);
    patioTable(pavX + 2, pavZ + 0.6);
    sling(pavX - 2.7, pavZ + 0.7, 0.5, 0x2a6a3a);
    sling(pavX - 1.3, pavZ - 0.7, 3.4, 0xc45a8a);
    sling(pavX + 1.3, pavZ + 1.3, 0.2, 0x2a5aaa);
    sling(pavX + 2.7, pavZ, 3.6, 0x2a6a3a);

    // FIRE PIT PATIO
    const fp = new T.Group(); fp.position.y = groundY(5, -27); g.add(fp);
    const fpX = 5, fpZ = -27;
    box(fp, mats.cement, 10, 0.1, 8, fpX, 0.05, fpZ);
    // square fire pit: gray paver surround, steel liner and ring
    box(fp, mats.paver, 2.2, 0.4, 2.2, fpX - 2.2, 0.28, fpZ);
    box(fp, mats.steel, 1.5, 0.32, 1.5, fpX - 2.2, 0.3, fpZ);
    const ring = new T.Mesh(new T.TorusGeometry(0.62, 0.05, 8, 16), mats.steel);
    ring.rotation.x = Math.PI / 2; ring.position.set(fpX - 2.2, 0.52, fpZ); fp.add(ring);
    const ember = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.08, 10), new T.MeshLambertMaterial({color: 0x3a2010, emissive: 0x331100}));
    ember.position.set(fpX - 2.2, 0.22, fpZ); fp.add(ember);
    // long paver-block grill / smoker island with a white cover
    box(fp, mats.paver, 3.4, 0.9, 0.9, fpX + 2.4, 0.5, fpZ - 2.2);
    box(fp, mats.white, 3.5, 0.08, 1.0, fpX + 2.4, 1.0, fpZ - 2.2);
    // table on two blue-banded wooden barrels
    function barrel(x, z) {
      const b = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.85, 10), mats.wood);
      b.position.set(x, 0.48, z); fp.add(b);
      const band = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.08, 10), mats.blue);
      band.position.set(x, 0.28, z); fp.add(band);
      const band2 = band.clone(); band2.position.y = 0.68; fp.add(band2);
    }
    barrel(fpX + 2.0, fpZ + 1.6); barrel(fpX + 3.2, fpZ + 1.6);
    box(fp, mats.wood, 2.0, 0.06, 0.9, fpX + 2.6, 0.94, fpZ + 1.6);
    // gray trash cans and propane tanks
    const can = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.85, 10), mats.steel);
    can.position.set(fpX + 4.4, 0.48, fpZ - 2.8); fp.add(can);
    const can2 = can.clone(); can2.position.set(fpX + 4.9, 0.48, fpZ - 2.8); fp.add(can2);
    const tank = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.7, 10), mats.steel);
    tank.position.set(fpX + 4.0, 0.45, fpZ - 3.4); fp.add(tank);
    const tank2 = tank.clone(); tank2.position.x = fpX + 4.35; fp.add(tank2);

    // WOODSHED ~8 m, black lower half, stacked firewood
    const sheds = new T.Group(); sheds.position.y = groundY(15, -24); g.add(sheds);
    const wsX = 15, wsZ = -24;
    box(sheds, mats.black, 8.0, 1.1, 2.6, wsX, 0.55, wsZ);
    box(sheds, new T.MeshLambertMaterial({color: 0xc4b080}), 8.0, 1.5, 0.08, wsX, 1.85, wsZ - 1.25);
    box(sheds, new T.MeshLambertMaterial({color: 0xc4b080}), 0.1, 2.6, 2.6, wsX - 3.95, 1.3, wsZ);
    box(sheds, new T.MeshLambertMaterial({color: 0xc4b080}), 0.1, 2.6, 2.6, wsX + 3.95, 1.3, wsZ);
    box(sheds, mats.black, 8.2, 0.1, 2.8, wsX, 2.65, wsZ);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 10; c++) {
        box(sheds, mats.cedar, 0.7, 0.14, 0.18, wsX - 3.3 + c * 0.72, 0.2 + r * 0.16, wsZ + 0.4);
      }
    }
    // white garden shed, dark roof
    box(sheds, mats.white, 2.4, 2.2, 1.8, 21, 1.1, -22);
    box(sheds, mats.black, 2.6, 0.1, 2.0, 21, 2.25, -22);
    // tan resin shed
    box(sheds, mats.tan, 2.0, 2.0, 1.5, 21.5, 1.0, -26.5);
    box(sheds, mats.black, 2.1, 0.08, 1.6, 21.5, 2.04, -26.5);
    // picnic tables
    function picnic(x, z) {
      box(sheds, mats.wood, 2.0, 0.08, 0.7, x, 0.74, z);
      box(sheds, mats.wood, 0.08, 0.7, 0.6, x - 0.7, 0.35, z);
      box(sheds, mats.wood, 0.08, 0.7, 0.6, x + 0.7, 0.35, z);
      box(sheds, mats.wood, 2.0, 0.06, 0.28, x, 0.42, z - 0.7);
      box(sheds, mats.wood, 2.0, 0.06, 0.28, x, 0.42, z + 0.7);
    }
    picnic(9, -20); picnic(7, -18);

    // WHITE OCTAGONAL GAZEBO at the woods edge
    const gzg = new T.Group(); gzg.position.y = groundY(-17, -34); g.add(gzg);
    const gzX = -17, gzZ = -34;
    const gzR = 2.4;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + Math.PI / 8;
      box(gzg, mats.white, 0.14, 2.5, 0.14, gzX + Math.cos(a) * gzR, 1.25, gzZ + Math.sin(a) * gzR);
    }
    const gzRoof = new T.Mesh(new T.ConeGeometry(3.1, 1.5, 8), mats.shin);
    gzRoof.position.set(gzX, 3.35, gzZ); gzg.add(gzRoof);
    box(gzg, mats.cement, 5.0, 0.1, 5.0, gzX, 0.05, gzZ);
    fan(gzg, mats, gzX, 2.55, gzZ);
    box(gzg, mats.wood, 0.9, 0.06, 0.9, gzX, 0.74, gzZ);

    // COVERED SCREENED PORCH (west rear of the wing)
    const prch = new T.Group(); prch.position.y = groundY(-13, -19); g.add(prch);
    const prX = -13, prZ = -19;
    box(prch, mats.plank, 7.2, 0.1, 4.6, prX, 0.2, prZ);
    // wood plank ceiling
    box(prch, mats.plank, 7.2, 0.08, 4.6, prX, 2.85, prZ);
    // posts and wood rail
    [[-3.4, -2.1], [3.4, -2.1], [-3.4, 2.1], [3.4, 2.1]].forEach(function (p) {
      box(prch, mats.wood, 0.14, 2.7, 0.14, prX + p[0], 1.45, prZ + p[1]);
    });
    box(prch, mats.wood, 7.0, 0.08, 0.08, prX, 1.15, prZ - 2.2);
    box(prch, mats.wood, 0.08, 0.08, 4.4, prX - 3.4, 1.15, prZ);
    box(prch, mats.wood, 0.08, 0.08, 4.4, prX + 3.4, 1.15, prZ);
    // simple screen (thin dark planes)
    const scr = new T.MeshLambertMaterial({color: 0x334433, transparent: true, opacity: 0.25, side: T.DoubleSide});
    const s1 = new T.Mesh(new T.PlaneGeometry(7.0, 1.5), scr); s1.position.set(prX, 2.0, prZ - 2.25); prch.add(s1);
    const s2 = new T.Mesh(new T.PlaneGeometry(4.4, 1.5), scr); s2.position.set(prX - 3.45, 2.0, prZ); s2.rotation.y = Math.PI / 2; prch.add(s2);
    fan(prch, mats, prX, 2.75, prZ);
    // glass table + wicker chairs
    const gt = new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 0.04, 12), new T.MeshLambertMaterial({color: 0xbbd0d8, transparent: true, opacity: 0.45}));
    gt.position.set(prX + 0.8, 0.74, prZ); prch.add(gt);
    box(prch, mats.steel, 0.08, 0.7, 0.08, prX + 0.8, 0.37, prZ);
    function wicker(x, z, yaw) {
      box(prch, mats.tan, 0.55, 0.08, 0.5, x, 0.44, z, 0, yaw, 0);
      box(prch, mats.tan, 0.55, 0.5, 0.08, x, 0.72, z - 0.22, 0, yaw, 0);
    }
    wicker(prX + 0.8, prZ + 0.9, 0); wicker(prX + 0.8, prZ - 0.9, Math.PI);
    // inside wall: stacked gray ledgestone + rustic X-brace TV cabinet
    box(prch, mats.ledge, 7.0, 2.6, 0.12, prX, 1.5, prZ + 2.25);
    // cabinet
    box(prch, mats.cedar, 1.6, 1.1, 0.4, prX - 1.6, 0.75, prZ + 1.95);
    box(prch, mats.wood, 0.06, 0.9, 0.04, prX - 1.6, 0.75, prZ + 2.16);
    box(prch, mats.wood, 1.4, 0.06, 0.04, prX - 1.6, 0.75, prZ + 2.16);
    // X-brace
    const brace = new T.Mesh(new T.BoxGeometry(1.3, 0.05, 0.03), mats.wood);
    brace.position.set(prX - 1.6, 0.75, prZ + 2.18); brace.rotation.z = 0.6; prch.add(brace);
    const brace2 = brace.clone(); brace2.rotation.z = -0.6; prch.add(brace2);
    // vintage helmets (generic, no insignia) + wood US flag on top
    const helm = new T.Mesh(new T.SphereGeometry(0.14, 8, 6), mats.steel);
    helm.position.set(prX - 2.05, 1.42, prZ + 1.95); prch.add(helm);
    const helm2 = helm.clone(); helm2.position.x = prX - 1.15; prch.add(helm2);
    const wflag = new T.Mesh(new T.PlaneGeometry(0.55, 0.3), new T.MeshLambertMaterial({map: woodFlagTex(T), side: T.DoubleSide}));
    wflag.position.set(prX - 1.6, 1.55, prZ + 2.05); prch.add(wflag);
    // plank wood side walls
    box(prch, mats.plank, 0.1, 2.6, 4.4, prX - 3.55, 1.5, prZ);
    box(prch, mats.plank, 0.1, 2.6, 1.6, prX + 3.55, 1.5, prZ + 1.4);

    // MEMORIAL BENCH — cedar 4x4, two side tables, blank plaque, gravel pad
    const mb = new T.Group(); mb.position.y = groundY(-12, -40); g.add(mb);
    const mbX = -12, mbZ = -40;
    box(mb, mats.gravel, 3.6, 0.08, 2.2, mbX, 0.04, mbZ);
    box(mb, mats.cedar, 0.14, 0.45, 0.14, mbX - 0.7, 0.28, mbZ - 0.25);
    box(mb, mats.cedar, 0.14, 0.45, 0.14, mbX + 0.7, 0.28, mbZ - 0.25);
    box(mb, mats.cedar, 0.14, 0.45, 0.14, mbX - 0.7, 0.28, mbZ + 0.25);
    box(mb, mats.cedar, 0.14, 0.45, 0.14, mbX + 0.7, 0.28, mbZ + 0.25);
    box(mb, mats.cedar, 1.8, 0.1, 0.45, mbX, 0.52, mbZ);
    box(mb, mats.cedar, 0.12, 0.4, 0.45, mbX - 0.85, 0.72, mbZ);
    box(mb, mats.cedar, 0.12, 0.4, 0.45, mbX + 0.85, 0.72, mbZ);
    // side tables
    box(mb, mats.cedar, 0.4, 0.06, 0.4, mbX - 1.25, 0.5, mbZ);
    box(mb, mats.cedar, 0.08, 0.44, 0.08, mbX - 1.25, 0.25, mbZ);
    box(mb, mats.cedar, 0.4, 0.06, 0.4, mbX + 1.25, 0.5, mbZ);
    box(mb, mats.cedar, 0.08, 0.44, 0.08, mbX + 1.25, 0.25, mbZ);
    // blank plaque (no names)
    box(mb, new T.MeshLambertMaterial({color: 0x6a5a3a}), 0.35, 0.22, 0.03, mbX, 0.62, mbZ + 0.24);

    // STREAM / pond edge
    const strm = new T.Group(); strm.position.y = groundY(-8, -48); g.add(strm);
    const water = new T.Mesh(new T.CircleGeometry(7.5, 16), mats.water);
    water.rotation.x = -Math.PI / 2; water.position.set(-8, -0.05, -48); strm.add(water);
    const water2 = new T.Mesh(new T.CircleGeometry(4.5, 12), mats.water);
    water2.rotation.x = -Math.PI / 2; water2.position.set(0, -0.05, -51); strm.add(water2);
    for (let i = 0; i < 10; i++) {
      const bush = new T.Mesh(new T.SphereGeometry(0.5 + (i % 3) * 0.15, 6, 5), mats.dry);
      bush.position.set(-16 + i * 2.4, 0.4, -45 - (i % 4) * 1.2); strm.add(bush);
    }

    // TREES — pines and bare oaks along the edges
    [[-24, -22, 9], [-22, -36, 11], [-14, -46, 10], [4, -50, 12], [16, -42, 9], [24, -30, 10],
     [-34, 16, 8], [26, -8, 8], [28, 8, 9], [8, 34, 8], [-18, 34, 8]].forEach(function (t) { pine(g, mats, t[0], t[1], t[2]); });
    [[-20, -30, 10], [-8, -44, 11], [10, -46, 9], [22, -36, 10], [-36, -18, 8]].forEach(function (t) { bareOak(g, mats, t[0], t[1], t[2]); });

    // FIELD — west of the lot, held north of the ring (narrower than the official 300x200 ft).
    const fld = new T.Group(); fld.position.y = groundY(-55, -8); g.add(fld);
    function goalLocal(x, z) {
      box(fld, mats.white, 0.1, 2.2, 0.1, x - 1.8, 1.1, z);
      box(fld, mats.white, 0.1, 2.2, 0.1, x + 1.8, 1.1, z);
      box(fld, mats.white, 3.7, 0.1, 0.1, x, 2.2, z);
      // net (thin)
      const net = new T.Mesh(new T.PlaneGeometry(3.6, 2.1), new T.MeshLambertMaterial({color: 0xdddddd, transparent: true, opacity: 0.25, side: T.DoubleSide}));
      net.position.set(x, 1.1, z + 0.6); fld.add(net);
    }
    goalLocal(-28, -8); goalLocal(-82, -2);
    // granite boulders lining the lot edge (west)
    for (let i = 0; i < 8; i++) {
      const b = new T.Mesh(new T.DodecahedronGeometry(0.45 + (i % 3) * 0.15, 0), new T.MeshLambertMaterial({color: 0x8a8884}));
      b.position.set(-25.5, 0.35, -6 + i * 3.2); b.rotation.set(i, i * 0.4, 0.2); fld.add(b);
    }
    // trash can, gray steel roll-off, utility poles
    const fcan = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.85, 10), mats.steel);
    fcan.position.set(-26, 0.48, 8); fld.add(fcan);
    box(fld, mats.steel, 5.5, 1.8, 2.2, -30, 0.95, 12);
    function utilPole(x, z) {
      box(fld, mats.bark, 0.22, 9.0, 0.22, x, 4.5, z);
      box(fld, mats.black, 2.4, 0.1, 0.1, x, 8.4, z);
    }
    utilPole(-24, 16); utilPole(-88, -4); utilPole(-24, 22);
    // field sign, in local near the lot-field edge
    const fsign = new T.Mesh(new T.PlaneGeometry(3.6, 0.9), new T.MeshBasicMaterial({map: fieldSignTex(T)}));
    fsign.position.set(-27, 1.6, 4); fsign.rotation.y = Math.PI / 2; fld.add(fsign);
    box(fld, mats.black, 0.1, 1.6, 0.1, -27, 0.8, 4);

    W3D.root.add(root); site = root;

    // walkable floors + segmented AABB walls
    const F = W3D.floors || (W3D.floors = []), WL = W3D.walls || (W3D.walls = []);
    const flAdd = (x0, x1, z0, z1, y) => { const o = {x0, x1, z0, z1, y}; F.push(o); added.floors.push(o); };
    const waAdd = (x0, x1, z0, z1, y0, y1) => { const o = {x0, x1, z0, z1, y0, y1}; WL.push(o); added.walls.push(o); };
    flAdd(CX - 30, CX + 28, CZ - 28, CZ + 30, GY + 0.2);
    // wall segments around the union hull, door gap at the vestibule
    const hull = [[23.5, 8], [23.5, -15.5], [-17.5, -15.5], [-17.5, 4], [-4, 11], [9, 11], [9, 8]];
    function segWall(a, b, gap) {
      const n = 8;
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, tm = (t0 + t1) / 2;
        if (gap && Math.abs(tm - gap) < 0.08) continue;
        const p0 = worldXZ(a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0);
        const p1 = worldXZ(a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1);
        waAdd(Math.min(p0.x, p1.x) - 0.2, Math.max(p0.x, p1.x) + 0.2, Math.min(p0.z, p1.z) - 0.2, Math.max(p0.z, p1.z) + 0.2, GY, GY + 4.2);
      }
    }
    for (let i = 0; i < hull.length; i++) segWall(hull[i], hull[(i + 1) % hull.length], i === 4 ? 0.35 : null);

    W3D.keepOut = W3D.keepOut || [];
    W3D.keepOut.push({x: CX, z: CZ, r: 62, name: 'American Legion Post 405'});

    wireSpot(); wireMenus();
    const peopleDone = list => { try { addPeople(T, g, list); } catch (e) { console.error('legion405 people', e); } };
    fetch('/art/vr-staging/fx/legion405-people.json?v=2').then(r => r.ok ? r.json() : Promise.reject()).then(j => {
      peopleDone((j && j.figures) || defaultPeople());
    }).catch(() => peopleDone(defaultPeople()));
    console.log('legion405: Post 405 at', CX, GY.toFixed(1), CZ);
  }

  function goAt(lx, lz, yaw, msg) {
    if (!W3D.teleportTo) return setTimeout(() => goAt(lx, lz, yaw, msg), 250);
    const p = worldXZ(lx, lz);
    const y = tH(p.x, p.z) + 1.85;
    W3D.teleportTo(p.x, y, p.z, yaw);
    if (msg) hud(msg);
  }
  function goPost() { goAt(3, 32, -19.14, 'American Legion Post 405 — 291 Mill Street, Raynham'); }
  function goPavilion() { goAt(-6, -20.8, -19.14, 'Post 405 pavilion'); }
  function goFirepit() { goAt(5, -20, -19.14, 'Post 405 fire pit'); }
  function goGazebo() { goAt(-17, -28, -19.14, 'Post 405 gazebo'); }
  function goPorch() { goAt(-13, -24.5, 160.86, 'Post 405 porch'); }
  function goField() { goAt(-40, 12, -19.14, 'Carl T. Sherman Memorial Athletic Field'); }

  function wireSpot() {
    W3D.spots = W3D.spots || {};
    ['legion405', 'legion', 'post-405', 'post405', 'american-legion', 'legion-405'].forEach(k => { W3D.spots[k] = goPost; });
    W3D.spots['legion405-pavilion'] = goPavilion;
    W3D.spots['legion405-firepit'] = goFirepit;
    W3D.spots['legion405-gazebo'] = goGazebo;
    W3D.spots['legion405-porch'] = goPorch;
    W3D.spots['legion405-field'] = goField;
  }
  function wireMenus() {
    const enter = ev => { if (ev) ev.preventDefault(); if (typeof window.goWorld === 'function') window.goWorld('legion405'); else goPost(); };
    const pond = document.querySelector('#gs-pond .jf-body') || document.getElementById('go-pond') || document.getElementById('go-far') || document.getElementById('ui');
    if (pond && !document.getElementById('legion405link')) {
      const b = document.createElement('button'); b.id = 'legion405link'; b.type = 'button'; b.textContent = 'American Legion Post 405';
      b.setAttribute('data-w', 'legion405'); b.addEventListener('click', enter); pond.appendChild(b);
      const home = () => { const body = document.querySelector('#gs-pond .jf-body'); if (body && b.parentNode !== body) body.appendChild(b); };
      setTimeout(home, 800); setTimeout(home, 2500);
    }
    const old = document.getElementById('post405btn');
    if (old && !old.dataset.wired) { old.dataset.wired = '1'; old.addEventListener('click', enter); }
  }

  (function attach() {
    const sc = document.querySelector('a-scene'); if (!sc) return setTimeout(attach, 300);
    const start = () => { if (!W3D.root || !W3D.terrainH) return setTimeout(start, 400); try { build(); } catch (e) { console.error('legion405 build', e && e.stack || e); } };
    if (window.W3D_READY) start(); else { const iv = setInterval(() => { if (window.W3D_READY) { clearInterval(iv); start(); } }, 400); setTimeout(() => clearInterval(iv), 180000); }
    wireSpot();
  })();

  window.FP_LEGION405 = {go: goPost, built: () => !!site, origin: {x: CX, z: CZ}};
})();
