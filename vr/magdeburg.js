import * as THREE from 'three';
import { makeVrPortal } from './danubia.js?v=danubia4';
import { placePhotoTrees, buildTownhouseRows, applySatelliteGround, blobShadows, surfaceMaterial, LIGHT_DETAIL, buildOuterLand } from './realism-round2.js?v=realpub2b';
import { createPbrLibrary, createOrganicBroadleafGeometry, createTreeMaterials, createRealisticWaterMaterial } from './pbr-realism.js?v=real1';

// ============================================================================
// MAGDEBURG — NORTH-CENTRAL EUROPEAN / GERMAN IMPERIAL ADMINISTRATIVE CAPITAL
// 12 km diameter circular Imperial Capital District (113.1 km², 37.7 km ring)
// Centered on the Elbe–Mittelland Canal axis (52.177° N, 11.668° E)
// Photorealistic Procedural PBR Stone, Marble, Lit Baroque Facades & Elbe Water
// ============================================================================

const GOLD = 0xC59B27;
const NAVY = 0x13294B;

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
  return Math.abs(z + 115) < 12.5 && x > -260 && x < 260;
}

function rawTerrainY(x, z) {
  const dxElbe = Math.abs(x - elbeCenterX(z)) - elbeHalfWidth(z);
  if (dxElbe < 0) return -3.2;
  let h = 2.6;
  if (x < elbeCenterX(z) - elbeHalfWidth(z)) {
    const westDist = (elbeCenterX(z) - elbeHalfWidth(z)) - x;
    h += Math.min(2.4, westDist * 0.025);
  } else {
    const eastDist = x - (elbeCenterX(z) + elbeHalfWidth(z));
    h += Math.min(1.4, eastDist * 0.012);
  }
  const r = Math.hypot(x, z);
  if (r > 180) h += Math.sin(x * 0.018) * Math.cos(z * 0.018) * 1.6 + (r - 180) * 0.012;
  return h;
}

