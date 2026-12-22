import * as THREE from 'three';
import { createPbrLibrary, enablePbrShadows, createOrganicConiferGeometry, createOrganicBroadleafGeometry, createTreeMaterials, buildClassicalTownBlock } from './pbr-realism.js?v=real1';
// Scandia — Norway–Sweden Peninsula Administrative Capital at Svinesund / Iddefjord (59.0975° N, 11.2706° E).
// Restored from the original Svinesund Nordic capital build; Nordia now stands at the Øresund chokepoint.
import { makeVrPortal } from './danubia.js?v=danubia4';
import { GeoBatch, BuildingBatch, trs, hipRoofGeo, surfaceMaterial, facadeMaterial, roofMaterial, blobShadows, placeTreesLOD, LIGHT_DETAIL, addMacroVariation, surfaceTexture } from './realism-round2.js?v=realpub2';
import { buildOuterLand } from './realism-round2.js?v=realpub2';

export const SCANDIA_CENTER = { lat: 59.0975, lon: 11.2706, name: 'Svinesund / Iddefjord · Norway–Sweden' };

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

export async function buildScandia(waterMat, renderer) {
  const pbr = createPbrLibrary(renderer);
  waterMat = pbr.water;
  const group = new THREE.Group();
  group.name = 'scandia';
  const groundMeshes = [];
  const portals = [];

  // Shared Classical Nordic Baroque Materials (ZERO modern steel-and-glass)
  const mGranite = pbr.nordicGranite;
  const mGraniteDark = pbr.stoneDark;
  const mLimestone = pbr.cream;
  const mCreamPalace = pbr.facadePalace;
  const mCopper = pbr.roofCopper;
  const mSlate = pbr.roofSlate;
  const mGold = pbr.gold;
  const mCrimson = pbr.crimson;
  const mLawn = pbr.grass;
  const mForest = pbr.hedge;
  const mPaving = pbr.pavePlaza;
  const mWindow = pbr.windowGlass;
  const mWaterPool = pbr.water;

  // Terrain height function for Svinesund / Iddefjord (centered at 0,0)
  // Fjord channel runs E-W around z in [-20, +20], widening to Singlefjord on the west (x < -55) and bending SE into Iddefjord (x > 65)
  function fjordCenterZ(x) {
    if (x > 55) return (x - 55) * 0.55;
    if (x < -60) return (x + 60) * -0.15;
    return Math.sin(x * 0.025) * 3.5;
  }
  function fjordHalfW(x) {
    if (x < -65) return 24 + (-65 - x) * 0.32;
    if (x > 75) return 20 + (x - 75) * 0.12;
    return 18 + Math.abs(x) * 0.04;
  }

  function rawTerrainY(x, z) {
    // Check Twin Royal Bridges walkable decks first (x around -16 or +16, z in [-26, 26])
    if (Math.abs(z) <= 26 && (Math.abs(x + 16) <= 4.6 || Math.abs(x - 16) <= 4.6)) {
      const arch = Math.cos((z / 26) * (Math.PI * 0.5)) * 1.4;
      return 9.2 + arch;
    }
    // Check Formal Terraced Gardens on North Bluff (x in [-24, 24], z in [-76, -20])
    if (Math.abs(x) <= 26 && z >= -76 && z <= -19) {
      if (z <= -58) return 14.0;
      if (z <= -42) return 9.4;
      if (z <= -28) return 4.8;
      return 1.5;
    }
    // North Bluff Parliament Esplanade (Norway / Ostfold)
    if (Math.abs(x) <= 68 && z >= -145 && z <= -74) return 14.0;
    // South Bluff High Court Esplanade (Sweden / Vastra Gotaland)
    if (Math.abs(x) <= 62 && z >= 25 && z <= 118) {
      if (z < 36) return 1.5 + ((z - 25) / 11) * 10.5;
      return 12.0;
    }
    // East Fredriksten Star Fortress Bluff
    const dFort = Math.hypot(x - 135, z + 42);
    if (dFort < 34) return 22.0;
    if (dFort < 52) return 12.0 + ((52 - dFort) / 18) * 10.0;

    // West Maritime Admiralty Quay
    if (x >= -135 && x <= -78 && z >= 18 && z <= 58) return 4.0;

    // Natural fjord cliffs & rolling Nordic pine hills
    const cz = fjordCenterZ(x);
    const hw = fjordHalfW(x);
    const dist = Math.abs(z - cz);
    if (dist < hw - 2) return -4.5;
    const t = Math.min(1, (dist - (hw - 2)) / 24);
    const cliff = -4.5 + t * t * (3 - 2 * t) * 18.5;
    const hills = Math.sin(x * 0.022) * Math.cos(z * 0.024) * 4.5 + Math.sin(x * 0.055 + z * 0.04) * 1.8;
    return Math.max(-4.5, cliff + Math.max(0, t - 0.15) * hills);
  }

  function groundAt(x, z) {
    return Math.max(0.2, rawTerrainY(x, z));
  }

  // 1. Sculpted Terrain Mesh (480 × 480 units)
  const SIZE = 520, SEG = 128;
  const tGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  tGeo.rotateX(-Math.PI / 2);
  const pos = tGeo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const cRock = new THREE.Color(0x8a877c);
  const cGrass = new THREE.Color(0x6f8449);
  const cForest = new THREE.Color(0x6d7f48); // round 2: lit forest floor (was 0x2a4530, nearly black)
  const cSand = new THREE.Color(0xb8af9c);
  const cTmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vz = pos.getZ(i);
    // Keep bridge slots out of terrain mesh so water flows cleanly beneath the arches
    const cz = fjordCenterZ(vx), hw = fjordHalfW(vx);
    let vy = rawTerrainY(vx, vz);
    if (Math.abs(vz) <= 25 && (Math.abs(vx + 16) <= 5.5 || Math.abs(vx - 16) <= 5.5) && Math.abs(vz - cz) < hw) {
      vy = -4.5;
    }
    pos.setY(i, vy);
    if (vy < 0.6) cTmp.copy(cSand);
    else if (vy < 5.5) cTmp.copy(cRock).lerp(cGrass, (vy - 0.6) / 5);
    else if (vy < 14.5) cTmp.copy(cGrass).lerp(cForest, (vy - 5.5) / 9);
    else cTmp.copy(cForest).lerp(cRock, Math.min(0.45, (vy - 14.5) / 14));
    col[i * 3] = cTmp.r; col[i * 3 + 1] = cTmp.g; col[i * 3 + 2] = cTmp.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  tGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ normalMap: pbr.grassTerrainNrm, // round 2: grass albedo map was very dark and turned the forest floor near black; normal map keeps the grain
    normalScale: new THREE.Vector2(0.45, 0.45), vertexColors: true, roughness: 0.94 }));
  addMacroVariation(terrainMesh.material, { macro: 0.14, macroScale: 0.02, detail: surfaceTexture('forest'), detailScale: 0.06, detailMix: 0.22 });
  terrainMesh.receiveShadow = false;
  group.add(terrainMesh);
  groundMeshes.push(terrainMesh);
  // edges fix: carry the fjord hills on past the square rim to the horizon (same height + colour rules)
  {
    const outer = buildOuterLand({
      x0: -SIZE / 2, x1: SIZE / 2, z0: -SIZE / 2, z1: SIZE / 2,
      heightAt: (x, z) => rawTerrainY(x, z),
      colorAt: (x, z, vy, c) => {
        if (vy < 0.6) c.copy(cSand);
        else if (vy < 5.5) c.copy(cRock).lerp(cGrass, (vy - 0.6) / 5);
        else if (vy < 14.5) c.copy(cGrass).lerp(cForest, (vy - 5.5) / 9);
        else c.copy(cForest).lerp(cRock, Math.min(0.45, (vy - 14.5) / 14));
      },
      uvAt: (x, z) => [x / SIZE + 0.5, -z / SIZE + 0.5],
      material: terrainMesh.material,
    });
    group.add(outer);
  }

  // 2. Deep-Water Svinesund / Iddefjord / Singlefjord Surface
  const fjordWater = new THREE.Mesh(new THREE.PlaneGeometry(80000, 80000), waterMat /* edges fix: water to the horizon */);
  fjordWater.rotation.x = -Math.PI / 2;
  fjordWater.position.y = 0.0;
  group.add(fjordWater);

  // Helper: Add a Classical Baroque Building Wing / Pavilion with Columns & Copper Roof
  function addColumnRow(x0, z0, x1, z1, yBase, h, count, r = 0.55) {
    const cGeo = new THREE.CylinderGeometry(r * 0.88, r, h, 10);
    const capGeo = new THREE.BoxGeometry(r * 2.6, 0.55, r * 2.6);
    for (let i = 0; i < count; i++) {
      const f = count === 1 ? 0.5 : i / (count - 1);
      const cx = x0 + (x1 - x0) * f, cz = z0 + (z1 - z0) * f;
      const colM = new THREE.Mesh(cGeo, mCreamPalace);
      colM.position.set(cx, yBase + h / 2, cz);
      group.add(colM);
      const cap = new THREE.Mesh(capGeo, mLimestone);
      cap.position.set(cx, yBase + h + 0.25, cz);
      group.add(cap);
    }
  }

  function addCopperDome(cx, cy, cz, radius, height) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.94, radius, height * 0.48, 20), mLimestone);
    drum.position.set(cx, cy + height * 0.24, cz);
    group.add(drum);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.94, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mCopper);
    dome.scale.set(1, height / (radius * 1.15), 1);
    dome.position.set(cx, cy + height * 0.46, cz);
    group.add(dome);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.2, radius * 0.24, height * 0.32, 12), mCreamPalace);
    lantern.position.set(cx, cy + height * 1.24, cz);
    group.add(lantern);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.22, height * 0.38, 12), mGold);
    spire.position.set(cx, cy + height * 1.56, cz);
    group.add(spire);
  }

  function addMansard(cx, cy, cz, w, d, h, mat = mCopper) {
    const geo = new THREE.CylinderGeometry(0.72, 1.0, h, 4);
    geo.rotateY(Math.PI / 4);
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(w / Math.SQRT2, 1, d / Math.SQRT2);
    m.position.set(cx, cy + h / 2, cz);
    group.add(m);
  }

  function addWindows(cx, yBase, cz, w, d, rows, cols, faceZ = true) {
    const wGeo = new THREE.BoxGeometry(faceZ ? 1.5 : 0.2, 2.6, faceZ ? 0.2 : 1.5);
    for (let r = 0; r < rows; r++) {
      const wy = yBase + 3.2 + r * 4.2;
      for (let c = 0; c < cols; c++) {
        const f = cols === 1 ? 0 : (c / (cols - 1) - 0.5);
        const wm = new THREE.Mesh(wGeo, mWindow);
        if (faceZ) wm.position.set(cx + f * (w - 4), wy, cz + d / 2 + 0.08);
        else wm.position.set(cx + w / 2 + 0.08, wy, cz + f * (d - 4));
        group.add(wm);
      }
    }
  }

  // 3. NORDIC PARLIAMENT PALACE (North Bluff — Norway / Ostfold, y = 14)
  const pY = 14.0, pZ = -104;
  // Grand paved Cour d'Honneur plaza
  const plazaN = new THREE.Mesh(new THREE.BoxGeometry(118, 0.8, 66), mPaving);
  plazaN.position.set(0, pY - 0.35, pZ + 10);
  group.add(plazaN);
  groundMeshes.push(plazaN);

  // Rusticated granite plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(76, 3.2, 24), mGranite);
  plinth.position.set(0, pY + 1.6, pZ);
  group.add(plinth);
  // Central Corps-de-Logis
  const corps = new THREE.Mesh(new THREE.BoxGeometry(72, 14.5, 21), mCreamPalace);
  corps.position.set(0, pY + 3.2 + 7.25, pZ);
  group.add(corps);
  addMansard(0, pY + 17.7, pZ, 73, 22, 4.6, mCopper);
  addCopperDome(0, pY + 21.8, pZ, 9.2, 12.5);
  addWindows(0, pY + 3.2, pZ, 64, 21, 3, 13, true);

  // Grand Octastyle Corinthian Portico facing South toward Svinesund Fjord
  const portPlinth = new THREE.Mesh(new THREE.BoxGeometry(24, 3.2, 7.5), mGranite);
  portPlinth.position.set(0, pY + 1.6, pZ + 13.5);
  group.add(portPlinth);
  addColumnRow(-10.5, pZ + 16.2, 10.5, pZ + 16.2, pY + 3.2, 12.5, 8, 0.62);
  const entab = new THREE.Mesh(new THREE.BoxGeometry(24.5, 2.2, 7.8), mLimestone);
  entab.position.set(0, pY + 16.8, pZ + 13.5);
  group.add(entab);
  // Classical triangular pediment
  const pedGeo = new THREE.ConeGeometry(13.8, 4.2, 3);
  pedGeo.rotateY(Math.PI / 6);
  const ped = new THREE.Mesh(pedGeo, mLimestone);
  ped.scale.set(1.05, 1, 0.25);
  ped.position.set(0, pY + 19.6, pZ + 16.0);
  group.add(ped);
  // Gold frieze accent
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.45, 0.4), mGold);
  frieze.position.set(0, pY + 16.4, pZ + 17.45);
  group.add(frieze);

  // Symmetrical East & West Palace Courtyard Wings (Drottningholm / Versailles framing)
  for (const sx of [-1, 1]) {
    const wx = sx * 42;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(16, 12.5, 36), mLimestone);
    wing.position.set(wx, pY + 6.25, pZ + 18);
    group.add(wing);
    addMansard(wx, pY + 12.5, pZ + 18, 17, 37, 3.8, mCopper);
    // End pavilion copper domes
    addCopperDome(wx, pY + 16.0, pZ + 33, 4.2, 5.2);
    // Inner colonnade along courtyard
    addColumnRow(wx - sx * 8.6, pZ + 5, wx - sx * 8.6, pZ + 31, pY + 0.5, 8.8, 7, 0.42);
  }
  makeLabel(group, 'SCANDIA PARLIAMENT PALACE · NORWAY BANK', 0, pY + 41, pZ, 1.35);

  // 4. FORMAL TERRACED GARDENS DESCENDING TO SVINESUND FJORD (z = -74 .. -20)
  const terraces = [
    { z: -66, d: 16, w: 56, y: 14.0 },
    { z: -50, d: 16, w: 52, y: 9.4 },
    { z: -35, d: 14, w: 48, y: 4.8 },
    { z: -23, d: 10, w: 68, y: 1.5 }, // Fjord Royal Quay
  ];
  for (const t of terraces) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.y + 3, t.d), mLimestone);
    slab.position.set(0, (t.y - 3) / 2, t.z);
    group.add(slab);
    const topDeck = new THREE.Mesh(new THREE.BoxGeometry(t.w - 0.6, 0.35, t.d - 0.6), mPaving);
    topDeck.position.set(0, t.y + 0.05, t.z);
    group.add(topDeck);
    groundMeshes.push(topDeck);
    // Balustrade along south edge
    for (const sx of [-1, 1]) {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(t.w * 0.36, 1.15, 0.55), mCreamPalace);
      bal.position.set(sx * (t.w * 0.30), t.y + 0.65, t.z + t.d / 2 - 0.45);
      group.add(bal);
    }
    // Formal emerald parterre lawns & reflecting basin on upper terraces
    if (t.y > 2) {
      for (const sx of [-1, 1]) {
        const lawn = new THREE.Mesh(new THREE.BoxGeometry(t.w * 0.28, 0.22, t.d * 0.62), mLawn);
        lawn.position.set(sx * (t.w * 0.28), t.y + 0.26, t.z);
        group.add(lawn);
      }
      const pool = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.25, t.d * 0.55), mWaterPool);
      pool.position.set(0, t.y + 0.24, t.z);
      group.add(pool);
    }
  }
  // Grand descending stone ramps/stairs between terraces
  const stairRuns = [
    { z0: -58, y0: 14.0, z1: -50, y1: 9.4 },
    { z0: -42, y0: 9.4, z1: -35, y1: 4.8 },
    { z0: -28, y0: 4.8, z1: -22, y1: 1.5 },
  ];
  for (const sr of stairRuns) {
    const steps = 8;
    for (let s = 0; s < steps; s++) {
      const f = s / steps;
      const st = new THREE.Mesh(new THREE.BoxGeometry(10, 0.65, 1.1), mLimestone);
      st.position.set(0, sr.y0 + (sr.y1 - sr.y0) * f, sr.z0 + (sr.z1 - sr.z0) * f);
      group.add(st);
    }
  }

  // 5. TWIN CLASSICAL STONE-ARCH ROYAL BRIDGES ACROSS SVINESUND (x = -16 and x = +16)
  for (const bx of [-16, 16]) {
    // Walkable bridge deck spanning Norway (z=-26) to Sweden (z=+26)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.1, 54), mPaving);
    deck.position.set(bx, 9.6, 0);
    group.add(deck);
    groundMeshes.push(deck);
    // Stone parapets + gilded bronze lamps
    for (const sx of [-1, 1]) {
      const para = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.35, 54), mLimestone);
      para.position.set(bx + sx * 3.9, 10.75, 0);
      group.add(para);
      for (let lz = -20; lz <= 20; lz += 10) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 3.2, 8), mGraniteDark);
        post.position.set(bx + sx * 3.9, 12.8, lz);
        group.add(post);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), mWindow);
        globe.position.set(bx + sx * 3.9, 14.5, lz);
        group.add(globe);
      }
    }
    // 4 Monumental granite arch piers standing in the Svinesund fjord
    for (const pz of [-18, -6, 6, 18]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(9.0, 14.5, 3.2), mGranite);
      pier.position.set(bx, 2.2, pz);
      group.add(pier);
    }
    // Classical stone arch spandrels between piers
    for (const az of [-12, 0, 12]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(5.6, 1.15, 8, 16, Math.PI), mLimestone);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(bx - 3.2, 4.2, az);
      group.add(arch);
      const archR = arch.clone();
      archR.position.x = bx + 3.2;
      group.add(archR);
    }
    // Central Norway–Sweden Border Triumphal Obelisk Piers (z = 0)
    for (const sx of [-1, 1]) {
      const ob = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.2, 1.4), mGranite);
      ob.position.set(bx + sx * 4.1, 13.0, 0);
      group.add(ob);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.6, 4), mGold);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(bx + sx * 4.1, 16.9, 0);
      group.add(cap);
    }
  }
  makeLabel(group, 'TWIN ROYAL BRIDGES · NORWAY / SWEDEN', 0, 21, 0, 1.15);

  // 6. SOUTH BANK: NORDIC HIGH COURT PALACE (Sweden / Vastra Gotaland, z = +76, y = 12)
  const cY = 12.0, cZ = 78;
  const plazaS = new THREE.Mesh(new THREE.BoxGeometry(98, 0.8, 56), mPaving);
  plazaS.position.set(0, cY - 0.35, cZ - 6);
  group.add(plazaS);
  groundMeshes.push(plazaS);
  const courtMain = new THREE.Mesh(new THREE.BoxGeometry(52, 12.5, 22), mCreamPalace);
  courtMain.position.set(0, cY + 6.25, cZ);
  group.add(courtMain);
  addMansard(0, cY + 12.5, cZ, 53, 23, 3.6, mCopper);
  addCopperDome(0, cY + 15.8, cZ, 6.8, 8.8);
  addColumnRow(-12, cZ - 12.6, 12, cZ - 12.6, cY + 0.4, 11.2, 6, 0.56);
  const cEnt = new THREE.Mesh(new THREE.BoxGeometry(27, 2.0, 4.2), mLimestone);
  cEnt.position.set(0, cY + 12.4, cZ - 12.2);
  group.add(cEnt);
  makeLabel(group, 'SCANDIA HIGH COURT (SWEDEN BANK)', 0, cY + 30, cZ, 1.15);

  // 7. EAST BLUFF: FREDRIKSTEN-INSPIRED STAR FORTRESS (x = +135, z = -42, y = 22)
  const fX = 135, fZ = -42, fY = 22.0;
  const starPts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const rad = i % 2 === 0 ? 31 : 17;
    starPts.push(new THREE.Vector2(Math.cos(a) * rad, Math.sin(a) * rad));
  }
  const starShape = new THREE.Shape(starPts);
  const fortGeo = new THREE.ExtrudeGeometry(starShape, { depth: 7.5, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.8, bevelSegments: 2 });
  fortGeo.rotateX(-Math.PI / 2);
  const fortWall = new THREE.Mesh(fortGeo, mGranite);
  fortWall.position.set(fX, fY - 1.5, fZ);
  group.add(fortWall);
  groundMeshes.push(fortWall);
  // Central Citadel Keep & Copper Spire
  const keep = new THREE.Mesh(new THREE.BoxGeometry(16, 10, 12), mLimestone);
  keep.position.set(fX, fY + 11.0, fZ);
  group.add(keep);
  addMansard(fX, fY + 16.0, fZ, 17, 13, 3.2, mSlate);
  const clockT = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 9, 8), mCreamPalace);
  clockT.position.set(fX, fY + 21, fZ);
  group.add(clockT);
  const clockCap = new THREE.Mesh(new THREE.ConeGeometry(2.9, 5.2, 8), mCopper);
  clockCap.position.set(fX, fY + 28, fZ);
  group.add(clockCap);
  makeLabel(group, 'FREDRIKSTEN STAR-FORTRESS BLUFF', fX, fY + 36, fZ, 1.15, 'rgba(158,27,50,0.9)');

  // 8. WEST MARITIME ADMIRALTY & LIGHTHOUSE (x = -106, z = +36, y = 4)
  const aX = -106, aZ = 36, aY = 4.0;
  const adm = new THREE.Mesh(new THREE.BoxGeometry(28, 9.5, 16), mLimestone);
  adm.position.set(aX, aY + 4.75, aZ);
  group.add(adm);
  addMansard(aX, aY + 9.5, aZ, 29, 17, 3.0, mCopper);
  // Classical Granite Lighthouse
  const lh = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.7, 19, 14), mCreamPalace);
  lh.position.set(aX - 18, aY + 9.5, aZ - 10);
  group.add(lh);
  const lhBeacon = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 10), mWindow);
  lhBeacon.position.set(aX - 18, aY + 20.0, aZ - 10);
  group.add(lhBeacon);
  const lhCap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.6, 12), mCrimson);
  lhCap.position.set(aX - 18, aY + 22.0, aZ - 10);
  group.add(lhCap);
  makeLabel(group, 'ROYAL MARITIME ADMIRALTY · SINGLEFJORD', aX, aY + 24, aZ, 1.05);

  // 9. CIVIC TRILINGUAL BOUNDARY STONE OBELISKS (walkable close-up monuments)
  function addBoundaryObelisk(x, z, labelTxt) {
    const y = groundAt(x, z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 2.6), mGraniteDark);
    base.position.set(x, y + 0.45, z);
    group.add(base);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 4.4, 4), mGranite);
    shaft.rotation.y = Math.PI / 4;
    shaft.position.set(x, y + 3.1, z);
    group.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 4), mGold);
    tip.rotation.y = Math.PI / 4;
    tip.position.set(x, y + 5.75, z);
    group.add(tip);
    if (labelTxt) makeLabel(group, labelTxt, x, y + 7.4, z, 0.65);
  }
  addBoundaryObelisk(-28, -76, 'NORDIC FEDERAL DISTRICT · EN / NO / SV');
  addBoundaryObelisk(28, -76, 'NORDISK FØDERALT DISTRIKT · EN / NO / SV');
  addBoundaryObelisk(-24, 42, 'NORDISKA FEDERALA DISTRIKTET · EN / NO / SV');

  // 9b. CIRCULAR DISTRICT BOUNDARY — 10 km diameter (5 km radius) ring with 32 trilingual stones N-01..N-32
  // Scene scale: 40 units = 1 km, so the 5 km radius circle is 200 units from the Svinesund center.
  const RING_R = 200, STEP_DEG = 11.25, MIN_SEP_DEG = 1.4;
  const ringDry = (deg) => {
    const a = deg * Math.PI / 180;
    return rawTerrainY(Math.sin(a) * RING_R, -Math.cos(a) * RING_R) >= 1.4;
  };
  const ringStones = [];
  const placedDeg = [];
  const sepOk = (d) => placedDeg.every((p) => Math.abs(((d - p + 540) % 360) - 180) >= MIN_SEP_DEG);
  for (let k = 0; k < 32; k++) {
    const b = k * STEP_DEG;
    if (ringDry(b)) { ringStones.push({ k, deg: b, witness: false }); placedDeg.push(b); }
    else ringStones.push({ k, deg: null, witness: true });
  }
  for (const s of ringStones) {
    if (!s.witness) continue;
    const b = s.k * STEP_DEG;
    for (let i = 1; i < 4000; i++) {
      const d = i * 0.05;
      const c1 = (b - d + 360) % 360, c2 = (b + d) % 360;
      if (ringDry(c1) && sepOk(c1)) { s.deg = c1; break; }
      if (ringDry(c2) && sepOk(c2)) { s.deg = c2; break; }
    }
    if (s.deg === null) s.deg = b;
    placedDeg.push(s.deg);
  }
  // Boundary ring: gold line on land, faint across the fjord water
  const ringPts = [];
  for (let i = 0; i <= 360; i++) {
    const a = i * Math.PI / 180, x = Math.sin(a) * RING_R, z = -Math.cos(a) * RING_R;
    ringPts.push(new THREE.Vector3(x, Math.max(rawTerrainY(x, z), 0) + 0.6, z));
  }
  const ringLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color: 0xC59B27 }));
  group.add(ringLine);
  const ringBand = new THREE.Mesh(new THREE.RingGeometry(RING_R - 1.6, RING_R + 1.6, 256), new THREE.MeshBasicMaterial({ color: 0x13294B, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  ringBand.rotation.x = -Math.PI / 2;
  ringBand.position.y = 0.35;
  group.add(ringBand);
  let ringWitness = 0;
  for (const s of ringStones) {
    const a = s.deg * Math.PI / 180, x = Math.sin(a) * RING_R, z = -Math.cos(a) * RING_R;
    const id = 'S-' + String(s.k + 1).padStart(2, '0');
    const cardinal = s.k % 8 === 0;
    let lbl = null;
    if (cardinal || s.witness || s.k % 4 === 0) lbl = id + (s.witness ? ' · WITNESS' : '') + ' · EN / NO / SV';
    if (s.witness) ringWitness++;
    addBoundaryObelisk(x, z, lbl);
    if (s.witness) {
      const y = groundAt(x, z);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.35, 16), mCrimson);
      band.position.set(x, y + 0.95, z);
      group.add(band);
    }
  }
  makeLabel(group, 'SCANDIA · NORWAY–SWEDEN PENINSULA ADMINISTRATIVE CAPITAL · SVINESUND / IDDEFJORD · 59.0975° N, 11.2706° E · 10 KM CIRCLE · 32 STONES', 0, 62, -150, 1.25);
  group.userData.ringStones = ringStones.map((s) => ({ id: 'S-' + String(s.k + 1).padStart(2, '0'), deg: s.deg, witness: s.witness }));

  // 9B. NORWEGIAN–SWEDISH WATERFRONT & HILLSIDE NEOCLASSICAL TOWN QUARTERS
  const r2Before = group.children.length;
  const townZones = [];
  const r2Blocks = [];
  const placeScandiaBlock = (cx, cz, w, d, h, ry = 0, idx = 1) => {
    const y0 = rawTerrainY(cx, cz);
    const yMin = Math.min(
      y0,
      rawTerrainY(cx - w * 0.45, cz - d * 0.45),
      rawTerrainY(cx + w * 0.45, cz + d * 0.45),
      rawTerrainY(cx - w * 0.45, cz + d * 0.45),
      rawTerrainY(cx + w * 0.45, cz - d * 0.45)
    );
    if (yMin < 3.0) return;
    if (Math.hypot(cx - fX, cz - fZ) < 42) return;
    const hHash = Math.abs(Math.sin(cx * 11.73 + cz * 41.29 + idx) * 43758.5453) % 1;
    const roofs = [pbr.roofSlate, pbr.roofTerracotta, pbr.roofSlate, pbr.roofCopper];
    const facs = [pbr.facadeTownhouseCream, pbr.facadeTownhouseOchre, pbr.facadeTownhouseRose, pbr.facadePalace];
    const sink = Math.max(1.8, (y0 - yMin) + 1.6);
    buildClassicalTownBlock(group, pbr, {
      x: cx, y: y0 - sink, z: cz, w, d, h: h + sink, ry,
      facadeMat: facs[Math.floor(hHash * facs.length)],
      roofMat: roofs[Math.floor((hHash * 13) % roofs.length)],
      plinthMat: pbr.nordicGranite,
      courtyard: (w >= 14 && d >= 11 && hHash > 0.55),
      dormers: true,
      seed: idx * 1.37 + cx * 0.19
    });
    townZones.push([cx, cz, Math.max(w, d) * 0.72 + 4]);
    r2Blocks.push([cx, cz, w, d, h, ry, y0, yMin, idx]);
  };

  // Norway Bank — West Quarter (Oslo / Karl Johans style terraced town blocks)
  let bIdx = 1;
  for (let gx = -132; gx <= -78; gx += 22) {
    for (let gz = -124; gz <= -44; gz += 19) {
      const w = 13 + ((bIdx * 3) % 4);
      const d = 10 + ((bIdx * 5) % 4);
      const h = 7.5 + ((bIdx * 7) % 5) * 1.1;
      placeScandiaBlock(gx, gz, w, d, h, 0, bIdx++);
    }
  }
  // Norway Bank — East Quarter (stepping up toward Fredriksten Star Fortress)
  for (let gx = 76; gx <= 104; gx += 22) {
    for (let gz = -124; gz <= -48; gz += 19) {
      placeScandiaBlock(gx, gz, 14, 11, 8.2 + (bIdx % 3) * 1.3, 0, bIdx++);
    }
  }
  // Parliament Flanking Chancellery / Embassy Pavilions (Norway Bank Esplanade wings)
  for (const [ex, ez] of [[-54, -108], [54, -108], [-54, -82], [54, -82]]) {
    placeScandiaBlock(ex, ez, 16, 12, 10.5, 0, bIdx++);
  }
  // Sweden Bank — East Quarter (Stockholm / Gothenburg waterfront neoclassical blocks)
  for (let gx = 72; gx <= 138; gx += 22) {
    for (let gz = 46; gz <= 116; gz += 19) {
      const w = 13 + ((bIdx * 3) % 4);
      const d = 10 + ((bIdx * 5) % 4);
      const h = 7.8 + ((bIdx * 5) % 4) * 1.2;
      placeScandiaBlock(gx, gz, w, d, h, 0, bIdx++);
    }
  }
  // Sweden Bank — West Quarter (above the Royal Maritime Admiralty)
  for (let gx = -124; gx <= -74; gx += 22) {
    for (let gz = 70; gz <= 116; gz += 19) {
      placeScandiaBlock(gx, gz, 14, 11, 8.0 + (bIdx % 3) * 1.2, 0, bIdx++);
    }
  }
  // High Court Flanking Civic Ministries (Sweden Bank Esplanade)
  for (const [ex, ez] of [[-48, 66], [48, 66], [-48, 94], [48, 94]]) {
    placeScandiaBlock(ex, ez, 15, 11, 9.6, 0, bIdx++);
  }


  // ==========================================================================
  // ROUND 2: streets, quays and round-2 facades for the town quarters
  // ==========================================================================
  {
    for (let i = r2Before; i < group.children.length; i++) group.children[i].visible = false; // round-1 town blocks kept, hidden
    const facMat = facadeMaterial({ floorH: 3.4, bayW: 3.0, palette: 'nordic' });
    const roofs = [roofMaterial(0x8a5642), roofMaterial(0x4f5459), roofMaterial(0x74503f), roofMaterial(0x5d746c)];
    const bb = new BuildingBatch();
    const rb = roofs.map(() => new GeoBatch());
    const unit = new THREE.BoxGeometry(1, 1, 1); unit.translate(0, 0.5, 0);
    const blobs = [];
    const groundBatch = new GeoBatch();
    const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
    // terrain-following patch
    const patch = (x0, x1, z0, z1, lift, step = 3) => {
      const nx = Math.max(1, Math.ceil((x1 - x0) / step)), nz = Math.max(1, Math.ceil((z1 - z0) / step));
      const pos = [], idx = [];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz;
        pos.push(x, rawTerrainY(x, z) + lift, z);
      }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const uv = [];
      for (let k = 0; k < pos.length; k += 3) uv.push(pos[k], pos[k + 2]);   // world-metre UVs so the paving texture shows
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    r2Blocks.forEach(([cx, cz, w, d, h, ry, y0, yMin, idx]) => {
      const sink = Math.max(1.8, (y0 - yMin) + 1.6);
      const base = y0 - sink;
      const H = h + sink;
      const k = idx % roofs.length;
      bb.add(unit, trs(cx, base, cz, ry, w, H, d), [w, H, d], [cx, base, cz]);
      const rh = Math.min(4.2, Math.min(w, d) * 0.34);
      rb[k].add(hipRoofGeo(w, d, rh, 0.5), trs(cx, base + H, cz, ry));
      blobs.push([cx, y0 + 0.08, cz, w + 1, d + 1, ry]);
    });
    if (!bb.empty) { const m = new THREE.Mesh(bb.build(), facMat); m.castShadow = true; m.receiveShadow = true; group.add(m); }
    rb.forEach((b, k) => { if (!b.empty) { const m = new THREE.Mesh(b.build(), roofs[k]); m.castShadow = true; m.receiveShadow = true; group.add(m); } });
    const bs = blobShadows(blobs, { spread: 1.25, opacity: 0.5 });
    if (bs) group.add(bs);

    // paved town ground + street grid through each quarter
    const quarters = [
      [-139, -71, -131, -37],   // Norway west quarter
      [69, 111, -131, -41],     // Norway east quarter
      [65, 145, 39, 123],       // Sweden east quarter
      [-131, -67, 63, 123],     // Sweden west quarter
      [-62, 62, -115, -75],     // parliament esplanade wings
      [-56, 56, 59, 101],       // high court wings
    ];
    const paveTown = surfaceMaterial('street', { tile: 3.0, macro: 0.10, macroScale: 0.015, color: 0xcfc8ba });
    const roadMat = surfaceMaterial('street', { tile: 2.4, macro: 0.08, macroScale: 0.02, color: 0x8f8a80 });
    const paveBatch = new GeoBatch(), roadBatch = new GeoBatch();
    for (const [x0, x1, z0, z1] of quarters) {
      paveBatch.add(patch(x0, x1, z0, z1, 0.45, 4));
      // streets between the block rows (blocks are spaced 22 in x, 19 in z)
      for (let gx = x0 + 11; gx < x1; gx += 22) roadBatch.add(patch(gx - 2.6, gx + 2.6, z0, z1, 0.52, 4));
      for (let gz = z0 + 9.5; gz < z1; gz += 19) roadBatch.add(patch(x0, x1, gz - 2.4, gz + 2.4, 0.53, 4));
    }
    if (!paveBatch.empty) { const m = new THREE.Mesh(paveBatch.build(), paveTown); m.receiveShadow = true; group.add(m); }
    if (!roadBatch.empty) { const m = new THREE.Mesh(roadBatch.build(), roadMat); m.receiveShadow = true; group.add(m); }

    // granite quays along both fjord banks near the town
    const quayMat = pbr.quayStone;
    const quayBatch = new GeoBatch();
    const quayTop = surfaceMaterial('paving', { tile: 3.2, macro: 0.08, macroScale: 0.02 });
    const quayTopBatch = new GeoBatch();
    for (const side of [-1, 1]) {
      for (let x = -120; x <= 120; x += 4) {
        const czf = fjordCenterZ(x), hw = fjordHalfW(x);
        const zEdge = czf + side * (hw - 1.0);
        const yTop = Math.max(rawTerrainY(x, czf + side * (hw + 6)), 1.2);
        const wall = new THREE.BoxGeometry(4.05, yTop + 4.6, 1.6);
        quayBatch.add(wall, trs(x, (yTop - 4.6) / 2, zEdge));
        quayTopBatch.add(plane, trs(x, yTop + 0.05, zEdge + side * 3.2, 0, 4.05, 1, 5.2));
      }
    }
    { const m = new THREE.Mesh(quayBatch.build(), quayMat); m.castShadow = true; m.receiveShadow = true; group.add(m); }
    { const m = new THREE.Mesh(quayTopBatch.build(), quayTop); m.receiveShadow = true; group.add(m); }
    group.userData.r2Blocks = r2Blocks.length;
  }

  // 10. INSTANCED ORGANIC NORDIC SPRUCE FORESTS FRAMING THE GRANITE CLIFFS
  const pineCoords = [];
  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 1100; i++) {
    const px = (rnd() - 0.5) * 450;
    const pz = (rnd() - 0.5) * 450;
    if (Math.abs(px) < 68 && pz > -148 && pz < 116) continue;
    if (Math.hypot(px - fX, pz - fZ) < 40) continue;
    if (px > -136 && px < -76 && pz > 14 && pz < 62) continue;
    if (townZones.some(([tx, tz, r]) => Math.hypot(px - tx, pz - tz) < r)) continue;
    const py = rawTerrainY(px, pz);
    if (py < 2.2) continue;
    pineCoords.push([px, py, pz, 0.78 + rnd() * 0.85]);
  }
  const scaSpruce = createOrganicConiferGeometry({ height: 11.6, radius: 2.8, tiers: 5, seed: 83 });
  const scaTreeMats = createTreeMaterials(renderer);
  const scaFolMat = scaTreeMats.coniferMat.clone(); scaFolMat.color.set(0xffffff);
  const trunkInst = new THREE.InstancedMesh(scaSpruce.trunkGeo, scaTreeMats.trunkMat, pineCoords.length);
  const folInst = new THREE.InstancedMesh(scaSpruce.foliageGeo, scaFolMat, pineCoords.length);
  const dummy = new THREE.Object3D();
  const fc = new THREE.Color();
  const scaPal = [0x26442d, 0x315236, 0x223b28, 0x3a5a3b];
  pineCoords.forEach(([px, py, pz, sc], i) => {
    dummy.position.set(px, py - 0.15, pz);
    dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc * (0.9 + rnd() * 0.28), sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    folInst.setMatrixAt(i, dummy.matrix);
    fc.setHex(scaPal[i % scaPal.length]);
    folInst.setColorAt(i, fc);
  });
  trunkInst.visible = false; folInst.visible = false; // round 1 spruce kept, hidden
  group.add(trunkInst, folInst);
  group.add(placeTreesLOD(pineCoords.map(([px, py, pz, sc]) => [px, py - 0.15, pz, sc]), { kind: 'conifer', focus: [0, -10], nearDist: LIGHT_DETAIL ? 420 : 800, height: 11.6, radius: 2.8 }));

  // 11. IN-VR WORLD PORTALS (All clicks keep Josh inside VR)
  const addPortal = (p) => { group.add(p.group); portals.push(p.hitMesh); };
  // Parliament plaza court (Norway bank): Danubia, Palaces, Fowling Pond
  addPortal(makeVrPortal('danubia', 'Danubia', 'European Federal Capital', -34, pY, -66, faceTo(-34, -66, 0, -66)));
  addPortal(makeVrPortal('palaces', 'Palaces', '17 Palaces & Conservatory', 34, pY, -66, faceTo(34, -66, 0, -66)));
  addPortal(makeVrPortal('fowling', 'Fowling Pond', 'Raynham 1600 VR', 0, 1.5, -21, faceTo(0, -21, 0, -35)));
  // Sweden bank court by the High Court: Nordia (Øresund), Albion, Rhenania, Unified World Map
  addPortal(makeVrPortal('nordia', 'Nordia', 'Øresund · Nordic Federal Capital', -27, cY, 44, faceTo(-27, 44, 0, 44)));
  addPortal(makeVrPortal('albion', 'Albion', 'UK Federal Capital · via Stavanger', -9, cY, 44, faceTo(-9, 44, 0, 44)));
  addPortal(makeVrPortal('tristate', 'Rhenania', 'North Sea–Baltic HSR', 9, cY, 44, faceTo(9, 44, 0, 44)));
  addPortal(makeVrPortal('world', 'World Map', 'All Builds · Unified World Map', 27, cY, 44, faceTo(27, 44, 0, 44)));
  addPortal(makeVrPortal('magdeburg', 'Magdeburg', 'Elbe–Mittelland · Imperial Capital · 776 km S', 45, cY, 44, faceTo(45, 44, 0, 44)));

  // Camera Views & Walkable WebXR Spots
  const views = {
    's-overview':   { p: [-300, 250, 330], t: [0, 0, -10] },
    'scandia':      { p: [-300, 250, 330], t: [0, 0, -10] },
    's-parliament': { p: [0, pY + 16, -38], t: [0, pY + 14, -104] },
    's-bridges':    { p: [-16, 13.5, 22], t: [0, 12, -88] },
    's-terraces':   { p: [0, 17.5, -60], t: [0, 6, 10] },
    's-fortress':   { p: [104, 34, -8], t: [135, 26, -42] },
    's-court':      { p: [0, cY + 16, 18], t: [0, cY + 12, 78] },
    's-ring':       { p: [0, 330, 430], t: [0, 0, 0] },
  };

  const xrSpots = [
    () => ({ x: 0, z: -64, y: pY, face: [0, -104], banner: 'SCANDIA · PARLIAMENT PALACE · NORWAY BANK' }),
    () => ({ x: -16, z: 18, y: 10.2, face: [0, -90], banner: 'SCANDIA · TWIN ROYAL BRIDGES · SVINESUND' }),
    () => ({ x: 0, z: -48, y: 9.4, face: [0, 0], banner: 'SCANDIA · FJORD TERRACES · NORWAY BANK' }),
    () => ({ x: 0, z: 46, y: cY, face: [0, 78], banner: 'SCANDIA HIGH COURT · SWEDEN BANK' }),
    () => ({ x: fX - 18, z: fZ + 18, y: fY, face: [0, -60], banner: 'SCANDIA · FREDRIKSTEN STAR-FORTRESS BLUFF' }),
  ];

  enablePbrShadows(group);
  terrainMesh.receiveShadow = false; // round 2: enablePbrShadows re-enabled it; tree shadows turned the forest floor near black
  terrainMesh.material.color.set(0xd8dcc4); // round 2: lift the daylight ground colour
  return { group, groundMeshes, portals, xrSpots, views, groundAt, pbr, tick: (t) => pbr.tick(t), setLightMode: (m) => pbr.setEmissiveForMode(m) };
}
