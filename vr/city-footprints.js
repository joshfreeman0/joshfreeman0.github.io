// Realistic, satellite-blended city footprints for the VR world map (cityfoot1, Dec 22, 2026).
// Replaces the flat cartoon plan fills (bright green slabs, white grids, gold rims) drawn in
// world-map.js with canvas-painted aerial views: muted stone / slate roof blocks, street grids,
// parks and water, with soft edges that fade into the satellite ground. Plan coords: km,
// +x east, +z south (same as the world-map city plans).

const ROOFS_WARM = ['#a89880', '#b09f86', '#a08f78', '#ab9a82', '#9d8c75', '#b5a489', '#a5937b'];
const ROOFS_RED = ['#9d7562', '#a37b67', '#97705d', '#a6806b', '#9a725f'];
const ROOFS_SLATE = ['#7c7f82', '#74787c', '#84868a', '#787b7f', '#807e79'];
const ROOFS_PALE = ['#b8ae9c', '#bcb2a0', '#b3aa99'];
const STREET = '#6f6c66';
const AVENUE = '#8d887e';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
function shade(hex, f) {
  let n;
  if (hex[0] === '#') n = parseInt(hex.slice(1), 16);
  else { const m = hex.match(/\d+/g).map(Number); n = (m[0] << 16) | (m[1] << 8) | m[2]; }
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * f)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * f)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * f)));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

// Value noise (smooth), returns 0..1
function makeNoise(seed) {
  const rnd = mulberry32(seed);
  const N = 64, g = new Float32Array(N * N);
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  const at = (x, y) => g[((y % N) + N) % N * N + (((x % N) + N) % N)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  };
}
function fbm(nz, x, y) { return 0.55 * nz(x, y) + 0.3 * nz(x * 2.1 + 7, y * 2.1 + 3) + 0.15 * nz(x * 4.3 + 1, y * 4.3 + 9); }

export function inPoly(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// Signed distance (km, negative inside) to a polygon boundary.
function distToPolyEdge(x, z, pts) {
  let best = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const ax = pts[j][0], az = pts[j][1], bx = pts[i][0], bz = pts[i][1];
    const dx = bx - ax, dz = bz - az;
    const L2 = dx * dx + dz * dz || 1e-12;
    let t = ((x - ax) * dx + (z - az) * dz) / L2;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(x - (ax + t * dx), z - (az + t * dz));
    if (d < best) best = d;
  }
  return inPoly(x, z, pts) ? -best : best;
}

class Painter {
  // extent: half-size in km of the square canvas; size: pixels
  constructor(extent, size) {
    this.extent = extent; this.size = size; this.ppk = size / (extent * 2);
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = size;
    this.ctx = this.canvas.getContext('2d');
  }
  X(x) { return (x + this.extent) * this.ppk; }
  Y(z) { return (z + this.extent) * this.ppk; }
  path(pts) {
    const c = this.ctx;
    c.beginPath();
    pts.forEach((p, i) => { if (i === 0) c.moveTo(this.X(p[0]), this.Y(p[1])); else c.lineTo(this.X(p[0]), this.Y(p[1])); });
    c.closePath();
  }
  fillPoly(pts, style) { this.path(pts); this.ctx.fillStyle = style; this.ctx.fill(); }
  strokePoly(pts, style, wKm) { this.path(pts); this.ctx.strokeStyle = style; this.ctx.lineWidth = Math.max(0.6, wKm * this.ppk); this.ctx.stroke(); }
  line(a, b, style, wKm) {
    const c = this.ctx;
    c.beginPath(); c.moveTo(this.X(a[0]), this.Y(a[1])); c.lineTo(this.X(b[0]), this.Y(b[1]));
    c.strokeStyle = style; c.lineWidth = Math.max(0.6, wKm * this.ppk); c.lineCap = 'butt'; c.stroke();
  }
  polyline(pts, style, wKm) {
    const c = this.ctx;
    c.beginPath(); pts.forEach((p, i) => { if (i === 0) c.moveTo(this.X(p[0]), this.Y(p[1])); else c.lineTo(this.X(p[0]), this.Y(p[1])); });
    c.strokeStyle = style; c.lineWidth = Math.max(0.6, wKm * this.ppk); c.lineJoin = 'round'; c.stroke();
  }
  rect(cx, cz, w, d, rot, style) {
    const c = this.ctx;
    c.save(); c.translate(this.X(cx), this.Y(cz)); c.rotate(rot);
    c.fillStyle = style; c.fillRect((-w / 2) * this.ppk, (-d / 2) * this.ppk, w * this.ppk, d * this.ppk);
    c.restore();
  }
}

