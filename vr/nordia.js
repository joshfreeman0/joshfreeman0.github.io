import * as THREE from 'three';
import { createPbrLibrary, enablePbrShadows, createOrganicConiferGeometry, createTreeMaterials, buildClassicalTownBlock } from './pbr-realism.js?v=real1';
import { makeVrPortal } from './danubia.js?v=danubia3';
import { buildOuterLand } from './realism-round2.js?v=realpub2';

// ============================================================================
// NORDIA — Nordic Federal Capital at the ØRESUND CHOKEPOINT (relocated Dec 21, 2026)
// Center 56.040° N, 12.660° E — the 4 km Helsingør (Denmark / Zealand) ↔
// Helsingborg (Sweden / Skåne) strait, with Ven Island (55.908° N, 12.697° E) to the south.
// Scene scale: 40 units = 1 km. North = -z, East = +x. Origin = strait center.
// Strictly Classical Nordic Baroque / Beaux-Arts — ZERO modern steel-and-glass.
// ============================================================================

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

export const NORDIA_CENTER = { lat: 56.040, lon: 12.660, name: 'Øresund Chokepoint · Helsingør–Helsingborg & Ven Island' };

export async function buildNordia(waterMat, renderer) {
  const pbr = createPbrLibrary(renderer);
  waterMat = pbr.water;
  const group = new THREE.Group();
  const groundMeshes = [];
  const portals = [];
  const U = 40; // units per km

  // Shared Classical Nordic Baroque Materials (ZERO modern steel-and-glass)
  const mGranite = pbr.nordicGranite;
  const mGraniteDark = pbr.stoneDark;
  const mLimestone = pbr.cream;
  const mCreamPalace = pbr.facadePalace;
  const mSandstone = pbr.sandstone;
  const mCopper = pbr.roofCopper;
  const mSlate = pbr.roofSlate;
  const mGold = pbr.gold;
  const mCrimson = pbr.crimson;
  const mNavy = pbr.navy;
  const mLawn = pbr.grass;
  const mForest = pbr.hedge;
  const mPaving = pbr.pavePlaza;
  const mHedge = pbr.hedge;
  const mWindow = pbr.windowGlass;
  const mWaterPool = pbr.water;
  const mRail = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.5, metalness: 0.6 });

  // ---------------------------------------------------------------- GEOGRAPHY
  // Real Øresund shorelines (normalised around the 56.040 N / 12.660 E center), [z, shore x]
  const WEST = [[-420, -150], [-320, -130], [-240, -116], [-160, -102], [-90, -104], [-40, -102], [0, -92], [40, -96],
    [90, -106], [160, -112], [240, -124], [320, -128], [400, -150], [480, -160], [560, -170], [640, -205], [700, -220], [820, -240]];
  const EAST = [[-420, 200], [-320, 150], [-240, 108], [-160, 86], [-90, 72], [-40, 74], [0, 76], [60, 70], [120, 76],
    [200, 70], [280, 74], [360, 120], [440, 150], [520, 120], [600, 70], [680, 62], [760, 70], [820, 76]];
  function interp(tab, z) {
    if (z <= tab[0][0]) return tab[0][1];
    for (let i = 1; i < tab.length; i++) {
      if (z <= tab[i][0]) { const f = (z - tab[i - 1][0]) / (tab[i][0] - tab[i - 1][0]); return tab[i - 1][1] + (tab[i][1] - tab[i - 1][1]) * f; }
    }
    return tab[tab.length - 1][1];
  }
  const westShoreX = (z) => interp(WEST, z);
  const eastShoreX = (z) => interp(EAST, z);

  // Ven Island (55.908 N, 12.697 E) → local (92, 584); ~4.6 km N–S × ~2.4 km E–W
  const VEN = { x: 92, z: 584, a: 47, b: 93, rot: -0.06 };
  function venR(x, z) {
    const dx = x - VEN.x, dz = z - VEN.z;
    const c = Math.cos(VEN.rot), s = Math.sin(VEN.rot);
    const u = dx * c - dz * s, v = dx * s + dz * c;
    return Math.hypot(u / VEN.a, v / VEN.b);
  }

  const SEA = -5.0;
  const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

  // ---------------------------------------------------------------- BRIDGE
  // Øresund Imperial Bridge & Triumphal Sea Gate: E–W at z = 0 from the Danish quay to the Swedish quay.
  const BR = { z: 0, halfD: 10, xW: -110, xE: 96, deck: 24, archHalf: 24 };
  const onBridge = (x, z) => Math.abs(z - BR.z) <= BR.halfD && x >= BR.xW && x <= BR.xE;
  function bridgeDeckY(x) {
    // gentle camber rising toward the central triumphal sea gate
    const f = 1 - Math.min(1, Math.abs(x) / 110);
    return BR.deck + f * 1.6;
  }

  // ---------------------------------------------------------------- PLATFORMS (flat civic terraces)
  const KR = { x: -104, z: 8, y: 7.0 };          // Kronborg headland, Helsingør
  const ADM = { x: -120, z: 78, y: 3.2 };        // Classical Naval Admiralty Quay
  const ESP = { x: -126, z: -70, y: 6.0 };       // Danish Royal Esplanade
  const ASM = { x: 146, z: -12, y: 27.0 };       // Helsingborg terraced ridge — Assembly & Senate
  const KT = { x: 90, z: -34, y: 25.0 };         // Kärnan-inspired keep / observatory
  const HSR = { x: 118, z: 62, y: 12.0 };        // HSR Grand Central Terminal
  const PROM = { x: 80, z: 20 };                 // Swedish Grand Promenade (shore)

  const inRect = (x, z, cx, cz, hw, hd) => Math.abs(x - cx) <= hw && Math.abs(z - cz) <= hd;

  function platformY(x, z) {
    if (inRect(x, z, KR.x, KR.z, 30, 30)) return KR.y;
    if (inRect(x, z, ADM.x, ADM.z, 30, 22)) return ADM.y;
    if (inRect(x, z, ESP.x, ESP.z, 34, 26)) return ESP.y;
    // East ridge terraces: three granite terraces climbing from the shore
    if (inRect(x, z, 150, -12, 52, 70)) return ASM.y;
    if (inRect(x, z, 90, -12, 8, 70) && x >= 84) return 18.0;
    if (inRect(x, z, KT.x, KT.z, 13, 13)) return KT.y;
    if (inRect(x, z, HSR.x, HSR.z, 40, 26)) return HSR.y;
    if (venR(x, z) < 0.42 && z > VEN.z - 20) return 11.0;
    return null;
  }

  function rawTerrainY(x, z) {
    if (onBridge(x, z)) return bridgeDeckY(x);
    const p = platformY(x, z);
    if (p !== null) return p;

    // Ven Island
    const vr = venR(x, z);
    if (vr < 1.25) {
      if (vr < 0.86) {
        const top = 10.5 - vr * 2.0;
        return top + Math.sin(x * 0.09) * Math.cos(z * 0.07) * 0.6;
      }
      const t = smooth((vr - 0.86) / 0.2);
      const cliff = 9.0 - t * 14.0;
      if (vr < 1.06) return cliff;
      return Math.max(SEA, cliff - (vr - 1.06) * 10);
    }

    const wx = westShoreX(z), ex = eastShoreX(z);
    let inland;
    let base;
    if (x < wx) { inland = wx - x; base = 'W'; }
    else if (x > ex) { inland = x - ex; base = 'E'; }
    else {
      // inside the strait: sloping seabed from the shores
      const d = Math.min(x - wx, ex - x);
      return Math.max(SEA, 0.4 - d * 0.25);
    }
    if (inland < 2.5) return 0.4 + inland * 0.25; // beach / quay edge
    const hills = Math.sin(x * 0.03 + z * 0.011) * 1.2 + Math.sin(z * 0.027 - x * 0.02) * 0.8;
    if (base === 'W') {
      // Zealand: low rolling farmland rising gently inland
      const rise = 2.0 + Math.min(6.5, inland * 0.05);
      return rise + hills * Math.min(1, inland / 30);
    }
    // Skåne: the Helsingborg ridge — landborg cliff rising steeply behind the shore, then a high plateau
    let h;
    if (inland < 12) h = 1.2 + inland * 0.35;
    else if (inland < 30) h = 5.4 + (inland - 12) * 0.95;
    else h = 22.5 + Math.min(5, (inland - 30) * 0.03);
    // ridge softens toward the south (Råå plain)
    if (z > 120) h = h - Math.min(1, (z - 120) / 160) * (h - 6) * 0.6;
    return h + hills * Math.min(1, inland / 40) * 0.7;
  }

  function groundAt(x, z) {
    return Math.max(0.2, rawTerrainY(x, z));
  }

  // ---------------------------------------------------------------- 1. TERRAIN MESH
  const TX0 = -460, TX1 = 460, TZ0 = -440, TZ1 = 800;
  const tGeo = new THREE.PlaneGeometry(TX1 - TX0, TZ1 - TZ0, 184, 248);
  tGeo.rotateX(-Math.PI / 2);
  tGeo.translate((TX0 + TX1) / 2, 0, (TZ0 + TZ1) / 2);
  const pos = tGeo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const cRock = new THREE.Color(0x6e706e);
  const cGrass = new THREE.Color(0x4a7244);
  const cField = new THREE.Color(0x5d7f45);
  const cForest = new THREE.Color(0x2f5034);
  const cSand = new THREE.Color(0xc9bea6);
  const cCliff = new THREE.Color(0x8a7f6c);
  const cTmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vz = pos.getZ(i);
    let vy = rawTerrainY(vx, vz);
    // Keep the bridge slot out of the terrain mesh so the strait flows beneath the arches
    if (onBridge(vx, vz) && vy > 1) vy = rawTerrainY(vx, vz + 40) < 1 ? SEA : vy;
    pos.setY(i, vy);
    const vr = venR(vx, vz);
    if (vy < 0.7) cTmp.copy(cSand);
    else if (vr < 1.1 && vy < 4) cTmp.copy(cCliff);
    else if (vy < 4) cTmp.copy(cSand).lerp(cGrass, (vy - 0.7) / 3.3);
    else if (vx < westShoreX(vz)) cTmp.copy(cField).lerp(cForest, Math.min(0.35, (vy - 4) / 8));
    else if (vy < 20) cTmp.copy(cGrass).lerp(cForest, (vy - 4) / 16);
    else cTmp.copy(cGrass).lerp(cRock, Math.min(0.25, (vy - 20) / 10));
    col[i * 3] = cTmp.r; col[i * 3 + 1] = cTmp.g; col[i * 3 + 2] = cTmp.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  tGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ map: pbr.grassTerrainTex, normalMap: pbr.grassTerrainNrm, normalScale: new THREE.Vector2(0.45, 0.45), vertexColors: true, roughness: 0.94 }));
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);
  groundMeshes.push(terrainMesh);
  // edges fix: carry both shores on past the rectangular rim to the horizon (same height + colour rules)
  {
    const outer = buildOuterLand({
      x0: TX0, x1: TX1, z0: TZ0, z1: TZ1,
      heightAt: (x, z) => rawTerrainY(x, z),
      colorAt: (vx, vz, vy, cTmp) => {
        const vr = venR(vx, vz);
        if (vy < 0.7) cTmp.copy(cSand);
        else if (vr < 1.1 && vy < 4) cTmp.copy(cCliff);
        else if (vy < 4) cTmp.copy(cSand).lerp(cGrass, (vy - 0.7) / 3.3);
        else if (vx < westShoreX(vz)) cTmp.copy(cField).lerp(cForest, Math.min(0.35, (vy - 4) / 8));
        else if (vy < 20) cTmp.copy(cGrass).lerp(cForest, (vy - 4) / 16);
        else cTmp.copy(cGrass).lerp(cRock, Math.min(0.25, (vy - 20) / 10));
      },
      uvAt: (x, z) => [(x - (TX0 + TX1) / 2) / (TX1 - TX0) + 0.5, -(z - (TZ0 + TZ1) / 2) / (TZ1 - TZ0) + 0.5],
      material: terrainMesh.material,
    });
    group.add(outer);
  }

  // ---------------------------------------------------------------- 2. ØRESUND STRAIT WATER
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(80000, 80000), waterMat /* edges fix: strait to the horizon */);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, 0.0, 180);
  group.add(sea);

  // ---------------------------------------------------------------- HELPERS
  function box(w, h, d, mat, x, y, z, ry = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry;
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
    return m;
  }
  function cyl(rt, rb, h, mat, x, y, z, seg = 16) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z); m.castShadow = true;
    group.add(m);
    return m;
  }
  function addColumnRow(x0, z0, x1, z1, yBase, h, count, r = 0.55) {
    for (let i = 0; i < count; i++) {
      const f = count === 1 ? 0.5 : i / (count - 1);
      const cx = x0 + (x1 - x0) * f, cz = z0 + (z1 - z0) * f;
      cyl(r * 0.88, r, h, mCreamPalace, cx, yBase + h / 2, cz, 10);
      box(r * 2.6, 0.55, r * 2.6, mLimestone, cx, yBase + h + 0.25, cz);
    }
  }
  function addCopperDome(cx, cy, cz, radius, height) {
    cyl(radius * 0.94, radius, height * 0.48, mLimestone, cx, cy + height * 0.24, cz, 20);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.94, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mCopper);
    dome.scale.set(1, height / (radius * 1.15), 1);
    dome.position.set(cx, cy + height * 0.46, cz);
    group.add(dome);
    cyl(radius * 0.2, radius * 0.24, height * 0.32, mCreamPalace, cx, cy + height * 1.24, cz, 12);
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
  // Windows on all four facades
  function addWindows(cx, yBase, cz, w, d, rows, cols) {
    const gZ = new THREE.BoxGeometry(1.5, 2.6, 0.2);
    const gX = new THREE.BoxGeometry(0.2, 2.6, 1.5);
    for (let r = 0; r < rows; r++) {
      const wy = yBase + 3.2 + r * 4.2;
      for (let c = 0; c < cols; c++) {
        const f = cols === 1 ? 0 : (c / (cols - 1) - 0.5);
        for (const s of [-1, 1]) {
          const a = new THREE.Mesh(gZ, mWindow); a.position.set(cx + f * (w - 4), wy, cz + s * (d / 2 + 0.08)); group.add(a);
        }
      }
      const sideCols = Math.max(2, Math.round(cols * d / w));
      for (let c = 0; c < sideCols; c++) {
        const f = (c / (sideCols - 1) - 0.5);
        for (const s of [-1, 1]) {
          const a = new THREE.Mesh(gX, mWindow); a.position.set(cx + s * (w / 2 + 0.08), wy, cz + f * (d - 4)); group.add(a);
        }
      }
    }
  }
  function addPediment(cx, cy, cz, w, faceDir /* +1 south, -1 north */) {
    const pedGeo = new THREE.ConeGeometry(w / 2, w * 0.17, 3);
    pedGeo.rotateY(Math.PI / 6);
    const ped = new THREE.Mesh(pedGeo, mLimestone);
    ped.scale.set(1.05, 1, 0.25);
    ped.position.set(cx, cy, cz);
    group.add(ped);
    return ped;
  }
  function lamp(x, y, z) {
    cyl(0.14, 0.2, 3.2, mGraniteDark, x, y + 1.6, z, 8);
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), mWindow);
    g.position.set(x, y + 3.4, z); group.add(g);
  }
  function obelisk(x, z, h = 6, labelTxt = null, yOverride = null) {
    const y = yOverride !== null ? yOverride : groundAt(x, z);
    box(2.6, 0.9, 2.6, mGraniteDark, x, y + 0.45, z);
    const shaft = cyl(0.42, 0.72, h * 0.72, mGranite, x, y + 0.9 + h * 0.36, z, 4);
    shaft.rotation.y = Math.PI / 4;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.42, h * 0.15, 4), mGold);
    tip.rotation.y = Math.PI / 4; tip.position.set(x, y + 0.9 + h * 0.72 + h * 0.075, z); group.add(tip);
    if (labelTxt) makeLabel(group, labelTxt, x, y + h + 2.2, z, 0.65);
  }
  function statue(x, y, z) {
    box(1.8, 2.4, 1.8, mGranite, x, y + 1.2, z);
    cyl(0.45, 0.6, 2.6, mGold, x, y + 3.7, z, 8);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), mGold); head.position.set(x, y + 5.3, z); group.add(head);
  }
  // Classical Nordic neoclassical / Baroque town block (varied heights, palettes, roofs, dormers & courtyards)
  function cityBlock(cx, cz, w, d, h, roof = null) {
    const y = groundAt(cx, cz);
    if (y < 1.0) return;
    const hHash = Math.abs(Math.sin(cx * 12.9898 + cz * 78.233) * 43758.5453) % 1;
    const hVar = h * (0.86 + hHash * 0.34);
    const roofChoices = [pbr.roofSlate, pbr.roofTerracotta, pbr.roofSlate, pbr.roofCopper, pbr.roofTerracotta];
    const pickedRoof = roofChoices[Math.floor(hHash * roofChoices.length)] || roof || pbr.roofSlate;
    const facChoices = [pbr.facadeTownhouseCream, pbr.facadeTownhouseOchre, pbr.facadeTownhouseRose, pbr.facadePalace];
    const pickedFac = facChoices[Math.floor((hHash * 17) % facChoices.length)];
    buildClassicalTownBlock(group, pbr, {
      x: cx, y: y - 0.6, z: cz, w, d, h: hVar + 0.6,
      facadeMat: pickedFac,
      roofMat: pickedRoof,
      plinthMat: pbr.nordicGranite,
      courtyard: (w >= 12 && d >= 10 && hHash > 0.58),
      dormers: true,
      seed: cx * 0.31 + cz * 0.17
    });
  }

  // ---------------------------------------------------------------- 3. WEST BANK: KRONBORG STAR-FORT & WESTERN IMPERIAL BASTION
  {
    const starPts = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const rad = 29;
      starPts.push(new THREE.Vector2(Math.cos(a) * rad, Math.sin(a) * rad));
      const a2 = a + Math.PI / 8;
      starPts.push(new THREE.Vector2(Math.cos(a2) * 19, Math.sin(a2) * 19));
    }
    const fortGeo = new THREE.ExtrudeGeometry(new THREE.Shape(starPts), { depth: 6.5, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.7, bevelSegments: 2 });
    fortGeo.rotateX(-Math.PI / 2);
    const fort = new THREE.Mesh(fortGeo, mGranite);
    fort.position.set(KR.x, KR.y - 1.0, KR.z);
    group.add(fort);
    groundMeshes.push(fort);
    // Rampart walk + corner bastion sentry turrets
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const bx = KR.x + Math.cos(a) * 27, bz = KR.z + Math.sin(a) * 27;
      cyl(2.2, 2.6, 4.2, mGraniteDark, bx, KR.y + 7.4, bz, 8);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.6, 8), mCopper);
      cap.position.set(bx, KR.y + 10.8, bz); group.add(cap);
    }
    // Moat ring (navy water) around the star fort
    const moat = new THREE.Mesh(new THREE.RingGeometry(31, 36, 48), mWaterPool);
    moat.rotation.x = -Math.PI / 2; moat.position.set(KR.x, KR.y + 0.05, KR.z); group.add(moat);

    // Kronborg-style Renaissance palace: four wings around a courtyard, sandstone & copper
    const py = KR.y + 5.5;
    const wings = [[0, -12, 26, 6], [0, 12, 26, 6], [-12, 0, 6, 26], [12, 0, 6, 26]];
    for (const [ox, oz, w, d] of wings) {
      box(w, 11, d, mSandstone, KR.x + ox, py + 5.5, KR.z + oz);
      addMansard(KR.x + ox, py + 11, KR.z + oz, w + 0.8, d + 0.8, 3.0, mCopper);
      addWindows(KR.x + ox, py, KR.z + oz, w, d, 2, Math.max(2, Math.round(Math.max(w, d) / 4.5)));
    }
    // Four corner towers with copper spires (Kronborg silhouette)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const tx = KR.x + sx * 12.5, tz = KR.z + sz * 12.5;
      cyl(3.0, 3.3, 17, mSandstone, tx, py + 8.5, tz, 8);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(3.6, 8.5, 8), mCopper);
      sp.position.set(tx, py + 21.2, tz); group.add(sp);
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), mGold);
      fin.position.set(tx, py + 25.8, tz); group.add(fin);
    }
    // Central gate tower facing the strait (east)
    box(6, 20, 6, mSandstone, KR.x + 12, py + 10, KR.z + 0);
    addCopperDome(KR.x + 12, py + 20, KR.z, 3.4, 5.5);
    // Flag pole with Nordic gold standard
    cyl(0.12, 0.16, 9, mGraniteDark, KR.x, py + 15, KR.z, 6);
    box(3.2, 1.8, 0.1, mCrimson, KR.x + 1.7, py + 18.4, KR.z);
    makeLabel(group, 'KRONBORG STAR-FORT · WESTERN IMPERIAL BASTION · HELSINGØR', KR.x, KR.y + 44, KR.z, 1.2, 'rgba(158,27,50,0.9)');
  }

  // ---------------------------------------------------------------- 4. WEST BANK: CLASSICAL NAVAL ADMIRALTY QUAY
  {
    const y = ADM.y;
    box(62, 0.6, 46, mPaving, ADM.x, y + 0.1, ADM.z);
    const quay = box(64, y + 4, 4, mGranite, ADM.x + 32, (y - 4) / 2 + 0.5, ADM.z); // quay wall on the strait side
    quay.position.x = -86;
    box(40, 10, 16, mLimestone, ADM.x - 4, y + 5, ADM.z + 2);
    addMansard(ADM.x - 4, y + 10, ADM.z + 2, 41, 17, 3.2, mCopper);
    addWindows(ADM.x - 4, y, ADM.z + 2, 40, 16, 2, 9);
    addCopperDome(ADM.x - 4, y + 13, ADM.z + 2, 4.2, 6);
    for (const sz of [-1, 1]) {
      box(12, 8, 12, mCreamPalace, ADM.x - 4 + sz * 0, y + 4, ADM.z + 2 + sz * 15);
      addMansard(ADM.x - 4, y + 8, ADM.z + 2 + sz * 15, 13, 13, 2.6, mSlate);
    }
    addColumnRow(ADM.x - 14, ADM.z - 7.5, ADM.x + 6, ADM.z - 7.5, y + 0.3, 8.5, 6, 0.5);
    // Lighthouse at the quay head
    cyl(1.6, 2.7, 19, mCreamPalace, -90, y + 9.5, ADM.z + 18, 14);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 10), mWindow); beacon.position.set(-90, y + 20, ADM.z + 18); group.add(beacon);
    const lcap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.6, 12), mCrimson); lcap.position.set(-90, y + 22, ADM.z + 18); group.add(lcap);
    // Harbor piers & classical naval vessels (simple hulls)
    for (const pz of [ADM.z - 14, ADM.z + 4]) {
      box(26, 1.0, 3.2, mGranite, -72, 1.0, pz);
    }
    for (const [sx, sz] of [[-62, ADM.z - 5], [-54, ADM.z + 14]]) {
      box(16, 2.4, 4.2, mNavy, sx, 0.8, sz);
      box(6, 2.2, 3.2, mCreamPalace, sx, 3.0, sz);
      cyl(0.2, 0.25, 12, mGraniteDark, sx - 3, 7, sz, 6);
      cyl(0.2, 0.25, 13, mGraniteDark, sx + 3, 7.5, sz, 6);
    }
    makeLabel(group, 'CLASSICAL NAVAL ADMIRALTY QUAY · ØRESUND FLEET', ADM.x, y + 28, ADM.z, 1.05);
  }

  // ---------------------------------------------------------------- 5. WEST BANK: DANISH ROYAL ESPLANADE
  {
    const y = ESP.y;
    box(70, 0.5, 54, mPaving, ESP.x, y + 0.05, ESP.z);
    // axial parterres and a reflecting canal
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(22, 0.25, 14, mLawn, ESP.x + sx * 16, y + 0.35, ESP.z + sz * 14);
      box(23, 0.8, 0.8, mHedge, ESP.x + sx * 16, y + 0.6, ESP.z + sz * 21.4);
    }
    box(60, 0.3, 5, mWaterPool, ESP.x, y + 0.35, ESP.z);
    // Esplanade palace pavilions (guard & royal reception)
    for (const sz of [-1, 1]) {
      box(14, 9, 12, mCreamPalace, ESP.x - 26, y + 4.5, ESP.z + sz * 16);
      addMansard(ESP.x - 26, y + 9, ESP.z + sz * 16, 15, 13, 3, mCopper);
      addCopperDome(ESP.x - 26, y + 12, ESP.z + sz * 16, 3, 4);
    }
    for (let i = -3; i <= 3; i++) { lamp(ESP.x + i * 9, y + 0.3, ESP.z + 25); lamp(ESP.x + i * 9, y + 0.3, ESP.z - 25); }
    statue(ESP.x, y + 0.3, ESP.z - 0);
    makeLabel(group, 'DANISH ROYAL ESPLANADE · ZEALAND', ESP.x, y + 22, ESP.z, 1.05);
  }

  // ---------------------------------------------------------------- 6. THE ØRESUND IMPERIAL BRIDGE & TRIUMPHAL SEA GATE
  {
    const L = BR.xE - BR.xW, cx = (BR.xE + BR.xW) / 2;
    // Main ceremonial deck (walkable)
    const deck = box(L, 1.4, BR.halfD * 2, mPaving, cx, BR.deck - 0.7, BR.z);
    groundMeshes.push(deck);
    // Lower high-speed rail deck slung beneath, and side colonnade galleries
    box(L, 1.2, 9, mGranite, cx, BR.deck - 5.2, BR.z);
    for (const rz of [-2.2, 2.2]) box(L, 0.25, 0.3, mRail, cx, BR.deck - 4.5, BR.z + rz);
    for (const sz of [-1, 1]) {
      box(L, 0.9, 4.2, mLimestone, cx, BR.deck - 4.8, BR.z + sz * 7.2);
      // colonnade on the upper deck edges
      for (let x = BR.xW + 4; x <= BR.xE - 4; x += 6) {
        if (Math.abs(x) < BR.archHalf + 2) continue;
        cyl(0.42, 0.5, 5.2, mCreamPalace, x, BR.deck + 2.6, BR.z + sz * 9.2, 8);
      }
      box(L, 0.9, 1.2, mLimestone, cx, BR.deck + 5.6, BR.z + sz * 9.2);
      box(L, 0.25, 1.4, mGold, cx, BR.deck + 6.15, BR.z + sz * 9.2);
    }
    // Granite piers and classical stone arches
    const pierXs = [];
    for (let x = BR.xW + 8; x <= BR.xE - 8; x += 14) {
      if (Math.abs(x) < BR.archHalf + 4) continue;
      pierXs.push(x);
    }
    for (const px of pierXs) box(4.2, BR.deck + 6, 19, mGranite, px, (BR.deck - 6) / 2, BR.z);
    // arches between piers
    const archXs = [...pierXs, -BR.archHalf - 6, BR.archHalf + 6].sort((a, b) => a - b);
    for (let i = 0; i < archXs.length - 1; i++) {
      const a = archXs[i], b = archXs[i + 1];
      if (Math.abs((a + b) / 2) < BR.archHalf) continue;
      const span = (b - a) / 2 - 2.1;
      if (span <= 1) continue;
      for (const sz of [-1, 1]) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(span, 1.0, 8, 18, Math.PI), mLimestone);
        arch.position.set((a + b) / 2, BR.deck - 6.2, BR.z + sz * 9.4);
        group.add(arch);
      }
    }
    // HIGH CENTRAL NAVIGATIONAL ARCH for ocean vessels (great semicircular stone arch, ~ 2 spans wide)
    for (const sz of [-1, 1]) {
      const big = new THREE.Mesh(new THREE.TorusGeometry(BR.archHalf, 2.2, 10, 32, Math.PI), mLimestone);
      big.position.set(0, BR.deck - 7.0, BR.z + sz * 9.2);
      group.add(big);
      const bigIn = new THREE.Mesh(new THREE.TorusGeometry(BR.archHalf, 1.2, 8, 32, Math.PI), mGold);
      bigIn.position.set(0, BR.deck - 7.0, BR.z + sz * 10.3);
      group.add(bigIn);
    }
    for (const sx of [-1, 1]) {
      box(6.5, BR.deck + 8, 21, mGranite, sx * (BR.archHalf + 3), (BR.deck - 8) / 2, BR.z);
    }
    // TRIUMPHAL SEA GATE on the deck at mid-strait: quadriga-crowned triple arch
    const gy = bridgeDeckY(0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(3.2, 13, 3.2, mCreamPalace, sx * 7.5, gy + 6.5, BR.z + sz * 8.4);
      cyl(1.0, 1.1, 11, mCreamPalace, sx * 10.6, gy + 5.5, BR.z + sz * 8.4, 12);
    }
    box(26, 3.2, 21, mLimestone, 0, gy + 14.6, BR.z);
    box(26.4, 0.5, 21.4, mGold, 0, gy + 16.4, BR.z);
    box(20, 3.0, 16, mCreamPalace, 0, gy + 18.1, BR.z);
    addCopperDome(0, gy + 19.6, BR.z, 5.2, 6.5);
    // gilded quadriga silhouette
    box(5.5, 1.8, 2.2, mGold, 0, gy + 29.5, BR.z);
    for (const hx of [-2, -0.7, 0.7, 2]) box(0.9, 1.6, 1.6, mGold, hx, gy + 31.2, BR.z);
    for (const sx of [-1, 1]) statue(sx * 7.5, gy + 16.6, BR.z + 8.4);
    // Obelisk pairs at both bridgeheads
    for (const bx of [BR.xW + 3, BR.xE - 3]) for (const sz of [-1, 1]) {
      obelisk(bx, BR.z + sz * 13.5, 9, null, bridgeDeckY(bx) - 0.2);
    }
    // lamp standards along the deck
    for (let x = BR.xW + 10; x <= BR.xE - 10; x += 20) for (const sz of [-1, 1]) lamp(x, bridgeDeckY(x), BR.z + sz * 6.5);
    makeLabel(group, 'ØRESUND IMPERIAL BRIDGE & TRIUMPHAL SEA GATE · DENMARK ↔ SWEDEN', 0, gy + 40, BR.z, 1.25);
  }

  // ---------------------------------------------------------------- 7. EAST BANK: TERRACED RIDGE, ASSEMBLY & SENATE PALACE
  {
    const y = ASM.y;
    // Terraced granite retaining walls stepping up from the shore (landborg)
    box(5, 18.5, 144, mGranite, 86.5, 9.0, -12);
    box(6, 9.5, 144, mGraniteDark, 95, 22.4, -12);
    box(112, 0.4, 144, mPaving, 148, y + 0.05, -12);
    // Grand stair from the Swedish promenade up to the ridge
    for (let s = 0; s < 22; s++) {
      const f = s / 21;
      box(16, 0.8, 1.4, mLimestone, 80 + f * 20, 3 + f * 23.6, 24);
    }

    // Federal Assembly & Senate Palace — twin chambers under one copper dome
    const pX = 150, pZ = -18;
    box(78, 3.2, 34, mGranite, pX, y + 1.6, pZ);
    box(74, 15, 30, mCreamPalace, pX, y + 3.2 + 7.5, pZ);
    addMansard(pX, y + 18.2, pZ, 75, 31, 4.8, mCopper);
    addWindows(pX, y + 3.2, pZ, 74, 30, 3, 15);
    addCopperDome(pX, y + 22.6, pZ, 11, 15);
    // West portico facing the strait
    box(30, 3.2, 9, mGranite, pX - 40, y + 1.6, pZ);
    addColumnRow(pX - 43.5, pZ - 11, pX - 43.5, pZ + 11, y + 3.2, 13, 8, 0.66);
    box(9.5, 2.4, 30, mLimestone, pX - 40.5, y + 17.4, pZ);
    const ped = addPediment(pX - 44.6, y + 20.4, pZ, 30);
    ped.rotation.y = Math.PI / 2;
    box(0.4, 0.45, 28, mGold, pX - 45.4, y + 16.9, pZ);
    // Senate and Assembly chamber wings with end domes
    for (const sz of [-1, 1]) {
      box(34, 13, 26, mLimestone, pX + 4, y + 6.5, pZ + sz * 40);
      addMansard(pX + 4, y + 13, pZ + sz * 40, 35, 27, 3.8, mCopper);
      addWindows(pX + 4, y, pZ + sz * 40, 34, 26, 2, 7);
      addCopperDome(pX + 4, y + 16.4, pZ + sz * 40, 6.2, 8.5);
      // connecting colonnaded galleries
      addColumnRow(pX - 14, pZ + sz * 17, pX - 14, pZ + sz * 27, y + 0.4, 8.5, 4, 0.42);
      addColumnRow(pX + 20, pZ + sz * 17, pX + 20, pZ + sz * 27, y + 0.4, 8.5, 4, 0.42);
    }
    // Forecourt toward the strait with reflecting basin
    box(26, 0.3, 46, mPaving, pX - 56, y + 0.1, pZ);
    box(8, 0.3, 30, mWaterPool, pX - 56, y + 0.3, pZ);
    for (const sz of [-1, 1]) statue(pX - 48, y + 0.2, pZ + sz * 20);
    makeLabel(group, 'NORDIA FEDERAL ASSEMBLY & SENATE PALACE · HELSINGBORG RIDGE', pX, y + 50, pZ, 1.3);
  }

  // ---------------------------------------------------------------- 8. EAST BANK: KÄRNAN-INSPIRED CLASSICAL KEEP / OBSERVATORY
  {
    const y = KT.y;
    box(24, 3, 24, mGranite, KT.x, y + 1.5, KT.z);
    box(17, 34, 17, mSandstone, KT.x, y + 3 + 17, KT.z);
    addWindows(KT.x, y + 3, KT.z, 17, 17, 7, 3);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(4.2, 38, 4.2, mLimestone, KT.x + sx * 8.5, y + 19, KT.z + sz * 8.5);
      const c = new THREE.Mesh(new THREE.ConeGeometry(3.0, 4.5, 4), mCopper);
      c.rotation.y = Math.PI / 4; c.position.set(KT.x + sx * 8.5, y + 40.2, KT.z + sz * 8.5); group.add(c);
    }
    box(19, 2.2, 19, mLimestone, KT.x, y + 38.2, KT.z);
    // Observatory rotunda with copper dome & armillary
    cyl(6.2, 6.6, 6, mCreamPalace, KT.x, y + 42.3, KT.z, 16);
    addCopperDome(KT.x, y + 45.3, KT.z, 6.4, 7.5);
    const arm = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.14, 8, 24), mGold);
    arm.position.set(KT.x, y + 58.5, KT.z); arm.rotation.x = 0.5; group.add(arm);
    makeLabel(group, 'KÄRNAN CLASSICAL KEEP & OBSERVATORY', KT.x, y + 66, KT.z, 1.05, 'rgba(158,27,50,0.9)');
  }

  // ---------------------------------------------------------------- 9. EAST BANK: SWEDISH GRAND PROMENADE & HSR GRAND CENTRAL TERMINAL
  {
    // Promenade along the shore from the bridge south to the terminal
    const px = 80;
    box(7, 0.5, 120, mPaving, px, 2.4, 30);
    for (let z = -20; z <= 84; z += 13) lamp(px + 3.2, 2.6, z);
    for (let z = -14; z <= 80; z += 26) {
      box(3, 0.5, 3, mLawn, px - 2.5, 2.8, z + 6);
    }
    makeLabel(group, 'SWEDISH GRAND PROMENADE · SKÅNE', px + 2, 16, 36, 0.95);

    const y = HSR.y;
    box(84, 0.5, 54, mPaving, HSR.x, y + 0.05, HSR.z);
    // Headhouse
    box(60, 14, 18, mCreamPalace, HSR.x, y + 7, HSR.z + 14);
    addMansard(HSR.x, y + 14, HSR.z + 14, 61, 19, 4.2, mCopper);
    addWindows(HSR.x, y, HSR.z + 14, 60, 18, 3, 12);
    addColumnRow(HSR.x - 18, HSR.z + 4, HSR.x + 18, HSR.z + 4, y + 0.3, 11.5, 10, 0.6);
    box(42, 2.4, 5, mLimestone, HSR.x, y + 12.9, HSR.z + 4.4);
    addCopperDome(HSR.x, y + 18, HSR.z + 14, 6.5, 8.5);
    // Vaulted copper-and-stone train sheds (barrel vaults) over platforms
    for (const sz of [-1, 0]) {
      const vz = HSR.z - 6 + sz * 12;
      const vault = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 70, 18, 1, false, 0, Math.PI), mCopper);
      vault.rotation.z = Math.PI / 2; vault.rotation.y = Math.PI / 2;
      vault.position.set(HSR.x, y + 5.5, vz);
      group.add(vault);
      box(70, 0.4, 4, mPaving, HSR.x, y + 0.4, vz);
    }
    // Tracks running north–south (to Stockholm / Gothenburg north, Copenhagen / Danubia south)
    for (const rx of [-2.0, 2.0]) box(0.3, 0.25, 150, mRail, HSR.x - 30 + rx, y + 0.3, HSR.z - 10);
    for (const rx of [-2.0, 2.0]) box(0.3, 0.25, 150, mRail, HSR.x + 30 + rx, y + 0.3, HSR.z - 10);
    // Classical HSR train (navy & gold livery)
    for (let i = 0; i < 4; i++) {
      box(3.2, 3.4, 14, mNavy, HSR.x - 30, y + 2.2, HSR.z - 40 + i * 15);
      box(3.3, 0.3, 14.1, mGold, HSR.x - 30, y + 3.2, HSR.z - 40 + i * 15);
    }
    makeLabel(group, 'NORDIA HSR GRAND CENTRAL TERMINAL · OSLO · STOCKHOLM · COPENHAGEN · HAMBURG', HSR.x, y + 34, HSR.z, 1.1);
  }

  // ---------------------------------------------------------------- 10. VEN ISLAND: NEUTRAL IMPERIAL ISLE
  {
    const vx = VEN.x, vz = VEN.z + 6, y = 11.0;
    // Octagonal rotunda palace
    cyl(17, 18, 3, mGranite, vx, y + 1.5, vz, 8).rotation.y = Math.PI / 8;
    cyl(15, 15.5, 12, mCreamPalace, vx, y + 3 + 6, vz, 8).rotation.y = Math.PI / 8;
    // peristyle
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      cyl(0.55, 0.62, 10.5, mLimestone, vx + Math.cos(a) * 19.5, y + 3 + 5.25, vz + Math.sin(a) * 19.5, 10);
    }
    cyl(21, 21, 1.6, mLimestone, vx, y + 14.3, vz, 8).rotation.y = Math.PI / 8;
    addCopperDome(vx, y + 15.1, vz, 12.5, 13);
    // windows around the drum
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const w = box(3.6, 4.2, 0.3, mWindow, vx + Math.cos(a) * 15.4, y + 9.5, vz + Math.sin(a) * 15.4);
      w.rotation.y = -a + Math.PI / 2;
    }
    // Four corner pavilions
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(10, 8, 10, mLimestone, vx + sx * 32, y + 4, vz + sz * 30);
      addMansard(vx + sx * 32, y + 8, vz + sz * 30, 11, 11, 3, mCopper);
      addCopperDome(vx + sx * 32, y + 10.8, vz + sz * 30, 3, 4);
    }
    // Formal gardens: radial parterres, hedges, reflecting pool
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const gx = vx + Math.cos(a) * 30, gz = vz + Math.sin(a) * 52;
      if (venR(gx, gz) > 0.8) continue;
      const lawn = box(12, 0.25, 9, mLawn, gx, y + 0.2, gz); lawn.rotation.y = -a;
    }
    box(60, 0.3, 6, mWaterPool, vx, y + 0.2, vz - 44);
    box(4, 1.2, 4, mLimestone, vx, y + 0.6, vz - 44);
    // Harbor piers on the east & west shores of Ven
    for (const s of [-1, 1]) {
      box(34, 1.0, 3.4, mGranite, vx + s * 58, 1.0, vz + 10);
      box(3.4, 1.0, 26, mGranite, vx + s * 72, 1.0, vz + 22);
    }
    box(14, 2.2, 4, mNavy, vx + 62, 0.8, vz + 16);
    // Uraniborg-style garden observatory terrace to the north
    box(18, 1.2, 18, mLimestone, vx - 4, 10.8, vz - 64);
    cyl(4, 4.4, 5, mCreamPalace, vx - 4, 13.9, vz - 64, 12);
    addCopperDome(vx - 4, 16.4, vz - 64, 4.2, 4.5);
    makeLabel(group, 'VEN · NEUTRAL IMPERIAL ISLE · OCTAGONAL ROTUNDA PALACE', vx, y + 42, vz, 1.2);
  }

  // ---------------------------------------------------------------- 11. CLASSICAL CITY GRIDS ON BOTH BANKS
  {
    // Helsingør grid (west bank), clear of the fort, esplanade, admiralty and bridge approach
    for (let gx = -250; gx <= -140; gx += 22) {
      for (let gz = -200; gz <= 200; gz += 20) {
        if (gx > westShoreX(gz) - 16) continue;
        if (inRect(gx, gz, KR.x, KR.z, 52, 52)) continue;
        if (inRect(gx, gz, ADM.x, ADM.z, 46, 38)) continue;
        if (inRect(gx, gz, ESP.x, ESP.z, 48, 40)) continue;
        if (Math.abs(gz) < 22 && gx > BR.xW - 40) continue;
        cityBlock(gx + 3, gz + 2, 15, 13, 9 + ((Math.abs(gx + gz) / 2) % 3) * 1.6, ((gx + gz) % 40 === 0) ? mSlate : mCopper);
      }
    }
    // Helsingborg grid on the ridge plateau (east bank)
    for (let gx = 176; gx <= 250; gx += 24) {
      for (let gz = -190; gz <= 170; gz += 20) {
        if (gx < eastShoreX(gz) + 34) continue;
        if (inRect(gx, gz, 150, -12, 64, 84)) continue;
        if (inRect(gx, gz, HSR.x, HSR.z, 56, 40)) continue;
        cityBlock(gx + 3, gz + 2, 16, 13, 9.5 + ((Math.abs(gx - gz) / 2) % 3) * 1.5, ((gx - gz) % 40 === 0) ? mSlate : mCopper);
      }
    }
    // Helsingborg shore town below the ridge (south of the terminal)
    for (let gz = 104; gz <= 170; gz += 22) {
      const gx = eastShoreX(gz) + 12;
      cityBlock(gx, gz, 14, 12, 8.5);
    }
  }

  // ---------------------------------------------------------------- 12. BOUNDARY OBELISKS & 10 KM CIRCULAR DISTRICT RING (32 STONES)
  obelisk(-70, -30, 6.2, 'NORDIC FEDERAL DISTRICT · EN / DA / SV');
  obelisk(150, 30, 6.2, 'NORDISK FØDERALT DISTRIKT · NORDISKA FEDERALA DISTRIKTET');
  // Scene scale: 40 units = 1 km, so the 5 km radius circle is 200 units from the Øresund center.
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
  const ringPts = [];
  for (let i = 0; i <= 360; i++) {
    const a = i * Math.PI / 180, x = Math.sin(a) * RING_R, z = -Math.cos(a) * RING_R;
    ringPts.push(new THREE.Vector3(x, Math.max(rawTerrainY(x, z), 0) + 0.6, z));
  }
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color: 0xC59B27 })));
  const ringBand = new THREE.Mesh(new THREE.RingGeometry(RING_R - 1.6, RING_R + 1.6, 256), new THREE.MeshBasicMaterial({ color: 0x13294B, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  ringBand.rotation.x = -Math.PI / 2;
  ringBand.position.y = 0.35;
  group.add(ringBand);
  for (const s of ringStones) {
    const a = s.deg * Math.PI / 180, x = Math.sin(a) * RING_R, z = -Math.cos(a) * RING_R;
    const id = 'N-' + String(s.k + 1).padStart(2, '0');
    const cardinal = s.k % 8 === 0;
    let lbl = null;
    if (cardinal || s.witness || s.k % 4 === 0) lbl = id + (s.witness ? ' · WITNESS' : '') + ' · EN / DA / SV';
    obelisk(x, z, 6, lbl);
    if (s.witness) {
      const y = groundAt(x, z);
      cyl(1.45, 1.45, 0.35, mCrimson, x, y + 0.95, z, 16);
    }
  }
  makeLabel(group, 'NORDIA · NORDIC FEDERAL CAPITAL · ØRESUND CHOKEPOINT · 10 KM CIRCULAR DISTRICT · 32 STONES', 0, 120, -215, 1.3);
  group.userData.ringStones = ringStones.map((s) => ({ id: 'N-' + String(s.k + 1).padStart(2, '0'), deg: s.deg, witness: s.witness }));
  group.userData.center = NORDIA_CENTER;

  // ---------------------------------------------------------------- 13. INSTANCED BEECH & PINE GROVES
  const pineCoords = [];
  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 1400; i++) {
    const px = TX0 + 20 + rnd() * (TX1 - TX0 - 40);
    const pz = TZ0 + 20 + rnd() * (TZ1 - TZ0 - 40);
    if (px > -262 && px < -80 && pz > -212 && pz < 212) continue;      // Helsingør city
    if (px > 76 && px < 262 && pz > -202 && pz < 182) continue;       // Helsingborg city
    if (onBridge(px, pz + 0) || (Math.abs(pz) < 24 && px > -130 && px < 110)) continue;
    if (venR(px, pz) < 1.15) { if (rnd() < 0.55) continue; }
    const py = rawTerrainY(px, pz);
    if (py < 2.0) continue;
    pineCoords.push([px, py, pz, 0.75 + rnd() * 0.75]);
  }
  const norSpruce = createOrganicConiferGeometry({ height: 11.4, radius: 2.75, tiers: 5, seed: 71 });
  const norTreeMats = createTreeMaterials(renderer);
  const norFolMat = norTreeMats.coniferMat.clone(); norFolMat.color.set(0xffffff);
  const trunkInst = new THREE.InstancedMesh(norSpruce.trunkGeo, norTreeMats.trunkMat, pineCoords.length);
  const folInst = new THREE.InstancedMesh(norSpruce.foliageGeo, norFolMat, pineCoords.length);
  const dummy = new THREE.Object3D();
  const fc = new THREE.Color();
  const norPal = [0x294630, 0x335338, 0x243e2b, 0x3b5b3c];
  pineCoords.forEach(([px, py, pz, sc], i) => {
    dummy.position.set(px, py - 0.15, pz);
    dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc * (0.9 + rnd() * 0.25), sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    folInst.setMatrixAt(i, dummy.matrix);
    fc.setHex(norPal[i % norPal.length]);
    folInst.setColorAt(i, fc);
  });
  group.add(trunkInst, folInst);

  // ---------------------------------------------------------------- 14. IN-VR WORLD PORTALS (all clicks keep Josh inside VR)
  const addPortal = (p) => { group.add(p.group); portals.push(p.hitMesh); };
  // Danish Royal Esplanade portal court
  addPortal(makeVrPortal('danubia', 'Danubia', 'European Federal Capital', ESP.x - 18, ESP.y, ESP.z + 8, faceTo(ESP.x - 18, ESP.z + 8, ESP.x, ESP.z)));
  addPortal(makeVrPortal('palaces', 'Palaces', '17 Palaces & Conservatory', ESP.x - 18, ESP.y, ESP.z - 8, faceTo(ESP.x - 18, ESP.z - 8, ESP.x, ESP.z)));
  addPortal(makeVrPortal('fowling', 'Fowling Pond', 'Raynham 1600 VR', ESP.x + 20, ESP.y, ESP.z - 18, faceTo(ESP.x + 20, ESP.z - 18, ESP.x, ESP.z)));
  // HSR Grand Central forecourt: Rhenania, Albion, Unified World Map
  addPortal(makeVrPortal('tristate', 'Rhenania', 'North Sea–Baltic HSR · via Copenhagen & Hamburg', HSR.x - 18, HSR.y, HSR.z + 26, faceTo(HSR.x - 18, HSR.z + 26, HSR.x, HSR.z + 14)));
  addPortal(makeVrPortal('albion', 'Albion', 'UK Federal Capital · via Stavanger', HSR.x, HSR.y, HSR.z + 28, faceTo(HSR.x, HSR.z + 28, HSR.x, HSR.z + 14)));
  addPortal(makeVrPortal('world', 'World Map', 'All Builds · Unified World Map', HSR.x + 18, HSR.y, HSR.z + 26, faceTo(HSR.x + 18, HSR.z + 26, HSR.x, HSR.z + 14)));
  addPortal(makeVrPortal('scandia', 'Scandia', 'Svinesund · Norway–Sweden Administrative Capital', HSR.x + 36, HSR.y, HSR.z + 24, faceTo(HSR.x + 36, HSR.z + 24, HSR.x, HSR.z + 14)));
  addPortal(makeVrPortal('magdeburg', 'Magdeburg', 'Elbe–Mittelland · North-Central European Capital · 440 km S', HSR.x - 36, HSR.y, HSR.z + 24, faceTo(HSR.x - 36, HSR.z + 24, HSR.x, HSR.z + 14)));

  // ---------------------------------------------------------------- 15. CAMERA VIEWS & WALKABLE WEBXR SPOTS
  const views = {
    'n-overview':      { p: [-330, 260, 380], t: [0, 10, 20] },
    'nordia':          { p: [-330, 260, 380], t: [0, 10, 20] },
    'nordia-strait':   { p: [-10, 70, 250], t: [0, 26, 0] },
    'nordia-bridge':   { p: [-10, 70, 250], t: [0, 26, 0] },
    'nordia-assembly': { p: [62, 64, -18], t: [150, 40, -18] },
    'nordia-kronborg': { p: [-40, 30, 70], t: [-104, 16, 8] },
    'nordia-ven':      { p: [92, 70, 800], t: [92, 14, 590] },
    'nordia-aerial':   { p: [0, 820, 760], t: [0, 0, 200] },
    'nordia-hsr':      { p: [118, 40, 150], t: [118, 16, 62] },
    // legacy view keys from the previous Nordia site kept as aliases so older links/buttons still resolve
    'n-parliament':    { p: [62, 64, -18], t: [150, 40, -18] },
    'n-bridges':       { p: [-10, 70, 250], t: [0, 26, 0] },
    'n-terraces':      { p: [86, 16, 70], t: [120, 20, -10] },
    'n-fortress':      { p: [-40, 30, 70], t: [-104, 16, 8] },
    'n-court':         { p: [92, 70, 800], t: [92, 14, 590] },
    'n-ring':          { p: [0, 330, 430], t: [0, 0, 0] },
  };

  const xrSpots = [
    () => ({ x: 0, z: 0, y: bridgeDeckY(0), face: [60, 0], banner: 'NORDIA · ØRESUND IMPERIAL BRIDGE & TRIUMPHAL SEA GATE' }),
    () => ({ x: 104, z: -18, y: ASM.y, face: [150, -18], banner: 'NORDIA FEDERAL ASSEMBLY & SENATE · HELSINGBORG' }),
    () => ({ x: -66, z: 8, y: groundAt(-66, 8), face: [-104, 8], banner: 'KRONBORG STAR-FORT · HELSINGØR' }),
    () => ({ x: VEN.x, z: VEN.z + 40, y: 11.0, face: [VEN.x, VEN.z + 6], banner: 'VEN · NEUTRAL IMPERIAL ISLE' }),
    () => ({ x: ESP.x, z: ESP.z, y: ESP.y, face: [KR.x, KR.z], banner: 'DANISH ROYAL ESPLANADE · ZEALAND' }),
    () => ({ x: HSR.x, z: HSR.z + 30, y: HSR.y, face: [HSR.x, HSR.z + 14], banner: 'NORDIA HSR GRAND CENTRAL TERMINAL' }),
  ];

  enablePbrShadows(group);
  return { group, groundMeshes, portals, xrSpots, views, groundAt, pbr, tick: (t) => pbr.tick(t), setLightMode: (m) => pbr.setEmissiveForMode(m) };
}
