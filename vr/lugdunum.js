import * as THREE from 'three';
import { makeVrPortal } from './danubia.js?v=danubia3';

// ============================================================================
// LUGDUNUM (Roman Lyon · Capital of the Three Gauls)
// Classical reconstruction on real 10 × 10 km ESRI World_Imagery satellite terrain
// centred on Fourvière Hill (45.7597° N, 4.8194° E). Local metres: +x = east, −z = north.
// Landmarks sit at their real geographic positions on the Rhône / Saône terrain.
// Vertical tiers (anti z-fighting on iPhone Safari): every flat layer has its own y.
// ============================================================================

// Landmark anchors (local metres)
const THX = 25,   THZ = -2;     // Grand Ancient Theatre of Fourvière (45.75972 N, 4.81972 E)
const ODX = 25,   ODZ = 121;    // Odeon of Lugdunum (45.75861 N, 4.81972 E)
const FOX = -250, FOZ = 20;     // Forum Vetus / Forum of Trajan (Fourvière plateau)
const CYX = -225, CYZ = -150;   // Temple of Cybele
const PAX = -270, PAZ = 235;    // Imperial Governor's Palace (Palatium)
const SAX = 868,  SAZ = -1202;  // Sanctuary of the Three Gauls · Federal Altar (45.77052 N, 4.83057 E)
const AMX = 1060, AMZ = -1060;  // Amphitheatre of the Three Gauls (beside the Sanctuary)
const MTX = -10,  MTZ = 470;    // Imperial Mint of Lugdunum (south Fourvière)
const TPX = 1130, TPZ = 720;    // Lugdunum Imperial Rail Terminus (Presqu'île)
const CWX = -640, CWZ = 40;     // Gier aqueduct arrival reservoir (west Fourvière)

// Raised classical ground
const HILL_TOP = 34;            // Fourvière plateau top
const CR_TOP = 16;              // Croix-Rousse (Condate) sanctuary terrace top

// Real river centre-lines traced on the satellite image
const SAONE = [[2300,-5000],[2100,-4700],[1850,-4350],[1720,-4000],[1600,-3700],[1350,-3400],[1000,-3150],[600,-2900],[200,-2650],[-150,-2400],[-450,-2150],[-620,-1900],[-560,-1650],[-350,-1480],[-100,-1330],[300,-1120],[650,-900],[820,-650],[830,-350],[780,-50],[690,250],[570,550],[430,880],[280,1200],[130,1550],[-20,1900],[-130,2300],[-180,2700],[-150,3050],[-20,3350],[230,3600],[560,3850],[1000,4050]];
const RHONE = [[5000,-1650],[3800,-1720],[3000,-1850],[2500,-1980],[2180,-1930],[2030,-1750],[1970,-1450],[1950,-1100],[1930,-700],[1900,-300],[1850,150],[1760,550],[1640,950],[1500,1350],[1340,1750],[1240,2150],[1120,2550],[1060,2950],[1140,3300],[1360,3600],[1620,3850],[1800,4100],[1830,4500],[1770,5000]];

function faceTo(x, z, tx, tz) {
  return Math.atan2(-(tx - x), -(tz - z));
}

const rand = (n) => { const x = Math.sin(n * 127.1 + 91.3) * 43758.5453; return x - Math.floor(x); };

// Densify a polyline so ribbons follow curves smoothly
function densify(pts, step = 40) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
}

// Offset a polyline sideways by d metres (left of travel direction)
function offsetLine(pts, d) {
  return pts.map((p, i) => {
    const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    return [p[0] + (-dz / len) * d, p[1] + (dx / len) * d];
  });
}

// Closest point on a polyline + distance
function nearestOnLine(pts, x, z) {
  let best = Infinity, bx = 0, bz = 0, bs = 0, acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const L2 = dx * dx + dz * dz || 1;
    let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2;
    t = Math.max(0, Math.min(1, t));
    const px = a[0] + dx * t, pz = a[1] + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) { best = d; bx = px; bz = pz; bs = acc + Math.sqrt(L2) * t; }
    acc += Math.sqrt(L2);
  }
  return { d: best, x: bx, z: bz, s: bs };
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

// Terracotta Roman roof tiles (tegulae + imbrices)
function makeTileRoofTex() {
  return makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#a8502f'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      g.fillStyle = 'rgba(90,35,18,0.55)'; g.fillRect(0, y, w, 3);
      for (let x = 0; x < w; x += 24) {
        g.fillStyle = '#b9603b'; g.fillRect(x + 8, y + 3, 9, 29);
        g.fillStyle = 'rgba(255,200,160,0.18)'; g.fillRect(x + 10, y + 3, 2, 29);
      }
    }
  }, 3, 3, true);
}

// Marble opus sectile floor for the Odeon / temples
function makeMarbleFloorTex() {
  return makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#efe9dc'; g.fillRect(0, 0, w, h);
    const n = 8, s = w / n;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const k = (r + c) % 4;
      g.fillStyle = k === 0 ? '#1d3050' : k === 2 ? '#c9a24a' : ((r * 3 + c) % 2 ? '#e6dfd0' : '#d8cfc0');
      if (k === 1 || k === 3) continue;
      g.beginPath(); g.moveTo(c * s + s / 2, r * s + 3); g.lineTo(c * s + s - 3, r * s + s / 2); g.lineTo(c * s + s / 2, r * s + s - 3); g.lineTo(c * s + 3, r * s + s / 2); g.closePath(); g.fill();
    }
    g.strokeStyle = 'rgba(120,105,80,0.35)'; g.lineWidth = 1.5;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  }, 3, 3, true);
}

// Bronze inscription plaque for the Federal Altar of Rome and Augustus
function makeAltarInscriptionTex() {
  return makeCanvasTex(1024, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#8c6a2a'); grd.addColorStop(0.5, '#b8903c'); grd.addColorStop(1, '#7a5a22');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e8cf7a'; g.lineWidth = 12; g.strokeRect(22, 22, w - 44, h - 44);
    g.fillStyle = '#2a1d08'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 70px "Times New Roman", Georgia, serif';
    g.fillText('ROMAE · ET · AVGVSTO', w / 2, 130);
    g.font = 'bold 46px "Times New Roman", Georgia, serif';
    g.fillText('TRES · GALLIAE', w / 2, 230);
    g.font = '38px "Times New Roman", Georgia, serif';
    g.fillText('LX · CIVITATES · GALLIAE', w / 2, 315);
    g.font = '30px "Times New Roman", Georgia, serif';
    g.fillText('LVGDVNVM · CAPVT · GALLIARVM', w / 2, 400);
  }, 1, 1, true);
}

