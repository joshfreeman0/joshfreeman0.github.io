import * as THREE from 'three';
import { OrbitControls } from '../../vr/lib/OrbitControls.js';

const PARTS = {
  living: {
    title: 'Living quarters',
    body: 'Buried cylindrical tanks for the crew. Project Horizon used 10-foot by 20-foot metal cylinders as the basic building block, covered with lunar soil for insulation and protection.',
  },
  dining: {
    title: 'Dining and recreation',
    body: 'The Army summary lists dining and recreation space among the outpost rooms. In this model those rooms sit in buried cylinders next to the living quarters.',
  },
  hospital: {
    title: 'Hospital',
    body: 'A hospital area was part of the Horizon outpost plan, so a small crew could treat illness or injury without an immediate return to Earth.',
  },
  signals: {
    title: 'Signals and communications',
    body: 'The study included a signals and communications section. Horizon also planned the outpost as a communications relay and a place for moon-based observation.',
  },
  storage: {
    title: 'Storage',
    body: 'Several storage facilities held bulk supplies and life essentials. Empty cargo and propellant containers were to be reused for storage.',
  },
  biolab: {
    title: 'Bio-science laboratory',
    body: 'After construction, the original camp quarters were to become a bio-science laboratory. Alpha shows that lab as one of the two science labs.',
  },
  physlab: {
    title: 'Physics-science laboratory',
    body: 'The completed Horizon outpost converted camp quarters into bio-science and physics-science laboratories. This is the second lab.',
  },
  power: {
    title: 'Nuclear power',
    body: 'Reactors sat in pits for shielding. The construction camp used two; the completed outpost added two more. A later Army history describes four nuclear reactors.',
  },
  antenna: {
    title: 'Earth communications antenna',
    body: 'A lightweight parabolic antenna near the main quarters was to provide communications with Earth.',
  },
  landing: {
    title: 'Landing area',
    body: 'Cargo and crew would arrive in lunar landing vehicles. The study planned periodic cargo landings for food, water, and other supplies.',
  },
  airlock: {
    title: 'Surface airlock',
    body: 'Crew would leave the buried quarters through a surface hatch and airlock. The Horizon drawings show living quarters with access to the surface.',
  },
  perplexity: {
    title: 'Perplexity',
    body: 'Perplexity is an AI answer engine. This SI module is part of the Alpha concept only. It does not run Perplexity, and Perplexity does not endorse this page.',
    href: 'https://www.perplexity.ai/',
    linkLabel: 'Open perplexity.ai',
  },
  metaai: {
    title: 'Meta AI',
    body: 'Meta AI is Meta’s AI assistant. This SI module is part of the Alpha concept only. It does not run Meta AI, and Meta does not endorse this page.',
    href: 'https://www.meta.ai/',
    linkLabel: 'Open meta.ai',
  },
  claude: {
    title: 'Claude',
    body: 'Claude is an AI assistant made by Anthropic. This SI module is part of the Alpha concept only. It does not run Claude, and Anthropic does not endorse this page.',
    href: 'https://claude.ai',
    linkLabel: 'Open claude.ai',
  },
  gemini: {
    title: 'Gemini',
    body: 'Gemini is Google’s AI assistant. This SI module is part of the Alpha concept only. It does not run Gemini, and Google does not endorse this page.',
    href: 'https://gemini.google.com',
    linkLabel: 'Open gemini.google.com',
  },
  chatgpt: {
    title: 'ChatGPT',
    body: 'ChatGPT is an AI assistant made by OpenAI. This SI module is part of the Alpha concept only. It does not run ChatGPT, and OpenAI does not endorse this page.',
    href: 'https://chatgpt.com',
    linkLabel: 'Open chatgpt.com',
  },
  copilot: {
    title: 'Copilot',
    body: 'Microsoft Copilot is an AI assistant made by Microsoft. This SI module is part of the Alpha concept only. It does not run Copilot, and Microsoft does not endorse this page.',
    href: 'https://copilot.microsoft.com',
    linkLabel: 'Open copilot.microsoft.com',
  },
  notebook: {
    title: 'Gemini Notebook',
    body: 'Gemini Notebook, formerly NotebookLM, is Google’s research notebook tool. This SI module is part of the Alpha concept only. It does not run Gemini Notebook, and Google does not endorse this page.',
    href: 'https://notebook.google.com',
    linkLabel: 'Open notebook.google.com',
  },
  muse: {
    title: 'Muse',
    body: 'Muse is Meta’s personal AI agent. This SI module is part of the Alpha concept only. It does not run Muse, and Meta does not endorse this page.',
    href: 'https://muse.ai',
    linkLabel: 'Open muse.ai',
  },
  deepseek: {
    title: 'DeepSeek',
    body: 'DeepSeek is an AI assistant from DeepSeek. This SI module is part of the Alpha concept only. It does not run DeepSeek, and DeepSeek does not endorse this page.',
    href: 'https://chat.deepseek.com',
    linkLabel: 'Open chat.deepseek.com',
  },
};