// Mottled ground: base colour with noise-driven variation (fields / vegetation texture).
function mottledGround(P, base, seed, amp = 0.16, clipPts = null) {
  const { size } = P;
  const img = P.ctx.createImageData(size, size);
  const nz = makeNoise(seed);
  const n = parseInt(base.slice(1), 16);
  const br = (n >> 16) & 255, bg = (n >> 8) & 255, bb = n & 255;
  const rnd = mulberry32(seed + 99);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) / P.ppk - P.extent, z = (j + 0.5) / P.ppk - P.extent;
      let f = 1 + (fbm(nz, x * 0.9, z * 0.9) - 0.5) * 2 * amp + (rnd() - 0.5) * 0.05;
      // faint field striping like farmland
      const k = P.ppk * 4 * (i * j) + i + j; // unused
      const o = (j * size + i) * 4;
      img.data[o] = br * f; img.data[o + 1] = bg * f; img.data[o + 2] = bb * f; img.data[o + 3] = 255;
    }
  }
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = size;
  tmp.getContext('2d').putImageData(img, 0, 0);
  const c = P.ctx;
  c.save();
  if (clipPts) { P.path(clipPts); c.clip(); }
  c.drawImage(tmp, 0, 0);
  c.restore();
}

function treeClumps(P, rnd, count, area, color = '#4b5d3a') {
  const c = P.ctx;
  for (let k = 0; k < count; k++) {
    const x = area[0] + rnd() * (area[2] - area[0]), z = area[1] + rnd() * (area[3] - area[1]);
    if (area.test && !area.test(x, z)) continue;
    const r = 0.03 + rnd() * 0.06;
    c.fillStyle = shade(color, 0.85 + rnd() * 0.3);
    c.beginPath(); c.arc(P.X(x), P.Y(z), r * P.ppk, 0, Math.PI * 2); c.fill();
  }
}

// One urban block in rotated grid coords. style: 'court' (perimeter block with courtyard), 'row', 'house'.
function drawBlock(P, rnd, cx, cz, w, d, rot, opt = {}) {
  const c = P.ctx;
  const palette = opt.palette || 'mixed';
  let roof;
  const r = rnd();
  if (palette === 'residential') roof = r < 0.55 ? pick(rnd, ROOFS_RED) : r < 0.85 ? pick(rnd, ROOFS_WARM) : pick(rnd, ROOFS_SLATE);
  else if (palette === 'civic') roof = r < 0.45 ? pick(rnd, ROOFS_SLATE) : r < 0.8 ? pick(rnd, ROOFS_WARM) : pick(rnd, ROOFS_PALE);
  else roof = r < 0.4 ? pick(rnd, ROOFS_WARM) : r < 0.68 ? pick(rnd, ROOFS_RED) : r < 0.9 ? pick(rnd, ROOFS_SLATE) : pick(rnd, ROOFS_PALE);
  roof = shade(roof, 0.92 + rnd() * 0.16);
  const kind = opt.kind || (rnd() < 0.62 ? 'court' : 'row');
  if (kind === 'flat') {
    c.save(); c.translate(P.X(cx), P.Y(cz)); c.rotate(rot);
    c.fillStyle = rnd() < 0.5 ? '#7d7970' : '#85817a';
    c.fillRect((-w / 2) * P.ppk, (-d / 2) * P.ppk, w * P.ppk + 1, d * P.ppk + 1);
    c.restore();
    return;
  }
  c.save(); c.translate(P.X(cx), P.Y(cz)); c.rotate(rot);
  const W = w * P.ppk, D = d * P.ppk;
  // soft shadow to the north-east (sun from south-west), like satellite imagery
  c.fillStyle = 'rgba(30,30,28,0.28)';
  c.fillRect(-W / 2 + 0.012 * P.ppk, -D / 2 - 0.012 * P.ppk, W, D);
  c.fillStyle = roof;
  c.fillRect(-W / 2, -D / 2, W, D);
  if (kind === 'court' && w > 0.07 && d > 0.07 && rnd() < 0.6) {
    const inset = Math.min(w, d) * 0.3;
    c.fillStyle = rnd() < 0.4 ? '#66744c' : shade(roof, 0.8);
    c.fillRect((-w / 2 + inset) * P.ppk, (-d / 2 + inset) * P.ppk, (w - 2 * inset) * P.ppk, (d - 2 * inset) * P.ppk);
  } else if (kind === 'row') {
    // ridge line
    c.strokeStyle = 'rgba(255,250,235,0.18)'; c.lineWidth = Math.max(0.5, 0.006 * P.ppk);
    c.beginPath(); c.moveTo(-W / 2, 0); c.lineTo(W / 2, 0); c.stroke();
  }
  c.restore();
}

// Street grid of blocks in rotated coordinates (u, v), angle rot.
function urbanGrid(P, rnd, cfg) {
  const { pitch, rot = 0, inside, streetW = 0.022, fill = 0.8, palette, density = 1, blockKind } = cfg;
  const R = cfg.range;
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const toWorld = (u, v) => [u * cs - v * sn, u * sn + v * cs];
  const n = Math.ceil(R / pitch);
  for (let i = -n; i < n; i++) {
    for (let j = -n; j < n; j++) {
      const u = (i + 0.5) * pitch, v = (j + 0.5) * pitch;
      const [x, z] = toWorld(u, v);
      if (!inside(x, z, u, v)) continue;
      if (rnd() > density) { // garden / open block
        P.rect(x, z, pitch * 0.8, pitch * 0.8, rot, rnd() < 0.5 ? '#62714a' : '#6b7650');
        continue;
      }
      const w = pitch * fill * (0.9 + rnd() * 0.1), d = pitch * fill * (0.9 + rnd() * 0.1);
      drawBlock(P, rnd, x, z, w, d, rot, { palette, kind: blockKind });
    }
  }
}

