import * as THREE from 'three';

// ============================================================================
// REALISM ROUND 2 (Dec 22, 2026) — shared helpers
//  - merged static geometry (keeps draw calls low while adding streets/blocks)
//  - world-space facade shader: windows keep a real-world size on every building
//  - ground surfaces (streets / cobbles / paving / forest floor) with macro variation
//  - blob contact shadows (ambient occlusion at building bases, cheap on phones/Quest)
//  - floating-label manager: smaller, fewer, fade with distance, kept inside the screen
// ============================================================================

export const IS_PHONE = (typeof innerWidth !== 'undefined') && Math.min(innerWidth, innerHeight) < 700;
export const IS_QUEST = typeof navigator !== 'undefined' && /OculusBrowser|Quest/i.test(navigator.userAgent || '');
export const LIGHT_DETAIL = IS_PHONE || IS_QUEST;

const _h2Cache = new Map(); // publish speed fix: same value, computed once for whole-number inputs
function h2(x, y, s = 1) {
  if (Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(s) && x >= 0 && x < 4096 && y >= 0 && y < 4096 && s >= 0 && s < 256) {
    const k = ((s * 4096 + x) * 4096) + y;
    let v = _h2Cache.get(k);
    if (v === undefined) { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453123; v = n - Math.floor(n); _h2Cache.set(k, v); }
    return v;
  }
  let n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453123; return n - Math.floor(n);
}
function fbmT(u, v, p, oct, s) {
  let val = 0, amp = 0.5, per = p, norm = 0;
  for (let o = 0; o < oct; o++) {
    const x = u * per, y = v * per, xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
    const w = (a) => ((a % per) + per) % per;
    const A = h2(w(xi), w(yi), s + o * 17), B = h2(w(xi + 1), w(yi), s + o * 17), C = h2(w(xi), w(yi + 1), s + o * 17), D = h2(w(xi + 1), w(yi + 1), s + o * 17);
    val += amp * (A + (B - A) * sx + (C - A) * sy + (A - B - C + D) * sx * sy); norm += amp; amp *= 0.5; per *= 2;
  }
  return val / norm;
}
function vn(x, y, s = 1) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
  const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
export const noise2 = vn;
export const fbm2 = (x, y, oct = 4, s = 1) => { let v = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { v += a * vn(x * f, y * f, s + i * 7); n += a; a *= 0.5; f *= 2.03; } return v / n; };
export const hash2 = h2;

function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------- geometry merge
export class GeoBatch {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.hasColor = false; this.count = 0; }
  add(geo, matrix, color = null) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      this.uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      if (color) { this.hasColor = true; this.col.push(color.r, color.g, color.b); } else this.col.push(1, 1, 1);
    }
    this.count += p.count;
    g.dispose();
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.hasColor) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
  get empty() { return this.count === 0; }
}

export function trs(x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  e.set(0, ry, 0); q.setFromEuler(e);
  return m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
}

export function boxGeo(w, h, d) { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return g; }

