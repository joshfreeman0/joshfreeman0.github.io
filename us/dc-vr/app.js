import * as THREE from 'three';
import { OrbitControls } from '../../vr/lib/OrbitControls.js';
import { VRButton } from '../../vr/lib/VRButton.js';
import { installAlwaysVrButton } from '../../vr/vr-button.js?v=vrbtn2';
import { buildStateBallroom, buildFederalDiamondAndMarkers, buildJonesPointReconstruction, buildBoundaryMarkerMuseum, DIAMOND_HALF_DIAGONAL_M } from './expansion.js?v=jpcivic16';
import { loadSatelliteGround } from './imagery.js?v=sat11';

// Real 1791 geography, in meters, with the Diamond center at the origin.
// +X is east and +Z is south. Building models stay at walkable meter scale.
const GEO = {
  whiteHouse: { x: 352, z: -536 },
  monument: { x: 461, z: 374 },
  lincoln: { x: -832, z: 397 },
  capitol: { x: 2736, z: 323 },
};
const WH_DX = GEO.whiteHouse.x - 0;
const WH_DZ = GEO.whiteHouse.z - (-140);
const MON_DX = GEO.monument.x - 0;
const MON_DZ = GEO.monument.z - 0;

const statusEl = document.getElementById('status');
const infoEl = document.getElementById('info');
const lightBtn = document.getElementById('lightbtn');
const flyBtn = document.getElementById('flybtn');
const flyHint = document.getElementById('flyhint');

document.getElementById('info-toggle').addEventListener('click', () => {
  infoEl.classList.toggle('hide');
});
if (window.innerWidth > 768) infoEl.classList.remove('hide');

// ---------------------------------------------------------------------------
// Scene, Camera, Renderer
// ---------------------------------------------------------------------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc7eb);
scene.fog = new THREE.FogExp2(0xcde0f2, 0.000004);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.4, 140000);
const rig = new THREE.Group();
rig.add(camera);
scene.add(rig);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  logarithmicDepthBuffer: true,
});
const MOBILE = window.innerWidth < 760 || /iPhone|iPad|Android/i.test(navigator.userAgent);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MOBILE ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = !MOBILE;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);

// Show WebXR Enter VR button only when immersive-vr is supported (keeps desktop/mobile clean)
installAlwaysVrButton(renderer);
hideVrButtonUnlessSupported();

function hideVrButtonUnlessSupported() {
  const hide = () => {
    const btn = document.getElementById('VRButton');
    if (btn) btn.style.setProperty('display', 'none', 'important');
    document.body.classList.add('no-webxr');
  };
  if (!navigator.xr || !navigator.xr.isSessionSupported) {
    hide();
    return;
  }
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => { if (!ok) hide(); }).catch(hide);
}

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 1.2;
controls.maxDistance = 90000;

// ---------------------------------------------------------------------------
// Procedural Architectural Textures
// ---------------------------------------------------------------------------
function makeAshlarTexture(baseHex, lineHex, cols = 8, rows = 12) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 512, 512);
  const rh = 512 / rows, cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const shade = (Math.sin(r * 13.7 + col * 7.3) * 0.5 + 0.5) * 9 - 4.5;
      g.fillStyle = shade > 0 ? `rgba(255,255,255,${(shade / 255).toFixed(3)})` : `rgba(60,55,48,${(-shade / 255).toFixed(3)})`;
      g.fillRect(col * cw + offset, r * rh, cw, rh);
    }
  }
  g.strokeStyle = lineHex;
  g.lineWidth = 1.5;
  for (let r = 0; r <= rows; r++) {
    g.beginPath(); g.moveTo(0, r * rh); g.lineTo(512, r * rh); g.stroke();
    const offset = (r % 2) * (cw * 0.5);
    for (let col = 0; col <= cols; col++) {
      const x = (col * cw + offset) % 512;
      g.beginPath(); g.moveTo(x, r * rh); g.lineTo(x, (r + 1) * rh); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makeLawnTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#4e7d3f';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,25,0,0.045)';
    g.fillRect(i * 32, 0, 32, 512);
  }
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(130,175,90,0.09)' : 'rgba(40,75,30,0.09)';
    g.fillRect((i * 73) % 512, (i * 137) % 512, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  return tex;
}

function makeParquetTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#9c6e3f';
  g.fillRect(0, 0, 512, 512);
  const w = 32, h = 128;
  for (let x = 0; x < 512; x += w) {
    for (let y = 0; y < 512; y += h) {
      const n = ((x * 17 + y * 31) % 24) - 12;
      g.fillStyle = `rgb(${156 + n},${110 + Math.round(n * 0.7)},${63 + Math.round(n * 0.5)})`;
      g.fillRect(x + 1, y + 1, w - 2, h - 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  return tex;
}

function makeUSFlagTexture() {
  const c = document.createElement('canvas');
  c.width = 380; c.height = 200;
  const g = c.getContext('2d');
  const sh = 200 / 13;
  for (let i = 0; i < 13; i++) {
    g.fillStyle = i % 2 === 0 ? '#b22234' : '#f7f7f7';
    g.fillRect(0, i * sh, 380, sh + 0.5);
  }
  g.fillStyle = '#1b3161';
  g.fillRect(0, 0, 152, sh * 7);
  g.fillStyle = '#ffffff';
  for (let row = 0; row < 9; row++) {
    const cols = row % 2 === 0 ? 6 : 5;
    const xOff = row % 2 === 0 ? 12 : 24;
    for (let col = 0; col < cols; col++) {
      g.beginPath();
      g.arc(xOff + col * 24, 11 + row * 11, 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePresidentialFlagTexture() {
  const c = document.createElement('canvas');
  c.width = 320; c.height = 200;
  const g = c.getContext('2d');
  g.fillStyle = '#13274f';
  g.fillRect(0, 0, 320, 200);
  g.strokeStyle = '#d4af37';
  g.lineWidth = 6;
  g.strokeRect(8, 8, 304, 184);
  // Ring of stars
  g.fillStyle = '#f5e6b3';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.beginPath();
    g.arc(160 + Math.cos(a) * 64, 100 + Math.sin(a) * 64, 3, 0, Math.PI * 2);
    g.fill();
  }
  // Crest disc
  g.fillStyle = '#c89f3c';
  g.beginPath(); g.arc(160, 100, 42, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1b3668';
  g.beginPath(); g.arc(160, 100, 34, 0, Math.PI * 2); g.fill();
  // Shield & wings
  g.fillStyle = '#e7c96d';
  g.beginPath();
  g.moveTo(160, 74); g.lineTo(192, 92); g.lineTo(176, 114); g.lineTo(160, 126); g.lineTo(144, 114); g.lineTo(128, 92);
  g.closePath(); g.fill();
  g.fillStyle = '#b22234';
  g.fillRect(150, 94, 20, 20);
  g.fillStyle = '#1d3c78';
  g.fillRect(150, 88, 20, 8);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePresidentialRugTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 640;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 640);
  const cx = 256, cy = 320;
  // Cream-gold outer oval
  g.fillStyle = '#e8dec2';
  g.beginPath(); g.ellipse(cx, cy, 246, 308, 0, 0, Math.PI * 2); g.fill();
  // Deep navy border ring
  g.strokeStyle = '#1a3159';
  g.lineWidth = 28;
  g.beginPath(); g.ellipse(cx, cy, 224, 286, 0, 0, Math.PI * 2); g.stroke();
  // Gold trim lines
  g.strokeStyle = '#c59b27';
  g.lineWidth = 6;
  g.beginPath(); g.ellipse(cx, cy, 240, 302, 0, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.ellipse(cx, cy, 206, 268, 0, 0, Math.PI * 2); g.stroke();
  // Inner subtle sun-burst rays
  g.strokeStyle = 'rgba(197,155,39,0.22)';
  g.lineWidth = 3;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90);
    g.lineTo(cx + Math.cos(a) * 195, cy + Math.sin(a) * 255);
    g.stroke();
  }
  // Center Presidential Seal medallion
  g.fillStyle = '#1a3159';
  g.beginPath(); g.arc(cx, cy, 94, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#d4af37';
  g.lineWidth = 6;
  g.beginPath(); g.arc(cx, cy, 88, 0, Math.PI * 2); g.stroke();
  // Ring of stars
  g.fillStyle = '#f6e7b8';
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    g.beginPath();
    g.arc(cx + Math.cos(a) * 74, cy + Math.sin(a) * 74, 3.2, 0, Math.PI * 2);
    g.fill();
  }
  // Stylized gold eagle & shield
  g.fillStyle = '#d6b04b';
  g.beginPath();
  g.moveTo(cx, cy - 42); g.lineTo(cx + 52, cy - 10); g.lineTo(cx + 34, cy + 28);
  g.lineTo(cx, cy + 46); g.lineTo(cx - 34, cy + 28); g.lineTo(cx - 52, cy - 10);
  g.closePath(); g.fill();
  g.fillStyle = '#b22234';
  g.fillRect(cx - 16, cy - 4, 32, 30);
  g.fillStyle = '#ffffff';
  for (let s = -12; s <= 12; s += 8) g.fillRect(cx + s, cy - 4, 3, 30);
  g.fillStyle = '#1a3159';
  g.fillRect(cx - 16, cy - 16, 32, 13);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Shared materials
const stoneTex = makeAshlarTexture('#f2efe6', 'rgba(130,124,112,0.16)', 8, 10);
const marbleTex = makeAshlarTexture('#f6f5f0', 'rgba(155,152,145,0.14)', 10, 14);
const warmStoneTex = makeAshlarTexture('#e8e2d2', 'rgba(120,112,98,0.18)', 8, 10);

const MAT = {
  whiteHouse: new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.72, metalness: 0.04 }),
  whiteTrim: new THREE.MeshStandardMaterial({ color: 0xfaf8f2, roughness: 0.62, metalness: 0.05 }),
  marble: new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.52, metalness: 0.06 }),
  marbleLower: new THREE.MeshStandardMaterial({ map: warmStoneTex, roughness: 0.58, metalness: 0.05 }),
  granite: new THREE.MeshStandardMaterial({ color: 0xc8c5bc, roughness: 0.82, metalness: 0.04 }),
  graniteDark: new THREE.MeshStandardMaterial({ color: 0x8f8e88, roughness: 0.86 }),
  slateRoof: new THREE.MeshStandardMaterial({ color: 0x4b5561, roughness: 0.78, metalness: 0.12 }),
  iron: new THREE.MeshStandardMaterial({ color: 0x1c2128, roughness: 0.45, metalness: 0.75 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.32, metalness: 0.82 }),
  bronze: new THREE.MeshStandardMaterial({ color: 0x5c4b32, roughness: 0.48, metalness: 0.65 }),
  windowGlass: new THREE.MeshStandardMaterial({ color: 0x22384f, roughness: 0.16, metalness: 0.35, emissive: 0x1c2530, emissiveIntensity: 0.3 }),
  clearGlass: new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.1 }),
  lawn: new THREE.MeshStandardMaterial({ map: makeLawnTexture(), roughness: 0.94, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
  path: new THREE.MeshStandardMaterial({ color: 0xdad3c4, roughness: 0.9 }),
  asphalt: new THREE.MeshStandardMaterial({ color: 0x4c5158, roughness: 0.92 }),
  water: new THREE.MeshStandardMaterial({ color: 0x6d8176, roughness: 0.48, metalness: 0.04 }),
  plaster: new THREE.MeshStandardMaterial({ color: 0xf4ecd9, roughness: 0.84 }),
  parquet: new THREE.MeshStandardMaterial({ map: makeParquetTexture(), roughness: 0.52, metalness: 0.06 }),
  mahogany: new THREE.MeshStandardMaterial({ color: 0x4b2615, roughness: 0.38, metalness: 0.08 }),
  leather: new THREE.MeshStandardMaterial({ color: 0x1a1a1d, roughness: 0.42, metalness: 0.1 }),
  damask: new THREE.MeshStandardMaterial({ color: 0xefe6cf, roughness: 0.88 }),
  drape: new THREE.MeshStandardMaterial({ color: 0xdfd0ad, roughness: 0.85 }),
  brick: new THREE.MeshStandardMaterial({ color: 0x7b3b2c, roughness: 0.9 }),
  bark: new THREE.MeshStandardMaterial({ color: 0x553f2c, roughness: 0.95 }),
  foliage1: new THREE.MeshStandardMaterial({ color: 0x3b6e38, roughness: 0.88 }),
  foliage2: new THREE.MeshStandardMaterial({ color: 0x4d8242, roughness: 0.88 }),
  boxwood: new THREE.MeshStandardMaterial({ color: 0x2f5e2e, roughness: 0.9 }),
  lampGlow: new THREE.MeshStandardMaterial({ color: 0xfff5d6, emissive: 0xffd78a, emissiveIntensity: 0.7 }),
  usFlag: new THREE.MeshStandardMaterial({ map: makeUSFlagTexture(), side: THREE.DoubleSide, roughness: 0.65 }),
  presFlag: new THREE.MeshStandardMaterial({ map: makePresidentialFlagTexture(), side: THREE.DoubleSide, roughness: 0.65 }),
};

// Helper builders
function box(w, h, d, material, x = 0, y = 0, z = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = recv;
  return m;
}

function makeColumn(height, radius, material = MAT.whiteTrim, order = 'ionic') {
  const g = new THREE.Group();
  // Plinth & torus base
  g.add(box(radius * 2.8, radius * 0.65, radius * 2.8, material, 0, radius * 0.325, 0));
  const torus = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.18, radius * 1.28, radius * 0.45, 16), material);
  torus.position.y = radius * 0.85;
  g.add(torus);
  // Tapered shaft
  const shaftH = height - radius * 2.2;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.86, radius, shaftH, 16), material);
  shaft.position.y = radius * 1.05 + shaftH / 2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);
  // Capital
  const capY = radius * 1.05 + shaftH;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.22, radius * 0.88, radius * 0.65, 16), material);
  neck.position.y = capY + radius * 0.32;
  g.add(neck);
  g.add(box(radius * 2.7, radius * 0.42, radius * 2.7, material, 0, capY + radius * 0.82, 0));
  if (order === 'ionic') {
    for (const sx of [-1, 1]) {
      const vol = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.36, radius * 0.36, radius * 2.1, 10), material);
      vol.rotation.x = Math.PI / 2;
      vol.position.set(sx * radius * 1.1, capY + radius * 0.45, 0);
      g.add(vol);
    }
  }
  return g;
}

