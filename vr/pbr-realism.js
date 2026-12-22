import * as THREE from 'three';

// ============================================================================
// REUSABLE PHOTOREALISTIC PBR MATERIALS, SKY, IBL & LIGHTING ENGINE
// Zero external CDN dependencies — 100% procedural mipmapped canvas textures
// Designed for 72–90 fps live WebXR on Meta Quest 3S + desktop/mobile browsers
// ============================================================================

// Deterministic hash & 2D value/FBM noise for organic stone, marble, grass, water
function hash2(x, y, seed = 1) {
  let n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function tileNoise2(u, v, periodX, periodY, seed = 1) {
  const x = u * periodX;
  const y = v * periodY;
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf);
  const sy = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % periodX) + periodX) % periodX;
  const x1 = (x0 + 1) % periodX;
  const y0 = ((yi % periodY) + periodY) % periodY;
  const y1 = (y0 + 1) % periodY;
  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function tileFbm(u, v, basePeriod = 8, octaves = 4, seed = 1) {
  let val = 0, amp = 0.5, p = basePeriod, norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * tileNoise2(u, v, p, p, seed + i * 19);
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return val / norm;
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function makeTexture(canvas, { srgb = true, repeatX = 1, repeatY = 1, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Convert a grayscale Float32Array heightfield (w x h, tileable) into a tangent-space normal map canvas
function heightFieldToNormalCanvas(hField, w, h, strength = 2.2) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    const ym = (y - 1 + h) % h, yp = (y + 1) % h;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w, xp = (x + 1) % w;
      const dx = (hField[y * w + xp] - hField[y * w + xm]) * strength;
      const dy = (hField[yp * w + x] - hField[ym * w + x]) * strength;
      const dz = 1.0;
      const inv = 1.0 / Math.hypot(dx, dy, dz);
      const idx = (y * w + x) * 4;
      d[idx]     = clampByte((-dx * inv * 0.5 + 0.5) * 255);
      d[idx + 1] = clampByte((-dy * inv * 0.5 + 0.5) * 255);
      d[idx + 2] = clampByte(( dz * inv * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ============================================================================
// 1. ASHLAR STONE GENERATOR (Limestone, Saxon Sandstone, Dark Rusticated Stone)
// ============================================================================
function buildAshlarMaps({
  w = 512, h = 512, rows = 8, cols = 4,
  baseRGB = [226, 214, 194], varRGB = [18, 16, 14], mortarRGB = [125, 115, 100],
  grainAmp = 14, mortarPx = 3, bevelPx = 4, normalStrength = 3.0,
  roughBase = 0.76, seed = 11, dampBottom = false
}) {
  const cAlb = document.createElement('canvas'); cAlb.width = w; cAlb.height = h;
  const gAlb = cAlb.getContext('2d');
  const imgAlb = gAlb.createImageData(w, h);

  const cRgh = document.createElement('canvas'); cRgh.width = w; cRgh.height = h;
  const gRgh = cRgh.getContext('2d');
  const imgRgh = gRgh.createImageData(w, h);

  const hField = new Float32Array(w * h);
  const rowH = h / rows;
  const colW = w / cols;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const rIdx = Math.floor(y / rowH);
    const localY = y - rIdx * rowH;
    const offset = (rIdx % 2) * (colW * 0.5);
    const streak = tileNoise2(0.5, v, 4, 8, seed + 51);

    for (let x = 0; x < w; x++) {
      const u = x / w;
      const sx = (x + offset) % w;
      const cIdx = Math.floor(sx / colW);
      const localX = sx - cIdx * colW;

      const distEdgeX = Math.min(localX, colW - localX);
      const distEdgeY = Math.min(localY, rowH - localY);
      const distEdge = Math.min(distEdgeX, distEdgeY);

      const nFine = tileFbm(u, v, 16, 4, seed);
      const nMacro = tileFbm(u, v, 4, 3, seed + 7);
      const bHash = hash2(cIdx, rIdx, seed + 3);
      const bHash2 = hash2(cIdx + 17, rIdx + 29, seed + 5);

      const isMortar = distEdge < mortarPx;
      const bevel = Math.min(1, Math.max(0, (distEdge - mortarPx) / bevelPx));

      let r, g, b, rough, hVal;
      if (isMortar) {
        const mNoise = (nFine - 0.5) * 22;
        r = mortarRGB[0] + mNoise;
        g = mortarRGB[1] + mNoise;
        b = mortarRGB[2] + mNoise;
        rough = 0.95;
        hVal = 0.12 + nFine * 0.08;
      } else {
        const shade = (bHash - 0.5) * 2;
        const warm = (bHash2 - 0.5) * 1.2;
        const grain = (nFine - 0.5) * grainAmp + (nMacro - 0.5) * (grainAmp * 1.2);
        const weather = (streak - 0.5) * 10;
        const ao = 0.84 + 0.16 * bevel;
        r = (baseRGB[0] + shade * varRGB[0] + warm * 8 + grain - weather) * ao;
        g = (baseRGB[1] + shade * varRGB[1] + warm * 3 + grain - weather) * ao;
        b = (baseRGB[2] + shade * varRGB[2] - warm * 6 + grain - weather) * ao;
        rough = roughBase + (nFine - 0.5) * 0.16 + (1 - bevel) * 0.12;
        hVal = 0.45 + bevel * 0.42 + (nFine - 0.5) * 0.18 + (bHash - 0.5) * 0.08;
      }

      if (dampBottom && v > 0.65) {
        const damp = Math.min(1, (v - 0.65) / 0.35);
        r *= 1 - damp * 0.38;
        g *= 1 - damp * 0.34;
        b *= 1 - damp * 0.30;
        rough = Math.max(0.28, rough - damp * 0.35);
      }

      const idx = (y * w + x) * 4;
      imgAlb.data[idx]     = clampByte(r);
      imgAlb.data[idx + 1] = clampByte(g);
      imgAlb.data[idx + 2] = clampByte(b);
      imgAlb.data[idx + 3] = 255;

      const rByte = clampByte(Math.min(1, Math.max(0.15, rough)) * 255);
      imgRgh.data[idx] = imgRgh.data[idx + 1] = imgRgh.data[idx + 2] = rByte;
      imgRgh.data[idx + 3] = 255;
      hField[y * w + x] = hVal;
    }
  }
  gAlb.putImageData(imgAlb, 0, 0);
  gRgh.putImageData(imgRgh, 0, 0);
  const cNrm = heightFieldToNormalCanvas(hField, w, h, normalStrength);
  return { cAlb, cNrm, cRgh };
}

// ============================================================================
// 2. CARVED WHITE MARBLE & TRAVERTINE GENERATOR
// ============================================================================
function buildMarbleMaps(w = 512, h = 512, seed = 41) {
  const cAlb = document.createElement('canvas'); cAlb.width = w; cAlb.height = h;
  const gAlb = cAlb.getContext('2d');
  const imgAlb = gAlb.createImageData(w, h);
  const cRgh = document.createElement('canvas'); cRgh.width = w; cRgh.height = h;
  const gRgh = cRgh.getContext('2d');
  const imgRgh = gRgh.createImageData(w, h);
  const hField = new Float32Array(w * h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const n1 = tileFbm(u, v, 4, 4, seed);
      const n2 = tileFbm(u, v, 10, 3, seed + 13);
      const veinWave = Math.sin((u * 3 + v * 2 + n1 * 1.9) * Math.PI * 2);
      const vein = Math.pow(Math.max(0, 1 - Math.abs(veinWave)), 7.0);
      const microVein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u * 6 - v * 4 + n2 * 2.2) * Math.PI * 2))), 10.0);

      let r = 243 - vein * 42 - microVein * 22 + (n1 - 0.5) * 10;
      let g = 238 - vein * 40 - microVein * 20 + (n1 - 0.5) * 9;
      let b = 228 - vein * 34 - microVein * 18 + (n1 - 0.5) * 8;

      const idx = (y * w + x) * 4;
      imgAlb.data[idx] = clampByte(r);
      imgAlb.data[idx + 1] = clampByte(g);
      imgAlb.data[idx + 2] = clampByte(b);
      imgAlb.data[idx + 3] = 255;

      const rgh = 0.28 + vein * 0.18 + (n2 - 0.5) * 0.08;
      const rb = clampByte(rgh * 255);
      imgRgh.data[idx] = imgRgh.data[idx + 1] = imgRgh.data[idx + 2] = rb;
      imgRgh.data[idx + 3] = 255;
      hField[y * w + x] = 0.7 - vein * 0.15 + (n2 - 0.5) * 0.06;
    }
  }
  gAlb.putImageData(imgAlb, 0, 0);
  gRgh.putImageData(imgRgh, 0, 0);
  return { cAlb, cNrm: heightFieldToNormalCanvas(hField, w, h, 1.3), cRgh };
}