// Hipped roof, rectangular footprint, ridge along the longer axis. Base at y = 0.
export function hipRoofGeo(w, d, h, overhang = 0.45) {
  const hw = w / 2 + overhang, hd = d / 2 + overhang;
  const alongX = w >= d;
  const rh = alongX ? Math.max(0.05, hw - hd * 0.92) : Math.max(0.05, hd - hw * 0.92);
  const c0 = [-hw, 0, -hd], c1 = [hw, 0, -hd], c2 = [hw, 0, hd], c3 = [-hw, 0, hd];
  const r0 = alongX ? [-rh, h, 0] : [0, h, -rh];
  const r1 = alongX ? [rh, h, 0] : [0, h, rh];
  const tri = [];
  const T = (a, b, c) => tri.push(...a, ...b, ...c);
  const Q = (a, b, c, d) => { T(a, b, c); T(a, c, d); };
  if (alongX) {
    Q(c3, c2, r1, r0);   // +z slope
    Q(c1, c0, r0, r1);   // -z slope
    T(c2, c1, r1);       // +x hip
    T(c0, c3, r0);       // -x hip
  } else {
    Q(c2, c1, r1, r0);   // +x slope
    Q(c0, c3, r0, r1);   // -x slope
    T(c3, c2, r0);       // +z hip
    T(c1, c0, r1);       // -z hip
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- ground surfaces
const _surfCache = {};
export function surfaceTexture(kind, size = 512) {
  if (_surfCache[kind]) return _surfCache[kind];
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size), d = img.data;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let r, gg, b;
      const n = fbmT(u, v, 8, 4, 3), fine = fbmT(u, v, 64, 2, 9);
      if (kind === 'street' || kind === 'cobble') {
        const rows = 40;
        const ry = v * rows, row = Math.floor(ry), fy = ry - row;
        const cols = 40;
        const rx = u * cols + (row % 2) * 0.5, col = Math.floor(rx), fx = rx - col;
        const tone = h2(col, row, 5);
        const edge = Math.min(fx, 1 - fx, fy * 1.1, (1 - fy) * 1.1);
        const joint = edge < 0.08;
        const base = 150 + tone * 40;   // round 2: lighter cobbles so streets read as streets, not dark grout
        const shade = 0.84 + 0.16 * Math.min(1, edge * 5);
        r = base * shade; gg = (base - 3) * shade; b = (base - 10) * shade;
        if (joint) { r *= 0.78; gg *= 0.78; b *= 0.78; }
        const wear = (n - 0.5) * 28 + (fine - 0.5) * 12;
        r += wear; gg += wear; b += wear * 0.9;
      } else if (kind === 'paving') {
        const rows = 4, cols = 4;   // ~1 m slabs per 4.2 m tile: stays readable from the air
        const ry = v * rows, row = Math.floor(ry), fy = ry - row;
        const rx = u * cols + (row % 2) * 0.5, col = Math.floor(rx), fx = rx - col;
        const tone = h2(col, row, 12);
        const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
        const joint = edge < 0.06;
        const base = 170 + tone * 34;
        r = base; gg = base - 6; b = base - 20;
        if (joint) { r *= 0.62; gg *= 0.62; b *= 0.62; }
        const wear = (n - 0.5) * 22 + (fine - 0.5) * 12;
        r += wear; gg += wear; b += wear;
      } else if (kind === 'sidewalk') {
        const rows = 10;
        const ry = v * rows, row = Math.floor(ry), fy = ry - row;
        const rx = u * rows, col = Math.floor(rx), fx = rx - col;
        const tone = h2(col, row, 14);
        const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
        const base = 150 + tone * 20;
        r = base; gg = base - 4; b = base - 14;
        if (edge < 0.025) { r *= 0.72; gg *= 0.72; b *= 0.72; }
        r += (fine - 0.5) * 14; gg += (fine - 0.5) * 14; b += (fine - 0.5) * 14;
      } else if (kind === 'asphalt') {
        const base = 72 + n * 14 + (fine - 0.5) * 18;
        r = base; gg = base; b = base + 2;
      } else if (kind === 'gravel') {
        const base = 140 + (fine - 0.5) * 50 + (n - 0.5) * 24;
        r = base; gg = base - 8; b = base - 24;
      } else if (kind === 'dirt') {
        const base = 118 + (n - 0.5) * 36 + (fine - 0.5) * 20;
        r = base; gg = base - 22; b = base - 48;
      } else { // forest floor
        const moss = fbmT(u, v, 5, 4, 21), litter = fbmT(u, v, 18, 3, 33);
        r = 58 + moss * 30 + (litter - 0.5) * 34;
        gg = 70 + moss * 34 + (litter - 0.5) * 22;
        b = 40 + moss * 18 + (litter - 0.5) * 14;
        r += (fine - 0.5) * 16; gg += (fine - 0.5) * 16; b += (fine - 0.5) * 10;
      }
      const i = (y * size + x) * 4;
      d[i] = Math.max(0, Math.min(255, r)); d[i + 1] = Math.max(0, Math.min(255, gg)); d[i + 2] = Math.max(0, Math.min(255, b)); d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = canvasTex(c);
  _surfCache[kind] = t;
  return t;
}

const NOISE_GLSL = `
float r2h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float r2n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(r2h(i), r2h(i+vec2(1.,0.)), u.x), mix(r2h(i+vec2(0.,1.)), r2h(i+vec2(1.,1.)), u.x), u.y); }
float r2f(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<4;i++){ v += a*r2n(p); p = p*2.07 + 3.1; a *= 0.5; } return v/0.9375; }`;

const WPOS_VERT_COMMON = '#include <common>\nvarying vec3 vR2WPos;';
const WPOS_VERT = `#include <project_vertex>
{ vec4 wp = vec4(transformed,1.0);
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
  #endif
  vR2WPos = (modelMatrix * wp).xyz; }`;

// Adds large-scale colour variation (and optional detail texture) in world space.
export function addMacroVariation(material, { macro = 0.16, macroScale = 0.012, detail = null, detailScale = 0.08, detailMix = 0.0, desat = 0.0 } = {}) {
  const prev = material.onBeforeCompile;
  const detailTex = detail;
  material.onBeforeCompile = (shader, renderer) => {
    if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev(shader, renderer);
    shader.uniforms.uMacro = { value: macro };
    shader.uniforms.uMacroScale = { value: macroScale };
    shader.uniforms.uDetailScale = { value: detailScale };
    shader.uniforms.uDetailMix = { value: detailMix };
    shader.uniforms.uDesat = { value: desat };
    if (detailTex) shader.uniforms.uDetailTex = { value: detailTex };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', WPOS_VERT_COMMON)
      .replace('#include <project_vertex>', WPOS_VERT);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vR2WPos;\nuniform float uMacro, uMacroScale, uDetailScale, uDetailMix, uDesat;\n' + (detailTex ? 'uniform sampler2D uDetailTex;\n' : '') + NOISE_GLSL)
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  vec2 mp = vR2WPos.xz * uMacroScale;
  float m1 = r2f(mp);
  float m2 = r2f(mp * 4.3 + 7.0);
  float k = 1.0 + (m1 - 0.5) * 2.0 * uMacro + (m2 - 0.5) * uMacro * 0.7;
  diffuseColor.rgb *= k;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.07, 1.0, 0.86), smoothstep(0.56, 0.82, m1) * 0.55);
  ${detailTex ? `vec3 dt = texture2D(uDetailTex, vR2WPos.xz * uDetailScale).rgb;
  float dl = dot(dt, vec3(0.333));
  diffuseColor.rgb *= mix(1.0, 0.55 + 0.9 * dl, uDetailMix);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * dt / max(0.05, dl), uDetailMix * 0.5);` : ''}
  float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lum), uDesat);
}`);
  };
  material.customProgramCacheKey = () => 'r2macro' + macro + '_' + macroScale + '_' + detailMix + '_' + (detailTex ? 1 : 0) + '_' + desat;
  material.needsUpdate = true;
  return material;
}

export function surfaceMaterial(kind, { tile = 6, roughness = 0.92, macro = 0.16, macroScale = 0.012, color = 0xffffff } = {}) {
  const map = surfaceTexture(kind).clone();
  map.repeat.set(1 / tile, 1 / tile);
  map.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map, roughness, metalness: 0.0, color });
  addMacroVariation(m, { macro, macroScale });
  return m;
}

// ---------------------------------------------------------------- world-space facades
const PALETTES = {
  baroque: [[0.74, 0.66, 0.50], [0.64, 0.47, 0.25], [0.50, 0.50, 0.48], [0.64, 0.42, 0.37], [0.70, 0.60, 0.40], [0.55, 0.47, 0.39], [0.68, 0.54, 0.33]],
  nordic: [[0.76, 0.68, 0.54], [0.66, 0.52, 0.36], [0.62, 0.42, 0.32], [0.74, 0.70, 0.62], [0.54, 0.57, 0.52], [0.70, 0.60, 0.42]],
  danubia: [[0.694, 0.527, 0.254], [0.584, 0.381, 0.102], [0.624, 0.552, 0.423], [0.485, 0.456, 0.392], [0.584, 0.323, 0.231], [0.761, 0.624, 0.352], [0.687, 0.445, 0.144], [0.552, 0.456, 0.323]],
  magdeburg: [[0.87, 0.83, 0.75], [0.82, 0.73, 0.58], [0.80, 0.70, 0.64], [0.89, 0.86, 0.79], [0.76, 0.72, 0.64]],
};
function paletteCode(p) {
  let s = '';
  p.forEach((c, i) => {
    const v = `vec3(${c[0].toFixed(3)}, ${c[1].toFixed(3)}, ${c[2].toFixed(3)})`;
    s += i === 0 ? `wall = ${v};` : ` if (pick > ${(i / p.length).toFixed(3)}) wall = ${v};`;
  });
  return s;
}

const facadeCache = {};
// Works on merged geometry (building base at local y = 0) — building size comes from vFLocal extents
// passed through attributes? Simpler: merged boxes carry their own size because local coords are in metres.
export function facadeMaterial({ floorH = 3.5, bayW = 3.1, palette = 'baroque', rough = 0.82 } = {}) {
  const ck = [floorH, bayW, palette].join('|');
  if (facadeCache[ck]) return facadeCache[ck];
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, metalness: 0.02 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uFloorH = { value: floorH };
    shader.uniforms.uBayW = { value: bayW };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFWPos; varying vec3 vFNorm; varying vec3 vFLocal; attribute vec3 aSize; attribute vec3 aOrg; varying vec3 vFSize; varying vec3 vFOrg;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFLocal = position; vFSize = aSize; vFOrg = aOrg;')
      .replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 wp = vec4(transformed,1.0);
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
  #endif
  vFWPos = (modelMatrix * wp).xyz;
  vFNorm = normalize(mat3(modelMatrix) * objectNormal);
}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFWPos; varying vec3 vFNorm; varying vec3 vFLocal; varying vec3 vFSize; varying vec3 vFOrg;\nuniform float uFloorH, uBayW;\n' + NOISE_GLSL.replace(/r2/g, 'f2'))
      .replace('#include <color_fragment>', `#include <color_fragment>