function makePediment(width, height, depth, material = MAT.whiteTrim) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.14, bevelSegments: 1 });
  geo.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const animatedFlags = [];
function makeFlagpole(x, y, z, poleH = 14, flagW = 3.2, flagH = 1.75, flagMat = MAT.usFlag) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, poleH, 8), MAT.whiteTrim);
  pole.position.y = poleH / 2;
  pole.castShadow = true;
  g.add(pole);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), MAT.gold);
  finial.position.y = poleH + 0.12;
  g.add(finial);
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 10, 4);
  flagGeo.translate(flagW / 2, 0, 0);
  const flag = new THREE.Mesh(flagGeo, flagMat);
  flag.position.set(0.06, poleH - flagH * 0.56, 0);
  flag.castShadow = true;
  g.add(flag);
  animatedFlags.push({ mesh: flag, phase: x * 0.13 + z * 0.09 });
  return g;
}

// ---------------------------------------------------------------------------
// Lighting Rig (Day / Golden Hour / Night)
// ---------------------------------------------------------------------------
const hemiLight = new THREE.HemisphereLight(0xd9ecff, 0x5c734c, 0.72);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff7e6, 1.55);
sunLight.position.set(GEO.monument.x + 140, 220, GEO.monument.z + 120);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 40;
sunLight.shadow.camera.far = 2800;
const sBound = 1400;
sunLight.shadow.camera.left = -sBound;
sunLight.shadow.camera.right = sBound;
sunLight.shadow.camera.top = sBound;
sunLight.shadow.camera.bottom = -sBound;
sunLight.shadow.bias = -0.00015;
sunLight.shadow.normalBias = 0.06;
sunLight.target.position.set(GEO.monument.x, 0, GEO.monument.z);
scene.add(sunLight);
scene.add(sunLight.target);

const fillLight = new THREE.DirectionalLight(0x9fc4e8, 0.35);
fillLight.position.set(-140, 80, -110);
scene.add(fillLight);

// Architectural monument floodlights (boosted at Dusk & Night)
const floodLights = [];
function addFloodLight(x, y, z, color = 0xffe4b5, intensity = 0, distance = 90) {
  const pl = new THREE.PointLight(color, intensity, distance, 1.6);
  pl.position.set(x, y, z);
  scene.add(pl);
  floodLights.push(pl);
  return pl;
}

// ---------------------------------------------------------------------------
// Ground Plane, Avenues, National Mall & Cross-Axis
// ---------------------------------------------------------------------------
const world = new THREE.Group();
scene.add(world);

// Vast parkland ground
const ground = new THREE.Mesh(new THREE.PlaneGeometry(32000, 32000), MAT.lawn);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
world.add(ground);
MAT.lawn.map.repeat.set(340, 340);

const mallZ = (GEO.lincoln.z + GEO.monument.z + GEO.capitol.z) / 3;
const mallWest = GEO.lincoln.x - 40;
const mallEast = GEO.capitol.x + 40;
const mallLen = mallEast - mallWest;
const mallMidX = (mallWest + mallEast) / 2;

// Grand avenues (Constitution Ave, Independence Ave, Pennsylvania Ave, 15th & 17th St)
world.add(box(mallLen, 0.08, 16, MAT.asphalt, mallMidX, 0.05, mallZ - 44, false, true)); // Constitution Ave
world.add(box(mallLen, 0.08, 16, MAT.asphalt, mallMidX, 0.05, mallZ + 44, false, true));  // Independence Ave
world.add(box(420, 0.08, 14, MAT.asphalt, GEO.whiteHouse.x, 0.05, GEO.whiteHouse.z - 66, false, true)); // Pennsylvania Ave
world.add(box(14, 0.08, 220, MAT.asphalt, GEO.whiteHouse.x - 98, 0.05, GEO.whiteHouse.z + 20, false, true)); // 17th St
world.add(box(14, 0.08, 220, MAT.asphalt, GEO.whiteHouse.x + 98, 0.05, GEO.whiteHouse.z + 20, false, true));  // 15th St

// Parallel gravel promenades along the National Mall
world.add(box(mallLen - 80, 0.09, 7, MAT.path, mallMidX, 0.06, mallZ - 24, false, true));
world.add(box(mallLen - 80, 0.09, 7, MAT.path, mallMidX, 0.06, mallZ + 24, false, true));
// Ellipse promenade linking the White House South Lawn to the Washington Monument
const ellipseLen = Math.abs(GEO.monument.z - GEO.whiteHouse.z) - 80;
world.add(box(14, 0.09, ellipseLen, MAT.path, (GEO.whiteHouse.x + GEO.monument.x) / 2, 0.06, (GEO.whiteHouse.z + GEO.monument.z) / 2, false, true));

// ---------------------------------------------------------------------------
// 1. THE WHITE HOUSE COMPLEX, placed on the real 1791 geography
// ---------------------------------------------------------------------------
const whGroup = new THREE.Group();
whGroup.position.set(GEO.whiteHouse.x, 0, GEO.whiteHouse.z);
world.add(whGroup);

// Executive Residence Main Block (52m wide x 26m deep x 17.5m tall)
whGroup.add(box(52.4, 2.2, 26.4, MAT.granite, 0, 1.1, 0)); // Rusticated stone plinth
whGroup.add(box(52, 15.6, 26, MAT.whiteHouse, 0, 9.8, 0)); // Main walls
// Entablature & projecting cornice
whGroup.add(box(53.4, 1.2, 27.4, MAT.whiteTrim, 0, 17.9, 0));
// Roof parapet balustrade
whGroup.add(box(52.8, 1.35, 0.65, MAT.whiteTrim, 0, 19.1, -13.1));
whGroup.add(box(52.8, 1.35, 0.65, MAT.whiteTrim, 0, 19.1, 13.1));
whGroup.add(box(0.65, 1.35, 26.4, MAT.whiteTrim, -26.1, 19.1, 0));
whGroup.add(box(0.65, 1.35, 26.4, MAT.whiteTrim, 26.1, 19.1, 0));
// Low hipped slate roof + 4 limestone chimneys
whGroup.add(box(51.2, 0.65, 25.2, MAT.slateRoof, 0, 18.8, 0));
for (const [cx, cz] of [[-16, -6], [16, -6], [-16, 6], [16, 6]]) {
  whGroup.add(box(2.1, 4.4, 1.4, MAT.whiteHouse, cx, 20.8, cz));
}
// Rooftop American Flag
whGroup.add(makeFlagpole(0, 21.3, 0, 11.5, 4.2, 2.25, MAT.usFlag));

// Facade Windows (South & North elevations — alternating triangular & segmental pediments)
function addFacadeWindows(zPos, faceDir) {
  const xs = [-21.5, -17, -12.5, -8, 8, 12.5, 17, 21.5];
  xs.forEach((wx, idx) => {
    // Principal floor tall window
    whGroup.add(box(2.2, 4.3, 0.35, MAT.windowGlass, wx, 6.2, zPos, false, false));
    whGroup.add(box(2.6, 0.32, 0.55, MAT.whiteTrim, wx, 4.0, zPos + faceDir * 0.1));
    if (idx % 2 === 0) {
      const ped = makePediment(2.8, 0.9, 0.55, MAT.whiteTrim);
      ped.position.set(wx, 8.45, zPos + faceDir * 0.1);
      whGroup.add(ped);
    } else {
      const cap = box(2.8, 0.42, 0.55, MAT.whiteTrim, wx, 8.65, zPos + faceDir * 0.1);
      whGroup.add(cap);
    }
    // Second floor window
    whGroup.add(box(2.1, 3.3, 0.35, MAT.windowGlass, wx, 13.0, zPos, false, false));
    whGroup.add(box(2.5, 0.3, 0.5, MAT.whiteTrim, wx, 14.8, zPos + faceDir * 0.1));
  });
}
addFacadeWindows(13.05, 1);
addFacadeWindows(-13.05, -1);

// Side elevation windows (East & West)
for (const side of [-1, 1]) {
  for (const wz of [-8.5, -4.2, 0, 4.2, 8.5]) {
    whGroup.add(box(0.35, 4.0, 2.0, MAT.windowGlass, side * 26.05, 6.2, wz, false, false));
    whGroup.add(box(0.35, 3.1, 2.0, MAT.windowGlass, side * 26.05, 13.0, wz, false, false));
  }
}

// --- SOUTH PORTICO (Iconic Semicircular Bow facing +Z South Lawn) ---
const spBase = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.8, 2.4, 28, 1, false, -Math.PI / 2, Math.PI), MAT.granite);
spBase.position.set(0, 1.2, 13.0);
spBase.castShadow = true; spBase.receiveShadow = true;
whGroup.add(spBase);
// Curved main bow wall behind portico
const spBow = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 15.6, 24, 1, false, -Math.PI / 2, Math.PI), MAT.whiteHouse);
spBow.position.set(0, 9.8, 13.0);
spBow.castShadow = true; spBow.receiveShadow = true;
whGroup.add(spBow);
// Bow windows (Blue Room / Diplomatic Reception)
for (let i = -1; i <= 1; i++) {
  const a = i * 0.42;
  const bx = Math.sin(a) * 5.68, bz = 13.0 + Math.cos(a) * 5.68;
  const w1 = box(1.8, 4.2, 0.35, MAT.windowGlass, bx, 6.2, bz, false, false);
  w1.rotation.y = a; whGroup.add(w1);
  const w2 = box(1.7, 3.2, 0.35, MAT.windowGlass, bx, 13.0, bz, false, false);
  w2.rotation.y = a; whGroup.add(w2);
}
// 6 tall Ionic columns along the semicircular South Portico
for (let i = 0; i < 6; i++) {
  const a = -Math.PI * 0.42 + (i / 5) * (Math.PI * 0.84);
  const col = makeColumn(15.0, 0.52, MAT.whiteTrim, 'ionic');
  col.position.set(Math.sin(a) * 7.8, 2.4, 13.0 + Math.cos(a) * 7.8);
  whGroup.add(col);
}
// Truman Balcony (2nd floor curved deck & wrought-iron railing)
const trumanDeck = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 0.42, 24, 1, false, -Math.PI / 2, Math.PI), MAT.whiteTrim);
trumanDeck.position.set(0, 9.3, 13.0);
whGroup.add(trumanDeck);
const trumanRail = new THREE.Mesh(new THREE.CylinderGeometry(8.15, 8.15, 0.9, 24, 1, true, -Math.PI / 2, Math.PI), MAT.iron);
trumanRail.position.set(0, 9.95, 13.0);
whGroup.add(trumanRail);
// Semicircular entablature & roof balustrade
const spEntab = new THREE.Mesh(new THREE.CylinderGeometry(8.7, 8.5, 1.35, 28, 1, false, -Math.PI / 2, Math.PI), MAT.whiteTrim);
spEntab.position.set(0, 17.95, 13.0);
whGroup.add(spEntab);
const spParapet = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 1.2, 28, 1, true, -Math.PI / 2, Math.PI), MAT.whiteTrim);
spParapet.position.set(0, 19.1, 13.0);
whGroup.add(spParapet);
// Twin grand exterior curved stairs descending from South Portico to South Lawn
for (const side of [-1, 1]) {
  for (let s = 0; s < 10; s++) {
    const t = s / 9;
    const step = box(3.0, 0.25, 0.85, MAT.granite, side * (8.2 + t * 2.6), 2.3 - t * 2.2, 16.5 + t * 5.2);
    step.rotation.y = side * (-0.35 + t * 0.25);
    whGroup.add(step);
  }
}

