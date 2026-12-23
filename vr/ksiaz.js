import * as THREE from 'three';

// ============================================================================
// Ksiaz Castle (Walbrzych, Lower Silesia, Poland) + Lower Silesia Underground Network
// Restoration, stabilization and modern continuation of the historic underground tunnels.
// Lives on the unified world map. Local units: metres, +x east, +z south, y up from the
// courtyard level. The group is scaled to map units (1 unit = 1 km, Mercator-scaled).
// ============================================================================

export const KSIAZ = { lat: 50.8422, lon: 16.2917 };

// The six Owl Mountains tunnel complexes south of Ksiaz
export const OWL_SITES = [
  { id: 'jugowice', name: 'Jugowice G\u00f3rne (Jawornik)', lat: 50.7172, lon: 16.4044 },
  { id: 'wlodarz',  name: 'W\u0142odarz',  lat: 50.7031, lon: 16.4167 },
  { id: 'sobon',    name: 'Sobo\u0144',    lat: 50.6928, lon: 16.4050 },
  { id: 'rzeczka',  name: 'Rzeczka',  lat: 50.6808, lon: 16.4472 },
  { id: 'osowka',   name: 'Os\u00f3wka',   lat: 50.6736, lon: 16.4250 },
  { id: 'gontowa',  name: 'Gontowa (Sokolec)', lat: 50.6514, lon: 16.4864 },
];

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function noise2(seed) {
  const rnd = mulberry32(seed), N = 64, g = new Float32Array(N * N);
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  const at = (x, y) => g[((y % N) + N) % N * N + (((x % N) + N) % N)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  };
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- terrain --
const nzA = noise2(1288), nzB = noise2(1944);
function fbm(x, z) {
  return 0.55 * nzA(x / 90, z / 90) + 0.3 * nzB(x / 45 + 3, z / 45 + 7) + 0.15 * nzA(x / 20 + 9, z / 20 + 1);
}
// Pelcznica gorge: a looping river valley curling around the rocky promontory.
const RIVER = [];
for (let i = 0; i <= 80; i++) {
  const t = -2.75 + (i / 80) * 5.5; // radians around the loop, opening to the north
  const rr = 215 + 30 * Math.sin(t * 1.7);
  RIVER.push([Math.sin(t) * rr + 10, -Math.cos(t) * rr * 0.92 + 5]);
}
function distToRiver(x, z) {
  let best = Infinity;
  for (let i = 1; i < RIVER.length; i++) {
    const [ax, az] = RIVER[i - 1], [bx, bz] = RIVER[i];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
    best = Math.min(best, Math.hypot(x - (ax + t * dx), z - (az + t * dz)));
  }
  return best;
}
const PROM_TOP = -4; // metres, courtyard level sits at 0 above this
export function terrainHeight(x, z) {
  const n = fbm(x, z);
  // regional rolling Lower Silesian hills
  let h = -62 + 16 * (fbm(x * 0.6 + 400, z * 0.6) - 0.5) * 2;
  // central rocky promontory (flattened top for the castle)
  const pr = Math.hypot((x) / 118, (z + 4) / 92);
  const prom = 1 - smooth(0.55, 1.25, pr);
  h = h + (PROM_TOP - h) * prom + (n - 0.5) * 5 * (1 - prom * 0.8);
  // gorge cut by the river loop
  const dr = distToRiver(x, z);
  const gorge = 1 - smooth(14, 95, dr);
  h -= gorge * 34;
  // outer hills beyond the gorge
  const outR = Math.hypot(x, z);
  if (outR > 250) h += smooth(280, 520, outR) * (18 + 22 * fbm(x * 0.8 + 50, z * 0.8 + 20));
  return h;
}
const RIVER_Y = -96;
const CUT_FLOOR = -58;
// South-east cutaway wedge: opens the rock so both tunnel levels and the shaft read as a section.
export function inCut(x, z) {
  const rr = Math.hypot(x / 118, (z + 4) / 92);
  if (rr > 2.1 || rr < 0.12) return false;
  const a = Math.atan2(z + 4, x); // 0 = east, PI/2 = south
  return a > 0.22 && a < 1.32;
}

// --------------------------------------------------------------- helpers --
function mat(color, opt = {}) {
  return new THREE.MeshLambertMaterial(Object.assign({ color }, opt));
}
function box(g, w, h, d, material, x, y, z, rot = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y + h / 2, z); m.rotation.y = rot; g.add(m); return m;
}
// Mansard / hipped slate roof: a box tapered toward the ridge.
function roof(g, w, h, d, material, x, y, z, rot = 0, ridge = 0.45) {
  const geo = new THREE.BoxGeometry(w, h, d, 1, 1, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) { p.setX(i, p.getX(i) * (w > d ? 0.92 : ridge)); p.setZ(i, p.getZ(i) * (w > d ? ridge : 0.92)); }
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y + h / 2, z); m.rotation.y = rot; g.add(m); return m;
}
function makeFacadeTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c9a58c'; g.fillRect(0, 0, 256, 256); // muted ochre / terracotta-rose plaster
  const rnd = mulberry32(7);
  for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(' + (rnd() > 0.5 ? '255,240,220' : '90,60,45') + ',' + (0.03 + rnd() * 0.05) + ')'; g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 6, 2 + rnd() * 4); }
  // stone base course
  g.fillStyle = '#b9ad97'; g.fillRect(0, 232, 256, 24);
  // rows of windows on 3 storeys
  for (let row = 0; row < 3; row++) {
    const y = 34 + row * 66;
    for (let col = 0; col < 6; col++) {
      const x = 14 + col * 40;
      g.fillStyle = '#e6dcc6'; g.fillRect(x - 3, y - 3, 26, 44);     // limestone surround
      g.fillStyle = '#2f3338'; g.fillRect(x, y, 20, 38);             // glass
      g.fillStyle = 'rgba(190,205,215,0.35)'; g.fillRect(x + 2, y + 2, 7, 16);
      g.fillStyle = '#e6dcc6'; g.fillRect(x + 9, y, 2, 38); g.fillRect(x, y + 17, 20, 2);
    }
  }
  // pilaster strips
  g.fillStyle = 'rgba(226,214,190,0.55)'; for (let col = 0; col <= 6; col++) g.fillRect(col * 40 + 1, 14, 6, 218);
  // cornice
  g.fillStyle = '#d9cdb4'; g.fillRect(0, 8, 256, 8);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function makeStoneTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#9c907c'; g.fillRect(0, 0, 128, 128);
  const rnd = mulberry32(11);
  for (let y = 0; y < 128; y += 12) {
    for (let x = -10; x < 128; x += 22) {
      const ox = ((y / 12) % 2) * 11;
      g.fillStyle = rnd() > 0.5 ? '#a69a85' : '#918672';
      g.fillRect(x + ox + 1, y + 1, 20, 10);
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function labelSprite(title, sub, color = '#f5e6be') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(19,41,75,0.82)';
  g.beginPath(); g.roundRect ? g.roundRect(4, 8, 504, 112, 22) : g.rect(4, 8, 504, 112); g.fill();
  g.strokeStyle = 'rgba(197,155,39,0.9)'; g.lineWidth = 4; g.stroke();
  g.textAlign = 'center'; g.fillStyle = color;
  g.font = 'bold 44px system-ui, sans-serif'; g.fillText(title, 256, sub ? 58 : 78);
  if (sub) { g.font = '30px system-ui, sans-serif'; g.fillStyle = '#e8e2d2'; g.fillText(sub, 256, 100); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false }));
  s.renderOrder = 21;
  return s;
}