if (abs(vFNorm.y) < 0.5) {
  bool xFace = abs(vFNorm.x) > abs(vFNorm.z);
  float lh = (xFace ? vFLocal.z : vFLocal.x) - (xFace ? vFOrg.z : vFOrg.x);   // metres from building centre along the wall
  float yv = vFLocal.y - vFOrg.y;                   // metres above building base
  float wallW = xFace ? vFSize.z : vFSize.x;
  float wallH = vFSize.y;
  float bid = f2h(floor(vFOrg.xz * 0.37) + 0.5);
  float bid2 = f2h(floor(vFOrg.xz * 0.37) + 7.5);
  vec3 wall;
  float pick = bid;
  ${paletteCode(PALETTES[palette] || PALETTES.baroque)}
  float grain = f2f(vec2(lh, yv) * 1.6 + vFOrg.xz);
  wall *= 0.93 + 0.12 * grain;
  float floorIdx = floor(yv / uFloorH);
  float fy = fract(yv / uFloorH);
  float nBays = max(1.0, floor(wallW / uBayW + 0.5));
  float bayWm = wallW / nBays;
  float bm = (lh + wallW * 0.5) / bayWm;
  float bx = fract(bm);
  float winW = 0.50, winB = 0.22, winT = 0.78;
  if (floorIdx < 0.5) { winB = 0.10; winT = 0.80; winW = 0.50; }
  float inWin = step(0.5 - winW * 0.5, bx) * step(bx, 0.5 + winW * 0.5) * step(winB, fy) * step(fy, winT);
  float sur = step(0.5 - winW * 0.5 - 0.07, bx) * step(bx, 0.5 + winW * 0.5 + 0.07) * step(winB - 0.05, fy) * step(fy, winT + 0.07);
  vec3 trim = mix(wall * 1.12, vec3(0.93, 0.90, 0.84), 0.55);
  vec3 col = wall;
  col = mix(col, trim, sur * (1.0 - inWin));
  float sill = step(0.5 - winW * 0.5 - 0.09, bx) * step(bx, 0.5 + winW * 0.5 + 0.09) * step(winB - 0.11, fy) * step(fy, winB - 0.05);
  col *= 1.0 - 0.22 * sill;
  float wr = f2h(vec2(floor(bm) + floorIdx * 13.0, bid * 91.0));
  vec3 glass = mix(vec3(0.035, 0.045, 0.055), vec3(0.13, 0.17, 0.22), smoothstep(winB, winT, fy));
  glass *= 0.8 + 0.4 * wr;
  float mx = abs(bx - 0.5) < 0.02 ? 1.0 : 0.0;
  float my = (abs(fy - (winB + (winT - winB) * 0.5)) < 0.02) ? 1.0 : 0.0;
  glass = mix(glass, trim * 0.9, max(mx, my));
  glass *= 1.0 - 0.35 * smoothstep(winT - 0.08, winT, fy);
  col = mix(col, glass, inWin);
  float band = step(fy, 0.035) * step(0.5, floorIdx);
  col = mix(col, trim, band * 0.8);
  col *= 1.0 - 0.15 * step(0.035, fy) * step(fy, 0.07) * step(0.5, floorIdx);
  if (floorIdx < 0.5) {
    col *= 0.90;
    float joint = step(fract(yv / 0.62), 0.06);
    col *= 1.0 - 0.16 * joint;
    // ground floor door in the middle bay
    float midBay = step(abs(bm - nBays * 0.5), 0.5);
    float door = midBay * step(0.5 - 0.22, bx) * step(bx, 0.5 + 0.22) * step(yv, uFloorH * 0.78);
    col = mix(col, vec3(0.16, 0.11, 0.08) * (0.8 + 0.4 * bid2), door);
  }
  col *= 1.0 - 0.25 * smoothstep(0.9, 0.0, yv);
  float edgeDist = wallW * 0.5 - abs(lh);
  col = mix(col, trim, step(edgeDist, 0.55) * 0.55);
  col *= 1.0 - 0.18 * step(0.55, edgeDist) * step(edgeDist, 0.75);
  col *= 1.0 - 0.28 * smoothstep(wallH - 0.9, wallH - 0.2, yv);
  float streak = f2f(vec2((lh + vFOrg.x) * 0.9, yv * 0.12) + bid * 20.0);
  col *= 1.0 - 0.16 * smoothstep(0.55, 0.8, streak);
  float blot = f2f(vec2(lh, yv) * 0.23 + vFOrg.xz * 0.3 + bid2 * 9.0);
  col *= 0.94 + 0.10 * blot;
  col *= 0.93 + 0.12 * bid2;
  vec3 sunDir = normalize(vec3(-0.62, 0.66, 0.43));
  float facing = dot(normalize(vec3(vFNorm.x, 0.0, vFNorm.z)), normalize(vec3(sunDir.x, 0.0, sunDir.z)));
  col *= mix(0.46, 0.98, smoothstep(-0.7, 0.8, facing));
  col *= 0.80;
  diffuseColor.rgb = col;
} else {
  diffuseColor.rgb = vec3(0.30, 0.29, 0.27);
}`);
  };
  m.customProgramCacheKey = () => 'r2facade' + ck;
  facadeCache[ck] = m;
  return m;
}

// Adds aSize / aOrg attributes to a merged batch of buildings.
export class BuildingBatch {
  constructor() { this.batch = new GeoBatch(); this.sizes = []; this.orgs = []; this.list = []; }
  add(geo, matrix, size, org) {
    const before = this.batch.count;
    this.batch.add(geo, matrix);
    const added = this.batch.count - before;
    for (let i = 0; i < added; i++) { this.sizes.push(size[0], size[1], size[2]); this.orgs.push(org[0], org[1], org[2]); }
  }
  build() {
    const g = this.batch.build();
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(this.sizes, 3));
    g.setAttribute('aOrg', new THREE.Float32BufferAttribute(this.orgs, 3));
    return g;
  }
  get empty() { return this.batch.empty; }
}

// Prepare an existing geometry (e.g. unit box) for the facade shader when used with InstancedMesh.
export function roofMaterial(hex = 0x8a4632, { tile = 0.36 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78, metalness: 0.03 });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', WPOS_VERT_COMMON)
      .replace('#include <project_vertex>', WPOS_VERT);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vR2WPos;\n' + NOISE_GLSL.replace(/r2/g, 'q2'))
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  float slope = vR2WPos.x * 0.8 + vR2WPos.z * 0.8;
  float row = (vR2WPos.y + slope * 0.35) / ${tile.toFixed(3)};
  float col = slope / (${tile.toFixed(3)} * 0.8) + mod(floor(row), 2.0) * 0.5;
  float fy = fract(row);
  float fx = fract(col);
  float tone = q2h(vec2(floor(col), floor(row)));
  float k = 0.86 + 0.22 * tone;
  k *= 1.0 - 0.35 * smoothstep(0.82, 1.0, fy);
  k *= 1.0 - 0.18 * smoothstep(0.9, 1.0, fx);
  float weather = q2n(vR2WPos.xz * 0.15 + vR2WPos.y);
  k *= 0.9 + 0.2 * weather;
  diffuseColor.rgb *= k;
}`);
  };
  m.customProgramCacheKey = () => 'r2roof' + hex;
  return m;
}