// Make already-painted ground pixels see-through so the real satellite ground shows between buildings.
function groundAlpha(P, alpha, test) {
  const size = P.size;
  const img = P.ctx.getImageData(0, 0, size, size);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const o = (j * size + i) * 4;
      if (!img.data[o + 3]) continue;
      const x = (i + 0.5) / P.ppk - P.extent, z = (j + 0.5) / P.ppk - P.extent;
      if (test && !test(x, z)) continue;
      img.data[o + 3] = Math.round(img.data[o + 3] * alpha);
    }
  }
  P.ctx.putImageData(img, 0, 0);
}

// Apply soft alpha: opaque inside, fading out across the boundary into the satellite ground.
// distFn(x, z) -> signed distance km (negative inside). fadeIn: km inside where fading starts; fadeOut: km outside where it ends.
function feather(P, distFn, fadeIn, fadeOut, maxAlpha = 1) {
  const { size } = P;
  const img = P.ctx.getImageData(0, 0, size, size);
  const nz = makeNoise(4242);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) / P.ppk - P.extent, z = (j + 0.5) / P.ppk - P.extent;
      let d = distFn(x, z);
      d += (fbm(nz, x * 1.3, z * 1.3) - 0.5) * (fadeIn + fadeOut) * 0.55; // organic, ragged edge
      let a;
      if (d <= -fadeIn) a = 1;
      else if (d >= fadeOut) a = 0;
      else { const t = (d + fadeIn) / (fadeIn + fadeOut); a = 1 - t * t * (3 - 2 * t); }
      const o = (j * size + i) * 4;
      img.data[o + 3] = Math.round(img.data[o + 3] * a * maxAlpha);
    }
  }
  P.ctx.putImageData(img, 0, 0);
}

function circleDist(r) { return (x, z) => Math.hypot(x, z) - r; }
function polyDist(pts) { return (x, z) => distToPolyEdge(x, z, pts); }

export function ellipsePts(rx, rz, n = 96) {
  const out = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; out.push([Math.sin(a) * rx, -Math.cos(a) * rz]); }
  return out;
}