// --- NORTH PORTICO (Grand Porte-Cochère facing -Z Pennsylvania Ave) ---
whGroup.add(box(17.5, 1.6, 10.5, MAT.granite, 0, 0.8, -18.0)); // Portico platform
// Carriage steps
for (let s = 0; s < 6; s++) {
  whGroup.add(box(15.5, 0.26, 0.65, MAT.granite, 0, 1.45 - s * 0.24, -23.3 - s * 0.55));
}
// 6 front Ionic columns + 2 side return columns
for (let i = 0; i < 6; i++) {
  const cx = -7.5 + i * 3.0;
  const col = makeColumn(15.6, 0.54, MAT.whiteTrim, 'ionic');
  col.position.set(cx, 1.6, -22.2);
  whGroup.add(col);
}
for (const sx of [-7.5, 7.5]) {
  const col = makeColumn(15.6, 0.54, MAT.whiteTrim, 'ionic');
  col.position.set(sx, 1.6, -17.6);
  whGroup.add(col);
}
// North Portico entablature & triangular classical pediment
whGroup.add(box(18.6, 1.35, 11.4, MAT.whiteTrim, 0, 17.8, -18.1));
const northPed = makePediment(18.8, 4.1, 1.4, MAT.whiteTrim);
northPed.position.set(0, 18.45, -23.1);
whGroup.add(northPed);
// North Portico roof prism
const northRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 10.2, 10.2, 3), MAT.slateRoof);
northRoof.rotation.x = Math.PI / 2;
northRoof.scale.set(1.06, 1, 0.36);
northRoof.position.set(0, 19.6, -18.1);
whGroup.add(northRoof);
// Grand North Entrance Doorway & Fanlight
whGroup.add(box(4.0, 5.2, 0.45, MAT.whiteTrim, 0, 4.4, -13.1));
whGroup.add(box(2.6, 4.4, 0.55, MAT.mahogany, 0, 4.0, -13.15));
const fanlight = new THREE.Mesh(new THREE.CircleGeometry(1.5, 18, 0, Math.PI), MAT.windowGlass);
fanlight.rotation.y = Math.PI;
fanlight.position.set(0, 6.2, -13.38);
whGroup.add(fanlight);
// Hanging brass portico lantern
whGroup.add(box(0.08, 3.2, 0.08, MAT.bronze, 0, 15.5, -18.2));
whGroup.add(box(0.75, 1.1, 0.75, MAT.lampGlow, 0, 13.7, -18.2, false, false));

// --- WEST & EAST COLONNADES + WINGS ---
// West Colonnade (x = -26 to -42, open south gallery overlooking Rose Garden)
whGroup.add(box(17.5, 0.8, 6.4, MAT.granite, -34.5, 0.4, 1.0));
whGroup.add(box(17.5, 6.6, 2.2, MAT.whiteHouse, -34.5, 3.8, -1.2)); // Back gallery wall
whGroup.add(box(17.8, 0.9, 6.8, MAT.whiteTrim, -34.5, 7.2, 1.0)); // Colonnade cornice
whGroup.add(box(17.6, 0.9, 0.5, MAT.whiteTrim, -34.5, 8.1, 4.1)); // Roof parapet
for (let i = 0; i < 6; i++) {
  const col = makeColumn(6.1, 0.28, MAT.whiteTrim, 'doric');
  col.position.set(-27.2 - i * 2.9, 0.8, 3.8);
  whGroup.add(col);
}

// East Colonnade (x = +26 to +42, open south gallery overlooking Jacqueline Kennedy Garden)
whGroup.add(box(17.5, 0.8, 6.4, MAT.granite, 34.5, 0.4, 1.0));
whGroup.add(box(17.5, 6.6, 2.2, MAT.whiteHouse, 34.5, 3.8, -1.2));
whGroup.add(box(17.8, 0.9, 6.8, MAT.whiteTrim, 34.5, 7.2, 1.0));
whGroup.add(box(17.6, 0.9, 0.5, MAT.whiteTrim, 34.5, 8.1, 4.1));
for (let i = 0; i < 6; i++) {
  const col = makeColumn(6.1, 0.28, MAT.whiteTrim, 'doric');
  col.position.set(27.2 + i * 2.9, 0.8, 3.8);
  whGroup.add(col);
}

// New Classical White House State Ballroom (East Wing exterior & walkable gilded interior)
buildStateBallroom(THREE, whGroup, MAT, { box, makeColumn, makePediment, addFloodLight });

// West Wing Pavilion (surrounding the real walkable Oval Office at local x = -47, z = 8.5!)
// North West Wing office block (local z = -10 to +2.8)
whGroup.add(box(26, 9.8, 12.8, MAT.whiteHouse, -55, 4.9, -3.6));
whGroup.add(box(26.8, 0.85, 13.6, MAT.whiteTrim, -55, 10.1, -3.6));
// West block beside the Oval Office (local x = -68 to -51.8, z = +2.8 to +13.5)
whGroup.add(box(16.2, 8.8, 10.8, MAT.whiteHouse, -59.9, 4.4, 8.2));
whGroup.add(box(16.8, 0.8, 11.4, MAT.whiteTrim, -59.9, 9.1, 8.2));
for (const wx of [-64.5, -60.0, -55.5]) {
  whGroup.add(box(1.8, 3.1, 0.35, MAT.windowGlass, wx, 4.8, 13.65, false, false));
  whGroup.add(box(1.8, 3.1, 0.35, MAT.windowGlass, wx, 4.8, -10.05, false, false));
}

// --- ROSE GARDEN (West of South Lawn, right outside the Oval Office!) ---
const roseG = new THREE.Group();
roseG.position.set(-34.5, 0, 15.5);
whGroup.add(roseG);
roseG.add(box(18, 0.08, 17, MAT.path, 0, 0.04, 0, false, true));
roseG.add(box(11.5, 0.1, 11.5, MAT.lawn, 0, 0.06, 0, false, true));
// Boxwood borders & colorful rose beds
const roseColors = [0xc92a3e, 0xe86b86, 0xf7e6cc, 0xd9485b];
for (const side of [-1, 1]) {
  roseG.add(box(1.2, 0.55, 11.8, MAT.boxwood, side * 6.5, 0.28, 0));
  for (let i = -4; i <= 4; i++) {
    const rose = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      new THREE.MeshStandardMaterial({ color: roseColors[(i + 8) % roseColors.length], roughness: 0.75 })
    );
    rose.position.set(side * 6.5, 0.62, i * 1.2);
    roseG.add(rose);
  }
}
// Jacqueline Kennedy Garden (East mirror)
const jkG = roseG.clone();
jkG.position.set(34.5, 0, 15.5);
whGroup.add(jkG);

// --- SOUTH LAWN FOUNTAIN, NORTH FOUNTAIN & PERIMETER FENCE ---
const fountainDrops = [];
function makeFountain(x, z, radius = 6.2) {
  const fg = new THREE.Group();
  fg.position.set(x, 0, z);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.48, 12, 36), MAT.granite);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.55; fg.add(rim);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.1, radius, 0.65, 32), MAT.granite);
  basin.position.y = 0.32; fg.add(basin);
  const water = new THREE.Mesh(new THREE.CircleGeometry(radius - 0.3, 32), MAT.water);
  water.rotation.x = -Math.PI / 2; water.position.y = 0.68; fg.add(water);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 2.2, 16), MAT.whiteTrim);
  ped.position.y = 1.2; fg.add(ped);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 0.6, 0.5, 20), MAT.whiteTrim);
  bowl.position.y = 2.3; fg.add(bowl);
  // Animated water plume spheres
  for (let i = 0; i < 12; i++) {
    const drop = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xe6f7ff, transparent: true, opacity: 0.78, roughness: 0.1 })
    );
    fg.add(drop);
    fountainDrops.push({ mesh: drop, angle: (i / 12) * Math.PI * 2, phase: i * 0.55, radius: 1.5 });
  }
  return fg;
}
whGroup.add(makeFountain(0, 56, 6.2));  // South Lawn Fountain
whGroup.add(makeFountain(0, -38, 5.4)); // North Lawn Fountain

// Curved South & North carriage drives
const southDrive = new THREE.Mesh(new THREE.RingGeometry(24, 30, 36, 1, 0, Math.PI), MAT.path);
southDrive.rotation.x = -Math.PI / 2;
southDrive.scale.set(1.65, 1.35, 1);
southDrive.position.set(0, 0.05, 18);
whGroup.add(southDrive);

const northDrive = new THREE.Mesh(new THREE.RingGeometry(19, 24.5, 36, 1, Math.PI, Math.PI), MAT.path);
northDrive.rotation.x = -Math.PI / 2;
northDrive.scale.set(1.65, 1.15, 1);
northDrive.position.set(0, 0.05, -24);
whGroup.add(northDrive);

// Wrought-iron White House perimeter fence with limestone piers
function addFenceLine(x1, z1, x2, z2, piers = 10) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
  const rail1 = box(0.14, 0.12, len, MAT.iron, (x1 + x2) / 2, 2.6, (z1 + z2) / 2, false, false);
  rail1.rotation.y = ang; whGroup.add(rail1);
  const rail2 = box(0.14, 0.12, len, MAT.iron, (x1 + x2) / 2, 0.9, (z1 + z2) / 2, false, false);
  rail2.rotation.y = ang; whGroup.add(rail2);
  const plinth = box(0.45, 0.65, len, MAT.granite, (x1 + x2) / 2, 0.32, (z1 + z2) / 2, false, true);
  plinth.rotation.y = ang; whGroup.add(plinth);
  for (let i = 0; i <= piers; i++) {
    const t = i / piers;
    whGroup.add(box(0.85, 3.2, 0.85, MAT.whiteTrim, x1 + dx * t, 1.6, z1 + dz * t));
    whGroup.add(box(1.0, 0.22, 1.0, MAT.granite, x1 + dx * t, 3.25, z1 + dz * t));
  }
}
addFenceLine(-84, -58, -10, -58, 7); // North fence west of gate
addFenceLine(10, -58, 90, -58, 7);   // North fence east of gate
addFenceLine(-84, 88, -12, 88, 7);   // South fence west
addFenceLine(12, 88, 90, 88, 7);     // South fence east
addFenceLine(-84, -58, -84, 88, 12); // West fence
addFenceLine(90, -58, 90, 88, 12);   // East fence

// ---------------------------------------------------------------------------
// 2. WALKABLE OVAL OFFICE INTERIOR (Built seamlessly in West Wing SE Bay!)
//    World center: (-47, 0.25, -131.5)  |  Local to whGroup: (-47, 0.25, +8.5)
// ---------------------------------------------------------------------------
const ovalGroup = new THREE.Group();
ovalGroup.position.set(-47, 0.25, 8.5);
whGroup.add(ovalGroup);

const ovalRx = 4.45, ovalRz = 5.45, ovalH = 5.4;

// Hardwood parquet floor (elliptical)
const ovalFloorGeo = new THREE.CircleGeometry(1, 48);
ovalFloorGeo.scale(ovalRx + 0.15, ovalRz + 0.15, 1);
const ovalFloor = new THREE.Mesh(ovalFloorGeo, MAT.parquet);
ovalFloor.rotation.x = -Math.PI / 2;
ovalFloor.receiveShadow = true;
ovalGroup.add(ovalFloor);

// Presidential Seal Oval Rug
const rugGeo = new THREE.CircleGeometry(1, 48);
rugGeo.scale(3.15, 4.05, 1);
const rugMat = new THREE.MeshStandardMaterial({ map: makePresidentialRugTexture(), transparent: true, roughness: 0.92 });
const rug = new THREE.Mesh(rugGeo, rugMat);
rug.rotation.x = -Math.PI / 2;
rug.position.y = 0.025;
rug.receiveShadow = true;
ovalGroup.add(rug);

