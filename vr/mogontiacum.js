import * as THREE from 'three';
import { makeVrPortal } from './danubia.js?v=danubia3';

// ============================================================================
// MOGONTIACUM · Classical Roman Mainz · Capital of Germania Superior
// Real 10 × 10 km ESRI World_Imagery satellite terrain centred on
// 49.9929° N, 8.2473° E. Local metres: +x = east, −z = north, origin = centre.
// Landmark centres are georeferenced from OpenStreetMap / excavation sites.
//
// VERTICAL TIER PLAN (anti-z-fighting, zero coplanar overlaps on iPhone Safari):
//   −6.0 outer skirt · −1.2 river bed · −0.35 river water (clipped to banks)
//    0.00 SATELLITE TERRAIN (only large plane at y = 0)
//    0.12 country lanes · 0.22 Roman roads · 0.32 paved streets · 0.42 plazas
//    0.55 rail ballast · 0.62 rails · 1.20 platforms
//   Citadel plateau top 9.30 / streets 9.52 / forum paving 9.64
//   Drusus terrace 15.30 · Aqueduct top 16.50 · Bridge deck top 12.50
// ============================================================================

export const MOGONTIACUM_CENTER = { lat: 49.9929, lon: 8.2473, terrainKm: 10 };

export const MOGONTIACUM_LANDMARKS = {
  theatre:   { x: 2179, z: -22,   lat: 49.9930988, lon: 8.2777435, name: 'Grand Roman Theatre of Mogontiacum' },
  drusus:    { x: 1924, z: 84,    lat: 49.9921472, lon: 8.2741875, name: 'Drusus Cenotaph (Drususstein)' },
  castra:    { x: 1330, z: -150,  lat: 49.99425,   lon: 8.26590,   name: 'Legionary Castra & Governor\'s Praetorium' },
  aqueduct:  { x: 216,  z: 399,   lat: 49.989311,  lon: 8.2503228, name: 'Roman Aqueduct (Römersteine)' },
  jupiter:   { x: 1662, z: -1383, lat: 50.0053463, lon: 8.2705224, name: 'Great Jupiter Column & Civic Forum' },
  isis:      { x: 1473, z: -934,  lat: 50.0013011, lon: 8.2678809, name: 'Sanctuary of Isis and Mater Magna' },
  bridge:    { x: 2300, z: -1475, lat: 50.00617,   lon: 8.27940,   name: 'Pons Rheni · Rhine Bridge to Castellum Mattiacorum' },
  castellum: { x: 2565, z: -1525, lat: 50.00662,   lon: 8.28310,   name: 'Castellum Mattiacorum (Mainz-Kastel)' },
  harbor:    { x: 2460, z: -860,  lat: 50.00064,   lon: 8.28163,   name: 'Classis Germanica Naval Harbor' },
  terminus:  { x: 760,  z: 930,   lat: 49.98453,   lon: 8.25789,   name: 'Mogontiacum Imperial Rail Terminus' },
};

// Real river courses (OSM centre-lines, converted to local metres)
const RHINE_S = [[5051, 1788], [4394, 1040], [4335, 969], [3721, 458], [3631, 382], [3342, 141], [3111, -37], [3071, -88], [2984, -176]];
const RHINE_N = [[2984, -176], [2898, -284], [2740, -477], [2336, -1108], [2089, -1493], [2080, -1504], [1984, -1656], [2011, -1871], [1992, -2060], [1881, -2327], [1716, -2630], [1535, -2870], [1329, -3104], [1214, -3253], [931, -3510], [732, -3695], [534, -3850], [321, -4006], [26, -4173], [-87, -4225], [-237, -4293], [-404, -4326], [-1200, -4360], [-2600, -4560], [-4400, -4800], [-5600, -4760]];
const MAIN = [[5600, -1130], [5148, -1030], [5033, -1019], [4921, -997], [4833, -965], [4634, -871], [4482, -752], [4377, -659], [4048, -416], [3874, -307], [3689, -227], [3495, -166], [3380, -169], [3259, -188], [3129, -185], [2984, -176]];

function faceTo(x, z, tx, tz) { return Math.atan2(-(tx - x), -(tz - z)); }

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

// Terracotta tegula-and-imbrex roof tiles
function makeRoofTileTex(repX = 6, repY = 4) {
  return makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8e4229'; g.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows, cols = 8, cw = w / cols;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v = ((r * 7 + c * 13) % 5) * 5 - 10;
        g.fillStyle = 'rgb(' + (168 + v) + ',' + (80 + v) + ',' + (50 + v) + ')';
        g.fillRect(c * cw + 2, r * rh + 2, cw - 4, rh - 3);
      }
      g.fillStyle = '#6e301c'; g.fillRect(0, r * rh, w, 2);
    }
    for (let c = 0; c <= cols; c++) { g.fillStyle = '#a3523a'; g.fillRect(c * cw - 3, 0, 6, h); }
  }, repX, repY, true);
}

// Carved relief bands for the Jupiter column drums
function makeReliefTex() {
  return makeCanvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#d9cfbb'; g.fillRect(0, 0, w, h);
    for (let band = 0; band < 4; band++) {
      const y0 = band * 64;
      g.fillStyle = '#b9ad96'; g.fillRect(0, y0, w, 5); g.fillRect(0, y0 + 59, w, 5);
      for (let i = 0; i < 8; i++) {
        const x = i * 64 + 32;
        g.fillStyle = '#a89b82';
        g.beginPath(); g.arc(x, y0 + 22, 9, 0, Math.PI * 2); g.fill();
        g.fillRect(x - 7, y0 + 30, 14, 22);
        g.fillStyle = '#cfc4ae';
        g.beginPath(); g.arc(x, y0 + 22, 6, 0, Math.PI * 2); g.fill();
      }
    }
  }, 2, 1, true);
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

// Flat polygon (e.g. semicircular orchestra) in the XZ plane
function shapeXZ(points2d, y, mat) {
  const s = new THREE.Shape();
  points2d.forEach((p, i) => { if (i === 0) s.moveTo(p[0], -p[1]); else s.lineTo(p[0], -p[1]); });
  s.closePath();
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  return m;
}

// Footprint test for "inside polygon" (used by groundAt)
function inPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

const CITADEL_POLY = [[1000, -560], [1700, -470], [1980, -330], [2010, 250], [1560, 380], [1020, 300], [930, -120]];
const DRUSUS_POLY = [[1855, 10], [1995, 10], [1995, 160], [1855, 160]];

