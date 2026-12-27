import * as THREE from 'three';
import { makeVrPortal } from './danubia.js?v=danubia4';

// ============================================================================
// FLORENTIA · FLORENCE (43.7696° N, 11.2558° E)
// Roman Castrum Heritage & Renaissance Capital on the Arno River
//   - Santa Maria del Fiore (Duomo) · Brunelleschi's Dome · Giotto's Campanile
//   - Palazzo Vecchio · Torre d'Arnolfo · Piazza della Signoria · Loggia dei Lanzi
//   - Uffizi Gallery Wings · Ponte Vecchio & Vasari Corridor over the Arno
//   - Roman Florentia Orthogonal Grid (Cardo & Decumanus · Piazza della Repubblica)
//   - Palazzo Pitti & Boboli Cypress Hills · Firenze HSR Terminus (Rome ↔ Danubia)
// ============================================================================

const DUOMO_X = 45,   DUOMO_Z = -195;
const SIGN_X  = 20,   SIGN_Z  = 45;
const PONTE_X = -18,  PONTE_Z = 265;
const FORUM_X = -95,  FORUM_Z = -48;
const PITTI_X = -35,  PITTI_Z = 455;
const TERM_X  = -345, TERM_Z  = -215;

function faceTo(x, z, tx, tz) {
  return Math.atan2(-(tx - x), -(tz - z));
}

function makeCanvasTex(w, h, drawFn, rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  return t;
}

function makeLabel(group, text, x, y, z, size = 1, bg = 'rgba(72,18,24,0.92)', fg = '#f8e6b8') {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  c.width = 1024; c.height = 128;
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(14, 14, c.width - 28, c.height - 28, 24);
  g.fill();
  g.strokeStyle = '#d4aa37';
  g.lineWidth = 6;
  g.stroke();
  g.fillStyle = fg;
  g.font = 'bold 42px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.position.set(x, y, z);
  sp.scale.set(74 * size, 9.2 * size, 1);
  group.add(sp);
  return sp;
}

