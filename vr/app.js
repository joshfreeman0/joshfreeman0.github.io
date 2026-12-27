import * as THREE from 'three';
import { OrbitControls } from './lib/OrbitControls.js';
import { VRButton } from './lib/VRButton.js';
import { installAlwaysVrButton } from './vr-button.js?v=vrbtn3';
import { createRealismEnvironment, createRealisticWaterMaterial, createOrganicConiferGeometry, createOrganicBroadleafGeometry, createTreeMaterials, enablePbrShadows } from './pbr-realism.js?v=real1';
import { buildWorldMap } from './world-map.js?v=ksiaz1';
import { updateFloatingLabels } from './realism-round2.js?v=realpub2';
import { buildPalacesShowcase, PALACE_SPOTS, resolvePalaceSpot } from './palaces.js?v=imp1';

const $ = (id) => document.getElementById(id);
const loadBar = () => $('loadBar');
let loadPct = 8;
const setProgress = (pct, label) => {
  loadPct = Math.max(loadPct, Math.min(100, pct));
  const bar = loadBar();
  if (bar) bar.style.width = loadPct + '%';
  if (label) status(label);
};
const status = (t) => {
  const s = $('status');
  if (!s) return;
  const bar = s.querySelector('.bar');
  s.textContent = t || '';
  if (bar && t) s.appendChild(bar);
  else if (bar && !t) { /* keep hidden via :empty only when no text; leave bar detached */ }
  s.classList.toggle('loading', /^(Loading|Building)\b/.test(t || ''));
};
const stageSize = () => {
  const stage = $('vr-stage');
  return { w: (stage && stage.clientWidth) || innerWidth, h: (stage && stage.clientHeight) || innerHeight };
};
const phoneLike = () => Math.min(innerWidth, innerHeight) < 820 || (navigator.maxTouchPoints || 0) > 1;


// Fowling Pond, about the year 1600: no landfills, no roads, no bridges. Footpaths, old-growth woods and Wampanoag villages.
const world = await (await fetch('world.json?v=1600-2')).json();
const M = world.meta;
// ---------- heights (R,G = height, B = water flag: 255 pond, 128 river) ----------
const himg = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'height.png?v=1600-2'; });
const cv = document.createElement('canvas'); cv.width = M.gw; cv.height = M.gh;
const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(himg, 0, 0);
const px = cx.getImageData(0, 0, M.gw, M.gh).data;
const HGT = new Float32Array(M.gw * M.gh), WET = new Uint8Array(M.gw * M.gh);
for (let i = 0; i < HGT.length; i++) { HGT[i] = M.lo + ((px[i * 4] << 8) | px[i * 4 + 1]) / 65535 * (M.hi - M.lo); const bb = px[i * 4 + 2]; WET[i] = bb > 230 ? 1 : bb > 170 ? 3 : bb > 60 ? 2 : 0; }
function heightAt(x, z) {
  let c = (x - M.x0) / M.cell - 0.5, r = (z - M.z0) / M.cell - 0.5;
  c = Math.max(0, Math.min(M.gw - 1.001, c)); r = Math.max(0, Math.min(M.gh - 1.001, r));
  const c0 = Math.floor(c), r0 = Math.floor(r), fc = c - c0, fr = r - r0;
  const i = r0 * M.gw + c0;
  const a = HGT[i], b = HGT[i + 1], d = HGT[i + M.gw], e = HGT[i + M.gw + 1];
  return (a * (1 - fc) + b * fc) * (1 - fr) + (d * (1 - fc) + e * fc) * fr;
}
function wetAt(x, z) { const c = Math.max(0, Math.min(M.gw - 1, Math.round((x - M.x0) / M.cell - 0.5))), r = Math.max(0, Math.min(M.gh - 1, Math.round((z - M.z0) / M.cell - 0.5))); return WET[r * M.gw + c]; }
const ROMAN_WORLDS = {
  roma:        { label: 'Rome',        title: 'VR · Rome',        banner: 'ROMA · IMPERIAL ROME' },
  carthage:    { label: 'Carthage',    title: 'VR · Carthage',    banner: 'CARTHAGO · PUNIC–ROMAN CARTHAGE' },
  lugdunum:    { label: 'Lugdunum',    title: 'VR · Lugdunum',    banner: 'LVGDVNVM · CAPITAL OF THE THREE GAULS' },
  mogontiacum:    { label: 'Mainz / Frankfurt', title: 'VR · Mainz / Frankfurt (Mogontiacum)', banner: 'MOGONTIACVM · MAINZ / FRANKFURT' },
  florentia:      { label: 'Florence',          title: 'VR · Florence (Florentia)',            banner: 'FLORENTIA · DUOMO & PONTE VECCHIO' },
  constantinople: { label: 'Constantinople',    title: 'VR · Constantinople',                  banner: 'CONSTANTINOPLE · EASTERN IMPERIAL CAPITAL' },
  prague:         { label: 'Prague',            title: 'VR · Prague',                          banner: 'PRAGUE · BOHEMIAN BASIN CITADEL' },
  warsaw:         { label: 'Warsaw',            title: 'VR · Warsaw',                          banner: 'WARSAW · VISTULA CROSSING & CITADEL' },
  olomouc:        { label: 'Olomouc',           title: 'VR · Olomouc',                         banner: 'OLOMOUC · MORAVIAN GATE STAR FORTRESS' },
  wroclaw:        { label: 'Wrocław',           title: 'VR · Wrocław',                         banner: 'WROCŁAW · ODER RIVER CROSSING' },
  regensburg:     { label: 'Regensburg',        title: 'VR · Regensburg (Castra Regina)',      banner: 'REGENSBURG · CASTRA REGINA (UPPER DANUBE)' },
};
const isRomanWorld = (n) => Object.prototype.hasOwnProperty.call(ROMAN_WORLDS, n);
const romanWorlds = () => ({ roma, carthage, lugdunum, mogontiacum, florentia, constantinople, prague, warsaw, olomouc, wroclaw, regensburg });
const romanOf = (n) => (isRomanWorld(n) ? romanWorlds()[n] : null);
// Portal targets -> internal world ids ('rhenania' portals land in Rhenania / tristate).
const WORLD_ALIASES = { rhenania: 'tristate', tristate: 'tristate', nl3: 'tristate', rome: 'roma', map: 'world' };
const resolveWorldTarget = (t) => (t && WORLD_ALIASES[t]) || t;
const fpGroundAt = (x, z) => { const h = heightAt(x, z), w = wetAt(x, z); return w === 1 ? Math.max(h, 0) : w === 2 ? Math.max(h, M.riverY) : w === 3 ? Math.max(h, M.lakeY) : h; };
let activeWorld = 'fowling', danubia = null, nordia = null, scandia = null, magdeburg = null, albion = null, nl3 = null, roma = null, carthage = null, lugdunum = null, mogontiacum = null, florentia = null, constantinople = null, prague = null, warsaw = null, olomouc = null, wroclaw = null, regensburg = null, palaces = null, palacesLoading = null, currentPalaceSpot = 'blenheim-palace';
const groundAt = (x, z) => (romanOf(activeWorld)) ? romanOf(activeWorld).groundAt(x, z) : (activeWorld === 'danubia' && danubia) ? danubia.groundAt(x, z) : (activeWorld === 'nordia' && nordia) ? nordia.groundAt(x, z) : (activeWorld === 'scandia' && scandia) ? scandia.groundAt(x, z) : (activeWorld === 'magdeburg' && magdeburg) ? magdeburg.groundAt(x, z) : (activeWorld === 'albion' && albion) ? albion.groundAt(x, z) : (activeWorld === 'tristate' && nl3) ? nl3.groundAt(x, z) : (activeWorld === 'palaces' && palaces) ? palaces.groundAt(x, z) : fpGroundAt(x, z);

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: !phoneLike(), powerPreference: phoneLike() ? 'low-power' : 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phoneLike() ? 1 : 1.75));
{ const sz = stageSize(); renderer.setSize(sz.w, sz.h); }
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
($('vr-stage') || document.body).appendChild(renderer.domElement);
const scene = new THREE.Scene();
const FOG_DAY = 0xd6dccf, FOG_NIGHT = 0x0b1018;
scene.fog = new THREE.Fog(FOG_DAY, 700, 6000);
const camera = new THREE.PerspectiveCamera(55, stageSize().w / Math.max(1, stageSize().h), 0.3, 20000);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
const hemi = new THREE.HemisphereLight(0xe8efe0, 0x3e4a2c, 1.05); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffeccc, 1.55); sun.position.set(-2000, 2300, 1500); scene.add(sun);
const skyU = { top: { value: new THREE.Color(0x6a95c8) }, bot: { value: new THREE.Color(0xe2e4d6) } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(12000, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying float h; void main(){ gl_FragColor = vec4(mix(bot, top, clamp(h*2.5,0.0,1.0)),1.0);}'
}));
sky.renderOrder = -1000;
scene.add(sky);
const worldMap = buildWorldMap();
scene.add(worldMap.group);
const starG = new THREE.BufferGeometry(); { const p = []; for (let i = 0; i < 2500; i++) { const t = Math.random() * Math.PI * 2, u = Math.random() * 0.9 + 0.08; const r = 11000; p.push(r * Math.cos(t) * Math.sqrt(1 - u * u), r * u, r * Math.sin(t) * Math.sqrt(1 - u * u)); } starG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false }));
stars.visible = false; scene.add(stars);
const realismEnv = createRealismEnvironment(scene, renderer, { sky, sun, hemi, stars });

const fpGroup = new THREE.Group(); scene.add(fpGroup);
const _urlSpot = (new URLSearchParams(location.search).get('spot') || new URLSearchParams(location.search).get('world') || '').toLowerCase();
if (_urlSpot && _urlSpot !== 'fowling') { fpGroup.visible = false; status('Loading ' + _urlSpot.charAt(0).toUpperCase() + _urlSpot.slice(1) + '…'); }

// ---------- terrain ----------
const tex = new THREE.TextureLoader().load('terrain.jpg?v=1600-2', () => status(''));
tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
const tw = (M.gw - 1) * M.cell, td = (M.gh - 1) * M.cell;
const tg = new THREE.PlaneGeometry(tw, td, M.gw - 1, M.gh - 1); tg.rotateX(-Math.PI / 2);
{ const pos = tg.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, HGT[i]); tg.computeVertexNormals(); }
const terrain = new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ map: tex }));
terrain.position.set(M.x0 + M.cell / 2 + tw / 2, 0, M.z0 + M.cell / 2 + td / 2);
fpGroup.add(terrain);
const ground = [terrain];

// ---------- water: the restored pond, the great pond to the west, the tidal Taunton River, brooks ----------
function shapeFrom(p) { const s = new THREE.Shape(p.outer.map(([x, z]) => new THREE.Vector2(x, -z))); for (const h of p.holes) s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))); return s; }
const ripC = document.createElement('canvas'); ripC.width = ripC.height = 128; { const g = ripC.getContext('2d'); const id = g.createImageData(128, 128); for (let i = 0; i < id.data.length; i += 4) { const v = 110 + Math.random() * 40; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); }
const ripT = new THREE.CanvasTexture(ripC); ripT.wrapS = ripT.wrapT = THREE.RepeatWrapping; ripT.repeat.set(0.02, 0.02);
const waterMat = createRealisticWaterMaterial({ waveScale: 0.42, opacity: 0.96 });
const wg = new THREE.ShapeGeometry(world.water.map(shapeFrom)); wg.rotateX(-Math.PI / 2);
const water = new THREE.Mesh(wg, waterMat); water.position.y = 0.05; fpGroup.add(water); ground.push(water);
if (world.river.length) { const rg = new THREE.ShapeGeometry(world.river.map(shapeFrom)); rg.rotateX(-Math.PI / 2); const river = new THREE.Mesh(rg, waterMat); river.position.y = M.riverY + 0.05; fpGroup.add(river); ground.push(river); }
if (world.lake && world.lake.length) { const lg = new THREE.ShapeGeometry(world.lake.map(shapeFrom)); lg.rotateX(-Math.PI / 2); const lake = new THREE.Mesh(lg, waterMat); lake.position.y = M.lakeY + 0.05; fpGroup.add(lake); ground.push(lake); }

