import * as THREE from 'three';

const S = 120; // 1 km = 120 Three.js units (10x10 mi diamond radius ~1365 units)
const toX = (kx) => kx * S;
const toZ = (ky) => -ky * S;

function polyShape(pts) {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => {
    const px = toX(x), py = -toZ(y); // Shape in XY, rotated -PI/2 around X -> (px, 0, -py) = (toX(x), 0, toZ(y))
    if (i === 0) s.moveTo(px, py); else s.lineTo(px, py);
  });
  s.closePath();
  return s;
}

function extrudePoly(pts, depth, yBase, material) {
  const geo = new THREE.ExtrudeGeometry(polyShape(pts), { depth, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, material);
  m.position.y = yBase;
  return m;
}

function flatPoly(pts, yBase, material) {
  const geo = new THREE.ShapeGeometry(polyShape(pts));
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, material);
  m.position.y = yBase;
  return m;
}

function ribbonLine(pts, width, yBase, material) {
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const ax = toX(a[0]), az = toZ(a[1]);
    const bx = toX(b[0]), bz = toZ(b[1]);
    let dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len; dz /= len;
    const nx = -dz * width / 2, nz = dx * width / 2;
    const cx = toX(pts[i][0]), cz = toZ(pts[i][1]);
    pos.push(cx + nx, yBase, cz + nz, cx - nx, yBase, cz - nz);
    if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

function makeLabel(group, text, x, y, z, size = 1, bg = 'rgba(19,41,75,0.82)', fg = '#ffffff') {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const fs = 46;
  g.font = 'bold ' + fs + 'px system-ui, sans-serif';
  const w = g.measureText(text).width + 44;
  c.width = w; c.height = fs + 28;
  g.font = 'bold ' + fs + 'px system-ui, sans-serif';
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(0, 0, c.width, c.height, 16); g.fill();
  g.strokeStyle = '#C59B27'; g.lineWidth = 4; g.stroke();
  g.fillStyle = fg; g.textBaseline = 'middle';
  g.fillText(text, 22, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, fog: false, sizeAttenuation: false }));
  const h = 0.019 * size * (window.innerWidth < 700 ? 0.72 : 1);
  sp.scale.set(h * c.width / c.height, h, 1);
  sp.position.set(x, y, z);
  group.add(sp);
  return sp;
}

export function makeVrPortal(targetWorld, title, subtitle, x, y, z, rotY = 0) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;

  const goldMat = new THREE.MeshLambertMaterial({ color: 0xc59b27 });
  const navyMat = new THREE.MeshLambertMaterial({ color: 0x13294b });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, side: THREE.DoubleSide });

  // Stone/Navy arch pillars
  for (const sx of [-2.3, 2.3]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.6, 0.55), navyMat);
    pillar.position.set(sx, 2.3, 0);
    grp.add(pillar);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.75), goldMat);
    cap.position.set(sx, 4.75, 0);
    grp.add(cap);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.6, 0.7), navyMat);
  lintel.position.set(0, 5.1, 0);
  grp.add(lintel);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.16, 0.78), goldMat);
  trim.position.set(0, 5.45, 0);
  grp.add(trim);

  // Shimmering portal pane
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.5), glowMat);
  pane.position.set(0, 2.35, 0);
  grp.add(pane);

  // Crisp sign board inside the portal arch
  const c = document.createElement('canvas');
  c.width = 768; c.height = 384;
  const g = c.getContext('2d');
  g.fillStyle = '#13294B';
  g.fillRect(0, 0, 768, 384);
  g.strokeStyle = '#C59B27';
  g.lineWidth = 14;
  g.strokeRect(12, 12, 744, 360);
  g.fillStyle = '#C59B27';
  g.font = 'bold 30px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('VR PORTAL · POINT & TRIGGER', 384, 74);
  g.fillStyle = '#FFFFFF';
  g.font = 'bold 56px Georgia, serif';
  g.fillText(title, 384, 178);
  g.fillStyle = '#E2E8F0';
  g.font = '32px system-ui, sans-serif';
  g.fillText(subtitle, 384, 250);
  g.fillStyle = '#38BDF8';
  g.font = 'bold 28px system-ui, sans-serif';
  g.fillText('▶ Switch Scene Inside VR', 384, 326);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 1.9),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  sign.position.set(0, 2.9, 0.06);
  grp.add(sign);

  // Invisible hit box for easy VR raycasting & desktop click
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 5.6, 1.4),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.set(0, 2.8, 0);
  hit.userData.portalTarget = targetWorld;
  hit.userData.portalPane = pane;
  grp.add(hit);

  return { group: grp, hitMesh: hit, pane };
}

