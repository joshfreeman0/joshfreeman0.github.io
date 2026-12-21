import * as THREE from 'three';
import { makeVrPortal } from './danubia.js?v=danubia4';

// ============================================================================
// CENTRAL EUROPEAN FORTRESS CITIES — TIER-SCALED 3D/VR WORLDS
// Tier 2 (Regional Power Hubs):
//   - Prague (50.0755° N, 14.4378° E) — Bohemian Basin Citadel, Prague Castle & Vltava
//   - Warsaw (52.2297° N, 21.0122° E) — Vistula Crossing, Royal Castle & Modlin Citadel
// Tier 3 (Chokepoint Fortresses):
//   - Olomouc (49.5938° N, 17.2509° E) — Moravian Gate Star Fortress on the Amber Road
//   - Wrocław (51.1079° N, 17.0385° E) — Oder River Crossing & Ostrów Tumski
//   - Regensburg (49.0134° N, 12.1016° E) — Castra Regina & Upper Danube Stone Bridge
// ============================================================================

const CONFIGS = {
  constantinople: {
    tier: 1,
    title: 'CONSTANTINOPLE · EASTERN IMPERIAL CAPITAL',
    legion: 'LEGIO I ORIENTIS · EASTERN IMPERIAL COMMAND (REPORTS TO ROME)',
    riverName: 'BOSPHORUS STRAIT & GOLDEN HORN CROSSING',
    citadelName: 'HAGIA SOPHIA GREAT DOME · GREAT PALACE & HIPPODROME',
    squareName: 'AUGUSTAION PLAZA · MILION & OBELISK OF THEODOSIUS',
    hsrName: 'CONSTANTINOPLE IMPERIAL HSR · DANUBIA ↔ ATHENS ↔ KYIV ↔ MOSCOW',
    wallColor: 0xeadac0,
    roofColor: 0xb85234,
    stoneColor: 0xcab89d,
    waterColor: 0x1e6082,
    starFort: false,
    castleHill: true,
    isConstantinople: true,
    urbanCount: 110
  },
  prague: {
    tier: 2,
    title: 'PRAGUE · BOHEMIAN BASIN CITADEL',
    legion: 'LEGIO XVI BOHEMICA · COMMANDED FROM ROME',
    riverName: 'VLTAVA RIVER · CHARLES BRIDGE',
    citadelName: 'PRAGUE CASTLE (HRADČANY) & ST. VITUS CATHEDRAL',
    squareName: 'OLD TOWN SQUARE · ASTRONOMICAL CLOCKTOWER',
    hsrName: 'PRAGUE IMPERIAL HSR · DANUBIA ↔ MAINZ ↔ WARSAW',
    wallColor: 0xe6d6bc,
    roofColor: 0xb64a30,
    stoneColor: 0xb9aa94,
    waterColor: 0x266580,
    starFort: false,
    castleHill: true,
    urbanCount: 72
  },
  warsaw: {
    tier: 2,
    title: 'WARSAW · VISTULA CROSSING & CITADEL',
    legion: 'LEGIO XVIII VISTULANA · COMMANDED FROM ROME',
    riverName: 'VISTULA RIVER · IMPERIAL CROSSING',
    citadelName: 'WARSAW ROYAL CASTLE & MODLIN STAR BASTION',
    squareName: 'CASTLE SQUARE · SIGISMUND’S COLUMN',
    hsrName: 'WARSAW IMPERIAL HSR · WROCŁAW ↔ OLOMOUC ↔ DANUBIA',
    wallColor: 0xdfb995,
    roofColor: 0xa64232,
    stoneColor: 0xc2b29b,
    waterColor: 0x28677d,
    starFort: true,
    castleHill: false,
    urbanCount: 68
  },
  olomouc: {
    tier: 3,
    title: 'OLOMOUC · MORAVIAN GATE STAR FORTRESS',
    legion: 'LEGIO XV MORAVICA · COMMANDED FROM ROME',
    riverName: 'MORAVA RIVER · AMBER ROAD MOAT',
    citadelName: 'OLOMOUC STAR FORTRESS & ST. WENCESLAS CATHEDRAL',
    squareName: 'UPPER SQUARE · HOLY TRINITY COLUMN',
    hsrName: 'OLOMOUC AMBER HSR · DANUBIA ↔ WROCŁAW',
    wallColor: 0xe8d9be,
    roofColor: 0x9f452d,
    stoneColor: 0xb7a68f,
    waterColor: 0x2a6d82,
    starFort: true,
    castleHill: false,
    urbanCount: 44
  },
  wroclaw: {
    tier: 3,
    title: 'WROCŁAW · ODER RIVER CROSSING',
    legion: 'LEGIO XVII SILESIACA · COMMANDED FROM ROME',
    riverName: 'ODER RIVER · OSTRÓW TUMSKI ISLAND',
    citadelName: 'OSTRÓW TUMSKI CATHEDRAL & SILESIAN BASTION',
    squareName: 'RYNEK MARKET SQUARE · GOTHIC TOWN HALL',
    hsrName: 'WROCŁAW HSR · OLOMOUC ↔ WARSAW ↔ PRAGUE',
    wallColor: 0xdcb992,
    roofColor: 0xa84731,
    stoneColor: 0xb89f86,
    waterColor: 0x27687e,
    starFort: true,
    castleHill: false,
    urbanCount: 46
  },
  regensburg: {
    tier: 3,
    title: 'REGENSBURG · CASTRA REGINA (UPPER DANUBE)',
    legion: 'LEGIO III ITALICA · COMMANDED FROM ROME',
    riverName: 'UPPER DANUBE · 16-ARCH STONE BRIDGE',
    citadelName: 'CASTRA REGINA LEGIONARY FORTRESS & CATHEDRAL',
    squareName: 'PORTA PRAETORIA · ROMAN DANUBE LIMES GATE',
    hsrName: 'REGENSBURG DANUBE HSR · MAINZ ↔ VIENNA ↔ DANUBIA',
    wallColor: 0xe5d6bc,
    roofColor: 0xa34932,
    stoneColor: 0xb8ac98,
    waterColor: 0x256982,
    starFort: false,
    castleHill: false,
    urbanCount: 46
  }
};

