import * as THREE from 'three';
import { makeVrPortal } from './danubia.js?v=danubia3';

function makeLabel(group, text, x, y, z, size = 1, bg = 'rgba(19,41,75,0.88)', fg = '#ffffff') {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const fs = 42;
  g.font = 'bold ' + fs + 'px Georgia, serif';
  const w = Math.ceil(g.measureText(text).width + 44);
  c.width = w; c.height = fs + 28;
  g.font = 'bold ' + fs + 'px Georgia, serif';
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(2, 2, w - 4, c.height - 4, 14); g.fill();
  g.strokeStyle = '#C59B27'; g.lineWidth = 4; g.stroke();
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, c.height / 2 + 1);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  sp.scale.set((w / 46) * size * 2.2, (c.height / 46) * size * 2.2, 1);
  sp.position.set(x, y, z);
  group.add(sp);
  return sp;
}

function faceTo(x, z, tx, tz) {
  return Math.atan2(-(tx - x), -(tz - z));
}

export async function buildAlbion(waterMat) {
  const group = new THREE.Group();
  const groundMeshes = [];
  const portals = [];

  // Shared British Classical Baroque Materials (Wren & Vanbrugh Portland Stone — ZERO modern glass)
  const mPortland = new THREE.MeshStandardMaterial({ color: 0xeee7d5, roughness: 0.72, metalness: 0.04 });
  const mBathStone = new THREE.MeshStandardMaterial({ color: 0xe2d5b7, roughness: 0.78, metalness: 0.03 });
  const mPlinth = new THREE.MeshStandardMaterial({ color: 0xc9beaa, roughness: 0.84, metalness: 0.05 });
  const mRomanStone = new THREE.MeshStandardMaterial({ color: 0x9b907e, roughness: 0.94, metalness: 0.02 });
  const mCobble = new THREE.MeshStandardMaterial({ color: 0x8a8275, roughness: 0.92, metalness: 0.03 });
  const mAvenue = new THREE.MeshStandardMaterial({ color: 0xd8d0be, roughness: 0.82, metalness: 0.02 });
  const mLeadDome = new THREE.MeshStandardMaterial({ color: 0x4b5763, roughness: 0.46, metalness: 0.48 });
  const mSlate = new THREE.MeshStandardMaterial({ color: 0x2c3645, roughness: 0.72, metalness: 0.14 });
  const mCopper = new THREE.MeshStandardMaterial({ color: 0x4c8573, roughness: 0.48, metalness: 0.34 });
  const mGold = new THREE.MeshStandardMaterial({ color: 0xd4ad3c, roughness: 0.30, metalness: 0.80 });
  const mGoldGlow = new THREE.MeshStandardMaterial({ color: 0xe5c97b, emissive: 0xc59b27, emissiveIntensity: 0.48, roughness: 0.3, metalness: 0.65 });
  const mNavy = new THREE.MeshStandardMaterial({ color: 0x13294b, roughness: 0.58, metalness: 0.12 });
  const mCrimson = new THREE.MeshStandardMaterial({ color: 0x9e1b32, roughness: 0.56, metalness: 0.10 });
  const mWindow = new THREE.MeshStandardMaterial({ color: 0x243447, roughness: 0.32, metalness: 0.25 });
  const mLawn = new THREE.MeshStandardMaterial({ color: 0x467a3f, roughness: 0.92 });
  const mOakLeaf = new THREE.MeshStandardMaterial({ color: 0x2f5a2c, roughness: 0.93 });
  const mTrunk = new THREE.MeshStandardMaterial({ color: 0x4e3927, roughness: 0.95 });

  // 1. CLEARED-FOOTPRINT ROLLING ENGLISH MIDLANDS TERRAIN (High Cross Summit at 0,0)
  function groundAt(x, z) {
    const r = Math.hypot(x, z);
    if (r < 175) return 0; // Cleared flat ceremonial precinct & Four-Nation Gardens
    const t = Math.min(1, (r - 175) / 260);
    const gentleRoll = (Math.sin(x * 0.008) * Math.cos(z * 0.008) * 3.8 + Math.sin(x * 0.017 + z * 0.011) * 1.6) * t;
    const slope = -t * t * 6.5; // High Cross sits on the natural Midlands watershed crest
    return gentleRoll + slope;
  }

  const terrGeo = new THREE.PlaneGeometry(1100, 1100, 96, 96);
  terrGeo.rotateX(-Math.PI / 2);
  const pos = terrGeo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const cInner = new THREE.Color(0x4c8043);
  const cOuter = new THREE.Color(0x3f6d38);
  const cMeadow = new THREE.Color(0x558746);
  const tmpC = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vz = pos.getZ(i);
    const vy = groundAt(vx, vz);
    pos.setY(i, vy);
    const r = Math.hypot(vx, vz);
    const k = Math.min(1, r / 380);
    tmpC.copy(cInner).lerp(k > 0.5 ? cOuter : cMeadow, k);
    cols[i * 3] = tmpC.r; cols[i * 3 + 1] = tmpC.g; cols[i * 3 + 2] = tmpC.b;
  }
  terrGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  terrGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(terrGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }));
  terrain.receiveShadow = true;
  group.add(terrain);
  groundMeshes.push(terrain);

  // 2. WATLING STREET (NW-SE, 134°) & FOSSE WAY (SW-NE, 27°) GRAND CEREMONIAL AVENUES
  function addAvenue(angleDeg, length, width, yOff = 0.06) {
    const rad = THREE.MathUtils.degToRad(angleDeg);
    const road = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, length), mAvenue);
    road.position.set(0, yOff, 0);
    road.rotation.y = rad;
    road.receiveShadow = true;
    group.add(road);
    groundMeshes.push(road);

    // Gold-and-navy ceremonial curb trim
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, length), mPlinth);
      curb.position.set(Math.cos(rad) * side * (width / 2 + 0.3), yOff + 0.04, -Math.sin(rad) * side * (width / 2 + 0.3));
      curb.rotation.y = rad;
      group.add(curb);
    }
  }
  // Watling Street (bearing 134° -> NW-SE) & Fosse Way (bearing 27° -> SW-NE) + N-S Parliament Mall
  addAvenue(46, 620, 14, 0.05);   // Watling Street axis
  addAvenue(-27, 620, 14, 0.06);  // Fosse Way axis
  addAvenue(0, 320, 22, 0.07);    // Grand Ceremonial Parliament Mall (N-S)
  addAvenue(90, 320, 16, 0.07);   // East-West Four-Nation Cross Mall

  // Inner Octagonal Grand Ring Boulevard (radius 155 m)
  const innerRingR = 155;
  for (let i = 0; i < 8; i++) {
    const a1 = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const a2 = ((i + 1) / 8) * Math.PI * 2 + Math.PI / 8;
    const x1 = Math.sin(a1) * innerRingR, z1 = -Math.cos(a1) * innerRingR;
    const x2 = Math.sin(a2) * innerRingR, z2 = -Math.cos(a2) * innerRingR;
    const segLen = Math.hypot(x2 - x1, z2 - z1);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(11, 0.14, segLen + 4), mAvenue);
    seg.position.set((x1 + x2) / 2, 0.06, (z1 + z2) / 2);
    seg.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    seg.receiveShadow = true;
    group.add(seg);
    groundMeshes.push(seg);
  }

  // 3. VENONIS ARCHAEOLOGICAL SANCTUARY & RESTORED 1712 HIGH CROSS MONUMENT AT (0, 0)
  const plazaR = 30;
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(plazaR, plazaR + 0.6, 0.24, 32), mCobble);
  plaza.position.set(0, 0.10, 0);
  plaza.receiveShadow = true;
  group.add(plaza);
  groundMeshes.push(plaza);

  const plazaRim = new THREE.Mesh(new THREE.TorusGeometry(plazaR, 0.42, 10, 48), mPortland);
  plazaRim.rotation.x = Math.PI / 2;
  plazaRim.position.y = 0.25;
  group.add(plazaRim);

  // Excavated Roman Venonis low stone ruin wall foundations framing the plaza (SM 1003566)
  const ruinWalls = [
    [-16, -12, 8.5, 1.05, 0.85, 0.2],
    [-20, -8, 0.85, 0.9, 6.2, 0.2],
    [-14, 14, 9.2, 0.95, 0.8, -0.35],
    [-18.5, 11, 0.8, 0.85, 5.4, -0.35],
    [16, 13, 8.8, 1.1, 0.85, 0.45],
    [20, 8.5, 0.85, 0.9, 5.8, 0.45],
    [15, -13, 7.6, 0.85, 0.8, -0.25],
    [19, -9.5, 0.8, 0.95, 5.0, -0.25],
  ];
  for (const [rx, rz, rw, rh, rd, ry] of ruinWalls) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rd), mRomanStone);
    w.position.set(rx, 0.2 + rh / 2, rz);
    w.rotation.y = ry;
    w.castShadow = true;
    w.receiveShadow = true;
    group.add(w);
  }
  // Interpretive stone plinths around Venonis ruins
  for (const [px, pz] of [[-11, 16], [11, 16], [-16, -6], [16, -6]]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.45, 0.7), mPortland);
    st.position.set(px, 0.92, pz);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 0.85), mGold);
    cap.position.set(px, 1.70, pz);
    group.add(st, cap);
  }

  // RESTORED 1712 EARL OF DENBIGH HIGH CROSS FOUR-DORIC-COLUMN MONUMENT
  const mon = new THREE.Group();
  mon.position.set(0, 0.22, 0);
  // 3 stepped octagonal base plinths
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(5.6 - s * 0.75, 5.9 - s * 0.75, 0.45, 8), mPlinth);
    step.position.y = 0.22 + s * 0.45;
    step.castShadow = true; step.receiveShadow = true;
    mon.add(step);
  }
  // Sculpted central pedestal (the surviving Grade II listed plinth)
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 2.5, 8), mPortland);
  ped.position.y = 2.60;
  ped.castShadow = true;
  mon.add(ped);
  const pedCornice = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.3, 0.42, 8), mBathStone);
  pedCornice.position.y = 4.02;
  mon.add(pedCornice);
  // Four Classical Doric Columns
  const colOff = 1.95;
  for (const [cx, cz] of [[-colOff, -colOff], [colOff, -colOff], [-colOff, colOff], [colOff, colOff]]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.36, 16), mBathStone);
    base.position.set(cx, 4.40, cz);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 6.4, 16), mPortland);
    shaft.position.set(cx, 7.78, cz);
    shaft.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.42, 0.42, 16), mBathStone);
    cap.position.set(cx, 11.15, cz);
    mon.add(base, shaft, cap);
  }
  // Entablature & Cornice
  const entab = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.4, 1.05, 8), mPortland);
  entab.position.y = 11.88;
  mon.add(entab);
  const goldRing = new THREE.Mesh(new THREE.TorusGeometry(3.48, 0.12, 8, 24), mGold);
  goldRing.rotation.x = Math.PI / 2;
  goldRing.position.y = 12.38;
  mon.add(goldRing);
  // Carved Stone Orb & Gilded Cross Finial
  const orbPed = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.45, 0.85, 12), mBathStone);
  orbPed.position.y = 12.82;
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1.18, 20, 16), mPortland);
  orb.position.y = 14.15;
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.8, 0.36), mGold);
  crossV.position.y = 16.5;
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.36, 0.36), mGold);
  crossH.position.y = 16.95;
  mon.add(orbPed, orb, crossV, crossH);
  group.add(mon);
  makeLabel(group, '1712 HIGH CROSS MONUMENT · ROMAN VENONIS SANCTUARY', 0, 21.5, 0, 0.92);

  // 4. GREAT FEDERAL ROTUNDA & UK PARLIAMENT PALACE (Wren & Vanbrugh Portland Stone)
  const parl = new THREE.Group();
  parl.position.set(0, 0, -96);

  // Raised rusticated podium & grand stairs
  const podium = new THREE.Mesh(new THREE.BoxGeometry(118, 4.2, 54), mPlinth);
  podium.position.set(0, 2.1, 0);
  podium.receiveShadow = true; podium.castShadow = true;
  parl.add(podium);
  groundMeshes.push(podium);
  for (let s = 0; s < 8; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(30, 0.52, 1.6), mPortland);
    st.position.set(0, 0.26 + s * 0.52, 33.4 - s * 0.85);
    parl.add(st);
  }

  // Main Classical Baroque Palace Body & Colonnaded Wings (12 ITL 1 Regional Benches)
  const coreBody = new THREE.Mesh(new THREE.BoxGeometry(44, 18.5, 38), mPortland);
  coreBody.position.set(0, 13.4, -2);
  coreBody.castShadow = true; coreBody.receiveShadow = true;
  parl.add(coreBody);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(34, 14.5, 28), mPortland);
    wing.position.set(side * 38, 11.4, -3);
    wing.castShadow = true; wing.receiveShadow = true;
    parl.add(wing);
    const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(35, 1.4, 29), mBathStone);
    wingRoof.position.set(side * 38, 19.3, -3);
    parl.add(wingRoof);
    // Wing colonnade
    for (let c = 0; c < 6; c++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 11.5, 12), mBathStone);
      col.position.set(side * (24 + c * 5.2), 10.0, 12.2);
      parl.add(col);
    }
    // End Pavilion with Copper Cupola
    const pav = new THREE.Mesh(new THREE.BoxGeometry(15, 17, 30), mPortland);
    pav.position.set(side * 54, 12.7, -2);
    const pavDome = new THREE.Mesh(new THREE.SphereGeometry(5.6, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), mCopper);
    pavDome.position.set(side * 54, 21.2, -2);
    const pavFin = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 3.2, 8), mGold);
    pavFin.position.set(side * 54, 28.0, -2);
    parl.add(pav, pavDome, pavFin);
  }

  // Octastyle Portico & Triangular Pediment
  for (let i = 0; i < 8; i++) {
    const px = -14 + i * 4.0;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 15.8, 14), mPortland);
    col.position.set(px, 12.1, 22.8);
    col.castShadow = true;
    parl.add(col);
  }
  const architrave = new THREE.Mesh(new THREE.BoxGeometry(33, 2.2, 8), mBathStone);
  architrave.position.set(0, 21.1, 20.5);
  parl.add(architrave);
  // Pediment prism
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-17, 0); pedShape.lineTo(17, 0); pedShape.lineTo(0, 6.2); pedShape.closePath();
  const pedMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(pedShape, { depth: 7.4, bevelEnabled: false }), mPortland);
  pedMesh.position.set(0, 22.2, 16.8);
  parl.add(pedMesh);

  // Monumental Wren-Style Colonnaded Drum, Ribbed Lead Dome & Gilded Lantern
  const drumBase = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 17.5, 5.5, 28), mPortland);
  drumBase.position.set(0, 25.4, -2);
  const drumCore = new THREE.Mesh(new THREE.CylinderGeometry(13.8, 14.2, 11.5, 28), mBathStone);
  drumCore.position.set(0, 33.8, -2);
  parl.add(drumBase, drumCore);
  // Peristyle columns around drum
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const dc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 10.6, 10), mPortland);
    dc.position.set(Math.sin(a) * 15.6, 33.4, -2 + Math.cos(a) * 15.6);
    parl.add(dc);
  }
  const drumCornice = new THREE.Mesh(new THREE.CylinderGeometry(16.8, 16.4, 1.6, 28), mPortland);
  drumCornice.position.set(0, 39.8, -2);
  const mainDome = new THREE.Mesh(new THREE.SphereGeometry(15.2, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), mLeadDome);
  mainDome.scale.set(1, 1.15, 1);
  mainDome.position.set(0, 40.4, -2);
  mainDome.castShadow = true;
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 7.2, 14), mPortland);
  lantern.position.set(0, 59.5, -2);
  const lanternCupola = new THREE.Mesh(new THREE.SphereGeometry(3.1, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), mGold);
  lanternCupola.position.set(0, 63.1, -2);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 6.0, 8), mGold);
  spire.position.set(0, 68.5, -2);
  parl.add(drumCornice, mainDome, lantern, lanternCupola, spire);

  // Crimson, Navy & Gold Civic Banners on Parliament Facade
  for (let i = 0; i < 6; i++) {
    const bx = -44 + i * 17.6;
    const bMat = (i % 2 === 0) ? mCrimson : mNavy;
    const banner = new THREE.Mesh(new THREE.BoxGeometry(2.4, 8.5, 0.16), bMat);
    banner.position.set(bx, 13.5, Math.abs(bx) < 18 ? 23.8 : 13.2);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.45, 0.2), mGold);
    trim.position.set(bx, 9.2, Math.abs(bx) < 18 ? 23.8 : 13.2);
    parl.add(banner, trim);
  }
  group.add(parl);
  makeLabel(group, 'UK FEDERAL PARLIAMENT · 12 ITL 1 REGIONS + CROWN DEPENDENCIES + BOTS', 0, 77, -96, 1.15);

  // 5. FOUR CLASSICAL BAROQUE MINISTRY PALACES & FOUR-NATION GARDENS
  function buildMinistry(x, z, rotY, title) {
    const m = new THREE.Group();
    m.position.set(x, 0, z);
    m.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.BoxGeometry(44, 2.2, 24), mPlinth);
    base.position.y = 1.1;
    const body = new THREE.Mesh(new THREE.BoxGeometry(40, 12.5, 20), mPortland);
    body.position.y = 8.4; body.castShadow = true; body.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(18, 5.2, 4), mSlate);
    roof.rotation.y = Math.PI / 4; roof.scale.set(1.55, 1, 0.85); roof.position.y = 17.2;
    const cupola = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mCopper);
    cupola.position.y = 19.6;
    m.add(base, body, roof, cupola);
    for (let i = 0; i < 6; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 11.4, 10), mBathStone);
      col.position.set(-10 + i * 4, 7.9, 10.6);
      m.add(col);
    }
    // Tall classical windows
    for (let i = 0; i < 5; i++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.9, 4.4, 0.2), mWindow);
      win.position.set(-16 + i * 8, 9.2, 10.08);
      m.add(win);
    }
    group.add(m);
    makeLabel(group, title, x, 25, z, 0.82);
  }
  buildMinistry(-92, 0, Math.PI / 2, 'FEDERAL SUPREME COURT');
  buildMinistry(92, 0, -Math.PI / 2, 'HIS MAJESTY’S FEDERAL TREASURY');
  buildMinistry(-68, 86, 0.45, 'MINISTRY OF FOREIGN & COMMONWEALTH AFFAIRS');
  buildMinistry(68, 86, -0.45, 'MINISTRY OF HERITAGE & VENONIS ARCHIVE');

  // Four-Nation Reflecting Pools (England, Wales, Scotland, Northern Ireland)
  for (const [gx, gz, nation] of [
    [-44, -44, 'ENGLAND GARDEN'],
    [44, -44, 'SCOTLAND GARDEN'],
    [-44, 44, 'WALES GARDEN'],
    [44, 44, 'NORTHERN IRELAND GARDEN'],
  ]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(22, 0.65, 14), mPortland);
    rim.position.set(gx, 0.32, gz);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(19.6, 11.6), waterMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(gx, 0.56, gz);
    group.add(rim, pool);
    makeLabel(group, nation, gx, 4.2, gz, 0.58, 'rgba(19,41,75,0.78)', '#E5C97B');
  }

  // 6. WIGSTON PARVA AD 44–47 ROMAN FORT MEMORIAL (NW along Watling St) & VILLA GARDEN (East)
  const fortX = -96, fortZ = -96;
  const fortY = groundAt(fortX, fortZ);
  for (const [fx, fz, fw, fd] of [[0, -14, 28, 2.2], [0, 14, 28, 2.2], [-14, 0, 2.2, 28], [14, 0, 2.2, 28]]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(fw, 1.35, fd), mRomanStone);
    bank.position.set(fortX + fx, fortY + 0.65, fortZ + fz);
    group.add(bank);
  }
  makeLabel(group, 'V-03 · AD 44–47 ROMAN FORT (WIGSTON PARVA)', fortX, fortY + 6.5, fortZ, 0.72, 'rgba(158,27,50,0.9)', '#fff');

  // 7. GLOWING GOLDEN 12 KM OCTAGONAL BOUNDARY RING & 32 FOUR-NATION CIVIC STONES (A-01 – A-32)
  const octR = 340; // Visualized perimeter ring (representing 6.494 km circumradius)
  const corners = [];
  for (let i = 0; i < 8; i++) {
    const deg = 22.5 + i * 45; // Matches A-01 NNE corner clockwise
    const rad = THREE.MathUtils.degToRad(deg);
    corners.push([Math.sin(rad) * octR, -Math.cos(rad) * octR]);
  }
  // Golden skyline boundary beam along all 8 octagonal sides
  for (let i = 0; i < 8; i++) {
    const [x1, z1] = corners[i];
    const [x2, z2] = corners[(i + 1) % 8];
    const segLen = Math.hypot(x2 - x1, z2 - z1);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, segLen), mGoldGlow);
    const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    beam.position.set(mx, groundAt(mx, mz) + 1.4, mz);
    beam.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    group.add(beam);
  }

  // 32 Civic Boundary Stones (8 Corners + 24 Intermediates, 4 per side)
  for (let side = 0; side < 8; side++) {
    const [x1, z1] = corners[side];
    const [x2, z2] = corners[(side + 1) % 8];
    for (let k = 0; k < 4; k++) {
      const idx = side * 4 + k + 1;
      const t = k / 4;
      const sx = x1 + (x2 - x1) * t;
      const sz = z1 + (z2 - z1) * t;
      const sy = groundAt(sx, sz);
      const isCorner = (k === 0);
      const h = isCorner ? 16.5 : 9.5;
      const obBase = new THREE.Mesh(new THREE.BoxGeometry(isCorner ? 4.2 : 2.6, 1.6, isCorner ? 4.2 : 2.6), mNavy);
      obBase.position.set(sx, sy + 0.8, sz);
      const obShaft = new THREE.Mesh(new THREE.CylinderGeometry(isCorner ? 1.1 : 0.7, isCorner ? 1.6 : 1.0, h, 4), isCorner ? mGold : mPortland);
      obShaft.rotation.y = Math.PI / 4;
      obShaft.position.set(sx, sy + 1.6 + h / 2, sz);
      const obCap = new THREE.Mesh(new THREE.ConeGeometry(isCorner ? 1.55 : 0.98, 2.4, 4), isCorner ? mCrimson : mGold);
      obCap.rotation.y = Math.PI / 4;
      obCap.position.set(sx, sy + 1.6 + h + 1.2, sz);
      group.add(obBase, obShaft, obCap);
      if (isCorner) {
        const id = 'A-' + String(idx).padStart(2, '0');
        makeLabel(group, id + ' · EN / CY / GD / GA', sx, sy + h + 7.5, sz, 0.85);
      }
    }
  }
  makeLabel(group, 'ALBION · UK FEDERAL CAPITAL · 12 KM OCTAGON · 32 FOUR-NATION STONES', 0, 96, -155, 1.3);

  // 8. INSTANCED ENGLISH MIDLANDS OAK PARKLAND (Framing the cleared precinct & avenues)
  const trees = [];
  let seed = 4057;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 620; i++) {
    const tx = (rnd() - 0.5) * 860;
    const tz = (rnd() - 0.5) * 860;
    const r = Math.hypot(tx, tz);
    // Keep central cleared precinct, Parliament mall, ministries & avenues unobstructed
    if (r < 122) continue;
    if (Math.abs(tx) < 24 && tz > -165 && tz < 175) continue;
    if (Math.abs(tz) < 20 && Math.abs(tx) < 175) continue;
    if (Math.abs(r - innerRingR) < 14) continue;
    if (Math.abs(r - octR) < 14) continue;
    trees.push([tx, groundAt(tx, tz), tz, 0.8 + rnd() * 0.85]);
  }
  const tGeo = new THREE.CylinderGeometry(0.35, 0.55, 3.6, 6);
  const cGeo = new THREE.DodecahedronGeometry(3.4, 1);
  const tInst = new THREE.InstancedMesh(tGeo, mTrunk, trees.length);
  const cInst = new THREE.InstancedMesh(cGeo, mOakLeaf, trees.length);
  const dummy = new THREE.Object3D();
  trees.forEach(([tx, ty, tz, sc], i) => {
    dummy.position.set(tx, ty + 1.8 * sc, tz);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    tInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, ty + 5.6 * sc, tz);
    dummy.scale.set(sc * 1.15, sc * 0.92, sc * 1.15);
    dummy.updateMatrix();
    cInst.setMatrixAt(i, dummy.matrix);
  });
  group.add(tInst, cInst);

  // 9. IN-VR WORLD PORTALS (All clicks keep user strictly inside VR on Meta Quest 3S)
  const pDan = makeVrPortal('danubia', 'Danubia', 'European Federal Capital', -26, 0.2, 20, faceTo(-26, 20, 0, 0));
  const pNor = makeVrPortal('nordia', 'Nordia', 'Nordic Federal Capital', 26, 0.2, 20, faceTo(26, 20, 0, 0));
  const pPal = makeVrPortal('palaces', 'Palaces', '14 Palaces & Conservatory', -26, 0.2, -26, faceTo(-26, -26, 0, 0));
  const pFp  = makeVrPortal('fowling', 'Fowling Pond', 'Raynham 1600 VR', 26, 0.2, -26, faceTo(26, -26, 0, 0));
  group.add(pDan.group, pNor.group, pPal.group, pFp.group);
  portals.push(pDan.hitMesh, pNor.hitMesh, pPal.hitMesh, pFp.hitMesh);

  // Camera Views & Walkable WebXR Spots
  const views = {
    'a-overview':   { p: [-240, 190, 260], t: [0, 8, -25] },
    'a-highcross':  { p: [22, 8.5, 32], t: [0, 8, 0] },
    'a-parliament': { p: [0, 14, -18], t: [0, 24, -96] },
    'a-avenues':    { p: [62, 34, 62], t: [0, 4, -20] },
    'a-gardens':    { p: [-64, 18, 56], t: [0, 10, -40] },
    'a-ring':       { p: [0, 340, 480], t: [0, 0, 0] },
  };

  const xrSpots = [
    () => ({ x: 0, z: 32, y: 0.2, face: [0, -96], banner: 'ALBION · 1712 HIGH CROSS & PARLIAMENT' }),
    () => ({ x: 16, z: 18, y: 0.2, face: [0, 0], banner: 'VENONIS ROMAN RUINS SANCTUARY' }),
    () => ({ x: 0, z: -46, y: 0.1, face: [0, -96], banner: 'GREAT FEDERAL ROTUNDA · UK PARLIAMENT' }),
    () => ({ x: -44, z: 24, y: 0.1, face: [0, -60], banner: 'FOUR-NATION GARDENS & MINISTRIES' }),
    () => ({ x: -78, z: -78, y: groundAt(-78, -78), face: [-96, -96], banner: 'AD 44–47 WIGSTON PARVA ROMAN FORT' }),
  ];

  return { group, groundMeshes, portals, xrSpots, views, groundAt };
}