function buildRiverfrontCitadel(group, waterMat, groundMeshes) {
  // Fort Santiago (Intramuros, Manila)-inspired historic Spanish stone riverside bastion fortress
  // Positioned on the Danube riverfront approach at km (4.65, 1.42) overlooking Federal Harbor & Naval Basin,
  // with a fortified stone ceremonial promenade leading west-southwest straight to Capitol Island & Grand Mall.
  const cx = toX(4.65), cz = toZ(1.42);
  const yBase = 6.0; // On elevated plinth above flood level
  const cit = new THREE.Group();
  cit.position.set(cx, yBase, cz);
  cit.rotation.y = 0.28; // Aligned to face Danube riverfront & harbor channel

  const stoneMat = new THREE.MeshLambertMaterial({ color: 0xc8b28a });     // Warm dressed limestone / adobe stone
  const stoneDark = new THREE.MeshLambertMaterial({ color: 0x9c8662 });    // Weathered bastion base & trim
  const roofTerracotta = new THREE.MeshLambertMaterial({ color: 0x9e3b2b }); // Spanish terracotta roofs
  const plazaMat = new THREE.MeshLambertMaterial({ color: 0xd9cbb0 });     // Plaza de Armas courtyard paving
  const goldAccent = new THREE.MeshLambertMaterial({ color: 0xc59b27 });
  const moatMat = waterMat;

  // Water moat surrounding the citadel on landward sides
  const moat = new THREE.Mesh(new THREE.BoxGeometry(74, 0.8, 58), moatMat);
  moat.position.set(0, -0.35, 0);
  cit.add(moat);

  // Raised stone plinth / glacis inside the moat
  const glacis = new THREE.Mesh(new THREE.BoxGeometry(62, 1.6, 46), stoneDark);
  glacis.position.set(0, 0.8, 0);
  cit.add(glacis);
  groundMeshes.push(glacis);

  // Inner Plaza de Armas courtyard
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(50, 0.4, 34), plazaMat);
  plaza.position.set(0, 1.7, 0);
  cit.add(plaza);
  groundMeshes.push(plaza);

  // Thick battered curtain walls (North, South, East riverfront, West with gate opening)
  const wallH = 9.5, wallT = 4.2;
  const wallN = new THREE.Mesh(new THREE.BoxGeometry(56, wallH, wallT), stoneMat);
  wallN.position.set(0, 1.6 + wallH / 2, -20);
  cit.add(wallN);

  const wallS = new THREE.Mesh(new THREE.BoxGeometry(56, wallH, wallT), stoneMat);
  wallS.position.set(0, 1.6 + wallH / 2, 20);
  cit.add(wallS);

  // East river-facing artillery parapet wall with embrasure merlons
  const wallE = new THREE.Mesh(new THREE.BoxGeometry(wallT + 1.2, wallH + 1.0, 42), stoneMat);
  wallE.position.set(27, 1.6 + (wallH + 1.0) / 2, 0);
  cit.add(wallE);
  for (let mz = -17; mz <= 17; mz += 4.2) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.4), stoneDark);
    merlon.position.set(29.2, 1.6 + wallH + 2.0, mz);
    cit.add(merlon);
  }

  // West curtain wall split for the monumental arched Sally-Port Gatehouse
  for (const sz of [-13.5, 13.5]) {
    const wSeg = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, 16), stoneMat);
    wSeg.position.set(-27, 1.6 + wallH / 2, sz);
    cit.add(wSeg);
  }

  // Monumental Spanish-style Arched Gatehouse (inspired by Fort Santiago's main gate)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(-27.8, 1.6, 0);
  const gateUpper = new THREE.Mesh(new THREE.BoxGeometry(6.2, 6.4, 13.5), stoneMat);
  gateUpper.position.set(0, 9.6, 0);
  gateGroup.add(gateUpper);
  for (const pz of [-5.2, 5.2]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(6.6, 7.2, 3.2), stoneDark);
    pier.position.set(0, 3.6, pz);
    gateGroup.add(pier);
  }
  // Ornate pediment & civic crest relief above the sally-port arch
  const pediment = new THREE.Mesh(new THREE.ConeGeometry(7.2, 4.2, 4), stoneDark);
  pediment.rotation.y = Math.PI / 4;
  pediment.scale.set(0.55, 1, 1.15);
  pediment.position.set(0, 14.8, 0);
  gateGroup.add(pediment);
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.5, 20), goldAccent);
  crest.rotation.z = Math.PI / 2;
  crest.position.set(-3.3, 10.6, 0);
  gateGroup.add(crest);
  cit.add(gateGroup);

  // Stone arched bridge over the moat from the Gatehouse
  const moatBridge = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 9.5), stoneDark);
  moatBridge.position.set(-36, 1.0, 0);
  cit.add(moatBridge);
  groundMeshes.push(moatBridge);
  for (const pz of [-4.4, 4.4]) {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 0.7), stoneMat);
    parapet.position.set(-36, 2.2, pz);
    cit.add(parapet);
  }

  // Four angular projecting corner star bastions + cylindrical Spanish bartizan watchtowers (garitas)
  const bastionCorners = [
    [29, -22, 0.3], [29, 22, -0.3], [-29, -22, -0.3], [-29, 22, 0.3]
  ];
  for (const [bx, bz, ang] of bastionCorners) {
    const bast = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 11.2, wallH + 1.4, 5), stoneDark);
    bast.position.set(bx, 1.6 + (wallH + 1.4) / 2, bz);
    bast.rotation.y = ang;
    cit.add(bast);

    // Bartizan / garita turret at the outer salient point
    const gx = bx + Math.sign(bx) * 5.8;
    const gz = bz + Math.sign(bz) * 4.8;
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.8, 5.2, 12), stoneMat);
    turret.position.set(gx, 1.6 + wallH + 3.4, gz);
    cit.add(turret);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), roofTerracotta);
    dome.position.set(gx, 1.6 + wallH + 6.0, gz);
    cit.add(dome);
  }

  // Inner colonnaded stone barracks / casemate pavilions flanking the Plaza de Armas
  for (const sz of [-12.5, 12.5]) {
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(32, 6.2, 7.2), stoneMat);
    bldg.position.set(2, 1.8 + 3.1, sz);
    cit.add(bldg);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(33, 1.6, 8.0), roofTerracotta);
    roof.position.set(2, 1.8 + 6.8, sz);
    cit.add(roof);
  }

  // Central Plaza de Armas stone monument & fountain
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 1.2, 16), stoneDark);
  fBase.position.set(2, 2.3, 0);
  cit.add(fBase);
  const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 5.5, 12), stoneMat);
  fCol.position.set(2, 5.2, 0);
  cit.add(fCol);

  group.add(cit);

  // Fortified Stone Ceremonial Approach Promenade linking the Riverfront Citadel up to Capitol Island & Grand Mall
  const approachPts = [
    [4.22, 1.30],
    [3.55, 0.72],
    [3.15, 0.25],
    [2.85, 0.0]
  ];
  const prom = ribbonLine(approachPts, 14, 6.32, new THREE.MeshLambertMaterial({ color: 0xd4c3a3 }));
  group.add(prom);
  groundMeshes.push(prom);

  // Low fortified stone balustrades & lantern obelisks along the ceremonial approach
  for (let i = 0; i < approachPts.length - 1; i++) {
    const [x0, y0] = approachPts[i], [x1, y1] = approachPts[i + 1];
    for (let k = 1; k <= 3; k++) {
      const f = k / 4;
      const px = toX(x0 + (x1 - x0) * f);
      const pz = toZ(y0 + (y1 - y0) * f);
      const dx = toX(x1 - x0), dz = toZ(y1 - y0);
      const l = Math.hypot(dx, dz) || 1;
      const nx = -dz / l * 8.2, nz = dx / l * 8.2;
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.6, 1.4), stoneDark);
        post.position.set(px + nx * s, 8.1, pz + nz * s);
        group.add(post);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), goldAccent);
        lamp.position.set(px + nx * s, 10.2, pz + nz * s);
        group.add(lamp);
      }
    }
  }

  makeLabel(group, 'Danube Riverfront Citadel (Fort Santiago Bastion)', cx, 26, cz, 0.95, 'rgba(130,45,30,0.88)');
}

