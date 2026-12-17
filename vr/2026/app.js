import * as THREE from 'three';
import { OrbitControls } from './lib/OrbitControls.js';
import { VRButton } from './lib/VRButton.js';

const $ = (id) => document.getElementById(id);
const status = (t) => { const s = $('status'); if (s) s.textContent = t; };

const world = await (await fetch('world.json')).json();
const M = world.meta;
// ---------- heights ----------
const himg = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'height.png'; });
const cv = document.createElement('canvas'); cv.width = M.gw; cv.height = M.gh;
const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(himg, 0, 0);
const px = cx.getImageData(0, 0, M.gw, M.gh).data;
const HGT = new Float32Array(M.gw * M.gh);
for (let i = 0; i < HGT.length; i++) HGT[i] = M.lo + ((px[i * 4] << 8) | px[i * 4 + 1]) / 65535 * (M.hi - M.lo);
function heightAt(x, z) {
  let c = (x - M.x0) / M.cell - 0.5, r = (z - M.z0) / M.cell - 0.5;
  c = Math.max(0, Math.min(M.gw - 1.001, c)); r = Math.max(0, Math.min(M.gh - 1.001, r));
  const c0 = Math.floor(c), r0 = Math.floor(r), fc = c - c0, fr = r - r0;
  const i = r0 * M.gw + c0;
  const a = HGT[i], b = HGT[i + 1], d = HGT[i + M.gw], e = HGT[i + M.gw + 1];
  return (a * (1 - fc) + b * fc) * (1 - fr) + (d * (1 - fc) + e * fc) * fr;
}
const groundAt = (x, z) => Math.max(heightAt(x, z), 0);

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xcfe0ee, 1500, 7500);
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.3, 20000);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);

const hemi = new THREE.HemisphereLight(0xdfefff, 0x4a5a3a, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2dd, 1.6); sun.position.set(-2000, 2500, 1500); scene.add(sun);

// sky dome
const skyU = { top: { value: new THREE.Color(0x5b8fd0) }, bot: { value: new THREE.Color(0xd8e7f2) } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(12000, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying float h; void main(){ gl_FragColor = vec4(mix(bot, top, clamp(h*2.5,0.0,1.0)),1.0);}'
}));
scene.add(sky);
const starG = new THREE.BufferGeometry(); { const p = []; for (let i = 0; i < 1500; i++) { const t = Math.random() * Math.PI * 2, u = Math.random() * 0.9 + 0.08; const r = 11000; p.push(r * Math.cos(t) * Math.sqrt(1 - u * u), r * u, r * Math.sin(t) * Math.sqrt(1 - u * u)); } starG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false }));
stars.visible = false; scene.add(stars);

// ---------- terrain ----------
const tex = new THREE.TextureLoader().load('terrain.jpg', () => status(''));
tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
const tw = (M.gw - 1) * M.cell, td = (M.gh - 1) * M.cell;
const tg = new THREE.PlaneGeometry(tw, td, M.gw - 1, M.gh - 1); tg.rotateX(-Math.PI / 2);
{ const pos = tg.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, HGT[i]); tg.computeVertexNormals(); }
const terrain = new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ map: tex }));
terrain.position.set(M.x0 + M.cell / 2 + tw / 2, 0, M.z0 + M.cell / 2 + td / 2);
scene.add(terrain);
const ground = [terrain];

// ---------- water ----------
function shapeFrom(p) { const s = new THREE.Shape(p.outer.map(([x, z]) => new THREE.Vector2(x, -z))); for (const h of p.holes) s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))); return s; }
const ripC = document.createElement('canvas'); ripC.width = ripC.height = 128; { const g = ripC.getContext('2d'); const id = g.createImageData(128, 128); for (let i = 0; i < id.data.length; i += 4) { const v = 110 + Math.random() * 40; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); }
const ripT = new THREE.CanvasTexture(ripC); ripT.wrapS = ripT.wrapT = THREE.RepeatWrapping; ripT.repeat.set(0.02, 0.02);
const waterMat = new THREE.MeshPhongMaterial({ color: 0x2f6f9c, specular: 0x99bbdd, shininess: 90, transparent: true, opacity: 0.9, bumpMap: ripT, bumpScale: 0.6 });
const wg = new THREE.ShapeGeometry(world.water.map(shapeFrom)); wg.rotateX(-Math.PI / 2);
const water = new THREE.Mesh(wg, waterMat); water.position.y = 0.05; scene.add(water); ground.push(water);