// ============================================================================
// 3. CLASSICAL BAROQUE & GRÜNDERZEIT WINDOW FACADE GENERATOR (Albedo + Normal + Roughness + Emissive)
// ============================================================================
function buildWindowFacadeMaps({
  w = 512, h = 512, floors = 4, bays = 4,
  wallRGB = [224, 212, 192], trimRGB = [240, 232, 216],
  seed = 73, litChance = 0.68, arched = true
}) {
  const cAlb = document.createElement('canvas'); cAlb.width = w; cAlb.height = h;
  const gAlb = cAlb.getContext('2d');
  const cRgh = document.createElement('canvas'); cRgh.width = w; cRgh.height = h;
  const gRgh = cRgh.getContext('2d');
  const cEmi = document.createElement('canvas'); cEmi.width = w; cEmi.height = h;
  const gEmi = cEmi.getContext('2d');
  const hField = new Float32Array(w * h);

  // Base stone plaster / ashlar wall
  gAlb.fillStyle = `rgb(${wallRGB[0]},${wallRGB[1]},${wallRGB[2]})`;
  gAlb.fillRect(0, 0, w, h);
  gRgh.fillStyle = 'rgb(205,205,205)'; // matte stone
  gRgh.fillRect(0, 0, w, h);
  gEmi.fillStyle = '#000000';
  gEmi.fillRect(0, 0, w, h);

  // Subtle horizontal ashlar rustication & weathering
  const imgAlb = gAlb.getImageData(0, 0, w, h);
  for (let y = 0; y < h; y++) {
    const v = y / h;
    const isJoint = (y % 16) === 0;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const n = (tileFbm(u, v, 12, 3, seed) - 0.5) * 18;
      const idx = (y * w + x) * 4;
      const d = isJoint ? -14 : 0;
      imgAlb.data[idx]     = clampByte(imgAlb.data[idx] + n + d);
      imgAlb.data[idx + 1] = clampByte(imgAlb.data[idx + 1] + n + d);
      imgAlb.data[idx + 2] = clampByte(imgAlb.data[idx + 2] + n + d);
      hField[y * w + x] = isJoint ? 0.52 : 0.65 + (n / 180);
    }
  }
  gAlb.putImageData(imgAlb, 0, 0);

  const floorH = h / floors;
  const bayW = w / bays;
  const trimCss = `rgb(${trimRGB[0]},${trimRGB[1]},${trimRGB[2]})`;
  const shadowCss = `rgb(${Math.max(0, wallRGB[0] - 55)},${Math.max(0, wallRGB[1] - 55)},${Math.max(0, wallRGB[2] - 55)})`;

  for (let f = 0; f < floors; f++) {
    const fy = f * floorH;
    // Horizontal stone stringcourse / cornice band between floors
    gAlb.fillStyle = trimCss;
    gAlb.fillRect(0, fy, w, 7);
    gAlb.fillStyle = shadowCss;
    gAlb.fillRect(0, fy + 7, w, 3);
    for (let y = Math.floor(fy); y < Math.min(h, Math.floor(fy + 7)); y++) {
      for (let x = 0; x < w; x++) hField[y * w + x] = 0.88;
    }

    for (let b = 0; b < bays; b++) {
      const bx = b * bayW;
      const wx = bx + bayW * 0.22;
      const ww = bayW * 0.56;
      const wy = fy + floorH * 0.22;
      const wh = floorH * 0.58;

      // Stone surround & pediment lintel
      gAlb.fillStyle = trimCss;
      gAlb.fillRect(wx - 5, wy - 7, ww + 10, wh + 14);
      // Projecting sill
      gAlb.fillRect(wx - 8, wy + wh + 5, ww + 16, 6);
      gAlb.fillStyle = shadowCss;
      gAlb.fillRect(wx - 8, wy + wh + 11, ww + 16, 4);

      // Deep dark recessed reveal
      gAlb.fillStyle = '#152232';
      gAlb.fillRect(wx, wy, ww, wh);

      // Reflective window glass interior gradient
      const litRoll = hash2(b + 3, f + 7, seed + 19);
      const isLit = litRoll < litChance;
      const warmShift = hash2(b + 11, f + 13, seed + 29);

      const glassGrad = gAlb.createLinearGradient(wx, wy, wx, wy + wh);
      if (isLit) {
        glassGrad.addColorStop(0, '#2a3a4e');
        glassGrad.addColorStop(0.45, '#4b453b');
        glassGrad.addColorStop(1, '#7a5c38');
      } else {
        glassGrad.addColorStop(0, '#17293d');
        glassGrad.addColorStop(0.55, '#253d54');
        glassGrad.addColorStop(1, '#121d2b');
      }
      gAlb.fillStyle = glassGrad;
      gAlb.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);

      // Arched top spandrel shadow
      if (arched) {
        gAlb.fillStyle = trimCss;
        gAlb.beginPath();
        gAlb.moveTo(wx, wy);
        gAlb.lineTo(wx + ww, wy);
        gAlb.lineTo(wx + ww, wy + 12);
        gAlb.quadraticCurveTo(wx + ww * 0.5, wy - 2, wx, wy + 12);
        gAlb.closePath();
        gAlb.fill();
      }

      // Glossy glass in roughness map (very low roughness = strong sky reflection!)
      gRgh.fillStyle = 'rgb(24,24,24)';
      gRgh.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);

      // Recessed heightfield for window opening + raised sill/surround
      const x0 = Math.max(0, Math.floor(wx)), x1 = Math.min(w, Math.ceil(wx + ww));
      const y0 = Math.max(0, Math.floor(wy)), y1 = Math.min(h, Math.ceil(wy + wh));
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          hField[yy * w + xx] = 0.14;
        }
      }

      // Emissive warm amber interior glow (shines richly at Golden Hour & Dusk!)
      if (isLit) {
        const emiGrad = gEmi.createLinearGradient(wx, wy, wx, wy + wh);
        const rTop = Math.round(255 * (0.72 + warmShift * 0.22));
        const gTop = Math.round(188 * (0.68 + warmShift * 0.20));
        const bTop = Math.round(92 * (0.55 + warmShift * 0.25));
        emiGrad.addColorStop(0, `rgb(${Math.round(rTop * 0.45)},${Math.round(gTop * 0.42)},${Math.round(bTop * 0.38)})`);
        emiGrad.addColorStop(0.55, `rgb(${rTop},${gTop},${bTop})`);
        emiGrad.addColorStop(1, `rgb(${Math.round(rTop * 0.85)},${Math.round(gTop * 0.72)},${Math.round(bTop * 0.50)})`);
        gEmi.fillStyle = emiGrad;
        gEmi.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);
      }

      // Classical crisp stone/wood muntin bars (crossbars) on albedo, roughness, and emissive mask
      gAlb.fillStyle = trimCss;
      gRgh.fillStyle = 'rgb(190,190,190)';
      gEmi.fillStyle = '#000000';
      // Vertical center mullion
      const mx = wx + ww * 0.5 - 1.5;
      gAlb.fillRect(mx, wy + 2, 3, wh - 4);
      gRgh.fillRect(mx, wy + 2, 3, wh - 4);
      gEmi.fillRect(mx, wy + 2, 3, wh - 4);
      // Horizontal transoms
      for (const t of [0.36, 0.68]) {
        const ty = wy + wh * t - 1.2;
        gAlb.fillRect(wx + 2, ty, ww - 4, 2.5);
        gRgh.fillRect(wx + 2, ty, ww - 4, 2.5);
        gEmi.fillRect(wx + 2, ty, ww - 4, 2.5);
      }
    }
  }

  return {
    cAlb,
    cNrm: heightFieldToNormalCanvas(hField, w, h, 3.2),
    cRgh,
    cEmi
  };
}

