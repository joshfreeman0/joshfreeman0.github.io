import * as THREE from 'three';
import { makeVrPortal } from './danubia.js?v=danubia3';

// ============================================================================
// RHENANIA (NL3 Groene Hart Oval · Tristate City Capital & Western Day Capital)
// 8 × 5 km Classical Baroque & Dutch Beaux-Arts parkland capital on the Oude Rijn
// (52.0850° N, 4.8000° E), built on real 12 × 12 km Groene Hart satellite terrain.
// Local metres: +x = east, −z = north.
// ============================================================================

const RX = 4000, RZ = 2500;          // Exact 8 × 5 km oval boundary
const RX_HWY = 4580, RZ_HWY = 3080;  // Outer orbital motorway strictly OUTSIDE the oval
const PAV_X = 0, PAV_Z = -340;       // Grand Palace of Rhenania (Day Capital Pavilion)
const TX = -1180, TZ = 640;          // Rhenania Central Rail Terminus (SW approach)

function ovalPt(deg, k = 1, rx = RX, rz = RZ) {
  const a = deg * Math.PI / 180;
  return [Math.sin(a) * rx * k, -Math.cos(a) * rz * k];
}

function faceTo(x, z, tx, tz) {
  return Math.atan2(-(tx - x), -(tz - z));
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
  const rand = (n) => { const x = Math.sin(n * 127.1 + rows * 31.7) * 43758.5453; return x - Math.floor(x); };
  const map = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = mortarHex; g.fillRect(0, 0, w, h);
    const rh = h / rows, cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = (rand(r * 19 + c * 7) - 0.5) * 18;
        g.fillStyle = `rgb(${Math.min(255,Math.max(0,r0+v))|0},${Math.min(255,Math.max(0,g0+v))|0},${Math.min(255,Math.max(0,b0+v))|0})`;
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

function makeCompassFloorTex() {
  return makeCanvasTex(1024, 1024, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = '#ebe3d2'; g.fillRect(0, 0, w, h);
    // Concentric marble rings
    const rings = [[490, '#13294b'], [468, '#d4ad3c'], [456, '#ece5d6'], [345, '#1b355c'], [334, '#e6ddc9'], [215, '#9e1b32'], [205, '#f2ecde'], [110, '#13294b']];
    for (const [r, col] of rings) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); }
    // Radial marble spokes
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      g.strokeStyle = i % 2 === 0 ? '#c59b27' : 'rgba(19,41,75,0.28)';
      g.lineWidth = i % 2 === 0 ? 5 : 2;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110); g.lineTo(cx + Math.cos(a) * 456, cy + Math.sin(a) * 456); g.stroke();
    }
    // 16-point compass star
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
      const rOut = i % 2 === 0 ? 200 : 145;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a - 0.14) * 52, cy + Math.sin(a - 0.14) * 52);
      g.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
      g.lineTo(cx + Math.cos(a + 0.14) * 52, cy + Math.sin(a + 0.14) * 52);
      g.closePath();
      g.fillStyle = i % 2 === 0 ? '#d4ad3c' : '#f4eee0';
      g.fill();
    }
    g.beginPath(); g.arc(cx, cy, 34, 0, Math.PI * 2); g.fillStyle = '#13294b'; g.fill();
    g.strokeStyle = '#d4ad3c'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#f4e3a8'; g.font = 'bold 28px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('RHENANIA · NL3 · TRISTATE CAPITAL', cx, cy + 395);
    g.fillText('OUDE RIJN · GROENE HART', cx, cy - 395);
  }, 1, 1, true);
}

function makeCofferedDomeTex() {
  return makeCanvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#efe8d8'; g.fillRect(0, 0, w, h);
    const cols = 16, rows = 6;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw, y = r * rh;
        g.fillStyle = '#d7ccb5'; g.fillRect(x + 6, y + 6, cw - 12, rh - 12);
        g.fillStyle = '#c4b698'; g.fillRect(x + 12, y + 12, cw - 24, rh - 24);
        g.strokeStyle = '#c59b27'; g.lineWidth = 2.5; g.strokeRect(x + 10, y + 10, cw - 20, rh - 20);
        // Gold rosette in each coffer
        g.beginPath(); g.arc(x + cw / 2, y + rh / 2, Math.min(cw, rh) * 0.14, 0, Math.PI * 2);
        g.fillStyle = '#d4ad3c'; g.fill();
      }
    }
  }, 1, 1, true);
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

