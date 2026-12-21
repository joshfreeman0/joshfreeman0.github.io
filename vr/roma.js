import * as THREE from 'three';
import { GLTFLoader } from './lib/addons/loaders/GLTFLoader.js';
import { makeVrPortal } from './danubia.js?v=danubia3';

// Open-license model loader (CC BY 4.0 assets by vinish.dev, self-hosted in ./models/).
const gltfLoader = new GLTFLoader();
const loadGLB = (url) => gltfLoader.loadAsync(url).then((g) => g.scene);

// ============================================================================
// IMPERIAL ROMA (Classical Reconstruction · Connected to Danubia, Carthage & Lugdunum)
// True-geography reconstruction centered on the Roman Forum (0, 0) ≈ 41.8925° N, 12.4853° E
// Built on real 10 × 10 km ESRI World_Imagery satellite terrain centered at 41.8902° N, 12.4922° E.
// Local metres: +x = east, −z = north.
// ============================================================================

// True relative coordinates around Roman Forum (0, 0)
const SAT_X = 572, SAT_Z = 255;       // Satellite image center (41.8902° N, 12.4922° E = Colosseum)
const VESTA_X = 74.6, VESTA_Z = 89.6;   // Temple of Vesta (Aedes Vestae) — OSM 41.8916935 N, 12.4861983 E
const ATRIUM_X = 122.8, ATRIUM_Z = 135.9; // House of the Vestals (Atrium Vestae) — OSM footprint, shifted ~18 m east along its axis so its west wing clears the Temple of Vesta
// Long axis of the House follows the OSM footprint: 24.75° south of east, local +X toward the east tablinum (~104 m × 55 m footprint)
const ATRIUM_ROT = -24.75 * Math.PI / 180;
const PAL_X = 150, PAL_Z = 425;       // Imperial Palatine Palace plateau center
const CIRCUS_X = 35, CIRCUS_Z = 735;  // Circus Maximus valley center
const BATHS_X = 588, BATHS_Z = 1500;  // Baths of Caracalla (Thermae Antoninianae)
const COLO_X = 572, COLO_Z = 255;     // Colosseum (Flavian Amphitheatre)
const CONST_X = 448, CONST_Z = 311;   // Arch of Constantine
const PANT_X = -696, PANT_Z = -678;   // Pantheon (Campus Martius)
const CAP_X = -182, CAP_Z = -18;      // Capitoline Hill (Tabularium & Temple of Jupiter)
const TERM_X = 1384, TERM_Z = -933;   // Roma Termini Imperiale (HSR Terminus)
const TIBER_ISLAND_X = -638, TIBER_ISLAND_Z = 200;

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
        g.fillStyle = `rgb(${Math.min(255, Math.max(0, r0 + v)) | 0},${Math.min(255, Math.max(0, g0 + v)) | 0},${Math.min(255, Math.max(0, b0 + v)) | 0})`;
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

function makeOpusSectileTex() {
  return makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#ece3d0'; g.fillRect(0, 0, w, h);
    const step = 128;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        g.strokeStyle = '#b9a88e'; g.lineWidth = 4;
        g.strokeRect(x + 2, y + 2, step - 4, step - 4);
        const odd = ((x / step) + (y / step)) % 2 === 0;
        g.fillStyle = odd ? '#6e2836' : '#c99b43';
        if (odd) {
          g.beginPath();
          g.arc(x + step / 2, y + step / 2, step * 0.30, 0, Math.PI * 2);
          g.fill();
        } else {
          g.fillRect(x + step * 0.22, y + step * 0.22, step * 0.56, step * 0.56);
        }
      }
    }
  }, 6, 6, true);
}

function makeCofferedDomeTex() {
  return makeCanvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#dfd4be'; g.fillRect(0, 0, w, h);
    const cols = 28, rows = 5;
    const cw = w / cols, rh = (h * 0.72) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw, y = h * 0.16 + r * rh;
        g.fillStyle = '#c5b79c';
        g.fillRect(x + 3, y + 3, cw - 6, rh - 6);
        g.fillStyle = '#a8997d';
        g.fillRect(x + 7, y + 7, cw - 14, rh - 14);
        g.fillStyle = '#d4ad3c';
        g.beginPath();
        g.arc(x + cw / 2, y + rh / 2, Math.min(cw, rh) * 0.14, 0, Math.PI * 2);
        g.fill();
      }
    }
  }, 1, 1, true);
}