// ---------- helpers ----------
const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
function label(text, x, y, z, size = 1, opts = {}) {
  const c = document.createElement('canvas'); const g = c.getContext('2d'); const fs = 48;
  g.font = 'bold ' + fs + 'px system-ui, sans-serif'; const w = g.measureText(text).width + 40; c.width = w; c.height = fs + 28;
  g.font = 'bold ' + fs + 'px system-ui, sans-serif'; g.fillStyle = opts.bg || 'rgba(15,30,50,0.72)'; g.beginPath(); g.roundRect(0, 0, c.width, c.height, 18); g.fill();
  g.fillStyle = opts.fg || '#fff'; g.textBaseline = 'middle'; g.fillText(text, 20, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: opts.depthTest ?? true, fog: false, sizeAttenuation: false }));
  const h = 0.032 * size * (innerWidth < 700 ? 0.72 : 1); s.scale.set(h * c.width / c.height, h, 1); s.position.set(x, y, z); scene.add(s); return s;
}
function signBoard(lines, x, z, rotY, w = 3.2, h = 2.2, title = '') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d');
  g.fillStyle = '#6b4a2b'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#f3ead6'; g.fillRect(16, 16, c.width - 32, c.height - 32);
  g.fillStyle = '#2b1d10'; let y = 70;
  if (title) { g.font = 'bold 46px Georgia, serif'; g.fillText(title, 40, y); y += 58; }
  g.font = '28px Georgia, serif';
  for (const para of lines) { const words = para.split(' '); let line = ''; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > c.width - 80) { g.fillText(line, 40, y); y += 36; line = wd; } else line = t; } if (line) { g.fillText(line, 40, y); y += 36; } y += 12; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const grp = new THREE.Group(); const gy = heightAt(x, z);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); board.position.y = 1.0 + h / 2; grp.add(board);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.08), mat(0x5a3c22)); back.position.set(0, 1.0 + h / 2, -0.05); grp.add(back);
  for (const sx of [-w / 2 + 0.2, w / 2 - 0.2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0 + h, 0.14), mat(0x5a3c22)); p.position.set(sx, (1.0 + h) / 2, -0.12); grp.add(p); }
  grp.position.set(x, gy, z); grp.rotation.y = rotY; scene.add(grp); return grp;
}
const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
function ribbon(pts, width, y0, material) { // pts [[x,y,z],...]
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[2] - a[2]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const nx = -dz * width / 2, nz = dx * width / 2;
    pos.push(pts[i][0] + nx, pts[i][1] + y0, pts[i][2] + nz, pts[i][0] - nx, pts[i][1] + y0, pts[i][2] - nz);
    if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.material.side = THREE.DoubleSide; scene.add(m); return m;
}

// ---------- trees ----------
{
  const T = world.trees; const con = T.filter(t => t[3] === 0), dec = T.filter(t => t[3] === 1);
  const coneG = new THREE.ConeGeometry(3.2, 13, 6); coneG.translate(0, 8, 0);
  const crownG = new THREE.IcosahedronGeometry(5, 0); crownG.scale(1, 0.9, 1); crownG.translate(0, 8.5, 0);
  const trunkG = new THREE.CylinderGeometry(0.35, 0.5, 4, 5); trunkG.translate(0, 2, 0);
  const mk = (geo, list, color, vary) => { const im = new THREE.InstancedMesh(geo, mat(0xffffff), list.length); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    list.forEach((t, i) => { const k = 0.75 + ((i * 7919) % 100) / 180; s.set(k, k * (0.9 + ((i * 31) % 20) / 60), k); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i); p.set(t[0], Math.max(t[2], 0) - 0.3, t[1]); m4.compose(p, q, s); im.setMatrixAt(i, m4); c.set(color); c.offsetHSL(((i * 13) % 20 - 10) / 400 * vary, 0, ((i * 17) % 20 - 10) / 200 * vary); im.setColorAt(i, c); });
    scene.add(im); return im; };
  mk(coneG, con, 0x2f5a32, 1); mk(crownG, dec, 0x4f7a3a, 1.5); mk(trunkG, T, 0x5b4630, 0.5);
}

// ---------- roads labels ----------
{
  const best = {};
  for (const r of world.roads) { let L = 0; for (let i = 1; i < r.pts.length; i++) L += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]); if (!best[r.name] || best[r.name].L < L) best[r.name] = { L, r }; }
  for (const n in best) { const p = best[n].r.pts[Math.floor(best[n].r.pts.length / 2)]; label(n, p[0], groundAt(p[0], p[1]) + 18, p[1], 0.8, { bg: 'rgba(60,60,60,0.55)' }); }
}

