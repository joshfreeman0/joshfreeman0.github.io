import * as THREE from 'three';
import { makeVrPortal } from './danubia.js?v=danubia3';

// NL3 Groene Hart Oval — Tristate City Capital (Western Day Capital), 8 × 5 km oval on the Oude Rijn
// between Zoetermeer and Utrecht (52.0850° N, 4.8000° E). Local metres: +x = east, −z = north.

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

const RX = 4000, RZ = 2500; // 8 km × 5 km oval
const ovalPt = (deg, k = 1) => { const a = deg * Math.PI / 180; return [Math.sin(a) * RX * k, -Math.cos(a) * RZ * k]; };

export async function buildNL3() {
  const group = new THREE.Group();
  group.name = 'nl3-groene-hart-oval';
  const groundMeshes = [];
  const portals = [];

  const mLimestone = new THREE.MeshStandardMaterial({ color: 0xf1ebdc, roughness: 0.7, metalness: 0.04 });
  const mTrim = new THREE.MeshStandardMaterial({ color: 0xe2d8c0, roughness: 0.75 });
  const mNavy = new THREE.MeshStandardMaterial({ color: 0x13294b, roughness: 0.5, metalness: 0.15 });
  const mNavyRoof = new THREE.MeshStandardMaterial({ color: 0x1c3458, roughness: 0.55, metalness: 0.2 });
  const mGold = new THREE.MeshStandardMaterial({ color: 0xd4ad3c, roughness: 0.3, metalness: 0.8 });
  const mCrimson = new THREE.MeshStandardMaterial({ color: 0x9e1b32, roughness: 0.55 });
  const mPolder = new THREE.MeshStandardMaterial({ color: 0x4f7d3f, roughness: 0.95 });
  const mLawn = new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.92 });
  const mPaving = new THREE.MeshStandardMaterial({ color: 0xd9d0bd, roughness: 0.82 });
  const mBrick = new THREE.MeshStandardMaterial({ color: 0x9a5a3c, roughness: 0.85 });
  const mWindow = new THREE.MeshStandardMaterial({ color: 0xffe4a8, emissive: 0xffc66d, emissiveIntensity: 0.3, roughness: 0.3 });
  const mWater = new THREE.MeshStandardMaterial({ color: 0x2f6f8f, roughness: 0.15, metalness: 0.3 });
  const mTrunk = new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.9 });
  const mLeaf = new THREE.MeshStandardMaterial({ color: 0x2f5d2a, roughness: 0.9 });

  const addBox = (parent, w, h, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); parent.add(m); return m; };
  const addCol = (parent, x, y, z, r, h) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r, h, 14), mLimestone); m.position.set(x, y + h / 2, z); parent.add(m); return m; };

  // 1. Flat Groene Hart polder
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(26000, 20000), mPolder);
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0; ground.receiveShadow = true;
  group.add(ground); groundMeshes.push(ground);

  // Polder ditches (Dutch sloten) in a light grid outside the civic core
  {
    const ditchMat = new THREE.MeshStandardMaterial({ color: 0x3d7a95, roughness: 0.2 });
    const geos = [];
    for (let x = -9000; x <= 9000; x += 450) { if (Math.abs(x) < 1400) continue; const g = new THREE.PlaneGeometry(5, 16000); g.rotateX(-Math.PI / 2); g.translate(x, 0.06, 0); geos.push(g); }
    for (let z = -7000; z <= 7000; z += 380) { if (Math.abs(z) < 1300) continue; const g = new THREE.PlaneGeometry(22000, 5); g.rotateX(-Math.PI / 2); g.translate(0, 0.06, z); geos.push(g); }
    // merge simply by adding (few dozen meshes is fine)
    geos.forEach(g => group.add(new THREE.Mesh(g, ditchMat)));
  }

  // 2. Oval civic lawn + gold/crimson boundary promenade
  {
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(1, 128), mLawn);
    lawn.rotation.x = -Math.PI / 2; lawn.scale.set(RX - 30, RZ - 30, 1); lawn.position.y = 0.12;
    group.add(lawn);
    const ring = (outer, inner, mat, y) => {
      const sh = new THREE.Shape(); sh.absellipse(0, 0, RX * outer, RZ * outer, 0, Math.PI * 2, false);
      const hole = new THREE.Path(); hole.absellipse(0, 0, RX * inner, RZ * inner, 0, Math.PI * 2, true); sh.holes.push(hole);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 160), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; group.add(m);
    };
    ring(1.012, 0.988, mCrimson, 0.2);
    ring(1.004, 0.996, mGold, 0.26);
    ring(0.93, 0.925, mPaving, 0.18); // inner oval promenade
  }

  // 3. 24 perimeter boundary stones (W-01 north, clockwise)
  const stoneGeo = new THREE.BoxGeometry(7, 12, 4.5);
  const capGeo = new THREE.BoxGeometry(8, 1.2, 5.5);
  for (let i = 0; i < 24; i++) {
    const [x, z] = ovalPt(i * 15);
    const s = new THREE.Mesh(stoneGeo, mLimestone); s.position.set(x, 6.1, z);
    s.rotation.y = Math.atan2(x / (RX * RX), z / (RZ * RZ)) * -1 + Math.PI; // face roughly outward
    group.add(s);
    const cap = new THREE.Mesh(capGeo, mGold); cap.position.set(x, 12.6, z); cap.rotation.y = s.rotation.y; group.add(cap);
    const band = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.4, 4.7), mCrimson); band.position.set(x, 8.5, z); band.rotation.y = s.rotation.y; group.add(band);
    const id = 'W-' + String(i + 1).padStart(2, '0');
    if (i % 2 === 0) makeLabel(group, id, x, 22, z, 0.8, 'rgba(19,41,75,0.9)', '#f5d77a');
  }

  // 4. Oude Rijn canal (east–west) with a north–south cross canal, and stone bridges
  {
    const ou = new THREE.Mesh(new THREE.PlaneGeometry(24000, 70), mWater); ou.rotation.x = -Math.PI / 2; ou.position.set(0, 0.16, 0); group.add(ou);
    const ns = new THREE.Mesh(new THREE.PlaneGeometry(45, 14000), mWater); ns.rotation.x = -Math.PI / 2; ns.position.set(-900, 0.15, 0); group.add(ns);
    for (const sz of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(24000, 9), mPaving); q.rotation.x = -Math.PI / 2; q.position.set(0, 0.18, sz * 40); group.add(q); }
    const bridge = (x, z, along, len, w) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); if (along === 'z') g.rotation.y = Math.PI / 2;
      addBox(g, len, 2.2, w, 0, 1.6, 0, mLimestone);
      for (const s of [-1, 1]) addBox(g, len, 1.1, 0.6, 0, 3.2, s * (w / 2 - 0.3), mTrim);
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.0 + 0.1, 0.1, 1, 4), mLimestone); g.add(arch);
      group.add(g);
    };
    bridge(0, 0, 'z', 110, 26);       // axial bridge on the pavilion axis
    bridge(650, 0, 'z', 110, 18);
    bridge(-1700, 0, 'z', 110, 18);
    bridge(-900, 520, 'x', 80, 18);
    bridge(-900, -520, 'x', 80, 18);
  }

  // 5. Classical Baroque Day Capital pavilion (gold & navy) on the north bank, facing south over the Oude Rijn
  const PAV_Z = -260;
  {
    const g = new THREE.Group(); g.position.set(0, 0, PAV_Z);
    addBox(g, 190, 3, 120, 0, 1.5, 0, mTrim);            // plinth
    addBox(g, 160, 26, 64, 0, 16, 0, mLimestone);        // corps de logis
    addBox(g, 162, 2.4, 66, 0, 29.2, 0, mTrim);
    addBox(g, 164, 1.4, 68, 0, 31, 0, mGold);            // gold cornice
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1, 1, 4), mNavyRoof); // placeholder replaced below
    g.remove(roof);
    const mansard = new THREE.Mesh(new THREE.BoxGeometry(150, 9, 56), mNavyRoof); mansard.position.set(0, 36, 0); g.add(mansard);
    addBox(g, 152, 1.2, 58, 0, 40.8, 0, mGold);
    // central avant-corps with portico and pediment
    addBox(g, 44, 30, 10, 0, 18, 36, mLimestone);
    for (const cx of [-18, -10.8, -3.6, 3.6, 10.8, 18]) addCol(g, cx, 3, 46, 1.3, 24);
    addBox(g, 46, 2.6, 14, 0, 28.3, 42, mTrim);
    const ped = new THREE.Shape(); ped.moveTo(-24, 0); ped.lineTo(24, 0); ped.lineTo(0, 10); ped.closePath();
    const pedM = new THREE.Mesh(new THREE.ExtrudeGeometry(ped, { depth: 2, bevelEnabled: false }), mLimestone); pedM.position.set(0, 29.6, 47); g.add(pedM);
    const pedTrim = new THREE.Mesh(new THREE.ExtrudeGeometry(ped, { depth: 0.4, bevelEnabled: false }), mGold); pedTrim.scale.set(1.02, 1.02, 1); pedTrim.position.set(0, 29.6, 49.1); g.add(pedTrim);
    // navy dome on a drum
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(15, 16, 10, 28), mLimestone); drum.position.set(0, 46, 0); g.add(drum);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(15.5, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), mNavy); dome.position.set(0, 51, 0); g.add(dome);
    for (let k = 0; k < 8; k++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(15.6, 0.35, 6, 20, Math.PI / 2), mGold); rib.rotation.y = k * Math.PI / 4; rib.position.set(0, 51, 0); g.add(rib); }
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 6, 12), mLimestone); lantern.position.set(0, 68, 0); g.add(lantern);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.8, 5, 8), mGold); finial.position.set(0, 73.5, 0); g.add(finial);
    // corner pavilions with navy mansard caps
    for (const sx of [-1, 1]) {
      addBox(g, 34, 32, 70, sx * 86, 19, 0, mLimestone);
      addBox(g, 36, 2, 72, sx * 86, 35.5, 0, mGold);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(30, 10, 64), mNavyRoof); cap.position.set(sx * 86, 41.5, 0); g.add(cap);
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.6, 4, 8), mGold); f.position.set(sx * 86, 48.5, 0); g.add(f);
    }
    // windows
    for (let row = 0; row < 2; row++) for (let k = -13; k <= 13; k++) {
      if (Math.abs(k) < 4) continue;
      const w = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.2, 0.4), mWindow); w.position.set(k * 5.6, 10 + row * 11, 32.2); g.add(w);
    }
    // grand stair to the canal quay and formal parterre
    for (let s = 0; s < 5; s++) addBox(g, 60 + s * 6, 0.6, 3, 0, 2.7 - s * 0.55, 52 + s * 3, mTrim);
    group.add(g);
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(40, 0.3, 26), k % 2 ? mCrimson : mLawn); bed.position.set(sx * (60 + k * 0), 0.3, -40 + 0); bed.visible = false; group.add(bed);
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(46, 0.3, 30), mLawn); lawn.position.set(sx * (140 + k * 60), 0.3, -60); group.add(lawn);
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(40, 0.8, 24), new THREE.MeshStandardMaterial({ color: 0x27522a, roughness: 0.95 })); hedge.position.set(sx * (140 + k * 60), 0.6, -60); group.add(hedge);
    }
    makeLabel(group, 'NL3 GROENE HART OVAL · TRISTATE CITY CAPITAL', 0, 92, PAV_Z, 1.7, 'rgba(19,41,75,0.92)', '#f5d77a');
    makeLabel(group, 'Western Day Capital · 8 × 5 km', 0, 80, PAV_Z, 0.9);
  }
  // axial boulevard south of the canal toward the oval's south promenade
  {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(40, 2200), mPaving); b.rotation.x = -Math.PI / 2; b.position.set(0, 0.2, 1150); group.add(b);
    for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 2200), mLawn); m.rotation.x = -Math.PI / 2; m.position.set(sx * 27, 0.19, 1150); group.add(m); }
  }

  // 6. Albion–NL3 High-Speed Rail Terminus (south-east of the pavilion) with express train
  const TX = 780, TZ = 560;
  {
    const g = new THREE.Group(); g.position.set(TX, 0, TZ);
    addBox(g, 300, 1.0, 120, 0, 0.5, 0, mPaving);
    for (const pz of [-26, 0, 26]) {
      for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(2600, 0.25, 0.3), new THREE.MeshStandardMaterial({ color: 0x555a60, metalness: 0.6, roughness: 0.4 })); rail.position.set(s * 0.75 + pz * 0, 1.1, pz + s * 0.75); /* rails along x */ }
    }
    // tracks run east–west: ballast + rails
    for (const pz of [-26, 0, 26]) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(3000, 0.5, 5), new THREE.MeshStandardMaterial({ color: 0x6b6760, roughness: 0.95 })); bed.position.set(300, 0.35, pz); g.add(bed);
      for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(3000, 0.25, 0.25), new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.7, roughness: 0.35 })); rail.position.set(300, 0.7, pz + s * 0.72); g.add(rail); }
    }
    for (const pz of [-13, 13]) addBox(g, 280, 1.1, 9, -40, 1.0, pz, mTrim); // platforms
    // classical terminus hall on the north side
    addBox(g, 220, 20, 30, -40, 10.5, -62, mLimestone);
    addBox(g, 224, 2, 32, -40, 21, -62, mTrim);
    addBox(g, 226, 1.2, 34, -40, 22.4, -62, mGold);
    const hr = new THREE.Mesh(new THREE.BoxGeometry(210, 7, 26), mNavyRoof); hr.position.set(-40, 26.5, -62); g.add(hr);
    for (const cx of [-120, -90, -60, 10, 40]) addCol(g, cx, 0.5, -44, 1.0, 17);
    for (let k = 0; k < 12; k++) { const w = new THREE.Mesh(new THREE.BoxGeometry(4, 8, 0.4), mWindow); w.position.set(-140 + k * 18, 10, -46.8); g.add(w); }
    const clock = new THREE.Mesh(new THREE.CircleGeometry(3.4, 24), new THREE.MeshStandardMaterial({ color: 0xf6f1e2 })); clock.position.set(-40, 16, -46.7); g.add(clock);
    const clockRing = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.35, 8, 24), mGold); clockRing.position.set(-40, 16, -46.6); g.add(clockRing);
    // vaulted glass-and-iron train shed over the platforms
    const glass = new THREE.MeshStandardMaterial({ color: 0x9fb6c4, roughness: 0.18, metalness: 0.35, transparent: true, opacity: 0.38, side: THREE.DoubleSide });
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(44, 44, 290, 32, 1, true, 0, Math.PI), glass);
    vault.rotation.z = Math.PI / 2; vault.position.set(-40, 4, 0); g.add(vault);
    for (let k = 0; k <= 10; k++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(44.4, 0.5, 6, 28, Math.PI), mGold); rib.rotation.y = Math.PI / 2; rib.position.set(-185 + k * 29, 4, 0); g.add(rib); }
    group.add(g);

    // Express train (navy / gold / crimson livery) standing at platform track z = 0
    const tr = new THREE.Group(); tr.name = 'nl3-albion-express';
    const body = new THREE.MeshStandardMaterial({ color: 0x13294b, roughness: 0.35, metalness: 0.3 });
    const cars = 6, L = 24, gap = 1.4;
    for (let k = 0; k < cars; k++) {
      const xc = -170 + k * (L + gap);
      addBox(tr, L, 3.8, 3.1, xc, 3.0, 0, body);
      addBox(tr, L * 0.98, 0.6, 3.16, xc, 2.4, 0, mCrimson);
      addBox(tr, L * 0.98, 0.35, 3.16, xc, 4.2, 0, mGold);
      addBox(tr, L * 0.9, 1.0, 3.18, xc, 3.7, 0, mWindow);
      addBox(tr, L * 0.9, 0.5, 2.6, xc, 5.0, 0, mTrim);
    }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.7, 8, 14), body); nose.rotation.z = -Math.PI / 2; nose.position.set(-170 - L / 2 - 4, 3.0, 0); tr.add(nose);
    const noseBand = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4, 14), mGold); noseBand.rotation.z = -Math.PI / 2; noseBand.position.set(-170 - L / 2 - 6.5, 3.0, 0); tr.add(noseBand);
    tr.position.set(TX, 0.8, TZ);
    group.add(tr);
    makeLabel(group, 'ALBION–NL3 HIGH-SPEED RAIL TERMINUS', TX - 40, 46, TZ - 62, 1.3, 'rgba(19,41,75,0.92)', '#f5d77a');
    makeLabel(group, 'Continental Express → Albion · London · Lille · Brussels', TX - 40, 36, TZ - 62, 0.8);
  }

  // Tree avenues
  {
    const trunk = new THREE.CylinderGeometry(0.5, 0.7, 5, 6), crown = new THREE.SphereGeometry(4.2, 8, 6);
    const pts = [];
    for (let z = 90; z <= 2200; z += 55) for (const sx of [-1, 1]) pts.push([sx * 42, z]);
    for (let x = -3600; x <= 3600; x += 70) { if (Math.abs(x) < 150 || (x > 560 && x < 1000) || Math.abs(x + 900) < 60) continue; for (const sz of [-1, 1]) pts.push([x, sz * 52]); }
    for (let i = 0; i < 96; i++) { const [x, z] = ovalPt(i * 3.75, 0.915); pts.push([x * 1.012, z * 1.012]); }
    const ti = new THREE.InstancedMesh(trunk, mTrunk, pts.length), ci = new THREE.InstancedMesh(crown, mLeaf, pts.length);
    const d = new THREE.Object3D();
    pts.forEach((p, i) => { d.position.set(p[0], 2.5, p[1]); d.updateMatrix(); ti.setMatrixAt(i, d.matrix); d.position.set(p[0], 8.5, p[1]); d.updateMatrix(); ci.setMatrixAt(i, d.matrix); });
    group.add(ti, ci);
  }
  // Dutch windmill on the east polder edge (tasteful local landmark)
  {
    const g = new THREE.Group(); g.position.set(2500, 0, -1500);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 7, 24, 8), mBrick); body.position.y = 12; g.add(body);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(5.2, 5, 8), new THREE.MeshStandardMaterial({ color: 0x3a3a3a })); cap.position.y = 26.5; g.add(cap);
    for (let k = 0; k < 4; k++) { const blade = new THREE.Mesh(new THREE.BoxGeometry(1.6, 17, 0.3), mTrim); const a = k * Math.PI / 2 + 0.4; blade.position.set(Math.sin(a) * 9, 25 + Math.cos(a) * 9, 6); blade.rotation.z = -a; g.add(blade); }
    group.add(g);
    makeLabel(group, 'Groene Hart polder', 2500, 36, -1500, 0.8);
  }

  // 7. In-VR travel portals (all clicks keep the user inside VR): forecourt of the Day Capital pavilion
  const portalY = 0.2;
  const pFp = makeVrPortal('fowling', 'Fowling Pond', 'Fly Back to Raynham 1600', -22, portalY, PAV_Z + 78, faceTo(-22, PAV_Z + 78, 0, PAV_Z + 60));
  const pAlb = makeVrPortal('albion', 'Albion', 'UK Federal Capital · via Express HSR', 22, portalY, PAV_Z + 78, faceTo(22, PAV_Z + 78, 0, PAV_Z + 60));
  const pDan = makeVrPortal('danubia', 'Danubia', 'European Federal Capital', 0, portalY, PAV_Z + 96, faceTo(0, PAV_Z + 96, 0, PAV_Z + 60));
  group.add(pFp.group, pAlb.group, pDan.group);
  portals.push(pFp.hitMesh, pAlb.hitMesh, pDan.hitMesh);
  // Return portals beside the HSR terminus platform
  const tFp = makeVrPortal('fowling', 'Fowling Pond', 'Fly Back to Raynham 1600', TX - 150, 1.6, TZ - 13, faceTo(TX - 150, TZ - 13, TX - 120, TZ));
  const tAlb = makeVrPortal('albion', 'Albion', 'Board the Continental Express', TX - 150, 1.6, TZ + 13, faceTo(TX - 150, TZ + 13, TX - 120, TZ));
  group.add(tFp.group, tAlb.group);
  portals.push(tFp.hitMesh, tAlb.hitMesh);

  const views = {
    't-overview': { p: [-1500, 1250, 2500], t: [150, 0, -150] },
    't-pavilion': { p: [0, 26, PAV_Z + 190], t: [0, 30, PAV_Z] },
    't-terminus': { p: [TX - 330, 34, TZ + 150], t: [TX - 40, 8, TZ - 20] },
    't-canal':    { p: [420, 18, 150], t: [-60, 8, -40] },
    't-oval':     { p: [0, 5200, 5600], t: [0, 0, 0] },
    't-arrival':  { p: [-120, 60, PAV_Z + 330], t: [120, 14, PAV_Z + 40] },
  };
  const xrSpots = [
    () => ({ x: 0, z: PAV_Z + 62, y: 0.2, face: [0, PAV_Z], banner: 'NL3 GROENE HART OVAL · TRISTATE CITY CAPITAL' }),
    () => ({ x: TX - 120, z: TZ - 13, y: 1.6, face: [TX - 40, TZ], banner: 'ALBION–NL3 HIGH-SPEED RAIL TERMINUS' }),
    () => ({ x: 0, z: 120, y: 0.2, face: [0, PAV_Z], banner: 'OUDE RIJN CANAL · GROENE HART' }),
    () => ({ x: 0, z: RZ - 220, y: 0.2, face: [0, RZ], banner: 'NL3 OVAL BOUNDARY · 24 STONES' }),
  ];
  const groundAt = () => 0.2;
  return { group, groundMeshes, portals, xrSpots, views, groundAt };
}
