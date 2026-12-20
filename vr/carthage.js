import * as THREE from 'three';
import { makeVrPortal } from './danubia.js?v=danubia3';

// ============================================================================
// CARTHAGE (Classical Punic–Roman Carthage · North African Metropolis)
// Reconstructed imperial Carthage on the real 10 × 10 km ESRI satellite terrain
// centered on 36.8528° N, 10.3233° E (Byrsa). Local metres: +x = east, −z = north.
// Landmark anchors (real sites): Byrsa (52, 64) · Punic Naval Cothon (420, 775) ·
// Merchant Harbor (385, 1070) · Antonine Baths (1000, −180) · Roman Theatre
// (553, −559) · Odeon (640, −665) · Amphitheatre (−732, −369) · Circus (−855, 223)
// · La Malga Cisterns (−388, −721) · Magon Quarter (712, 180).
//
// VERTICAL TIER PLAN (strict separation, zero coplanar overlaps on mobile Safari):
//   −4.00 outer skirt · 0.00 satellite terrain · 0.10 urban ground tint ·
//   0.16/0.22 cardo/decumanus paving · 0.30/0.36/0.42 harbor-quarter streets ·
//   0.50/0.58/0.66 shoreline & harbor-edge streets · 0.74 sea wall walk ·
//   0.05 basin floors (under water) · 0.12 basin water · 0.90–1.40 quays.
// ============================================================================

const BYRSA_X = 52, BYRSA_Z = 64;
const COTH_X = 420, COTH_Z = 775;          // Circular Naval Cothon
const MERCH_X = 385, MERCH_Z0 = 915, MERCH_Z1 = 1230, MERCH_HW = 82; // Rectangular Merchant Harbor
const BATH_X = 880, BATH_Z = -170;
const THEA_X = 553, THEA_Z = -559;
const ODEON_X = 640, ODEON_Z = -665;
const AMPH_X = -732, AMPH_Z = -369;
const CIRC_X = -855, CIRC_Z = 223;
const MALGA_X = -388, MALGA_Z = -721;
const MAGON_X = 712, MAGON_Z = 180;
const TERM_X = -1180, TERM_Z = 760;        // Carthage Imperial Rail & Sea-Tunnel Terminus

function faceTo(x, z, tx, tz) {
  return Math.atan2(-(tx - x), -(tz - z));
}
const rand = (n) => { const x = Math.sin(n * 127.1 + 91.3) * 43758.5453; return x - Math.floor(x); };

// Gulf of Tunis shoreline (east coast), approximated from the satellite image
const COAST = [[-5000, 3400], [-3000, 2300], [-2000, 1650], [-1400, 1330], [-900, 1180], [-600, 1090], [-350, 1000],
  [-150, 800], [100, 700], [350, 640], [500, 700], [650, 560], [800, 470], [1000, 380], [1200, 500],
  [1320, 300], [1400, 0], [1500, -150], [1600, -330], [1750, -450], [2100, -1100], [2400, -1450], [5000, -3600]];
function coastX(z) {
  if (z <= COAST[0][0]) return COAST[0][1];
  for (let i = 0; i < COAST.length - 1; i++) {
    const [z0, x0] = COAST[i], [z1, x1] = COAST[i + 1];
    if (z <= z1) return x0 + (x1 - x0) * (z - z0) / (z1 - z0);
  }
  return COAST[COAST.length - 1][1];
}

function makeCanvasTex(w, h, drawFn, repX = 1, repY = 1, isColor = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.anisotropy = 8;
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeAshlarPBR(baseHex, mortarHex, rows = 8, cols = 5, repX = 4, repY = 4) {
  const base = new THREE.Color(baseHex);
  const r0 = Math.round(base.r * 255), g0 = Math.round(base.g * 255), b0 = Math.round(base.b * 255);
  const rnd = (n) => { const x = Math.sin(n * 127.1 + rows * 31.7) * 43758.5453; return x - Math.floor(x); };
  const map = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = mortarHex; g.fillRect(0, 0, w, h);
    const rh = h / rows, cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = (rnd(r * 19 + c * 7) - 0.5) * 18;
        g.fillStyle = 'rgb(' + (Math.min(255, Math.max(0, r0 + v)) | 0) + ',' + (Math.min(255, Math.max(0, g0 + v)) | 0) + ',' + (Math.min(255, Math.max(0, b0 + v)) | 0) + ')';
        g.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
  }, repX, repY, true);
  const bump = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#404040'; g.fillRect(0, 0, w, h);
    const rh = h / rows, cw = w / cols;
    g.fillStyle = '#e0e0e0';
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) g.fillRect(c * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);
    }
  }, repX, repY, false);
  return { map, bumpMap: bump, bumpScale: 0.16 };
}

function makeRoofTileTex() {
  return makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#a8553a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      for (let x = 0; x < w; x += 16) {
        g.fillStyle = ((x + y) / 16) % 2 ? '#b8624a' : '#9e4d34';
        g.fillRect(x + 1, y + 1, 14, 14);
        g.fillStyle = 'rgba(60,20,10,0.35)'; g.fillRect(x, y, 16, 2);
      }
    }
  }, 6, 3, true);
}

function makeLabel(group, text, x, y, z, size = 1, bg = 'rgba(19,41,75,0.9)', fg = '#ffffff') {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const fs = 40;
  g.font = 'bold ' + fs + 'px Georgia, serif';
  const w = Math.ceil(g.measureText(text).width + 46);
  c.width = w; c.height = fs + 28;
  g.font = 'bold ' + fs + 'px Georgia, serif';
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(2, 2, w - 4, c.height - 4, 14); g.fill();
  g.strokeStyle = '#C59B27'; g.lineWidth = 4; g.stroke();
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, c.height / 2 + 1);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  sp.scale.set((w / 46) * size * 2.1, (c.height / 46) * size * 2.1, 1);
  sp.position.set(x, y, z);
  group.add(sp);
  return sp;
}