// ---------- King Philip St bridges ----------
const bridgeSpots = [];
{
  const deckM = mat(0x8a8178), railM = mat(0xd9d4c8), pierM = mat(0x77716a);
  for (const b of world.bridges) {
    // densify
    const P = []; for (let i = 1; i < b.pts.length; i++) { const [x0, z0] = b.pts[i - 1], [x1, z1] = b.pts[i]; const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 4)); for (let k = 0; k < n; k++) P.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]); }
    P.push(b.pts[b.pts.length - 1]);
    let S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const Lt = S[S.length - 1]; const g0 = groundAt(...P[0]) + 0.4, g1 = groundAt(...P[P.length - 1]) + 0.4; const deckH = Math.max(3.2, g0, g1);
    const pts = P.map(([x, z], i) => { const t = S[i] / Lt; const base = g0 + (g1 - g0) * t; const ramp = Math.min(1, Math.min(S[i], Lt - S[i]) / 45); const sm = ramp * ramp * (3 - 2 * ramp); return [x, base + (deckH - base) * sm, z]; });
    ribbon(pts, 9, 0, deckM);
    ribbon(pts, 7, 0.03, mat(0x55524e));
    for (const off of [-4.4, 4.4]) { const rp = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)]; let dx = c[0] - a[0], dz = c[2] - a[2]; const l = Math.hypot(dx, dz) || 1; return [p[0] - dz / l * off, p[1] + 1.0, p[2] + dx / l * off]; }); ribbon(rp, 0.25, 0, railM).rotation.set(0, 0, 0);
      const wall = ribbon(rp.map(p => [p[0], p[1] - 0.5, p[2]]), 0.2, 0, railM); }
    for (let i = 5; i < pts.length - 5; i += 5) { const [x, y, z] = pts[i]; const gb = heightAt(x, z) - 1.5; const h = y - gb; if (h < 1.2) continue; const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, h, 8), pierM); pier.position.set(x, gb + h / 2, z); scene.add(pier); }
    const mid = pts[Math.floor(pts.length / 2)]; bridgeSpots.push(mid);
    label('King Philip St bridge', mid[0], mid[1] + 14, mid[2], 0.8);
  }
}

// ---------- railroad ----------
const portals = {};
{
  const R = world.rail;
  const smooth = (arr) => arr.map((p, i) => { let s = 0, n = 0; for (let k = -3; k <= 3; k++) { const q = arr[i + k]; if (q) { s += Math.max(q[2], 0); n++; } } return [p[0], s / n + 0.6, p[1]]; });
  const ballM = mat(0x8c8273), railM = new THREE.MeshPhongMaterial({ color: 0x6b6058, specular: 0x999999, shininess: 40 }), tieM = mat(0x4a3826);
  const track = (arr) => {
    const pts = smooth(arr); ribbon(pts, 4.2, 0, ballM);
    for (const off of [-0.72, 0.72]) { const rp = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)]; let dx = c[0] - a[0], dz = c[2] - a[2]; const l = Math.hypot(dx, dz) || 1; return [p[0] - dz / l * off, p[1] + 0.32, p[2] + dx / l * off]; }); ribbon(rp, 0.12, 0, railM); }
    // ties
    const n = pts.length * 6; const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.18, 0.25), tieM, n); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(); let k = 0;
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; const ang = Math.atan2(b[0] - a[0], b[2] - a[2]); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang + Math.PI / 2 + Math.PI / 2); for (let j = 0; j < 6; j++) { const t = j / 6; p.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.15, a[2] + (b[2] - a[2]) * t); m4.compose(p, q, s); im.setMatrixAt(k++, m4); } }
    im.count = k; scene.add(im); return pts;
  };
  const sp = track(R.south), np = track(R.north);
  const portal = (pts, atEnd, name) => {
    const p = atEnd ? pts[pts.length - 1] : pts[0], q = atEnd ? pts[pts.length - 6] : pts[5];
    const ang = Math.atan2(p[0] - q[0], p[2] - q[2]); // direction into tunnel
    const g = new THREE.Group(); g.position.set(p[0], p[1] - 0.6, p[2]); g.rotation.y = ang;
    const stone = mat(0x9a9387);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(16, 11, 2), stone); wall.position.set(0, 5.5, 0); g.add(wall);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(17, 1, 2.6), mat(0x7f786d)); cap.position.set(0, 11.3, 0); g.add(cap);
    const holeS = new THREE.Shape(); holeS.moveTo(-3, 0); holeS.lineTo(-3, 4.5); holeS.absarc(0, 4.5, 3, Math.PI, 0, true); holeS.lineTo(3, 0); holeS.lineTo(-3, 0);
    const hole = new THREE.Mesh(new THREE.ShapeGeometry(holeS), new THREE.MeshBasicMaterial({ color: 0x050505 })); hole.position.set(0, 0.05, -1.02); hole.rotation.y = Math.PI; g.add(hole);
    const hole2 = hole.clone(); hole2.rotation.y = 0; hole2.position.z = -1.02; g.add(hole2);
    // earth mound over the tunnel mouth
    const mg = new THREE.CylinderGeometry(13, 13, 90, 20, 1, false, 0, Math.PI); mg.rotateZ(Math.PI / 2); mg.rotateY(Math.PI / 2);
    const mound = new THREE.Mesh(mg, mat(0x5d7a45)); mound.position.set(0, 0, 46); mound.rotation.y = 0; mound.scale.set(1, 0.85, 1); g.add(mound);
    const mg2 = new THREE.CylinderGeometry(0.1, 13, 1, 20, 1, false, 0, Math.PI); 
    scene.add(g);
    portals[name] = { x: p[0], y: p[1], z: p[2], ang };
    label(name + ' tunnel portal · 1 mile from shore', p[0], p[1] + 22, p[2], 0.8);
  };
  portal(sp, true, 'South'); portal(np, false, 'North');
  // buoys marking tunnel under the water
  const buoyG = new THREE.CylinderGeometry(0.6, 0.8, 1.6, 10), buoyM = mat(0xf2c230, { emissive: 0x332200 });
  let lastLabel = -1e9;
  for (const t of R.tunnel) { if (t[3] < R.shoreS + 30 || t[3] > R.shoreN - 30) continue; if ((t[3] - R.shoreS) % 100 > 25) continue; const b = new THREE.Mesh(buoyG, buoyM); b.position.set(t[0], 0.6, t[1]); scene.add(b); }
  const mid = R.tunnel.reduce((a, t) => Math.abs(t[3] - (R.shoreS + R.shoreN) / 2) < Math.abs(a[3] - (R.shoreS + R.shoreN) / 2) ? t : a);
  label('Railroad tunnel below (buoys mark the line)', mid[0], 16, mid[1], 0.8);
  portals.mid = { x: mid[0], z: mid[1] };
}