// ------------------------------------------------------------------ Danubia --
export function paintDanubia(geo) {
  const hd = 8 * Math.SQRT2; // half diagonal of the 16 x 16 km diamond
  const dia = [[0, -hd], [hd, 0], [0, hd], [-hd, 0]];
  const P = new Painter(13.2, 1320);
  const rnd = mulberry32(1605);
  // geo coords: [kx east, ky north] -> plan [x, z = -ky]
  const G = (pts) => pts.map(([kx, ky]) => [kx, -ky]);
  const dist = polyDist(dia);
  const insideDia = (x, z, m = 0) => dist(x, z) < m;


  const districts = {};
  for (const f of (geo && geo.districts) || []) districts[f.name] = G(f.pts);
  const find = (s) => { for (const k in districts) if (k.includes(s)) return districts[k]; return null; };
  const D = {
    mall: find('Grand European Mall'), embassy: find('Embassy Row'), fin: find('Financial'), cult: find('Cultural'),
    rail: find('Euro-Rail Hub'), nGarden: find('North Garden'), wGarden: find('West Garden'), sGarden: find('South Garden'),
    eGarden: find('East Garden'), agri: find('Agricultural'), energy: find('Clean Energy'), reserve: find('Ecological Reserve'),
  };
  const waters = [];
  for (const f of (geo && geo.waterways) || []) if (f.kind === 'poly') waters.push({ name: f.name, pts: G(f.pts) });
  for (const f of (geo && geo.flood) || []) if (f.kind === 'poly' && /Danube River/.test(f.name)) waters.push({ name: f.name, pts: G(f.pts) });
  const inWater = (x, z) => waters.some((w) => inPoly(x, z, w.pts));
  const inAny = (x, z, list) => list.some((p) => p && inPoly(x, z, p));
  const mall = D.mall;

  // ground inside the diamond: parkland / lawn base
  P.ctx.save(); P.path(dia); P.ctx.clip();
  mottledGround(P, '#66704a', 21, 0.12);
  P.ctx.restore();
  groundAlpha(P, 0.45);

  // reserves, agriculture, energy park
  const paintArea = (pts, base, seed, trees, treeCol) => {
    if (!pts) return;
    P.ctx.save(); P.path(pts); P.ctx.clip();
    mottledGround(P, base, seed, 0.18);
    P.ctx.restore();
    if (trees) treeClumps(P, rnd, trees, [-12, -12, 12, 12], treeCol);
  };
  if (D.reserve) { paintArea(D.reserve, '#4f6138', 31, 0); { const a = [0, -9, 11, 9]; a.test = (x, z) => D.reserve && inPoly(x, z, D.reserve) && !inWater(x, z); treeClumps(P, rnd, 2600, a, '#3f5029'); } }
  if (D.energy) {
    paintArea(D.energy, '#6a7448', 32, 0);
    // solar arrays: rows of dark blue-grey panels
    P.ctx.save(); P.path(D.energy); P.ctx.clip();
    for (let z = -7.6; z < -4.2; z += 0.11) for (let x = -6.9; x < -3.3; x += 0.42) {
      if (inPoly(x, z, D.energy) && inPoly(x + 0.34, z, D.energy)) P.rect(x + 0.17, z, 0.34, 0.05, 0, '#3d4656');
    }
    P.ctx.restore();
  }
  if (D.agri) {
    paintArea(D.agri, '#76754a', 33, 0);
    P.ctx.save(); P.path(D.agri); P.ctx.clip();
    const cols = ['#7d7a4c', '#6d7245', '#85805a', '#6a6f40', '#8a7d55'];
    for (let x = -3; x < 3; x += 0.36) { P.ctx.fillStyle = pick(rnd, cols); P.ctx.fillRect(P.X(x), P.Y(-11.4), 0.36 * P.ppk, 3.2 * P.ppk); }
    P.ctx.restore();
  }

  // Urban fabric: 135 m blocks rotated 45 degrees (parallel to the diamond edges), as in the 3D build.
  const openLand = [D.agri, D.energy, D.reserve].filter(Boolean);
  const urbanLand = (x, z) => insideDia(x, z, -0.1) && !inWater(x, z) && !(mall && inPoly(x, z, mall)) && !inAny(x, z, openLand);
  // paved / street ground under the blocks so built-up areas read as continuous city fabric
  urbanGrid(P, rnd, {
    pitch: 0.26, rot: 0, range: 12, fill: 1.0, density: 1, blockKind: 'flat',
    inside: (x, z) => urbanLand(x, z),
  });
  const urbanDistricts = [D.embassy, D.fin, D.cult, D.rail, D.nGarden, D.wGarden, D.sGarden, D.eGarden].filter(Boolean);
  const c = Math.SQRT1_2;
  const civic = (x, z) => inAny(x, z, [D.embassy, D.fin, D.cult, D.rail]);
  urbanGrid(P, rnd, {
    pitch: 0.26, rot: 0, range: 12, fill: 0.8, streetW: 0.02,
    inside: (x, z) => urbanLand(x, z),
    density: 0.9,
  });
  // recolour is not needed; vary density look by overlaying small parks in garden wards
  for (const gd of [D.nGarden, D.wGarden, D.sGarden, D.eGarden]) {
    if (!gd) continue;
    for (let k = 0; k < 26; k++) {
      const xs = gd.map((p) => p[0]), zs = gd.map((p) => p[1]);
      const x = Math.min(...xs) + rnd() * (Math.max(...xs) - Math.min(...xs));
      const z = Math.min(...zs) + rnd() * (Math.max(...zs) - Math.min(...zs));
      if (!inPoly(x, z, gd) || inWater(x, z)) continue;
      P.rect(x, z, 0.16, 0.13, 0, '#5d6e43');
      { const a = [x - 0.08, z - 0.07, x + 0.08, z + 0.07]; a.test = (tx, tz) => !inWater(tx, tz); treeClumps(P, rnd, 4, a, '#46552f'); }
    }
  }

  // Avenues (muted asphalt), axes and diagonals, ring road, tram loop
  const avenues = ((geo && geo.avenues) || []);
  for (const a of avenues) {
    if (a.kind !== 'line') continue;
    const pts = G(a.pts);
    if (/High-Speed/.test(a.name)) { P.polyline(pts, '#5d5f63', 0.035); continue; }
    if (/Ring Road/.test(a.name) || /Tram/.test(a.name)) { P.polyline(pts.concat([pts[0]]), AVENUE, /Ring/.test(a.name) ? 0.07 : 0.03); continue; }
    P.polyline(pts, AVENUE, 0.075);
  }
  // secondary avenues every ~1 km, parallel to the diamond edges
  P.ctx.save(); P.path(dia); P.ctx.clip();
  for (let i = -10; i <= 10; i++) {
    const o = i * 1.0; if (Math.abs(o) < 0.3) continue;
    const a1 = [o, -12], b1 = [o, 12];
    const a2 = [-12, o], b2 = [12, o];
    P.line(a1, b1, 'rgba(141,136,126,0.75)', 0.03);
    P.line(a2, b2, 'rgba(141,136,126,0.75)', 0.03);
  }
  P.ctx.restore();

  // Grand Mall: lawn panels with pale paths and tree rows
  if (mall) {
    P.ctx.save(); P.path(mall); P.ctx.clip();
    mottledGround(P, '#6c7a4e', 41, 0.1);
    P.ctx.restore();
    const xs = mall.map((p) => p[0]), zs = mall.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    P.line([x0, (z0 + z1) / 2], [x1, (z0 + z1) / 2], '#b3ab98', 0.05);
    for (const zz of [z0 + 0.08, z1 - 0.08]) for (let x = x0 + 0.1; x < x1; x += 0.09) { P.ctx.fillStyle = '#46552f'; P.ctx.beginPath(); P.ctx.arc(P.X(x), P.Y(zz), 0.025 * P.ppk, 0, Math.PI * 2); P.ctx.fill(); }
  }

  // Water
  for (const w of waters) {
    P.ctx.save(); P.path(dia); P.ctx.clip();
    P.fillPoly(w.pts, /Danube/.test(w.name) ? '#3f5f6e' : '#44697a');
    P.ctx.restore();
  }
  // flood-relief island (park) inside the bypass
  for (const f of (geo && geo.flood) || []) if (/Donauinsel Park/.test(f.name)) { const pts = G(f.pts); P.ctx.save(); P.path(dia); P.ctx.clip(); P.fillPoly(pts, '#59693d'); { const a = [0, -1, 10, 8]; a.test = (tx, tz) => !inWater(tx, tz) && inPoly(tx, tz, pts); treeClumps(P, rnd, 500, a, '#3f5029'); } P.ctx.restore(); }

  // Bridges
  for (const f of (geo && geo.waterways) || []) if (f.kind === 'line' && /Bridge/.test(f.name)) P.polyline(G(f.pts), '#b5ad9c', 0.05);

  // Landmark buildings: pale stone
  for (const b of (geo && geo.buildings) || []) {
    if (b.kind !== 'poly' || /Moat|Forecourt|Helipad/.test(b.name)) continue;
    P.fillPoly(G(b.pts), /Parliament|Palace|Court/.test(b.name) ? '#c9c0ac' : '#bdb39f');
  }

  feather(P, dist, 0.45, 1.5, 0.97);
  return { canvas: P.canvas, extent: P.extent };
}

