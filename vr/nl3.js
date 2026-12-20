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
  // Terminus Platform Portal → Nordia (Rhenania ↔ Nordia North Sea–Baltic HSR via Bremen, Hamburg, Fehmarn Belt, Copenhagen & Gothenburg, ~1,065 km)
  const tNor = makeVrPortal('nordia', 'Nordia Express', 'via Hamburg · Copenhagen · Gothenburg (~1,065 km)', TX - 130, 1.6, TZ + 45, faceTo(TX - 130, TZ + 45, TX - 90, TZ));
  group.add(tNor.group);
  portals.push(tNor.hitMesh);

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
  return { group, groundMeshes, portals, xrSpots, views, groundAt, tick };
}