// ---------- helpers ----------
const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
function label(text, x, y, z, size = 1, opts = {}) {
  const c = document.createElement('canvas'); const g = c.getContext('2d'); const fs = 48;
  g.font = 'bold ' + fs + 'px system-ui, sans-serif'; const w = g.measureText(text).width + 40; c.width = w; c.height = fs + 28;
  g.font = 'bold ' + fs + 'px system-ui, sans-serif'; g.fillStyle = opts.bg || 'rgba(15,30,50,0.72)'; g.beginPath(); g.roundRect(0, 0, c.width, c.height, 18); g.fill();
  g.fillStyle = opts.fg || '#fff'; g.textBaseline = 'middle'; g.fillText(text, 20, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: opts.depthTest ?? true, fog: false, sizeAttenuation: false }));
  const h = 0.032 * size * (innerWidth < 700 ? 0.72 : 1); s.scale.set(h * c.width / c.height, h, 1); s.position.set(x, y, z); fpGroup.add(s); return s;
}
function signBoard(lines, x, z, rotY, w = 3.2, h = 2.2, title = '') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d');
  g.fillStyle = '#6b4a2b'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#f3ead6'; g.fillRect(16, 16, c.width - 32, c.height - 32);
  g.fillStyle = '#2b1d10'; let y = 70;
  if (title) { g.font = 'bold 46px Georgia, serif'; g.fillText(title, 40, y); y += 58; }
  g.font = '28px Georgia, serif';
  for (const para of lines) { const words = para.split(' '); let line = ''; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > c.width - 80) { g.fillText(line, 40, y); y += 36; line = wd; } else line = t; } if (line) { g.fillText(line, 40, y); y += 36; } y += 12; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const grp = new THREE.Group(); const gy = groundAt(x, z);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); board.position.y = 1.0 + h / 2; grp.add(board);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.08), mat(0x5a3c22)); back.position.set(0, 1.0 + h / 2, -0.05); grp.add(back);
  for (const sx of [-w / 2 + 0.2, w / 2 - 0.2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0 + h, 0.14), mat(0x5a3c22)); p.position.set(sx, (1.0 + h) / 2, -0.12); grp.add(p); }
  grp.position.set(x, gy, z); grp.rotation.y = rotY; fpGroup.add(grp); return grp;
}
const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
function ribbonGeo(pts, width, y0) { // pts [[x,y,z],...]
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[2] - a[2]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const nx = -dz * width / 2, nz = dx * width / 2;
    pos.push(pts[i][0] + nx, pts[i][1] + y0, pts[i][2] + nz, pts[i][0] - nx, pts[i][1] + y0, pts[i][2] - nz);
    if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  return { pos, idx };
}
// one instanced mesh from a list of [x,y,z,rotY,scale(,sy)] placements
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
function instances(geo, material, list, colorFn) {
  if (!list.length) return null;
  const im = new THREE.InstancedMesh(geo, material, list.length);
  list.forEach((t, i) => { _q.setFromAxisAngle(_up, t[3] || 0); const k = t[4] || 1; _s.set(k, k * (t[5] || 1), k); _p.set(t[0], t[1], t[2]); _m4.compose(_p, _q, _s); im.setMatrixAt(i, _m4); if (colorFn) { colorFn(_c, i, t); im.setColorAt(i, _c); } });
  fpGroup.add(im); return im;
}
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- old-growth forest: white pine, oak and chestnut, Atlantic white cedar ----------
{
  const T = world.trees; const pine = T.filter(t => t[3] === 0), hard = T.filter(t => t[3] === 1), cedar = T.filter(t => t[3] === 2);
  const treeMats = createTreeMaterials(renderer);
  const pineOrg = createOrganicConiferGeometry({ height: 18.5, radius: 4.5, tiers: 5, seed: 11 });
  const cedarOrg = createOrganicConiferGeometry({ height: 14.5, radius: 2.3, tiers: 6, seed: 29 });
  const hardOrg = createOrganicBroadleafGeometry({ height: 15.5, radius: 5.8, seed: 47, detail: 0 });
  const pineFMat = treeMats.coniferMat.clone(); pineFMat.color.set(0xffffff);
  const hardFMat = treeMats.broadleafMat.clone(); hardFMat.color.set(0xffffff);
  const trunkFMat = treeMats.trunkMat.clone(); trunkFMat.color.set(0xffffff);
  const place = (t, i) => [t[0], t[2] - 0.3, t[1], i, 0.8 + hash(i) * 0.55, 0.9 + hash(i + 3) * 0.35];
  const vary = (base, amt) => (c, i) => { c.set(base); c.offsetHSL((hash(i + 7) - 0.5) * 0.03 * amt, 0, (hash(i + 11) - 0.5) * 0.1 * amt); };
  const pl = pine.map(place), hl = hard.map(place), cl = cedar.map(place);
  instances(pineOrg.foliageGeo, pineFMat, pl, vary(0x2e5034, 1.1));
  instances(hardOrg.foliageGeo, hardFMat, hl, (c, i) => { c.set(hash(i + 5) < 0.35 ? 0x587638 : 0x456832); c.offsetHSL((hash(i + 7) - 0.5) * 0.05, 0, (hash(i + 11) - 0.5) * 0.12); });
  instances(cedarOrg.foliageGeo, pineFMat, cl, vary(0x25422e, 1.0));
  instances(pineOrg.trunkGeo, trunkFMat, [...pl, ...cl], vary(0x55412c, 0.6));
  instances(hardOrg.trunkGeo, trunkFMat, hl, vary(0x523e2a, 0.6));
}

// ---------- reeds and cattails along the marsh and shore ----------
{
  const inPoly = (x, z, poly) => { let ins = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) ins = !ins; } return ins; };
  const reeds = [], heads = [];
  let n = 0;
  for (const m of world.marsh) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of m.outer) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const area = (x1 - x0) * (z1 - z0); const tries = Math.min(9000, area / 150);
    for (let i = 0; i < tries && reeds.length < 9000; i++) { n++; const x = x0 + hash(n) * (x1 - x0), z = z0 + hash(n + 0.5) * (z1 - z0); if (!inPoly(x, z, m.outer)) continue;
      const y = groundAt(x, z); for (let k = 0; k < 3; k++) { const ox = (hash(n + k * 2.1) - 0.5) * 3, oz = (hash(n + k * 3.7) - 0.5) * 3; reeds.push([x + ox, y - 0.1, z + oz, hash(n + k), 0.8 + hash(n + k + 9) * 0.6, 1]); if (hash(n + k + 4) < 0.35) heads.push([x + ox, y + 1.9 * (0.8 + hash(n + k + 9) * 0.6), z + oz, 0, 1]); } }
  }
  // a fringe of reeds and cattails along the open-water shoreline
  for (const w of world.water) { const R = w.outer; for (let i = 1; i < R.length; i++) { const [xa, za] = R[i - 1], [xb, zb] = R[i]; const seg = Math.hypot(xb - xa, zb - za); const nseg = Math.floor(seg / 3);
    for (let k = 0; k < nseg && reeds.length < 20000; k++) { n++; if (hash(n) < 0.25) continue; const f = k / nseg; const nx = -(zb - za) / seg, nz = (xb - xa) / seg; const off = (hash(n + 0.3) - 0.5) * 10; const x = xa + (xb - xa) * f + nx * off, z = za + (zb - za) * f + nz * off; const y = Math.max(heightAt(x, z), -0.4);
      for (let q = 0; q < 3; q++) { const ox = (hash(n + q * 2.1) - 0.5) * 2.5, oz = (hash(n + q * 3.7) - 0.5) * 2.5, sc = 0.8 + hash(n + q + 9) * 0.6; reeds.push([x + ox, y - 0.1, z + oz, hash(n + q), sc, 1]); if (hash(n + q + 4) < 0.4) heads.push([x + ox, y - 0.1 + 1.9 * sc, z + oz, 0, 1]); } } } }
  const reedG = new THREE.ConeGeometry(0.12, 2.4, 3); reedG.translate(0, 1.2, 0);
  const headG = new THREE.CylinderGeometry(0.09, 0.09, 0.45, 5);
  instances(reedG, mat(0xffffff), reeds, (c, i) => { c.set(hash(i) < 0.5 ? 0x8a8a3e : 0x6d8436); });
  instances(headG, mat(0x5b3a1e), heads);
}

// ---------- footpaths (no roads, no bridges) ----------
{
  const pos = [], idx = []; let base = 0;
  for (const t of world.trails) {
    const P = t.pts.map(([x, z]) => [x, groundAt(x, z), z]); const w = t.name === 'landing' ? 1.6 : 1.3;
    const g = ribbonGeo(P, w, 0.14); pos.push(...g.pos); idx.push(...g.idx.map(v => v + base)); base += g.pos.length / 3;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const pm = new THREE.MeshLambertMaterial({ color: 0x7a5f3e, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  fpGroup.add(new THREE.Mesh(geo, pm));
  const named = {}; for (const t of world.trails) if (t.name !== 'landing' && !named[t.name]) { named[t.name] = 1; const p = t.pts[Math.floor(t.pts.length * 0.5)]; label(t.name, p[0], groundAt(p[0], p[1]) + 14, p[1], 0.55, { bg: 'rgba(95,70,40,0.62)' }); }
}

// ---------- Wampanoag villages ----------
const mkTex = (draw, w = 256, h = 256) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const matTex = mkTex((g, w, h) => { g.fillStyle = '#b39a6c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = y % 32 ? '#a48a5c' : '#c2aa7a'; g.fillRect(0, y, w, 14); g.strokeStyle = 'rgba(70,50,30,.5)'; for (let x = 0; x < w; x += 6) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 14); g.stroke(); } } });
const barkTex = mkTex((g, w, h) => { g.fillStyle = '#7a6a55'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#6c5c48' : '#8a7a62'; g.fillRect(0, i * 28 + Math.random() * 6, w, 22); } g.strokeStyle = 'rgba(40,30,20,.6)'; for (let i = 0; i < 40; i++) { const x = Math.random() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Math.random() * 6 - 3, h); g.stroke(); } });
const smokeTex = mkTex((g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(235,235,230,0.55)'); r.addColorStop(1, 'rgba(235,235,230,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }, 64, 64);
const wetuM = new THREE.MeshLambertMaterial({ map: matTex }), barkM = new THREE.MeshLambertMaterial({ map: barkTex });
const dark = new THREE.MeshBasicMaterial({ color: 0x1a120a }), wood = mat(0x6a4e32), ribM = mat(0x5a4128);
const stoneG = new THREE.DodecahedronGeometry(0.28, 0), stoneM = mat(0x777068);
const flameG = new THREE.ConeGeometry(0.55, 1.5, 8); flameG.translate(0, 0.75, 0);
const flameM = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.9 });
const domeG = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const doorG = new THREE.CircleGeometry(0.75, 12, 0, Math.PI), holeG = new THREE.CircleGeometry(1, 10);
const ribG = new THREE.TorusGeometry(1, 0.035, 4, 18, Math.PI);
const poleG = new THREE.CylinderGeometry(0.07, 0.08, 1, 6); poleG.translate(0, 0.5, 0);
const fishG = new THREE.BoxGeometry(0.16, 0.6, 0.05), fishM = mat(0x9a5a3a);
const canoeG = (() => { const g = new THREE.CylinderGeometry(0.42, 0.42, 6.2, 12, 1, true, Math.PI / 2, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(Math.PI); return g; })();
const canoeEndG = (() => { const g = new THREE.CircleGeometry(0.42, 10, Math.PI, Math.PI); return g; })();
const canoeM = new THREE.MeshLambertMaterial({ color: 0x4a3322, side: THREE.DoubleSide });
const fires = [], fireLights = [], smokeSets = [];
function smokeAt(list, x, y, z, n = 10) { for (let i = 0; i < n; i++) list.push({ x, y, z, t: i / n, s: hash(x + i) }); }
function buildVillage(v, o) {
  const V = { x: v.x, z: v.z }; V.y = groundAt(V.x, V.z);
  const shore = { x: v.shore[0], z: v.shore[1] };
  const toShore = Math.atan2(shore.x - V.x, shore.z - V.z);
  const stones = [], poles = [], fish = [], smoke = [];
  const wetu = (x, z, r, long = 1, rot = 0, bark = false) => {
    const g = new THREE.Group(); const y = heightAt(x, z);
    const dome = new THREE.Mesh(domeG, bark ? barkM : wetuM); dome.scale.set(r * long, r * 0.75, r); g.add(dome);
    const door = new THREE.Mesh(doorG, dark); door.scale.set(1, 1.6, 1); door.position.set(0, 0.02, r * 0.99); g.add(door);
    for (let k = 0; k < (long > 1.5 ? 2 : 1); k++) { const hole = new THREE.Mesh(holeG, dark); hole.scale.setScalar(r * 0.12); hole.rotation.x = -Math.PI / 2; hole.position.set(long > 1.5 ? (k - 0.5) * r * long * 0.8 : 0, r * 0.75 + 0.02, 0); g.add(hole); smokeAt(smoke, x + Math.cos(rot) * hole.position.x, y + r * 0.75 + 0.3, z - Math.sin(rot) * hole.position.x, 6); }
    for (const a of [0.55, -0.55]) { const rb = new THREE.Mesh(ribG, ribM); rb.scale.set(r * long * 1.01, r * 0.76, r * 1.01); rb.rotation.y = a; g.add(rb); }
    g.position.set(x, y - 0.05, z); g.rotation.y = rot; fpGroup.add(g);
  };
  const hearth = (x, z, light) => { const y = heightAt(x, z); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; stones.push([x + Math.cos(a) * 1.1, y + 0.1, z + Math.sin(a) * 1.1, a, 1]); }
    for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 6), wood); l.rotation.z = Math.PI / 2; l.rotation.y = i * 1.05; l.position.set(x, y + 0.15, z); fpGroup.add(l); }
    const f = new THREE.Mesh(flameG, flameM); f.position.set(x, y + 0.1, z); fpGroup.add(f); fires.push(f); smokeAt(smoke, x, y + 1.6, z, 12);
    if (light) { const L = new THREE.PointLight(0xff9a40, 0, 60, 1.5); L.position.set(x, y + 2, z); fpGroup.add(L); fireLights.push(L); } };
  const rack = (x, z, rot, smoky) => { const y = heightAt(x, z); const c = Math.cos(rot), s = Math.sin(rot);
    for (const sx of [-1.6, 1.6]) poles.push([x + c * sx, y, z - s * sx, 0, 1, 2.2]);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), wood); bar.rotation.z = Math.PI / 2; bar.rotation.y = rot; bar.position.set(x, y + 2.1, z); fpGroup.add(bar);
    for (let i = 0; i < 7; i++) { const u = -1.3 + i * 0.43; fish.push([x + c * u, y + 1.75, z - s * u, rot, 1]); }
    if (smoky) { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; stones.push([x + Math.cos(a) * 0.6, y + 0.08, z + Math.sin(a) * 0.6, a, 0.8]); } smokeAt(smoke, x, y + 0.6, z, 10); } };
  // houses in a loose ring around a central open area, doors facing the middle
  for (let i = 0; i < o.houses; i++) { const deg = i / o.houses * 360 + (hash(i + o.seed) - 0.5) * 18; const a = toShore + deg * Math.PI / 180; const rr = o.ring * (0.85 + hash(i + o.seed + 2) * 0.35); const x = V.x + Math.sin(a) * rr, z = V.z + Math.cos(a) * rr; wetu(x, z, 2.8 + hash(i + o.seed + 4) * 0.9, 1, faceTo(x, z, V.x, V.z), hash(i + o.seed + 6) < 0.3); }
  if (o.longhouse) { const a = toShore + Math.PI; const x = V.x + Math.sin(a) * (o.ring + 22), z = V.z + Math.cos(a) * (o.ring + 22); wetu(x, z, 4.2, 3.0, a + Math.PI / 2, true); }
  hearth(V.x, V.z, true);
  for (let k = 0; k < o.extraFires; k++) { const a = toShore + 1.2 + k * 2.4; hearth(V.x + Math.sin(a) * o.ring * 0.5, V.z + Math.cos(a) * o.ring * 0.5, false); }
  for (let k = 0; k < o.racks; k++) { const d = (k % 2 ? -1 : 1) * (18 + k * 16) * Math.PI / 180; const rr = o.ring * 0.45 + (k % 3) * 2; const a = toShore + d; rack(V.x + Math.sin(a) * rr, V.z + Math.cos(a) * rr, a, k % 2 === 0); }
  if (o.fields) { // Three Sisters: corn hills with beans climbing the stalks and squash spreading between
    const away = toShore + Math.PI; const fx = V.x + Math.sin(away + 0.9) * (o.ring + 55), fz = V.z + Math.cos(away + 0.9) * (o.ring + 55);
    const leafG = new THREE.ConeGeometry(0.35, 1.6, 4); leafG.translate(0, 1.2, 0);
    const beanG = new THREE.CylinderGeometry(0.06, 0.06, 1.4, 4); beanG.translate(0, 0.9, 0);
    const squashG = new THREE.SphereGeometry(0.45, 6, 4); squashG.scale(1.4, 0.45, 1.4);
    const pumpG = new THREE.SphereGeometry(0.25, 8, 6);
    const hillG = new THREE.SphereGeometry(0.7, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2);
    const H = [], C = [], B = [], S = [], P = []; const ca = Math.cos(away), sa = Math.sin(away);
    for (let i = 0; i < o.fields[0]; i++) for (let j = 0; j < o.fields[1]; j++) { const u = (i - o.fields[0] / 2) * 2.6 + (hash(i * 31 + j) - 0.5) * 0.6, w = (j - o.fields[1] / 2) * 2.6 + (hash(i * 17 + j) - 0.5) * 0.6; const x = fx + u * ca + w * sa, z = fz - u * sa + w * ca; const y = heightAt(x, z);
      H.push([x, y, z, 0, 1]); for (let t = 0; t < 3; t++) C.push([x + (t - 1) * 0.3, y + 0.2, z + ((t * 7) % 3 - 1) * 0.25, hash(i + j + t) * 6, 1, 0.9 + ((i + j + t) % 4) * 0.12]);
      B.push([x + 0.12, y + 0.2, z - 0.1, 0, 1]); S.push([x + 1.1, y + 0.1, z + 0.9, hash(i * 3 + j), 1]); if ((i + j) % 3 === 0) P.push([x + 1.3, y + 0.25, z + 1.2, 0, 1]); }
    instances(hillG, mat(0x6b5236), H); instances(leafG, mat(0x6f9a3a), C); instances(beanG, mat(0x355f22), B); instances(squashG, mat(0x3f6e2a), S); instances(pumpG, mat(0xd08a2a), P);
    label('Three Sisters: corn, beans, squash', fx, heightAt(fx, fz) + 12, fz, 0.6, { bg: 'rgba(110,80,30,0.7)' });
  }
  // landing with mishoon (dugout canoes) drawn up on the shore
  const dir = toShore;
  for (let i = 0; i < o.canoes; i++) { const off = (i - (o.canoes - 1) / 2) * 2.3; const x = shore.x - Math.sin(dir) * 3 + Math.cos(dir) * off, z = shore.z - Math.cos(dir) * 3 - Math.sin(dir) * off; const g = new THREE.Group(); g.add(new THREE.Mesh(canoeG, canoeM)); for (const e of [-3.1, 3.1]) { const end = new THREE.Mesh(canoeEndG, canoeM); end.rotation.y = Math.PI / 2; end.position.x = e; g.add(end); } g.position.set(x, groundAt(x, z) + 0.42, z); g.rotation.y = dir + Math.PI / 2; fpGroup.add(g); }
  instances(stoneG, stoneM, stones); instances(poleG, wood, poles); instances(fishG, fishM, fish);
  // smoke drifting up from the hearths and smoke holes
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(smoke.length * 3), 3));
  const pts = new THREE.Points(sg, new THREE.PointsMaterial({ map: smokeTex, size: 3.2, transparent: true, depthWrite: false, opacity: 0.55, color: 0xdedbd2 })); pts.frustumCulled = false; fpGroup.add(pts);
  smokeSets.push({ pts, smoke });
  label(o.title, V.x, V.y + 24, V.z, 1.0, { bg: 'rgba(110,60,25,0.82)' });
  const sx = V.x + Math.sin(toShore) * (o.ring + 8), sz = V.z + Math.cos(toShore) * (o.ring + 8);
  signBoard(o.sign, sx, sz, toShore, 4.2, o.signH || 3.0, o.signTitle);
  if (o.canoeSign) signBoard(o.canoeSign, shore.x - Math.sin(dir) * 12 + Math.cos(dir) * 8, shore.z - Math.cos(dir) * 12 - Math.sin(dir) * 8, dir + Math.PI, 2.8, 1.5, 'Mishoon landing');
  return { V, shore };
}
const SV = buildVillage(world.villages.summer, { seed: 1, houses: 12, ring: 30, longhouse: true, extraFires: 2, racks: 5, fields: [26, 16], canoes: 5,
  title: 'Summer village at Fowling Pond (about 1600)', signTitle: 'Summer Village, about 1600',
  sign: [
    'The Massachusetts Heritage Landscape Inventory (Raynham Reconnaissance Report) says Pine Swamp was a large pond in the 1600s and that King Philip had a summer camp here. In 1600 Metacom (King Philip) was not yet born; his father Ousamequin (Massasoit) led the Pokanoket Wampanoag.',
    'Wampanoag families moved with the seasons: summer villages beside fields and fishing water, winter camps in sheltered woods. Wetus were domes of bent saplings covered with woven cattail mats in summer and bark in winter. The nush wetu (long house) held several families.',
    'J. W. Barber (1839) wrote that "the Fowling Pond, still so called, has become a thick swamp," and that Indian weapons were found on its borders. This village is a respectful interpretation; its exact layout is not from an excavation or survey.'
  ], signH: 3.4,
  canoeSign: ['A mishoon was a dugout canoe, made by burning and scraping out a single pine or chestnut log. Barber (1839) recorded an old man\'s memory of paddling a canoe and fishing on Fowling Pond.'] });
