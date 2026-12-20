import * as THREE from 'three';
import { makeVrPortal } from './danubia.js?v=danubia3';

function faceTo(x, z, tx, tz) {
  return Math.atan2(tx - x, tz - z);
}

// ============================================================================
// PROCEDURAL PBR TEXTURES & GOLDEN-HOUR ENVIRONMENT MAP (ZERO CARTOON LOOK)
// ============================================================================
function createGoldenEnvMap() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.00, '#5a7ea8');
  grad.addColorStop(0.32, '#9eb5cb');
  grad.addColorStop(0.48, '#f5e1bd');
  grad.addColorStop(0.52, '#d8c59e');
  grad.addColorStop(0.68, '#667152');
  grad.addColorStop(1.00, '#363c2c');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  // Warm golden sun glow on horizon
  const sun = g.createRadialGradient(135, 96, 4, 135, 96, 78);
  sun.addColorStop(0, 'rgba(255,248,220,0.95)');
  sun.addColorStop(0.35, 'rgba(255,222,160,0.45)');
  sun.addColorStop(1, 'rgba(255,222,160,0)');
  g.fillStyle = sun;
  g.fillRect(40, 10, 200, 180);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 8;
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeLimestonePBR(baseHex, mortarHex, rusticated = false, repX = 4, repY = 4) {
  const base = new THREE.Color(baseHex);
  const r0 = Math.round(base.r * 255), g0 = Math.round(base.g * 255), b0 = Math.round(base.b * 255);
  const rows = rusticated ? 6 : 10;
  const cols = rusticated ? 4 : 6;
  const seed = rusticated ? 17 : 41;
  const rand = (n) => { const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };

  const map = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = mortarHex;
    g.fillRect(0, 0, w, h);
    const rh = h / rows, cw = w / cols;
    const gap = rusticated ? 4 : 2;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const n = rand(r * 31 + c * 13);
        const dv = Math.round((n - 0.5) * 22);
        g.fillStyle = `rgb(${Math.min(255, Math.max(0, r0 + dv))},${Math.min(255, Math.max(0, g0 + dv))},${Math.min(255, Math.max(0, b0 + dv - 2))})`;
        const bx = c * cw + off + gap / 2, by = r * rh + gap / 2;
        const bw = cw - gap, bh = rh - gap;
        g.fillRect(bx, by, bw, bh);
        // Subtle bevel / top highlight & bottom AO shadow
        g.fillStyle = 'rgba(255,250,235,0.14)';
        g.fillRect(bx, by, bw, rusticated ? 5 : 2);
        g.fillStyle = 'rgba(40,34,24,0.16)';
        g.fillRect(bx, by + bh - (rusticated ? 5 : 2), bw, rusticated ? 5 : 2);
      }
    }
    // Fine limestone grain & vertical rainwater patina
    for (let i = 0; i < 1800; i++) {
      const x = rand(i * 3) * w, y = rand(i * 3 + 1) * h;
      g.fillStyle = rand(i * 3 + 2) > 0.5 ? 'rgba(255,250,240,0.06)' : 'rgba(55,48,36,0.07)';
      g.fillRect(x, y, 2, 2);
    }
  }, repX, repY, true);

  const bump = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#383838';
    g.fillRect(0, 0, w, h);
    const rh = h / rows, cw = w / cols;
    const gap = rusticated ? 5 : 2.5;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = 185 + Math.round((rand(r * 19 + c * 7) - 0.5) * 35);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(c * cw + off + gap / 2, r * rh + gap / 2, cw - gap, rh - gap);
      }
    }
  }, repX, repY, false);

  return { map, bumpMap: bump, bumpScale: rusticated ? 0.35 : 0.16 };
}

function makeMarbleTex(baseHex, veinHex, veinAlpha = 0.25, fluted = false) {
  return makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, w, h);
    const rand = (n) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };
    // Organic marble veining
    g.strokeStyle = veinHex;
    g.globalAlpha = veinAlpha;
    for (let v = 0; v < 22; v++) {
      g.lineWidth = 0.8 + rand(v * 7) * 3.2;
      g.beginPath();
      let x = rand(v * 11) * w, y = 0;
      g.moveTo(x, y);
      for (let s = 1; s <= 12; s++) {
        x += (rand(v * 23 + s) - 0.45) * 70;
        y = (s / 12) * h;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    if (fluted) {
      const flutes = 16;
      const fw = w / flutes;
      for (let i = 0; i < flutes; i++) {
        const gr = g.createLinearGradient(i * fw, 0, (i + 1) * fw, 0);
        gr.addColorStop(0.0, 'rgba(30,26,20,0.22)');
        gr.addColorStop(0.25, 'rgba(255,252,245,0.12)');
        gr.addColorStop(0.5, 'rgba(255,255,255,0.18)');
        gr.addColorStop(0.8, 'rgba(40,35,28,0.18)');
        gr.addColorStop(1.0, 'rgba(25,22,18,0.28)');
        g.fillStyle = gr;
        g.fillRect(i * fw, 0, fw, h);
      }
    }
  }, 1, 1, true);
}

function makeRotundaFloorTex() {
  return makeCanvasTex(1024, 1024, (g, w, h) => {
    const cx = w / 2, cy = h / 2, R = w * 0.49;
    g.fillStyle = '#e7e2d6';
    g.fillRect(0, 0, w, h);
    // Concentric polished marble rings
    const rings = [
      [R, '#26272b'], [R * 0.96, '#c59b27'], [R * 0.94, '#e6e0d4'],
      [R * 0.78, '#5a1e23'], [R * 0.74, '#c59b27'], [R * 0.72, '#ebe6dc'],
      [R * 0.44, '#1f2329'], [R * 0.41, '#c59b27'], [R * 0.39, '#e7e2d6'],
      [R * 0.16, '#5a1e23'], [R * 0.13, '#c59b27']
    ];
    for (const [rad, col] of rings) {
      g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fillStyle = col; g.fill();
    }
    // 16-point radial starburst inlay
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const a1 = a - Math.PI / 32, a2 = a + Math.PI / 32;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a1) * R * 0.72, cy + Math.sin(a1) * R * 0.72);
      g.lineTo(cx + Math.cos(a) * R * 0.94, cy + Math.sin(a) * R * 0.94);
      g.lineTo(cx + Math.cos(a2) * R * 0.72, cy + Math.sin(a2) * R * 0.72);
      g.closePath();
      g.fillStyle = i % 2 === 0 ? 'rgba(30,32,38,0.82)' : 'rgba(95,30,35,0.75)';
      g.fill();
      g.strokeStyle = '#c59b27'; g.lineWidth = 2.5; g.stroke();
    }
    // Central golden compass rose
    g.beginPath(); g.arc(cx, cy, R * 0.15, 0, Math.PI * 2); g.fillStyle = '#1b1d22'; g.fill();
    g.lineWidth = 6; g.strokeStyle = '#c59b27'; g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a - 0.16) * R * 0.06, cy + Math.sin(a - 0.16) * R * 0.06);
      g.lineTo(cx + Math.cos(a) * R * 0.145, cy + Math.sin(a) * R * 0.145);
      g.lineTo(cx + Math.cos(a + 0.16) * R * 0.06, cy + Math.sin(a + 0.16) * R * 0.06);
      g.closePath();
      g.fillStyle = i % 2 === 0 ? '#d8b24c' : '#efe7d2';
      g.fill();
    }
  }, 1, 1, true);
}

function makeCheckeredMarbleTex(repX = 8, repY = 8) {
  return makeCanvasTex(512, 512, (g, w, h) => {
    const n = 4, s = w / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const dark = (r + c) % 2 === 0;
        g.fillStyle = dark ? '#24272d' : '#eae5da';
        g.fillRect(c * s, r * s, s, s);
        g.strokeStyle = dark ? 'rgba(197,155,39,0.28)' : 'rgba(120,110,95,0.22)';
        g.lineWidth = 2;
        g.strokeRect(c * s + 1, r * s + 1, s - 2, s - 2);
      }
    }
  }, repX, repY, true);
}

function makeCofferedDomeTex() {
  return makeCanvasTex(1024, 512, (g, w, h) => {
    // Warm cream plaster ceiling base
    g.fillStyle = '#ddd3be';
    g.fillRect(0, 0, w, h);
    const cols = 16, rows = 6;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw, y = r * rh;
        // Outer gilded rib frame
        g.fillStyle = '#c59b27';
        g.fillRect(x + 2, y + 2, cw - 4, rh - 4);
        // Deep recessed coffer shadow
        g.fillStyle = '#8b7b60';
        g.fillRect(x + 6, y + 6, cw - 12, rh - 12);
        // Inner plaster step
        g.fillStyle = r === 1 ? '#5b728e' : '#cfc2a6';
        g.fillRect(x + 12, y + 12, cw - 24, rh - 24);
        // Gilded inner molding
        g.strokeStyle = '#d4af37';
        g.lineWidth = 2.5;
        g.strokeRect(x + 11, y + 11, cw - 22, rh - 22);
        // Center gilded Baroque rosette
        const rcx = x + cw / 2, rcy = y + rh / 2;
        g.beginPath(); g.arc(rcx, rcy, Math.min(cw, rh) * 0.17, 0, Math.PI * 2);
        g.fillStyle = '#d9b44a'; g.fill();
        g.beginPath(); g.arc(rcx, rcy, Math.min(cw, rh) * 0.08, 0, Math.PI * 2);
        g.fillStyle = '#fff0b8'; g.fill();
      }
    }
    // Luminous oculus sky band at top
    const topGrad = g.createLinearGradient(0, 0, 0, rh * 0.9);
    topGrad.addColorStop(0, '#fff7de');
    topGrad.addColorStop(0.6, '#d9c596');
    topGrad.addColorStop(1, 'rgba(217,197,150,0)');
    g.fillStyle = topGrad;
    g.fillRect(0, 0, w, rh * 0.9);
  }, 1, 1, true);
}

function makePalladianWindowTex(repX = 3, repY = 1) {
  return makeCanvasTex(512, 512, (g, w, h) => {
    // Limestone surround
    g.fillStyle = '#c8beaa';
    g.fillRect(0, 0, w, h);
    // Stone courses
    g.strokeStyle = 'rgba(70,62,48,0.22)'; g.lineWidth = 2;
    for (let y = 0; y < h; y += 36) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    // Deep arched window recess
    const padX = 86, topY = 72, botY = h - 54, ww = w - padX * 2, wh = botY - topY;
    const rad = ww / 2;
    // Archivolt molding
    g.fillStyle = '#ded5c2';
    g.beginPath();
    g.arc(w / 2, topY + rad, rad + 18, Math.PI, 0);
    g.lineTo(w - padX + 18, botY + 12);
    g.lineTo(padX - 18, botY + 12);
    g.closePath(); g.fill();
    // Dark recessed interior glass with subtle golden-hour sky reflection
    const gl = g.createLinearGradient(0, topY, 0, botY);
    gl.addColorStop(0.0, '#1e2833');
    gl.addColorStop(0.45, '#2b3742');
    gl.addColorStop(0.78, '#4a4638');
    gl.addColorStop(1.0, '#2c251d');
    g.fillStyle = gl;
    g.beginPath();
    g.arc(w / 2, topY + rad, rad, Math.PI, 0);
    g.lineTo(w - padX, botY);
    g.lineTo(padX, botY);
    g.closePath(); g.fill();
    // Mullions & muntins
    g.strokeStyle = '#b9ae98'; g.lineWidth = 6;
    g.beginPath();
    g.moveTo(w / 2, topY); g.lineTo(w / 2, botY);
    g.moveTo(padX, topY + rad); g.lineTo(w - padX, topY + rad);
    g.moveTo(padX, topY + rad + (botY - topY - rad) * 0.5); g.lineTo(w - padX, topY + rad + (botY - topY - rad) * 0.5);
    g.stroke();
    // Keystone at arch crown
    g.fillStyle = '#e3dac8';
    g.fillRect(w / 2 - 16, topY - 22, 32, 34);
    // Stone sill
    g.fillStyle = '#ddd4c0';
    g.fillRect(padX - 24, botY, ww + 48, 18);
    g.fillStyle = 'rgba(40,34,26,0.35)';
    g.fillRect(padX - 24, botY + 18, ww + 48, 8);
  }, repX, repY, true);
}

function makeRibbedDomeTex() {
  return makeCanvasTex(512, 512, (g, w, h) => {
    // Weathered lead-stone Beaux-Arts dome matching albion-aerial-baroque.png
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#9c988d');
    gr.addColorStop(0.5, '#868278');
    gr.addColorStop(1, '#6f6b62');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // Vertical lead standing seams & subtle gilded rib highlights
    const ribs = 16;
    const rw = w / ribs;
    for (let i = 0; i < ribs; i++) {
      const x = i * rw;
      g.fillStyle = 'rgba(40,38,34,0.38)'; g.fillRect(x, 0, 4, h);
      g.fillStyle = 'rgba(210,185,120,0.45)'; g.fillRect(x + 4, 0, 3, h);
      g.fillStyle = 'rgba(255,250,235,0.12)'; g.fillRect(x + 7, 0, 3, h);
    }
    // Horizontal stone bands
    for (let y = 64; y < h; y += 96) {
      g.fillStyle = 'rgba(45,42,36,0.22)'; g.fillRect(0, y, w, 4);
    }
  }, 1, 1, true);
}

function makePlazaPavingTex() {
  return makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#c8bfa9';
    g.fillRect(0, 0, w, h);
    const n = 8, s = w / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const dv = ((r * 7 + c * 13) % 5 - 2) * 5;
        g.fillStyle = `rgb(${202 + dv},${193 + dv},${172 + dv})`;
        g.fillRect(c * s + 1.5, r * s + 1.5, s - 3, s - 3);
      }
    }
  }, 18, 18, true);
}