// ---------------------------------------------------------------- blob contact shadows
let _blobTex = null;
function blobTexture() {
  if (_blobTex) return _blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  grd.addColorStop(0, 'rgba(0,0,0,0.62)');
  grd.addColorStop(0.55, 'rgba(0,0,0,0.40)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  _blobTex = new THREE.CanvasTexture(c);
  return _blobTex;
}
export function blobShadows(items, { spread = 1.45, opacity = 0.8 } = {}) {
  if (!items.length) return null;
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, opacity, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const im = new THREE.InstancedMesh(geo, mat, items.length);
  const d = new THREE.Object3D();
  items.forEach((b, i) => {
    d.position.set(b[0], b[1], b[2]);
    d.rotation.set(0, b[5] || 0, 0);
    d.scale.set(b[3] * spread, 1, b[4] * spread);
    d.updateMatrix();
    im.setMatrixAt(i, d.matrix);
  });
  im.renderOrder = 1;
  im.userData.isBlobShadow = true;
  return im;
}

// ---------------------------------------------------------------- floating labels
const labelState = new WeakMap();
const _size = new THREE.Vector2();
const touchedLabels = new Set();
export function updateFloatingLabels(scene, camera, renderer, skip = false) {
  if (skip) {
    // world map: undo anything this pass changed, so every map label shows as on live
    for (const o of touchedLabels) {
      const st = labelState.get(o); if (!st) continue;
      o.visible = true; o.position.copy(st.pos); o.scale.set(st.sx, st.sy, 1);
      if (st.opacity !== undefined) o.material.opacity = st.opacity;
    }
    touchedLabels.clear();
    return;
  }
  renderer.getSize(_size);
  const W = _size.x, H = _size.y;
  if (!W || !H) return;
  const phone = Math.min(W, H) < 700;
  const cam = new THREE.Vector3(); camera.getWorldPosition(cam);
  const cands = [];
  scene.traverse((o) => {
    if (!o.isSprite || o.parent === camera) return;
    const mt = o.material;
    if (!mt || !mt.map || !mt.map.image || !(typeof HTMLCanvasElement !== 'undefined' && mt.map.image instanceof HTMLCanvasElement)) return;
    for (let p = o.parent; p; p = p.parent) if (!p.visible) return;
    let st = labelState.get(o);
    if (!st) {
      st = { sx: o.scale.x, sy: o.scale.y, atten: mt.sizeAttenuation !== false, pos: o.position.clone(), opacity: mt.opacity };
      labelState.set(o, st);
      mt.transparent = true;
      mt.depthTest = false;
      mt.depthWrite = false;
      o.renderOrder = 900;
    }
    o.position.copy(st.pos);
    o.visible = true;
    touchedLabels.add(o);
    const wp = new THREE.Vector3(); o.getWorldPosition(wp);
    const dist = wp.distanceTo(cam);
    const p = wp.clone().project(camera);
    if (p.z > 1 || p.z < -1) { o.visible = false; return; }
    cands.push({ o, st, dist, p, wp });
  });
  cands.sort((a, b) => a.dist - b.dist);
  const maxLabels = phone ? 5 : 11;
  // round 2b: on the phone, hide floating labels at city-view distance (camera well above the streets)
  const hideAll = phone && cam.y > 75;
  const placed = [];
  let shown = 0;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  for (const c of cands) {
    const { o, st, dist, p } = c;
    let fade = 1;
    if (hideAll && !(o.userData.danLabel && o.userData.wideHideAbove === undefined && o.userData.danMainLabel)) { o.visible = false; continue; }
    if (o.userData.wideHideAbove && cam.y > o.userData.wideHideAbove) { o.visible = false; continue; }
    const shrink = st.atten ? (phone ? 0.78 : 0.88) : (phone ? 0.62 : 0.74);
    o.scale.set(st.sx * shrink, st.sy * shrink, 1);
    fade = st.atten ? 1 - THREE.MathUtils.smoothstep(dist, 320, 1700) : 1 - THREE.MathUtils.smoothstep(dist, 1400, 4200);
    const projH = H / (2 * tanHalf);
    let hPx = o.scale.y / Math.max(0.001, dist) * projH;
    let wPx = o.scale.x / Math.max(0.001, dist) * projH;
    if (!st.atten) {
      // sizeAttenuation false: three multiplies by -mvPosition.z so perspective cancels;
      // clip offset = P[0][0] * scale * pos.x, so pixels = scale * P[0][0] * W / 2
      hPx = o.scale.y * camera.projectionMatrix.elements[5] * H / 2;
      wPx = o.scale.x * camera.projectionMatrix.elements[0] * W / 2;
    }
    const maxW = W * 0.92;
    if (wPx > maxW) { const k = maxW / wPx; o.scale.x *= k; o.scale.y *= k; wPx *= k; hPx *= k; }
    let cx = (p.x * 0.5 + 0.5) * W;
    const cy = (-p.y * 0.5 + 0.5) * H;
    const halfW = wPx / 2, halfH = hPx / 2;
    const margin = 6;
    let shiftPx = 0;
    if (cx - halfW < margin) shiftPx = margin - (cx - halfW);
    else if (cx + halfW > W - margin) shiftPx = (W - margin) - (cx + halfW);
    if (shiftPx !== 0 && halfW * 2 <= maxW + 0.5) {
      const wpv = c.wp.clone().applyMatrix4(camera.matrixWorldInverse);
      const depth = Math.max(0.001, -wpv.z);
      const worldPerPx = 2 * depth / (camera.projectionMatrix.elements[0] * W);
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const want = c.wp.clone().addScaledVector(right, shiftPx * worldPerPx);
      o.parent.worldToLocal(want);
      o.position.copy(want);
      cx += shiftPx;
    }
    if (cy + halfH < 0 || cy - halfH > H) fade = 0;
    const rect = [cx - halfW - 2, cy - halfH - 2, cx + halfW + 2, cy + halfH + 2];
    const overlaps = placed.some((r) => !(rect[2] < r[0] || rect[0] > r[2] || rect[3] < r[1] || rect[1] > r[3]));
    if (overlaps || shown >= maxLabels) fade = 0;
    if (fade > 0.05) { placed.push(rect); shown++; }
    o.material.opacity = Math.max(0, fade);
    o.visible = fade > 0.05;
  }
}

// ---------------------------------------------------------------- round 2 trees: light 3D trees + crossed-quad impostors
// Light broadleaf tree: 5-sided trunk + 3 low icosahedron crowns (~ 70 triangles incl. trunk).
export function lightBroadleafGeometry({ height = 9.5, radius = 3.6, seed = 5 } = {}) {
  const trunk = new THREE.CylinderGeometry(radius * 0.07, radius * 0.14, height * 0.55, 5, 1, true);
  trunk.translate(0, height * 0.275, 0);
  const parts = [];
  const clusters = [[0, 0.74, 0, 0.62], [0.42, 0.62, 0.18, 0.46], [-0.36, 0.64, -0.22, 0.48]];
  clusters.forEach(([ox, oy, oz, cr], c) => {
    const g = new THREE.IcosahedronGeometry(radius * cr, 0);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const k = 0.84 + 0.3 * h2(Math.round(x * 7) + c * 5, Math.round(z * 7) + Math.round(y * 5), seed + c);
      x = x * k + ox * radius; y = y * k * 0.85 + oy * height; z = z * k + oz * radius;
      pos.setXYZ(i, x, y, z);
      const hn = Math.max(0, Math.min(1, (y - height * 0.4) / (height * 0.6)));
      const ao = 0.62 + 0.38 * hn;
      col[i * 3] = ao; col[i * 3 + 1] = ao * 1.02; col[i * 3 + 2] = ao * 0.9;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    parts.push(g.index ? g.toNonIndexed() : g);
  });
  return { trunkGeo: trunk, foliageGeo: mergeNonIndexed(parts) };
}
// Previous light conifer (trunk + 4 stacked skirts) kept below, unused. Round 2b: spruce built from irregular needle clumps.
const _prevLightConiferGeometry = null;
// Spruce: trunk + 6 whorls of drooping needle clumps (octahedra, flattened) + tip (~ 230 triangles)
export function lightConiferGeometry({ height = 11.5, radius = 2.8, seed = 9 } = {}) {
  const trunk = new THREE.CylinderGeometry(radius * 0.06, radius * 0.13, height * 0.6, 5, 1, true);
  trunk.translate(0, height * 0.3, 0);
  const parts = [];
  const WH = 6;
  for (let t = 0; t < WH; t++) {
    const f = t / (WH - 1);
    const yW = height * (0.20 + f * 0.66);
    const reach = radius * (1.08 - f * 0.82);
    const nCl = t < 2 ? 6 : t < 4 ? 5 : 4;
    const rot0 = h2(t, 3, seed) * Math.PI * 2;
    for (let k = 0; k < nCl; k++) {
      const a = rot0 + (k / nCl) * Math.PI * 2 + (h2(k, t, seed + 2) - 0.5) * 0.5;
      const rr = reach * (0.42 + 0.16 * h2(k, t, seed + 5));
      const g = new THREE.OctahedronGeometry(1, 0);
      const sx = reach * (0.62 + 0.2 * h2(k, t, seed + 7));
      const sy = height * (0.075 + 0.02 * h2(k, t, seed + 9));
      const sz = reach * (0.40 + 0.12 * h2(k, t, seed + 11));
      g.scale(sx, sy, sz);
      // droop: outer end lower
      g.rotateZ(-0.28);
      g.rotateY(-a);
      g.translate(Math.cos(a) * rr, yW, Math.sin(a) * rr);
      const pos = g.attributes.position;
      const col = new Float32Array(pos.count * 3);
      for (let q = 0; q < pos.count; q++) {
        const y = pos.getY(q);
        const ao = 0.55 + 0.45 * Math.max(0, Math.min(1, (y - (yW - sy)) / (sy * 2.2)));
        const tint = 0.9 + 0.2 * h2(k, t, seed + 13);
        col[q * 3] = ao * 0.94 * tint; col[q * 3 + 1] = ao * 1.04 * tint; col[q * 3 + 2] = ao * 0.88 * tint;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.computeVertexNormals();
      parts.push(g.index ? g.toNonIndexed() : g);
    }
    // inner core so gaps between clumps stay dark foliage, not sky
    const core = new THREE.OctahedronGeometry(1, 0);
    core.scale(reach * 0.55, height * 0.09, reach * 0.55);
    core.translate(0, yW, 0);
    const cp = core.attributes.position; const cc = new Float32Array(cp.count * 3);
    for (let q = 0; q < cp.count; q++) { cc[q * 3] = 0.42; cc[q * 3 + 1] = 0.48; cc[q * 3 + 2] = 0.38; }
    core.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    parts.push(core.index ? core.toNonIndexed() : core);
  }
  const tip = new THREE.ConeGeometry(radius * 0.22, height * 0.16, 6, 1, false);
  tip.translate(0, height * 0.92, 0);
  const tp = tip.index ? tip.toNonIndexed() : tip;
  const tpn = tp.attributes.position.count; const tc = new Float32Array(tpn * 3);
  for (let q = 0; q < tpn; q++) { tc[q * 3] = 0.95; tc[q * 3 + 1] = 1.05; tc[q * 3 + 2] = 0.85; }
  tp.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  parts.push(tp);
  return { trunkGeo: trunk, foliageGeo: mergeNonIndexed(parts) };
}
/* kept earlier conifer:
// Light conifer: trunk + 4 stacked irregular needle skirts (8 sides, drooping, jagged edge) (~ 70 triangles)
export function lightConiferGeometry({ height = 11.5, radius = 2.8, seed = 9 } = {}) {
  const trunk = new THREE.CylinderGeometry(radius * 0.07, radius * 0.15, height * 0.5, 5, 1, true);
  trunk.translate(0, height * 0.25, 0);
  const parts = [];
  const SEG = 8;
  for (let t = 0; t < 4; t++) {
    const f = t / 3;
    const tierR = radius * (1.05 - f * 0.62);
    const yBase = height * (0.16 + f * 0.22);
    const tierH = height * (0.30 - f * 0.04);
    const pos = [], col = [];
    const ring = [];
    for (let k = 0; k < SEG; k++) {
      const a = (k / SEG) * Math.PI * 2;
      const jag = 0.72 + 0.4 * h2(k, t, seed);
      ring.push([Math.cos(a) * tierR * jag, yBase - tierH * 0.18 * (k % 2 ? 1.0 : 0.35), Math.sin(a) * tierR * jag]);
    }
    const apex = [0, yBase + tierH, 0];
    const mid = [0, yBase + tierH * 0.25, 0];
    for (let k = 0; k < SEG; k++) {
      const p0 = ring[k], p1 = ring[(k + 1) % SEG];
      pos.push(...apex, ...p0, ...p1);
      pos.push(...mid, ...p1, ...p0);
      for (let q = 0; q < 6; q++) { const ao = q === 0 ? 1.0 : 0.72; col.push(ao * 0.95, ao * 1.05, ao * 0.9); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    parts.push(g);
  }
  return { trunkGeo: trunk, foliageGeo: mergeNonIndexed(parts) };
}
*/
function mergeNonIndexed(geos) {
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) col.set(g.attributes.color.array, o * 3); else col.fill(1, o * 3, (o + g.attributes.position.count) * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

// Impostor texture: painted broadleaf or conifer silhouette with alpha.
const _impTex = {};
export function impostorTexture(kind = 'broadleaf') {
  if (_impTex[kind]) return _impTex[kind];
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  if (kind === 'conifer') {
    g.fillStyle = '#5a4230'; g.fillRect(60, 96, 8, 30);
    for (let t = 0; t < 5; t++) {
      const y0 = 8 + t * 19, w = 14 + t * 9;
      g.fillStyle = t % 2 ? '#4a6b3c' : '#557a42';
      g.beginPath(); g.moveTo(64, y0); g.lineTo(64 + w, y0 + 30); g.lineTo(64 - w, y0 + 30); g.closePath(); g.fill();
    }
  } else {
    g.fillStyle = '#5a4230'; g.fillRect(60, 80, 8, 46);
    const blobs = [[64, 50, 34], [40, 62, 24], [88, 60, 25], [52, 34, 24], [80, 36, 22], [64, 70, 26]];
    blobs.forEach(([x, y, r], i) => {
      const grd = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
      grd.addColorStop(0, i % 2 ? '#7d9a4e' : '#6e8d45');
      grd.addColorStop(0.7, '#4f6e34');
      grd.addColorStop(1, '#3d5829');
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    });
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  _impTex[kind] = t;
  return t;
}
export function impostorGeometry(w = 8, h = 10) {
  const a = new THREE.PlaneGeometry(w, h); a.translate(0, h / 2, 0);
  const b = a.clone(); b.rotateY(Math.PI / 2);
  return mergeNonIndexed([a, b]);
}
export function impostorMaterial(kind = 'broadleaf') {
  return new THREE.MeshStandardMaterial({ map: impostorTexture(kind), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.95, metalness: 0 });
}

// Places trees: full light-3D trees within nearDist of focus, impostors beyond. Returns group.
export function placeTreesLOD(list, { kind = 'broadleaf', focus = [0, 0], nearDist = 700, height = 9.5, radius = 3.6, castShadow = false } = {}) {
  const grp = new THREE.Group();
  const near = [], far = [];
  for (const t of list) {
    const d = Math.hypot(t[0] - focus[0], t[2] - focus[1]);
    (d < nearDist ? near : far).push(t);
  }
  const tm = createTreeMaterialsLazy();
  const dm = new THREE.Object3D(), cc = new THREE.Color();
  const pal = kind === 'conifer' ? [0x5a7a42, 0x66864a, 0x4f7040, 0x72914f] : [0x5d7d3c, 0x6b8a42, 0x527238, 0x78934a, 0x63813c];
  if (near.length) {
    const tg = kind === 'conifer' ? lightConiferGeometry({ height, radius }) : lightBroadleafGeometry({ height, radius });
    const crown = tm.crown.clone(); crown.color.set(0xffffff);
    const ti = new THREE.InstancedMesh(tg.trunkGeo, tm.trunk, near.length);
    const ci = new THREE.InstancedMesh(tg.foliageGeo, crown, near.length);
    near.forEach((t, k) => {
      const s = t[3] || 1;
      dm.position.set(t[0], t[1], t[2]); dm.rotation.set(0, (t[4] || 0) + k * 0.7, 0); dm.scale.set(s, s * (t[5] || 1), s); dm.updateMatrix();
      ti.setMatrixAt(k, dm.matrix); ci.setMatrixAt(k, dm.matrix);
      cc.setHex(pal[k % pal.length]); ci.setColorAt(k, cc);
    });
    ci.castShadow = castShadow;
    grp.add(ti, ci);
  }
  if (far.length) {
    const ig = impostorGeometry(radius * 2.1, height);
    const ii = new THREE.InstancedMesh(ig, impostorMaterial(kind), far.length);
    far.forEach((t, k) => {
      const s = t[3] || 1;
      dm.position.set(t[0], t[1], t[2]); dm.rotation.set(0, (t[4] || 0) + k * 1.1, 0); dm.scale.set(s, s * (t[5] || 1), s); dm.updateMatrix();
      ii.setMatrixAt(k, dm.matrix);
      cc.setHex(pal[k % pal.length]).multiplyScalar(1.25); ii.setColorAt(k, cc);
    });
    grp.add(ii);
  }
  grp.userData.counts = { near: near.length, far: far.length };
  return grp;
}
let _tm = null;
function createTreeMaterialsLazy() {
  if (_tm) return _tm;
  _tm = {
    trunk: new THREE.MeshStandardMaterial({ color: 0x5a4838, roughness: 0.94 }),
    crown: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.88 }),
  };
  return _tm;
}

// =============================================================================
// ROUND 2b (Dec 22, 2026): photo-based trees, townhouses, satellite countryside
// ============================================================================

// ---- photo tree atlas (Poly Haven leaf / twig scans, CC0, composed into 8 trees) ----
let _atlasTex = null;
function treeAtlas() {
  if (_atlasTex) return _atlasTex;
  _atlasTex = new THREE.TextureLoader().load(new URL('./realism-assets/tree-atlas.webp', import.meta.url).href);
  _atlasTex.colorSpace = THREE.SRGBColorSpace;
  _atlasTex.anisotropy = 4;
  return _atlasTex;
}
// Three crossed vertical quads + one horizontal crown quad (reads from the air).
function photoTreeGeometry(planes = 3, topQuad = true) {
  const parts = [];
  for (let i = 0; i < planes; i++) {
    const p = new THREE.PlaneGeometry(1, 1, 2, 2);
    p.translate(0, 0.5, 0);
    p.rotateY((i * Math.PI) / planes);
    const pp = p.attributes.position, nn = p.attributes.normal;
    for (let v = 0; v < pp.count; v++) { const nx = pp.getX(v), nz = pp.getZ(v), ny = 0.9 + (pp.getY(v) - 0.55) * 0.8; const L = Math.hypot(nx, ny, nz) || 1; nn.setXYZ(v, nx / L, ny / L, nz / L); }
    parts.push(p);
  }
  if (topQuad) {
    const q = new THREE.PlaneGeometry(0.92, 0.92);
    q.rotateX(-Math.PI / 2);
    q.translate(0, 0.62, 0);
    parts.push(q);
  }
  return mergeNonIndexed(parts);
}
function photoTreeMaterial() {
  const m = new THREE.MeshStandardMaterial({ map: treeAtlas(), alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.92, metalness: 0 });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aTile; varying float vTile; varying float vTreeD;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTile = aTile;\n{ vec4 twp = vec4(position, 1.0);\n#ifdef USE_INSTANCING\ntwp = instanceMatrix * twp;\n#endif\ntwp = modelMatrix * twp; vTreeD = distance(twp.xyz, cameraPosition); }');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTile; varying float vTreeD;')
      .replace('#include <map_fragment>', `
{
  float vt = vTile;
  if (vTreeD < 18.0) vt = (mod(floor(vTile), 2.0) < 0.5) ? 0.0 : 2.0; // within 150 m: leafier dark-green types
  float col = mod(vt, 4.0);
  float row = floor(vt / 4.0);
  vec2 tuv = vec2((vMapUv.x * 0.96 + 0.02 + col) / 4.0, (vMapUv.y * 0.96 + 0.02 + (1.0 - row)) / 2.0);
  vec4 sampledDiffuseColor = texture2D(map, tuv, -0.5);
  sampledDiffuseColor.a = clamp((sampledDiffuseColor.a - 0.5) * 2.2 + 0.5, 0.0, 1.0);
  diffuseColor *= sampledDiffuseColor;
}`);
  };
  { const prev = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { prev(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')); }; }
  m.customProgramCacheKey = () => 'r2photoTree2';
  return m;
}
// list: [x, y, z, scale, rotY?, species?]  species: indices into tiles
// tiles: 0 round broadleaf, 1 tall lime, 2 round darker, 3 tall yellow-green, 4-6 conifers, 7 tall broadleaf
export function placePhotoTrees(list, { tiles = [0, 1, 2, 3, 7], height = 11, width = 8.5, castShadow = false, planes = 3, topQuad = true } = {}) {
  if (!list.length) return null;
  const geo = photoTreeGeometry(planes, topQuad);
  const tilesArr = new Float32Array(list.length);
  const mesh = new THREE.InstancedMesh(geo, photoTreeMaterial(), list.length);
  const dm = new THREE.Object3D(), cc = new THREE.Color();
  list.forEach((t, k) => {
    const s = t[3] || 1;
    const sp = t[5] !== undefined ? t[5] : tiles[(k * 7 + Math.floor(Math.abs(t[0] * 3.1 + t[2] * 1.7))) % tiles.length];
    tilesArr[k] = sp;
    const wj = 0.85 + h2(t[0], t[2], 3) * 0.3;
    dm.position.set(t[0], t[1] - 0.15, t[2]);
    dm.rotation.set(0, t[4] !== undefined ? t[4] : h2(t[2], t[0], 9) * Math.PI, 0);
    dm.scale.set(width * s * wj, height * s * (t[6] || 1), width * s * wj);
    dm.updateMatrix();
    mesh.setMatrixAt(k, dm.matrix);
    const tone = h2(t[0], t[2], 21);
    cc.setRGB(1.08 + tone * 0.24, 1.14 + tone * 0.2, 0.98 + tone * 0.18);
    mesh.setColorAt(k, cc);
  });
  geo.setAttribute('aTile', new THREE.InstancedBufferAttribute(tilesArr, 1));
  mesh.castShadow = castShadow;
  mesh.receiveShadow = false;
  mesh.name = 'photo-trees';
  return mesh;
}

// ---- roof shapes (origin at base centre) ----
export function gableRoofGeo(w, d, h, overhang = 0.4) {
  const hw = w / 2 + overhang, hd = d / 2 + overhang;
  const tri = [];
  const T = (a, b, c) => tri.push(...a, ...b, ...c);
  const Q = (a, b, c, d2) => { T(a, b, c); T(a, c, d2); };
  if (w >= d) {
    const r0 = [-hw, h, 0], r1 = [hw, h, 0];
    Q([-hw, 0, hd], [hw, 0, hd], r1, r0);
    Q([hw, 0, -hd], [-hw, 0, -hd], r0, r1);
    T([hw, 0, hd], [hw, 0, -hd], r1);
    T([-hw, 0, -hd], [-hw, 0, hd], r0);
  } else {
    const r0 = [0, h, -hd], r1 = [0, h, hd];
    Q([hw, 0, hd], [hw, 0, -hd], r0, r1);
    Q([-hw, 0, -hd], [-hw, 0, hd], r1, r0);
    T([-hw, 0, hd], [hw, 0, hd], r1);
    T([hw, 0, -hd], [-hw, 0, -hd], r0);
  }
  // underside so eaves are not see-through
  Q([-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
  g.computeVertexNormals();
  return g;
}
export function mansardRoofGeo(w, d, h, overhang = 0.35) {
  const hw = w / 2 + overhang, hd = d / 2 + overhang;
  const iw = Math.max(0.3, hw - Math.min(hw, hd) * 0.42), id = Math.max(0.3, hd - Math.min(hw, hd) * 0.42);
  const k = h * 0.72, top = h;
  const tri = [];
  const T = (a, b, c) => tri.push(...a, ...b, ...c);
  const Q = (a, b, c, d2) => { T(a, b, c); T(a, c, d2); };
  const B = [[-hw, 0, hd], [hw, 0, hd], [hw, 0, -hd], [-hw, 0, -hd]];
  const M = [[-iw, k, id], [iw, k, id], [iw, k, -id], [-iw, k, -id]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; Q(B[i], B[j], M[j], M[i]); }
  // shallow top
  const cx = iw * 0.5, cz = id * 0.5;
  Q(M[0], M[1], [cx, top, -cz], [-cx, top, -cz]);
  Q(M[2], M[3], [-cx, top, cz], [cx, top, cz]);
  Q(M[1], M[2], [cx, top, -cz], [cx, top, cz]);
  Q(M[3], M[0], [-cx, top, cz], [-cx, top, -cz]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
  g.computeVertexNormals();
  return g;
}

// ---- townhouse row along a street frontage ----
// Builds continuous rows of attached houses with party walls, varied widths/heights/roofs,
// cornices, chimneys, dormers, and a ground-floor shop/plinth band.
// frontages: list of { x0, z0, x1, z1, nx, nz, depth }  (start/end of the frontage line, outward normal)
export function buildTownhouseRows(frontages, {
  baseY = () => 0, seed = 1, palette = 'baroque', floorH = 3.5, bayW = 3.0,
  minW = 7, maxW = 15, minH = 11, maxH = 19, roofTiles = null, detail = true,
  groundBand = 0x6e655a, corniceCol = 0xd8d0c0,
} = {}) {
  const grp = new THREE.Group();
  grp.name = 'townhouse-rows';
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const bBatch = new BuildingBatch();
  const roofs = roofTiles || [roofMaterial(0x8a5a44), roofMaterial(0x6e4a3a), roofMaterial(0x55595e), roofMaterial(0x5d7468), roofMaterial(0x4a4e53)];
  const rBatches = roofs.map(() => new GeoBatch());
  const trim = new GeoBatch();
  const chim = new GeoBatch();
  const dorm = new GeoBatch();
  const unitBox = new THREE.BoxGeometry(1, 1, 1); unitBox.translate(0, 0.5, 0);
  const blobs = [];
  let houses = 0;
  const _groundC = new THREE.Color(groundBand), _corniceC = new THREE.Color(corniceCol);
  for (const f of frontages) {
    const dx = f.x1 - f.x0, dz = f.z1 - f.z0;
    const len = Math.hypot(dx, dz);
    if (len < minW) continue;
    const ux = dx / len, uz = dz / len;
    const ry = Math.atan2(ux, uz) + Math.PI / 2; // local x along the frontage
    const n = Math.max(1, Math.round(len / ((minW + maxW) / 2)));
    const cuts = [0];
    for (let i = 1; i < n; i++) cuts.push(i / n + (rnd() - 0.5) * 0.45 / n);
    cuts.push(1);
    const depth = f.depth || 13;
    for (let i = 0; i < n; i++) {
      const a = cuts[i] * len, b = cuts[i + 1] * len;
      const w = b - a;
      const mid = (a + b) / 2;
      const cx = f.x0 + ux * mid - f.nx * depth / 2;
      const cz = f.z0 + uz * mid - f.nz * depth / 2;
      const by = typeof baseY === 'function' ? baseY(cx, cz) : baseY;
      let h = minH + rnd() * (maxH - minH);
      h = Math.round(h / floorH) * floorH + 0.6;
      const dep = depth * (0.92 + rnd() * 0.12);
      // local axes: width along frontage, depth inward
      const alongX = Math.abs(ux) > Math.abs(uz);
      const bw = alongX ? w : dep, bd = alongX ? dep : w;
      bBatch.add(unitBox, trs(cx, by, cz, 0, bw + 0.05, h, bd + 0.05), [bw, h, bd], [cx, by, cz]);
      const ri = Math.floor(rnd() * roofs.length);
      const roll = rnd();
      const rh = 3.2 + rnd() * 2.4;
      if (roll < 0.42) rBatches[ri].add(gableRoofGeo(bw, bd, rh, 0.35), trs(cx, by + h, cz));
      else if (roll < 0.72) rBatches[ri].add(hipRoofGeo(bw, bd, rh, 0.35), trs(cx, by + h, cz));
      else rBatches[ri].add(mansardRoofGeo(bw, bd, rh + 0.8, 0.25), trs(cx, by + h, cz));
      // cornice band just under the eaves
      trim.add(unitBox, trs(cx, by + h - 0.55, cz, 0, bw + 0.5, 0.55, bd + 0.5), _corniceC);
      // ground-floor band (shopfront / rusticated stone), slightly proud on the street side
      trim.add(unitBox, trs(cx + f.nx * 0.08, by, cz + f.nz * 0.08, 0, alongX ? bw + 0.02 : bd + 0.2, floorH * 0.95, alongX ? bd + 0.2 : bw + 0.02), _groundC);
      if (detail) {
        const nc = 1 + (rnd() < 0.4 ? 1 : 0);
        for (let c = 0; c < nc; c++) {
          const off = (rnd() - 0.5) * w * 0.6;
          const px = cx + ux * off, pz = cz + uz * off;
          chim.add(unitBox, trs(px, by + h + rh * 0.45, pz, 0, 0.9, rh * 0.9 + 1.0, 0.7));
        }
        if (rnd() < 0.6 && w > 7) {
          const nd = Math.max(1, Math.floor(w / 4.5));
          for (let q = 0; q < nd; q++) {
            const off = ((q + 0.5) / nd - 0.5) * w * 0.8;
            const px = cx + ux * off + f.nx * (dep / 2 - 1.2), pz = cz + uz * off + f.nz * (dep / 2 - 1.2);
            dorm.add(unitBox, trs(px, by + h + 0.5, pz, ry, 1.5, 1.7, 1.4));
          }
        }
      }
      blobs.push([cx, by + 0.05, cz, bw, bd, 0]);
      houses++;
    }
  }
  if (!bBatch.empty) {
    const m = new THREE.Mesh(bBatch.build(), facadeMaterial({ floorH, bayW, palette }));
    m.castShadow = true; m.receiveShadow = true; grp.add(m);
  }
  rBatches.forEach((rb, k) => { if (!rb.empty) { const m = new THREE.Mesh(rb.build(), roofs[k]); m.castShadow = true; m.receiveShadow = true; grp.add(m); } });
  if (trim.count) {
    // vertex colours: cornices light, ground bands darker
    const g = trim.build();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }));
    m.castShadow = true; m.receiveShadow = true; grp.add(m);
  }
  if (chim.count) { const m = new THREE.Mesh(chim.build(), new THREE.MeshStandardMaterial({ color: 0x8d7a68, roughness: 0.9 })); m.castShadow = true; grp.add(m); }
  if (dorm.count) { const m = new THREE.Mesh(dorm.build(), new THREE.MeshStandardMaterial({ color: 0xcfc6b6, roughness: 0.85 })); m.castShadow = true; grp.add(m); }
  grp.userData.houses = houses;
  grp.userData.blobs = blobs;
  return grp;
}

// ---- satellite countryside on a terrain mesh ----
// mix(innerRadius..outerRadius): inside inner keep the existing look, outside show the photo.
export function applySatelliteGround(mesh, url, { extentM, unitsPerM = 1, center = [0, 0], inner = [300, 520], haze = [1500, 9000], hazeColor = [0.74, 0.80, 0.86], tint = [1, 1, 1], satMix = 1.0 } = {}) {
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const mat = mesh.material;
  const ext = extentM * unitsPerM;
  // bake satellite uv into the geometry (world xz -> image), keep the old detail map as a tint
  {
    const g = mesh.geometry; g.computeBoundingBox();
    const pos = g.attributes.position; const uv = g.attributes.uv;
    mesh.updateWorldMatrix(true, false);
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mesh.matrixWorld);
      uv.setXY(i, (v.x - center[0]) / ext + 0.5, 0.5 - (v.z - center[1]) / ext);
    }
    uv.needsUpdate = true;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    mat.userData.detailMap = mat.map;
    mat.map = tex;
    tex.repeat.set(1, 1); tex.offset.set(0, 0);
  }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSat = { value: tex };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSatPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvSatPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSatPos; uniform sampler2D uSat;')
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec2 suv = vec2((vSatPos.x - ${center[0].toFixed(2)}) / ${ext.toFixed(2)} + 0.5, 0.5 - (vSatPos.z - ${center[1].toFixed(2)}) / ${ext.toFixed(2)});
  vec3 sat = texture2D(map, vMapUv).rgb * vec3(${tint.map((v) => v.toFixed(3)).join(', ')});
  float rr = length(vSatPos.xz);
  float k = smoothstep(${inner[0].toFixed(1)}, ${inner[1].toFixed(1)}, rr) * ${satMix.toFixed(3)};
  // outside the photo, continue with its edge colour softened
  diffuseColor.rgb = mix(diffuseColor.rgb, sat, k);
}`);
    if (haze) shader.fragmentShader = shader.fragmentShader
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
{ float hd = length(vSatPos.xz - cameraPosition.xz); float hz = smoothstep(${haze[0].toFixed(1)}, ${haze[1].toFixed(1)}, hd); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(${hazeColor.map((v) => v.toFixed(3)).join(', ')}), hz * 0.85); }`);
  };
  mat.customProgramCacheKey = () => 'r2sat' + url + ext + inner.join(',');
  mat.needsUpdate = true;
  return tex;
}