const RV = buildVillage(world.villages.river, { seed: 20, houses: 6, ring: 16, longhouse: false, extraFires: 1, racks: 6, fields: [12, 8], canoes: 4,
  title: 'Fishing camp on the Taunton River', signTitle: 'Spring Fishing Camp',
  sign: ['Each spring, herring (alewives) ran up the Taunton River, the Great River of the Wampanoag, toward Nemasket. Families camped on the bluffs to catch them with nets and stake weirs, then split and smoked the fish on racks for the year ahead.',
    'Wampanoag communities such as Cohannet, Nemasket and Titicut lived along these rivers, linked by footpaths and canoe routes. This camp is an interpretation, not a mapped site.'] });
const FV = buildVillage(world.villages.fowling, { seed: 40, houses: 4, ring: 12, longhouse: false, extraFires: 0, racks: 2, fields: null, canoes: 3,
  title: 'Fowling camp, north shore', signTitle: 'Fowling Camp',
  sign: ['The pond was named for its waterfowl. In fall and spring, ducks and geese rested here by the thousands, and hunters came by canoe and footpath with bows, nets and decoys.',
    'Small bark wetus like these sheltered hunting parties for a few days or weeks. This camp is an interpretation, not a mapped site.'], signH: 2.4 });
// fish weir: a V of stakes in the river below the fishing camp
{ const s = RV.shore, d = Math.atan2(s.x - RV.V.x, s.z - RV.V.z); const stakes = []; const ox = s.x + Math.sin(d) * 10, oz = s.z + Math.cos(d) * 10;
  for (const side of [-1, 1]) for (let i = 0; i < 26; i++) { const a = d + side * 1.15; const x = ox + Math.sin(a) * i * 0.9 + Math.sin(d) * i * 0.35, z = oz + Math.cos(a) * i * 0.9 + Math.cos(d) * i * 0.35; stakes.push([x, M.riverY - 1, z, 0, 1, 2.6 + hash(i) * 0.6]); }
  instances(poleG, wood, stakes); }

