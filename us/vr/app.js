import * as THREE from 'three';
import { OrbitControls } from '../../vr/lib/OrbitControls.js';
import { installAlwaysVrButton } from '../../vr/vr-button.js?v=vrbtn2';

const statusEl = document.getElementById('status');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc7eb);
scene.fog = new THREE.Fog(0xc5dcf0, 500, 14000);

const camera = new THREE.PerspectiveCamera(58, 1, 0.4, 20000);
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: 'low-power',
  logarithmicDepthBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;
document.body.appendChild(renderer.domElement);
renderer.xr.enabled = true;
installAlwaysVrButton(renderer);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 2;
controls.maxDistance = 8000;

scene.add(new THREE.HemisphereLight(0xd9ecff, 0x5c734c, 0.95));
const sun = new THREE.DirectionalLight(0xfff7e6, 1.2);
sun.position.set(40, 80, 30);
scene.add(sun);

const lawn = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 110),
  new THREE.MeshStandardMaterial({ color: 0x5d8a4a, roughness: 0.95 })
);
lawn.rotation.x = -Math.PI / 2;
lawn.position.set(0, 0, -36);
scene.add(lawn);

const mud = new THREE.Mesh(
  new THREE.PlaneGeometry(96, 10),
  new THREE.MeshStandardMaterial({ color: 0x8d7a5c, roughness: 0.96 })
);
mud.rotation.x = -Math.PI / 2;
mud.position.set(2, 0.04, 16.6);
scene.add(mud);

const riverTex = makeRiverTexture();
const waterGeo = new THREE.PlaneGeometry(420, 280, 28, 20);
waterGeo.rotateX(-Math.PI / 2);
const waterPos = waterGeo.attributes.position;
const waterBase = waterPos.array.slice();
const water = new THREE.Mesh(
  waterGeo,
  new THREE.MeshBasicMaterial({
    map: riverTex,
    color: 0x8a8a74,
  })
);
water.position.set(30, 0.12, 160);
scene.add(water);

const clapboard = new THREE.MeshStandardMaterial({ color: 0xf8f8f4, roughness: 0.78 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0x2b333a, roughness: 0.7 });
const brickMat = new THREE.MeshStandardMaterial({ color: 0x8b3a2e, roughness: 0.88 });
const shutterMat = new THREE.MeshStandardMaterial({ color: 0x1b3248, roughness: 0.72 });
const ironMat = new THREE.MeshStandardMaterial({ color: 0x1a1d20, roughness: 0.45, metalness: 0.55 });
const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb9a68a, roughness: 0.92 });
const markerMat = new THREE.MeshStandardMaterial({ color: 0xe8e3d7, roughness: 0.5 });
const graniteMat = new THREE.MeshStandardMaterial({ color: 0xc8c5bc, roughness: 0.82 });
const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfaf8f2, roughness: 0.62 });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.34, metalness: 0.7 });
const driftMat = new THREE.MeshStandardMaterial({ color: 0x8a8174, roughness: 0.94 });
const grassMat = new THREE.MeshStandardMaterial({ color: 0x4f8a3c, roughness: 0.9 });
const pathMat = new THREE.MeshStandardMaterial({ color: 0xdad3c4, roughness: 0.9 });
const terraceMat = new THREE.MeshStandardMaterial({ color: 0xcfc8b8, roughness: 0.86 });

function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  scene.add(m);
  return m;
}

box(7.2, 0.14, 42, pathMat, 0, 0.08, -26);
box(26, 0.14, 7.2, pathMat, 0, 0.08, -8);
box(32, 0.26, 24, terraceMat, 0, 0.14, -1.1);

const pav = new THREE.Group();
scene.add(pav);
pav.add(meshBox(9.4, 0.36, 9.4, graniteMat, 0, 0.46, 0));
pav.add(meshBox(8.6, 0.12, 8.6, whiteMat, 0, 0.7, 0));
for (const [cx, cz] of [
  [-3.5, -3.5], [0, -3.5], [3.5, -3.5],
  [-3.5, 3.5], [0, 3.5], [3.5, 3.5],
  [-3.5, 0], [3.5, 0],
]) {
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.2, 12), whiteMat);
  col.position.set(cx, 3.36, cz);
  pav.add(col);
}
pav.add(meshBox(8.6, 0.4, 8.6, whiteMat, 0, 6.16, 0));
const pavRoof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 1.8, 4), roofMat);
pavRoof.rotation.y = Math.PI / 4;
pavRoof.position.set(0, 7.26, 0);
pav.add(pavRoof);
const pavilionLabel = makeLabel('SOUTH CORNER OF THE DIAMOND · 1791', 6.4, 0.85);
pavilionLabel.position.set(0, 6.16, -4.45);
pav.add(pavilionLabel);