function makeLabel(group, text, x, y, z, size = 1, bg = 'rgba(72,18,24,0.92)', fg = '#f8e6b8') {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const fs = 40;
  g.font = 'bold ' + fs + 'px Georgia, serif';
  const w = Math.ceil(g.measureText(text).width + 46);
  c.width = w; c.height = fs + 28;
  g.font = 'bold ' + fs + 'px Georgia, serif';
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(2, 2, w - 4, c.height - 4, 14); g.fill();
  g.strokeStyle = '#d4ad3c'; g.lineWidth = 4; g.stroke();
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

export async function buildRoma() {
  const group = new THREE.Group();
  group.name = 'imperial-roma';
  const groundMeshes = [];
  const portals = [];
  const flames = [];

  // Load real 10 × 10 km ESRI World_Imagery satellite terrain centered on Colosseum / Forum / Palatine
  const satTex = await new Promise((res) => {
    const loader = new THREE.TextureLoader();
    loader.load('roma-terrain.jpg?v=roma1', (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      res(t);
    }, undefined, () => res(null));
  });

  // ==========================================================================
  // CLASSICAL ROMAN PBR MATERIALS (anti-z-fighting polygonOffset on flat layers)
  // ==========================================================================
  const travertinePBR = makeAshlarPBR('#eae0cb', '#c2b499', 8, 5, 4, 3);
  const brickPBR = makeAshlarPBR('#a95c42', '#cab8a2', 14, 7, 5, 4);
  const tilePBR = makeAshlarPBR('#b15437', '#7b3520', 12, 8, 4, 4);
  const opusTex = makeOpusSectileTex();
  const cofferTex = makeCofferedDomeTex();

  const mTravertine = new THREE.MeshStandardMaterial({ ...travertinePBR, roughness: 0.72, metalness: 0.03 });
  const mMarble = new THREE.MeshStandardMaterial({ color: 0xf6f2e8, roughness: 0.32, metalness: 0.05 });
  const mMarbleCream = new THREE.MeshStandardMaterial({ color: 0xe9e0cc, roughness: 0.45, metalness: 0.04 });
  const mTrim = new THREE.MeshStandardMaterial({ color: 0xded3bc, roughness: 0.65, metalness: 0.04 });
  const mBrick = new THREE.MeshStandardMaterial({ ...brickPBR, roughness: 0.84, metalness: 0.02 });
  const mTerracotta = new THREE.MeshStandardMaterial({ ...tilePBR, roughness: 0.78, metalness: 0.04 });
  const mPorphyry = new THREE.MeshStandardMaterial({ color: 0x682433, roughness: 0.36, metalness: 0.08 });
  const mGranite = new THREE.MeshStandardMaterial({ color: 0x9c7b6d, roughness: 0.48, metalness: 0.06 });
  const mGold = new THREE.MeshStandardMaterial({ color: 0xd8b140, roughness: 0.26, metalness: 0.84 });
  const mBronze = new THREE.MeshStandardMaterial({ color: 0x5c6f5e, roughness: 0.42, metalness: 0.68 });
  const mDarkBronze = new THREE.MeshStandardMaterial({ color: 0x4b3b2a, roughness: 0.38, metalness: 0.76 });
  const mCrimson = new THREE.MeshStandardMaterial({ color: 0x8f1d2c, roughness: 0.55, metalness: 0.08 });
  const mNavy = new THREE.MeshStandardMaterial({ color: 0x13294b, roughness: 0.45, metalness: 0.16 });
  const mSteel = new THREE.MeshStandardMaterial({ color: 0x7b8590, roughness: 0.38, metalness: 0.72 });
  const mGlass = new THREE.MeshStandardMaterial({ color: 0xa6c4d4, roughness: 0.16, metalness: 0.32, transparent: true, opacity: 0.36, side: THREE.DoubleSide });
  const mOpus = new THREE.MeshStandardMaterial({ map: opusTex, roughness: 0.38, metalness: 0.06, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mCoffer = new THREE.MeshStandardMaterial({ map: cofferTex, roughness: 0.68, metalness: 0.04, side: THREE.DoubleSide });

  // Flat surface materials with polygonOffset to eliminate mobile Safari z-fighting
  const mPaving = new THREE.MeshStandardMaterial({ color: 0xdcd3bf, roughness: 0.82, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mBasalt = new THREE.MeshStandardMaterial({ color: 0x5d5a54, roughness: 0.88, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mSand = new THREE.MeshStandardMaterial({ color: 0xdcc398, roughness: 0.92, metalness: 0.01, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mGarden = new THREE.MeshStandardMaterial({ color: 0x456b38, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mWater = new THREE.MeshStandardMaterial({ color: 0x246782, roughness: 0.14, metalness: 0.34, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mPoolWater = new THREE.MeshStandardMaterial({ color: 0x2c86a0, roughness: 0.12, metalness: 0.28, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const mFlameCore = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const mFlameOuter = new THREE.MeshBasicMaterial({ color: 0xff7b1a, transparent: true, opacity: 0.86 });
  const mTrunk = new THREE.MeshStandardMaterial({ color: 0x5a3f2b, roughness: 0.92 });
  const mCypress = new THREE.MeshStandardMaterial({ color: 0x244726, roughness: 0.88 });
  const mPine = new THREE.MeshStandardMaterial({ color: 0x355f31, roughness: 0.88 });

  const addBox = (parent, w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  const addCol = (parent, x, y, z, r, h, mat = mMarble, capMat = mTrim) => {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r, h, 14), mat);
    shaft.position.y = h / 2;
    const base = new THREE.Mesh(new THREE.BoxGeometry(r * 2.5, r * 0.75, r * 2.5), capMat);
    base.position.y = r * 0.375;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(r * 2.7, r * 0.85, r * 2.7), capMat);
    cap.position.y = h - r * 0.35;
    g.add(shaft, base, cap);
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };

  const addPediment = (parent, w, h, d, x, y, z, mat = mMarble) => {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0);
    shape.lineTo(w / 2, 0);
    shape.lineTo(0, h);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    geo.translate(0, 0, -d / 2);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // ==========================================================================
  // 1. REAL 10 × 10 KM SATELLITE TERRAIN + OUTER CAMPAGNA SKIRT
  // ==========================================================================
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(34000, 34000),
    new THREE.MeshStandardMaterial({ color: 0x5c6844, roughness: 0.96 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(SAT_X, -4.0, SAT_Z);
  group.add(outerGround);

  const satMat = satTex
    ? new THREE.MeshStandardMaterial({ map: satTex, roughness: 0.94, metalness: 0.02 })
    : new THREE.MeshStandardMaterial({ color: 0x6f7354, roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(10000, 10000), satMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(SAT_X, 0, SAT_Z);
  ground.receiveShadow = true;
  group.add(ground);
  groundMeshes.push(ground);

  // ==========================================================================
  // 2. TIBER RIVER, TIBER ISLAND & ROMAN STONE BRIDGES
  // ==========================================================================
  {
    const tiberPts = [
      [-1150, -3200], [-1020, -2400], [-950, -1750], [-1080, -1200],
      [-1260, -760], [-1120, -380], [-880, -90], [-710, 95],
      [-638, 200], [-610, 350], [-680, 560], [-840, 820],
      [-980, 1180], [-990, 1650], [-880, 2250], [-1050, 3100],
    ];
    group.add(makeRibbon(tiberPts, 48, 0.22, mWater));
    // Travertine river embankments
    group.add(makeRibbon(tiberPts, 54, 0.14, mTravertine));

    // Tiber Island (Insula Tiberina) shaped like a stone ship prow
    const isl = new THREE.Group();
    isl.position.set(TIBER_ISLAND_X, 0, TIBER_ISLAND_Z);
    isl.rotation.y = 0.58;
    const islHull = new THREE.Mesh(new THREE.CylinderGeometry(28, 32, 3.2, 16), mTravertine);
    islHull.scale.set(0.85, 1, 3.4);
    islHull.position.y = 1.6;
    isl.add(islHull);
    const islTop = new THREE.Mesh(new THREE.CylinderGeometry(25, 25, 0.3, 16), mPaving);
    islTop.scale.set(0.85, 1, 3.2);
    islTop.position.y = 3.35;
    isl.add(islTop);
    // Temple of Aesculapius on southern end of Tiber Island
    addBox(isl, 14, 2.2, 22, 0, 4.4, 34, mMarbleCream);
    addBox(isl, 11, 8.5, 15, 0, 9.5, 36, mMarble);
    for (let i = -2; i <= 2; i++) addCol(isl, i * 2.3, 5.5, 24.5, 0.45, 7.8, mMarble);
    addPediment(isl, 13, 3.2, 20, 0, 13.8, 34, mTerracotta);
    group.add(isl);

    // Helper: Roman multi-arch stone bridge
    const buildStoneBridge = (bx, bz, rotY, len, width, arches) => {
      const b = new THREE.Group();
      b.position.set(bx, 0, bz);
      b.rotation.y = rotY;
      addBox(b, len, 1.4, width, 0, 6.4, 0, mTravertine);
      addBox(b, len, 0.25, width - 1.6, 0, 7.25, 0, mBasalt);
      addBox(b, len, 1.2, 0.7, 0, 7.7, width / 2 - 0.35, mMarbleCream);
      addBox(b, len, 1.2, 0.7, 0, 7.7, -width / 2 + 0.35, mMarbleCream);
      const span = len / arches;
      for (let i = 0; i <= arches; i++) {
        const px = -len / 2 + i * span;
        addBox(b, 3.2, 6.4, width + 1.4, px, 3.2, 0, mTravertine);
      }
      group.add(b);
    };
    // Pons Fabricius (east bank to Tiber Island) & Pons Cestius (west bank)
    buildStoneBridge(TIBER_ISLAND_X + 46, TIBER_ISLAND_Z - 14, -0.32, 64, 9.5, 2);
    buildStoneBridge(TIBER_ISLAND_X - 48, TIBER_ISLAND_Z + 14, -0.32, 56, 9.5, 3);
    // Pons Aemilius (south of Tiber Island near Forum Boarium)
    buildStoneBridge(TIBER_ISLAND_X + 18, TIBER_ISLAND_Z + 155, -0.22, 118, 11, 6);
    makeLabel(group, 'TIBER ISLAND · PONS FABRICIUS', TIBER_ISLAND_X, 24, TIBER_ISLAND_Z, 0.95);
    makeLabel(group, 'PONS AEMILIUS', TIBER_ISLAND_X + 20, 18, TIBER_ISLAND_Z + 155, 0.85);
  }

  // ==========================================================================
  // 3. VIA SACRA & ROMAN FORUM PLAZA (0, 0)
  // ==========================================================================
  {
    // Main Forum travertine/marble esplanade
    const forumPlaza = new THREE.Mesh(new THREE.BoxGeometry(270, 0.45, 165), mPaving);
    forumPlaza.position.set(5, 0.25, 18);
    forumPlaza.receiveShadow = true;
    group.add(forumPlaza);
    groundMeshes.push(forumPlaza);

    // Via Sacra basalt/marble processional avenue from Capitoline → Forum → Vestals → Arch of Titus → Colosseum
    const viaSacraPts = [
      [-125, -18], [-78, -20], [-20, -4], [40, 26], [85, 58],
      [165, 112], [275, 175], [385, 232], [472, 255],
    ];
    group.add(makeRibbon(viaSacraPts, 8.5, 0.56, mBasalt));
    group.add(makeRibbon(viaSacraPts, 10.5, 0.50, mMarbleCream));

    // Via Triumphalis linking Arch of Constantine → Circus Maximus → Baths of Caracalla
    const viaTriumphPts = [
      [472, 255], [448, 311], [405, 425], [355, 580], [340, 790], [395, 1040], [520, 1300],
    ];
    group.add(makeRibbon(viaTriumphPts, 9.0, 0.52, mBasalt));

    // Curia Julia (Senate House) at (-45, -48)
    const curia = new THREE.Group();
    curia.position.set(-45, 0.48, -48);
    curia.rotation.y = 0.25;
    addBox(curia, 22, 1.8, 30, 0, 0.9, 0, mTravertine);
    addBox(curia, 19, 20, 27, 0, 11.8, 0, mBrick);
    addBox(curia, 19.4, 7.5, 27.4, 0, 5.5, 0, mMarble);
    addPediment(curia, 20.5, 5.5, 28, 0, 21.8, 0, mMarble);
    addBox(curia, 4.4, 6.8, 0.6, 0, 5.2, 13.7, mDarkBronze); // Bronze Senate doors
    for (let i = -1; i <= 1; i++) addBox(curia, 2.8, 4.6, 0.5, i * 4.8, 16.5, 13.7, mNavy);
    group.add(curia);

    // Arch of Septimius Severus at (-82, -32) — triple marble triumphal arch
    const buildTriumphalArch = (ax, az, rotY, w, h, d, triple = true) => {
      const a = new THREE.Group();
      a.position.set(ax, 0.48, az);
      a.rotation.y = rotY;
      // Piers
      const piers = triple ? [-w * 0.42, -w * 0.16, w * 0.16, w * 0.42] : [-w * 0.34, w * 0.34];
      const pw = triple ? w * 0.14 : w * 0.26;
      for (const px of piers) {
        addBox(a, pw, h * 0.66, d, px, h * 0.33, 0, mMarble);
        addCol(a, px, h * 0.12, d / 2 + 0.55, 0.45, h * 0.50, mMarble);
        addCol(a, px, h * 0.12, -d / 2 - 0.55, 0.45, h * 0.50, mMarble);
      }
      // Entablature & Attic
      addBox(a, w + 1.2, h * 0.10, d + 1.4, 0, h * 0.68, 0, mTrim);
      addBox(a, w * 0.96, h * 0.24, d * 0.92, 0, h * 0.85, 0, mMarble);
      addBox(a, w * 0.62, h * 0.14, d * 0.96, 0, h * 0.85, 0, mMarbleCream);
      // Gilded bronze quadriga atop
      addBox(a, w * 0.28, 1.4, 3.2, 0, h * 0.98 + 0.7, 0, mGold);
      for (let i = -1.5; i <= 1.5; i += 1) addBox(a, 0.8, 2.6, 2.8, i * 1.4, h * 0.98 + 2.2, 0.4, mGold);
      group.add(a);
      return a;
    };
    buildTriumphalArch(-82, -32, 0.48, 25, 21, 9.5, true);

    // Rostra (Speaker's Platform) at (-70, -6)
    const rostra = new THREE.Group();
    rostra.position.set(-70, 0.48, -6);
    rostra.rotation.y = 0.32;
    addBox(rostra, 24, 3.6, 11, 0, 1.8, 0, mMarble);
    addBox(rostra, 25, 0.5, 12, 0, 3.7, 0, mTrim);
    // 6 Bronze naval prows (rostra) projecting from the front
    for (let i = -2.5; i <= 2.5; i += 1) {
      addBox(rostra, 0.7, 0.8, 2.2, i * 3.8, 2.2, 6.2, mDarkBronze);
    }
    // 5 Honorary columns behind the Rostra
    for (let i = -2; i <= 2; i++) addCol(rostra, i * 4.4, 3.9, -3.5, 0.48, 10.5, mGranite, mGold);
    group.add(rostra);

    // Temple of Saturn at (-108, 18) — 8-column Ionic granite pronaos on high travertine podium
    const saturn = new THREE.Group();
    saturn.position.set(-108, 0.48, 18);
    saturn.rotation.y = 0.35;
    addBox(saturn, 22, 7.5, 36, 0, 3.75, 0, mTravertine);
    addBox(saturn, 18, 13.5, 22, 0, 14.2, -5, mMarble);
    for (let i = -2.5; i <= 2.5; i += 1) addCol(saturn, i * 3.5, 7.5, 15.5, 0.68, 12.2, mGranite);
    addCol(saturn, -8.75, 7.5, 10.5, 0.68, 12.2, mGranite);
    addCol(saturn, 8.75, 7.5, 10.5, 0.68, 12.2, mGranite);
    addBox(saturn, 21, 2.2, 34, 0, 20.6, 0, mMarbleCream);
    addPediment(saturn, 22, 4.6, 35, 0, 21.7, 0, mTerracotta);
    group.add(saturn);

    // Basilica Julia at (-30, 44) — monumental two-story marble arcaded law court
    const bJulia = new THREE.Group();
    bJulia.position.set(-30, 0.48, 44);
    bJulia.rotation.y = 0.25;
    addBox(bJulia, 92, 2.2, 44, 0, 1.1, 0, mMarbleCream);
    addBox(bJulia, 90, 0.25, 42, 0, 2.35, 0, mOpus);
    // Double-story perimeter piers & upper nave clerestory
    for (let i = -7; i <= 7; i++) {
      addBox(bJulia, 1.8, 14, 1.8, i * 6.0, 9.2, 20, mMarble);
      addBox(bJulia, 1.8, 14, 1.8, i * 6.0, 9.2, -20, mMarble);
    }
    addBox(bJulia, 90, 2.2, 42, 0, 17.2, 0, mTrim);
    addBox(bJulia, 70, 8.5, 22, 0, 22.5, 0, mMarble);
    addPediment(bJulia, 24, 5.2, 72, 0, 26.7, 0, mTerracotta).rotation.y = Math.PI / 2;
    group.add(bJulia);

    // Temple of Antoninus & Faustina at (48, -22)
    const ant = new THREE.Group();
    ant.position.set(48, 0.48, -22);
    ant.rotation.y = 0.28;
    addBox(ant, 21, 5.2, 34, 0, 2.6, 0, mTravertine);
    addBox(ant, 18, 14.5, 21, 0, 12.4, -5, mMarbleCream);
    for (let i = -2.5; i <= 2.5; i += 1) addCol(ant, i * 3.4, 5.2, 14.5, 0.65, 13.5, mGranite);
    addBox(ant, 20.5, 2.0, 32, 0, 19.6, 0, mMarble);
    addPediment(ant, 21.5, 4.4, 33, 0, 20.6, 0, mTerracotta);
    group.add(ant);

    // Arch of Titus on Summa Sacra Via at (275, 175)
    buildTriumphalArch(275, 175, 0.62, 14.5, 15.5, 5.2, false);

    makeLabel(group, 'ROMAN FORUM · VIA SACRA', -15, 34, -8, 1.25);
    makeLabel(group, 'CURIA JULIA (SENATE)', -45, 30, -48, 0.85);
    makeLabel(group, 'ARCH OF TITUS', 275, 23, 175, 0.85);
  }

  // ==========================================================================
  // 4. TEMPLE OF VESTA (AEDES VESTAE) — full reconstruction, true to scale
  //    OSM position 41.8916935 N, 12.4861983 E. Podium ~15 m diameter, 2.4 m tall,
  //    20 Corinthian columns ~4.45 m, circular cella ~8.5 m diameter, conical roof
  //    with smoke oculus, east steps facing the House of the Vestals.
  //    Columns & bronze brazier: CC BY 4.0 models by vinish.dev (see models/CREDITS.txt),
  //    with procedural fallback geometry if a model fails to load.
  // ==========================================================================
  const glbSwaps = [];
  {
    const vesta = new THREE.Group();
    vesta.name = 'temple-of-vesta-reconstructed';
    vesta.position.set(VESTA_X, 0.48, VESTA_Z);
    // Face the entrance toward the House of the Vestals (local +X = entrance direction)
    const faceDX = ATRIUM_X - VESTA_X, faceDZ = ATRIUM_Z - VESTA_Z;
    vesta.rotation.y = Math.atan2(-faceDZ, faceDX);

    const mBronzeRoof = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.38, metalness: 0.72 });
    const mCellWall = new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.36, metalness: 0.05, side: THREE.DoubleSide });
    const mDoorDark = new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.6, metalness: 0.1 });

    // Three-step circular crepidoma + podium (top of podium = 2.4 m)
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(new THREE.CylinderGeometry(8.25 - s * 0.25, 8.45 - s * 0.25, 0.3, 48), mMarble);
      step.position.y = 0.15 + s * 0.3;
      step.receiveShadow = true;
      vesta.add(step);
    }
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.6, 1.5, 48), mMarble);
    podium.position.y = 0.9 + 0.75;
    podium.castShadow = true; podium.receiveShadow = true;
    vesta.add(podium);
    const podiumFloor = new THREE.Mesh(new THREE.CylinderGeometry(7.45, 7.45, 0.08, 48), mOpus);
    podiumFloor.position.y = 2.42;
    vesta.add(podiumFloor);
    const podiumCornice = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.14, 8, 48), mTrim);
    podiumCornice.rotation.x = Math.PI / 2;
    podiumCornice.position.y = 2.3;
    vesta.add(podiumCornice);

    // East entrance stair (toward the House of the Vestals), 8 treads rising to 2.4 m
    for (let i = 0; i < 8; i++) {
      addBox(vesta, 0.62, 0.3, 3.6, 7.55 + (7 - i) * 0.6 + 0.3, 0.15 + i * 0.3, 0, mMarble);
    }
    for (const side of [-1, 1]) addBox(vesta, 5.0, 1.3, 0.45, 10.0, 0.65, side * 2.0, mMarbleCream);

    const POD = 2.44;
    // Circular cella, ~8.5 m outer diameter, with open entrance portal facing the steps
    const cellaR = 4.25;
    const cellaGeo = new THREE.CylinderGeometry(cellaR, cellaR, 5.3, 40, 1, true, 0.36, Math.PI * 2 - 0.72);
    const cella = new THREE.Mesh(cellaGeo, mCellWall);
    cella.rotation.y = Math.PI / 2; // gap centred on +X
    cella.position.y = POD + 2.65;
    cella.castShadow = true;
    vesta.add(cella);
    const cellaInner = new THREE.Mesh(new THREE.CylinderGeometry(cellaR - 0.35, cellaR - 0.35, 5.25, 40, 1, true, 0.36, Math.PI * 2 - 0.72), mMarbleCream);
    cellaInner.rotation.y = Math.PI / 2;
    cellaInner.material = mMarbleCream.clone(); cellaInner.material.side = THREE.BackSide;
    cellaInner.position.y = POD + 2.62;
    vesta.add(cellaInner);
    // Marble cella floor
    const cellaFloor = new THREE.Mesh(new THREE.CylinderGeometry(cellaR - 0.3, cellaR - 0.3, 0.06, 40), mOpus);
    cellaFloor.position.y = POD + 0.04;
    vesta.add(cellaFloor);
    // Door frame & bronze doors (half open)
    for (const side of [-1, 1]) addBox(vesta, 0.5, 4.2, 0.32, 4.2, POD + 2.1, side * 1.55, mTrim);
    addBox(vesta, 0.55, 0.45, 3.5, 4.2, POD + 4.35, 0, mTrim);
    const door = addBox(vesta, 0.12, 3.9, 1.35, 3.75, POD + 1.95, -0.95, mBronze);
    door.rotation.y = 0.5;

    // 20 Corinthian columns (~4.45 m) on the peristyle circle (fallback = procedural; swapped for GLB)
    const colFallbacks = [];
    const colSlots = [];
    const COL_R = 6.35, COL_H = 4.45;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const cx = Math.cos(a) * COL_R, cz = Math.sin(a) * COL_R;
      const fb = addCol(vesta, cx, POD, cz, 0.27, COL_H, mMarble, mTrim);
      colFallbacks.push(fb);
      colSlots.push({ x: cx, z: cz, y: POD, h: COL_H, ry: -a });
    }

    // Entablature: architrave, decorated frieze band, cornice
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(6.85, 6.75, 0.55, 48), mMarble);
    arch.position.y = POD + COL_H + 0.275;
    vesta.add(arch);
    const frieze = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 6.9, 0.5, 48), mMarbleCream);
    frieze.position.y = POD + COL_H + 0.8;
    vesta.add(frieze);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const orn = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mTrim);
      orn.position.set(Math.cos(a) * 6.92, POD + COL_H + 0.8, Math.sin(a) * 6.92);
      vesta.add(orn);
    }
    const cornice = new THREE.Mesh(new THREE.CylinderGeometry(7.35, 6.95, 0.42, 48), mMarble);
    cornice.position.y = POD + COL_H + 1.26;
    vesta.add(cornice);

    // Conical bronze-tiled roof with radial tile ribs and central smoke oculus
    const roofBase = POD + COL_H + 1.47;
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 7.3, 3.3, 48, 1, true), mBronzeRoof);
    roof.material.side = THREE.DoubleSide;
    roof.position.y = roofBase + 1.65;
    roof.castShadow = true;
    vesta.add(roof);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.07, 0.09), mGold);
      const rr = (7.3 + 1.05) / 2;
      rib.position.set(Math.cos(a) * rr, roofBase + 1.66, Math.sin(a) * rr);
      rib.rotation.y = -a;
      rib.rotation.z = Math.atan2(3.3, 6.25);
      vesta.add(rib);
    }
    const oculusRim = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.16, 10, 32), mGold);
    oculusRim.rotation.x = Math.PI / 2;
    oculusRim.position.y = roofBase + 3.3;
    vesta.add(oculusRim);
    const oculusDark = new THREE.Mesh(new THREE.CircleGeometry(1.0, 24), mDoorDark);
    oculusDark.rotation.x = -Math.PI / 2;
    oculusDark.position.y = roofBase + 3.28;
    vesta.add(oculusDark);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mGold);
    finial.position.set(0, roofBase + 3.75, 0);
    vesta.add(finial);

    // Bronze brazier with the sacred eternal flame inside the cella (GLB with fallback)
    const brazierFallback = new THREE.Group();
    const altar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.9, 16), mMarble);
    altar.position.y = POD + 0.45;
    brazierFallback.add(altar);
    vesta.add(brazierFallback);
    const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.35, 12), mFlameOuter);
    flameOuter.position.y = POD + 1.75;
    const flameInner = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.95, 10), mFlameCore);
    flameInner.position.y = POD + 1.62;
    vesta.add(flameOuter, flameInner);
    const flameLight = new THREE.PointLight(0xff9b35, 3.6, 40, 1.5);
    flameLight.position.set(0, POD + 2.2, 0);
    vesta.add(flameLight);
    flames.push({ outer: flameOuter, inner: flameInner, light: flameLight });

    glbSwaps.push({ kind: 'vesta', vesta, colFallbacks, colSlots, brazierFallback, POD, flameOuter, flameInner, flameLight });

    group.add(vesta);
    makeLabel(group, 'TEMPLE OF VESTA · REBUILT · ETERNAL FLAME', VESTA_X, 17.5, VESTA_Z, 0.62, 'rgba(92,22,18,0.94)', '#ffe39b');
  }

  // ==========================================================================
  // 5. HOUSE OF THE VESTALS (ATRIUM VESTAE) — full reconstruction, true to scale
  //    OSM centre 41.8913240 N, 12.4866709 E. ~115 m × 55 m three-story complex,
  //    ~69 m × 24 m two-story colonnaded peristyle (44 ground-floor columns),
  //    3 axial reflecting pools with central octagonal basin, Chief Vestal statues
  //    on inscribed pedestals, eastern tablinum flanked by six vaulted rooms.
  // ==========================================================================
  {
    const atrium = new THREE.Group();
    atrium.name = 'house-of-the-vestals-reconstructed';
    atrium.position.set(ATRIUM_X, 0.48, ATRIUM_Z);
    atrium.rotation.y = ATRIUM_ROT;

    const mStucco = new THREE.MeshStandardMaterial({ color: 0xe8dcc2, roughness: 0.72, metalness: 0.03 });
    const mNiche = new THREE.MeshStandardMaterial({ color: 0x2a211b, roughness: 0.8, metalness: 0.02 });
    const mStatue = new THREE.MeshStandardMaterial({ color: 0xf7f4ec, roughness: 0.3, metalness: 0.04 });

    // Ground platform (115 × 55 m)
    const plat = addBox(atrium, 104, 0.9, 55, 0, 0.45, 0, mTrim);
    groundMeshes.push(plat);
    // Courtyard paving (72 × 27 m)
    addBox(atrium, 70, 0.12, 27, -5, 0.95, 0, mPaving);

    // Three axial reflecting pools
    const addPool = (px, w, d) => {
      addBox(atrium, w + 1.4, 0.5, d + 1.4, px, 1.1, 0, mMarble);
      addBox(atrium, w, 0.12, d, px, 1.3, 0, mPoolWater);
    };
    addPool(-27, 12, 11);
    addPool(15, 12, 11);
    addPool(-6, 20, 11.5);
    // Central octagonal basin in the middle pool's garden
    const octRim = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.2, 0.9, 8), mMarble);
    octRim.position.set(-6, 1.35, 0); atrium.add(octRim);
    const octWater = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.15, 8), mPoolWater);
    octWater.position.set(-6, 1.78, 0); atrium.add(octWater);
    const octJet = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1.4, 8), mMarble);
    octJet.position.set(-6, 2.4, 0); atrium.add(octJet);

    // Three-story residential wings on north & south (outer brick, marble ground story)
    for (const sgn of [-1, 1]) {
      addBox(atrium, 94, 5.2, 12.5, -2, 3.5, sgn * 21.2, mMarbleCream);
      addBox(atrium, 94, 6.0, 12.5, -2, 9.1, sgn * 21.2, mBrick);
      addBox(atrium, 94, 5.4, 12.5, -2, 14.8, sgn * 21.2, mBrick);
      addBox(atrium, 95, 0.5, 13.0, -2, 6.3, sgn * 21.2, mTrim);
      addBox(atrium, 95, 0.5, 13.0, -2, 12.35, sgn * 21.2, mTrim);
      const roof = addBox(atrium, 96, 0.9, 14.5, -2, 17.9, sgn * 21.0, mTerracotta);
      roof.rotation.x = sgn * 0.14;
      // Window rows on the courtyard face
      for (let x = -50; x <= 44; x += 6.5) {
        for (const wy of [9.2, 14.9]) addBox(atrium, 1.6, 2.6, 0.2, x, wy, sgn * 14.85, mNiche);
      }
    }
    // West entrance wing facing the Temple of Vesta
    addBox(atrium, 9, 16.5, 55, -47.5, 9.15, 0, mBrick);
    addBox(atrium, 9.4, 5.0, 8.0, -47.5, 3.4, 0, mNiche); // entrance passage

    // Two-story peristyle: 44 ground-floor columns (16 + 16 long sides, 6 + 6 ends)
    const peristyleFallbacks = [];
    const peristyleSlots = [];
    const addPeristyleCol = (x, z, y, h, r) => {
      const fb = addCol(atrium, x, y, z, r, h, mMarble, mTrim);
      peristyleFallbacks.push(fb);
      peristyleSlots.push({ x, z, y, h });
    };
    for (let i = 0; i < 16; i++) {
      const x = -40.5 + i * (69 / 15);
      addPeristyleCol(x, -12.0, 0.95, 5.6, 0.34);
      addPeristyleCol(x, 12.0, 0.95, 5.6, 0.34);
    }
    for (let j = 0; j < 6; j++) {
      const z = -12.0 + j * (24 / 5);
      if (j !== 0 && j !== 5) {
        addPeristyleCol(-40.5, z, 0.95, 5.6, 0.34);
        addPeristyleCol(28.5, z, 0.95, 5.6, 0.34);
      }
    }
    // Entablatures + upper-story gallery (smaller columns)
    for (const sgn of [-1, 1]) {
      addBox(atrium, 71, 0.9, 3.2, -6, 6.95, sgn * 12.0, mMarble);
      addBox(atrium, 71.4, 0.35, 3.5, -6, 7.55, sgn * 12.0, mTrim);
      addBox(atrium, 71, 4.6, 0.35, -6, 9.9, sgn * 13.4, mMarbleCream); // gallery parapet
      for (let i = 0; i < 16; i++) {
        const x = -40.5 + i * (69 / 15);
        addCol(atrium, x, 7.75, sgn * 12.0, 0.26, 4.4, mMarbleCream, mTrim);
      }
      addBox(atrium, 71, 0.8, 3.0, -6, 12.55, sgn * 12.0, mMarble);
    }
    for (const ex of [-40.5, 28.5]) {
      addBox(atrium, 3.2, 0.9, 26, ex, 6.95, 0, mMarble);
      for (let j = 1; j < 5; j++) addCol(atrium, ex, 7.75, -12.0 + j * 6.0, 0.26, 4.4, mMarbleCream, mTrim);
    }

    // Chief Vestal (Vestales Maximae) marble statues on inscribed pedestals along the porticoes
    const addVestalStatue = (sx, sz, rotY) => {
      const st = new THREE.Group();
      st.position.set(sx, 1.0, sz);
      st.rotation.y = rotY;
      addBox(st, 1.25, 1.7, 1.25, 0, 0.85, 0, mMarbleCream);
      addBox(st, 1.45, 0.2, 1.45, 0, 1.8, 0, mTrim);
      addBox(st, 0.85, 0.75, 0.06, 0, 0.95, 0.64, mPorphyry);
      const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.44, 1.9, 14), mStatue);
      robe.position.y = 2.85;
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.72, 14), mStatue);
      torso.position.y = 3.95;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), mStatue);
      head.position.y = 4.5;
      const veil = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), mMarbleCream);
      veil.position.set(0, 4.52, -0.03);
      st.add(robe, torso, head, veil);
      atrium.add(st);
    };
    for (let i = 0; i < 8; i++) {
      const x = -36 + i * 8.4;
      addVestalStatue(x, -9.6, 0);
      addVestalStatue(x + 4.2, 9.6, Math.PI);
    }

    // East end: tablinum flanked by six vaulted rooms (three each side)
    addBox(atrium, 12, 17.0, 55, 46, 9.4, 0, mBrick);
    addBox(atrium, 12.4, 15.5, 14, 45.8, 8.65, 0, mMarble);      // tablinum front
    addBox(atrium, 1.0, 9.5, 8.5, 39.7, 5.7, 0, mNiche);         // tablinum opening
    for (const sgn of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const z = sgn * (11.5 + k * 6.6);
        addBox(atrium, 1.0, 6.2, 4.2, 39.7, 4.0, z, mNiche);
        const vault = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 1.0, 16, 1, false, 0, Math.PI), mNiche);
        vault.rotation.z = Math.PI / 2;
        vault.rotation.y = Math.PI / 2;
        vault.position.set(39.7, 7.1, z);
        atrium.add(vault);
      }
    }
    for (let j = -2; j <= 2; j++) addCol(atrium, 38.4, 0.95, j * 3.0, 0.38, 8.6, mPorphyry, mGold);
    addBox(atrium, 4.0, 1.0, 16.5, 38.4, 10.05, 0, mMarble);
    const tabPed = addPediment(atrium, 17, 3.6, 3.5, 38.8, 10.6, 0, mTrim);
    tabPed.rotation.y = -Math.PI / 2;

    glbSwaps.push({ kind: 'peristyle', atrium, peristyleFallbacks, peristyleSlots });

    group.add(atrium);
    makeLabel(group, 'HOUSE OF THE VESTALS (ATRIUM VESTAE) · REBUILT', ATRIUM_X, 30, ATRIUM_Z, 0.7, 'rgba(72,18,24,0.92)', '#f8e6b8');
  }

  // Swap procedural columns / brazier for the CC BY 4.0 Corinthian column & bronze brazier models.
  // If a model fails to load (offline, blocked), the procedural fallback geometry stays in place.
  const modelsReady = (async () => {
    let columnScene = null, brazierScene = null;
    try { columnScene = await loadGLB('./models/corinthian-column.glb?v=vesta1'); } catch (e) { console.warn('Corinthian column model unavailable, using fallback', e); }
    try { brazierScene = await loadGLB('./models/bronze-brazier.glb?v=vesta1'); } catch (e) { console.warn('Bronze brazier model unavailable, using fallback', e); }
    const placeModel = (src, parent, x, y, z, targetH, ry = 0) => {
      const m = src.clone(true);
      const box = new THREE.Box3().setFromObject(m);
      const size = box.getSize(new THREE.Vector3());
      const k = targetH / (size.y || 1);
      m.scale.setScalar(k);
      const c = box.getCenter(new THREE.Vector3());
      m.position.set(x - c.x * k, y - box.min.y * k, z - c.z * k);
      m.rotation.y = ry;
      // keep the model's own centre: wrap so rotation happens around the column axis
      const wrap = new THREE.Group();
      wrap.position.set(x, y, z);
      wrap.rotation.y = ry;
      m.position.set(-c.x * k, -box.min.y * k, -c.z * k);
      m.rotation.y = 0;
      wrap.add(m);
      wrap.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      parent.add(wrap);
      return wrap;
    };
    for (const sw of glbSwaps) {
      if (sw.kind === 'vesta') {
        if (columnScene) {
          for (const fb of sw.colFallbacks) fb.visible = false;
          for (const s of sw.colSlots) placeModel(columnScene, sw.vesta, s.x, s.y, s.z, s.h);
        }
        if (brazierScene) {
          sw.brazierFallback.visible = false;
          placeModel(brazierScene, sw.vesta, 0, sw.POD, 0, 1.4);
          sw.flameOuter.position.y = sw.POD + 1.75;
          sw.flameInner.position.y = sw.POD + 1.62;
        }
      } else if (sw.kind === 'peristyle' && columnScene) {
        for (const fb of sw.peristyleFallbacks) fb.visible = false;
        for (const s of sw.peristyleSlots) placeModel(columnScene, sw.atrium, s.x, s.y, s.z, s.h);
      }
    }
  })();
  group.userData.modelsReady = modelsReady;

  // ==========================================================================
  // 6. CAPITOLINE HILL — Tabularium Arcade & Temple of Jupiter Optimus Maximus
  // ==========================================================================
  {
    const cap = new THREE.Group();
    cap.position.set(CAP_X, 0, CAP_Z);

    // Hill terrace & monumental retaining walls (elevation y = 24 m)
    const hillBase = addBox(cap, 160, 24, 135, 0, 12, 0, mTravertine);
    groundMeshes.push(hillBase);
    addBox(cap, 154, 0.35, 128, 0, 24.2, 0, mPaving);

    // Tabularium monumental arcaded facade overlooking the Forum on the east cliff
    const tab = new THREE.Group();
    tab.position.set(42, 0, -10);
    tab.rotation.y = 0.25;
    addBox(tab, 20, 18, 72, 0, 9, 0, mTravertine);
    for (let i = -5; i <= 5; i++) {
      addBox(tab, 4.5, 11, 2.2, 10.5, 22, i * 6.2, mMarbleCream);
      addCol(tab, 12.2, 16.8, i * 6.2, 0.42, 9.2, mMarble);
    }
    addBox(tab, 22, 2.2, 74, 0, 27.6, 0, mTrim);
    cap.add(tab);

    // Temple of Jupiter Optimus Maximus on the Capitoline summit (hexastyle + gilded roof!)
    const jup = new THREE.Group();
    jup.position.set(-32, 24.3, 12);
    jup.rotation.y = 0.25;
    addBox(jup, 52, 5.2, 62, 0, 2.6, 0, mTravertine);
    // Triple cella (Jupiter, Juno, Minerva)
    addBox(jup, 38, 17, 34, 0, 13.7, -10, mMarble);
    // 6-column hexastyle front + triple-row pronaos
    for (let row = 0; row < 3; row++) {
      for (let i = -2.5; i <= 2.5; i += 1) {
        addCol(jup, i * 8.6, 5.2, 27 - row * 6.5, 0.92, 16.5, mMarble, mGold);
      }
    }
    addBox(jup, 52, 2.6, 60, 0, 22.8, 0, mMarble);
    // Famous gilded bronze roof tiles & golden quadriga atop the pediment!
    addPediment(jup, 54, 9.5, 62, 0, 24.1, 0, mGold);
    addBox(jup, 8, 3.8, 4.5, 0, 35.2, 28, mGold);
    cap.add(jup);

    group.add(cap);
    makeLabel(group, 'CAPITOLINE HILL · TEMPLE OF JUPITER', CAP_X - 32, 66, CAP_Z + 12, 1.15, 'rgba(72,18,24,0.92)', '#ffd977');
  }

  // ==========================================================================
  // 7. IMPERIAL PALATINE PALACE — Domus Flavia, Domus Augustana & Stadium of Domitian
  // ==========================================================================
  {
    const pal = new THREE.Group();
    pal.position.set(PAL_X, 0, PAL_Z);
    pal.rotation.y = -0.58; // Aligned parallel to Circus Maximus valley below

    // Monumental Palatine Hill substructure & terraced retaining arcades (elevation y = 22 m)
    const palBase = addBox(pal, 250, 22, 195, 0, 11, 0, mBrick);
    groundMeshes.push(palBase);
    addBox(pal, 244, 0.35, 188, 0, 22.2, 0, mPaving);
    // Monumental arcaded substructures facing Circus Maximus (south cliff)
    for (let i = -9; i <= 9; i++) {
      addBox(pal, 4.5, 22, 7.5, i * 12.2, 11, 98, mTravertine);
    }
    addBox(pal, 242, 2.4, 9.0, 0, 21.5, 98, mMarbleCream);

    // 7a. DOMUS FLAVIA (West Wing: Aula Regia throne hall + Peristyle with Octagonal Fountain)
    const flav = new THREE.Group();
    flav.position.set(-64, 22.3, -12);
    // Aula Regia (Colossal Imperial Throne Basilica)
    addBox(flav, 38, 25, 46, 0, 12.5, -52, mMarbleCream);
    addBox(flav, 36, 0.25, 44, 0, 0.2, -52, mOpus);
    addPediment(flav, 40, 8.2, 48, 0, 25, -52, mTerracotta);
    // Entrance colonnade facing the Forum
    for (let i = -3; i <= 3; i++) addCol(flav, i * 5.2, 0, -76, 0.65, 14.5, mPorphyry, mGold);
    // Grand Peristyle Courtyard with Octagonal Imperial Fountain
    addBox(flav, 58, 0.25, 56, 0, 0.18, 4, mPaving);
    for (let i = -4; i <= 4; i++) {
      addCol(flav, i * 6.5, 0, -23, 0.45, 9.2, mMarble, mGold);
      addCol(flav, i * 6.5, 0, 31, 0.45, 9.2, mMarble, mGold);
    }
    for (let j = -3; j <= 3; j++) {
      addCol(flav, -28, 0, 4 + j * 7.2, 0.45, 9.2, mMarble, mGold);
      addCol(flav, 28, 0, 4 + j * 7.2, 0.45, 9.2, mMarble, mGold);
    }
    // Octagonal Labyrinth Fountain at center of Domus Flavia Peristyle
    const octOuter = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.0, 1.3, 8), mMarble);
    octOuter.position.set(0, 0.65, 4);
    flav.add(octOuter);
    const octPool = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 10.2, 0.2, 8), mPoolWater);
    octPool.position.set(0, 1.25, 4);
    flav.add(octPool);
    const octCenter = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4.2, 2.2, 8), mPorphyry);
    octCenter.position.set(0, 1.5, 4);
    flav.add(octCenter);
    // Cenatio Jovis (Imperial Banquet Hall) south of peristyle
    addBox(flav, 42, 21, 34, 0, 10.5, 54, mMarble);
    addPediment(flav, 44, 6.8, 36, 0, 21, 54, mTerracotta);
    pal.add(flav);

    // 7b. DOMUS AUGUSTANA (Central Two-Level Imperial Residence + Curved Facade overlooking Circus Maximus)
    const aug = new THREE.Group();
    aug.position.set(16, 22.3, 8);
    // Upper peristyle residential block
    addBox(aug, 58, 17, 68, 0, 8.5, -24, mBrick);
    addBox(aug, 59, 6.5, 69, 0, 3.25, -24, mMarbleCream);
    addBox(aug, 36, 0.22, 34, 0, 0.2, -24, mPoolWater);
    // Lower imperial residence & monumental curved exedra facade overlooking Circus Maximus!
    addBox(aug, 62, 18, 42, 0, 9, 40, mMarbleCream);
    const exedra = new THREE.Mesh(
      new THREE.CylinderGeometry(30, 30, 18, 28, 1, true, Math.PI * 0.12, Math.PI * 0.76),
      mMarble
    );
    exedra.material = mMarble.clone();
    exedra.material.side = THREE.DoubleSide;
    exedra.position.set(0, 9, 68);
    aug.add(exedra);
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.15 + (i / 10) * Math.PI * 0.70;
      addCol(aug, Math.sin(a) * 28.5, 0, 68 + Math.cos(a) * 28.5, 0.52, 14.5, mMarble, mGold);
    }
    addBox(aug, 64, 1.8, 44, 0, 18.8, 40, mTerracotta);
    pal.add(aug);

    // 7c. STADIUM OF DOMITIAN (East Wing: Sunken Imperial Hippodrome Garden + Colossal Exedra)
    const stad = new THREE.Group();
    stad.position.set(86, 22.3, 4);
    // Sunken garden floor
    addBox(stad, 46, 0.25, 142, 0, 0.2, 0, mGarden);
    // Two-story perimeter colonnades (east & west)
    for (let i = -9; i <= 9; i++) {
      addCol(stad, -22, 0, i * 6.8, 0.42, 8.2, mMarble);
      addCol(stad, 22, 0, i * 6.8, 0.42, 8.2, mMarble);
      addCol(stad, -22, 9.0, i * 6.8, 0.34, 6.2, mMarbleCream);
      addCol(stad, 22, 9.0, i * 6.8, 0.34, 6.2, mMarbleCream);
    }
    addBox(stad, 6.5, 16, 134, -25.5, 8, 0, mBrick);
    addBox(stad, 6.5, 16, 134, 25.5, 8, 0, mBrick);
    // Curved southern sphendone
    const sphend = new THREE.Mesh(
      new THREE.CylinderGeometry(25, 25, 16, 24, 1, true, -Math.PI * 0.5, Math.PI),
      mBrick
    );
    sphend.material = mBrick.clone();
    sphend.material.side = THREE.DoubleSide;
    sphend.position.set(0, 8, 68);
    stad.add(sphend);
    // Grand Imperial Exedra box projecting from the east side
    const stadEx = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18, 22, 20, 1, true, 0, Math.PI),
      mMarbleCream
    );
    stadEx.material = mMarbleCream.clone();
    stadEx.material.side = THREE.DoubleSide;
    stadEx.position.set(25, 11, 0);
    stad.add(stadEx);
    const stadDome = new THREE.Mesh(
      new THREE.SphereGeometry(18, 20, 12, 0, Math.PI, 0, Math.PI * 0.5),
      mTerracotta
    );
    stadDome.position.set(25, 22, 0);
    stad.add(stadDome);
    pal.add(stad);

    group.add(pal);
    makeLabel(group, 'IMPERIAL PALATINE PALACE · DOMUS FLAVIA & AUGUSTANA', PAL_X, 62, PAL_Z, 1.35, 'rgba(72,18,24,0.94)', '#ffd977');
    makeLabel(group, 'STADIUM OF DOMITIAN', PAL_X + 74, 48, PAL_Z + 44, 0.95);
  }

  // ==========================================================================
  // 8. CIRCUS MAXIMUS (~620 m × 140 m) — Carceres, Spina, Obelisks, Dolphins, Metae & Pulvinar
  // ==========================================================================
  {
    const circus = new THREE.Group();
    circus.position.set(CIRCUS_X, 0.45, CIRCUS_Z);
    circus.rotation.y = -0.58; // Aligned along the real Murcia Valley south of the Palatine

    const trackLen = 460;
    const trackHalfW = 42;

    // Sand racing track (straight + curved east sphendone)
    const sandRect = addBox(circus, trackLen, 0.35, trackHalfW * 2, 0, 0.18, 0, mSand);
    groundMeshes.push(sandRect);
    const sandEnd = new THREE.Mesh(new THREE.CylinderGeometry(trackHalfW, trackHalfW, 0.35, 32), mSand);
    sandEnd.position.set(trackLen / 2, 0.18, 0);
    circus.add(sandEnd);

    // Multi-tiered travertine arcaded cavea seating along North & South flanks (3 tiers)
    for (const sgn of [-1, 1]) {
      for (let tier = 0; tier < 3; tier++) {
        const zOff = sgn * (trackHalfW + 6 + tier * 7.5);
        const h = 5.5 + tier * 5.8;
        addBox(circus, trackLen + 16, h, 8.2, 8, h / 2, zOff, tier === 2 ? mTravertine : mMarbleCream);
      }
      // Exterior travertine arcaded piers
      for (let i = -18; i <= 18; i++) {
        addBox(circus, 2.6, 21, 3.2, i * 12.5, 10.5, sgn * (trackHalfW + 25.5), mTravertine);
      }
      // Upper crowning portico cornice
      addBox(circus, trackLen + 20, 2.2, 4.4, 8, 21.8, sgn * (trackHalfW + 25.5), mMarble);
    }

    // Curved East Sphendone seating + Triumphal Arch of Titus at the eastern apex
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI / 2 + ((i + 0.5) / 16) * Math.PI;
      const rx = trackLen / 2 + Math.cos(a) * (trackHalfW + 14);
      const rz = Math.sin(a) * (trackHalfW + 14);
      const seg = addBox(circus, 14, 19, 22, rx, 9.5, rz, mTravertine);
      seg.rotation.y = -a + Math.PI / 2;
    }
    // Triple Triumphal Arch at the curved East Sphendone
    const eastArch = new THREE.Group();
    eastArch.position.set(trackLen / 2 + trackHalfW + 16, 0, 0);
    eastArch.rotation.y = Math.PI / 2;
    addBox(eastArch, 26, 24, 9, 0, 12, 0, mMarble);
    addBox(eastArch, 9, 13, 10, 0, 6.5, 0, mBasalt); // Central triumphal passage
    addBox(eastArch, 8, 3.2, 4, 0, 25.6, 0, mGold); // Bronze quadriga
    circus.add(eastArch);

    // 12 Carceres (Starting Gates) with flanking Oppidum towers at the West End
    const carceresX = -trackLen / 2 - 14;
    addBox(circus, 12, 14, trackHalfW * 2 + 24, carceresX, 7, 0, mTravertine);
    for (let i = 0; i < 12; i++) {
      const gz = -trackHalfW + 5 + i * ((trackHalfW * 2 - 10) / 11);
      addBox(circus, 3.5, 6.5, 3.8, carceresX + 5.8, 3.25, gz, mDarkBronze);
      addCol(circus, carceresX + 6.4, 0, gz + 2.8, 0.35, 8.5, mMarble);
    }
    // Twin Oppidum Towers flanking the Carceres
    addBox(circus, 18, 28, 18, carceresX, 14, -trackHalfW - 18, mTravertine);
    addBox(circus, 18, 28, 18, carceresX, 14, trackHalfW + 18, mTravertine);
    addPediment(circus, 19, 5, 19, carceresX, 28, -trackHalfW - 18, mTerracotta);
    addPediment(circus, 19, 5, 19, carceresX, 28, trackHalfW + 18, mTerracotta);

    // Imperial Pulvinar (Emperor's Marble Viewing Box) on the North Cavea facing the Palatine
    const pulv = new THREE.Group();
    pulv.position.set(18, 13.5, -(trackHalfW + 14));
    addBox(pulv, 36, 4.2, 14, 0, 2.1, 0, mMarble);
    for (let i = -3; i <= 3; i++) addCol(pulv, i * 4.8, 4.2, 6.2, 0.48, 8.5, mPorphyry, mGold);
    addBox(pulv, 38, 1.8, 15, 0, 13.4, 0, mMarble);
    addPediment(pulv, 38, 4.5, 15, 0, 14.3, 0, mGold);
    circus.add(pulv);

    // Central Spina (330 m long monumental barrier)
    addBox(circus, 330, 2.4, 7.6, 15, 1.2, 0, mMarble);
    addBox(circus, 326, 0.35, 5.2, 15, 2.55, 0, mPoolWater); // Euripus water channels along the spina

    // Two Egyptian Granite Obelisks on the Spina (Obelisk of Augustus & Lateran Obelisk)
    const addObelisk = (ox, h) => {
      addBox(circus, 5.2, 4.2, 5.2, ox, 4.5, 0, mMarble);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.85, h, 4), mGranite);
      shaft.position.set(ox, 6.6 + h / 2, 0);
      shaft.rotation.y = Math.PI / 4;
      circus.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(1.28, 3.2, 4), mGold);
      tip.position.set(ox, 6.6 + h + 1.6, 0);
      tip.rotation.y = Math.PI / 4;
      circus.add(tip);
    };
    addObelisk(-32, 24);
    addObelisk(68, 31);

    // 7 Gilded Bronze Dolphins (lap counters) & 7 Marble Lap Eggs on elevated architraves
    addBox(circus, 26, 0.9, 1.6, -98, 9.2, 0, mMarble);
    addCol(circus, -110, 2.4, 0, 0.45, 6.8, mMarble);
    addCol(circus, -86, 2.4, 0, 0.45, 6.8, mMarble);
    for (let i = 0; i < 7; i++) {
      const dol = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), mGold);
      dol.scale.set(1.6, 0.85, 0.8);
      dol.position.set(-107 + i * 3.0, 10.4, 0);
      circus.add(dol);
    }
    addBox(circus, 26, 0.9, 1.6, 125, 9.2, 0, mMarble);
    addCol(circus, 113, 2.4, 0, 0.45, 6.8, mMarble);
    addCol(circus, 137, 2.4, 0, 0.45, 6.8, mMarble);
    for (let i = 0; i < 7; i++) {
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.82, 10, 8), mMarble);
      egg.scale.set(0.85, 1.35, 0.85);
      egg.position.set(116 + i * 3.0, 10.6, 0);
      circus.add(egg);
    }

    // Twin Bronze Metae (3 gilded turning cones at both ends of the Spina)
    for (const mx of [-156, 186]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 2.6, 16), mMarble);
      base.position.set(mx, 1.3, 0);
      circus.add(base);
      for (const [dx, dz] of [[0, -1.7], [0, 1.7], [mx < 0 ? -1.8 : 1.8, 0]]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 8.8, 12), mGold);
        cone.position.set(mx + dx, 7.0, dz);
        circus.add(cone);
      }
    }

    group.add(circus);
    makeLabel(group, 'CIRCUS MAXIMUS · SPINA & PULVINAR', CIRCUS_X, 46, CIRCUS_Z, 1.35);
  }

  // ==========================================================================
  // 9. BATHS OF CARACALLA (THERMAE ANTONINIANAE) + AQUA MARCIA AQUEDUCT
  // ==========================================================================
  {
    const baths = new THREE.Group();
    baths.position.set(BATHS_X, 0.45, BATHS_Z);
    baths.rotation.y = 0.56; // True NW–SE axis matching satellite footprint

    // Outer 337 × 328 m walled precinct & manicured imperial gardens
    const precinct = addBox(baths, 336, 0.5, 326, 0, 0.25, 0, mGarden);
    groundMeshes.push(precinct);
    // Outer perimeter colonnaded walls
    addBox(baths, 336, 11, 5.5, 0, 5.5, -161, mBrick);
    addBox(baths, 336, 11, 5.5, 0, 5.5, 161, mBrick);
    addBox(baths, 5.5, 11, 326, -166, 5.5, 0, mBrick);
    addBox(baths, 5.5, 11, 326, 166, 5.5, 0, mBrick);

    // Twin Semicircular Library Exedrae (East & West outer precinct walls)
    for (const sgn of [-1, 1]) {
      const lib = new THREE.Mesh(
        new THREE.CylinderGeometry(42, 42, 16, 24, 1, true, sgn > 0 ? 0 : Math.PI, Math.PI),
        mBrick
      );
      lib.material = mBrick.clone();
      lib.material.side = THREE.DoubleSide;
      lib.position.set(sgn * 166, 8, 15);
      baths.add(lib);
      addBox(baths, 12, 1.5, 84, sgn * 164, 16.5, 15, mTerracotta);
    }

    // Central 220 × 114 m Symmetric Imperial Bath Block
    const block = addBox(baths, 220, 2.2, 114, 0, 1.1, -18, mMarbleCream);
    groundMeshes.push(block);
    addBox(baths, 214, 0.22, 108, 0, 2.32, -18, mOpus);

    // Soaring Cross-Vaulted FRIGIDARIUM (central hall: 58 × 24 m, 36 m tall, 8 colossal granite columns)
    addBox(baths, 60, 34, 28, 0, 19.2, -18, mBrick);
    addBox(baths, 62, 2.2, 30, 0, 36.8, -18, mMarble);
    for (let i = -1; i <= 1; i++) {
      // Three colossal groin-vaulted roof bays
      const vault = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 14.5, 18.5, 16, 1, false, 0, Math.PI), mTerracotta);
      vault.rotation.z = Math.PI / 2;
      vault.position.set(i * 19.5, 37.5, -18);
      baths.add(vault);
    }
    // 8 Colossal Egyptian Granite Columns inside/framing the Frigidarium
    for (const cx of [-24, -8, 8, 24]) {
      addCol(baths, cx, 2.4, -31, 0.95, 22, mGranite, mGold);
      addCol(baths, cx, 2.4, -5, 0.95, 22, mGranite, mGold);
    }

    // Open-air NATATIO (50 × 22 m Olympic-scale imperial swimming pool on the North side)
    addBox(baths, 54, 1.2, 26, 0, 2.5, -56, mMarble);
    addBox(baths, 50, 0.22, 22, 0, 3.18, -56, mPoolWater);
    for (let i = -4; i <= 4; i++) addCol(baths, i * 6.2, 2.4, -71, 0.55, 12.5, mMarble, mGold);

    // TEPIDARIUM (warm vaulted hall between Frigidarium & Caldarium)
    addBox(baths, 30, 24, 24, 0, 14.2, 8, mMarbleCream);
    const tepDome = new THREE.Mesh(new THREE.SphereGeometry(12, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mTerracotta);
    tepDome.position.set(0, 26.2, 8);
    baths.add(tepDome);

    // Huge Domed Circular CALDARIUM (35 m diameter rotunda projecting south with clerestory windows)
    const caldDrum = new THREE.Mesh(new THREE.CylinderGeometry(18.5, 19.5, 24, 32), mBrick);
    caldDrum.position.set(0, 14.2, 38);
    baths.add(caldDrum);
    // Clerestory ring of tall arched windows & marble pilasters
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      addCol(baths, Math.cos(a) * 19.2, 2.4, 38 + Math.sin(a) * 19.2, 0.55, 22, mMarble);
      addBox(baths, 2.6, 8.5, 0.8, Math.cos(a + 0.19) * 18.8, 18, 38 + Math.sin(a + 0.19) * 18.8, mGlass)
        .rotation.y = -(a + 0.19) + Math.PI / 2;
    }
    const caldDome = new THREE.Mesh(new THREE.SphereGeometry(18.6, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), mTerracotta);
    caldDome.position.set(0, 26.2, 38);
    baths.add(caldDome);
    const caldFinial = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 3.0, 16), mGold);
    caldFinial.position.set(0, 45.2, 38);
    baths.add(caldFinial);

    // Twin Symmetric Colonnaded PALAESTRAE (East & West exercise courts)
    for (const sgn of [-1, 1]) {
      const px = sgn * 74;
      addBox(baths, 64, 15, 76, px, 9.7, -18, mBrick);
      addBox(baths, 46, 0.25, 56, px, 2.45, -18, mPaving);
      for (let i = -3; i <= 3; i++) {
        addCol(baths, px + i * 6.5, 2.4, -44, 0.42, 9.2, mMarble);
        addCol(baths, px + i * 6.5, 2.4, 8, 0.42, 9.2, mMarble);
      }
      addBox(baths, 66, 1.4, 14, px, 17.6, -50, mTerracotta);
      addBox(baths, 66, 1.4, 14, px, 17.6, 14, mTerracotta);
    }

    // Aqua Marcia (Aqua Antoniniana) Branch Aqueduct Arcade feeding the Baths cisterns from the south
    for (let i = 0; i < 18; i++) {
      const az = 166 + i * 16;
      addBox(baths, 3.4, 19, 4.2, 0, 9.5, az, mBrick);
      addBox(baths, 3.6, 1.2, 4.6, 0, 19.2, az, mTravertine);
    }
    addBox(baths, 3.2, 3.4, 290, 0, 20.8, 306, mTravertine);
    addBox(baths, 1.6, 0.4, 288, 0, 22.6, 306, mWater);

    group.add(baths);
    makeLabel(group, 'BATHS OF CARACALLA (THERMAE ANTONINIANAE)', BATHS_X, 58, BATHS_Z, 1.35, 'rgba(72,18,24,0.94)', '#ffd977');
    makeLabel(group, 'AQUA MARCIA AQUEDUCT', BATHS_X + 125, 32, BATHS_Z + 225, 0.9);
  }

  // ==========================================================================
  // 10. COLOSSEUM (FLAVIAN AMPHITHEATRE) & ARCH OF CONSTANTINE
  // ==========================================================================
  {
    const colo = new THREE.Group();
    colo.position.set(COLO_X, 0.45, COLO_Z);
    colo.rotation.y = 0.14;

    const RX_OUT = 94.5, RZ_OUT = 78.0; // Exact 189 × 156 m outer ellipse
    const RX_IN = 43.0, RZ_IN = 27.0;   // Exact 86 × 54 m arena ellipse

    // Travertine elliptical esplanade
    const coloPlaza = new THREE.Mesh(new THREE.CylinderGeometry(114, 114, 0.4, 48), mPaving);
    coloPlaza.scale.set(1, 1, 0.85);
    coloPlaza.position.y = 0.2;
    colo.add(coloPlaza);
    groundMeshes.push(coloPlaza);

    // Arena sand floor (86 × 54 m)
    const arena = new THREE.Mesh(new THREE.CylinderGeometry(RX_IN, RX_IN, 0.45, 40), mSand);
    arena.scale.set(1, 1, RZ_IN / RX_IN);
    arena.position.y = 0.55;
    colo.add(arena);

    // 4-Story Elliptical Travertine Facade (Doric, Ionic, Corinthian, Attic with Velarium Masts)
    const bays = 64;
    const storyHeights = [10.8, 11.8, 11.6, 14.3];
    let yCur = 0.4;
    for (let st = 0; st < 4; st++) {
      const sh = storyHeights[st];
      const isAttic = st === 3;
      // Continuous entablature ring at top of each story
      const ringGeo = new THREE.RingGeometry(RX_OUT - 3.6, RX_OUT + 0.6, 64);
      const ring = new THREE.Mesh(ringGeo, mTravertine);
      ring.rotation.x = -Math.PI / 2;
      ring.scale.set(1, RZ_OUT / RX_OUT, 1);
      ring.position.y = yCur + sh;
      colo.add(ring);

      for (let i = 0; i < bays; i++) {
        const a = (i / bays) * Math.PI * 2;
        const px = Math.cos(a) * RX_OUT;
        const pz = Math.sin(a) * RZ_OUT;
        const pier = addBox(colo, isAttic ? 8.2 : 3.2, sh, 3.8, px, yCur + sh / 2, pz, mTravertine);
        pier.rotation.y = -Math.atan2(Math.cos(a) * RZ_OUT, -Math.sin(a) * RX_OUT);
        if (isAttic && i % 2 === 0) {
          // Bronze velarium awning masts projecting above the attic
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9.5, 6), mDarkBronze);
          mast.position.set(px * 0.99, yCur + sh + 4.5, pz * 0.99);
          colo.add(mast);
        }
      }
      yCur += sh;
    }

    // Interior Tiered Marble Cavea Seating (4 concentric elliptical bowl rings)
    for (let t = 0; t < 4; t++) {
      const frac = (t + 0.5) / 4;
      const rx = RX_IN + (RX_OUT - 7 - RX_IN) * frac;
      const rz = RZ_IN + (RZ_OUT - 7 - RZ_IN) * frac;
      const h = 4.2 + t * 9.8;
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(rx + 6, rx - 4, 9.5, 48, 1, true),
        t % 2 === 0 ? mMarbleCream : mMarble
      );
      bowl.material = bowl.material.clone();
      bowl.material.side = THREE.DoubleSide;
      bowl.scale.set(1, 1, rz / rx);
      bowl.position.y = h;
      colo.add(bowl);
    }

    group.add(colo);
    makeLabel(group, 'COLOSSEUM (FLAVIAN AMPHITHEATRE)', COLO_X, 66, COLO_Z, 1.4, 'rgba(72,18,24,0.94)', '#ffd977');

    // Arch of Constantine beside the Colosseum at (448, 311)
    const ac = new THREE.Group();
    ac.position.set(CONST_X, 0.45, CONST_Z);
    ac.rotation.y = 0.22;
    const w = 25.7, h = 21.0, d = 7.4;
    for (const px of [-w * 0.42, -w * 0.16, w * 0.16, w * 0.42]) {
      addBox(ac, 3.6, 13.5, d, px, 6.75, 0, mMarble);
      addCol(ac, px, 2.2, d / 2 + 0.55, 0.44, 9.8, mGranite, mGold);
      addCol(ac, px, 2.2, -d / 2 - 0.55, 0.44, 9.8, mGranite, mGold);
    }
    addBox(ac, w + 1.0, 2.0, d + 1.2, 0, 14.5, 0, mTrim);
    addBox(ac, w * 0.96, 5.4, d * 0.92, 0, 18.2, 0, mMarble);
    addBox(ac, 9.5, 3.2, d * 0.98, 0, 18.2, 0, mMarbleCream);
    addBox(ac, 7.5, 2.4, 3.2, 0, 22.1, 0, mGold);
    group.add(ac);
    makeLabel(group, 'ARCH OF CONSTANTINE', CONST_X, 29, CONST_Z, 0.95);
  }

  // ==========================================================================
  // 11. PANTHEON — 8-Column Corinthian Portico + 43.3 m Coffered Dome & Open Oculus
  // ==========================================================================
  {
    const pant = new THREE.Group();
    pant.position.set(PANT_X, 0.45, PANT_Z);

    // Forecourt marble piazza
    const pPiazza = addBox(pant, 88, 0.45, 118, 0, 0.225, -10, mPaving);
    groundMeshes.push(pPiazza);

    // Walkable Opus Sectile interior rotunda floor (43.3 m diameter)
    const rotFloor = new THREE.Mesh(new THREE.CylinderGeometry(22.2, 22.2, 0.6, 48), mOpus);
    rotFloor.position.set(0, 0.65, 16);
    pant.add(rotFloor);
    groundMeshes.push(rotFloor);

    // Massive Cylindrical Rotunda Drum (open on the north doorway so you can walk inside!)
    const drumGeo = new THREE.CylinderGeometry(23.5, 23.8, 22.5, 48, 1, true, 0.28, Math.PI * 2 - 0.56);
    const drumMat = mBrick.clone();
    drumMat.side = THREE.DoubleSide;
    const drum = new THREE.Mesh(drumGeo, drumMat);
    drum.position.set(0, 11.9, 16);
    drum.rotation.y = Math.PI; // Open toward -Z (north portico)
    pant.add(drum);

    // Interior marble veneer & 7 recessed niches around the rotunda
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      if (i === 4) continue; // North entrance
      addCol(pant, Math.sin(a) * 20.4, 0.9, 16 + Math.cos(a) * 20.4, 0.58, 11.5, mPorphyry, mGold);
    }

    // Stepped exterior concrete drum rings + Coffered Dome with Open 9 m Oculus!
    const domeGeo = new THREE.SphereGeometry(23.6, 48, 24, 0, Math.PI * 2, 0.20, Math.PI * 0.5 - 0.20);
    const dome = new THREE.Mesh(domeGeo, mCoffer);
    dome.position.set(0, 22.6, 16);
    pant.add(dome);
    const oculusGold = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.35, 12, 36), mGold);
    oculusGold.rotation.x = Math.PI / 2;
    oculusGold.position.set(0, 45.7, 16);
    pant.add(oculusGold);

    // Intermediate marble vestibule block + 8-Column Corinthian Granite Portico (North facade)
    addBox(pant, 34, 24, 10, 0, 12.4, -8.5, mMarbleCream);
    // Open doorway portal frame
    addBox(pant, 7.5, 12, 1.2, -5.8, 6.8, -8.5, mMarble);
    addBox(pant, 7.5, 12, 1.2, 5.8, 6.8, -8.5, mMarble);
    // 8 front columns + 2 inner rows of 4 granite columns
    for (let i = -3.5; i <= 3.5; i += 1) {
      addCol(pant, i * 4.4, 0.9, -24, 0.72, 14.2, mGranite, mMarble);
    }
    for (const rz of [-19, -14]) {
      for (const cx of [-15.4, -6.6, 6.6, 15.4]) {
        addCol(pant, cx, 0.9, rz, 0.72, 14.2, mGranite, mMarble);
      }
    }
    addBox(pant, 35, 2.8, 17, 0, 16.5, -16.5, mMarble);
    addPediment(pant, 36, 7.8, 17.5, 0, 17.9, -16.5, mMarble);

    group.add(pant);
    makeLabel(group, 'PANTHEON · COFFERED DOME & OCULUS', PANT_X, 56, PANT_Z + 12, 1.25, 'rgba(72,18,24,0.92)', '#ffd977');
  }

  // ==========================================================================
  // 12. ROMA TERMINI IMPERIALE — Classical Roman HSR Terminus + Rome ↔ Danubia Express
  // ==========================================================================
  const expressTrain = new THREE.Group();
  {
    const term = new THREE.Group();
    term.position.set(TERM_X, 0.45, TERM_Z);
    term.rotation.y = 0.68; // Aligned along the real Termini NW–SE rail approach

    // Monumental Classical Roman travertine-and-gold concourse headhouse
    const deck = addBox(term, 360, 1.4, 96, 0, 0.7, 0, mTravertine);
    groundMeshes.push(deck);
    addBox(term, 66, 26, 98, -142, 14.4, 0, mMarbleCream);
    addPediment(term, 98, 9.5, 66, -142, 27.4, 0, mTerracotta).rotation.y = Math.PI / 2;
    // Grand colonnaded west entrance facade
    for (let j = -5; j <= 5; j++) addCol(term, -176, 1.4, j * 8.2, 0.68, 18.5, mMarble, mGold);

    // Twin Roman barrel-vaulted glass-and-bronze train sheds over 4 high-speed tracks
    for (const tz of [-22, 22]) {
      const vault = new THREE.Mesh(
        new THREE.CylinderGeometry(20, 20, 250, 24, 1, true, 0, Math.PI),
        mGlass
      );
      vault.rotation.z = Math.PI / 2;
      vault.rotation.y = Math.PI / 2;
      vault.position.set(16, 14, tz);
      term.add(vault);
      // Travertine & gilded arch ribs
      for (let rx = -100; rx <= 135; rx += 26) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(20.1, 0.55, 8, 28, Math.PI), mGold);
        rib.rotation.y = Math.PI / 2;
        rib.position.set(rx, 14, tz);
        term.add(rib);
      }
    }

    // Marble platforms & steel tracks extending east toward the Danubia viaduct corridor
    for (const pz of [-38, 0, 38]) addBox(term, 290, 1.2, 11, 20, 2.0, pz, mMarble);
    for (const trZ of [-22, -13, 13, 22]) {
      addBox(term, 3200, 0.25, 3.8, 1350, 1.55, trZ, mBasalt);
      addBox(term, 3200, 0.16, 0.25, 1350, 1.72, trZ - 0.8, mSteel);
      addBox(term, 3200, 0.16, 0.25, 1350, 1.72, trZ + 0.8, mSteel);
    }

    // Helper: Imperial Crimson, Gold & White High-Speed Express Train
    const makeHsrTrain = (trackZ) => {
      const tr = new THREE.Group();
      for (let c = 0; c < 6; c++) {
        const cx = (c - 2.5) * 24.5;
        addBox(tr, 23.2, 3.6, 3.1, cx, 3.5, trackZ, mMarble);
        addBox(tr, 23.3, 0.75, 3.18, cx, 4.1, trackZ, mCrimson);
        addBox(tr, 23.3, 0.28, 3.22, cx, 3.55, trackZ, mGold);
        addBox(tr, 21.5, 1.15, 3.16, cx, 4.65, trackZ, mNavy);
      }
      // Aerodynamic nose cones at both ends
      for (const sgn of [-1, 1]) {
        const nose = new THREE.Mesh(new THREE.ConeGeometry(1.75, 5.8, 12), mCrimson);
        nose.rotation.z = sgn > 0 ? -Math.PI / 2 : Math.PI / 2;
        nose.position.set(sgn * 74.5, 3.3, trackZ);
        tr.add(nose);
      }
      return tr;
    };

    // Docked Carthage / Lugdunum Express train on South Track
    term.add(makeHsrTrain(22));
    // Animated Rome ↔ Danubia Express gliding along the North Track
    expressTrain.add(makeHsrTrain(-13));
    term.add(expressTrain);

    group.add(term);
    makeLabel(group, 'ROMA TERMINI IMPERIALE · HIGH-SPEED RAIL', TERM_X, 52, TERM_Z, 1.35, 'rgba(19,41,75,0.94)', '#f5d77a');
    makeLabel(group, 'Rome ↔ Danubia · Carthage · Lugdunum Express', TERM_X, 41, TERM_Z, 0.92, 'rgba(72,18,24,0.9)', '#ffffff');
  }

  // ==========================================================================
  // 13. INSTANCED CLASSICAL ROMAN INSULAE & MEDITERRANEAN CYPRESS / PINE GROVES
  // ==========================================================================
  {
    const rand = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

    // Exclusion zones so insulae/trees never overlap major monuments or Tiber River
    const isClear = (x, z) => {
      if (Math.hypot(x, z) < 195) return false;                     // Roman Forum
      if (Math.hypot(x - VESTA_X, z - VESTA_Z) < 60) return false;
      if (Math.hypot(x - ATRIUM_X, z - ATRIUM_Z) < 95) return false;
      if (Math.hypot(x - CAP_X, z - CAP_Z) < 125) return false;
      if (Math.hypot(x - PAL_X, z - PAL_Z) < 210) return false;
      if (Math.hypot(x - CIRCUS_X, z - CIRCUS_Z) < 340) return false;
      if (Math.hypot(x - BATHS_X, z - BATHS_Z) < 255) return false;
      if (Math.hypot(x - COLO_X, z - COLO_Z) < 145) return false;
      if (Math.hypot(x - CONST_X, z - CONST_Z) < 55) return false;
      if (Math.hypot(x - PANT_X, z - PANT_Z) < 110) return false;
      if (Math.hypot(x - TERM_X, z - TERM_Z) < 240) return false;
      if (x > -1280 && x < -540 && z > -1400 && z < 1600) return false; // Tiber corridor
      return true;
    };

    // Instanced Roman Insulae & Patrician Villas framing the imperial core
    const insulae = [];
    for (let i = 0; i < 320; i++) {
      const a = rand(i * 5 + 1) * Math.PI * 2;
      const r = 240 + Math.sqrt(rand(i * 5 + 2)) * 1550;
      const x = Math.cos(a) * r + 150;
      const z = Math.sin(a) * r + 220;
      if (!isClear(x, z)) continue;
      insulae.push([x, z, 14 + rand(i * 7) * 16, 10 + rand(i * 11) * 9, 14 + rand(i * 13) * 16, rand(i * 17) * Math.PI]);
    }
    if (insulae.length > 0) {
      const bodyGeo = new THREE.BoxGeometry(1, 1, 1);
      const roofGeo = new THREE.BoxGeometry(1.06, 0.16, 1.06);
      const bInst = new THREE.InstancedMesh(bodyGeo, mMarbleCream, insulae.length);
      const rInst = new THREE.InstancedMesh(roofGeo, mTerracotta, insulae.length);
      const d = new THREE.Object3D();
      for (let i = 0; i < insulae.length; i++) {
        const [x, z, w, h, dep, rot] = insulae[i];
        d.position.set(x, h / 2, z); d.scale.set(w, h, dep); d.rotation.set(0, rot, 0); d.updateMatrix();
        bInst.setMatrixAt(i, d.matrix);
        d.position.set(x, h + 0.9, z); d.scale.set(w, 1.8, dep); d.updateMatrix();
        rInst.setMatrixAt(i, d.matrix);
      }
      group.add(bInst, rInst);
    }

    // Instanced Italian Cypresses & Roman Umbrella Pines
    const trees = [];
    for (let i = 0; i < 420; i++) {
      const a = rand(i * 3 + 91) * Math.PI * 2;
      const r = 180 + Math.sqrt(rand(i * 3 + 92)) * 1850;
      const x = Math.cos(a) * r + 140;
      const z = Math.sin(a) * r + 260;
      if (!isClear(x, z)) continue;
      trees.push([x, z, i % 2 === 0, 0.85 + rand(i * 19) * 0.55]);
    }
    const cypresses = trees.filter((t) => t[2]);
    const pines = trees.filter((t) => !t[2]);
    const d = new THREE.Object3D();

    if (cypresses.length > 0) {
      const cTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.5, 3.2, 6), mTrunk, cypresses.length);
      const cCrown = new THREE.InstancedMesh(new THREE.ConeGeometry(2.1, 13.5, 7), mCypress, cypresses.length);
      for (let i = 0; i < cypresses.length; i++) {
        const [x, z, , sc] = cypresses[i];
        d.position.set(x, 1.6 * sc, z); d.scale.set(sc, sc, sc); d.rotation.set(0, i, 0); d.updateMatrix();
        cTrunk.setMatrixAt(i, d.matrix);
        d.position.set(x, 8.8 * sc, z); d.scale.set(sc, sc, sc); d.updateMatrix();
        cCrown.setMatrixAt(i, d.matrix);
      }
      group.add(cTrunk, cCrown);
    }

    if (pines.length > 0) {
      const pTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 0.65, 9.5, 6), mTrunk, pines.length);
      const pCrown = new THREE.InstancedMesh(new THREE.CylinderGeometry(5.6, 3.2, 3.4, 9), mPine, pines.length);
      for (let i = 0; i < pines.length; i++) {
        const [x, z, , sc] = pines[i];
        d.position.set(x, 4.75 * sc, z); d.scale.set(sc, sc, sc); d.rotation.set(0, i, 0); d.updateMatrix();
        pTrunk.setMatrixAt(i, d.matrix);
        d.position.set(x, 10.6 * sc, z); d.scale.set(sc, sc, sc); d.updateMatrix();
        pCrown.setMatrixAt(i, d.matrix);
      }
      group.add(pTrunk, pCrown);
    }
  }


  // ==========================================================================
  // 13B. PAPAL VATICAN QUARTER, CASTEL SANT'ANGELO, QUIRINAL PALACE & ROMAN CITYSCAPE BEEF-UP
  // ==========================================================================
  const VAT_X = -1140, VAT_Z = -580;
  const CSA_X = -820,  CSA_Z = -530;
  const QUIR_X = 240,  QUIR_Z = -560;
  {
    const mTravR = new THREE.MeshStandardMaterial({ color: 0xe6dac4, roughness: 0.72, metalness: 0.04 });
    const mTrimR = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.58, metalness: 0.05 });
    const mLeadR = new THREE.MeshStandardMaterial({ color: 0x677382, roughness: 0.45, metalness: 0.35 });
    const mGoldR = new THREE.MeshStandardMaterial({ color: 0xd4aa37, roughness: 0.24, metalness: 0.84 });
    const mOchreR = new THREE.MeshStandardMaterial({ color: 0xdcb982, roughness: 0.76, metalness: 0.04 });
    const mTerraR = new THREE.MeshStandardMaterial({ color: 0xb65536, roughness: 0.74, metalness: 0.05 });
    const mGranR = new THREE.MeshStandardMaterial({ color: 0x9b5d4a, roughness: 0.58, metalness: 0.08 });
    const mWatR = new THREE.MeshStandardMaterial({ color: 0x2a7b9b, roughness: 0.12, metalness: 0.34, transparent: true, opacity: 0.88 });

    const rBox = (parent, w, h, d, x, y, z, mat, isGround = false) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = !isGround; m.receiveShadow = true;
      parent.add(m);
      if (isGround) groundMeshes.push(m);
      return m;
    };

    // 1. VATICAN APOSTOLIC PALACE & ST. PETER'S SQUARE (facing East toward Tiber & Castel Sant'Angelo)
    const vat = new THREE.Group();
    vat.position.set(VAT_X, 0.5, VAT_Z);
    rBox(vat, 240, 0.6, 200, 30, 0.3, 0, mTravR, true);
    // Bernini's Elliptical Colonnade (opening East +X)
    const cGeo = new THREE.CylinderGeometry(0.75, 0.85, 13, 10);
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 18; i++) {
        const a = -0.9 + (i / 18) * 1.8;
        for (const dr of [0, 6.5]) {
          const cx = 66 + Math.sin(a) * (42 + dr);
          const cz = side * Math.cos(a) * (54 + dr);
          const col = new THREE.Mesh(cGeo, mTravR);
          col.position.set(cx, 7.0, cz); vat.add(col);
        }
        const ent = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.4, 11.5), mTrimR);
        ent.position.set(66 + Math.sin(a) * 45.2, 14.5, side * Math.cos(a) * 57.2);
        ent.rotation.y = side * a; vat.add(ent);
      }
    }
    // St. Peter's Square Obelisk & Twin Fountains
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.4, 24, 4), mGranR);
    ob.rotation.y = Math.PI / 4; ob.position.set(66, 14, 0); vat.add(ob);
    rBox(vat, 5.2, 4.2, 5.2, 66, 2.4, 0, mTrimR);
    for (const fz of [-26, 26]) {
      const fb = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.6, 1.3, 16), mTrimR);
      fb.position.set(66, 1.1, fz); vat.add(fb);
      const fp = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 0.4, 16), mWatR);
      fp.position.set(66, 1.6, fz); vat.add(fp);
    }
    // St. Peter's Basilica Maderno Facade & Michelangelo's Great Dome
    rBox(vat, 18, 30, 86, -8, 15.5, 0, mTravR);
    rBox(vat, 64, 26, 60, -48, 13.5, 0, mTravR);
    rBox(vat, 34, 24, 96, -54, 12.5, 0, mTravR);
    const vDrum = new THREE.Mesh(new THREE.CylinderGeometry(20, 20.5, 16, 20), mTrimR);
    vDrum.position.set(-52, 34, 0); vat.add(vDrum);
    const vCup = new THREE.Mesh(new THREE.SphereGeometry(20, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), mLeadR);
    vCup.scale.set(1, 1.30, 1); vCup.position.set(-52, 42, 0); vat.add(vCup);
    const vLant = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 10, 10), mTrimR);
    vLant.position.set(-52, 71, 0); vat.add(vLant);
    const vCross = new THREE.Mesh(new THREE.ConeGeometry(3.2, 8, 8), mGoldR);
    vCross.position.set(-52, 79, 0); vat.add(vCross);
    // Apostolic Palace Wings (north of St. Peter's Square)
    rBox(vat, 68, 25, 32, 12, 13.0, -76, mOchreR);
    rBox(vat, 70, 3.8, 34, 12, 26.8, -76, mTerraR);
    rBox(vat, 34, 28, 28, 36, 14.5, -62, mOchreR);
    group.add(vat);
    makeLabel(group, 'PAPAL RESIDENCE · ST. PETER’S BASILICA & APOSTOLIC PALACE', VAT_X - 10, 96, VAT_Z, 1.35, 'rgba(72,18,24,0.95)', '#ffd977');

    // 2. CASTEL SANT'ANGELO (MAUSOLEUM OF HADRIAN) & PONTE SANT'ANGELO
    const csa = new THREE.Group();
    csa.position.set(CSA_X, 0.5, CSA_Z);
    rBox(csa, 62, 12, 62, 0, 6.2, 0, mTravR);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(24, 25, 22, 20), mTravR);
    cyl.position.set(0, 22, 0); csa.add(cyl);
    rBox(csa, 16, 12, 16, 0, 36, 0, mOchreR);
    const angel = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6.5, 6), mGoldR);
    angel.position.set(0, 45, 0); csa.add(angel);
    // Ponte Sant'Angelo crossing south over the Tiber
    rBox(csa, 14, 3.5, 92, 8, 4.2, 76, mTravR, true);
    group.add(csa);
    makeLabel(group, 'CASTEL SANT’ANGELO & PONTE SANT’ANGELO', CSA_X, 58, CSA_Z, 1.0);

    // 3. QUIRINAL PALACE (PALAZZO DEL QUIRINALE — PRIMARY PAPAL RESIDENCE IN 1731)
    const quir = new THREE.Group();
    quir.position.set(QUIR_X, 16.5, QUIR_Z);
    rBox(quir, 160, 16.5, 130, 0, -8.25, 0, mTravR, true); // Quirinal Hill terrace
    rBox(quir, 126, 20, 22, 0, 10, -42, mOchreR);
    rBox(quir, 128, 3.2, 24, 0, 21.4, -42, mTerraR);
    rBox(quir, 22, 19, 86, -52, 9.5, 4, mOchreR);
    rBox(quir, 22, 19, 86,  52, 9.5, 4, mOchreR);
    rBox(quir, 118, 17, 18, 0, 8.5, 42, mOchreR);
    rBox(quir, 12, 32, 12, -52, 16, 44, mOchreR); // Torre del Torrino
    // Quirinal Obelisk in front piazza
    const qOb = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.0, 16, 4), mGranR);
    qOb.rotation.y = Math.PI / 4; qOb.position.set(0, 9.5, 68); quir.add(qOb);
    group.add(quir);
    makeLabel(group, 'QUIRINAL PALACE (1731 PAPAL RESIDENCE)', QUIR_X, 58, QUIR_Z, 1.15, 'rgba(72,18,24,0.94)', '#ffd977');

    // 4. TRAJAN'S COLUMN & PIAZZA NAVONA BAROQUE SQUARE
    const trCol = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.3, 34, 14), mTrimR);
    trCol.position.set(-25, 18, -195); group.add(trCol);
    const trTop = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 10), mGoldR);
    trTop.position.set(-25, 36.2, -195); group.add(trTop);
    makeLabel(group, 'TRAJAN’S COLUMN & IMPERIAL FORA', -25, 46, -195, 0.88);

    // Piazza Navona Obelisk & Sant'Agnese Baroque Dome
    const navOb = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.1, 18, 4), mGranR);
    navOb.rotation.y = Math.PI / 4; navOb.position.set(-470, 10.5, -325); group.add(navOb);
    const navD = new THREE.Mesh(new THREE.SphereGeometry(12, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), mLeadR);
    navD.position.set(-508, 22, -325); group.add(navD);
    makeLabel(group, 'PIAZZA NAVONA · BAROQUE ROME', -470, 42, -325, 0.92);

    // 5. DENSE ROMAN BAROQUE CITYSCAPE & SKYLINE DOMES (Campus Martius, Esquiline, Tiber)
    const domeSpots = [
      [-320, -180], [-210, -340], [-640, -240], [-360, -520], [60, -360],
      [420, -320], [680, -140], [-520, 120], [360, 560], [-260, 620]
    ];
    for (const [dx, dz] of domeSpots) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(34, 18, 28), mTravR);
      base.position.set(dx, 9.5, dz); group.add(base);
      const dm = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 10, 6, 12), mTrimR);
      dm.position.set(dx, 21, dz); group.add(dm);
      const cp = new THREE.Mesh(new THREE.SphereGeometry(9.5, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), mLeadR);
      cp.position.set(dx, 24, dz); group.add(cp);
    }

    const rBlocks = [];
    let rSeed = 753;
    const rRnd = () => { rSeed = (rSeed * 16807) % 2147483647; return (rSeed - 1) / 2147483646; };
    const rZones = [[-420, -210], [-620, -380], [180, -310], [490, -210], [740, 80], [-340, 210], [520, 580], [-950, -320]];
    for (const [zx, zz] of rZones) {
      for (let i = 0; i < 16; i++) {
        const bx = zx + (rRnd() - 0.5) * 260;
        const bz = zz + (rRnd() - 0.5) * 220;
        if (Math.hypot(bx, bz) < 210) continue;
        if (Math.hypot(bx - VAT_X, bz - VAT_Z) < 175) continue;
        if (Math.hypot(bx - QUIR_X, bz - QUIR_Z) < 120) continue;
        if (Math.hypot(bx - COLO_X, bz - COLO_Z) < 165) continue;
        rBlocks.push([bx, 0.5, bz, (Math.floor(rRnd() * 4) * Math.PI) / 2, 22 + rRnd() * 26, 13 + rRnd() * 10]);
      }
    }
    const rbGeo = new THREE.BoxGeometry(1, 1, 1); rbGeo.translate(0, 0.5, 0);
    const imRB = new THREE.InstancedMesh(rbGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), rBlocks.length);
    const rrGeo = new THREE.BoxGeometry(1.04, 2.4, 1.04); rrGeo.translate(0, 0.5, 0);
    const imRR = new THREE.InstancedMesh(rrGeo, mTerraR, rBlocks.length);
    const m4r = new THREE.Matrix4(), qr = new THREE.Quaternion(), sr = new THREE.Vector3(), pr = new THREE.Vector3(), upR = new THREE.Vector3(0, 1, 0), colr = new THREE.Color();
    const rColors = [0xe6d6bc, 0xdcc196, 0xeadfcc, 0xd5b082];
    rBlocks.forEach((b, i) => {
      qr.setFromAxisAngle(upR, b[3]);
      sr.set(b[4], b[5], b[4] * 0.78);
      pr.set(b[0], b[1], b[2]);
      m4r.compose(pr, qr, sr); imRB.setMatrixAt(i, m4r);
      colr.setHex(rColors[i % rColors.length]); imRB.setColorAt(i, colr);
      sr.set(b[4], 1, b[4] * 0.78);
      pr.set(b[0], b[1] + b[5], b[2]);
      m4r.compose(pr, qr, sr); imRR.setMatrixAt(i, m4r);
    });
    group.add(imRB, imRR);
  }

  // ==========================================================================
  // 14. IN-VR TRAVEL PORTALS (ALL CLICKS KEEP USER INSIDE VR)
  // ==========================================================================
  // Roman Forum / Via Sacra portals near the Temple of Vesta
  const pDanForum = makeVrPortal('danubia',  'Danubia',  'Rome ↔ Danubia Alpine Express', 28, 0.5, 36, faceTo(28, 36, VESTA_X, VESTA_Z));
  const pCarForum = makeVrPortal('carthage', 'Carthage', 'Tyrrhenian Sea-Rail Corridor', 12, 0.5, 48, faceTo(12, 48, VESTA_X, VESTA_Z));
  const pLugForum = makeVrPortal('lugdunum', 'Lugdunum', 'Via Aurelia · Gaul Corridor', -6, 0.5, 58, faceTo(-6, 58, VESTA_X, VESTA_Z));
  const pFloForum = makeVrPortal('florentia', 'Florentia', 'Via Cassia · High-Speed Rail to Florence', -24, 0.5, 66, faceTo(-24, 66, VESTA_X, VESTA_Z));
  group.add(pDanForum.group, pCarForum.group, pLugForum.group, pFloForum.group);
  portals.push(pDanForum.hitMesh, pCarForum.hitMesh, pLugForum.hitMesh, pFloForum.hitMesh);

  // Roma Termini Imperiale platform portals
  const pDanTerm = makeVrPortal('danubia',  'Danubia Express',  'Direct High-Speed Rail to Danubia', TERM_X - 88, 2.0, TERM_Z - 26, faceTo(TERM_X - 88, TERM_Z - 26, TERM_X, TERM_Z));
  const pCarTerm = makeVrPortal('carthage', 'Carthage Express', 'Direct Mediterranean Corridor',       TERM_X - 66, 2.0, TERM_Z - 48, faceTo(TERM_X - 66, TERM_Z - 48, TERM_X, TERM_Z));
  const pLugTerm = makeVrPortal('lugdunum', 'Lugdunum Express', 'Direct Corridor to Roman Gaul',       TERM_X - 44, 2.0, TERM_Z - 70, faceTo(TERM_X - 44, TERM_Z - 70, TERM_X, TERM_Z));
  const pFowTerm = makeVrPortal('fowling',  'Fowling Pond',     'Return to Raynham 1600',              TERM_X - 108, 2.0, TERM_Z - 6, faceTo(TERM_X - 108, TERM_Z - 6, TERM_X, TERM_Z));
  group.add(pDanTerm.group, pCarTerm.group, pLugTerm.group, pFowTerm.group);
  portals.push(pDanTerm.hitMesh, pCarTerm.hitMesh, pLugTerm.hitMesh, pFowTerm.hitMesh);

  // ==========================================================================
  // 15. CAMERA PRESETS, WALKABLE XR SPOTS, GROUND HEIGHT & ANIMATION TICK
  // ==========================================================================
  const views = {
    't-overview':  { p: [-560, 560, 1280],                   t: [160, 18, 340] },
    't-vestals':   { p: [VESTA_X - 46, 22, VESTA_Z + 52],    t: [ATRIUM_X - 24, 9, ATRIUM_Z - 10] },
    't-vesta-close': { p: [VESTA_X - 24, 15, VESTA_Z - 28],   t: [VESTA_X + 6, 5.5, VESTA_Z + 5] },
    't-atrium-close': { p: [ATRIUM_X - 44, 52, ATRIUM_Z - 40], t: [ATRIUM_X + 4, 2, ATRIUM_Z + 2] },
    't-palace':    { p: [PAL_X - 165, 92, PAL_Z + 225],      t: [PAL_X, 34, PAL_Z] },
    't-circus':    { p: [CIRCUS_X - 310, 96, CIRCUS_Z - 175], t: [CIRCUS_X + 40, 12, CIRCUS_Z + 20] },
    't-baths':     { p: [BATHS_X - 195, 118, BATHS_Z + 255], t: [BATHS_X, 24, BATHS_Z] },
    't-colosseum': { p: [COLO_X - 215, 76, COLO_Z + 170],    t: [COLO_X, 24, COLO_Z] },
    't-forum':     { p: [-145, 42, 112],                     t: [15, 10, 8] },
    't-terminus':  { p: [TERM_X - 285, 68, TERM_Z + 160],    t: [TERM_X, 16, TERM_Z] },
    't-vatican':   { p: [VAT_X + 210, 88, VAT_Z + 115],      t: [VAT_X - 24, 28, VAT_Z] },
    't-quirinal':  { p: [QUIR_X - 145, 72, QUIR_Z + 145],    t: [QUIR_X, 24, QUIR_Z] },
  };

  const xrSpots = [
    () => ({ x: VESTA_X - 22, z: VESTA_Z + 18, y: 0.48, face: [VESTA_X, VESTA_Z], banner: 'TEMPLE OF VESTA · SACRED ETERNAL FLAME' }),
    () => ({ x: ATRIUM_X - 18, z: ATRIUM_Z - 6, y: 1.75, face: [ATRIUM_X + 24, ATRIUM_Z + 10], banner: 'HOUSE OF THE VESTALS · PERISTYLE & REFLECTING POOLS' }),
    () => ({ x: -18, z: 10, y: 0.48, face: [-82, -32], banner: 'ROMAN FORUM · VIA SACRA & CURIA JULIA' }),
    () => ({ x: PAL_X - 20, z: PAL_Z - 10, y: 22.4, face: [CIRCUS_X, CIRCUS_Z], banner: 'IMPERIAL PALATINE PALACE · OVERLOOKING CIRCUS MAXIMUS' }),
    () => ({ x: CIRCUS_X - 40, z: CIRCUS_Z + 18, y: 0.85, face: [CIRCUS_X + 80, CIRCUS_Z + 35], banner: 'CIRCUS MAXIMUS · CENTRAL SPINA & OBELISKS' }),
    () => ({ x: BATHS_X - 10, z: BATHS_Z - 65, y: 2.75, face: [BATHS_X, BATHS_Z], banner: 'BATHS OF CARACALLA · FRIGIDARIUM & NATATIO' }),
    () => ({ x: COLO_X - 118, z: COLO_Z + 48, y: 0.65, face: [COLO_X, COLO_Z], banner: 'COLOSSEUM · FLAVIAN AMPHITHEATRE' }),
    () => ({ x: PANT_X, z: PANT_Z + 12, y: 1.15, face: [PANT_X, PANT_Z + 22], banner: 'PANTHEON · WALKABLE ROTUNDA & COFFERED DOME' }),
    () => ({ x: VAT_X + 92, z: VAT_Z + 14, y: 1.2, face: [VAT_X - 30, VAT_Z], banner: 'ST. PETER’S SQUARE · PAPAL RESIDENCE & VATICAN' }),
    () => ({ x: QUIR_X - 10, z: QUIR_Z + 80, y: 17.0, face: [QUIR_X, QUIR_Z], banner: 'QUIRINAL PALACE · 1731 PAPAL RESIDENCE' }),
    () => ({ x: TERM_X - 75, z: TERM_Z - 12, y: 2.1, face: [TERM_X + 20, TERM_Z + 10], banner: 'ROMA TERMINI IMPERIALE · DIRECT TO DANUBIA' }),
  ];

  const groundAt = (x, z) => {
    // Palatine Hill plateau
    if (Math.hypot(x - PAL_X, z - PAL_Z) < 130) return 22.4;
    // Capitoline Hill plateau
    if (Math.hypot(x - CAP_X, z - CAP_Z) < 78) return 24.4;
    // House of the Vestals raised courtyard
    if (Math.hypot(x - ATRIUM_X, z - ATRIUM_Z) < 42) return 1.75;
    // Baths of Caracalla central bath block
    if (Math.hypot(x - BATHS_X, z - BATHS_Z) < 105) return 2.75;
    // Roma Termini platforms
    if (Math.hypot(x - TERM_X, z - TERM_Z) < 165) return 2.1;
    // Pantheon rotunda floor
    if (Math.hypot(x - PANT_X, z - (PANT_Z + 16)) < 24) return 1.15;
    return 0.48;
  };

  function tick(t) {
    // Smoothly glide the Rome ↔ Danubia High-Speed Express train along the corridor
    const cycle = ((t * 62) % 3400) - 400;
    expressTrain.position.x = cycle;

    // Gentle living flicker on the Sacred Eternal Flame inside the Temple of Vesta
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i];
      const pulse = 1 + Math.sin(t * 9.5 + i) * 0.08 + Math.cos(t * 15.2) * 0.05;
      f.outer.scale.set(1 + Math.sin(t * 7.2) * 0.06, pulse, 1 + Math.cos(t * 6.8) * 0.06);
      f.inner.scale.set(1, pulse * 1.04, 1);
      f.light.intensity = 3.4 + Math.sin(t * 11.3) * 0.55;
    }
  }

  group.userData.trains = [expressTrain];
  return { group, groundMeshes, portals, xrSpots, views, groundAt, tick };
}