export async function buildFlorentia() {
  const group = new THREE.Group();
  group.name = 'florentia-world';
  const groundMeshes = [];
  const portals = [];

  // ---- Procedural Florentine Materials ----
  const mMarbleStripe = new THREE.MeshStandardMaterial({
    map: makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2d4d3e';
      for (let y = 0; y < h; y += 36) { g.fillRect(0, y, w, 7); }
      g.strokeStyle = '#b97b6d'; g.lineWidth = 3;
      for (let x = 24; x < w; x += 96) { g.strokeRect(x, 18, 64, h - 36); }
    }, 3, 2),
    roughness: 0.55, metalness: 0.06
  });

  const mPietraForte = new THREE.MeshStandardMaterial({
    map: makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#b89f7d'; g.fillRect(0, 0, w, h);
      const rows = 10, cols = 5, rh = h / rows, cw = w / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const v = 166 + ((r * 31 + c * 19) % 24);
          g.fillStyle = 'rgb(' + v + ',' + (v - 22) + ',' + (v - 48) + ')';
          g.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
        }
      }
    }, 4, 3),
    roughness: 0.84, metalness: 0.03
  });

  const mPalazzo = new THREE.MeshStandardMaterial({
    map: makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#e5cfa9'; g.fillRect(0, 0, w, h);
      const cols = 4, rows = 3, cw = w / cols, rh = h / rows;
      for (let r = 0; r < rows; r++) {
        g.fillStyle = '#cbb38a'; g.fillRect(0, r * rh, w, 6);
        for (let c = 0; c < cols; c++) {
          const x = c * cw + cw * 0.28, y = r * rh + rh * 0.26, ww = cw * 0.44, hh = rh * 0.54;
          g.fillStyle = '#d8c5a2'; g.fillRect(x - 5, y - 6, ww + 10, hh + 10);
          g.fillStyle = '#2c2927'; g.fillRect(x, y, ww, hh);
        }
      }
    }, 2, 1),
    roughness: 0.78, metalness: 0.04
  });

  const mTerracotta = new THREE.MeshStandardMaterial({ color: '#b85332', roughness: 0.72, metalness: 0.05 });
  const mMarbleWhite = new THREE.MeshStandardMaterial({ color: '#f5f1e8', roughness: 0.52, metalness: 0.06 });
  const mGold = new THREE.MeshStandardMaterial({ color: '#d4aa37', roughness: 0.24, metalness: 0.84 });
  const mPaving = new THREE.MeshStandardMaterial({ color: '#c4b8a3', roughness: 0.86, metalness: 0.02 });
  const mRoad = new THREE.MeshStandardMaterial({ color: '#9c9284', roughness: 0.88, metalness: 0.02 });
  const mArno = new THREE.MeshStandardMaterial({ color: '#2b6f7a', roughness: 0.14, metalness: 0.34, transparent: true, opacity: 0.90 });
  const mTuscanHill = new THREE.MeshStandardMaterial({ color: '#4d6f3d', roughness: 0.92, metalness: 0.02 });
  const mCypress = new THREE.MeshStandardMaterial({ color: '#264728', roughness: 0.88, metalness: 0.02 });
  const mDarkArch = new THREE.MeshStandardMaterial({ color: '#201e1c', roughness: 0.6, metalness: 0.1 });
  const mRailSilver = new THREE.MeshStandardMaterial({ color: '#e6ecf2', roughness: 0.28, metalness: 0.65 });
  const mRailRed = new THREE.MeshStandardMaterial({ color: '#9e1b32', roughness: 0.35, metalness: 0.45 });

  function addBox(w, h, d, x, y, z, mat, isGround = false) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = !isGround;
    m.receiveShadow = true;
    group.add(m);
    if (isGround) groundMeshes.push(m);
    return m;
  }

  // ---- 1. FLORENCE VALLEY GROUND, TUSCAN HILLS & ARNO RIVER ----
  const basePlane = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600), mTuscanHill);
  basePlane.rotation.x = -Math.PI / 2;
  basePlane.position.y = 0;
  basePlane.receiveShadow = true;
  group.add(basePlane);
  groundMeshes.push(basePlane);

  addBox(1280, 0.5, 920, -20, 0.25, -80, mPaving, true);
  addBox(1100, 0.5, 420, -20, 0.25, 480, mPaving, true);

  // Arno River flowing East–West (z = +265, width ~108)
  const arno = new THREE.Mesh(new THREE.BoxGeometry(3600, 0.4, 108), mArno);
  arno.position.set(0, 0.15, PONTE_Z);
  group.add(arno);
  addBox(3600, 3.2, 5.0, 0, 1.4, PONTE_Z - 56, mPietraForte, true);
  addBox(3600, 3.2, 5.0, 0, 1.4, PONTE_Z + 56, mPietraForte, true);

  const hillCoords = [
    [-220, 680, 260, 46], [180, 690, 290, 58], [520, 640, 260, 52],
    [-640, 620, 280, 48], [620, -560, 320, 62], [-580, -580, 300, 55]
  ];
  for (const [hx, hz, hr, hh] of hillCoords) {
    const hMesh = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 14), mTuscanHill);
    hMesh.scale.set(1.3, 1, 0.9);
    hMesh.position.set(hx, hh * 0.45, hz);
    group.add(hMesh);
  }

  // ---- 2. ROMAN FLORENTIA CASTRUM GRID (CARDO & DECUMANUS) ----
  addBox(16, 0.25, 560, FORUM_X, 0.56, -40, mRoad, true);
  addBox(540, 0.25, 16, -20, 0.56, FORUM_Z, mRoad, true);
  addBox(82, 0.35, 62, FORUM_X, 0.62, FORUM_Z, mPaving, true);
  addBox(26, 22, 9, FORUM_X - 42, 11.5, FORUM_Z, mMarbleWhite);
  addBox(11, 14, 10, FORUM_X - 42, 7.5, FORUM_Z, mDarkArch);
  const colAb = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 15, 12), mMarbleWhite);
  colAb.position.set(FORUM_X + 6, 8.2, FORUM_Z);
  group.add(colAb);
  makeLabel(group, 'ROMAN FLORENTIA FORUM · CARDO & DECUMANUS', FORUM_X, 34, FORUM_Z, 0.92);

  // ---- 3. SANTA MARIA DEL FIORE (IL DUOMO) · BRUNELLESCHI'S DOME & CAMPANILE ----
  addBox(190, 0.6, 130, DUOMO_X, 0.75, DUOMO_Z, mMarbleWhite, true);
  addBox(88, 30, 44, DUOMO_X - 18, 16, DUOMO_Z, mMarbleStripe);
  addBox(54, 28, 86, DUOMO_X + 34, 15, DUOMO_Z, mMarbleStripe);
  const naveRoof = new THREE.Mesh(new THREE.CylinderGeometry(18, 28, 88, 3), mTerracotta);
  naveRoof.rotation.z = Math.PI / 2;
  naveRoof.rotation.y = Math.PI;
  naveRoof.scale.set(0.55, 1, 1.0);
  naveRoof.position.set(DUOMO_X - 18, 34.5, DUOMO_Z);
  group.add(naveRoof);

  const dX = DUOMO_X + 34, dZ = DUOMO_Z;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(24, 24.5, 18, 8), mMarbleStripe);
  drum.position.set(dX, 37, dZ);
  drum.castShadow = true;
  group.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(24, 8, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), mTerracotta);
  dome.scale.set(1, 1.48, 1);
  dome.position.set(dX, 46, dZ);
  dome.castShadow = true;
  group.add(dome);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(24.3, 0.72, 6, 14, Math.PI * 0.5), mMarbleWhite);
    rib.scale.set(1, 1.48, 1);
    rib.position.set(dX, 46, dZ);
    rib.rotation.y = a;
    group.add(rib);
  }
  const lant = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 13, 8), mMarbleWhite);
  lant.position.set(dX, 86, dZ);
  group.add(lant);
  const lSpire = new THREE.Mesh(new THREE.ConeGeometry(4.4, 7.5, 8), mMarbleWhite);
  lSpire.position.set(dX, 96, dZ);
  group.add(lSpire);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(2.1, 12, 12), mGold);
  orb.position.set(dX, 101.2, dZ);
  group.add(orb);

  // Giotto's Campanile
  addBox(14.5, 78, 14.5, DUOMO_X - 54, 40, DUOMO_Z + 28, mMarbleStripe);
  addBox(16.2, 3.2, 16.2, DUOMO_X - 54, 79.5, DUOMO_Z + 28, mMarbleWhite);

  // Baptistery of San Giovanni
  const bap = new THREE.Mesh(new THREE.CylinderGeometry(16, 16.5, 22, 8), mMarbleStripe);
  bap.position.set(DUOMO_X - 92, 12, DUOMO_Z);
  group.add(bap);
  const bapRoof = new THREE.Mesh(new THREE.ConeGeometry(16.8, 9, 8), mMarbleWhite);
  bapRoof.position.set(DUOMO_X - 92, 27.5, DUOMO_Z);
  group.add(bapRoof);

  makeLabel(group, 'IL DUOMO · BRUNELLESCHI’S DOME & GIOTTO’S CAMPANILE', dX - 18, 114, dZ, 1.25, 'rgba(72,18,24,0.94)', '#ffd977');

  // ---- 4. PALAZZO VECCHIO · PIAZZA DELLA SIGNORIA · UFFIZI GALLERY ----
  addBox(115, 0.6, 95, SIGN_X - 12, 0.75, SIGN_Z, mPaving, true);
  addBox(46, 32, 54, SIGN_X + 26, 17, SIGN_Z, mPietraForte);
  addBox(50, 4.5, 58, SIGN_X + 26, 34.5, SIGN_Z, mPietraForte);
  addBox(10.5, 68, 10.5, SIGN_X + 8, 50, SIGN_Z - 4, mPietraForte);
  addBox(13.5, 5.5, 13.5, SIGN_X + 8, 84, SIGN_Z - 4, mPietraForte);
  addBox(11.0, 10.5, 11.0, SIGN_X + 8, 91.5, SIGN_Z - 4, mMarbleWhite);
  const tSpire = new THREE.Mesh(new THREE.ConeGeometry(6.8, 10, 4), mTerracotta);
  tSpire.rotation.y = Math.PI / 4;
  tSpire.position.set(SIGN_X + 8, 101.5, SIGN_Z - 4);
  group.add(tSpire);
  addBox(0.6, 4.5, 4.5, SIGN_X + 2.5, 54, SIGN_Z - 4, mMarbleWhite);

  addBox(34, 16, 16, SIGN_X - 14, 9, SIGN_Z + 44, mPietraForte);
  for (const ax of [-24, -14, -4]) {
    addBox(7.2, 11.5, 17, SIGN_X + ax, 6.5, SIGN_Z + 44, mDarkArch);
  }
  const nep = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 1.4, 8), mMarbleWhite);
  nep.position.set(SIGN_X - 8, 1.6, SIGN_Z - 12);
  group.add(nep);
  const nepPool = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.4, 0.4, 8), mArno);
  nepPool.position.set(SIGN_X - 8, 2.2, SIGN_Z - 12);
  group.add(nepPool);

  // Uffizi Gallery Wings
  addBox(18, 20, 115, SIGN_X - 2, 10.5, SIGN_Z + 112, mPalazzo);
  addBox(18, 20, 115, SIGN_X + 42, 10.5, SIGN_Z + 112, mPalazzo);
  addBox(62, 18, 14, SIGN_X + 20, 9.5, SIGN_Z + 164, mPalazzo);
  addBox(22, 11, 15, SIGN_X + 20, 6.0, SIGN_Z + 164, mDarkArch);

  makeLabel(group, 'PALAZZO VECCHIO · PIAZZA DELLA SIGNORIA & UFFIZI', SIGN_X + 18, 110, SIGN_Z, 1.12, 'rgba(72,18,24,0.92)', '#ffd977');

  // ---- 5. PONTE VECCHIO OVER THE ARNO RIVER ----
  addBox(22, 3.2, 118, PONTE_X, 5.2, PONTE_Z, mPietraForte, true);
  for (const az of [-34, 0, 34]) {
    addBox(24, 5.2, 6.5, PONTE_X, 2.6, PONTE_Z + az, mPietraForte);
  }
  for (let z = -44; z <= 44; z += 12) {
    if (Math.abs(z) < 8) continue;
    addBox(6.8, 7.5, 10.5, PONTE_X - 8.5, 10.5, PONTE_Z + z, mPalazzo);
    addBox(7.2, 2.2, 11.0, PONTE_X - 8.5, 15.2, PONTE_Z + z, mTerracotta);
    addBox(6.8, 9.2, 10.5, PONTE_X + 8.5, 11.3, PONTE_Z + z, mPalazzo);
    addBox(7.2, 2.2, 11.0, PONTE_X + 8.5, 16.8, PONTE_Z + z, mTerracotta);
  }
  makeLabel(group, 'PONTE VECCHIO · ARNO RIVER & VASARI CORRIDOR', PONTE_X, 29, PONTE_Z, 1.0);

  // ---- 6. PALAZZO PITTI & BOBOLI GARDENS ----
  addBox(128, 26, 28, PITTI_X, 13.5, PITTI_Z, mPietraForte);
  addBox(130, 3.5, 30, PITTI_X, 27.5, PITTI_Z, mTerracotta);
  addBox(92, 0.5, 58, PITTI_X, 0.75, PITTI_Z - 44, mPaving, true);
  makeLabel(group, 'PALAZZO PITTI · BOBOLI GARDENS', PITTI_X, 40, PITTI_Z, 0.95);

  // ---- 7. RENAISSANCE PALAZZI URBAN FABRIC & TUSCAN CYPRESSES ----
  const palazziCoords = [
    [-210, -140, 48, 18, 36], [-210, -40, 44, 17, 42], [-210, 60, 48, 16, 38],
    [-210, 155, 52, 17, 36], [-115, 145, 42, 16, 38], [-115, -165, 46, 17, 34],
    [165, -140, 52, 18, 42], [165, -35, 46, 17, 40], [165, 70, 50, 17, 42],
    [165, 165, 54, 16, 34], [255, -80, 48, 16, 48], [255, 45, 50, 17, 44],
    [-195, 385, 52, 16, 36], [135, 385, 56, 16, 38], [240, 385, 48, 15, 34]
  ];
  for (const [px, pz, pw, ph, pd] of palazziCoords) {
    addBox(pw, ph, pd, px, ph / 2 + 0.4, pz, mPalazzo);
    addBox(pw + 2, 2.8, pd + 2, px, ph + 1.8, pz, mTerracotta);
  }

  const cyTrunk = new THREE.CylinderGeometry(0.45, 0.65, 4.5, 6);
  const cyCrown = new THREE.ConeGeometry(2.6, 16, 7);
  const cyPos = [];
  let seed = 4376;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 90; i++) {
    const x = -520 + rnd() * 1040;
    const z = 510 + rnd() * 220;
    cyPos.push([x, z, 0.85 + rnd() * 0.65]);
  }
  const trunks = new THREE.InstancedMesh(cyTrunk, new THREE.MeshLambertMaterial({ color: 0x5c4632 }), cyPos.length);
  const crowns = new THREE.InstancedMesh(cyCrown, mCypress, cyPos.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  cyPos.forEach(([x, z, k], i) => {
    p.set(x, 2.2 * k, z); sc.set(k, k, k); m4.compose(p, q, sc); trunks.setMatrixAt(i, m4);
    p.set(x, 11 * k, z); m4.compose(p, q, sc); crowns.setMatrixAt(i, m4);
  });
  group.add(trunks, crowns);

  // ---- 8. FIRENZE HIGH-SPEED RAIL TERMINUS ----
  addBox(124, 1.8, 72, TERM_X, 1.1, TERM_Z, mMarbleWhite, true);
  addBox(110, 16, 52, TERM_X, 10, TERM_Z, mPietraForte);
  const shed = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 106, 16, 1, false, 0, Math.PI), mMarbleWhite);
  shed.rotation.z = Math.PI / 2;
  shed.scale.set(0.45, 1, 1);
  shed.position.set(TERM_X, 18, TERM_Z);
  group.add(shed);
  addBox(10, 1.2, 2200, TERM_X - 42, 1.8, TERM_Z, mRoad);
  const expressTrain = new THREE.Group();
  for (let c = 0; c < 6; c++) {
    const car = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 20), mRailSilver);
    car.position.set(TERM_X - 42, 4.2, c * 21.5);
    expressTrain.add(car);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.7, 20.1), mRailRed);
    stripe.position.set(TERM_X - 42, 4.3, c * 21.5);
    expressTrain.add(stripe);
  }
  group.add(expressTrain);
  makeLabel(group, 'FIRENZE IMPERIALE HSR · ROME ↔ FLORENCE ↔ DANUBIA', TERM_X, 38, TERM_Z, 1.05, 'rgba(19,41,75,0.94)', '#f5d77a');

  // ---- 9. IN-VR PORTALS ----
  const pRoma = makeVrPortal('roma', 'Rome', 'Via Cassia · High-Speed Rail South', TERM_X + 52, 2.0, TERM_Z + 18, faceTo(TERM_X + 52, TERM_Z + 18, DUOMO_X, DUOMO_Z));
  const pDan  = makeVrPortal('danubia', 'Danubia', 'Alpine–Amber HSR North to Danubia', TERM_X + 52, 2.0, TERM_Z - 14, faceTo(TERM_X + 52, TERM_Z - 14, DUOMO_X, DUOMO_Z));
  const pFow  = makeVrPortal('fowling', 'Fowling Pond', 'Return to Raynham 1600', SIGN_X - 44, 1.1, SIGN_Z + 12, faceTo(SIGN_X - 44, SIGN_Z + 12, SIGN_X, SIGN_Z));
  group.add(pRoma.group, pDan.group, pFow.group);
  portals.push(pRoma.hitMesh, pDan.hitMesh, pFow.hitMesh);

  // ---- 10. CAMERA VIEWS, XR SPOTS, GROUND HEIGHT & TICK ----
  const views = {
    't-overview': { p: [-240, 290, 520], t: [15, 24, 10] },
    't-duomo':    { p: [DUOMO_X - 115, 76, DUOMO_Z + 125], t: [DUOMO_X + 20, 44, DUOMO_Z] },
    't-signoria': { p: [SIGN_X - 88, 56, SIGN_Z + 82], t: [SIGN_X + 18, 36, SIGN_Z] },
    't-ponte':    { p: [PONTE_X - 110, 32, PONTE_Z + 72], t: [PONTE_X, 10, PONTE_Z] },
    't-forum':    { p: [FORUM_X + 68, 38, FORUM_Z + 76], t: [FORUM_X - 12, 10, FORUM_Z] },
    't-terminus': { p: [TERM_X + 135, 58, TERM_Z + 110], t: [TERM_X, 12, TERM_Z] }
  };

  const xrSpots = [
    () => ({ x: DUOMO_X - 72, z: DUOMO_Z + 52, y: 1.05, face: [dX, dZ], banner: 'SANTA MARIA DEL FIORE · BRUNELLESCHI’S DOME' }),
    () => ({ x: SIGN_X - 32, z: SIGN_Z + 12, y: 1.05, face: [SIGN_X + 20, SIGN_Z], banner: 'PIAZZA DELLA SIGNORIA · PALAZZO VECCHIO' }),
    () => ({ x: PONTE_X, z: PONTE_Z - 48, y: 6.8, face: [PONTE_X, PONTE_Z + 30], banner: 'PONTE VECCHIO · CROSSING THE ARNO' }),
    () => ({ x: FORUM_X + 22, z: FORUM_Z + 18, y: 0.9, face: [FORUM_X - 36, FORUM_Z], banner: 'ROMAN FLORENTIA · CARDO & DECUMANUS FORUM' }),
    () => ({ x: TERM_X + 42, z: TERM_Z, y: 2.0, face: [TERM_X - 30, TERM_Z], banner: 'FIRENZE HSR · ROME ↔ FLORENCE ↔ DANUBIA' })
  ];

  const groundAt = (x, z) => {
    if (Math.abs(x - PONTE_X) < 13 && Math.abs(z - PONTE_Z) < 60) return 6.8;
    if (Math.hypot(x - TERM_X, z - TERM_Z) < 75) return 2.0;
    return 0.85;
  };

  function tick(t) {
    expressTrain.position.z = ((t * 58) % 1800) - 900;
  }

  group.userData.trains = [expressTrain];
  return { group, groundMeshes, portals, xrSpots, views, groundAt, tick };
}