// ============================================================================
// 4. STANDING-SEAM SLATE / COPPER / TERRACOTTA ROOFS
// ============================================================================
function buildRoofMaps({
  w = 512, h = 512, mode = 'slate', seed = 91
}) {
  const cAlb = document.createElement('canvas'); cAlb.width = w; cAlb.height = h;
  const gAlb = cAlb.getContext('2d');
  const imgAlb = gAlb.createImageData(w, h);
  const cRgh = document.createElement('canvas'); cRgh.width = w; cRgh.height = h;
  const gRgh = cRgh.getContext('2d');
  const imgRgh = gRgh.createImageData(w, h);
  const hField = new Float32Array(w * h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const n = tileFbm(u, v, 10, 4, seed);
      const n2 = tileFbm(u, v, 24, 3, seed + 17);
      let r, g, b, rgh, hv;

      if (mode === 'copper') {
        // Standing-seam weathered verdigris copper
        const seamDist = Math.abs(((x % 32) / 32) - 0.5);
        const isSeam = seamDist > 0.44;
        const ox = n * 0.7 + n2 * 0.3;
        r = 62 + ox * 34 - (isSeam ? 16 : 0);
        g = 114 + ox * 38 - (isSeam ? 20 : 0);
        b = 100 + ox * 30 - (isSeam ? 16 : 0);
        rgh = isSeam ? 0.36 : 0.44 + ox * 0.20;
        hv = isSeam ? 0.92 : 0.45 + (n - 0.5) * 0.1;
      } else if (mode === 'terracotta') {
        // Overlapping European clay tiles
        const row = Math.floor(y / 16);
        const col = Math.floor((x + (row % 2) * 8) / 16);
        const ly = (y % 16) / 16;
        const lx = ((x + (row % 2) * 8) % 16) / 16;
        const hTile = hash2(col, row, seed);
        const curve = Math.sin(lx * Math.PI);
        const lap = ly < 0.14 ? 0.65 : 1.0;
        r = (146 + (hTile - 0.5) * 34 + (n - 0.5) * 18) * lap * (0.85 + 0.15 * curve);
        g = (78 + (hTile - 0.5) * 20 + (n - 0.5) * 12) * lap * (0.85 + 0.15 * curve);
        b = (56 + (hTile - 0.5) * 16 + (n - 0.5) * 10) * lap * (0.85 + 0.15 * curve);
        rgh = 0.72 + (n2 - 0.5) * 0.14;
        hv = 0.35 + curve * 0.45 * lap;
      } else {
        // Dark imperial European slate shingles with subtle ribs
        const row = Math.floor(y / 18);
        const col = Math.floor((x + (row % 2) * 12) / 24);
        const ly = (y % 18) / 18;
        const hTile = hash2(col, row, seed);
        const lap = ly < 0.12 ? 0.62 : 1.0;
        r = (42 + (hTile - 0.5) * 16 + (n - 0.5) * 10) * lap;
        g = (54 + (hTile - 0.5) * 18 + (n - 0.5) * 10) * lap;
        b = (72 + (hTile - 0.5) * 20 + (n - 0.5) * 12) * lap;
        rgh = 0.48 + (hTile - 0.5) * 0.14 + (n2 - 0.5) * 0.10;
        hv = (0.4 + (1 - ly) * 0.35 + (hTile - 0.5) * 0.08) * lap;
      }

      const idx = (y * w + x) * 4;
      imgAlb.data[idx] = clampByte(r);
      imgAlb.data[idx + 1] = clampByte(g);
      imgAlb.data[idx + 2] = clampByte(b);
      imgAlb.data[idx + 3] = 255;
      const rb = clampByte(Math.min(1, Math.max(0.15, rgh)) * 255);
      imgRgh.data[idx] = imgRgh.data[idx + 1] = imgRgh.data[idx + 2] = rb;
      imgRgh.data[idx + 3] = 255;
      hField[y * w + x] = hv;
    }
  }
  gAlb.putImageData(imgAlb, 0, 0);
  gRgh.putImageData(imgRgh, 0, 0);
  return { cAlb, cNrm: heightFieldToNormalCanvas(hField, w, h, 2.8), cRgh };
}