const marker = new THREE.Group();
marker.position.set(0, 0.76, 0);
pav.add(marker);
marker.add(meshBox(2.2, 0.28, 2.2, graniteMat, 0, 0.14, 0));
marker.add(meshBox(1.7, 0.3, 1.7, graniteMat, 0, 0.42, 0));
marker.add(meshBox(1.22, 2.45, 1.22, markerMat, 0, 1.78, 0));
marker.add(meshBox(1.36, 0.14, 1.36, goldMat, 0, 3.08, 0));
const markerCap = new THREE.Mesh(new THREE.ConeGeometry(0.74, 0.68, 4), goldMat);
markerCap.rotation.y = Math.PI / 4;
markerCap.position.y = 3.48;
marker.add(markerCap);
const plaque = makeLabel('SOUTH CORNER · THE DIAMOND · 1791', 3.8, 0.78);
plaque.position.set(0, 2.05, 0.7);
marker.add(plaque);

const second = new THREE.Group();
second.position.set(-12.2, 0.26, 1.5);
scene.add(second);
second.add(meshBox(2.3, 0.26, 2.3, graniteMat, 0, 0.13, 0));
const secondShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.82, 10), stoneMat);
secondShaft.position.y = 1.05;
second.add(secondShaft);
const secondTop = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), stoneMat);
secondTop.scale.set(1, 0.72, 1);
secondTop.position.y = 1.5;
second.add(secondTop);
const secondPlaque = makeLabel('1794 REPLACEMENT CORNERSTONE', 4.4, 0.78);
secondPlaque.position.set(0, 2.15, 0);
second.add(secondPlaque);

const surveyCanvas = document.createElement('canvas');
surveyCanvas.width = 512;
surveyCanvas.height = 288;
{
  const sg = surveyCanvas.getContext('2d');
  sg.fillStyle = '#e7efe3';
  sg.fillRect(0, 0, 512, 288);
  sg.fillStyle = '#14263f';
  sg.fillRect(0, 0, 512, 46);
  sg.fillStyle = '#f7f2e4';
  sg.font = 'bold 22px Georgia, serif';
  sg.textAlign = 'center';
  sg.fillText('PROPOSED RADAR SURVEY', 256, 30);
  sg.strokeStyle = '#5c6b58';
  sg.lineWidth = 4;
  sg.beginPath();
  sg.moveTo(48, 92);
  sg.lineTo(464, 92);
  sg.stroke();
  sg.fillStyle = 'rgba(197,155,39,0.3)';
  sg.fillRect(48, 108, 416, 78);
  sg.fillStyle = '#14263f';
  sg.font = '16px Georgia, serif';
  sg.fillText('Fence line · proposal only', 256, 230);
}
const surveyTex = new THREE.CanvasTexture(surveyCanvas);
surveyTex.colorSpace = THREE.SRGBColorSpace;
const surveyFace = new THREE.Mesh(
  new THREE.PlaneGeometry(2.5, 1.4),
  new THREE.MeshBasicMaterial({ map: surveyTex })
);
surveyFace.position.set(-12.2, 1.55, -3.2);
surveyFace.rotation.y = Math.PI;
scene.add(surveyFace);
box(0.12, 1.7, 0.12, graniteMat, -13.35, 0.85, -3.2);
box(0.12, 1.7, 0.12, graniteMat, -11.05, 0.85, -3.2);

const house = new THREE.Group();
house.position.set(11, 0, -50);
scene.add(house);
house.add(meshBox(11.8, 5.5, 8.0, clapboard, 0, 2.85, 0));
const roof = meshBox(12.4, 0.35, 8.6, roofMat, 0, 5.75, 0);
roof.rotation.x = 0.08;
house.add(roof);
house.add(meshBox(0.8, 2.4, 0.8, brickMat, -5.4, 6.6, 0));
house.add(meshBox(0.8, 2.4, 0.8, brickMat, 5.4, 6.6, 0));
house.add(meshBox(1.5, 1.3, 1.5, new THREE.MeshStandardMaterial({
  color: 0xfff4d0, emissive: 0xffd27a, emissiveIntensity: 1.2, roughness: 0.15,
}), 0, 7.15, 0));
house.add(meshBox(1.8, 0.16, 1.8, ironMat, 0, 7.88, 0));
for (const wx of [-3.6, 3.6]) {
  house.add(meshBox(1.1, 1.7, 0.08, shutterMat, wx, 3.1, 4.05));
}

