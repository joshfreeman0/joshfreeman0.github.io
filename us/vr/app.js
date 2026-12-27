import * as THREE from 'three';
import { OrbitControls } from '../../vr/lib/OrbitControls.js';
import { VRButton } from '../../vr/lib/VRButton.js';

const statusEl = document.getElementById('status');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc7eb);
scene.fog = new THREE.Fog(0xc5dcf0, 400, 12000);

const camera = new THREE.PerspectiveCamera(58, 1, 0.8, 16000);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));
renderer.xr.enabled = true;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 2;
controls.maxDistance = 7000;

scene.add(new THREE.HemisphereLight(0xd9ecff, 0x5c734c, 0.9));
const sun = new THREE.DirectionalLight(0xfff7e6, 1.15);
sun.position.set(40, 80, 30);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(12000, 12000),
  new THREE.MeshStandardMaterial({ color: 0x3d7ea6, roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.2;
scene.add(ground);

const land = new THREE.Mesh(
  new THREE.PlaneGeometry(2800, 2800),
  new THREE.MeshStandardMaterial({ color: 0x6f8f62, roughness: 0.95 })
);
land.rotation.x = -Math.PI / 2;
land.position.set(0, 0, -700);
scene.add(land);

// Jones Point south boundary marker. One local unit is one meter.
const marker = new THREE.Group();
scene.add(marker);
const base = new THREE.Mesh(
  new THREE.CylinderGeometry(1.6, 1.8, 0.4, 12),
  new THREE.MeshStandardMaterial({ color: 0xcfc6b4, roughness: 0.7 })
);
base.position.y = 0.2;
marker.add(base);
const shaft = new THREE.Mesh(
  new THREE.CylinderGeometry(0.38, 0.52, 2.4, 4),
  new THREE.MeshStandardMaterial({ color: 0xe8e3d7, roughness: 0.55 })
);
shaft.rotation.y = Math.PI / 4;
shaft.position.y = 1.6;
marker.add(shaft);
const cap = new THREE.Mesh(
  new THREE.ConeGeometry(0.42, 0.7, 4),
  new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.4 })
);
cap.rotation.y = Math.PI / 4;
cap.position.y = 3.15;
marker.add(cap);

const plaque = makeLabel('JONES POINT · 1791', 3.6, 0.95);
plaque.position.set(0, 4.15, 0);
marker.add(plaque);

// The Diamond: 10 miles on each side. Jones Point is the south corner.
// The figure uses a reduced starter scale so a phone can pull back from the
// marker and still see the whole Diamond.
const DIAMOND_HALF = 420;
const diamond = new THREE.Group();
scene.add(diamond);
const diamondFill = flatPolygon([
  [0, 0],
  [DIAMOND_HALF, -DIAMOND_HALF],
  [0, -DIAMOND_HALF * 2],
  [-DIAMOND_HALF, -DIAMOND_HALF],
], 0x7ea36a, 0.35);
diamond.add(diamondFill);
const diamondEdge = new THREE.LineLoop(
  new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 1.2, 0),
    new THREE.Vector3(DIAMOND_HALF, 1.2, -DIAMOND_HALF),
    new THREE.Vector3(0, 1.2, -DIAMOND_HALF * 2),
    new THREE.Vector3(-DIAMOND_HALF, 1.2, -DIAMOND_HALF),
  ]),
  new THREE.LineBasicMaterial({ color: 0xd4af37 })
);
diamond.add(diamondEdge);
const diamondLabel = makeLabel('THE DIAMOND · 10 MILES A SIDE', 16, 3.2);
diamondLabel.position.set(0, 18, -DIAMOND_HALF);
diamond.add(diamondLabel);

// Wider United States, drawn as a light outline map west and north of Jones Point.
const nation = new THREE.Group();
nation.position.set(-200, 0, -200);
scene.add(nation);
nation.add(flatPolygon(contiguousOutline(), 0xc4b48a, 2.4));
const nationEdge = new THREE.LineLoop(
  new THREE.BufferGeometry().setFromPoints(contiguousOutline().map(([x, z]) => new THREE.Vector3(x, 3.2, z))),
  new THREE.LineBasicMaterial({ color: 0x14263f })
);
nation.add(nationEdge);
const nationLabel = makeLabel('UNITED STATES', 220, 42);
nationLabel.position.set(-520, 90, -180);
nation.add(nationLabel);

const views = {
  jones: { pos: [8, 4.2, 11], target: [0, 1.8, 0] },
  diamond: { pos: [260, 280, 180], target: [0, 0, -DIAMOND_HALF] },
  nation: { pos: [-680, 2600, 1100], target: [-680, 0, -280] },
};

function setView(name) {
  const view = views[name] || views.jones;
  camera.position.set(view.pos[0], view.pos[1], view.pos[2]);
  controls.target.set(view.target[0], view.target[1], view.target[2]);
  controls.update();
  document.querySelectorAll('#hud button[data-view]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === name);
  });
}

document.querySelectorAll('#hud button[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => setView(btn.dataset.view));
});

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
  g.font = 'bold 34px Georgia, serif';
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
  // Light starter outline of the contiguous United States, in map units.
  // Jones Point sits near the eastern shore of this figure.
  return [
    [540, -40], [500, -180], [430, -260], [470, -340], [390, -300],
    [300, -220], [220, -280], [80, -250], [-40, -300], [-160, -280],
    [-280, -340], [-420, -300], [-560, -250], [-700, -280], [-860, -240],
    [-1020, -180], [-1160, -80], [-1240, 40], [-1280, 180], [-1220, 300],
    [-1100, 360], [-960, 390], [-800, 370], [-640, 400], [-480, 380],
    [-320, 410], [-160, 390], [-20, 360], [120, 330], [260, 280],
    [380, 200], [470, 80],
  ];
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
resize();
window.addEventListener('resize', resize);
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);

setView('jones');
statusEl.textContent = '';

renderer.setAnimationLoop(() => {
  controls.update();
  marker.children.forEach((child) => {
    if (child.material && child.material.map) child.lookAt(camera.position);
  });
  diamondLabel.lookAt(camera.position);
  nationLabel.lookAt(camera.position);
  renderer.render(scene, camera);
});

window.__US_VR__ = { setView, camera };