// ---------- rivers and brooks (MassDEP hydrography, joined the way the water runs) ----------
const streamMat = new THREE.MeshPhongMaterial({ color: 0x2c5f78, specular: 0x9ab8c8, shininess: 70, bumpMap: ripT, bumpScale: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
{
  const pos = [], idx = []; let base = 0; const reeds = [], best = {};
  for (const s of world.streams) {
    const P = s.pts; if (P.length < 2) continue;
    let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (s.name !== 'brook' && (!best[s.name] || best[s.name].len < len)) best[s.name] = { len, s };
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const hw = s.w / 2, nx = -dz * hw, nz = dx * hw; const [x, z] = P[i];
      const wc = wetAt(x, z); const y = wc ? groundAt(x, z) - 0.3 : Math.min(groundAt(x + nx, z + nz), groundAt(x - nx, z - nz), groundAt(x, z)) + 0.28;
      pos.push(x + nx, y, z + nz, x - nx, y, z - nz);
      if (i > 0) { const k = base + i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      if (!wc && i % 2 === 0) for (const side of [-1, 1]) { const h = hash(x * 3.1 + z * 1.7 + side); if (h < 0.55) continue; const o = hw + 0.6 + h * 1.6; const rx = x + side * (-dz) * o, rz = z + side * dx * o; reeds.push([rx, groundAt(rx, rz) - 0.1, rz, h * 6, 0.7 + h * 0.6, 1]); }
    }
    base += P.length * 2;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  fpGroup.add(new THREE.Mesh(geo, streamMat));
  const reedG = new THREE.ConeGeometry(0.12, 2.2, 3); reedG.translate(0, 1.1, 0);
  instances(reedG, mat(0xffffff), reeds, (c, i) => { c.set(hash(i + 0.7) < 0.5 ? 0x8a8a3e : 0x6d8436); });
  for (const n in best) { const P = best[n].s.pts, p = P[Math.floor(P.length * 0.45)]; label(n, p[0], groundAt(p[0], p[1]) + 16, p[1], 0.75, { bg: 'rgba(20,60,110,0.7)' }); }
}
{ const k = world.lake && world.lake[0]; if (k) { let cx = 0, cz = 0; for (const [x, z] of k.outer) { cx += x; cz += z; } cx /= k.outer.length; cz /= k.outer.length; label('Great pond (today Lake Sabbatia)', cx, M.lakeY + 30, cz, 1.0, { bg: 'rgba(20,60,110,0.7)' }); } }

// ---------- pond labels ----------
label('Fowling Pond, about 1600 (estimated)', 0, 40, 0, 1.4, { bg: 'rgba(20,60,110,0.78)' });
{ const r = world.river[0]; if (r) { const p = r.outer[Math.floor(r.outer.length * 0.3)]; label('Taunton River (Great River)', p[0], M.riverY + 30, p[1], 1.0, { bg: 'rgba(20,60,110,0.7)' }); } }

// ---------- day / night ----------
let night = false;
const PBR_CAPITAL_OPTS = {
  fowling:   { shadowExtent: 900, fogScale: 0.24, sunDistance: 1650, shadowCenter: [0, 0, 0] },
  magdeburg: { lowSun: true, shadowExtent: 260, fogScale: 1.00, sunDistance: 480, shadowCenter: [0, 0, -10] },
  danubia:   { lowSun: false, daylightExposure: 1.12, shadowExtent: 950, fogScale: 0.22, sunDistance: 1650, shadowCenter: [120, 0, -40], duskExposure: 1.6, duskHemi: 1.7, duskSun: 1.9 },
  nordia:    { shadowExtent: 420, fogScale: 0.55, sunDistance: 760, shadowCenter: [0, 0, 20] },
  scandia:   { shadowExtent: 380, fogScale: 0.60, sunDistance: 700, shadowCenter: [0, 0, -10] },
  albion:    { shadowExtent: 420, fogScale: 0.25, sunDistance: 850, shadowCenter: [0, 0, 0] },
  tristate:  { shadowExtent: 900, fogScale: 0.14, sunDistance: 1800, shadowCenter: [0, 0, -180] },
};
const WORLD_VIEWS = {
  magdeburg: [['m-overview','Overview'],['m-cathedral','Cathedral & Forum'],['m-chancellery','Chancellery & Diet'],['m-aqueduct','Aqueduct'],['m-hsr','Grand Central HSR'],['m-ring','Boundary Ring']],
  danubia:   [['d-overview','Diamond Overview'],['d-mall','Grand Mall'],['d-bastion','The Danube Bastion'],['d-admin','Admin Palace'],['d-parl','Parliament'],['d-flood','Flood Defense'],['d-rail','Euro-Rail']],
  nordia:    [['n-overview','Strait Overview'],['n-parliament','Assembly'],['n-bridges','Imperial Bridge'],['n-terraces','HSR Terminal'],['n-fortress','Kronborg'],['n-court','Ven Island'],['n-ring','Boundary Ring']],
  scandia:   [['s-overview','Fjord Overview'],['s-parliament','Parliament'],['s-bridges','Twin Bridges'],['s-terraces','Fjord Terraces'],['s-fortress','Fredriksten'],['s-court','High Court'],['s-ring','Boundary Ring']],
  albion:    [['a-overview','Octagon Overview'],['a-plaza','Capitol Plaza'],['a-rotunda','Capitol Rotunda'],['a-parliament','Parliament Hall'],['a-staircase','Grand Staircase'],['a-mirrors','Hall of Mirrors'],['a-court','Supreme Court'],['a-highcross','High Cross 1712'],['a-ring','32 Stones Ring']],
  tristate:  [['t-arrival','Arrival'],['t-pavilion','Grand Palace'],['t-interior','Palace Interior'],['t-boulevard','Park Boulevard'],['t-terminus','HSR Terminus'],['t-canal','Oude Rijn Canal'],['t-overview','Oval Overview'],['t-oval','8 × 5 km Oval']],
  fowling:   [['overview','Overview'],['village','Summer village'],['landing','Canoe landing'],['river','River camp'],['fowling','Fowling camp']],
  roma:      [['roma:t-overview','Rome Overview'],['roma:t-vesta-close','Temple of Vesta'],['roma:t-atrium-close','House of the Vestals']],
};
function syncViewSelect(worldName) {
  const vs = $('view-select');
  if (!vs) return;
  const list = WORLD_VIEWS[worldName] || (isRomanWorld(worldName) ? [[worldName + ':t-overview', 'City Overview']] : []);
  vs.innerHTML = '';
  const ph = document.createElement('option');
  ph.value = '';
  ph.textContent = 'Views ▾';
  vs.appendChild(ph);
  for (const [k, label] of list) {
    const opt = document.createElement('option');
    opt.value = k;
    opt.textContent = label;
    vs.appendChild(opt);
  }
}
function setMagdeburgLight(mode) {
  const applied = realismEnv.setMode(mode);
  for (const w of [magdeburg, danubia, nordia, scandia, albion, nl3]) {
    if (w && w.setLightMode) w.setLightMode(applied);
  }
  const btn = $('light-mode-btn');
  if (btn) btn.textContent = realismEnv.getLabel();
  return applied;
}
function setNight(v) {
  night = v;
  if (activeWorld in PBR_CAPITAL_OPTS && realismEnv.isActive()) {
    setMagdeburgLight(v ? 'dusk' : 'noon');
    $('night').textContent = v ? 'Day' : 'Night';
    return;
  }
  skyU.top.value.set(v ? 0x070b18 : 0x4f86c6); skyU.bot.value.set(v ? 0x1a2236 : 0xf0c9a0);
  scene.fog.color.set(v ? FOG_NIGHT : FOG_DAY);
  hemi.intensity = v ? 0.2 : 1.05; hemi.color.set(v ? 0x8aa0d0 : 0xe8efe0);
  sun.intensity = v ? 0.3 : 1.55; sun.color.set(v ? 0xa8b8ff : 0xffeccc);
  stars.visible = v;
  for (const L of fireLights) L.intensity = v ? 3 : 0;
  if (waterMat.color) waterMat.color.set(v ? 0x0f2633 : 0x2c5f78); streamMat.color.set(v ? 0x0f2633 : 0x2c5f78);
  if ($('night')) $('night').textContent = v ? 'Day' : 'Night';
}
function setTimeOfDay(mode) {
  const nightBtn = $('night');
  if (mode === 'night') { setNight(true); stars.visible = true; skyU.top.value.set(0x050814); skyU.bot.value.set(0x12182a); return; }
  if (mode === 'dusk' || mode === 'dawn') {
    setNight(false);
    stars.visible = mode === 'dawn';
    skyU.top.value.set(mode === 'dawn' ? 0x6d8eb8 : 0x3d4f78);
    skyU.bot.value.set(mode === 'dawn' ? 0xf2c9a0 : 0xe39a62);
    sun.color.set(mode === 'dawn' ? 0xffd2a8 : 0xffb070);
    sun.intensity = 1.15;
    if (activeWorld in PBR_CAPITAL_OPTS) setMagdeburgLight('dusk');
    return;
  }
  setNight(false);
  stars.visible = false;
  skyU.top.value.set(0x4f86c6); skyU.bot.value.set(0xd7e4f2);
  if (activeWorld in PBR_CAPITAL_OPTS) setMagdeburgLight('noon');
  if (nightBtn) nightBtn.textContent = 'Night';
}

// ---------- desktop / phone controls ----------
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.82; controls.minDistance = 8; controls.maxDistance = 16000;
controls.screenSpacePanning = false;
// Desktop (every city and the world map): left-drag pans across the ground like Google Maps; right-drag, or Shift/Ctrl/Cmd + left-drag, rotates. Touch is unaffected.
const syncDesktopMouseButtons = () => { controls.mouseButtons.LEFT = THREE.MOUSE.PAN; controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE; };
syncDesktopMouseButtons();
// Mouse drags follow the pointer 1:1 like Google Maps: each mouse press drops any leftover glide from the
// previous drag (damping keeps it moving for many frames when rendering is slow), and damping stays off
// until the mouse button is released. Touch and VR are unaffected.
{
  let mouseDragging = false;
  const dropLeftoverGlide = () => {
    if (!controls.enableDamping) return;
    const p = camera.position.clone(), t = controls.target.clone();
    controls.enableDamping = false; controls.update();
    camera.position.copy(p); controls.target.copy(t); camera.lookAt(t);
  };
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || renderer.xr.isPresenting) return;
    dropLeftoverGlide();
    mouseDragging = true;
  }, { capture: true });
  const endMouseDrag = (e) => {
    if (!mouseDragging || (e && e.pointerType && e.pointerType !== 'mouse')) return;
    mouseDragging = false;
    controls.enableDamping = true;
  };
  addEventListener('pointerup', endMouseDrag);
  addEventListener('pointercancel', endMouseDrag);
}
// Desktop-only, unobtrusive hint for the map-style mouse controls (never shown on touch screens or in VR).
if (typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches && innerWidth > 768) {
  const hint = document.createElement('div');
  hint.id = 'draghint';
  hint.textContent = 'Drag to move \u00b7 Shift-drag to turn';
  hint.style.cssText = 'position:fixed;left:10px;bottom:58px;z-index:5;pointer-events:none;font:12px system-ui,-apple-system,Segoe UI,sans-serif;color:rgba(255,255,255,.86);background:rgba(19,41,75,.55);padding:3px 9px;border-radius:9px;letter-spacing:.1px';
  document.body.appendChild(hint);
  // flyOn is declared later (let), so only read it once the app has started.
  setInterval(() => { if (!(window.__fp && window.__fp.ready)) return; hint.style.display = (flyOn || renderer.xr.isPresenting) ? 'none' : 'block'; }, 500);
}
const views = {
  southfill: { p: [-1289, groundAt(-1029, 463) + 220, 723], t: [-1029, groundAt(-1029, 463), 463] },
  eastfill: { p: [511, groundAt(771, 13) + 220, 273], t: [771, groundAt(771, 13), 13] },
  nwfill: { p: [-2489, groundAt(-2229, -987) + 220, -727], t: [-2229, groundAt(-2229, -987), -987] },
  forge: { p: [1161, groundAt(1421, 1163) + 220, 1423], t: [1421, groundAt(1421, 1163), 1163] },
  mill: { p: [-2789, groundAt(-2529, 1413) + 220, 1673], t: [-2529, groundAt(-2529, 1413), 1413] },
  outlet: { p: [861, groundAt(1121, -587) + 220, -327], t: [1121, groundAt(1121, -587), -587] },
  overview: { p: [-1000, 1150, 2000], t: [0, 0, 300] },
  village: { p: [SV.V.x - 80, SV.V.y + 45, SV.V.z + 85], t: [SV.V.x, SV.V.y, SV.V.z] },
  landing: { p: [SV.shore.x - 40, SV.V.y + 20, SV.shore.z + 50], t: [SV.shore.x, 0, SV.shore.z] },
  river: { p: [RV.V.x - 70, RV.V.y + 40, RV.V.z - 80], t: [RV.V.x, RV.V.y, RV.V.z] },
  fowling: { p: [FV.V.x + 60, FV.V.y + 35, FV.V.z - 70], t: [FV.V.x, FV.V.y, FV.V.z] },
};
setProgress(42, 'Loading the world map…');
let makeVrPortal = null;
let fpPortal = null, fpPalacePortal = null, fpNordiaPortal = null, fpScandiaPortal = null, fpMagdeburgPortal = null, fpAlbionPortal = null, fpNl3Portal = null;
const worldLoads = {};

async function portalFactory() {
  if (makeVrPortal) return makeVrPortal;
  const mod = await import('./danubia.js?v=real1');
  makeVrPortal = mod.makeVrPortal;
  return makeVrPortal;
}

function addFowlingPortals() {
  if (fpPortal || !makeVrPortal) return;
  fpPortal = makeVrPortal('danubia', 'Danubia', 'European Federal Capital', SV.V.x - 14, fpGroundAt(SV.V.x - 14, SV.V.z + 5), SV.V.z + 5, faceTo(SV.V.x - 14, SV.V.z + 5, SV.V.x - 6, SV.V.z + 9));
  fpPalacePortal = makeVrPortal('palaces', 'Palaces', '17 Palaces & Conservatory', SV.V.x - 12, fpGroundAt(SV.V.x - 12, SV.V.z + 13), SV.V.z + 13, faceTo(SV.V.x - 12, SV.V.z + 13, SV.V.x - 6, SV.V.z + 9));
  fpGroup.add(fpPortal.group, fpPalacePortal.group);
  fpNordiaPortal = makeVrPortal('nordia', 'Nordia', 'Nordic Federal Capital', SV.V.x - 16, fpGroundAt(SV.V.x - 16, SV.V.z - 3), SV.V.z - 3, faceTo(SV.V.x - 16, SV.V.z - 3, SV.V.x, SV.V.z));
  fpScandiaPortal = makeVrPortal('scandia', 'Scandia', 'Svinesund · Norway–Sweden', SV.V.x - 24, fpGroundAt(SV.V.x - 24, SV.V.z - 3), SV.V.z - 3, faceTo(SV.V.x - 24, SV.V.z - 3, SV.V.x, SV.V.z));
  fpMagdeburgPortal = makeVrPortal('magdeburg', 'Magdeburg', 'Elbe–Mittelland · Imperial Capital', SV.V.x - 24, fpGroundAt(SV.V.x - 24, SV.V.z + 5), SV.V.z + 5, faceTo(SV.V.x - 24, SV.V.z + 5, SV.V.x, SV.V.z));
  fpAlbionPortal = makeVrPortal('albion', 'Albion', 'UK Federal Capital · Venonis Core', SV.V.x + 16, fpGroundAt(SV.V.x + 16, SV.V.z - 3), SV.V.z - 3, faceTo(SV.V.x + 16, SV.V.z - 3, SV.V.x, SV.V.z));
  fpNl3Portal = makeVrPortal('tristate', 'Rhenania', 'Tristate Capital · Groene Hart Oval', SV.V.x + 16, fpGroundAt(SV.V.x + 16, SV.V.z + 5), SV.V.z + 5, faceTo(SV.V.x + 16, SV.V.z + 5, SV.V.x, SV.V.z));
  fpGroup.add(fpNordiaPortal.group, fpScandiaPortal.group, fpMagdeburgPortal.group, fpAlbionPortal.group, fpNl3Portal.group);
}

function addDanubiaPortals() {
  if (!danubia || !makeVrPortal || danubia._portalsAdded) return;
  danubia._portalsAdded = true;
  const danPalacePortal = makeVrPortal('palaces', 'Palaces', '17 Palaces & Conservatory', 22, danubia.groundAt(22, 18), 18, faceTo(22, 18, 0, 26));
  danubia.group.add(danPalacePortal.group);
  danubia.portals.push(danPalacePortal.hitMesh);
  const danNordiaPortal = makeVrPortal('nordia', 'Nordia', 'Nordic Federal Capital', -22, danubia.groundAt(-22, 18), 18, faceTo(-22, 18, 0, 26));
  danubia.group.add(danNordiaPortal.group);
  danubia.portals.push(danNordiaPortal.hitMesh);
  const danMagdeburgPortal = makeVrPortal('magdeburg', 'Magdeburg', 'North-Central European Capital · 606 km NW', -22, danubia.groundAt(-22, 34), 34, faceTo(-22, 34, 0, 26));
  danubia.group.add(danMagdeburgPortal.group);
  danubia.portals.push(danMagdeburgPortal.hitMesh);
  const danAlbionPortal = makeVrPortal('albion', 'Albion', 'UK Federal Capital · Venonis Core', 0, danubia.groundAt(0, 28), 28, faceTo(0, 28, 0, 12));
  danubia.group.add(danAlbionPortal.group);
  danubia.portals.push(danAlbionPortal.hitMesh);
}

async function ensureWorld(name) {
  name = resolveWorldTarget(name);
  if (!name || name === 'world' || name === 'fowling' || name === 'palaces') {
    if (name === 'fowling') { await portalFactory(); addFowlingPortals(); }
    return;
  }
  if (worldLoads[name]) return worldLoads[name];
  worldLoads[name] = (async () => {
    setProgress(Math.min(88, loadPct + 8), 'Loading ' + name + '…');
    await portalFactory();
    if (name === 'danubia' && !danubia) {
      const mod = await import('./danubia.js?v=real1');
      makeVrPortal = mod.makeVrPortal;
      danubia = await mod.buildDanubia(waterMat, renderer);
      danubia.group.visible = false;
      scene.add(danubia.group);
      Object.assign(views, danubia.views);
      addDanubiaPortals();
      addFowlingPortals();
    } else if (name === 'nordia' && !nordia) {
      nordia = await (await import('./nordia.js?v=real1')).buildNordia(waterMat, renderer);
      nordia.group.visible = false; scene.add(nordia.group); Object.assign(views, nordia.views);
    } else if (name === 'scandia' && !scandia) {
      scandia = await (await import('./scandia.js?v=real1')).buildScandia(waterMat, renderer);
      scandia.group.visible = false; scene.add(scandia.group); Object.assign(views, scandia.views);
    } else if (name === 'magdeburg' && !magdeburg) {
      magdeburg = await (await import('./magdeburg.js?v=real1')).buildMagdeburg(waterMat, renderer);
      magdeburg.group.visible = false; scene.add(magdeburg.group); Object.assign(views, magdeburg.views);
    } else if (name === 'albion' && !albion) {
      albion = await (await import('./albion.js?v=real1')).buildAlbion(waterMat, renderer);
      albion.group.visible = false; scene.add(albion.group); Object.assign(views, albion.views);
    } else if (name === 'tristate' && !nl3) {
      nl3 = await (await import('./nl3.js?v=real1')).buildNL3(renderer);
      nl3.group.visible = false; scene.add(nl3.group); Object.assign(views, nl3.views);
    } else if (isRomanWorld(name) && !romanOf(name)) {
      let built = null;
      if (name === 'roma') built = await (await import('./roma.js?v=vesta1')).buildRoma();
      else if (name === 'carthage') built = await (await import('./carthage.js?v=world3')).buildCarthage();
      else if (name === 'lugdunum') built = await (await import('./lugdunum.js?v=world3')).buildLugdunum();
      else if (name === 'mogontiacum') built = await (await import('./mogontiacum.js?v=world3')).buildMogontiacum();
      else if (name === 'florentia') built = await (await import('./florentia.js?v=imp1')).buildFlorentia();
      else built = await (await import('./fortresses.js?v=imp1')).buildFortressWorld(name);
      if (name === 'roma') roma = built;
      else if (name === 'carthage') carthage = built;
      else if (name === 'lugdunum') lugdunum = built;
      else if (name === 'mogontiacum') mogontiacum = built;
      else if (name === 'florentia') florentia = built;
      else if (name === 'constantinople') constantinople = built;
      else if (name === 'prague') prague = built;
      else if (name === 'warsaw') warsaw = built;
      else if (name === 'olomouc') olomouc = built;
      else if (name === 'wroclaw') wroclaw = built;
      else if (name === 'regensburg') regensburg = built;
      built.group.visible = false;
      scene.add(built.group);
      for (const [k, v] of Object.entries(built.views || {})) views[name + ':' + k] = v;
    }
  })().catch((err) => {
    worldLoads[name] = null;
    status('Could not load ' + name + '. Use Home or the World Map to leave.');
    throw err;
  });
  return worldLoads[name];
}