for (let i = 0; i < 10; i++) {
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.4 + (i % 3) * 0.4, 7), driftMat);
  log.rotation.z = Math.PI / 2;
  log.rotation.y = (i % 5) * 0.3 - 0.4;
  log.position.set(-24 + i * 5.2, 0.22, 16.8 + (i % 2) * 0.8);
  scene.add(log);
}
for (let i = 0; i < 12; i++) {
  const gx = -30 + i * 5.4;
  if (Math.abs(gx) < 8) continue;
  const bush = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), grassMat);
  bush.scale.set(1.1, 0.7, 1);
  bush.position.set(gx, 0.5, 13.9);
  scene.add(bush);
}
for (let i = 0; i < 16; i++) {
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.1, 5), grassMat);
  blade.position.set(-28 + i * 3.6, 0.55, 18.8);
  scene.add(blade);
}

const harbor = new THREE.Group();
harbor.position.set(150, 0, 230);
scene.add(harbor);
const harborMat = new THREE.MeshStandardMaterial({ color: 0xc5c0b4, roughness: 0.7 });
[[-30, 12, 16], [-8, 16, 18], [16, 20, 16], [38, 11, 14], [56, 15, 18]].forEach(([x, h, w], i) => {
  harbor.add(meshBox(w, h, 14, harborMat, x, h / 2, (i % 2) * 5));
});

// The Diamond: 10 miles on each side. Jones Point is the south corner.
// Starter scale keeps the figure readable on a phone.
const DIAMOND_HALF = 420;
const diamond = new THREE.Group();
scene.add(diamond);
const diamondFill = flatPolygon([
  [0, 0],
  [DIAMOND_HALF, -DIAMOND_HALF],
  [0, -DIAMOND_HALF * 2],
  [-DIAMOND_HALF, -DIAMOND_HALF],
], 0x7ea36a, 0.4);
diamond.add(diamondFill);
const diamondEdge = new THREE.LineLoop(
  new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 2.4, 0),
    new THREE.Vector3(DIAMOND_HALF, 2.4, -DIAMOND_HALF),
    new THREE.Vector3(0, 2.4, -DIAMOND_HALF * 2),
    new THREE.Vector3(-DIAMOND_HALF, 2.4, -DIAMOND_HALF),
  ]),
  new THREE.LineBasicMaterial({ color: 0xd4af37 })
);
diamond.add(diamondEdge);
for (const [x, z] of [[0, 0], [DIAMOND_HALF, -DIAMOND_HALF], [0, -DIAMOND_HALF * 2], [-DIAMOND_HALF, -DIAMOND_HALF]]) {
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(18, 3.2, 18),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.4, metalness: 0.35, emissive: 0x6a5010, emissiveIntensity: 0.25 })
  );
  curb.position.set(x, 1.6, z);
  diamond.add(curb);
}
const diamondLabel = makeLabel('THE DIAMOND · 10 MILES A SIDE', 18, 3.4);
diamondLabel.position.set(0, 22, -DIAMOND_HALF);
diamond.add(diamondLabel);

// Contiguous United States, with the Diamond on the mid-Atlantic shore.
const nation = new THREE.Group();
scene.add(nation);
const outline = contiguousOutline();
nation.add(flatPolygon(outline, 0xc4b48a, 1.6));
const nationEdge = new THREE.LineLoop(
  new THREE.BufferGeometry().setFromPoints(outline.map(([x, z]) => new THREE.Vector3(x, 2.4, z))),
  new THREE.LineBasicMaterial({ color: 0x14263f })
);
nation.add(nationEdge);
const nationLabel = makeLabel('UNITED STATES', 220, 42);
nationLabel.position.set(-1500, 180, -200);
nation.add(nationLabel);

const views = {
  jones: { pos: [-11, 7.2, -66], target: [2.0, 3.2, 8] },
  diamond: { pos: [40, 620, 520], target: [0, 0, -DIAMOND_HALF] },
  nation: { pos: [-900, 5200, 2800], target: [-1400, 0, -200] },
};

function setView(name) {
  const view = views[name] || views.jones;
  camera.position.set(view.pos[0], view.pos[1], view.pos[2]);
  controls.target.set(view.target[0], view.target[1], view.target[2]);
  controls.update();
  const showMap = name !== 'jones';
  diamond.visible = showMap;
  nation.visible = name === 'nation' || name === 'diamond';
  document.querySelectorAll('#hud button[data-view]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === name);
  });
}