export async function buildDanubia(waterMat) {
  const geo = await (await fetch('danubia-geo.json?v=danubia1')).json();
  const group = new THREE.Group();
  const groundMeshes = [];

  // Materials — Navy, Antique Gold, Warm Limestone, Crimson, River Blue, Park Green
  const mOuter = new THREE.MeshLambertMaterial({ color: 0x7a9668 });      // Alluvial Pannonian plain
  const mDiamond = new THREE.MeshLambertMaterial({ color: 0x8fb076 });    // 10x10 mi Federal District
  const mPlinth = new THREE.MeshLambertMaterial({ color: 0xe6e0d2 });     // +6m Elevated Civic Plinth
  const mCapitol = new THREE.MeshLambertMaterial({ color: 0xf0eadb });    // +9m Capitol Hill Terrace
  const mMall = new THREE.MeshLambertMaterial({ color: 0x6ba05c });       // Grand European Mall lawn
  const mWetland = new THREE.MeshLambertMaterial({ color: 0x4b7d63 });    // Eastern Retention Wetlands S1-S4
  const mPark = new THREE.MeshLambertMaterial({ color: 0x679458 });       // Greenbelts & Donauinsel Park
  const mWard = new THREE.MeshLambertMaterial({ color: 0xd9d2c0 });       // Four Garden Wards
  const mRoad = new THREE.MeshLambertMaterial({ color: 0x4f5866 });       // Avenues & Ring Road
  const mRail = new THREE.MeshLambertMaterial({ color: 0x2a3545 });       // High-speed Euro-Rail
  const mTram = new THREE.MeshLambertMaterial({ color: 0xc59b27 });       // Federal Tram Loop
  const mFloodwall = new THREE.MeshLambertMaterial({ color: 0x9e1b32 });  // Demountable Floodwall Levee
  const mMarble = new THREE.MeshLambertMaterial({ color: 0xf5f2eb });     // Classical limestone/marble
  const mNavy = new THREE.MeshLambertMaterial({ color: 0x13294b });       // Federal Navy accents
  const mGold = new THREE.MeshLambertMaterial({ color: 0xc59b27 });       // Antique Gold domes/caps
  const mGlass = new THREE.MeshLambertMaterial({ color: 0x5c8ab5 });      // ECB & Euro-Rail glass
  const mCrimson = new THREE.MeshLambertMaterial({ color: 0x9e1b32 });    // Opera / Civic highlights
  const mSteel = new THREE.MeshLambertMaterial({ color: 0x475569 });      // Sector Locks L1/L2 & Pumps P1-P3
  const mGranite = new THREE.MeshLambertMaterial({ color: 0x6b7280 });    // 40 Civic Granite Stones

  // Surrounding Pannonian plain backdrop
  const outerPlane = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000), mOuter);
  outerPlane.rotation.x = -Math.PI / 2;
  outerPlane.position.y = -0.5;
  group.add(outerPlane);
  groundMeshes.push(outerPlane);

  // 1. District Diamond & Plinths
  for (const f of geo.plinth) {
    if (f.name.includes('Boundary (10x10')) {
      const m = extrudePoly(f.pts, 2.0, 0, mDiamond);
      group.add(m); groundMeshes.push(m);
    } else if (f.name.includes('Civic Plinth')) {
      const m = extrudePoly(f.pts, 4.0, 2.0, mPlinth); // rises to y=6
      group.add(m); groundMeshes.push(m);
    } else if (f.name.includes('Capitol Hill')) {
      const m = extrudePoly(f.pts, 3.0, 6.0, mCapitol); // rises to y=9
      group.add(m); groundMeshes.push(m);
    }
  }

  // 2. Districts & Four Garden Wards
  for (const f of geo.districts) {
    if (f.kind !== 'poly') continue;
    let mat = mWard, y = 2.15;
    if (f.name.includes('Grand European Mall')) { mat = mMall; y = 6.12; }
    else if (f.name.includes('Reserve') || f.name.includes('Agricultural')) { mat = mPark; y = 2.1; }
    else if (f.name.includes('Quarter') || f.name.includes('Financial') || f.name.includes('Innovation')) { mat = new THREE.MeshLambertMaterial({ color: 0xded6c5 }); y = 6.08; }
    const m = flatPoly(f.pts, y, mat);
    group.add(m); groundMeshes.push(m);
  }

  // 3. Flood Defense & Real OSM Danube Channels
  for (const f of geo.flood) {
    if (f.kind === 'poly') {
      if (f.name.includes('Danube River') || f.name.includes('Bypass Channel')) {
        const m = flatPoly(f.pts, 2.25, waterMat);
        group.add(m); groundMeshes.push(m);
      } else if (f.name.includes('Donauinsel')) {
        const m = extrudePoly(f.pts, 1.8, 2.1, mPark);
        group.add(m); groundMeshes.push(m);
      } else if (f.name.includes('Wetland')) {
        const m = flatPoly(f.pts, 2.2, mWetland);
        group.add(m); groundMeshes.push(m);
        const w = flatPoly(f.pts, 2.26, new THREE.MeshLambertMaterial({ color: 0x3a6e7c, transparent: true, opacity: 0.55 }));
        group.add(w);
      }
    } else if (f.kind === 'line') {
      if (f.name.includes('Old Danube') || f.name.includes('Mosoni-Duna')) {
        group.add(ribbonLine(f.pts, 16, 2.24, waterMat));
      } else if (f.name.includes('Floodwall')) {
        group.add(ribbonLine(f.pts, 4.5, 4.5, mFloodwall));
      } else if (f.name.includes('Discharge Main')) {
        group.add(ribbonLine(f.pts, 3.2, 3.0, mSteel));
      }
    } else if (f.kind === 'point') {
      const [kx, ky] = f.pts[0];
      const px = toX(kx), pz = toZ(ky);
      if (f.name.includes('Pump Station')) {
        const pBox = new THREE.Mesh(new THREE.BoxGeometry(14, 9, 10), mSteel);
        pBox.position.set(px, 6.5, pz);
        group.add(pBox);
        const pRoof = new THREE.Mesh(new THREE.BoxGeometry(15, 1.5, 11), mCrimson);
        pRoof.position.set(px, 11.5, pz);
        group.add(pRoof);
        const tag = f.name.match(/P\d/) ? f.name.match(/P\d/)[0] : 'Pump';
        makeLabel(group, 'Pump Station ' + tag, px, 20, pz, 0.72, 'rgba(158,27,50,0.85)');
      } else if (f.name.includes('Sluice Gate')) {
        const sGate = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 4), mSteel);
        sGate.position.set(px, 5.0, pz);
        group.add(sGate);
      } else if (f.name.includes('Weir') || f.name.includes('Telemetry')) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 12, 12), mNavy);
        tower.position.set(px, 8.0, pz);
        group.add(tower);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 8), mGold);
        cap.position.set(px, 15.0, pz);
        group.add(cap);
      }
    }
  }

  // 4. Internal Civic Waterways, Harbor, Naval Basin, Locks L1/L2 & 11 Named Bridges
  for (const f of geo.waterways) {
    if (f.kind === 'poly') {
      const y = (f.name.includes('Harbor') || f.name.includes('Naval') || f.name.includes('South Basin')) ? 2.35 : 6.18;
      const m = flatPoly(f.pts, y, waterMat);
      group.add(m); groundMeshes.push(m);
    } else if (f.kind === 'point' && f.name.includes('Lock')) {
      const [kx, ky] = f.pts[0];
      const px = toX(kx), pz = toZ(ky);
      const lockHouse = new THREE.Mesh(new THREE.BoxGeometry(18, 10, 12), mSteel);
      lockHouse.position.set(px, 7.0, pz);
      group.add(lockHouse);
      const gateArch = new THREE.Mesh(new THREE.TorusGeometry(8, 1.3, 8, 20, Math.PI), mGold);
      gateArch.position.set(px, 12.0, pz);
      group.add(gateArch);
      const id = f.name.includes('L1') ? 'Harbor Lock L1' : 'Naval Basin Lock L2';
      makeLabel(group, id, px, 24, pz, 0.82, 'rgba(19,41,75,0.88)');
    } else if (f.kind === 'line' && f.name.includes('Bridge')) {
      const b = ribbonLine(f.pts, 8.5, 6.45, mMarble);
      group.add(b); groundMeshes.push(b);
    }
  }

  // 5. Avenues, Ring Road, High-Speed Euro-Rail & Federal Tram Loop
  for (const f of geo.avenues) {
    if (f.kind !== 'line') continue;
    if (f.name.includes('Euro-Rail')) {
      group.add(ribbonLine(f.pts, 7.5, 6.26, mRail));
    } else if (f.name.includes('Tram')) {
      group.add(ribbonLine(f.pts, 4.0, 6.28, mTram));
    } else {
      group.add(ribbonLine(f.pts, 9.5, 6.22, mRoad));
    }
  }

  // 6. Monumental Civic Buildings (extruded footprints + signature architectural domes/towers)
  for (const f of geo.buildings) {
    if (f.kind !== 'poly') continue;
    const n = f.name;
    let h = 14, y = 6.0, mat = mMarble;
    if (n.includes('Parliament — Central Rotunda')) { h = 24; y = 9.0; mat = mMarble; }
    else if (n.includes('Parliament')) { h = 15; y = 9.0; mat = mMarble; }
    else if (n.includes('Executive Palace')) { h = 16; y = 6.0; mat = mMarble; }
    else if (n.includes('Supreme Court')) { h = 14; y = 6.0; mat = mMarble; }
    else if (n.includes('Pentagon HQ')) { h = 18; y = 6.0; mat = new THREE.MeshLambertMaterial({ color: 0xd8d3c8 }); }
    else if (n.includes('Pentagon Defense Perimeter Moat')) { group.add(flatPoly(f.pts, 6.16, waterMat)); continue; }
    else if (n.includes('Helipad')) { group.add(flatPoly(f.pts, 6.25, mSteel)); continue; }
    else if (n.includes('Euro-Rail Terminal')) { h = 18; y = 6.0; mat = mGlass; }
    else if (n.includes('European Central Bank')) { h = 44; y = 6.0; mat = mGlass; }
    else if (n.includes('Federal Mint')) { h = 15; y = 6.0; mat = mNavy; }
    else if (n.includes('Diplomatic Rotunda')) { h = 14; y = 6.0; mat = mMarble; }
    else if (n.includes('Embassy Pavilion')) { h = 11; y = 6.0; mat = new THREE.MeshLambertMaterial({ color: 0xe8e2d5 }); }
    else if (n.includes('Royal Opera')) { h = 17; y = 6.0; mat = mCrimson; }
    else if (n.includes('Library of Europe')) { h = 16; y = 6.0; mat = mGlass; }
    else if (n.includes('Federal University')) { h = 13; y = 6.0; mat = new THREE.MeshLambertMaterial({ color: 0xe6dfd0 }); }
    else if (n.includes('Obelisk')) { continue; } // custom obelisk below

    group.add(extrudePoly(f.pts, h, y, mat));
  }

  // Signature Architectural Landmarks
  // A. Tri-Border Obelisk at (0, 0)
  {
    const base = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 14), mMarble);
    base.position.set(0, 8.5, 0); group.add(base);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 4.2, 54, 4), mMarble);
    shaft.rotation.y = Math.PI / 4;
    shaft.position.set(0, 38, 0); group.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(2.0, 6.5, 4), mGold);
    tip.rotation.y = Math.PI / 4;
    tip.position.set(0, 68.2, 0); group.add(tip);
    makeLabel(group, 'Tri-Border Obelisk (48.0067° N, 17.1605° E)', 0, 78, 0, 1.05);
  }

  // B. European Parliament Capitol Dome at km (2.85, 0.0)
  {
    const px = toX(2.85), pz = toZ(0.0);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(16, 17.5, 14, 24), mMarble);
    drum.position.set(px, 36, pz); group.add(drum);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(16, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), mNavy);
    dome.position.set(px, 43, pz); group.add(dome);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 9, 12), mGold);
    lantern.position.set(px, 61, pz); group.add(lantern);
    makeLabel(group, 'European Parliament (Capitol Island)', px, 74, pz, 1.0);
  }

  // C. Labels for major federal landmarks
  makeLabel(group, 'Executive Palace', toX(0), 34, toZ(1.58), 0.85);
  makeLabel(group, 'European Supreme Court', toX(0), 32, toZ(-1.55), 0.85);
  makeLabel(group, 'European Defense HQ (Pentagon)', toX(3.35), 36, toZ(2.25), 0.88);
  makeLabel(group, 'Central Euro-Rail Terminal (12-Track)', toX(0), 38, toZ(3.7), 0.9);
  makeLabel(group, 'Financial Quarter · ECB', toX(-2.97), 58, toZ(-1.45), 0.85);
  makeLabel(group, 'Embassy Row · Diplomatic Rotunda', toX(-3.1), 32, toZ(1.65), 0.82);
  makeLabel(group, 'Cultural Quarter · Opera · Library · University', toX(2.85), 32, toZ(-1.75), 0.82);
  makeLabel(group, 'Danube Federal Harbor', toX(7.28), 26, toZ(1.38), 0.85, 'rgba(20,60,110,0.85)');
  makeLabel(group, 'Eastern Retention Wetlands (S1–S4)', toX(7.0), 24, toZ(-0.9), 0.8, 'rgba(30,90,60,0.85)');
  makeLabel(group, 'Donauinsel Flood-Relief Bypass', toX(4.8), 26, toZ(5.2), 0.82, 'rgba(20,60,110,0.85)');

  // 7. Fort Santiago (Manila)-Inspired Danube Riverfront Citadel & Fortified Ceremonial Approach
  buildRiverfrontCitadel(group, waterMat, groundMeshes);

  // 8. Instanced Garden Ward European Perimeter Blocks (4 wards, fast single draw call)
  {
    const blocks = [];
    const wardCenters = [
      [-1.4, 5.8], [1.4, 5.8], [-6.2, 0.8], [-6.2, -0.8],
      [-1.4, -5.8], [1.4, -5.8], [5.2, -1.8]
    ];
    let seed = 1;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (const [wx, wy] of wardCenters) {
      for (let i = 0; i < 28; i++) {
        const bx = wx + (rnd() - 0.5) * 2.4;
        const by = wy + (rnd() - 0.5) * 1.9;
        if (Math.abs(bx) + Math.abs(by) > 10.6) continue;
        blocks.push([toX(bx), 2.1, toZ(by), rnd() * Math.PI, 8 + rnd() * 10, 5 + rnd() * 7]);
      }
    }
    const bGeo = new THREE.BoxGeometry(1, 1, 1);
    bGeo.translate(0, 0.5, 0);
    const im = new THREE.InstancedMesh(bGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), blocks.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const palette = [0xe8dfd0, 0xdccbb3, 0xe4d5c3, 0xd5cfc2, 0xcabca6];
    blocks.forEach((b, i) => {
      q.setFromAxisAngle(up, b[3]);
      s.set(b[4], b[5], b[4] * 0.72);
      p.set(b[0], b[1], b[2]);
      m4.compose(p, q, s);
      im.setMatrixAt(i, m4);
      col.setHex(palette[i % palette.length]);
      im.setColorAt(i, col);
    });
    group.add(im);
  }

  // 9. Forty Strictly Civic Granite Geodetic Boundary Markers (4 corners + 9 intermediate per 10-mi side = 40)
  {
    const R = 11.375;
    const corners = [[0, R], [R, 0], [0, -R], [-R, 0]];
    const stonePositions = [];
    for (let side = 0; side < 4; side++) {
      const a = corners[side], b = corners[(side + 1) % 4];
      for (let k = 0; k < 10; k++) {
        const f = k / 10;
        stonePositions.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, k === 0]);
      }
    }
    const sGeo = new THREE.BoxGeometry(5.5, 16, 5.5);
    sGeo.translate(0, 8, 0);
    const imStones = new THREE.InstancedMesh(sGeo, mGranite, stonePositions.length);
    const capGeo = new THREE.ConeGeometry(4.2, 4.5, 4);
    capGeo.rotateY(Math.PI / 4);
    capGeo.translate(0, 18.2, 0);
    const imCaps = new THREE.InstancedMesh(capGeo, mGold, stonePositions.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    stonePositions.forEach(([kx, ky, isCorner], i) => {
      const kScale = isCorner ? 1.65 : 1.0;
      sc.set(kScale, kScale, kScale);
      p.set(toX(kx), 2.0, toZ(ky));
      m4.compose(p, q, sc);
      imStones.setMatrixAt(i, m4);
      imCaps.setMatrixAt(i, m4);
    });
    group.add(imStones);
    group.add(imCaps);
    makeLabel(group, 'North Corner Stone #1 (Bratislava Gate)', toX(0), 38, toZ(R), 0.78);
    makeLabel(group, 'West Corner Stone #31 (Vienna Gate)', toX(-R), 38, toZ(0), 0.78);
    makeLabel(group, 'South Corner Stone #21 (Hungary Gate)', toX(0), 38, toZ(-R), 0.78);
    makeLabel(group, 'East Corner Stone #11 (Danube Gate)', toX(R), 38, toZ(0), 0.78);
  }

  // 10. VR Return Portals back to Fowling Pond (inside same WebXR session)
  const portalMall = makeVrPortal('fowling', 'Fowling Pond', '1600 VR World', -32, 6.0, 26, Math.PI * 0.22);
  group.add(portalMall.group);

  const portalCitadel = makeVrPortal('fowling', 'Fowling Pond', '1600 VR World', toX(4.32), 6.0, toZ(1.36), Math.PI * 0.5);
  group.add(portalCitadel.group);

  // Height lookup for Danubia walking/flying
  function groundAt(x, z) {
    const kx = x / S, ky = -z / S;
    if (Math.hypot(kx - 2.85, ky) < 0.75) return 9.0; // Capitol Hill Terrace
    if (Math.abs(kx) < 5.5 && Math.abs(ky) < 4.5 && Math.abs(kx) + Math.abs(ky) < 7.8) return 6.0; // Elevated Civic Plinth
    if (Math.abs(kx) + Math.abs(ky) <= 11.4) return 2.1; // 10x10 mile Diamond
    return 0.0;
  }

  const views = {
    'd-overview': { p: [-950, 920, 1280], t: [120, 10, -80] },
    'd-mall':     { p: [-180, 75, 190], t: [160, 18, 0] },
    'd-citadel':  { p: [toX(3.85), 88, toZ(0.65)], t: [toX(4.65), 14, toZ(1.42)] },
    'd-parl':     { p: [toX(1.75), 95, toZ(-0.95)], t: [toX(2.85), 25, toZ(0)] },
    'd-flood':    { p: [toX(7.9), 185, toZ(3.1)], t: [toX(5.9), 8, toZ(1.1)] },
    'd-rail':     { p: [-160, 110, toZ(2.5)], t: [0, 14, toZ(3.7)] },
  };

  const xrSpots = [
    () => ({ x: -24, y: 6.1, z: 32, face: [toX(2.85), 0] }),                                   // Grand Mall & Obelisk
    () => ({ x: toX(4.36), y: 6.3, z: toZ(1.36), face: [toX(4.75), toZ(1.45)] }),              // Riverfront Citadel Gatehouse
    () => ({ x: toX(2.25), y: 9.1, z: 18, face: [toX(2.85), 0] }),                             // Capitol Island Parliament
    () => ({ x: toX(3.35) - 55, y: 6.1, z: toZ(2.25) + 55, face: [toX(3.35), toZ(2.25)] }),    // Defense HQ & Naval Basin
    () => ({ x: -30, y: 6.1, z: toZ(3.15), face: [0, toZ(3.7)] }),                             // Central Euro-Rail Terminal
    () => ({ x: toX(6.45), y: 6.1, z: toZ(1.15), face: [toX(6.78), toZ(1.38)] }),              // Harbor Lock L1 & Wetlands
  ];

  return {
    group,
    groundMeshes,
    groundAt,
    views,
    xrSpots,
    portals: [portalMall.hitMesh, portalCitadel.hitMesh],
  };
}
