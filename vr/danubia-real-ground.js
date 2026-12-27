import * as THREE from 'three';

// Real ground for Danubia: EOX Sentinel-2 cloudless satellite imagery + AWS Terrain Tiles (terrarium) elevation.
// Scene frame (danubia.js): 1 km = 120 units, +X = east, -Z = north, origin = 48.0067 N, 17.1605 E.
// Baked images are north-up local equirectangular km grids centred on the origin:
//   danubia-eox-core.jpg   22 x 22 km, 2048 px (~10.7 m/px)
//   danubia-eox-outer.jpg  62 x 62 km, 1536 px (~40 m/px)
//   danubia-height.png     62 x 62 km, 512 px, elevation = 100 + ((R<<8)|G)/65535 * 520 metres

export const RG_CENTRE_ELEV = 128.7;   // median terrain elevation inside the 16 x 16 km diamond (m)
export const RG_UNITS_PER_M = 0.12;    // 120 units / km
const CORE_HALF_KM = 11.0;
const OUTER_HALF_KM = 31.0;
const H_LO = 100, H_SPAN = 520;

function loadImage(url) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
}
function loadTex(url) {
  return new Promise((res, rej) => new THREE.TextureLoader().load(url, (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; res(t);
  }, undefined, rej));
}

export async function loadDanubiaRealGround() {
  const base = (f) => new URL('./realism-assets/' + f, import.meta.url).href;
  const [core, outer, hImg] = await Promise.all([
    loadTex(base('danubia-eox-core.jpg')),
    loadTex(base('danubia-eox-outer.jpg')),
    loadImage(base('danubia-height.png')),
  ]);
  const hg = hImg.width;
  const cv = document.createElement('canvas'); cv.width = hg; cv.height = hImg.height;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(hImg, 0, 0);
  const px = ctx.getImageData(0, 0, hg, cv.height).data;
  const H = new Float32Array(hg * cv.height);
  for (let i = 0; i < H.length; i++) H[i] = H_LO + ((px[i * 4] << 8) | px[i * 4 + 1]) / 65535 * H_SPAN;
  const rows = cv.height;
  // elevation in metres at local km (kx east, ky north)
  function elevM(kx, ky) {
    let u = (kx + OUTER_HALF_KM) / (2 * OUTER_HALF_KM);
    let v = (OUTER_HALF_KM - ky) / (2 * OUTER_HALF_KM);
    u = Math.max(0, Math.min(0.9999, u)); v = Math.max(0, Math.min(0.9999, v));
    const fc = u * (hg - 1), fr = v * (rows - 1);
    const c0 = Math.floor(fc), r0 = Math.floor(fr);
    const c1 = Math.min(hg - 1, c0 + 1), r1 = Math.min(rows - 1, r0 + 1);
    const dc = fc - c0, dr = fr - r0;
    return (H[r0 * hg + c0] * (1 - dc) + H[r0 * hg + c1] * dc) * (1 - dr) + (H[r1 * hg + c0] * (1 - dc) + H[r1 * hg + c1] * dc) * dr;
  }
  return { core, outer, elevM };
}

const GLSL_COMMON = `
varying vec3 vRgPos;
uniform sampler2D uRgCore;
uniform sampler2D uRgOuter;
vec3 rgSat(vec2 km) {
  vec2 uo = vec2(km.x + ${OUTER_HALF_KM.toFixed(1)}, ${OUTER_HALF_KM.toFixed(1)} - km.y) / ${(2 * OUTER_HALF_KM).toFixed(1)};
  vec2 uc = vec2(km.x + ${CORE_HALF_KM.toFixed(1)}, ${CORE_HALF_KM.toFixed(1)} - km.y) / ${(2 * CORE_HALF_KM).toFixed(1)};
  vec3 o = texture2D(uRgOuter, clamp(uo, 0.0, 1.0)).rgb;
  float inCore = step(0.0, uc.x) * step(uc.x, 1.0) * step(0.0, uc.y) * step(uc.y, 1.0);
  vec3 c = texture2D(uRgCore, clamp(uc, 0.0, 1.0)).rgb;
  float edge = min(min(uc.x, 1.0 - uc.x), min(uc.y, 1.0 - uc.y));
  float k = inCore * smoothstep(0.0, 0.10, edge);
  return mix(o, c, k);
}
`;

