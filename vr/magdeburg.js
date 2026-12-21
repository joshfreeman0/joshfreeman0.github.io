import * as THREE from 'three';
import { makeVrPortal } from './danubia.js?v=danubia4';

// ============================================================================
// MAGDEBURG — NORTH-CENTRAL EUROPEAN / GERMAN IMPERIAL ADMINISTRATIVE CAPITAL
// 12 km diameter circular Imperial Capital District (113.1 km², 37.7 km ring)
// Centered on the Elbe–Mittelland Canal axis (52.177° N, 11.668° E)
// Classical Imperial Baroque & Ottonian–Prussian Neo-Classical stone mandate
// ============================================================================

const GOLD = 0xC59B27;
const GOLD_BRIGHT = 0xE6C25A;
const NAVY = 0x13294B;
const CRIMSON = 0x9E1B32;
const CREAM = 0xEFE7D6;
const SANDSTONE = 0xDDD0B8;
const STONE_DARK = 0xBFB096;
const MARBLE = 0xF5F0E4;

function faceTo(x, z, tx, tz) {
  return Math.atan2(tx - x, tz - z);
}

function makeLabel(parent, text, x, y, z, scale = 1) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(19, 41, 75, 0.88)';
  g.fillRect(8, 12, 1008, 104);
  g.strokeStyle = '#C59B27';
  g.lineWidth = 5;
  g.strokeRect(10, 14, 1004, 100);
  g.fillStyle = '#F7EFE0';
  g.font = 'bold 34px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 512, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.position.set(x, y, z);
  sp.scale.set(56 * scale, 7 * scale, 1);
  parent.add(sp);
  return sp;
}

// Elbe River meanders gently SSW -> NNE around x = 24
function elbeCenterX(z) {
  return 24 + Math.sin(z * 0.0085) * 14 + (z * -0.055);
}
function elbeHalfWidth(z) {
  return 19 + Math.sin(z * 0.015) * 2.2;
}
function inElbe(x, z) {
  return Math.abs(x - elbeCenterX(z)) < elbeHalfWidth(z);
}
function inCanal(x, z) {
  // Mittelland Canal approaches at z = -115, crossing over Elbe on the Aqueduct
  return Math.abs(z + 115) < 12.5 && x > -260 && x < 260;
}

function rawTerrainY(x, z) {
  const dxElbe = Math.abs(x - elbeCenterX(z)) - elbeHalfWidth(z);
  if (dxElbe < 0) return -3.2; // riverbed
  let h = 2.6;
  // Gentle West Elbe Cathedral/Chancellery terrace rise
  if (x < elbeCenterX(z) - elbeHalfWidth(z)) {
    const westDist = (elbeCenterX(z) - elbeHalfWidth(z)) - x;
    h += Math.min(2.4, westDist * 0.025);
  } else {
    const eastDist = x - (elbeCenterX(z) + elbeHalfWidth(z));
    h += Math.min(1.4, eastDist * 0.012);
  }
  // Subtle rolling hills outside the inner civic plain
  const r = Math.hypot(x, z);
  if (r > 180) h += Math.sin(x * 0.018) * Math.cos(z * 0.018) * 1.6 + (r - 180) * 0.012;
  return h;
}