async function ensurePalaces() {
  if (palaces) return palaces;
  if (!palacesLoading) {
    status('Loading 17 Palaces & Botanical Conservatory…');
    palacesLoading = Promise.resolve(buildPalacesShowcase()).then((p) => {
      palaces = p;
      palaces.group.visible = (activeWorld === 'palaces');
      scene.add(palaces.group);
      Object.assign(views, palaces.views);
      status('');
      return palaces;
    }).catch((err) => {
      palacesLoading = null;
      status('Failed to load Palaces showcase.');
      console.error(err);
      throw err;
    });
  }
  return palacesLoading;
}

const activeGroundMeshes = () => (romanOf(activeWorld)) ? romanOf(activeWorld).groundMeshes : (activeWorld === 'danubia' && danubia) ? danubia.groundMeshes : (activeWorld === 'nordia' && nordia) ? nordia.groundMeshes : (activeWorld === 'scandia' && scandia) ? scandia.groundMeshes : (activeWorld === 'magdeburg' && magdeburg) ? magdeburg.groundMeshes : (activeWorld === 'albion' && albion) ? albion.groundMeshes : (activeWorld === 'tristate' && nl3) ? nl3.groundMeshes : (activeWorld === 'palaces' && palaces) ? palaces.groundMeshes : ground;
const activePortals = () => (romanOf(activeWorld)) ? romanOf(activeWorld).portals : (activeWorld === 'danubia' && danubia) ? danubia.portals : (activeWorld === 'nordia' && nordia) ? nordia.portals : (activeWorld === 'scandia' && scandia) ? scandia.portals : (activeWorld === 'magdeburg' && magdeburg) ? magdeburg.portals : (activeWorld === 'albion' && albion) ? albion.portals : (activeWorld === 'tristate' && nl3) ? nl3.portals : (activeWorld === 'palaces' && palaces) ? palaces.portals : [fpPortal, fpPalacePortal, fpNordiaPortal, fpScandiaPortal, fpMagdeburgPortal, fpAlbionPortal, fpNl3Portal].filter(Boolean).map((p) => p.hitMesh);
const activeXrSpots = () => (romanOf(activeWorld) && romanOf(activeWorld).xrSpots && romanOf(activeWorld).xrSpots.length) ? romanOf(activeWorld).xrSpots : (activeWorld === 'danubia' && danubia) ? danubia.xrSpots : (activeWorld === 'nordia' && nordia) ? nordia.xrSpots : (activeWorld === 'scandia' && scandia) ? scandia.xrSpots : (activeWorld === 'magdeburg' && magdeburg) ? magdeburg.xrSpots : (activeWorld === 'albion' && albion) ? albion.xrSpots : (activeWorld === 'tristate' && nl3) ? nl3.xrSpots : (activeWorld === 'palaces' && palaces) ? palaces.xrSpots : xrSpots;

function showBanner(text) {
  const c = flyTag.userData.c, g = c.getContext('2d');
  g.clearRect(0, 0, 256, 64);
  g.fillStyle = 'rgba(19,41,75,.92)'; g.beginPath(); g.roundRect(4, 8, 248, 48, 24); g.fill();
  g.strokeStyle = '#C59B27'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#fff'; g.font = 'bold 20px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 33);
  flyTag.userData.t.needsUpdate = true; flyTagT = 2.6; flyTag.material.opacity = 1; flyTag.visible = true;
}

let handoffCooldownUntil = 0;
const unitsPerKmFor = (name) => { const b = worldMap.getBuild(name === 'tristate' ? 'tristate' : name); return (b && b.unitsPerKm) || 1000; };

// Zoom into a build from the World Map: keep the same altitude & viewing direction so the
// transition is continuous (world km -> local build units).
function enterBuildFromMap(build, distKm) {
  handoffCooldownUntil = performance.now() + 700;
  const dir = camera.position.clone().sub(controls.target).normalize();
  if (dir.y < 0.3) { dir.y = 0.6; dir.normalize(); }
  switchWorld(build.id, { instant: true, fromWorldMap: true });
  const upk = build.unitsPerKm || 1000;
  const d = Math.max(0.3, Math.min(31, distKm)) * upk;
  const t = controls.target.clone();
  if (build.id === 'tristate') t.set(0, 0, 0);
  if (isRomanWorld(build.id)) { const ov = views[build.id + ':t-overview']; if (ov) t.set(ov.t[0], 0, ov.t[2]); }
  fly = null;
  controls.target.copy(t);
  camera.position.copy(t).addScaledVector(dir, d);
  controls.update();
}

function focusWorldRegion(region, opts = {}) {
  if (activeWorld !== 'world') {
    switchWorld('world', { instant: opts.instant, region });
    return;
  }
  const dcBtn = $('dc-jump-btn');
  if (dcBtn) dcBtn.style.display = 'none';
  const aspScale = camera.aspect < 1 ? Math.min(2.35, 1.15 / Math.max(0.42, camera.aspect)) : 1.0;
  let tPos, cPos;
  if (region === 'europe') {
    const [cx, cz] = worldMap.latLonToXZ(53.2, 7.5);
    tPos = new THREE.Vector3(cx, 0, cz);
    cPos = new THREE.Vector3(cx, 2400 * aspScale, cz + 1350 * aspScale);
  } else if (region === 'americas') {
    const [cx, cz] = worldMap.latLonToXZ(40.5, -74.0);
    tPos = new THREE.Vector3(cx, 0, cz);
    cPos = new THREE.Vector3(cx, 1250 * aspScale, cz + 720 * aspScale);
  } else {
    // Full unified view showing Americas (Fowling Pond & D.C.) + all 4 European Capitals + Palaces
    const [cx, cz] = worldMap.latLonToXZ(48.5, -28.0);
    tPos = new THREE.Vector3(cx, 0, cz);
    cPos = new THREE.Vector3(cx, 9200 * aspScale, cz + 3200 * aspScale);
  }
  if (opts.instant) {
    fly = null;
    camera.position.copy(cPos);
    controls.target.copy(tPos);
    controls.update();
  } else {
    fly = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: cPos, q1: tPos };
  }
}

function enterWorldMap(opts = {}) {
  const fromBuild = worldMap.getBuild(opts.focusBuild || activeWorld);
  handoffCooldownUntil = performance.now() + 650;
  switchWorld('world', { instant: true, keepUrl: opts.keepUrl, skipDefaultCamera: true });
  const dcBtn = $('dc-jump-btn');
  if (dcBtn) dcBtn.style.display = 'none';
  if (fromBuild && opts.distKm) {
    const tPos = new THREE.Vector3(fromBuild.x, 0, fromBuild.z);
    const dir = opts.dir ? opts.dir.clone().normalize() : new THREE.Vector3(0, 0.78, 0.62).normalize();
    if (dir.y < 0.35) { dir.y = 0.55; dir.normalize(); }
    const cPos = tPos.clone().addScaledVector(dir, opts.distKm);
    fly = null;
    camera.position.copy(cPos);
    controls.target.copy(tPos);
    controls.update();
  } else {
    focusWorldRegion(opts.region || 'all', { instant: opts.instant });
  }
}

async function switchWorld(name, opts = {}) {
  name = resolveWorldTarget(name);
  if (name !== 'world' && name !== 'danubia' && name !== 'nordia' && name !== 'scandia' && name !== 'magdeburg' && name !== 'albion' && name !== 'tristate' && name !== 'fowling' && name !== 'palaces' && !isRomanWorld(name)) return;
  try { await ensureWorld(name); } catch (err) { console.error(err); return; }
  if (name === 'palaces') await ensurePalaces();
  if (isRomanWorld(name) && !romanOf(name)) return;
  activeWorld = name;
  worldMap.group.visible = (name === 'world');
  const dcJump = $('dc-jump-btn');
  if (dcJump && name === 'world') dcJump.style.display = 'none';
  syncDesktopMouseButtons();
  fpGroup.visible = (name === 'fowling');
  if (danubia) danubia.group.visible = (name === 'danubia');
  if (nordia) nordia.group.visible = (name === 'nordia');
  if (scandia) scandia.group.visible = (name === 'scandia');
  if (magdeburg) magdeburg.group.visible = (name === 'magdeburg');
  if (albion) albion.group.visible = (name === 'albion');
  if (nl3) nl3.group.visible = (name === 'tristate');
  for (const [id, w] of Object.entries(romanWorlds())) if (w) w.group.visible = (name === id);
  const isPbrCap = name in PBR_CAPITAL_OPTS;
  document.body.classList.toggle('pbr-capital', isPbrCap);
  if (isPbrCap) {
    realismEnv.activate(realismEnv.getMode(), PBR_CAPITAL_OPTS[name]);
    if (phoneLike()) renderer.shadowMap.enabled = false;
    setMagdeburgLight(realismEnv.getMode());
  } else {
    realismEnv.deactivate();
    const clearAir = (name === 'albion' || name === 'tristate' || isRomanWorld(name));
    if (scene.fog && 'near' in scene.fog) { scene.fog.near = clearAir ? 3200 : 700; scene.fog.far = clearAir ? 22000 : 6000; }
  }
  syncViewSelect(name);
  if (palaces) palaces.group.visible = (name === 'palaces');
  document.body.classList.toggle('world-world', name === 'world');
  document.body.classList.toggle('world-danubia', name === 'danubia');
  document.body.classList.toggle('world-nordia', name === 'nordia');
  document.body.classList.toggle('world-scandia', name === 'scandia');
  document.body.classList.toggle('world-magdeburg', name === 'magdeburg');
  document.body.classList.toggle('world-albion', name === 'albion');
  document.body.classList.toggle('world-tristate', name === 'tristate');
  document.body.classList.toggle('world-palaces', name === 'palaces');
  document.body.classList.toggle('world-roman', isRomanWorld(name));
  for (const id of Object.keys(ROMAN_WORLDS)) document.body.classList.toggle('world-' + id, name === id);
  document.querySelectorAll('[data-world]').forEach(b => b.classList.toggle('active', b.dataset.world === name));
  const titleEl = $('info-title'), bodyWorld = $('info-world'), bodyFp = $('info-fp'), bodyDan = $('info-danubia'), bodyNor = $('info-nordia'), bodySca = $('info-scandia'), bodyMag = $('info-magdeburg'), bodyAlb = $('info-albion'), bodyNl3 = $('info-tristate'), bodyPal = $('info-palaces');
  if (titleEl) titleEl.textContent = name === 'world' ? 'VR · Unified World Map' : name === 'danubia' ? 'VR · Danubia' : name === 'nordia' ? 'VR · Nordia' : name === 'scandia' ? 'VR · Scandia' : name === 'magdeburg' ? 'VR · Magdeburg' : name === 'albion' ? 'VR · Albion' : name === 'tristate' ? 'VR · Rhenania' : name === 'palaces' ? 'VR · Palaces' : isRomanWorld(name) ? ROMAN_WORLDS[name].title : 'VR · Fowling Pond';
  if (bodyWorld) bodyWorld.style.display = name === 'world' ? '' : 'none';
  if (bodyFp) bodyFp.style.display = name === 'fowling' ? '' : 'none';
  if (bodyDan) bodyDan.style.display = name === 'danubia' ? '' : 'none';
  if (bodyNor) bodyNor.style.display = name === 'nordia' ? '' : 'none';
  if (bodySca) bodySca.style.display = name === 'scandia' ? '' : 'none';
  if (bodyMag) bodyMag.style.display = name === 'magdeburg' ? '' : 'none';
  if (bodyAlb) bodyAlb.style.display = name === 'albion' ? '' : 'none';
  if (bodyNl3) bodyNl3.style.display = name === 'tristate' ? '' : 'none';
  if (bodyPal) bodyPal.style.display = name === 'palaces' ? '' : 'none';

  const targetPalaceSpot = (name === 'palaces') ? (resolvePalaceSpot(opts.spot) || currentPalaceSpot || 'blenheim-palace') : null;
  if (targetPalaceSpot) {
    currentPalaceSpot = targetPalaceSpot;
    const sel = $('palace-select');
    if (sel) sel.value = targetPalaceSpot;
  }

  if (!opts.keepUrl) {
    try {
      const u = new URL(location.href);
      if (name === 'world') u.searchParams.set('spot', 'world');
      else if (name === 'danubia') u.searchParams.set('spot', 'danubia');
      else if (name === 'nordia') u.searchParams.set('spot', 'nordia');
      else if (name === 'scandia') u.searchParams.set('spot', 'scandia');
      else if (name === 'magdeburg') u.searchParams.set('spot', 'magdeburg');
    else if (name === 'albion') u.searchParams.set('spot', 'albion');
    else if (name === 'tristate') u.searchParams.set('spot', 'rhenania');
      else if (name === 'palaces') u.searchParams.set('spot', targetPalaceSpot || 'blenheim-palace');
      else if (isRomanWorld(name)) u.searchParams.set('spot', name);
      else u.searchParams.delete('spot');
      history.replaceState(null, '', u.pathname + u.search);
    } catch (e) {}
  }

  spotIdx = 0;
  if (renderer.xr.isPresenting) {
    const xrTarget = (name === 'palaces' && palaces && palaces.xrSpotById[targetPalaceSpot])
      ? palaces.xrSpotById[targetPalaceSpot]()
      : activeXrSpots()[0]();
    placeRig(xrTarget);
    showBanner((xrTarget && xrTarget.banner) || (name === 'danubia' ? 'DANUBIA CAPITAL' : name === 'nordia' ? 'NORDIA CAPITAL' : name === 'scandia' ? 'SCANDIA · SVINESUND · NORWAY–SWEDEN' : name === 'magdeburg' ? 'MAGDEBURG · IMPERIAL CAPITAL · ELBE' : name === 'albion' ? 'ALBION · UK FEDERAL CAPITAL' : name === 'tristate' ? 'RHENANIA · TRISTATE CITY CAPITAL' : name === 'palaces' ? 'PALACES SHOWCASE' : isRomanWorld(name) ? ROMAN_WORLDS[name].banner : 'FOWLING POND 1600'));
  } else if (name === 'world') {
    if (!opts.skipDefaultCamera) focusWorldRegion(opts.region || 'all', { instant: !!opts.instant });
  } else {
    const viewKey = opts.fromWorldMap
      ? (name === 'tristate' ? 't-oval-high' : name === 'danubia' ? 'd-city' : name === 'nordia' ? 'n-overview' : name === 'scandia' ? 's-overview' : name === 'magdeburg' ? 'm-overview' : name === 'albion' ? 'a-overview' : name === 'palaces' ? targetPalaceSpot : isRomanWorld(name) ? name + ':t-overview' : 'overview')
      : (name === 'danubia' ? 'd-city' : name === 'nordia' ? 'n-overview' : name === 'scandia' ? 's-overview' : name === 'magdeburg' ? 'm-overview' : name === 'albion' ? 'a-overview' : name === 'tristate' ? 't-arrival' : name === 'palaces' ? targetPalaceSpot : isRomanWorld(name) ? name + ':t-overview' : 'overview');
    const v = views[viewKey];
    if (v) {
      if (opts.instant) {
        fly = null;
        camera.position.set(...v.p); controls.target.set(...v.t); controls.update();
      } else {
        goTo(viewKey);
      }
    }
  }
  if (!opts.keepStatus) status('');
}