export async function buildNL3() {
  const group = new THREE.Group();
  group.name = 'rhenania-nl3-capital';
  const groundMeshes = [];
  const portals = [];
  const windmillSails = [];

  // Load real 12 × 12 km Groene Hart satellite terrain texture
  const satTex = await new Promise((res) => {
    const loader = new THREE.TextureLoader();
    loader.load('rhenania-terrain.jpg?v=rhenania1', (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      res(t);
    }, undefined, () => res(null));
  });

  // Realistic Classical Baroque / Dutch Beaux-Arts PBR Materials
  const ashlar = makeAshlarPBR('#f0e9da', '#c8beaa', 8, 5, 4, 3);
  const brickPBR = makeAshlarPBR('#8f4c36', '#cbbda8', 14, 7, 5, 4);
  const mLimestone = new THREE.MeshStandardMaterial({ ...ashlar, roughness: 0.72, metalness: 0.03 });
  const mMarble = new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.34, metalness: 0.05 });
  const mTrim = new THREE.MeshStandardMaterial({ color: 0xe3dac7, roughness: 0.68, metalness: 0.04 });
  const mBrick = new THREE.MeshStandardMaterial({ ...brickPBR, roughness: 0.84, metalness: 0.02 });
  const mSlate = new THREE.MeshStandardMaterial({ color: 0x1b304f, roughness: 0.52, metalness: 0.18 });
  const mNavy = new THREE.MeshStandardMaterial({ color: 0x13294b, roughness: 0.45, metalness: 0.16 });
  const mGold = new THREE.MeshStandardMaterial({ color: 0xd4ad3c, roughness: 0.28, metalness: 0.82 });
  const mCrimson = new THREE.MeshStandardMaterial({ color: 0x9e1b32, roughness: 0.55, metalness: 0.08 });
  const mMahogany = new THREE.MeshStandardMaterial({ color: 0x4b281a, roughness: 0.52, metalness: 0.06 });
  const mPaving = new THREE.MeshStandardMaterial({ color: 0xd8d0be, roughness: 0.84, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mAsphalt = new THREE.MeshStandardMaterial({ color: 0x4d5359, roughness: 0.88, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mHwyRoad = new THREE.MeshStandardMaterial({ color: 0x3f454c, roughness: 0.9, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mLawn = new THREE.MeshStandardMaterial({ color: 0x3c6b36, roughness: 0.93, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const mParterre = new THREE.MeshStandardMaterial({ color: 0x4a7b3f, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mWater = new THREE.MeshStandardMaterial({ color: 0x265e7a, roughness: 0.14, metalness: 0.32, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mWindow = new THREE.MeshStandardMaterial({ color: 0x2b3e52, emissive: 0xffd28a, emissiveIntensity: 0.22, roughness: 0.18, metalness: 0.45 });
  const mGlass = new THREE.MeshStandardMaterial({ color: 0xa4becb, roughness: 0.15, metalness: 0.35, transparent: true, opacity: 0.36, side: THREE.DoubleSide });
  const mTrunk = new THREE.MeshStandardMaterial({ color: 0x543b2a, roughness: 0.92 });
  const mLeaf1 = new THREE.MeshStandardMaterial({ color: 0x2f5a2b, roughness: 0.88 });
  const mLeaf2 = new THREE.MeshStandardMaterial({ color: 0x3c6c34, roughness: 0.88 });
  const mSteel = new THREE.MeshStandardMaterial({ color: 0x7b8590, roughness: 0.38, metalness: 0.72 });

  const addBox = (parent, w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const addCol = (parent, x, y, z, r, h, mat = mMarble) => {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r, h, 14), mat);
    shaft.position.y = h / 2;
    const base = new THREE.Mesh(new THREE.BoxGeometry(r * 2.5, r * 0.7, r * 2.5), mTrim);
    base.position.y = r * 0.35;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(r * 2.6, r * 0.65, r * 2.6), mTrim);
    cap.position.y = h - r * 0.3;
    g.add(shaft, base, cap);
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };

  // ==========================================================================
  // 1. REAL GROENE HART SATELLITE TERRAIN (12 × 12 km) + OUTER POLDER SKIRT
  // ==========================================================================
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(34000, 28000), new THREE.MeshStandardMaterial({ color: 0x436339, roughness: 0.96 }));
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -3.5;
  group.add(outerGround);

  const satMat = satTex
    ? new THREE.MeshStandardMaterial({ map: satTex, roughness: 0.94, metalness: 0.02 })
    : new THREE.MeshStandardMaterial({ color: 0x4b743d, roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), satMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  group.add(ground);
  groundMeshes.push(ground);

  // Subtle green parkland oval wash over the central core to blend boulevards & canals cleanly
  const ovalShape = new THREE.Shape();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const x = Math.sin(a) * RX * 0.985, y = Math.cos(a) * RZ * 0.985;
    if (i === 0) ovalShape.moveTo(x, y); else ovalShape.lineTo(x, y);
  }
  const ovalParkMat = new THREE.MeshStandardMaterial({ color: 0x456f3a, roughness: 0.94, transparent: true, opacity: 0.28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const ovalPark = new THREE.Mesh(new THREE.ShapeGeometry(ovalShape), ovalParkMat);
  ovalPark.rotation.x = -Math.PI / 2;
  ovalPark.position.y = 0.18;
  ovalPark.renderOrder = 1;
  group.add(ovalPark);

  // ==========================================================================
  // 2. 8 × 5 km OVAL PROMENADE & 24 CLASSICAL BOUNDARY STONES (W-01 – W-24)
  // ==========================================================================
  const ovalPts = [];
  for (let i = 0; i <= 144; i++) ovalPts.push(ovalPt((i / 144) * 360, 1.0));
  group.add(makeRibbon(ovalPts, 28, 1.35, mPaving));
  group.add(makeRibbon(ovalPts, 7.5, 1.55, mGold));
  group.add(makeRibbon(ovalPts, 3.0, 1.72, mCrimson));

  // 24 Classical Obelisk Boundary Stones W-01..W-24
  for (let i = 0; i < 24; i++) {
    const deg = i * 15;
    const [sx, sz] = ovalPt(deg, 1.0);
    const st = new THREE.Group();
    st.position.set(sx, 0.2, sz);
    st.rotation.y = faceTo(sx, sz, 0, 0);
    addBox(st, 8.5, 2.2, 8.5, 0, 1.1, 0, mLimestone);
    addBox(st, 6.2, 2.8, 6.2, 0, 3.6, 0, mTrim);
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.3, 18, 4), mMarble);
    ob.position.y = 14; ob.rotation.y = Math.PI / 4; st.add(ob);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.85, 3.8, 4), mGold);
    tip.position.y = 24.9; tip.rotation.y = Math.PI / 4; st.add(tip);
    group.add(st);
    if (i % 6 === 0) {
      const code = 'W-' + String(i + 1).padStart(2, '0');
      makeLabel(group, `RHENANIA STONE ${code}`, sx, 34, sz, 1.0);
    }
  }

  // ==========================================================================
  // 3. OUTER ORBITAL MOTORWAY RING (STRICTLY OUTSIDE THE 8 × 5 km OVAL)
  // ==========================================================================
  const hwyPts = [];
  for (let i = 0; i <= 144; i++) hwyPts.push(ovalPt((i / 144) * 360, 1.0, RX_HWY, RZ_HWY));
  group.add(makeRibbon(hwyPts, 30, 0.95, mHwyRoad));
  group.add(makeRibbon(hwyPts, 7.0, 1.18, mLawn));
  // Outer orbital cardinal interchanges (outside the oval, zero highway inside!)
  for (const deg of [0, 90, 180, 270]) {
    const [ix, iz] = ovalPt(deg, 1.0, RX_HWY, RZ_HWY);
    const ring = new THREE.Mesh(new THREE.RingGeometry(48, 72, 32), mHwyRoad);
    ring.rotation.x = -Math.PI / 2; ring.position.set(ix, 0.65, iz); group.add(ring);
    const centerLawn = new THREE.Mesh(new THREE.CircleGeometry(47, 32), mLawn);
    centerLawn.rotation.x = -Math.PI / 2; centerLawn.position.set(ix, 0.82, iz); group.add(centerLawn);
  }
  makeLabel(group, 'OUTER ORBITAL MOTORWAY (OUTSIDE 8×5 KM OVAL)', 0, 38, -RZ_HWY, 1.25, 'rgba(38,48,60,0.88)', '#e2e8f0');

  // ==========================================================================
  // 4. OUDE RIJN GRAND CANAL, CROSS-CANALS, REFLECTING BASIN & POLDER PONDS
  // ==========================================================================
  const canalPts = [];
  for (let x = -5600; x <= 5600; x += 140) {
    const z = 135 + Math.sin(x / 1100) * 95 + Math.cos(x / 2300) * 35;
    canalPts.push([x, z]);
  }
  group.add(makeRibbon(canalPts, 48, 0.42, mLimestone)); // dressed limestone quays
  group.add(makeRibbon(canalPts, 38, 0.58, mWater));     // Oude Rijn Grand Canal water

  // Symmetrical Cross-Canals (East & West garden canals flanking the Palace)
  for (const sx of [-1, 1]) {
    const ccPts = [[sx * 680, -1480], [sx * 680, -520], [sx * 680, 120], [sx * 680, 1180]];
    group.add(makeRibbon(ccPts, 24, 0.28, mLimestone));
    group.add(makeRibbon(ccPts, 17, 0.40, mWater));
  }

  // Grand Reflecting Basin (south of the Palace of Rhenania toward the Oude Rijn)
  addBox(group, 86, 0.5, 330, 0, 0.25, -75, mLimestone);
  const basin = new THREE.Mesh(new THREE.PlaneGeometry(72, 316), mWater);
  basin.rotation.x = -Math.PI / 2; basin.position.set(0, 0.68, -75); group.add(basin);

  // 6 Natural Polder Ponds in the parkland quadrants
  const ponds = [
    [-1650, -980, 210, 130], [1720, -960, 230, 145],
    [-1880, 1280, 200, 125], [1620, 1120, 240, 150],
    [-2750, -320, 190, 115], [2780, 380, 220, 140],
  ];
  for (const [px, pz, rx, rz] of ponds) {
    const pGeo = new THREE.CircleGeometry(1, 32);
    const pMesh = new THREE.Mesh(pGeo, mWater);
    pMesh.rotation.x = -Math.PI / 2; pMesh.scale.set(rx, rz, 1); pMesh.position.set(px, 0.26, pz);
    group.add(pMesh);
  }

  // ==========================================================================
  // 5. WIDE TREE-LINED PARK BOULEVARDS WITH GREEN MEDIANS & CURVING PARKWAYS
  // ==========================================================================
  const treeCoords = [];

  let blvdIdx = 0;
  function addParkBoulevard(x0, z0, x1, z1, width = 66, medianW = 18) {
    const yOff = (blvdIdx++) * 0.045;
    const pts = [[x0, z0], [x1, z1]];
    group.add(makeRibbon(pts, width / 2 + 5, 0.72 + yOff, mPaving));   // pedestrian promenades
    group.add(makeRibbon(pts, width / 2, 0.84 + yOff, mAsphalt));      // twin carriageways
    group.add(makeRibbon(pts, medianW / 2, 0.96 + yOff, mLawn));       // central landscaped green median
    group.add(makeRibbon(pts, 1.6, 1.06 + yOff, mPaving));             // median gravel footpath

    // Double rows of boulevard trees along sidewalks and green median
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len, nx = -uz, nz = ux;
    const step = 52;
    for (let d = 140; d < len - 70; d += step) {
      const bx = x0 + ux * d, bz = z0 + uz * d;
      // Avoid placing trees inside Oude Rijn canal water
      const canalZ = 135 + Math.sin(bx / 1100) * 95 + Math.cos(bx / 2300) * 35;
      if (Math.abs(bz - canalZ) < 55) continue;
      // Avoid reflecting basin
      if (Math.abs(bx) < 88 && bz > -320 && bz < 220) continue;
      for (const off of [-width / 2 - 4, -medianW / 2 + 3.2, medianW / 2 - 3.2, width / 2 + 4]) {
        treeCoords.push([bx + nx * off, bz + nz * off]);
      }
    }
  }

  // 6 Wide Radiating Park Boulevards from Palace Rond-Point (0, -340) to the 8 × 5 km oval
  const blvdTargets = [
    [0, RZ - 30],           // South Grand Park Boulevard
    [0, -RZ + 30],          // North Royal Park Boulevard
    [RX - 30, -340],        // East Oude Rijn Park Boulevard
    [-RX + 30, -340],       // West Park Boulevard
    [2600, 1850],           // SE Garden Park Boulevard
    [-2550, 1850],          // SW Terminus Park Boulevard (passes right by Central Rail Terminus!)
  ];
  for (const [tx, tz] of blvdTargets) addParkBoulevard(PAV_X, PAV_Z, tx, tz, 66, 18);

  // Curving Inner Elliptical Dutch Garden Parkway (0.50 × oval)
  const innerParkPts = [];
  for (let i = 0; i <= 120; i++) innerParkPts.push(ovalPt((i / 120) * 360, 0.50));
  group.add(makeRibbon(innerParkPts, 24, 1.12, mPaving));
  group.add(makeRibbon(innerParkPts, 19, 1.24, mAsphalt));
  group.add(makeRibbon(innerParkPts, 6.5, 1.36, mLawn));
  for (let i = 0; i < 96; i++) {
    const [px, pz] = ovalPt(i * 3.75, 0.50);
    const canalZ = 135 + Math.sin(px / 1100) * 95 + Math.cos(px / 2300) * 35;
    if (Math.abs(pz - canalZ) < 55) continue;
    treeCoords.push([px * 1.028, pz * 1.028], [px * 0.972, pz * 0.972]);
  }

  // Classical Fountain Rond-Points at key boulevard intersections
  function addFountainRondPoint(x, z, r = 56) {
    const g = new THREE.Group();
    g.position.set(x, 1.42, z);
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(r, 36), mPaving);
    plaza.rotation.x = -Math.PI / 2; g.add(plaza);
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(r * 0.66, 32), mParterre);
    lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.14; g.add(lawn);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.34, 1.3, 10, 32), mLimestone);
    rim.rotation.x = Math.PI / 2; rim.position.y = 1.0; g.add(rim);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(r * 0.33, 32), mWater);
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.9; g.add(pool);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.8, 7.5, 16), mMarble);
    ped.position.y = 4.2; g.add(ped);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 2.2, 2.2, 18), mMarble);
    bowl.position.y = 8.4; g.add(bowl);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(1.6, 5.2, 12), mGold);
    finial.position.y = 12.1; g.add(finial);
    group.add(g);
  }
  addFountainRondPoint(0, 620, 68);
  addFountainRondPoint(0, -1250, 56);
  addFountainRondPoint(2000, -340, 56);
  addFountainRondPoint(-2000, -340, 56);
  addFountainRondPoint(-940, 480, 52);

  // ==========================================================================
  // 6. CLASSICAL STONE ARCH BRIDGES OVER THE OUDE RIJN CANAL
  // ==========================================================================
  function addStoneArchBridge(bx, rotY = 0) {
    const bz = 135 + Math.sin(bx / 1100) * 95 + Math.cos(bx / 2300) * 35;
    const g = new THREE.Group();
    g.position.set(bx, 0, bz);
    g.rotation.y = rotY;
    // Bridge deck
    addBox(g, 48, 2.2, 92, 0, 4.4, 0, mLimestone);
    addBox(g, 38, 0.3, 94, 0, 5.6, 0, mPaving);
    // Side stone balustrades & lamp posts
    for (const sx of [-22.5, 22.5]) {
      addBox(g, 1.8, 2.0, 92, sx, 6.5, 0, mTrim);
      for (const lz of [-36, -12, 12, 36]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 5.2, 8), mNavy);
        post.position.set(sx, 9.5, lz); g.add(post);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), mGold);
        globe.position.set(sx, 12.4, lz); g.add(globe);
      }
    }
    // 3 stone piers + arches
    for (const az of [-24, 0, 24]) {
      addBox(g, 50, 4.8, 5.5, 0, 2.0, az - 12, mLimestone);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(9.5, 1.6, 8, 20, Math.PI), mTrim);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(23.5, 0.8, az); g.add(arch);
      const arch2 = arch.clone(); arch2.position.x = -23.5; g.add(arch2);
    }
    group.add(g);
  }
  addStoneArchBridge(0, 0);
  addStoneArchBridge(-680, 0);
  addStoneArchBridge(680, 0);
  addStoneArchBridge(-1950, 0.12);
  addStoneArchBridge(1950, -0.12);

  // ==========================================================================
  // 7. GRAND PALACE OF RHENANIA (DAY CAPITAL PAVILION) WITH WALKABLE INTERIOR
  // ==========================================================================
  {
    const pal = new THREE.Group();
    pal.position.set(PAV_X, 0, PAV_Z);

    // Grand Limestone Forecourt Plaza
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(155, 48), mPaving);
    plaza.rotation.x = -Math.PI / 2; plaza.position.y = 1.40; pal.add(plaza);

    // Elevated Palace Plinth (y = 0..1.6)
    addBox(pal, 236, 1.6, 76, 0, 0.8, 0, mLimestone);
    // Grand Marble Steps (South & North entrances)
    for (let s = 0; s < 5; s++) {
      const sh = 0.32 * (5 - s);
      const sd = 4 + s * 2.6;
      addBox(pal, 46, sh, 2.6, 0, sh / 2, 38 + sd / 2, mMarble);
      addBox(pal, 46, sh, 2.6, 0, sh / 2, -38 - sd / 2, mMarble);
    }

    // Symmetrical East & West Classical Baroque Wings (realistic sandstone/limestone + navy slate mansards)
    for (const sx of [-1, 1]) {
      const wx = sx * 74;
      addBox(pal, 86, 20, 40, wx, 11.6, 0, mLimestone);
      addBox(pal, 90, 2.2, 44, wx, 22.2, 0, mTrim); // cornice
      addBox(pal, 82, 9.5, 34, wx, 27.6, 0, mSlate); // mansard roof
      addBox(pal, 80, 1.1, 2.0, wx, 32.8, 0, mGold); // gold ridge crest
      // End pavilions with classical pediments
      const ex = sx * 106;
      addBox(pal, 28, 23, 46, ex, 13.1, 0, mLimestone);
      addBox(pal, 30, 10, 40, ex, 29.5, 0, mSlate);
      addBox(pal, 26, 1.0, 2.0, ex, 35.0, 0, mGold);
      // South & North tall arched windows + engaged columns
      for (let k = -3; k <= 3; k++) {
        const kx = wx + k * 10.5;
        for (const fz of [20.2, -20.2]) {
          addBox(pal, 3.4, 9.5, 0.5, kx, 12.2, fz, mWindow);
          addBox(pal, 4.2, 1.0, 0.9, kx, 17.4, fz, mTrim);
        }
        addCol(pal, kx, 1.6, 22.5, 0.72, 18.5, mMarble);
        addCol(pal, kx, 1.6, -22.5, 0.72, 18.5, mMarble);
      }
    }

    // ---- CENTRAL GRAND ROTUNDA (WALKABLE INTERIOR!) ----
    const ROT_R = 29;
    // Inlaid Compass-Rose Marble Floor at y = 1.65
    const compassFloor = new THREE.Mesh(
      new THREE.CircleGeometry(ROT_R - 0.6, 48),
      new THREE.MeshStandardMaterial({ map: makeCompassFloorTex(), roughness: 0.25, metalness: 0.08 })
    );
    compassFloor.rotation.x = -Math.PI / 2;
    compassFloor.position.y = 1.65;
    pal.add(compassFloor);
    groundMeshes.push(compassFloor);

    // 4 Open Grand Arched Drum Piers (leaving wide walkable doorways on N, S, E, W!)
    const pierAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    for (const a of pierAngles) {
      const arcLen = Math.PI * 0.30;
      const wall = new THREE.Mesh(
        new THREE.CylinderGeometry(ROT_R, ROT_R, 24, 16, 1, true, a - arcLen / 2, arcLen),
        new THREE.MeshStandardMaterial({ ...ashlar, roughness: 0.7, side: THREE.DoubleSide })
      );
      wall.position.y = 13.6;
      pal.add(wall);
      const outerWall = new THREE.Mesh(
        new THREE.CylinderGeometry(ROT_R + 2.2, ROT_R + 2.2, 24, 16, 1, true, a - arcLen / 2, arcLen),
        new THREE.MeshStandardMaterial({ ...ashlar, roughness: 0.72, side: THREE.DoubleSide })
      );
      outerWall.position.y = 13.6;
      pal.add(outerWall);
    }

    // Upper drum ring above the 4 grand arches (y = 22..31)
    const upperDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(ROT_R + 1.2, ROT_R + 1.6, 10, 40, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xf0e9da, roughness: 0.68, side: THREE.DoubleSide })
    );
    upperDrum.position.y = 27.5;
    pal.add(upperDrum);

    // Interior gilded cornice & ring entablature
    const cornice = new THREE.Mesh(new THREE.TorusGeometry(ROT_R - 1.2, 0.85, 10, 48), mGold);
    cornice.rotation.x = Math.PI / 2; cornice.position.y = 22.8; pal.add(cornice);
    const upperCornice = new THREE.Mesh(new THREE.TorusGeometry(ROT_R - 0.6, 0.9, 10, 48), mGold);
    upperCornice.rotation.x = Math.PI / 2; upperCornice.position.y = 32.0; pal.add(upperCornice);

    // 16 Interior Corinthian Marble Columns in a circular peristyle
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.PI / 16;
      const cx = Math.sin(a) * (ROT_R - 3.6);
      const cz = Math.cos(a) * (ROT_R - 3.6);
      addCol(pal, cx, 1.65, cz, 0.85, 20.8, mMarble);
    }

    // Interior Coffered Dome with Glowing Oculus Skylight (BackSide so visible from inside!)
    const innerDome = new THREE.Mesh(
      new THREE.SphereGeometry(ROT_R - 0.4, 36, 20, 0, Math.PI * 2, 0.22, Math.PI * 0.5 - 0.22),
      new THREE.MeshStandardMaterial({ map: makeCofferedDomeTex(), roughness: 0.55, side: THREE.BackSide })
    );
    innerDome.position.y = 32.0;
    pal.add(innerDome);

    // Oculus glowing skylight ring
    const oculusRing = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.7, 10, 32), mGold);
    oculusRing.rotation.x = Math.PI / 2; oculusRing.position.y = 59.8; pal.add(oculusRing);
    const oculusGlow = new THREE.Mesh(
      new THREE.CircleGeometry(6.2, 32),
      new THREE.MeshBasicMaterial({ color: 0xfff6dc, side: THREE.DoubleSide })
    );
    oculusGlow.rotation.x = Math.PI / 2; oculusGlow.position.y = 60.0; pal.add(oculusGlow);

    // Warm interior daylight & chandelier bounce light inside the Rotunda
    const rotundaLight = new THREE.PointLight(0xfff1d4, 2.2, 95, 1.2);
    rotundaLight.position.set(0, 26, 0);
    pal.add(rotundaLight);

    // Exterior Gold-Ribbed Navy Slate Dome + Classical Lantern & Gilded Finial
    const extDome = new THREE.Mesh(
      new THREE.SphereGeometry(ROT_R + 1.4, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mSlate
    );
    extDome.position.y = 32.2;
    pal.add(extDome);
    for (let i = 0; i < 12; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(ROT_R + 1.7, 0.42, 6, 24, Math.PI * 0.5), mGold);
      rib.rotation.y = (i / 12) * Math.PI * 2;
      rib.position.y = 32.2;
      pal.add(rib);
    }
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 9, 12), mMarble);
    lantern.position.y = 64.5; pal.add(lantern);
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(6.5, 6.5, 12), mGold);
    lanternCap.position.y = 72.2; pal.add(lanternCap);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.45, 9, 8), mGold);
    spire.position.y = 79.0; pal.add(spire);

    // South & North Classical Porticos (Grand Entrance Facades)
    for (const sz of [1, -1]) {
      for (const px of [-16, -9.5, -3.2, 3.2, 9.5, 16]) {
        addCol(pal, px, 1.6, sz * 35.5, 0.95, 19.5, mMarble);
      }
      addBox(pal, 38, 2.8, 7, 0, 22.4, sz * 35.5, mTrim);
      // Classical Triangular Pediment
      const pedShape = new THREE.Shape();
      pedShape.moveTo(-20, 0); pedShape.lineTo(20, 0); pedShape.lineTo(0, 7.8); pedShape.closePath();
      const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(pedShape, { depth: 4.5, bevelEnabled: false }), mLimestone);
      ped.position.set(0, 23.8, sz > 0 ? 33.2 : -37.7);
      pal.add(ped);
    }

    // ---- INTERIOR ASSEMBLY CHAMBER FURNITURE (WALKABLE) ----
    // Presiding Rostrum / Speaker's Dais at North of Rotunda
    addBox(pal, 10, 0.9, 5.5, 0, 2.1, -12, mMarble);
    addBox(pal, 3.2, 2.2, 1.6, 0, 3.4, -10.5, mMahogany);
    addBox(pal, 3.4, 0.25, 1.8, 0, 4.6, -10.5, mGold);

    // 3 Concentric Curved Assembly Seating Tiers (Mahogany & Navy Velvet Benches)
    for (const [tierR, count] of [[11.5, 7], [15.5, 9], [19.5, 11]]) {
      for (let i = 0; i < count; i++) {
        const frac = (i + 0.5) / count;
        const ang = -Math.PI * 0.68 + frac * (Math.PI * 1.36); // open toward south entry & north dais
        if (Math.abs(ang) < 0.22) continue; // keep central south aisle open for walking!
        const bx = Math.sin(ang) * tierR, bz = Math.cos(ang) * tierR;
        const bench = new THREE.Group();
        bench.position.set(bx, 1.65, bz);
        bench.rotation.y = ang;
        addBox(bench, 3.4, 0.9, 1.2, 0, 0.45, 0, mMahogany);
        addBox(bench, 3.3, 0.25, 1.1, 0, 0.98, 0, mNavy);
        addBox(bench, 3.4, 0.85, 0.25, 0, 1.35, 0.5, mMahogany);
        pal.add(bench);
      }
    }

    group.add(pal);
    makeLabel(group, 'GRAND PALACE OF RHENANIA', PAV_X, 92, PAV_Z, 1.55, 'rgba(19,41,75,0.92)', '#f5d77a');
    makeLabel(group, 'Tristate City Capital · Walkable Grand Rotunda', PAV_X, 80, PAV_Z, 0.95);
  }

  // ==========================================================================
  // 8. DUTCH CLASSICAL BAROQUE CANAL PALACES, MANOR VILLAS & WINDMILLS
  // ==========================================================================
  function addCanalPalace(x, z, rotY, w = 44, h = 19, d = 24, brick = false) {
    const g = new THREE.Group();
    g.position.set(x, 0.2, z);
    g.rotation.y = rotY;
    addBox(g, w, h, d, 0, h / 2, 0, brick ? mBrick : mLimestone);
    addBox(g, w + 1.8, 1.4, d + 1.8, 0, h + 0.7, 0, mTrim);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.62, 8.5, 4), mSlate);
    roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    roof.position.y = h + 5.6; g.add(roof);
    // Classical front pediment & tall windows
    const nWin = Math.max(3, Math.floor(w / 9));
    for (let k = 0; k < nWin; k++) {
      const wx = -w * 0.36 + (k / (nWin - 1)) * w * 0.72;
      addBox(g, 2.4, 5.2, 0.4, wx, h * 0.35, d / 2 + 0.15, mWindow);
      addBox(g, 2.4, 4.6, 0.4, wx, h * 0.72, d / 2 + 0.15, mWindow);
    }
    group.add(g);
  }

  // Canal palaces lining both banks of the Oude Rijn Grand Canal
  const canalX = [-2400, -1720, -1350, -980, -410, -240, 240, 410, 980, 1380, 1750, 2380];
  canalX.forEach((cx, i) => {
    const cz = 135 + Math.sin(cx / 1100) * 95 + Math.cos(cx / 2300) * 35;
    addCanalPalace(cx, cz - 76, 0, 46 + (i % 3) * 10, 18 + (i % 2) * 4, 24, i % 2 === 1);
    addCanalPalace(cx, cz + 78, Math.PI, 44 + ((i + 1) % 3) * 10, 17 + ((i + 1) % 2) * 4, 24, i % 2 === 0);
  });

  // Aristocratic parkland manor villas & garden pavilions tucked along boulevards
  const villas = [
    [-420, -760, 0.3, 52, 20, 28, false], [420, -760, -0.3, 52, 20, 28, false],
    [-480, 620, 0.2, 48, 18, 26, true],   [480, 620, -0.2, 48, 18, 26, true],
    [-1120, -980, 0.5, 46, 17, 24, true], [1120, -980, -0.5, 46, 17, 24, false],
    [-1480, 1180, -0.4, 44, 16, 24, false], [1480, 1180, 0.4, 44, 16, 24, true],
    [-2550, -980, 0.25, 48, 18, 24, true], [2550, -980, -0.25, 48, 18, 24, false],
  ];
  for (const [vx, vz, vr, vw, vh, vd, br] of villas) addCanalPalace(vx, vz, vr, vw, vh, vd, br);

  // 5 Classic Dutch Windmills out on the green Groene Hart polders near the oval edge
  const windmills = [
    [2850, -1350, 0.3], [-2950, -1250, -0.4], [3100, 980, 2.5],
    [-2800, 1450, 1.9], [1450, -1950, 0.8],
  ];
  for (const [mx, mz, mr] of windmills) {
    const wm = new THREE.Group();
    wm.position.set(mx, 0.2, mz);
    wm.rotation.y = mr;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 7.6, 8, 8), mBrick);
    base.position.y = 4; wm.add(base);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 5.8, 18, 8), mLimestone);
    tower.position.y = 17; wm.add(tower);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(4.6, 5.2, 8), mSlate);
    cap.position.y = 28.4; wm.add(cap);
    // Rotating sail hub
    const hub = new THREE.Group();
    hub.position.set(0, 25.5, 4.9);
    for (let k = 0; k < 4; k++) {
      const arm = new THREE.Group();
      arm.rotation.z = k * Math.PI / 2;
      addBox(arm, 0.7, 17, 0.5, 0, 8.5, 0, mMahogany);
      addBox(arm, 2.2, 14.5, 0.18, 1.2, 9.2, 0.15, mTrim);
      hub.add(arm);
    }
    wm.add(hub);
    windmillSails.push(hub);
    group.add(wm);
  }

  // ==========================================================================
  // 9. RHENANIA CENTRAL RAIL TERMINUS (DIRECT RHENANIA ↔ ALBION NORTH SEA HSR)
  // ==========================================================================
  const expressTrain = new THREE.Group();
  {
    // Twin High-Speed Rail Tracks running west (toward The Hague / North Sea Tunnel / Albion) & east (Utrecht / Ruhr)
    const railPts = [[-5900, TZ], [TX, TZ], [5900, TZ]];
    group.add(makeRibbon(railPts, 24, 0.22, mAsphalt)); // gravel ballast bed
    for (const rz of [-8.5, -5.5, 5.5, 8.5]) {
      group.add(makeRibbon([[-5900, TZ + rz], [5900, TZ + rz]], 0.35, 0.36, mSteel));
    }

    const st = new THREE.Group();
    st.position.set(TX, 0.2, TZ);
    // Platforms
    addBox(st, 320, 1.4, 14, -20, 0.7, -15, mPaving);
    addBox(st, 320, 1.4, 14, -20, 0.7, 15, mPaving);
    addBox(st, 320, 1.4, 7.5, -20, 0.7, 0, mPaving);

    // Beaux-Arts Limestone Headhouse (North side facing the Palace)
    addBox(st, 220, 23, 28, -20, 11.5, -48, mLimestone);
    addBox(st, 226, 2.4, 32, -20, 24.2, -48, mTrim);
    addBox(st, 214, 7.5, 22, -20, 29.0, -48, mSlate);
    addBox(st, 212, 0.9, 1.8, -20, 33.2, -48, mGold);
    for (const cx of [-110, -82, -54, 14, 42, 70]) addCol(st, cx, 0.5, -31.5, 1.0, 19.5, mMarble);
    for (let k = 0; k < 11; k++) addBox(st, 4.4, 9.2, 0.5, -118 + k * 19.6, 11.2, -33.8, mWindow);
    // Gilded Station Clock
    const clock = new THREE.Mesh(new THREE.CircleGeometry(3.8, 24), mMarble);
    clock.position.set(-20, 17, -33.5); st.add(clock);
    const clockRing = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.42, 8, 24), mGold);
    clockRing.position.set(-20, 17, -33.4); st.add(clockRing);

    // Arched Steel-and-Glass Vaulted Train Shed
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(36, 36, 280, 32, 1, true, 0, Math.PI), mGlass);
    vault.rotation.z = Math.PI / 2; vault.position.set(-20, 3.5, 0); st.add(vault);
    for (let k = 0; k <= 10; k++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(36.4, 0.55, 6, 28, Math.PI), mGold);
      rib.rotation.y = Math.PI / 2; rib.position.set(-160 + k * 28, 3.5, 0); st.add(rib);
    }
    group.add(st);

    // Build sleek 8-car Express HSR Train helper
    function makeHsrTrain(trackZ) {
      const tr = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x13294b, roughness: 0.32, metalness: 0.38 });
      const cars = 8, L = 24, gap = 1.2;
      for (let k = 0; k < cars; k++) {
        const xc = -((cars - 1) * (L + gap)) / 2 + k * (L + gap);
        addBox(tr, L, 3.6, 3.1, xc, 2.7, trackZ, bodyMat);
        addBox(tr, L * 0.99, 0.55, 3.16, xc, 2.1, trackZ, mCrimson);
        addBox(tr, L * 0.99, 0.32, 3.16, xc, 3.9, trackZ, mGold);
        addBox(tr, L * 0.92, 0.95, 3.18, xc, 3.35, trackZ, mWindow);
        addBox(tr, L * 0.92, 0.45, 2.6, xc, 4.7, trackZ, mTrim);
      }
      // Aerodynamic nose cones at both ends
      const endX = ((cars - 1) * (L + gap)) / 2 + L / 2;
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

    // 1. Docked Express Train at South Platform (ready for boarding)
    const dockedTrain = makeHsrTrain(7.0);
    dockedTrain.position.set(TX - 20, 0.4, TZ);
    group.add(dockedTrain);

    // 2. Animated High-Speed Express Train gliding along the North Track (Direct Rhenania ↔ Albion North Sea Express)
    expressTrain.add(makeHsrTrain(-7.0));
    expressTrain.position.set(TX - 320, 0.4, TZ);
    group.add(expressTrain);

    makeLabel(group, 'RHENANIA CENTRAL RAIL TERMINUS', TX - 20, 48, TZ - 48, 1.35, 'rgba(19,41,75,0.92)', '#f5d77a');
    makeLabel(group, 'Direct Rhenania ↔ Albion North Sea Express (~420 km · <1h 30m)', TX - 20, 38, TZ - 48, 0.88);
  }


  // ==========================================================================
  // 9b. CLASSICAL BAROQUE / HAUSSMANNIAN CITY FABRIC INSIDE THE 8 × 5 KM OVAL
  // Two inner ring boulevards, 6 extra radial avenues (12 spokes in total),
  // orthogonal grand cross-axes, fountain rond-points, formal parterre parks,
  // tree-lined avenues and instanced limestone courtyard blocks with slate
  // mansard roofs. Deterministic flat y-tiers (no two overlapping flat layers
  // share a height) + polygonOffset keep mobile Safari / Quest 3S flicker-free.
  //   local streets 0.56 · parterres 0.68 · new rings 1.47–1.74 ·
  //   new avenues 1.80–1.90 · new rond-points 2.00–2.14 · block bases 0.22
  // ==========================================================================
  const gridStats = { blocks: 0, brickBlocks: 0, parterres: 0, rondPoints: 0, avenueTrees: 0, removedGroveTrees: 0, drawCalls: 0 };
  const blockFootprints = [];   // [cx, cz, hw, hd] for tree filtering
  const clearCircles = [];      // [x, z, r] new rond-points for tree filtering
  {
    const canalZAt = (x) => 135 + Math.sin(x / 1100) * 95 + Math.cos(x / 2300) * 35;
    const inOvalK = (x, z, k) => (x / (RX * k)) ** 2 + (z / (RZ * k)) ** 2 <= 1;
    const ovalK = (x, z) => Math.sqrt((x / RX) ** 2 + (z / RZ) ** 2);
    // deterministic pseudo-random in [0,1)
    const hrand = (n) => { const x = Math.sin(n * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); };

    // ---- flat layer materials (polygonOffset on every flat ground layer) ----
    const flat = (color, rough, f, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f, ...extra });
    const mCityStreet = flat(0xbdb49f, 0.9, -2);     // local block streets (warm stone setts)
    const mParterreBed = flat(0x35632f, 0.92, -2);
    const mParterrePath = flat(0xe2d9c4, 0.88, -3);
    const mRingPave = flat(0xd8d0be, 0.84, -2);
    const mRingRoad = flat(0x4d5359, 0.88, -3);
    const mRingLawn = flat(0x3c6b36, 0.93, -4);
    const mAvePave = flat(0xdcd4c2, 0.84, -3);
    const mAveRoad = flat(0x4a5057, 0.88, -4);
    const mAveLawn = flat(0x3c6b36, 0.93, -5);
    const mRpPave = flat(0xd8d0be, 0.84, -4);
    const mRpLawn = flat(0x4a7b3f, 0.92, -5);
    const mRpPool = flat(0x265e7a, 0.14, -6, { metalness: 0.32 });

    // ---- geometry of the new street network ----
    const RING_K = [0.30, 0.75];          // two new concentric inner ring boulevards (existing parkway is 0.50)
    const RING_HW = 20;                   // ring half-width incl. promenades
    const NEW_SPOKES = [30, 60, 150, 210, 300, 330]; // degrees clockwise from north; existing boulevards ≈ 0, 90, 130, 180, 229, 270
    const SPOKE_HW = 27;
    const CROSS_X = [-2560, -1480, 1480, 2560];   // north–south grand cross-axes
    const CROSS_Z = [-1560, 1040];                // east–west grand cross-axes
    const CROSS_HW = 25;
    const GX0 = 120, GZ0 = -70, PITCH = 190, LANE = 24; // orthogonal block grid

    function spokeEnd(deg, k) {
      const a = deg * Math.PI / 180, dx = Math.sin(a), dz = -Math.cos(a);
      const rx = RX * k, rz = RZ * k;
      const A = (dx / rx) ** 2 + (dz / rz) ** 2;
      const B = 2 * ((PAV_X * dx) / (rx * rx) + (PAV_Z * dz) / (rz * rz));
      const C = (PAV_X / rx) ** 2 + (PAV_Z / rz) ** 2 - 1;
      const t = (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
      return [PAV_X + dx * t, PAV_Z + dz * t, t];
    }
    const spokes = NEW_SPOKES.map((deg) => { const [ex, ez, t] = spokeEnd(deg, 0.975); return { deg, x0: PAV_X, z0: PAV_Z, x1: ex, z1: ez, len: t }; });
    // existing 6 park boulevards (for clearance tests)
    const existingSegs = [[0, RZ - 30], [0, -RZ + 30], [RX - 30, -340], [-RX + 30, -340], [2600, 1850], [-2550, 1850]]
      .map(([x1, z1]) => ({ x0: PAV_X, z0: PAV_Z, x1, z1 }));

    function distSeg(px, pz, s) {
      const dx = s.x1 - s.x0, dz = s.z1 - s.z0;
      const t = Math.max(0, Math.min(1, ((px - s.x0) * dx + (pz - s.z0) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(px - (s.x0 + dx * t), pz - (s.z0 + dz * t));
    }
    // distance (m) from point to an ellipse ring of scale k, via gradient approximation
    function distRing(x, z, k) {
      const u = x / RX, v = z / RZ, r = Math.hypot(u, v);
      if (r < 1e-6) return k * Math.min(RX, RZ);
      return Math.abs(r - k) / Math.hypot(u / (RX * r), v / (RZ * r));
    }
    function crossZSpan(x) { const q = 1 - (x / (RX * 0.975)) ** 2; return q > 0 ? RZ * 0.975 * Math.sqrt(q) : 0; }
    function crossXSpan(z) { const q = 1 - (z / (RZ * 0.975)) ** 2; return q > 0 ? RX * 0.975 * Math.sqrt(q) : 0; }

    // ---- draw new ring boulevards (promenade · carriageway · green median) ----
    RING_K.forEach((k, i) => {
      const pts = [];
      for (let j = 0; j <= 144; j++) pts.push(ovalPt((j / 144) * 360, k));
      const yo = i * 0.01;
      group.add(makeRibbon(pts, RING_HW, 1.47 + yo, mRingPave));
      group.add(makeRibbon(pts, RING_HW - 5, 1.59 + yo, mRingRoad));
      group.add(makeRibbon(pts, 4.5, 1.72 + yo, mRingLawn));
    });

    // ---- draw new radial avenues and grand cross-axes ----
    function drawAvenue(pts, hw) {
      group.add(makeRibbon(pts, hw + 5, 1.80, mAvePave));
      group.add(makeRibbon(pts, hw, 1.85, mAveRoad));
      group.add(makeRibbon(pts, 4.0, 1.90, mAveLawn));
    }
    for (const s of spokes) {
      // start outside the Palace forecourt rond-point
      const a = s.deg * Math.PI / 180, st = 175;
      drawAvenue([[PAV_X + Math.sin(a) * st, PAV_Z - Math.cos(a) * st], [s.x1, s.z1]], SPOKE_HW);
    }
    for (const x of CROSS_X) { const zs = crossZSpan(x); if (zs > 0) drawAvenue([[x, -zs], [x, zs]], CROSS_HW); }
    for (const z of CROSS_Z) { const xs = crossXSpan(z); if (xs > 0) drawAvenue([[-xs, z], [xs, z]], CROSS_HW); }

    // ---- rond-points: intersections of new avenues with rings / cross-axes ----
    const rondPts = [];
    const addRP = (x, z, r) => {
      if (!inOvalK(x, z, 0.95)) return;
      if (Math.abs(z - canalZAt(x)) < 48 + r * 0.6) return;             // keep out of the Oude Rijn
      for (const sx of [-1, 1]) if (Math.abs(x - sx * 680) < 24 + r * 0.5 && z > -1500 && z < 1200) return; // cross-canals
      if (Math.hypot(x - PAV_X, z - PAV_Z) < 200) return;
      if (Math.abs(x - (TX - 20)) < 190 + r && Math.abs(z - TZ) < 80 + r) return;
      for (const [ex, ez] of [[0, 620], [0, -1250], [2000, -340], [-2000, -340], [-940, 480]]) if (Math.hypot(x - ex, z - ez) < 150) return;
      for (const p of rondPts) if (Math.hypot(x - p[0], z - p[1]) < 170) return;
      rondPts.push([x, z, r]);
    };
    for (const s of spokes) {
      for (const k of [RING_K[0], 0.50, RING_K[1]]) {
        const a = s.deg * Math.PI / 180, dx = Math.sin(a), dz = -Math.cos(a);
        const rx = RX * k, rz = RZ * k;
        const A = (dx / rx) ** 2 + (dz / rz) ** 2, B = 2 * ((PAV_X * dx) / rx ** 2 + (PAV_Z * dz) / rz ** 2), C = (PAV_X / rx) ** 2 + (PAV_Z / rz) ** 2 - 1;
        const t = (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
        addRP(PAV_X + dx * t, PAV_Z + dz * t, 50);
      }
    }
    for (const x of CROSS_X) for (const z of CROSS_Z) addRP(x, z, 54);
    // cross-axes × ring boulevards
    for (const x of CROSS_X) for (const k of RING_K) { const q = k * k - (x / RX) ** 2; if (q > 0) { const zz = RZ * Math.sqrt(q); addRP(x, -zz, 46); addRP(x, zz, 46); } }
    for (const z of CROSS_Z) for (const k of RING_K) { const q = k * k - (z / RZ) ** 2; if (q > 0) { const xx = RX * Math.sqrt(q); addRP(-xx, z, 46); addRP(xx, z, 46); } }

    if (rondPts.length) {
      const n = rondPts.length;
      const mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, n); m.receiveShadow = true; group.add(m); gridStats.drawCalls++; return m; };
      const plinth = mk(new THREE.CylinderGeometry(1, 1, 1.9, 40), mRpPave);
      const lawn = mk(new THREE.CircleGeometry(1, 36), mRpLawn);
      const pool = mk(new THREE.CircleGeometry(1, 28), mRpPool);
      const rim = mk(new THREE.TorusGeometry(1, 0.07, 6, 28), mLimestone);
      const ped = mk(new THREE.CylinderGeometry(0.07, 0.1, 7.5, 12), mMarble);
      const bowl = mk(new THREE.CylinderGeometry(0.17, 0.06, 2.2, 14), mMarble);
      const fin = mk(new THREE.ConeGeometry(0.045, 5.0, 10), mGold);
      const d = new THREE.Object3D();
      rondPts.forEach(([x, z, r], i) => {
        d.rotation.set(0, 0, 0);
        d.position.set(x, 1.05, z); d.scale.set(r, 1, r); d.updateMatrix(); plinth.setMatrixAt(i, d.matrix);     // top 2.00
        d.rotation.set(-Math.PI / 2, 0, 0);
        d.position.set(x, 2.05, z); d.scale.set(r * 0.66, r * 0.66, 1); d.updateMatrix(); lawn.setMatrixAt(i, d.matrix);
        d.position.set(x, 2.10, z); d.scale.set(r * 0.33, r * 0.33, 1); d.updateMatrix(); pool.setMatrixAt(i, d.matrix);
        d.rotation.set(Math.PI / 2, 0, 0);
        d.position.set(x, 2.14, z); d.scale.set(r * 0.34, r * 0.34, r * 0.34); d.updateMatrix(); rim.setMatrixAt(i, d.matrix);
        d.rotation.set(0, 0, 0);
        const rs = r / 40;
        d.position.set(x, 2.1 + 3.75, z); d.scale.set(rs * 40, 1, rs * 40); d.updateMatrix(); ped.setMatrixAt(i, d.matrix);
        d.position.set(x, 2.1 + 8.4, z); d.scale.set(rs * 40, 1, rs * 40); d.updateMatrix(); bowl.setMatrixAt(i, d.matrix);
        d.position.set(x, 2.1 + 12.1, z); d.scale.set(rs * 40, 1, rs * 40); d.updateMatrix(); fin.setMatrixAt(i, d.matrix);
        clearCircles.push([x, z, r + 8]);
      });
      gridStats.rondPoints = n;
    }

    // ---- clearance test for blocks / local streets / parterres ----
    const ponds = [
      [-1650, -980, 210, 130], [1720, -960, 230, 145],
      [-1880, 1280, 200, 125], [1620, 1120, 240, 150],
      [-2750, -320, 190, 115], [2780, 380, 220, 140],
    ];
    const villaPts = [[-420, -760], [420, -760], [-480, 620], [480, 620], [-1120, -980], [1120, -980], [-1480, 1180], [1480, 1180], [-2550, -980], [2550, -980]];
    const millPts = [[2850, -1350], [-2950, -1250], [3100, 980], [-2800, 1450], [1450, -1950]];
    function rectHits(cx, cz, hw, hd, test) {
      // sample rect corners, edge midpoints and centre
      for (const fx of [-1, -0.5, 0, 0.5, 1]) for (const fz of [-1, 0, 1]) if (test(cx + fx * hw, cz + fz * hd)) return true;
      for (const fz of [-0.5, 0.5]) for (const fx of [-1, 1]) if (test(cx + fx * hw, cz + fz * hd)) return true;
      return false;
    }
    const why = {};
    const flag = (k) => { why[k] = (why[k] || 0) + 1; return true; };
    function blockedPoint(x, z, m) {
      if (!inOvalK(x, z, 0.955)) return flag('oval');
      if (Math.abs(z - canalZAt(x)) < 118 + m) return flag('canal');
      for (const sx of [-1, 1]) if (Math.abs(x - sx * 680) < 30 + m && z > -1500 - m && z < 1200 + m) return flag('xcanal');
      if (Math.abs(x) < 50 + m && z > -250 - m && z < 100 + m) return flag('basin');
      if (Math.hypot(x - PAV_X, z - PAV_Z) < 215 + m) return flag('palace');
      if (Math.abs(z - TZ) < 34 + m) return flag('rail');
      if (Math.abs(x - (TX - 20)) < 200 + m && Math.abs(z - TZ) < 95 + m) return flag('terminus');
      for (const s of existingSegs) if (distSeg(x, z, s) < 46 + m) return flag('blvd');
      if (distRing(x, z, 0.50) < 34 + m) return flag('parkway');
      for (const k of RING_K) if (distRing(x, z, k) < RING_HW + 12 + m) return flag('ring');
      for (const s of spokes) if (distSeg(x, z, s) < SPOKE_HW + 14 + m) return flag('spoke');
      for (const cx of CROSS_X) if (Math.abs(x - cx) < CROSS_HW + 14 + m && Math.abs(z) < crossZSpan(cx) + 10) return flag('crossX');
      for (const cz of CROSS_Z) if (Math.abs(z - cz) < CROSS_HW + 14 + m && Math.abs(x) < crossXSpan(cz) + 10) return flag('crossZ');
      for (const [px, pz, rx, rz] of ponds) if (((x - px) / (rx + 22 + m)) ** 2 + ((z - pz) / (rz + 22 + m)) ** 2 < 1) return flag('pond');
      for (const [vx, vz] of villaPts) if (Math.abs(x - vx) < 44 + m && Math.abs(z - vz) < 34 + m) return flag('villa');
      for (const [mx, mz] of millPts) if (Math.hypot(x - mx, z - mz) < 34 + m) return flag('mill');
      for (let i = 0; i < 24; i++) { const [sx, sz] = ovalPt(i * 15, 1.0); if (Math.hypot(x - sx, z - sz) < 22 + m) return flag('stone'); }
      for (const [rx, rz, rr] of clearCircles) if (Math.hypot(x - rx, z - rz) < rr + m) return flag('rond');
      return false;
    }
    const rectBlocked = (cx, cz, hw, hd, m = 0) => rectHits(cx, cz, hw, hd, (x, z) => blockedPoint(x, z, m));

    // ---- orthogonal block grid cells ----
    const cells = [];
    const ni = Math.ceil(RX / PITCH) + 1, nj = Math.ceil(RZ / PITCH) + 1;
    const half = (PITCH - LANE) / 2;
    for (let i = -ni; i <= ni; i++) {
      for (let j = -nj; j <= nj; j++) {
        const cx = GX0 + i * PITCH, cz = GZ0 + j * PITCH;
        if (!inOvalK(cx, cz, 1.02)) continue;
        cells.push({ i, j, cx, cz, blocked: rectBlocked(cx, cz, half, half, 2) });
      }
    }
    const cellAt = new Map(cells.map((c) => [c.i + ',' + c.j, c]));

    // formal parterre parks: free cells in the parkland band between the 0.75 ring and the oval edge
    const parterreCells = new Set();
    for (const c of cells) {
      if (c.blocked) continue;
      const k = ovalK(c.cx, c.cz);
      if (k < 0.79 || k > 0.93) continue;
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => parterreCells.has((c.i + a) + ',' + (c.j + b)));
      if (nb) continue;
      if (hrand(c.i * 31 + c.j * 17) < 0.42) parterreCells.add(c.i + ',' + c.j);
    }

    // ---- local streets between blocks (only beside built cells) ----
    {
      const rects = [], streetSeen = new Set();
      const built = (c) => c && !c.blocked && !parterreCells.has(c.i + ',' + c.j);
      for (const c of cells) {
        if (!built(c)) continue;
        // street strips on the four sides of this block, split into short pieces and clipped
        const e = PITCH / 2;
        const strips = [
          [c.cx, c.cz - e, PITCH, LANE], [c.cx, c.cz + e, PITCH, LANE],
          [c.cx - e, c.cz, LANE, PITCH], [c.cx + e, c.cz, LANE, PITCH],
        ];
        for (const [sx, sz, sw, sd] of strips) {
          const pieces = 4;
          for (let p = 0; p < pieces; p++) {
            const horiz = sw > sd;
            const px = horiz ? sx - sw / 2 + (p + 0.5) * (sw / pieces) : sx;
            const pz = horiz ? sz : sz - sd / 2 + (p + 0.5) * (sd / pieces);
            const pw = horiz ? sw / pieces + 0.5 : sw, pd = horiz ? sd : sd / pieces + 0.5;
            if (rectBlocked(px, pz, pw / 2, pd / 2, -6)) continue;
            const key = Math.round(px) + ',' + Math.round(pz);
            if (streetSeen.has(key)) continue;
            streetSeen.add(key);
            rects.push({ x: px, z: pz, w: pw, d: pd });
          }
        }
      }
      if (rects.length) {
        const pos = [], idx = [];
        for (const r of rects) {
          const b = pos.length / 3, x0 = r.x - r.w / 2, x1 = r.x + r.w / 2, z0 = r.z - r.d / 2, z1 = r.z + r.d / 2;
          pos.push(x0, 0.56, z0, x1, 0.56, z0, x1, 0.56, z1, x0, 0.56, z1);
          idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx); g.computeVertexNormals();
        mCityStreet.side = THREE.DoubleSide;
        const m = new THREE.Mesh(g, mCityStreet); m.receiveShadow = true; group.add(m);
        gridStats.localStreetPieces = rects.length;
      }
    }

    // ---- courtyard block geometry (unit footprint 1 × 1, four wings around a garden court) ----
    function courtyardGeo(wt, y0, y1) {
      const boxes = [
        [1, wt, 0, -0.5 + wt / 2], [1, wt, 0, 0.5 - wt / 2],
        [wt, 1 - 2 * wt, -0.5 + wt / 2, 0], [wt, 1 - 2 * wt, 0.5 - wt / 2, 0],
      ];
      const pos = [], nor = [], idx = [];
      for (const [w, d, ox, oz] of boxes) {
        const b = new THREE.BoxGeometry(w, y1 - y0, d);
        b.translate(ox, (y0 + y1) / 2, oz);
        const off = pos.length / 3;
        pos.push(...b.attributes.position.array); nor.push(...b.attributes.normal.array);
        for (const v of b.index.array) idx.push(v + off);
        b.dispose();
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setIndex(idx);
      return g;
    }
    const blocks = [], brickBlocks = [];
    let subPlaced = 0;
    const pushBlock = (x, z, w, d, seed, sub) => {
      const h = (sub ? 16 : 18) + hrand(seed * 3 + 3) * 7;   // ~5–6 Haussmann storeys
      const rec = { x, z, w, d, h };
      if (hrand(seed * 5 + 9) < 0.16) brickBlocks.push(rec); else blocks.push(rec);
      blockFootprints.push([x, z, w / 2 + 5, d / 2 + 5]);
      if (sub) subPlaced++;
    };
    cells.forEach((c, ci) => {
      if (parterreCells.has(c.i + ',' + c.j)) return;
      if (!c.blocked) {
        const jw = 0.92 + hrand(ci * 3 + 1) * 0.08, jd = 0.92 + hrand(ci * 3 + 2) * 0.08;
        pushBlock(c.cx, c.cz, (PITCH - LANE) * jw, (PITCH - LANE) * jd, ci, false);
        return;
      }
      // Blocked full cell: try smaller infill blocks (2 × 2 then 3 × 3) in the gaps between avenues
      if (!inOvalK(c.cx, c.cz, 1.0)) return;
      for (const nSub of [2, 3]) {
        const step = PITCH / nSub, lane = nSub === 2 ? 18 : 14, bs = step - lane;
        let placed = 0;
        for (let a = 0; a < nSub; a++) for (let b = 0; b < nSub; b++) {
          const x = c.cx - PITCH / 2 + (a + 0.5) * step, z = c.cz - PITCH / 2 + (b + 0.5) * step;
          if (rectBlocked(x, z, bs / 2, bs / 2, 2)) continue;
          pushBlock(x, z, bs * 0.94, bs * 0.94, ci * 13 + a * 3 + b + nSub * 101, true);
          placed++;
        }
        if (placed) break;
      }
    });
    gridStats.infillBlocks = subPlaced;
    {
      const bodyGeo = courtyardGeo(0.21, 0.22, 1.0);     // body top scaled by h
      const capGeo = courtyardGeo(0.225, 0.0, 1.0);
      const courtGeo = new THREE.PlaneGeometry(1, 1); courtGeo.rotateX(-Math.PI / 2);
      const cornGeo = courtyardGeo(0.222, 0.955, 1.0);
      const mCourt = new THREE.MeshStandardMaterial({ color: 0x4f7f41, roughness: 0.92 });
      const mMansard = new THREE.MeshStandardMaterial({ color: 0x24395c, roughness: 0.5, metalness: 0.18 });
      const cream = [0xf3ecdd, 0xeee5d2, 0xe9dfc9, 0xf6f0e4, 0xe6dcc6];
      const place = (list, bodyMat) => {
        if (!list.length) return;
        const n = list.length;
        const body = new THREE.InstancedMesh(bodyGeo, bodyMat, n);
        const corn = new THREE.InstancedMesh(cornGeo, mTrim, n);
        const roof = new THREE.InstancedMesh(capGeo, mMansard, n);
        const court = new THREE.InstancedMesh(courtGeo, mCourt, n);
        body.castShadow = corn.castShadow = roof.castShadow = true;
        body.receiveShadow = true;
        const d = new THREE.Object3D(), col = new THREE.Color();
        list.forEach((b, i) => {
          d.rotation.set(0, 0, 0);
          d.position.set(b.x, 0, b.z); d.scale.set(b.w, b.h, b.d); d.updateMatrix(); body.setMatrixAt(i, d.matrix);
          d.position.set(b.x, 0, b.z); d.scale.set(b.w + 1.6, b.h, b.d + 1.6); d.updateMatrix(); corn.setMatrixAt(i, d.matrix);
          d.position.set(b.x, b.h + 0.9, b.z); d.scale.set(b.w + 0.8, 4.6, b.d + 0.8); d.updateMatrix(); roof.setMatrixAt(i, d.matrix);
          d.position.set(b.x, 0.62, b.z); d.scale.set(b.w * 0.58, 1, b.d * 0.58); d.updateMatrix(); court.setMatrixAt(i, d.matrix);
          col.set(cream[i % cream.length]); body.setColorAt(i, col);
        });
        group.add(body, corn, roof, court);
        gridStats.drawCalls += 4;
      };
      place(blocks, mLimestone);
      place(brickBlocks, mBrick);
      gridStats.blocks = blocks.length + brickBlocks.length;
      gridStats.brickBlocks = brickBlocks.length;
    }

    // ---- formal parterre parks (gravel walks, lawn beds, clipped hedges, central basin) ----
    if (parterreCells.size) {
      const list = [...parterreCells].map((key) => cellAt.get(key));
      const n = list.length, S = PITCH - LANE;
      const base = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.46, 1), mParterrePath, n);
      const bed = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.1, 1), mParterreBed, n);
      const hedge = new THREE.InstancedMesh(courtyardGeo(0.035, 0, 1), mLeaf1, n);
      const crossA = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.06, 1), mParterrePath, n * 2);
      const basinRim = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.9, 20), mLimestone, n);
      const basin = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20), mRpPool, n);
      const d = new THREE.Object3D();
      list.forEach((c, i) => {
        d.rotation.set(0, 0, 0);
        d.position.set(c.cx, 0.45, c.cz); d.scale.set(S, 1, S); d.updateMatrix(); base.setMatrixAt(i, d.matrix);          // top 0.68
        d.position.set(c.cx, 0.68, c.cz); d.scale.set(S * 0.86, 1, S * 0.86); d.updateMatrix(); bed.setMatrixAt(i, d.matrix); // top 0.73
        d.position.set(c.cx, 0.73, c.cz); d.scale.set(S * 0.9, 1.3, S * 0.9); d.updateMatrix(); hedge.setMatrixAt(i, d.matrix);
        d.position.set(c.cx, 0.735, c.cz); d.scale.set(S * 0.86, 1, 7); d.updateMatrix(); crossA.setMatrixAt(i * 2, d.matrix);
        d.position.set(c.cx, 0.735, c.cz); d.scale.set(7, 1, S * 0.86); d.updateMatrix(); crossA.setMatrixAt(i * 2 + 1, d.matrix);
        d.position.set(c.cx, 0.9, c.cz); d.scale.set(13, 1, 13); d.updateMatrix(); basinRim.setMatrixAt(i, d.matrix);
        d.rotation.set(-Math.PI / 2, 0, 0);
        d.position.set(c.cx, 1.38, c.cz); d.scale.set(11, 11, 1); d.updateMatrix(); basin.setMatrixAt(i, d.matrix);
        blockFootprints.push([c.cx, c.cz, S / 2, S / 2]);
      });
      base.receiveShadow = true;
      group.add(base, bed, hedge, crossA, basinRim, basin);
      gridStats.parterres = n;
      gridStats.drawCalls += 6;
    }

    // ---- tree-lined new boulevards (added to the shared instanced tree list) ----
    const before = treeCoords.length;
    const treeOK = (x, z) => {
      if (Math.abs(z - canalZAt(x)) < 55) return false;
      for (const sx of [-1, 1]) if (Math.abs(x - sx * 680) < 30 && z > -1500 && z < 1200) return false;
      if (Math.abs(z - TZ) < 32) return false;
      if (Math.abs(x - (TX - 20)) < 190 && Math.abs(z - TZ) < 90) return false;
      if (Math.hypot(x - PAV_X, z - PAV_Z) < 200) return false;
      for (const [rx, rz, rr] of clearCircles) if (Math.hypot(x - rx, z - rz) < rr + 4) return false;
      return inOvalK(x, z, 0.985);
    };
    for (const k of RING_K) {
      const count = Math.round(150 * k * 2.2);
      for (let i = 0; i < count; i++) {
        const [px, pz] = ovalPt((i / count) * 360, k);
        for (const f of [1 + (RING_HW - 2.5) / (k * 3200), 1 - (RING_HW - 2.5) / (k * 3200)]) {
          const x = px * f, z = pz * f;
          if (treeOK(x, z)) treeCoords.push([x, z]);
        }
      }
    }
    const lineTrees = (x0, z0, x1, z1, off, start) => {
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, nx = -uz, nz = ux;
      for (let s = start; s < len - 30; s += 46) for (const o of [-off, off]) {
        const x = x0 + ux * s + nx * o, z = z0 + uz * s + nz * o;
        if (treeOK(x, z)) treeCoords.push([x, z]);
      }
    };
    for (const s of spokes) lineTrees(s.x0, s.z0, s.x1, s.z1, SPOKE_HW + 1.5, 200);
    for (const x of CROSS_X) { const zs = crossZSpan(x); lineTrees(x, -zs, x, zs, CROSS_HW + 1.5, 30); }
    for (const z of CROSS_Z) { const xs = crossXSpan(z); lineTrees(-xs, z, xs, z, CROSS_HW + 1.5, 30); }
    gridStats.avenueTrees = treeCoords.length - before;
    gridStats.why = why;
  }

  // ==========================================================================
  // 10. INSTANCED PARKLAND & BOULEVARD TREES (NATURAL MULTI-CROWN FOLIAGE)
  // ==========================================================================
  // Add organic parkland groves inside the oval quadrants
  const rand = (n) => { const x = Math.sin(n * 127.1 + 91.3) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < 420; i++) {
    const a = rand(i * 3 + 1) * Math.PI * 2;
    const r = 0.24 + Math.sqrt(rand(i * 3 + 2)) * 0.70;
    const x = Math.sin(a) * RX * r, z = -Math.cos(a) * RZ * r;
    // Keep clear of palace, terminus, and Oude Rijn canal
    if (Math.hypot(x - PAV_X, z - PAV_Z) < 260) continue;
    if (Math.abs(x - TX) < 300 && Math.abs(z - TZ) < 120) continue;
    const canalZ = 135 + Math.sin(x / 1100) * 95 + Math.cos(x / 2300) * 35;
    if (Math.abs(z - canalZ) < 70) continue;
    if (Math.abs(x) < 92 && z > -320 && z < 230) continue;
    treeCoords.push([x, z]);
  }
  // Keep grove & boulevard trees out of the new courtyard blocks, parterres and rond-points
  {
    const beforeN = treeCoords.length;
    const kept = treeCoords.filter(([x, z]) => {
      for (const [bx, bz, hw, hd] of blockFootprints) if (Math.abs(x - bx) < hw && Math.abs(z - bz) < hd) return false;
      for (const [rx, rz, rr] of clearCircles) if (Math.hypot(x - rx, z - rz) < rr) return false;
      return true;
    });
    gridStats.removedGroveTrees = beforeN - kept.length;
    treeCoords.length = 0;
    for (const t of kept) treeCoords.push(t);
  }
  {
    const n = treeCoords.length;
    const trunkGeo = new THREE.CylinderGeometry(0.42, 0.68, 5.5, 6);
    const crownGeo = new THREE.DodecahedronGeometry(4.4, 1);
    const crownTopGeo = new THREE.DodecahedronGeometry(3.2, 1);
    const ti = new THREE.InstancedMesh(trunkGeo, mTrunk, n);
    const ci1 = new THREE.InstancedMesh(crownGeo, mLeaf1, n);
    const ci2 = new THREE.InstancedMesh(crownTopGeo, mLeaf2, n);
    const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const [tx, tz] = treeCoords[i];
      const sc = 0.85 + rand(i * 11) * 0.55;
      d.position.set(tx, 2.75 * sc, tz); d.scale.set(sc, sc, sc); d.rotation.set(0, rand(i * 7) * 6.28, 0); d.updateMatrix();
      ti.setMatrixAt(i, d.matrix);
      d.position.set(tx, 7.6 * sc, tz); d.scale.set(sc * 1.15, sc * 0.9, sc * 1.15); d.updateMatrix();
      ci1.setMatrixAt(i, d.matrix);
      d.position.set(tx + 0.6 * sc, 10.6 * sc, tz - 0.5 * sc); d.scale.set(sc, sc * 0.92, sc); d.updateMatrix();
      ci2.setMatrixAt(i, d.matrix);
    }
    group.add(ti, ci1, ci2);
  }

  // ==========================================================================
  // 11. IN-VR TRAVEL PORTALS (ALL CLICKS KEEP USER INSIDE VR)
  // ==========================================================================
  // Forecourt of the Grand Palace of Rhenania
  const pFp  = makeVrPortal('fowling', 'Fowling Pond', 'Fly Back to Raynham 1600', -24, 0.25, PAV_Z + 82, faceTo(-24, PAV_Z + 82, 0, PAV_Z + 56));
  const pAlb = makeVrPortal('albion',  'Albion',       'Direct North Sea Express (~420 km)', 24, 0.25, PAV_Z + 82, faceTo(24, PAV_Z + 82, 0, PAV_Z + 56));
  const pDan = makeVrPortal('danubia', 'Danubia',      'European Federal Capital', 0, 0.25, PAV_Z + 102, faceTo(0, PAV_Z + 102, 0, PAV_Z + 56));
  group.add(pFp.group, pAlb.group, pDan.group);
  portals.push(pFp.hitMesh, pAlb.hitMesh, pDan.hitMesh);

  // Terminus Platform Portals (Direct Rhenania ↔ Albion North Sea Express)
  const tFp  = makeVrPortal('fowling', 'Fowling Pond', 'Fly Back to Raynham 1600', TX - 130, 1.6, TZ - 15, faceTo(TX - 130, TZ - 15, TX - 90, TZ));
  const tAlb = makeVrPortal('albion',  'Albion',       'Direct North Sea Express (~420 km)', TX - 130, 1.6, TZ + 15, faceTo(TX - 130, TZ + 15, TX - 90, TZ));
  group.add(tFp.group, tAlb.group);
  portals.push(tFp.hitMesh, tAlb.hitMesh);
  // Terminus Platform Portal → Nordia (Rhenania ↔ Nordia North Sea–Baltic HSR via Bremen, Hamburg, Fehmarn Belt, Copenhagen, ~719 km)
  const tNor = makeVrPortal('nordia', 'Nordia Express', 'via Hamburg · Copenhagen (~719 km)', TX - 130, 1.6, TZ + 45, faceTo(TX - 130, TZ + 45, TX - 90, TZ));
  group.add(tNor.group);
  portals.push(tNor.hitMesh);
  // Terminus Platform Portal → Scandia (Svinesund · Norway–Sweden Administrative Capital)
  const tSca = makeVrPortal('scandia', 'Scandia', 'Svinesund · Norway–Sweden', TX - 130, 1.6, TZ + 60, faceTo(TX - 130, TZ + 60, TX - 90, TZ));
  group.add(tSca.group);
  portals.push(tSca.hitMesh);
  // Terminus Platform Portal → Magdeburg (Elbe–Mittelland Imperial Capital · 462 km E)
  const tMag = makeVrPortal('magdeburg', 'Magdeburg', 'Elbe–Mittelland · 462 km E', TX - 130, 1.6, TZ + 75, faceTo(TX - 130, TZ + 75, TX - 90, TZ));
  group.add(tMag.group);
  portals.push(tMag.hitMesh);

  // ==========================================================================
  // 12. CAMERA PRESETS, WALKABLE XR SPOTS & ANIMATION TICK
  // ==========================================================================
  const views = {
    't-arrival':   { p: [-140, 68, PAV_Z + 335], t: [0, 22, PAV_Z] },
    't-pavilion':  { p: [0, 32, PAV_Z + 215],    t: [0, 28, PAV_Z] },
    't-interior':  { p: [0, 8.2, PAV_Z + 20],    t: [0, 14.5, PAV_Z - 8] },
    't-boulevard': { p: [-34, 42, 420],          t: [0, 24, PAV_Z] },
    't-terminus':  { p: [TX - 310, 40, TZ + 165], t: [TX - 20, 12, TZ - 15] },
    't-canal':     { p: [430, 28, 220],          t: [-80, 14, -140] },
    't-overview':  { p: [-1550, 1280, 2450],     t: [80, 0, -180] },
    't-oval':      { p: [0, 5100, 5500],         t: [0, 0, 0] },
  };

  const xrSpots = [
    () => ({ x: 0, z: PAV_Z + 66, y: 0.25, face: [0, PAV_Z], banner: 'RHENANIA · TRISTATE CITY CAPITAL' }),
    () => ({ x: 0, z: PAV_Z + 14, y: 1.65, face: [0, PAV_Z - 12], banner: 'GRAND PALACE OF RHENANIA · ASSEMBLY ROTUNDA' }),
    () => ({ x: TX - 95, z: TZ - 15, y: 1.6, face: [TX - 20, TZ], banner: 'RHENANIA CENTRAL RAIL TERMINUS · DIRECT TO ALBION' }),
    () => ({ x: 0, z: 195, y: 0.25, face: [0, PAV_Z], banner: 'OUDE RIJN GRAND CANAL · PARK BOULEVARD' }),
    () => ({ x: 0, z: RZ - 210, y: 0.25, face: [0, RZ], banner: 'RHENANIA 8 × 5 KM OVAL · 24 BOUNDARY STONES' }),
  ];

  const groundAt = (x, z) => {
    // Inside Grand Palace plinth / rotunda
    if (Math.abs(x - PAV_X) < 120 && Math.abs(z - PAV_Z) < 40) return 1.65;
    // On Rail Terminus platforms
    if (Math.abs(x - (TX - 20)) < 165 && Math.abs(z - TZ) < 25) return 1.6;
    return 0.25;
  };

  function tick(t) {
    // Smoothly glide the Direct Rhenania ↔ Albion North Sea Express train along the corridor
    const cycle = ((t * 58) % 9200) - 4600;
    expressTrain.position.x = TX + cycle;
    // Gently turn Dutch windmill sails on the outer polders
    for (let i = 0; i < windmillSails.length; i++) {
      windmillSails[i].rotation.z = -t * (0.42 + (i % 3) * 0.08);
    }
  }

  group.userData.trains = [expressTrain];
  group.userData.rhenaniaGrid = gridStats;
  gridStats.trees = treeCoords.length;
  return { group, groundMeshes, portals, xrSpots, views, groundAt, tick };
}