// ============================================================================
// 5. EUROPEAN COBBLESTONE, PLAZA PAVING, GRASS & HAMMERED GOLD
// ============================================================================
function buildCobbleMaps(w = 512, h = 512, seed = 131) {
  const cAlb = document.createElement('canvas'); cAlb.width = w; cAlb.height = h;
  const gAlb = cAlb.getContext('2d');
  const imgAlb = gAlb.createImageData(w, h);
  const cRgh = document.createElement('canvas'); cRgh.width = w; cRgh.height = h;
  const gRgh = cRgh.getContext('2d');
  const imgRgh = gRgh.createImageData(w, h);
  const hField = new Float32Array(w * h);

  const cellW = 16, cellH = 12;
  for (let y = 0; y < h; y++) {
    const v = y / h;
    const row = Math.floor(y / cellH);
    const ly = (y % cellH) / cellH;
    const off = (row % 2) * (cellW * 0.5);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const sx = (x + off) % w;
      const col = Math.floor(sx / cellW);
      const lx = (sx % cellW) / cellW;
      const hC = hash2(col, row, seed);
      const n = tileFbm(u, v, 16, 3, seed + 5);

      const ex = Math.min(lx, 1 - lx);
      const ey = Math.min(ly, 1 - ly);
      const edge = Math.min(ex, ey);
      const isMortar = edge < 0.12;

      let r, g, b, rgh, hv;
      if (isMortar) {
        r = 78 + n * 18; g = 74 + n * 16; b = 68 + n * 14;
        rgh = 0.94; hv = 0.12;
      } else {
        const dome = Math.min(1, (edge - 0.12) / 0.25);
        const tone = 148 + (hC - 0.5) * 44 + (n - 0.5) * 18;
        r = tone * 1.03;
        g = tone * 0.98;
        b = tone * 0.91;
        rgh = 0.62 + (1 - dome) * 0.22 + (hC - 0.5) * 0.10;
        hv = 0.45 + dome * 0.48;
      }
      const idx = (y * w + x) * 4;
      imgAlb.data[idx] = clampByte(r);
      imgAlb.data[idx + 1] = clampByte(g);
      imgAlb.data[idx + 2] = clampByte(b);
      imgAlb.data[idx + 3] = 255;
      const rb = clampByte(rgh * 255);
      imgRgh.data[idx] = imgRgh.data[idx + 1] = imgRgh.data[idx + 2] = rb;
      imgRgh.data[idx + 3] = 255;
      hField[y * w + x] = hv;
    }
  }
  gAlb.putImageData(imgAlb, 0, 0);
  gRgh.putImageData(imgRgh, 0, 0);
  return { cAlb, cNrm: heightFieldToNormalCanvas(hField, w, h, 3.2), cRgh };
}

function buildGrassMaps(w = 512, h = 512, seed = 151) {
  const cAlb = document.createElement('canvas'); cAlb.width = w; cAlb.height = h;
  const gAlb = cAlb.getContext('2d');
  const imgAlb = gAlb.createImageData(w, h);
  const hField = new Float32Array(w * h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const macro = tileFbm(u, v, 6, 4, seed);
      const blades = tileFbm(u, v, 32, 3, seed + 23);
      // Natural desaturated European meadow/parkland greens (never neon cartoon green)
      const r = 74 + macro * 34 + (blades - 0.5) * 20;
      const g = 98 + macro * 38 + (blades - 0.5) * 22;
      const b = 56 + macro * 18 + (blades - 0.5) * 14;
      const idx = (y * w + x) * 4;
      imgAlb.data[idx] = clampByte(r);
      imgAlb.data[idx + 1] = clampByte(g);
      imgAlb.data[idx + 2] = clampByte(b);
      imgAlb.data[idx + 3] = 255;
      hField[y * w + x] = blades * 0.7 + macro * 0.3;
    }
  }
  gAlb.putImageData(imgAlb, 0, 0);
  return { cAlb, cNrm: heightFieldToNormalCanvas(hField, w, h, 1.8) };
}

function buildWaterNormalCanvas(w = 512, h = 512, seed = 211) {
  const hField = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const w1 = tileFbm(u, v, 8, 4, seed);
      const w2 = Math.sin((u * 6 + v * 2 + w1 * 0.7) * Math.PI * 2) * 0.18;
      const w3 = Math.cos((u * 3 - v * 9 + w1 * 0.5) * Math.PI * 2) * 0.12;
      hField[y * w + x] = w1 * 0.7 + w2 + w3;
    }
  }
  return heightFieldToNormalCanvas(hField, w, h, 2.4);
}

function buildHammeredMetalNormalCanvas(w = 256, h = 256, seed = 241) {
  const hField = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      hField[y * w + x] = tileFbm(u, v, 14, 3, seed);
    }
  }
  return heightFieldToNormalCanvas(hField, w, h, 1.1);
}

// ============================================================================
// PUBLIC: CREATE REUSABLE PBR MATERIAL LIBRARY
// ============================================================================
let _cachedPbrLib = null;