async function goToPalace(spotId, opts = {}) {
  const resolved = resolvePalaceSpot(spotId) || 'blenheim-palace';
  if (activeWorld !== 'palaces') {
    await switchWorld('palaces', { spot: resolved, instant: opts.instant, keepUrl: opts.keepUrl });
    return;
  }
  currentPalaceSpot = resolved;
  const sel = $('palace-select');
  if (sel) sel.value = resolved;
  if (!opts.keepUrl) {
    try {
      const u = new URL(location.href);
      u.searchParams.set('spot', resolved);
      history.replaceState(null, '', u.pathname + u.search);
    } catch (e) {}
  }
  const v = views[resolved];
  if (renderer.xr.isPresenting && palaces && palaces.xrSpotById[resolved]) {
    const xrT = palaces.xrSpotById[resolved]();
    placeRig(xrT);
    if (xrT.banner) showBanner(xrT.banner);
  } else if (v) {
    if (opts.instant) { fly = null; camera.position.set(...v.p); controls.target.set(...v.t); controls.update(); }
    else goTo(resolved);
  }
}

// Populate Palaces dropdown & wire prev/next/quick-jump controls
{
  const sel = $('palace-select');
  if (sel) {
    for (const sp of PALACE_SPOTS) {
      const opt = document.createElement('option');
      opt.value = sp.id;
      opt.textContent = sp.label;
      sel.appendChild(opt);
    }
    sel.addEventListener('change', () => goToPalace(sel.value));
  }
  const stepPalace = (dir) => {
    const idx = Math.max(0, PALACE_SPOTS.findIndex(s => s.id === currentPalaceSpot));
    const next = PALACE_SPOTS[(idx + dir + PALACE_SPOTS.length) % PALACE_SPOTS.length];
    goToPalace(next.id);
  };
  const pPrev = $('palace-prev'), pNext = $('palace-next');
  if (pPrev) pPrev.addEventListener('click', () => stepPalace(-1));
  if (pNext) pNext.addEventListener('click', () => stepPalace(1));
  document.querySelectorAll('[data-palace]').forEach(b => b.addEventListener('click', () => goToPalace(b.dataset.palace)));
}

let fly = null;
function goTo(name) { const v = views[name]; if (!v) return; fly = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: new THREE.Vector3(...v.p), q1: new THREE.Vector3(...v.t) }; }
camera.position.set(...views.overview.p); controls.target.set(...views.overview.t);
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => goTo(b.dataset.view)));
document.querySelectorAll('[data-world]').forEach(b => b.addEventListener('click', () => switchWorld(b.dataset.world)));
document.querySelectorAll('[data-world-focus]').forEach(b => b.addEventListener('click', () => focusWorldRegion(b.dataset.worldFocus)));
{
  const provBtn = $('provinces-toggle');
  const syncProvBtn = () => { if (provBtn) { const on = worldMap.getProvincesVisible(); provBtn.classList.toggle('on', on); provBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); provBtn.textContent = on ? 'Provinces: On' : 'Provinces: Off'; } };
  if (provBtn) provBtn.addEventListener('click', () => { worldMap.setProvincesVisible(!worldMap.getProvincesVisible()); syncProvBtn(); });
  syncProvBtn();
  const bindLayerToggle = (id, getFn, setFn, label) => {
    const b = $(id);
    if (!b || !getFn || !setFn) return;
    const sync = () => { const on = getFn(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = label + (on ? ': On' : ': Off'); };
    b.addEventListener('click', () => { setFn(!getFn()); sync(); });
    sync();
  };
  bindLayerToggle('roads-toggle', worldMap.getRomanRoadsVisible, worldMap.setRomanRoadsVisible, 'Roman Roads');
  bindLayerToggle('hsr-toggle', worldMap.getHsrVisible, worldMap.setHsrVisible, 'HSR');
  bindLayerToggle('legions-toggle', worldMap.getLegionsVisible, worldMap.setLegionsVisible, 'Legions');

  const expSel = $('explore-select');
  if (expSel) {
    expSel.addEventListener('change', () => {
      const val = expSel.value;
      if (!val) return;
      if (val.startsWith('palace:')) goToPalace(val.slice(7));
      else if (val.startsWith('href:')) location.href = val.slice(5);
      else if (val === 'franconia') focusMapOnlyBuild(worldMap.getBuild('franconia'));
      else if (val === 'ksiaz') focusMapOnlyBuild(worldMap.getBuild('ksiaz'));
      else switchWorld(val);
      expSel.value = '';
    });
  }
}

function zoomBy(factor) {
  fly = null;
  worldFlight = null;
  const off = camera.position.clone().sub(controls.target);
  const minD = activeWorld === 'world' ? 4 : 8;
  const maxD = activeWorld === 'world' ? 28000 : Math.max(16000, 40 * unitsPerKmFor(activeWorld));
  const nextLen = Math.max(minD, Math.min(maxD, off.length() * factor));
  off.setLength(nextLen);
  camera.position.copy(controls.target).add(off);
  controls.update();
}
if ($('zoom-in')) $('zoom-in').addEventListener('click', () => zoomBy(0.55));
if ($('zoom-out')) $('zoom-out').addEventListener('click', () => zoomBy(1.85));

// Tap / click any 3D build marker on the Unified World Map to fly right into it
{
  let tapDown = null;
  const mapRay = new THREE.Raycaster();
  const tapNdc = new THREE.Vector2();
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (activeWorld !== 'world' || e.button > 0) return;
    tapDown = { x: e.clientX, y: e.clientY, t: performance.now() };
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (activeWorld !== 'world' || !tapDown) return;
    const moved = Math.hypot(e.clientX - tapDown.x, e.clientY - tapDown.y);
    const dtTap = performance.now() - tapDown.t;
    tapDown = null;
    if (moved > 10 || dtTap > 500) return;
    const rect = renderer.domElement.getBoundingClientRect();
    tapNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    tapNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    mapRay.setFromCamera(tapNdc, camera);
    const hitBuild = worldMap.raycastBuild(mapRay);
    if (!hitBuild) return;
    if (hitBuild.mapOnly) {
      focusMapOnlyBuild(hitBuild);
    } else if (hitBuild.externalUrl) {
      const tPos = new THREE.Vector3(hitBuild.x, 0, hitBuild.z);
      const cPos = new THREE.Vector3(hitBuild.x, 26, hitBuild.z + 18);
      fly = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: cPos, q1: tPos };
      const dcBtn = $('dc-jump-btn');
      if (dcBtn) dcBtn.style.display = 'inline-flex';
      status('Washington, D.C. · Tap "Open Washington, D.C. 3D/VR" to enter full White House & Federal Diamond');
    } else {
      handoffCooldownUntil = performance.now() + 800;
      switchWorld(hitBuild.id);
    }
  });
}
// Desktop: horizontal wheel / trackpad swipe and Shift+wheel pan sideways (world map); arrow keys / WASD pan (scaled to zoom distance) in every city and the world map.
{
  const panByPixels = (dx, dy) => {
    const el = renderer.domElement;
    const dist = camera.position.distanceTo(controls.target) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const h = el.clientHeight || 1;
    camera.updateMatrixWorld();
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = controls.screenSpacePanning ? new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1) : new THREE.Vector3().crossVectors(camera.up, right.clone());
    const move = right.multiplyScalar(-2 * dx * dist / h * controls.panSpeed).add(up.multiplyScalar(2 * dy * dist / h * controls.panSpeed));
    camera.position.add(move); controls.target.add(move); controls.update();
  };
  const cancelFlights = () => { fly = null; worldFlight = null; };
  const desktopWorldMap = () => activeWorld === 'world' && controls.enabled && !flyOn && !renderer.xr.isPresenting;
  const desktopNav = () => controls.enabled && !flyOn && !renderer.xr.isPresenting;
  renderer.domElement.addEventListener('wheel', (e) => {
    if (!desktopWorldMap() || !controls.enablePan || e.ctrlKey || e.metaKey) return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? (renderer.domElement.clientHeight || 1) : 1;
    let dx = e.deltaX * unit, dy = e.deltaY * unit;
    if (e.shiftKey && dx === 0) { dx = dy; dy = 0; }
    if (dx === 0 || Math.abs(dx) <= Math.abs(dy)) return; // vertical wheel keeps zooming
    e.preventDefault(); e.stopImmediatePropagation();
    cancelFlights();
    panByPixels(-dx, 0); // swipe/scroll right shows what is to the right
  }, { capture: true, passive: false });
  addEventListener('keydown', (e) => {
    if (!desktopNav() || !controls.enablePan) return;
    const keyPan = { ArrowLeft: [1, 0], KeyA: [1, 0], ArrowRight: [-1, 0], KeyD: [-1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] }[e.code];
    if (!keyPan) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''))) return;
    e.preventDefault();
    cancelFlights();
    const step = Math.max(24, (renderer.domElement.clientHeight || 1) * 0.06);
    panByPixels(keyPan[0] * step, keyPan[1] * step);
  });
  controls.addEventListener('start', () => { if (activeWorld === 'world') cancelFlights(); });
}
let worldFlight = null;
async function flyBetweenWorlds(targetWorld) {
  targetWorld = resolveWorldTarget(targetWorld);
  if (targetWorld === 'world') { if (activeWorld !== 'world') enterWorldMap({ instant: !renderer.xr.isPresenting ? false : true }); return; }
  if (targetWorld === activeWorld) return;
  if (renderer.xr.isPresenting) {
    showBanner(targetWorld === 'albion' ? 'FLYING TO ALBION · UK FEDERAL CAPITAL' : targetWorld === 'tristate' ? 'FLYING TO RHENANIA · TRISTATE CAPITAL' : targetWorld === 'danubia' ? 'FLYING TO DANUBIA' : targetWorld === 'nordia' ? 'FLYING TO NORDIA' : targetWorld === 'scandia' ? 'FLYING TO SCANDIA · SVINESUND' : 'FLYING TO FOWLING POND 1600');
    await switchWorld(targetWorld);
    return;
  }
  const destViewKey = targetWorld === 'albion' ? 'a-overview' : targetWorld === 'tristate' ? 't-arrival' : targetWorld === 'danubia' ? 'd-city' : targetWorld === 'nordia' ? 'n-overview' : targetWorld === 'scandia' ? 's-overview' : 'overview';
  const startP = camera.position.clone();
  const startT = controls.target.clone();
  const climbP = startP.clone().add(new THREE.Vector3(0, 680, -320));
  const climbT = startT.clone().add(new THREE.Vector3(0, 140, -240));
  fly = null;
  status(targetWorld === 'albion' ? 'Flying to Albion · Venonis Citadel, High Cross…' : targetWorld === 'tristate' ? 'Flying to Rhenania (NL3 Groene Hart Oval) · Tristate City Capital…' : targetWorld === 'danubia' ? 'Flying to Danubia…' : targetWorld === 'nordia' ? 'Flying to Nordia…' : targetWorld === 'scandia' ? 'Flying to Scandia · Svinesund / Iddefjord…' : 'Flying to Fowling Pond 1600…');
  worldFlight = { phase: 'climb', t0: performance.now(), dur: 1500, targetWorld, destViewKey, p0: startP, q0: startT, p1: climbP, q1: climbT };
}
document.querySelectorAll('[data-fly-world]').forEach(b => b.addEventListener('click', () => flyBetweenWorlds(b.dataset.flyWorld)));
$('night').addEventListener('click', () => setNight(!night));
if ($('light-mode-btn')) $('light-mode-btn').addEventListener('click', () => setMagdeburgLight(realismEnv.cycleMode()));
if ($('view-select')) $('view-select').addEventListener('change', (e) => { if (e.target.value) { goTo(e.target.value); e.target.value = ''; } });
$('info-toggle').addEventListener('click', () => $('info').classList.toggle('hide'));
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
renderer.domElement.addEventListener('dblclick', (e) => { if (flyOn) return; ndc.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(activeGroundMeshes())[0]; if (h) { const d = camera.position.clone().sub(controls.target); fly = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), q1: h.point.clone(), p1: h.point.clone().add(d.multiplyScalar(0.5)) }; } });