// Curved Oval Plaster Interior + Exterior Sandstone Shell (with 3 real south bay windows!)
const segs = 48;
for (let i = 0; i < segs; i++) {
  const a0 = (i / segs) * Math.PI * 2;
  const a1 = ((i + 1) / segs) * Math.PI * 2;
  const am = (a0 + a1) * 0.5;
  const x0 = Math.sin(a0) * ovalRx, z0 = Math.cos(a0) * ovalRz;
  const x1 = Math.sin(a1) * ovalRx, z1 = Math.cos(a1) * ovalRz;
  const xm = (x0 + x1) * 0.5, zm = (z0 + z1) * 0.5;
  const segLen = Math.hypot(x1 - x0, z1 - z0) + 0.04;
  const rotY = Math.atan2(x1 - x0, z1 - z0);

  // Angle 0 is +Z (South bay facing Rose Garden)
  const isSouthWin = (am < 0.13 || am > Math.PI * 2 - 0.13) ||
                     (am > 0.24 && am < 0.48) ||
                     (am > Math.PI * 2 - 0.48 && am < Math.PI * 2 - 0.24);

  if (isSouthWin) {
    // Low window sill wall + top header + clear glass pane
    const sill = box(0.28, 0.85, segLen, MAT.plaster, xm, 0.425, zm, false, true);
    sill.rotation.y = rotY; ovalGroup.add(sill);
    const head = box(0.28, 1.15, segLen, MAT.plaster, xm, ovalH - 0.575, zm, false, true);
    head.rotation.y = rotY; ovalGroup.add(head);
    const pane = box(0.06, 3.4, segLen, MAT.clearGlass, xm, 2.55, zm, false, false);
    pane.rotation.y = rotY; ovalGroup.add(pane);
    // Exterior matching stone sill & header
    const ox = Math.sin(am) * (ovalRx + 0.34), oz = Math.cos(am) * (ovalRz + 0.34);
    const exSill = box(0.38, 0.85, segLen + 0.06, MAT.whiteHouse, ox, 0.425, oz);
    exSill.rotation.y = rotY; ovalGroup.add(exSill);
    const exHead = box(0.38, 1.3, segLen + 0.06, MAT.whiteHouse, ox, ovalH - 0.5, oz);
    exHead.rotation.y = rotY; ovalGroup.add(exHead);
  } else {
    // Solid cream interior wall + exterior sandstone shell
    const wall = box(0.26, ovalH, segLen, MAT.plaster, xm, ovalH / 2, zm, false, true);
    wall.rotation.y = rotY; ovalGroup.add(wall);
    const ox = Math.sin(am) * (ovalRx + 0.34), oz = Math.cos(am) * (ovalRz + 0.34);
    const exWall = box(0.42, ovalH + 0.6, segLen + 0.08, MAT.whiteHouse, ox, (ovalH + 0.6) / 2, oz);
    exWall.rotation.y = rotY; ovalGroup.add(exWall);
  }

  // Classical white wainscot chair rail & crown cornice ring
  const cr = box(0.14, 0.16, segLen, MAT.whiteTrim, xm * 0.97, 0.95, zm * 0.97, false, false);
  cr.rotation.y = rotY; ovalGroup.add(cr);
  const crown = box(0.24, 0.32, segLen, MAT.whiteTrim, xm * 0.96, ovalH - 0.16, zm * 0.96, false, false);
  crown.rotation.y = rotY; ovalGroup.add(crown);
}

// South Bay Window Drapery & Golden Valances
for (const ang of [-0.52, -0.18, 0.18, 0.52]) {
  const dx = Math.sin(ang) * (ovalRx - 0.18), dz = Math.cos(ang) * (ovalRz - 0.18);
  const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 4.1, 10), MAT.drape);
  drape.position.set(dx, 2.35, dz);
  ovalGroup.add(drape);
}

// Oval Coved Ceiling, Exterior Cornice Roof & Plaster Medallion + Chandelier
const ceilGeo = new THREE.CircleGeometry(1, 48);
ceilGeo.scale(ovalRx + 0.45, ovalRz + 0.45, 1);
const ceiling = new THREE.Mesh(ceilGeo, MAT.whiteTrim);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = ovalH;
ovalGroup.add(ceiling);
const ovalRoof = new THREE.Mesh(ceilGeo, MAT.whiteTrim);
ovalRoof.rotation.x = -Math.PI / 2;
ovalRoof.position.y = ovalH + 0.62;
ovalGroup.add(ovalRoof);
// Central ceiling medallion & warm brass chandelier
const med = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.14, 24), MAT.whiteTrim);
med.position.y = ovalH - 0.08;
ovalGroup.add(med);
ovalGroup.add(box(0.08, 1.05, 0.08, MAT.gold, 0, ovalH - 0.65, 0));
const chandRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.05, 8, 24), MAT.gold);
chandRing.rotation.x = Math.PI / 2; chandRing.position.y = ovalH - 1.15; ovalGroup.add(chandRing);
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), MAT.lampGlow);
  bulb.position.set(Math.cos(a) * 0.68, ovalH - 1.05, Math.sin(a) * 0.68);
  ovalGroup.add(bulb);
}

// --- THE RESOLUTE DESK (Positioned in front of the South Bay Windows, facing North) ---
const deskG = new THREE.Group();
deskG.position.set(0, 0, 2.75);
ovalGroup.add(deskG);
// Pedestal cabinets + carved front kneehole modesty panel + tabletop
deskG.add(box(0.62, 0.80, 1.12, MAT.mahogany, -0.78, 0.40, 0));
deskG.add(box(0.62, 0.80, 1.12, MAT.mahogany, 0.78, 0.40, 0));
deskG.add(box(1.02, 0.72, 0.10, MAT.mahogany, 0, 0.38, -0.44)); // Kneehole seal panel
deskG.add(box(0.46, 0.46, 0.06, MAT.gold, 0, 0.42, -0.50));     // Carved Presidential emblem
deskG.add(box(2.26, 0.09, 1.24, MAT.mahogany, 0, 0.84, 0));     // Desktop slab
deskG.add(box(1.18, 0.02, 0.68, new THREE.MeshStandardMaterial({ color: 0x1b472b, roughness: 0.65 }), 0, 0.895, -0.05)); // Green leather blotter
// Desk lamp, pen stand & vintage phone
deskG.add(box(0.16, 0.06, 0.16, MAT.gold, -0.82, 0.91, -0.25));
deskG.add(box(0.04, 0.36, 0.04, MAT.gold, -0.82, 1.1, -0.25));
deskG.add(box(0.28, 0.12, 0.16, new THREE.MeshStandardMaterial({ color: 0x1e6b3a, emissive: 0x1d4d2a, emissiveIntensity: 0.5 }), -0.82, 1.3, -0.25));
deskG.add(box(0.22, 0.10, 0.18, MAT.iron, 0.78, 0.93, -0.15)); // Phone
// Executive tufted black leather chair behind Resolute Desk
const chairG = new THREE.Group();
chairG.position.set(0, 0, 0.95);
deskG.add(chairG);
chairG.add(box(0.68, 0.12, 0.64, MAT.leather, 0, 0.52, 0));
chairG.add(box(0.66, 0.88, 0.14, MAT.leather, 0, 0.96, 0.28));
chairG.add(box(0.08, 0.5, 0.08, MAT.bronze, 0, 0.26, 0));
chairG.add(box(0.6, 0.06, 0.6, MAT.bronze, 0, 0.05, 0));

// Standing U.S. Flag & Presidential Flag behind Resolute Desk
ovalGroup.add(makeFlagpole(-2.05, 0, 3.65, 2.85, 1.15, 0.72, MAT.usFlag));
ovalGroup.add(makeFlagpole(2.05, 0, 3.65, 2.85, 1.15, 0.72, MAT.presFlag));

// --- MARBLE FIREPLACE & BOOKCASES (North End of Oval Office, z = -5.0) ---
const fpG = new THREE.Group();
fpG.position.set(0, 0, -4.95);
ovalGroup.add(fpG);
fpG.add(box(2.5, 1.55, 0.52, MAT.marble, 0, 0.78, 0)); // Marble surround
fpG.add(box(2.85, 0.16, 0.64, MAT.marble, 0, 1.60, 0.04)); // Mantelpiece shelf
fpG.add(box(1.25, 1.05, 0.42, MAT.brick, 0, 0.52, 0.1)); // Firebox
// Glowing warm fire embers & logs
fpG.add(box(0.65, 0.16, 0.18, MAT.bark, 0, 0.18, 0.14));
const fireGlow = new THREE.Mesh(
  new THREE.SphereGeometry(0.28, 10, 10),
  new THREE.MeshBasicMaterial({ color: 0xff8c2b })
);
fireGlow.scale.set(1.3, 0.9, 0.6);
fireGlow.position.set(0, 0.34, 0.16);
fpG.add(fireGlow);
// Gilded sunburst mantel clock + framed neoclassical painting above fireplace
fpG.add(box(0.42, 0.34, 0.18, MAT.gold, 0, 1.85, 0.06));
fpG.add(box(1.48, 1.82, 0.10, MAT.gold, 0, 3.05, 0.02));
fpG.add(box(1.26, 1.60, 0.12, new THREE.MeshStandardMaterial({ color: 0x3a4d5c, roughness: 0.7 }), 0, 3.05, 0.03));

// Built-in arched bookcases flanking the fireplace
for (const side of [-1, 1]) {
  const bk = new THREE.Group();
  bk.position.set(side * 2.55, 0, -4.15);
  bk.rotation.y = side * -0.45;
  ovalGroup.add(bk);
  bk.add(box(1.45, 3.4, 0.42, MAT.whiteTrim, 0, 1.7, 0));
  const bookCols = [0x6e2424, 0x1e3859, 0x264d36, 0x735224, 0x452b4f];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = 0.7 + shelf * 0.65;
    for (let b = -4; b <= 4; b++) {
      bk.add(box(0.11, 0.38, 0.24, new THREE.MeshStandardMaterial({ color: bookCols[(shelf + b + 10) % bookCols.length], roughness: 0.75 }), b * 0.13, sy, 0.12, false, false));
    }
  }
}

// --- TWIN CREAM DAMASK SOFAS, COFFEE TABLE & WINGBACK ARMCHAIRS ---
function makeSofa(x, z, rotY) {
  const sg = new THREE.Group();
  sg.position.set(x, 0, z);
  sg.rotation.y = rotY;
  sg.add(box(2.25, 0.42, 0.88, MAT.damask, 0, 0.28, 0)); // Seat
  sg.add(box(2.25, 0.56, 0.22, MAT.damask, 0, 0.72, -0.34)); // Backrest
  sg.add(box(0.22, 0.44, 0.88, MAT.damask, -1.04, 0.56, 0)); // Left arm
  sg.add(box(0.22, 0.44, 0.88, MAT.damask, 1.04, 0.56, 0));  // Right arm
  return sg;
}
ovalGroup.add(makeSofa(-2.05, -1.15, Math.PI / 2));
ovalGroup.add(makeSofa(2.05, -1.15, -Math.PI / 2));

// Mahogany Coffee Table & Floral Centerpiece
ovalGroup.add(box(1.15, 0.08, 1.65, MAT.mahogany, 0, 0.48, -1.15));
for (const [lx, lz] of [[-0.48, -0.7], [0.48, -0.7], [-0.48, 0.7], [0.48, 0.7]]) {
  ovalGroup.add(box(0.08, 0.46, 0.08, MAT.mahogany, lx, 0.23, -1.15 + lz));
}
ovalGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.20, 12), MAT.whiteTrim).translateY(0.62).translateZ(-1.15));
const bloomCols = [0xf7f2e7, 0xe8a5b2, 0xf3d6a4, 0x4c7a44];
for (let b = 0; b < 7; b++) {
  const ba = (b / 7) * Math.PI * 2;
  const br = b === 0 ? 0 : 0.095;
  const bl = new THREE.Mesh(new THREE.SphereGeometry(b === 0 ? 0.085 : 0.068, 8, 8), new THREE.MeshStandardMaterial({ color: bloomCols[b % bloomCols.length], roughness: 0.75 }));
  bl.position.set(Math.cos(ba) * br, 0.76 + (b === 0 ? 0.05 : 0), -1.15 + Math.sin(ba) * br);
  ovalGroup.add(bl);
}

// Two Wingback Armchairs near the fireplace
for (const side of [-1, 1]) {
  const ac = new THREE.Group();
  ac.position.set(side * 1.45, 0, -3.4);
  ac.rotation.y = side * -0.45;
  ac.add(box(0.86, 0.40, 0.82, MAT.damask, 0, 0.26, 0));
  ac.add(box(0.86, 0.74, 0.18, MAT.damask, 0, 0.76, -0.32));
  ac.add(box(0.16, 0.42, 0.80, MAT.damask, -0.38, 0.54, 0));
  ac.add(box(0.16, 0.42, 0.80, MAT.damask, 0.38, 0.54, 0));
  ovalGroup.add(ac);
}

// Dedicated warm architectural lighting inside the Oval Office
const ovalMainLight = new THREE.PointLight(0xfff1d6, 2.8, 16, 1.4);
ovalMainLight.position.set(0, 4.1, 0.4);
ovalGroup.add(ovalMainLight);
const ovalFireLight = new THREE.PointLight(0xffa44f, 1.8, 10, 1.6);
ovalFireLight.position.set(0, 0.9, -4.1);
ovalGroup.add(ovalFireLight);
const ovalDeskLight = new THREE.PointLight(0xfff5dc, 1.6, 8, 1.5);
ovalDeskLight.position.set(0, 2.3, 2.5);
ovalGroup.add(ovalDeskLight);