document.querySelectorAll('#hud button[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => setView(btn.dataset.view));
});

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
    radarBtn.classList.toggle('active', open);
  }
  if (radarBtn) radarBtn.addEventListener('click', () => setRadarOpen(radar.hidden));
  if (radarClose) radarClose.addEventListener('click', () => setRadarOpen(false));
}

function meshBox(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

function makeRiverTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  g.fillStyle = '#6f7568';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 80; i++) {
    const y = (i * 19) % 256;
    g.strokeStyle = i % 2 ? 'rgba(154,148,122,0.28)' : 'rgba(78,86,72,0.32)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin((x + i * 9) * 0.08) * 3);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLabel(text, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = 'rgba(20,38,63,0.88)';
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#d4af37';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 496, 112);
  g.fillStyle = '#f7f4ec';
  g.font = 'bold 32px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
}

function flatPolygon(points, color, y) {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshStandardMaterial({ color, roughness: 0.94, side: THREE.DoubleSide })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}

function contiguousOutline() {
  // Contiguous United States in starter map units. Jones Point is the origin
  // on the mid-Atlantic shore; +X is east and +Z is south.
  const lon0 = -77.04;
  const lat0 = 38.79;
  const pts = [
    [-67.0, 44.8], [-70.0, 43.5], [-70.8, 42.0], [-74.0, 40.5], [-75.2, 39.0],
    [-76.0, 37.2], [-75.6, 35.2], [-76.5, 34.6], [-78.0, 33.8], [-79.5, 32.8],
    [-81.0, 31.2], [-81.4, 30.4], [-81.1, 25.2], [-80.2, 25.2], [-80.6, 27.8],
    [-82.6, 28.8], [-82.8, 27.8], [-84.0, 30.0], [-85.0, 29.7], [-87.5, 30.3],
    [-89.0, 29.2], [-90.1, 29.1], [-91.5, 29.5], [-93.8, 29.7], [-97.0, 27.8],
    [-97.4, 26.0], [-99.2, 26.4], [-101.4, 29.8], [-103.0, 29.0], [-104.5, 29.6],
    [-106.5, 31.8], [-108.2, 31.3], [-111.0, 31.3], [-114.7, 32.7], [-117.1, 32.5],
    [-118.5, 34.0], [-120.6, 34.6], [-122.4, 37.8], [-124.2, 40.4], [-124.4, 43.3],
    [-124.0, 46.2], [-124.7, 48.4], [-123.0, 48.2], [-122.7, 49.0], [-117.0, 49.0],
    [-110.0, 49.0], [-104.0, 49.0], [-97.2, 49.0], [-95.2, 49.0], [-94.7, 48.7],
    [-89.5, 48.0], [-88.0, 48.2], [-84.8, 46.8], [-84.5, 46.5], [-82.5, 45.3],
    [-82.4, 43.0], [-83.1, 42.3], [-82.5, 41.7], [-79.0, 43.3], [-76.5, 43.6],
    [-76.0, 44.0], [-74.7, 45.0], [-71.5, 45.0], [-69.2, 47.4], [-67.8, 47.1],
  ];
  return pts.map(([lon, lat]) => [(lon - lon0) * 78, (lat0 - lat) * 92]);
}

let lastW = 0;
let lastH = 0;
function resize() {
  const vv = window.visualViewport;
  const w = Math.max(1, Math.round(vv ? vv.width : window.innerWidth));
  const h = Math.max(1, Math.round(vv ? vv.height : window.innerHeight));
  if (w === lastW && h === lastH) return;
  lastW = w;
  lastH = h;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
let resizeTimer = 0;
function scheduleResize() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resize, 80);
}
resize();
window.addEventListener('resize', scheduleResize);
if (window.visualViewport) window.visualViewport.addEventListener('resize', scheduleResize);

setView('jones');
statusEl.textContent = '';

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  riverTex.offset.x = (t * 0.018) % 1;
  riverTex.offset.y = (t * 0.012) % 1;
  for (let i = 0; i < waterPos.count; i++) {
    const x = waterBase[i * 3];
    const z = waterBase[i * 3 + 2];
    waterPos.array[i * 3 + 1] = Math.sin(x * 0.11 + t * 1.7) * 0.08 + Math.sin(z * 0.16 + t * 1.35) * 0.06;
  }
  waterPos.needsUpdate = true;
  controls.update();
  plaque.lookAt(camera.position);
  pavilionLabel.lookAt(camera.position);
  secondPlaque.lookAt(camera.position);
  diamondLabel.lookAt(camera.position);
  nationLabel.lookAt(camera.position);
  renderer.render(scene, camera);
});

window.__US_VR__ = { setView, camera };