// ---------- Pharos lighthouse ----------
const LH = { x: world.points.pharos[0], z: world.points.pharos[1] };
LH.y = groundAt(LH.x, LH.z);
const lamp = { mat: new THREE.MeshPhongMaterial({ color: 0xfff6c8, emissive: 0x332a10, transparent: true, opacity: 0.85 }) };
let beamGroup, lampLight;
{
  const g = new THREE.Group(); g.position.set(LH.x, LH.y, LH.z);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(7, 8, 2.5, 24), mat(0x8f8a80)); base.position.y = 1.0; g.add(base);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 4.6, 30, 24), mat(0xf4f1ea)); tower.position.y = 2.2 + 15; g.add(tower);
  for (const y of [8, 18]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(4.6 - (y / 30) * 1.6 + 0.04, 4.6 - ((y - 4) / 30) * 1.6 + 0.04, 4, 24), mat(0xb3262b)); band.position.y = 2.2 + y - 2 + 2; g.add(band); }
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.6, 24), mat(0x333333)); gallery.position.y = 32.5; g.add(gallery);
  const railG = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.08, 6, 32), mat(0x222222)); railG.rotation.x = Math.PI / 2; railG.position.y = 33.6; g.add(railG);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 3.6, 16), lamp.mat); lantern.position.y = 34.6; g.add(lantern);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 2.8, 16), mat(0xb3262b)); roof.position.y = 37.8; g.add(roof);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), mat(0x222222)); ball.position.y = 39.4; g.add(ball);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 0.3), mat(0x3a2a1c)); door.position.set(0, 3.4, 4.45); g.add(door);
  // keeper's cottage
  const cot = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(9, 4, 6), mat(0xf0ebe0)); body.position.y = 2; cot.add(body);
  const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 5.6, 3, 4, 1), mat(0x6e3b2a)); rf.rotation.y = Math.PI / 4; rf.scale.set(1.15, 1, 0.8); rf.position.y = 5.5; cot.add(rf);
  cot.position.set(-14, 0, 4); g.add(cot);
  // beam
  beamGroup = new THREE.Group(); beamGroup.position.y = 34.6;
  const bg = new THREE.ConeGeometry(14, 260, 24, 1, true); bg.translate(0, -130, 0); bg.rotateZ(Math.PI / 2);
  const bm = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'varying vec2 vUv; void main(){ float a = pow(vUv.y, 2.2) * 0.35; gl_FragColor = vec4(1.0, 0.94, 0.7, a);}' });
  const b1 = new THREE.Mesh(bg, bm); const b2 = new THREE.Mesh(bg, bm); b2.rotation.y = Math.PI; beamGroup.add(b1, b2); beamGroup.visible = false; g.add(beamGroup);
  lampLight = new THREE.PointLight(0xffe7a0, 0, 400, 1.2); lampLight.position.y = 34.6; g.add(lampLight);
  scene.add(g);
  label('Pharøs Lighthouse', LH.x, LH.y + 50, LH.z, 1.1, { bg: 'rgba(150,30,30,0.8)' });
  signBoard(['Planned site of Pharøs lighthouse, on the southwest shore of the reconstructed Fowling Pond.', 'The pond outline is an estimate: USGS 3DEP elevation at 17.0 m inside the old muck-soil basin. Not a survey.'], LH.x + 10, LH.z + 14, faceTo(LH.x + 10, LH.z + 14, LH.x + 10, LH.z + 40), 3.4, 1.9, 'Pharøs Lighthouse');
}