// ---------------------------------------------------------------------------
// 3. WASHINGTON MONUMENT & RING OF 50 FLAGS
// ---------------------------------------------------------------------------
const monGroup = new THREE.Group();
monGroup.position.set(GEO.monument.x, 0, GEO.monument.z);
world.add(monGroup);

// Grassy Monument Knoll + Circular Stone Plaza
const knoll = new THREE.Mesh(new THREE.CylinderGeometry(23, 35, 2.0, 40), MAT.lawn);
knoll.position.y = 1.0; knoll.receiveShadow = true; monGroup.add(knoll);
const plaza = new THREE.Mesh(new THREE.CylinderGeometry(16, 16.6, 0.35, 36), MAT.granite);
plaza.position.y = 2.05; plaza.receiveShadow = true; monGroup.add(plaza);

// Obelisk Lower 1/3 (subtle warm marble tone shift at construction seam!)
const obLower = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 8.2, 31, 4), MAT.marbleLower);
obLower.rotation.y = Math.PI / 4;
obLower.position.y = 2.2 + 15.5;
obLower.castShadow = true; obLower.receiveShadow = true;
monGroup.add(obLower);

// Obelisk Upper 2/3 (brighter Maryland marble)
const obUpper = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 7.0, 124, 4), MAT.marble);
obUpper.rotation.y = Math.PI / 4;
obUpper.position.y = 33.2 + 62;
obUpper.castShadow = true; obUpper.receiveShadow = true;
monGroup.add(obUpper);

// Pyramidion Apex (top 12m)
const obTip = new THREE.Mesh(new THREE.ConeGeometry(3.4, 16.8, 4), MAT.marble);
obTip.rotation.y = Math.PI / 4;
obTip.position.y = 157.2 + 8.4;
obTip.castShadow = true;
monGroup.add(obTip);

// Observation deck slit windows on all 4 faces
for (let f = 0; f < 4; f++) {
  const a = (f * Math.PI) / 2;
  const slit = box(1.8, 0.65, 0.25, MAT.windowGlass, Math.sin(a) * 3.55, 93.8, Math.cos(a) * 3.55, false, false);
  slit.rotation.y = a;
  monGroup.add(slit);
}

// Ring of 50 American Flagpoles around the Monument terrace
for (let i = 0; i < 50; i++) {
  const a = (i / 50) * Math.PI * 2;
  monGroup.add(makeFlagpole(Math.cos(a) * 20.5, 2.0, Math.sin(a) * 20.5, 8.8, 1.9, 1.05, MAT.usFlag));
}

// ---------------------------------------------------------------------------
// 4. REFLECTING POOL, between the Washington Monument and Lincoln Memorial
// ---------------------------------------------------------------------------
const poolG = new THREE.Group();
const poolLen = 618;
const poolX = GEO.monument.x - 80 - poolLen / 2;
poolG.position.set(poolX, 0, (GEO.monument.z + GEO.lincoln.z) / 2);
world.add(poolG);

// Granite coping rim & sunken dark basin + reflective water
poolG.add(box(poolLen, 0.36, 50, MAT.granite, 0, 0.2, 0, false, true));
poolG.add(box(poolLen - 6, 0.22, 44, MAT.water, 0, 0.3, 0, false, true));

// Park benches along Reflecting Pool & National Mall
function addBench(x, z, rotY = 0) {
  const bg = new THREE.Group();
  bg.position.set(x, 0, z);
  bg.rotation.y = rotY;
  bg.add(box(2.0, 0.10, 0.55, MAT.mahogany, 0, 0.46, 0, false, true));
  bg.add(box(2.0, 0.42, 0.08, MAT.mahogany, 0, 0.72, -0.24, false, false));
  bg.add(box(0.10, 0.46, 0.52, MAT.iron, -0.82, 0.23, 0, false, false));
  bg.add(box(0.10, 0.46, 0.52, MAT.iron, 0.82, 0.23, 0, false, false));
  world.add(bg);
}

// Classic Washington, D.C. cast-iron globe streetlamps
function addLampPost(x, z) {
  const lg = new THREE.Group();
  lg.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 4.4, 8), MAT.iron);
  pole.position.y = 2.2; lg.add(pole);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), MAT.lampGlow);
  globe.position.y = 4.6; lg.add(globe);
  world.add(lg);
}

for (let x = GEO.lincoln.x + 50; x <= GEO.monument.x - 50; x += 36) {
  addLampPost(x, mallZ - 17.5);
  addLampPost(x, mallZ + 17.5);
  addBench(x + 10, mallZ - 18.5, 0);
  addBench(x + 10, mallZ + 18.5, Math.PI);
}
for (let x = GEO.monument.x + 50; x <= GEO.capitol.x - 50; x += 40) {
  addLampPost(x, mallZ - 21);
  addLampPost(x, mallZ + 21);
  addBench(x + 12, mallZ - 21.5, 0);
  addBench(x + 12, mallZ + 21.5, Math.PI);
}

// ---------------------------------------------------------------------------
// 5. LINCOLN MEMORIAL, facing east down the Reflecting Pool
// ---------------------------------------------------------------------------
const linGroup = new THREE.Group();
linGroup.position.set(GEO.lincoln.x, 0, GEO.lincoln.z);
world.add(linGroup);

// Multi-tiered granite terrace & grand East approach stairways
linGroup.add(box(44, 2.2, 64, MAT.granite, 0, 1.1, 0));
linGroup.add(box(38, 2.2, 58, MAT.marble, 0, 3.3, 0));
for (let s = 0; s < 14; s++) {
  linGroup.add(box(1.3, 0.34, 28, MAT.marble, 19.5 + s * 1.15, 4.2 - s * 0.30, 0));
}

// Inner marble cella chamber (open on East side so Lincoln statue is visible!)
linGroup.add(box(20, 13.5, 2.4, MAT.marble, -2, 11.15, -18.5)); // North chamber wall
linGroup.add(box(20, 13.5, 2.4, MAT.marble, -2, 11.15, 18.5));  // South chamber wall
linGroup.add(box(2.4, 13.5, 39, MAT.marble, -11.5, 11.15, 0));  // West rear wall

// 36 Fluted Doric Peristyle Columns (12 N-S x 8 E-W perimeter)
const linX = [-15.8, -11.3, -6.8, -2.3, 2.2, 6.7, 11.2, 15.8];
const linZ = [-25.5, -20.8, -16.1, -11.4, -6.7, -2.0, 2.7, 7.4, 12.1, 16.8, 21.5, 25.5];
for (const z of linZ) {
  const cE = makeColumn(13.8, 0.68, MAT.marble, 'doric'); cE.position.set(15.8, 4.4, z); linGroup.add(cE);
  const cW = makeColumn(13.8, 0.68, MAT.marble, 'doric'); cW.position.set(-15.8, 4.4, z); linGroup.add(cW);
}
for (let i = 1; i < linX.length - 1; i++) {
  const cN = makeColumn(13.8, 0.68, MAT.marble, 'doric'); cN.position.set(linX[i], 4.4, -25.5); linGroup.add(cN);
  const cS = makeColumn(13.8, 0.68, MAT.marble, 'doric'); cS.position.set(linX[i], 4.4, 25.5); linGroup.add(cS);
}

// Classical Doric Entablature, Frieze & Stepped Attic Parapet
linGroup.add(box(35.5, 2.6, 55.2, MAT.marble, 0, 19.5, 0));
linGroup.add(box(28.5, 3.2, 46.5, MAT.marble, 0, 22.3, 0));

// Seated Abraham Lincoln Monument Statue inside the Sanctuary
const statG = new THREE.Group();
statG.position.set(-4.5, 4.4, 0);
linGroup.add(statG);
statG.add(box(4.8, 3.2, 5.4, MAT.marble, 0, 1.6, 0)); // Pedestal
statG.add(box(3.4, 3.6, 3.8, MAT.whiteTrim, -0.4, 5.0, 0)); // Marble armchair back & arms
statG.add(box(2.1, 2.6, 2.2, MAT.whiteTrim, 0.2, 5.2, 0));  // Seated torso
const lincHead = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 12), MAT.whiteTrim);
lincHead.position.set(0.3, 7.1, 0); statG.add(lincHead);
// Warm sanctuary light illuminating Lincoln
const linLight = new THREE.PointLight(0xffebd0, 3.2, 34, 1.4);
linLight.position.set(4.5, 13.5, 0);
linGroup.add(linLight);

// ---------------------------------------------------------------------------
// 6. U.S. CAPITOL (x = +282, z = 0, facing West -X down the National Mall)
// ---------------------------------------------------------------------------
const capGroup = new THREE.Group();
capGroup.position.set(GEO.capitol.x, 0, GEO.capitol.z);
world.add(capGroup);

// Capitol Hill West Front Terraced Plaza & Grand Stairs
capGroup.add(box(58, 3.6, 158, MAT.granite, 0, 1.8, 0));
for (let s = 0; s < 12; s++) {
  capGroup.add(box(1.5, 0.34, 36, MAT.granite, -29.5 - s * 1.3, 3.4 - s * 0.28, 0));
}

// Central Rotunda Block (Original Sandstone Core)
capGroup.add(box(38, 19, 54, MAT.whiteHouse, 2, 13.1, 0));
capGroup.add(box(39.4, 1.3, 55.4, MAT.whiteTrim, 2, 23.1, 0));

// West Front Central Portico & Triangular Pediment (facing -X down the Mall)
capGroup.add(box(10, 1.6, 26, MAT.granite, -20, 4.4, 0));
for (let i = 0; i < 8; i++) {
  const cz = -11.2 + i * 3.2;
  const col = makeColumn(16.8, 0.56, MAT.whiteTrim, 'ionic');
  col.position.set(-23.2, 5.2, cz);
  capGroup.add(col);
}
const capWestPed = makePediment(26, 4.8, 1.5, MAT.whiteTrim);
capWestPed.rotation.y = -Math.PI / 2;
capWestPed.position.set(-23.6, 22.8, 0);
capGroup.add(capWestPed);

// Senate (North, z = -50) & House (South, z = +50) Neoclassical Marble Wings
for (const side of [-1, 1]) {
  const wz = side * 49;
  capGroup.add(box(36, 18.2, 42, MAT.marble, 4, 12.7, wz));
  capGroup.add(box(37.4, 1.3, 43.4, MAT.whiteTrim, 4, 22.3, wz));
  // West Wing Portico facing the National Mall
  for (let i = 0; i < 6; i++) {
    const col = makeColumn(15.6, 0.52, MAT.marble, 'ionic');
    col.position.set(-16.5, 5.0, wz - 10 + i * 4.0);
    capGroup.add(col);
  }
  const wPed = makePediment(23, 4.2, 1.4, MAT.marble);
  wPed.rotation.y = -Math.PI / 2;
  wPed.position.set(-17.0, 21.8, wz);
  capGroup.add(wPed);
  // Connecting hyphens
  capGroup.add(box(24, 16, 14, MAT.whiteHouse, 4, 11.6, side * 26));
}

// --- ICONIC CAST-IRON CAPITOL DOME ---
const domeG = new THREE.Group();
domeG.position.set(2, 23.6, 0);
capGroup.add(domeG);
// Octagonal base plinth
domeG.add(new THREE.Mesh(new THREE.CylinderGeometry(16.8, 17.6, 5.2, 24), MAT.whiteTrim).translateY(2.6));
// Peristyle Drum (ring of 36 classical columns!)
domeG.add(new THREE.Mesh(new THREE.CylinderGeometry(13.2, 13.4, 12.5, 32), MAT.whiteTrim).translateY(11.4));
for (let i = 0; i < 36; i++) {
  const a = (i / 36) * Math.PI * 2;
  const col = makeColumn(11.5, 0.36, MAT.whiteTrim, 'ionic');
  col.position.set(Math.cos(a) * 15.6, 5.2, Math.sin(a) * 15.6);
  domeG.add(col);
}
// Upper attic drum & balustrade
domeG.add(new THREE.Mesh(new THREE.CylinderGeometry(16.2, 16.4, 1.5, 32), MAT.whiteTrim).translateY(17.5));
domeG.add(new THREE.Mesh(new THREE.CylinderGeometry(13.6, 14.2, 6.2, 32), MAT.whiteTrim).translateY(21.2));
// Ribbed Hemispherical Cast-Iron Dome
const domeShell = new THREE.Mesh(new THREE.SphereGeometry(13.4, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), MAT.whiteTrim);
domeShell.scale.set(1, 1.18, 1);
domeShell.position.y = 24.0;
domeShell.castShadow = true;
domeG.add(domeShell);
// Dome vertical ribs
for (let i = 0; i < 24; i++) {
  const a = (i / 24) * Math.PI * 2;
  const rib = new THREE.Mesh(new THREE.TorusGeometry(13.45, 0.16, 6, 18, Math.PI * 0.5), MAT.whiteHouse);
  rib.scale.set(1, 1.18, 1);
  rib.rotation.y = a;
  rib.position.y = 24.0;
  domeG.add(rib);
}
// Lantern Cupola (Tholos) & Golden Statue of Freedom Finial
domeG.add(new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 7.2, 18), MAT.whiteTrim).translateY(42.5));
domeG.add(new THREE.Mesh(new THREE.SphereGeometry(3.8, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), MAT.whiteTrim).translateY(46.0));
const freedom = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5.2, 8), MAT.gold);
freedom.position.y = 51.8;
domeG.add(freedom);

