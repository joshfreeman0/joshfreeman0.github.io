import * as THREE from 'three';
import { OrbitControls } from '../../vr/lib/OrbitControls.js';
import { installAlwaysVrButton } from '../../vr/vr-button.js?v=vrbtn2';
import { buildJonesPointReconstruction } from '../dc-vr/expansion.js?v=jpcivic16';

const statusEl = document.getElementById('status');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc7eb);
scene.fog = new THREE.Fog(0xc5dcf0, 80, 14000);

const camera = new THREE.PerspectiveCamera(52, 1, 0.2, 20000);
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  logarithmicDepthBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;
document.body.appendChild(renderer.domElement);
renderer.xr.enabled = true;
installAlwaysVrButton(renderer);
hideVrButtonUnlessSupported();

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 2;
controls.maxDistance = 8000;

scene.add(new THREE.HemisphereLight(0xd9ecff, 0x5c734c, 0.95));
const sun = new THREE.DirectionalLight(0xfff7e6, 1.25);
sun.position.set(40, 80, 30);
scene.add(sun);

const MAT = {
  lawn: new THREE.MeshStandardMaterial({ color: 0x5d8a4a, roughness: 0.95 }),
  path: new THREE.MeshStandardMaterial({ color: 0xdad3c4, roughness: 0.9 }),
  granite: new THREE.MeshStandardMaterial({ color: 0xc8c5bc, roughness: 0.82 }),
  graniteDark: new THREE.MeshStandardMaterial({ color: 0x8f8e88, roughness: 0.86 }),
  marble: new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.55 }),
  whiteTrim: new THREE.MeshStandardMaterial({ color: 0xfaf8f2, roughness: 0.62 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.34, metalness: 0.7 }),
  slateRoof: new THREE.MeshStandardMaterial({ color: 0x2b333a, roughness: 0.7 }),
  windowGlass: new THREE.MeshStandardMaterial({ color: 0x22384f, roughness: 0.2 }),
  bark: new THREE.MeshStandardMaterial({ color: 0x553f2c, roughness: 0.95 }),
  foliage1: new THREE.MeshStandardMaterial({ color: 0x3b6e38, roughness: 0.88 }),
  boxwood: new THREE.MeshStandardMaterial({ color: 0x2f5e2e, roughness: 0.9 }),
  iron: new THREE.MeshStandardMaterial({ color: 0x1c2128, roughness: 0.45, metalness: 0.7 }),
  lampGlow: new THREE.MeshStandardMaterial({ color: 0xfff5d6, emissive: 0xffd78a, emissiveIntensity: 0.6 }),
  usFlag: new THREE.MeshStandardMaterial({ color: 0xb22234, side: THREE.DoubleSide }),
};

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return m;
}

function makeColumn(height, radius, material = MAT.whiteTrim) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.86, radius, height, 14), material);
  shaft.position.y = height / 2;
  g.add(shaft);
  return g;
}

function makePediment(width, height, depth, material = MAT.whiteTrim) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), material);
  mesh.position.z = -depth / 2;
  return mesh;
}

function makeFlagpole(x, y, z, poleH = 12) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, poleH, 8), MAT.whiteTrim);
  pole.position.set(x, y + poleH / 2, z);
  scene.add(pole);
}

function addLampPost(x, z) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.2, 8), MAT.iron);
  pole.position.set(x, 2.1, z);
  scene.add(pole);
}

function addFloodLight() {}

const jonesPoint = buildJonesPointReconstruction(
  THREE,
  scene,
  MAT,
  { box, makeColumn, makePediment, makeFlagpole, addLampPost, addFloodLight },
  { x: 0, z: 0 }
);
const jonesGround = new THREE.Mesh(new THREE.CircleGeometry(78, 40), MAT.lawn);
jonesGround.rotation.x = -Math.PI / 2;
jonesGround.position.y = 0.02;
jonesGround.name = 'jones-point-ground';
scene.add(jonesGround);

const DIAMOND_HALF = 420;
const diamond = new THREE.Group();
scene.add(diamond);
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
const diamondLabel = makeLabel('THE DIAMOND · 10 MILES A SIDE', 18, 3.4);
diamondLabel.position.set(0, 22, -DIAMOND_HALF);
diamond.add(diamondLabel);

const nation = new THREE.Group();
scene.add(nation);
const nationLabel = makeLabel('UNITED STATES', 220, 42);
nationLabel.position.set(-1500, 180, -200);
nation.add(nationLabel);
loadStateMap();

const views = {
  jones: { pos: [0.4, 7.4, -34], target: [0, 4.4, 0.2] },
  diamond: { pos: [40, 620, 520], target: [0, 0, -DIAMOND_HALF] },
  nation: { pos: [-1500, 3800, 2200], target: [-1500, 0, -200] },
};

function setView(name) {
  const view = views[name] || views.jones;
  camera.position.set(view.pos[0], view.pos[1], view.pos[2]);
  controls.target.set(view.target[0], view.target[1], view.target[2]);
  controls.update();
  diamond.visible = name !== 'jones';
  nation.visible = name === 'nation' || name === 'diamond';
  jonesPoint.visible = name === 'jones';
  jonesGround.visible = name === 'jones';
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
  g.fillStyle = '#e7efe3';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#14263f';
  g.font = '600 13px Georgia, serif';
  g.fillText('Cemetery fence line', 40, 38);
  g.strokeStyle = '#5c6b58';
  g.beginPath();
  g.moveTo(36, 46);
  g.lineTo(canvas.width - 36, 46);
  g.stroke();
  g.fillStyle = 'rgba(197,155,39,0.28)';
  g.fillRect(36, 58, canvas.width - 72, 54);
  g.fillStyle = '#14263f';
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

{
  const info = document.getElementById('info');
  const toggle = document.getElementById('info-toggle');
  if (window.innerWidth <= 700) info.classList.add('collapsed');
  if (toggle) toggle.addEventListener('click', () => info.classList.toggle('collapsed'));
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

function project(lon, lat) {
  return [(lon + 77.04) * 78, (38.79 - lat) * 92];
}

async function loadStateMap() {
  const data = await fetch('../masonry/data/us-states.json').then((r) => r.json());
  const fill = new THREE.MeshStandardMaterial({ color: 0xc4b48a, roughness: 0.94, side: THREE.DoubleSide });
  const edge = new THREE.LineBasicMaterial({ color: 0x14263f });
  for (const state of data.features) {
    if (state.name === 'Alaska' || state.name === 'Hawaii') continue;
    for (const ring of state.rings) {
      const pts = ring.map(([lon, lat]) => project(lon, lat));
      if (pts.length < 3) continue;
      const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
      const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), fill);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 1.6;
      nation.add(mesh);
      const line = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x, 2.2, z))),
        edge
      );
      nation.add(line);
    }
  }
}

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
  if (jonesPoint.userData.tick) jonesPoint.userData.tick(t);
  controls.update();
  diamondLabel.lookAt(camera.position);
  nationLabel.lookAt(camera.position);
  renderer.render(scene, camera);
});

window.__US_VR__ = { setView, camera };