// --------------------------------------------------------- generic cities --
// kind: 'circle' | 'octagon' | 'oval' | 'square'
export function paintGenericCity(kind, opt = {}) {
  const R = opt.radius || 5;
  const extent = opt.extent || R * 1.45;
  const size = opt.size || 900;
  const P = new Painter(extent, size);
  const rnd = mulberry32(opt.seed || 7);
  let shape, dist;
  if (kind === 'circle') { shape = ellipsePts(R, R); dist = circleDist(R); }
  else if (kind === 'oval') { shape = ellipsePts(opt.rx, opt.rz); dist = (x, z) => { const k = Math.hypot(x / opt.rx, z / opt.rz); return (k - 1) * Math.min(opt.rx, opt.rz); }; }
  else if (kind === 'octagon') { shape = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; shape.push([Math.cos(a) * R / Math.cos(Math.PI / 8) * 0.92, Math.sin(a) * R / Math.cos(Math.PI / 8) * 0.92]); } dist = polyDist(shape); }
  else { shape = [[-R, -R], [R, -R], [R, R], [-R, R]]; dist = polyDist(shape); }

  P.ctx.save(); P.path(shape); P.ctx.clip();
  mottledGround(P, '#666e49', (opt.seed || 7) + 5, 0.12);
  P.ctx.restore();
  groundAlpha(P, 0.45);
  if (opt.land) {
    // keep only the land polygon (e.g. a peninsula); real sea shows through outside it
    const img = P.ctx.getImageData(0, 0, P.size, P.size);
    for (let j = 0; j < P.size; j++) for (let i = 0; i < P.size; i++) {
      const x = (i + 0.5) / P.ppk - P.extent, z = (j + 0.5) / P.ppk - P.extent;
      if (!inPoly(x, z, opt.land)) img.data[(j * P.size + i) * 4 + 3] = 0;
    }
    P.ctx.putImageData(img, 0, 0);
  }

  const water = opt.water || null; // function (x,z) => true if water
  const pitch = opt.pitch || 0.26;
  const cityLand = (x, z) => dist(x, z) < -0.08 && !(opt.land && !inPoly(x, z, opt.land)) && !(water && water(x, z)) && !(opt.park && opt.park(x, z)) && (opt.urban ? opt.urban(x, z) : true);
  urbanGrid(P, rnd, {
    pitch: pitch, rot: opt.rot || 0, range: extent, fill: 1.0, density: 1, blockKind: 'flat',
    inside: cityLand,
  });
  urbanGrid(P, rnd, {
    pitch, rot: opt.rot || 0, range: extent, fill: 0.78,
    inside: cityLand,
    density: opt.density || 0.9, palette: opt.palette || 'mixed',
  });
  // avenues
  P.ctx.save(); P.path(shape); P.ctx.clip();
  for (const av of opt.avenues || []) {
    if (av.ring) { P.polyline(ellipsePts(av.ring, av.ring).concat([[av.ring, 0]]), AVENUE, av.w || 0.06); }
    else P.polyline(av.pts, av.color || AVENUE, av.w || 0.06);
  }
  if (opt.river) { P.polyline(opt.river, '#3f5f6e', opt.riverW || 0.18); }
  if (opt.canal) { P.polyline(opt.canal, '#44697a', opt.canalW || 0.09); }
  P.ctx.restore();
  for (const extra of opt.extraBlocks || []) {
    for (const b of extra) P.fillPoly(b, shade(pick(rnd, rnd() < 0.5 ? ROOFS_RED : ROOFS_WARM), 0.92 + rnd() * 0.14));
  }
  for (const lm of opt.landmarks || []) P.rect(lm[0], lm[1], lm[2], lm[3], lm[4] || 0, '#c4bba7');
  if (opt.parks) for (const pk of opt.parks) { P.fillPoly(pk, '#59693d'); }
  if (opt.after) opt.after(P, rnd);
  feather(P, opt.land ? polyDist(opt.land) : dist, opt.fadeIn || 0.35, opt.fadeOut || Math.max(0.9, R * 0.22), 0.96);
  return { canvas: P.canvas, extent: P.extent };
}