// Terrain mesh material: satellite colour, gentle tone lift, distance haze, fade to haze at the rim.
export function makeRealGroundMaterial(rg, { haze = [2200, 6200], hazeColor = [0.70, 0.76, 0.82], rim = [3300, 3700] } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0.0 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRgCore = { value: rg.core };
    shader.uniforms.uRgOuter = { value: rg.outer };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRgPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRgPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_COMMON)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec2 km = vec2(vRgPos.x / 120.0, -vRgPos.z / 120.0);
  vec3 sat = rgSat(km);
  sat = pow(sat, vec3(0.70)) * vec3(1.10, 1.09, 1.04);
  diffuseColor.rgb = sat;
}`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
{
  vec3 hzc = vec3(${hazeColor.map((v) => v.toFixed(3)).join(', ')});
  float hd = length(vRgPos.xz - cameraPosition.xz);
  float hz = smoothstep(${haze[0].toFixed(1)}, ${haze[1].toFixed(1)}, hd);
  float rr = length(vRgPos.xz);
  float rimF = smoothstep(${rim[0].toFixed(1)}, ${rim[1].toFixed(1)}, rr);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, hzc, max(hz * 0.88, rimF));
}`);
  };
  mat.customProgramCacheKey = () => 'danubiaRealGround';
  return mat;
}

// Built flat ground inside the diamond (district plates, diamond top): blend real satellite land with the
// procedural paving so the plates read as ground rather than flat grey slabs. keep = how much of the
// original material stays (0 = pure satellite).
export function blendSatelliteInto(mat, rg, { keep = 0.35, tint = [1, 1, 1], key = '' } = {}) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prev) prev.call(mat, shader, renderer);
    shader.uniforms.uRgCore = { value: rg.core };
    shader.uniforms.uRgOuter = { value: rg.outer };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRgPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRgPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_COMMON)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec2 km = vec2(vRgPos.x / 120.0, -vRgPos.z / 120.0);
  vec3 sat = rgSat(km) * vec3(${tint.map((v) => v.toFixed(3)).join(', ')});
  float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  vec3 detail = diffuseColor.rgb / max(lum, 0.05);
  diffuseColor.rgb = mix(sat * mix(vec3(1.0), detail, 0.5), diffuseColor.rgb, ${keep.toFixed(3)});
  // near camera: metre-scale lawn grain so the ~10 m/px satellite does not read as a blurry smear
  float rgD = distance(vRgPos, cameraPosition);
  float rgNear = 1.0 - smoothstep(60.0, 520.0, rgD);
  vec2 gp = vRgPos.xz;
  float g1 = fract(sin(dot(floor(gp * 2.2), vec2(12.9898, 78.233))) * 43758.5453);
  float g2 = fract(sin(dot(floor(gp * 0.55), vec2(39.346, 11.135))) * 24634.6345);
  float g3 = fract(sin(dot(floor(gp * 0.09), vec2(27.17, 61.91))) * 15731.743);
  float grain = (g1 - 0.5) * 0.16 + (g2 - 0.5) * 0.12 + (g3 - 0.5) * 0.10;
  diffuseColor.rgb *= 1.0 + grain * rgNear;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.92, 1.04, 0.86), 0.25 * rgNear);
}`);
  };
  const pk = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
  mat.customProgramCacheKey = () => pk() + '|rgblend' + keep + key;
  mat.needsUpdate = true;
  return mat;
}

// Terrain mesh: radial grid, fine near the city, coarse toward the rim. Inside the diamond the terrain is
// flattened to the old plain level (-0.5) so every built platform keeps its height.
export function buildRealTerrainMesh(rg, material, { radiusUnits = 3700, segments = 256, rings = 150 } = {}) {
  const S = 120;
  const pos = [], uv = [], idx = [];
  const R0 = 11.3137, R1 = 13.6; // flatten inside diamond, blend to real relief by 13.6 km
  const heightAtKm = (kx, ky) => {
    const real = (rg.elevM(kx, ky) - RG_CENTRE_ELEV) * RG_UNITS_PER_M - 0.5;
    const d = Math.abs(kx) + Math.abs(ky);
    const t = THREE.MathUtils.smoothstep(d, R0, R1);
    return -0.5 * (1 - t) + real * t;
  };
  pos.push(0, heightAtKm(0, 0), 0); uv.push(0.5, 0.5);
  for (let r = 1; r <= rings; r++) {
    const f = r / rings;
    const rad = radiusUnits * Math.pow(f, 1.7);
    for (let s = 0; s < segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
      pos.push(x, heightAtKm(x / S, -z / S), z);
      uv.push(0.5 + x / (2 * radiusUnits), 0.5 - z / (2 * radiusUnits));
    }
  }
  for (let s = 0; s < segments; s++) idx.push(0, 1 + ((s + 1) % segments), 1 + s);
  for (let r = 1; r < rings; r++) {
    const a0 = 1 + (r - 1) * segments, b0 = 1 + r * segments;
    for (let s = 0; s < segments; s++) {
      const s1 = (s + 1) % segments;
      idx.push(a0 + s, a0 + s1, b0 + s);
      idx.push(a0 + s1, b0 + s1, b0 + s);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.name = 'danubia-real-terrain';
  m.receiveShadow = true;
  m.userData.heightAtKm = heightAtKm;
  return m;
}