export function createPbrLibrary(renderer) {
  if (_cachedPbrLib) return _cachedPbrLib;
  const maxAniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  const opt = (rx, ry, srgb = true) => ({ srgb, repeatX: rx, repeatY: ry, anisotropy: maxAniso });

  // 1. Weathered Ashlar Limestone (Cream Imperial Stone)
  const creamMaps = buildAshlarMaps({
    rows: 8, cols: 4, baseRGB: [228, 217, 198], varRGB: [15, 14, 12], mortarRGB: [145, 134, 118],
    grainAmp: 13, mortarPx: 2.5, bevelPx: 3.5, normalStrength: 2.6, roughBase: 0.74, seed: 11
  });
  const cream = new THREE.MeshStandardMaterial({
    map: makeTexture(creamMaps.cAlb, opt(2, 2, true)),
    normalMap: makeTexture(creamMaps.cNrm, opt(2, 2, false)),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: makeTexture(creamMaps.cRgh, opt(2, 2, false)),
    roughness: 1.0, metalness: 0.04
  });

  // 2. Saxon Sandstone (Elbsandstein)
  const sandMaps = buildAshlarMaps({
    rows: 8, cols: 4, baseRGB: [204, 185, 155], varRGB: [20, 17, 14], mortarRGB: [122, 108, 90],
    grainAmp: 16, mortarPx: 3, bevelPx: 4, normalStrength: 3.0, roughBase: 0.80, seed: 23
  });
  const sandstone = new THREE.MeshStandardMaterial({
    map: makeTexture(sandMaps.cAlb, opt(2, 2, true)),
    normalMap: makeTexture(sandMaps.cNrm, opt(2, 2, false)),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: makeTexture(sandMaps.cRgh, opt(2, 2, false)),
    roughness: 1.0, metalness: 0.04
  });

  // 3. Dark Rusticated Granite / Plinth Stone
  const darkMaps = buildAshlarMaps({
    rows: 6, cols: 3, baseRGB: [134, 126, 116], varRGB: [18, 16, 14], mortarRGB: [72, 68, 62],
    grainAmp: 18, mortarPx: 3.5, bevelPx: 5, normalStrength: 3.6, roughBase: 0.86, seed: 37
  });
  const stoneDark = new THREE.MeshStandardMaterial({
    map: makeTexture(darkMaps.cAlb, opt(2, 2, true)),
    normalMap: makeTexture(darkMaps.cNrm, opt(2, 2, false)),
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: makeTexture(darkMaps.cRgh, opt(2, 2, false)),
    roughness: 1.0, metalness: 0.06
  });

  // 4. Granitic Riverfront Quay Masonry (damp weathered waterline)
  const quayMaps = buildAshlarMaps({
    rows: 6, cols: 3, baseRGB: [164, 152, 134], varRGB: [18, 16, 14], mortarRGB: [88, 82, 74],
    grainAmp: 16, mortarPx: 3, bevelPx: 4, normalStrength: 3.4, roughBase: 0.82, seed: 47, dampBottom: true
  });
  const quayStone = new THREE.MeshStandardMaterial({
    map: makeTexture(quayMaps.cAlb, opt(2, 1, true)),
    normalMap: makeTexture(quayMaps.cNrm, opt(2, 1, false)),
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: makeTexture(quayMaps.cRgh, opt(2, 1, false)),
    roughness: 1.0, metalness: 0.05
  });

  // 5. Carved White Marble & Travertine
  const marbleMaps = buildMarbleMaps(512, 512, 41);
  const marble = new THREE.MeshStandardMaterial({
    map: makeTexture(marbleMaps.cAlb, opt(2, 2, true)),
    normalMap: makeTexture(marbleMaps.cNrm, opt(2, 2, false)),
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: makeTexture(marbleMaps.cRgh, opt(2, 2, false)),
    roughness: 0.85, metalness: 0.06
  });

  // 6. Brushed & Hammered Imperial Gold Leaf (#C59B27 & #E6C25A)
  const goldNrmTex = makeTexture(buildHammeredMetalNormalCanvas(256, 256, 241), opt(3, 3, false));
  const gold = new THREE.MeshStandardMaterial({
    color: 0xC99E2C, roughness: 0.24, metalness: 0.88,
    normalMap: goldNrmTex, normalScale: new THREE.Vector2(0.28, 0.28),
    envMapIntensity: 1.45
  });
  const goldBright = new THREE.MeshStandardMaterial({
    color: 0xE5C158, roughness: 0.20, metalness: 0.92,
    normalMap: goldNrmTex, normalScale: new THREE.Vector2(0.22, 0.22),
    envMapIntensity: 1.65
  });

  // 7. Imperial Navy & Crimson Architectural Finishes
  const navy = new THREE.MeshStandardMaterial({
    color: 0x162C4B, roughness: 0.42, metalness: 0.28,
    normalMap: goldNrmTex, normalScale: new THREE.Vector2(0.18, 0.18),
    envMapIntensity: 1.1
  });
  const crimson = new THREE.MeshStandardMaterial({
    color: 0x8E1D30, roughness: 0.56, metalness: 0.12,
    normalMap: makeTexture(creamMaps.cNrm, opt(2, 2, false)), normalScale: new THREE.Vector2(0.35, 0.35)
  });

  // 8. Roofs: Standing-Seam Dark Slate, Weathered Verdigris Copper, European Terracotta
  const slateMaps = buildRoofMaps({ mode: 'slate', seed: 91 });
  const roofSlate = new THREE.MeshStandardMaterial({
    map: makeTexture(slateMaps.cAlb, opt(3, 3, true)),
    normalMap: makeTexture(slateMaps.cNrm, opt(3, 3, false)),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: makeTexture(slateMaps.cRgh, opt(3, 3, false)),
    roughness: 1.0, metalness: 0.16, envMapIntensity: 1.15
  });

  const copperMaps = buildRoofMaps({ mode: 'copper', seed: 103 });
  const roofCopper = new THREE.MeshStandardMaterial({
    map: makeTexture(copperMaps.cAlb, opt(3, 3, true)),
    normalMap: makeTexture(copperMaps.cNrm, opt(3, 3, false)),
    normalScale: new THREE.Vector2(0.80, 0.80),
    roughnessMap: makeTexture(copperMaps.cRgh, opt(3, 3, false)),
    roughness: 1.0, metalness: 0.42, envMapIntensity: 1.25
  });

  const terraMaps = buildRoofMaps({ mode: 'terracotta', seed: 117 });
  const roofTerracotta = new THREE.MeshStandardMaterial({
    map: makeTexture(terraMaps.cAlb, opt(3, 3, true)),
    normalMap: makeTexture(terraMaps.cNrm, opt(3, 3, false)),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: makeTexture(terraMaps.cRgh, opt(3, 3, false)),
    roughness: 1.0, metalness: 0.05
  });

  // 9. Multi-Pane Classical Baroque Window Facades (Palace + 3 Gründerzeit Urban Variations)
  const makeFacadeMat = (opts, rx = 1, ry = 1) => {
    const fm = buildWindowFacadeMaps(opts);
    return new THREE.MeshStandardMaterial({
      map: makeTexture(fm.cAlb, opt(rx, ry, true)),
      normalMap: makeTexture(fm.cNrm, opt(rx, ry, false)),
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: makeTexture(fm.cRgh, opt(rx, ry, false)),
      roughness: 1.0, metalness: 0.10,
      emissive: new THREE.Color(0xFFBE6B),
      emissiveMap: makeTexture(fm.cEmi, opt(rx, ry, true)),
      emissiveIntensity: 0.42,
      envMapIntensity: 1.25
    });
  };

  const facadePalace = makeFacadeMat({
    floors: 3, bays: 5, wallRGB: [226, 214, 194], trimRGB: [244, 237, 224], seed: 73, litChance: 0.78, arched: true
  }, 2, 1);
  const facadeTownhouseCream = makeFacadeMat({
    floors: 5, bays: 6, wallRGB: [224, 212, 192], trimRGB: [242, 235, 222], seed: 79, litChance: 0.62, arched: true
  }, 1, 1);
  const facadeTownhouseOchre = makeFacadeMat({
    floors: 5, bays: 6, wallRGB: [210, 188, 152], trimRGB: [238, 228, 208], seed: 83, litChance: 0.60, arched: false
  }, 1, 1);
  const facadeTownhouseRose = makeFacadeMat({
    floors: 5, bays: 6, wallRGB: [198, 174, 158], trimRGB: [236, 226, 216], seed: 89, litChance: 0.58, arched: true
  }, 1, 1);

  // Dark Reflective Cathedral / Tall Lancet Window Material
  const windowGlass = new THREE.MeshStandardMaterial({
    color: 0x1A2E44, roughness: 0.10, metalness: 0.35,
    emissive: new THREE.Color(0xFFA94D), emissiveIntensity: 0.38,
    envMapIntensity: 1.6
  });

  // 10. European Cobblestone, Formal Plaza Paving & Parkland Grass
  const cobbleMaps = buildCobbleMaps(512, 512, 131);
  const cobble = new THREE.MeshStandardMaterial({
    map: makeTexture(cobbleMaps.cAlb, opt(8, 8, true)),
    normalMap: makeTexture(cobbleMaps.cNrm, opt(8, 8, false)),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: makeTexture(cobbleMaps.cRgh, opt(8, 8, false)),
    roughness: 1.0, metalness: 0.04
  });

  const paveMaps = buildAshlarMaps({
    rows: 6, cols: 6, baseRGB: [214, 203, 184], varRGB: [12, 11, 10], mortarRGB: [138, 128, 112],
    grainAmp: 10, mortarPx: 2, bevelPx: 2.5, normalStrength: 2.0, roughBase: 0.78, seed: 139
  });
  const pavePlaza = new THREE.MeshStandardMaterial({
    map: makeTexture(paveMaps.cAlb, opt(6, 6, true)),
    normalMap: makeTexture(paveMaps.cNrm, opt(6, 6, false)),
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: makeTexture(paveMaps.cRgh, opt(6, 6, false)),
    roughness: 1.0, metalness: 0.04
  });

  const grassMaps = buildGrassMaps(512, 512, 151);
  const grass = new THREE.MeshStandardMaterial({
    map: makeTexture(grassMaps.cAlb, opt(10, 10, true)),
    normalMap: makeTexture(grassMaps.cNrm, opt(10, 10, false)),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.94, metalness: 0.0
  });
  const grassTerrainTex = makeTexture(grassMaps.cAlb, opt(26, 26, true));
  const grassTerrainNrm = makeTexture(grassMaps.cNrm, opt(26, 26, false));

  const hedge = new THREE.MeshStandardMaterial({
    color: 0x355332,
    normalMap: makeTexture(grassMaps.cNrm, opt(4, 4, false)),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.90, metalness: 0.0
  });

  // 11. Reflective Animated Elbe River & Canal Water
  const waterNrmTex = makeTexture(buildWaterNormalCanvas(512, 512, 211), opt(24, 24, false));
  const water = new THREE.MeshPhysicalMaterial({
    color: 0x173B4E,
    roughness: 0.11,
    metalness: 0.16,
    reflectivity: 0.92,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
    normalMap: waterNrmTex,
    normalScale: new THREE.Vector2(0.52, 0.52),
    envMapIntensity: 1.55,
    transparent: true,
    opacity: 0.94
  });

  // 12. Warm Glowing Streetlamp Lantern Glass & Wrought Iron
  const lanternGlow = new THREE.MeshStandardMaterial({
    color: 0xFFF3D4,
    emissive: new THREE.Color(0xFFC46B),
    emissiveIntensity: 1.6,
    roughness: 0.25, metalness: 0.05
  });
  const wroughtIron = new THREE.MeshStandardMaterial({
    color: 0x1C242B, roughness: 0.42, metalness: 0.72, envMapIntensity: 1.1
  });

  const emissiveMaterials = [facadePalace, facadeTownhouseCream, facadeTownhouseOchre, facadeTownhouseRose, windowGlass];

  function setEmissiveForMode(mode) {
    const winInt = mode === 'dusk' ? 2.35 : mode === 'golden' ? 0.55 : 0.04;
    const lampInt = mode === 'dusk' ? 4.2 : mode === 'golden' ? 1.8 : 0.25;
    for (const m of emissiveMaterials) m.emissiveIntensity = winInt;
    lanternGlow.emissiveIntensity = lampInt;
    water.color.set(mode === 'dusk' ? 0x0C2033 : mode === 'golden' ? 0x193B4E : 0x1B4C66);
  }

  function tick(t) {
    waterNrmTex.offset.set(t * 0.008, -t * 0.014);
  }

  // 13. Pure White Portland Stone (Albion) + Dutch Baroque Brick (Rhenania) + Nordic Coastal Granite (Nordia/Scandia)
  const portlandMaps = buildAshlarMaps({
    rows: 8, cols: 4, baseRGB: [246, 244, 238], varRGB: [8, 8, 7], mortarRGB: [204, 200, 192],
    grainAmp: 8, mortarPx: 2, bevelPx: 3, normalStrength: 2.0, roughBase: 0.64, seed: 257
  });
  const portlandWhite = new THREE.MeshStandardMaterial({
    map: makeTexture(portlandMaps.cAlb, opt(2, 2, true)),
    normalMap: makeTexture(portlandMaps.cNrm, opt(2, 2, false)),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: makeTexture(portlandMaps.cRgh, opt(2, 2, false)),
    roughness: 1.0, metalness: 0.04, envMapIntensity: 1.15
  });

  const portlandRustMaps = buildAshlarMaps({
    rows: 6, cols: 3, baseRGB: [236, 233, 226], varRGB: [10, 10, 9], mortarRGB: [176, 172, 164],
    grainAmp: 10, mortarPx: 3.5, bevelPx: 5, normalStrength: 3.2, roughBase: 0.72, seed: 263
  });
  const portlandRusticated = new THREE.MeshStandardMaterial({
    map: makeTexture(portlandRustMaps.cAlb, opt(2, 2, true)),
    normalMap: makeTexture(portlandRustMaps.cNrm, opt(2, 2, false)),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: makeTexture(portlandRustMaps.cRgh, opt(2, 2, false)),
    roughness: 1.0, metalness: 0.04
  });

  const brickMaps = buildAshlarMaps({
    rows: 14, cols: 7, baseRGB: [152, 82, 62], varRGB: [22, 14, 10], mortarRGB: [196, 186, 168],
    grainAmp: 14, mortarPx: 2.2, bevelPx: 2.5, normalStrength: 2.8, roughBase: 0.84, seed: 271
  });
  const dutchBrick = new THREE.MeshStandardMaterial({
    map: makeTexture(brickMaps.cAlb, opt(3, 3, true)),
    normalMap: makeTexture(brickMaps.cNrm, opt(3, 3, false)),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: makeTexture(brickMaps.cRgh, opt(3, 3, false)),
    roughness: 1.0, metalness: 0.03
  });

  const nordicMaps = buildAshlarMaps({
    rows: 6, cols: 3, baseRGB: [132, 134, 138], varRGB: [18, 17, 16], mortarRGB: [78, 80, 86],
    grainAmp: 18, mortarPx: 3, bevelPx: 4, normalStrength: 3.4, roughBase: 0.82, seed: 277
  });
  const nordicGranite = new THREE.MeshStandardMaterial({
    map: makeTexture(nordicMaps.cAlb, opt(2, 2, true)),
    normalMap: makeTexture(nordicMaps.cNrm, opt(2, 2, false)),
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: makeTexture(nordicMaps.cRgh, opt(2, 2, false)),
    roughness: 1.0, metalness: 0.08
  });

  _cachedPbrLib = {
    cream, sandstone, stoneDark, quayStone, marble,
    portlandWhite, portlandRusticated, dutchBrick, nordicGranite,
    gold, goldBright, navy, crimson,
    roofSlate, roofCopper, roofTerracotta,
    facadePalace, facadeTownhouseCream, facadeTownhouseOchre, facadeTownhouseRose, windowGlass,
    cobble, pavePlaza, grass, grassTerrainTex, grassTerrainNrm, hedge,
    water, lanternGlow, wroughtIron,
    setEmissiveForMode, tick
  };
  return _cachedPbrLib;
}