export const _helpers = { Painter, mottledGround, feather, urbanGrid, mulberry32, treeClumps, drawBlock };

// Franconia: 16-pointed radial star (hexadecagram). Tips every 22.5 deg, one tip due north.
export const FRANCONIA_STATES = [
  'Bayern', 'Baden-Württemberg', 'Saarland', 'Rheinland-Pfalz', 'Hessen', 'Nordrhein-Westfalen',
  'Niedersachsen', 'Bremen', 'Hamburg', 'Schleswig-Holstein', 'Mecklenburg-Vorpommern', 'Brandenburg',
  'Berlin', 'Sachsen-Anhalt', 'Sachsen', 'Thüringen',
];
export function star16Pts(outer = 7.0, inner = 5.4) {
  const pts = [];
  for (let i = 0; i < 32; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 16;
    const r = i % 2 === 0 ? outer : inner;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}

export function paintFranconia(opt = {}) {
  const outer = opt.outer || 7.0, inner = opt.inner || 5.4, forum = opt.forum || 1.0;
  const extent = opt.extent || 9.6, size = opt.size || 1100;
  const P = new Painter(extent, size);
  const rnd = mulberry32(opt.seed || 83);
  const shape = star16Pts(outer, inner);
  const dist = polyDist(shape);
  const tips = [], valleys = [];
  for (let i = 0; i < 16; i++) {
    tips.push(-Math.PI / 2 + (i * Math.PI) / 8);
    valleys.push(-Math.PI / 2 + Math.PI / 16 + (i * Math.PI) / 8);
  }
  const ring = (r, n = 128) => { const o = []; for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI * 2; o.push([Math.cos(a) * r, Math.sin(a) * r]); } return o; };
  const sectorOf = (x, z) => { let a = Math.atan2(z, x) + Math.PI / 2; a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return a / (Math.PI / 8); };
  const isPark = (x, z) => {
    const r = Math.hypot(x, z);
    if (r < 2.75 || r > 4.35) return false;
    const t = sectorOf(x, z), sec = Math.floor(t), f = t - sec;
    return sec % 2 === 1 && f > 0.3 && f < 0.7;
  };

  P.ctx.save(); P.path(shape); P.ctx.clip();
  mottledGround(P, '#666e49', 88, 0.12);
  P.ctx.restore();
  groundAlpha(P, 0.45);

  const cityLand = (x, z) => dist(x, z) < -0.06 && !isPark(x, z) && Math.hypot(x, z) > forum + 0.12;
  urbanGrid(P, rnd, { pitch: 0.24, rot: 0, range: extent, fill: 1.0, density: 1, blockKind: 'flat', inside: cityLand });
  urbanGrid(P, rnd, { pitch: 0.24, rot: Math.PI / 16, range: extent, fill: 0.78, density: 0.9, palette: 'mixed',
    inside: (x, z) => cityLand(x, z) && Math.floor(sectorOf(x, z)) % 2 === 1 });
  urbanGrid(P, rnd, { pitch: 0.24, rot: 0, range: extent, fill: 0.78, density: 0.9, palette: 'mixed',
    inside: (x, z) => cityLand(x, z) && Math.floor(sectorOf(x, z)) % 2 === 0 });

  P.ctx.save(); P.path(shape); P.ctx.clip();
  for (let i = 1; i < 16; i += 2) {
    const mid = tips[i];
    const wedge = [];
    for (let k = 0; k <= 6; k++) { const a = mid + (k / 6 - 0.5) * (Math.PI / 8) * 0.4; wedge.push([Math.cos(a) * 2.75, Math.sin(a) * 2.75]); }
    for (let k = 6; k >= 0; k--) { const a = mid + (k / 6 - 0.5) * (Math.PI / 8) * 0.4; wedge.push([Math.cos(a) * 4.35, Math.sin(a) * 4.35]); }
    P.fillPoly(wedge, '#59693d');
  }
  // tree clumps only inside parks: redraw parks cleanly then scatter trees clipped to park wedges
  P.ctx.save();
  P.ctx.beginPath();
  for (let i = 1; i < 16; i += 2) {
    const mid = tips[i];
    const wedge = [];
    for (let k = 0; k <= 6; k++) { const a = mid + (k / 6 - 0.5) * (Math.PI / 8) * 0.4; wedge.push([P.X(Math.cos(a) * 2.75), P.Y(Math.sin(a) * 2.75)]); }
    for (let k = 6; k >= 0; k--) { const a = mid + (k / 6 - 0.5) * (Math.PI / 8) * 0.4; wedge.push([P.X(Math.cos(a) * 4.35), P.Y(Math.sin(a) * 4.35)]); }
    P.ctx.moveTo(wedge[0][0], wedge[0][1]); wedge.forEach((p) => P.ctx.lineTo(p[0], p[1])); P.ctx.closePath();
  }
  P.ctx.clip();
  treeClumps(P, rnd, 900, [-7, -7, 7, 7], '#46583a');
  P.ctx.restore();
  // concentric rings: inner ring avenue, outer ring avenue (wider EU NUTS regions)
  P.polyline(ring(2.55), AVENUE, 0.06);
  P.polyline(ring(4.55), AVENUE, 0.08);
  // 16 radial state boulevards from the Federal Forum to the star tips
  for (const a of tips) P.polyline([[Math.cos(a) * (forum - 0.05), Math.sin(a) * (forum - 0.05)], [Math.cos(a) * (outer - 0.15), Math.sin(a) * (outer - 0.15)]], '#a39d90', 0.075);
  // state houses at the star tips (small civic blocks)
  for (const a of tips) {
    const r = outer - 0.75;
    P.rect(Math.cos(a) * r, Math.sin(a) * r, 0.34, 0.22, a + Math.PI / 2, '#b8ae9c');
  }
  // Central circular Federal Forum: ring boulevard, lawn, pale civic buildings
  P.ctx.beginPath(); P.ctx.arc(P.X(0), P.Y(0), forum * P.ppk, 0, Math.PI * 2); P.ctx.fillStyle = '#7a7568'; P.ctx.fill();
  P.ctx.beginPath(); P.ctx.arc(P.X(0), P.Y(0), (forum - 0.08) * P.ppk, 0, Math.PI * 2); P.ctx.fillStyle = '#5f6d44'; P.ctx.fill();
  for (let i = 0; i < 16; i++) {
    const a = valleys[i];
    P.rect(Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0.3, 0.13, a + Math.PI / 2, i % 2 ? '#c4bba7' : '#bcb2a0');
  }
  P.ctx.beginPath(); P.ctx.arc(P.X(0), P.Y(0), 0.2 * P.ppk, 0, Math.PI * 2); P.ctx.fillStyle = '#c9c0ab'; P.ctx.fill();
  P.ctx.restore();
  feather(P, dist, 0.3, 1.1, 0.96);
  return { canvas: P.canvas, extent: P.extent, shape };
}

