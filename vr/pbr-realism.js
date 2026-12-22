import * as THREE from 'three';

// ============================================================================
// REUSABLE PHOTOREALISTIC PBR MATERIALS, SKY, IBL & LIGHTING ENGINE
// Zero external CDN dependencies — 100% procedural mipmapped canvas textures
// Designed for 72–90 fps live WebXR on Meta Quest 3S + desktop/mobile browsers
// ============================================================================

// Deterministic hash & 2D value/FBM noise for organic stone, marble, grass, water
const _hash2Cache = new Map();
function hash2(x, y, seed = 1) {
  if (Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(seed) && x >= 0 && x < 4096 && y >= 0 && y < 4096 && seed >= 0 && seed < 256) {
    const k = ((seed * 4096 + x) * 4096) + y;
    let v = _hash2Cache.get(k);
    if (v === undefined) { const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123; v = n - Math.floor(n); _hash2Cache.set(k, v); }
    return v;
  }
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
  seed = 73, litChance = 0.30, arched = true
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
        glassGrad.addColorStop(0, '#263e56');
        glassGrad.addColorStop(0.48, '#1e3042');
        glassGrad.addColorStop(1, '#182430');
      } else {
        glassGrad.addColorStop(0, '#1c3248');
        glassGrad.addColorStop(0.52, '#243c54');
        glassGrad.addColorStop(1, '#121f2e');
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
        // Realistic aged European patinated verdigris copper (muted, weathered, never neon teal)
        const seamDist = Math.abs(((x % 32) / 32) - 0.5);
        const isSeam = seamDist > 0.45;
        const ox = n * 0.68 + n2 * 0.32;
        const streak = tileFbm(u * 2.0, v * 0.4, 8, 3, seed + 51);
        r = 78 + ox * 24 + (streak - 0.5) * 14 - (isSeam ? 15 : 0);
        g = 112 + ox * 26 + (streak - 0.5) * 14 - (isSeam ? 18 : 0);
        b = 102 + ox * 22 + (streak - 0.5) * 12 - (isSeam ? 14 : 0);
        rgh = isSeam ? 0.46 : 0.56 + ox * 0.22;
        hv = isSeam ? 0.90 : 0.45 + (n - 0.5) * 0.1;
      } else if (mode === 'terracotta') {
        // Weathered European clay tiles with subtle mineral & moss variation
        const row = Math.floor(y / 16);
        const col = Math.floor((x + (row % 2) * 8) / 16);
        const ly = (y % 16) / 16;
        const lx = ((x + (row % 2) * 8) % 16) / 16;
        const hTile = hash2(col, row, seed);
        const curve = Math.sin(lx * Math.PI);
        const lap = ly < 0.14 ? 0.66 : 1.0;
        r = (138 + (hTile - 0.5) * 32 + (n - 0.5) * 20) * lap * (0.86 + 0.14 * curve);
        g = (82 + (hTile - 0.5) * 18 + (n - 0.5) * 14) * lap * (0.86 + 0.14 * curve);
        b = (60 + (hTile - 0.5) * 14 + (n - 0.5) * 10) * lap * (0.86 + 0.14 * curve);
        rgh = 0.78 + (n2 - 0.5) * 0.14;
        hv = 0.35 + curve * 0.45 * lap;
      } else {
        // Natural European charcoal-grey slate shingles with subtle mineral variation
        const row = Math.floor(y / 18);
        const col = Math.floor((x + (row % 2) * 12) / 24);
        const ly = (y % 18) / 18;
        const hTile = hash2(col, row, seed);
        const lap = ly < 0.12 ? 0.64 : 1.0;
        r = (58 + (hTile - 0.5) * 18 + (n - 0.5) * 12) * lap;
        g = (63 + (hTile - 0.5) * 18 + (n - 0.5) * 12) * lap;
        b = (70 + (hTile - 0.5) * 20 + (n - 0.5) * 14) * lap;
        rgh = 0.58 + (hTile - 0.5) * 0.16 + (n2 - 0.5) * 0.10;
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
      emissiveIntensity: 0.0,
      envMapIntensity: 1.35
    });
  };

  const facadePalace = makeFacadeMat({
    floors: 3, bays: 5, wallRGB: [224, 214, 196], trimRGB: [240, 234, 222], seed: 73, litChance: 0.34, arched: true
  }, 2, 1);
  const facadeTownhouseCream = makeFacadeMat({
    floors: 5, bays: 6, wallRGB: [220, 210, 194], trimRGB: [238, 232, 220], seed: 79, litChance: 0.28, arched: true
  }, 1, 1);
  const facadeTownhouseOchre = makeFacadeMat({
    floors: 5, bays: 6, wallRGB: [204, 184, 152], trimRGB: [234, 226, 210], seed: 83, litChance: 0.28, arched: false
  }, 1, 1);
  const facadeTownhouseRose = makeFacadeMat({
    floors: 5, bays: 6, wallRGB: [194, 174, 160], trimRGB: [232, 224, 214], seed: 89, litChance: 0.26, arched: true
  }, 1, 1);

  // Dark Reflective Cathedral / Tall Lancet Window Material (reflects sky in daylight, glows only at dusk)
  const windowGlass = new THREE.MeshStandardMaterial({
    color: 0x182B3E, roughness: 0.08, metalness: 0.45,
    emissive: new THREE.Color(0xFFAF58), emissiveIntensity: 0.0,
    envMapIntensity: 1.85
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

  // 11. Photorealistic Animated World-Space Fresnel Water (zero tiling at any zoom!)
  const water = createRealisticWaterMaterial();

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
    const winInt = mode === 'dusk' ? 1.65 : mode === 'golden' ? 0.18 : 0.0;
    const lampInt = mode === 'dusk' ? 3.8 : mode === 'golden' ? 0.95 : 0.05;
    for (const m of emissiveMaterials) m.emissiveIntensity = winInt;
    lanternGlow.emissiveIntensity = lampInt;
    syncAllWaterForPreset(SKY_PRESETS[mode] || SKY_PRESETS.noon);
  }

  function tick(t) {
    tickAllWater(t);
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
  noon: {
    label: 'Daylight',
    top: 0x1D54A6,
    mid: 0x5D9AD8,
    horizon: 0xC6DFF4,
    ground: 0xB4CCE0,
    sunColor: 0xFFF3DC,
    sunDir: new THREE.Vector3(-0.56, 0.54, -0.63).normalize(),
    sunIntensity: 2.55,
    hemiSky: 0xB8D8F8,
    hemiGround: 0x545C4E,
    hemiIntensity: 0.92,
    rimColor: 0x8CB8E6,
    rimIntensity: 0.30,
    fogColor: 0xC4DCF0,
    fogDensity: 0.00030,
    exposure: 0.98,
    cloudTint: 0xFFFFFF,
    cloudShadow: 0x8CA8C6,
    cloudOpacity: 0.48,
    waterDeep: 0x0C2A42,
    waterShallow: 0x184E68,
    stars: false
  },
  golden: {
    label: 'Golden Hour',
    top: 0x224A82,
    mid: 0x6E8EB8,
    horizon: 0xEED0AE,
    ground: 0xB8AFA4,
    sunColor: 0xFFD29A,
    sunDir: new THREE.Vector3(-0.78, 0.25, -0.57).normalize(),
    sunIntensity: 2.85,
    hemiSky: 0xA4C2E4,
    hemiGround: 0x5E5245,
    hemiIntensity: 0.96,
    rimColor: 0x82A6D2,
    rimIntensity: 0.38,
    fogColor: 0xDCD0C0,
    fogDensity: 0.00052,
    exposure: 1.06,
    cloudTint: 0xFFE6C8,
    cloudShadow: 0x8C8294,
    cloudOpacity: 0.42,
    waterDeep: 0x0E283D,
    waterShallow: 0x1A4458,
    stars: false
  },
  dusk: {
    label: 'Dusk',
    top: 0x09132B,
    mid: 0x1E3562,
    horizon: 0xB8745A,
    ground: 0x242D44,
    sunColor: 0xFF945E,
    sunDir: new THREE.Vector3(-0.88, 0.07, -0.47).normalize(),
    sunIntensity: 1.10,
    hemiSky: 0x3D5E96,
    hemiGround: 0x24202C,
    hemiIntensity: 0.68,
    rimColor: 0x5278BC,
    rimIntensity: 0.40,
    fogColor: 0x283450,
    fogDensity: 0.00068,
    exposure: 1.18,
    cloudTint: 0xE49676,
    cloudShadow: 0x2C3854,
    cloudOpacity: 0.34,
    waterDeep: 0x081626,
    waterShallow: 0x10283E,
    stars: true
  }
};

const _waterMaterials = new Set();

export function createRealisticWaterMaterial(opts = {}) {
  const p = SKY_PRESETS.noon;
  const mat = new THREE.ShaderMaterial({
    transparent: opts.transparent !== undefined ? opts.transparent : true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: p.sunDir.clone() },
      uSunColor: { value: new THREE.Color(p.sunColor) },
      uSkyTop: { value: new THREE.Color(p.top) },
      uSkyHorizon: { value: new THREE.Color(p.horizon) },
      uDeepColor: { value: new THREE.Color(opts.deepColor ?? p.waterDeep) },
      uShallowColor: { value: new THREE.Color(opts.shallowColor ?? p.waterShallow) },
      uFogColor: { value: new THREE.Color(p.fogColor) },
      uFogDensity: { value: p.fogDensity * 0.5 },
      uWaveScale: { value: opts.waveScale ?? 1.0 },
      uOpacity: { value: opts.opacity ?? 0.96 }
    },
    vertexShader: "varying vec3 vWorldPos;\nvoid main() {\n  vec4 wp = modelMatrix * vec4(position, 1.0);\n  vWorldPos = wp.xyz;\n  gl_Position = projectionMatrix * viewMatrix * wp;\n}",
    fragmentShader: "uniform float uTime, uFogDensity, uWaveScale, uOpacity;\nuniform vec3 uSunDir, uSunColor, uSkyTop, uSkyHorizon, uDeepColor, uShallowColor, uFogColor;\nvarying vec3 vWorldPos;\nvec2 waveGrad(vec2 p, float t) {\n  vec2 g = vec2(0.0);\n  vec2 d1 = vec2(0.86, 0.51); g += d1 * cos(dot(p, d1) * 0.16 + t * 0.65) * 0.048;\n  vec2 d2 = vec2(-0.42, 0.91); g += d2 * cos(dot(p, d2) * 0.27 - t * 0.85) * 0.036;\n  vec2 d3 = vec2(0.28, -0.96); g += d3 * cos(dot(p, d3) * 0.53 + t * 1.15) * 0.026;\n  vec2 d4 = vec2(-0.92, -0.39); g += d4 * cos(dot(p, d4) * 1.12 - t * 1.55) * 0.018;\n  vec2 d5 = vec2(0.64, -0.77); g += d5 * cos(dot(p, d5) * 2.35 + t * 2.10) * 0.011;\n  return g;\n}\nvoid main() {\n  vec3 toCam = cameraPosition - vWorldPos;\n  float dist = length(toCam);\n  vec3 V = toCam / max(dist, 0.001);\n  float detailFade = 1.0 / (1.0 + dist * 0.0012);\n  vec2 p = vWorldPos.xz * uWaveScale;\n  vec2 grad = waveGrad(p, uTime) * (0.40 + 0.60 * detailFade);\n  // Natural macro wind patches & lake/fjord swell so wide water never looks flat\n  float windPatch = 0.5 + 0.5 * sin(p.x * 0.011 + p.y * 0.007 + sin(p.y * 0.019) * 1.6);\n  vec2 swell = vec2(cos(p.x * 0.023 + p.y * 0.017 + uTime * 0.22), sin(p.x * 0.019 - p.y * 0.029 - uTime * 0.18)) * (0.018 + 0.016 * windPatch);\n  vec3 N = normalize(vec3(-(grad.x + swell.x), 1.0, -(grad.y + swell.y)));\n  float NdotV = max(dot(N, V), 0.0);\n  float fresnel = 0.03 + 0.97 * pow(1.0 - NdotV, 4.0);\n  vec3 R = reflect(-V, N);\n  float ry = clamp(R.y, 0.0, 1.0);\n  // Reflect rich azure mid-to-top sky rather than pale horizon mist\n  vec3 skyRefl = mix(mix(uSkyHorizon, uSkyTop, 0.42), uSkyTop, pow(ry, 0.6));\n  float scatter = pow(max(dot(V, -uSunDir), 0.0), 3.0) * 0.20 + NdotV * 0.30 + windPatch * 0.14;\n  vec3 waterBody = mix(uDeepColor, uShallowColor, clamp(scatter, 0.0, 1.0));\n  vec3 col = mix(waterBody, skyRefl, clamp(fresnel * 0.56 + 0.08, 0.0, 0.64));\n  vec3 L = normalize(uSunDir);\n  vec3 H = normalize(L + V);\n  float NdotH = max(dot(N, H), 0.0);\n  float specTight = pow(NdotH, 220.0) * 1.55;\n  float specBroad = pow(NdotH, 28.0) * 0.16;\n  col += uSunColor * (specTight + specBroad) * (0.35 + 0.65 * fresnel);\n  float fogFactor = 1.0 - exp(-pow(dist * uFogDensity * 0.72, 2.0));\n  col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.85));\n  gl_FragColor = vec4(col, uOpacity);\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}"
  });
  mat.userData.isRealisticWater = true;
  _waterMaterials.add(mat);
  return mat;
}