export async function buildMogontiacum() {
  const group = new THREE.Group();
  group.name = 'mogontiacum-germania-superior-capital';
  const groundMeshes = [];
  const portals = [];
  const animated = { trains: [], ships: [], flags: [] };

  const satTex = await new Promise((res) => {
    new THREE.TextureLoader().load('mogontiacum-terrain.jpg?v=mogontiacum1', (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      res(t);
    }, undefined, () => res(null));
  });

  // ---- PBR materials: warm Rhenish sandstone, limestone, marble, terracotta ----
  const sandstonePBR = makeAshlarPBR('#d9b27c', '#a9855a', 8, 4, 3, 3);
  const limestonePBR = makeAshlarPBR('#e6dcc6', '#bfb39b', 8, 5, 3, 3);
  const brickPBR = makeAshlarPBR('#9c4b33', '#cdb89c', 14, 7, 4, 3);
  const mSandstone = new THREE.MeshStandardMaterial({ ...sandstonePBR, roughness: 0.78, metalness: 0.02 });
  const mLimestone = new THREE.MeshStandardMaterial({ ...limestonePBR, roughness: 0.72, metalness: 0.03 });
  const mBrick = new THREE.MeshStandardMaterial({ ...brickPBR, roughness: 0.86, metalness: 0.02 });
  const mMarble = new THREE.MeshStandardMaterial({ color: 0xf3eee2, roughness: 0.34, metalness: 0.05 });
  const mTrim = new THREE.MeshStandardMaterial({ color: 0xe9dfca, roughness: 0.66, metalness: 0.04 });
  const mRelief = new THREE.MeshStandardMaterial({ map: makeReliefTex(), roughness: 0.7, metalness: 0.03 });
  const mRoof = new THREE.MeshStandardMaterial({ map: makeRoofTileTex(), roughness: 0.8, metalness: 0.02 });
  const mPlaster = new THREE.MeshStandardMaterial({ color: 0xe8dcc2, roughness: 0.86 });
  const mNavy = new THREE.MeshStandardMaterial({ color: 0x13294b, roughness: 0.5, metalness: 0.14 });
  const mCrimson = new THREE.MeshStandardMaterial({ color: 0x9e1b32, roughness: 0.6, metalness: 0.06 });
  const mGold = new THREE.MeshStandardMaterial({ color: 0xd4ad3c, roughness: 0.28, metalness: 0.82 });
  const mWood = new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: 0.8 });
  const mDeck = new THREE.MeshStandardMaterial({ color: 0x8a6642, roughness: 0.78 });
  const mSteel = new THREE.MeshStandardMaterial({ color: 0x7b8590, roughness: 0.38, metalness: 0.72 });
  const po = (f) => ({ polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -f });
  const mRoad = new THREE.MeshStandardMaterial({ color: 0xb9ad95, roughness: 0.9, ...po(1) });
  const mLane = new THREE.MeshStandardMaterial({ color: 0xa89a7e, roughness: 0.92, ...po(1) });
  const mStreet = new THREE.MeshStandardMaterial({ color: 0xcfc5ae, roughness: 0.86, ...po(2) });
  const mPlaza = new THREE.MeshStandardMaterial({ color: 0xdcd2bc, roughness: 0.82, ...po(3) });
  const mBallast = new THREE.MeshStandardMaterial({ color: 0x5b5852, roughness: 0.95, ...po(2) });
  const mQuay = new THREE.MeshStandardMaterial({ color: 0xcbbd9f, roughness: 0.84, ...po(2) });
  const mLawn = new THREE.MeshStandardMaterial({ color: 0x4a7438, roughness: 0.94, ...po(2) });
  const mWater = new THREE.MeshStandardMaterial({ color: 0x2b5f73, roughness: 0.16, metalness: 0.3 });
  const mRiverBed = new THREE.MeshStandardMaterial({ color: 0x24404a, roughness: 0.9 });
  const mTrunk = new THREE.MeshStandardMaterial({ color: 0x543b2a, roughness: 0.92 });
  const mLeaf = new THREE.MeshStandardMaterial({ color: 0x355f2c, roughness: 0.9 });
  const mLeaf2 = new THREE.MeshStandardMaterial({ color: 0x4a6f33, roughness: 0.9 });

  // ---- primitive helpers (collect into InstancedMesh buckets when a bucket is given) ----
  const addBox = (parent, w, h, d, x, y, z, mat, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  };
  const buckets = new Map();
  const put = (geoKey, geoFn, mat, px, py, pz, sx, sy, sz, ry = 0) => {
    const key = geoKey + '|' + mat.uuid;
    if (!buckets.has(key)) buckets.set(key, { geoFn, mat, items: [] });
    buckets.get(key).items.push([px, py, pz, sx, sy, sz, ry]);
  };
  const ibox = (mat, w, h, d, x, y, z, ry = 0) => put('box', () => new THREE.BoxGeometry(1, 1, 1), mat, x, y, z, w, h, d, ry);
  const icyl = (mat, rTop, rBot, h, x, y, z, seg = 14) => put('cyl' + seg + '_' + (rTop / rBot).toFixed(3), () => new THREE.CylinderGeometry(rTop / rBot, 1, 1, seg), mat, x, y, z, rBot, h, rBot, 0);
  const flushInstances = () => {
    const dummy = new THREE.Object3D();
    for (const b of buckets.values()) {
      const im = new THREE.InstancedMesh(b.geoFn(), b.mat, b.items.length);
      b.items.forEach((it, i) => {
        dummy.position.set(it[0], it[1], it[2]);
        dummy.scale.set(it[3], it[4], it[5]);
        dummy.rotation.set(0, it[6], 0);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      });
      im.castShadow = true; im.receiveShadow = true;
      group.add(im);
    }
    buckets.clear();
  };

  // Classical column (base, shaft, capital) — instanced
  const column = (x, y, z, r, h, mat = mLimestone) => {
    icyl(mat, r * 0.86, r, h, x, y + h / 2, z, 12);
    ibox(mTrim, r * 2.5, r * 0.7, r * 2.5, x, y + r * 0.35, z);
    ibox(mTrim, r * 2.6, r * 0.65, r * 2.6, x, y + h - r * 0.3, z);
  };
  const colonnade = (x0, z0, x1, z1, y, r, h, spacing, mat = mLimestone) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / spacing));
    for (let i = 0; i <= n; i++) column(x0 + (x1 - x0) * (i / n), y, z0 + (z1 - z0) * (i / n), r, h, mat);
  };
  // Gabled terracotta roof over a rectangular footprint (w along local x, d along local z)
  const gableRoof = (parent, w, d, x, y, z, rise, ry = 0, mat = mRoof) => {
    const g = new THREE.Group();
    const slope = Math.hypot(d / 2, rise), ang = Math.atan2(rise, d / 2);
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.5, slope + 0.8), mat);
      p.position.set(0, rise / 2, s * d / 4);
      p.rotation.x = s * ang;
      g.add(p);
    }
    for (const s of [-1, 1]) {
      const tri = new THREE.Shape();
      tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, rise); tri.closePath();
      const tm = new THREE.Mesh(new THREE.ShapeGeometry(tri), mPlaster);
      tm.rotation.y = Math.PI / 2; tm.position.x = s * w / 2;
      g.add(tm);
    }
    g.position.set(x, y, z); g.rotation.y = ry;
    parent.add(g);
    return g;
  };
  const pediment = (parent, w, x, y, z, rise, ry = 0, mat = mTrim) => {
    const tri = new THREE.Shape();
    tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, rise); tri.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 1.2, bevelEnabled: false }), mat);
    m.position.set(x, y, z); m.rotation.y = ry;
    parent.add(m);
    return m;
  };
  const tree = (x, z, y = 0, s = 1, alt = false) => {
    icyl(mTrunk, 0.35 * s, 0.5 * s, 4 * s, x, y + 2 * s, z, 6);
    put('crown', () => new THREE.SphereGeometry(1, 8, 6), alt ? mLeaf2 : mLeaf, x, y + 5.6 * s, z, 3.2 * s, 3.6 * s, 3.2 * s);
  };
  const banner = (x, y, z, ry, mat, h = 7) => {
    icyl(mWood, 0.12, 0.16, h + 2, x, y + (h + 2) / 2, z, 6);
    const b = addBox(group, 0.08, h * 0.62, 2.4, x, y + h - h * 0.31 + 1.4, z + 0, mat, ry);
    b.position.x += Math.cos(ry) * 1.25; b.position.z -= Math.sin(ry) * 1.25;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), mGold);
    tip.position.set(x, y + h + 2.2, z); group.add(tip);
    animated.flags.push(b);
    return b;
  };

  // ==========================================================================
  // 1. REAL 10 × 10 KM SATELLITE TERRAIN + OUTER SKIRT
  // ==========================================================================
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), new THREE.MeshStandardMaterial({ color: 0x4a6739, roughness: 0.96 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -6; group.add(outer);
  const satMat = satTex ? new THREE.MeshStandardMaterial({ map: satTex, roughness: 0.94, metalness: 0.02 })
                        : new THREE.MeshStandardMaterial({ color: 0x4b743d, roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(10000, 10000), satMat);
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0; ground.receiveShadow = true;
  ground.name = 'mogontiacum-satellite-terrain';
  group.add(ground); groundMeshes.push(ground);

  // ==========================================================================
  // 2. RHINE & MAIN: classical reconstruction of the river courses
  //    Bed ribbon at −1.2, water ribbon at −0.35 → water stays inside the
  //    satellite banks and never shares a plane with the terrain.
  // ==========================================================================
  const RHINE = RHINE_S.concat(RHINE_N.slice(1));
  group.add(makeRibbon(RHINE, 175, -1.2, mRiverBed));
  group.add(makeRibbon(RHINE, 166, -0.35, mWater));
  group.add(makeRibbon(MAIN, 72, -1.2, mRiverBed));
  group.add(makeRibbon(MAIN, 66, -0.35, mWater));

  // ==========================================================================
  // 3. ROMAN ROAD NETWORK & CIVIC STREET GRID (canabae legionis + civil town)
  // ==========================================================================
  group.add(makeRibbon([[-4900, 2050], [-3000, 1500], [-1200, 980], [200, 560], [820, 330], [950, 150]], 7, 0.22, mRoad)); // from SW (Bingium / Lugdunum road)
  group.add(makeRibbon([[1380, -470], [1420, -900], [1500, -1500], [1560, -2300], [1500, -3400], [1420, -4900]], 7, 0.22, mRoad)); // north to Bingium/Bingen road → Rhenania
  group.add(makeRibbon([[1740, -120], [1900, 20], [2060, 30], [2300, 250], [2560, 290], [2740, 270]], 6, 0.22, mRoad)); // east road toward the Rhine bank
  group.add(makeRibbon([[1700, -470], [1820, -700], [1960, -1180], [2040, -1300]], 6, 0.22, mRoad)); // to the bridgehead
  // Civil-town grid (north of the fortress, aligned to the Rhine road)
  for (let i = 0; i < 7; i++) {
    const x = 1180 + i * 120;
    group.add(makeRibbon([[x, -520], [x + 90, -1780]], 4.2, 0.32, mStreet));
  }
  for (let j = 0; j < 9; j++) {
    const z = -600 - j * 140;
    group.add(makeRibbon([[1130 + (j * 9), z], [1980 + (j * 6), z - 60]], 4.2, 0.32, mStreet));
  }

  // ==========================================================================
  // 4. CITADEL PLATEAU (KÄSTRICH) — raised terrace carrying the fortress
  // ==========================================================================
  const PLAT_TOP = 9.3;
  {
    const s = new THREE.Shape();
    CITADEL_POLY.forEach((p, i) => { if (i === 0) s.moveTo(p[0], -p[1]); else s.lineTo(p[0], -p[1]); });
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: PLAT_TOP, bevelEnabled: false });
    const plat = new THREE.Mesh(geo, mSandstone);
    plat.rotation.x = -Math.PI / 2; // extrudes upward from y = 0 to PLAT_TOP
    plat.receiveShadow = true; plat.castShadow = true;
    group.add(plat); groundMeshes.push(plat);
    // Stone revetment coping around the plateau edge (slightly above the top, inset)
    const edge = CITADEL_POLY.concat([CITADEL_POLY[0]]);
    group.add(makeRibbon(edge, 1.4, PLAT_TOP + 0.12, mTrim));
  }
  // Drusus terrace on the eastern spur of the citadel
  const DRU_TOP = 15.3;
  addBox(group, 140, DRU_TOP, 150, 1925, DRU_TOP / 2, 85, mSandstone);
  addBox(group, 144, 0.5, 154, 1925, DRU_TOP + 0.1, 85, mTrim);
  // Processional stair from plateau to Drusus terrace
  for (let k = 0; k < 12; k++) addBox(group, 3.2, (DRU_TOP - PLAT_TOP) * (k + 1) / 12, 14, 1856 - k * 3.2 + 36, (DRU_TOP - PLAT_TOP) * (k + 1) / 24, 85, mLimestone);

  // ==========================================================================
  // 5. LEGIONARY CASTRA & GOVERNOR'S PRAETORIUM OF GERMANIA SUPERIOR
  // ==========================================================================
  const CX0 = 1010, CX1 = 1690, CZ0 = -440, CZ1 = 130;   // fortress walls
  const CCX = (CX0 + CX1) / 2, CCZ = (CZ0 + CZ1) / 2;
  {
    const F = PLAT_TOP, WH = 8.5, WT = 3.2, GATE = 16;
    const wallSeg = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const m = addBox(group, len, WH, WT, (x0 + x1) / 2, F + WH / 2, (z0 + z1) / 2, mSandstone, -Math.atan2(z1 - z0, x1 - x0));
      // crenellations
      const n = Math.floor(len / 4);
      const dx = (x1 - x0) / len, dz = (z1 - z0) / len;
      for (let i = 0; i < n; i += 2) ibox(mTrim, 2.0, 1.4, WT + 0.3, x0 + dx * (i * 4 + 2), F + WH + 0.7, z0 + dz * (i * 4 + 2), -Math.atan2(dz, dx));
      return m;
    };
    // North wall (porta praetoria gap at x = CCX)
    wallSeg(CX0, CZ0, CCX - GATE / 2, CZ0); wallSeg(CCX + GATE / 2, CZ0, CX1, CZ0);
    // South wall (porta decumana)
    wallSeg(CX0, CZ1, CCX - GATE / 2, CZ1); wallSeg(CCX + GATE / 2, CZ1, CX1, CZ1);
    // West wall (porta principalis sinistra)
    wallSeg(CX0, CZ0, CX0, CCZ - GATE / 2); wallSeg(CX0, CCZ + GATE / 2, CX0, CZ1);
    // East wall (porta principalis dextra)
    wallSeg(CX1, CZ0, CX1, CCZ - GATE / 2); wallSeg(CX1, CCZ + GATE / 2, CX1, CZ1);
    // Corner & interval towers
    const tower = (x, z) => {
      ibox(mLimestone, 11, WH + 6, 11, x, F + (WH + 6) / 2, z);
      ibox(mTrim, 12.2, 0.8, 12.2, x, F + WH + 6.4, z);
      ibox(mRoof, 10, 3.2, 10, x, F + WH + 8.4, z, Math.PI / 4);
    };
    for (const [x, z] of [[CX0, CZ0], [CX1, CZ0], [CX0, CZ1], [CX1, CZ1]]) tower(x, z);
    for (let x = CX0 + 85; x < CX1 - 40; x += 85) { if (Math.abs(x - CCX) > 30) { tower(x, CZ0); tower(x, CZ1); } }
    for (let z = CZ0 + 95; z < CZ1 - 40; z += 95) { if (Math.abs(z - CCZ) > 30) { tower(CX0, z); tower(CX1, z); } }
    // Gate towers flanking each gate + arched lintel
    const gate = (x, z, alongX) => {
      const off = GATE / 2 + 5;
      for (const s of [-1, 1]) {
        const gx = alongX ? x + s * off : x, gz = alongX ? z : z + s * off;
        ibox(mLimestone, 10, WH + 9, 10, gx, F + (WH + 9) / 2, gz);
        ibox(mRoof, 11, 3.4, 11, gx, F + WH + 10.6, gz, Math.PI / 4);
      }
      ibox(mLimestone, alongX ? GATE + 2 : 4.2, 3.2, alongX ? 4.2 : GATE + 2, x, F + WH + 1.2, z);
      ibox(mGold, alongX ? GATE + 2.4 : 4.4, 0.5, alongX ? 4.4 : GATE + 2.4, x, F + WH + 3.05, z);
      banner(alongX ? x + off + 8 : x - 8, F, alongX ? z - 8 : z + off + 8, 0, mCrimson, 8);
    };
    gate(CCX, CZ0, true); gate(CCX, CZ1, true); gate(CX0, CCZ, false); gate(CX1, CCZ, false);

    // Cardo & Decumanus Maximus inside the fortress
    group.add(makeRibbon([[CCX, CZ0], [CCX, CZ1]], 6, F + 0.22, mStreet));
    group.add(makeRibbon([[CX0, CCZ], [CX1, CCZ]], 6, F + 0.22, mStreet));
    for (const dx of [-240, -120, 120, 240]) group.add(makeRibbon([[CCX + dx, CZ0 + 10], [CCX + dx, CZ1 - 10]], 3.2, F + 0.22, mStreet));
    for (const dz of [-190, 190]) group.add(makeRibbon([[CX0 + 10, CCZ + dz], [CX1 - 10, CCZ + dz]], 3.2, F + 0.22, mStreet));

    // PRINCIPIA (headquarters): courtyard, cross-hall basilica, aedes (standards shrine)
    const PX = CCX, PZ = CCZ - 20;
    addBox(group, 110, 0.12, 110, PX, F + 0.36, PZ, mPlaza);
    // peristyle courtyard
    colonnade(PX - 48, PZ - 10, PX + 48, PZ - 10, F + 0.42, 0.6, 7.5);
    colonnade(PX - 48, PZ + 42, PX - 48, PZ - 10, F + 0.42, 0.6, 7.5);
    colonnade(PX + 48, PZ + 42, PX + 48, PZ - 10, F + 0.42, 0.6, 7.5);
    ibox(mRoof, 104, 1.2, 7, PX, F + 8.6, PZ - 12);
    ibox(mRoof, 7, 1.2, 58, PX - 50, F + 8.6, PZ + 16);
    ibox(mRoof, 7, 1.2, 58, PX + 50, F + 8.6, PZ + 16);
    // basilica (cross hall) on the north side
    addBox(group, 112, 17, 30, PX, F + 8.5 + 0.42, PZ - 50, mLimestone);
    gableRoof(group, 112, 30, PX, F + 17.4, PZ - 50, 7);
    colonnade(PX - 50, PZ - 33, PX + 50, PZ - 33, F + 0.42, 0.75, 10.5, 8.3, mMarble);
    // aedes signorum with standards
    addBox(group, 22, 13, 16, PX, F + 6.9, PZ - 62, mSandstone);
    for (const sx of [-6, 0, 6]) { icyl(mGold, 0.12, 0.12, 7, PX + sx, F + 17, PZ - 62, 6); ibox(mGold, 1.6, 1.6, 0.3, PX + sx, F + 20, PZ - 62); }

    // GOVERNOR'S PRAETORIUM (palace of the legatus Augusti pro praetore)
    const GX = CCX + 215, GZ = CCZ - 10;
    addBox(group, 150, 0.14, 190, GX, F + 0.36, GZ, mPlaza);
    // peristyle garden
    addBox(group, 70, 0.1, 90, GX, F + 0.5, GZ + 10, mLawn);
    colonnade(GX - 42, GZ - 42, GX + 42, GZ - 42, F + 0.44, 0.6, 8, 7);
    colonnade(GX - 42, GZ + 62, GX + 42, GZ + 62, F + 0.44, 0.6, 8, 7);
    colonnade(GX - 42, GZ - 42, GX - 42, GZ + 62, F + 0.44, 0.6, 8, 7);
    colonnade(GX + 42, GZ - 42, GX + 42, GZ + 62, F + 0.44, 0.6, 8, 7);
    // palace wings
    addBox(group, 150, 16, 34, GX, F + 8.4, GZ - 74, mLimestone);
    gableRoof(group, 150, 34, GX, F + 16.4, GZ - 74, 7.5);
    addBox(group, 30, 14, 190, GX - 62, F + 7.4, GZ, mSandstone);
    gableRoof(group, 190, 30, GX - 62, F + 14.4, GZ, 6.5, Math.PI / 2);
    addBox(group, 30, 14, 190, GX + 62, F + 7.4, GZ, mSandstone);
    gableRoof(group, 190, 30, GX + 62, F + 14.4, GZ, 6.5, Math.PI / 2);
    // grand entrance portico facing the principia (west)
    addBox(group, 34, 20, 44, GX - 62, F + 10.4, GZ + 0, mLimestone);
    colonnade(GX - 84, GZ - 18, GX - 84, GZ + 18, F + 0.44, 0.9, 15, 6, mMarble);
    pediment(group, 42, GX - 86, F + 16.6, GZ + 21, 7, Math.PI);
    ibox(mGold, 0.6, 0.6, 30, GX - 84, F + 23.4, GZ);
    banner(GX - 90, F, GZ - 30, 0, mNavy, 9); banner(GX - 90, F, GZ + 30, 0, mCrimson, 9);

    // Barracks blocks (centuriae) in the western half & northern strip
    for (let bx = CX0 + 40; bx < CCX - 80; bx += 56) {
      for (const bz of [CZ0 + 60, CCZ + 120]) {
        ibox(mPlaster, 40, 6.5, 96, bx + 20, F + 3.25, bz + (bz === CZ0 + 60 ? 0 : 0));
        ibox(mRoof, 43, 2.2, 99, bx + 20, F + 7.4, bz);
      }
    }
    for (let bz = CZ0 + 60; bz < CZ1 - 40; bz += 50) {
      if (Math.abs(bz - CCZ) < 40) continue;
      ibox(mPlaster, 120, 6.5, 34, CCX - 150, F + 3.25, bz);
      ibox(mRoof, 123, 2.2, 37, CCX - 150, F + 7.4, bz);
    }
    // Granaries (horrea) with buttresses, south-east corner
    for (const hz of [CCZ + 120, CCZ + 190]) {
      ibox(mSandstone, 120, 9, 26, CCX + 200, F + 4.5, hz);
      ibox(mRoof, 124, 2.6, 30, CCX + 200, F + 10.2, hz);
    }
    makeLabel(group, 'LEGIONARY CASTRA · GOVERNOR\'S PRAETORIUM OF GERMANIA SUPERIOR', CCX, F + 60, CCZ, 1.35, 'rgba(19,41,75,0.92)', '#f5d77a');
  }

  // ==========================================================================
  // 6. DRUSUS CENOTAPH (DRUSUSSTEIN) — monumental funerary tower
  // ==========================================================================
  {
    const D = MOGONTIACUM_LANDMARKS.drusus, B = DRU_TOP + 0.35;
    addBox(group, 34, 2.2, 34, D.x, B + 1.1, D.z, mLimestone);
    addBox(group, 28, 2.0, 28, D.x, B + 3.2, D.z, mLimestone);
    addBox(group, 22, 2.0, 22, D.x, B + 5.2, D.z, mLimestone);
    // square tower core with pilasters
    addBox(group, 16, 24, 16, D.x, B + 6.2 + 12, D.z, mSandstone);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) icyl(mLimestone, 0.9, 1.0, 24, D.x + sx * 8.2, B + 18.2, D.z + sz * 8.2, 12);
    // arched niche on the west face (toward the fortress)
    const niche = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.6, 16, 1, false, 0, Math.PI), mNavy);
    niche.rotation.z = Math.PI / 2; niche.rotation.y = Math.PI / 2; niche.position.set(D.x - 8.05, B + 16, D.z); group.add(niche);
    addBox(group, 0.6, 9, 5.2, D.x - 8.05, B + 10.5, D.z, mNavy);
    // inscription panel on the south face
    addBox(group, 9, 4.5, 0.4, D.x, B + 11, D.z + 8.1, mMarble);
    // entablature and upper drum
    addBox(group, 19, 2.2, 19, D.x, B + 31.3, D.z, mTrim);
    addBox(group, 19.6, 0.5, 19.6, D.x, B + 32.6, D.z, mGold);
    icyl(mLimestone, 6.2, 6.6, 8, D.x, B + 36.8, D.z, 20);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; icyl(mMarble, 0.45, 0.5, 7, D.x + Math.cos(a) * 7.6, B + 36.3, D.z + Math.sin(a) * 7.6, 10); }
    icyl(mTrim, 9.2, 9.2, 1.4, D.x, B + 41.5, D.z, 24);
    // conical roof
    const cone = new THREE.Mesh(new THREE.ConeGeometry(7.4, 7, 24), mRoof);
    cone.position.set(D.x, B + 45.7, D.z); group.add(cone);
    // gilded eagle finial (aquila)
    icyl(mGold, 0.5, 0.7, 1.6, D.x, B + 50, D.z, 10);
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 10), mGold); body.scale.set(0.8, 1.5, 1.1); body.position.set(D.x, B + 52.6, D.z); group.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), mGold); head.position.set(D.x, B + 54.9, D.z - 0.5); group.add(head);
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.6, 1.6), mGold);
      wing.position.set(D.x + s * 1.6, B + 53.6, D.z + 0.2); wing.rotation.z = -s * 0.75; group.add(wing);
    }
    makeLabel(group, 'DRUSUS CENOTAPH (DRUSUSSTEIN) · CITADEL HILL', D.x + 20, B + 66, D.z, 1.25, 'rgba(19,41,75,0.92)', '#f5d77a');
  }

  // ==========================================================================
  // 7. GRAND ROMAN THEATRE OF MOGONTIACUM (largest north of the Alps, ⌀ 116 m)
  //    Cavea opens to the EAST toward the Rhine; scaenae frons on the east.
  // ==========================================================================
  {
    const T = MOGONTIACUM_LANDMARKS.theatre;
    const th = new THREE.Group(); th.position.set(T.x, 0, T.z); group.add(th);
    const R = 58, RO = 22;            // outer radius, orchestra radius
    const ROWS = 22, rise = 0.78, tread = (R - 4 - RO) / ROWS;
    // western semicircle in RingGeometry terms (after rotation.x = −π/2): θ from π/2 to 3π/2
    const A0 = Math.PI / 2, AL = Math.PI;
    // podium base under the cavea
    const base = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 1.5, 1.2, 64, 1, false, Math.PI, Math.PI), mSandstone);
    base.position.y = 0.6; th.add(base);   // cylinder θ: x=sinθ, z=cosθ → θ π..2π = western half
    for (let i = 0; i < ROWS; i++) {
      const r0 = RO + i * tread, r1 = r0 + tread;
      const y = 1.2 + i * rise;
      const seat = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 56, 1, A0, AL), i % 3 === 0 ? mLimestone : mTrim);
      seat.rotation.x = -Math.PI / 2; seat.position.y = y + rise; th.add(seat);
      const riser = new THREE.Mesh(new THREE.CylinderGeometry(r0, r0, rise, 56, 1, true, Math.PI, Math.PI), mSandstone);
      riser.position.y = y + rise / 2; th.add(riser);
    }
    const topY = 1.2 + ROWS * rise;
    // summa cavea outer ambulatory wall with arcades (piers + arches)
    const outerWall = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.2, R + 0.2, topY + 4.5, 64, 1, true, Math.PI, Math.PI), mSandstone);
    outerWall.material = mSandstone; outerWall.position.y = (topY + 4.5) / 2; th.add(outerWall);
    for (let k = 0; k <= 24; k++) {
      const a = Math.PI + (k / 24) * Math.PI; // western half
      const px = Math.sin(a) * (R + 1.2), pz = Math.cos(a) * (R + 1.2);
      ibox(mLimestone, 1.8, topY + 4.5, 1.8, T.x + px, (topY + 4.5) / 2, T.z + pz, -a);
      if (k < 24) {
        const am = Math.PI + ((k + 0.5) / 24) * Math.PI;
        const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.55, 6, 14, Math.PI), mTrim);
        arch.position.set(T.x + Math.sin(am) * (R + 1.3), topY * 0.55, T.z + Math.cos(am) * (R + 1.3));
        arch.rotation.y = -am + Math.PI / 2;
        th.parent.add(arch);
      }
    }
    // top gallery colonnade (porticus in summa cavea)
    for (let k = 0; k <= 30; k++) {
      const a = Math.PI + (k / 30) * Math.PI;
      column(T.x + Math.sin(a) * (R - 2.6), topY + 0.1, T.z + Math.cos(a) * (R - 2.6), 0.55, 6.5, mMarble);
    }
    const galRing = new THREE.Mesh(new THREE.TorusGeometry(R - 2.6, 0.9, 6, 64, Math.PI), mRoof);
    galRing.rotation.x = Math.PI / 2; galRing.rotation.z = Math.PI / 2; galRing.position.y = topY + 7.4; th.add(galRing);
    // radial stairways (scalaria)
    for (let k = 1; k < 6; k++) {
      const a = Math.PI + (k / 6) * Math.PI;
      for (let i = 0; i < ROWS; i++) {
        const rr = RO + i * tread + tread / 2;
        ibox(mMarble, 1.6, 0.18, tread * 0.9, T.x + Math.sin(a) * rr, 1.2 + (i + 1) * rise + 0.1, T.z + Math.cos(a) * rr, -a);
      }
    }
    // marble orchestra (semicircle, flat side to the east)
    const orch = [];
    for (let k = 0; k <= 40; k++) { const a = Math.PI + (k / 40) * Math.PI; orch.push([Math.sin(a) * RO, Math.cos(a) * RO]); }
    th.add(shapeXZ(orch, 1.25, mMarble));
    const orchRim = new THREE.Mesh(new THREE.TorusGeometry(RO - 0.4, 0.35, 6, 48, Math.PI), mNavy);
    orchRim.rotation.x = Math.PI / 2; orchRim.rotation.z = Math.PI / 2; orchRim.position.y = 1.3; th.add(orchRim);
    // stage (pulpitum)
    addBox(th, 12, 1.6, 2 * RO + 30, 6.5, 0.8, 0, mLimestone);
    addBox(th, 12.4, 0.2, 2 * RO + 30.4, 6.5, 1.7, 0, mDeck);
    // scaenae frons: monumental three-storey columned stage wall
    const SW = 2 * R + 6;
    addBox(th, 16, 30, SW, 21, 15, 0, mSandstone);
    const tiers = [[3.0, 8.5, 0.62], [12.5, 7.5, 0.56], [21.0, 6.5, 0.5]];
    for (const [yb, hgt, rr] of tiers) {
      addBox(th, 3.0, 0.9, SW - 4, 12.4, yb - 0.2, 0, mTrim);
      for (let k = 0; k <= 18; k++) {
        const zz = -SW / 2 + 4 + k * ((SW - 8) / 18);
        column(T.x + 11.4, yb + 0.25, T.z + zz, rr, hgt, k % 3 === 1 ? mMarble : mLimestone);
      }
      addBox(th, 3.2, 1.3, SW - 2, 11.6, yb + hgt + 0.9, 0, mTrim);
      addBox(th, 3.4, 0.35, SW - 1.6, 11.6, yb + hgt + 1.7, 0, mGold);
    }
    // central & side niches with statues, pediment over the royal door
    for (const zz of [0, -22, 22]) {
      addBox(th, 0.6, 7.5, 5.2, 12.9, 7.6, zz, mNavy);
      icyl(mMarble, 0.45, 0.6, 3.2, T.x + 12.2, 5.4, T.z + zz, 10);
    }
    pediment(group, 26, T.x + 10.2, 30.0, T.z + 13, 5.5, -Math.PI / 2);
    addBox(th, 17, 2.0, SW + 1, 21, 31, 0, mRoof);
    // side halls (versurae / basilicae) flanking the stage
    for (const s of [-1, 1]) {
      addBox(th, 30, 22, 18, 14, 11, s * (R + 9), mLimestone);
      gableRoof(th, 30, 18, 14, 22, s * (R + 9), 5);
    }
    // theatre plaza to the east
    group.add(makeRibbon([[T.x + 36, T.z - 80], [T.x + 36, T.z + 80]], 22, 0.42, mPlaza));
    makeLabel(group, 'GRAND ROMAN THEATRE OF MOGONTIACUM · ~10,000 SEATS · ⌀ 116 M', T.x, 52, T.z, 1.3, 'rgba(19,41,75,0.92)', '#f5d77a');
  }

  // ==========================================================================
  // 8. ROMAN AQUEDUCT (RÖMERSTEINE) — from the SW springs to the plateau
  // ==========================================================================
  const AQ_PTS = [[-1500, 1500], [-1100, 1240], [-700, 990], [-300, 740], [216, 399], [560, 180], [860, 20], [1000, -60]];
  {
    const samples = [];
    for (let i = 0; i < AQ_PTS.length - 1; i++) {
      const a = AQ_PTS[i], b = AQ_PTS[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 11));
      for (let k = 0; k < n; k++) samples.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, Math.atan2(b[1] - a[1], b[0] - a[0])]);
    }
    samples.push([1000, -60, 0]);
    const total = samples.length;
    samples.forEach((p, i) => {
      const [x, z, ang] = p;
      const tEnd = Math.min(1, (total - 1 - i) / 30);        // descend onto plateau near the end
      const plateau = inPoly(x, z, CITADEL_POLY) ? PLAT_TOP : 0;
      const top = 17.2 - (17.2 - (PLAT_TOP + 7.2)) * (1 - tEnd) * 0 + (plateau > 0 ? PLAT_TOP : 0) * 0;
      const H = top - plateau;                               // pier height above local base
      const ry = -ang;
      ibox(mLimestone, 4.6, 1.2, 5.6, x, plateau + 0.6, z, ry);
      ibox(mSandstone, 3.4, H - 4.2, 4.2, x, plateau + 1.2 + (H - 4.2) / 2, z, ry);
      ibox(mTrim, 4.0, 0.7, 4.8, x, plateau + H - 2.7, z, ry);
      if (i < total - 1) {
        const q = samples[i + 1];
        const mx = (x + q[0]) / 2, mz = (z + q[1]) / 2, span = Math.hypot(q[0] - x, q[1] - z);
        const arch = new THREE.Mesh(new THREE.TorusGeometry(span / 2 - 1.7, 0.95, 6, 16, Math.PI), mTrim);
        arch.position.set(mx, plateau + H - 3.0 - (span / 2 - 1.7) + 0.6, mz);
        arch.rotation.y = -Math.atan2(q[1] - z, q[0] - x);
        // torus lies in XY; rotate so its plane follows the aqueduct direction
        group.add(arch);
        // spandrel fill above arch
        ibox(mSandstone, span - 3.4, 2.4, 3.8, mx, plateau + H - 1.6, mz, -Math.atan2(q[1] - z, q[0] - x));
      }
    });
    // water channel (specus) on top — continuous dressed coping
    const topPts = AQ_PTS;
    group.add(makeRibbon(topPts, 2.3, 17.2, mLimestone));   // specus coping
    group.add(makeRibbon(topPts, 1.25, 17.45, mWater));     // open water channel
    // castellum aquae (distribution tank) where it meets the fortress west wall
    addBox(group, 16, PLAT_TOP + 9, 16, 1004, (PLAT_TOP + 9) / 2, -60, mLimestone);
    makeLabel(group, 'ROMAN AQUEDUCT OF MOGONTIACUM (RÖMERSTEINE)', 216, 44, 399, 1.25, 'rgba(19,41,75,0.92)', '#f5d77a');
  }

  // ==========================================================================
  // 9. GREAT JUPITER COLUMN & CIVIC FORUM · SANCTUARY OF ISIS & MATER MAGNA
  // ==========================================================================
  {
    const J = MOGONTIACUM_LANDMARKS.jupiter;
    group.add(makeRibbon([[J.x - 110, J.z], [J.x + 110, J.z]], 70, 0.42, mPlaza));
    // forum basilica (north side)
    addBox(group, 170, 18, 40, J.x, 9.0, J.z - 72, mLimestone);
    gableRoof(group, 170, 40, J.x, 18, J.z - 72, 8);
    colonnade(J.x - 78, J.z - 49, J.x + 78, J.z - 49, 0.44, 0.8, 12, 7.8, mMarble);
    // forum porticoes (east & west)
    for (const s of [-1, 1]) {
      colonnade(J.x + s * 96, J.z - 50, J.x + s * 96, J.z + 62, 0.44, 0.65, 8.5, 6.5);
      ibox(mRoof, 9, 1.4, 118, J.x + s * 98, 9.6, J.z + 6);
      addBox(group, 22, 10, 118, J.x + s * 112, 5.0, J.z + 6, mPlaster);
      gableRoof(group, 118, 22, J.x + s * 112, 10, J.z + 6, 4.5, Math.PI / 2);
    }
    // capitoline-style temple on the south side of the forum
    addBox(group, 44, 3.2, 60, J.x, 1.6, J.z + 86, mLimestone);
    addBox(group, 30, 15, 40, J.x, 10.7, J.z + 90, mSandstone);
    colonnade(J.x - 16, J.z + 62, J.x + 16, J.z + 62, 3.2, 0.9, 14, 5.3, mMarble);
    colonnade(J.x - 16, J.z + 68, J.x - 16, J.z + 62, 3.2, 0.9, 14, 6, mMarble);
    colonnade(J.x + 16, J.z + 68, J.x + 16, J.z + 62, 3.2, 0.9, 14, 6, mMarble);
    pediment(group, 40, J.x, 17.4, J.z + 60.6, 7);
    gableRoof(group, 34, 46, J.x, 17.2, J.z + 88, 6);
    // THE GREAT JUPITER COLUMN
    addBox(group, 12, 1.2, 12, J.x, 1.02, J.z, mLimestone);
    addBox(group, 8.4, 1.0, 8.4, J.x, 2.12, J.z, mLimestone);
    addBox(group, 5.2, 3.6, 5.2, J.x, 4.42, J.z, mRelief);       // Viergötterstein
    addBox(group, 4.2, 3.2, 4.2, J.x, 7.82, J.z, mRelief);       // Wochengötterstein
    icyl(mTrim, 1.9, 2.1, 1.0, J.x, 9.92, J.z, 20);
    for (let k = 0; k < 5; k++) icyl(k % 2 ? mRelief : mLimestone, 1.45 - k * 0.04, 1.55 - k * 0.04, 2.3, J.x, 11.57 + k * 2.3, J.z, 20);
    icyl(mTrim, 2.2, 1.5, 1.6, J.x, 23.6, J.z, 16);              // Corinthian capital
    // gilded Jupiter seated/enthroned with thunderbolt
    addBox(group, 2.2, 0.5, 2.2, J.x, 24.65, J.z, mGold);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 2.6, 12), mGold); torso.position.set(J.x, 26.2, J.z); group.add(torso);
    const jhead = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), mGold); jhead.position.set(J.x, 27.9, J.z); group.add(jhead);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.2, 0.35), mGold); arm.position.set(J.x + 0.9, 27.2, J.z); group.add(arm);
    const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), mGold); bolt.position.set(J.x + 0.9, 28.6, J.z); group.add(bolt);
    makeLabel(group, 'GREAT JUPITER COLUMN (GROSSE MAINZER JUPITERSÄULE) · CIVIC FORUM', J.x, 40, J.z, 1.2, 'rgba(19,41,75,0.92)', '#f5d77a');
  }
  {
    const I = MOGONTIACUM_LANDMARKS.isis;
    group.add(makeRibbon([[I.x - 80, I.z], [I.x + 80, I.z]], 58, 0.42, mPlaza));
    // temenos wall with entrance on the east
    addBox(group, 140, 4.5, 2, I.x, 2.25, I.z - 52, mSandstone);
    addBox(group, 140, 4.5, 2, I.x, 2.25, I.z + 52, mSandstone);
    addBox(group, 2, 4.5, 104, I.x - 70, 2.25, I.z, mSandstone);
    addBox(group, 2, 4.5, 40, I.x + 70, 2.25, I.z - 32, mSandstone);
    addBox(group, 2, 4.5, 40, I.x + 70, 2.25, I.z + 32, mSandstone);
    // inner colonnade
    colonnade(I.x - 60, I.z - 44, I.x + 60, I.z - 44, 0.44, 0.5, 6.5, 6);
    colonnade(I.x - 60, I.z + 44, I.x + 60, I.z + 44, 0.44, 0.5, 6.5, 6);
    // twin temples: Isis (north) & Mater Magna (south)
    for (const [s, col] of [[-1, mCrimson], [1, mNavy]]) {
      const tz = I.z + s * 22;
      addBox(group, 40, 2.4, 24, I.x - 10, 1.2, tz, mLimestone);
      addBox(group, 22, 10, 18, I.x - 16, 7.4, tz, mPlaster);
      colonnade(I.x + 6, tz - 8, I.x + 6, tz + 8, 2.4, 0.6, 9, 4, mMarble);
      pediment(group, 24, I.x + 7.4, 11.6, tz + 12, 4.2, Math.PI / 2);
      gableRoof(group, 30, 22, I.x - 8, 12.4, tz, 4.2);
      banner(I.x + 16, 0.44, tz + s * 14, 0, col, 6);
    }
    // cult basin
    icyl(mLimestone, 6, 6.4, 0.9, I.x + 38, 0.87, I.z, 24);
    icyl(mWater, 5.2, 5.2, 0.1, I.x + 38, 1.36, I.z, 24);
    makeLabel(group, 'SANCTUARY OF ISIS AND MATER MAGNA', I.x, 30, I.z, 1.15, 'rgba(19,41,75,0.92)', '#f5d77a');
  }

  // Civilian town houses (insulae) filling the grid north of the fortress
  {
    const rnd = (n) => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };
    let n = 0;
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 8; j++) {
        const x = 1240 + i * 120 + j * 8, z = -670 - j * 140;
        n++;
        if (Math.hypot(x - 1662, z + 1383) < 150 || Math.hypot(x - 1473, z + 934) < 120) continue;
        if (x > 1880 + (z + 600) * -0.25) continue; // keep off the Rhine bank
        if (rnd(n) < 0.18) { tree(x, z, 0, 1.1, n % 2 === 0); continue; }
        const w = 64 + rnd(n + 3) * 22, d = 70 + rnd(n + 7) * 30, h = 7 + rnd(n + 5) * 4;
        ibox(rnd(n + 9) < 0.3 ? mBrick : mPlaster, w, h, d, x, h / 2, z);
        ibox(mRoof, w + 3, 2.6, d + 3, x, h + 1.3, z);
        // courtyard
        ibox(mLawn, w * 0.35, 0.1, d * 0.35, x, h + 2.66, z);
      }
    }
  }

  // ==========================================================================
  // 10. PONS RHENI → CASTELLUM MATTIACORUM · CLASSIS GERMANICA NAVAL HARBOR
  // ==========================================================================
  const BR_A = [2040, -1300], BR_B = [2500, -1525];
  {
    const dx = BR_B[0] - BR_A[0], dz = BR_B[1] - BR_A[1], L = Math.hypot(dx, dz), ang = Math.atan2(dz, dx), ry = -ang;
    const ux = dx / L, uz = dz / L;
    const DECK = 12.5;
    addBox(group, L, 2.2, 11, (BR_A[0] + BR_B[0]) / 2, DECK - 1.1, (BR_A[1] + BR_B[1]) / 2, mDeck, ry);
    for (const s of [-1, 1]) addBox(group, L, 1.3, 0.7, (BR_A[0] + BR_B[0]) / 2 - uz * s * 5.3, DECK + 0.65, (BR_A[1] + BR_B[1]) / 2 + ux * s * 5.3, mLimestone, ry);
    const NP = 9;
    for (let k = 1; k < NP; k++) {
      const t = k / NP, px = BR_A[0] + dx * t, pz = BR_A[1] + dz * t;
      ibox(mLimestone, 7.5, DECK + 0.6, 14, px, (DECK - 2.2) / 2 - 0.6, pz, ry);          // pier down into the river
      const cut = new THREE.Mesh(new THREE.ConeGeometry(4.2, 7, 3), mLimestone);            // cutwater
      cut.rotation.y = ry; cut.position.set(px - uz * 8.5, 2.0, pz + ux * 8.5); group.add(cut);
      if (k < NP - 1) {
        const q = (k + 1) / NP, mx = BR_A[0] + dx * (t + q) / 2, mz = BR_A[1] + dz * (t + q) / 2;
        // timber arch truss under the deck between stone piers
        const arch = new THREE.Mesh(new THREE.TorusGeometry(L / NP / 2 - 4, 0.7, 6, 18, Math.PI), mWood);
        arch.position.set(mx, DECK - 2.2 - (L / NP / 2 - 4) + 1.0, mz); arch.rotation.y = ry;
        group.add(arch);
      }
    }
    // bridgehead towers
    for (const [bx, bz] of [BR_A, BR_B]) {
      for (const s of [-1, 1]) {
        ibox(mSandstone, 9, 22, 9, bx - uz * s * 9, 11, bz + ux * s * 9);
        ibox(mRoof, 10, 4, 10, bx - uz * s * 9, 24, bz + ux * s * 9, Math.PI / 4);
      }
      banner(bx - uz * 9, 22, bz + ux * 9, 0, mCrimson, 5);
    }
    makeLabel(group, 'PONS RHENI · ROMAN RHINE BRIDGE TO CASTELLUM MATTIACORUM', (BR_A[0] + BR_B[0]) / 2, 44, (BR_A[1] + BR_B[1]) / 2, 1.2, 'rgba(19,41,75,0.92)', '#f5d77a');

    // CASTELLUM MATTIACORUM on the right bank
    const K = MOGONTIACUM_LANDMARKS.castellum;
    addBox(group, 150, 0.3, 130, K.x + 60, 0.5, K.z - 25, mQuay);
    const kx0 = K.x - 10, kx1 = K.x + 130, kz0 = K.z - 90, kz1 = K.z + 40;
    for (const [x0, z0, x1, z1] of [[kx0, kz0, kx1, kz0], [kx0, kz1, kx1, kz1], [kx1, kz0, kx1, kz1]]) {
      addBox(group, Math.hypot(x1 - x0, z1 - z0), 7, 2.6, (x0 + x1) / 2, 4.1, (z0 + z1) / 2, mSandstone, -Math.atan2(z1 - z0, x1 - x0));
    }
    addBox(group, 2.6, 7, 44, kx0, 4.1, kz0 + 22, mSandstone); addBox(group, 2.6, 7, 44, kx0, 4.1, kz1 - 22, mSandstone);
    for (const [x, z] of [[kx0, kz0], [kx1, kz0], [kx0, kz1], [kx1, kz1]]) { ibox(mLimestone, 9, 11, 9, x, 6.1, z); ibox(mRoof, 9.5, 3, 9.5, x, 13, z, Math.PI / 4); }
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { ibox(mPlaster, 30, 6, 22, kx0 + 30 + c * 36, 3.6, kz0 + 28 + r * 44); ibox(mRoof, 32, 2, 24, kx0 + 30 + c * 36, 7.6, kz0 + 28 + r * 44); }
    makeLabel(group, 'CASTELLUM MATTIACORUM (MAINZ-KASTEL)', K.x + 60, 34, K.z - 25, 1.1);
  }
  const SHIP_PATHS = [];
  {
    const H = MOGONTIACUM_LANDMARKS.harbor;
    // fortified quay along the left bank, basin between two moles
    addBox(group, 26, 1.6, 420, H.x - 120, 0.8, H.z, mQuay);
    addBox(group, 120, 1.6, 14, H.x - 60, 0.8, H.z - 200, mQuay);
    addBox(group, 120, 1.6, 14, H.x - 60, 0.8, H.z + 200, mQuay);
    // quay colonnade & warehouses (navalia)
    colonnade(H.x - 126, H.z - 170, H.x - 126, H.z + 170, 1.6, 0.55, 7, 8.5);
    ibox(mRoof, 8, 1.2, 350, H.x - 127, 9.2, H.z);
    for (const wz of [-130, -40, 50, 140]) {
      addBox(group, 34, 10, 60, H.x - 170, 5.0, H.z + wz, mSandstone);
      gableRoof(group, 60, 34, H.x - 170, 10, H.z + wz, 5.5, Math.PI / 2);
    }
    // harbor fort towers at the mole ends
    for (const mz of [-200, 200]) { ibox(mLimestone, 12, 18, 12, H.x, 9, H.z + mz); ibox(mRoof, 13, 4, 13, H.x, 20, H.z + mz, Math.PI / 4); banner(H.x, 22, H.z + mz, 0, mNavy, 5); }
    // navis lusoria: long, low Roman river galley
    const lusoria = (sail) => {
      const s = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(30, 2.2, 4.6), mWood); hull.position.y = 0.6; s.add(hull);
      for (const e of [-1, 1]) { const bow = new THREE.Mesh(new THREE.ConeGeometry(2.3, 6, 4), mWood); bow.rotation.z = -e * Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.position.set(e * 17.8, 0.8, 0); s.add(bow); }
      addBox(s, 26, 0.3, 4.2, 0, 1.85, 0, mDeck);
      for (let k = 0; k < 12; k++) for (const sd of [-1, 1]) {
        const oar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 6.5), mDeck);
        oar.position.set(-13 + k * 2.3, 1.4, sd * 4.8); oar.rotation.x = sd * 0.35; s.add(oar);
      }
      addBox(s, 4, 2.4, 3.6, -11, 3.1, 0, mNavy);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 13, 8), mWood); mast.position.set(2, 8.2, 0); s.add(mast);
      const sailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 6.5, 8), sail); sailMesh.position.set(2, 9.2, 0); s.add(sailMesh);
      return s;
    };
    const moored = [[H.x - 92, H.z - 150, 0.1], [H.x - 92, H.z - 95, -0.05], [H.x - 92, H.z + 100, 0.08], [H.x - 92, H.z + 150, 0]];
    moored.forEach((p, i) => { const g = lusoria(i % 2 ? mCrimson : mNavy); g.rotation.y = Math.PI / 2 + p[2]; g.position.set(p[0], 0.12, p[1]); group.add(g); });
    // patrol galley cruising the Rhine
    const patrol = lusoria(mCrimson);
    patrol.position.set(2600, 0.12, -600); group.add(patrol);
    animated.ships.push({ obj: patrol, path: [[2700, -520], [2520, -820], [2360, -1120], [2190, -1420], [2060, -1720], [2190, -1420], [2360, -1120], [2520, -820]], speed: 22 });
    makeLabel(group, 'CLASSIS GERMANICA NAVAL HARBOR · NAVES LUSORIAE', H.x - 80, 40, H.z, 1.2, 'rgba(19,41,75,0.92)', '#f5d77a');
  }

  // ==========================================================================
  // 11. MOGONTIACUM IMPERIAL RAIL TERMINUS (↔ RHENANIA · ↔ LUGDUNUM)
  // ==========================================================================
  const TX = MOGONTIACUM_LANDMARKS.terminus.x, TZ = MOGONTIACUM_LANDMARKS.terminus.z;
  {
    // Track 1 (north, z = TZ − 7): Rhenania Express — runs NW along the Rhine toward Bingen / Rhenania
    const t1 = [[TX + 520, TZ - 7 - 150], [TX + 150, TZ - 7], [TX - 260, TZ - 7], [TX - 1500, TZ - 7 - 520], [TX - 3600, TZ - 7 - 1500]];
    // Track 2 (south, z = TZ + 7): Lugdunum Express — runs SW toward Worms / Lugdunum
    const t2 = [[TX + 520, TZ + 7 + 150], [TX + 150, TZ + 7], [TX - 260, TZ + 7], [TX - 1500, TZ + 7 + 560], [TX - 3000, TZ + 7 + 1900]];
    for (const tp of [t1, t2]) {
      group.add(makeRibbon(tp, 6.5, 0.55, mBallast));
      // rails offset from centre line
      for (const off of [-0.75, 0.75]) {
        const pts = tp.map((p, i) => {
          const a = tp[Math.max(0, i - 1)], b = tp[Math.min(tp.length - 1, i + 1)];
          let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
          return [p[0] - dz * off, p[1] + dx * off];
        });
        group.add(makeRibbon(pts, 0.12, 0.62, mSteel));
      }
    }
    // Platforms
    addBox(group, 330, 1.2, 12, TX - 40, 0.6, TZ - 20, mPlaza);
    addBox(group, 330, 1.2, 12, TX - 40, 0.6, TZ + 20, mPlaza);
    addBox(group, 330, 1.2, 6.5, TX - 40, 0.6, TZ, mPlaza);
    // Classical colonnaded terminus hall (south side) with terracotta roof
    addBox(group, 210, 20, 30, TX - 40, 10, TZ + 50, mSandstone);
    addBox(group, 216, 2.0, 34, TX - 40, 21, TZ + 50, mTrim);
    gableRoof(group, 214, 34, TX - 40, 22, TZ + 50, 8);
    colonnade(TX - 140, TZ + 33, TX + 60, TZ + 33, 0.2, 1.0, 17, 10, mLimestone);
    pediment(group, 46, TX - 40, 22.2, TZ + 32.2, 8, Math.PI);
    addBox(group, 0.6, 6, 12, TX - 40, 10, TZ + 34.9, mNavy);
    for (let k = 0; k < 9; k++) addBox(group, 3.6, 7.5, 0.4, TX - 132 + k * 23, 9.5, TZ + 34.8, mNavy);
    // north colonnade
    colonnade(TX - 140, TZ - 33, TX + 60, TZ - 33, 0.2, 0.9, 12, 10, mLimestone);
    ibox(mRoof, 210, 1.2, 10, TX - 40, 12.8, TZ - 32);
    banner(TX - 150, 0.2, TZ + 34, 0, mCrimson, 9); banner(TX + 70, 0.2, TZ + 34, 0, mNavy, 9);

    const makeHsrTrain = (stripe) => {
      const tr = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x13294b, roughness: 0.32, metalness: 0.38 });
      const cars = 7, Lc = 24, gap = 1.2;
      for (let k = 0; k < cars; k++) {
        const xc = -((cars - 1) * (Lc + gap)) / 2 + k * (Lc + gap);
        addBox(tr, Lc, 3.6, 3.1, xc, 2.7, 0, bodyMat);
        addBox(tr, Lc * 0.99, 0.55, 3.16, xc, 2.1, 0, stripe);
        addBox(tr, Lc * 0.99, 0.32, 3.16, xc, 3.9, 0, mGold);
        addBox(tr, Lc * 0.92, 0.95, 3.18, xc, 3.35, 0, new THREE.MeshStandardMaterial({ color: 0x2b3e52, emissive: 0xffd28a, emissiveIntensity: 0.22, roughness: 0.18, metalness: 0.45 }));
      }
      const endX = ((cars - 1) * (Lc + gap)) / 2 + Lc / 2;
      for (const dir of [-1, 1]) {
        const nose = new THREE.Mesh(new THREE.ConeGeometry(1.75, 9.5, 14), bodyMat);
        nose.rotation.z = dir < 0 ? Math.PI / 2 : -Math.PI / 2; nose.position.set(dir * (endX + 4.5), 2.7, 0); tr.add(nose);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 14), mGold);
        tip.rotation.z = dir < 0 ? Math.PI / 2 : -Math.PI / 2; tip.position.set(dir * (endX + 7.6), 2.7, 0); tr.add(tip);
      }
      return tr;
    };
    const train1 = makeHsrTrain(mCrimson); group.add(train1);
    const train2 = makeHsrTrain(mGold); group.add(train2);
    animated.trains.push({ obj: train1, path: t1, speed: 48, offset: 0 });
    animated.trains.push({ obj: train2, path: t2, speed: 44, offset: 900 });
    const docked = makeHsrTrain(mCrimson); docked.position.set(TX + 330, 0.0, TZ + 7 + 150 * (180 / 370)); docked.rotation.y = Math.atan2(-150, 370); group.add(docked);

    makeLabel(group, 'MOGONTIACUM IMPERIAL RAIL TERMINUS', TX - 40, 46, TZ + 50, 1.35, 'rgba(19,41,75,0.92)', '#f5d77a');
    makeLabel(group, 'Mogontiacum ↔ Rhenania Express · Mogontiacum ↔ Lugdunum Express', TX - 40, 37, TZ + 50, 0.9);

    // VR portals (all clicks keep Josh inside VR)
    const pRhe = makeVrPortal('rhenania', 'Rhenania', 'Mogontiacum ↔ Rhenania Express', TX - 120, 1.2, TZ - 20, faceTo(TX - 120, TZ - 20, TX - 120, TZ - 7));
    const pLug = makeVrPortal('lugdunum', 'Lugdunum', 'Mogontiacum ↔ Lugdunum Express', TX - 120, 1.2, TZ + 20, faceTo(TX - 120, TZ + 20, TX - 120, TZ + 7));
    const pWorld = makeVrPortal('world', 'World Map', 'All Builds · Unified World Map', TX + 40, 1.2, TZ + 20, faceTo(TX + 40, TZ + 20, TX + 40, TZ + 7));
    group.add(pRhe.group, pLug.group, pWorld.group);
    for (const p of [pRhe, pLug, pWorld]) p.hitMesh.userData.targetWorld = p.hitMesh.userData.portalTarget;
    portals.push(pRhe.hitMesh, pLug.hitMesh, pWorld.hitMesh);
  }

  // Trees along the aqueduct & roads
  for (let i = 0; i < 40; i++) { const x = -1400 + i * 60, z = 1480 - i * 36 + 60; if (!inPoly(x, z, CITADEL_POLY)) tree(x, z + 40, 0, 1, i % 3 === 0); }

  flushInstances();

  // ==========================================================================
  // 12. VIEWS, XR SPOTS, GROUND HEIGHT, ANIMATION
  // ==========================================================================
  const L = MOGONTIACUM_LANDMARKS;
  const views = {
    't-overview': { p: [700, 1250, 2300],   t: [1750, 0, -600] },
    't-theatre':  { p: [2190, 9, -22],      t: [2125, 12, -22] },
    't-drusus':   { p: [1810, 52, 200],     t: [1924, 40, 84] },
    't-castra':   { p: [1330, 330, 560],    t: [1350, 10, -160] },
    't-aqueduct': { p: [120, 40, 640],      t: [300, 14, 330] },
    't-jupiter':  { p: [1700, 34, -1290],   t: [1662, 12, -1383] },
    't-isis':     { p: [1620, 36, -820],    t: [1473, 6, -934] },
    't-bridge':   { p: [2270, 70, -1180],   t: [2300, 8, -1475] },
    't-harbor':    { p: [2660, 80, -540],   t: [2380, 2, -880] },
    't-terminus': { p: [TX + 60, 48, TZ - 230], t: [TX - 40, 12, TZ + 20] },
    't-rivers':   { p: [3900, 900, 900],    t: [2900, 0, -300] },
  };

  const xrSpots = [
    () => ({ x: L.theatre.x + 70, z: L.theatre.z, y: 0.45, face: [L.theatre.x, L.theatre.z], banner: 'GRAND ROMAN THEATRE OF MOGONTIACUM' }),
    () => ({ x: L.drusus.x - 45, z: L.drusus.z + 45, y: DRU_TOP + 0.4, face: [L.drusus.x, L.drusus.z], banner: 'DRUSUS CENOTAPH · CITADEL HILL' }),
    () => ({ x: CCX, z: CCZ + 120, y: PLAT_TOP + 0.3, face: [CCX, CCZ - 20], banner: 'LEGIONARY CASTRA · PRAETORIUM OF GERMANIA SUPERIOR' }),
    () => ({ x: 216, z: 440, y: 0.3, face: [216, 399], banner: 'ROMAN AQUEDUCT (RÖMERSTEINE)' }),
    () => ({ x: L.jupiter.x, z: L.jupiter.z + 30, y: 0.45, face: [L.jupiter.x, L.jupiter.z], banner: 'GREAT JUPITER COLUMN · CIVIC FORUM' }),
    () => ({ x: L.isis.x + 50, z: L.isis.z, y: 0.45, face: [L.isis.x, L.isis.z], banner: 'SANCTUARY OF ISIS AND MATER MAGNA' }),
    () => ({ x: BR_A[0] - 30, z: BR_A[1] + 20, y: 0.3, face: [BR_B[0], BR_B[1]], banner: 'PONS RHENI · RHINE BRIDGE' }),
    () => ({ x: L.harbor.x - 120, z: L.harbor.z, y: 1.65, face: [L.harbor.x, L.harbor.z], banner: 'CLASSIS GERMANICA NAVAL HARBOR' }),
    () => ({ x: TX - 40, z: TZ, y: 1.25, face: [TX - 120, TZ - 20], banner: 'MOGONTIACUM IMPERIAL RAIL TERMINUS · RHENANIA · LUGDUNUM' }),
  ];

  const groundAt = (x, z) => {
    if (inPoly(x, z, DRUSUS_POLY)) return DRU_TOP + 0.35;
    if (inPoly(x, z, CITADEL_POLY)) return PLAT_TOP + 0.1;
    if (Math.abs(x - (TX - 40)) < 170 && Math.abs(z - TZ) < 27) return 1.2;
    if (Math.abs(x - (L.harbor.x - 120)) < 14 && Math.abs(z - L.harbor.z) < 210) return 1.6;
    return 0.45;
  };

  function pathPose(path, dist) {
    let total = 0; const segs = [];
    for (let i = 0; i < path.length - 1; i++) { const l = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]); segs.push(l); total += l; }
    let d = ((dist % (2 * total)) + 2 * total) % (2 * total);
    let dir = 1; if (d > total) { d = 2 * total - d; dir = -1; }
    for (let i = 0; i < segs.length; i++) {
      if (d <= segs[i] || i === segs.length - 1) {
        const f = segs[i] ? d / segs[i] : 0;
        const x = path[i][0] + (path[i + 1][0] - path[i][0]) * f, z = path[i][1] + (path[i + 1][1] - path[i][1]) * f;
        return { x, z, ang: Math.atan2(-(path[i + 1][1] - path[i][1]) * dir, (path[i + 1][0] - path[i][0]) * dir) };
      }
      d -= segs[i];
    }
    return { x: path[0][0], z: path[0][1], ang: 0 };
  }

  function tick(t) {
    for (const tr of animated.trains) {
      const p = pathPose(tr.path, t * tr.speed + tr.offset);
      tr.obj.position.set(p.x, 0.62, p.z);
      tr.obj.rotation.y = p.ang;
    }
    for (const sh of animated.ships) {
      const p = pathPose(sh.path, t * sh.speed);
      sh.obj.position.set(p.x, 0.12 + Math.sin(t * 1.3) * 0.06, p.z);
      sh.obj.rotation.y = p.ang;
      sh.obj.rotation.z = Math.sin(t * 0.9) * 0.02;
    }
  }

  group.userData.trains = animated.trains.map((t) => t.obj);
  group.userData.landmarks = MOGONTIACUM_LANDMARKS;
  return { group, groundMeshes, portals, xrSpots, views, groundAt, tick };
}