// ---------------------------------------------------------------------------
// 7. SMITHSONIAN-STYLE NEOCLASSICAL MUSEUM PAVILIONS (Framing the Mall)
// ---------------------------------------------------------------------------
function addMuseumPavilion(x, z, w, d, h) {
  const mg = new THREE.Group();
  mg.position.set(x, 0, z);
  mg.add(box(w, h, d, MAT.warmStoneTex ? new THREE.MeshStandardMaterial({ map: warmStoneTex, roughness: 0.78 }) : MAT.granite, 0, h / 2, 0));
  mg.add(box(w + 1.2, 1.1, d + 1.2, MAT.whiteTrim, 0, h + 0.55, 0));
  // Portico facing the National Mall
  const dir = z < mallZ ? 1 : -1;
  for (let i = -3; i <= 3; i++) {
    const col = makeColumn(h - 1.5, 0.44, MAT.whiteTrim, 'ionic');
    col.position.set(i * 3.0, 0.6, dir * (d / 2 + 2.2));
    mg.add(col);
  }
  const ped = makePediment(22, 3.4, 1.2, MAT.whiteTrim);
  ped.position.set(0, h - 0.5, dir * (d / 2 + 2.4));
  mg.add(ped);
  world.add(mg);
}
addMuseumPavilion(GEO.monument.x + 280, mallZ - 78, 56, 28, 14);
addMuseumPavilion(GEO.monument.x + 520, mallZ - 78, 58, 28, 14.5);
addMuseumPavilion(GEO.monument.x + 280, mallZ + 78, 56, 28, 14);
addMuseumPavilion(GEO.monument.x + 520, mallZ + 78, 58, 28, 14.5);

// ---------------------------------------------------------------------------
// 8. INSTANCED AMERICAN ELM & MAGNOLIA TREES (Fast, Lush Parkland Framing)
// ---------------------------------------------------------------------------
const treeCoords = [];
// Double elm avenues along Reflecting Pool & National Mall
for (let x = GEO.lincoln.x + 40; x <= GEO.monument.x - 40; x += 18) {
  treeCoords.push([x, mallZ - 26, 1.05], [x, mallZ - 34, 1.15], [x, mallZ + 26, 1.05], [x, mallZ + 34, 1.15]);
}
for (let x = GEO.monument.x + 44; x <= GEO.capitol.x - 50; x += 20) {
  treeCoords.push([x, mallZ - 31, 1.1], [x, mallZ - 40, 1.2], [x, mallZ + 31, 1.1], [x, mallZ + 40, 1.2]);
}
// White House South Lawn & North Lawn mature trees (keeping clear sightlines!)
for (const [tx, tz, ts] of [
  [-56, -78, 1.25], [-66, -92, 1.3], [-48, -68, 1.1], [56, -78, 1.25], [66, -92, 1.3], [48, -68, 1.1],
  [-72, -112, 1.2], [86, -102, 1.2], [-64, -172, 1.15], [64, -172, 1.15],
  [-42, -186, 1.0], [42, -186, 1.0], [-74, -155, 1.2], [86, -168, 1.2],
  [-112, -130, 1.25], [-116, -95, 1.2], [112, -130, 1.25], [116, -95, 1.2],
]) {
  treeCoords.push([tx + GEO.whiteHouse.x, tz + GEO.whiteHouse.z + 140, ts]);
}
treeCoords.push(
  [GEO.lincoln.x + 15, mallZ - 45, 1.25], [GEO.lincoln.x + 15, mallZ + 45, 1.25],
  [GEO.capitol.x - 34, mallZ - 68, 1.25], [GEO.capitol.x - 34, mallZ + 68, 1.25],
);

const trunkGeo = new THREE.CylinderGeometry(0.28, 0.44, 4.2, 7);
const crownGeo = new THREE.DodecahedronGeometry(3.4, 1);
const trunkInst = new THREE.InstancedMesh(trunkGeo, MAT.bark, treeCoords.length);
const crownInst = new THREE.InstancedMesh(crownGeo, MAT.foliage1, treeCoords.length);
crownInst.castShadow = true;
crownInst.receiveShadow = true;

const _m4 = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const _c = new THREE.Color();
treeCoords.forEach(([tx, tz, sc], idx) => {
  _p.set(tx, 2.1 * sc, tz); _q.identity(); _s.set(sc, sc, sc);
  _m4.compose(_p, _q, _s);
  trunkInst.setMatrixAt(idx, _m4);

  _p.set(tx, 5.6 * sc, tz); _s.set(sc * 1.08, sc * 0.88, sc * 1.08);
  _m4.compose(_p, _q, _s);
  crownInst.setMatrixAt(idx, _m4);
  _c.setHSL(0.30 + ((idx * 17) % 10) * 0.006, 0.36, 0.28 + ((idx * 13) % 7) * 0.018);
  crownInst.setColorAt(idx, _c);
});
world.add(trunkInst);
world.add(crownInst);

// Monument floodlights for Dusk & Night modes
addFloodLight(GEO.whiteHouse.x, 14, GEO.whiteHouse.z + 32, 0xffe8c2, 0, 120);   // White House South Portico
addFloodLight(GEO.whiteHouse.x, 14, GEO.whiteHouse.z - 32, 0xffe8c2, 0, 110);   // White House North Portico
addFloodLight(GEO.monument.x, 40, GEO.monument.z, 0xfff0d4, 0, 160);      // Washington Monument
addFloodLight(GEO.capitol.x - 18, 48, GEO.capitol.z, 0xffe9c7, 0, 170);    // U.S. Capitol Dome
addFloodLight(GEO.lincoln.x + 14, 18, GEO.lincoln.z, 0xffe9c7, 0, 110);   // Lincoln Memorial

// ---------------------------------------------------------------------------
// 8B. THE DIAMOND: ORIGINAL 10-BY-10-MILE FEDERAL DISTRICT, ALL 40 REPLACEMENT
//     BOUNDARY MARKERS & JONES POINT CIVIC SETTING
// ---------------------------------------------------------------------------
const diamondData = buildFederalDiamondAndMarkers(THREE, world, MAT, { box });
const jonesPoint = buildJonesPointReconstruction(THREE, world, MAT, { box, makeColumn, makePediment, makeFlagpole, addLampPost, addFloodLight });
buildBoundaryMarkerMuseum(THREE, world, MAT, { box, makeColumn, makePediment, addFloodLight });
capGroup.scale.set(1.55, 1, 1.45);

const aerialLabels = new THREE.Group();
aerialLabels.name = 'aerial-labels';
world.add(aerialLabels);
function addAerialLabel(text, x, z) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(19,41,75,0.88)';
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#d4af37';
  g.lineWidth = 8;
  g.strokeRect(6, 6, 500, 116);
  g.fillStyle = '#f7f4ec';
  g.font = 'bold 42px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sprite.position.set(x, 420, z);
  sprite.scale.set(980, 245, 1);
  aerialLabels.add(sprite);
}
aerialLabels.visible = false;

const aerialLabelRoot = document.getElementById('aerial-labels');
const AERIAL_MARKS = [
  ['White House', GEO.whiteHouse.x, GEO.whiteHouse.z, -78, -28],
  ['Washington Monument', GEO.monument.x, GEO.monument.z, 86, 8],
  ['Lincoln Memorial', GEO.lincoln.x, GEO.lincoln.z, -92, 18],
  ['U.S. Capitol', GEO.capitol.x, GEO.capitol.z, 78, -22],
  ['National Mall', (GEO.lincoln.x + GEO.capitol.x) / 2, GEO.monument.z, 8, 36],
  ['Jones Point', 0, DIAMOND_HALF_DIAGONAL_M, 0, 28],
  ['Marker Museum', -62, DIAMOND_HALF_DIAGONAL_M - 40, -84, -8],
];
const aerialLabelEls = AERIAL_MARKS.map(([text]) => {
  const el = document.createElement('div');
  el.className = 'aerial-label';
  el.textContent = text;
  if (aerialLabelRoot) aerialLabelRoot.appendChild(el);
  return el;
});
const _labelPos = new THREE.Vector3();
function updateAerialLabels() {
  if (!aerialLabelRoot) return;
  const show = currentSpot === 'diamond' && !renderer.xr.isPresenting;
  aerialLabelRoot.hidden = !show;
  if (!show) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  AERIAL_MARKS.forEach((mark, i) => {
    _labelPos.set(mark[1], 8, mark[2]).project(camera);
    const el = aerialLabelEls[i];
    const visible = _labelPos.z > -1 && _labelPos.z < 1;
    el.hidden = !visible;
    if (!visible) return;
    const x = (_labelPos.x * 0.5 + 0.5) * w;
    const y = (-_labelPos.y * 0.5 + 0.5) * h;
    el.style.transform = 'translate(-50%, -120%) translate(' + (x + mark[3]).toFixed(1) + 'px,' + (y + mark[4]).toFixed(1) + 'px)';
  });
}

let satelliteDetail = null;
loadSatelliteGround(THREE).then((sat) => {
  world.add(sat.mesh);
  ground.visible = false;
  diamondData.group.traverse((obj) => {
    if (obj.name === 'crude-potomac' || obj.name === 'virginia-wash') obj.visible = false;
  });
  jonesPoint.traverse((obj) => {
    if (obj.name === 'jones-point-water' || obj.name === 'jones-point-bridge' || obj.name === 'jones-point-harbor' || obj.name === 'jones-point-foam') obj.visible = false;
  });
  const credit = document.getElementById('imagery-credit');
  if (credit) credit.textContent = sat.attribution;
  satelliteDetail = sat.updateDetail;
  window.__DC_IMAGERY__ = sat.source;
  window.__DC_SAT_GROUP__ = sat.mesh;
}).catch(() => {
  const credit = document.getElementById('imagery-credit');
  if (credit) credit.textContent = 'Satellite imagery unavailable';
});