// ---------- WebXR ----------
installAlwaysVrButton(renderer);
{
  const vrBtn = document.getElementById('VRButton');
  const hideVr = () => { if (vrBtn) vrBtn.hidden = true; };
  if (!navigator.xr || typeof navigator.xr.isSessionSupported !== 'function') hideVr();
  else navigator.xr.isSessionSupported('immersive-vr').then((ok) => { if (!ok) hideVr(); }).catch(hideVr);
}
const xrSpots = [
  () => ({ x: SV.V.x - 6, z: SV.V.z + 9, face: [SV.V.x, SV.V.z] }),
  () => ({ x: SV.shore.x - Math.sin(Math.atan2(SV.shore.x - SV.V.x, SV.shore.z - SV.V.z)) * 8, z: SV.shore.z - Math.cos(Math.atan2(SV.shore.x - SV.V.x, SV.shore.z - SV.V.z)) * 8, face: [SV.shore.x, SV.shore.z] }),
  () => ({ x: RV.V.x - 5, z: RV.V.z + 8, face: [RV.shore.x, RV.shore.z] }),
  () => ({ x: FV.V.x + 5, z: FV.V.z - 6, face: [FV.shore.x, FV.shore.z] }),
];
let spotIdx = 0;
function placeRig(s) { if (!s) return; const y = s.y ?? groundAt(s.x, s.z); rig.position.set(s.x, y, s.z); const yaw = (typeof s.yaw === 'number') ? s.yaw : Math.atan2(-(s.face[0] - s.x), -(s.face[1] - s.z)); rig.rotation.set(0, yaw, 0); if (s.banner && renderer.xr.isPresenting) showBanner(s.banner); }
const savedCam = { p: new THREE.Vector3(), t: new THREE.Vector3() };
renderer.xr.addEventListener('sessionstart', () => { if (flyOn) { flyOn = false; resetFlyUi(); handBackToOrbit(); } landing = false; flyVel.set(0, 0, 0); savedCam.p.copy(camera.position); savedCam.t.copy(controls.target); controls.enabled = false; placeRig(activeXrSpots()[0]()); document.body.classList.add('in-xr'); });
renderer.xr.addEventListener('sessionend', () => { if (flyOn) { flyOn = false; resetFlyUi(); } landing = false; flyVel.set(0, 0, 0); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); camera.position.copy(savedCam.p); controls.target.copy(savedCam.t); controls.enabled = true; document.body.classList.remove('in-xr'); });
const marker = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.6, 24), new THREE.MeshBasicMaterial({ color: 0x66ccff })); marker.rotation.x = -Math.PI / 2; marker.visible = false; scene.add(marker);
const ctrls = [0, 1].map(i => { const c = renderer.xr.getController(i); const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]); const ln = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0x99ddff })); ln.scale.z = 50; c.add(ln); rig.add(c);
  c.addEventListener('selectstart', () => c.userData.aim = true);
  c.addEventListener('selectend', () => { c.userData.aim = false; if (c.userData.portalHit) { const tw = c.userData.portalHit; c.userData.portalHit = null; marker.visible = false; flyBetweenWorlds(tw); return; } if (c.userData.hit) { const p = c.userData.hit; rig.position.set(p.x, p.y, p.z); } c.userData.hit = null; marker.visible = false; });
  return c; });
const tmpM = new THREE.Matrix4();
let snapReady = true, btnPrev = {};
const xrWalk = (dt) => {
  const s = renderer.xr.getSession(); if (!s) return;
  fin.mx = fin.mz = fin.vy = 0; fin.fast = false;
  for (const src of s.inputSources) { const gp = src.gamepad; if (!gp) continue; const ax = gp.axes.length >= 4 ? [gp.axes[2], gp.axes[3]] : [gp.axes[0], gp.axes[1]];
    const fast = gp.buttons[1] && gp.buttons[1].pressed; // squeeze = fast
    if (src.handedness === 'left' && flyOn) { fin.mx = ax[0]; fin.mz = -ax[1]; fin.fast = fin.fast || !!fast; }
    else if (src.handedness === 'left') { if (Math.abs(ax[0]) > 0.15 || Math.abs(ax[1]) > 0.15) { const dir = new THREE.Vector3(); camera.getWorldDirection(dir); dir.y = 0; dir.normalize(); const right = new THREE.Vector3(-dir.z, 0, dir.x); const sp = (fast ? 40 : 5) * dt; rig.position.addScaledVector(dir, -ax[1] * sp).addScaledVector(right, ax[0] * sp); const gy = Math.max(groundAt(rig.position.x, rig.position.z), 0); rig.position.y = rig.position.y > gy + 0.01 ? Math.max(gy, rig.position.y - 25 * dt) : gy; } }
    if (src.handedness === 'right' && flyOn) { fin.vy = -ax[1]; fin.fast = fin.fast || !!fast; }
    if (src.handedness === 'right') { if (Math.abs(ax[0]) > 0.7 && (!flyOn || Math.abs(ax[1]) < 0.6) && snapReady) { rig.rotation.y -= Math.sign(ax[0]) * Math.PI / 6; snapReady = false; } if (Math.abs(ax[0]) < 0.3) snapReady = true; }
    const key = src.handedness; const b3 = gp.buttons[3] && gp.buttons[3].pressed, b4 = gp.buttons[4] && gp.buttons[4].pressed, b5 = gp.buttons[5] && gp.buttons[5].pressed; const prev = btnPrev[key] || {};
    if (b3 && !prev.b3) { setFly(!flyOn); try { const h = gp.hapticActuators && gp.hapticActuators[0]; if (h && h.pulse) h.pulse(0.4, 90); } catch (e) {} }
    if (b4 && !prev.b4) setNight(!night); if (b5 && !prev.b5) { const sp = activeXrSpots(); spotIdx = (spotIdx + 1) % sp.length; placeRig(sp[spotIdx]()); }
    btnPrev[key] = { b3, b4, b5 }; }
  flyStepVR(dt);
  for (const c of ctrls) { if (!c.userData.aim) continue; tmpM.identity().extractRotation(c.matrixWorld); ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(tmpM); ray.far = 3000; const ph = ray.intersectObjects(activePortals())[0]; const phTarget = ph && ph.object.userData ? (ph.object.userData.targetWorld || ph.object.userData.portalTarget) : null; if (phTarget) { c.userData.portalHit = resolveWorldTarget(phTarget); c.userData.hit = null; marker.position.copy(ph.point); marker.visible = true; continue; } c.userData.portalHit = null; const h = ray.intersectObjects(activeGroundMeshes())[0]; if (h) { c.userData.hit = h.point.clone(); marker.position.copy(h.point).y += 0.1; marker.visible = true; } }
};

// ---------- flying ----------
// Desktop/phone: Fly button (or F). VR: click a thumbstick. Gentle acceleration, speed cap, never below terrain.
const FLY = { base: 18, boost: 80, vbase: 9, vboost: 40, accel: 3.5 };
let flyOn = false, landing = false, flyYaw = 0, flyPitch = 0;
const flyVel = new THREE.Vector3(), fin = { mx: 0, mz: 0, vy: 0, fast: false };
const flyBtn = $('flybtn'), flyHint = $('flyhint'), keys = {}, joy = { x: 0, y: 0 }, tbtn = { up: false, down: false, fast: false };
// small FLYING / LANDING tag in front of the camera (shows in VR too)
const flyTag = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false })); sp.scale.set(0.32, 0.08, 1); sp.position.set(0, -0.2, -0.8); sp.renderOrder = 999; sp.visible = false; sp.userData.c = c; sp.userData.t = t; camera.add(sp); return sp; })();
let flyTagT = 0;
function showFlyTag(on) { const c = flyTag.userData.c, g = c.getContext('2d'); g.clearRect(0, 0, 256, 64); g.fillStyle = 'rgba(20,38,63,.85)'; g.beginPath(); g.roundRect(4, 8, 248, 48, 24); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 28px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(on ? 'FLYING' : 'LANDING', 128, 33); flyTag.userData.t.needsUpdate = true; flyTagT = 2.2; flyTag.material.opacity = 1; flyTag.visible = true; }
const _e = new THREE.Euler();
function syncAngles() { _e.setFromQuaternion(camera.quaternion, 'YXZ'); flyYaw = _e.y; flyPitch = _e.x; }
function setFly(on) {
  on = !!on; if (on === flyOn) return; flyOn = on; flyVel.set(0, 0, 0);
  resetFlyUi();
  if (renderer.xr.isPresenting) { landing = !on; showFlyTag(on); return; }
  if (on) { fly = null; controls.enabled = false; syncAngles(); showFlyTag(on); flyHint.classList.add('show'); setTimeout(() => flyHint.classList.remove('show'), 6000); }
  else handBackToOrbit();
}
function resetFlyUi() {
  document.body.classList.toggle('flying', flyOn); flyBtn.textContent = flyOn ? 'Land' : 'Fly'; flyBtn.classList.toggle('on', flyOn);
  if (!flyOn) { flyHint.classList.remove('show'); joy.x = joy.y = 0; tbtn.up = tbtn.down = tbtn.fast = false; for (const b of ['fup', 'fdown', 'ffast']) $(b).classList.remove('on'); }
}
function handBackToOrbit() { // give the camera back to the orbit controls, looking at the same spot
  fly = null; {
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir); ray.set(camera.position, dir); ray.far = 20000; const h = ray.intersectObjects(activeGroundMeshes())[0];
    if (h && h.distance > 30) controls.target.copy(h.point); else { dir.y = Math.min(dir.y, -0.1); dir.normalize(); controls.target.copy(camera.position).addScaledVector(dir, 300); }
    controls.enabled = true; controls.update(); }
}
// shared mover: velocity eases toward the stick direction; dir is where the user is looking
const _r = new THREE.Vector3(), _t = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function flyMove(pos, dir, mx, mz, vy, fast, dt, minAbove) {
  const dz = (v) => { const a = Math.abs(v); return a < 0.12 ? 0 : Math.sign(v) * (a - 0.12) / 0.88; };
  mx = dz(mx); mz = dz(mz); vy = dz(vy);
  const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; }
  vy = Math.max(-1, Math.min(1, vy));
  _r.crossVectors(dir, UP).normalize();
  const sp = fast ? FLY.boost : FLY.base;
  _t.set(0, 0, 0).addScaledVector(dir, mz * sp).addScaledVector(_r, mx * sp); _t.y += vy * (fast ? FLY.vboost : FLY.vbase);
  const cap = FLY.boost * 1.05; if (_t.length() > cap) _t.setLength(cap);
  flyVel.lerp(_t, 1 - Math.exp(-FLY.accel * dt));
  pos.addScaledVector(flyVel, dt);
  const g = Math.max(groundAt(pos.x, pos.z), 0) + minAbove;
  if (pos.y < g) { pos.y = g; if (flyVel.y < 0) flyVel.y = 0; }
  if (pos.y > 2500) { pos.y = 2500; if (flyVel.y > 0) flyVel.y = 0; }
}
const _d = new THREE.Vector3();
function flyStepVR(dt) {
  if (flyOn) { camera.getWorldDirection(_d); flyMove(rig.position, _d, fin.mx, fin.mz, fin.vy, fin.fast, dt, 0.3); }
  else if (landing) { const gy = Math.max(groundAt(rig.position.x, rig.position.z), 0); rig.position.y = Math.max(gy, rig.position.y - 25 * dt); if (rig.position.y <= gy + 0.001) landing = false; }
}
function flyStepDesktop(dt) {
  const k = (c) => keys[c] ? 1 : 0;
  const mx = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + joy.x;
  const mz = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') - joy.y;
  const vy = k('Space') + k('KeyE') + (tbtn.up ? 1 : 0) - k('ShiftLeft') - k('ShiftRight') - k('KeyQ') - (tbtn.down ? 1 : 0);
  camera.rotation.set(flyPitch, flyYaw, 0, 'YXZ'); camera.updateMatrixWorld(true); camera.getWorldDirection(_d);
  flyMove(camera.position, _d, mx, mz, vy, keys.KeyB || tbtn.fast, dt, 3);
}
flyBtn.addEventListener('click', () => setFly(!flyOn));
addEventListener('keydown', (e) => { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey) { setFly(!flyOn); return; } if (flyOn && /^(Key[WASDEQB]|Arrow.*|Space|Shift.*)$/.test(e.code)) { keys[e.code] = true; e.preventDefault(); } });
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const c in keys) keys[c] = false; });
// look by dragging (mouse or one finger) while flying
let lookId = null, lx = 0, ly = 0;
renderer.domElement.addEventListener('pointerdown', (e) => { if (!flyOn || renderer.xr.isPresenting || lookId !== null) return; lookId = e.pointerId; lx = e.clientX; ly = e.clientY; try { renderer.domElement.setPointerCapture(e.pointerId); } catch (x) {} });
renderer.domElement.addEventListener('pointermove', (e) => { if (e.pointerId !== lookId) return; flyYaw -= (e.clientX - lx) * 0.005; flyPitch = Math.max(-1.5, Math.min(1.5, flyPitch - (e.clientY - ly) * 0.005)); lx = e.clientX; ly = e.clientY; });
for (const ev of ['pointerup', 'pointercancel']) renderer.domElement.addEventListener(ev, (e) => { if (e.pointerId === lookId) lookId = null; });
// on-screen stick + hold buttons (phones)
{ const el = $('joy'), kn = $('joyk'); let id = null;
  const mv = (e) => { const r = el.getBoundingClientRect(); let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } joy.x = dx; joy.y = dy; kn.style.transform = 'translate(' + dx * 38 + 'px,' + dy * 38 + 'px)'; };
  el.addEventListener('pointerdown', (e) => { id = e.pointerId; el.setPointerCapture(e.pointerId); mv(e); e.preventDefault(); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === id) mv(e); });
  for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, (e) => { if (e.pointerId === id) { id = null; joy.x = joy.y = 0; kn.style.transform = ''; } });
  for (const [bid, key] of [['fup', 'up'], ['fdown', 'down'], ['ffast', 'fast']]) { const b = $(bid); b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); if (key === 'fast') { tbtn.fast = !tbtn.fast; b.classList.toggle('on', tbtn.fast); } else { tbtn[key] = true; b.classList.add('on'); } e.preventDefault(); });
    if (key !== 'fast') for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => { tbtn[key] = false; b.classList.remove('on'); }); }
}