function syncAllWaterForPreset(p, fogScale = 1.0) {
  for (const m of _waterMaterials) {
    m.uniforms.uSunDir.value.copy(p.sunDir);
    m.uniforms.uSunColor.value.set(p.sunColor);
    m.uniforms.uSkyTop.value.set(p.top);
    m.uniforms.uSkyHorizon.value.set(p.horizon);
    m.uniforms.uDeepColor.value.set(p.waterDeep);
    m.uniforms.uShallowColor.value.set(p.waterShallow);
    m.uniforms.uFogColor.value.set(p.fogColor);
    m.uniforms.uFogDensity.value = p.fogDensity * fogScale;
  }
}

function tickAllWater(t) {
  for (const m of _waterMaterials) {
    m.uniforms.uTime.value = t;
  }
}

function makePhysicalSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(SKY_PRESETS.noon.top) },
      uMid: { value: new THREE.Color(SKY_PRESETS.noon.mid) },
      uHorizon: { value: new THREE.Color(SKY_PRESETS.noon.horizon) },
      uGround: { value: new THREE.Color(SKY_PRESETS.noon.ground) },
      uSunDir: { value: SKY_PRESETS.noon.sunDir.clone() },
      uSunColor: { value: new THREE.Color(SKY_PRESETS.noon.sunColor) },
      uCloudTint: { value: new THREE.Color(SKY_PRESETS.noon.cloudTint) },
      uCloudShadow: { value: new THREE.Color(SKY_PRESETS.noon.cloudShadow) },
      uCloudOpacity: { value: SKY_PRESETS.noon.cloudOpacity },
      uTime: { value: 0 }
    },
    vertexShader: "varying vec3 vDir;\nvoid main() {\n  vDir = normalize(position);\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n}",
    fragmentShader: "uniform vec3 uTop, uMid, uHorizon, uGround, uSunDir, uSunColor, uCloudTint, uCloudShadow;\nuniform float uCloudOpacity, uTime;\nvarying vec3 vDir;\nfloat hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat noise(vec2 p) {\n  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);\n  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);\n}\nfloat fbm(vec2 p) {\n  float v = 0.0, a = 0.5;\n  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.04; a *= 0.5; }\n  return v;\n}\nvoid main() {\n  vec3 d = normalize(vDir);\n  float h = d.y;\n  vec3 col;\n  if (h >= 0.0) {\n    float t1 = smoothstep(0.0, 0.14, h);\n    float t2 = smoothstep(0.08, 0.62, h);\n    col = mix(uHorizon, uMid, t1);\n    col = mix(col, uTop, t2);\n  } else {\n    col = mix(uHorizon, uGround, smoothstep(0.0, -0.18, h));\n  }\n  float sunDot = max(dot(d, normalize(uSunDir)), 0.0);\n  col += uSunColor * pow(sunDot, 7.0) * 0.22;\n  col += uSunColor * pow(sunDot, 64.0) * 0.55;\n  col += vec3(1.0, 0.98, 0.92) * smoothstep(0.9988, 0.9997, sunDot) * 1.8;\n  if (h > 0.012) {\n    vec2 uv = d.xz / (h + 0.14);\n    float drift = uTime * 0.0022;\n    float c1 = fbm(uv * 0.56 + vec2(drift, drift * 0.35));\n    float c2 = fbm(uv * 1.25 - vec2(drift * 0.5, drift * 0.2) + 4.2);\n    float cum = smoothstep(0.48, 0.76, c1 * 0.72 + c2 * 0.28);\n    float cir = smoothstep(0.56, 0.84, fbm(uv * vec2(1.4, 0.45) + vec2(drift * 1.6, 1.7)));\n    float horizonFade = smoothstep(0.012, 0.12, h) * (1.0 - smoothstep(0.75, 0.98, h) * 0.35);\n    float sunEdge = clamp(0.45 + 0.55 * pow(sunDot, 2.0) + (c2 - 0.5) * 0.5, 0.0, 1.0);\n    vec3 cumCol = mix(uCloudShadow, uCloudTint, sunEdge);\n    col = mix(col, cumCol, cum * uCloudOpacity * horizonFade);\n    col = mix(col, uCloudTint, cir * uCloudOpacity * 0.38 * horizonFade);\n  }\n  gl_FragColor = vec4(col, 1.0);\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}"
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
    const p = SKY_PRESETS[mode] || SKY_PRESETS.noon;
    const miniScene = new THREE.Scene();
    const miniMat = makePhysicalSkyMaterial();
    miniMat.uniforms.uTop.value.set(p.top);
    miniMat.uniforms.uMid.value.set(p.mid);
    miniMat.uniforms.uHorizon.value.set(p.horizon);
    miniMat.uniforms.uGround.value.set(p.ground);
    miniMat.uniforms.uSunDir.value.copy(p.sunDir);
    miniMat.uniforms.uSunColor.value.set(p.sunColor);
    miniMat.uniforms.uCloudTint.value.set(p.cloudTint);
    miniMat.uniforms.uCloudShadow.value.set(p.cloudShadow);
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
  let currentMode = 'noon';
  let savedState = null;
  let activeOpts = { shadowExtent: 260, fogScale: 1.0, sunDistance: 480, shadowCenter: [0, 0, -10] };

  function applyMode(mode) {
    const p = SKY_PRESETS[mode] || SKY_PRESETS.noon;
    currentMode = mode in SKY_PRESETS ? mode : 'noon';

    skyMat.uniforms.uTop.value.set(p.top);
    skyMat.uniforms.uMid.value.set(p.mid);
    skyMat.uniforms.uHorizon.value.set(p.horizon);
    skyMat.uniforms.uGround.value.set(p.ground);
    skyMat.uniforms.uSunDir.value.copy(p.sunDir);
    skyMat.uniforms.uSunColor.value.set(p.sunColor);
    skyMat.uniforms.uCloudTint.value.set(p.cloudTint);
    skyMat.uniforms.uCloudShadow.value.set(p.cloudShadow);
    skyMat.uniforms.uCloudOpacity.value = p.cloudOpacity;

    sunLight.color.set(p.sunColor);
    // round 2b: warm, lower sun with less flat fill for Magdeburg / Danubia daylight
    let sunDirUse = p.sunDir;
    if (activeOpts.lowSun && currentMode === 'noon') {
      sunDirUse = new THREE.Vector3(p.sunDir.x * 1.25, p.sunDir.y * 0.58, p.sunDir.z * 1.25).normalize();
      sunLight.color.set(0xFFD2A0);
    }
    sunLight.intensity = (currentMode === 'dusk' && activeOpts.duskSun) ? activeOpts.duskSun : p.sunIntensity;
    const sc = activeOpts.shadowCenter || [0, 0, -10];
    const sDist = activeOpts.sunDistance || 480;
    const sExt = activeOpts.shadowExtent || 260;
    sunLight.target.position.set(sc[0], sc[1], sc[2]);
    sunLight.position.set(sc[0], sc[1], sc[2]).addScaledVector(sunDirUse, sDist);
    sunLight.shadow.camera.left = -sExt;
    sunLight.shadow.camera.right = sExt;
    sunLight.shadow.camera.top = sExt;
    sunLight.shadow.camera.bottom = -sExt;
    sunLight.shadow.camera.near = Math.max(20, sDist * 0.06);
    sunLight.shadow.camera.far = sDist * 2.6;
    sunLight.shadow.camera.updateProjectionMatrix();

    hemiLight.color.set(p.hemiSky);
    hemiLight.groundColor.set(p.hemiGround);
    hemiLight.intensity = (currentMode === 'dusk' && activeOpts.duskHemi) ? activeOpts.duskHemi : p.hemiIntensity * (activeOpts.lowSun && currentMode === 'noon' ? 0.72 : 1);

    rimLight.color.set(p.rimColor);
    rimLight.intensity = p.rimIntensity;

    if (active) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = (currentMode === 'dusk' && activeOpts.duskExposure) ? activeOpts.duskExposure : p.exposure * ((currentMode === 'noon' && activeOpts.daylightExposure) ? activeOpts.daylightExposure : 1);
      scene.environment = getEnvTexture(currentMode);
      const effFog = p.fogDensity * (activeOpts.fogScale ?? 1.0);
      scene.fog = new THREE.FogExp2(p.fogColor, effFog);
      syncAllWaterForPreset(p, activeOpts.fogScale ?? 1.0);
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
    tickAllWater(t || 0);
  }

  function cycleMode() {
    const order = ['noon', 'golden', 'dusk'];
    const next = order[(order.indexOf(currentMode) + 1) % order.length];
    return applyMode(next);
  }

  return {
    activate,
    deactivate,
    setMode: applyMode,
    cycleMode,
    getMode: () => currentMode,
    getLabel: () => (SKY_PRESETS[currentMode] || SKY_PRESETS.noon).label,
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


// ============================================================================
// REUSABLE ORGANIC TREE BUILDERS (ZERO CONES / ZERO LOLLIPOP SPHERES)
// Designed for InstancedMesh across all cities & shared with the real map.
// ============================================================================

function mergeIndexedGeometries(geos) {
  let totalVerts = 0;
  let totalIdx = 0;
  for (const g of geos) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(totalVerts * 3);
  const nrm = new Float32Array(totalVerts * 3);
  const col = new Float32Array(totalVerts * 3);
  const idx = new Uint32Array(totalIdx);
  let vOff = 0, iOff = 0;
  for (const g of geos) {
    const gp = g.attributes.position;
    const gn = g.attributes.normal;
    const gc = g.attributes.color;
    const count = gp.count;
    for (let i = 0; i < count; i++) {
      pos[(vOff + i) * 3]     = gp.getX(i);
      pos[(vOff + i) * 3 + 1] = gp.getY(i);
      pos[(vOff + i) * 3 + 2] = gp.getZ(i);
      nrm[(vOff + i) * 3]     = gn ? gn.getX(i) : 0;
      nrm[(vOff + i) * 3 + 1] = gn ? gn.getY(i) : 1;
      nrm[(vOff + i) * 3 + 2] = gn ? gn.getZ(i) : 0;
      col[(vOff + i) * 3]     = gc ? gc.getX(i) : 1;
      col[(vOff + i) * 3 + 1] = gc ? gc.getY(i) : 1;
      col[(vOff + i) * 3 + 2] = gc ? gc.getZ(i) : 1;
    }
    if (g.index) {
      const gi = g.index;
      for (let i = 0; i < gi.count; i++) idx[iOff + i] = gi.getX(i) + vOff;
      iOff += gi.count;
    } else {
      for (let i = 0; i < count; i++) idx[iOff + i] = i + vOff;
      iOff += count;
    }
    vOff += count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

export function createOrganicConiferGeometry({
  height = 10.5, radius = 2.6, tiers = 4, seed = 17
} = {}) {
  const trunkH = height * 0.62;
  const trunkGeo = new THREE.CylinderGeometry(radius * 0.07, radius * 0.16, trunkH, 5);
  trunkGeo.translate(0, trunkH * 0.5, 0);

  const parts = [];
  const baseY = height * 0.20;
  const topY = height * 0.98;

  for (let t = 0; t < tiers; t++) {
    const f = t / Math.max(1, tiers - 1);
    const yBottom = baseY + f * (topY - baseY) * 0.78;
    const tierH = (height * 0.34) * (1.05 - f * 0.45);
    const tierR = radius * (1.06 - f * 0.66);
    const g = new THREE.ConeGeometry(tierR, tierH, 7, 1, false);
    g.translate(0, yBottom + tierH * 0.5, 0);

    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const twist = t * 1.15 + seed * 0.7;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const ang = Math.atan2(z, x);
      if (r > 0.05) {
        const boughWave = 0.78 + 0.30 * Math.sin(ang * 5.0 + twist) + 0.14 * Math.cos(ang * 3.0 - twist * 0.6);
        const jitter = 0.92 + 0.16 * hash2(i + t * 13, t + 7, seed);
        const scale = boughWave * jitter;
        x *= scale;
        z *= scale;
        const relY = (y - yBottom) / Math.max(0.01, tierH);
        if (relY < 0.35) y -= (r / Math.max(0.1, tierR)) * tierH * 0.18;
      }
      pos.setXYZ(i, x, y, z);

      const normH = (y - baseY) / Math.max(0.1, topY - baseY);
      const edge = Math.min(1, Math.hypot(x, z) / Math.max(0.1, tierR));
      const ao = 0.52 + 0.34 * normH + 0.18 * edge;
      colors[i * 3]     = Math.min(1.12, ao * 0.95);
      colors[i * 3 + 1] = Math.min(1.12, ao * 1.04);
      colors[i * 3 + 2] = Math.min(1.12, ao * 0.92);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    parts.push(g);
  }

  return { trunkGeo, foliageGeo: mergeIndexedGeometries(parts) };
}

export function createOrganicBroadleafGeometry({
  height = 10.0, radius = 3.8, seed = 31, detail = 1
} = {}) {
  const trunkParts = [];
  const mainH = height * 0.54;
  const mainTrunk = new THREE.CylinderGeometry(radius * 0.08, radius * 0.15, mainH, 6);
  mainTrunk.translate(0, mainH * 0.5, 0);
  trunkParts.push(mainTrunk);

  for (let b = 0; b < 3; b++) {
    const ang = b * 2.094 + seed * 0.4;
    const limbLen = height * 0.30;
    const limb = new THREE.CylinderGeometry(radius * 0.035, radius * 0.065, limbLen, 5);
    limb.translate(0, limbLen * 0.5, 0);
    limb.rotateZ(0.55);
    limb.rotateY(ang);
    limb.translate(0, mainH * 0.72, 0);
    trunkParts.push(limb);
  }
  const trunkGeo = mergeIndexedGeometries(trunkParts);

  const clusterDefs = [
    [ 0.00, 0.77,  0.00, 0.58],
    [ 0.45, 0.64,  0.24, 0.47],
    [-0.44, 0.66,  0.26, 0.48],
    [ 0.14, 0.63, -0.46, 0.47],
    [-0.34, 0.62, -0.34, 0.45],
    [ 0.22, 0.84, -0.12, 0.42],
  ];

  const foliageParts = [];
  for (let c = 0; c < clusterDefs.length; c++) {
    const [ox, oy, oz, cr] = clusterDefs[c];
    const g = new THREE.IcosahedronGeometry(radius * cr, detail);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cx = ox * radius;
    const cy = oy * height;
    const cz = oz * radius;

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const len = Math.max(0.001, Math.hypot(x, y, z));
      const nx = x / len, ny = y / len, nz = z / len;
      const bump = 0.78 + 0.36 * hash2(Math.round((nx + 2) * 17) + c * 11, Math.round((nz + 2) * 17) + Math.round((ny + 2) * 9), seed + c);
      x = x * bump * 1.08 + cx;
      y = y * bump * 0.82 + cy;
      z = z * bump * 1.08 + cz;
      pos.setXYZ(i, x, y, z);

      const hNorm = Math.max(0, Math.min(1, (y - height * 0.42) / (height * 0.58)));
      const rNorm = Math.min(1, Math.hypot(x, z) / Math.max(0.1, radius));
      const ao = 0.50 + 0.38 * hNorm + 0.16 * rNorm;
      colors[i * 3]     = Math.min(1.15, ao * 1.02);
      colors[i * 3 + 1] = Math.min(1.15, ao * 1.04);
      colors[i * 3 + 2] = Math.min(1.15, ao * 0.88);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    foliageParts.push(g);
  }

  return { trunkGeo, foliageGeo: mergeIndexedGeometries(foliageParts) };
}

export function createTreeMaterials(renderer) {
  const pbr = createPbrLibrary(renderer);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x5A4838,
    roughness: 0.94,
    metalness: 0.0,
    normalMap: pbr.grass.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8)
  });
  const coniferMat = new THREE.MeshStandardMaterial({
    color: 0x2F4F34,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.0
  });
  const broadleafMat = new THREE.MeshStandardMaterial({
    color: 0x4A6B38,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.0
  });
  return { trunkMat, coniferMat, broadleafMat };
}