// ---------------------------------------------------------------------------
// 9. CAMERA PRESETS & TELEPORT SPOTS
// ---------------------------------------------------------------------------
const SPOTS = {
  'jones-point': {
    label: 'Jones Point',
    pos: [15, 10.5, DIAMOND_HALF_DIAGONAL_M - 24],
    target: [0, 4.4, DIAMOND_HALF_DIAGONAL_M + 1],
    vrPos: [0, 1.6, DIAMOND_HALF_DIAGONAL_M + 12],
    vrYaw: 0,
  },
  whitehouse: {
    label: 'White House',
    pos: [GEO.whiteHouse.x + 34, 15.5, GEO.whiteHouse.z + 88],
    target: [GEO.whiteHouse.x + 18, 9.5, GEO.whiteHouse.z + 2],
    vrPos: [GEO.whiteHouse.x + 14, 0, GEO.whiteHouse.z + 68],
    vrYaw: 0.12,
  },
  ballroom: {
    label: 'State Ballroom',
    pos: [GEO.whiteHouse.x + 62, 4.2, GEO.whiteHouse.z + 21.5],
    target: [GEO.whiteHouse.x + 62, 4.8, GEO.whiteHouse.z - 8],
    vrPos: [GEO.whiteHouse.x + 62, 0.98, GEO.whiteHouse.z + 18],
    vrYaw: 0,
  },
  'ballroom-ext': {
    label: 'Ballroom Ext.',
    pos: [GEO.whiteHouse.x + 104, 14.5, GEO.whiteHouse.z + 48],
    target: [GEO.whiteHouse.x + 56, 8.8, GEO.whiteHouse.z + 2],
    vrPos: [GEO.whiteHouse.x + 88, 0, GEO.whiteHouse.z + 40],
    vrYaw: 0.65,
  },
  oval: {
    label: 'Oval Office',
    pos: [GEO.whiteHouse.x - 47, 2.38, GEO.whiteHouse.z + 5.1],
    target: [GEO.whiteHouse.x - 47, 1.30, GEO.whiteHouse.z + 11.5],
    vrPos: [GEO.whiteHouse.x - 47, 0.25, GEO.whiteHouse.z + 6.6],
    vrYaw: Math.PI, // Face South toward Resolute Desk & bay windows
  },
  north: {
    label: 'North Portico',
    pos: [GEO.whiteHouse.x - 18, 9.5, GEO.whiteHouse.z - 56],
    target: [GEO.whiteHouse.x, 9.5, GEO.whiteHouse.z - 8],
    vrPos: [GEO.whiteHouse.x, 0, GEO.whiteHouse.z - 52],
    vrYaw: Math.PI,
  },
  mall: {
    label: 'National Mall',
    pos: [GEO.monument.x - 98, 16, GEO.monument.z + 26],
    target: [GEO.monument.x + 12, 26, GEO.monument.z],
    vrPos: [GEO.monument.x - 85, 0, GEO.monument.z + 18],
    vrYaw: -Math.PI / 2,
  },
  lincoln: {
    label: 'Lincoln Memorial',
    pos: [GEO.lincoln.x + 50, 13, GEO.lincoln.z + 18],
    target: [GEO.lincoln.x, 11, GEO.lincoln.z],
    vrPos: [GEO.lincoln.x + 40, 0, GEO.lincoln.z],
    vrYaw: Math.PI / 2,
  },
  capitol: {
    label: 'U.S. Capitol',
    pos: [GEO.capitol.x - 87, 22, GEO.capitol.z + 24],
    target: [GEO.capitol.x, 28, GEO.capitol.z],
    vrPos: [GEO.capitol.x - 67, 0, GEO.capitol.z],
    vrYaw: -Math.PI / 2,
  },
  'marker-museum': {
    label: 'Marker Museum',
    pos: [-62, 4.2, DIAMOND_HALF_DIAGONAL_M - 28],
    target: [-62, 3.2, DIAMOND_HALF_DIAGONAL_M - 40],
    vrPos: [-62, 1.0, DIAMOND_HALF_DIAGONAL_M - 30],
    vrYaw: 0,
  },
  diamond: {
    label: 'The Diamond',
    pos: [0, 42000, 9000],
    target: [0, 0, 0],
    vrPos: [-1800, 7200, 2400],
    vrYaw: -0.2,
  },
  aerial: {
    label: 'Aerial DC',
    pos: [GEO.monument.x - 180, 980, GEO.monument.z + 760],
    target: [GEO.monument.x + 40, 8, GEO.monument.z - 20],
    vrPos: [GEO.monument.x - 180, 140, GEO.monument.z + 220],
    vrYaw: -0.35,
  },
};
const SPOT_ALIASES = {
  'virginia-return': 'diamond',
  'state-ballroom': 'ballroom',
  'museum': 'marker-museum',
  'south-marker': 'jones-point',
  'ballroom-exterior': 'ballroom-ext',
};
const SPOT_KEYS = Object.keys(SPOTS);
let currentSpot = 'jones-point';

function frameDiamondSpot() {
  const aspect = Math.max(0.35, window.innerWidth / Math.max(1, window.innerHeight));
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const span = DIAMOND_HALF_DIAGONAL_M * 2 * 1.22;
  const byWidth = (span / 2) / Math.tan(hFov / 2);
  const byHeight = (span / 2) / Math.tan(vFov / 2);
  const height = Math.min(78000, Math.max(byWidth, byHeight) * 1.04);
  SPOTS.diamond.pos = [0, height, 400];
  SPOTS.diamond.target = [0, 0, 0];
}

function goToSpot(key) {
  const resolved = SPOT_ALIASES[key] || key;
  const s = SPOTS[resolved] || SPOTS['jones-point'];
  currentSpot = SPOTS[resolved] ? resolved : 'jones-point';
  if (currentSpot === 'diamond') frameDiamondSpot();
  if (renderer.xr.isPresenting) {
    rig.position.set(s.vrPos[0], s.vrPos[1], s.vrPos[2]);
    rig.rotation.y = s.vrYaw;
    positionVrMenu();
  } else {
    rig.position.set(0, 0, 0);
    rig.rotation.set(0, 0, 0);
    camera.position.set(s.pos[0], s.pos[1], s.pos[2]);
    controls.target.set(s.target[0], s.target[1], s.target[2]);
    controls.update();
  }
  aerialLabels.visible = false;
  updateAerialLabels();
  if (currentSpot === 'diamond' && window.innerWidth < 760) infoEl.classList.add('hide');
  document.querySelectorAll('#hud button[data-spot]').forEach((b) => {
    b.classList.toggle('active', b.dataset.spot === currentSpot);
  });
  const ss = document.getElementById('spot-select');
  if (ss) ss.value = currentSpot;
}

document.querySelectorAll('#hud button[data-spot]').forEach((b) => {
  b.addEventListener('click', () => goToSpot(b.dataset.spot));
});
{
  const ss = document.getElementById('spot-select');
  if (ss) {
    document.querySelectorAll('#hud button[data-spot]').forEach((b) => {
      const o = document.createElement('option');
      o.value = b.dataset.spot;
      o.textContent = b.textContent.trim();
      ss.appendChild(o);
    });
    ss.addEventListener('change', () => goToSpot(ss.value));
  }
}

function drawRadarPlan(canvas) {
  if (!canvas) return;
  const g = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  g.fillStyle = '#e7efe3';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#d5e0cf';
  g.fillRect(18, 28, w - 36, h - 52);
  g.strokeStyle = '#5c6b58';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(36, 46);
  g.lineTo(w - 36, 46);
  g.stroke();
  g.fillStyle = '#14263f';
  g.font = '600 13px Georgia, serif';
  g.fillText('Cemetery fence line', 40, 38);
  g.fillStyle = 'rgba(197,155,39,0.28)';
  g.fillRect(36, 58, w - 72, 54);
  g.strokeStyle = '#8a6a16';
  g.setLineDash([6, 4]);
  g.lineWidth = 2;
  for (let x = 48; x < w - 48; x += 18) {
    g.beginPath();
    g.moveTo(x, 62);
    g.lineTo(x, 108);
    g.stroke();
  }
  g.setLineDash([]);
  g.fillStyle = '#14263f';
  g.font = '600 13px Georgia, serif';
  g.fillText('Proposed survey strip', 40, 132);
  g.font = '12px system-ui, sans-serif';
  g.fillStyle = '#4a5a6a';
  g.fillText('Proposal only · no graves shown', 40, 154);
}

{
  const radar = document.getElementById('radar');
  const radarBtn = document.getElementById('radarbtn');
  const radarClose = document.getElementById('radar-close');
  drawRadarPlan(document.getElementById('radar-plan'));
  function setRadarOpen(open) {
    if (!radar || !radarBtn) return;
    radar.hidden = !open;
    radar.classList.toggle('open', open);
    radarBtn.classList.toggle('on', open);
    radarBtn.setAttribute('aria-pressed', open ? 'true' : 'false');
  }
  if (radarBtn) radarBtn.addEventListener('click', () => setRadarOpen(radar.hidden));
  if (radarClose) radarClose.addEventListener('click', () => setRadarOpen(false));
}

// ---------------------------------------------------------------------------
// 10. LIGHTING MODES (Day / Dusk / Night)
// ---------------------------------------------------------------------------
const LIGHT_MODES = [
  {
    name: '☀ Day',
    sky: 0x9bc7eb, fog: 0xcde0f2, fogD: 0.000028,
    sunColor: 0xfff7e6, sunInt: 1.55, sunPos: [140, 190, 120],
    hemiSky: 0xd9ecff, hemiGnd: 0x5c734c, hemiInt: 0.72,
    floodInt: 0, lampEm: 0.65, winEm: 0.25, exp: 1.06,
  },
  {
    name: '🌇 Dusk',
    sky: 0xd98a5b, fog: 0xd49674, fogD: 0.000036,
    sunColor: 0xffa65c, sunInt: 1.35, sunPos: [-210, 52, 70],
    hemiSky: 0xffc694, hemiGnd: 0x3f4038, hemiInt: 0.56,
    floodInt: 2.2, lampEm: 1.5, winEm: 0.85, exp: 1.02,
  },
  {
    name: '🌙 Night',
    sky: 0x0d1b30, fog: 0x102038, fogD: 0.00004,
    sunColor: 0x92b4e0, sunInt: 0.35, sunPos: [-120, 160, -100],
    hemiSky: 0x2a456e, hemiGnd: 0x161f29, hemiInt: 0.36,
    floodInt: 5.5, lampEm: 2.4, winEm: 1.35, exp: 1.08,
  },
];
let lightIdx = 0;

function applyLightMode(idx) {
  lightIdx = ((idx % LIGHT_MODES.length) + LIGHT_MODES.length) % LIGHT_MODES.length;
  const m = LIGHT_MODES[lightIdx];
  scene.background.setHex(m.sky);
  scene.fog.color.setHex(m.fog);
  scene.fog.density = m.fogD;
  sunLight.color.setHex(m.sunColor);
  sunLight.intensity = m.sunInt;
  sunLight.position.set(m.sunPos[0], m.sunPos[1], m.sunPos[2]);
  hemiLight.color.setHex(m.hemiSky);
  hemiLight.groundColor.setHex(m.hemiGnd);
  hemiLight.intensity = m.hemiInt;
  floodLights.forEach((fl) => { fl.intensity = m.floodInt; });
  MAT.lampGlow.emissiveIntensity = m.lampEm;
  MAT.windowGlass.emissive.setHex(lightIdx === 0 ? 0x1c2530 : 0xffcb78);
  MAT.windowGlass.emissiveIntensity = m.winEm;
  renderer.toneMappingExposure = m.exp;
  lightBtn.textContent = m.name;
}
lightBtn.addEventListener('click', () => applyLightMode(lightIdx + 1));

// ---------------------------------------------------------------------------
// 11. DESKTOP WASD / FLY CONTROLS
// ---------------------------------------------------------------------------
const keys = new Set();
let flyMode = false;
let flyYaw = 0, flyPitch = 0;
const flyJoy = { x: 0, y: 0 };
const flyTouch = { up: false, down: false, fast: false };
const _flyE = new THREE.Euler();

function setFlyMode(on) {
  on = !!on;
  if (on === flyMode) return;
  flyMode = on;
  flyBtn.classList.toggle('on', flyMode);
  flyBtn.textContent = flyMode ? 'Land' : 'Fly';
  flyBtn.setAttribute('aria-pressed', flyMode ? 'true' : 'false');
  flyHint.classList.toggle('show', flyMode);
  document.body.classList.toggle('flying', flyMode);
  // keep keyboard focus off the Fly/Land button so Space (fly up) doesn't re-click it and land
  if (document.activeElement === flyBtn) flyBtn.blur();
  if (renderer.xr.isPresenting) return;
  if (flyMode) {
    controls.enabled = false;
    _flyE.setFromQuaternion(camera.quaternion, 'YXZ');
    flyYaw = _flyE.y; flyPitch = _flyE.x;
    setTimeout(() => flyHint.classList.remove('show'), 6000);
  } else {
    flyJoy.x = flyJoy.y = 0;
    flyTouch.up = flyTouch.down = flyTouch.fast = false;
    for (const id of ['fup', 'fdown', 'ffast']) { const b = document.getElementById(id); if (b) b.classList.remove('on'); }
    const kn = document.getElementById('joyk'); if (kn) kn.style.transform = '';
    // hand back to orbit: keep looking the same way, target ahead of the camera
    const d = new THREE.Vector3(); camera.getWorldDirection(d);
    controls.target.copy(camera.position).addScaledVector(d, 40);
    if (controls.target.y < 0) controls.target.y = 0;
    controls.enabled = true;
    controls.update();
  }
}

// Drag to look while flying (mouse or one finger)
let dcLookId = null, dcLx = 0, dcLy = 0;
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (!flyMode || renderer.xr.isPresenting || dcLookId !== null) return;
  dcLookId = e.pointerId; dcLx = e.clientX; dcLy = e.clientY;
  try { renderer.domElement.setPointerCapture(e.pointerId); } catch (x) {}
});
renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.pointerId !== dcLookId) return;
  flyYaw -= (e.clientX - dcLx) * 0.005;
  flyPitch = Math.max(-1.45, Math.min(1.45, flyPitch - (e.clientY - dcLy) * 0.005));
  dcLx = e.clientX; dcLy = e.clientY;
});
for (const ev of ['pointerup', 'pointercancel']) renderer.domElement.addEventListener(ev, (e) => { if (e.pointerId === dcLookId) dcLookId = null; });