export async function buildMagdeburg(waterMat) {
  const group = new THREE.Group();
  group.name = 'magdeburg-world';
  const groundMeshes = [];
  const portals = [];

  // Shared Classical materials
  const mCream = new THREE.MeshStandardMaterial({ color: CREAM, roughness: 0.72, metalness: 0.04 });
  const mSand = new THREE.MeshStandardMaterial({ color: SANDSTONE, roughness: 0.78, metalness: 0.04 });
  const mStoneDark = new THREE.MeshStandardMaterial({ color: STONE_DARK, roughness: 0.85, metalness: 0.05 });
  const mMarble = new THREE.MeshStandardMaterial({ color: MARBLE, roughness: 0.55, metalness: 0.08 });
  const mGold = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.30, metalness: 0.78 });
  const mGoldBright = new THREE.MeshStandardMaterial({ color: GOLD_BRIGHT, roughness: 0.25, metalness: 0.82 });
  const mNavy = new THREE.MeshStandardMaterial({ color: NAVY, roughness: 0.55, metalness: 0.15 });
  const mCrimson = new THREE.MeshStandardMaterial({ color: CRIMSON, roughness: 0.55, metalness: 0.12 });
  const mRoofSlate = new THREE.MeshStandardMaterial({ color: 0x263B54, roughness: 0.65, metalness: 0.18 });
  const mCopper = new THREE.MeshStandardMaterial({ color: 0x4A7C6F, roughness: 0.52, metalness: 0.35 });
  const mGrass = new THREE.MeshStandardMaterial({ color: 0x4E7A45, roughness: 0.92 });
  const mHedge = new THREE.MeshStandardMaterial({ color: 0x2F5B30, roughness: 0.88 });
  const mPave = new THREE.MeshStandardMaterial({ color: 0xD7CCB8, roughness: 0.82 });
  const mRoad = new THREE.MeshStandardMaterial({ color: 0xC8BBA4, roughness: 0.85 });
  const mWindowDark = new THREE.MeshStandardMaterial({ color: 0x1D2D42, roughness: 0.4, metalness: 0.2 });

  const box = (w, h, d, mat, x, y, z, parent = group) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, parent = group) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  function groundAt(x, z) {
    // Triumphal Bridge deck at z = -22
    if (Math.abs(z + 22) < 9.5 && x > -15 && x < 75) return 5.4;
    // Aqueduct promenade deck at z = -115
    if (Math.abs(z + 115) < 16 && x > -95 && x < 145) return 10.6;
    return Math.max(rawTerrainY(x, z), 0.2);
  }

  // ==========================================================================
  // 1. TERRAIN & ELBE RIVER
  // ==========================================================================
  const tSize = 760, tSeg = 130;
  const tGeo = new THREE.PlaneGeometry(tSize, tSize, tSeg, tSeg);
  tGeo.rotateX(-Math.PI / 2);
  const pos = tGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color(0x557E49);
  const cPlains = new THREE.Color(0x638852);
  const cBank = new THREE.Color(0xB6A58A);
  const cBed = new THREE.Color(0x3B4D5C);
  const tmpC = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vz = pos.getZ(i);
    const vy = rawTerrainY(vx, vz);
    pos.setY(i, vy);
    if (vy < 0) tmpC.copy(cBed);
    else if (Math.abs(vx - elbeCenterX(vz)) < elbeHalfWidth(vz) + 7) tmpC.copy(cBank);
    else tmpC.copy(cGrass).lerp(cPlains, (Math.sin(vx * 0.03) + 1) * 0.25);
    colors[i * 3] = tmpC.r; colors[i * 3 + 1] = tmpC.g; colors[i * 3 + 2] = tmpC.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  group.add(terrain);
  groundMeshes.push(terrain);

  // Elbe River water surface
  const riverWaterMat = waterMat || new THREE.MeshStandardMaterial({ color: 0x26547C, roughness: 0.18, metalness: 0.25, transparent: true, opacity: 0.9 });
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(760, 760), riverWaterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = 0.05;
  group.add(waterPlane);

  // Dressed stone Elbe embankment quays along the inner imperial corridor (z = -180..150)
  for (let z = -175; z <= 145; z += 10) {
    const cx = elbeCenterX(z), hw = elbeHalfWidth(z);
    box(3.4, 4.2, 10.6, mSand, cx - hw - 1.4, 1.4, z);
    box(3.4, 4.2, 10.6, mSand, cx + hw + 1.4, 1.4, z);
    // Gold/stone promenade coping
    box(0.7, 0.8, 10.6, mCream, cx - hw - 0.1, 3.8, z);
    box(0.7, 0.8, 10.6, mCream, cx + hw + 0.1, 3.8, z);
  }

  // ==========================================================================
  // 2. IMPERIAL RIVERFRONT BOULEVARDS & CEREMONIAL PLAZAS
  // ==========================================================================
  // West Bank Imperial Riverfront Boulevard (linking Cathedral Forum -> Chancellery -> Aqueduct)
  for (let z = -110; z <= 105; z += 12) {
    const bx = elbeCenterX(z) - elbeHalfWidth(z) - 14;
    const by = rawTerrainY(bx, z);
    box(16, 0.35, 13, mRoad, bx, by + 0.12, z);
    // Gold boulevard lanterns
    if (Math.abs(z) % 24 === 0) {
      cyl(0.18, 0.28, 4.8, 8, mNavy, bx + 6.5, by + 2.5, z);
      cyl(0.55, 0.35, 0.8, 8, mGoldBright, bx + 6.5, by + 5.1, z);
    }
  }
  // Grand Cross-Axis Avenue from HSR Terminal (-126, 18) to Ottonian Forum (-46, 34) and Chancellery (-52, -22)
  box(96, 0.35, 14, mPave, -86, 4.9, 18);
  box(14, 0.35, 128, mPave, -48, 4.9, 24);

  // ==========================================================================
  // 3. IMPERIAL CATHEDRAL & OTTONIAN FORUM (x = -46, z = 82)
  // ==========================================================================
  const cathX = -46, cathZ = 82, cathY = rawTerrainY(cathX, cathZ);
  const cathGroup = new THREE.Group();
  cathGroup.position.set(cathX, cathY, cathZ);
  group.add(cathGroup);

  // Raised Cathedral stone plinth
  box(44, 2.2, 74, mStoneDark, 0, 1.1, 0, cathGroup);
  box(40, 0.8, 70, mMarble, 0, 2.5, 0, cathGroup);

  // Main Nave & Clerestory
  box(24, 22, 54, mCream, 0, 13.8, 4, cathGroup);
  box(32, 11, 48, mSand, 0, 8.2, 4, cathGroup); // Side aisles
  // Pitched nave roof in imperial slate with gold ridge cresting
  const naveRoof = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 54, 3), mRoofSlate);
  naveRoof.rotation.x = Math.PI / 2;
  naveRoof.scale.set(1.05, 1, 0.72);
  naveRoof.position.set(0, 28.5, 4);
  cathGroup.add(naveRoof);
  box(0.9, 1.2, 54, mGold, 0, 34.4, 4, cathGroup);

  // Transept & Crossing Lantern
  box(42, 21, 14, mCream, 0, 13.4, 6, cathGroup);
  cyl(5.2, 5.6, 10, 8, mSand, 0, 28, 6, cathGroup);
  const crossDome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mGold);
  crossDome.position.set(0, 33, 6);
  cathGroup.add(crossDome);
  cyl(0.3, 0.5, 6.5, 8, mGoldBright, 0, 40.5, 6, cathGroup);

  // Choir Apse (south end)
  cyl(11, 11.5, 20, 12, mSand, 0, 12.8, 31, cathGroup);
  const apseRoof = new THREE.Mesh(new THREE.ConeGeometry(11.5, 8.5, 12), mRoofSlate);
  apseRoof.position.set(0, 27, 31);
  cathGroup.add(apseRoof);

  // Iconic Twin West-Front Towers (facing North onto the Ottonian Forum at z = -22)
  for (const sx of [-11.5, 11.5]) {
    box(9.5, 38, 9.5, mCream, sx, 21.8, -22, cathGroup);
    box(10.3, 1.6, 10.3, mSand, sx, 16, -22, cathGroup);
    box(10.3, 1.6, 10.3, mSand, sx, 28, -22, cathGroup);
    box(10.5, 1.8, 10.5, mGold, sx, 40.8, -22, cathGroup);
    // Octagonal belfry & tall gilded spire
    cyl(4.0, 4.4, 9, 8, mSand, sx, 46, -22, cathGroup);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.1, 17, 8), mGold);
    spire.position.set(sx, 59, -22);
    cathGroup.add(spire);
    // Tall gothic lancet windows
    box(2.4, 9, 0.5, mWindowDark, sx, 22, -26.8, cathGroup);
    box(2.4, 7, 0.5, mWindowDark, sx, 34, -26.8, cathGroup);
  }
  // Grand Central Portal & Rose Window
  box(14, 24, 3.2, mSand, 0, 14.8, -24.5, cathGroup);
  cyl(4.4, 4.4, 0.8, 24, mGold, 0, 21.5, -26.2, cathGroup).rotation.x = Math.PI / 2;
  cyl(3.6, 3.6, 0.9, 24, mCrimson, 0, 21.5, -26.3, cathGroup).rotation.x = Math.PI / 2;
  box(6.5, 9.5, 1.4, mNavy, 0, 7.6, -26.1, cathGroup);
  // Classical buttress rhythm along flanks
  for (let bz = -12; bz <= 22; bz += 8.5) {
    box(2.4, 15, 2.2, mStoneDark, -16.5, 10.2, bz, cathGroup);
    box(2.4, 15, 2.2, mStoneDark, 16.5, 10.2, bz, cathGroup);
  }
  makeLabel(group, 'IMPERIAL CATHEDRAL · MAGDEBURG', cathX, cathY + 72, cathZ - 16, 0.95);

  // Colonnaded Ottonian Forum directly north of the Cathedral (x = -46, z = 34)
  const forumX = -46, forumZ = 34, forumY = rawTerrainY(forumX, forumZ);
  box(64, 0.6, 46, mMarble, forumX, forumY + 0.3, forumZ);
  box(58, 0.25, 40, mPave, forumX, forumY + 0.65, forumZ);
  // Flanking Classical Colonnades (West and East arms of the Forum)
  for (const sx of [-28, 28]) {
    box(5.5, 1.0, 38, mSand, forumX + sx, forumY + 1.1, forumZ);
    box(5.8, 1.8, 38.6, mCream, forumX + sx, forumY + 9.8, forumZ);
    box(6.2, 0.6, 39.0, mGold, forumX + sx, forumY + 10.9, forumZ);
    for (let cz = -16; cz <= 16; cz += 4) {
      cyl(0.55, 0.65, 7.6, 12, mMarble, forumX + sx - (sx > 0 ? 1.8 : -1.8), forumY + 5.3, forumZ + cz);
      cyl(0.55, 0.65, 7.6, 12, mMarble, forumX + sx + (sx > 0 ? 1.8 : -1.8), forumY + 5.3, forumZ + cz);
    }
  }
  // Golden Equestrian & Imperial Monument honoring Otto I (Otto the Great) & Henry I "the Fowler"
  const monGroup = new THREE.Group();
  monGroup.position.set(forumX, forumY + 0.7, forumZ);
  group.add(monGroup);
  box(11, 1.4, 11, mStoneDark, 0, 0.7, 0, monGroup);
  box(8.5, 1.4, 8.5, mNavy, 0, 2.1, 0, monGroup);
  box(6.2, 5.2, 6.2, mCrimson, 0, 5.4, 0, monGroup);
  box(6.8, 0.7, 6.8, mGold, 0, 8.3, 0, monGroup);
  // Sculpted Golden Equestrian Silhouette
  box(1.8, 2.2, 4.4, mGoldBright, 0, 10.8, 0, monGroup); // charger torso
  cyl(0.45, 0.55, 2.0, 8, mGoldBright, 0, 12.2, -1.8, monGroup); // neck & head
  cyl(0.28, 0.32, 2.2, 8, mGoldBright, -0.65, 9.6, -1.4, monGroup);
  cyl(0.28, 0.32, 2.2, 8, mGoldBright, 0.65, 9.6, -1.4, monGroup);
  cyl(0.28, 0.32, 2.2, 8, mGoldBright, -0.65, 9.6, 1.4, monGroup);
  cyl(0.28, 0.32, 2.2, 8, mGoldBright, 0.65, 9.6, 1.4, monGroup);
  cyl(0.55, 0.65, 2.6, 10, mGoldBright, 0, 13.0, 0.1, monGroup); // imperial rider
  const riderHead = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), mGoldBright);
  riderHead.position.set(0, 14.6, 0.1);
  monGroup.add(riderHead);
  makeLabel(group, 'OTTONIAN FORUM · OTTO I & HENRY I "THE FOWLER"', forumX, forumY + 20, forumZ, 0.85);

  // ==========================================================================
  // 4. FEDERAL CHANCELLERY & IMPERIAL DIET (x = -52, z = -22, facing East)
  // ==========================================================================
  const chanX = -52, chanZ = -22, chanY = rawTerrainY(chanX, chanZ);
  const chanGroup = new THREE.Group();
  chanGroup.position.set(chanX, chanY, chanZ);
  group.add(chanGroup);

  // Ceremonial Stone Terraces descending east toward the Elbe Embankment
  box(52, 2.6, 94, mStoneDark, 4, 1.3, 0, chanGroup);
  box(44, 1.6, 86, mMarble, 0, 3.2, 0, chanGroup);
  // Grand eastern ceremonial steps
  for (let s = 0; s < 5; s++) {
    box(2.2, 0.48, 30, mMarble, 24 + s * 1.8, 3.6 - s * 0.48, 0, chanGroup);
  }

  // Main Classical Baroque Palace Corps-de-Logis & Symmetrical Wings
  box(32, 19, 80, mCream, -4, 13.5, 0, chanGroup);
  box(34, 1.4, 82, mGold, -4, 23.2, 0, chanGroup);
  box(33, 2.2, 81, mCrimson, -4, 21.4, 0, chanGroup); // Crimson imperial frieze band
  // Projecting North & South Baroque Pavilions
  for (const sz of [-34, 34]) {
    box(42, 21, 18, mSand, 0, 14.5, sz, chanGroup);
    const pavRoof = new THREE.Mesh(new THREE.ConeGeometry(14, 7.5, 4), mRoofSlate);
    pavRoof.rotation.y = Math.PI / 4;
    pavRoof.scale.set(1.5, 1, 0.72);
    pavRoof.position.set(0, 28.5, sz);
    chanGroup.add(pavRoof);
    box(24, 0.6, 12, mGold, 0, 25.2, sz, chanGroup);
  }

  // Grand Eastern Corinthian Portico & Triangular Pediment (facing the Elbe & Triumphal Bridge)
  box(10, 1.2, 28, mMarble, 15, 4.4, 0, chanGroup);
  for (let pz = -11; pz <= 11; pz += 4.4) {
    cyl(0.65, 0.78, 16, 12, mMarble, 18.5, 13, pz, chanGroup);
    box(1.7, 0.8, 1.7, mGold, 18.5, 21.2, pz, chanGroup);
  }
  box(11, 2.4, 28, mCream, 15, 22.8, 0, chanGroup);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 9, 3), mSand);
  ped.rotation.z = Math.PI / 2;
  ped.scale.set(0.42, 1, 1.0);
  ped.position.set(15, 27.2, 0);
  chanGroup.add(ped);
  // Classical tall arched window bays along the facade
  for (let wz = -22; wz <= 22; wz += 6) {
    if (Math.abs(wz) < 12) continue;
    box(0.6, 5.2, 2.4, mWindowDark, 12.1, 10.5, wz, chanGroup);
    box(0.6, 5.2, 2.4, mWindowDark, 12.1, 17.5, wz, chanGroup);
  }

  // Monumental Central Imperial Baroque Dome & Gold Lantern
  cyl(13.5, 14.5, 10, 16, mCream, -3, 28, 0, chanGroup);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    cyl(0.45, 0.5, 9.5, 8, mMarble, -3 + Math.cos(a) * 14.2, 28, Math.sin(a) * 14.2, chanGroup);
  }
  const mainDome = new THREE.Mesh(new THREE.SphereGeometry(13.2, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), mGold);
  mainDome.position.set(-3, 33, 0);
  chanGroup.add(mainDome);
  cyl(2.6, 3.2, 6, 12, mMarble, -3, 48.2, 0, chanGroup);
  const lanCap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 5.5, 12), mGoldBright);
  lanCap.position.set(-3, 54, 0);
  chanGroup.add(lanCap);
  makeLabel(group, 'FEDERAL CHANCELLERY & IMPERIAL DIET', chanX, chanY + 62, chanZ, 0.95);

  // ==========================================================================
  // 5. TRIUMPHAL BRIDGE ACROSS THE ELBE & EAST BANK FORMAL GARDENS (z = -22)
  // ==========================================================================
  const brZ = -22;
  const brX0 = elbeCenterX(brZ) - elbeHalfWidth(brZ) - 10;
  const brX1 = elbeCenterX(brZ) + elbeHalfWidth(brZ) + 10;
  const brLen = brX1 - brX0;
  const brMid = (brX0 + brX1) / 2;
  // Bridge roadbed & balustrades
  box(brLen, 1.4, 16, mSand, brMid, 4.7, brZ);
  box(brLen, 0.3, 13.5, mPave, brMid, 5.45, brZ);
  box(brLen, 1.3, 0.9, mCream, brMid, 6.1, brZ - 7.5);
  box(brLen, 1.3, 0.9, mCream, brMid, 6.1, brZ + 7.5);
  // 4 Massive Stone River Piers with arched cutwaters & gilded obelisk pylons
  for (let i = 0; i <= 4; i++) {
    const px = brX0 + (brLen * i) / 4;
    box(3.8, 7.6, 18.2, mStoneDark, px, 1.2, brZ);
    // Classical obelisk bridge pylons on both sides
    for (const sz of [-8.2, 8.2]) {
      box(2.0, 2.2, 2.0, mSand, px, 6.6, brZ + sz);
      cyl(0.35, 0.75, 5.8, 4, mCream, px, 10.6, brZ + sz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.2, 4), mGoldBright);
      cap.position.set(px, 14.1, brZ + sz);
      group.add(cap);
    }
  }
  // Formal Baroque Parterre Gardens on East Elbe Bank (x = 92, z = -22)
  const gX = 92, gZ = -22, gY = rawTerrainY(gX, gZ);
  box(66, 0.4, 72, mPave, gX, gY + 0.2, gZ);
  // 4 Symmetrical Parterre Lawns with trimmed hedges
  for (const sx of [-16, 16]) {
    for (const sz of [-18, 18]) {
      box(24, 0.35, 26, mGrass, gX + sx, gY + 0.45, gZ + sz);
      box(24.8, 1.1, 1.2, mHedge, gX + sx, gY + 0.9, gZ + sz - 13);
      box(24.8, 1.1, 1.2, mHedge, gX + sx, gY + 0.9, gZ + sz + 13);
      box(1.2, 1.1, 26, mHedge, gX + sx - 12, gY + 0.9, gZ + sz);
      box(1.2, 1.1, 26, mHedge, gX + sx + 12, gY + 0.9, gZ + sz);
    }
  }
  // Central Gold-Domed Garden Belvedere Pavilion & Reflecting Basin
  cyl(9.5, 9.8, 0.9, 24, mMarble, gX, gY + 0.65, gZ);
  cyl(8.2, 8.2, 0.4, 24, riverWaterMat, gX, gY + 1.0, gZ);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cyl(0.4, 0.48, 6.2, 10, mMarble, gX + Math.cos(a) * 4.5, gY + 4.1, gZ + Math.sin(a) * 4.5);
  }
  const belvDome = new THREE.Mesh(new THREE.SphereGeometry(5.0, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mGold);
  belvDome.position.set(gX, gY + 7.2, gZ);
  group.add(belvDome);

  // ==========================================================================
  // 6. UPGRADED WASSERSTRASSENKREUZ MAGDEBURG (IMPERIAL CANAL AQUEDUCT, z = -115)
  // ==========================================================================
  const aqZ = -115;
  const aqElbeX = elbeCenterX(aqZ);
  const aqGroup = new THREE.Group();
  aqGroup.position.set(0, 0, aqZ);
  group.add(aqGroup);

  // Elevated Mittelland Canal Approach Embankments (West: -250..-90, East: 140..250)
  box(165, 9.2, 28, mStoneDark, -172, 4.6, 0, aqGroup);
  box(115, 9.2, 28, mStoneDark, 197, 4.6, 0, aqGroup);
  // Canal water inside approach embankments
  box(165, 0.4, 18, riverWaterMat, -172, 9.3, 0, aqGroup);
  box(115, 0.4, 18, riverWaterMat, 197, 9.3, 0, aqGroup);

  // Monumental Multi-Arch Classical Stone Aqueduct Span (x = -90..140, crossing over Elbe!)
  const aqLen = 230, aqMid = 25;
  // Elevated stone trough walls & promenade parapets (water at y = 9.5, parapet at y = 11.2)
  box(aqLen, 1.6, 24, mSand, aqMid, 8.2, 0, aqGroup); // aqueduct floor slab
  box(aqLen, 3.2, 2.6, mCream, aqMid, 10.2, -11.2, aqGroup); // north trough wall & promenade
  box(aqLen, 3.2, 2.6, mCream, aqMid, 10.2, 11.2, aqGroup);  // south trough wall & promenade
  box(aqLen, 0.5, 3.0, mGold, aqMid, 11.9, -11.2, aqGroup);
  box(aqLen, 0.5, 3.0, mGold, aqMid, 11.9, 11.2, aqGroup);
  // Elevated glistening Mittelland Canal water trough carrying ships cleanly OVER the Elbe
  box(aqLen, 0.6, 19.6, riverWaterMat, aqMid, 9.6, 0, aqGroup);

  // 10 Classical Stone Aqueduct Piers & Roman Arch Rings spanning the Elbe floodplain & river
  const pierXs = [-88, -64, -40, -16, 8, 30, 52, 74, 96, 118, 138];
  for (let i = 0; i < pierXs.length; i++) {
    const px = pierXs[i];
    box(4.6, 11.6, 25.4, mStoneDark, px, 2.6, 0, aqGroup);
    box(5.2, 1.0, 26.2, mSand, px, 7.8, 0, aqGroup);
    // Arch spandrel blocks between consecutive piers
    if (i < pierXs.length - 1) {
      const mx = (px + pierXs[i + 1]) / 2;
      const span = pierXs[i + 1] - px;
      box(span - 4.6, 1.8, 22.8, mSand, mx, 6.9, 0, aqGroup);
      // Decorative gold keystone medallion on both facades
      box(1.6, 2.2, 0.6, mGold, mx, 7.2, 11.8, aqGroup);
      box(1.6, 2.2, 0.6, mGold, mx, 7.2, -11.8, aqGroup);
    }
  }

  // Twin Triumphal Water-Gate Towers flanking the Elbe crossing (west & east river banks)
  for (const tx of [aqElbeX - 28, aqElbeX + 28]) {
    for (const tz of [-13.5, 13.5]) {
      box(8.8, 24, 8.8, mCream, tx, 12, tz, aqGroup);
      box(9.6, 1.2, 9.6, mGold, tx, 24.2, tz, aqGroup);
      box(9.4, 1.4, 9.4, mCrimson, tx, 22.4, tz, aqGroup);
      cyl(3.8, 4.2, 5.5, 8, mSand, tx, 27.5, tz, aqGroup);
      const tDome = new THREE.Mesh(new THREE.SphereGeometry(3.9, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mGold);
      tDome.position.set(tx, 30.2, tz);
      aqGroup.add(tDome);
      cyl(0.25, 0.35, 4.5, 8, mGoldBright, tx, 36.2, tz, aqGroup);
    }
    // High Triumphal Stone Arch linking each pair of towers across the elevated canal!
    box(6.5, 4.2, 29, mCream, tx, 22.5, 0, aqGroup);
    box(7.2, 0.8, 29.6, mGold, tx, 24.8, 0, aqGroup);
    box(6.8, 1.2, 14, mNavy, tx, 22.5, 0, aqGroup);
  }

  // Classical Lock Basin (Schleuse) beside the eastern aqueduct approach (x = 95, z = -150)
  box(58, 3.8, 20, mStoneDark, 95, 2.2, -36, aqGroup);
  box(54, 0.5, 13, riverWaterMat, 95, 3.9, -36, aqGroup);
  box(2.2, 4.6, 14, mNavy, 74, 3.2, -36, aqGroup); // upper lock gate
  box(2.2, 4.6, 14, mNavy, 116, 3.2, -36, aqGroup); // lower lock gate
  // Classical barge gliding across the elevated aqueduct
  box(18, 2.0, 5.2, mNavy, aqElbeX, 10.6, 0, aqGroup);
  box(4.2, 2.2, 3.8, mCream, aqElbeX - 5.5, 12.2, 0, aqGroup);
  box(10, 1.2, 4.2, mCrimson, aqElbeX + 2.5, 11.8, 0, aqGroup);
  makeLabel(group, 'WASSERSTRASSENKREUZ MAGDEBURG · IMPERIAL CANAL AQUEDUCT', aqElbeX, 46, aqZ, 1.05);

  // ==========================================================================
  // 7. MAGDEBURG GRAND CENTRAL HSR TERMINAL (x = -126, z = 18)
  // ==========================================================================
  const hsrX = -126, hsrZ = 18, hsrY = rawTerrainY(hsrX, hsrZ);
  const hsrGroup = new THREE.Group();
  hsrGroup.position.set(hsrX, hsrY, hsrZ);
  group.add(hsrGroup);

  // Forecourt Plaza
  box(48, 0.5, 72, mMarble, 24, 0.25, 0, hsrGroup);
  // Classical Vaulted Stone Train Hall (Zero modern steel-and-glass — pure Beaux-Arts masonry)
  box(38, 17, 66, mCream, -4, 8.8, 0, hsrGroup);
  // Coffered Stone Barrel Vault Roof
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 62, 16, 1, false, 0, Math.PI), mSand);
  vault.rotation.x = Math.PI / 2;
  vault.rotation.z = Math.PI / 2;
  vault.scale.set(1.0, 1.0, 0.72);
  vault.position.set(-4, 17.2, 0);
  hsrGroup.add(vault);
  // Gold Vault Ribs
  for (let rz = -28; rz <= 28; rz += 14) {
    box(33, 0.9, 1.2, mGold, -4, 28.4, rz, hsrGroup);
  }
  // Monumental Eastern Headhouse Colonnade & Three Roman Arched Portals
  box(10, 21, 70, mSand, 16, 10.5, 0, hsrGroup);
  box(11, 1.4, 71, mGold, 16, 21.4, 0, hsrGroup);
  box(10.6, 1.6, 70.6, mCrimson, 16, 19.6, 0, hsrGroup);
  for (let pz = -28; pz <= 28; pz += 7) {
    cyl(0.65, 0.75, 16.5, 10, mMarble, 21.6, 8.8, pz, hsrGroup);
  }
  // Three Grand Arched Entrances
  for (const az of [-18, 0, 18]) {
    box(1.4, 11, 8.5, mNavy, 21.1, 5.8, az, hsrGroup);
  }
  // Gilded Imperial Clock Pediment
  box(4, 7.5, 18, mCream, 18, 25, 0, hsrGroup);
  cyl(2.8, 2.8, 0.8, 20, mGoldBright, 20.2, 25.2, 0, hsrGroup).rotation.z = Math.PI / 2;
  cyl(2.2, 2.2, 0.9, 20, mNavy, 20.3, 25.2, 0, hsrGroup).rotation.z = Math.PI / 2;

  // HSR Tracks & Classical Imperial Express Trains departing North & South
  for (const tx of [-14, -6, 2]) {
    box(1.4, 0.25, 220, mStoneDark, tx, 0.2, 0, hsrGroup);
  }
  // Two Imperial Express Trains (Navy, Gold & Crimson livery)
  for (const [tx, tz] of [[-14, -56], [2, 58]]) {
    for (let c = 0; c < 4; c++) {
      box(2.8, 3.2, 11, mNavy, tx, 1.9, tz + c * 12, hsrGroup);
      box(2.9, 0.55, 11.1, mGold, tx, 2.5, tz + c * 12, hsrGroup);
      box(2.9, 0.45, 11.1, mCrimson, tx, 1.2, tz + c * 12, hsrGroup);
    }
  }
  makeLabel(group, 'MAGDEBURG GRAND CENTRAL HSR TERMINAL', hsrX, hsrY + 38, hsrZ, 0.95);

  // ==========================================================================
  // 8. CLASSICAL BAROQUE CITY QUARTERS & RIVERFRONT PAVILIONS
  // ==========================================================================
  const blockDefs = [
    [-92, -62, 22, 13, 18], [-92, -32, 22, 14, 18], [-92, 54, 22, 13, 18], [-92, 84, 22, 12, 18],
    [-124, -66, 20, 12, 20], [-124, 78, 20, 12, 20],
    [88, 34, 24, 13, 20], [88, 66, 24, 12, 20], [122, -46, 22, 12, 18], [122, 10, 22, 13, 18],
    [122, 46, 22, 12, 18], [88, -74, 24, 13, 18],
  ];
  for (const [bx, bz, bw, bh, bd] of blockDefs) {
    const by = rawTerrainY(bx, bz);
    if (by < 1.0) continue;
    box(bw, bh, bd, mCream, bx, by + bh / 2, bz);
    box(bw + 0.8, 0.9, bd + 0.8, mGold, bx, by + bh + 0.4, bz);
    box(bw - 1.2, 3.2, bd - 1.2, mRoofSlate, bx, by + bh + 2.1, bz);
  }

  // Instanced Linden & Oak Parkland Trees framing the boulevards and outer plain
  const treeCoords = [];
  let seed = 962; // Otto I coronation year
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 420; i++) {
    const px = (rnd() - 0.5) * 480;
    const pz = (rnd() - 0.5) * 480;
    if (inElbe(px, pz) || Math.abs(px - elbeCenterX(pz)) < elbeHalfWidth(pz) + 18) continue;
    if (inCanal(px, pz) || Math.abs(pz + 115) < 22) continue;
    // Keep Cathedral, Forum, Chancellery, HSR, Formal Gardens clear
    if (px > -155 && px < 145 && pz > -95 && pz < 118) continue;
    const py = rawTerrainY(px, pz);
    if (py < 1.5) continue;
    treeCoords.push([px, py, pz, 0.8 + rnd() * 0.65]);
  }
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.4, 6);
  const crownGeo = new THREE.SphereGeometry(2.6, 8, 7);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x523B26, roughness: 0.95 }), treeCoords.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, mHedge, treeCoords.length);
  const dummy = new THREE.Object3D();
  treeCoords.forEach(([px, py, pz, sc], i) => {
    dummy.position.set(px, py + 1.6 * sc, pz);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(px, py + 4.8 * sc, pz);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);
  });
  group.add(trunkInst, crownInst);

  // ==========================================================================
  // 9. 12 KM BOUNDARY RING & 36 CIVIC GEODETIC BOUNDARY STONES (M-01 to M-36)
  // ==========================================================================
  const RING_R = 240; // 6 km radius = 12 km diameter at 40 units/km
  const ringPts = [];
  for (let i = 0; i <= 360; i++) {
    const a = (i * Math.PI) / 180;
    const rx = Math.sin(a) * RING_R, rz = -Math.cos(a) * RING_R;
    ringPts.push(new THREE.Vector3(rx, Math.max(rawTerrainY(rx, rz), 0.2) + 0.7, rz));
  }
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color: GOLD })));
  const ringBand = new THREE.Mesh(
    new THREE.RingGeometry(RING_R - 1.8, RING_R + 1.8, 256),
    new THREE.MeshBasicMaterial({ color: NAVY, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
  );
  ringBand.rotation.x = -Math.PI / 2;
  ringBand.position.y = 0.45;
  group.add(ringBand);

  const ringDry = (deg) => {
    const a = (deg * Math.PI) / 180;
    const x = Math.sin(a) * RING_R, z = -Math.cos(a) * RING_R;
    return !inElbe(x, z) && !inCanal(x, z) && rawTerrainY(x, z) > 0.8;
  };
  const ringStones = [];
  for (let k = 0; k < 36; k++) {
    const baseDeg = k * 10;
    let deg = baseDeg, witness = false;
    if (!ringDry(baseDeg)) {
      witness = true;
      for (let d = 0.5; d <= 8; d += 0.5) {
        if (ringDry((baseDeg + d) % 360)) { deg = (baseDeg + d) % 360; break; }
        if (ringDry((baseDeg - d + 360) % 360)) { deg = (baseDeg - d + 360) % 360; break; }
      }
    }
    const a = (deg * Math.PI) / 180;
    const sx = Math.sin(a) * RING_R, sz = -Math.cos(a) * RING_R;
    const sy = Math.max(rawTerrainY(sx, sz), 1.0);
    // Classical Geodetic Obelisk Stone
    box(2.4, 1.0, 2.4, mStoneDark, sx, sy + 0.5, sz);
    cyl(0.45, 0.85, 6.2, 4, mCream, sx, sy + 4.1, sz);
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 4), mGoldBright);
    pyr.position.set(sx, sy + 7.9, sz);
    group.add(pyr);
    if (witness) {
      cyl(1.3, 1.3, 0.45, 12, mCrimson, sx, sy + 1.25, sz);
    }
    const id = 'M-' + String(k + 1).padStart(2, '0');
    if (k % 9 === 0 || witness) {
      makeLabel(group, id + (witness ? ' · WITNESS' : '') + ' · DE / EN', sx, sy + 12.5, sz, 0.52);
    }
    ringStones.push({ id, deg, witness });
  }
  group.userData.ringStones = ringStones;
  makeLabel(group, 'MAGDEBURG · IMPERIAL ADMINISTRATIVE CAPITAL · 52.177° N, 11.668° E · 12 KM CIRCLE · 36 STONES', 0, 78, -165, 1.25);

  // ==========================================================================
  // 10. BIDIRECTIONAL IN-VR WORLD PORTALS (Keep Josh inside VR)
  // ==========================================================================
  const addPortal = (p) => { group.add(p.group); portals.push(p.hitMesh); };
  // Ottonian Forum North Rim (facing South toward Forum & Cathedral): Danubia, Rhenania, Nordia, Scandia
  const fRimY = forumY + 0.7;
  addPortal(makeVrPortal('danubia',  'Danubia',      'European Federal Capital · 606 km SE',  forumX - 21, fRimY, forumZ - 20, faceTo(forumX - 21, forumZ - 20, forumX, forumZ)));
  addPortal(makeVrPortal('tristate', 'Rhenania',     'Tristate Capital · 462 km W',           forumX - 7,  fRimY, forumZ - 20, faceTo(forumX - 7,  forumZ - 20, forumX, forumZ)));
  addPortal(makeVrPortal('nordia',   'Nordia',       'Øresund · 440 km N',                    forumX + 7,  fRimY, forumZ - 20, faceTo(forumX + 7,  forumZ - 20, forumX, forumZ)));
  addPortal(makeVrPortal('scandia',  'Scandia',      'Svinesund · 776 km N',                  forumX + 21, fRimY, forumZ - 20, faceTo(forumX + 21, forumZ - 20, forumX, forumZ)));
  // HSR Terminal Forecourt (facing East toward the city): Albion, Fowling Pond, Unified World Map
  addPortal(makeVrPortal('albion',   'Albion',       'UK Federal Capital · 886 km W',         hsrX + 34, hsrY + 0.5, hsrZ - 16, faceTo(hsrX + 34, hsrZ - 16, hsrX + 60, hsrZ)));
  addPortal(makeVrPortal('fowling',  'Fowling Pond', 'Raynham 1600 VR',                       hsrX + 34, hsrY + 0.5, hsrZ,      faceTo(hsrX + 34, hsrZ,      hsrX + 60, hsrZ)));
  addPortal(makeVrPortal('world',    'World Map',    'All Builds · Unified World Map',        hsrX + 34, hsrY + 0.5, hsrZ + 16, faceTo(hsrX + 34, hsrZ + 16, hsrX + 60, hsrZ)));

  // ==========================================================================
  // 11. CLEAN PULLED-BACK CAMERA VIEWS & WALKABLE WEBXR SPOTS
  // ==========================================================================
  const views = {
    'm-overview':    { p: [205, 138, 175], t: [-15, 12, -18] },
    'magdeburg':     { p: [205, 138, 175], t: [-15, 12, -18] },
    'm-aqueduct':    { p: [115, 58, -48],  t: [aqElbeX, 14, aqZ] },
    'm-cathedral':   { p: [-18, 28, -4],   t: [cathX, 24, cathZ - 8] },
    'm-chancellery': { p: [72, 34, -22],   t: [chanX, 22, chanZ] },
    'm-hsr':         { p: [-56, 26, 28],   t: [hsrX, 14, hsrZ] },
    'm-ring':        { p: [0, 390, 460],   t: [0, 0, -10] },
  };

  const xrSpots = [
    () => ({ x: forumX, z: forumZ - 14, y: fRimY, face: [cathX, cathZ], banner: 'MAGDEBURG · OTTONIAN FORUM & IMPERIAL CATHEDRAL' }),
    () => ({ x: brMid, z: brZ, y: 5.5, face: [chanX, chanZ], banner: 'MAGDEBURG · TRIUMPHAL BRIDGE & FEDERAL CHANCELLERY' }),
    () => ({ x: aqElbeX - 42, z: aqZ + 11.2, y: 11.8, face: [aqElbeX + 20, aqZ], banner: 'MAGDEBURG · WASSERSTRASSENKREUZ AQUEDUCT' }),
    () => ({ x: hsrX + 28, z: hsrZ, y: hsrY + 0.5, face: [hsrX, hsrZ], banner: 'MAGDEBURG · GRAND CENTRAL HSR TERMINAL' }),
    () => ({ x: gX - 18, z: gZ, y: gY + 0.4, face: [gX, gZ], banner: 'MAGDEBURG · EAST ELBE FORMAL GARDENS' }),
  ];

  return { group, groundMeshes, portals, xrSpots, views, groundAt };
}