// Exposed rock faces of the south-east cutaway: vertical walls along the two wedge sides and the inner arc.
function addCutFaces(castle) {
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x6b6459, side: THREE.DoubleSide });
  const wallStrip = (pts) => {
    const pos = [], idx = [];
    pts.forEach(([x, z], i) => {
      const top = terrainHeight(x, z);
      pos.push(x, Math.min(top, CUT_FLOOR + 0.5), z, x, top + 0.3, z);
      if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    castle.add(new THREE.Mesh(g, rockMat));
  };
  for (const a of [0.22, 1.32]) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const rr = 0.14 + (i / 24) * 1.96;
      pts.push([Math.cos(a) * 118 * rr, Math.sin(a) * 92 * rr - 4]);
    }
    wallStrip(pts);
  }
}

// ------------------------------------------------------------- builder ----
export function buildKsiaz({ latLonToXZ, groundY }) {
  const root = new THREE.Group();
  root.name = 'ksiaz-castle-and-underground-network';
  const [kx, kz] = latLonToXZ(KSIAZ.lat, KSIAZ.lon);
  const mercK = 1 / Math.cos((KSIAZ.lat * Math.PI) / 180);
  // lift the model so the deepest cutaway floor and Level 2 galleries sit above the satellite tile planes
  groundY = groundY + 66 * mercK / 1000;
  root.position.set(kx, groundY, kz);
  root.scale.setScalar(mercK / 1000); // metres -> map km (Mercator)
  root.userData.groundY = groundY;

  const castle = new THREE.Group(); castle.name = 'ksiaz-castle'; root.add(castle);

  // ---- terrain: gorge promontory + forested slopes, fading into the satellite at the rim ----
  const EXT = 760, SEG = 150;
  const tGeo = new THREE.PlaneGeometry(EXT * 2, EXT * 2, SEG, SEG);
  tGeo.rotateX(-Math.PI / 2);
  const pos = tGeo.attributes.position;
  const colors = new Float32Array(pos.count * 4);
  const forest = new THREE.Color('#2f4426'), forest2 = new THREE.Color('#3b5230'), meadow = new THREE.Color('#5d6b3c');
  const rock = new THREE.Color('#6e675c'), rockLite = new THREE.Color('#857c6d');
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let h = terrainHeight(x, z);
    if (inCut(x, z)) h = Math.min(h, CUT_FLOOR);
    pos.setY(i, h);
  }
  tGeo.computeVertexNormals();
  const nrm = tGeo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = pos.getY(i);
    const n = fbm(x * 1.7 + 20, z * 1.7);
    const slope = 1 - nrm.getY(i);
    tmp.copy(forest).lerp(forest2, n);
    if (h > -30 && Math.hypot(x / 118, (z + 4) / 92) < 0.8) tmp.lerp(meadow, 0.35);
    const rocky = (inCut(x, z) ? 1 : 0) * 0.9 + smooth(0.18, 0.45, slope) * smooth(60, 20, distToRiver(x, z));
    tmp.lerp(n > 0.5 ? rockLite : rock, rocky * 0.85);
    const r = Math.hypot(x / EXT, z / EXT);
    const alpha = 1 - smooth(0.62, 0.98, r);
    colors[i * 4] = tmp.r; colors[i * 4 + 1] = tmp.g; colors[i * 4 + 2] = tmp.b; colors[i * 4 + 3] = alpha;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  const terrain = new THREE.Mesh(tGeo, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide }));
  terrain.name = 'ksiaz-terrain';
  addCutFaces(castle);
  castle.add(terrain);

  // river in the gorge
  {
    const pts = RIVER.map(([x, z]) => new THREE.Vector3(x, RIVER_Y, z));
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.TubeGeometry(curve, 160, 7, 6, false);
    const water = new THREE.Mesh(tube, new THREE.MeshLambertMaterial({ color: 0x2d4a52 }));
    water.scale.y = 0.12; water.position.y = RIVER_Y * (1 - 0.12);
    water.name = 'pelcznica-river';
    castle.add(water);
  }

  // trees on the forested slopes (instanced)
  {
    const rnd = mulberry32(405);
    const spots = [];
    for (let i = 0; i < 5200 && spots.length < 1500; i++) {
      const x = (rnd() * 2 - 1) * EXT * 0.86, z = (rnd() * 2 - 1) * EXT * 0.86;
      const pr = Math.hypot(x / 118, (z + 4) / 92);
      if (pr < 1.08) continue;                        // castle + terraces
      if (inCut(x, z)) continue;
      const dr = distToRiver(x, z);
      if (dr < 12) continue;
      if (rnd() > 0.78 && dr > 60) continue;
      spots.push([x, z, 9 + rnd() * 11, rnd()]);
    }
    const geo = new THREE.SphereGeometry(3.6, 7, 5); geo.scale(1, 1.45, 1); geo.translate(0, 3.2, 0);
    const trees = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff }), spots.length);
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    spots.forEach(([x, z, hgt, k], i) => {
      let h = terrainHeight(x, z);
      const cs = 0.75 + hgt / 22; m4.makeScale(cs * (0.9 + k * 0.3), cs * (1.0 + k * 0.35), cs * (0.9 + k * 0.3)); m4.setPosition(x, h - 1.0, z);
      trees.setMatrixAt(i, m4);
      col.set(k > 0.55 ? '#243a22' : (k > 0.25 ? '#2c4526' : '#3a4a26'));
      trees.setColorAt(i, col);
    });
    trees.name = 'ksiaz-forest';
    castle.add(trees);
  }

  // ---- terraced formal gardens stepping down the promontory (south & east) ----
  const lawn = mat('#4f6436'), hedge = mat('#2f4727'), gravel = mat('#b3a58a'), wall = mat('#a89b84');
  const terraces = [
    { y: -4, r0: 1.0, r1: 1.22 },
    { y: -10, r0: 1.22, r1: 1.42 },
    { y: -17, r0: 1.42, r1: 1.62 },
  ];
  for (const t of terraces) {
    const shape = new THREE.Shape();
    const N = 48;
    for (let i = 0; i <= N; i++) {
      const a = 1.36 + (i / N) * (Math.PI - 0.75); // wraps the south and west sides, leaving the south-east cutaway open
      const x = Math.cos(a) * 118 * t.r1, z = Math.sin(a) * 92 * t.r1 - 4;
      if (i === 0) shape.moveTo(x, -z); else shape.lineTo(x, -z);
    }
    for (let i = N; i >= 0; i--) {
      const a = 1.36 + (i / N) * (Math.PI - 0.75);
      shape.lineTo(Math.cos(a) * 118 * t.r0, -(Math.sin(a) * 92 * t.r0 - 4));
    }
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 3, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, lawn); m.position.y = t.y - 3; castle.add(m);
    // retaining wall face
    const wgeo = new THREE.ExtrudeGeometry(shape, { depth: 4.5, bevelEnabled: false });
    wgeo.rotateX(-Math.PI / 2);
    const wm = new THREE.Mesh(wgeo, wall); wm.position.y = t.y - 7; castle.add(wm);
  }
  // parterre beds and hedges on the upper terrace (south front)
  for (let i = 0; i < 4; i++) {
    const x = -48 + i * 32;
    box(castle, 24, 0.6, 16, mat(i % 2 ? '#6d6a45' : '#59693a'), x, -3.6, 112);
    box(castle, 26, 1.4, 1.2, hedge, x, -3.6, 103);
    box(castle, 26, 1.4, 1.2, hedge, x, -3.6, 121);
  }
  box(castle, 130, 0.4, 4, gravel, 0, -3.8, 98);   // south gravel walk
  box(castle, 4, 0.4, 40, gravel, 0, -3.8, 124);

  // ---- castle architecture ----
  const facadeTex = makeFacadeTexture();
  const plaster = new THREE.MeshLambertMaterial({ map: facadeTex });
  const plasterPlain = mat('#c4a088');
  const slate = mat('#4b4f55'), slateDark = mat('#3f4349');
  const stoneTex = makeStoneTexture();
  const stone = new THREE.MeshLambertMaterial({ map: stoneTex });
  const trim = mat('#ddd1b8');

  function wing(cx, cz, w, d, h, rot, floors) {
    const t = facadeTex.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(w / 22)), 1);
    const side = facadeTex.clone(); side.needsUpdate = true; side.repeat.set(Math.max(1, Math.round(d / 22)), 1);
    const m = plaster; // shared
    const mats = [side, side, trim, plasterPlain, t, t];
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
    b.position.set(cx, h / 2, cz); b.rotation.y = rot; castle.add(b);
    const rf = roof(castle, w + 2, 8.5, d + 2, slate, cx, h, cz, rot, 0.42);
    // dormers
    const along = w >= d;
    const n = Math.max(2, Math.floor((along ? w : d) / 14));
    for (let i = 0; i < n; i++) {
      const u = -(along ? w : d) / 2 + ((i + 0.5) * (along ? w : d)) / n;
      for (const s of [-1, 1]) {
        const lx = along ? u : s * (d / 2 - 1.2), lz = along ? s * (d / 2 - 1.2) : u;
        const x = cx + lx * Math.cos(rot) + lz * Math.sin(rot), z = cz - lx * Math.sin(rot) + lz * Math.cos(rot);
        box(castle, 2.6, 3.2, 2.6, plasterPlain, x, h + 1.2, z, rot);
        roof(castle, 3.2, 1.8, 3.2, slateDark, x, h + 4.4, z, rot, 0.2);
      }
    }
    return b;
  }

  // courtyard level y = 0. Wings arranged around two inner courtyards.
  wing(0, 36, 104, 20, 25, 0);     // south Baroque wing (garden front)
  wing(0, -38, 96, 18, 23, 0);     // north wing
  wing(-50, -1, 18, 58, 24, 0);    // west wing
  wing(50, -1, 18, 58, 24, 0);     // east wing
  wing(0, -1, 16, 56, 21, 0);      // middle wing dividing the courtyards
  // corner pavilions with taller roofs
  for (const [x, z] of [[-52, 36], [52, 36], [-50, -38], [50, -38]]) {
    box(castle, 24, 28, 24, plaster, x, 0, z);
    roof(castle, 26, 11, 26, slateDark, x, 28, z, 0, 0.25);
  }
  // south front central avant-corps with pediment
  box(castle, 26, 27, 4, plaster, 0, 0, 47.5);
  {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 15, 6, 3), trim);
    ped.rotation.x = Math.PI / 2; ped.rotation.y = Math.PI; ped.scale.set(1, 1, 0.25);
    ped.position.set(0, 30, 49.6); castle.add(ped);
  }
  // entrance gate on the north side
  box(castle, 12, 9, 1.2, mat('#3a2c22'), 0, 0, -47.4);

  // medieval stone keep / 47 m clock tower rising from the core
  {
    const tx = -50, tz = -30;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 7.0, 40, 8), stone);
    shaft.position.set(tx, 20, tz); shaft.rotation.y = Math.PI / 8; castle.add(shaft);
    const belfry = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 6.6, 6, 8), stone);
    belfry.position.set(tx, 43, tz); belfry.rotation.y = Math.PI / 8; castle.add(belfry);
    // clock faces
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 8;
      const f = new THREE.Mesh(new THREE.CircleGeometry(2.1, 20), mat('#efe6cf'));
      f.position.set(tx + Math.sin(a) * 6.75, 43, tz + Math.cos(a) * 6.75); f.rotation.y = a; castle.add(f);
    }
    const helm = new THREE.Mesh(new THREE.ConeGeometry(7.6, 9, 8), mat('#3d5548'));
    helm.position.set(tx, 50.5 - 3 + 3, tz); helm.rotation.y = Math.PI / 8; castle.add(helm);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4, 6), mat('#b8973f'));
    spire.position.set(tx, 56, tz); castle.add(spire);
  }
  // courtyard paving
  box(castle, 34, 0.3, 54, mat('#8f8778'), -25, 0, -1);
  box(castle, 34, 0.3, 54, mat('#8a8274'), 25, 0, -1);

  // ---- underground tunnels beneath the castle (two restored levels) ----
  // Cutaway opening on the south-east so the galleries inside the promontory are visible.
  // straight box segments between waypoints: reliable orientation for the restored concrete galleries
  function galleryBoxes(pts, y, w, h, material) {
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const len = Math.hypot(bx - ax, bz - az);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, len + w * 0.6), material);
      m.position.set((ax + bx) / 2, y, (az + bz) / 2);
      m.rotation.y = Math.atan2(bx - ax, bz - az);
      under.add(m);
    }
  }
  const under = new THREE.Group(); under.name = 'ksiaz-underground-tunnels'; castle.add(under);
  const concrete = mat('#8d8a82'), concreteDark = mat('#6f6d67');
  const glow1 = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const glow2 = new THREE.MeshBasicMaterial({ color: 0xf2c14e });
  function gallery(pts, y, w, h, material) {
    return galleryBoxes(pts, y, w, h, material);

    const v = pts.map(([x, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(v, false, 'catmullrom', 0.1);
    const geo = new THREE.TubeGeometry(curve, Math.max(12, pts.length * 10), 1, 10, false);
    geo.scale(1, h / 2 / 1 * 0 + 1, 1);
    const m = new THREE.Mesh(geo, material);
    m.scale.set(w / 2, h / 2, 1);
    // TubeGeometry radius scales x/y locally; orient: tube cross-section is perpendicular to tangent (mostly horizontal)
    under.add(m);
    return m;
  }
  // Level 1 (~15 m below the courtyard): 80 m gallery linking castle, gardens and the shaft
  const L1 = -15, L2 = -50, h2glow = 2.9;
  gallery([[-40, 30], [-10, 34], [20, 30], [40, 22]], L1, 5.0, 4.2, concrete);
  box(under, 80, 0.7, 0.7, glow1, 0, L1 + 2.5, 30.5);
  // Level 2 (~50 m below): ~950 m of galleries represented by main drives + side chambers
  const drives = [
    [[-70, 40], [-30, 52], [10, 50], [50, 42], [78, 26]],
    [[-30, 52], [-36, 10], [-30, -30], [-10, -52]],
    [[10, 50], [16, 8], [12, -26]],
    [[50, 42], [62, 6], [50, -30]],
    [[-36, 10], [16, 8], [62, 6]],
  ];
  for (const d of drives) gallery(d, L2, 5.6, 5.0, concreteDark);
  for (const d of drives) for (let i = 1; i < d.length; i++) {
    const [ax, az] = d[i - 1], [bx, bz] = d[i];
    const len = Math.hypot(bx - ax, bz - az);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, len), glow2);
    m.position.set((ax + bx) / 2, L2 + h2glow, (az + bz) / 2);
    m.rotation.y = Math.atan2(bx - ax, bz - az);
    under.add(m);
  }
  // four large chambers on level 2
  for (const [x, z, rot] of [[-30, -30, 0.2], [12, -26, 0], [50, -30, -0.2], [-36, 10, 0.1]]) {
    box(under, 18, 7, 11, concrete, x, L2 - 2.5, z, rot);
  }
  // four hillside entry tunnels on level 2
  for (const [a, b] of [[[78, 26], [120, 40]], [[-70, 40], [-110, 62]], [[-10, -52], [-16, -96]], [[50, -30], [92, -70]]]) {
    gallery([a, b], L2, 5.2, 4.6, concreteDark);
    const [ex, ez] = b;
    box(under, 7, 6, 2, mat('#5d5a54'), ex, L2 - 3, ez, Math.atan2(b[0] - a[0], b[1] - a[1]));
  }
  // main vertical shaft under the courtyard (35 m, connects level 1 and level 2) + second shaft
  for (const [x, z, r] of [[0, 0, 3.2], [30, -6, 2.2]]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 50, 14, 1, true), new THREE.MeshLambertMaterial({ color: 0x7d7a72, side: THREE.DoubleSide }));
    s.position.set(x, -25, z); under.add(s);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 50, 6), glow1);
    gl.position.set(x, -25, z); under.add(gl);
  }
  // close-range info label (hidden when far; the map pin label covers far views)
  const info = labelSprite('Ksi\u0105\u017c Castle \u00b7 1288\u20131292', 'Lower Silesia Underground Network');
  info.position.set(0, 95, 0); info.userData.baseW = 150; info.scale.set(150, 37.5, 1);
  info.name = 'ksiaz-close-label';
  castle.add(info);

  // ---- Lower Silesia Underground Network: six Owl Mountains complexes + subtle links ----
  const net = new THREE.Group(); net.name = 'lower-silesia-underground-network'; root.add(net);
  const siteLocal = OWL_SITES.map((s) => {
    const [x, z] = latLonToXZ(s.lat, s.lon);
    return { ...s, x: ((x - kx) * 1000) / mercK, z: ((z - kz) * 1000) / mercK };
  });
  const nodeMat = new THREE.MeshBasicMaterial({ color: 0xf2c94c, depthTest: false, transparent: true, opacity: 0.95 });
  const nodeRing = new THREE.MeshBasicMaterial({ color: 0x13294b, depthTest: false, transparent: true, opacity: 0.9 });
  const netLabels = [];
  const nodes = [];
  for (const s of siteLocal) {
    const n = new THREE.Group(); n.position.set(s.x, 30, s.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 1.0, 24), nodeRing); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 22;
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), nodeMat); dot.rotation.x = -Math.PI / 2; dot.position.y = 0.5; dot.renderOrder = 23;
    n.add(ring, dot);
    const lbl = labelSprite(s.name, 'Tunnel complex');
    lbl.position.set(0, 2.4, 0); lbl.scale.set(5.2, 1.3, 1);
    n.add(lbl);
    net.add(n);
    nodes.push(n); netLabels.push({ n, lbl, ring, dot });
  }
  // links: Ksiaz -> Jugowice -> Wlodarz -> Sobon -> Osowka -> Rzeczka -> Gontowa, plus cross links
  const P = Object.fromEntries(siteLocal.map((s) => [s.id, [s.x, s.z]]));
  const links = [
    [[0, 0], P.jugowice], [P.jugowice, P.wlodarz], [P.wlodarz, P.sobon], [P.sobon, P.osowka],
    [P.wlodarz, P.rzeczka], [P.osowka, P.rzeczka], [P.rzeczka, P.gontowa], [P.osowka, P.gontowa],
  ];
  const linkMeshes = [];
  for (const [a, b] of links) {
    const geo = new THREE.BufferGeometry();
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 1), new THREE.MeshBasicMaterial({ color: 0xe0b64a, transparent: true, opacity: 0.75, depthTest: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    m.position.set((a[0] + b[0]) / 2, 28, (a[1] + b[1]) / 2);
    m.renderOrder = 21;
    m.userData.len = len;
    net.add(m); linkMeshes.push(m);
  }

  // per-frame: keep network nodes/links readable on screen and toggle close label
  function update(camera, target) {
    const camDist = camera.position.distanceTo(target); // km
    const pxKm = (2 * camDist * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(200, window.innerHeight);
    const unitM = mercK; // one local metre in... local units are metres, group scaled by mercK/1000
    // node size ~ 7 px
    const nodeR = Math.max(40, (pxKm * 1000 / mercK) * 7); // metres
    for (const e of netLabels) {
      const s = nodeR;
      e.n.scale.setScalar(s);
      e.lbl.visible = camDist > 3 && camDist < 60;
    }
    const linkW = Math.max(6, (pxKm * 1000 / mercK) * 2.0);
    for (const m of linkMeshes) m.scale.set(1, linkW, 1);
    net.visible = camDist > 2.4 && camDist < 260; // hidden in the close castle view
    info.visible = camDist < 6;
    // scale close label with distance so it stays readable
    const ls = Math.max(0.5, Math.min(3, camDist / 1.2));
    info.scale.set(150 * ls, 37.5 * ls, 1);
    void unitM;
  }

  return { root, update, siteLocal };
}