function makeLabel(group, text, x, y, z, size = 1, bg = 'rgba(19,41,75,0.88)', fg = '#ffffff') {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const fs = 40;
  g.font = `bold ${fs}px system-ui, sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + 42;
  c.width = w; c.height = fs + 28;
  g.font = `bold ${fs}px system-ui, sans-serif`;
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(2, 2, c.width - 4, c.height - 4, 16); g.fill();
  g.strokeStyle = '#C59B27'; g.lineWidth = 3; g.stroke();
  g.fillStyle = fg; g.textBaseline = 'middle';
  g.fillText(text, 21, c.height / 2 + 1);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, fog: true }));
  s.scale.set((c.width / c.height) * 4.2 * size, 4.2 * size, 1);
  s.position.set(x, y, z);
  group.add(s);
  return s;
}

// ============================================================================
// MAIN BUILDER: ALBION — BEAUX-ARTS UK FEDERAL CAPITAL ON REAL SATELLITE MAP
// ============================================================================
export async function buildAlbion(waterMat) {
  const group = new THREE.Group();
  const groundMeshes = [];
  const portals = [];

  // Load geographic metadata, real ESRI satellite imagery, and real AWS Terrarium elevation
  const geo = await (await fetch('albion-geo.json?v=venonis1')).json();
  const [satTex, hImg] = await Promise.all([
    new Promise((res, rej) => {
      const loader = new THREE.TextureLoader();
      loader.load('albion-terrain.jpg?v=venonis1', (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        res(t);
      }, undefined, rej);
    }),
    new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = 'albion-height.png?v=venonis1';
    })
  ]);

  // Decode 16-bit RG elevation grid (identical to Fowling Pond)
  const hg = geo.heightGrid || 256;
  const hCv = document.createElement('canvas');
  hCv.width = hCv.height = hg;
  const hCtx = hCv.getContext('2d', { willReadFrequently: true });
  hCtx.drawImage(hImg, 0, 0, hg, hg);
  const hPx = hCtx.getImageData(0, 0, hg, hg).data;
  const HGT = new Float32Array(hg * hg);
  const elevSpan = Math.max(1, geo.elevHi - geo.elevLo);
  for (let i = 0; i < HGT.length; i++) {
    const v = ((hPx[i * 4] << 8) | hPx[i * 4 + 1]) / 65535;
    HGT[i] = geo.elevLo + v * elevSpan;
  }

  const W_SIZE = geo.worldSize || 4160;
  const HALF_W = W_SIZE / 2;
  const ELEV_CENTER = geo.elevCenter || 113.3;

  function rawTerrainY(x, z) {
    let u = (x + HALF_W) / W_SIZE;
    let v = (z + HALF_W) / W_SIZE;
    u = Math.max(0, Math.min(0.9999, u));
    v = Math.max(0, Math.min(0.9999, v));
    const fc = u * (hg - 1), fr = v * (hg - 1);
    const c0 = Math.floor(fc), r0 = Math.floor(fr);
    const c1 = Math.min(hg - 1, c0 + 1), r1 = Math.min(hg - 1, r0 + 1);
    const dc = fc - c0, dr = fr - r0;
    const h00 = HGT[r0 * hg + c0], h10 = HGT[r0 * hg + c1];
    const h01 = HGT[r1 * hg + c0], h11 = HGT[r1 * hg + c1];
    const h = (h00 * (1 - dc) + h10 * dc) * (1 - dr) + (h01 * (1 - dc) + h11 * dc) * dr;
    // Clamp deep quarry pit outliers and scale vertical relief naturally
    const rel = Math.max(-42, Math.min(48, h - ELEV_CENTER)) * 0.58;
    // Smoothly flatten the cleared Beaux-Arts octagonal citadel (r < 275 -> y = 0)
    const r = Math.hypot(x, z);
    if (r <= 275) return 0;
    if (r >= 460) return rel;
    const t = (r - 275) / (460 - 275);
    const smooth = t * t * (3 - 2 * t);
    return rel * smooth;
  }

  // Walkable floor elevation (includes Capitol podium/interiors & featured ring palaces)
  function groundAt(x, z) {
    // Capitol Building podium & interior floor (96m x 96m cruciform at y = 2.6)
    if (Math.abs(x) < 47 && Math.abs(z) < 47) {
      // Grand staircase landing in South Wing
      if (z > 22 && z < 32 && Math.abs(x) < 8) return 2.6 + Math.max(0, Math.min(2.8, (31 - z) * 0.35));
      return 2.62;
    }
    // Featured Walkable Ring Palaces (raised marble floor at y = 1.4)
    for (const fp of featuredPalaceBounds) {
      const dx = x - fp.x, dz = z - fp.z;
      const lx = dx * Math.cos(-fp.rot) - dz * Math.sin(-fp.rot);
      const lz = dx * Math.sin(-fp.rot) + dz * Math.cos(-fp.rot);
      if (Math.abs(lx) < fp.hw && Math.abs(lz) < fp.hd) return 1.42;
    }
    return rawTerrainY(x, z);
  }
  const featuredPalaceBounds = [];

  // 1. REAL SATELLITE TERRAIN MESH (16 km x 16 km High Cross / Midlands)
  const terrGeo = new THREE.PlaneGeometry(W_SIZE, W_SIZE, 160, 160);
  terrGeo.rotateX(-Math.PI / 2);
  const tPos = terrGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    tPos.setY(i, rawTerrainY(tPos.getX(i), tPos.getZ(i)));
  }
  terrGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(
    terrGeo,
    new THREE.MeshStandardMaterial({ map: satTex, roughness: 0.94, metalness: 0.0 })
  );
  terrain.receiveShadow = true;
  group.add(terrain);
  groundMeshes.push(terrain);

  // ============================================================================
  // SHARED REALISTIC PBR MATERIALS
  // ============================================================================
  const envMap = createGoldenEnvMap();
  const rustPBR = makeLimestonePBR('#bfb49c', '#7c7361', true, 4, 2);
  const ashlarPBR = makeLimestonePBR('#cec5b0', '#8d8472', false, 4, 3);
  const trimPBR = makeLimestonePBR('#dad2c0', '#9f9684', false, 2, 2);

  const mRusticated = new THREE.MeshStandardMaterial({ ...rustPBR, roughness: 0.82, metalness: 0.04, envMap, envMapIntensity: 0.35 });
  const mAshlar = new THREE.MeshStandardMaterial({ ...ashlarPBR, roughness: 0.74, metalness: 0.04, envMap, envMapIntensity: 0.42 });
  const mTrim = new THREE.MeshStandardMaterial({ ...trimPBR, roughness: 0.66, metalness: 0.05, envMap, envMapIntensity: 0.48 });
  const mPlaza = new THREE.MeshStandardMaterial({ map: makePlazaPavingTex(), roughness: 0.78, metalness: 0.03, envMap, envMapIntensity: 0.3 });
  const mGravel = new THREE.MeshStandardMaterial({ color: 0xc5bca6, roughness: 0.92, metalness: 0.0 });
  const mLawn = new THREE.MeshStandardMaterial({ color: 0x415633, roughness: 0.93, metalness: 0.0 });
  const mBoxwood = new THREE.MeshStandardMaterial({ color: 0x2f4325, roughness: 0.90, metalness: 0.0 });
  const mWindowWall = new THREE.MeshStandardMaterial({ map: makePalladianWindowTex(3, 1), roughness: 0.55, metalness: 0.12, envMap, envMapIntensity: 0.65 });
  const mWindowWallSingle = new THREE.MeshStandardMaterial({ map: makePalladianWindowTex(1, 1), roughness: 0.55, metalness: 0.12, envMap, envMapIntensity: 0.65 });
  const mDome = new THREE.MeshStandardMaterial({ map: makeRibbedDomeTex(), roughness: 0.48, metalness: 0.32, envMap, envMapIntensity: 0.85 });
  const mGold = new THREE.MeshStandardMaterial({ color: 0xc59b27, roughness: 0.22, metalness: 0.86, envMap, envMapIntensity: 1.35 });
  const mBronze = new THREE.MeshStandardMaterial({ color: 0x4a3d28, roughness: 0.36, metalness: 0.75, envMap, envMapIntensity: 0.95 });
  const mCarrara = new THREE.MeshStandardMaterial({ map: makeMarbleTex('#ece8df', '#8f8b82', 0.22, false), roughness: 0.24, metalness: 0.06, envMap, envMapIntensity: 0.75 });
  const mCarraraFluted = new THREE.MeshStandardMaterial({ map: makeMarbleTex('#ece8df', '#8f8b82', 0.18, true), roughness: 0.26, metalness: 0.06, envMap, envMapIntensity: 0.72 });
  const mRosso = new THREE.MeshStandardMaterial({ map: makeMarbleTex('#5a1e23', '#e2d4c8', 0.28, true), roughness: 0.22, metalness: 0.08, envMap, envMapIntensity: 0.82 });
  const mVerde = new THREE.MeshStandardMaterial({ map: makeMarbleTex('#264236', '#b8cbbd', 0.24, false), roughness: 0.24, metalness: 0.08, envMap, envMapIntensity: 0.78 });
  const mRotundaFloor = new THREE.MeshStandardMaterial({ map: makeRotundaFloorTex(), roughness: 0.16, metalness: 0.12, envMap, envMapIntensity: 1.05 });
  const mCheckFloor = new THREE.MeshStandardMaterial({ map: makeCheckeredMarbleTex(8, 8), roughness: 0.18, metalness: 0.1, envMap, envMapIntensity: 0.95 });
  const mCoffered = new THREE.MeshStandardMaterial({ map: makeCofferedDomeTex(), roughness: 0.45, metalness: 0.15, envMap, envMapIntensity: 0.6, side: THREE.DoubleSide });
  const mCrimson = new THREE.MeshStandardMaterial({ color: 0x8b1a2b, roughness: 0.86, metalness: 0.02 });
  const mMahogany = new THREE.MeshStandardMaterial({ color: 0x4b2618, roughness: 0.34, metalness: 0.08, envMap, envMapIntensity: 0.55 });
  const mMirror = new THREE.MeshStandardMaterial({ color: 0xdce4ea, roughness: 0.06, metalness: 0.94, envMap, envMapIntensity: 1.5 });
  const mCrystal = new THREE.MeshStandardMaterial({ color: 0xfff5dc, emissive: 0xffd27d, emissiveIntensity: 1.35, roughness: 0.12, metalness: 0.2 });
  const mOculusGlow = new THREE.MeshBasicMaterial({ color: 0xfff8e6, side: THREE.DoubleSide });
  const mWater = waterMat || new THREE.MeshStandardMaterial({ color: 0x3b6778, roughness: 0.15, metalness: 0.25, envMap, envMapIntensity: 1.0 });

  // ============================================================================
  // INSTANCED GEOMETRY ACCUMULATORS (QUEST 3S PERFORMANCE)
  // ============================================================================
  const instColumns = [];      // { x, y, z, r, h, matType: 'stone'|'carrara'|'rosso' }
  const instTreePos = [];      // { x, y, z, s, tone }
  const instHedges = [];       // { x, y, z, sx, sy, sz, ry }
  const instBalusters = [];    // { x, y, z, h }

  function addCol(x, y, z, r, h, matType = 'stone') {
    instColumns.push({ x, y, z, r, h, matType });
  }
  function addBox(parent, w, h, d, x, y, z, mat, ry = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    parent.add(m);
    return m;
  }
  function addPediment(parent, width, height, depth, x, y, z, ry = 0) {
    const s = new THREE.Shape();
    s.moveTo(-width / 2, 0);
    s.lineTo(0, height);
    s.lineTo(width / 2, 0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    g.translate(0, 0, -depth / 2);
    const m = new THREE.Mesh(g, mTrim);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    parent.add(m);
    // Tympanum recessed inner triangle
    const ts = new THREE.Shape();
    ts.moveTo(-width * 0.42, 0.35);
    ts.lineTo(0, height * 0.78);
    ts.lineTo(width * 0.42, 0.35);
    ts.closePath();
    const tg = new THREE.ExtrudeGeometry(ts, { depth: depth + 0.12, bevelEnabled: false });
    tg.translate(0, 0, -(depth + 0.12) / 2);
    const tm = new THREE.Mesh(tg, mAshlar);
    tm.position.set(x, y, z);
    tm.rotation.y = ry;
    parent.add(tm);
    return m;
  }

  function addChandelier(parent, x, y, z, scale = 1.0, withLight = true) {
    const ch = new THREE.Group();
    ch.position.set(x, y, z);
    // Suspension chain rod
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * scale, 0.06 * scale, 4.5 * scale, 8), mGold);
    rod.position.y = 2.25 * scale;
    ch.add(rod);
    // Gilded bronze tiers
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.6 * scale, 0.1 * scale, 8, 24), mGold);
    ring1.rotation.x = Math.PI / 2;
    ch.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.95 * scale, 0.08 * scale, 8, 20), mGold);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.7 * scale;
    ch.add(ring2);
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.32 * scale, 1), mCrystal);
    finial.position.y = -0.65 * scale;
    ch.add(finial);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14 * scale, 8, 6), mCrystal);
      bulb.position.set(Math.cos(a) * 1.6 * scale, 0.2 * scale, Math.sin(a) * 1.6 * scale);
      ch.add(bulb);
    }
    if (withLight) {
      const pt = new THREE.PointLight(0xffdfb0, 2.4 * scale, 44 * scale, 1.4);
      pt.position.set(0, -0.3 * scale, 0);
      ch.add(pt);
    }
    parent.add(ch);
    return ch;
  }

  // ============================================================================
  // 2. OCTAGONAL CITADEL BASE, PLAZAS, 8 RADIAL BOULEVARDS & VERSAILLES PARTERRES
  // ============================================================================
  // Cleared octagonal manicured garden baseplate inside the perimeter wall (r = 250)
  const octBaseShape = new THREE.Shape();
  const WALL_INRADIUS = 248;
  const WALL_CIRCUM = WALL_INRADIUS / Math.cos(Math.PI / 8); // ~268.4
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const px = Math.cos(a) * WALL_CIRCUM, py = Math.sin(a) * WALL_CIRCUM;
    if (i === 0) octBaseShape.moveTo(px, py); else octBaseShape.lineTo(px, py);
  }
  octBaseShape.closePath();
  const octLawnGeo = new THREE.ShapeGeometry(octBaseShape);
  octLawnGeo.rotateX(-Math.PI / 2);
  const octLawn = new THREE.Mesh(octLawnGeo, mLawn);
  octLawn.position.y = 0.05;
  group.add(octLawn);
  groundMeshes.push(octLawn);

  // Grand Circular Capitol Plaza (r = 84)
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(84, 84.6, 0.16, 64), mPlaza);
  plaza.position.y = 0.08;
  group.add(plaza);
  groundMeshes.push(plaza);

  // Inner Octagonal Ring Promenade (r = 160, width = 14)
  const ringPts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    ringPts.push([Math.cos(a) * 172, Math.sin(a) * 172]);
  }
  for (let i = 0; i < 8; i++) {
    const [x1, z1] = ringPts[i], [x2, z2] = ringPts[(i + 1) % 8];
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ang = Math.atan2(z2 - z1, x2 - x1);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(len + 6, 0.14, 12), mPlaza);
    seg.position.set((x1 + x2) / 2, 0.09, (z1 + z2) / 2);
    seg.rotation.y = -ang;
    group.add(seg);
    groundMeshes.push(seg);
  }

  // 8 Radial Tree-Lined Boulevards (N, NE, E, SE, S, SW, W, NW)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const dx = Math.sin(a), dz = Math.cos(a);
    // Inner boulevard (r = 78 to 270)
    const blvdLen = 200;
    const blvd = new THREE.Mesh(new THREE.BoxGeometry(14, 0.16, blvdLen), mPlaza);
    blvd.position.set(dx * (78 + blvdLen / 2), 0.10, dz * (78 + blvdLen / 2));
    blvd.rotation.y = a;
    group.add(blvd);
    groundMeshes.push(blvd);

    // Outer countryside extension avenue (r = 278 to 520, draped gently)
    for (let s = 285; s <= 495; s += 30) {
      const ax = dx * s, az = dz * s;
      const ay = rawTerrainY(ax, az);
      const ext = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.25, 31), mGravel);
      ext.position.set(ax, ay + 0.08, az);
      ext.rotation.y = a;
      group.add(ext);
      // Flanking oak/beech trees along outer avenues
      const px = Math.cos(a), pz = -Math.sin(a);
      for (const side of [-1, 1]) {
        const tx = ax + px * side * 9.5, tz = az + pz * side * 9.5;
        instTreePos.push({ x: tx, y: rawTerrainY(tx, tz), z: tz, s: 1.05 + ((i * 7 + s) % 5) * 0.12, tone: (i + s) % 3 });
      }
    }

    // Symmetrical tree alleys flanking the inner radial boulevards
    const px = Math.cos(a), pz = -Math.sin(a);
    for (let r = 92; r <= 234; r += 16) {
      if (r > 152 && r < 176) continue; // Keep inner ring intersection open
      for (const side of [-1, 1]) {
        instTreePos.push({
          x: dx * r + px * side * 9.8,
          y: 0.08,
          z: dz * r + pz * side * 9.8,
          s: 0.78 + ((i * 3 + r) % 4) * 0.08,
          tone: (i + r) % 3
        });
      }
    }
  }

  // 8 Versailles-Style Geometric Parterre Gardens (in the 8 wedges between radial boulevards)
  for (let i = 0; i < 8; i++) {
    const aMid = (i * Math.PI) / 4 + Math.PI / 8;
    const fx = Math.sin(aMid) * 124, fz = Math.cos(aMid) * 124;

    // Circular stone fountain basin at center of each parterre wedge
    const curb = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.0, 0.75, 24), mTrim);
    curb.position.set(fx, 0.42, fz);
    group.add(curb);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, 0.55, 24), mWater);
    pool.position.set(fx, 0.55, fz);
    group.add(pool);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 2.4, 12), mTrim);
    ped.position.set(fx, 1.6, fz);
    group.add(ped);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.1, 0.7, 16), mTrim);
    bowl.position.set(fx, 2.9, fz);
    group.add(bowl);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.3, 10), mGold);
    finial.position.set(fx, 3.85, fz);
    group.add(finial);

    // Geometric gravel parterre walks radiating from fountain
    for (let k = 0; k < 4; k++) {
      const wa = aMid + (k * Math.PI) / 2;
      const walk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 46), mGravel);
      walk.position.set(fx, 0.08, fz);
      walk.rotation.y = wa;
      group.add(walk);
    }
    const ringWalk = new THREE.Mesh(new THREE.RingGeometry(11, 13.8, 28), mGravel);
    ringWalk.rotation.x = -Math.PI / 2;
    ringWalk.position.set(fx, 0.11, fz);
    group.add(ringWalk);

    // Trimmed Versailles boxwood parterre hedges around each fountain
    for (let k = 0; k < 8; k++) {
      const ha = aMid + (k * Math.PI) / 4;
      instHedges.push({
        x: fx + Math.sin(ha) * 16.5,
        y: 0.55,
        z: fz + Math.cos(ha) * 16.5,
        sx: 5.5, sy: 0.95, sz: 1.4,
        ry: ha
      });
    }
    // Symmetrical corner topiary / garden trees & manicured Versailles hedge borders inside each wedge
    for (const dAng of [-0.21, -0.11, 0.11, 0.21]) {
      const ta = aMid + dAng;
      instTreePos.push({ x: Math.sin(ta) * 100, y: 0.08, z: Math.cos(ta) * 100, s: 0.68, tone: i % 3 });
      instTreePos.push({ x: Math.sin(ta) * 147, y: 0.08, z: Math.cos(ta) * 147, s: 0.78, tone: (i + 1) % 3 });
      instTreePos.push({ x: Math.sin(ta) * 232, y: 0.08, z: Math.cos(ta) * 232, s: 0.92, tone: (i + 2) % 3 });
    }
    for (const dAng of [-0.18, 0.18]) {
      const ha = aMid + dAng;
      instHedges.push({ x: Math.sin(ha) * 124, y: 0.55, z: Math.cos(ha) * 124, sx: 14, sy: 0.95, sz: 1.5, ry: ha });
    }
  }

  // ============================================================================
  // 3. STONE OCTAGONAL PERIMETER WALL, 8 CORNER BASTIONS & 8 TRIUMPHAL GATES
  // ============================================================================
  const octVerts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    octVerts.push([Math.sin(a) * WALL_CIRCUM, Math.cos(a) * WALL_CIRCUM, a]);
  }
  const sideLen = 2 * WALL_INRADIUS * Math.tan(Math.PI / 8); // ~205.4 m per side

  for (let i = 0; i < 8; i++) {
    const [x1, z1] = octVerts[i];
    const [x2, z2] = octVerts[(i + 1) % 8];
    const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    const wallAng = Math.atan2(x2 - x1, z2 - z1);
    const gateHalf = 11;
    const halfSeg = (sideLen - gateHalf * 2) / 2;

    // Left & Right rusticated curtain walls flanking the central Triumphal Gate
    const ux = (x2 - x1) / sideLen, uz = (z2 - z1) / sideLen;
    for (const dir of [-1, 1]) {
      const dist = gateHalf + halfSeg / 2;
      const sx = mx + ux * dir * dist, sz = mz + uz * dir * dist;
      addBox(group, 4.4, 7.2, halfSeg, sx, 3.6, sz, mRusticated, wallAng);
      addBox(group, 5.1, 0.9, halfSeg + 0.5, sx, 7.5, sz, mTrim, wallAng);
      // Parapet wall
      addBox(group, 1.1, 1.4, halfSeg, sx + uz * 1.6, 8.5, sz - ux * 1.6, mAshlar, wallAng);
      addBox(group, 1.1, 1.4, halfSeg, sx - uz * 1.6, 8.5, sz + ux * 1.6, mAshlar, wallAng);
    }

    // Grand Triumphal Gate Arch (real open roadway portal!)
    const gateG = new THREE.Group();
    gateG.position.set(mx, 0, mz);
    gateG.rotation.y = wallAng + Math.PI / 2;
    // Left & right massive triumphal piers
    addBox(gateG, 5.6, 12.5, 6.2, -9.2, 6.25, 0, mRusticated);
    addBox(gateG, 5.6, 12.5, 6.2,  9.2, 6.25, 0, mRusticated);
    // Upper entablature attic spanning the 12.8 m open portal
    addBox(gateG, 25.0, 3.8, 6.6, 0, 12.6, 0, mAshlar);
    addBox(gateG, 26.2, 1.0, 7.4, 0, 14.8, 0, mTrim);
    addPediment(gateG, 18.0, 3.4, 6.4, 0, 15.3, 0, 0);
    // Paired Corinthian gate columns
    for (const sx of [-10.4, -7.8, 7.8, 10.4]) {
      for (const sz of [-3.4, 3.4]) {
        const wp = new THREE.Vector3(sx, 0, sz).applyAxisAngle(new THREE.Vector3(0, 1, 0), gateG.rotation.y).add(gateG.position);
        addCol(wp.x, 1.0, wp.z, 0.42, 9.6, 'stone');
      }
    }
    group.add(gateG);

    // Corner Bastion Pavilion Tower at octVerts[i]
    const [bx, bz, ba] = octVerts[i];
    const bast = new THREE.Group();
    bast.position.set(bx, 0, bz);
    bast.rotation.y = ba;
    addBox(bast, 15.5, 11.5, 15.5, 0, 5.75, 0, mRusticated);
    addBox(bast, 16.6, 1.1, 16.6, 0, 11.9, 0, mTrim);
    addBox(bast, 12.5, 3.2, 12.5, 0, 14.0, 0, mAshlar);
    const bDome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), mDome);
    bDome.position.y = 15.5;
    bast.add(bDome);
    const bFin = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 8), mGold);
    bFin.position.y = 21.5;
    bast.add(bFin);
    group.add(bast);
  }

  // Lush countryside oak/beech woodland clusters outside & along the octagonal wall (matching aerial render!)
  for (let i = 0; i < 520; i++) {
    const a = (i / 520) * Math.PI * 2 + Math.sin(i * 17.3) * 0.06;
    const r = i < 220 ? (268 + ((i * 29) % 68)) : (330 + ((i * 73) % 180));
    // Keep the 8 radial outer avenues clear
    const modA = Math.abs(((a + Math.PI / 8) % (Math.PI / 4)) - Math.PI / 8);
    if (modA < 0.065) continue;
    const tx = Math.sin(a) * r, tz = Math.cos(a) * r;
    instTreePos.push({ x: tx, y: rawTerrainY(tx, tz), z: tz, s: 1.15 + ((i * 19) % 7) * 0.14, tone: i % 3 });
  }

  // ============================================================================
  // 4. 16 DOMED BEAUX-ARTS RING PALACES (3 WITH FULL WALKABLE INTERIORS!)
  // ============================================================================
  function buildExteriorRingPalace(x, z, rotY) {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    p.rotation.y = rotY;
    // Rusticated podium + grand steps
    addBox(p, 38, 2.0, 26, 0, 1.0, 0, mRusticated);
    addBox(p, 14, 0.7, 4.2, 0, 0.35, 14.5, mTrim);
    addBox(p, 12.5, 0.7, 2.6, 0, 1.05, 13.7, mTrim);
    // Main Beaux-Arts body with Palladian arched windows
    addBox(p, 35, 11.2, 22, 0, 7.6, 0, mWindowWall);
    // Corner quoined pavilions
    addBox(p, 9.2, 12.2, 23.6, -13.5, 8.1, 0, mAshlar);
    addBox(p, 9.2, 12.2, 23.6,  13.5, 8.1, 0, mAshlar);
    // Entablature cornice & roof balustrade
    addBox(p, 37.2, 1.3, 24.5, 0, 13.8, 0, mTrim);
    addBox(p, 36.0, 1.2, 0.7, 0, 15.0,  11.8, mAshlar);
    addBox(p, 36.0, 1.2, 0.7, 0, 15.0, -11.8, mAshlar);
    // Front projecting hexastyle Corinthian portico
    addBox(p, 15.5, 1.3, 5.2, 0, 13.2, 13.2, mTrim);
    addPediment(p, 15.5, 3.4, 4.8, 0, 13.85, 13.2, 0);
    for (let c = -2.5; c <= 2.5; c += 1) {
      const wp = new THREE.Vector3(c * 2.5, 2.0, 14.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(p.position);
      addCol(wp.x, 2.0, wp.z, 0.42, 10.6, 'stone');
    }
    // Central colonnaded drum + weathered ribbed dome + gilded lantern
    const attic = new THREE.Mesh(new THREE.BoxGeometry(15, 2.6, 15), mAshlar);
    attic.position.y = 15.6;
    p.add(attic);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.7, 5.2, 20), mWindowWall);
    drum.position.y = 19.2;
    p.add(drum);
    const drumCornice = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 6.6, 0.8, 20), mTrim);
    drumCornice.position.y = 22.0;
    p.add(drumCornice);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.3, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), mDome);
    dome.position.y = 22.2;
    p.add(dome);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 3.2, 12), mTrim);
    lantern.position.y = 29.5;
    p.add(lantern);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.2, 8), mGold);
    spire.position.y = 32.1;
    p.add(spire);
    group.add(p);
    return p;
  }

  // Walkable Ring Palace Builder (Hall of Mirrors, Supreme Court, Grand Treasury)
  function buildWalkablePalace(type, x, z, rotY) {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    p.rotation.y = rotY;
    const W = type === 'mirrors' ? 38 : 34;
    const D = type === 'mirrors' ? 20 : 24;
    const H = 12.6;
    featuredPalaceBounds.push({ x, z, rot: rotY, hw: W / 2 - 1, hd: D / 2 - 1 });

    // Raised podium + open front steps
    addBox(p, W + 2, 1.4, D + 2, 0, 0.7, 0, mRusticated);
    addBox(p, 11, 0.45, 3.6, 0, 0.22, D / 2 + 2.4, mTrim);
    addBox(p, 10, 0.45, 2.4, 0, 0.68, D / 2 + 1.8, mTrim);
    addBox(p, 9,  0.45, 1.4, 0, 1.12, D / 2 + 1.2, mTrim);

    // Polished Checkered Marble Interior Floor (registered in groundMeshes!)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W - 1.2, 0.14, D - 1.2), type === 'treasury' ? mRotundaFloor : mCheckFloor);
    floor.position.set(0, 1.42, 0);
    p.add(floor);
    groundMeshes.push(floor);

    // Hollow exterior/interior walls with WIDE OPEN front entrance portal (width 7m, height 8.5m)
    const t = 1.2;
    const sideW = (W - 7.0) / 2;
    // Front wall left & right of open portal + transom above portal
    addBox(p, sideW, H, t, -(3.5 + sideW / 2), 1.4 + H / 2, D / 2 - t / 2, mWindowWallSingle);
    addBox(p, sideW, H, t,  (3.5 + sideW / 2), 1.4 + H / 2, D / 2 - t / 2, mWindowWallSingle);
    addBox(p, 7.2, H - 8.5, t, 0, 1.4 + 8.5 + (H - 8.5) / 2, D / 2 - t / 2, mAshlar);
    // Back wall
    addBox(p, W, H, t, 0, 1.4 + H / 2, -D / 2 + t / 2, mWindowWall);
    // Left & Right side walls
    addBox(p, t, H, D - 2 * t, -W / 2 + t / 2, 1.4 + H / 2, 0, mWindowWall);
    addBox(p, t, H, D - 2 * t,  W / 2 - t / 2, 1.4 + H / 2, 0, mWindowWall);

    // Exterior front portico + pediment + roof cornice + dome
    addBox(p, 15, 1.3, 4.8, 0, 1.4 + H + 0.5, D / 2 + 2.2, mTrim);
    addPediment(p, 15, 3.2, 4.4, 0, 1.4 + H + 1.15, D / 2 + 2.2, 0);
    addBox(p, W + 2.2, 1.2, D + 2.2, 0, 1.4 + H + 0.5, 0, mTrim);
    for (const cx of [-6.0, -3.6, 3.6, 6.0]) {
      const wp = new THREE.Vector3(cx, 1.4, D / 2 + 3.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(p.position);
      addCol(wp.x, 1.4, wp.z, 0.42, H - 0.3, 'stone');
    }

    // Coffered ceiling + exterior drum & ribbed dome
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W - 1.5, D - 1.5), mCoffered);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, 1.4 + H - 0.2, 0);
    p.add(ceil);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.5, 5.0, 20), mWindowWall);
    drum.position.y = 1.4 + H + 3.2;
    p.add(drum);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), mDome);
    dome.position.y = 1.4 + H + 5.6;
    p.add(dome);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.2, 8), mGold);
    spire.position.y = 1.4 + H + 12.6;
    p.add(spire);

    // Interior warm ambient fill so palace interiors are luminous & museum-grade
    const hemiIn = new THREE.PointLight(0xffe6bd, 2.0, 38, 1.2);
    hemiIn.position.set(0, 1.4 + H - 2.2, 0);
    p.add(hemiIn);

    // BESPOKE BEAUX-ARTS INTERIOR FURNISHINGS
    if (type === 'mirrors') {
      // DIPLOMATIC HALL OF MIRRORS: 7 tall gilded arched mirrors on back wall + velvet banquettes + 4 crystal chandeliers
      for (let i = -3; i <= 3; i++) {
        const mx = i * 4.8;
        // Gilded mirror frame & reflective mirror glass
        addBox(p, 3.6, 8.2, 0.28, mx, 5.9, -D / 2 + 1.35, mGold);
        addBox(p, 3.0, 7.5, 0.34, mx, 5.9, -D / 2 + 1.38, mMirror);
        // Corinthian marble pilasters between mirrors
        addBox(p, 0.65, 10.6, 0.65, mx + 2.4, 6.7, -D / 2 + 1.5, mCarrara);
        addBox(p, 0.85, 0.7, 0.85, mx + 2.4, 12.1, -D / 2 + 1.5, mGold);
        // Crimson velvet & gilt ceremonial console banquettes
        if (Math.abs(i) <= 2) {
          addBox(p, 3.2, 0.65, 1.3, mx, 2.0, -D / 2 + 3.2, mCrimson);
          addBox(p, 3.3, 0.22, 1.35, mx, 1.62, -D / 2 + 3.2, mGold);
        }
      }
      // 4 Crystal & Gilt Chandeliers down the center axis
      for (const cx of [-11, -3.7, 3.7, 11]) {
        addChandelier(p, cx, 10.6, 0, 0.92, Math.abs(cx) < 8);
      }
      // Gilded vaulted ceiling ribs
      for (let i = -3; i <= 3; i++) {
        addBox(p, 0.45, 0.55, D - 2.4, i * 4.8, 1.4 + H - 0.5, 0, mGold);
      }
    } else if (type === 'court') {
      // SUPREME COURT OF ALBION: walnut wood paneling, elevated crimson & mahogany Justices' Bench, gilded canopy
      addBox(p, W - 2.8, 4.2, 0.35, 0, 3.5, -D / 2 + 1.35, mMahogany);
      addBox(p, 0.35, 4.2, D - 2.8, -W / 2 + 1.35, 3.5, 0, mMahogany);
      addBox(p, 0.35, 4.2, D - 2.8,  W / 2 - 1.35, 3.5, 0, mMahogany);
      // Elevated Judicial Dais & Mahogany Bench for 9 Justices
      addBox(p, 16, 1.1, 5.2, 0, 1.95, -D / 2 + 4.8, mMahogany);
      addBox(p, 14.5, 1.35, 1.1, 0, 3.15, -D / 2 + 6.8, mMahogany);
      addBox(p, 14.7, 0.18, 1.25, 0, 3.88, -D / 2 + 6.8, mGold);
      for (let j = -3; j <= 3; j++) {
        addBox(p, 1.1, 1.5, 0.9, j * 1.9, 3.2, -D / 2 + 4.6, mCrimson);
      }
      // Crimson & Gold Royal/Federal Crest Backdrop behind Bench
      addBox(p, 6.2, 6.8, 0.4, 0, 7.6, -D / 2 + 1.6, mCrimson);
      addBox(p, 6.8, 0.5, 0.8, 0, 11.1, -D / 2 + 1.7, mGold);
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 1), mGold);
      crest.position.set(0, 8.6, -D / 2 + 2.0);
      p.add(crest);
      // Counsel tables & spectator benches
      addBox(p, 4.8, 0.95, 1.6, -4.5, 1.9, 1.0, mMahogany);
      addBox(p, 4.8, 0.95, 1.6,  4.5, 1.9, 1.0, mMahogany);
      for (const bz of [5.0, 7.4]) {
        addBox(p, 9.5, 0.85, 0.9, -6.2, 1.85, bz, mMahogany);
        addBox(p, 9.5, 0.85, 0.9,  6.2, 1.85, bz, mMahogany);
      }
      addChandelier(p, -6, 10.6, 0, 0.95, true);
      addChandelier(p,  6, 10.6, 0, 0.95, true);
    } else if (type === 'treasury') {
      // GRAND TREASURY & BANKING ROTUNDA: marble teller counters, bronze grilles, central gilded rotunda desk
      for (const sx of [-10, 10]) {
        addBox(p, 1.8, 1.4, 14, sx, 2.1, -1, mCarrara);
        addBox(p, 0.25, 2.4, 13.5, sx + (sx > 0 ? -0.75 : 0.75), 3.9, -1, mGold);
      }
      const centerDesk = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 1.25, 16), mRosso);
      centerDesk.position.set(0, 2.05, -1);
      p.add(centerDesk);
      addChandelier(p, 0, 10.8, -1, 1.15, true);
    }

    group.add(p);
    return p;
  }

  // Place all 16 Domed Beaux-Arts Ring Palaces (2 per wedge at r = 198, facing inward!)
  const ringPalaceRadius = 198;
  let mirrorsPos = null, courtPos = null, treasuryPos = null;
  for (let w = 0; w < 8; w++) {
    const wedgeCenter = (w * Math.PI) / 4 + Math.PI / 8;
    for (const side of [-1, 1]) {
      const a = wedgeCenter + side * 0.165;
      const px = Math.sin(a) * ringPalaceRadius;
      const pz = Math.cos(a) * ringPalaceRadius;
      const faceCenter = Math.atan2(-px, -pz);
      // Pick 3 prominent south/east/north-east ring palaces for full walkable interiors
      if (w === 0 && side === -1) {
        buildWalkablePalace('mirrors', px, pz, faceCenter);
        mirrorsPos = { x: px, z: pz, rot: faceCenter };
        makeLabel(group, 'Diplomatic Hall of Mirrors', px, 35.5, pz, 0.85);
      } else if (w === 7 && side === 1) {
        buildWalkablePalace('court', px, pz, faceCenter);
        courtPos = { x: px, z: pz, rot: faceCenter };
        makeLabel(group, 'Supreme Court of Venonis', px, 35.5, pz, 0.85);
      } else if (w === 3 && side === -1) {
        buildWalkablePalace('treasury', px, pz, faceCenter);
        treasuryPos = { x: px, z: pz, rot: faceCenter };
        makeLabel(group, 'Grand Treasury of Venonis', px, 35.5, pz, 0.85);
      } else {
        buildExteriorRingPalace(px, pz, faceCenter);
      }
    }
  }

  // ============================================================================
  // 5. MONUMENTAL CENTRAL BEAUX-ARTS CAPITOL BUILDING (EXTERIOR + 3 INTERIORS!)
  // ============================================================================
  const cap = new THREE.Group();
  group.add(cap);

  // 5A. Raised Rusticated Podium (96m x 96m, y = 0..2.6m) & 4 Cardinal Grand Staircases
  addBox(cap, 92, 2.6, 92, 0, 1.3, 0, mRusticated);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const stG = new THREE.Group();
    stG.rotation.y = a;
    for (let s = 0; s < 6; s++) {
      const sh = 0.43;
      addBox(stG, 24 - s * 0.4, sh, 1.6, 0, s * sh + sh / 2, 53.5 - s * 1.35, mTrim);
    }
    // Flanking monumental stair cheek walls with bronze urns
    for (const sx of [-12.8, 12.8]) {
      addBox(stG, 2.2, 2.8, 9.2, sx, 1.4, 50.0, mRusticated);
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.42, 1.6, 12), mBronze);
      urn.position.set(sx, 3.6, 53.8);
      stG.add(urn);
    }
    cap.add(stG);
  }

  // 5B. Exterior Corner Pavilions, Quadrant Colonnade Wings & 4 Hexastyle Corinthian Porticoes
  // 4 Corner Rusticated Pavilions (kept outside the interior chambers: |x| 24..44, |z| 24..44)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(cap, 20, 15.8, 20, sx * 34, 2.6 + 7.9, sz * 34, mWindowWall);
      addBox(cap, 21.4, 1.3, 21.4, sx * 34, 19.0, sz * 34, mTrim);
      // Corner pavilion stone balustrade & miniature cupola
      addBox(cap, 18.5, 1.4, 18.5, sx * 34, 20.3, sz * 34, mAshlar);
      const cDome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mDome);
      cDome.position.set(sx * 34, 21.0, sz * 34);
      cap.add(cDome);
      const cFin = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.8, 8), mGold);
      cFin.position.set(sx * 34, 27.0, sz * 34);
      cap.add(cFin);
      // Connecting low outer colonnade screens along the quadrant perimeter
      addBox(cap, 12, 13.5, 4.5, sx * 20, 2.6 + 6.75, sz * 38, mWindowWallSingle);
      addBox(cap, 4.5, 13.5, 12, sx * 38, 2.6 + 6.75, sz * 20, mWindowWallSingle);
    }
  }

  // 4 Cardinal Projecting Hexastyle Corinthian Porticoes with OPEN GRAND ARCHED PORTALS
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const portG = new THREE.Group();
    portG.rotation.y = a;
    // Left & Right wall piers flanking the 7m-wide open entrance portal at z = 44
    addBox(portG, 10.5, 16.4, 2.4, -8.75, 2.6 + 8.2, 43.8, mAshlar);
    addBox(portG, 10.5, 16.4, 2.4,  8.75, 2.6 + 8.2, 43.8, mAshlar);
    // Architrave & transom above the 9.2m-tall open portal
    addBox(portG, 7.5, 7.2, 2.4, 0, 2.6 + 9.2 + 3.6, 43.8, mAshlar);
    // Gilded bronze portal surround
    addBox(portG, 0.55, 9.2, 2.6, -3.5, 2.6 + 4.6, 43.8, mBronze);
    addBox(portG, 0.55, 9.2, 2.6,  3.5, 2.6 + 4.6, 43.8, mBronze);
    addBox(portG, 7.6, 0.65, 2.7, 0, 2.6 + 9.2, 43.8, mGold);

    // Projecting Portico Entablature & Sculpted Triangular Pediment
    addBox(portG, 26.5, 2.0, 7.8, 0, 18.8, 47.2, mTrim);
    addPediment(portG, 26.5, 5.4, 7.2, 0, 19.8, 47.2, 0);
    // 6 Fluted Corinthian Portico Columns (leaves central 6.4m walkway completely open!)
    for (const cx of [-11.0, -7.2, -3.8, 3.8, 7.2, 11.0]) {
      const wp = new THREE.Vector3(cx, 2.6, 50.0).applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
      addCol(wp.x, 2.6, wp.z, 0.62, 15.2, 'stone');
    }
    cap.add(portG);
  }

  // 5C. TOWERING DOUBLE-TIERED COLONNADED DRUM, RIBBED DOME & LANTERN CUPOLA (y = 20..64m)
  // Square attic base framing the drum (open hollow center above Rotunda!)
  for (const s of [-1, 1]) {
    addBox(cap, 38, 5.6, 4.2, 0, 21.8, s * 17.5, mAshlar);
    addBox(cap, 4.2, 5.6, 31, s * 17.5, 21.8, 0, mAshlar);
  }
  // Lower Peristyle Drum (24 exterior Corinthian columns around clerestory drum)
  const extDrum = new THREE.Mesh(new THREE.CylinderGeometry(14.8, 15.2, 12.5, 32, 1, true), mWindowWall);
  extDrum.position.y = 30.2;
  cap.add(extDrum);
  // Hollow open-center drum cornices (so Rotunda interior opens cleanly up into the coffered dome & oculus!)
  const drumBaseRing = new THREE.Mesh(new THREE.TorusGeometry(16.2, 1.65, 8, 40), mTrim);
  drumBaseRing.rotation.x = Math.PI / 2; drumBaseRing.scale.set(1, 1, 0.55); drumBaseRing.position.y = 24.4;
  cap.add(drumBaseRing);
  const drumTopCornice = new THREE.Mesh(new THREE.TorusGeometry(16.2, 1.85, 8, 40), mTrim);
  drumTopCornice.rotation.x = Math.PI / 2; drumTopCornice.scale.set(1, 1, 0.55); drumTopCornice.position.y = 36.8;
  cap.add(drumTopCornice);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    addCol(Math.sin(a) * 16.6, 25.0, Math.cos(a) * 16.6, 0.52, 11.2, 'stone');
  }
  // Upper Attic Clerestory Drum
  const upperDrum = new THREE.Mesh(new THREE.CylinderGeometry(14.3, 14.6, 5.4, 32, 1, true), mAshlar);
  upperDrum.position.y = 40.2;
  cap.add(upperDrum);
  const upperCornice = new THREE.Mesh(new THREE.TorusGeometry(14.6, 0.85, 8, 40), mTrim);
  upperCornice.rotation.x = Math.PI / 2; upperCornice.scale.set(1, 1, 0.65); upperCornice.position.y = 43.2;
  cap.add(upperCornice);
  // Grand Weathered Lead-Stone & Gilded Ribbed Exterior Dome
  const extDome = new THREE.Mesh(new THREE.SphereGeometry(14.4, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), mDome);
  extDome.scale.set(1, 1.08, 1);
  extDome.position.y = 43.4;
  cap.add(extDome);
  // 16 Raised 24k Gold Structural Dome Ribs
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(14.55, 0.16, 6, 24, Math.PI * 0.49), mGold);
    rib.scale.set(1, 1.08, 1);
    rib.position.y = 43.4;
    rib.rotation.y = a;
    cap.add(rib);
  }
  // Open Colonnaded Lantern Cupola + Golden Orb & Spire Finial
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.1, 1.4, 16), mTrim);
  lanternBase.position.y = 58.6;
  cap.add(lanternBase);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addCol(Math.sin(a) * 3.1, 59.3, Math.cos(a) * 3.1, 0.22, 4.2, 'stone');
  }
  const lanternCap = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), mDome);
  lanternCap.position.y = 63.5;
  cap.add(lanternCap);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 12), mGold);
  orb.position.y = 67.2;
  cap.add(orb);
  const finialSpire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 3.2, 8), mGold);
  finialSpire.position.y = 69.2;
  cap.add(finialSpire);

  // ============================================================================
  // 5D. WALKABLE INTERIOR #1 — CENTRAL GRAND ROTUNDA (y = 2.62..45m!)
  // ============================================================================
  const rotFloor = new THREE.Mesh(new THREE.CylinderGeometry(16.2, 16.2, 0.12, 48), mRotundaFloor);
  rotFloor.position.set(0, 2.64, 0);
  cap.add(rotFloor);
  groundMeshes.push(rotFloor);

  // Raised golden compass-rose meridian medallion at Rotunda center
  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.55, 0.08, 32), mGold);
  medallion.position.set(0, 2.71, 0);
  cap.add(medallion);

  // 8 Diagonal Rotunda Marble Piers (leaving all 4 cardinal grand archways 9m wide x 11m tall OPEN!)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const px = Math.sin(a) * 14.8, pz = Math.cos(a) * 14.8;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(5.6, 13.5, 2.4), mCarrara);
    pier.position.set(px, 2.62 + 6.75, pz);
    pier.rotation.y = a;
    cap.add(pier);
    // Classical Arched Statuary Niche + Rosso Levanto pedestal + bronze statue
    const pedX = Math.sin(a) * 13.2, pedZ = Math.cos(a) * 13.2;
    const ped = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.8, 1.5), mRosso);
    ped.position.set(pedX, 2.62 + 0.9, pedZ);
    ped.rotation.y = a;
    cap.add(ped);
    const stat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 2.4, 10), mBronze);
    stat.position.set(pedX, 2.62 + 3.0, pedZ);
    cap.add(stat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mBronze);
    head.position.set(pedX, 2.62 + 4.45, pedZ);
    cap.add(head);

    // Paired fluted Corinthian columns flanking each pier (16 total in lower tier!)
    for (const dA of [-0.145, 0.145]) {
      const ca = a + dA;
      addCol(Math.sin(ca) * 13.4, 2.62, Math.cos(ca) * 13.4, 0.56, 11.4, i % 2 === 0 ? 'carrara' : 'rosso');
    }
  }

  // Gilded Entablature Ring & Balustraded Whispering Gallery (y = 14.5..16.2m)
  const galleryRing = new THREE.Mesh(new THREE.TorusGeometry(13.8, 0.72, 10, 48), mGold);
  galleryRing.rotation.x = Math.PI / 2;
  galleryRing.position.y = 14.6;
  cap.add(galleryRing);
  const galleryLedge = new THREE.Mesh(new THREE.TorusGeometry(13.4, 0.45, 8, 48), mCarrara);
  galleryLedge.rotation.x = Math.PI / 2;
  galleryLedge.position.y = 15.8;
  cap.add(galleryLedge);

  // Upper Rotunda Clerestory Cylinder + Coffered Gilded Inner Dome + Luminous Oculus!
  const innerDrum = new THREE.Mesh(new THREE.CylinderGeometry(14.0, 14.0, 15.5, 32, 1, true), mWindowWall);
  innerDrum.material = mWindowWall.clone();
  innerDrum.material.side = THREE.BackSide;
  innerDrum.position.y = 22.8;
  cap.add(innerDrum);
  const upperGiltRing = new THREE.Mesh(new THREE.TorusGeometry(13.8, 0.55, 10, 48), mGold);
  upperGiltRing.rotation.x = Math.PI / 2;
  upperGiltRing.position.y = 30.6;
  cap.add(upperGiltRing);

  const innerDome = new THREE.Mesh(
    new THREE.SphereGeometry(13.9, 32, 20, 0, Math.PI * 2, 0.24, Math.PI * 0.44),
    mCoffered
  );
  innerDome.position.y = 30.6;
  cap.add(innerDome);

  // Bright Glowing Oculus Skylight Ring at Apex of Inner Dome
  const oculusDisc = new THREE.Mesh(new THREE.CircleGeometry(3.4, 24), mOculusGlow);
  oculusDisc.rotation.x = Math.PI / 2;
  oculusDisc.position.y = 44.1;
  cap.add(oculusDisc);
  const oculusRing = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.35, 10, 32), mGold);
  oculusRing.rotation.x = Math.PI / 2;
  oculusRing.position.y = 44.0;
  cap.add(oculusRing);

  // Monumental Hanging Crystal-and-Gilt Rotunda Chandelier + Warm Interior Illumination
  addChandelier(cap, 0, 16.5, 0, 2.1, true);
  const rotUpperLight = new THREE.PointLight(0xfff0d4, 3.2, 65, 1.0);
  rotUpperLight.position.set(0, 34, 0);
  cap.add(rotUpperLight);
  const rotLowerFill = new THREE.PointLight(0xffe4b5, 2.2, 55, 1.1);
  rotLowerFill.position.set(0, 8.5, 0);
  cap.add(rotLowerFill);

  // ============================================================================
  // 5E. WALKABLE INTERIOR #2 — UK FEDERAL PARLIAMENT CHAMBER (NORTH WING, z = -15..-43)
  // ============================================================================
  const parlFloor = new THREE.Mesh(new THREE.BoxGeometry(27, 0.14, 29), mCheckFloor);
  parlFloor.position.set(0, 2.64, -29.5);
  cap.add(parlFloor);
  groundMeshes.push(parlFloor);

  // Parliament side walls (rich mahogany wainscoting + upper Palladian marble arcades)
  for (const sx of [-1, 1]) {
    addBox(cap, 1.2, 15.8, 29, sx * 13.8, 2.62 + 7.9, -29.5, mWindowWall);
    addBox(cap, 0.4, 4.4, 28, sx * 13.1, 2.62 + 2.2, -29.5, mMahogany);
    // Fluted interior Rosso Levanto pilasters along both walls
    for (const pz of [-19, -25, -31, -37]) {
      addCol(sx * 12.6, 2.62, pz, 0.46, 13.8, 'rosso');
    }
  }
  // Coffered Gilded Ceiling over Parliament Chamber
  const parlCeil = new THREE.Mesh(new THREE.PlaneGeometry(27.5, 29), mCoffered);
  parlCeil.rotation.x = Math.PI / 2;
  parlCeil.position.set(0, 18.2, -29.5);
  cap.add(parlCeil);
  for (const rz of [-18, -24, -30, -36, -42]) {
    addBox(cap, 27, 0.65, 0.55, 0, 17.9, rz, mGold);
  }

  // Tiered Semicircular Mahogany & Crimson-Velvet Parliamentary Hemicycle Benches
  const hemiCenterZ = -35.5;
  for (let tier = 0; tier < 4; tier++) {
    const rad = 6.2 + tier * 2.25;
    const tierY = 2.68 + tier * 0.42;
    const segs = 12 + tier * 2;
    for (let s = 0; s < segs; s++) {
      const a = -Math.PI * 0.44 + (s / (segs - 1)) * Math.PI * 0.88;
      if (Math.abs(a) < 0.14) continue; // Central ceremonial aisle open!
      const bx = Math.sin(a) * rad;
      const bz = hemiCenterZ + Math.cos(a) * rad;
      // Stepped floor riser
      addBox(cap, 2.0, 0.42 * (tier + 1), 1.9, bx, 2.62 + 0.21 * (tier + 1), bz, mMahogany, a);
      // Crimson velvet bench seat & backrest
      addBox(cap, 1.85, 0.55, 0.72, bx, tierY + 0.35, bz, mCrimson, a);
      addBox(cap, 1.85, 0.95, 0.22, bx + Math.sin(a) * 0.32, tierY + 0.72, bz + Math.cos(a) * 0.32, mCrimson, a);
      // Mahogany writing desk with gleaming brass lamp
      addBox(cap, 1.9, 0.88, 0.42, bx - Math.sin(a) * 0.52, tierY + 0.52, bz - Math.cos(a) * 0.52, mMahogany, a);
      if (s % 2 === 0) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), mCrystal);
        lamp.position.set(bx - Math.sin(a) * 0.52, tierY + 1.08, bz - Math.cos(a) * 0.52);
        cap.add(lamp);
      }
    }
  }

  // Elevated Speaker's Dais & Gilded Baroque Baldacchino Canopy (North Focal Point, z = -39.5)
  addBox(cap, 9.5, 1.2, 4.6, 0, 2.62 + 0.6, -40.2, mMahogany);
  addBox(cap, 8.6, 1.4, 1.0, 0, 2.62 + 1.9, -38.4, mMahogany);
  addBox(cap, 8.8, 0.16, 1.15, 0, 2.62 + 2.62, -38.4, mGold);
  // Crimson velvet Speaker's Chair & Gilded Canopy Backdrop
  addBox(cap, 2.0, 3.2, 1.2, 0, 2.62 + 2.8, -40.5, mCrimson);
  addBox(cap, 7.4, 9.2, 0.45, 0, 2.62 + 6.0, -42.1, mCrimson);
  addBox(cap, 8.2, 0.9, 2.8, 0, 2.62 + 11.2, -40.8, mGold);
  for (const cx of [-3.6, 3.6]) addCol(cx, 2.62 + 1.2, -39.6, 0.36, 9.6, 'rosso');
  const parlCrest = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 1), mGold);
  parlCrest.position.set(0, 2.62 + 8.6, -41.6);
  cap.add(parlCrest);

  // Clerks' Table with Ceremonial Golden Mace
  addBox(cap, 3.6, 1.0, 1.8, 0, 2.62 + 0.5, -35.0, mMahogany);
  const mace = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 1.6, 10), mGold);
  mace.rotation.z = Math.PI / 2;
  mace.position.set(0, 2.62 + 1.12, -35.0);
  cap.add(mace);
  const maceHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mGold);
  maceHead.position.set(0.85, 2.62 + 1.12, -35.0);
  cap.add(maceHead);

  addChandelier(cap, 0, 14.8, -28.5, 1.35, true);
  addChandelier(cap, -7, 14.6, -34.5, 0.9, false);
  addChandelier(cap,  7, 14.6, -34.5, 0.9, false);
  const parlLight = new THREE.PointLight(0xffe4b8, 2.6, 48, 1.1);
  parlLight.position.set(0, 12.5, -36.5);
  cap.add(parlLight);

  // ============================================================================
  // 5F. WALKABLE INTERIOR #3 — IMPERIAL GRAND MARBLE STAIRCASE (SOUTH WING, z = +15..+43)
  // ============================================================================
  const stairFloor = new THREE.Mesh(new THREE.BoxGeometry(25, 0.14, 29), mCheckFloor);
  stairFloor.position.set(0, 2.64, 29.5);
  cap.add(stairFloor);
  groundMeshes.push(stairFloor);

  // Mirrored arcades flanking the Imperial Grand Staircase
  for (const sx of [-1, 1]) {
    addBox(cap, 1.2, 15.8, 29, sx * 12.8, 2.62 + 7.9, 29.5, mCarrara);
    for (const mz of [20, 26, 32, 38]) {
      addBox(cap, 0.25, 7.6, 3.6, sx * 12.1, 2.62 + 4.4, mz, mGold);
      addBox(cap, 0.30, 6.9, 3.0, sx * 12.05, 2.62 + 4.4, mz, mMirror);
      addCol(sx * 11.4, 2.62, mz + 3, 0.44, 13.8, 'carrara');
    }
  }
  const stairCeil = new THREE.Mesh(new THREE.PlaneGeometry(25.5, 29), mCoffered);
  stairCeil.rotation.x = Math.PI / 2;
  stairCeil.position.set(0, 18.2, 29.5);
  cap.add(stairCeil);

  // Palais-Garnier Inspired Imperial Marble Staircase with Crimson Velvet Runner & Bronze Candelabra
  // Central ascending marble flight (z = 33 down to z = 25, y = 2.62 up to 5.42)
  for (let s = 0; s < 10; s++) {
    const sy = 2.62 + s * 0.28 + 0.14;
    const sz = 33.2 - s * 0.78;
    addBox(cap, 7.6, 0.28, 0.85, 0, sy, sz, mCarrara);
    addBox(cap, 4.2, 0.31, 0.86, 0, sy + 0.02, sz, mCrimson);
    addBox(cap, 4.25, 0.06, 0.06, 0, sy + 0.18, sz + 0.4, mGold);
  }
  // Monumental Ceremonial Landing (z = 22.8..25.6, y = 5.42)
  addBox(cap, 12.5, 2.8, 3.6, 0, 2.62 + 1.4, 24.0, mCarrara);
  addBox(cap, 9.6, 0.08, 2.6, 0, 5.46, 24.0, mCrimson);
  // Twin Symmetrical Return Balustrade Galleries (left & right wings)
  for (const sx of [-1, 1]) {
    addBox(cap, 0.55, 1.15, 8.2, sx * 3.9, 4.6, 29.4, mCarrara);
    // Tall Gilded Bronze Torchère Candelabra on marble pedestals at base of stairs
    addBox(cap, 1.1, 1.4, 1.1, sx * 4.4, 2.62 + 0.7, 34.0, mRosso);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 2.8, 8), mGold);
    pole.position.set(sx * 4.4, 2.62 + 2.8, 34.0);
    cap.add(pole);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), mCrystal);
    globe.position.set(sx * 4.4, 2.62 + 4.35, 34.0);
    cap.add(globe);
  }
  addChandelier(cap, 0, 14.8, 29.5, 1.45, true);

  // ============================================================================
  // 6. EXACT GEOGRAPHIC MARKERS: 32 CIVIC STONES (A-01..A-32) & 4 VENONIS RUINS
  // ============================================================================
  // 6A. All 32 Civic Boundary Stones (A-01..A-32) on the exact 12 km Federal Octagon
  const stoneLinePts = [];
  const stoneObGeo = new THREE.CylinderGeometry(0.85, 1.35, 7.2, 4);
  const stoneCapGeo = new THREE.ConeGeometry(1.05, 2.4, 4);
  const stoneBaseGeo = new THREE.BoxGeometry(3.4, 1.4, 3.4);
  const stones = geo.stones || [];
  const obInst = new THREE.InstancedMesh(stoneObGeo, mAshlar, Math.max(1, stones.length));
  const capInst = new THREE.InstancedMesh(stoneCapGeo, mGold, Math.max(1, stones.length));
  const baseInst = new THREE.InstancedMesh(stoneBaseGeo, mRusticated, Math.max(1, stones.length));
  const dummy = new THREE.Object3D();

  stones.forEach((st, idx) => {
    const sy = rawTerrainY(st.x, st.z);
    stoneLinePts.push(new THREE.Vector3(st.x, sy + 1.8, st.z));
    dummy.position.set(st.x, sy + 0.7, st.z);
    dummy.rotation.set(0, Math.PI / 4, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    baseInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(st.x, sy + 5.0, st.z);
    dummy.updateMatrix();
    obInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(st.x, sy + 9.8, st.z);
    dummy.updateMatrix();
    capInst.setMatrixAt(idx, dummy.matrix);
    const shortId = ((st.name.match(/A-\d+/) || [st.name])[0]).replace(/^A-/, 'VN-');
    // Show crisp floating labels on corner stones and every 2nd stone for readability
    if (idx % 2 === 0) {
      makeLabel(group, shortId, st.x, sy + 14.5, st.z, 1.45, 'rgba(19,41,75,0.9)', '#f5d77a');
    }
  });
  if (stones.length > 0) {
    stoneLinePts.push(stoneLinePts[0].clone());
    const octLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(stoneLinePts),
      new THREE.LineBasicMaterial({ color: 0xd4af37 })
    );
    group.add(obInst, capInst, baseInst, octLine);
  }

  // 6B. All 4 Roman Venonis Ruins & Historic Sites (V-01..V-04) at exact WGS84 coordinates!
  const venonisMap = {};
  for (const v of (geo.venonis || [])) {
    const id = (v.name.match(/V-d+/) || ['V'])[0];
    const vy = rawTerrainY(v.x, v.z);
    venonisMap[id] = { x: v.x, y: vy, z: v.z, name: v.name };
    const vg = new THREE.Group();
    vg.position.set(v.x, vy, v.z);

    if (id === 'V-01') {
      // Restored 1712 Four-Doric-Column High Cross Monument at exact Watling Street / Fosse Way crossing!
      const hcPlaza = new THREE.Mesh(new THREE.CylinderGeometry(16, 16.5, 0.35, 32), mPlaza);
      hcPlaza.position.y = 0.18;
      vg.add(hcPlaza);
      groundMeshes.push(hcPlaza);
      // Stepped stone plinth
      addBox(vg, 7.2, 0.65, 7.2, 0, 0.65, 0, mRusticated);
      addBox(vg, 5.6, 0.65, 5.6, 0, 1.3, 0, mTrim);
      addBox(vg, 4.2, 2.2, 4.2, 0, 2.7, 0, mAshlar);
      // 4 Classical Doric Columns supporting carved entablature, sundial cube, orb & golden cross
      for (const cx of [-1.25, 1.25]) {
        for (const cz of [-1.25, 1.25]) {
          addCol(v.x + cx, vy + 3.8, v.z + cz, 0.32, 4.8, 'stone');
        }
      }
      addBox(vg, 3.9, 0.9, 3.9, 0, 9.05, 0, mTrim);
      addBox(vg, 2.2, 1.6, 2.2, 0, 10.3, 0, mAshlar);
      const hcOrb = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), mGold);
      hcOrb.position.y = 11.75;
      vg.add(hcOrb);
      addBox(vg, 0.22, 1.8, 0.22, 0, 13.1, 0, mGold);
      addBox(vg, 1.1, 0.22, 0.22, 0, 13.45, 0, mGold);
      makeLabel(group, 'V-01 · 1712 High Cross Monument', v.x, vy + 16.5, v.z, 1.15);
    } else if (id === 'V-02') {
      // Venonis Roman Settlement Core (SM 1003566) — excavated Roman stone foundations & Watling Street cobbles
      const sPad = new THREE.Mesh(new THREE.BoxGeometry(24, 0.22, 18), mGravel);
      sPad.position.y = 0.12;
      vg.add(sPad);
      addBox(vg, 14, 1.2, 0.9, 0, 0.7, -5, mRusticated);
      addBox(vg, 14, 1.0, 0.9, 0, 0.6,  5, mRusticated);
      addBox(vg, 0.9, 1.3, 10, -7, 0.75, 0, mRusticated);
      addBox(vg, 0.9, 0.9, 10,  7, 0.55, 0, mRusticated);
      addBox(vg, 2.0, 2.4, 2.0, -10, 1.3, 0, mAshlar);
      const vCap = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.2, 4), mGold);
      vCap.position.set(-10, 3.1, 0);
      vg.add(vCap);
      makeLabel(group, 'V-02 · Venonis Roman Settlement', v.x, vy + 8.5, v.z, 1.05);
    } else if (id === 'V-03') {
      // AD 44–47 Roman Fort (Wigston Parva) — preserved archaeological turf-and-stone rampart outline
      for (const s of [-1, 1]) {
        addBox(vg, 16, 1.1, 1.6, 0, 0.6, s * 8.2, mRusticated);
        addBox(vg, 1.6, 1.1, 16, s * 8.2, 0.6, 0, mRusticated);
      }
      addBox(vg, 2.8, 3.2, 2.8, -8.2, 1.6, -8.2, mAshlar);
      makeLabel(group, 'V-03 · AD 44–47 Roman Fort', v.x, vy + 7.5, v.z, 0.9);
    } else if (id === 'V-04') {
      // Venonis Roman Villa Site — winged-corridor stone villa foundations & mosaic court
      const vPad = new THREE.Mesh(new THREE.BoxGeometry(20, 0.22, 16), mGravel);
      vPad.position.y = 0.12;
      vg.add(vPad);
      addBox(vg, 16, 1.1, 0.85, 0, 0.65, -5.5, mRusticated);
      addBox(vg, 0.85, 1.1, 11, -7.5, 0.65, 0, mRusticated);
      addBox(vg, 0.85, 1.1, 11,  7.5, 0.65, 0, mRusticated);
      const mosaic = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), mRotundaFloor);
      mosaic.rotation.x = -Math.PI / 2;
      mosaic.position.y = 0.26;
      vg.add(mosaic);
      makeLabel(group, 'V-04 · Venonis Roman Villa', v.x, vy + 8.5, v.z, 1.05);
    }
    group.add(vg);
  }

  // ============================================================================
  // 6C. VENONIS OUTER ROAD NETWORK — 8 EXTENDED RADIALS TO THE 12 km BOUNDARY,
  //     OUTER BOUNDARY PROMENADE, MID-RING BOULEVARD & D.C./PARIS CRISS-CROSS GRID
  // ============================================================================
  {
    const R_WALL_OUT = WALL_CIRCUM + 8;            // just outside citadel wall / corner bastions (~276)
    const stonesPts = (geo.stones || []).map(st => [st.x, st.z]);
    // Outer Federal Octagon inradius from the exact stone coordinates
    const outerInR = (() => {
      let s = 0;
      for (let i = 0; i < stonesPts.length; i++) {
        const [x1, z1] = stonesPts[i], [x2, z2] = stonesPts[(i + 1) % stonesPts.length];
        const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
        // distance from origin to edge line
        const ex = x2 - x1, ez = z2 - z1, L = Math.hypot(ex, ez);
        s += Math.abs(ex * (0 - z1) - (0 - x1) * ez) / L;
      }
      return stonesPts.length ? s / stonesPts.length : 1558;
    })();
    const PROM_INSET = 30;                                  // promenade centreline just inside boundary stones
    const R_PROM = outerInR - PROM_INSET;                   // ~1528
    const R_MID = (WALL_INRADIUS + outerInR) / 2;           // ~903, halfway citadel wall -> 12 km boundary

    // Rendered terrain height: the satellite terrain is a 160x160 PlaneGeometry, so match its
    // triangle interpolation exactly (bilinear rawTerrainY can differ by >1 unit on slopes).
    const TSEG = 160, TSTEP = W_SIZE / TSEG;
    function renderedTerrainY(x, z) {
      let gx = (x + HALF_W) / TSTEP, gz = (z + HALF_W) / TSTEP;
      gx = Math.max(0, Math.min(TSEG - 1e-6, gx));
      gz = Math.max(0, Math.min(TSEG - 1e-6, gz));
      const ix = Math.floor(gx), iz = Math.floor(gz);
      const fx = gx - ix, fz = gz - iz;
      const x0 = -HALF_W + ix * TSTEP, z0 = -HALF_W + iz * TSTEP;
      const h00 = rawTerrainY(x0, z0), h10 = rawTerrainY(x0 + TSTEP, z0);
      const h01 = rawTerrainY(x0, z0 + TSTEP), h11 = rawTerrainY(x0 + TSTEP, z0 + TSTEP);
      if (fx + fz <= 1) return h00 + fx * (h10 - h00) + fz * (h01 - h00);
      return h11 + (1 - fx) * (h01 - h11) + (1 - fz) * (h10 - h11);
    }

    // Octagon (flat sides facing N/S/E/W, same orientation as the boundary stones) membership
    function octMax(x, z) {
      const ax = Math.abs(x), az = Math.abs(z);
      return Math.max(ax, az, (ax + az) * Math.SQRT1_2);
    }
    const octR = (deg, Rin) => Rin / Math.cos(((deg % 45) - 22.5) * Math.PI / 180);

    // Region tests: road layer allowed?
    const CIT_KEEP = R_WALL_OUT + 4;
    const allow = {
      radial:  (x, z) => octMax(x, z) >= R_WALL_OUT - 6 && octMax(x, z) <= outerInR - 2,
      prom:    () => true,
      mid:     (x, z) => octMax(x, z) <= R_PROM - 4,
      grid:    (x, z) => octMax(x, z) >= CIT_KEEP && octMax(x, z) <= R_PROM - 5,
      diag:    (x, z) => octMax(x, z) >= CIT_KEEP && octMax(x, z) <= R_PROM - 5
    };
    // Layer lifts (small separation so crossing roads never Z-fight)
    const LIFT = { grid: 0.26, diag: 0.34, mid: 0.40, prom: 0.40, radial: 0.46, circle: 0.54, island: 0.64, curb: 0.10 };

    const pos = { grand: [], grid: [], curb: [] };
    function tri(buf, a, b, c) { buf.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); }
    function quad(buf, a, b, c, d) { tri(buf, a, b, c); tri(buf, a, c, d); }

    // Sampled polyline pieces of a straight segment, split where allowed() changes, densified to step
    function clipPieces(x0, z0, x1, z1, ok, step = 9) {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const n = Math.max(1, Math.ceil(len / 2.0)); // fine scan for boundary crossings
      const pieces = [];
      let cur = null;
      const P = (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
      let prevT = 0, prevOk = ok(...P(0));
      if (prevOk) cur = [P(0)];
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        const p = P(t);
        const o = ok(p[0], p[1]);
        if (o !== prevOk) {
          // binary search crossing
          let a = prevT, b = t;
          for (let k = 0; k < 18; k++) { const m = (a + b) / 2; const q = P(m); if (ok(q[0], q[1]) === prevOk) a = m; else b = m; }
          const cross = P((a + b) / 2);
          if (prevOk) { cur.push(cross); pieces.push(cur); cur = null; }
          else { cur = [cross]; }
        }
        prevT = t; prevOk = o;
      }
      if (cur) { cur.push(P(1)); pieces.push(cur); }
      // densify each piece
      return pieces.map(([a, b]) => {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const m = Math.max(1, Math.ceil(L / step));
        const out = [];
        for (let i = 0; i <= m; i++) out.push([a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m]);
        return out;
      }).filter(pc => pc.length >= 2 && Math.hypot(pc[pc.length - 1][0] - pc[0][0], pc[pc.length - 1][1] - pc[0][1]) > 3);
    }

    const roadLines = [];   // for tree placement: { pts, width, kind }
    const curbJobs = [];
    const circles = [];     // { x, z, r, kind }

    // ---- 5. Star-plaza roundabouts (rond-points / circles)
    // 8 primary: primary radials x mid-ring; 8 secondary: corner radials x mid-ring vertices
    for (let k = 0; k < 16; k++) {
      const deg = k * 22.5, a = deg * Math.PI / 180;
      const r = octR(deg, R_MID);
      circles.push({ x: Math.sin(a) * r, z: -Math.cos(a) * r, r: k % 2 === 0 ? 40 : 32, kind: k % 2 === 0 ? 'primary' : 'secondary', idx: k });
    }
    // Outer rond-points where the 8 primary radials meet the boundary promenade
    for (let k = 0; k < 8; k++) {
      const deg = k * 45, a = deg * Math.PI / 180;
      circles.push({ x: Math.sin(a) * R_PROM, z: -Math.cos(a) * R_PROM, r: 30, kind: 'outer', idx: k });
    }
    // Grid rond-points: grand diagonal (c = ±880) x E–W/N–S grid crossings inside the zone
    const extra = [];
    for (const c of [880, -880]) {
      for (const gx of [-660, -440, 440, 660]) {
        extra.push([gx, gx - c]);      // on x - z = c
        extra.push([gx, c - gx]);      // on x + z = c
      }
    }
    for (const [x, z] of extra) {
      const m = octMax(x, z);
      if (m < CIT_KEEP + 60 || m > R_PROM - 60) continue;
      if (circles.some(cc => Math.hypot(cc.x - x, cc.z - z) < 120)) continue;
      circles.push({ x, z, r: 24, kind: 'grid' });
    }


    // Terrain-hugging road ribbon along a polyline, with 3 columns across (left, centre, right)
    function buildTerrainRoadRibbon(pts, width, lift, buf, curbBuf, closed = false) {
      const n = pts.length;
      const hw = width / 2;
      const rows = [];
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
        const b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
        let tx = b[0] - a[0], tz = b[1] - a[1];
        const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        // miter scale for closed/jointed polylines
        let scale = 1;
        if (closed || (i > 0 && i < n - 1)) {
          const d1x = p[0] - a[0], d1z = p[1] - a[1], l1 = Math.hypot(d1x, d1z) || 1;
          const nx1 = -d1z / l1, nz1 = d1x / l1;
          const nx = -tz, nz = tx;
          const c = Math.abs(nx * nx1 + nz * nz1);
          scale = c > 0.5 ? 1 / c : 1;
        }
        const nx = -tz * scale, nz = tx * scale;
        const cols = [];
        for (const o of [-hw, 0, hw]) {
          const x = p[0] + nx * o, z = p[1] + nz * o;
          cols.push([x, renderedTerrainY(x, z) + lift, z]);
        }
        rows.push({ cols, p, nx, nz, scale });
      }
      const segs = closed ? n : n - 1;
      for (let i = 0; i < segs; i++) {
        const r0 = rows[i].cols, r1 = rows[(i + 1) % n].cols;
        quad(buf, r0[0], r0[1], r1[1], r1[0]);
        quad(buf, r0[1], r0[2], r1[2], r1[1]);
      }
      if (curbBuf) {
        const cw = 1.7, ch = LIFT.curb;
        for (const side of [0, 2]) {
          const dir = side === 0 ? -1 : 1;
          const inner = [], outer = [];
          for (const r of rows) {
            const e = r.cols[side];
            const ux = r.nx * dir / r.scale, uz = r.nz * dir / r.scale;
            const ox = e[0] + ux * cw, oz = e[2] + uz * cw;
            inner.push([e[0], e[1] + ch, e[2]]);
            outer.push([ox, renderedTerrainY(ox, oz) + lift + ch, oz]);
          }
          for (let i = 0; i < segs; i++) {
            const j = (i + 1) % n;
            curbJobs.push({ pts, hw: width / 2, inner: [inner[i], outer[i], outer[j], inner[j]] });
          }
        }
      }
    }

    function addStraightRoad(x0, z0, x1, z1, width, kind, buf, curbBuf) {
      const pieces = clipPieces(x0, z0, x1, z1, allow[kind]);
      for (const pc of pieces) {
        buildTerrainRoadRibbon(pc, width, LIFT[kind], buf, curbBuf);
        roadLines.push({ pts: pc, width, kind });
      }
    }

    // ---- 1. Eight primary radial boulevards: centre -> through the 8 gates -> mid-edge boundary stones
    // ---- plus eight corner radials from outside the corner bastions -> the 8 corner stones
    const radialTargets = [];
    for (let k = 0; k < 16; k++) {
      const deg = k * 22.5;
      const a = deg * Math.PI / 180;
      const R = octR(deg, outerInR) - 3.0; // reach the boundary marker base
      const primary = (k % 2 === 0);
      const r0 = primary ? WALL_INRADIUS - 4 : WALL_CIRCUM + 10;
      const x0 = Math.sin(a) * r0, z0 = -Math.cos(a) * r0;
      const x1 = Math.sin(a) * R, z1 = -Math.cos(a) * R;
      addStraightRoad(x0, z0, x1, z1, primary ? 16 : 11, 'radial', pos.grand, pos.curb);
      radialTargets.push({ deg, a, primary });
    }

    // ---- 2. Grand Outer Boundary Promenade (just inside the 12 km octagon, linking all 32 stones)
    function octagonPts(Rin, step = 9) {
      const pts = [];
      const verts = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * 45 + 22.5) * Math.PI / 180;
        const R = Rin / Math.cos(22.5 * Math.PI / 180);
        verts.push([Math.sin(a) * R, -Math.cos(a) * R]);
      }
      for (let i = 0; i < 8; i++) {
        const [x1, z1] = verts[i], [x2, z2] = verts[(i + 1) % 8];
        const m = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / step));
        for (let j = 0; j < m; j++) pts.push([x1 + (x2 - x1) * j / m, z1 + (z2 - z1) * j / m]);
      }
      return pts;
    }
    const promPts = octagonPts(R_PROM, 9);
    buildTerrainRoadRibbon(promPts, 14, LIFT.prom, pos.grand, pos.curb, true);
    roadLines.push({ pts: promPts.concat([promPts[0]]), src: promPts, width: 14, kind: 'prom', closed: true });

    // Short stone spurs from the promenade out to each of the 32 boundary stones
    for (const [sx, sz] of stonesPts) {
      const r = Math.hypot(sx, sz);
      const ux = sx / r, uz = sz / r;
      const m = octMax(sx, sz);
      const rProm = r * (R_PROM / m);
      const a = [ux * (rProm - 2), uz * (rProm - 2)], b = [ux * (r - 2.2), uz * (r - 2.2)];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(2, Math.ceil(L / 6));
      const pc = [];
      for (let i = 0; i <= n; i++) pc.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
      buildTerrainRoadRibbon(pc, 6, LIFT.prom - 0.02, pos.grand, null);
    }

    // ---- 3. Mid-Ring Grand Boulevard (octagonal, Paris Grands Boulevards style)
    const midPts = octagonPts(R_MID, 9);
    buildTerrainRoadRibbon(midPts, 15, LIFT.mid, pos.grand, pos.curb, true);
    roadLines.push({ pts: midPts.concat([midPts[0]]), src: midPts, width: 15, kind: 'mid', closed: true });

    // ---- 4A. Orthogonal grid avenues (N–S and E–W)
    const GRID = 220;
    const EXT = outerInR + 260;
    for (let c = -6; c <= 6; c++) {
      const v = c * GRID;
      if (c === 0) continue; // the N–S / E–W radials already occupy the axes
      addStraightRoad(v, -EXT, v, EXT, 8.5, 'grid', pos.grid, null);
      addStraightRoad(-EXT, v, EXT, v, 8.5, 'grid', pos.grid, null);
    }

    // ---- 4B. Criss-cross diagonal grand boulevards (45°), including the diagonals through the
    //         mid-ring rond-points (DC Pennsylvania/Massachusetts-style, Paris stars)
    const diagOffsets = [0, 440, -440, 880, -880, 1320, -1320, R_MID * Math.SQRT2, -R_MID * Math.SQRT2, 1760, -1760];
    const drawn = new Set();
    for (const c of diagOffsets) {
      const key = Math.round(c);
      if (drawn.has(key)) continue;
      drawn.add(key);
      const grand = Math.abs(c) < 1 || Math.abs(Math.abs(c) - R_MID * Math.SQRT2) < 1 || Math.abs(c) === 880;
      const w = grand ? 12 : 10;
      // family x - z = c  and family x + z = c ; parametrize across the map
      addStraightRoad(-EXT + c, -EXT, EXT + c, EXT, w, 'diag', pos.grand, grand ? pos.curb : null);
      addStraightRoad(-EXT + c, EXT, EXT + c, -EXT, w, 'diag', pos.grand, grand ? pos.curb : null);
    }

    const monuments = []; // filled below, built as small meshes
    function drapedDisc(cx, cz, rIn, rOut, lift, buf, segs = 40, rings = 3) {
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2, a1 = ((s + 1) / segs) * Math.PI * 2;
        for (let q = 0; q < rings; q++) {
          const r0 = rIn + (rOut - rIn) * q / rings, r1 = rIn + (rOut - rIn) * (q + 1) / rings;
          const V = (a, r) => { const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; return [x, renderedTerrainY(x, z) + lift, z]; };
          if (r0 <= 0.001) tri(buf, V(a0, 0), V(a1, r1), V(a0, r1));
          else quad(buf, V(a0, r0), V(a1, r0), V(a1, r1), V(a0, r1));
        }
      }
    }
    const lawnPos = [];
    circles.forEach((c, i) => {
      const islandR = c.r * 0.56;
      drapedDisc(c.x, c.z, islandR + 1.2, c.r, LIFT.circle, pos.grand, 44, 3);        // circulatory carriageway
      drapedDisc(c.x, c.z, 0, islandR + 1.2, LIFT.circle + 0.05, pos.curb, 44, 2);    // stone island curb
      drapedDisc(c.x, c.z, 0, islandR, LIFT.island, lawnPos, 40, 3);                   // manicured central lawn
      monuments.push({ ...c, islandR, i });

    // Emit deferred curbs, skipping pieces that would run across a roundabout or across another road
    function segDist(px, pz, ax, az, bx, bz) {
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      let t = ((px - ax) * dx + (pz - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
      return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
    }
    for (const job of curbJobs) {
      const [p0, p1, p2, p3] = job.inner;
      const mx = (p0[0] + p1[0] + p2[0] + p3[0]) / 4, mz = (p0[2] + p1[2] + p2[2] + p3[2]) / 4;
      if (circles.some(c => Math.hypot(mx - c.x, mz - c.z) < c.r + 2.5)) continue;
      let cross = false;
      for (const rl of roadLines) {
        if (rl.pts === job.pts || rl.src === job.pts) continue;
          const thr = rl.width / 2 + 1.0;
        const pts = rl.pts;
        for (let i = 0; i < pts.length - 1 && !cross; i++) {
          if (segDist(mx, mz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) < thr) cross = true;
        }
        if (cross) break;
      }
      if (cross) continue;
      quad(pos.curb, p0, p1, p2, p3);
    }
    });

    // ---- 6. Boulevard trees along extended primary radials, corner radials & grand diagonals
    const ruins = (geo.venonis || []).map(v => [v.x, v.z]);
    function distToCircle(x, z) {
      let best = Infinity, hit = null;
      for (const c of circles) { const d = Math.hypot(x - c.x, z - c.z) - c.r; if (d < best) { best = d; hit = c; } }
      return best;
    }
    function nearAnyRoad(x, z, skip) {
      for (const rl of roadLines) {
        if (rl === skip) continue;
        const pts = rl.pts;
        for (let i = 0; i < pts.length - 1; i++) {
          const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
          const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
          let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
          if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) < rl.width / 2 + 1.5) return true;
        }
      }
      return false;
    }
    let treeCount = 0;
    for (const rl of roadLines) {
      if (!(rl.kind === 'radial' || (rl.kind === 'diag' && rl.width >= 12))) continue;
      const pts = rl.pts;
      // cumulative lengths
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const total = cum[cum.length - 1];
      const off = rl.width / 2 + 5.5;
      for (let d = 14; d < total - 8; d += 24) {
        let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
        const t = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
        const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, z = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t;
        let tx = pts[i][0] - pts[i - 1][0], tz = pts[i][1] - pts[i - 1][1];
        const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        for (const side of [-1, 1]) {
          const px = x - tz * side * off, pz = z + tx * side * off;
          if (octMax(px, pz) < R_WALL_OUT + 2 || octMax(px, pz) > R_PROM - 6) continue;
          if (distToCircle(px, pz) < 9) continue;
          if (ruins.some(([rx, rz]) => Math.hypot(px - rx, pz - rz) < 24)) continue;
          if (nearAnyRoad(px, pz, rl)) continue;
          instTreePos.push({ x: px, y: rawTerrainY(px, pz), z: pz, s: 1.15 + ((treeCount * 7) % 5) * 0.1, tone: treeCount % 3 });
          treeCount++;
        }
      }
    }
    // Ring of trees around each rond-point island edge (outside the carriageway)
    circles.forEach((c, ci) => {
      const n = Math.round(c.r / 4.2);
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2 + ci;
        const px = c.x + Math.cos(a) * (c.r + 6), pz = c.z + Math.sin(a) * (c.r + 6);
        if (nearAnyRoad(px, pz, null)) continue;
        if (ruins.some(([rx, rz]) => Math.hypot(px - rx, pz - rz) < 24)) continue;
        instTreePos.push({ x: px, y: rawTerrainY(px, pz), z: pz, s: 1.0, tone: j % 3 });
        treeCount++;
      }
    });

    // ---- Build merged meshes (3 road meshes + 1 lawn mesh)
    const roadTex = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        const x = Math.random() * w, y = Math.random() * h;
        g.fillStyle = Math.random() > 0.5 ? 'rgba(255,252,240,0.10)' : 'rgba(60,52,40,0.10)';
        g.fillRect(x, y, 2, 2);
      }
      g.strokeStyle = 'rgba(70,62,48,0.10)'; g.lineWidth = 1;
      for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, k * 32); g.lineTo(w, k * 32); g.stroke(); }
    }, 1, 1, true);
    function mkMesh(arr, color, name, map = roadTex) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      // planar UVs in world units
      const uv = [];
      for (let i = 0; i < arr.length; i += 3) uv.push(arr[i] / 14, arr[i + 2] / 14);
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      const m = new THREE.MeshStandardMaterial({ color, map, roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const mesh = new THREE.Mesh(g, m);
      mesh.name = name;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    }
    mkMesh(pos.grand, 0xb8b09c, 'venonis-grand-boulevards');
    mkMesh(pos.grid, 0xa59e8d, 'venonis-grid-avenues');
    mkMesh(pos.curb, 0x7d7566, 'venonis-stone-curbs');
    mkMesh(lawnPos, 0x4a6136, 'venonis-rond-point-lawns', null);

    // ---- Roundabout centrepieces: tiered stone fountains (primary/outer) & classical obelisks (others)
    const fountainStone = mTrim;
    monuments.forEach((c) => {
      const gy = renderedTerrainY(c.x, c.z) + LIFT.island;
      const g = new THREE.Group();
      g.position.set(c.x, gy, c.z);
      if (c.kind === 'primary' || c.kind === 'outer') {
        const s = c.kind === 'primary' ? 1.0 : 0.8;
        const basin = new THREE.Mesh(new THREE.CylinderGeometry(9 * s, 9.6 * s, 1.3 * s, 32), fountainStone);
        basin.position.y = 0.65 * s; g.add(basin);
        const water = new THREE.Mesh(new THREE.CylinderGeometry(8.2 * s, 8.2 * s, 0.2, 32), new THREE.MeshStandardMaterial({ color: 0x3f5f6b, roughness: 0.15, metalness: 0.2 }));
        water.position.y = 1.25 * s; g.add(water);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.6 * s, 2.2 * s, 4.2 * s, 16), fountainStone);
        ped.position.y = 3.2 * s; g.add(ped);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(4.4 * s, 2.2 * s, 1.1 * s, 24), fountainStone);
        bowl.position.y = 5.6 * s; g.add(bowl);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.7 * s, 1.0 * s, 2.6 * s, 12), fountainStone);
        top.position.y = 7.4 * s; g.add(top);
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.8 * s, 12, 10), mGold);
        finial.position.y = 9.1 * s; g.add(finial);
      } else {
        const s = c.kind === 'secondary' ? 1.0 : 0.8;
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(6.4 * s, 1.4 * s, 6.4 * s), mRusticated);
        b1.position.y = 0.7 * s; g.add(b1);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(4.6 * s, 1.6 * s, 4.6 * s), fountainStone);
        b2.position.y = 2.2 * s; g.add(b2);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.95 * s, 1.45 * s, 17 * s, 4), mAshlar);
        shaft.rotation.y = Math.PI / 4; shaft.position.y = 11.5 * s; g.add(shaft);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(1.35 * s, 3.0 * s, 4), mGold);
        tip.rotation.y = Math.PI / 4; tip.position.y = 21.5 * s; g.add(tip);
      }
      group.add(g);
    });

    // Camera presets for the road network
    group.userData.roadNet = { outerInR, R_MID, R_PROM, circles: circles.length, trees: treeCount };
  }


  // ============================================================================
  // 7. FLUSH INSTANCED MESHES (CORINTHIAN COLUMNS, ORGANIC TREES, BOXWOOD HEDGES)
  // ============================================================================
  // 7A. Instanced Fluted Corinthian Columns (Stone, Carrara, Rosso Levanto) + Gilded Capitals
  const colShaftGeo = new THREE.CylinderGeometry(0.92, 1.0, 1.0, 14);
  const colBaseGeo = new THREE.CylinderGeometry(1.18, 1.28, 0.12, 12);
  const colCapGeo = new THREE.CylinderGeometry(1.32, 0.95, 0.14, 12);
  const colMats = { stone: mAshlar, carrara: mCarraraFluted, rosso: mRosso };

  for (const [mKey, mat] of Object.entries(colMats)) {
    const list = instColumns.filter(c => c.matType === mKey);
    if (!list.length) continue;
    const shafts = new THREE.InstancedMesh(colShaftGeo, mat, list.length);
    const bases = new THREE.InstancedMesh(colBaseGeo, mTrim, list.length);
    const caps = new THREE.InstancedMesh(colCapGeo, mGold, list.length);
    list.forEach((c, idx) => {
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(c.x, c.y + c.h * 0.5, c.z);
      dummy.scale.set(c.r, c.h * 0.86, c.r);
      dummy.updateMatrix();
      shafts.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(c.x, c.y + c.h * 0.04, c.z);
      dummy.scale.set(c.r, c.h * 0.6, c.r);
      dummy.updateMatrix();
      bases.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(c.x, c.y + c.h * 0.95, c.z);
      dummy.scale.set(c.r, c.h * 0.65, c.r);
      dummy.updateMatrix();
      caps.setMatrixAt(idx, dummy.matrix);
    });
    group.add(shafts, bases, caps);
  }

  // 7B. Natural Muted English Oak/Beech Trees (multi-puff organic canopies — ZERO cartoon cones!)
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.45, 3.6, 7);
  const canopyGeo = new THREE.DodecahedronGeometry(2.6, 1);
  const mTrunk = new THREE.MeshStandardMaterial({ color: 0x4b3a2b, roughness: 0.95 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x35492a, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0x435734, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0x2b3c22, roughness: 0.93 })
  ];
  if (instTreePos.length) {
    const trunks = new THREE.InstancedMesh(trunkGeo, mTrunk, instTreePos.length);
    instTreePos.forEach((tr, i) => {
      dummy.position.set(tr.x, tr.y + 1.7 * tr.s, tr.z);
      dummy.rotation.set(0, (i * 1.7) % 6.28, 0);
      dummy.scale.set(tr.s, tr.s, tr.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
    });
    group.add(trunks);

    for (let t = 0; t < 3; t++) {
      const sub = instTreePos.filter(tr => tr.tone === t);
      if (!sub.length) continue;
      // 3 overlapping organic foliage puffs per tree for natural English oak silhouette
      const puffs = new THREE.InstancedMesh(canopyGeo, leafMats[t], sub.length * 3);
      let k = 0;
      sub.forEach((tr, idx) => {
        const offsets = [
          [0, 5.2, 0, 1.15, 0.92, 1.15],
          [1.2, 4.5, 0.7, 0.85, 0.78, 0.88],
          [-1.1, 4.6, -0.8, 0.88, 0.75, 0.85]
        ];
        const a = (idx * 2.3) % 6.28;
        for (const [ox, oy, oz, sx, sy, sz] of offsets) {
          const rx = ox * Math.cos(a) - oz * Math.sin(a);
          const rz = ox * Math.sin(a) + oz * Math.cos(a);
          dummy.position.set(tr.x + rx * tr.s, tr.y + oy * tr.s, tr.z + rz * tr.s);
          dummy.rotation.set(0, a + k, 0);
          dummy.scale.set(sx * tr.s, sy * tr.s, sz * tr.s);
          dummy.updateMatrix();
          puffs.setMatrixAt(k++, dummy.matrix);
        }
      });
      group.add(puffs);
    }
  }

  // 7C. Trimmed Versailles Boxwood Hedges
  if (instHedges.length) {
    const hGeo = new THREE.BoxGeometry(1, 1, 1);
    const hInst = new THREE.InstancedMesh(hGeo, mBoxwood, instHedges.length);
    instHedges.forEach((h, i) => {
      dummy.position.set(h.x, h.y, h.z);
      dummy.rotation.set(0, h.ry, 0);
      dummy.scale.set(h.sx, h.sy, h.sz);
      dummy.updateMatrix();
      hInst.setMatrixAt(i, dummy.matrix);
    });
    group.add(hInst);
  }

  // ============================================================================
  // 8. IN-VR WORLD PORTALS (FOWLING POND, DANUBIA, NORDIA, PALACES)
  // ============================================================================
  const pFp  = makeVrPortal('fowling', 'Fowling Pond', 'Fly Back to Raynham 1600', -24, 0.16, 74, faceTo(-24, 74, 0, 58));
  const pDan = makeVrPortal('danubia', 'Danubia', 'European Federal Capital', 24, 0.16, 74, faceTo(24, 74, 0, 58));
  const pNor = makeVrPortal('nordia',  'Nordia',  'Nordic Federal Capital',  -36, 0.16, 66, faceTo(-36, 66, 0, 58));
  const pPal = makeVrPortal('palaces', 'Palaces', '14 Palaces & Conservatory', 36, 0.16, 66, faceTo(36, 66, 0, 58));
  group.add(pFp.group, pDan.group, pNor.group, pPal.group);
  portals.push(pFp.hitMesh, pDan.hitMesh, pNor.hitMesh, pPal.hitMesh);

  // ============================================================================
  // 9. CAMERA VIEWS & WALKABLE WEBXR SPOTS
  // ============================================================================
  const hc = venonisMap['V-01'] || { x: 287.1, y: 0, z: 33.7 };
  // Compute clean interior camera coordinates for Hall of Mirrors & Supreme Court
  const mCam = mirrorsPos
    ? {
        p: [mirrorsPos.x + Math.sin(mirrorsPos.rot) * 6 + Math.cos(mirrorsPos.rot) * 11, 5.2, mirrorsPos.z + Math.cos(mirrorsPos.rot) * 6 - Math.sin(mirrorsPos.rot) * 11],
        t: [mirrorsPos.x - Math.cos(mirrorsPos.rot) * 8, 5.8, mirrorsPos.z + Math.sin(mirrorsPos.rot) * 8]
      }
    : { p: [100, 5.2, 165], t: [100, 5.8, 175] };

  const cCam = courtPos
    ? {
        p: [courtPos.x + Math.sin(courtPos.rot) * 7.5, 5.2, courtPos.z + Math.cos(courtPos.rot) * 7.5],
        t: [courtPos.x - Math.sin(courtPos.rot) * 8.5, 5.4, courtPos.z - Math.cos(courtPos.rot) * 8.5]
      }
    : { p: [-100, 5.2, 165], t: [-100, 5.4, 175] };

  const views = {
    'a-overview':   { p: [0, 235, 375], t: [0, 14, 0] },
    'a-plaza':      { p: [0, 16, 118], t: [0, 26, 0] },
    'a-rotunda':    { p: [0, 5.8, 11.4], t: [0, 18.5, -3.5] },
    'a-parliament': { p: [0, 7.6, -18.5], t: [0, 6.2, -39.5] },
    'a-staircase':  { p: [0, 6.2, 41.0], t: [0, 7.5, 22.0] },
    'a-mirrors':    mCam,
    'a-court':      cCam,
    'a-highcross':  { p: [hc.x + 18, hc.y + 9.5, hc.z + 22], t: [hc.x, hc.y + 6.5, hc.z] },
    'a-ring':       { p: [0, 1380, 1950], t: [0, 0, 0] },
    'a-roads':      { p: [0, 2950, 1850], t: [0, 0, -60] },
    'a-grid':       { p: [330, 470, 1000], t: [-40, 10, -260] },
    'a-rond':       { p: [62, 62, 1018], t: [-10, 22, 880] }
  };

  const xrSpots = [
    () => ({ x: 0, z: 68, y: 0.16, face: [0, 0], banner: 'VENONIS · GRAND CAPITOL PLAZA' }),
    () => ({ x: 0, z: 9, y: 2.64, face: [0, -10], banner: 'CAPITOL GRAND ROTUNDA · COFFERED DOME' }),
    () => ({ x: 0, z: -21, y: 2.64, face: [0, -40], banner: 'VENONIS FEDERAL PARLIAMENT HEMICYCLE' }),
    () => ({ x: 0, z: 38, y: 2.64, face: [0, 22], banner: 'IMPERIAL GRAND MARBLE STAIRCASE' }),
    () => ({ x: mirrorsPos ? mirrorsPos.x : 78, z: mirrorsPos ? mirrorsPos.z : 182, y: 1.44, face: [0, 0], banner: 'DIPLOMATIC HALL OF MIRRORS · VENONIS' }),
    () => ({ x: courtPos ? courtPos.x : -78, z: courtPos ? courtPos.z : 182, y: 1.44, face: [0, 0], banner: 'SUPREME COURT OF VENONIS' }),
    () => ({ x: hc.x + 10, z: hc.z + 12, y: hc.y + 0.35, face: [hc.x, hc.z], banner: 'V-01 · 1712 HIGH CROSS & ROMAN VENONIS' })
  ];

  return { group, groundMeshes, portals, xrSpots, views, groundAt };
}