// ---------- King Philip's summer village (historical interpretation) ----------
const V = { x: world.points.camp[0], z: world.points.camp[1] }; V.y = groundAt(V.x, V.z);
const shore = { x: world.points.campShore[0], z: world.points.campShore[1] };
const fires = []; let fireLight;
{
  // textures
  const mkTex = (draw, w = 256, h = 256) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const matTex = mkTex((g, w, h) => { g.fillStyle = '#b39a6c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = y % 32 ? '#a48a5c' : '#c2aa7a'; g.fillRect(0, y, w, 14); g.strokeStyle = 'rgba(70,50,30,.5)'; for (let x = 0; x < w; x += 6) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 14); g.stroke(); } } });
  const barkTex = mkTex((g, w, h) => { g.fillStyle = '#7a6a55'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#6c5c48' : '#8a7a62'; g.fillRect(0, i * 28 + Math.random() * 6, w, 22); } g.strokeStyle = 'rgba(40,30,20,.6)'; for (let i = 0; i < 40; i++) { const x = Math.random() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Math.random() * 6 - 3, h); g.stroke(); } });
  const wetuM = new THREE.MeshLambertMaterial({ map: matTex }), barkM = new THREE.MeshLambertMaterial({ map: barkTex });
  const dark = new THREE.MeshBasicMaterial({ color: 0x1a120a });
  const wood = mat(0x6a4e32);
  const wetu = (x, z, r, long = 1, rot = 0, bark = false) => {
    const g = new THREE.Group(); const y = heightAt(x, z);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), bark ? barkM : wetuM); dome.scale.set(long, 0.75, 1); g.add(dome);
    const door = new THREE.Mesh(new THREE.CircleGeometry(0.75, 12, 0, Math.PI), dark); door.scale.set(1, 1.6, 1); door.position.set(0, 0.02, r * 0.99); g.add(door);
    const smoke = new THREE.Mesh(new THREE.CircleGeometry(r * 0.12, 10), dark); smoke.rotation.x = -Math.PI / 2; smoke.position.y = r * 0.75 + 0.02; g.add(smoke);
    g.position.set(x, y - 0.05, z); g.rotation.y = rot; scene.add(g);
  };
  const toShore = Math.atan2(shore.x - V.x, shore.z - V.z);
  // houses in a loose ring around a central open area
  const ring = [[0, 26, 3.4], [40, 30, 3.0], [80, 28, 3.6], [125, 32, 3.2], [165, 27, 3.0], [205, 31, 3.5], [250, 29, 3.1], [295, 33, 3.3], [335, 27, 3.0]];
  for (const [deg, rr, r] of ring) { const a = toShore + deg * Math.PI / 180; const x = V.x + Math.sin(a) * rr, z = V.z + Math.cos(a) * rr; wetu(x, z, r, 1, faceTo(x, z, V.x, V.z), deg % 80 === 0); }
  // one long house
  { const a = toShore + Math.PI; const x = V.x + Math.sin(a) * 52, z = V.z + Math.cos(a) * 52; wetu(x, z, 4.2, 3.0, a + Math.PI / 2, true); }
  // cooking fires
  const stoneG = new THREE.DodecahedronGeometry(0.28, 0), stoneM = mat(0x777068);
  const flameG = new THREE.ConeGeometry(0.55, 1.5, 8); flameG.translate(0, 0.75, 0);
  const flameM = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.9 });
  const fire = (x, z) => { const y = heightAt(x, z); for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(stoneG, stoneM); const a = i / 9 * Math.PI * 2; s.position.set(x + Math.cos(a) * 1.1, y + 0.1, z + Math.sin(a) * 1.1); scene.add(s); }
    for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 6), wood); l.rotation.z = Math.PI / 2; l.rotation.y = i * 1.05; l.position.set(x, y + 0.15, z); scene.add(l); }
    const f = new THREE.Mesh(flameG, flameM); f.position.set(x, y + 0.1, z); scene.add(f); fires.push(f); };
  fire(V.x, V.z); fire(V.x + Math.sin(toShore + 1.2) * 14, V.z + Math.cos(toShore + 1.2) * 14); fire(V.x + Math.sin(toShore - 2.2) * 15, V.z + Math.cos(toShore - 2.2) * 15);
  fireLight = new THREE.PointLight(0xff9a40, 0, 60, 1.5); fireLight.position.set(V.x, V.y + 2, V.z); scene.add(fireLight);
  // drying racks with fish
  const fishM = mat(0x9a5a3a);
  const rack = (x, z, rot) => { const g = new THREE.Group(); for (const sx of [-1.6, 1.6]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.2, 6), wood); p.position.set(sx, 1.1, 0); g.add(p); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), wood); bar.rotation.z = Math.PI / 2; bar.position.y = 2.1; g.add(bar);
    for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 0.05), fishM); f.position.set(-1.3 + i * 0.43, 1.75, 0); g.add(f); }
    g.position.set(x, heightAt(x, z), z); g.rotation.y = rot; scene.add(g); };
  for (const [d, rr] of [[20, 12], [-25, 13], [60, 16], [-70, 15]]) { const a = toShore + d * Math.PI / 180; rack(V.x + Math.sin(a) * rr, V.z + Math.cos(a) * rr, a); }
  // planting fields: corn, beans, squash (Three Sisters) on the side away from the shore
  { const away = toShore + Math.PI; const fx = V.x + Math.sin(away + 0.9) * 85, fz = V.z + Math.cos(away + 0.9) * 85;
    const stalkG = new THREE.CylinderGeometry(0.04, 0.06, 2.0, 4); stalkG.translate(0, 1.0, 0);
    const leafG = new THREE.ConeGeometry(0.35, 1.6, 4); leafG.translate(0, 1.2, 0);
    const squashG = new THREE.SphereGeometry(0.45, 6, 4); squashG.scale(1.4, 0.45, 1.4);
    const pumpG = new THREE.SphereGeometry(0.25, 8, 6);
    const N = 360; const st = new THREE.InstancedMesh(leafG, mat(0x6f9a3a), N * 3), sq = new THREE.InstancedMesh(squashG, mat(0x3f6e2a), N), pk = new THREE.InstancedMesh(pumpG, mat(0xd08a2a), N / 3 | 0), hill = new THREE.InstancedMesh(new THREE.SphereGeometry(0.7, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x6b5236), N);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(); let k = 0, kq = 0, kp = 0;
    const ca = Math.cos(away), sa = Math.sin(away);
    for (let i = 0; i < 24; i++) for (let j = 0; j < 15; j++) { const u = (i - 12) * 2.6, v = (j - 7) * 2.6; const x = fx + u * ca + v * sa, z = fz - u * sa + v * ca; const y = heightAt(x, z);
      p.set(x, y, z); m4.compose(p, q, s); hill.setMatrixAt(i * 15 + j, m4);
      for (let t = 0; t < 3; t++) { p.set(x + (t - 1) * 0.3, y + 0.2, z + ((t * 7) % 3 - 1) * 0.25); const ss = new THREE.Vector3(1, 0.9 + ((i + j + t) % 4) * 0.12, 1); m4.compose(p, q, ss); st.setMatrixAt(k++, m4); }
      p.set(x + 1.1, y + 0.1, z + 0.9); m4.compose(p, q, s); sq.setMatrixAt(kq++, m4);
      if ((i + j) % 3 === 0 && kp < pk.count) { p.set(x + 1.3, y + 0.25, z + 1.2); m4.compose(p, q, s); pk.setMatrixAt(kp++, m4); } }
    scene.add(hill, st, sq, pk);
    label('Planting fields: corn, beans, squash', fx, heightAt(fx, fz) + 12, fz, 0.6);
  }
  // path to the shore and dugout canoes
  { const pts = []; const n = Math.ceil(Math.hypot(shore.x - V.x, shore.z - V.z) / 6); for (let i = 0; i <= n; i++) { const x = V.x + (shore.x - V.x) * i / n, z = V.z + (shore.z - V.z) * i / n; pts.push([x, groundAt(x, z) + 0.08, z]); } ribbon(pts, 2.2, 0, mat(0x8a6e4a));
    const cg = new THREE.CylinderGeometry(0.45, 0.45, 6.5, 12, 1, true, Math.PI / 2, Math.PI); cg.rotateZ(Math.PI / 2); cg.rotateX(Math.PI);
    const cm = new THREE.MeshLambertMaterial({ color: 0x4a3322, side: THREE.DoubleSide });
    const dir = Math.atan2(shore.x - V.x, shore.z - V.z);
    for (let i = 0; i < 4; i++) { const off = (i - 1.5) * 2.4; const x = shore.x - Math.sin(dir) * 3 + Math.cos(dir) * off, z = shore.z - Math.cos(dir) * 3 - Math.sin(dir) * off; const c = new THREE.Mesh(cg, cm); c.position.set(x, groundAt(x, z) + 0.45, z); c.rotation.y = dir + Math.PI / 2; scene.add(c); }
    signBoard(['Dugout canoes were made by burning and scraping out a single log. Barber (1839) recorded an old man\'s memory of paddling a canoe and fishing on Fowling Pond.'], shore.x - Math.sin(dir) * 12 + Math.cos(dir) * 8, shore.z - Math.cos(dir) * 12 - Math.sin(dir) * 8, dir + Math.PI, 2.6, 1.3, 'Canoe landing');
  }
  label("King Philip's summer village (interpretation)", V.x, V.y + 22, V.z, 1.0, { bg: 'rgba(110,60,25,0.82)' });
  const sx = V.x + Math.sin(toShore) * 40, sz = V.z + Math.cos(toShore) * 40;
  signBoard([
    'Historic accounts say that in the 1600s Pine Swamp was a large pond and that Metacom, known to the English as King Philip, sachem of the Pokanoket Wampanoag, had a summer camp here (Massachusetts Heritage Landscape Inventory, Raynham Reconnaissance Report).',
    'J. W. Barber (Historical Collections of Massachusetts, 1839) wrote that "the Fowling Pond, still so called, has become a thick swamp," and that Indian weapons were found on its borders.',
    'This village is a respectful historical interpretation: wetus covered in woven mats and bark, cooking fires, fish-drying racks and Three Sisters fields. Its exact location and layout are approximate, not from an excavation or survey.'
  ], sx, sz, toShore, 4.2, 3.2, "King Philip's Summer Camp");
}