const statusEl = document.getElementById('alpha-status');
const stage = document.getElementById('alpha-stage');
const titleEl = document.getElementById('part-title');
const bodyEl = document.getElementById('part-body');
const chipsEl = document.getElementById('part-chips');
const linkEl = document.getElementById('part-link');

if (!stage || !window.WebGLRenderingContext) {
  if (statusEl) statusEl.textContent = 'This browser cannot open the 3D view. The part list below still describes the base.';
} else {
  start();
}

function start() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070c);
  scene.fog = new THREE.Fog(0x05070c, 60, 140);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  camera.position.set(1.5, 20, 31);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power', alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stage.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0, 0.4, 6.2);
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minDistance = 8;
  controls.maxDistance = 52;
  controls.enablePan = false;

  scene.add(new THREE.HemisphereLight(0xc9d6ea, 0x3a342c, 0.85));
  const sun = new THREE.DirectionalLight(0xfff4de, 1.35);
  sun.position.set(18, 22, 8);
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0x6d7684, 0.25));

  const MAT = {
    soil: new THREE.MeshStandardMaterial({ color: 0x8b8680, roughness: 0.96 }),
    soilDark: new THREE.MeshStandardMaterial({ color: 0x6a6560, roughness: 0.98 }),
    mound: new THREE.MeshStandardMaterial({ color: 0x9a948c, roughness: 0.94 }),
    tank: new THREE.MeshStandardMaterial({ color: 0xc5c0b4, roughness: 0.45, metalness: 0.35 }),
    tankSel: new THREE.MeshStandardMaterial({ color: 0xd9b03c, roughness: 0.4, metalness: 0.25 }),
    hatch: new THREE.MeshStandardMaterial({ color: 0x4d5968, roughness: 0.5, metalness: 0.4 }),
    pad: new THREE.MeshStandardMaterial({ color: 0x5c6168, roughness: 0.85 }),
    lander: new THREE.MeshStandardMaterial({ color: 0xd8dde4, roughness: 0.4, metalness: 0.35 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xc59b27, roughness: 0.35, metalness: 0.55 }),
    pit: new THREE.MeshStandardMaterial({ color: 0x2c3138, roughness: 0.8 }),
    reactor: new THREE.MeshStandardMaterial({ color: 0x7a8b6a, roughness: 0.55, metalness: 0.2 }),
    dish: new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: 0.35, metalness: 0.45, side: THREE.DoubleSide }),
    ai: new THREE.MeshStandardMaterial({ color: 0x3d6f9a, roughness: 0.42, metalness: 0.28 }),
  };

  const pickables = [];
  const groups = {};

  function mark(mesh, id) {
    mesh.userData.partId = id;
    pickables.push(mesh);
    return mesh;
  }

  function addStars() {
    const geo = new THREE.BufferGeometry();
    const n = 280;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 70 + Math.random() * 20;
      const t = Math.random() * Math.PI * 2;
      const p = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(p) * Math.cos(t);
      pos[i * 3 + 1] = Math.abs(r * Math.cos(p)) * 0.7 + 4;
      pos[i * 3 + 2] = r * Math.sin(p) * Math.sin(t);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xf4f1ea, size: 0.18 })));
  }

  function addGround() {
    const ground = new THREE.Mesh(new THREE.CircleGeometry(34, 48), MAT.soil);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
    const craters = [
      [-12, -10, 2.4], [14, -8, 1.8], [-16, 8, 2.1], [10, 14, 1.5], [18, 4, 2.6], [-6, 16, 1.3],
    ];
    for (const [x, z, r] of craters) {
      const rim = new THREE.Mesh(new THREE.RingGeometry(r * 0.72, r, 20), MAT.soilDark);
      rim.rotation.x = -Math.PI / 2;
      rim.position.set(x, 0.02, z);
      scene.add(rim);
    }
  }

  function cylinderModule(id, x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY || 0;
    const mound = new THREE.Mesh(new THREE.SphereGeometry(2.15, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), MAT.mound);
    mound.scale.set(1.15, 0.42, 1.55);
    mound.position.y = 0.02;
    g.add(mound);
    const tank = mark(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 3.05, 16), MAT.tank.clone()), id);
    tank.rotation.z = Math.PI / 2;
    tank.position.y = 0.78;
    g.add(tank);
    const capL = mark(new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 8), MAT.tank.clone()), id);
    capL.position.set(-1.52, 0.78, 0);
    g.add(capL);
    const capR = capL.clone();
    capR.material = MAT.tank.clone();
    mark(capR, id);
    capR.position.x = 1.52;
    g.add(capR);
    const short = {
      living: 'Living', dining: 'Dining', hospital: 'Hospital', signals: 'Signals',
      storage: 'Storage', biolab: 'Bio lab', physlab: 'Physics lab',
    };
    if (short[id] && (!groups[id] || groups[id].length === 0)) g.add(makeLabel(short[id]));
    scene.add(g);
    groups[id] = groups[id] || [];
    groups[id].push(g);
    return g;
  }

  function addAirlock() {
    const g = new THREE.Group();
    g.position.set(-0.4, 0, 0.6);
    const shaft = mark(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 1.15, 12), MAT.hatch.clone()), 'airlock');
    shaft.position.y = 0.7;
    g.add(shaft);
    const lid = mark(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 12), MAT.gold.clone()), 'airlock');
    lid.position.y = 1.3;
    g.add(lid);
    const airLabel = makeLabel('Airlock');
    airLabel.position.set(0.9, 2.1, 0);
    g.add(airLabel);
    scene.add(g);
    groups.airlock = [g];
  }

  function addPower() {
    const spots = [[-9.5, -6.2], [-7.4, -7.4], [-9.8, -8.6], [-7.2, -5.2]];
    const g = new THREE.Group();
    for (const [x, z] of spots) {
      const pit = mark(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.35, 14), MAT.pit.clone()), 'power');
      pit.position.set(x, 0.12, z);
      g.add(pit);
      const core = mark(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.7, 12), MAT.reactor.clone()), 'power');
      core.position.set(x, 0.45, z);
      g.add(core);
    }
    const powerLabel = makeLabel('Power');
    powerLabel.position.set(-8.5, 1.8, -7.0);
    g.add(powerLabel);
    scene.add(g);
    groups.power = [g];
  }

  function addAntenna() {
    const g = new THREE.Group();
    g.position.set(3.6, 0, -4.8);
    const mast = mark(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 8), MAT.hatch.clone()), 'antenna');
    mast.position.y = 1.2;
    g.add(mast);
    const dish = mark(new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), MAT.dish.clone()), 'antenna');
    dish.rotation.x = Math.PI * 0.72;
    dish.position.set(0, 2.35, 0.15);
    g.add(dish);
    const antLabel = makeLabel('Antenna');
    antLabel.position.y = 3.3;
    g.add(antLabel);
    scene.add(g);
    groups.antenna = [g];
  }

  function makeLabel(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(16,21,29,0.82)';
    ctx.fillRect(8, 10, 304, 44);
    ctx.fillStyle = '#f4f1ea';
    ctx.font = text.length > 10 ? 'bold 22px sans-serif' : 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 160, 32);
    const tex = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sprite.scale.set(2.7, 0.62, 1);
    sprite.position.y = 2.05;
    return sprite;
  }

  function aiModule(id, x, z, label) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const pad = mark(new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.0, 0.14, 14), MAT.pad.clone()), id);
    pad.position.y = 0.07;
    g.add(pad);
    const body = mark(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.95, 1.2), MAT.ai.clone()), id);
    body.position.y = 0.62;
    g.add(body);
    const roof = mark(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 1.3), MAT.gold.clone()), id);
    roof.position.y = 1.14;
    g.add(roof);
    const tag = makeLabel(label);
    tag.position.y = 1.85;
    g.add(tag);
    scene.add(g);
    groups[id] = [g];
  }

  function addSiCluster() {
    const apps = [
      ['perplexity', 'Perplexity'],
      ['metaai', 'Meta AI'],
      ['claude', 'Claude'],
      ['gemini', 'Gemini'],
      ['chatgpt', 'ChatGPT'],
      ['copilot', 'Copilot'],
      ['notebook', 'Notebook'],
      ['muse', 'Muse'],
      ['deepseek', 'DeepSeek'],
    ];
    const originX = -2.7;
    const originZ = 13.1;
    const gap = 2.7;
    apps.forEach((app, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      aiModule(app[0], originX + col * gap, originZ + row * gap, app[1]);
    });
    const si = makeLabel('SI');
    si.position.set(originX + gap, 3.6, originZ - 1.7);
    scene.add(si);
  }

  function addLanding() {
    const g = new THREE.Group();
    g.position.set(7.1, 0, 5.4);
    const pad = mark(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.12, 24), MAT.pad.clone()), 'landing');
    pad.position.y = 0.06;
    g.add(pad);
    const body = mark(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.5, 10), MAT.lander.clone()), 'landing');
    body.position.y = 1.15;
    g.add(body);
    const cabin = mark(new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), MAT.lander.clone()), 'landing');
    cabin.position.y = 2.05;
    g.add(cabin);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const leg = mark(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6), MAT.hatch.clone()), 'landing');
      leg.position.set(Math.cos(a) * 0.85, 0.55, Math.sin(a) * 0.85);
      leg.rotation.z = Math.cos(a) * 0.35;
      leg.rotation.x = -Math.sin(a) * 0.35;
      g.add(leg);
    }
    const landLabel = makeLabel('Landing');
    landLabel.position.y = 3.1;
    g.add(landLabel);
    scene.add(g);
    groups.landing = [g];
  }

  addStars();
  addGround();
  cylinderModule('living', -2.4, 1.6, 0.15);
  cylinderModule('living', -2.1, 3.5, 0.15);
  cylinderModule('dining', 1.6, 2.4, -0.2);
  cylinderModule('hospital', 1.9, 4.5, -0.2);
  cylinderModule('signals', -5.4, 0.4, 0.9);
  cylinderModule('storage', 5.2, 0.2, 0.4);
  cylinderModule('storage', 5.5, 2.1, 0.4);
  cylinderModule('biolab', -6.2, 4.6, 0.1);
  cylinderModule('physlab', -3.6, 6.1, 0.1);
  addAirlock();
  addPower();
  addAntenna();
  addLanding();
  addSiCluster();

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let selected = null;
  let downX = 0;
  let downY = 0;

  function setSelected(id) {
    selected = id;
    scene.traverse((obj) => {
      if (!obj.isMesh || !obj.userData.partId) return;
      const on = obj.userData.partId === id;
      if (obj.material && obj.material.emissive) {
        obj.material.emissive = new THREE.Color(on ? 0x6a5310 : 0x000000);
        obj.material.emissiveIntensity = on ? 0.45 : 0;
      }
    });
    const part = PARTS[id];
    if (part) {
      titleEl.textContent = part.title;
      bodyEl.textContent = part.body;
      if (linkEl) {
        if (part.href) {
          linkEl.href = part.href;
          linkEl.textContent = part.linkLabel || 'Open official site';
          linkEl.classList.add('show');
        } else {
          linkEl.classList.remove('show');
          linkEl.removeAttribute('href');
        }
      }
    }
    chipsEl.querySelectorAll('button').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.id === id ? 'true' : 'false');
    });
  }

  function pick(ev) {
    const rect = renderer.domElement.getBoundingClientRect();
    const src = ev.changedTouches ? ev.changedTouches[0] : ev;
    pointer.x = ((src.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((src.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (hits[0] && hits[0].object.userData.partId) setSelected(hits[0].object.userData.partId);
  }

  renderer.domElement.addEventListener('pointerdown', (ev) => {
    downX = ev.clientX;
    downY = ev.clientY;
  });
  renderer.domElement.addEventListener('pointerup', (ev) => {
    const dx = ev.clientX - downX;
    const dy = ev.clientY - downY;
    if (dx * dx + dy * dy < 36) pick(ev);
  });

  Object.keys(PARTS).forEach((id) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.id = id;
    btn.textContent = PARTS[id].title;
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => setSelected(id));
    chipsEl.appendChild(btn);
  });

  function resize() {
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener('resize', resize);

  if (statusEl) statusEl.textContent = '';
  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });

  window.__MOON_BASE_ALPHA__ = { setSelected, camera };
}