function faceTo(x, z, tx, tz) {
  return Math.atan2(-(tx - x), -(tz - z));
}

function makeLabel(group, text, x, y, z, size = 1, bg = 'rgba(19,41,75,0.92)', fg = '#f8e6b8') {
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
  g.font = 'bold 40px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.position.set(x, y, z);
  sp.scale.set(72 * size, 9 * size, 1);
  group.add(sp);
  return sp;
}

export async function buildFortressWorld(id) {
  const cfg = CONFIGS[id] || CONFIGS.prague;
  const group = new THREE.Group();
  group.name = 'fortress-' + id;
  const groundMeshes = [];
  const portals = [];

  const mGround = new THREE.MeshStandardMaterial({ color: 0x4b7040, roughness: 0.92, metalness: 0.02 });
  const mPaving = new THREE.MeshStandardMaterial({ color: 0xc9beab, roughness: 0.86, metalness: 0.02 });
  const mWall   = new THREE.MeshStandardMaterial({ color: cfg.wallColor, roughness: 0.74, metalness: 0.04 });
  const mStone  = new THREE.MeshStandardMaterial({ color: cfg.stoneColor, roughness: 0.82, metalness: 0.04 });
  const mRoof   = new THREE.MeshStandardMaterial({ color: cfg.roofColor, roughness: 0.72, metalness: 0.05 });
  const mSlate  = new THREE.MeshStandardMaterial({ color: 0x2f3e4f, roughness: 0.60, metalness: 0.18 });
  const mWater  = new THREE.MeshStandardMaterial({ color: cfg.waterColor, roughness: 0.14, metalness: 0.34, transparent: true, opacity: 0.88 });
  const mGold   = new THREE.MeshStandardMaterial({ color: 0xd4aa37, roughness: 0.25, metalness: 0.82 });
  const mCrimson= new THREE.MeshStandardMaterial({ color: 0x8f1d2c, roughness: 0.70, metalness: 0.08 });
  const mWhite  = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.58, metalness: 0.05 });
  const mDark   = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.6, metalness: 0.1 });
  const mRailS  = new THREE.MeshStandardMaterial({ color: 0xe6ecf2, roughness: 0.28, metalness: 0.65 });

  const addBox = (w, h, d, x, y, z, mat, isGround = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = !isGround; m.receiveShadow = true;
    group.add(m);
    if (isGround) groundMeshes.push(m);
    return m;
  };

  // 1. Base valley ground & river crossing
  const base = new THREE.Mesh(new THREE.PlaneGeometry(3400, 3400), mGround);
  base.rotation.x = -Math.PI / 2;
  base.receiveShadow = true;
  group.add(base);
  groundMeshes.push(base);

  const riverZ = 190;
  const river = new THREE.Mesh(new THREE.BoxGeometry(3400, 0.4, 96), mWater);
  river.position.set(0, 0.18, riverZ);
  group.add(river);
  addBox(3400, 3.0, 4.5, 0, 1.4, riverZ - 50, mStone, true);
  addBox(3400, 3.0, 4.5, 0, 1.4, riverZ + 50, mStone, true);

  // Historic city stone terrace
  addBox(920, 0.5, 680, 0, 0.25, -130, mPaving, true);

  // Monumental Multi-Arch Stone Bridge (Charles Bridge / Steinerne Brücke / Oder-Vistula Bridge)
  addBox(22, 3.4, 112, 0, 4.8, riverZ, mStone, true);
  for (const bz of [-36, -12, 12, 36]) addBox(24, 5.2, 5.5, 0, 2.5, riverZ + bz, mStone);
  // Gothic Bridge Gate Towers at both ends
  for (const gz of [riverZ - 54, riverZ + 54]) {
    addBox(16, 26, 12, 0, 13.5, gz, mStone);
    addBox(7, 10, 13, 0, 6.2, gz, mDark);
    const bSpire = new THREE.Mesh(new THREE.ConeGeometry(9.5, 11, 4), mSlate);
    bSpire.rotation.y = Math.PI / 4; bSpire.position.set(0, 32, gz); group.add(bSpire);
  }
  makeLabel(group, cfg.riverName, 0, 42, riverZ, 0.95);

  // 2. Central Civic Square & Column / Town Hall
  addBox(120, 0.6, 100, 0, 0.7, 15, mWhite, true);
  addBox(46, 22, 34, 48, 11.5, 15, mWall);
  addBox(48, 4.5, 36, 48, 24.8, 15, mRoof);
  // Town Hall / Clocktower Spire
  addBox(11, 56, 11, 26, 28.5, 15, mStone);
  const thSpire = new THREE.Mesh(new THREE.ConeGeometry(7.5, 14, 4), mSlate);
  thSpire.rotation.y = Math.PI / 4; thSpire.position.set(26, 63, 15); group.add(thSpire);
  addBox(0.6, 4.5, 4.5, 20.4, 38, 15, mGold); // Astronomical / Imperial Clock Face
  // Central Trinity / Sigismund / Imperial Column
  const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 22, 12), mWhite);
  col.position.set(-14, 12, 15); group.add(col);
  const colTop = new THREE.Mesh(new THREE.SphereGeometry(1.9, 10, 10), mGold);
  colTop.position.set(-14, 24, 15); group.add(colTop);
  makeLabel(group, cfg.squareName, 12, 76, 15, 0.95);

  // 3. CITADEL / CASTLE / CATHEDRAL COMPLEX (z = -180)
  const citY = cfg.castleHill ? 18 : 0.6;
  if (cfg.castleHill) {
    addBox(260, 18, 180, 0, 9, -185, mStone, true);
  }
  // Royal Castle / Fortress Palace Wings
  addBox(148, 22, 24, 0, citY + 11, -140, mWall);
  addBox(150, 4.5, 26, 0, citY + 24, -140, mRoof);
  addBox(24, 20, 92, -62, citY + 10, -195, mWall);
  addBox(24, 20, 92,  62, citY + 10, -195, mWall);
  // Twin-Spired Gothic Cathedral inside Citadel (St. Vitus / St. Wenceslas / Regensburg / Ostrów Tumski)
  addBox(44, 30, 74, 0, citY + 15, -205, mStone);
  for (const sx of [-15, 15]) {
    addBox(11, 58, 11, sx, citY + 29, -172, mStone);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(7.2, 24, 8), mSlate);
    sp.position.set(sx, citY + 70, -172); group.add(sp);
  }
  // Tier 1 Eastern Imperial Capital: Hagia Sophia Great Dome & Hippodrome Spina
  if (cfg.isConstantinople) {
    const hsBase = new THREE.Mesh(new THREE.BoxGeometry(88, 30, 88), mWall);
    hsBase.position.set(0, citY + 15, -205); group.add(hsBase);
    const hsDome = new THREE.Mesh(new THREE.SphereGeometry(28, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), mSlate);
    hsDome.position.set(0, citY + 30, -205); group.add(hsDome);
    const hsGold = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 10), mGold);
    hsGold.position.set(0, citY + 59, -205); group.add(hsGold);
    for (const [mx, mz] of [[-46, -248], [46, -248], [-46, -162], [46, -162]]) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.0, 68, 10), mWhite);
      sp.position.set(mx, citY + 34, mz); group.add(sp);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 12, 10), mGold);
      cap.position.set(mx, citY + 74, mz); group.add(cap);
    }
    // Hippodrome Spina & Obelisk of Theodosius
    addBox(12, 3, 140, -110, 2, -35, mWhite);
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.0, 28, 4), mGold);
    ob.rotation.y = Math.PI / 4; ob.position.set(-110, 16, -35); group.add(ob);
  }
  makeLabel(group, cfg.citadelName, 0, citY + 94, -185, 1.15, 'rgba(72,18,24,0.94)', '#ffd977');

  // 4. STAR FORTRESS POLYGONAL BASTIONS (for Olomouc, Warsaw, Wrocław) OR ROMAN CASTRA WALLS (Regensburg, Prague)
  if (cfg.starFort) {
    const pts = 8;
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const bx = Math.cos(a) * 290, bz = -100 + Math.sin(a) * 240;
      const bast = new THREE.Mesh(new THREE.ConeGeometry(42, 14, 4), mStone);
      bast.position.set(bx, 7, bz);
      bast.rotation.y = -a + Math.PI / 4;
      group.add(bast);
    }
    const moat = new THREE.Mesh(new THREE.RingGeometry(295, 325, 32), mWater);
    moat.rotation.x = -Math.PI / 2;
    moat.scale.set(1.0, 0.84, 1);
    moat.position.set(0, 0.36, -100);
    group.add(moat);
  } else {
    // Roman Legionary Castra Rectangular Stone Curtain Walls & Corner Watchtowers
    addBox(360, 12, 8, 0, 6, -310, mStone);
    addBox(8, 12, 260, -180, 6, -180, mStone);
    addBox(8, 12, 260,  180, 6, -180, mStone);
    for (const [tx, tz] of [[-180, -310], [180, -310], [-180, -50], [180, -50]]) {
      addBox(18, 22, 18, tx, 11, tz, mStone);
      const tr = new THREE.Mesh(new THREE.ConeGeometry(13, 8, 4), mRoof);
      tr.rotation.y = Math.PI / 4; tr.position.set(tx, 26, tz); group.add(tr);
    }
  }

  // 5. ROMAN LEGION COMMAND CASTRA & IMPERIAL EAGLE BANNER (Commanded from Rome)
  const legX = -155, legZ = 35;
  addBox(74, 10, 56, legX, 5.2, legZ, mStone);
  addBox(76, 2.2, 58, legX, 11.2, legZ, mCrimson);
  // Legion Eagle Standard
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 28, 8), mGold);
  pole.position.set(legX + 42, 14, legZ); group.add(pole);
  addBox(9, 5, 0.5, legX + 46.5, 23, legZ, mCrimson);
  const eagle = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0), mGold);
  eagle.position.set(legX + 42, 29.5, legZ); group.add(eagle);
  makeLabel(group, cfg.legion, legX, 38, legZ, 0.88, 'rgba(92,18,24,0.95)', '#ffd977');

  // 6. TIER-SCALED URBAN FABRIC (Tier 2 gets denser, taller Baroque palazzi; Tier 3 gets compact fortress quarters)
  const blocks = [];
  let seed = id.charCodeAt(0) * 137 + id.charCodeAt(1) * 31;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < cfg.urbanCount; i++) {
    const bx = (rnd() - 0.5) * 680;
    const bz = -280 + rnd() * 400;
    if (Math.hypot(bx, bz - 15) < 88) continue;
    if (Math.hypot(bx, bz + 185) < 130) continue;
    if (Math.hypot(bx - legX, bz - legZ) < 62) continue;
    if (Math.abs(bz - riverZ) < 70) continue;
    const hBase = cfg.tier === 2 ? 14 : 10;
    blocks.push([bx, 0.5, bz, (Math.floor(rnd() * 4) * Math.PI) / 2, 18 + rnd() * 20, hBase + rnd() * 9]);
  }
  const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, 0.5, 0);
  const imB = new THREE.InstancedMesh(bGeo, mWall, blocks.length);
  const rGeo = new THREE.CylinderGeometry(0.45, 0.72, 1, 4); rGeo.rotateY(Math.PI / 4); rGeo.translate(0, 0.5, 0);
  const imR = new THREE.InstancedMesh(rGeo, mRoof, blocks.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  blocks.forEach((b, i) => {
    q.setFromAxisAngle(up, b[3]);
    s.set(b[4], b[5], b[4] * 0.76); p.set(b[0], b[1], b[2]);
    m4.compose(p, q, s); imB.setMatrixAt(i, m4);
    s.set(b[4] * 1.04, 4.2, b[4] * 0.80); p.set(b[0], b[1] + b[5], b[2]);
    m4.compose(p, q, s); imR.setMatrixAt(i, m4);
  });
  group.add(imB, imR);

  // 7. HIGH-SPEED RAIL TERMINUS & ANIMATED EXPRESS TRAIN
  const termX = 310, termZ = 45;
  addBox(96, 1.8, 56, termX, 1.0, termZ, mWhite, true);
  addBox(86, 14, 40, termX, 8.5, termZ, mStone);
  addBox(8, 1.2, 2000, termX + 38, 1.6, termZ, mStone);
  const train = new THREE.Group();
  for (let c = 0; c < 5; c++) {
    const car = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 20), mRailS);
    car.position.set(termX + 38, 4.0, c * 21.5); train.add(car);
    const st = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.7, 20.1), mCrimson);
    st.position.set(termX + 38, 4.1, c * 21.5); train.add(st);
  }
  group.add(train);
  makeLabel(group, cfg.hsrName, termX, 34, termZ, 0.92, 'rgba(19,41,75,0.94)', '#f5d77a');

  // 8. IN-VR PORTALS
  const pDan  = makeVrPortal('danubia', 'Danubia', 'Imperial HSR to Danubia', termX - 42, 2.0, termZ - 14, faceTo(termX - 42, termZ - 14, 0, 15));
  const pRoma = makeVrPortal('roma', 'Rome HQ', 'Supreme Legion Command · Rome', termX - 42, 2.0, termZ + 16, faceTo(termX - 42, termZ + 16, 0, 15));
  group.add(pDan.group, pRoma.group);
  portals.push(pDan.hitMesh, pRoma.hitMesh);

  const views = {
    't-overview': { p: [-240, 260, 440], t: [0, 22, -45] },
    't-citadel':  { p: [-135, citY + 84, -40], t: [0, citY + 32, -185] },
    't-bridge':   { p: [-110, 42, riverZ + 88], t: [0, 14, riverZ] },
    't-forum':    { p: [-72, 46, 98], t: [12, 18, 15] },
    't-terminus': { p: [termX - 130, 56, termZ + 115], t: [termX, 12, termZ] }
  };

  const xrSpots = [
    () => ({ x: -42, z: 42, y: 1.0, face: [16, 15], banner: cfg.squareName }),
    () => ({ x: -35, z: -110, y: citY + 0.8, face: [0, -185], banner: cfg.citadelName }),
    () => ({ x: 0, z: riverZ - 42, y: 6.8, face: [0, riverZ + 40], banner: cfg.riverName }),
    () => ({ x: termX - 30, z: termZ, y: 2.0, face: [termX + 30, termZ], banner: cfg.hsrName })
  ];

  const groundAt = (x, z) => {
    if (cfg.castleHill && Math.abs(x) < 130 && Math.abs(z + 185) < 90) return 18.4;
    if (Math.abs(x) < 12 && Math.abs(z - riverZ) < 58) return 6.6;
    if (Math.hypot(x - termX, z - termZ) < 60) return 2.0;
    return 0.75;
  };

  function tick(t) {
    train.position.z = ((t * 56) % 1600) - 800;
  }

  group.userData.trains = [train];
  return { group, groundMeshes, portals, xrSpots, views, groundAt, tick };
}