// ============================================================================
// PUBLIC: PHYSICAL SKY DOME, PMREM IBL & GOLDEN-HOUR / NOON / DUSK LIGHTING
// ============================================================================
const SKY_PRESETS = {
  golden: {
    label: 'Golden Hour',
    top: 0x26548A,
    mid: 0x6A93BC,
    horizon: 0xF3BE86,
    ground: 0x6F6D58,
    sunColor: 0xFFD093,
    sunDir: new THREE.Vector3(-0.78, 0.28, -0.56).normalize(),
    sunIntensity: 3.1,
    hemiSky: 0x9BC0E8,
    hemiGround: 0x5E4B39,
    hemiIntensity: 0.95,
    rimColor: 0x7BA6D8,
    rimIntensity: 0.42,
    fogColor: 0xDFC3A6,
    fogDensity: 0.00095,
    exposure: 1.08,
    cloudTint: 0xFFE3C0,
    cloudOpacity: 0.42,
    stars: false
  },
  noon: {
    label: 'Noon',
    top: 0x1F5BA8,
    mid: 0x69A4DB,
    horizon: 0xD6E7F5,
    ground: 0x566152,
    sunColor: 0xFFF6E6,
    sunDir: new THREE.Vector3(-0.42, 0.82, -0.39).normalize(),
    sunIntensity: 2.9,
    hemiSky: 0xC6E0FA,
    hemiGround: 0x626A58,
    hemiIntensity: 1.15,
    rimColor: 0xA8CCF0,
    rimIntensity: 0.35,
    fogColor: 0xCADBEB,
    fogDensity: 0.00048,
    exposure: 1.04,
    cloudTint: 0xFFFFFF,
    cloudOpacity: 0.38,
    stars: false
  },
  dusk: {
    label: 'Dusk',
    top: 0x070E22,
    mid: 0x182B52,
    horizon: 0xC86B46,
    ground: 0x141824,
    sunColor: 0xFF8C52,
    sunDir: new THREE.Vector3(-0.88, 0.06, -0.47).normalize(),
    sunIntensity: 1.05,
    hemiSky: 0x36558A,
    hemiGround: 0x241D28,
    hemiIntensity: 0.62,
    rimColor: 0x4E74B8,
    rimIntensity: 0.38,
    fogColor: 0x252D46,
    fogDensity: 0.00095,
    exposure: 1.14,
    cloudTint: 0xE88B68,
    cloudOpacity: 0.34,
    stars: true
  }
};

function makePhysicalSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(SKY_PRESETS.golden.top) },
      uMid: { value: new THREE.Color(SKY_PRESETS.golden.mid) },
      uHorizon: { value: new THREE.Color(SKY_PRESETS.golden.horizon) },
      uGround: { value: new THREE.Color(SKY_PRESETS.golden.ground) },
      uSunDir: { value: SKY_PRESETS.golden.sunDir.clone() },
      uSunColor: { value: new THREE.Color(SKY_PRESETS.golden.sunColor) },
      uCloudTint: { value: new THREE.Color(SKY_PRESETS.golden.cloudTint) },
      uCloudOpacity: { value: SKY_PRESETS.golden.cloudOpacity },
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop, uMid, uHorizon, uGround, uSunDir, uSunColor, uCloudTint;
      uniform float uCloudOpacity, uTime;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.28, h);
          float t2 = smoothstep(0.18, 0.85, h);
          col = mix(uHorizon, uMid, t1);
          col = mix(col, uTop, t2);
        } else {
          col = mix(uHorizon, uGround, smoothstep(0.0, -0.35, h));
        }

        // Solar Mie scatter glow + crisp sun disc
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunDot, 10.0) * 0.42;
        col += uSunColor * pow(sunDot, 96.0) * 0.85;
        col += vec3(1.0, 0.96, 0.88) * smoothstep(0.9985, 0.9996, sunDot) * 2.2;

        // Soft wispy procedural clouds above horizon
        if (h > 0.03) {
          vec2 uv = d.xz / (h + 0.16) * 0.55 + vec2(uTime * 0.0025, 0.0);
          float c = fbm(uv * 2.2);
          float cloudMask = smoothstep(0.48, 0.78, c) * smoothstep(0.03, 0.22, h) * (1.0 - smoothstep(0.75, 0.98, h));
          vec3 cloudCol = mix(uCloudTint * 0.82, uCloudTint * 1.18 + uSunColor * 0.25, pow(sunDot, 3.0));
          col = mix(col, cloudCol, cloudMask * uCloudOpacity);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

export function createRealismEnvironment(scene, renderer, appHooks = {}) {
  const envGroup = new THREE.Group();
  envGroup.name = 'pbr-realism-env';
  envGroup.visible = false;
  scene.add(envGroup);

  // Physical sky dome
  const skyMat = makePhysicalSkyMaterial();
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(12000, 40, 24), skyMat);
  skyMesh.renderOrder = -999;
  envGroup.add(skyMesh);

  // Primary directional sun with 2048x2048 soft shadow map fitted tightly to Magdeburg's core
  const sunLight = new THREE.DirectionalLight(0xFFD093, 3.1);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -260;
  sunLight.shadow.camera.right = 260;
  sunLight.shadow.camera.top = 260;
  sunLight.shadow.camera.bottom = -260;
  sunLight.shadow.camera.near = 40;
  sunLight.shadow.camera.far = 1100;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.045;
  envGroup.add(sunLight);
  envGroup.add(sunLight.target);
  sunLight.target.position.set(0, 0, -10);

  // Sky/Ground hemisphere bounce + subtle cool sky back-rim light
  const hemiLight = new THREE.HemisphereLight(0x9BC0E8, 0x5E4B39, 0.95);
  envGroup.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0x7BA6D8, 0.42);
  rimLight.position.set(260, 140, 240);
  envGroup.add(rimLight);

  // PMREM IBL generator (cached per preset so switching Golden Hour / Noon / Dusk is instant)
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envCache = {};

  function getEnvTexture(mode) {
    if (envCache[mode]) return envCache[mode];
    const p = SKY_PRESETS[mode] || SKY_PRESETS.golden;
    const miniScene = new THREE.Scene();
    const miniMat = makePhysicalSkyMaterial();
    miniMat.uniforms.uTop.value.set(p.top);
    miniMat.uniforms.uMid.value.set(p.mid);
    miniMat.uniforms.uHorizon.value.set(p.horizon);
    miniMat.uniforms.uGround.value.set(p.ground);
    miniMat.uniforms.uSunDir.value.copy(p.sunDir);
    miniMat.uniforms.uSunColor.value.set(p.sunColor);
    miniMat.uniforms.uCloudTint.value.set(p.cloudTint);
    miniMat.uniforms.uCloudOpacity.value = p.cloudOpacity;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), miniMat);
    miniScene.add(dome);
    const rt = pmrem.fromScene(miniScene, 0.04);
    dome.geometry.dispose();
    miniMat.dispose();
    envCache[mode] = rt.texture;
    return rt.texture;
  }

  let active = false;
  let currentMode = 'golden';
  let savedState = null;
  let activeOpts = { shadowExtent: 260, fogScale: 1.0, sunDistance: 480, shadowCenter: [0, 0, -10] };

  function applyMode(mode) {
    const p = SKY_PRESETS[mode] || SKY_PRESETS.golden;
    currentMode = mode in SKY_PRESETS ? mode : 'golden';

    skyMat.uniforms.uTop.value.set(p.top);
    skyMat.uniforms.uMid.value.set(p.mid);
    skyMat.uniforms.uHorizon.value.set(p.horizon);
    skyMat.uniforms.uGround.value.set(p.ground);
    skyMat.uniforms.uSunDir.value.copy(p.sunDir);
    skyMat.uniforms.uSunColor.value.set(p.sunColor);
    skyMat.uniforms.uCloudTint.value.set(p.cloudTint);
    skyMat.uniforms.uCloudOpacity.value = p.cloudOpacity;

    sunLight.color.set(p.sunColor);
    sunLight.intensity = (currentMode === 'dusk' && activeOpts.duskSun) ? activeOpts.duskSun : p.sunIntensity;
    const sc = activeOpts.shadowCenter || [0, 0, -10];
    const sDist = activeOpts.sunDistance || 480;
    const sExt = activeOpts.shadowExtent || 260;
    sunLight.target.position.set(sc[0], sc[1], sc[2]);
    sunLight.position.set(sc[0], sc[1], sc[2]).addScaledVector(p.sunDir, sDist);
    sunLight.shadow.camera.left = -sExt;
    sunLight.shadow.camera.right = sExt;
    sunLight.shadow.camera.top = sExt;
    sunLight.shadow.camera.bottom = -sExt;
    sunLight.shadow.camera.near = Math.max(20, sDist * 0.06);
    sunLight.shadow.camera.far = sDist * 2.6;
    sunLight.shadow.camera.updateProjectionMatrix();

    hemiLight.color.set(p.hemiSky);
    hemiLight.groundColor.set(p.hemiGround);
    hemiLight.intensity = (currentMode === 'dusk' && activeOpts.duskHemi) ? activeOpts.duskHemi : p.hemiIntensity;

    rimLight.color.set(p.rimColor);
    rimLight.intensity = p.rimIntensity;

    if (active) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = (currentMode === 'dusk' && activeOpts.duskExposure) ? activeOpts.duskExposure : p.exposure;
      scene.environment = getEnvTexture(currentMode);
      scene.fog = new THREE.FogExp2(p.fogColor, p.fogDensity * (activeOpts.fogScale ?? 1.0));
      if (appHooks.stars) appHooks.stars.visible = p.stars;
    }
    return currentMode;
  }

  function activate(mode = currentMode, opts = null) {
    if (opts) activeOpts = { shadowExtent: 260, fogScale: 1.0, sunDistance: 480, shadowCenter: [0, 0, -10], ...opts };
    if (!active) {
      savedState = {
        toneMapping: renderer.toneMapping,
        toneMappingExposure: renderer.toneMappingExposure,
        shadowMapEnabled: renderer.shadowMap.enabled,
        fog: scene.fog,
        environment: scene.environment,
        skyVisible: appHooks.sky ? appHooks.sky.visible : true,
        sunVisible: appHooks.sun ? appHooks.sun.visible : true,
        hemiVisible: appHooks.hemi ? appHooks.hemi.visible : true,
        starsVisible: appHooks.stars ? appHooks.stars.visible : false
      };
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (appHooks.sky) appHooks.sky.visible = false;
      if (appHooks.sun) appHooks.sun.visible = false;
      if (appHooks.hemi) appHooks.hemi.visible = false;
      envGroup.visible = true;
      active = true;
    }
    return applyMode(mode);
  }

  function deactivate() {
    if (!active || !savedState) return;
    envGroup.visible = false;
    renderer.toneMapping = savedState.toneMapping;
    renderer.toneMappingExposure = savedState.toneMappingExposure;
    renderer.shadowMap.enabled = savedState.shadowMapEnabled;
    scene.fog = savedState.fog;
    scene.environment = savedState.environment;
    if (appHooks.sky) appHooks.sky.visible = savedState.skyVisible;
    if (appHooks.sun) appHooks.sun.visible = savedState.sunVisible;
    if (appHooks.hemi) appHooks.hemi.visible = savedState.hemiVisible;
    if (appHooks.stars) appHooks.stars.visible = savedState.starsVisible;
    active = false;
    savedState = null;
  }

  function updateCamera(camera, t) {
    if (!active) return;
    skyMesh.position.copy(camera.position);
    const s = Math.max(1, (camera.far * 0.52) / 12000);
    skyMesh.scale.set(s, s, s);
    skyMat.uniforms.uTime.value = t || 0;
  }

  function cycleMode() {
    const order = ['golden', 'noon', 'dusk'];
    const next = order[(order.indexOf(currentMode) + 1) % order.length];
    return applyMode(next);
  }

  return {
    activate,
    deactivate,
    setMode: applyMode,
    cycleMode,
    getMode: () => currentMode,
    getLabel: () => (SKY_PRESETS[currentMode] || SKY_PRESETS.golden).label,
    isActive: () => active,
    updateCamera
  };
}


// Enable crisp shadows cleanly on a capital's meshes without shadowing sprites/lines/transparent overlays
export function enablePbrShadows(root) {
  root.traverse((obj) => {
    if (!obj.isMesh && !obj.isInstancedMesh) return;
    const mat = obj.material;
    if (!mat) return;
    const mats = Array.isArray(mat) ? mat : [mat];
    const isBasicOrTransparent = mats.some((m) => m.isMeshBasicMaterial || (m.transparent && m.opacity < 0.7));
    if (isBasicOrTransparent) return;
    obj.receiveShadow = true;
    const geo = obj.geometry;
    if (geo && geo.type === 'PlaneGeometry') {
      const p = geo.parameters;
      if (p && (p.width > 300 || p.height > 300)) return;
    }
    obj.castShadow = true;
  });
}