export function buildClassicalTownBlock(group, pbr, {
  x = 0, y = 0, z = 0, w = 14, d = 10, h = 8.5, ry = 0,
  facadeMat = null, roofMat = null, plinthMat = null,
  courtyard = false, dormers = true, seed = 1
} = {}) {
  const facades = [pbr.facadeTownhouseCream, pbr.facadeTownhouseOchre, pbr.facadeTownhouseRose, pbr.facadePalace];
  const roofs = [pbr.roofSlate, pbr.roofTerracotta, pbr.roofCopper];
  const fMat = facadeMat || facades[Math.abs(Math.floor(seed * 13)) % facades.length];
  const rMat = roofMat || roofs[Math.abs(Math.floor(seed * 7)) % roofs.length];
  const pMat = plinthMat || pbr.stoneDark;

  const blk = new THREE.Group();
  blk.position.set(x, y, z);
  blk.rotation.y = ry;

  const addWing = (wx, wz, ww, wd, wh) => {
    const plinthH = Math.min(1.6, wh * 0.22);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.35, plinthH, wd + 0.35), pMat);
    plinth.position.set(wx, plinthH * 0.5, wz);
    blk.add(plinth);
    const bodyH = wh - plinthH;
    const body = new THREE.Mesh(new THREE.BoxGeometry(ww, bodyH, wd), fMat);
    body.position.set(wx, plinthH + bodyH * 0.5, wz);
    blk.add(body);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.75, 0.42, wd + 0.75), pbr.cream);
    cornice.position.set(wx, wh + 0.16, wz);
    blk.add(cornice);
    // True rectangular mansard / hipped roof BufferGeometry (exact footprint for any wing aspect ratio!)
    const roofH = Math.min(3.6, Math.max(1.9, Math.min(ww, wd) * 0.28));
    const bw = (ww + 0.55) * 0.5, bd = (wd + 0.55) * 0.5;
    const inset = Math.min(bw, bd) * 0.46;
    const tw = Math.max(0.25, bw - inset), td = Math.max(0.25, bd - inset);
    const rPos = new Float32Array([
      -bw, 0, -bd,   bw, 0, -bd,   bw, 0,  bd,  -bw, 0,  bd,
      -tw, roofH, -td,  tw, roofH, -td,  tw, roofH, td,  -tw, roofH, td
    ]);
    const rUv = new Float32Array([
      0, 0,  2, 0,  2, 2,  0, 2,
      0.3, 0.3,  1.7, 0.3,  1.7, 1.7,  0.3, 1.7
    ]);
    const rIdx = [
      0,5,1, 0,4,5,  1,6,2, 1,5,6,  2,7,3, 2,6,7,  3,4,0, 3,7,4,
      4,6,5, 4,7,6
    ];
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    rGeo.setAttribute('uv', new THREE.BufferAttribute(rUv, 2));
    rGeo.setIndex(rIdx);
    rGeo.computeVertexNormals();
    const roofMesh = new THREE.Mesh(rGeo, rMat);
    roofMesh.position.set(wx, wh + 0.34, wz);
    blk.add(roofMesh);
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.8, 0.75), pbr.sandstone);
    chim.position.set(wx + ww * 0.22, wh + roofH * 0.75 + 0.6, wz - wd * 0.14);
    blk.add(chim);

    if (dormers && ww >= 9) {
      const nDorm = Math.min(3, Math.max(2, Math.floor(ww / 5.5)));
      for (let i = 0; i < nDorm; i++) {
        const dx = wx + ((i + 0.5) / nDorm - 0.5) * ww * 0.72;
        for (const side of [-1, 1]) {
          const dm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 1.1), pbr.cream);
          dm.position.set(dx, wh + 0.95, wz + side * (wd * 0.34));
          blk.add(dm);
        }
      }
    }
  };

  if (courtyard && w >= 12 && d >= 10) {
    const wingT = Math.min(4.6, Math.min(w, d) * 0.34);
    addWing(0, -d * 0.5 + wingT * 0.5, w, wingT, h);
    addWing(-w * 0.5 + wingT * 0.5, wingT * 0.35, wingT, d - wingT * 0.7, h * 0.92);
    addWing(w * 0.5 - wingT * 0.5, wingT * 0.35, wingT, d - wingT * 0.7, h * 0.92);
  } else {
    addWing(0, 0, w, d, h);
  }

  group.add(blk);
  return blk;
}