// ---------- loop ----------
addEventListener('resize', () => { const sz = stageSize(); camera.aspect = sz.w / Math.max(1, sz.h); camera.updateProjectionMatrix(); renderer.setSize(sz.w, sz.h); });
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
  if (worldFlight) {
    const wf = worldFlight;
    const k = Math.min(1, (performance.now() - wf.t0) / wf.dur);
    const e = k * k * k * (k * (k * 6 - 15) + 10);
    camera.position.lerpVectors(wf.p0, wf.p1, e);
    controls.target.lerpVectors(wf.q0, wf.q1, e);
    if (k >= 1) {
      if (wf.phase === 'climb') {
        switchWorld(wf.targetWorld, { instant: true });
        const dv = views[wf.destViewKey] || views.overview;
        const p1 = new THREE.Vector3(...dv.p), q1 = new THREE.Vector3(...dv.t);
        const hiP = p1.clone().add(new THREE.Vector3(0, 620, 260));
        const hiQ = q1.clone().add(new THREE.Vector3(0, 80, 0));
        camera.position.copy(hiP); controls.target.copy(hiQ);
        worldFlight = { phase: 'descend', t0: performance.now(), dur: 1800, targetWorld: wf.targetWorld, destViewKey: wf.destViewKey, p0: hiP, q0: hiQ, p1, q1 };
      } else {
        worldFlight = null;
        status('');
      }
    }
  } else if (fly) { const k = Math.min(1, (performance.now() - fly.t0) / 1600); const e = k * k * (3 - 2 * k); camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.q0, fly.q1, e); if (flyOn) { camera.lookAt(controls.target); syncAngles(); } if (k >= 1) fly = null; }
  if (flyTagT > 0) { flyTagT -= dt; flyTag.material.opacity = Math.max(0, Math.min(1, flyTagT / 0.6)); flyTag.visible = flyTagT > 0; }
  if (!renderer.xr.isPresenting) {
    if (flyOn && activeWorld !== 'world') flyStepDesktop(dt);
    else controls.update();

    if (activeWorld === 'world') {
      const ksiazNear = !!(_ksiazFocus && Math.hypot(controls.target.x - _ksiazFocus.x, controls.target.z - _ksiazFocus.z) < 3);
      if (camera.position.y < (ksiazNear ? 3.39 : 3.5)) camera.position.y = ksiazNear ? 3.39 : 3.5;
      controls.minDistance = ksiazNear ? 0.12 : 4;
      controls.maxDistance = 28000;
      controls.maxPolarAngle = Math.PI * 0.48;
      worldMap.update(camera, controls.target);
    } else {
      controls.minDistance = 8;
      controls.maxDistance = Math.max(16000, 40 * unitsPerKmFor(activeWorld));
      controls.maxPolarAngle = Math.PI * 0.82;
      const minH = (activeWorld === 'palaces' || activeWorld === 'albion' || activeWorld === 'tristate' || isRomanWorld(activeWorld)) ? 1.2 : 3;
      const g = groundAt(camera.position.x, camera.position.z) + minH;
      if (camera.position.y < g) camera.position.y = g;
    }

    // Dynamic near/far scaling keeps depth buffer precision rock-solid on mobile Safari (zero z-fighting/blinking!)
    const camDist = Math.max(4, camera.position.distanceTo(controls.target));
    const camAlt = Math.max(1, Math.abs(camera.position.y));
    const desiredNear = activeWorld === 'world'
      ? Math.max(0.25, Math.min(camDist, camAlt * 2.2) * 0.008)
      : Math.max(0.4, Math.min(camDist, camAlt * 2.4) * 0.008);
    const desiredFar = activeWorld === 'world'
      ? Math.max(35000, camDist * 8)
      : Math.max(30000, camDist * 10);
    if (Math.abs(camera.near - desiredNear) / camera.near > 0.02 || Math.abs(camera.far - desiredFar) / camera.far > 0.02) {
      camera.near = desiredNear;
      camera.far = desiredFar;
      camera.updateProjectionMatrix();
    }

    // Keep sky dome centered on camera & scaled inside far plane so zooming out never clips
    sky.position.copy(camera.position);
    const skyScale = Math.max(1, (camera.far * 0.55) / 12000);
    sky.scale.set(skyScale, skyScale, skyScale);

    // Scale fog smoothly with altitude so zooming out never hits a grey fog wall
    if (scene.fog && 'near' in scene.fog) {
      if (activeWorld === 'world') {
        scene.fog.near = camera.far * 2;
        scene.fog.far = camera.far * 3;
      } else {
        const clearAirFog = (activeWorld === 'albion' || activeWorld === 'tristate' || isRomanWorld(activeWorld));
        const baseNear = clearAirFog ? 3200 : 1200;
        const baseFar = clearAirFog ? 24000 : 9000;
        scene.fog.near = Math.max(baseNear, camDist * 1.4);
        scene.fog.far = Math.max(baseFar, camDist * 4.5);
      }
    }

    // Seamless continuous zoom handoff: Local 3D <-> Unified World Map
    const nowMs = performance.now();
    if (!fly && !worldFlight && !flyOn && nowMs > handoffCooldownUntil) {
      if (activeWorld !== 'world' && camDist / unitsPerKmFor(activeWorld) > 32) {
        const dir = camera.position.clone().sub(controls.target).normalize();
        enterWorldMap({ focusBuild: activeWorld, distKm: 33.5, dir, instant: true });
      } else if (activeWorld === 'world') {
        const nearInfo = worldMap.nearestBuild(controls.target.x, controls.target.z);
        const dcBtn = $('dc-jump-btn');
        if (dcBtn) {
          dcBtn.style.display = (nearInfo.build && nearInfo.build.id === 'dc' && nearInfo.distKm < 90 && camDist < 120) ? 'inline-flex' : 'none';
        }
        if (camDist < 25 && nearInfo.build && nearInfo.distKm < Math.max(6, camDist * 0.45) && !nearInfo.build.externalUrl && !nearInfo.build.mapOnly) {
          handoffCooldownUntil = nowMs + 700;
          enterBuildFromMap(nearInfo.build, camDist);
        }
      }
    }

    // Compact live altitude badge (throttled every ~150ms)
    if (!renderer.userData) renderer.userData = {};
    if (!renderer.userData.lastAltT || nowMs - renderer.userData.lastAltT > 150) {
      renderer.userData.lastAltT = nowMs;
      const badge = $('alt-badge');
      if (badge) {
        if (activeWorld === 'world') {
          badge.textContent = camDist >= 1000 ? (camDist / 1000).toFixed(1) + 'k km' : Math.round(camDist) + ' km';
        } else {
          badge.textContent = camDist >= 1000 ? (camDist / 1000).toFixed(1) + ' km' : Math.round(camDist) + ' m';
        }
      }
    }
  }
  if (activeWorld === 'palaces' && palaces) palaces.tick(t);
  else {
    if (activeWorld === 'tristate' && nl3 && nl3.tick) nl3.tick(t);
    else if (activeWorld === 'magdeburg' && magdeburg && magdeburg.tick) magdeburg.tick(t);
    else if (activeWorld === 'danubia' && danubia && danubia.tick) danubia.tick(t);
    else if (activeWorld === 'nordia' && nordia && nordia.tick) nordia.tick(t);
    else if (activeWorld === 'scandia' && scandia && scandia.tick) scandia.tick(t);
    else if (activeWorld === 'albion' && albion && albion.tick) albion.tick(t);
    if (realismEnv.isActive()) realismEnv.updateCamera(camera, t);
    if (isRomanWorld(activeWorld) && romanOf(activeWorld) && romanOf(activeWorld).tick) romanOf(activeWorld).tick(t); // Rhenania train/windmill animation must not replace XR controller locomotion
    xrWalk(dt);
  }
  ripT.offset.set(t * 0.002, t * 0.0013);
  for (const S of smokeSets) { const a = S.pts.geometry.attributes.position; for (let i = 0; i < S.smoke.length; i++) { const p = S.smoke[i]; const k = (p.t + t * 0.06) % 1; a.setXYZ(i, p.x + Math.sin(t * 0.4 + p.s * 6) * k * 2.5 + k * 3, p.y + k * 14, p.z + Math.cos(t * 0.3 + p.s * 6) * k * 2); } a.needsUpdate = true; }
  for (const f of fires) { const s = 0.85 + Math.sin(t * 13 + f.position.x) * 0.1 + Math.random() * 0.08; f.scale.set(1, s, 1); }
  if (night) for (const fl of fireLights) fl.intensity = 2.6 + Math.random() * 0.8;
  if (!renderer.xr.isPresenting) updateFloatingLabels(scene, camera, renderer, activeWorld === 'world'); // world map keeps its own labels (publish fix)
  renderer.render(scene, camera);
});
if (innerWidth >= 960 && !_urlSpot) $('info').classList.remove('hide');
// Franconia (map-only capital on the unified world map): open the world map zoomed straight onto its 16-point star.
function focusMapOnlyBuild(b, opts = {}) {
  if (!b) return;
  if (activeWorld !== 'world') switchWorld('world', { instant: true, keepUrl: true, skipDefaultCamera: true });
  // frame the ~14 km star: portrait phones need a bit more height so the full star fits the narrow width
  if (b.closeView) return focusCloseBuild(b, opts);
  const aspScale = camera.aspect < 1 ? Math.min(1.35, 0.62 / Math.max(0.42, camera.aspect)) : 1.0;
  const tPos = new THREE.Vector3(b.x, 0, b.z);
  const cPos = new THREE.Vector3(b.x, 27 * aspScale, b.z + 15 * aspScale);
  if (opts.instant) { fly = null; camera.position.copy(cPos); controls.target.copy(tPos); controls.update(); }
  else fly = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: cPos, q1: tPos };
  try { const u = new URL(location.href); u.searchParams.set('spot', b.spot || b.id); history.replaceState(null, '', u.pathname + u.search); } catch (e) {}
  status(b.name + ' · ' + (b.subtitle || ''));
}
const _ksiazFocus = worldMap.getBuild('ksiaz');
// Ksiaz Castle close view: orbit target on the castle top, camera low and oblique from the south-east
// so the palace, terraced gardens, gorge and the underground cutaway are all in frame.
function focusCloseBuild(b, opts = {}) {
  if (activeWorld !== 'world') switchWorld('world', { instant: true, keepUrl: true, skipDefaultCamera: true });
  const gy = (worldMap.ksiaz && worldMap.ksiaz.root.userData.groundY) || 3.37;
  const aspScale = camera.aspect < 1 ? Math.min(1.6, 0.62 / Math.max(0.42, camera.aspect)) : 1.0;
  const tPos = new THREE.Vector3(b.x, gy - 0.015, b.z);
  const cPos = new THREE.Vector3(b.x + 0.20 * aspScale, gy + 0.19 * aspScale, b.z + 0.50 * aspScale);
  controls.minDistance = 0.12;
  if (opts.instant) { fly = null; camera.position.copy(cPos); controls.target.copy(tPos); controls.update(); }
  else fly = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: cPos, q1: tPos };
  try { const u = new URL(location.href); u.searchParams.set('spot', b.spot || b.id); history.replaceState(null, '', u.pathname + u.search); } catch (e) {}
}
const initSpot = _urlSpot || null;
syncViewSelect('fowling');
const initPalace = resolvePalaceSpot(initSpot);
setProgress(70, 'Opening the requested place…');
try {
if (initSpot === 'ksiaz') { focusMapOnlyBuild(worldMap.getBuild('ksiaz'), { instant: true }); status(''); }
else if (initSpot === 'franconia' || initSpot === 'franken') { focusMapOnlyBuild(worldMap.getBuild('franconia'), { instant: true }); status(''); }
else if (initSpot === 'world' || initSpot === 'map') { await switchWorld('world', { instant: true, keepUrl: initSpot === 'world' }); status(''); }
else if (initSpot === 'danubia') { await switchWorld('danubia', { instant: true, keepUrl: true }); status(''); }
else if (initSpot === 'nordia') { await switchWorld('nordia', { instant: true, keepUrl: true }); status(''); }
else if (initSpot === 'scandia' || initSpot === 'svinesund') { await switchWorld('scandia', { instant: true, keepUrl: initSpot === 'scandia' }); status(''); }
else if (initSpot === 'magdeburg' || initSpot === 'elbe') { await switchWorld('magdeburg', { instant: true, keepUrl: initSpot === 'magdeburg' }); status(''); }
else if (initSpot === 'rhenania' || initSpot === 'tristate' || initSpot === 'nl3') { await switchWorld('tristate', { instant: true, keepUrl: initSpot === 'rhenania' }); status(''); }
else if (initSpot === 'venonis' || initSpot === 'albion') { await switchWorld('albion', { instant: true, keepUrl: initSpot === 'albion' }); status(''); }
else if (initPalace) { await switchWorld('palaces', { spot: initPalace, instant: true, keepUrl: true }); status(''); }
else if (initSpot === 'vesta' || initSpot === 'vestals' || initSpot === 'house-of-the-vestals') { await switchWorld('roma', { instant: true, keepUrl: true }); await (roma && roma.group.userData.modelsReady); goTo(initSpot === 'house-of-the-vestals' ? 'roma:t-atrium-close' : 'roma:t-vesta-close'); status(''); }
else if (isRomanWorld(resolveWorldTarget(initSpot))) { const target = resolveWorldTarget(initSpot); await switchWorld(target, { instant: true, keepUrl: initSpot === target }); status(''); }
else { await ensureWorld('fowling'); document.body.classList.add('pbr-capital'); realismEnv.activate('noon', PBR_CAPITAL_OPTS.fowling); if (phoneLike()) renderer.shadowMap.enabled = false; setMagdeburgLight('noon'); }
setProgress(100, '');
document.body.classList.add('vr-ready');
} catch (err) {
  console.error(err);
  status('The 3D world could not finish loading. Use Home or the World Map to leave.');
}
window.__fp = { goTo, goToPalace, setNight, setTimeOfDay, setFly, switchWorld, flyBetweenWorlds, enterWorldMap, focusWorldRegion, zoomBy, worldMap, activeWorld: () => activeWorld, romanWorlds: () => Object.fromEntries(Object.entries(romanWorlds()).map(([k, w]) => [k, !!w])), isFlying: () => flyOn, camPos: () => camera.position.toArray(), rigPos: () => rig.position.toArray(), palaceSpots: () => PALACE_SPOTS.map(s => s.id), setLightMode: setMagdeburgLight, lightMode: () => realismEnv.getMode(), ready: true, sceneRef: () => scene, camRef: () => camera, perf: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }), albionTrains: () => albion && albion.group.userData.trains ? albion.group.userData.trains.map(t => t.children.map(c => c.position.toArray().map(Math.round))) : null };