// Navy & gold vexillum / banner cloth
function makeBannerTex(text) {
  return makeCanvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#13294b'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d4ad3c'; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#d4ad3c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 54px "Times New Roman", serif';
    const lines = text.split(' ');
    lines.forEach((ln, i) => g.fillText(ln, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 64));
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

export async function buildLugdunum() {
  const group = new THREE.Group();
  group.name = 'lugdunum-roman-capital';
  const groundMeshes = [];
  const portals = [];
  const animated = { trains: [], flames: [], banners: [] };

  // Load real 10 × 10 km Fourvière / Lugdunum satellite terrain texture
  const satTex = await new Promise((res) => {
    const loader = new THREE.TextureLoader();
    loader.load('lugdunum-terrain.jpg?v=lugdunum1', (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      res(t);
    }, undefined, () => res(null));
  });

  // Realistic Classical Roman PBR materials (golden-cream limestone, white marble, terracotta, navy & gold)
  const ashlar = makeAshlarPBR('#ecdfc4', '#c2b394', 8, 5, 4, 3);
  const ashlarBig = makeAshlarPBR('#e6d7b8', '#b9aa8a', 6, 3, 6, 2);
  const trav = makeAshlarPBR('#e2d2ae', '#b3a382', 10, 4, 5, 3);
  const mLimestone = new THREE.MeshStandardMaterial({ ...ashlar, roughness: 0.74, metalness: 0.03 });
  const mAshlarBig = new THREE.MeshStandardMaterial({ ...ashlarBig, roughness: 0.78, metalness: 0.03 });
  const mTravertine = new THREE.MeshStandardMaterial({ ...trav, roughness: 0.8, metalness: 0.02 });
  const mMarble = new THREE.MeshStandardMaterial({ color: 0xf6f2e9, roughness: 0.32, metalness: 0.05 });
  const mMarbleFloor = new THREE.MeshStandardMaterial({ map: makeMarbleFloorTex(), roughness: 0.3, metalness: 0.06 });
  const mTrim = new THREE.MeshStandardMaterial({ color: 0xe0d4ba, roughness: 0.66, metalness: 0.04 });
  const mGranite = new THREE.MeshStandardMaterial({ color: 0x8d8a86, roughness: 0.42, metalness: 0.12 });
  const mGranitePink = new THREE.MeshStandardMaterial({ color: 0xa8827a, roughness: 0.4, metalness: 0.12 });
  const mTerracotta = new THREE.MeshStandardMaterial({ map: makeTileRoofTex(), roughness: 0.82, metalness: 0.02 });
  const mPlaster = new THREE.MeshStandardMaterial({ color: 0xe9dcc2, roughness: 0.86, metalness: 0.02 });
  const mPlasterRed = new THREE.MeshStandardMaterial({ color: 0xa8482f, roughness: 0.84, metalness: 0.02 });
  const mNavy = new THREE.MeshStandardMaterial({ color: 0x13294b, roughness: 0.45, metalness: 0.16 });
  const mGold = new THREE.MeshStandardMaterial({ color: 0xd4ad3c, roughness: 0.26, metalness: 0.85 });
  const mBronze = new THREE.MeshStandardMaterial({ color: 0x8a6a32, roughness: 0.38, metalness: 0.78 });
  const mCrimson = new THREE.MeshStandardMaterial({ color: 0x9e1b32, roughness: 0.6, metalness: 0.05 });
  const mPaving = new THREE.MeshStandardMaterial({ color: 0xd6ccb6, roughness: 0.86, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mStreet = new THREE.MeshStandardMaterial({ color: 0xbfb49c, roughness: 0.9, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mLawn = new THREE.MeshStandardMaterial({ color: 0x4a7238, roughness: 0.93, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mHillGrass = new THREE.MeshStandardMaterial({ color: 0x5b7a3e, roughness: 0.95 });
  const mWater = new THREE.MeshStandardMaterial({ color: 0x1f5a66, roughness: 0.14, metalness: 0.32, transparent: true, opacity: 0.72, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mWindow = new THREE.MeshStandardMaterial({ color: 0x2b2a26, roughness: 0.4, metalness: 0.1 });
  const mTrunk = new THREE.MeshStandardMaterial({ color: 0x543b2a, roughness: 0.92 });
  const mCypress = new THREE.MeshStandardMaterial({ color: 0x24401f, roughness: 0.9 });
  const mPoplar = new THREE.MeshStandardMaterial({ color: 0x5d7f36, roughness: 0.9 });
  const mSteel = new THREE.MeshStandardMaterial({ color: 0x7b8590, roughness: 0.38, metalness: 0.72 });
  const mFlame = new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff7a1a, emissiveIntensity: 1.6, roughness: 0.5 });
  const mAwning = new THREE.MeshStandardMaterial({ color: 0x9e1b32, roughness: 0.8, side: THREE.DoubleSide });

  const addBox = (parent, w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  // Column with base + capital; y is the floor level
  const addCol = (parent, x, y, z, r, h, mat = mMarble) => {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r, h, 16), mat);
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
  // Triangular pediment prism (ridge along z), centred
  const addPediment = (parent, w, h, d, x, y, z, mat = mTrim, rotY = 0) => {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, h); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    geo.translate(0, 0, -d / 2);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.y = rotY; m.castShadow = true;
    parent.add(m);
    return m;
  };
  // Gabled terracotta roof (ridge along x)
  const addGableRoof = (parent, w, h, d, x, y, z, mat = mTerracotta) => {
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0); shape.lineTo(d / 2, 0); shape.lineTo(0, h); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    geo.translate(0, 0, -w / 2);
    const m = new THREE.Mesh(geo, mat);
    m.rotation.y = Math.PI / 2;
    m.position.set(x, y, z); m.castShadow = true;
    parent.add(m);
    return m;
  };
  // Semicircular stone arch ring in a vertical plane (for arcades)
  const addArchRing = (parent, radius, tube, x, y, z, rotY, mat = mTrim) => {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 18, Math.PI), mat);
    arch.rotation.y = rotY;
    arch.position.set(x, y, z);
    parent.add(arch);
    return arch;
  };

  // ==========================================================================
  // 1. REAL FOURVIÈRE SATELLITE TERRAIN (10 × 10 km) + OUTER SKIRT
  // ==========================================================================
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(36000, 36000), new THREE.MeshStandardMaterial({ color: 0x4a6238, roughness: 0.96 }));
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -3.5;
  group.add(outerGround);

  const satMat = satTex
    ? new THREE.MeshStandardMaterial({ map: satTex, roughness: 0.94, metalness: 0.02 })
    : new THREE.MeshStandardMaterial({ color: 0x5b6f45, roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(10000, 10000), satMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  group.add(ground);
  groundMeshes.push(ground);

  // Fourvière Hill: reconstructed classical hill rising from the Saône valley to the plateau
  const hillProfile = [
    [0.0, HILL_TOP], [0.62, HILL_TOP], [0.70, HILL_TOP - 1.2], [0.78, 25.5], [0.86, 15.5], [0.94, 6.5], [1.0, 0.0], [1.0, -4.0], [0.0, -4.0],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const hill = new THREE.Mesh(new THREE.LatheGeometry(hillProfile, 72), mHillGrass);
  hill.scale.set(520, 1, 640);
  hill.position.set(-230, 0, -20);
  hill.receiveShadow = true;
  hill.material.side = THREE.DoubleSide;
  group.add(hill);
  // Stone retaining terrace ring around the plateau edge
  const terraceRing = new THREE.Mesh(new THREE.CylinderGeometry(0.625 * 520, 0.705 * 520, 2.2, 72, 1, true), mAshlarBig);
  terraceRing.scale.set(1, 1, 640 / 520);
  terraceRing.position.set(-230, HILL_TOP - 1.1, -20);
  group.add(terraceRing);

  function hillTopAt(x, z) {
    const rr = Math.hypot((x + 230) / 520, (z + 20) / 640);
    if (rr <= 0.70) return HILL_TOP;
    if (rr >= 1.0) return 0;
    const pts = [[0.70, HILL_TOP - 1.2], [0.78, 25.5], [0.86, 15.5], [0.94, 6.5], [1.0, 0.0]];
    for (let i = 1; i < pts.length; i++) {
      if (rr <= pts[i][0]) {
        const t = (rr - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
        return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t;
      }
    }
    return 0;
  }

  // Croix-Rousse (Condate) sanctuary terrace
  const crProfile = [
    [0.0, CR_TOP], [0.66, CR_TOP], [0.74, CR_TOP - 0.8], [0.86, 8.0], [1.0, 0.0], [1.0, -4.0], [0.0, -4.0],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const crHill = new THREE.Mesh(new THREE.LatheGeometry(crProfile, 56), mHillGrass);
  crHill.scale.set(470, 1, 420);
  crHill.position.set(960, 0, -1150);
  crHill.receiveShadow = true;
  crHill.material.side = THREE.DoubleSide;
  group.add(crHill);

  if (satTex) {
    const drapeHill = (mesh) => {
      const g = mesh.geometry; const pos = g.attributes.position; const uv = g.attributes.uv;
      mesh.updateMatrix();
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrix);
        uv.setXY(i, (v.x + 5000) / 10000, 1 - (v.z + 5000) / 10000);
      }
      uv.needsUpdate = true;
      mesh.material = new THREE.MeshStandardMaterial({ map: satTex, roughness: 0.95, metalness: 0.02, side: THREE.DoubleSide });
    };
    drapeHill(hill); drapeHill(crHill);
  }
  function crTopAt(x, z) {
    const rr = Math.hypot((x - 960) / 470, (z + 1150) / 420);
    if (rr <= 0.74) return CR_TOP;
    if (rr >= 1.0) return 0;
    if (rr <= 0.86) return (CR_TOP - 0.8) + (8.0 - (CR_TOP - 0.8)) * (rr - 0.74) / 0.12;
    return 8.0 * (1.0 - rr) / 0.14;
  }

  // ==========================================================================
  // 2. RHÔNE & SAÔNE: RIVERS, CLASSICAL QUAYS, STONE ARCH BRIDGES
  // ==========================================================================
  const saone = densify(SAONE, 50);
  const rhone = densify(RHONE, 50);
  const SAONE_HALF = 58, RHONE_HALF = 84;
  // Quays first (lower tier), then water above them
  group.add(makeRibbon(saone, SAONE_HALF + 16, 0.30, mAshlarBig));
  group.add(makeRibbon(rhone, RHONE_HALF + 18, 0.30, mAshlarBig));
  group.add(makeRibbon(saone, SAONE_HALF, 0.46, mWater));
  group.add(makeRibbon(rhone, RHONE_HALF, 0.46, mWater));

  // Riverfront promenade avenues along both banks (tier 0.62 / 0.74)
  for (const side of [-1, 1]) {
    group.add(makeRibbon(offsetLine(saone, side * (SAONE_HALF + 28)), 11, 0.62, mStreet));
    group.add(makeRibbon(offsetLine(rhone, side * (RHONE_HALF + 30)), 12, 0.62, mStreet));
  }

  function addRiverBridge(riverPts, halfW, nearX, nearZ, deckW = 12) {
    const n = nearestOnLine(riverPts, nearX, nearZ);
    // direction of river at nearest point
    let idx = 0, bd = Infinity;
    for (let i = 0; i < riverPts.length; i++) {
      const d = Math.hypot(riverPts[i][0] - n.x, riverPts[i][1] - n.z);
      if (d < bd) { bd = d; idx = i; }
    }
    const a = riverPts[Math.max(0, idx - 1)], b = riverPts[Math.min(riverPts.length - 1, idx + 1)];
    const riverAng = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const g = new THREE.Group();
    g.position.set(n.x, 0, n.z);
    g.rotation.y = -riverAng + Math.PI / 2; // local x across the river
    const span = (halfW + 26) * 2;
    const arches = Math.max(3, Math.round(span / 26));
    const aw = span / arches;
    addBox(g, span, 1.6, deckW, 0, 6.4, 0, mPaving);
    for (const sz of [-deckW / 2 + 0.5, deckW / 2 - 0.5]) addBox(g, span, 1.3, 1.0, sz, 7.85, sz === 0 ? 0 : sz, mTrim);
    for (let k = 0; k <= arches; k++) {
      const px = -span / 2 + k * aw;
      if (k > 0 && k < arches) addBox(g, 4.2, 6.2, deckW + 1.2, px, 3.1, 0, mAshlarBig);
      if (k < arches) {
        for (const sz of [-deckW / 2 - 0.2, deckW / 2 + 0.2]) addArchRing(g, aw / 2 - 2.1, 0.9, px + aw / 2, 3.2, sz, 0, mTrim);
      }
    }
    // approach ramps
    for (const s of [-1, 1]) {
      const ramp = addBox(g, 26, 1.0, deckW, s * (span / 2 + 12), 3.4, 0, mPaving);
      ramp.rotation.z = -s * 0.24;
    }
    group.add(g);
    return { x: n.x, z: n.z };
  }
  const bridges = [
    addRiverBridge(saone, SAONE_HALF, 800, -300),
    addRiverBridge(saone, SAONE_HALF, 690, 250),
    addRiverBridge(saone, SAONE_HALF, 330, 900),
    addRiverBridge(saone, SAONE_HALF, -150, -1450),
    addRiverBridge(rhone, RHONE_HALF, 1850, 150),
    addRiverBridge(rhone, RHONE_HALF, 1500, 1350),
    addRiverBridge(rhone, RHONE_HALF, 1930, -700),
  ];

  // Small Roman river barges moored along the Saône quays
  function addBarge(x, z, rotY) {
    const b = new THREE.Group();
    b.position.set(x, 0.5, z); b.rotation.y = rotY;
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.4, 22, 10), new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.8 }));
    hull.rotation.z = Math.PI / 2; hull.scale.set(1, 1, 0.55); hull.position.y = 0.6; b.add(hull);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 9, 6), mTrunk); mast.position.y = 5; b.add(mast);
    addBox(b, 0.2, 4.5, 5.5, 0.2, 6.2, 0, mCrimson);
    group.add(b);
  }
  addBarge(905, -120, 0.2); addBarge(880, 60, 0.1); addBarge(800, 330, -0.3); addBarge(640, 640, -0.4);

  // ==========================================================================
  // 3. FOURVIÈRE HILL ACROPOLIS: FORUM VETUS, BASILICA, TEMPLE OF CYBELE, PALATIUM
  // ==========================================================================
  const FY = HILL_TOP;

  // Forum of Trajan / Forum Vetus: paved plaza with colonnaded porticoes on 3 sides
  {
    const f = new THREE.Group();
    f.position.set(FOX, FY, FOZ);
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(210, 150), mPaving);
    plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.22; f.add(plaza);
    groundMeshes.push(plaza);
    // central open court paving inlay
    const court = new THREE.Mesh(new THREE.PlaneGeometry(120, 70), mMarbleFloor);
    court.rotation.x = -Math.PI / 2; court.position.y = 0.34; f.add(court);
    // Porticoes: west, north, south (east side opens toward the theatres & Saône)
    const portH = 9.5;
    const addPortico = (cx, cz, len, alongZ) => {
      const w = alongZ ? 14 : len, d = alongZ ? len : 14;
      addBox(f, w, 0.9, d, cx, 0.45, cz, mTrim);
      const n = Math.floor(len / 9);
      for (let k = 0; k <= n; k++) {
        const t = -len / 2 + (k * len) / n;
        if (alongZ) {
          addCol(f, cx + 4.5, 0.9, cz + t, 0.62, portH, mMarble);
          addCol(f, cx - 4.5, 0.9, cz + t, 0.62, portH, mMarble);
        } else {
          addCol(f, cx + t, 0.9, cz + 4.5, 0.62, portH, mMarble);
          addCol(f, cx + t, 0.9, cz - 4.5, 0.62, portH, mMarble);
        }
      }
      addBox(f, alongZ ? 13 : len + 2, 1.8, alongZ ? len + 2 : 13, cx, 0.9 + portH + 0.9, cz, mTrim);
      addGableRoof(f, alongZ ? 14 : len + 3, 3.2, alongZ ? len + 3 : 14, cx, 0.9 + portH + 1.8, cz);
      if (alongZ) { const r = f.children[f.children.length - 1]; r.rotation.y += Math.PI / 2; }
    };
    addPortico(-98, 0, 150, true);
    addPortico(0, -68, 210, false);
    addPortico(0, 68, 210, false);
    // Bronze equestrian statue of Trajan / Augustus in the forum court
    addBox(f, 7, 4.6, 4.2, 10, 2.3, 0, mMarble);
    addBox(f, 7.4, 0.5, 4.6, 10, 4.85, 0, mTrim);
    const horse = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 4.4, 12), mBronze); body.rotation.z = Math.PI / 2; body.position.y = 3.0; horse.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 2.2, 10), mBronze); neck.position.set(2.2, 4.1, 0); neck.rotation.z = -0.6; horse.add(neck);
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.6, 0.55), mBronze); head.position.set(3.1, 5.0, 0); horse.add(head);
    for (const [lx, lz] of [[-1.5, 0.6], [-1.5, -0.6], [1.5, 0.6], [1.5, -0.6]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 2.4, 8), mBronze); leg.position.set(lx, 1.2, lz); horse.add(leg); }
    const rider = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 1.9, 10), mBronze); rider.position.set(-0.2, 4.9, 0); horse.add(rider);
    const rhead = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), mBronze); rhead.position.set(-0.2, 6.1, 0); horse.add(rhead);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.6, 6), mBronze); arm.position.set(0.5, 5.4, 0.3); arm.rotation.z = -1.1; horse.add(arm);
    horse.position.set(10, 5.1, 0); horse.rotation.y = Math.PI / 2;
    f.add(horse);
    group.add(f);
    makeLabel(group, 'FORUM VETUS · FORUM OF TRAJAN', FOX, FY + 34, FOZ, 1.25, 'rgba(19,41,75,0.92)', '#f5d77a');
  }

  // Basilica of the Forum (west end), two-storey nave with clerestory
  {
    const b = new THREE.Group();
    b.position.set(FOX - 140, FY, FOZ);
    addBox(b, 46, 2.0, 130, 0, 1.0, 0, mTrim);
    addBox(b, 40, 15, 124, 0, 9.5, 0, mLimestone);
    addBox(b, 26, 8, 110, 0, 21.0, 0, mPlaster);
    for (let k = -5; k <= 5; k++) for (const sx of [-13.1, 13.1]) addBox(b, 0.3, 3.6, 3.2, sx, 21.5, k * 9.5, mWindow);
    addGableRoof(b, 30, 6.5, 116, 0, 25.0, 0);
    addGableRoof(b, 46, 4.0, 132, 0, 17.0, 0);
    for (let k = -6; k <= 6; k++) addCol(b, 24.5, 2.0, k * 9.5, 0.7, 13, mMarble);
    addBox(b, 6, 1.6, 128, 24.5, 16.0, 0, mTrim);
    group.add(b);
    makeLabel(group, 'BASILICA OF THE FORUM', FOX - 140, FY + 42, FOZ, 0.95);
  }

  // Roman temple helper: podium, steps on the front, peristyle columns, cella, pediment, roof
  function addTemple(x, baseY, z, w, d, colH, rotY, opts = {}) {
    const t = new THREE.Group();
    t.position.set(x, baseY, z);
    t.rotation.y = rotY; // local +z = front
    const podH = opts.podium || 3.6;
    addBox(t, w + 6, podH, d + 8, 0, podH / 2, 1, mAshlarBig);
    const steps = 7;
    for (let s = 0; s < steps; s++) {
      const sh = podH * (steps - s) / steps;
      addBox(t, w * 0.6, sh, 1.3, 0, sh / 2, d / 2 + 5 + s * 1.3 + 0.65, mTrim);
    }
    // cella
    addBox(t, w * 0.62, colH * 0.92, d * 0.66, 0, podH + colH * 0.46, -d * 0.08, opts.cellaMat || mPlaster);
    addBox(t, 4.2, colH * 0.62, 0.4, 0, podH + colH * 0.31, d * 0.25 + 0.05, mBronze); // bronze doors
    const nx = opts.frontCols || 6, nz = opts.sideCols || 9;
    for (let k = 0; k < nx; k++) {
      const cx = -w / 2 + 1.5 + (k * (w - 3)) / (nx - 1);
      addCol(t, cx, podH, d / 2 - 1.0, opts.colR || 0.85, colH, mMarble);
      if (opts.rearCols !== false) addCol(t, cx, podH, -d / 2 + 1.0, opts.colR || 0.85, colH, mMarble);
    }
    for (let k = 1; k < nz - 1; k++) {
      const cz = -d / 2 + 1.0 + (k * (d - 2)) / (nz - 1);
      addCol(t, -w / 2 + 1.5, podH, cz, opts.colR || 0.85, colH, mMarble);
      addCol(t, w / 2 - 1.5, podH, cz, opts.colR || 0.85, colH, mMarble);
    }
    addBox(t, w + 2, 2.0, d + 2, 0, podH + colH + 1.0, 0, mTrim); // entablature
    addPediment(t, w + 2, 4.6, 1.6, 0, podH + colH + 2.0, d / 2 + 0.2, mTrim);
    addPediment(t, w + 2, 4.6, 1.6, 0, podH + colH + 2.0, -d / 2 - 0.2, mTrim);
    // pediment sculpture band (gold)
    addBox(t, w * 0.5, 0.5, 0.3, 0, podH + colH + 3.2, d / 2 + 1.1, mGold);
    addGableRoof(t, d + 3, 5.0, w + 3, 0, podH + colH + 2.0, 0);
    const roof = t.children[t.children.length - 1];
    roof.rotation.y = 0; // ridge along z (front-back)
    // acroteria
    for (const [ax, az] of [[0, d / 2 + 0.2], [-w / 2 - 0.6, d / 2 + 0.2], [w / 2 + 0.6, d / 2 + 0.2]]) {
      const ac = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.2, 8), mGold);
      ac.position.set(ax, podH + colH + 2.0 + (ax === 0 ? 5.6 : 0.9), az); t.add(ac);
    }
    group.add(t);
    return t;
  }
  // Temple of Cybele (facing south onto the forum)
  addTemple(CYX, FY, CYZ, 30, 52, 13, Math.PI, { frontCols: 6, sideCols: 10 });
  makeLabel(group, 'TEMPLE OF CYBELE', CYX, FY + 36, CYZ, 1.0);

  // Imperial Governor's Palace (Palatium): peristyle residence with audience hall
  {
    const p = new THREE.Group();
    p.position.set(PAX, FY, PAZ);
    addBox(p, 170, 1.2, 120, 0, 0.6, 0, mTrim);
    // outer wings
    addBox(p, 170, 12, 16, 0, 7.2, -52, mPlaster);
    addBox(p, 170, 12, 16, 0, 7.2, 52, mPlaster);
    addBox(p, 16, 12, 90, -77, 7.2, 0, mPlaster);
    addBox(p, 16, 12, 90, 77, 7.2, 0, mPlasterRed);
    for (const sz of [-52, 52]) addGableRoof(p, 172, 4.2, 18, 0, 13.2, sz);
    for (const sx of [-77, 77]) { const r = addGableRoof(p, 92, 4.2, 18, sx, 13.2, 0); r.rotation.y = Math.PI / 2; }
    // peristyle garden court with pool
    const garden = new THREE.Mesh(new THREE.PlaneGeometry(120, 70), mLawn);
    garden.rotation.x = -Math.PI / 2; garden.position.y = 1.32; p.add(garden);
    addBox(p, 50, 0.5, 18, 0, 1.35, 0, mTrim);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(47, 15), mWater);
    pool.rotation.x = -Math.PI / 2; pool.position.y = 1.66; p.add(pool);
    for (let k = -7; k <= 7; k++) { addCol(p, k * 8, 1.2, -36, 0.55, 7.5, mMarble); addCol(p, k * 8, 1.2, 36, 0.55, 7.5, mMarble); }
    for (let k = -4; k <= 4; k++) { addCol(p, -60, 1.2, k * 8, 0.55, 7.5, mMarble); addCol(p, 60, 1.2, k * 8, 0.55, 7.5, mMarble); }
    for (const sz of [-36, 36]) addBox(p, 124, 1.4, 3, 0, 9.4, sz, mTrim);
    for (const sx of [-60, 60]) addBox(p, 3, 1.4, 76, sx, 9.4, 0, mTrim);
    // audience hall (north wing centre) with apse and gilded pediment
    addBox(p, 44, 20, 30, 0, 11.2, -52, mLimestone);
    const apse = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 18, 24, 1, false, Math.PI, Math.PI), mLimestone);
    apse.position.set(0, 10.2, -67); p.add(apse);
    addPediment(p, 46, 6, 2, 0, 21.2, -36.5, mTrim);
    for (let k = -2; k <= 2; k++) addCol(p, k * 8, 1.2, -33, 0.8, 16, mMarble);
    // navy & gold standards at the palace gate (south)
    for (const sx of [-12, 12]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 14, 8), mBronze); pole.position.set(sx, 8.2, 64); p.add(pole);
      const ban = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 6.2), new THREE.MeshStandardMaterial({ map: makeBannerTex('SPQR'), side: THREE.DoubleSide, roughness: 0.8 }));
      ban.position.set(sx + 1.8, 11.4, 64); p.add(ban); animated.banners.push(ban);
    }
    group.add(p);
    makeLabel(group, "IMPERIAL GOVERNOR'S PALACE · PALATIVM", PAX, FY + 42, PAZ, 1.1, 'rgba(19,41,75,0.92)', '#f5d77a');
  }

  // Imperial Mint of Lugdunum (south Fourvière slope terrace)
  {
    const my = hillTopAt(MTX, MTZ);
    const m = new THREE.Group();
    m.position.set(MTX, my, MTZ);
    addBox(m, 80, 1.0, 56, 0, 0.5, 0, mTrim);
    addBox(m, 70, 11, 44, 0, 6.5, 0, mLimestone);
    addGableRoof(m, 74, 5.5, 48, 0, 12.0, 0);
    for (let k = -3; k <= 3; k++) addCol(m, k * 8.5, 1.0, 25, 0.6, 9.5, mMarble);
    addBox(m, 62, 1.4, 4, 0, 11.2, 25, mTrim);
    addPediment(m, 30, 3.6, 1.4, 0, 11.9, 27.2, mTrim);
    // chimneys of the mint furnaces
    for (const sx of [-22, 22]) { const ch = new THREE.Mesh(new THREE.BoxGeometry(3, 7, 3), mPlasterRed); ch.position.set(sx, 16.5, -8); m.add(ch); }
    group.add(m);
    makeLabel(group, 'IMPERIAL MINT OF LVGDVNVM', MTX, my + 30, MTZ, 0.95);
  }

  // ==========================================================================
  // 4. GRAND ANCIENT THEATRE OF FOURVIÈRE & ODEON (EAST SLOPE)
  // ==========================================================================
  // Cavea built from stepped ring sectors opening toward +x (east, toward the Saône).
  function addTheatre(cx, baseY, cz, rOrch, tiers, tierH, tierD, opts = {}) {
    const t = new THREE.Group();
    t.position.set(cx, baseY, cz);
    const seatMat = opts.seatMat || mMarble;
    // orchestra floor
    const orch = new THREE.Mesh(new THREE.CircleGeometry(rOrch, 48, -Math.PI / 2, Math.PI), opts.floorMat || mMarbleFloor);
    orch.rotation.x = -Math.PI / 2; orch.position.y = 0.30; t.add(orch);
    const orchFront = new THREE.Mesh(new THREE.CircleGeometry(rOrch + tiers * tierD + 2, 48), mPaving);
    orchFront.rotation.x = -Math.PI / 2; orchFront.position.y = 0.16; t.add(orchFront);
    // seating tiers: annular ring sectors on the west half (opens east to the Saône), each with a riser wall
    for (let k = 0; k < tiers; k++) {
      const r0 = rOrch + k * tierD, r1 = r0 + tierD;
      const h = (k + 1) * tierH;
      const tread = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 56, 1, Math.PI / 2, Math.PI), k % 3 === 2 ? mTrim : seatMat);
      tread.rotation.x = -Math.PI / 2; tread.position.y = h; tread.receiveShadow = true;
      t.add(tread);
      const riser = new THREE.Mesh(new THREE.CylinderGeometry(r0 + 0.02, r0 + 0.02, tierH, 56, 1, true, Math.PI / 2, Math.PI), seatMat);
      riser.material = seatMat; riser.position.y = h - tierH / 2; riser.castShadow = true;
      t.add(riser);
    }
    {
      // solid curved back below the top rim
      const rO = rOrch + tiers * tierD;
      const back = new THREE.Mesh(new THREE.CylinderGeometry(rO, rO, tiers * tierH, 56, 1, true, Math.PI / 2, Math.PI), mAshlarBig);
      back.position.y = tiers * tierH / 2; t.add(back);
      // close the two straight ends of the semicircle with limestone walls (analemmata radial ends)
      for (const sz of [-1, 1]) {
        const g = new THREE.Shape();
        g.moveTo(rOrch, 0); g.lineTo(rO, 0); g.lineTo(rO, tiers * tierH + 0.6);
        for (let k = tiers - 1; k >= 0; k--) { const rr = rOrch + k * tierD; g.lineTo(rr + tierD, (k + 1) * tierH); g.lineTo(rr, (k + 1) * tierH); }
        g.lineTo(rOrch, 0);
        const em = new THREE.Mesh(new THREE.ShapeGeometry(g), mLimestone);
        em.material = mLimestone.clone(); em.material.side = THREE.DoubleSide;
        em.rotation.y = sz < 0 ? 0 : Math.PI; // shape x -> radial
        if (sz < 0) { em.rotation.y = Math.PI / 2; } else { em.rotation.y = -Math.PI / 2; }
        t.add(em);
      }
    }
    const rOuter = rOrch + tiers * tierD;
    const topH = tiers * tierH;
    // outer curved facade with arched openings (arcade)
    const facade = new THREE.Mesh(new THREE.CylinderGeometry(rOuter + 2.2, rOuter + 2.6, topH + 3.5, 56, 1, true, Math.PI / 2, Math.PI), mAshlarBig);
    facade.position.y = (topH + 3.5) / 2; t.add(facade);
    const nA = Math.round((Math.PI * rOuter) / 9);
    for (let k = 0; k <= nA; k++) {
      const a = Math.PI / 2 + (k / nA) * Math.PI;
      const ax = Math.cos(a) * (rOuter + 2.9), az = Math.sin(a) * (rOuter + 2.9);
      addArchRing(t, 2.6, 0.45, ax, topH * 0.42, az, -a + Math.PI / 2, mTrim);
    }
    // radial stair aisles (cunei) marked with lighter strips
    for (let s = 1; s < (opts.cunei || 6); s++) {
      const a = Math.PI / 2 + (s / (opts.cunei || 6)) * Math.PI;
      for (let k = 0; k < tiers; k++) {
        const r = rOrch + k * tierD + tierD / 2;
        const st = addBox(t, tierD + 0.1, 0.25, 1.4, Math.cos(a) * r, (k + 1) * tierH + 0.12, Math.sin(a) * r, mTrim);
        st.rotation.y = -a;
      }
    }
    // side walls closing the cavea ends (analemmata)
    // stage (pulpitum) on the east side
    const stageD = opts.stageD || 12;
    addBox(t, stageD, 1.6, rOrch * 2 + 2, rOrch * 0.15 + stageD / 2 - 2, 0.8, 0, mMarble);
    // scaenae frons: richly columned two/three-storey stage wall
    const sfX = rOrch * 0.15 + stageD + 1.5;
    const sfW = rOrch * 2 + tiers * tierD * 1.2;
    const storeys = opts.storeys || 2;
    const stH = colH => colH;
    addBox(t, 5, storeys * 8.5 + 3, sfW, sfX + 2.5, (storeys * 8.5 + 3) / 2, 0, mLimestone);
    for (let s = 0; s < storeys; s++) {
      const y0 = 1.6 + s * 8.5;
      const ncol = opts.sfCols || 12;
      const mats = [mMarble, mGranitePink, mGranite];
      for (let k = 0; k <= ncol; k++) {
        const zz = -sfW / 2 + 2 + (k * (sfW - 4)) / ncol;
        const proj = (k % (ncol / 2) === 0) ? 2.2 : 1.2;
        addCol(t, sfX - proj, y0, zz, 0.62 - s * 0.06, 7.4 - s * 0.6, mats[s % 3]);
        if (k % (ncol / 2) === 0) addBox(t, 3.4, 7.4 - s * 0.6, 3.2, sfX - 0.2, y0 + (7.4 - s * 0.6) / 2, zz, mLimestone);
      }
      addBox(t, 4.2, 1.3, sfW + 1.5, sfX - 1.4, y0 + 7.6 - s * 0.6, 0, mTrim);
    }
    // central and side door niches
    for (const zz of [0, -sfW * 0.3, sfW * 0.3]) addBox(t, 0.4, 6.4, zz === 0 ? 6 : 4.4, sfX - 0.1, 4.8, zz, mBronze);
    // crowning cornice with gold frieze
    addBox(t, 6, 1.6, sfW + 3, sfX + 2, storeys * 8.5 + 3.6, 0, mTrim);
    addBox(t, 0.4, 0.8, sfW + 3.2, sfX - 1.2, storeys * 8.5 + 3.6, 0, mGold);
    // side halls (basilicae) flanking the stage
    for (const s of [-1, 1]) {
      addBox(t, stageD + 8, topH * 0.8, 14, sfX - stageD / 2 - 2, topH * 0.4, s * (sfW / 2 + 7), mLimestone);
      addGableRoof(t, stageD + 9, 3.5, 15, sfX - stageD / 2 - 2, topH * 0.8, s * (sfW / 2 + 7));
    }
    group.add(t);
    return { group: t, rOuter, topH };
  }
  const theatreBase = HILL_TOP + 0.2; // on the Fourvière plateau edge, above the hill surface
  const theatre = addTheatre(THX, theatreBase, THZ, 22, 22, 0.95, 1.55, { storeys: 3, sfCols: 12, cunei: 7, stageD: 13 });
  makeLabel(group, 'GRAND ANCIENT THEATRE OF FOURVIÈRE · 10,000 SEATS', THX - 20, theatreBase + 46, THZ, 1.2, 'rgba(19,41,75,0.92)', '#f5d77a');
  const odeon = addTheatre(ODX, theatreBase, ODZ, 13, 13, 0.85, 1.45, { storeys: 2, sfCols: 8, cunei: 5, stageD: 9, floorMat: mMarbleFloor });
  makeLabel(group, 'ODEON OF LVGDVNVM · MARBLE-FLOORED', ODX - 14, theatreBase + 32, ODZ, 0.95);

  // Terrace linking theatres to the plateau (steps up the slope west of the cavea)
  {
    const topWest = -70;
    for (let s = 0; s < 14; s++) {
      const x = topWest - s * 5.5;
      const yTop = FY - (FY - (theatreBase + theatre.topH)) * (s / 14);
      addBox(group, 5.6, 0.8, 46, x, Math.max(hillTopAt(x, THZ + 50), yTop) - 0.4 + 0.4, THZ + 52, mTrim);
    }
  }

  // ==========================================================================
  // 5. SANCTUARY OF THE THREE GAULS & AMPHITHEATRE (CONDATE / CROIX-ROUSSE)
  // ==========================================================================
  const SY = CR_TOP;
  // Sanctuary precinct with colonnaded enclosure
  {
    const s = new THREE.Group();
    s.position.set(SAX, SY, SAZ);
    const court = new THREE.Mesh(new THREE.PlaneGeometry(190, 170), mPaving);
    court.rotation.x = -Math.PI / 2; court.position.y = 0.22; s.add(court);
    groundMeshes.push(court);
    // precinct colonnades (north, west, south), east opens toward the amphitheatre
    const colH = 8.5;
    for (let k = 0; k <= 20; k++) {
      const xx = -90 + k * 9;
      addCol(s, xx, 0.3, -80, 0.55, colH, mMarble);
      addCol(s, xx, 0.3, 80, 0.55, colH, mMarble);
    }
    for (let k = 1; k < 18; k++) addCol(s, -90, 0.3, -80 + k * 8.9, 0.55, colH, mMarble);
    for (const zz of [-80, 80]) { addBox(s, 186, 1.6, 3.2, 0, colH + 1.1, zz, mTrim); addGableRoof(s, 188, 2.6, 8, 0, colH + 1.9, zz); }
    addBox(s, 3.2, 1.6, 164, -90, colH + 1.1, 0, mTrim);
    // Federal Altar of Rome and Augustus
    addBox(s, 34, 2.2, 22, 0, 1.1, 0, mMarble);
    addBox(s, 30, 6.5, 18, 0, 5.45, 0, mMarble);
    addBox(s, 32, 1.2, 20, 0, 9.3, 0, mTrim);
    const insc = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.2), new THREE.MeshStandardMaterial({ map: makeAltarInscriptionTex(), roughness: 0.4, metalness: 0.7 }));
    insc.position.set(0, 5.6, 9.05); s.add(insc);
    const insc2 = insc.clone(); insc2.position.z = -9.05; insc2.rotation.y = Math.PI; s.add(insc2);
    // altar fire bowls
    for (const sx of [-10, 10]) {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.0, 1.4, 16), mBronze); bowl.position.set(sx, 10.6, 0); s.add(bowl);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 10), mFlame); fl.position.set(sx, 12.8, 0); s.add(fl); animated.flames.push(fl);
    }
    // Twin colossal granite columns topped with gilded Winged Victories
    for (const sx of [-34, 34]) {
      const c = new THREE.Group();
      c.position.set(sx, 0, 0);
      addBox(c, 9, 3.2, 9, 0, 1.6, 0, mMarble);
      addBox(c, 7, 2.2, 7, 0, 4.3, 0, mTrim);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.85, 30, 24), mGranite);
      shaft.position.y = 5.4 + 15; shaft.castShadow = true; c.add(shaft);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.7, 2.2, 24), mGold); cap.position.y = 36.5; c.add(cap);
      addBox(c, 4.6, 1.0, 4.6, 0, 38.1, 0, mGold);
      // Winged Victory
      const v = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.0, 4.6, 12), mGold); body.position.y = 2.3; v.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), mGold); head.position.y = 5.1; v.add(head);
      for (const w of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.2, 1.8), mGold);
        wing.position.set(w * 1.1, 3.6, -0.8); wing.rotation.z = w * 0.55; wing.rotation.x = -0.35; v.add(wing);
      }
      const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.14, 8, 18), mGold); wreath.position.set(0.9, 4.2, 0.6); v.add(wreath);
      v.position.y = 38.6; v.scale.setScalar(1.7); v.rotation.y = Math.PI / 2 * (sx < 0 ? 1 : -1) * 0 + 0;
      c.add(v);
      s.add(c);
    }
    group.add(s);
    makeLabel(group, 'SANCTUARY OF THE THREE GAULS · FEDERAL ALTAR OF ROME & AVGVSTVS', SAX, SY + 62, SAZ, 1.2, 'rgba(19,41,75,0.92)', '#f5d77a');
    makeLabel(group, 'LX CIVITATES GALLIAE · 60 GALLIC TRIBES', SAX, SY + 53, SAZ, 0.85);
  }

  // Amphitheatre of the Three Gauls: elliptical travertine amphitheatre
  {
    const a = new THREE.Group();
    a.position.set(AMX, SY, AMZ);
    a.rotation.y = 0.5;
    const RXA = 70, RZA = 52;
    const arena = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: 0xc9a873, roughness: 0.95 }));
    arena.rotation.x = -Math.PI / 2; arena.scale.set(RXA * 0.56, RZA * 0.56, 1); arena.position.y = 0.24; a.add(arena);
    const tiers = 16, tH = 0.95, tD = 1.7;
    // stepped elliptical cavea bowl (lathe profile), hollow arena in the middle
    {
      const prof = [new THREE.Vector2(RXA * 0.58, 0)];
      for (let k = 0; k < tiers; k++) {
        const r0 = RXA * 0.58 + k * tD, r1 = r0 + tD;
        prof.push(new THREE.Vector2(r0, (k + 1) * tH));
        prof.push(new THREE.Vector2(r1, (k + 1) * tH));
      }
      prof.push(new THREE.Vector2(RXA * 0.58 + tiers * tD, 0));
      const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 80), mTravertine);
      bowl.scale.set(1, 1, RZA / RXA); bowl.castShadow = true; bowl.receiveShadow = true;
      a.add(bowl);
      // marble seat surfaces on each tier
      for (let k = 0; k < tiers; k++) {
        const r0 = RXA * 0.58 + k * tD;
        const band = new THREE.Mesh(new THREE.RingGeometry(r0 + 0.05, r0 + tD - 0.05, 80), k % 4 === 3 ? mTrim : mMarble);
        band.rotation.x = -Math.PI / 2; band.scale.set(1, RZA / RXA, 1);
        band.position.y = (k + 1) * tH + 0.04; a.add(band);
      }
    }
    const topH = tiers * tH;
    const outerF = 0.58 + (tiers * tD) / RXA;
    // podium wall around the arena
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(RXA * 0.58, RXA * 0.58, 3.2, 72, 1, true), mLimestone);
    podium.scale.set(1, 1, RZA / RXA); podium.position.y = 1.6; a.add(podium);
    // outer elliptical facade: three tiers of arches
    const facade = new THREE.Mesh(new THREE.CylinderGeometry(RXA * outerF + 2.5, RXA * outerF + 3.0, topH + 4, 72, 1, true), mTravertine);
    facade.scale.set(1, 1, RZA / RXA); facade.position.y = (topH + 4) / 2; a.add(facade);
    const nA = 40;
    for (let k = 0; k < nA; k++) {
      const ang = (k / nA) * Math.PI * 2;
      const rr = RXA * outerF + 3.2;
      const ax = Math.cos(ang) * rr, az = Math.sin(ang) * rr * (RZA / RXA);
      const face = Math.atan2(Math.cos(ang) * (RZA / RXA), Math.sin(ang)) ; // tangent alignment
      for (const yy of [3.6, 9.4]) addArchRing(a, 2.4, 0.42, ax, yy, az, -face + Math.PI / 2, mTrim);
    }
    // crowning cornice + mast sockets for the velarium
    const cornice = new THREE.Mesh(new THREE.TorusGeometry(RXA * outerF + 3.0, 0.9, 8, 72), mTrim);
    cornice.rotation.x = Math.PI / 2; cornice.scale.set(1, RZA / RXA, 1); cornice.position.y = topH + 4; a.add(cornice);
    for (let k = 0; k < 36; k++) {
      const ang = (k / 36) * Math.PI * 2;
      const rr = RXA * outerF + 3.0;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 6, 6), mTrunk);
      mast.position.set(Math.cos(ang) * rr, topH + 7, Math.sin(ang) * rr * (RZA / RXA)); a.add(mast);
    }
    // crimson velarium canopy partially drawn over the cavea
    const vel = new THREE.Mesh(new THREE.RingGeometry(RXA * 0.74, RXA * outerF + 2.5, 72, 1, Math.PI * 0.15, Math.PI * 1.2), mAwning);
    vel.rotation.x = -Math.PI / 2; vel.scale.set(1, RZA / RXA, 1); vel.position.y = topH + 9.6; a.add(vel);
    // entrance arches on the long axis
    for (const s of [-1, 1]) addBox(a, 10, 9, 12, s * (RXA * outerF + 6), 4.5, 0, mLimestone);
    group.add(a);
    makeLabel(group, 'AMPHITHEATRE OF THE THREE GAULS', AMX, SY + 44, AMZ, 1.15, 'rgba(19,41,75,0.92)', '#f5d77a');
  }

  // ==========================================================================
  // 6. GIER AQUEDUCT: ARCADES + SYPHON BRIDGE ONTO FOURVIÈRE HILL
  // ==========================================================================
  {
    const aq = new THREE.Group();
    // route from the western edge, climbing toward the hill, ending at the reservoir
    const route = densify([[-5000, -260], [-4400, -230], [-3800, -190], [-3200, -150], [-2600, -110], [-2000, -70], [-1500, -30], [-1100, 0], [CWX, CWZ]], 1e9);
    const pts = densify(route, 12);
    const specH = 21.5; // specus (channel) floor height
    const pierEvery = 9.0;
    let dist = 0;
    const pierGeo = new THREE.BoxGeometry(3.2, 1, 4.4);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const groundY = Math.max(hillTopAt(b[0], b[1]), 0);
      const top = Math.max(specH, groundY + 4.5);
      // continuous channel + capping
      const ch = addBox(aq, segL + 0.2, 2.6, 3.4, (a[0] + b[0]) / 2, top - 1.3, (a[1] + b[1]) / 2, mLimestone);
      ch.rotation.y = -ang;
      const waterTop = new THREE.Mesh(new THREE.BoxGeometry(segL + 0.2, 0.25, 1.8), mWater);
      waterTop.position.set((a[0] + b[0]) / 2, top - 0.1, (a[1] + b[1]) / 2); waterTop.rotation.y = -ang; aq.add(waterTop);
      // piers + arches
      const before = dist;
      dist += segL;
      const kStart = Math.ceil(before / pierEvery), kEnd = Math.floor(dist / pierEvery);
      for (let k = kStart; k <= kEnd; k++) {
        const t = (k * pierEvery - before) / segL;
        const px = a[0] + (b[0] - a[0]) * t, pz = a[1] + (b[1] - a[1]) * t;
        const gy = Math.max(hillTopAt(px, pz), 0);
        const pierH = top - 2.6 - gy;
        if (pierH < 1.5) continue;
        const pier = new THREE.Mesh(pierGeo, mAshlarBig);
        pier.scale.y = pierH; pier.position.set(px, gy + pierH / 2, pz); pier.rotation.y = -ang; pier.castShadow = true; aq.add(pier);
        // arch between this pier and previous (upper tier), plus lower tier when tall
        const mx = px - Math.cos(ang) * pierEvery / 2, mz = pz - Math.sin(ang) * pierEvery / 2;
        addArchRing(aq, pierEvery / 2 - 1.6, 0.75, mx, top - 2.6 - (pierEvery / 2 - 1.6) - 0.4, mz, -ang + Math.PI / 2, mTrim);
        if (pierH > 13) {
          const lower = new THREE.Mesh(pierGeo, mAshlarBig);
          lower.scale.set(1.35, 1, 1.2); lower.scale.y = pierH * 0.45; lower.position.set(px, gy + pierH * 0.225, pz); lower.rotation.y = -ang; aq.add(lower);
        }
      }
    }
    group.add(aq);
    // Syphon header tank at the west approach and receiving reservoir on Fourvière
    const hxp = -1500, hzp = -30;
    addBox(group, 16, specH + 6, 16, hxp, (specH + 6) / 2, hzp, mAshlarBig);
    addBox(group, 18, 1.4, 18, hxp, specH + 6.7, hzp, mTrim);
    makeLabel(group, 'GIER AQUEDUCT · SYPHON HEADER TANK', hxp, specH + 18, hzp, 0.9);
    const ry = hillTopAt(CWX, CWZ);
    addBox(group, 44, 7, 34, CWX, ry + 3.5, CWZ, mAshlarBig);
    const res = new THREE.Mesh(new THREE.PlaneGeometry(38, 28), mWater);
    res.rotation.x = -Math.PI / 2; res.position.set(CWX, ry + 7.12, CWZ); group.add(res);
    for (const [cx, cz] of [[-20, -15], [20, -15], [-20, 15], [20, 15]]) addCol(group, CWX + cx, ry + 7, CWZ + cz, 0.6, 6, mMarble);
    makeLabel(group, 'GIER AQUEDVCT · FOURVIÈRE RESERVOIR (CASTELLVM)', CWX, ry + 26, CWZ, 1.0, 'rgba(19,41,75,0.92)', '#f5d77a');
  }

  // ==========================================================================
  // 7. ROMAN CITY GRID: CARDO & DECUMANUS, INSULAE, VILLAS, TREES
  // ==========================================================================
  // Street grid on the Presqu'île (between the rivers) and Condate
  const streetSegs = [];
  function addStreet(x0, z0, x1, z1, w = 9) {
    const pts = densify([[x0, z0], [x1, z1]], 30);
    group.add(makeRibbon(pts, w / 2 + 1.6, 0.70, mTrim));
    group.add(makeRibbon(pts, w / 2, 0.80, mStreet));
    streetSegs.push([x0, z0, x1, z1, w]);
  }
  // Cardines (N–S) and decumani (E–W) across the Presqu'île peninsula
  for (const cx of [1000, 1130, 1260, 1390]) addStreet(cx, -1300, cx + 0, 1500, 10);
  for (const dz of [-1150, -950, -750, -550, -350, -150, 50, 250, 450, 1050, 1250, 1450]) addStreet(960, dz, 1560, dz, 9);
  addStreet(900, -1320, 1500, -1320, 9);
  // Fourvière plateau streets
  for (const pts of [[[FOX - 180, -330], [FOX - 180, 380]], [[FOX + 40, -330], [FOX + 40, 330]]]) {
    const d = densify(pts, 30);
    group.add(makeRibbon(d, 6, FY + 0.18, mTrim));
    group.add(makeRibbon(d, 5, FY + 0.28, mStreet));
  }
  {
    const d = densify([[FOX - 190, FOZ], [FOX + 60, FOZ]], 30);
    group.add(makeRibbon(d, 6, FY + 0.18, mTrim));
    group.add(makeRibbon(d, 5, FY + 0.28, mStreet));
  }

  // Insulae (Roman apartment blocks) with terracotta roofs, instanced
  const insulae = [];
  function clearOfLandmarks(x, z) {
    if (Math.hypot(x - SAX, z - SAZ) < 150) return false;
    if (Math.hypot((x - AMX) / 1.2, z - AMZ) < 120) return false;
    if (Math.abs(x - TPX) < 210 && Math.abs(z - TPZ) < 90) return false;
    for (const b of bridges) if (Math.hypot(x - b.x, z - b.z) < 40) return false;
    if (nearestOnLine(saone, x, z).d < SAONE_HALF + 44) return false;
    if (nearestOnLine(rhone, x, z).d < RHONE_HALF + 46) return false;
    return true;
  }
  for (let cx = 1000; cx < 1390; cx += 130) {
    for (let z = -1240; z < 1460; z += 100) {
      if (z > 560 && z < 960) continue; // terminus district
      for (const [ox, oz] of [[32, 50], [98, 50]]) {
        const x = cx + ox + (rand(cx + z + ox) - 0.5) * 8, zz = z + oz + (rand(z * 3 + ox) - 0.5) * 10;
        if (!clearOfLandmarks(x, zz)) continue;
        if (rand(x * 0.37 + zz * 0.71) < 0.18) continue;
        insulae.push([x, zz, 34 + rand(x + zz) * 14, 26 + rand(x - zz) * 10, 8 + Math.floor(rand(x * zz) * 3) * 3.2, rand(x * 7 + zz)]);
      }
    }
  }
  // East bank of the Rhône: riverside villas quarter
  for (let z = -1200; z < 1600; z += 120) {
    const n = nearestOnLine(rhone, 2200, z);
    const x = n.x + RHONE_HALF + 80 + rand(z) * 30;
    if (!clearOfLandmarks(x, z + 40)) continue;
    insulae.push([x, z + 40, 30 + rand(z * 1.3) * 10, 24, 7.5, rand(z * 5)]);
  }
  {
    const n = insulae.length;
    const wallGeo = new THREE.BoxGeometry(1, 1, 1);
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-0.5, 0); roofShape.lineTo(0.5, 0); roofShape.lineTo(0, 1); roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 1, bevelEnabled: false });
    roofGeo.translate(0, 0, -0.5); roofGeo.rotateY(Math.PI / 2);
    const walls = new THREE.InstancedMesh(wallGeo, mPlaster, n);
    const wallsRed = new THREE.InstancedMesh(wallGeo, mPlasterRed, n);
    const roofs = new THREE.InstancedMesh(roofGeo, mTerracotta, n);
    const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const [x, z, w, dd, h, r] = insulae[i];
      d.position.set(x, h / 2 + 0.3, z); d.scale.set(w, h, dd); d.rotation.set(0, 0, 0); d.updateMatrix();
      walls.setMatrixAt(i, d.matrix);
      d.position.set(x, h * 0.18 + 0.3, z); d.scale.set(w + 0.3, h * 0.36, dd + 0.3); d.updateMatrix();
      wallsRed.setMatrixAt(i, d.matrix);
      d.position.set(x, h + 0.3, z); d.scale.set(w + 2.4, 3.6 + r * 1.5, dd + 2.4); d.updateMatrix();
      roofs.setMatrixAt(i, d.matrix);
    }
    walls.castShadow = roofs.castShadow = true;
    group.add(walls, wallsRed, roofs);
  }

  // Riverside domus / villas with peristyle gardens along the Saône east quay
  function addVilla(x, z, rotY, w = 34, d = 26) {
    const v = new THREE.Group();
    v.position.set(x, 0, z); v.rotation.y = rotY;
    addBox(v, w, 7.5, 8, 0, 3.75, -d / 2 + 4, mPlaster);
    addBox(v, 8, 7.5, d, -w / 2 + 4, 3.75, 0, mPlasterRed);
    addBox(v, 8, 7.5, d, w / 2 - 4, 3.75, 0, mPlaster);
    addGableRoof(v, w + 1.5, 3, 9.5, 0, 7.5, -d / 2 + 4);
    const garden = new THREE.Mesh(new THREE.PlaneGeometry(w - 18, d - 10), mLawn);
    garden.rotation.x = -Math.PI / 2; garden.position.set(0, 0.66, 3); v.add(garden);
    for (let k = -2; k <= 2; k++) addCol(v, k * ((w - 18) / 4), 0.3, d / 2 - 2, 0.35, 4.6, mMarble);
    group.add(v);
  }
  for (const [vx, vz] of [[930, -520], [900, -40], [820, 420], [700, 760], [560, 1120]]) {
    if (clearOfLandmarks(vx + 40, vz)) addVilla(vx + 60, vz, 0);
  }

  // Cypress & poplar avenues along the riverfronts and sanctuary approach
  {
    const trees = [];
    const plantAlong = (pts, kind, spacing, skip) => {
      let acc = 0;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let s = spacing - acc; s < L; s += spacing) {
          const t = s / L;
          const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
          if (skip && skip(x, z)) continue;
          trees.push([x, z, kind]);
        }
        acc = (acc + L) % spacing;
      }
    };
    const clearT = (x, z) => bridges.some(b => Math.hypot(x - b.x, z - b.z) < 34) || (Math.abs(x - TPX) < 210 && Math.abs(z - TPZ) < 90);
    for (const side of [-1, 1]) {
      plantAlong(offsetLine(saone, side * (SAONE_HALF + 40)), 'poplar', 26, clearT);
      plantAlong(offsetLine(rhone, side * (RHONE_HALF + 44)), 'poplar', 28, clearT);
    }
    // cypress rows flanking the sanctuary precinct & forum
    for (let k = -5; k <= 5; k++) { trees.push([SAX - 112, SAZ + k * 16, 'cypress']); trees.push([SAX + 112, SAZ + k * 16, 'cypress']); }
    for (let k = -6; k <= 6; k++) trees.push([FOX - 20 + k * 16, FOZ + 96, 'cypress']);
    const trunkGeo = new THREE.CylinderGeometry(0.3, 0.45, 3, 6);
    const cypGeo = new THREE.ConeGeometry(1.6, 11, 9);
    const popGeo = new THREE.ConeGeometry(2.6, 13, 9);
    const nC = trees.filter(t => t[2] === 'cypress').length, nP = trees.length - nC;
    const trunks = new THREE.InstancedMesh(trunkGeo, mTrunk, trees.length);
    const cyps = new THREE.InstancedMesh(cypGeo, mCypress, Math.max(1, nC));
    const pops = new THREE.InstancedMesh(popGeo, mPoplar, Math.max(1, nP));
    const d = new THREE.Object3D();
    let ic = 0, ip = 0;
    trees.forEach(([x, z, kind], i) => {
      const base = hillTopAt(x, z) > 0 ? hillTopAt(x, z) : crTopAt(x, z);
      const sc = 0.85 + rand(i * 3.7) * 0.35;
      d.position.set(x, base + 1.5 * sc, z); d.scale.set(sc, sc, sc); d.rotation.set(0, 0, 0); d.updateMatrix();
      trunks.setMatrixAt(i, d.matrix);
      if (kind === 'cypress') { d.position.set(x, base + 3 * sc + 5.5 * sc, z); d.scale.set(sc, sc, sc); d.updateMatrix(); cyps.setMatrixAt(ic++, d.matrix); }
      else { d.position.set(x, base + 3 * sc + 6.5 * sc, z); d.scale.set(sc * 0.8, sc * 1.25, sc * 0.8); d.updateMatrix(); pops.setMatrixAt(ip++, d.matrix); }
    });
    group.add(trunks, cyps, pops);
  }

  // ==========================================================================
  // 8. LVGDVNVM IMPERIAL RAIL TERMINUS (PRESQU'ÎLE) + EXPRESS TRAINS
  // ==========================================================================
  const trains = [];
  {
    const st = new THREE.Group();
    st.position.set(TPX, 0, TPZ);
    // Track corridor running north–south along the peninsula (toward the Rhône valley routes)
    const zA = -1900, zB = 2300;
    addBox(group, 64, 0.3, zB - zA, TPX, 0.40, (zA + zB) / 2, mStreet); // ballast (tier 0.55)
    const trackXs = [-22.5, -7.5, 7.5, 22.5];
    for (const tx of trackXs) for (const o of [-0.75, 0.75]) {
      addBox(group, 0.18, 0.16, zB - zA, TPX + tx + o, 0.64, (zA + zB) / 2, mSteel);
    }
    // Platforms (tier top 1.6)
    for (const px of [-15, 0, 15]) addBox(st, 7.2, 1.4, 340, px, 0.7, 0, mPaving);
    // Classical headhouse on the west side: colonnade, pediment, navy roof trim
    addBox(st, 26, 18, 300, -48, 9.0, 0, mLimestone);
    addBox(st, 28, 2.0, 304, -48, 19.0, 0, mTrim);
    addGableRoof(st, 306, 6.0, 30, -48, 20.0, 0);
    const hr = st.children[st.children.length - 1]; hr.rotation.y = Math.PI / 2;
    addBox(st, 0.8, 0.8, 306, -48, 26.4, 0, mGold);
    for (let k = -9; k <= 9; k++) addCol(st, -32.5, 0.4, k * 15.5, 0.85, 15.5, mMarble);
    addBox(st, 5, 1.6, 300, -32.5, 16.8, 0, mTrim);
    for (let k = -9; k <= 9; k++) addBox(st, 0.4, 7.5, 4.2, -34.8, 8.2, k * 15.5 + 7.5, mWindow);
    // central entrance portico facing west with pediment
    addBox(st, 10, 20, 44, -64, 10, 0, mLimestone);
    for (const pz of [-16, -8, 0, 8, 16]) addCol(st, -71, 0.4, pz, 0.95, 17, mMarble);
    const ped = addPediment(st, 46, 7, 2.2, -72.5, 18.4, 0, mTrim, Math.PI / 2);
    ped.rotation.y = Math.PI / 2;
    // colonnaded platform canopies (classical stone + terracotta)
    for (const px of [-15, 0, 15]) {
      for (let k = -8; k <= 8; k++) addCol(st, px, 1.4, k * 20, 0.4, 7.2, mMarble);
      addBox(st, 9, 0.8, 336, px, 9.0, 0, mTrim);
      const r = addGableRoof(st, 338, 2.4, 10, px, 9.4, 0); r.rotation.y = Math.PI / 2;
    }
    group.add(st);

    function makeHsrTrain(trackX, bodyHex = 0x13294b) {
      const tr = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.32, metalness: 0.38 });
      const cars = 8, L = 24, gap = 1.2;
      for (let k = 0; k < cars; k++) {
        const zc = -((cars - 1) * (L + gap)) / 2 + k * (L + gap);
        addBox(tr, 3.1, 3.6, L, trackX, 2.6, zc, bodyMat);
        addBox(tr, 3.16, 0.55, L * 0.99, trackX, 2.0, zc, mCrimson);
        addBox(tr, 3.16, 0.32, L * 0.99, trackX, 3.8, zc, mGold);
        addBox(tr, 3.18, 0.95, L * 0.92, trackX, 3.25, zc, mWindow);
        addBox(tr, 2.6, 0.45, L * 0.92, trackX, 4.6, zc, mTrim);
      }
      const endZ = ((cars - 1) * (L + gap)) / 2 + L / 2;
      for (const dir of [-1, 1]) {
        const nose = new THREE.Mesh(new THREE.ConeGeometry(1.75, 9.5, 14), bodyMat);
        nose.rotation.x = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        nose.position.set(trackX, 2.6, dir * (endZ + 4.5)); tr.add(nose);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 14), mGold);
        tip.rotation.x = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        tip.position.set(trackX, 2.6, dir * (endZ + 7.6)); tr.add(tip);
      }
      return tr;
    }
    // Docked expresses ready for boarding
    const dockedRome = makeHsrTrain(7.5);
    dockedRome.position.set(TPX, 0.55, TPZ + 20);
    group.add(dockedRome);
    const dockedMog = makeHsrTrain(-7.5, 0x1b355c);
    dockedMog.position.set(TPX, 0.55, TPZ - 30);
    group.add(dockedMog);
    // Animated expresses gliding through the terminus on the outer tracks
    const trainRhenania = new THREE.Group();
    trainRhenania.add(makeHsrTrain(-22.5));
    trainRhenania.position.set(TPX, 0.55, TPZ);
    group.add(trainRhenania);
    const trainRome = new THREE.Group();
    trainRome.add(makeHsrTrain(22.5, 0x172f55));
    trainRome.position.set(TPX, 0.55, TPZ);
    group.add(trainRome);
    trains.push({ obj: trainRhenania, speed: 52, phase: 0 }, { obj: trainRome, speed: -44, phase: 1500 });
    animated.trains = trains;

    makeLabel(group, 'LVGDVNVM IMPERIAL RAIL TERMINVS', TPX, 44, TPZ, 1.35, 'rgba(19,41,75,0.92)', '#f5d77a');
    makeLabel(group, 'Lugdunum ↔ Rome · Lugdunum ↔ Rhenania · Lugdunum ↔ Mogontiacum Express', TPX, 35, TPZ, 0.9);
  }

  // ==========================================================================
  // 9. IN-VR TRAVEL PORTALS (ALL CLICKS KEEP JOSH INSIDE VR)
  // ==========================================================================
  const addPortal = (target, title, sub, x, y, z, fx, fz) => {
    const p = makeVrPortal(target, title, sub, x, y, z, faceTo(x, z, fx, fz));
    group.add(p.group);
    portals.push(p.hitMesh);
  };
  // Terminus platforms
  addPortal('roma', 'Rome', 'Lugdunum ↔ Rome Imperial Express', TPX - 15, 1.6, TPZ - 120, TPX - 15, TPZ - 100);
  addPortal('rhenania', 'Rhenania', 'Lugdunum ↔ Rhenania Express', TPX, 1.6, TPZ - 120, TPX, TPZ - 100);
  addPortal('mogontiacum', 'Mogontiacum', 'Lugdunum ↔ Mogontiacum Express (Rhine)', TPX + 15, 1.6, TPZ - 120, TPX + 15, TPZ - 100);
  addPortal('danubia', 'Danubia', 'European Federal Capital', TPX + 15, 1.6, TPZ + 120, TPX + 15, TPZ + 100);
  addPortal('world', 'World Map', 'All Builds · Unified World Map', TPX - 15, 1.6, TPZ + 120, TPX - 15, TPZ + 100);
  // Forum Vetus portals (east side of the forum, facing the court)
  addPortal('roma', 'Rome', 'Imperial Capital · Express', FOX + 70, FY + 0.35, FOZ - 30, FOX, FOZ);
  addPortal('rhenania', 'Rhenania', 'via the Rhine corridor', FOX + 70, FY + 0.35, FOZ, FOX, FOZ);
  addPortal('mogontiacum', 'Mogontiacum', 'Capital of Germania Superior', FOX + 70, FY + 0.35, FOZ + 30, FOX, FOZ);

  // ==========================================================================
  // 10. LABELS FOR RIVERS & DISTRICTS
  // ==========================================================================
  makeLabel(group, 'FOURVIÈRE HILL ACROPOLIS · CAPVT GALLIARVM', FOX - 60, FY + 70, FOZ - 20, 1.4, 'rgba(19,41,75,0.92)', '#f5d77a');
  makeLabel(group, 'SAÔNE (ARAR)', 760, 16, -60, 1.0, 'rgba(20,70,80,0.88)', '#e6f6f8');
  makeLabel(group, 'RHÔNE (RHODANVS)', 1860, 16, -250, 1.0, 'rgba(20,70,80,0.88)', '#e6f6f8');
  makeLabel(group, 'RHÔNE & SAÔNE CONFLVENCE', 760, 20, 3850, 1.1, 'rgba(20,70,80,0.88)', '#e6f6f8');
  makeLabel(group, 'CONDATE · CROIX-ROUSSE', 960, SY + 80, -1320, 1.0);

  // ==========================================================================
  // 11. CAMERA PRESETS, WALKABLE XR SPOTS & ANIMATION TICK
  // ==========================================================================
  const views = {
    't-overview':  { p: [1500, 1150, 1900],  t: [-100, 20, -400] },
    't-theatre':   { p: [THX - 150, theatreBase + 62, THZ + 150], t: [THX + 45, theatreBase + 8, THZ + 30] },
    't-forum':     { p: [FOX + 150, FY + 55, FOZ + 120], t: [FOX - 40, FY + 8, FOZ - 20] },
    't-sanctuary': { p: [SAX + 150, SY + 120, SAZ + 300], t: [SAX + 70, SY + 14, SAZ - 20] },
    't-aqueduct':  { p: [-2150, 62, 260], t: [-2560, 20, -60] },
    't-terminus':  { p: [TPX + 150, 60, TPZ + 300], t: [TPX - 20, 10, TPZ] },
    't-rivers':    { p: [1250, 120, 1500], t: [600, 0, 200] },
    't-aerial':    { p: [0, 5200, 5600], t: [200, 0, -300] },
  };

  const xrSpots = [
    () => ({ x: FOX + 40, z: FOZ + 30, y: FY + 0.35, face: [FOX, FOZ], banner: 'LVGDVNVM · FORVM VETVS · FOURVIÈRE ACROPOLIS' }),
    () => ({ x: THX + 60, z: THZ, y: theatreBase + 0.3, face: [THX - 30, THZ], banner: 'GRAND ANCIENT THEATRE OF FOURVIÈRE' }),
    () => ({ x: ODX + 45, z: ODZ, y: theatreBase + 0.3, face: [ODX - 20, ODZ], banner: 'ODEON OF LVGDVNVM' }),
    () => ({ x: SAX + 60, z: SAZ + 30, y: SY + 0.3, face: [SAX, SAZ], banner: 'SANCTUARY OF THE THREE GAULS · FEDERAL ALTAR' }),
    () => ({ x: AMX - 10, z: AMZ + 100, y: SY + 0.3, face: [AMX, AMZ], banner: 'AMPHITHEATRE OF THE THREE GAULS' }),
    () => ({ x: TPX - 15, z: TPZ - 90, y: 1.6, face: [TPX - 15, TPZ - 120], banner: 'LVGDVNVM IMPERIAL RAIL TERMINVS · ROME · RHENANIA · MOGONTIACVM' }),
    () => ({ x: -2500, z: -100 + 40, y: 0.3, face: [-2500, -100], banner: 'GIER AQUEDUCT' }),
  ];

  const groundAt = (x, z) => {
    // Rail terminus platforms
    if (Math.abs(x - TPX) <= 19 && Math.abs(z - TPZ) <= 170) return 1.6;
    // Croix-Rousse sanctuary terrace
    const cr = crTopAt(x, z);
    if (cr > 0.2) return cr + 0.3;
    // Fourvière hill
    const fh = hillTopAt(x, z);
    // theatres: orchestra / stage level
    if (x > THX - 5 && x < THX + 75 && ((Math.abs(z - THZ) < 80) || (z > ODZ - 45 && z < ODZ + 45))) return Math.max(fh, theatreBase) + 0.3;
    if (fh > 0.2) return fh + 0.3;
    return 0.25;
  };

  function tick(t) {
    for (const tr of animated.trains) {
      const span = 3600;
      const cycle = ((((t * tr.speed + tr.phase) % (span * 2)) + span * 2) % (span * 2)) - span;
      tr.obj.position.z = TPZ + cycle;
    }
    for (let i = 0; i < animated.flames.length; i++) {
      const f = animated.flames[i];
      const s = 1 + Math.sin(t * 9 + i * 2.1) * 0.12;
      f.scale.set(s, 1 + Math.sin(t * 7 + i) * 0.18, s);
    }
    for (let i = 0; i < animated.banners.length; i++) animated.banners[i].rotation.y = Math.sin(t * 1.6 + i) * 0.18;
  }

  group.userData.trains = trains.map(t => t.obj);
  group.userData.landmarks = {
    theatre: [THX, THZ], odeon: [ODX, ODZ], forumVetus: [FOX, FOZ], templeOfCybele: [CYX, CYZ], palatium: [PAX, PAZ],
    sanctuary: [SAX, SAZ], amphitheatre: [AMX, AMZ], mint: [MTX, MTZ], terminus: [TPX, TPZ], gierReservoir: [CWX, CWZ],
  };
  return { group, groundMeshes, portals, xrSpots, views, groundAt, tick };
}