// ---------- pond sign / labels ----------
label('Fowling Pond (estimated reconstruction)', 0, 40, 0, 1.4, { bg: 'rgba(20,60,110,0.78)' });

// ---------- day / night ----------
let night = false;
function setNight(v) {
  night = v;
  skyU.top.value.set(v ? 0x05080f : 0x5b8fd0); skyU.bot.value.set(v ? 0x141c2c : 0xd8e7f2);
  scene.fog.color.set(v ? 0x0d1420 : 0xcfe0ee);
  hemi.intensity = v ? 0.22 : 1.1; hemi.color.set(v ? 0x8aa0d0 : 0xdfefff);
  sun.intensity = v ? 0.35 : 1.6; sun.color.set(v ? 0xa8b8ff : 0xfff2dd);
  stars.visible = v; beamGroup.visible = v;
  lamp.mat.emissive.set(v ? 0xffe9a0 : 0x332a10);
  lampLight.intensity = v ? 2.5 : 0; fireLight.intensity = v ? 3 : 0;
  waterMat.color.set(v ? 0x10283c : 0x2f6f9c);
  $('night').textContent = v ? 'Day' : 'Night';
}

// ---------- desktop / phone controls ----------
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 8; controls.maxDistance = 9000;
controls.screenSpacePanning = false;
const views = {
  overview: { p: [-1000, 1150, 2000], t: [0, 0, 0] },
  share: { p: [LH.x - 260, LH.y + 150, LH.z + 330], t: [LH.x + 500, 0, LH.z - 500] },
  lighthouse: { p: [LH.x + 60, LH.y + 45, LH.z + 110], t: [LH.x, LH.y + 20, LH.z] },
  village: { p: [V.x - 70, V.y + 40, V.z + 75], t: [V.x, V.y, V.z] },
  bridge: { p: [bridgeSpots[0] ? bridgeSpots[0][0] - 90 : 0, 45, bridgeSpots[0] ? bridgeSpots[0][2] + 120 : 0], t: bridgeSpots[0] ? [bridgeSpots[0][0], bridgeSpots[0][1], bridgeSpots[0][2]] : [0, 0, 0] },
  north: { p: [portals.North.x + 60, portals.North.y + 35, portals.North.z - 70], t: [portals.North.x, portals.North.y + 5, portals.North.z] },
  south: { p: [portals.South.x - 60, portals.South.y + 35, portals.South.z + 70], t: [portals.South.x, portals.South.y + 5, portals.South.z] },
};
let fly = null;
function goTo(name) { const v = views[name]; fly = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: new THREE.Vector3(...v.p), q1: new THREE.Vector3(...v.t) }; }
camera.position.set(...views.overview.p); controls.target.set(...views.overview.t);
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => goTo(b.dataset.view)));
$('night').addEventListener('click', () => setNight(!night));
$('info-toggle').addEventListener('click', () => $('info').classList.toggle('hide'));
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
renderer.domElement.addEventListener('dblclick', (e) => { if (flyOn) return; ndc.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(ground)[0]; if (h) { const d = camera.position.clone().sub(controls.target); fly = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), q1: h.point.clone(), p1: h.point.clone().add(d.multiplyScalar(0.5)) }; } });