// Helper: flat ribbon strip along a polyline at height y
function makeRibbon(pts, halfW, y, mat) {
  const pos = [], idx = [], uvs = [];
  let dist = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
    if (i > 0) dist += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len; dz /= len;
    const nx = -dz, nz = dx;
    pos.push(p[0] + nx * halfW, y, p[1] + nz * halfW);
    pos.push(p[0] - nx * halfW, y, p[1] - nz * halfW);
    uvs.push(0, dist / 20, 1, dist / 20);
    if (i < pts.length - 1) {
      const b = i * 2;
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  mat.side = THREE.DoubleSide;
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  return m;
}

export async function buildCarthage() {
  const group = new THREE.Group();
  group.name = 'carthage-classical-punic-roman';
  const groundMeshes = [];
  const portals = [];
  const galleys = [];
  const flames = [];

  // Real 10 × 10 km Carthage satellite terrain texture
  const satTex = await new Promise((res) => {
    new THREE.TextureLoader().load('carthage-terrain.jpg?v=carthage1', (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      res(t);
    }, undefined, () => res(null));
  });

  // Materials — warm Mediterranean limestone, marble, terracotta, navy & gold
  const limePBR = makeAshlarPBR('#e9dcc0', '#c4b592', 8, 5, 4, 3);
  const whitePBR = makeAshlarPBR('#f3ecdd', '#d3c8b2', 7, 4, 3, 3);
  const brickPBR = makeAshlarPBR('#a35a3e', '#d8c8ae', 14, 7, 5, 4);
  const mLimestone = new THREE.MeshStandardMaterial({ ...limePBR, roughness: 0.74, metalness: 0.03 });
  const mWhite = new THREE.MeshStandardMaterial({ ...whitePBR, roughness: 0.78, metalness: 0.02 });
  const mMarble = new THREE.MeshStandardMaterial({ color: 0xf6f1e6, roughness: 0.32, metalness: 0.05 });
  const mTrim = new THREE.MeshStandardMaterial({ color: 0xe0d4ba, roughness: 0.66, metalness: 0.04 });
  const mBrick = new THREE.MeshStandardMaterial({ ...brickPBR, roughness: 0.84, metalness: 0.02 });
  const mTile = new THREE.MeshStandardMaterial({ map: makeRoofTileTex(), roughness: 0.8, metalness: 0.02 });
  const mNavy = new THREE.MeshStandardMaterial({ color: 0x13294b, roughness: 0.45, metalness: 0.16 });
  const mGold = new THREE.MeshStandardMaterial({ color: 0xd4ad3c, roughness: 0.28, metalness: 0.82 });
  const mCrimson = new THREE.MeshStandardMaterial({ color: 0x9e1b32, roughness: 0.55, metalness: 0.08 });
  const mWood = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.7, metalness: 0.04 });
  const mHull = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.6, metalness: 0.05 });
  const mSteel = new THREE.MeshStandardMaterial({ color: 0x7b8590, roughness: 0.38, metalness: 0.72 });
  const mWindow = new THREE.MeshStandardMaterial({ color: 0x2b3e52, emissive: 0xffd28a, emissiveIntensity: 0.22, roughness: 0.18, metalness: 0.45 });
  const mFlame = new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff8c1a, emissiveIntensity: 1.4 });
  const flat = (color, rough, po, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: po, polygonOffsetUnits: po, ...extra });
  const mUrban = new THREE.MeshStandardMaterial({ color: 0xc9b48e, roughness: 0.95, transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mStreet = flat(0xd9cfba, 0.86, -2);
  const mStreet2 = flat(0xcfc3aa, 0.88, -2);
  const mPlaza = flat(0xe4dccb, 0.8, -2);
  const mSand = flat(0xd8c08f, 0.95, -2);
  const mLawn = flat(0x4f7a3c, 0.94, -2);
  const mBasinFloor = flat(0x2c5a66, 0.7, -1);
  const mWater = new THREE.MeshStandardMaterial({ color: 0x1f6f8c, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mPool = new THREE.MeshStandardMaterial({ color: 0x2b86a3, roughness: 0.1, metalness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mTrunk = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.92 });
  const mPalm = new THREE.MeshStandardMaterial({ color: 0x3f6b2c, roughness: 0.85, side: THREE.DoubleSide });
  const mOlive = new THREE.MeshStandardMaterial({ color: 0x6d7f4a, roughness: 0.9 });

  const addBox = (parent, w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const addCyl = (parent, rt, rb, h, x, y, z, mat, seg = 20) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const addFlat = (parent, geo, x, y, z, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const addCol = (parent, x, y, z, r, h, mat = mMarble) => {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r, h, 14), mat);
    shaft.position.y = h / 2; shaft.castShadow = true;
    const base = new THREE.Mesh(new THREE.BoxGeometry(r * 2.5, r * 0.7, r * 2.5), mTrim);
    base.position.y = r * 0.35;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(r * 2.6, r * 0.65, r * 2.6), mTrim);
    cap.position.y = h - r * 0.3;
    g.add(shaft, base, cap);
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  // Triangular pediment (prism) spanning width w, height h, depth d
  const addPediment = (parent, w, h, d, x, y, z, mat = mTrim) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), mat);
    m.position.set(x, y, z - d / 2);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  // Gabled terracotta roof over a w × d footprint
  const addGableRoof = (parent, w, d, h, x, y, z, mat = mTile, alongX = true) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), mat);
    if (alongX) { m.position.set(x, y, z - d / 2); }
    else { m.rotation.y = -Math.PI / 2; m.position.set(x + d / 2, y, z); } // ridge along local x, centred
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  // Barrel vault (half cylinder) along local z
  const addVaultZ = (parent, r, len, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 18, 1, false, 0, Math.PI), mat);
    m.rotation.z = Math.PI / 2; // axis Y -> axis X
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const addDome = (parent, r, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  // Colonnade row of n columns from (x0,z0) to (x1,z1)
  const addColRow = (parent, x0, z0, x1, z1, n, y, r, h, mat = mMarble) => {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      addCol(parent, x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, r, h, mat);
    }
  };

  // ==========================================================================
  // 1. REAL CARTHAGE SATELLITE TERRAIN (10 × 10 km) + OUTER SKIRT
  // ==========================================================================
  // Outer skirt is a RING around the 10 km satellite tile (hole exactly 10 x 10 km), so the two
  // planes never overlap: no depth fighting / striped bands at high altitude on mobile Safari.
  const skirtShape = new THREE.Shape();
  skirtShape.moveTo(-20000, -20000); skirtShape.lineTo(20000, -20000); skirtShape.lineTo(20000, 20000); skirtShape.lineTo(-20000, 20000); skirtShape.closePath();
  const skirtHole = new THREE.Path();
  skirtHole.moveTo(-5000, -5000); skirtHole.lineTo(-5000, 5000); skirtHole.lineTo(5000, 5000); skirtHole.lineTo(5000, -5000); skirtHole.closePath();
  skirtShape.holes.push(skirtHole);
  const outer = new THREE.Mesh(new THREE.ShapeGeometry(skirtShape), new THREE.MeshStandardMaterial({ color: 0x07222f, roughness: 0.6, metalness: 0.05 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -4.0; outer.receiveShadow = false;
  group.add(outer);
  const satMat = satTex ? new THREE.MeshStandardMaterial({ map: satTex, roughness: 0.94, metalness: 0.02 })
    : new THREE.MeshStandardMaterial({ color: 0xbfae8c, roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(10000, 10000), satMat);
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0; ground.receiveShadow = true;
  group.add(ground);
  groundMeshes.push(ground);

  // Warm earthen tint over the ancient urban core so streets and buildings read clearly
  {
    const s = new THREE.Shape();
    const pts = [[-1900, -1500], [-1200, -1750], [-300, -1700], [500, -1500], [1000, -1200], [1200, -700], [1120, -100],
      [900, 300], [650, 520], [560, 760], [520, 1250], [250, 1420], [-300, 1300], [-1400, 1100], [-1900, 400]];
    pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
    const tint = new THREE.Mesh(new THREE.ShapeGeometry(s), mUrban);
    tint.rotation.x = -Math.PI / 2; tint.position.y = 0.10; tint.renderOrder = 1;
    group.add(tint);
  }

  // ==========================================================================
  // 2. ROMAN STREET GRID (CARDO MAXIMUS & DECUMANUS MAXIMUS, 120 m INSULAE)
  // ==========================================================================
  const GRID = 120, GX0 = -1700, GX1 = 1050, GZ0 = -1550, GZ1 = 1300;
  const inHarborZone = (x, z) => (Math.hypot(x - COTH_X, z - COTH_Z) < 245) ||
    (x > MERCH_X - MERCH_HW - 70 && x < MERCH_X + MERCH_HW + 80 && z > MERCH_Z0 - 50 && z < MERCH_Z1 + 60);
  const onLand = (x, z) => x < coastX(z) - 25;
  function streetSegments(axis) {
    // axis 'z': street runs north–south at fixed x; axis 'x': runs east–west at fixed z
    const segs = [];
    const fixedList = [];
    if (axis === 'z') { for (let x = BYRSA_X - 12 * GRID; x <= BYRSA_X + 12 * GRID; x += GRID) if (x >= GX0 && x <= GX1) fixedList.push(x); }
    else { for (let z = BYRSA_Z - 14 * GRID; z <= BYRSA_Z + 14 * GRID; z += GRID) if (z >= GZ0 && z <= GZ1) fixedList.push(z); }
    for (const f of fixedList) {
      let cur = null;
      const a0 = axis === 'z' ? GZ0 : GX0, a1 = axis === 'z' ? GZ1 : GX1;
      for (let a = a0; a <= a1; a += 20) {
        const x = axis === 'z' ? f : a, z = axis === 'z' ? a : f;
        const ok = onLand(x, z) && !inHarborZone(x, z);
        if (ok) { if (!cur) cur = [a, a]; else cur[1] = a; }
        else if (cur) { if (cur[1] - cur[0] > 40) segs.push([f, cur[0], cur[1]]); cur = null; }
      }
      if (cur && cur[1] - cur[0] > 40) segs.push([f, cur[0], cur[1]]);
    }
    return segs;
  }
  const cardines = streetSegments('z'), decumani = streetSegments('x');
  for (const [x, z0, z1] of cardines) {
    const main = Math.abs(x - BYRSA_X) < 1;
    group.add(makeRibbon([[x, z0], [x, z1]], main ? 11 : 5.5, main ? 0.22 : 0.16, main ? mStreet : mStreet2));
  }
  for (const [z, x0, x1] of decumani) {
    const main = Math.abs(z - BYRSA_Z) < 1;
    group.add(makeRibbon([[x0, z], [x1, z]], main ? 11 : 5.5, main ? 0.22 : 0.16, main ? mStreet : mStreet2));
  }
  makeLabel(group, 'CARDO MAXIMUS', BYRSA_X, 26, 900, 0.8);
  makeLabel(group, 'DECUMANUS MAXIMUS', -1300, 26, BYRSA_Z, 0.8);

  // ==========================================================================
  // 3. BYRSA HILL ACROPOLIS — STEPPED TERRACES, TEMPLE OF ESHMUN / CAPITOLIUM,
  //    FORUM OF CARTHAGE, BASILICA, CURIA & COLONNADES
  // ==========================================================================
  const byrsaTerraces = [
    { r: 215, y0: 0, y1: 9 },
    { r: 165, y0: 9, y1: 18 },
    { r: 115, y0: 18, y1: 27 },
  ];
  {
    const b = new THREE.Group();
    b.position.set(BYRSA_X, 0, BYRSA_Z);
    for (const t of byrsaTerraces) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(t.r - 2, t.r + 6, t.y1 - t.y0, 64), mLimestone);
      c.position.y = (t.y0 + t.y1) / 2; c.castShadow = true; c.receiveShadow = true; b.add(c);
      addFlat(b, new THREE.CircleGeometry(t.r - 2, 64), 0, t.y1 + 0.06, 0, mPlaza);
      // Retaining-wall cornice band
      const band = new THREE.Mesh(new THREE.TorusGeometry(t.r - 1.6, 0.8, 6, 64), mTrim);
      band.rotation.x = Math.PI / 2; band.position.y = t.y1 - 0.6; b.add(band);
    }
    // Monumental stair on the east (harbor) face climbing all three terraces
    for (let k = 0; k < 54; k++) {
      const yTop = 0.5 + k * 0.5;
      const rr = 232 - k * 2.25;
      addBox(b, 2.4, 0.5, 26, rr, yTop - 0.25, 0, mTrim);
    }
    for (const sz of [-14, 14]) {
      const rail = addBox(b, 124, 1.2, 1.4, 172, 15, sz, mLimestone);
      rail.rotation.z = Math.atan2(27, 120);
    }

    // Middle terrace (y 18): FORUM OF CARTHAGE on the east side, Basilica & Curia
    const FY = 18.06;
    addFlat(b, new THREE.RingGeometry(118, 160, 64, 1, -0.62, 1.24), 0, FY + 0.06, 0, mPlaza); // forum paving (east sector)
    // Forum colonnades (north & south stoas of the east terrace)
    for (const sgn of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const a = sgn * (0.18 + i * 0.05);
        addCol(b, Math.cos(a) * 150, FY, Math.sin(a) * 150, 0.75, 8.5);
      }
      addBox(b, 20, 1.4, 62, 138, FY + 9.4, sgn * 38, mTrim).rotation.y = 0;
    }
    // Basilica (south side of forum) — long hall with apse
    {
      const bs = new THREE.Group(); bs.position.set(70, FY, 112); bs.rotation.y = -0.35; b.add(bs);
      addBox(bs, 78, 16, 32, 0, 8, 0, mLimestone);
      addGableRoof(bs, 34, 80, 6, 0, 16, 0, mTile, false);
      addColRow(bs, -32, 17.5, 32, 17.5, 9, 0, 0.7, 11);
      addBox(bs, 80, 1.2, 4, 0, 11.6, 17.5, mTrim);
      const apse = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 14, 20, 1, false, -Math.PI / 2, Math.PI), mLimestone);
      apse.position.set(39, 7, 0); bs.add(apse);
    }
    // Curia (north side of forum) — senate house with pedimented porch
    {
      const cu = new THREE.Group(); cu.position.set(70, FY, -112); cu.rotation.y = 0.35; b.add(cu);
      addBox(cu, 40, 15, 30, 0, 7.5, 0, mWhite);
      addGableRoof(cu, 32, 42, 5.5, 0, 15, 0, mTile, false);
      addColRow(cu, -12, 19, 12, 19, 4, 0, 0.7, 10);
      addBox(cu, 30, 1.2, 8, 0, 10.6, 19, mTrim);
      addPediment(cu, 30, 5, 8, 0, 11.2, 19);
    }
    // Statues & honorific columns on the forum
    for (const [sx, sz] of [[125, -30], [125, 30], [100, 0]]) {
      addCyl(b, 1.4, 1.8, 9, sx, FY + 4.5, sz, mMarble, 12);
      const st = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 2.2, 4, 8), mGold);
      st.position.set(sx, FY + 10.8, sz); b.add(st);
    }

    // Upper terrace (y 27): TEMPLE OF ESHMUN / ROMAN CAPITOLIUM facing east
    const TY = 27.06;
    {
      const tp = new THREE.Group(); tp.position.set(-8, TY, 0); b.add(tp);
      // Stepped podium
      for (let k = 0; k < 4; k++) addBox(tp, 92 - k * 3, 1.1, 58 - k * 3, -2, 0.55 + k * 1.1, 0, k % 2 ? mTrim : mLimestone);
      const PY = 4.4;
      addBox(tp, 80, 0.6, 46, -2, PY + 0.3, 0, mMarble);
      // Cella
      addBox(tp, 44, 17, 28, -12, PY + 8.5, 0, mWhite);
      // Peristyle: front (east) hexastyle porch + side & rear colonnades
      for (let i = 0; i < 6; i++) addCol(tp, 30, PY + 0.6, -19 + i * 7.6, 1.15, 16);
      for (let i = 0; i < 6; i++) addCol(tp, 20, PY + 0.6, -19 + i * 7.6, 1.15, 16);
      for (const sz of [-19, 19]) for (let i = 0; i < 7; i++) addCol(tp, -36 + i * 8.5, PY + 0.6, sz, 1.05, 16);
      for (let i = 1; i < 5; i++) addCol(tp, -40, PY + 0.6, -19 + i * 7.6, 1.05, 16);
      // Entablature, pediments & gilded roof
      addBox(tp, 80, 2.6, 46, -2, PY + 17.9, 0, mTrim);
      addBox(tp, 81, 0.7, 47, -2, PY + 19.5, 0, mGold);
      const ped = addPediment(tp, 46, 8.5, 2.2, 36.5, PY + 19.8, 0, mMarble);
      ped.rotation.y = Math.PI / 2;
      const pedB = addPediment(tp, 46, 8.5, 2.2, -40.5, PY + 19.8, 0, mMarble);
      pedB.rotation.y = Math.PI / 2;
      addGableRoof(tp, 47, 80, 8.2, -2, PY + 19.8, 0, mTile, false);
      // Front stair to the east
      for (let k = 0; k < 9; k++) addBox(tp, 1.6, 0.5, 30, 45 + k * 1.6, PY - 0.25 - k * 0.49, 0, mTrim);
      // Gilded cult statue glimpse in the pronaos
      const statue = new THREE.Mesh(new THREE.CapsuleGeometry(1.2, 4, 4, 10), mGold);
      statue.position.set(14, PY + 4.2, 0); tp.add(statue);
    }
    // Sweeping summit colonnade ringing the temple terrace (west & north/south arcs)
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      if (Math.cos(a) > 0.55) continue; // open toward the harbor / forum stair
      addCol(b, Math.cos(a) * 104, TY, Math.sin(a) * 104, 0.7, 8);
    }
    const ringBeam = new THREE.Mesh(new THREE.TorusGeometry(104, 0.9, 6, 80, Math.PI * 1.62), mTrim);
    ringBeam.rotation.x = Math.PI / 2; ringBeam.rotation.z = Math.PI * 0.19; ringBeam.position.y = TY + 8.9; b.add(ringBeam);
    group.add(b);

    makeLabel(group, 'BYRSA HILL ACROPOLIS', BYRSA_X, 92, BYRSA_Z, 1.5, 'rgba(19,41,75,0.92)', '#f5d77a');
    makeLabel(group, 'Temple of Eshmun · Roman Capitolium', BYRSA_X - 8, 80, BYRSA_Z, 0.95);
    makeLabel(group, 'FORUM OF CARTHAGE · BASILICA · CURIA', BYRSA_X + 140, 44, BYRSA_Z + 10, 0.95);
  }

  // ==========================================================================
  // 4. CIRCULAR NAVAL COTHON, ADMIRAL'S ISLAND, SHIP-SHEDS & WAR GALLEYS
  // ==========================================================================
  function makeGalley(len = 34, punic = true) {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.0, len, 10), mHull);
    hull.rotation.z = Math.PI / 2; hull.scale.z = 0.75; hull.position.y = 1.2; g.add(hull);
    for (const dir of [-1, 1]) {
      const bow = new THREE.Mesh(new THREE.ConeGeometry(2.2, 7, 10), mHull);
      bow.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2; bow.scale.z = 0.75;
      bow.position.set(dir * (len / 2 + 3), 1.3, 0); g.add(bow);
    }
    const ram = new THREE.Mesh(new THREE.ConeGeometry(0.7, 4.5, 8), mGold);
    ram.rotation.z = -Math.PI / 2; ram.position.set(len / 2 + 7.5, 0.4, 0); g.add(ram);
    addBox(g, len * 0.9, 0.4, 3.6, 0, 2.6, 0, mWood);
    addBox(g, len * 0.92, 0.5, 3.9, 0, 1.9, 0, punic ? mCrimson : mNavy);
    const mast = addCyl(g, 0.3, 0.4, 17, 0, 11, 0, mWood, 8);
    const yard = addBox(g, 0.35, 0.35, 13, 0, 17.5, 0, mWood);
    const sail = addBox(g, 0.18, 9, 12, 0.25, 12.6, 0, punic ? mCrimson : mNavy);
    addBox(g, 0.24, 1.2, 12.2, 0.27, 15.8, 0, mGold);
    // Stern post curving up
    const stern = addBox(g, 0.6, 5, 0.6, -len / 2 - 4.5, 4, 0, mWood); stern.rotation.z = -0.5;
    g.userData.phase = rand(galleys.length * 3.3 + 1) * 6.28;
    galleys.push(g);
    return g;
  }
  {
    const R_OUT = 205, R_IN = 160, R_ISL = 56;
    const c = new THREE.Group();
    c.position.set(COTH_X, 0, COTH_Z);
    // Basin floor & water (annulus between island and inner quay)
    addFlat(c, new THREE.RingGeometry(R_ISL, R_IN, 72), 0, 0.05, 0, mBasinFloor);
    addFlat(c, new THREE.RingGeometry(R_ISL + 0.5, R_IN - 0.5, 72), 0, 0.12, 0, mWater);
    // Outer quay ring
    const quay = new THREE.Mesh(new THREE.CylinderGeometry(R_OUT, R_OUT + 3, 1.4, 80), mLimestone);
    quay.position.y = 0.7; quay.receiveShadow = true; c.add(quay);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(R_IN, R_IN, 1.6, 80), mLimestone);
    hole.position.y = 0.7; c.add(hole);
    addFlat(c, new THREE.RingGeometry(R_IN + 0.5, R_OUT, 80), 0, 1.46, 0, mPlaza);
    // 30 vaulted ship-sheds (trireme slipways) ringing the basin, open toward the water.
    const N = 30;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      // leave a gap at south for the channel to the merchant harbor and at east for the sea channel
      const deg = (a * 180 / Math.PI) % 360;
      if (Math.abs(((deg - 90 + 540) % 360) - 180) < 7) continue;
      if (Math.abs(((deg - 8 + 540) % 360) - 180) < 6) continue;
      const sh = new THREE.Group();
      const rm = (R_IN + R_OUT) / 2 + 2;
      sh.position.set(Math.cos(a) * rm, 1.4, Math.sin(a) * rm);
      sh.rotation.y = -a; // local +x points outward
      // Slipway ramp down into water
      const slip = addBox(sh, 30, 0.5, 7.2, -14, -0.6, 0, mTrim); slip.rotation.z = 0.06;
      // Side walls & vaulted roof
      for (const sz of [-4.3, 4.3]) addBox(sh, 34, 6.2, 1.3, 0, 3.1, sz, mLimestone);
      addBox(sh, 1.4, 6.2, 9.8, 16.6, 3.1, 0, mLimestone);
      addVaultZ(sh, 4.9, 34.4, 0, 6.2, 0, i % 2 ? mTile : mLimestone);
      // Hauled-up trireme on every third slipway
      if (i % 3 === 0) { const gl = makeGalley(26, i % 2 === 0); gl.rotation.y = Math.PI / 2; gl.position.set(-6, -0.4, 0); gl.scale.setScalar(0.8); sh.add(gl); }
      c.add(sh);
    }
    // Colonnade on the outer quay edge behind the sheds
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      addCol(c, Math.cos(a) * (R_OUT - 4), 1.46, Math.sin(a) * (R_OUT - 4), 0.55, 6.2);
    }
    const colBeam = new THREE.Mesh(new THREE.TorusGeometry(R_OUT - 4, 0.6, 6, 96), mTrim);
    colBeam.rotation.x = Math.PI / 2; colBeam.position.y = 8.2; c.add(colBeam);

    // Central Admiral's Island
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(R_ISL, R_ISL + 2, 2.0, 56), mLimestone);
    isl.position.y = 1.0; isl.receiveShadow = true; c.add(isl);
    addFlat(c, new THREE.CircleGeometry(R_ISL, 56), 0, 2.06, 0, mPlaza);
    // Two-story circular Ionic command pavilion
    addCyl(c, 30, 31, 1.2, 0, 2.6, 0, mTrim, 48);
    addCyl(c, 22, 22, 8.5, 0, 7.4, 0, mWhite, 40);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; addCol(c, Math.cos(a) * 28, 3.2, Math.sin(a) * 28, 0.75, 8.2); }
    addCyl(c, 30.5, 30.5, 1.6, 0, 12.2, 0, mTrim, 48);
    addCyl(c, 17, 17, 6.5, 0, 16.2, 0, mWhite, 36);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; addCol(c, Math.cos(a) * 21.5, 13.0, Math.sin(a) * 21.5, 0.6, 6.2); }
    addCyl(c, 23.5, 23.5, 1.4, 0, 19.9, 0, mTrim, 48);
    addDome(c, 17.5, 0, 20.6, 0, mTile);
    // Admiral's watchtower rising from the dome
    addCyl(c, 5.2, 6.0, 14, 0, 30, 0, mLimestone, 16);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; addCol(c, Math.cos(a) * 4.2, 37, Math.sin(a) * 4.2, 0.4, 4.2, mMarble); }
    addCyl(c, 6.2, 6.2, 1.0, 0, 41.7, 0, mTrim, 16);
    const roofT = new THREE.Mesh(new THREE.ConeGeometry(6.4, 4.5, 16), mTile);
    roofT.position.y = 44.4; c.add(roofT);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), mFlame);
    beacon.position.y = 47.6; c.add(beacon); flames.push(beacon);
    // Moored war galleys around the island
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const gl = makeGalley(32, i % 2 === 0);
      const rr = R_ISL + 22;
      gl.position.set(Math.cos(a) * rr, 0.12, Math.sin(a) * rr);
      gl.rotation.y = -a + Math.PI / 2;
      c.add(gl);
    }
    // Channel south → Merchant Harbor, and channel east → Gulf of Tunis
    addFlat(c, new THREE.PlaneGeometry(26, 60), 0, 0.05, R_IN + 10, mBasinFloor);
    addFlat(c, new THREE.PlaneGeometry(24, 60), 0, 0.12, R_IN + 10, mWater);
    addFlat(c, new THREE.PlaneGeometry(70, 26), R_IN + 25, 0.05, 0, mBasinFloor);
    addFlat(c, new THREE.PlaneGeometry(70, 26), R_IN + 25, 0.12, 0, mWater);
    for (const sx of [-16, 16]) addBox(c, 6, 1.4, 64, sx, 0.7, R_IN + 10, mLimestone);
    for (const sz of [-16, 16]) addBox(c, 70, 1.4, 6, R_IN + 25, 0.7, sz, mLimestone);
    group.add(c);
    makeLabel(group, 'CIRCULAR NAVAL COTHON · PUNIC WAR HARBOR', COTH_X, 70, COTH_Z, 1.35, 'rgba(19,41,75,0.92)', '#f5d77a');
    makeLabel(group, "Central Admiral's Island · 30 Vaulted Trireme Ship-Sheds", COTH_X, 60, COTH_Z, 0.9);
  }

  // ==========================================================================
  // 5. RECTANGULAR MERCHANT HARBOR, WAREHOUSES, SEA-GATE MOLE & LIGHTHOUSE
  // ==========================================================================
  {
    const m = new THREE.Group();
    const zc = (MERCH_Z0 + MERCH_Z1) / 2, len = MERCH_Z1 - MERCH_Z0;
    addBox(m, MERCH_HW * 2, 0.1, len, MERCH_X, 0.05, zc, mBasinFloor);
    addFlat(m, new THREE.PlaneGeometry(MERCH_HW * 2 - 1, len - 1), MERCH_X, 0.12, zc, mWater);
    // Stone quays on west, east & north sides
    for (const sx of [-1, 1]) {
      addBox(m, 22, 1.4, len + 30, MERCH_X + sx * (MERCH_HW + 11), 0.7, zc, mLimestone);
      addBox(m, 22.4, 0.12, len + 30, MERCH_X + sx * (MERCH_HW + 11), 1.46, zc, mPlaza);
    }
    addBox(m, MERCH_HW * 2 + 44, 1.4, 20, MERCH_X, 0.7, MERCH_Z0 - 10, mLimestone);
    // Colonnaded warehouses (horrea) along both quays
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const wz = MERCH_Z0 + 30 + k * 72;
        const wx = MERCH_X + sx * (MERCH_HW + 52);
        const wh = new THREE.Group(); wh.position.set(wx, 0.1, wz); m.add(wh);
        addBox(wh, 52, 11, 58, 0, 5.5, 0, k % 2 ? mWhite : mLimestone);
        addGableRoof(wh, 56, 62, 5, 0, 11, 0, mTile, false);
        const fx = -sx * 28;
        addColRow(wh, fx, -24, fx, 24, 7, 0, 0.6, 7.5);
        addBox(wh, 5, 1.0, 60, fx, 8.0, 0, mTrim);
        for (const dz of [-15, 0, 15]) addBox(wh, 0.4, 5.5, 3.6, -sx * 26.2, 3.2, dz, mWood);
      }
    }
    // Merchant ships moored along the quays
    for (let k = 0; k < 6; k++) {
      const gl = makeGalley(28, k % 2 === 1);
      gl.position.set(MERCH_X + (k % 2 ? -1 : 1) * (MERCH_HW - 12), 0.12, MERCH_Z0 + 40 + k * 46);
      gl.rotation.y = Math.PI / 2;
      gl.scale.set(1.15, 1, 1.5);
      m.add(gl);
    }
    // South sea-gate: moles flanking the channel out to the Gulf, with chain towers
    const zg = MERCH_Z1;
    addFlat(m, new THREE.PlaneGeometry(44, 120), MERCH_X + 40, 0.12, zg + 50, mWater);
    for (const sx of [-1, 1]) {
      const mx = MERCH_X + 40 + sx * 34;
      const mole = addBox(m, 20, 1.8, 150, mx, 0.9, zg + 60, mLimestone);
      mole.rotation.y = sx * 0.12;
      addCyl(m, 7, 8, 16, mx, 8.8, zg + 8, mLimestone, 16);
      addCyl(m, 8, 8, 1.2, mx, 17.2, zg + 8, mTrim, 16);
    }
    // Harbor lighthouse at the mole head
    {
      const lx = MERCH_X + 78, lz = zg + 128;
      addCyl(m, 13, 15, 3, lx, 1.5, lz, mLimestone, 8);
      addCyl(m, 8.5, 10.5, 18, lx, 12, lz, mWhite, 8);
      addCyl(m, 6.5, 8, 14, lx, 28, lz, mLimestone, 8);
      addCyl(m, 5, 6, 10, lx, 40, lz, mWhite, 8);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; addCol(m, lx + Math.cos(a) * 4.4, 45, lz + Math.sin(a) * 4.4, 0.45, 5); }
      const fire = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5, 10), mFlame);
      fire.position.set(lx, 48, lz); m.add(fire); flames.push(fire);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(6, 4.5, 8), mTile);
      cap.position.set(lx, 53.5, lz); m.add(cap);
      makeLabel(group, 'HARBOR LIGHTHOUSE', lx, 64, lz, 0.8);
    }
    group.add(m);
    makeLabel(group, 'RECTANGULAR MERCHANT HARBOR', MERCH_X, 52, zc, 1.25, 'rgba(19,41,75,0.92)', '#f5d77a');
    makeLabel(group, 'Colonnaded Warehouses · Sea-Gate Mole · Gulf of Tunis', MERCH_X, 43, zc, 0.85);
  }

  // ==========================================================================
  // 6. ANTONINE BATHS (THERMAE OF ANTONINUS) — EASTERN WATERFRONT
  // ==========================================================================
  {
    const t = new THREE.Group();
    t.position.set(BATH_X, 0, BATH_Z);
    // Podium & coastal marble esplanade toward the sea (east)
    addBox(t, 330, 3.0, 250, -10, 1.5, 0, mLimestone);
    addBox(t, 70, 2.2, 250, 160, 1.1, 0, mMarble);
    addBox(t, 70.4, 0.12, 250, 160, 2.26, 0, mPlaza);
    for (let i = 0; i < 11; i++) addCol(t, 190, 2.26, -120 + i * 24, 0.6, 7);
    addBox(t, 2.2, 1.0, 246, 190, 9.8, 0, mTrim);
    // Bath block
    addBox(t, 250, 20, 170, -20, 13, 0, mLimestone);
    // Frigidarium (central, vaulted) with colossal columns — raised clerestory
    addBox(t, 70, 34, 120, -20, 20, 0, mWhite);
    for (const sz of [-1, 1]) addVaultZ(t, 35, 70, -20, 37, sz * 0 + 0, mTile);
    addGableRoof(t, 74, 124, 9, -20, 37, 0, mTile, false);
    for (const sx of [-46, 6]) for (const sz of [-44, -15, 15, 44]) addCol(t, sx, 23, sz, 1.8, 15, mMarble);
    addFlat(t, new THREE.PlaneGeometry(40, 70), -20, 23.1, 0, mPool);
    // Tepidarium (west)
    addBox(t, 50, 26, 90, -90, 16, 0, mLimestone);
    addVaultZ(t, 25, 50, -90, 29, 0, mTile);
    // Caldarium (far west) with domed hot hall + flanking domes
    addCyl(t, 30, 31, 26, -150, 16, 0, mBrick, 32);
    addDome(t, 30, -150, 29, 0, mTile);
    for (const sz of [-58, 58]) { addCyl(t, 16, 17, 20, -140, 13, sz, mBrick, 24); addDome(t, 16, -140, 23, sz, mTile); }
    // Colonnaded palaestrae (north & south exercise courts)
    for (const sz of [-1, 1]) {
      const pz = sz * 100;
      addBox(t, 230, 0.3, 40, -20, 3.15, pz, mSand);
      for (let i = 0; i < 12; i++) addCol(t, -130 + i * 20, 3.3, pz + sz * 18, 0.6, 7.5);
      addBox(t, 232, 1.0, 3, -20, 11.3, pz + sz * 18, mTrim);
    }
    // Entrance propylaeum on the west (city) side
    addColRow(t, -190, -22, -190, 22, 6, 3.0, 1.0, 12);
    addBox(t, 8, 1.6, 52, -190, 15.8, 0, mTrim);
    const pr = addPediment(t, 52, 7, 8, -190, 16.6, 0); pr.rotation.y = Math.PI / 2;
    group.add(t);
    makeLabel(group, 'ANTONINE BATHS · THERMAE OF ANTONINUS', BATH_X, 82, BATH_Z, 1.35, 'rgba(19,41,75,0.92)', '#f5d77a');
    makeLabel(group, 'Vaulted Frigidarium · Domed Caldarium · Coastal Marble Esplanade', BATH_X, 72, BATH_Z, 0.88);
  }

  // ==========================================================================
  // 7. ROMAN THEATRE, ODEON, AMPHITHEATRE & CIRCUS
  // ==========================================================================
  // Theatre: semicircular cavea opening east toward the sea, with scaenae frons
  {
    const th = new THREE.Group();
    th.position.set(THEA_X, 0, THEA_Z);
    th.rotation.y = Math.PI; // cavea on west side, opening to east
    const R = 62;
    for (let k = 0; k < 12; k++) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(R - k * 4.2, R - k * 4.2 + 0.3, 1.5, 48, 1, false, Math.PI / 2, Math.PI), k % 2 ? mTrim : mLimestone);
      ring.position.y = 0.75 + k * 1.5; th.add(ring);
    }
    // outer curved facade with arches
    const facade = new THREE.Mesh(new THREE.CylinderGeometry(R + 3, R + 4, 18, 48, 1, true, Math.PI / 2, Math.PI), mLimestone);
    facade.position.y = 9; th.add(facade);
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI / 2 + (i / 12) * Math.PI;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.45, 6, 14, Math.PI), mTrim);
      arch.position.set(Math.cos(a) * (R + 4.2), 5, Math.sin(a) * (R + 4.2));
      arch.rotation.y = -a + Math.PI / 2; th.add(arch);
    }
    addFlat(th, new THREE.CircleGeometry(13, 32), 0, 0.3, 0, mPlaza); // orchestra
    // Scaenae frons (stage building) on the east side
    addBox(th, 8, 2.0, 124, -9, 1.0, 0, mMarble);
    addBox(th, 16, 24, 130, -22, 12, 0, mLimestone);
    for (const yy of [2, 10, 18]) for (let i = 0; i < 11; i++) addCol(th, -13.2, yy, -55 + i * 11, 0.6, 7);
    addBox(th, 4, 1.2, 132, -13.5, 25.2, 0, mTrim);
    group.add(th);
    makeLabel(group, 'ROMAN THEATRE OF CARTHAGE', THEA_X, 50, THEA_Z, 1.05, 'rgba(19,41,75,0.92)', '#f5d77a');
  }
  // Odeon: smaller roofed semicircular hall
  {
    const od = new THREE.Group();
    od.position.set(ODEON_X, 0, ODEON_Z);
    od.rotation.y = Math.PI * 0.85;
    const R = 40;
    for (let k = 0; k < 8; k++) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(R - k * 3.8, R - k * 3.8 + 0.3, 1.4, 40, 1, false, Math.PI / 2, Math.PI), k % 2 ? mTrim : mLimestone);
      ring.position.y = 0.7 + k * 1.4; od.add(ring);
    }
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(R + 3, R + 3.5, 20, 40, 1, false, Math.PI / 2, Math.PI), mBrick);
    wall.position.y = 10; od.add(wall);
    addBox(od, 6, 20, (R + 3) * 2, -1, 10, 0, mBrick);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(R + 5, 9, 40, 1, false, Math.PI / 2, Math.PI), mTile);
    roof.position.y = 24.5; od.add(roof);
    addBox(od, 4, 1.0, (R + 3) * 2, -1, 20.5, 0, mTile);
    const roofFlat = addBox(od, R + 5, 0.8, (R + 3) * 2, -(R + 5) / 2 - 1, 20.2, 0, mTile);
    group.add(od);
    makeLabel(group, 'ODEON', ODEON_X, 44, ODEON_Z, 0.9);
  }
  // Amphitheatre: monumental ellipse
  {
    const am = new THREE.Group();
    am.position.set(AMPH_X, 0, AMPH_Z);
    am.rotation.y = 0.5;
    const A = 95, B = 72;
    for (let k = 0; k < 3; k++) {
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 9, 64, 1, true), k === 2 ? mTrim : mLimestone);
      wall.scale.set(A + 4 - k * 0.6, 1, B + 4 - k * 0.6);
      wall.position.y = 4.5 + k * 9; am.add(wall);
    }
    for (let lvl = 0; lvl < 3; lvl++) for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.4, 6, 12, Math.PI), mTrim);
      const rr = 1.012;
      arch.position.set(Math.cos(a) * (A + 4) * rr, 2.5 + lvl * 9, Math.sin(a) * (B + 4) * rr);
      arch.rotation.y = -Math.atan2(Math.cos(a) * (B + 4), Math.sin(a) * (A + 4)) + Math.PI / 2;
      am.add(arch);
    }
    // Tiered seating (elliptical rings stepping down inward)
    for (let k = 0; k < 12; k++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.86 - k * 0.0, 1, 64), k % 2 ? mTrim : mLimestone);
      const f = 1 - k * 0.035;
      ring.scale.set((A - 2) * f, (B - 2) * f, 1);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 26 - k * 1.9;
      am.add(ring);
      const riser = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.9, 64, 1, true), mLimestone);
      riser.scale.set((A - 2) * f * 0.965, 1, (B - 2) * f * 0.965);
      riser.position.y = 26 - k * 1.9 - 0.95; am.add(riser);
    }
    const arena = new THREE.Mesh(new THREE.CircleGeometry(1, 64), mSand);
    arena.scale.set(46, 27, 1); arena.rotation.x = -Math.PI / 2; arena.position.y = 3.3; am.add(arena);
    const arenaWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3.2, 64, 1, true), mLimestone);
    arenaWall.scale.set(47, 1, 28); arenaWall.position.y = 1.7; am.add(arenaWall);
    group.add(am);
    makeLabel(group, 'AMPHITHEATRE OF CARTHAGE', AMPH_X, 56, AMPH_Z, 1.15, 'rgba(19,41,75,0.92)', '#f5d77a');
  }
  // Circus: elongated chariot stadium with spina, turning posts & carceres
  {
    const ci = new THREE.Group();
    ci.position.set(CIRC_X, 0, CIRC_Z);
    ci.rotation.y = 0.25;
    const L = 500, W = 120;
    addBox(ci, W + 30, 0.3, L + 30, 0, 0.15 + 0.2, 0, mLimestone);
    addFlat(ci, new THREE.PlaneGeometry(W, L - 60), 0, 0.62, 0, mSand);
    const south = new THREE.Mesh(new THREE.CircleGeometry(W / 2, 40, 0, Math.PI), mSand);
    south.rotation.x = -Math.PI / 2; south.rotation.z = Math.PI; south.position.set(0, 0.62, (L - 60) / 2); ci.add(south);
    // Seating banks on both long sides + curved south end
    for (let k = 0; k < 7; k++) {
      for (const sx of [-1, 1]) addBox(ci, 5, 1.6, L - 40, sx * (W / 2 + 3 + k * 5), 1.0 + k * 1.6, 0, k % 2 ? mTrim : mLimestone);
    }
    for (let k = 0; k < 7; k++) {
      const arc = new THREE.Mesh(new THREE.CylinderGeometry(W / 2 + 3 + k * 5 + 5, W / 2 + 3 + k * 5 + 5, 1.6, 40, 1, true, Math.PI / 2, Math.PI), k % 2 ? mTrim : mLimestone);
      arc.position.set(0, 1.0 + k * 1.6, (L - 40) / 2 - 10); ci.add(arc);
    }
    // Spina with pools, obelisk & lap counters
    addBox(ci, 9, 1.6, 300, 0, 1.4, 10, mMarble);
    for (const pz of [-80, 90]) addBox(ci, 6, 0.3, 60, 0, 2.3, pz, mPool);
    const ob = addCyl(ci, 1.2, 2.4, 26, 0, 15, 10, mCrimson, 4); ob.rotation.y = Math.PI / 4;
    const obt = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.5, 4), mGold); obt.rotation.y = Math.PI / 4; obt.position.set(0, 29.5, 10); ci.add(obt);
    for (const ez of [-140, 160]) {
      for (const dx of [-3, 0, 3]) addCyl(ci, 1.4, 1.8, 5, dx, 3.2, ez, mGold, 10);
    }
    // Carceres (starting gates) at north end with towers
    addBox(ci, W + 10, 8, 10, 0, 4.6, -L / 2 + 5, mLimestone);
    for (let i = 0; i < 12; i++) addBox(ci, 6, 5, 0.6, -W / 2 + 6 + i * 9.8, 3.0, -L / 2 + 10.3, mNavy);
    for (const sx of [-1, 1]) { addCyl(ci, 6, 7, 22, sx * (W / 2 + 8), 11, -L / 2 + 5, mLimestone, 12); const cn = new THREE.Mesh(new THREE.ConeGeometry(7.5, 5, 12), mTile); cn.position.set(sx * (W / 2 + 8), 24.5, -L / 2 + 5); ci.add(cn); }
    // Colonnade along the top of the seating
    for (const sx of [-1, 1]) for (let i = 0; i < 22; i++) addCol(ci, sx * (W / 2 + 33), 12.2, -L / 2 + 30 + i * 21, 0.55, 6.5);
    group.add(ci);
    makeLabel(group, 'CIRCUS OF CARTHAGE', CIRC_X, 52, CIRC_Z, 1.2, 'rgba(19,41,75,0.92)', '#f5d77a');
    makeLabel(group, 'Chariot Stadium · Spina · Obelisk · Carceres', CIRC_X, 43, CIRC_Z, 0.85);
  }

  // ==========================================================================
  // 8. PUNIC / ROMAN RESIDENTIAL QUARTERS, SEA WALLS, LA MALGA CISTERNS & AQUEDUCT
  // ==========================================================================
  const palms = [], olives = [];
  const reserved = [
    [BYRSA_X, BYRSA_Z, 250], [COTH_X, COTH_Z, 250], [BATH_X - 10, BATH_Z, 250], [THEA_X, THEA_Z, 90], [ODEON_X, ODEON_Z, 70],
    [AMPH_X, AMPH_Z, 125], [CIRC_X, CIRC_Z, 300], [MALGA_X, MALGA_Z, 150], [TERM_X, TERM_Z, 230],
  ];
  const isReserved = (x, z, pad = 0) => reserved.some(([rx, rz, rr]) => Math.hypot(x - rx, z - rz) < rr + pad) ||
    inHarborZone(x, z) || (x > MERCH_X - 170 && x < MERCH_X + 170 && z > MERCH_Z0 - 40 && z < MERCH_Z1 + 40);
  {
    const houses = [];
    // Fill insulae of the Roman grid with courtyard houses (domus / insulae)
    for (let ix = BYRSA_X - 12 * GRID; ix < BYRSA_X + 12 * GRID; ix += GRID) {
      for (let iz = BYRSA_Z - 14 * GRID; iz < BYRSA_Z + 14 * GRID; iz += GRID) {
        const cx = ix + GRID / 2, cz = iz + GRID / 2;
        if (cx < GX0 || cx > GX1 + 40 || cz < GZ0 || cz > GZ1) continue;
        if (!onLand(cx + 40, cz) || !onLand(cx, cz + 40)) continue;
        if (isReserved(cx, cz, 20)) continue;
        const n = 20261220 + ix * 7 + iz * 13;
        for (let k = 0; k < 4; k++) {
          const hx = cx + (k % 2 ? 27 : -27) + (rand(n + k) - 0.5) * 6;
          const hz = cz + (k < 2 ? -27 : 27) + (rand(n + k + 9) - 0.5) * 6;
          if (isReserved(hx, hz, 4) || !onLand(hx + 22, hz)) continue;
          houses.push([hx, hz, 38 + rand(n + k + 3) * 10, 36 + rand(n + k + 5) * 8, 7 + Math.floor(rand(n + k + 7) * 3) * 3.6, rand(n + k + 11)]);
        }
        if (rand(n + 21) > 0.55) palms.push([cx, cz]);
      }
    }
    houses.forEach(([hx, hz, w, d, h, r], i) => {
      const hg = new THREE.Group();
      hg.position.set(hx, 0.1, hz);
      addBox(hg, w, h, d, 0, h / 2, 0, r > 0.66 ? mWhite : r > 0.33 ? mLimestone : mBrick);
      addBox(hg, w + 1.2, 0.8, d + 1.2, 0, h + 0.4, 0, mTrim);
      // flat roof terrace with low parapet (Punic/Roman North African style), some tiled
      addBox(hg, w - 2, 1.0, 0.6, 0, h + 1.3, d / 2 - 0.4, mWhite);
      addBox(hg, w - 2, 1.0, 0.6, 0, h + 1.3, -d / 2 + 0.4, mWhite);
      if (r > 0.8) addGableRoof(hg, d + 2, w + 2, 3.2, 0, h + 0.8, 0, mTile, true);
      // peristyle courtyard hint
      addBox(hg, w * 0.35, 0.2, d * 0.35, 0, h + 0.9, 0, r > 0.5 ? mLawn : mPool);
      const floors = Math.round(h / 3.6);
      for (let f = 0; f < floors; f++) for (let q = -1; q <= 1; q++) {
        addBox(hg, 1.6, 2.2, 0.3, q * w * 0.28, 2.2 + f * 3.6, d / 2 + 0.16, mWindow);
        addBox(hg, 0.3, 2.2, 1.6, w / 2 + 0.16, 2.2 + f * 3.6, q * d * 0.28, mWindow);
      }
      group.add(hg);
    });
  }
  // Magon Quarter: terraced Punic seaside houses on the slope above the ports
  {
    for (let r = 0; r < 5; r++) {
      for (let k = 0; k < 6; k++) {
        const hx = MAGON_X - 120 + k * 42 + (r % 2) * 12, hz = MAGON_Z - 90 + r * 44;
        if (!onLand(hx + 20, hz) || inHarborZone(hx, hz)) continue;
        const hg = new THREE.Group(); hg.position.set(hx, 0.1, hz);
        const h = 9 + (r % 3) * 3;
        addBox(hg, 32, h, 34, 0, h / 2, 0, (k + r) % 2 ? mWhite : mLimestone);
        addBox(hg, 33, 0.8, 35, 0, h + 0.4, 0, mTrim);
        addBox(hg, 9, 0.2, 9, 0, h + 0.9, 0, mPool);
        for (let q = -1; q <= 1; q++) addBox(hg, 1.4, 2.4, 0.3, q * 9, h * 0.55, 17.2, mCrimson);
        group.add(hg);
      }
    }
    makeLabel(group, 'MAGON QUARTER · PUNIC SEASIDE HOUSES', MAGON_X, 40, MAGON_Z, 0.9);
  }
  // Coastal fortification sea wall
  {
    const pts = [];
    for (let z = -1500; z <= 1350; z += 25) pts.push([coastX(z) - 14, z]);
    group.add(makeRibbon(pts, 11, 0.5, mLimestone));
    group.add(makeRibbon(pts, 6, 0.74, mTrim));
    for (let z = -1450, i = 0; z <= 1320; z += 110, i++) {
      const x = coastX(z) - 14;
      if (Math.abs(z - COTH_Z) < 40 || (z > MERCH_Z1 - 20 && z < MERCH_Z1 + 170)) continue;
      addBox(group, 16, 9, 16, x, 4.5, z, i % 2 ? mLimestone : mWhite);
      addBox(group, 17.5, 1.0, 17.5, x, 9.5, z, mTrim);
    }
    makeLabel(group, 'CARTHAGE SEA WALLS', coastX(-900) - 60, 34, -900, 0.9);
  }
  // La Malga cisterns: long parallel vaulted reservoirs
  {
    const lm = new THREE.Group();
    lm.position.set(MALGA_X, 0, MALGA_Z);
    lm.rotation.y = 0.3;
    addBox(lm, 190, 1.0, 130, 0, 0.5, 0, mLimestone);
    for (let k = 0; k < 9; k++) {
      const x = -80 + k * 20;
      addBox(lm, 15, 6, 112, x, 4, 0, mLimestone);
      const vlt = addVaultZ(lm, 7.5, 112, x, 7, 0, k % 2 ? mTrim : mLimestone); vlt.rotation.y = Math.PI / 2; // reservoirs run north–south
    }
    group.add(lm);
    makeLabel(group, 'CISTERNS OF LA MALGA', MALGA_X, 36, MALGA_Z, 1.0, 'rgba(19,41,75,0.92)', '#f5d77a');
  }
  // Zaghouan Aqueduct: stone arches arriving from the south-west to La Malga
  {
    const A0 = [-2500, 1700], A1 = [MALGA_X - 40, MALGA_Z + 40];
    const dx = A1[0] - A0[0], dz = A1[1] - A0[1], L = Math.hypot(dx, dz);
    const ux = dx / L, uz = dz / L, ang = Math.atan2(ux, uz);
    const H = 20;
    const chan = addBox(group, 5.5, 3.2, L, (A0[0] + A1[0]) / 2, H + 1.6, (A0[1] + A1[1]) / 2, mLimestone);
    chan.rotation.y = ang;
    const waterTop = addBox(group, 3.0, 0.3, L, (A0[0] + A1[0]) / 2, H + 3.3, (A0[1] + A1[1]) / 2, mTrim);
    waterTop.rotation.y = ang;
    const step = 16;
    for (let d = 8; d < L; d += step) {
      const x = A0[0] + ux * d, z = A0[1] + uz * d;
      if (!onLand(x, z) && x > coastX(z)) continue;
      addBox(group, 4.6, H, 5.2, x, H / 2, z, mLimestone).rotation.y = ang;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(5.4, 1.0, 6, 14, Math.PI), mTrim);
      arch.position.set(x + ux * step / 2, H - 5.4, z + uz * step / 2);
      arch.rotation.y = ang + Math.PI / 2;
      group.add(arch);
    }
    makeLabel(group, 'ZAGHOUAN AQUEDUCT · 132 KM FROM THE SOUTH', A0[0] + ux * L * 0.55, 48, A0[1] + uz * L * 0.55, 1.0);
  }

  // ==========================================================================
  // 9. CARTHAGE IMPERIAL RAIL & SEA-TUNNEL TERMINUS (CARTHAGE ↔ ROME EXPRESS)
  // ==========================================================================
  const expressTrain = new THREE.Group();
  const RZ_TRACK = TERM_Z;
  {
    // Tracks run west from the terminus, curving south-west toward the Cape Bon / Sicily sea tunnel
    const railPts = [];
    for (let x = -5000; x <= TERM_X + 190; x += 60) {
      const z = RZ_TRACK + Math.max(0, (-2600 - x)) * 0.35;
      railPts.push([x, z]);
    }
    group.add(makeRibbon(railPts, 16, 0.30, mStreet2));
    for (const off of [-6.2, -3.4, 3.4, 6.2]) {
      group.add(makeRibbon(railPts.map(([x, z]) => [x, z + off]), 0.35, 0.42, mSteel));
    }
    // Sea-tunnel portal where the line dives under the Gulf toward Sicily & Rome
    {
      const tx = -3300, tz = RZ_TRACK + 700 * 0.35;
      const tp = new THREE.Group(); tp.position.set(tx, 0, tz); tp.rotation.y = Math.atan2(-0.35, -1) + Math.PI / 2;
      addBox(tp, 44, 20, 10, 0, 10, 0, mLimestone);
      const bore = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 11, 24, 1, false, 0, Math.PI), mNavy);
      bore.rotation.x = Math.PI / 2; bore.rotation.z = Math.PI / 2; bore.position.set(0, 0.5, 0.2); tp.add(bore);
      addBox(tp, 48, 2.2, 12, 0, 21, 0, mTrim);
      const pd = addPediment(tp, 48, 7, 12, 0, 22.1, 0); 
      group.add(tp);
      makeLabel(group, 'SEA TUNNEL → SICILY · ROME', tx, 40, tz, 1.0);
    }

    const st = new THREE.Group();
    st.position.set(TERM_X, 0.1, TERM_Z);
    // Platforms
    addBox(st, 340, 1.4, 14, 0, 0.7, -15, mPlaza);
    addBox(st, 340, 1.4, 14, 0, 0.7, 15, mPlaza);
    addBox(st, 340, 1.4, 6.0, 0, 0.7, 0, mPlaza);
    // Classical colonnaded headhouse on the north side
    addBox(st, 240, 20, 30, 0, 10, -50, mLimestone);
    addBox(st, 246, 2.2, 34, 0, 21.1, -50, mTrim);
    addGableRoof(st, 34, 246, 7, 0, 22.2, -50, mTile, false);
    addColRow(st, -110, -32, 110, -32, 17, 0.0, 1.0, 17.5);
    addBox(st, 236, 1.8, 5, 0, 18.4, -32, mTrim);
    const ped = addPediment(st, 60, 9, 5, 0, 22.2, -33); 
    for (let k = 0; k < 12; k++) addBox(st, 4.2, 8.5, 0.5, -115 + k * 21, 10.5, -34.8, mWindow);
    // Central dome over the booking hall
    addCyl(st, 18, 18, 10, 0, 27, -50, mWhite, 32);
    addDome(st, 18, 0, 32, -50, mTile);
    addCyl(st, 0.6, 0.6, 5, 0, 52, -50, mGold, 8);
    // Colonnaded platform canopies (south side & island)
    for (const pz of [15, 0]) for (let k = 0; k <= 16; k++) addCol(st, -160 + k * 20, 1.4, pz + (pz === 0 ? 0 : 5), 0.5, 7.5);
    for (const pz of [20, 0]) addBox(st, 340, 0.9, 10, 0, 9.4, pz, mTile);
    // Navy & gold banners
    for (const bx of [-120, 120]) { addCyl(st, 0.3, 0.3, 16, bx, 8, -30, mGold, 8); addBox(st, 0.2, 7, 3.2, bx, 12, -28.2, mNavy); }
    group.add(st);

    function makeExpress(trackZ) {
      const tr = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x13294b, roughness: 0.32, metalness: 0.38 });
      const cars = 8, Lc = 24, gap = 1.2;
      for (let k = 0; k < cars; k++) {
        const xc = -((cars - 1) * (Lc + gap)) / 2 + k * (Lc + gap);
        addBox(tr, Lc, 3.6, 3.1, xc, 2.7, trackZ, bodyMat);
        addBox(tr, Lc * 0.99, 0.55, 3.16, xc, 2.1, trackZ, mCrimson);
        addBox(tr, Lc * 0.99, 0.32, 3.16, xc, 3.9, trackZ, mGold);
        addBox(tr, Lc * 0.92, 0.95, 3.18, xc, 3.35, trackZ, mWindow);
        addBox(tr, Lc * 0.92, 0.45, 2.6, xc, 4.7, trackZ, mTrim);
      }
      const endX = ((cars - 1) * (Lc + gap)) / 2 + Lc / 2;
      for (const dir of [-1, 1]) {
        const nose = new THREE.Mesh(new THREE.ConeGeometry(1.75, 9.5, 14), bodyMat);
        nose.rotation.z = dir < 0 ? Math.PI / 2 : -Math.PI / 2;
        nose.position.set(dir * (endX + 4.5), 2.7, trackZ); tr.add(nose);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 14), mGold);
        tip.rotation.z = dir < 0 ? Math.PI / 2 : -Math.PI / 2;
        tip.position.set(dir * (endX + 7.6), 2.7, trackZ); tr.add(tip);
      }
      return tr;
    }
    const docked = makeExpress(7.0 - 7.0 + 4.8);
    docked.position.set(TERM_X, 0.4, TERM_Z);
    group.add(docked);
    expressTrain.add(makeExpress(-4.8));
    expressTrain.position.set(TERM_X - 200, 0.4, TERM_Z);
    group.add(expressTrain);

    makeLabel(group, 'CARTHAGE IMPERIAL RAIL & SEA-TUNNEL TERMINUS', TERM_X, 66, TERM_Z - 50, 1.3, 'rgba(19,41,75,0.92)', '#f5d77a');
    makeLabel(group, 'Carthage ↔ Rome Express · via Sicily Sea Tunnel', TERM_X, 57, TERM_Z - 50, 0.88);
  }

  // ==========================================================================
  // 10. PALM & OLIVE GROVES (INSTANCED)
  // ==========================================================================
  for (let i = 0; i < 520; i++) {
    const x = -2300 + rand(i * 5 + 1) * 3800, z = -2100 + rand(i * 5 + 2) * 3700;
    if (!onLand(x + 10, z) || isReserved(x, z, 10)) continue;
    if (x > -1900 && x < 1100 && z > -1600 && z < 1350 && rand(i * 5 + 3) < 0.7) continue; // groves mostly outside dense core
    (rand(i * 5 + 4) > 0.45 ? palms : olives).push([x, z]);
  }
  // Palm rows lining the harbor quays & baths esplanade
  for (let k = 0; k < 8; k++) palms.push([COTH_X - 250, COTH_Z - 180 + k * 50]);
  for (let k = 0; k < 8; k++) palms.push([BATH_X - 190, BATH_Z - 150 + k * 44]);
  {
    const n = palms.length;
    if (n) {
      const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.5, 9, 7), mTrunk, n);
      const fronds = [];
      for (let f = 0; f < 6; f++) fronds.push(new THREE.InstancedMesh(new THREE.ConeGeometry(0.9, 5.2, 4), mPalm, n));
      const d = new THREE.Object3D();
      for (let i = 0; i < n; i++) {
        const [x, z] = palms[i];
        const s = 0.85 + rand(i * 9) * 0.4;
        d.position.set(x, 4.5 * s, z); d.scale.set(s, s, s); d.rotation.set(0, 0, 0.05); d.updateMatrix(); trunk.setMatrixAt(i, d.matrix);
        for (let f = 0; f < 6; f++) {
          const a = (f / 6) * Math.PI * 2 + rand(i) * 3;
          d.position.set(x + Math.cos(a) * 2.0 * s, 9.2 * s, z + Math.sin(a) * 2.0 * s);
          d.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25);
          d.scale.set(s, s, s); d.updateMatrix(); fronds[f].setMatrixAt(i, d.matrix);
        }
      }
      group.add(trunk, ...fronds);
    }
    const m = olives.length;
    if (m) {
      const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.6, 3.2, 6), mTrunk, m);
      const crown = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(3.4, 1), mOlive, m);
      const d = new THREE.Object3D();
      for (let i = 0; i < m; i++) {
        const [x, z] = olives[i];
        const s = 0.8 + rand(i * 13) * 0.5;
        d.rotation.set(0, rand(i) * 6, 0);
        d.position.set(x, 1.6 * s, z); d.scale.set(s, s, s); d.updateMatrix(); trunk.setMatrixAt(i, d.matrix);
        d.position.set(x, 4.6 * s, z); d.scale.set(s * 1.2, s * 0.8, s * 1.2); d.updateMatrix(); crown.setMatrixAt(i, d.matrix);
      }
      group.add(trunk, crown);
    }
  }

  // ==========================================================================
  // 11. IN-VR TRAVEL PORTALS (ALL CLICKS KEEP JOSH INSIDE VR)
  // ==========================================================================
  const pRome = makeVrPortal('roma', 'Rome', 'Carthage ↔ Rome Express · via Sicily', TERM_X + 60, 1.5, TERM_Z - 15, faceTo(TERM_X + 60, TERM_Z - 15, TERM_X + 60, TERM_Z + 40));
  const pDan = makeVrPortal('danubia', 'Danubia', 'European Federal Capital · via Rome', TERM_X - 60, 1.5, TERM_Z - 15, faceTo(TERM_X - 60, TERM_Z - 15, TERM_X - 60, TERM_Z + 40));
  const pWorld = makeVrPortal('world', 'World Map', 'All Builds · Unified World', BYRSA_X + 150, 18.12, BYRSA_Z + 70, faceTo(BYRSA_X + 150, BYRSA_Z + 70, BYRSA_X + 110, BYRSA_Z + 20));
  for (const [p, tw] of [[pRome, 'roma'], [pDan, 'danubia'], [pWorld, 'world']]) { p.hitMesh.userData.targetWorld = tw; p.hitMesh.userData.portalTarget = tw; }
  group.add(pRome.group, pDan.group, pWorld.group);
  portals.push(pRome.hitMesh, pDan.hitMesh, pWorld.hitMesh);

  makeLabel(group, 'CARTHAGO · CLASSICAL PUNIC–ROMAN CARTHAGE', BYRSA_X + 250, 150, BYRSA_Z + 300, 1.8, 'rgba(19,41,75,0.92)', '#f5d77a');

  // ==========================================================================
  // 12. CAMERA VIEWS, QUEST 3S XR SPOTS, WALK HEIGHTS & ANIMATION
  // ==========================================================================
  const views = {
    't-overview': { p: [-1500, 1250, 2700], t: [150, 10, 100] },
    't-cothon':   { p: [760, 190, 1180],     t: [420, 6, 800] },
    't-merchant': { p: [640, 120, 1420],     t: [390, 4, 1060] },
    't-byrsa':    { p: [470, 120, 420],      t: [40, 36, 60] },
    't-baths':    { p: [1420, 130, 120],     t: [990, 20, -180] },
    't-circus':   { p: [-560, 150, 640],     t: [-860, 6, 200] },
    't-amphitheatre': { p: [-520, 120, -180], t: [-732, 10, -369] },
    't-theatre':  { p: [760, 80, -470],      t: [553, 10, -559] },
    't-terminus': { p: [TERM_X - 260, 60, TERM_Z + 230], t: [TERM_X, 14, TERM_Z - 30] },
    't-high':     { p: [0, 5200, 5200],      t: [0, 0, 0] },
  };

  const xrSpots = [
    () => ({ x: BYRSA_X + 120, z: BYRSA_Z, y: 18.12, face: [BYRSA_X, BYRSA_Z], banner: 'BYRSA HILL · FORUM OF CARTHAGE' }),
    () => ({ x: BYRSA_X - 8, z: BYRSA_Z + 62, y: 27.12, face: [BYRSA_X - 8, BYRSA_Z], banner: 'TEMPLE OF ESHMUN · ROMAN CAPITOLIUM' }),
    () => ({ x: COTH_X, z: COTH_Z + 185, y: 1.46, face: [COTH_X, COTH_Z], banner: 'CIRCULAR NAVAL COTHON · ADMIRAL\'S ISLAND' }),
    () => ({ x: MERCH_X - MERCH_HW - 11, z: MERCH_Z0 + 120, y: 1.46, face: [MERCH_X, MERCH_Z0 + 120], banner: 'RECTANGULAR MERCHANT HARBOR' }),
    () => ({ x: BATH_X + 195, z: BATH_Z + 60, y: 2.26, face: [BATH_X - 20, BATH_Z], banner: 'ANTONINE BATHS · COASTAL ESPLANADE' }),
    () => ({ x: CIRC_X + 110, z: CIRC_Z + 40, y: 0.4, face: [CIRC_X, CIRC_Z], banner: 'CIRCUS OF CARTHAGE' }),
    () => ({ x: AMPH_X + 130, z: AMPH_Z + 40, y: 0.3, face: [AMPH_X, AMPH_Z], banner: 'AMPHITHEATRE OF CARTHAGE' }),
    () => ({ x: TERM_X + 90, z: TERM_Z - 15, y: 1.5, face: [TERM_X, TERM_Z - 40], banner: 'CARTHAGE TERMINUS · CARTHAGE ↔ ROME EXPRESS' }),
  ];

  const groundAt = (x, z) => {
    const rb = Math.hypot(x - BYRSA_X, z - BYRSA_Z);
    if (rb < 113) return 27.12;
    if (rb < 163) return 18.12;
    if (rb < 213) return 9.12;
    const rc = Math.hypot(x - COTH_X, z - COTH_Z);
    if (rc < 56) return 2.06;
    if (rc > 160 && rc < 205) return 1.46;
    if (Math.abs(x - (MERCH_X - MERCH_HW - 11)) < 11 && z > MERCH_Z0 - 25 && z < MERCH_Z1 + 15) return 1.46;
    if (Math.abs(x - (MERCH_X + MERCH_HW + 11)) < 11 && z > MERCH_Z0 - 25 && z < MERCH_Z1 + 15) return 1.46;
    if (Math.abs(x - (BATH_X + 160)) < 35 && Math.abs(z - BATH_Z) < 125) return 2.26;
    if (Math.abs(x - TERM_X) < 170 && (Math.abs(z - (TERM_Z - 15)) < 7 || Math.abs(z - (TERM_Z + 15)) < 7)) return 1.5;
    return 0.25;
  };

  function tick(t) {
    // Carthage ↔ Rome Express glides west toward the Sicily sea tunnel and returns
    const cycle = ((t * 55) % 7600) - 3800;
    expressTrain.position.x = TERM_X + cycle;
    expressTrain.position.z = TERM_Z + Math.max(0, (-2600 - expressTrain.position.x)) * 0.35;
    expressTrain.rotation.y = expressTrain.position.x < -2600 ? -Math.atan2(0.35, 1) * 0 : 0;
    // Moored galleys rock gently at their berths
    for (let i = 0; i < galleys.length; i++) {
      galleys[i].rotation.z = Math.sin(t * 0.9 + galleys[i].userData.phase) * 0.035;
    }
    for (let i = 0; i < flames.length; i++) {
      const s = 1 + Math.sin(t * 7 + i) * 0.12;
      flames[i].scale.set(s, 1 + Math.sin(t * 9 + i * 2) * 0.18, s);
    }
  }

  group.userData.trains = [expressTrain];
  group.userData.landmarks = {
    byrsa: [BYRSA_X, BYRSA_Z], navalCothon: [COTH_X, COTH_Z], merchantHarbor: [MERCH_X, (MERCH_Z0 + MERCH_Z1) / 2],
    antonineBaths: [BATH_X, BATH_Z], romanTheatre: [THEA_X, THEA_Z], odeon: [ODEON_X, ODEON_Z], amphitheatre: [AMPH_X, AMPH_Z],
    circus: [CIRC_X, CIRC_Z], laMalgaCisterns: [MALGA_X, MALGA_Z], magonQuarter: [MAGON_X, MAGON_Z], terminus: [TERM_X, TERM_Z],
  };
  return { group, groundMeshes, portals, xrSpots, views, groundAt, tick };
}