// Edges fix (Dec 22, 2026): continue a finite rectangular terrain outward from its rim to the far
// horizon, so a city no longer ends in a straight cut or sits on a visible slab. Heights and colours
// come from the city's own functions, so the join at the rim is seamless. Low-res, one draw call.
export function buildOuterLand({ x0, x1, z0, z1, heightAt, colorAt, uvAt, radius = 40000, segs = 160, rings = 40, material, overlap = 0, drop = 0 }) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
  const pos = [], col = [], uv = [], idx = [];
  const c = new THREE.Color();
  for (let s = 0; s <= segs; s++) {
    const a = (s / segs) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    const rb = 1 / Math.max(Math.abs(dx) / hx, Math.abs(dz) / hz);
    // optional lip: start inside the rim, slightly lower, so hairline cracks at the join show land, not water
    const k0 = overlap > 0 ? -1 : 0;
    for (let k = k0; k <= rings; k++) {
      const t = k / rings;
      const r = k < 0 ? rb - overlap : (k === 0 ? rb : rb + (radius - rb) * Math.pow(t, 2.2));
      const x = cx + dx * r, z = cz + dz * r;
      const y = heightAt(x, z) - (k < 0 ? drop : 0);
      pos.push(x, y, z);
      colorAt(x, z, y, c); col.push(c.r, c.g, c.b);
      const u = uvAt ? uvAt(x, z) : [x / 100, z / 100]; uv.push(u[0], u[1]);
    }
  }
  const W = rings + 1 + (overlap > 0 ? 1 : 0);
  for (let s = 0; s < segs; s++) for (let k = 0; k < rings; k++) {
    const a = s * W + k, b = (s + 1) * W + k;
    idx.push(a, b, a + 1, b, b + 1, a + 1); // front faces up
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.name = 'outer-land';
  m.receiveShadow = false;
  return m;
}