// ---------- WebXR ----------
if (navigator.xr && navigator.xr.isSessionSupported) { navigator.xr.isSessionSupported('immersive-vr').then((ok) => { if (ok) document.body.appendChild(VRButton.createButton(renderer)); }).catch(() => {}); }
const xrSpots = [
  () => ({ x: LH.x + 25, z: LH.z - 30, face: [0, 0] }),
  () => ({ x: V.x - 8, z: V.z + 10, face: [V.x, V.z - 50] }),
  () => ({ x: shore.x + 0, z: shore.z + 0, face: [0, 0] }),
  () => bridgeSpots[0] ? ({ x: bridgeSpots[0][0], z: bridgeSpots[0][2], y: bridgeSpots[0][1], face: [0, 0] }) : null,
  () => ({ x: portals.North.x + 12, z: portals.North.z - 25, face: [portals.North.x, portals.North.z] }),
  () => ({ x: portals.South.x - 12, z: portals.South.z + 25, face: [portals.South.x, portals.South.z] }),
];
let spotIdx = 0;
function placeRig(s) { if (!s) return; const y = s.y ?? groundAt(s.x, s.z); rig.position.set(s.x, y, s.z); rig.rotation.set(0, Math.atan2(-(s.face[0] - s.x), -(s.face[1] - s.z)), 0); }
const savedCam = { p: new THREE.Vector3(), t: new THREE.Vector3() };
renderer.xr.addEventListener('sessionstart', () => { if (flyOn) { flyOn = false; resetFlyUi(); handBackToOrbit(); } landing = false; flyVel.set(0, 0, 0); savedCam.p.copy(camera.position); savedCam.t.copy(controls.target); controls.enabled = false; placeRig(xrSpots[0]()); document.body.classList.add('in-xr'); });
renderer.xr.addEventListener('sessionend', () => { if (flyOn) { flyOn = false; resetFlyUi(); } landing = false; flyVel.set(0, 0, 0); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); camera.position.copy(savedCam.p); controls.target.copy(savedCam.t); controls.enabled = true; document.body.classList.remove('in-xr'); });
const marker = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.6, 24), new THREE.MeshBasicMaterial({ color: 0x66ccff })); marker.rotation.x = -Math.PI / 2; marker.visible = false; scene.add(marker);
const ctrls = [0, 1].map(i => { const c = renderer.xr.getController(i); const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]); const ln = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0x99ddff })); ln.scale.z = 50; c.add(ln); rig.add(c);
  c.addEventListener('selectstart', () => c.userData.aim = true);
  c.addEventListener('selectend', () => { c.userData.aim = false; if (c.userData.hit) { const p = c.userData.hit; rig.position.set(p.x, p.y, p.z); } c.userData.hit = null; marker.visible = false; });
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
    if (b4 && !prev.b4) setNight(!night); if (b5 && !prev.b5) { spotIdx = (spotIdx + 1) % xrSpots.length; placeRig(xrSpots[spotIdx]()); }
    btnPrev[key] = { b3, b4, b5 }; }
  flyStepVR(dt);
  for (const c of ctrls) { if (!c.userData.aim) continue; tmpM.identity().extractRotation(c.matrixWorld); ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(tmpM); ray.far = 3000; const h = ray.intersectObjects(ground)[0]; if (h) { c.userData.hit = h.point.clone(); marker.position.copy(h.point).y += 0.1; marker.visible = true; } }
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
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir); ray.set(camera.position, dir); ray.far = 20000; const h = ray.intersectObjects(ground)[0];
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
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
  if (fly) { const k = Math.min(1, (performance.now() - fly.t0) / 1600); const e = k * k * (3 - 2 * k); camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.q0, fly.q1, e); if (flyOn) { camera.lookAt(controls.target); syncAngles(); } if (k >= 1) fly = null; }
  if (flyTagT > 0) { flyTagT -= dt; flyTag.material.opacity = Math.max(0, Math.min(1, flyTagT / 0.6)); flyTag.visible = flyTagT > 0; }
  if (!renderer.xr.isPresenting) { if (flyOn) flyStepDesktop(dt); else controls.update(); const g = groundAt(camera.position.x, camera.position.z) + 3; if (camera.position.y < g) camera.position.y = g; }
  else xrWalk(dt);
  ripT.offset.set(t * 0.002, t * 0.0013);
  beamGroup.rotation.y = t * 0.9;
  for (const f of fires) { const s = 0.85 + Math.sin(t * 13 + f.position.x) * 0.1 + Math.random() * 0.08; f.scale.set(1, s, 1); }
  if (night) fireLight.intensity = 2.6 + Math.random() * 0.8;
  renderer.render(scene, camera);
});
if (innerWidth < 700) $('info').classList.add('hide');
window.__fp = { goTo, setNight, setFly, isFlying: () => flyOn, camPos: () => camera.position.toArray(), rigPos: () => rig.position.toArray(), ready: true };