export async function buildMagdeburg(waterMat, renderer) {
  const group = new THREE.Group();
  group.name = 'magdeburg-world';
  const groundMeshes = [];
  const portals = [];

  // Build reusable procedural PBR material library
  const pbr = createPbrLibrary(renderer);
  const mCream = pbr.cream;
  const mSand = pbr.sandstone;
  const mStoneDark = pbr.stoneDark;
  const mQuay = pbr.quayStone;
  const mMarble = pbr.marble;
  const mGold = pbr.gold;
  const mGoldBright = pbr.goldBright;
  const mNavy = pbr.navy;
  const mCrimson = pbr.crimson;
  const mRoofSlate = pbr.roofSlate;
  const mCopper = pbr.roofCopper;
  const mGrass = pbr.grass;
  const mHedge = pbr.hedge;
  const mPave = pbr.pavePlaza;
  const mRoad = pbr.cobble;
  const mWindowDark = pbr.windowGlass;
  const mFacadePalace = pbr.facadePalace;
  // round 2: calmer river water. The shared water's finest wave bands (d4, d5) break into
  // diagonal light/dark streaks at this camera height, so drop them for Magdeburg only.
  const riverWaterMat = createRealisticWaterMaterial();
  riverWaterMat.fragmentShader = pbr.water.fragmentShader
    .replace(/vec2 d4 = .*?;/, 'vec2 d4 = vec2(0.0);')
    .replace(/vec2 d5 = .*?;/, 'vec2 d5 = vec2(0.0);');

  const box = (w, h, d, mat, x, y, z, parent = group, cast = true, recv = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    parent.add(m);
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z, parent = group, cast = true, recv = true) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    parent.add(m);
    return m;
  };
  const shadow = (mesh, cast = true, recv = true) => {
    mesh.castShadow = cast;
    mesh.receiveShadow = recv;
    return mesh;
  };

  function groundAt(x, z) {
    if (Math.abs(z + 22) < 9.5 && x > -15 && x < 75) return 5.4;
    if (Math.abs(z + 115) < 16 && x > -95 && x < 145) return 10.6;
    return Math.max(rawTerrainY(x, z), 0.2);
  }

  // ==========================================================================
  // 1. TERRAIN, REFLECTIVE ELBE RIVER & GRANITIC EMBANKMENT QUAYS
  // ==========================================================================
  const tSize = 760, tSeg = 140; // publish fix: original ground size, the skirt carries the horizon like live
  const tGeo = new THREE.PlaneGeometry(tSize, tSize, tSeg, tSeg);
  tGeo.rotateX(-Math.PI / 2);
  const pos = tGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  // Subtle tint multipliers over natural grass texture (never neon green)
  const cGrass = new THREE.Color(0x9BA489);
  const cPlains = new THREE.Color(0xA9AE92);
  const cUrban = new THREE.Color(0x9D988C);
  const cBank = new THREE.Color(0xB9AA92);
  const cBed = new THREE.Color(0x2F3F49);
  const tmpC = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vz = pos.getZ(i);
    const vy = rawTerrainY(vx, vz);
    pos.setY(i, vy);
    const r = Math.hypot(vx, vz);
    if (vy < 0) tmpC.copy(cBed);
    else if (Math.abs(vx - elbeCenterX(vz)) < elbeHalfWidth(vz) + 8) tmpC.copy(cBank);
    else if (r < 205) tmpC.copy(cUrban).lerp(cGrass, Math.max(0, (r - 120) / 85));
    else tmpC.copy(cGrass).lerp(cPlains, (Math.sin(vx * 0.025) * Math.cos(vz * 0.025) + 1) * 0.35);
    colors[i * 3] = tmpC.r; colors[i * 3 + 1] = tmpC.g; colors[i * 3 + 2] = tmpC.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({
    map: pbr.grassTerrainTex,
    normalMap: pbr.grassTerrainNrm,
    normalScale: new THREE.Vector2(0.5, 0.5),
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0
  }));
  terrain.receiveShadow = true;
  group.add(terrain);
  groundMeshes.push(terrain);
  // edges fix: carry the Elbe plain and river valley on past the square rim to the horizon
  {
    const outer = buildOuterLand({
      x0: -tSize / 2, x1: tSize / 2, z0: -tSize / 2, z1: tSize / 2,
      // the plain's slow rise with distance would become mountains far out, so hold it at its rim value
      heightAt: (x, z) => { const r = Math.hypot(x, z); if (r <= 380) return rawTerrainY(x, z); const k = 380 / r; return rawTerrainY(x * k, z * k) + Math.sin(x * 0.004) * Math.cos(z * 0.0035) * 1.2 * Math.min(1, (r - 380) / 300); },
      colorAt: (vx, vz, vy, tmpC) => {
        const r = Math.hypot(vx, vz);
        if (vy < 0) tmpC.copy(cBed);
        else if (Math.abs(vx - elbeCenterX(vz)) < elbeHalfWidth(vz) + 8) tmpC.copy(cBank);
        else if (r < 205) tmpC.copy(cUrban).lerp(cGrass, Math.max(0, (r - 120) / 85));
        else tmpC.copy(cGrass).lerp(cPlains, (Math.sin(vx * 0.025) * Math.cos(vz * 0.025) + 1) * 0.35);
      },
      uvAt: (x, z) => [x / tSize + 0.5, -z / tSize + 0.5],
      material: terrain.material,
      overlap: 14, drop: 0.35, // seam fix: lip tucked under the old rim
    });
    group.add(outer);
  }

  // Seamless distant Elbe-plain horizon skirt so the world never ends at a square edge
  const skirtGeo = new THREE.RingGeometry(365, 5200, 64);
  skirtGeo.rotateX(-Math.PI / 2);
  const skirt = new THREE.Mesh(skirtGeo, new THREE.MeshStandardMaterial({
    color: 0x667251, roughness: 0.96, metalness: 0.0
  }));
  skirt.position.y = 3.2;
  skirt.receiveShadow = true;
  skirt.visible = false; // edges fix: outer land now carries the horizon and lets the river run on
  group.add(skirt);

  // Reflective animated Elbe River water surface
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(80000, 80000), riverWaterMat /* edges fix: river to the horizon */);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = 0.08;
  waterPlane.receiveShadow = false; // round 2: shadow-map streaks on the river
  group.add(waterPlane);

  // Dressed granitic Elbe embankment quays + stone balustrade posts along the imperial corridor
  const quayPostCoords = [];
  for (let z = -175; z <= 145; z += 10) {
    const cx = elbeCenterX(z), hw = elbeHalfWidth(z);
    box(3.6, 4.4, 10.6, mQuay, cx - hw - 1.5, 1.4, z, group, true, true);
    box(3.6, 4.4, 10.6, mQuay, cx + hw + 1.5, 1.4, z, group, true, true);
    // Limestone promenade coping & low balustrade parapet
    box(0.85, 0.75, 10.6, mCream, cx - hw - 0.1, 3.85, z, group, true, true);
    box(0.85, 0.75, 10.6, mCream, cx + hw + 0.1, 3.85, z, group, true, true);
    quayPostCoords.push([cx - hw - 0.1, 4.55, z]);
    quayPostCoords.push([cx + hw + 0.1, 4.55, z]);
  }
  const postGeo = new THREE.BoxGeometry(0.65, 1.05, 0.65);
  const postInst = shadow(new THREE.InstancedMesh(postGeo, mMarble, quayPostCoords.length), true, true);
  const dummy = new THREE.Object3D();
  quayPostCoords.forEach(([x, y, z], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postInst.setMatrixAt(i, dummy.matrix);
  });
  group.add(postInst);

  // ==========================================================================
  // 2. IMPERIAL RIVERFRONT BOULEVARDS & CEREMONIAL COBBLESTONE PLAZAS
  // ==========================================================================
  const lampCoords = [];
  for (let z = -140; z <= 128; z += 12) {
    const bxW = elbeCenterX(z) - elbeHalfWidth(z) - 13;
    const byW = rawTerrainY(bxW, z);
    box(16, 0.35, 13, mRoad, bxW, byW + 0.12, z, group, false, true);
    const bxE = elbeCenterX(z) + elbeHalfWidth(z) + 12;
    const byE = rawTerrainY(bxE, z);
    box(14, 0.35, 13, mRoad, bxE, byE + 0.12, z, group, false, true);
    if (Math.abs(z) % 16 === 0) {
      lampCoords.push([bxW + 6.8, byW + 0.2, z]);
      lampCoords.push([bxE - 5.8, byE + 0.2, z]);
    }
  }
  // Grand Cross-Axis Avenue from HSR Terminal (-126, 18) to Ottonian Forum (-46, 34) and Chancellery (-52, -22)
  box(96, 0.35, 14, mPave, -86, 4.9, 18, group, false, true);
  box(14, 0.35, 132, mPave, -48, 4.9, 24, group, false, true);
  for (let lx = -114; lx <= -56; lx += 14) {
    lampCoords.push([lx, 5.05, 11.8]);
    lampCoords.push([lx, 5.05, 24.2]);
  }

  // ==========================================================================
  // 3. IMPERIAL CATHEDRAL & OTTONIAN FORUM (x = -46, z = 82)
  // ==========================================================================
  const cathX = -46, cathZ = 82, cathY = rawTerrainY(cathX, cathZ);
  const cathGroup = new THREE.Group();
  cathGroup.position.set(cathX, cathY, cathZ);
  group.add(cathGroup);

  box(44, 2.2, 74, mStoneDark, 0, 1.1, 0, cathGroup);
  box(40, 0.8, 70, mMarble, 0, 2.5, 0, cathGroup);

  // Main Nave & Clerestory in weathered ashlar limestone
  box(24, 22, 54, mCream, 0, 13.8, 4, cathGroup);
  box(32, 11, 48, mSand, 0, 8.2, 4, cathGroup);
  // Clerestory lancet windows along both flanks
  for (let wz = -14; wz <= 22; wz += 6) {
    box(0.5, 5.8, 2.2, mWindowDark, -12.1, 18.2, wz, cathGroup, false, false);
    box(0.5, 5.8, 2.2, mWindowDark, 12.1, 18.2, wz, cathGroup, false, false);
  }
  const naveRoof = shadow(new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 54, 3), mRoofSlate));
  naveRoof.rotation.x = Math.PI / 2;
  naveRoof.scale.set(1.05, 1, 0.72);
  naveRoof.position.set(0, 28.5, 4);
  cathGroup.add(naveRoof);
  box(0.9, 1.2, 54, mGold, 0, 34.4, 4, cathGroup);

  // Transept & Crossing Lantern
  box(42, 21, 14, mCream, 0, 13.4, 6, cathGroup);
  cyl(5.2, 5.6, 10, 12, mSand, 0, 28, 6, cathGroup);
  const crossDome = shadow(new THREE.Mesh(new THREE.SphereGeometry(5.2, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), mGold));
  crossDome.position.set(0, 33, 6);
  cathGroup.add(crossDome);
  cyl(0.3, 0.5, 6.5, 8, mGoldBright, 0, 40.5, 6, cathGroup);

  // Choir Apse
  cyl(11, 11.5, 20, 16, mSand, 0, 12.8, 31, cathGroup);
  const apseRoof = shadow(new THREE.Mesh(new THREE.ConeGeometry(11.5, 8.5, 16), mRoofSlate));
  apseRoof.position.set(0, 27, 31);
  cathGroup.add(apseRoof);

  // Iconic Twin West-Front Towers
  for (const sx of [-11.5, 11.5]) {
    box(9.5, 38, 9.5, mCream, sx, 21.8, -22, cathGroup);
    box(10.4, 1.6, 10.4, mSand, sx, 16, -22, cathGroup);
    box(10.4, 1.6, 10.4, mSand, sx, 28, -22, cathGroup);
    box(10.6, 1.8, 10.6, mGold, sx, 40.8, -22, cathGroup);
    cyl(4.0, 4.4, 9, 8, mSand, sx, 46, -22, cathGroup);
    const spire = shadow(new THREE.Mesh(new THREE.ConeGeometry(4.1, 17, 8), mGold));
    spire.position.set(sx, 59, -22);
    cathGroup.add(spire);
    box(2.4, 9, 0.5, mWindowDark, sx, 22, -26.8, cathGroup, false, false);
    box(2.4, 7, 0.5, mWindowDark, sx, 34, -26.8, cathGroup, false, false);
  }
  // Grand Central Portal & Rose Window
  box(14, 24, 3.2, mSand, 0, 14.8, -24.5, cathGroup);
  cyl(4.4, 4.4, 0.8, 24, mGold, 0, 21.5, -26.2, cathGroup).rotation.x = Math.PI / 2;
  cyl(3.6, 3.6, 0.9, 24, mWindowDark, 0, 21.5, -26.3, cathGroup).rotation.x = Math.PI / 2;
  box(6.5, 9.5, 1.4, mNavy, 0, 7.6, -26.1, cathGroup);
  for (let bz = -12; bz <= 22; bz += 8.5) {
    box(2.4, 15, 2.2, mStoneDark, -16.5, 10.2, bz, cathGroup);
    box(2.4, 15, 2.2, mStoneDark, 16.5, 10.2, bz, cathGroup);
  }
  makeLabel(group, 'IMPERIAL CATHEDRAL · MAGDEBURG', cathX, cathY + 72, cathZ - 16, 0.95);

  // Colonnaded Ottonian Forum (x = -46, z = 34)
  const forumX = -46, forumZ = 34, forumY = rawTerrainY(forumX, forumZ);
  box(64, 0.6, 46, mMarble, forumX, forumY + 0.3, forumZ, group, false, true);
  box(58, 0.25, 40, mPave, forumX, forumY + 0.65, forumZ, group, false, true);
  for (const sx of [-28, 28]) {
    box(5.5, 1.0, 38, mSand, forumX + sx, forumY + 1.1, forumZ);
    box(5.8, 1.8, 38.6, mCream, forumX + sx, forumY + 9.8, forumZ);
    box(6.2, 0.6, 39.0, mGold, forumX + sx, forumY + 10.9, forumZ);
    for (let cz = -16; cz <= 16; cz += 4) {
      cyl(0.55, 0.65, 7.6, 12, mMarble, forumX + sx - (sx > 0 ? 1.8 : -1.8), forumY + 5.3, forumZ + cz);
      cyl(0.55, 0.65, 7.6, 12, mMarble, forumX + sx + (sx > 0 ? 1.8 : -1.8), forumY + 5.3, forumZ + cz);
    }
    lampCoords.push([forumX + sx * 0.78, forumY + 0.75, forumZ - 16]);
    lampCoords.push([forumX + sx * 0.78, forumY + 0.75, forumZ + 16]);
  }
  // Golden Equestrian Monument honoring Otto I & Henry I "the Fowler"
  const monGroup = new THREE.Group();
  monGroup.position.set(forumX, forumY + 0.7, forumZ);
  group.add(monGroup);
  box(11, 1.4, 11, mStoneDark, 0, 0.7, 0, monGroup);
  box(8.5, 1.4, 8.5, mNavy, 0, 2.1, 0, monGroup);
  box(6.2, 5.2, 6.2, mCrimson, 0, 5.4, 0, monGroup);
  box(6.8, 0.7, 6.8, mGold, 0, 8.3, 0, monGroup);
  box(1.8, 2.2, 4.4, mGoldBright, 0, 10.8, 0, monGroup);
  cyl(0.45, 0.55, 2.0, 8, mGoldBright, 0, 12.2, -1.8, monGroup);
  cyl(0.28, 0.32, 2.2, 8, mGoldBright, -0.65, 9.6, -1.4, monGroup);
  cyl(0.28, 0.32, 2.2, 8, mGoldBright, 0.65, 9.6, -1.4, monGroup);
  cyl(0.28, 0.32, 2.2, 8, mGoldBright, -0.65, 9.6, 1.4, monGroup);
  cyl(0.28, 0.32, 2.2, 8, mGoldBright, 0.65, 9.6, 1.4, monGroup);
  cyl(0.55, 0.65, 2.6, 10, mGoldBright, 0, 13.0, 0.1, monGroup);
  const riderHead = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), mGoldBright));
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

  box(52, 2.6, 94, mStoneDark, 4, 1.3, 0, chanGroup);
  box(44, 1.6, 86, mMarble, 0, 3.2, 0, chanGroup);
  for (let s = 0; s < 5; s++) {
    box(2.2, 0.48, 30, mMarble, 24 + s * 1.8, 3.6 - s * 0.48, 0, chanGroup);
  }

  // Main Classical Baroque Palace Corps-de-Logis clad in multi-pane lit Baroque window facades!
  box(32, 19, 80, mFacadePalace, -4, 13.5, 0, chanGroup);
  box(34, 1.4, 82, mGold, -4, 23.2, 0, chanGroup);
  box(33, 2.2, 81, mCrimson, -4, 21.4, 0, chanGroup);
  // Projecting North & South Baroque Pavilions
  for (const sz of [-34, 34]) {
    box(42, 21, 18, mFacadePalace, 0, 14.5, sz, chanGroup);
    const pavRoof = shadow(new THREE.Mesh(new THREE.ConeGeometry(14, 7.5, 4), mRoofSlate));
    pavRoof.rotation.y = Math.PI / 4;
    pavRoof.scale.set(1.5, 1, 0.72);
    pavRoof.position.set(0, 28.5, sz);
    chanGroup.add(pavRoof);
    box(24, 0.6, 12, mGold, 0, 25.2, sz, chanGroup);
  }

  // Grand Eastern Corinthian Portico & Triangular Pediment
  box(10, 1.2, 28, mMarble, 15, 4.4, 0, chanGroup);
  for (let pz = -11; pz <= 11; pz += 4.4) {
    cyl(0.65, 0.78, 16, 14, mMarble, 18.5, 13, pz, chanGroup);
    box(1.7, 0.8, 1.7, mGold, 18.5, 21.2, pz, chanGroup);
  }
  box(11, 2.4, 28, mCream, 15, 22.8, 0, chanGroup);
  // round 2: proper triangular pediment (the old 3-sided cylinder lay on its side and stuck out as a spike). Old mesh kept, hidden.
  const ped = shadow(new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 9, 3), mSand));
  ped.rotation.z = Math.PI / 2;
  ped.scale.set(0.42, 1, 1.0);
  ped.position.set(15, 27.2, 0);
  ped.visible = false;
  chanGroup.add(ped);
  const pedGeo = (() => {
    const hw = 14, h = 7.2, hd = 1.6; // spans the 28-wide portico entablature, projects 3.2 toward the river
    const A = [-hw, 0], B = [hw, 0], C = [0, h];
    const v = [];
    const P = (p, x) => v.push(x, p[1], p[0]);
    // front (+x) and back (-x) triangles
    P(A, hd); P(B, hd); P(C, hd);
    P(B, -hd); P(A, -hd); P(C, -hd);
    const quad = (p, q) => { P(p, hd); P(q, -hd); P(q, hd); P(p, hd); P(p, -hd); P(q, -hd); };
    quad(A, B); quad(B, C); quad(C, A);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const uv = [];
    for (let k = 0; k < v.length; k += 3) uv.push((v[k + 2] + v[k]) * 0.08, v[k + 1] * 0.08);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  })();
  const pediment = shadow(new THREE.Mesh(pedGeo, mSand));
  pediment.position.set(15.2, 24.0, 0);
  chanGroup.add(pediment);

  // Monumental Central Imperial Baroque Dome & Gold Lantern
  cyl(13.5, 14.5, 10, 24, mCream, -3, 28, 0, chanGroup);
  cyl(13.9, 13.9, 1.2, 24, mCopper, -3, 33.1, 0, chanGroup);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    cyl(0.45, 0.5, 9.5, 10, mMarble, -3 + Math.cos(a) * 14.2, 28, Math.sin(a) * 14.2, chanGroup);
  }
  const mainDome = shadow(new THREE.Mesh(new THREE.SphereGeometry(13.2, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), mGold));
  mainDome.position.set(-3, 33, 0);
  chanGroup.add(mainDome);
  cyl(2.6, 3.2, 6, 14, mMarble, -3, 48.2, 0, chanGroup);
  const lanCap = shadow(new THREE.Mesh(new THREE.ConeGeometry(2.8, 5.5, 14), mGoldBright));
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
  box(brLen, 1.4, 16, mSand, brMid, 4.7, brZ);
  box(brLen, 0.3, 13.5, mRoad, brMid, 5.45, brZ, group, false, true);
  box(brLen, 1.3, 0.9, mCream, brMid, 6.1, brZ - 7.5);
  box(brLen, 1.3, 0.9, mCream, brMid, 6.1, brZ + 7.5);
  for (let i = 0; i <= 4; i++) {
    const px = brX0 + (brLen * i) / 4;
    box(3.8, 7.6, 18.2, mStoneDark, px, 1.2, brZ);
    for (const sz of [-8.2, 8.2]) {
      box(2.0, 2.2, 2.0, mSand, px, 6.6, brZ + sz);
      cyl(0.35, 0.75, 5.8, 4, mCream, px, 10.6, brZ + sz);
      const cap = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.2, 4), mGoldBright));
      cap.position.set(px, 14.1, brZ + sz);
      group.add(cap);
      lampCoords.push([px, 5.6, brZ + sz * 0.84]);
    }
  }

  // Formal Baroque Parterre Gardens on East Elbe Bank (x = 92, z = -22)
  const gX = 92, gZ = -22, gY = rawTerrainY(gX, gZ);
  box(66, 0.4, 72, mPave, gX, gY + 0.2, gZ, group, false, true);
  for (const sx of [-16, 16]) {
    for (const sz of [-18, 18]) {
      box(24, 0.35, 26, mGrass, gX + sx, gY + 0.45, gZ + sz, group, false, true);
      box(24.8, 1.1, 1.2, mHedge, gX + sx, gY + 0.9, gZ + sz - 13);
      box(24.8, 1.1, 1.2, mHedge, gX + sx, gY + 0.9, gZ + sz + 13);
      box(1.2, 1.1, 26, mHedge, gX + sx - 12, gY + 0.9, gZ + sz);
      box(1.2, 1.1, 26, mHedge, gX + sx + 12, gY + 0.9, gZ + sz);
    }
  }
  cyl(9.5, 9.8, 0.9, 24, mMarble, gX, gY + 0.65, gZ);
  cyl(8.2, 8.2, 0.4, 24, riverWaterMat, gX, gY + 1.0, gZ, group, false, true);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cyl(0.4, 0.48, 6.2, 12, mMarble, gX + Math.cos(a) * 4.5, gY + 4.1, gZ + Math.sin(a) * 4.5);
  }
  const belvDome = shadow(new THREE.Mesh(new THREE.SphereGeometry(5.0, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), mGold));
  belvDome.position.set(gX, gY + 7.2, gZ);
  group.add(belvDome);
  lampCoords.push([gX - 28, gY + 0.4, gZ - 30], [gX + 28, gY + 0.4, gZ - 30], [gX - 28, gY + 0.4, gZ + 30], [gX + 28, gY + 0.4, gZ + 30]);

  // ==========================================================================
  // 6. WASSERSTRASSENKREUZ MAGDEBURG (IMPERIAL CANAL AQUEDUCT, z = -115)
  // ==========================================================================
  const aqZ = -115;
  const aqElbeX = elbeCenterX(aqZ);
  const aqGroup = new THREE.Group();
  aqGroup.position.set(0, 0, aqZ);
  group.add(aqGroup);

  box(165, 9.2, 28, mStoneDark, -172, 4.6, 0, aqGroup);
  box(115, 9.2, 28, mStoneDark, 197, 4.6, 0, aqGroup);
  box(165, 0.4, 18, riverWaterMat, -172, 9.3, 0, aqGroup, false, true);
  box(115, 0.4, 18, riverWaterMat, 197, 9.3, 0, aqGroup, false, true);

  const aqLen = 230, aqMid = 25;
  box(aqLen, 1.6, 24, mSand, aqMid, 8.2, 0, aqGroup);
  box(aqLen, 3.2, 2.6, mCream, aqMid, 10.2, -11.2, aqGroup);
  box(aqLen, 3.2, 2.6, mCream, aqMid, 10.2, 11.2, aqGroup);
  box(aqLen, 0.5, 3.0, mGold, aqMid, 11.9, -11.2, aqGroup);
  box(aqLen, 0.5, 3.0, mGold, aqMid, 11.9, 11.2, aqGroup);
  box(aqLen, 0.6, 19.6, riverWaterMat, aqMid, 9.6, 0, aqGroup, false, true);

  const pierXs = [-88, -64, -40, -16, 8, 30, 52, 74, 96, 118, 138];
  for (let i = 0; i < pierXs.length; i++) {
    const px = pierXs[i];
    box(4.6, 11.6, 25.4, mStoneDark, px, 2.6, 0, aqGroup);
    box(5.2, 1.0, 26.2, mSand, px, 7.8, 0, aqGroup);
    if (i < pierXs.length - 1) {
      const mx = (px + pierXs[i + 1]) / 2;
      const span = pierXs[i + 1] - px;
      box(span - 4.6, 1.8, 22.8, mSand, mx, 6.9, 0, aqGroup);
      box(1.6, 2.2, 0.6, mGold, mx, 7.2, 11.8, aqGroup);
      box(1.6, 2.2, 0.6, mGold, mx, 7.2, -11.8, aqGroup);
    }
  }

  for (const tx of [aqElbeX - 28, aqElbeX + 28]) {
    for (const tz of [-13.5, 13.5]) {
      box(8.8, 24, 8.8, mCream, tx, 12, tz, aqGroup);
      box(9.6, 1.2, 9.6, mGold, tx, 24.2, tz, aqGroup);
      box(9.4, 1.4, 9.4, mCrimson, tx, 22.4, tz, aqGroup);
      cyl(3.8, 4.2, 5.5, 8, mCopper, tx, 27.5, tz, aqGroup);
      const tDome = shadow(new THREE.Mesh(new THREE.SphereGeometry(3.9, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), mGold));
      tDome.position.set(tx, 30.2, tz);
      aqGroup.add(tDome);
      cyl(0.25, 0.35, 4.5, 8, mGoldBright, tx, 36.2, tz, aqGroup);
    }
    box(6.5, 4.2, 29, mCream, tx, 22.5, 0, aqGroup);
    box(7.2, 0.8, 29.6, mGold, tx, 24.8, 0, aqGroup);
    box(6.8, 1.2, 14, mNavy, tx, 22.5, 0, aqGroup);
  }

  // Classical Lock Basin & River Barges
  box(58, 3.8, 20, mStoneDark, 95, 2.2, -36, aqGroup);
  box(54, 0.5, 13, riverWaterMat, 95, 3.9, -36, aqGroup, false, true);
  box(2.2, 4.6, 14, mNavy, 74, 3.2, -36, aqGroup);
  box(2.2, 4.6, 14, mNavy, 116, 3.2, -36, aqGroup);

  const addBarge = (bx, by, bz, rotY, parent = group) => {
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    bg.rotation.y = rotY;
    box(18, 1.9, 5.0, mNavy, 0, 0.6, 0, bg);
    box(4.2, 2.2, 3.6, mCream, -5.5, 2.2, 0, bg);
    box(2.4, 0.9, 3.7, mWindowDark, -5.5, 2.4, 0, bg, false, false);
    box(10, 1.1, 4.0, mCrimson, 2.5, 1.8, 0, bg);
    parent.add(bg);
  };
  addBarge(aqElbeX, 10.0, 0, 0, aqGroup);
  addBarge(elbeCenterX(-64) - 5, 0.15, -64, Math.PI * 0.48, group);
  addBarge(elbeCenterX(44) + 6, 0.15, 44, -Math.PI * 0.52, group);
  addBarge(elbeCenterX(98) - 4, 0.15, 98, Math.PI * 0.50, group);
  makeLabel(group, 'WASSERSTRASSENKREUZ MAGDEBURG · IMPERIAL CANAL AQUEDUCT', aqElbeX, 46, aqZ, 1.05);

  // ==========================================================================
  // 7. MAGDEBURG GRAND CENTRAL HSR TERMINAL (x = -126, z = 18)
  // ==========================================================================
  const hsrX = -126, hsrZ = 18, hsrY = rawTerrainY(hsrX, hsrZ);
  const hsrGroup = new THREE.Group();
  hsrGroup.position.set(hsrX, hsrY, hsrZ);
  group.add(hsrGroup);

  box(48, 0.5, 72, mPave, 24, 0.25, 0, hsrGroup, false, true);
  box(38, 17, 66, mFacadePalace, -4, 8.8, 0, hsrGroup);
  const vault = shadow(new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 62, 18, 1, false, 0, Math.PI), mCopper));
  vault.rotation.x = Math.PI / 2;
  vault.rotation.z = Math.PI / 2;
  vault.scale.set(1.0, 1.0, 0.72);
  vault.position.set(-4, 17.2, 0);
  hsrGroup.add(vault);
  for (let rz = -28; rz <= 28; rz += 14) {
    box(33, 0.9, 1.2, mGold, -4, 28.4, rz, hsrGroup);
  }
  box(10, 21, 70, mSand, 16, 10.5, 0, hsrGroup);
  box(11, 1.4, 71, mGold, 16, 21.4, 0, hsrGroup);
  box(10.6, 1.6, 70.6, mCrimson, 16, 19.6, 0, hsrGroup);
  for (let pz = -28; pz <= 28; pz += 7) {
    cyl(0.65, 0.75, 16.5, 12, mMarble, 21.6, 8.8, pz, hsrGroup);
  }
  for (const az of [-18, 0, 18]) {
    box(1.4, 11, 8.5, mWindowDark, 21.1, 5.8, az, hsrGroup, false, false);
  }
  box(4, 7.5, 18, mCream, 18, 25, 0, hsrGroup);
  cyl(2.8, 2.8, 0.8, 24, mGoldBright, 20.2, 25.2, 0, hsrGroup).rotation.z = Math.PI / 2;
  cyl(2.2, 2.2, 0.9, 24, mNavy, 20.3, 25.2, 0, hsrGroup).rotation.z = Math.PI / 2;

  for (const tx of [-14, -6, 2]) {
    box(1.4, 0.25, 220, mStoneDark, tx, 0.2, 0, hsrGroup, false, true);
  }
  for (const [tx, tz] of [[-14, -56], [2, 58]]) {
    for (let c = 0; c < 4; c++) {
      box(2.8, 3.2, 11, mNavy, tx, 1.9, tz + c * 12, hsrGroup);
      box(2.9, 0.55, 11.1, mGold, tx, 2.5, tz + c * 12, hsrGroup);
      box(2.9, 0.45, 11.1, mCrimson, tx, 1.2, tz + c * 12, hsrGroup);
    }
  }
  makeLabel(group, 'MAGDEBURG GRAND CENTRAL HSR TERMINAL', hsrX, hsrY + 38, hsrZ, 0.95);

  // ==========================================================================
  // 8. DENSE INSTANCED CLASSICAL BAROQUE & GRÜNDERZEIT URBAN FABRIC
  // ==========================================================================
  let seed = 962;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  function isClearForBuilding(x, z) {
    const r = Math.hypot(x, z);
    if (r > 226) return false;
    // Clear Elbe + riverfront boulevards
    if (Math.abs(x - elbeCenterX(z)) < elbeHalfWidth(z) + 27) return false;
    // Clear Mittelland Canal + Aqueduct + Lock basin
    if (Math.abs(z + 115) < 28) return false;
    if (x > 55 && x < 135 && z > -170 && z < -130) return false;
    // Clear Cathedral & Ottonian Forum & Portals
    if (x > -88 && x < 2 && z > 2 && z < 128) return false;
    // Clear Federal Chancellery & Triumphal Bridge axis
    if (x > -90 && x < 6 && z > -78 && z < 18) return false;
    // Clear HSR Terminal, Forecourt, Tracks & Portals
    if (x > -158 && x < -76 && z > -98 && z < 125) return false;
    // Clear East Bank Formal Gardens
    if (x > 50 && x < 134 && z > -66 && z < 24) return false;
    // Clear Grand Cross-Axis Avenue
    if (Math.abs(z - 18) < 12 && x > -135 && x < -35) return false;
    return true;
  }

  const facadeBuckets = [[], [], []]; // Cream, Ochre, Rose
  const roofBuckets = [[], [], []];   // Slate, Terracotta, Copper
  const corniceList = [];

  // Structured European city grid blocks on West and East banks
  for (let gx = -212; gx <= 212; gx += 24) {
    for (let gz = -212; gz <= 212; gz += 22) {
      // Leave realistic street avenues every 3rd block
      if (Math.abs(gx) % 72 === 0 || Math.abs(gz) % 66 === 0) continue;
      const bx = gx + (rnd() - 0.5) * 3.5;
      const bz = gz + (rnd() - 0.5) * 3.5;
      if (!isClearForBuilding(bx, bz)) continue;
      const by = rawTerrainY(bx, bz);
      if (by < 1.2) continue;

      const distCore = Math.hypot(bx + 20, bz - 10);
      const w = 13 + rnd() * 6.5;
      const d = 11 + rnd() * 6.0;
      const h = (distCore < 150 ? 11.5 : 8.5) + rnd() * 6.5;
      const rot = (rnd() < 0.5 ? 0 : Math.PI / 2);

      const fIdx = Math.floor(rnd() * 3);
      const rRoll = rnd();
      const rIdx = rRoll < 0.52 ? 0 : rRoll < 0.88 ? 1 : 2;

      facadeBuckets[fIdx].push([bx, by + h / 2, bz, w, h, d, rot]);
      roofBuckets[rIdx].push([bx, by + h + 0.55, bz, w, 3.8 + rnd() * 1.4, d, rot]);
      corniceList.push([bx, by + h + 0.35, bz, w + 0.8, 0.75, d + 0.8, rot]);
    }
  }

  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  // True axis-aligned European Hipped Roof (base [-0.53..+0.53] x [-0.53..+0.53], ridge at y=1)
  const hipRoofGeo = (() => {
    const g = new THREE.BufferGeometry();
    const s = 0.53, rx = 0.26, ry = 1.0;
    const verts = new Float32Array([
      // South slope (+Z)
      -s, 0,  s,   s, 0,  s,   rx, ry, 0,
      -s, 0,  s,  rx, ry, 0,  -rx, ry, 0,
      // North slope (-Z)
       s, 0, -s,  -s, 0, -s,  -rx, ry, 0,
       s, 0, -s, -rx, ry, 0,   rx, ry, 0,
      // East hip (+X)
       s, 0,  s,   s, 0, -s,   rx, ry, 0,
      // West hip (-X)
      -s, 0, -s,  -s, 0,  s,  -rx, ry, 0,
    ]);
    const uvs = new Float32Array([
      0,0, 2,0, 1.5,1,  0,0, 1.5,1, 0.5,1,
      0,0, 2,0, 1.5,1,  0,0, 1.5,1, 0.5,1,
      0,0, 1,0, 0.5,1,
      0,0, 1,0, 0.5,1,
    ]);
    g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    return g;
  })();

  const facadeMats = [pbr.facadeTownhouseCream, pbr.facadeTownhouseOchre, pbr.facadeTownhouseRose];
  const roofMats = [pbr.roofSlate, pbr.roofTerracotta, pbr.roofCopper];

  facadeBuckets.forEach((arr, idx) => {
    if (!arr.length) return;
    const inst = shadow(new THREE.InstancedMesh(unitBoxGeo, facadeMats[idx], arr.length), true, true);
    arr.forEach(([x, y, z, w, h, d, rot], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.name = 'legacy-town-blocks';
    group.add(inst);
  });

  roofBuckets.forEach((arr, idx) => {
    if (!arr.length) return;
    const inst = shadow(new THREE.InstancedMesh(hipRoofGeo, roofMats[idx], arr.length), true, true);
    arr.forEach(([x, y, z, w, h, d, rot], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.name = 'legacy-town-blocks';
    group.add(inst);
  });

  if (corniceList.length) {
    const cInst = shadow(new THREE.InstancedMesh(unitBoxGeo, mCream, corniceList.length), true, true);
    corniceList.forEach(([x, y, z, w, h, d, rot], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      cInst.setMatrixAt(i, dummy.matrix);
    });
    cInst.name = 'legacy-town-blocks';
    group.add(cInst);
  }

  // ==========================================================================
  // 8B. LAYERED ORGANIC BROADLEAF TREES & WROUGHT-IRON STREETLAMPS (INSTANCED)
  // ==========================================================================
  const treeCoords = [];
  // Promenade trees lining both sides of the Elbe
  for (let z = -150; z <= 135; z += 18) {
    if (Math.abs(z + 22) < 16 || Math.abs(z + 115) < 22) continue;
    const xW = elbeCenterX(z) - elbeHalfWidth(z) - 22;
    const xE = elbeCenterX(z) + elbeHalfWidth(z) + 21;
    treeCoords.push([xW, rawTerrainY(xW, z), z, 0.85 + rnd() * 0.35]);
    treeCoords.push([xE, rawTerrainY(xE, z), z, 0.85 + rnd() * 0.35]);
  }
  // Parkland & outer ring woodland
  for (let i = 0; i < 480; i++) {
    const px = (rnd() - 0.5) * 560;
    const pz = (rnd() - 0.5) * 560;
    if (inElbe(px, pz) || Math.abs(px - elbeCenterX(pz)) < elbeHalfWidth(pz) + 20) continue;
    if (inCanal(px, pz) || Math.abs(pz + 115) < 24) continue;
    // Keep inner built-up districts clear of random trees
    if (Math.hypot(px, pz) < 224) continue;
    const py = rawTerrainY(px, pz);
    if (py < 1.4) continue;
    treeCoords.push([px, py, pz, 0.8 + rnd() * 0.85]);
  }

  const magTree = createOrganicBroadleafGeometry({ height: 8.6, radius: 3.3, seed: 61 });
  const magTreeMats = createTreeMaterials(renderer);
  const crownMat = magTreeMats.broadleafMat.clone(); crownMat.color.set(0xffffff);
  const trunkInst = shadow(new THREE.InstancedMesh(magTree.trunkGeo, magTreeMats.trunkMat, treeCoords.length), true, true);
  const crownInst = shadow(new THREE.InstancedMesh(magTree.foliageGeo, crownMat, treeCoords.length), true, true);
  const leafPalette = [0x3E5936, 0x4A633C, 0x556B41, 0x354B2F, 0x5E7146];
  const leafCol = new THREE.Color();

  treeCoords.forEach(([px, py, pz, sc], i) => {
    const ry = rnd() * Math.PI * 2;
    dummy.position.set(px, py - 0.1, pz);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(sc, sc * (0.9 + rnd() * 0.25), sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    crownInst.setMatrixAt(i, dummy.matrix);
    leafCol.setHex(leafPalette[i % leafPalette.length]);
    crownInst.setColorAt(i, leafCol);
  });
  crownInst.instanceColor.needsUpdate = true;
  trunkInst.name = crownInst.name = 'legacy-trees';
  group.add(trunkInst, crownInst);

  // Instanced Ornate Wrought-Iron & Glowing Warm-Amber Streetlamps
  if (lampCoords.length) {
    const poleGeo = new THREE.CylinderGeometry(0.11, 0.22, 4.8, 8);
    const lanternGeo = new THREE.OctahedronGeometry(0.46, 0);
    const poleInst = shadow(new THREE.InstancedMesh(poleGeo, pbr.wroughtIron, lampCoords.length), true, false);
    const bulbInst = new THREE.InstancedMesh(lanternGeo, pbr.lanternGlow, lampCoords.length);
    lampCoords.forEach(([lx, ly, lz], i) => {
      dummy.position.set(lx, ly + 2.4, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, ly + 5.05, lz);
      dummy.updateMatrix();
      bulbInst.setMatrixAt(i, dummy.matrix);
    });
    group.add(poleInst, bulbInst);
  }

  // ==========================================================================
  // 9. 12 KM BOUNDARY RING & 36 CIVIC GEODETIC BOUNDARY STONES (M-01 to M-36)
  // ==========================================================================
  const RING_R = 240;
  const ringPts = [];
  for (let i = 0; i <= 360; i++) {
    const a = (i * Math.PI) / 180;
    const rx = Math.sin(a) * RING_R, rz = -Math.cos(a) * RING_R;
    ringPts.push(new THREE.Vector3(rx, Math.max(rawTerrainY(rx, rz), 0.2) + 0.7, rz));
  }
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color: GOLD })));
  const ringBand = new THREE.Mesh(
    new THREE.RingGeometry(RING_R - 1.8, RING_R + 1.8, 256),
    new THREE.MeshBasicMaterial({ color: NAVY, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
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
    box(2.4, 1.0, 2.4, mStoneDark, sx, sy + 0.5, sz);
    cyl(0.45, 0.85, 6.2, 4, mCream, sx, sy + 4.1, sz);
    const pyr = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 4), mGoldBright));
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
  const fRimY = forumY + 0.7;
  addPortal(makeVrPortal('danubia',  'Danubia',      'European Federal Capital · 606 km SE',  forumX - 21, fRimY, forumZ - 20, faceTo(forumX - 21, forumZ - 20, forumX, forumZ)));
  addPortal(makeVrPortal('tristate', 'Rhenania',     'Tristate Capital · 462 km W',           forumX - 7,  fRimY, forumZ - 20, faceTo(forumX - 7,  forumZ - 20, forumX, forumZ)));
  addPortal(makeVrPortal('nordia',   'Nordia',       'Øresund · 440 km N',                    forumX + 7,  fRimY, forumZ - 20, faceTo(forumX + 7,  forumZ - 20, forumX, forumZ)));
  addPortal(makeVrPortal('scandia',  'Scandia',      'Svinesund · 776 km N',                  forumX + 21, fRimY, forumZ - 20, faceTo(forumX + 21, forumZ - 20, forumX, forumZ)));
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


  // ==========================================================================
  // ROUND 2b: satellite countryside, townhouse perimeter blocks, photo trees
  // ==========================================================================
  {
    // publish fix: keep the original town blocks and street trees visible (round 2b hid them and left gaps)
    group.traverse((o) => { if (o.name === 'legacy-town-blocks' || o.name === 'legacy-trees') o.visible = true; });
    // real ESRI World Imagery of the Magdeburg plain, 24 x 24 km, 1 unit = 1 m
    // publish fix: satellite ground left out (it rendered as dark ground and a striped brown smear); original grass + skirt kept
    

    let sd = 5150;
    const rr = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
    const frontages = [];
    const courtItems = [];
    const streetTrees = [];
    const PX = 48, PZ = 44, ST = 13; // block pitch and street width (m)
    for (let bx = -240; bx < 240; bx += PX) {
      for (let bz = -240; bz < 240; bz += PZ) {
        const x0 = bx + ST / 2, x1 = bx + PX - ST / 2, z0 = bz + ST / 2, z1 = bz + PZ - ST / 2;
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        const corners = [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [cx, cz]];
        if (!corners.every(([x, z]) => isClearForBuilding(x, z) && rawTerrainY(x, z) > 1.2)) continue;
        const depth = 12.5;
        frontages.push({ x0, z0, x1, z1: z0, nx: 0, nz: -1, depth });
        frontages.push({ x0, z0: z1, x1, z1, nx: 0, nz: 1, depth });
        frontages.push({ x0, z0: z0 + depth, x1: x0, z1: z1 - depth, nx: -1, nz: 0, depth });
        frontages.push({ x0: x1, z0: z0 + depth, x1: x1, z1: z1 - depth, nx: 1, nz: 0, depth });
        courtItems.push([cx, cz, x1 - x0 - depth * 2, z1 - z0 - depth * 2]);
        for (let t = 0; t < 3; t++) {
          const tx = x0 + (t + 0.5) * (x1 - x0) / 3;
          streetTrees.push([tx, rawTerrainY(tx, z0 - ST / 2 - 2.2), z0 - ST / 2 - 2.2, 0.75 + rr() * 0.35]);
          if (rr() < 0.6) streetTrees.push([tx + 3, rawTerrainY(tx, z1 + ST / 2 + 2.2), z1 + ST / 2 + 2.2, 0.75 + rr() * 0.35]);
        }
      }
    }
    const rows = buildTownhouseRows(frontages, {
      baseY: (x, z) => rawTerrainY(x, z), seed: 77, palette: 'magdeburg', floorH: 3.6, bayW: 3.0,
      minW: 8, maxW: 16, minH: 12, maxH: 20,
      groundBand: 0x5f584e, corniceCol: 0xd9d2c2,
    });
    group.add(rows);
    const bs = blobShadows(rows.userData.blobs, { spread: 1.25, opacity: 0.5 });
    if (bs) group.add(bs);
    // courtyards: gardens behind the frontages
    const courtTrees = [];
    {
      const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
      const cb = [];
      courtItems.forEach(([cx, cz, w, d]) => {
        if (w > 3 && d > 3) { cb.push([cx, rawTerrainY(cx, cz) + 0.08, cz, w, d]); if (rr() < 0.8) courtTrees.push([cx + (rr() - 0.5) * w * 0.4, rawTerrainY(cx, cz), cz + (rr() - 0.5) * d * 0.4, 0.7 + rr() * 0.4]); }
      });
      if (cb.length) {
        const cm = new THREE.InstancedMesh(plane, surfaceMaterial('gravel', { tile: 3.0, color: 0x8f9a72 }), cb.length);
        const dm = new THREE.Object3D();
        cb.forEach(([x, y, z, w, d], i) => { dm.position.set(x, y, z); dm.rotation.set(0, 0, 0); dm.scale.set(w, 1, d); dm.updateMatrix(); cm.setMatrixAt(i, dm.matrix); });
        cm.receiveShadow = true; group.add(cm);
      }
    }
    // trees: photo billboards, several species and sizes
    const trees = [];
    treeCoords.forEach(([x, y, z, sc]) => trees.push([x, y, z, sc * 1.05]));
    streetTrees.forEach((t) => trees.push(t));
    courtTrees.forEach((t) => trees.push(t));
    // outer woodland belts and field-edge rows on the plain
    for (let i = 0; i < 2600; i++) {
      const px = (rr() - 0.5) * 2400, pz = (rr() - 0.5) * 2400;
      const r = Math.hypot(px, pz);
      if (r < 236) continue;
      if (inElbe(px, pz) || Math.abs(px - elbeCenterX(pz)) < elbeHalfWidth(pz) + 14) continue;
      if (inCanal(px, pz)) continue;
      const clump = Math.sin(px * 0.011 + 1.3) * Math.cos(pz * 0.013) + 0.5 * Math.sin(px * 0.031 - pz * 0.027);
      if (clump < 0.35 && rr() < 0.85) continue;
      const py = rawTerrainY(px, pz);
      if (py < 1.0) continue;
      trees.push([px, py, pz, 0.9 + rr() * 0.9]);
    }
    const pt = placePhotoTrees(trees, { tiles: [0, 1, 2, 3, 7], height: 12, width: 9, castShadow: false });
    if (pt) group.add(pt);
    group.userData.round2b = { houses: rows.userData.houses, trees: trees.length };
  }

  const tick = (t) => pbr.tick(t);
  const setLightMode = (mode) => pbr.setEmissiveForMode(mode);

  return { group, groundMeshes, portals, xrSpots, views, groundAt, pbr, tick, setLightMode };
}