// On-screen move stick + hold up/down + Fast (phones)
{
  const el = document.getElementById('joy'), kn = document.getElementById('joyk');
  let id = null;
  const mv = (e) => {
    const r = el.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    flyJoy.x = dx; flyJoy.y = dy;
    kn.style.transform = 'translate(' + dx * 34 + 'px,' + dy * 34 + 'px)';
  };
  if (el) {
    el.addEventListener('pointerdown', (e) => { id = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch (x) {} mv(e); e.preventDefault(); });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === id) mv(e); });
    for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, (e) => { if (e.pointerId === id) { id = null; flyJoy.x = flyJoy.y = 0; kn.style.transform = ''; } });
  }
  for (const [bid, key] of [['fup', 'up'], ['fdown', 'down'], ['ffast', 'fast']]) {
    const b = document.getElementById(bid);
    if (!b) continue;
    b.addEventListener('pointerdown', (e) => {
      try { b.setPointerCapture(e.pointerId); } catch (x) {}
      if (key === 'fast') { flyTouch.fast = !flyTouch.fast; b.classList.toggle('on', flyTouch.fast); }
      else { flyTouch[key] = true; b.classList.add('on'); }
      e.preventDefault();
    });
    if (key !== 'fast') for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { flyTouch[key] = false; b.classList.remove('on'); });
  }
}
flyBtn.addEventListener('click', () => setFlyMode(!flyMode));

window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
  keys.add(e.code);
  if (e.code === 'KeyF') setFlyMode(!flyMode);
  if (e.code === 'KeyL') applyLightMode(lightIdx + 1);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

// ---------------------------------------------------------------------------
// 12. WEBXR IN-VR FLOATING SPOT MENU & LASER POINTERS (Stay Inside VR!)
// ---------------------------------------------------------------------------
const vrMenu = new THREE.Group();
vrMenu.visible = false;
const vrButtons = [];

function makeVrButton(label, action, x, y, w = 0.44, h = 0.13) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 76;
  const g = c.getContext('2d');
  g.fillStyle = '#14263f';
  g.fillRect(0, 0, 256, 76);
  g.strokeStyle = '#c59b27';
  g.lineWidth = 5;
  g.strokeRect(4, 4, 248, 68);
  g.fillStyle = '#f9f7f2';
  g.font = 'bold 26px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 128, 39);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  mesh.position.set(x, y, 0.01);
  mesh.userData = { action };
  vrMenu.add(mesh);
  vrButtons.push(mesh);
}

// Build 2-column floating VR teleport panel (dynamically sized for all spots + lighting)
const vrRows = Math.ceil((SPOT_KEYS.length + 1) / 2);
const vrRowStep = 0.145;
const vrPanelH = vrRows * vrRowStep + 0.12;
const vrTopY = (vrPanelH / 2) - 0.12;
const menuBg = new THREE.Mesh(
  new THREE.PlaneGeometry(1.04, vrPanelH),
  new THREE.MeshBasicMaterial({ color: 0x0b1626, transparent: true, opacity: 0.86, side: THREE.DoubleSide })
);
vrMenu.add(menuBg);
SPOT_KEYS.forEach((k, i) => {
  const col = i % 2, row = Math.floor(i / 2);
  makeVrButton(SPOTS[k].label, () => goToSpot(k), col === 0 ? -0.25 : 0.25, vrTopY - row * vrRowStep, 0.45, 0.12);
});
const lightRow = Math.floor(SPOT_KEYS.length / 2);
const lightCol = SPOT_KEYS.length % 2;
makeVrButton('Day / Dusk / Night', () => applyLightMode(lightIdx + 1), lightCol === 0 ? -0.25 : 0.25, vrTopY - lightRow * vrRowStep, 0.45, 0.12);
scene.add(vrMenu);

function positionVrMenu() {
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
  dir.y = 0;
  if (dir.lengthSq() < 0.001) dir.set(0, 0, -1);
  dir.normalize();
  const camPos = camera.getWorldPosition(new THREE.Vector3());
  vrMenu.position.copy(camPos).addScaledVector(dir, 2.2);
  vrMenu.position.y = Math.max(rig.position.y + 1.25, camPos.y - 0.18);
  vrMenu.lookAt(camPos.x, vrMenu.position.y, camPos.z);
}

// Controller laser rays & trigger handling
const raycaster = new THREE.Raycaster();
const tempMatrix = new THREE.Matrix4();
const controllers = [];

for (let i = 0; i < 2; i++) {
  const ctrl = renderer.xr.getController(i);
  const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -6)]);
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xf0c954 }));
  ctrl.add(line);
  ctrl.addEventListener('selectstart', () => {
    if (!renderer.xr.isPresenting) return;
    tempMatrix.identity().extractRotation(ctrl.matrixWorld);
    raycaster.ray.origin.setFromMatrixPosition(ctrl.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);
    if (vrMenu.visible) {
      const hits = raycaster.intersectObjects(vrButtons, false);
      if (hits.length > 0 && typeof hits[0].object.userData.action === 'function') {
        hits[0].object.userData.action();
        return;
      }
    }
  });
  rig.add(ctrl);
  controllers.push(ctrl);
}

renderer.xr.addEventListener('sessionstart', () => {
  document.body.classList.add('in-xr');
  vrMenu.visible = true;
  goToSpot(currentSpot);
});
renderer.xr.addEventListener('sessionend', () => {
  document.body.classList.remove('in-xr');
  vrMenu.visible = false;
  goToSpot(currentSpot);
});

// XR thumbstick movement & button polling
let prevB = false, prevA = false, prevSnap = 0;
const prevStick = {};
function updateXR(dt) {
  const session = renderer.xr.getSession();
  if (!session) return;
  for (const src of session.inputSources) {
    const gp = src.gamepad;
    if (!gp) continue;
    const ax = gp.axes || [];
    const xAxis = ax.length >= 4 ? ax[2] : (ax[0] || 0);
    const yAxis = ax.length >= 4 ? ax[3] : (ax[1] || 0);
    const stickClick = !!(gp.buttons[3] && gp.buttons[3].pressed);
    const stickKey = 'stick_' + (src.handedness || 'none');
    if (stickClick && !prevStick[stickKey]) setFlyMode(!flyMode);
    prevStick[stickKey] = stickClick;
    if (flyMode && src.handedness === 'right' && Math.abs(yAxis) > 0.14) {
      rig.position.y += -yAxis * 12 * dt;
      if (rig.position.y < 0) rig.position.y = 0;
    }
    if (src.handedness === 'left') {
      if (Math.abs(xAxis) > 0.14 || Math.abs(yAxis) > 0.14) {
        const fwd = new THREE.Vector3();
        camera.getWorldDirection(fwd);
        if (!flyMode) fwd.y = 0;
        fwd.normalize();
        const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
        const speed = 10 * dt;
        rig.position.addScaledVector(fwd, -yAxis * speed);
        rig.position.addScaledVector(right, xAxis * speed);
      }
    } else if (src.handedness === 'right') {
      if (Math.abs(xAxis) > 0.65 && Math.abs(prevSnap) <= 0.65) {
        rig.rotation.y -= Math.sign(xAxis) * (Math.PI / 6);
      }
      prevSnap = xAxis;
      const bPressed = !!(gp.buttons[5] && gp.buttons[5].pressed);
      if (bPressed && !prevB) {
        const nextIdx = (SPOT_KEYS.indexOf(currentSpot) + 1) % SPOT_KEYS.length;
        goToSpot(SPOT_KEYS[nextIdx]);
      }
      prevB = bPressed;
      const aPressed = !!(gp.buttons[4] && gp.buttons[4].pressed);
      if (aPressed && !prevA) {
        applyLightMode(lightIdx + 1);
      }
      prevA = aPressed;
    }
  }
}

// ---------------------------------------------------------------------------
// 13. INITIALIZATION & ANIMATION LOOP
// ---------------------------------------------------------------------------
const params = new URLSearchParams(window.location.search);
const initialSpot = params.get('spot') || 'jones-point';
const initialLight = params.get('light');
if (initialLight === 'dusk') applyLightMode(1);
else if (initialLight === 'night') applyLightMode(2);
else applyLightMode(0);

goToSpot(initialSpot);
statusEl.textContent = '';

let lastViewW = 0;
let lastViewH = 0;
function viewportSize() {
  const vv = window.visualViewport;
  return {
    w: Math.max(1, Math.round(vv ? vv.width : window.innerWidth)),
    h: Math.max(1, Math.round(vv ? vv.height : window.innerHeight)),
  };
}
function resizeRenderer() {
  const { w, h } = viewportSize();
  if (w === lastViewW && h === lastViewH) return;
  lastViewW = w;
  lastViewH = h;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MOBILE ? 1.5 : 2));
  renderer.setSize(w, h, false);
  if (currentSpot === 'diamond') goToSpot('diamond');
}
let resizeTimer = 0;
function scheduleResize() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resizeRenderer, 80);
}
resizeRenderer();
window.addEventListener('resize', scheduleResize);
window.addEventListener('orientationchange', scheduleResize);
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', scheduleResize);
}

const clock = new THREE.Clock();
const _fwd = new THREE.Vector3(), _right = new THREE.Vector3();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // Animate waving flags
  for (let i = 0; i < animatedFlags.length; i++) {
    const f = animatedFlags[i];
    f.mesh.rotation.y = Math.sin(t * 2.4 + f.phase) * 0.14;
  }

  // Animate South & North fountain plumes
  for (let i = 0; i < fountainDrops.length; i++) {
    const d = fountainDrops[i];
    const p = (t * 0.85 + d.phase) % 1;
    const r = d.radius * p;
    d.mesh.position.set(
      Math.cos(d.angle) * r,
      2.4 + Math.sin(p * Math.PI) * 2.8,
      Math.sin(d.angle) * r
    );
  }

  // Subtle Oval Office fireplace flicker
  ovalFireLight.intensity = 1.65 + Math.sin(t * 9.5) * 0.22 + Math.cos(t * 14.3) * 0.12;

  if (jonesPoint && jonesPoint.userData.tick) jonesPoint.userData.tick(t);

  if (renderer.xr.isPresenting) {
    updateXR(dt);
  } else {
    if (flyMode) {
      // Fly: look direction from drag; keyboard + on-screen stick move; Space/E/▲ up, Shift/Q/▼ down
      camera.rotation.set(flyPitch, flyYaw, 0, 'YXZ');
      camera.updateMatrixWorld(true);
      camera.getWorldDirection(_fwd);
      const flat = _fwd.clone(); flat.y = 0;
      if (flat.lengthSq() < 0.0001) flat.set(0, 0, -1);
      flat.normalize();
      _right.crossVectors(flat, new THREE.Vector3(0, 1, 0)).normalize();
      const fast = flyTouch.fast;
      const sp = (fast ? 70 : 26) * dt;
      let mz = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - flyJoy.y;
      let mx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + flyJoy.x;
      const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
      const vy = (keys.has('KeyE') || keys.has('Space') || flyTouch.up ? 1 : 0) - (keys.has('KeyQ') || keys.has('ShiftLeft') || keys.has('ShiftRight') || flyTouch.down ? 1 : 0);
      // forward follows where you look (including up/down pitch) so flying toward a landmark feels natural
      camera.position.addScaledVector(_fwd, mz * sp);
      camera.position.addScaledVector(_right, mx * sp);
      camera.position.y += vy * (fast ? 40 : 16) * dt;
      if (camera.position.y < 1.2) camera.position.y = 1.2;
      if (camera.position.y > 80000) camera.position.y = 80000;
    } else {
      // Desktop WASD / Arrow walk
      const moveSpeed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 32 : 14) * dt;
      let moved = false;
      camera.getWorldDirection(_fwd);
      _fwd.y = 0;
      if (_fwd.lengthSq() > 0.0001) _fwd.normalize();
      _right.crossVectors(_fwd, camera.up).normalize();

      const delta = new THREE.Vector3();
      if (keys.has('KeyW') || keys.has('ArrowUp')) { delta.addScaledVector(_fwd, moveSpeed); moved = true; }
      if (keys.has('KeyS') || keys.has('ArrowDown')) { delta.addScaledVector(_fwd, -moveSpeed); moved = true; }
      if (keys.has('KeyD') || keys.has('ArrowRight')) { delta.addScaledVector(_right, moveSpeed); moved = true; }
      if (keys.has('KeyA') || keys.has('ArrowLeft')) { delta.addScaledVector(_right, -moveSpeed); moved = true; }

      if (moved) {
        camera.position.add(delta);
        controls.target.add(delta);
        if (camera.position.y < 1.35) camera.position.y = 1.35;
      }
      controls.update();
    }
  }

  if (satelliteDetail && !renderer.xr.isPresenting) {
    const cam = camera.getWorldPosition(new THREE.Vector3());
    satelliteDetail(cam.x, cam.z, cam.y);
  }

  updateAerialLabels();
  renderer.render(scene, camera);
});

// Expose simple debug handle for automated verification
window.__DC_VR__ = { goToSpot, applyLightMode, setFlyMode, isFlying: () => flyMode, camPos: () => camera.getWorldPosition(new THREE.Vector3()).toArray(), camDir: () => camera.getWorldDirection(new THREE.Vector3()).toArray(), rigPos: () => rig.position.toArray(), SPOTS, markerCount: diamondData.markers.length, markers: diamondData.markers, setCam: (p, t) => { camera.position.set(p[0], p[1], p[2]); controls.target.set(t[0], t[1], t[2]); controls.update(); } };