// ------------------------------------------------------------- installer --
function textureFrom(THREE, canvas) {
  const t = new THREE.CanvasTexture(canvas);
  if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

function addFootprintMesh(THREE, g, painted, y = 4.25) {
  const e = painted.extent;
  const geo = new THREE.PlaneGeometry(e * 2, e * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: textureFrom(THREE, painted.canvas), transparent: true, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.renderOrder = 9;
  m.name = 'realistic-footprint';
  g.add(m);
  return m;
}

export function scaleLegionNodes(nodes, pxKm) {
  // ~4.5 px radius on screen (about 9 px across), never smaller than 60 m.
  const r = Math.max(0.06, pxKm * 4.5);
  const s = r / 5.5;
  for (const n of nodes) n.scale.set(s, s, s);
}

export function installRealisticFootprints({ THREE, cityPlanGroup, planStrokes, plans }) {
  if (!cityPlanGroup) return;
  const groups = {};
  for (const g of cityPlanGroup.children) if (g.userData && g.userData.buildId) groups[g.userData.buildId] = g;
  const strokeSet = new Set(planStrokes || []);
  const jobs = [];

  const prep = (id) => {
    const g = groups[id];
    if (!g) return null;
    for (const ch of g.children) ch.visible = false; // old flat plan kept in the scene, just hidden
    return g;
  };

  // Danubia: painted from its own master-plan geo (districts, water, avenues, landmarks), 16 x 16 km diamond.
  const dg = prep('danubia');
  if (dg) {
    jobs.push(fetch('danubia-geo.json?v=danubia1').then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((geo) => addFootprintMesh(THREE, dg, paintDanubia(geo))));
  }

  const generic = (id, kind, opt) => {
    const g = prep(id);
    if (!g) return;
    addFootprintMesh(THREE, g, paintGenericCity(kind, opt));
  };

  const nd = (plans && plans.nordia) || null;
  generic('nordia', 'circle', {
    radius: 5, seed: 31, pitch: 0.24, density: 0.9,
    extraBlocks: nd ? [nd.blocks.filter((b) => { const cx = (b[0][0] + b[2][0]) / 2, cz = (b[0][1] + b[2][1]) / 2; return Math.hypot(cx, cz) >= 4.9; })] : [],
    avenues: [{ pts: [[-2.75, 0], [2.4, 0]], w: 0.08, color: '#a9a292' }],
    landmarks: nd ? [[nd.lm['Kronborg Star-Fort'][0], nd.lm['Kronborg Star-Fort'][1], 0.22, 0.22]] : [],
    extent: 8.2,
  });
  generic('scandia', 'circle', { radius: 5, seed: 37, pitch: 0.24, density: 0.88, extent: 7.2 });
  const mg = (plans && plans.magdeburg) || null;
  generic('magdeburg', 'circle', {
    radius: 6, seed: 41, pitch: 0.26, density: 0.9, extent: 8.6,
    river: [[-1.2, -6.4], [-0.6, -4.2], [-0.2, -2.0], [0.1, 0.2], [0.0, 2.4], [-0.4, 4.4], [-0.9, 6.4]], riverW: 0.22,
    landmarks: mg ? [[mg.lm['Federal Chancellery & Imperial Diet (Elbe Embankment)'][0], mg.lm['Federal Chancellery & Imperial Diet (Elbe Embankment)'][1], 0.5, 0.32]] : [],
  });
  generic('albion', 'octagon', {
    radius: 6, seed: 43, pitch: 0.27, density: 0.86, extent: 8.8,
    avenues: [0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI; return { pts: [[-Math.cos(a) * 6, -Math.sin(a) * 6], [Math.cos(a) * 6, Math.sin(a) * 6]], w: 0.06 }; }).concat([{ ring: 3.0, w: 0.05 }]),
    canal: [[-5.5, 1.2], [-2.5, 0.6], [0.4, 1.0], [3.2, 0.3], [5.6, 0.9]], canalW: 0.1,
    landmarks: [[0, 0, 0.36, 0.36]],
  });
  generic('tristate', 'oval', {
    rx: 4.0, rz: 2.5, radius: 4, seed: 47, pitch: 0.22, density: 0.9, extent: 6.4,
    avenues: [{ ring: 1.9, w: 0.05 }],
  });
  generic('roma', 'square', {
    radius: 5, seed: 53, pitch: 0.24, density: 0.9, extent: 7.2,
    river: [[-0.55, -5.0], [-0.62, -3.4], [-0.70, -2.2], [-1.05, -1.25], [-1.55, -0.55], [-1.62, 0.15], [-1.25, 0.75], [-0.95, 1.45], [-1.05, 2.4], [-1.25, 3.6], [-1.35, 5.0]], riverW: 0.14,
  });
  // Roman provincial capitals: 10 x 10 km satellite squares, painted as blended ancient cities
  generic('lugdunum', 'square', {
    radius: 5, seed: 61, pitch: 0.22, density: 0.82, extent: 7.4, palette: 'residential',
    river: [[0.2, -5.0], [0.45, -3.6], [0.7, -2.2], [0.74, -1.2], [0.72, -0.1], [0.9, 1.2], [0.95, 2.4], [0.8, 3.85]], riverW: 0.16,
    urban: (x, z) => Math.hypot(x * 0.9, z) < 3.6 || (x > 0.6 && x < 2.4 && Math.abs(z) < 4.2),
  });
  generic('mogontiacum', 'square', {
    radius: 5, seed: 67, pitch: 0.22, density: 0.82, extent: 7.4, palette: 'residential',
    river: [[2.55, 5.0], [2.45, 3.2], [2.35, 1.4], [2.3, -0.2], [2.25, -1.5], [2.1, -3.2], [1.95, -5.0]], riverW: 0.3,
    urban: (x, z) => x < 2.0 && Math.hypot(x - 0.6, z + 0.3) < 3.2,
  });
  generic('carthage', 'square', {
    radius: 5, seed: 71, pitch: 0.2, density: 0.85, extent: 7.4, palette: 'residential', fadeIn: 0.25, fadeOut: 0.6,
    land: [[-5.0, -5.0], [5.0, -5.0], [5.0, -3.6], [3.4, -3.2], [2.35, -2.55], [1.75, -1.6], [1.55, -0.4], [1.62, 0.9], [1.35, 2.1], [0.75, 2.9], [-0.4, 3.25], [-1.9, 3.0], [-3.2, 2.2], [-4.3, 1.6], [-5.0, 1.4]],
    urban: (x, z) => Math.hypot(x + 0.6, z) < 3.0,
    landmarks: [[0, 0, 0.4, 0.34]],
  });
  generic('dc', 'square', { radius: 5.6, seed: 59, pitch: 0.26, density: 0.85, rot: 0, extent: 8.4 });
  // Franconia: German-EU administrative capital, 16-pointed radial star (~14 km across), Unterfranken
  const fg = prep('franconia');
  if (fg) addFootprintMesh(THREE, fg, paintFranconia());
  return Promise.all(jobs);
}
