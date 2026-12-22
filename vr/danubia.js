import * as THREE from 'three';
import { createPbrLibrary, enablePbrShadows, createOrganicConiferGeometry, createOrganicBroadleafGeometry, createTreeMaterials } from './pbr-realism.js?v=real1';
import { loadDanubiaRealGround, makeRealGroundMaterial, buildRealTerrainMesh, blendSatelliteInto, RG_CENTRE_ELEV, RG_UNITS_PER_M } from './danubia-real-ground.js?v=rg1';
import { GeoBatch, BuildingBatch, trs, hipRoofGeo, gableRoofGeo, surfaceMaterial, facadeMaterial, roofMaterial, blobShadows, LIGHT_DETAIL, placeTreesLOD, placePhotoTrees, addMacroVariation, surfaceTexture } from './realism-round2.js?v=realpub2';

const S = 120; // 1 km = 120 Three.js units (16 × 16 km diamond half-diagonal ~1358 units)
const toX = (kx) => kx * S;
const toZ = (ky) => -ky * S;

function polyShape(pts) {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => {
    const px = toX(x), py = -toZ(y); // Shape in XY, rotated -PI/2 around X -> (px, 0, -py) = (toX(x), 0, toZ(y))
    if (i === 0) s.moveTo(px, py); else s.lineTo(px, py);
  });
  s.closePath();
  return s;
}

function extrudePoly(pts, depth, yBase, material) {
  const geo = new THREE.ExtrudeGeometry(polyShape(pts), { depth, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, material);
  m.position.y = yBase;
  return m;
}

// real ground: give extruded / box civic buildings metre-scaled facade UVs so the Baroque window texture shows
// leaf-card trees: 3 crossed alpha planes + a top plane from the photo tree atlas (Poly Haven, CC0).
// (placePhotoTrees' merged geometry keeps indexed 4-vertex planes, which draws scrambled shards, so build it non-indexed here.)
let _leafAtlas = null;
function makeLeafCardTrees(list, { height = 10.5, width = 8.2, planes = 3 } = {}) {
  if (!list.length) return null;
  const pos = [], uv = [], nor = [], tile = [];
  const quad = (pts, n) => { for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...pts[k]); nor.push(...n); uv.push([0, 0, 1, 0, 1, 1, 0, 1][k * 2], [0, 0, 1, 0, 1, 1, 0, 1][k * 2 + 1]); } };
  for (let i = 0; i < planes; i++) {
    const a = (i * Math.PI) / planes, c = Math.cos(a) * 0.5, s2 = Math.sin(a) * 0.5;
    for (const k of [0, 1, 2, 0, 2, 3]) { const P = [[-c, 0, s2], [c, 0, -s2], [c, 1, -s2], [-c, 1, s2]][k]; const nx = P[0], nz = P[2], ny = 0.9 + (P[1] - 0.55) * 0.8; const L = Math.hypot(nx, ny, nz) || 1; pos.push(...P); nor.push(nx / L, ny / L, nz / L); uv.push([0, 0, 1, 0, 1, 1, 0, 1][k * 2], [0, 0, 1, 0, 1, 1, 0, 1][k * 2 + 1]); }
    continue;
  }
  quad([[-0.42, 0.62, -0.42], [0.42, 0.62, -0.42], [0.42, 0.62, 0.42], [-0.42, 0.62, 0.42]], [0, 1, 0]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (!_leafAtlas) { _leafAtlas = new THREE.TextureLoader().load(new URL('./realism-assets/tree-atlas.webp', import.meta.url).href); _leafAtlas.colorSpace = THREE.SRGBColorSpace; _leafAtlas.anisotropy = 4; }
  const mat = new THREE.MeshStandardMaterial({ map: _leafAtlas, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.92, metalness: 0 });
  const tiles = [0, 2, 7, 0, 2, 7];
  const tilesArr = new Float32Array(list.length);
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const dm = new THREE.Object3D(), cc = new THREE.Color();
  const h2 = (x, y, s = 1) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453123; return n - Math.floor(n); };
  list.forEach((t, k) => {
    const s = t[3] || 1;
    tilesArr[k] = tiles[(k * 7 + Math.floor(Math.abs(t[0] * 3.1 + t[2] * 1.7))) % tiles.length];
    dm.position.set(t[0], t[1] - 0.15, t[2]);
    dm.rotation.set(0, h2(t[2], t[0], 9) * Math.PI, 0);
    dm.scale.set(width * s, height * s, width * s);
    dm.updateMatrix();
    mesh.setMatrixAt(k, dm.matrix);
    const tone = h2(t[0], t[2], 21);
    cc.setRGB(1.0 + tone * 0.22, 1.08 + tone * 0.2, 0.92 + tone * 0.18);
    mesh.setColorAt(k, cc);
  });
  geo.setAttribute('aTile', new THREE.InstancedBufferAttribute(tilesArr, 1));
  mat.onBeforeCompile = (shader) => {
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
  mat.onBeforeCompile_prev = mat.onBeforeCompile;
  { const prev = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { prev(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')); }; }
  mat.customProgramCacheKey = () => 'danLeafCard2';
  mesh.name = 'danubia-leaf-trees';
  return mesh;
}

function facadeUVs(geo, bayM = 3.4, floorM = 3.8, yOff = 0) {
  const pos = geo.attributes.position, nrm = geo.attributes.normal, uv = geo.attributes.uv;
  if (!uv || !nrm) return geo;
  for (let i = 0; i < pos.count; i++) {
    const nx = nrm.getX(i), ny = nrm.getY(i), nz = nrm.getZ(i);
    if (Math.abs(ny) > 0.6) continue;
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const along = Math.abs(nx) > Math.abs(nz) ? z : x;
    uv.setXY(i, along / bayM / 5, (y + yOff) / floorM / 3);
  }
  uv.needsUpdate = true;
  return geo;
}
// constant-width strip between a polygon edge and its mitred outward offset (canal / basin quays)
function offsetStrip(pts, w0, w1, y, material) {
  let area = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) area += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  const sgn = area > 0 ? 1 : -1; // CCW in km: outward is right of edge
  const P = pts.map(([kx, ky]) => [toX(kx), toZ(ky)]);
  const n = P.length;
  const off = (d) => P.map((p, i) => {
    const a = P[(i - 1 + n) % n], b = P[(i + 1) % n];
    const e1 = [p[0] - a[0], p[1] - a[1]], e2 = [b[0] - p[0], b[1] - p[1]];
    const l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1;
    // outward normals (right side for CCW in x,z? z is flipped, so use sign from shoelace in x,z)
    const n1 = [sgn * e1[1] / l1, -sgn * e1[0] / l1], n2 = [sgn * e2[1] / l2, -sgn * e2[0] / l2];
    let mx = n1[0] + n2[0], mz = n1[1] + n2[1];
    const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const cos = Math.max(0.35, mx * n1[0] + mz * n1[1]);
    return [p[0] + mx * d / cos, p[1] + mz * d / cos];
  });
  const A = off(w0), B = off(w1);
  const pos = [], uv = [];
  let run = 0;
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    const seg = Math.hypot(A[k][0] - A[i][0], A[k][1] - A[i][1]);
    const q = [[A[i], run, 0], [B[i], run, 1], [A[k], run + seg, 0], [B[i], run, 1], [B[k], run + seg, 1], [A[k], run + seg, 0]];
    for (const [p, u, v] of q) { pos.push(p[0], y, p[1]); uv.push(u, v * Math.abs(w1 - w0)); }
    run += seg;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.material.side = THREE.DoubleSide;
  return m;
}

function flatPoly(pts, yBase, material) {
  const geo = new THREE.ShapeGeometry(polyShape(pts));
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, material);
  m.position.y = yBase;
  return m;
}

function ribbonLine(pts, width, yBase, material) {
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const ax = toX(a[0]), az = toZ(a[1]);
    const bx = toX(b[0]), bz = toZ(b[1]);
    let dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len; dz /= len;
    const nx = -dz * width / 2, nz = dx * width / 2;
    const cx = toX(pts[i][0]), cz = toZ(pts[i][1]);
    pos.push(cx + nx, yBase, cz + nz, cx - nx, yBase, cz - nz);
    if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  { const uv = []; for (let v = 0; v < pos.length; v += 3) uv.push(pos[v], pos[v + 2]); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); }
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

function makeLabel(group, text, x, y, z, size = 1, bg = 'rgba(19,41,75,0.82)', fg = '#ffffff') {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const fs = 46;
  g.font = 'bold ' + fs + 'px system-ui, sans-serif';
  const w = g.measureText(text).width + 44;
  c.width = w; c.height = fs + 28;
  g.font = 'bold ' + fs + 'px system-ui, sans-serif';
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(0, 0, c.width, c.height, 16); g.fill();
  g.strokeStyle = '#C59B27'; g.lineWidth = 4; g.stroke();
  g.fillStyle = fg; g.textBaseline = 'middle';
  g.fillText(text, 22, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, fog: false, sizeAttenuation: false }));
  const h = 0.019 * size * (window.innerWidth < 700 ? 0.72 : 1);
  sp.scale.set(h * c.width / c.height, h, 1);
  sp.position.set(x, y, z);
  sp.userData.danLabel = text;
  group.add(sp);
  return sp;
}

export function makeVrPortal(targetWorld, title, subtitle, x, y, z, rotY = 0) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;

  const goldMat = new THREE.MeshLambertMaterial({ color: 0xc59b27 });
  const navyMat = new THREE.MeshLambertMaterial({ color: 0x13294b });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, side: THREE.DoubleSide });

  // Stone/Navy arch pillars
  for (const sx of [-2.3, 2.3]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.6, 0.55), navyMat);
    pillar.position.set(sx, 2.3, 0);
    grp.add(pillar);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.75), goldMat);
    cap.position.set(sx, 4.75, 0);
    grp.add(cap);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.6, 0.7), navyMat);
  lintel.position.set(0, 5.1, 0);
  grp.add(lintel);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.16, 0.78), goldMat);
  trim.position.set(0, 5.45, 0);
  grp.add(trim);

  // Shimmering portal pane
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.5), glowMat);
  pane.position.set(0, 2.35, 0);
  grp.add(pane);

  // Crisp sign board inside the portal arch
  const c = document.createElement('canvas');
  c.width = 768; c.height = 384;
  const g = c.getContext('2d');
  g.fillStyle = '#13294B';
  g.fillRect(0, 0, 768, 384);
  g.strokeStyle = '#C59B27';
  g.lineWidth = 14;
  g.strokeRect(12, 12, 744, 360);
  g.fillStyle = '#C59B27';
  g.font = 'bold 30px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('VR PORTAL · POINT & TRIGGER', 384, 74);
  g.fillStyle = '#FFFFFF';
  g.font = 'bold 56px Georgia, serif';
  g.fillText(title, 384, 178);
  g.fillStyle = '#E2E8F0';
  g.font = '32px system-ui, sans-serif';
  g.fillText(subtitle, 384, 250);
  g.fillStyle = '#38BDF8';
  g.font = 'bold 28px system-ui, sans-serif';
  g.fillText('▶ Switch Scene Inside VR', 384, 326);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 1.9),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  sign.position.set(0, 2.9, 0.06);
  grp.add(sign);

  // Invisible hit box for easy VR raycasting & desktop click
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 5.6, 1.4),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.set(0, 2.8, 0);
  hit.userData.portalTarget = targetWorld;
  hit.userData.portalPane = pane;
  grp.add(hit);

  return { group: grp, hitMesh: hit, pane };
}

function createDanubeAshlarTextures(mode = 'limestone') {
  const w = 512, h = 512;
  const cCol = document.createElement('canvas'); cCol.width = w; cCol.height = h;
  const cBmp = document.createElement('canvas'); cBmp.width = w; cBmp.height = h;
  const ctx = cCol.getContext('2d');
  const btx = cBmp.getContext('2d');

  // Mortar bed
  ctx.fillStyle = mode === 'granite' ? '#5c5852' : mode === 'paving' ? '#7a756c' : '#857d70';
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = '#383838';
  btx.fillRect(0, 0, w, h);

  let seed = mode === 'granite' ? 41 : mode === 'paving' ? 97 : 13;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  const rows = mode === 'paving' ? 12 : 8;
  const cols = mode === 'paving' ? 8 : 4;
  const rh = h / rows, cw = w / cols;
  const gap = mode === 'paving' ? 2.2 : 3.2;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const y = r * rh;
      const v = (rnd() - 0.5) * 18;
      // Subtle lower-course Danube river patina
      const pat = mode === 'limestone' ? (r / rows) * 8 : 0;
      let R, G, B;
      if (mode === 'granite') {
        R = Math.round(138 + v); G = Math.round(133 + v); B = Math.round(124 + v);
      } else if (mode === 'paving') {
        R = Math.round(196 + v * 0.8); G = Math.round(189 + v * 0.8); B = Math.round(176 + v * 0.8);
      } else {
        R = Math.round(212 + v - pat); G = Math.round(201 + v - pat); B = Math.round(178 + v - pat * 0.8);
      }
      ctx.fillStyle = 'rgb(' + R + ',' + G + ',' + B + ')';
      ctx.fillRect(x + gap, y + gap, cw - gap * 2, rh - gap * 2);

      // Subtle beveled dressed-stone highlight & shadow edge
      ctx.fillStyle = 'rgba(255,252,242,0.22)';
      ctx.fillRect(x + gap, y + gap, cw - gap * 2, 2.5);
      ctx.fillStyle = 'rgba(55,48,38,0.20)';
      ctx.fillRect(x + gap, y + rh - gap - 2.5, cw - gap * 2, 2.5);

      // Mineral grain speckles
      for (let g = 0; g < 14; g++) {
        const gx = x + gap + rnd() * (cw - gap * 2);
        const gy = y + gap + rnd() * (rh - gap * 2);
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(60,55,45,0.10)' : 'rgba(255,252,245,0.12)';
        ctx.fillRect(gx, gy, 2 + rnd() * 4, 1.5 + rnd() * 2.5);
      }

      // Bump map block face (brighter = raised ashlar block)
      const bv = Math.round(195 + (rnd() - 0.5) * 35);
      btx.fillStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')';
      btx.fillRect(x + gap + 1, y + gap + 1, cw - gap * 2 - 2, rh - gap * 2 - 2);
    }
  }

  const map = new THREE.CanvasTexture(cCol);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(cBmp);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function makeBatteredWall(len, h, baseT, topT, mat) {
  // Trapezoid cross-section extruded along wall length (genuine sloped Danube masonry)
  const sh = new THREE.Shape();
  sh.moveTo(-baseT / 2, 0);
  sh.lineTo(baseT / 2, 0);
  sh.lineTo(topT / 2, h);
  sh.lineTo(-topT / 2, h);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false });
  geo.translate(0, 0, -len / 2);
  const mesh = new THREE.Mesh(geo, mat);
  return mesh;
}

function makeArchedGateFacade(w, h, depth, archW, archH, mat, trimMat) {
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2, 0);
  sh.lineTo(w / 2, 0);
  sh.lineTo(w / 2, h);
  sh.lineTo(-w / 2, h);
  sh.closePath();
  const hole = new THREE.Path();
  const r = archW / 2;
  const springY = archH - r;
  hole.moveTo(-r, 0);
  hole.lineTo(-r, springY);
  hole.absarc(0, springY, r, Math.PI, 0, true);
  hole.lineTo(r, 0);
  hole.closePath();
  sh.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.16, bevelSegments: 2 });
  geo.translate(0, 0, -depth / 2);
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(geo, mat));

  // Carved stone voussoirs + projecting keystone around the semicircular arch
  const vCount = 9;
  for (let i = 0; i < vCount; i++) {
    const ang = Math.PI - (i + 0.5) * (Math.PI / vCount);
    const isKey = i === Math.floor(vCount / 2);
    const vw = isKey ? 1.05 : 0.78;
    const vh = isKey ? 1.65 : 1.15;
    const vMesh = new THREE.Mesh(new THREE.BoxGeometry(vw, vh, depth + (isKey ? 0.85 : 0.5)), trimMat);
    vMesh.position.set(Math.cos(ang) * (r + vh * 0.42), springY + Math.sin(ang) * (r + vh * 0.42), 0);
    vMesh.rotation.z = ang - Math.PI / 2;
    grp.add(vMesh);
  }
  return grp;
}

function addStoneBalustrade(parent, x0, z0, x1, z1, y, stoneMat, trimMat) {
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 1) return;
  const ang = Math.atan2(dx, dz);
  const g = new THREE.Group();
  g.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  g.rotation.y = ang;
  // Plinth & heavy coping rail
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, len), trimMat);
  plinth.position.y = 0.18;
  g.add(plinth);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, len), trimMat);
  rail.position.y = 1.42;
  g.add(rail);
  // Turned stone balusters
  const count = Math.max(2, Math.floor(len / 1.35));
  for (let i = 0; i <= count; i++) {
    const lz = -len / 2 + (len * i) / count;
    const isPier = i === 0 || i === count || i % 6 === 0;
    const bal = isPier
      ? new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.56, 0.72), trimMat)
      : new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.96, 8), stoneMat);
    bal.position.set(0, isPier ? 0.78 : 0.84, lz);
    g.add(bal);
  }
  parent.add(g);
}

function addBronzeLantern(parent, x, y, z, bronzeMat, glowMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 3.6, 8), bronzeMat);
  post.position.y = 1.8;
  g.add(post);
  const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.68, 6), glowMat);
  globe.position.y = 3.92;
  g.add(globe);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.42, 6), bronzeMat);
  cap.position.y = 4.45;
  g.add(cap);
  parent.add(g);
}

function buildDanubeBastion(group, waterMat, groundMeshes, realGround = false) {
  // The Danube Bastion — Monumental Central European / Danube ashlar stonework
  // Positioned along the Danube riverfront approach at km (4.65, 1.42) overlooking Federal Harbor & Naval Basin.
  const cx = toX(4.65), cz = toZ(1.42);
  const yBase = 6.0;
  const bastion = new THREE.Group();
  bastion.position.set(cx, yBase, cz);
  bastion.rotation.y = 0.28;

  const limTex = createDanubeAshlarTextures('limestone');
  limTex.map.repeat.set(5, 2.2); limTex.bumpMap.repeat.set(5, 2.2);
  const granTex = createDanubeAshlarTextures('granite');
  granTex.map.repeat.set(4, 1.6); granTex.bumpMap.repeat.set(4, 1.6);
  const pavTex = createDanubeAshlarTextures('paving');
  pavTex.map.repeat.set(8, 6); pavTex.bumpMap.repeat.set(8, 6);

  const ashlarMat = new THREE.MeshStandardMaterial({
    map: limTex.map, bumpMap: limTex.bumpMap, bumpScale: 0.35, roughness: 0.86, metalness: 0.04
  });
  const graniteBaseMat = new THREE.MeshStandardMaterial({
    map: granTex.map, bumpMap: granTex.bumpMap, bumpScale: 0.4, roughness: 0.88, metalness: 0.06
  });
  const pavingMat = new THREE.MeshStandardMaterial({
    map: pavTex.map, bumpMap: pavTex.bumpMap, bumpScale: 0.2, roughness: 0.84, metalness: 0.04
  });
  const trimStoneMat = new THREE.MeshStandardMaterial({ color: 0xe3dac7, roughness: 0.78, metalness: 0.04 });
  const slateCopperMat = new THREE.MeshStandardMaterial({ color: 0x3f5d57, roughness: 0.55, metalness: 0.25 }); // Central European patinated copper roof
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x2b2926, roughness: 0.42, metalness: 0.78 });
  const lanternGlow = new THREE.MeshBasicMaterial({ color: 0xffe29c });
  const goldAccent = new THREE.MeshStandardMaterial({ color: 0xc99a2e, roughness: 0.32, metalness: 0.72 });
  const lindenMat = new THREE.MeshLambertMaterial({ color: 0x3f6e3a });
  const cypressMat = new THREE.MeshLambertMaterial({ color: 0x2b5030 });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c4632 });

  // Riverfront basin water channel framing the granite embankment
  const waterBasin = new THREE.Mesh(new THREE.BoxGeometry(78, 0.8, 62), waterMat);
  waterBasin.position.set(2, -0.38, 0);
  bastion.add(waterBasin);

  // Rusticated granite waterline plinth & stepped river quay
  const lowerPlinth = new THREE.Mesh(new THREE.BoxGeometry(66, 2.0, 50), graniteBaseMat);
  lowerPlinth.position.set(0, 1.0, 0);
  bastion.add(lowerPlinth);
  groundMeshes.push(lowerPlinth);

  // Upper paved Danube Promenade Terrace
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(58, 0.5, 42), pavingMat);
  terrace.position.set(-1, 2.25, 0);
  bastion.add(terrace);
  groundMeshes.push(terrace);

  // Battered (sloped) coursed Danube limestone retaining walls (North, South, East riverfront, West entrance)
  const wallH = 8.4;
  // North battered wall
  const wallN = makeBatteredWall(56, wallH, 5.0, 3.2, ashlarMat);
  wallN.rotation.y = Math.PI / 2;
  wallN.position.set(-1, 2.0, -21);
  bastion.add(wallN);
  // Carved cornice / coping ledge along North wall
  const cornN = new THREE.Mesh(new THREE.BoxGeometry(57.2, 0.75, 4.1), trimStoneMat);
  cornN.position.set(-1, 2.0 + wallH + 0.35, -21);
  bastion.add(cornN);

  // South battered wall
  const wallS = makeBatteredWall(56, wallH, 5.0, 3.2, ashlarMat);
  wallS.rotation.y = Math.PI / 2;
  wallS.position.set(-1, 2.0, 21);
  bastion.add(wallS);
  const cornS = new THREE.Mesh(new THREE.BoxGeometry(57.2, 0.75, 4.1), trimStoneMat);
  cornS.position.set(-1, 2.0 + wallH + 0.35, 21);
  bastion.add(cornS);

  // East riverfront battered bastion walls flanking the Arched Riverfront Watergate
  for (const sz of [-13.5, 13.5]) {
    const wallESeg = makeBatteredWall(15, wallH + 0.6, 5.6, 3.6, ashlarMat);
    wallESeg.position.set(27.5, 2.0, sz);
    bastion.add(wallESeg);
    const cornE = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.8, 15.8), trimStoneMat);
    cornE.position.set(27.5, 2.0 + wallH + 0.95, sz);
    bastion.add(cornE);
  }

  // Dignified Arched Riverfront Watergate (East, facing the Danube & Federal Harbor)
  const watergate = makeArchedGateFacade(13.0, 11.4, 5.2, 6.8, 8.2, ashlarMat, trimStoneMat);
  watergate.rotation.y = Math.PI / 2;
  watergate.position.set(27.8, 2.0, 0);
  bastion.add(watergate);
  // Classical cornice & pediment over Watergate
  const wgCornice = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.9, 14.4), trimStoneMat);
  wgCornice.position.set(27.8, 13.7, 0);
  bastion.add(wgCornice);
  const wgCrest = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.45, 20), goldAccent);
  wgCrest.rotation.z = Math.PI / 2;
  wgCrest.position.set(30.6, 11.6, 0);
  bastion.add(wgCrest);

  // Wide Granite River Steps descending from the Watergate to the Danube water level
  for (let st = 0; st < 6; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.36, 12.6 + st * 0.6), graniteBaseMat);
    step.position.set(31.2 + st * 1.15, 2.0 - st * 0.34, 0);
    bastion.add(step);
  }

  // West Monumental Ceremonial Archway (facing Capitol Island & Grand Mall)
  for (const sz of [-13.5, 13.5]) {
    const wallWSeg = makeBatteredWall(15, wallH, 4.8, 3.2, ashlarMat);
    wallWSeg.position.set(-28.5, 2.0, sz);
    bastion.add(wallWSeg);
    const cornW = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.75, 15.8), trimStoneMat);
    cornW.position.set(-28.5, 2.0 + wallH + 0.35, sz);
    bastion.add(cornW);
  }
  const westGate = makeArchedGateFacade(13.0, 12.0, 5.4, 7.2, 8.6, ashlarMat, trimStoneMat);
  westGate.rotation.y = Math.PI / 2;
  westGate.position.set(-28.6, 2.0, 0);
  bastion.add(westGate);
  const westEntab = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.0, 14.6), trimStoneMat);
  westEntab.position.set(-28.6, 14.3, 0);
  bastion.add(westEntab);

  // Four Monumental Chamfered Granite Corner Bastions (Central European star-bastion piers)
  for (const [bx, bz] of [[28.5, -21.5], [28.5, 21.5], [-28.5, -21.5], [-28.5, 21.5]]) {
    const bBase = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.8, wallH + 1.2, 8), graniteBaseMat);
    bBase.position.set(bx, 2.0 + (wallH + 1.2) / 2, bz);
    bBase.rotation.y = Math.PI / 8;
    bastion.add(bBase);
    const bCornice = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 5.8, 0.85, 8), trimStoneMat);
    bCornice.position.set(bx, 2.0 + wallH + 1.55, bz);
    bCornice.rotation.y = Math.PI / 8;
    bastion.add(bCornice);
    const bDeck = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 0.35, 8), pavingMat);
    bDeck.position.set(bx, 2.0 + wallH + 2.05, bz);
    bDeck.rotation.y = Math.PI / 8;
    bastion.add(bDeck);
  }

  // Vaulted 7-Bay Central European Stone Loggia Arcade along North & South Inner Terraces
  for (const lz of [-15.2, 15.2]) {
    const loggiaBack = new THREE.Mesh(new THREE.BoxGeometry(36, 7.2, 1.2), ashlarMat);
    loggiaBack.position.set(-1, 5.8, lz + (lz < 0 ? -2.8 : 2.8));
    bastion.add(loggiaBack);
    const loggiaRoof = new THREE.Mesh(new THREE.BoxGeometry(38, 1.4, 7.6), slateCopperMat);
    loggiaRoof.position.set(-1, 10.2, lz);
    bastion.add(loggiaRoof);
    const loggiaEntab = new THREE.Mesh(new THREE.BoxGeometry(37.4, 0.8, 7.0), trimStoneMat);
    loggiaEntab.position.set(-1, 9.3, lz);
    bastion.add(loggiaEntab);
    for (let i = 0; i <= 7; i++) {
      const px = -18.5 + i * 5.0;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.8, 1.1), trimStoneMat);
      pier.position.set(px, 5.6, lz + (lz < 0 ? 2.6 : -2.6));
      bastion.add(pier);
    }
  }

  // Carved Stone Balustrades crowning the upper riverfront promenade & wall walks
  addStoneBalustrade(bastion, -22, -19.5, 22, -19.5, 2.0 + wallH + 0.72, ashlarMat, trimStoneMat);
  addStoneBalustrade(bastion, -22, 19.5, 22, 19.5, 2.0 + wallH + 0.72, ashlarMat, trimStoneMat);
  addStoneBalustrade(bastion, 26.2, -19.5, 26.2, -7.2, 2.0 + wallH + 1.32, ashlarMat, trimStoneMat);
  addStoneBalustrade(bastion, 26.2, 7.2, 26.2, 19.5, 2.0 + wallH + 1.32, ashlarMat, trimStoneMat);

  // Bronze / Wrought-Iron Riverfront Lanterns along terrace & river steps
  for (const [lx, ly, lz] of [
    [32.5, 2.0, -7.2], [32.5, 2.0, 7.2], [20, 2.5, -8.5], [20, 2.5, 8.5],
    [0, 2.5, -8.5], [0, 2.5, 8.5], [-20, 2.5, -8.5], [-20, 2.5, 8.5],
    [-33.5, 2.0, -6.5], [-33.5, 2.0, 6.5],
  ]) {
    addBronzeLantern(bastion, lx, ly, lz, bronzeMat, lanternGlow);
  }

  // Landscaped Linden & Cypress Promenade Terraces (stone planters + Central European trees)
  const planterLeaf = { linden: [], cypress: [] };
  for (const [tx, tz, isCypress] of [
    [-12, -9.8, false], [0, -9.8, false], [12, -9.8, false],
    [-12, 9.8, false], [0, 9.8, false], [12, 9.8, false],
    [22, -13, true], [22, 13, true], [-22, -13, true], [-22, 13, true],
  ]) {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 3.2), trimStoneMat);
    planter.position.set(tx, 2.85, tz);
    bastion.add(planter);
    if (realGround) {
      // final round: bastion planter trees use the same leaf-atlas cards as the rest of Danubia
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.2, 6), trunkMat);
      trunk.position.set(tx, 3.3 + 1.1, tz);
      bastion.add(trunk);
      planterLeaf[isCypress ? 'cypress' : 'linden'].push([tx, 3.3, tz, 1]);
      continue;
    }
    const tOrg = isCypress
      ? createOrganicConiferGeometry({ height: 7.4, radius: 1.45, tiers: 5, seed: tx + tz })
      : createOrganicBroadleafGeometry({ height: 6.4, radius: 2.4, seed: tx + tz });
    const trunk = new THREE.Mesh(tOrg.trunkGeo, trunkMat);
    trunk.position.set(tx, 3.3, tz);
    bastion.add(trunk);
    const cMat = isCypress ? cypressMat.clone() : lindenMat.clone();
    cMat.vertexColors = true;
    const canopy = new THREE.Mesh(tOrg.foliageGeo, cMat);
    canopy.position.set(tx, 3.3, tz);
    bastion.add(canopy);
  }
  if (planterLeaf.linden.length) { const m = makeLeafCardTrees(planterLeaf.linden, { height: 6.6, width: 5.2, planes: 4 }); m.name = 'danubia-leaf-trees-planters'; bastion.add(m); }
  if (planterLeaf.cypress.length) { const m = makeLeafCardTrees(planterLeaf.cypress, { height: 7.6, width: 3.0, planes: 4 }); m.name = 'danubia-leaf-trees-planters'; bastion.add(m); }

  // Ceremonial Stone Approach Promenade linking The Danube Bastion west-southwest to Capitol Island & Grand Mall
  const promX0 = cx - Math.cos(0.28) * 32, promZ0 = cz + Math.sin(0.28) * 32;
  const promX1 = toX(3.52), promZ1 = toZ(0.45);
  const promLen = Math.hypot(promX1 - promX0, promZ1 - promZ0);
  const promAng = Math.atan2(promX1 - promX0, promZ1 - promZ0);
  const prom = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.65, promLen), pavingMat);
  prom.position.set((promX0 + promX1) / 2, yBase + 0.35, (promZ0 + promZ1) / 2);
  prom.rotation.y = promAng;
  prom.userData.rgProm = true;
  group.add(prom);
  groundMeshes.push(prom);

  group.add(bastion);
  makeLabel(group, 'The Danube Bastion', cx, 26, cz, 0.95, 'rgba(30,45,70,0.90)');
}

export async function buildDanubia(waterMat, renderer) {
  const pbr = createPbrLibrary(renderer);
  waterMat = pbr.water;
  const danubeWaterMat = waterMat.clone();
  danubeWaterMat.uniforms = THREE.UniformsUtils.clone(waterMat.uniforms);
  danubeWaterMat.uniforms.uDeepColor.value.set(0x123a33);
  danubeWaterMat.uniforms.uShallowColor.value.set(0x1f5548);
  danubeWaterMat.onBeforeCompile = waterMat.onBeforeCompile;
  danubeWaterMat.uniforms.uTime = waterMat.uniforms.uTime;
  const geo = await (await fetch('danubia-geo.json?v=danubia1')).json();
  const group = new THREE.Group();
  const groundMeshes = [];

  // Materials — Navy, Antique Gold, Warm Limestone, Crimson, River Blue, Park Green
  const mOuter = new THREE.MeshStandardMaterial({ map: pbr.grassTerrainTex, normalMap: pbr.grassTerrainNrm, normalScale: new THREE.Vector2(0.4, 0.4), color: 0x8e9a72, roughness: 0.94 });
  addMacroVariation(mOuter, { macro: 0.42, macroScale: 0.0016, detail: surfaceTexture('forest'), detailScale: 0.004, detailMix: 0.35 });
  const mDiamond = new THREE.MeshStandardMaterial({ map: pbr.grassTerrainTex, normalMap: pbr.grassTerrainNrm, normalScale: new THREE.Vector2(0.45, 0.45), color: 0xa2ae8e, roughness: 0.92 });
  const mPlinth = pbr.cream;
  const mCapitol = pbr.marble;
  const mMall = pbr.grass;
  const mWetland = new THREE.MeshStandardMaterial({ map: pbr.grassTerrainTex, color: 0x5c7c68, roughness: 0.88 });
  const mPark = pbr.grass;
  const mWard = surfaceMaterial('street', { tile: 3.2, macro: 0.12, macroScale: 0.008, color: 0xcfc8ba });
  const mRoad = pbr.cobble;
  const mRail = pbr.wroughtIron;
  const mTram = pbr.gold;
  const mFloodwall = pbr.crimson;
  // Classical Baroque & Neoclassical Palace Materials (ZERO modern steel-and-glass towers)
  function createBaroqueFacadeMat(baseHex, trimHex, winHex) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
    // Coursed Danube limestone ashlar lines
    ctx.strokeStyle = 'rgba(120,108,88,0.22)'; ctx.lineWidth = 1.5;
    for (let y = 16; y < 256; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke(); }
    // Classical pilasters & entablature cornice
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, 0, 256, 18);
    ctx.fillRect(0, 122, 256, 10);
    ctx.fillRect(0, 240, 256, 16);
    // Tall arched classical Baroque windows (2 stories x 4 bays)
    for (let row = 0; row < 2; row++) {
      const wy = row === 0 ? 30 : 146;
      const wh = 76;
      for (let col = 0; col < 4; col++) {
        const wx = 16 + col * 60;
        // Stone surround
        ctx.fillStyle = trimHex;
        ctx.fillRect(wx - 4, wy + 12, 36, wh - 10);
        ctx.beginPath(); ctx.arc(wx + 14, wy + 14, 18, Math.PI, 0); ctx.fill();
        // Arched window pane
        ctx.fillStyle = winHex;
        ctx.fillRect(wx, wy + 14, 28, wh - 14);
        ctx.beginPath(); ctx.arc(wx + 14, wy + 14, 14, Math.PI, 0); ctx.fill();
        // Mullions
        ctx.strokeStyle = trimHex; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(wx + 14, wy + 2); ctx.lineTo(wx + 14, wy + wh); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(wx, wy + 40); ctx.lineTo(wx + 28, wy + 40); ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(0.08, 0.08);
    return new THREE.MeshLambertMaterial({ map: tex, color: 0xffffff });
  }
  const mMarble = pbr.marble;
  const mLimestoneBaroque = pbr.facadePalace;
  const mCreamPalace = pbr.facadeTownhouseCream;
  const mSlateMansard = pbr.roofSlate;
  const mCopperDome = pbr.roofCopper;
  const mNavy = pbr.navy;
  const mGold = pbr.gold;
  const mCrimson = new THREE.MeshLambertMaterial({ color: 0x9e1b32 });    // Ceremonial banners / accents
  const mSteel = new THREE.MeshLambertMaterial({ color: 0x475569 });      // Sector Locks L1/L2 & Pumps P1-P3 (hydraulic infra only)
  const mGranite = new THREE.MeshLambertMaterial({ color: 0x6b7280 });    // 64 Civic Granite Stones

  // Surrounding Pannonian plain backdrop
  const outerGeo = new THREE.PlaneGeometry(14000, 14000, 90, 90);
  {
    const pos = outerGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const d = Math.hypot(x, y);
      const edge = Math.min(1, Math.max(0, (d - 1500) / 1200));
      const hgt = (Math.sin(x * 0.0011) * Math.cos(y * 0.0009) + 0.6 * Math.sin(x * 0.0027 + y * 0.0019) + 0.35 * Math.cos(y * 0.0043 - x * 0.0013)) * 26 * edge;
      pos.setZ(i, hgt);
    }
    outerGeo.computeVertexNormals();
  }
  // distance haze: fade the far plain toward the sky colour so the horizon is not a hard dark band
  mOuter.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHzPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvHzPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHzPos;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n{ float hd = length(vHzPos.xz - cameraPosition.xz); float hz = smoothstep(1800.0, 9000.0, hd); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.62, 0.70, 0.78), hz * 0.85); }');
  };
  mOuter.customProgramCacheKey = () => 'danubiaHaze';
  const outerPlane = new THREE.Mesh(outerGeo, mOuter);
  outerPlane.rotation.x = -Math.PI / 2;
  outerPlane.position.y = -0.5;
  group.add(outerPlane);
  groundMeshes.push(outerPlane);

  // REAL GROUND: EOX Sentinel-2 cloudless satellite + AWS terrarium elevation (62 km across, real horizon)
  let realGround = null, terrainHeightKm = null;
  try {
    realGround = await loadDanubiaRealGround();
    const terrainMesh = buildRealTerrainMesh(realGround, makeRealGroundMaterial(realGround));
    terrainHeightKm = terrainMesh.userData.heightAtKm;
    group.add(terrainMesh);
    outerPlane.visible = false;
    groundMeshes.splice(groundMeshes.indexOf(outerPlane), 1);
    groundMeshes.push(terrainMesh);
    blendSatelliteInto(mDiamond, realGround, { keep: 0.22, key: 'diamond' });
    blendSatelliteInto(mWard, realGround, { keep: 0.45, key: 'ward' });
    blendSatelliteInto(mPark, realGround, { keep: 0.35, key: 'park' });
    // wide view: keep only the main landmark + corner labels when the camera is high above the city
    const WIDE_KEEP = /Tri-Border Obelisk|European Parliament|The Danube Bastion|Corner Stone/;
    group.userData.realGround = true;
  } catch (e) {
    console.warn('Danubia real ground unavailable, keeping plain ground', e);
  }

  // 1. District Diamond & Plinths
  for (const f of geo.plinth) {
    if (f.name.includes('Boundary (16 km') || f.name.includes('Boundary (10x10') || f.name.includes('Federal District Boundary')) {
      const m = extrudePoly(f.pts, 2.0, 0, mDiamond);
      group.add(m); groundMeshes.push(m);
    } else if (f.name.includes('Civic Plinth')) {
      const m = extrudePoly(f.pts, 4.0, 2.0, surfaceMaterial('paving', { tile: realGround ? 0.38 : 5.0, macro: 0.12, macroScale: 0.01, color: 0xd9d2c4 })); // rises to y=6; round 2: readable stone slabs
      group.add(m); groundMeshes.push(m);
    } else if (f.name.includes('Capitol Hill')) {
      const m = extrudePoly(f.pts, 3.0, 6.0, mCapitol); // rises to y=9
      group.add(m); groundMeshes.push(m);
    }
  }

  // 2. Districts & Four Garden Wards
  for (const f of geo.districts) {
    if (f.kind !== 'poly') continue;
    let mat = mWard, y = 2.15;
    if (f.name.includes('Grand European Mall')) { mat = mMall; y = 6.12; }
    else if (f.name.includes('Reserve') || f.name.includes('Agricultural')) { mat = mPark; y = 2.1; }
    else if (f.name.includes('Quarter') || f.name.includes('Financial') || f.name.includes('Innovation')) { mat = surfaceMaterial('paving', { tile: realGround ? 0.38 : 4.2, macro: 0.10, macroScale: 0.006 }); y = 6.08; if (realGround) blendSatelliteInto(mat, realGround, { keep: 0.5, tint: [0.86, 0.84, 0.78], key: 'quarter' }); }
    const m = flatPoly(f.pts, y, mat);
    group.add(m); groundMeshes.push(m);
  }

  // 3. Flood Defense & Real OSM Danube Channels
  for (const f of geo.flood) {
    if (f.kind === 'poly') {
      if (f.name.includes('Danube River') || f.name.includes('Bypass Channel')) {
        // real ground: Danube / bypass water in the dark green of the real reservoir, less sky glare from above
        const m = flatPoly(f.pts, 2.25, realGround ? danubeWaterMat : waterMat);
        group.add(m); groundMeshes.push(m);
      } else if (f.name.includes('Donauinsel')) {
        const m = extrudePoly(f.pts, 1.8, 2.1, mPark);
        group.add(m); groundMeshes.push(m);
      } else if (f.name.includes('Wetland')) {
        const m = flatPoly(f.pts, 2.2, mWetland);
        group.add(m); groundMeshes.push(m);
        const w = flatPoly(f.pts, 2.26, new THREE.MeshLambertMaterial({ color: 0x3a6e7c, transparent: true, opacity: 0.55 }));
        group.add(w);
      }
    } else if (f.kind === 'line') {
      if (f.name.includes('Old Danube') || f.name.includes('Mosoni-Duna')) {
        group.add(ribbonLine(f.pts, 16, 2.24, realGround ? danubeWaterMat : waterMat));
      } else if (f.name.includes('Floodwall')) {
        if (realGround) {
          // low ashlar flood wall instead of the tall crimson band
          const stoneWall = new THREE.MeshStandardMaterial({ color: 0xbdb39f, roughness: 0.9 });
          group.add(ribbonLine(f.pts, 2.2, 2.12, stoneWall));
          group.add(ribbonLine(f.pts, 2.2, 3.25, stoneWall));
        } else group.add(ribbonLine(f.pts, 4.5, 4.5, mFloodwall));
      } else if (f.name.includes('Discharge Main')) {
        group.add(ribbonLine(f.pts, 3.2, 3.0, mSteel));
      }
    } else if (f.kind === 'point') {
      const [kx, ky] = f.pts[0];
      const px = toX(kx), pz = toZ(ky);
      if (f.name.includes('Pump Station')) {
        const pBox = new THREE.Mesh(new THREE.BoxGeometry(14, 9, 10), mSteel);
        pBox.position.set(px, 6.5, pz);
        group.add(pBox);
        const pRoof = new THREE.Mesh(new THREE.BoxGeometry(15, 1.5, 11), mCrimson);
        pRoof.position.set(px, 11.5, pz);
        group.add(pRoof);
        const tag = f.name.match(/P\d/) ? f.name.match(/P\d/)[0] : 'Pump';
        makeLabel(group, 'Pump Station ' + tag, px, 20, pz, 0.72, 'rgba(158,27,50,0.85)');
        if (realGround) {
          // final round: pump house reads as a small stone building: pitched slate roof, door and windows
          const pr = new THREE.Mesh(gableRoofGeo(15.6, 11.6, 3.4, 0.6), roofMaterial(0x55595e));
          pr.position.set(px, 12.25, pz); pr.castShadow = true; group.add(pr);
          pBox.material = new THREE.MeshStandardMaterial({ color: 0xcfc3aa, roughness: 0.88 });
          const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.2, 0.3), new THREE.MeshLambertMaterial({ color: 0x2a211b }));
          door.position.set(px, 4.1, pz + 5.1); group.add(door);
          for (const wx of [-4.4, 4.4]) { const wn = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 0.3), new THREE.MeshLambertMaterial({ color: 0x1d2630 })); wn.position.set(px + wx, 7.2, pz + 5.1); group.add(wn); }
        }
      } else if (f.name.includes('Sluice Gate')) {
        const sGate = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 4), mSteel);
        sGate.position.set(px, 5.0, pz);
        group.add(sGate);
      } else if (f.name.includes('Weir') || f.name.includes('Telemetry')) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 12, 12), mNavy);
        tower.position.set(px, 8.0, pz);
        group.add(tower);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 8), mGold);
        cap.position.set(px, 15.0, pz);
        group.add(cap);
      }
    }
  }

  // 4. Internal Civic Waterways, Harbor, Naval Basin, Locks L1/L2 & 11 Named Bridges
  for (const f of geo.waterways) {
    if (f.kind === 'poly') {
      const y = (f.name.includes('Harbor') || f.name.includes('Naval') || f.name.includes('South Basin')) ? 2.35 : 6.18;
      const m = flatPoly(f.pts, y, realGround ? danubeWaterMat : waterMat);
      group.add(m); groundMeshes.push(m);
    } else if (f.kind === 'point' && f.name.includes('Lock')) {
      const [kx, ky] = f.pts[0];
      const px = toX(kx), pz = toZ(ky);
      const lockHouse = new THREE.Mesh(new THREE.BoxGeometry(18, 10, 12), mSteel);
      lockHouse.position.set(px, 7.0, pz);
      group.add(lockHouse);
      const gateArch = new THREE.Mesh(new THREE.TorusGeometry(8, 1.3, 8, 20, Math.PI), mGold);
      gateArch.position.set(px, 12.0, pz);
      group.add(gateArch);
      const id = f.name.includes('L1') ? 'Harbor Lock L1' : 'Naval Basin Lock L2';
      makeLabel(group, id, px, 24, pz, 0.82, 'rgba(19,41,75,0.88)');
      if (realGround) {
        // final round: lock-keeper house with a hipped tile roof, chimney and windows, so the lock reads as a building
        lockHouse.material = new THREE.MeshStandardMaterial({ color: 0xd9cdb4, roughness: 0.85 });
        const lr = new THREE.Mesh(hipRoofGeo(18, 12, 4.0, 0.7), roofMaterial(0x8a4632));
        lr.position.set(px, 12.0, pz); lr.castShadow = true; group.add(lr);
        const ch = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 1.4), new THREE.MeshLambertMaterial({ color: 0xb9a58a }));
        ch.position.set(px + 5.5, 15.2, pz); group.add(ch);
        for (const wx of [-5.5, -1.8, 1.8, 5.5]) { const wn = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 0.3), new THREE.MeshLambertMaterial({ color: 0x1d2630 })); wn.position.set(px + wx, 7.6, pz + 6.1); group.add(wn); }
      }
    } else if (f.kind === 'line' && f.name.includes('Bridge')) {
      const b = ribbonLine(f.pts, 8.5, 6.45, mMarble);
      group.add(b); groundMeshes.push(b);
    }
  }

  // 4b. REAL GROUND: natural shores — a sandy/reed bank and a stone lip around the basin lakes and wetlands,
  // plus a soft bank along the Danube and bypass channel, so the water no longer ends in a hard flat edge.
  if (realGround) {
    const shoreSand = new THREE.MeshStandardMaterial({ color: 0x8d8468, roughness: 0.95 });
    blendSatelliteInto(shoreSand, realGround, { keep: 0.3, tint: [0.95, 0.95, 0.88], key: 'shore' });
    const shoreReed = new THREE.MeshStandardMaterial({ color: 0x5f6b3c, roughness: 0.95 });
    const shoreStone = surfaceMaterial('paving', { tile: 0.38, macro: 0.1, macroScale: 0.01, color: 0xcfc6b2 });
    const closed = (pts) => [...pts, pts[0]];
    for (const f of geo.waterways) {
      if (f.kind !== 'poly') continue;
      const y = (f.name.includes('Harbor') || f.name.includes('Naval') || f.name.includes('South Basin')) ? 2.35 : 6.18;
      const civic = y > 5;
      const quayStone = surfaceMaterial('paving', { tile: 0.38, macro: 0.1, macroScale: 0.01, color: 0xcfc6b2 });
      quayStone.side = THREE.DoubleSide;
      // one constant-width quay strip offset from the bank, with mitred corners (no stair-stepped points into the grass)
      group.add(offsetStrip(f.pts, 0.0, civic ? 9.0 : 14.0, y + 0.05, civic ? quayStone : shoreSand));
      if (!civic) group.add(offsetStrip(f.pts, 14.0, 24.0, y - 0.02, shoreReed));
    }
    for (const f of geo.flood) {
      if (f.kind === 'poly' && f.name.includes('Wetland')) {
        group.add(ribbonLine(closed(f.pts), 22.0, 2.22, shoreReed));
        group.add(ribbonLine(closed(f.pts), 10.0, 2.25, shoreSand));
      }
      if (f.kind === 'poly' && (f.name.includes('Danube River') || f.name.includes('Bypass Channel'))) {
        group.add(ribbonLine(closed(f.pts), 18.0, 2.2, shoreReed));
      }
    }
  }

  // 5. Avenues, Ring Road, High-Speed Euro-Rail & Federal Tram Loop
  for (const f of geo.avenues) {
    if (f.kind !== 'line') continue;
    if (f.name.includes('Euro-Rail')) {
      group.add(ribbonLine(f.pts, 7.5, 6.26, mRail));
    } else if (f.name.includes('Tram')) {
      group.add(ribbonLine(f.pts, 4.0, 6.28, mTram));
    } else {
      group.add(ribbonLine(f.pts, 9.5, 6.22, mRoad));
    }
  }

  // 6. Monumental Classical Baroque & Neoclassical Civic Palaces (ZERO steel-and-glass towers)
  function polyBounds(pts) {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [kx, ky] of pts) {
      const x = toX(kx), z = toZ(ky);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    return { cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2, w: maxX - minX, d: maxZ - minZ };
  }

  function addMansardRoof(cx, cz, topY, w, d, roofH, mat) {
    const r = Math.min(w, d) * 0.46;
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 1.02, roofH, 4), mat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w / (r * 1.44), 1, d / (r * 1.44));
    roof.position.set(cx, topY + roofH / 2, cz);
    group.add(roof);
    // Gilded baroque roof cresting cornice
    const crest = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.7, d * 0.62), mGold);
    crest.position.set(cx, topY + roofH + 0.35, cz);
    group.add(crest);
  }

  function addClassicalPortico(cx, cz, baseY, h, spanW, cols, dirZ) {
    // Stepped limestone colonnade + gilded triangular pediment
    const colR = Math.max(0.55, spanW / (cols * 6.5));
    const colGeo = new THREE.CylinderGeometry(colR * 0.9, colR * 1.05, h * 0.86, 10);
    for (let i = 0; i < cols; i++) {
      const ox = -spanW / 2 + (cols > 1 ? (i / (cols - 1)) * spanW : 0);
      const col = new THREE.Mesh(colGeo, mMarble);
      col.position.set(cx + ox, baseY + h * 0.43, cz + dirZ);
      group.add(col);
    }
    const entab = new THREE.Mesh(new THREE.BoxGeometry(spanW + 3.0, 2.2, 4.2), mMarble);
    entab.position.set(cx, baseY + h * 0.92, cz + dirZ);
    group.add(entab);
    // Triangular pediment
    const ped = new THREE.Mesh(new THREE.ConeGeometry(spanW * 0.56, 4.2, 3), mGold);
    ped.rotation.y = Math.PI / 6;
    ped.scale.set(1.0, 1.0, 0.25);
    ped.position.set(cx, baseY + h + 1.8, cz + dirZ);
    group.add(ped);
  }

  function addCopperDomePavilion(cx, cz, topY, radius, drumH) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.95, radius * 1.05, drumH, 20), mMarble);
    drum.position.set(cx, topY + drumH / 2, cz);
    group.add(drum);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.98, 0.45, 8, 24), mGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(cx, topY + drumH, cz);
    group.add(ring);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.95, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), mCopperDome);
    dome.position.set(cx, topY + drumH, cz);
    group.add(dome);
    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.16, radius * 0.22, drumH * 0.65, 10), mGold);
    cupola.position.set(cx, topY + drumH + radius * 0.95 + drumH * 0.28, cz);
    group.add(cupola);
  }

  for (const f of geo.buildings) {
    if (f.kind !== 'poly') continue;
    const n = f.name;
    if (n.includes('Pentagon Defense Perimeter Moat')) { group.add(flatPoly(f.pts, 6.16, realGround ? danubeWaterMat : waterMat)); continue; }
    if (n.includes('Helipad')) { group.add(flatPoly(f.pts, 6.25, mSteel)); continue; }
    if (n.includes('Obelisk')) { continue; } // custom obelisk below
    if (n.includes('Forecourt')) { group.add(flatPoly(f.pts, 9.15, mMarble)); continue; }

    const b = polyBounds(f.pts);
    let h = 14, y = 6.0, mat = mLimestoneBaroque;

    if (n.includes('Parliament — Central Rotunda')) {
      h = 24; y = 9.0; mat = mLimestoneBaroque;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      // Colonnaded Capitol Drum + Patinated Copper Baroque Dome + Gilded Cupola
      const drumR = 16.5;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(drumR, drumR * 1.08, 14, 24), mMarble);
      drum.position.set(b.cx, y + h + 7, b.cz); group.add(drum);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 12.5, 8), mMarble);
        c.position.set(b.cx + Math.cos(a) * (drumR + 0.9), y + h + 6.5, b.cz + Math.sin(a) * (drumR + 0.9));
        group.add(c);
      }
      const dome = new THREE.Mesh(new THREE.SphereGeometry(drumR, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), mCopperDome);
      dome.position.set(b.cx, y + h + 14, b.cz); group.add(dome);
      const band = new THREE.Mesh(new THREE.TorusGeometry(drumR + 0.3, 0.7, 8, 28), mGold);
      band.rotation.x = Math.PI / 2; band.position.set(b.cx, y + h + 14, b.cz); group.add(band);
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.8, 10, 12), mGold);
      lantern.position.set(b.cx, y + h + 14 + drumR + 4, b.cz); group.add(lantern);
      continue;
    } else if (n.includes('Parliament')) {
      h = 15; y = 9.0; mat = mLimestoneBaroque;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      addMansardRoof(b.cx, b.cz, y + h, b.w * 0.92, b.d * 0.88, 5.0, mSlateMansard);
      continue;
    } else if (n.includes('Executive Palace')) {
      // Versailles-inspired Court of Honor + Ceremonial State Ballroom (White House State Ballroom tradition)
      h = 16; y = 6.0; mat = mLimestoneBaroque;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      addMansardRoof(b.cx, b.cz, y + h, b.w * 0.94, b.d * 0.88, 5.8, mSlateMansard);
      addCopperDomePavilion(b.cx, b.cz - b.d * 0.08, y + h + 5.2, 8.2, 5.5);
      addClassicalPortico(b.cx, b.cz, y, h, Math.min(28, b.w * 0.5), 8, b.d * 0.5 + 2.2);
      // East Wing Ceremonial State Ballroom pavilion with arched windows & gilded balustrade
      const br = new THREE.Mesh(new THREE.BoxGeometry(22, 13.5, 16), mCreamPalace);
      br.position.set(b.cx + b.w * 0.5 + 11, y + 6.75, b.cz);
      group.add(br);
      addMansardRoof(b.cx + b.w * 0.5 + 11, b.cz, y + 13.5, 22, 16, 4.2, mSlateMansard);
      addClassicalPortico(b.cx + b.w * 0.5 + 11, b.cz, y, 13.5, 14, 6, 9.2);
      continue;
    } else if (n.includes('Supreme Court — Main')) {
      h = 15; y = 6.0; mat = mLimestoneBaroque;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      addMansardRoof(b.cx, b.cz, y + h, b.w * 0.92, b.d * 0.88, 4.5, mSlateMansard);
      addClassicalPortico(b.cx, b.cz, y, h, Math.min(26, b.w * 0.6), 8, -b.d * 0.5 - 2.2);
      continue;
    } else if (n.includes('Supreme Court')) {
      h = 13; y = 6.0; mat = mCreamPalace;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      addMansardRoof(b.cx, b.cz, y + h, b.w * 0.9, b.d * 0.9, 3.8, mSlateMansard);
      continue;
    } else if (n.includes('Pentagon HQ')) {
      h = 17; y = 6.0; mat = mCreamPalace;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      const rim = ribbonLine([...f.pts, f.pts[0]], 3.2, y + h + 0.6, mGold);
      group.add(rim);
      if (realGround) {
        // final round: roof detail — slate mansard ring inside the gold parapet, inner courtyard with a lawn and a central pavilion
        const cxk = f.pts.reduce((t, q) => t + q[0], 0) / f.pts.length, cyk = f.pts.reduce((t, q) => t + q[1], 0) / f.pts.length;
        const shrink = (k) => f.pts.map(([a, bq]) => [cxk + (a - cxk) * k, cyk + (bq - cyk) * k]);
        // (a solid mansard here covered the courtyard, so the roof stays flat: slate deck, lawn courtyard, pavilion)
        const deck = flatPoly(f.pts, y + h + 0.06, mSlateMansard);
        group.add(deck);
        const court = flatPoly(shrink(0.46), y + h + 0.12, pbr.grass);
        group.add(court);
        const courtRim = ribbonLine([...shrink(0.47), shrink(0.47)[0]], 2.2, y + h + 0.5, mMarble);
        group.add(courtRim);
        const pav = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.6, 4.2, 8), mCreamPalace);
        pav.position.set(b.cx, y + h + 2.2, b.cz); pav.castShadow = true; group.add(pav);
        const pavRoof = new THREE.Mesh(new THREE.ConeGeometry(6.4, 3.6, 8), mCopperDome);
        pavRoof.position.set(b.cx, y + h + 6.1, b.cz); group.add(pavRoof);
      }
      continue;
    } else if (n.includes('Euro-Rail Terminal')) {
      // Beaux-Arts & Classical Baroque Limestone Rail Palace with vaulted copper-and-stone barrel roof (ZERO glass box)
      h = 16; y = 6.0; mat = mLimestoneBaroque;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      const vault = new THREE.Mesh(new THREE.CylinderGeometry(b.d * 0.44, b.d * 0.44, b.w * 0.92, 18, 1, false, 0, Math.PI), mCopperDome);
      vault.rotation.z = Math.PI / 2;
      vault.rotation.x = Math.PI / 2;
      vault.position.set(b.cx, y + h, b.cz);
      group.add(vault);
      addClassicalPortico(b.cx, b.cz, y, h, 30, 8, b.d * 0.5 + 2.4);
      continue;
    } else if (n.includes('European Central Bank')) {
      // ECB Twin Classical Baroque Palaces (NO modern glass towers — limestone + slate mansard + copper dome)
      h = 22; y = 6.0; mat = mLimestoneBaroque;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      addMansardRoof(b.cx, b.cz, y + h, b.w * 0.92, b.d * 0.92, 5.5, mSlateMansard);
      addCopperDomePavilion(b.cx, b.cz, y + h + 5.0, Math.min(b.w, b.d) * 0.34, 5.2);
      addClassicalPortico(b.cx, b.cz, y, h, Math.min(18, b.w * 0.65), 6, -b.d * 0.5 - 2.0);
      continue;
    } else if (n.includes('Federal Mint')) {
      h = 15; y = 6.0; mat = mCreamPalace;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      addMansardRoof(b.cx, b.cz, y + h, b.w * 0.9, b.d * 0.9, 4.4, mSlateMansard);
      addClassicalPortico(b.cx, b.cz, y, h, 16, 6, -b.d * 0.5 - 2.0);
      continue;
    } else if (n.includes('Diplomatic Rotunda')) {
      h = 14; y = 6.0; mat = mLimestoneBaroque;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      addCopperDomePavilion(b.cx, b.cz, y + h, Math.min(b.w, b.d) * 0.4, 5.0);
      continue;
    } else if (n.includes('Embassy Pavilion')) {
      h = 11.5; y = 6.0; mat = mCreamPalace;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      addMansardRoof(b.cx, b.cz, y + h, b.w * 0.9, b.d * 0.9, 3.6, mSlateMansard);
      continue;
    } else if (n.includes('Royal Opera')) {
      // Palais Garnier / Vienna Staatsoper Baroque Limestone & Copper-Domed Opera Palace
      h = 17; y = 6.0; mat = mLimestoneBaroque;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      addMansardRoof(b.cx, b.cz, y + h, b.w * 0.88, b.d * 0.86, 4.8, mSlateMansard);
      addCopperDomePavilion(b.cx, b.cz, y + h + 4.4, 9.5, 5.5);
      addClassicalPortico(b.cx, b.cz, y, h, 24, 8, -b.d * 0.5 - 2.0);
      continue;
    } else if (n.includes('Library of Europe')) {
      // Classical Limestone Circular Pantheon-style Knowledge Rotunda (ZERO glass box)
      h = 16; y = 6.0; mat = mLimestoneBaroque;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      addCopperDomePavilion(b.cx, b.cz, y + h, Math.min(b.w, b.d) * 0.42, 4.8);
      continue;
    } else if (n.includes('Federal University')) {
      h = 13.5; y = 6.0; mat = mCreamPalace;
      { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
      addMansardRoof(b.cx, b.cz, y + h, b.w * 0.92, b.d * 0.92, 4.2, mSlateMansard);
      addCopperDomePavilion(b.cx, b.cz, y + h + 3.8, 7.0, 4.5);
      continue;
    }

    { const bm = extrudePoly(f.pts, h, y, mat); if (realGround) facadeUVs(bm.geometry, 3.4, 3.8, y); bm.castShadow = true; group.add(bm); }
  }

  // Signature Architectural Landmarks
  // A. Tri-Border Obelisk at (0, 0)
  {
    const base = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 14), mMarble);
    base.position.set(0, 8.5, 0); group.add(base);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 4.2, 54, 4), mMarble);
    shaft.rotation.y = Math.PI / 4;
    shaft.position.set(0, 38, 0); group.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(2.0, 6.5, 4), mGold);
    tip.rotation.y = Math.PI / 4;
    tip.position.set(0, 68.2, 0); group.add(tip);
    makeLabel(group, 'Tri-Border Obelisk (48.0067° N, 17.1605° E)', 0, 78, 0, 1.05);
  }

  // B. European Parliament Label
  makeLabel(group, 'European Parliament (Capitol Island)', toX(2.85), 76, toZ(0.0), 1.0);

  // C. Labels for major federal landmarks
  makeLabel(group, 'Executive Palace & State Ballroom', toX(0), 38, toZ(1.58), 0.85);
  makeLabel(group, 'European Supreme Court', toX(0), 34, toZ(-1.55), 0.85);
  makeLabel(group, 'European Defense HQ (Pentagon)', toX(3.35), 36, toZ(2.25), 0.88);
  makeLabel(group, 'Central Euro-Rail Palace (12-Track)', toX(0), 40, toZ(3.7), 0.9);
  makeLabel(group, 'Financial Quarter · ECB Twin Palaces', toX(-2.97), 50, toZ(-1.45), 0.85);
  makeLabel(group, 'Embassy Row · Diplomatic Rotunda', toX(-3.1), 34, toZ(1.65), 0.82);
  makeLabel(group, 'Cultural Quarter · Opera · Library · University', toX(2.85), 36, toZ(-1.75), 0.82);
  makeLabel(group, 'Danube Federal Harbor', toX(7.28), 26, toZ(1.38), 0.85, 'rgba(20,60,110,0.85)');
  makeLabel(group, 'Eastern Retention Wetlands (S1–S4)', toX(7.0), 24, toZ(-0.9), 0.8, 'rgba(30,90,60,0.85)');
  makeLabel(group, 'Donauinsel Flood-Relief Bypass', toX(4.8), 26, toZ(5.2), 0.82, 'rgba(20,60,110,0.85)');


  // 6B. ADMINISTRATIVE PALACE (FEDERAL CHANCELLERY) & IMPERIAL DANUBIA BEEF-UP
  {
    const mTrim = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.60, metalness: 0.06 });
    if (realGround) {
      // warm limestone with Baroque windows for the palace wings, pavilions and triumphal gates
      mTrim.map = mLimestoneBaroque.map; mTrim.normalMap = mLimestoneBaroque.normalMap || null; mTrim.color.set(0xf1e6cf); mTrim.needsUpdate = true; mTrim.userData.rgTrim = true;
    }
    const mAdminSlate = new THREE.MeshStandardMaterial({ color: 0x2c3d52, roughness: 0.58, metalness: 0.18 });
    const mAdminCopper = new THREE.MeshStandardMaterial({ color: 0x4c907c, roughness: 0.40, metalness: 0.38 });
    const mAdminGold = new THREE.MeshStandardMaterial({ color: 0xd4aa37, roughness: 0.25, metalness: 0.82 });
    const mAdminPlaza = new THREE.MeshStandardMaterial({ color: 0xdcd3c2, roughness: 0.82, metalness: 0.03 });
    const mAdminHedge = new THREE.MeshStandardMaterial({ color: 0x2a542d, roughness: 0.88, metalness: 0.02 });
    const mAdminArch = new THREE.MeshStandardMaterial({ color: 0x1e2c3d, roughness: 0.4, metalness: 0.2 });

    const ax = toX(-2.12), az = toZ(0), ay = 6.12;
    const ap = new THREE.Group();
    ap.name = 'danubia-administrative-palace';
    ap.position.set(ax, ay, az);

    const box = (w, h, d, x, y, z, mat, isGround = false) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = !isGround;
      m.receiveShadow = true;
      ap.add(m);
      if (isGround) groundMeshes.push(m);
      return m;
    };

    // Elevated Civic Plaza & Formal Parterre Forecourt
    box(92, 0.7, 102, 0, 0.35, 0, mAdminPlaza, true);
    box(86, 0.45, 96, 0, 0.90, 0, mTrim, true);
    // Parterre hedges flanking the Cour d'Honneur
    box(28, 1.4, 4.5, 16, 1.8, -32, mAdminHedge);
    box(28, 1.4, 4.5, 16, 1.8,  32, mAdminHedge);
    // Central Cour d'Honneur Monumental Fountain
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.8, 1.2, 20), mTrim);
    fBase.position.set(14, 1.7, 0); ap.add(fBase);
    const fPool = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.4, 0.35, 20), waterMat);
    fPool.position.set(14, 2.25, 0); ap.add(fPool);
    const fSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, 5.5, 12), mTrim);
    fSpire.position.set(14, 4.8, 0); ap.add(fSpire);

    // Main West Chancellery Corps de Logis (3-story Classical Baroque)
    box(24, 18.5, 76, -24, 10.35, 0, mCreamPalace);
    const mainRoof = new THREE.Mesh(new THREE.CylinderGeometry(11, 17, 77, 4), mAdminSlate);
    mainRoof.rotation.x = Math.PI / 2; mainRoof.rotation.y = Math.PI / 4;
    mainRoof.scale.set(1.0, 1.0, 0.36); mainRoof.position.set(-24, 22.8, 0); ap.add(mainRoof);

    // Grand East-Facing Corinthian Portico & Pediment
    for (let i = 0; i < 8; i++) {
      const cz = -16 + (i / 7) * 32;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 17.5, 12), mTrim);
      col.position.set(-10.5, 9.8, cz); ap.add(col);
    }
    box(5.5, 2.4, 36, -10.5, 19.6, 0, mTrim);
    const ped = new THREE.Mesh(new THREE.ConeGeometry(16, 6.2, 3), mTrim);
    ped.rotation.z = -Math.PI / 2; ped.rotation.x = Math.PI / 6;
    ped.scale.set(0.35, 1.25, 1.0); ped.position.set(-10.5, 22.8, 0); ap.add(ped);

    // North & South Administrative Wings enclosing the Courtyard
    box(46, 15.0, 18, 4, 8.6, -34, mCreamPalace);
    box(46, 15.0, 18, 4, 8.6,  34, mCreamPalace);
    // Wing Mansard Roofs & Corner Pavilions
    for (const wz of [-34, 34]) {
      box(47, 3.6, 18.6, 4, 17.9, wz, mAdminSlate);
      box(20, 17.5, 20, 26, 9.85, wz, mCreamPalace);
      const cDome = new THREE.Mesh(new THREE.SphereGeometry(6.8, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), mAdminCopper);
      cDome.position.set(26, 18.8, wz); ap.add(cDome);
    }

    // East Ceremonial Screen Colonnade & Triumphal Entrance Gate facing Tri-Border Basin
    for (let i = 0; i < 10; i++) {
      const cz = -24 + (i / 9) * 48;
      if (Math.abs(cz) < 6) continue;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 11.5, 10), mTrim);
      col.position.set(36, 6.8, cz); ap.add(col);
    }
    box(4.2, 2.2, 54, 36, 13.4, 0, mTrim);
    box(7.0, 14.5, 14, 36, 8.3, 0, mTrim);
    box(7.6, 9.5, 7.5, 36, 5.8, 0, mAdminArch);
    box(5.0, 2.2, 9.5, 36, 16.4, 0, mAdminGold);

    // Central Octagonal Imperial Copper Dome & Four-Faced Clocktower Pavilion
    box(16, 10.5, 16, -24, 24.5, 0, mTrim);
    for (const [cx, cz, rw, rd] of [[-15.8, 0, 0.4, 4.2], [-32.2, 0, 0.4, 4.2], [-24, 8.2, 4.2, 0.4], [-24, -8.2, 4.2, 0.4]]) {
      box(rw, 4.2, rd, cx, 25.2, cz, mAdminGold);
    }
    const aDrum = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.2, 6.2, 16), mTrim);
    aDrum.position.set(-24, 32.8, 0); ap.add(aDrum);
    const aCup = new THREE.Mesh(new THREE.SphereGeometry(8.8, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mAdminCopper);
    aCup.scale.set(1, 1.25, 1); aCup.position.set(-24, 35.8, 0); ap.add(aCup);
    const aSpire = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6.8, 8), mAdminGold);
    aSpire.position.set(-24, 49.5, 0); ap.add(aSpire);

    group.add(ap);
    makeLabel(group, 'Administrative Palace · Federal Chancellery', ax, 64, az, 1.0, 'rgba(19,41,75,0.94)', '#f5d77a');

    // ---- IMPERIAL DANUBIA BEEF-UP: TRIUMPHAL ARCHES, GRAND MALL COLONNADES & DENSE BAROQUE PALAZZI ----
    function addTriumphalArch(x, y, z, rotY) {
      const ag = new THREE.Group();
      ag.position.set(x, y, z);
      ag.rotation.y = rotY;
      const body = new THREE.Mesh(new THREE.BoxGeometry(28, 22, 9.5), mTrim);
      body.position.y = 11; ag.add(body);
      const attic = new THREE.Mesh(new THREE.BoxGeometry(29.5, 4.2, 10.5), mTrim);
      attic.position.y = 24; ag.add(attic);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(8, 3.2, 4.5), mAdminGold);
      crest.position.y = 27.6; ag.add(crest);
      const arch = new THREE.Mesh(new THREE.BoxGeometry(10.5, 14.5, 10.5), mAdminArch);
      arch.position.y = 7.25; ag.add(arch);
      group.add(ag);
    }
    // 4 Imperial Triumphal Gateways framing the Grand Mall & Meridian Axes
    addTriumphalArch(toX(-1.66), 6.1, toZ(0), Math.PI / 2);      // West Administrative Gate
    addTriumphalArch(toX(1.78),  6.1, toZ(0), Math.PI / 2);      // East Capitol Approach Arch
    addTriumphalArch(toX(0),     6.1, toZ(1.08), 0);             // North Executive Meridian Arch
    addTriumphalArch(toX(0),     6.1, toZ(-1.08), 0);            // South Judicial Meridian Arch

    // Grand European Mall Double-Row Classical Colonnades lining the Tri-Border Reflecting Basin
    const mallColGeo = new THREE.CylinderGeometry(0.62, 0.72, 10.5, 8);
    const mallCols = [];
    for (let kx = -1.48; kx <= 1.48; kx += 0.16) {
      if (Math.abs(kx) < 0.22) continue;
      for (const kz of [-0.24, 0.24]) mallCols.push([toX(kx), 11.4, toZ(kz)]);
    }
    const imMallCol = new THREE.InstancedMesh(mallColGeo, mTrim, mallCols.length);
    const mm = new THREE.Matrix4();
    mallCols.forEach(([x, y, z], i) => { mm.makeTranslation(x, y, z); imMallCol.setMatrixAt(i, mm); });
    group.add(imMallCol);
    // Continuous entablature beams over the Mall colonnades
    const mMallStone = surfaceMaterial('paving', { tile: realGround ? 0.38 : 2.4, macro: 0.08, macroScale: 0.02, color: 0xd8cfbc });
    for (const side of [-1, 1]) {
      for (const seg of [[-0.85, 1.28], [0.85, 1.28]]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(seg[1] * S, 1.6, 3.2), mMallStone);
        const lip = new THREE.Mesh(new THREE.BoxGeometry(seg[1] * S, 0.45, 3.9), mMallStone);
        lip.position.set(toX(seg[0]), 18.2, toZ(side * 0.24));
        lip.castShadow = true;
        group.add(lip);
        const base = new THREE.Mesh(new THREE.BoxGeometry(seg[1] * S, 0.4, 3.7), mMallStone);
        base.position.set(toX(seg[0]), 16.25, toZ(side * 0.24));
        group.add(base);
        beam.position.set(toX(seg[0]), 17.2, toZ(side * 0.24));
        group.add(beam);
      }
    }

    // Danube Federal Harbor Imperial Gateway Columns (Rostral Columns)
    for (const hz of [1.18, 1.58]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.3, 28, 12), mTrim);
      col.position.set(toX(6.58), 20, toZ(hz)); group.add(col);
      const top = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 10), mAdminGold);
      top.position.set(toX(6.58), 35.2, toZ(hz)); group.add(top);
    }

    // Dense Classical Baroque Imperial Urban Palazzi filling out the Civic Plinth Quarters
    const urbanZones = [
      [-1.35,  1.25], [ 1.35,  1.25], [-1.35, -1.25], [ 1.35, -1.25],
      [-2.10,  1.45], [-2.10, -1.45], [ 1.55,  2.25], [-1.55,  2.25],
      [-1.55, -2.25], [ 1.55, -2.25], [-3.85,  0.55], [-3.85, -0.55],
      [ 4.10, -0.65], [ 4.10,  0.65]
    ];
    const palBlocks = [];
    let uSeed = 1731;
    const uRnd = () => { uSeed = (uSeed * 16807) % 2147483647; return (uSeed - 1) / 2147483646; };
    for (const [ux, uy] of urbanZones) {
      for (let i = 0; i < 12; i++) {
        const px = ux + (uRnd() - 0.5) * 0.92;
        const py = uy + (uRnd() - 0.5) * 0.78;
        if (Math.hypot(px - (-2.12), py) < 0.55) continue;
        if (Math.abs(py) < 0.34 && Math.abs(px) < 1.85) continue;
        palBlocks.push([toX(px), 6.1, toZ(py), (Math.floor(uRnd() * 4) * Math.PI) / 2, 14 + uRnd() * 14, 10 + uRnd() * 9]);
      }
    }
    const pGeo = new THREE.BoxGeometry(1, 1, 1); pGeo.translate(0, 0.5, 0);
    const imPal = new THREE.InstancedMesh(pGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), palBlocks.length);
    const prGeo = new THREE.CylinderGeometry(0.42, 0.70, 1, 4); prGeo.rotateY(Math.PI / 4); prGeo.translate(0, 0.5, 0);
    const imPalR = new THREE.InstancedMesh(prGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), palBlocks.length);
    const m4p = new THREE.Matrix4(), qp = new THREE.Quaternion(), sp = new THREE.Vector3(), pp = new THREE.Vector3(), upV = new THREE.Vector3(0, 1, 0), colp = new THREE.Color();
    const wPal = [0xede1c7, 0xe4d1ae, 0xf2eadb, 0xded0b8];
    const rPal = [0x2c3d52, 0x3b4d61, 0x4c907c, 0x8d4a36];
    palBlocks.forEach((b, i) => {
      qp.setFromAxisAngle(upV, b[3]);
      sp.set(b[4], b[5], b[4] * 0.78);
      pp.set(b[0], b[1], b[2]);
      m4p.compose(pp, qp, sp); imPal.setMatrixAt(i, m4p);
      colp.setHex(wPal[i % wPal.length]); imPal.setColorAt(i, colp);
      sp.set(b[4] * 1.04, 3.6, b[4] * 0.82);
      pp.set(b[0], b[1] + b[5], b[2]);
      m4p.compose(pp, qp, sp); imPalR.setMatrixAt(i, m4p);
      colp.setHex(rPal[i % rPal.length]); imPalR.setColorAt(i, colp);
    });
    imPal.visible = false; imPalR.visible = false; // round 2: replaced by the street-grid Baroque blocks below (kept, not deleted)
    group.add(imPal, imPalR);
  }

  // 7. The Danube Bastion — Monumental Central European Danube Ashlar Stonework
  buildDanubeBastion(group, waterMat, groundMeshes, !!realGround);

  // 8. Instanced Garden Ward European Perimeter Blocks (4 wards, fast single draw call)
  {
    const blocks = [];
    const wardCenters = [
      [-1.4, 5.8], [1.4, 5.8], [-6.2, 0.8], [-6.2, -0.8],
      [-1.4, -5.8], [1.4, -5.8], [5.2, -1.8]
    ];
    let seed = 1;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (const [wx, wy] of wardCenters) {
      for (let i = 0; i < 28; i++) {
        const bx = wx + (rnd() - 0.5) * 2.4;
        const by = wy + (rnd() - 0.5) * 1.9;
        if (Math.abs(bx) + Math.abs(by) > 10.6) continue;
        blocks.push([toX(bx), 2.1, toZ(by), rnd() * Math.PI, 8 + rnd() * 10, 5 + rnd() * 7]);
      }
    }
    const bGeo = new THREE.BoxGeometry(1, 1, 1);
    bGeo.translate(0, 0.5, 0);
    const im = new THREE.InstancedMesh(bGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), blocks.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const palette = [0xe8dfd0, 0xdccbb3, 0xe4d5c3, 0xd5cfc2, 0xcabca6];
    blocks.forEach((b, i) => {
      q.setFromAxisAngle(up, b[3]);
      s.set(b[4], b[5], b[4] * 0.72);
      p.set(b[0], b[1], b[2]);
      m4.compose(p, q, s);
      im.setMatrixAt(i, m4);
      col.setHex(palette[i % palette.length]);
      im.setColorAt(i, col);
    });
    im.visible = false; // round 2: replaced by street-grid blocks (kept, not deleted)
    group.add(im);
    // Classical European pitched mansard roofs on all Garden Ward perimeter blocks
    const rGeo = new THREE.CylinderGeometry(0.45, 0.72, 1, 4);
    rGeo.rotateY(Math.PI / 4);
    rGeo.translate(0, 0.5, 0);
    const imR = new THREE.InstancedMesh(rGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), blocks.length);
    const roofPal = [0x334155, 0x3f4e63, 0x4b5c70, 0x7c4333, 0x3b495c];
    blocks.forEach((b, i) => {
      q.setFromAxisAngle(up, b[3]);
      s.set(b[4] * 1.02, Math.max(2.2, b[5] * 0.34), b[4] * 0.74);
      p.set(b[0], b[1] + b[5], b[2]);
      m4.compose(p, q, s);
      imR.setMatrixAt(i, m4);
      col.setHex(roofPal[i % roofPal.length]);
      imR.setColorAt(i, col);
    });
    imR.visible = false;
    group.add(imR);
  }

  // 9. Sixty-Four Strictly Civic Quadrilingual 1-km Granite Boundary Markers (16x16 km = 256 km², 64 km perimeter)
  {
    const R = 11.3137; // 16.000 / sqrt(2) km
    const corners = [[0, R], [R, 0], [0, -R], [-R, 0]];
    const edgeNames = ['NE', 'SE', 'SW', 'NW'];
    const cornerLabels = ['NORTH CORNER', 'EAST CORNER', 'SOUTH CORNER', 'WEST CORNER'];
    const stateNames = ['SLOWAKEI', 'UNGARN', 'UNGARN / ÖSTERREICH', 'ÖSTERREICH'];

    function makeStoneFaceMat(langTag, line1, line2) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 384;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#cfc9bc'; ctx.fillRect(0, 0, 256, 384);
      ctx.strokeStyle = '#7e776a'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, 236, 364);
      ctx.fillStyle = '#2d3138'; ctx.textAlign = 'center';
      ctx.font = 'bold 16px sans-serif'; ctx.fillText(langTag, 128, 52);
      ctx.font = 'bold 18px serif';
      const words = line1.split(' ');
      let y = 110, buf = '';
      for (const w of words) {
        if ((buf + ' ' + w).trim().length > 16) {
          ctx.fillText(buf.trim(), 128, y); y += 26; buf = w;
        } else buf = (buf + ' ' + w).trim();
      }
      if (buf) { ctx.fillText(buf, 128, y); y += 34; }
      ctx.font = 'bold 20px monospace'; ctx.fillStyle = '#13294b';
      ctx.fillText(line2, 128, y + 26);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.05 });
    }

    // 4-face material array on BoxGeometry: [+X (EN), -X (SK), +Y (top), -Y (bot), +Z (DE), -Z (HU)]
    const matEN = makeStoneFaceMat('ENGLISH', 'JURISDICTION OF THE EUROPEAN UNION', 'KM 1–15');
    const matDE = makeStoneFaceMat('DEUTSCH', 'HOHEITSGEBIET DER EUROPÄISCHEN UNION', 'AT · SK · HU');
    const matSK = makeStoneFaceMat('SLOVENČINA', 'PRÁVOMOC EURÓPSKEJ ÚNIE', '2026 · ETRS89 · EFGS');
    const matHU = makeStoneFaceMat('MAGYAR', 'AZ EURÓPAI UNIÓ JOGHATÓSÁGA', "VAR. 5° 18' E");
    const stoneMats = [matEN, matSK, mGranite, mGranite, matDE, matHU];

    const stonePositions = [];
    for (let side = 0; side < 4; side++) {
      const a = corners[side], b = corners[(side + 1) % 4];
      for (let k = 0; k < 16; k++) {
        const f = k / 16;
        stonePositions.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, k === 0, side, k]);
      }
    }

    // Witness monuments: stones whose 1 km station falls in the Danube / Hrušov Reservoir (or within ~30 m of the shore)
    // are set on dry shore along the boundary line, ~55 m inland from the water's edge (see danube-v2/markers_64.json).
    const WITNESS_SHORE = { '1:1': [10.2368, -1.0769], '1:7': [6.2204, -5.0933], '3:14': [-1.4984, 9.8153], '3:15': [-0.7460, 10.5677] };
    stonePositions.forEach((sp) => { const w = WITNESS_SHORE[sp[3] + ':' + sp[4]]; if (w) { sp[0] = w[0]; sp[1] = w[1]; } });

    const sGeo = new THREE.BoxGeometry(5.2, 15.5, 5.2);
    sGeo.translate(0, 7.75, 0);
    const imStones = new THREE.InstancedMesh(sGeo, stoneMats, stonePositions.length);
    const capGeo = new THREE.ConeGeometry(3.9, 3.8, 4);
    capGeo.rotateY(Math.PI / 4);
    capGeo.translate(0, 17.4, 0);
    const imCaps = new THREE.InstancedMesh(capGeo, mGold, stonePositions.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    stonePositions.forEach(([kx, ky, isCorner], i) => {
      const kScale = isCorner ? 1.65 : 1.0;
      sc.set(kScale, kScale, kScale);
      p.set(toX(kx), 2.0, toZ(ky));
      m4.compose(p, q, sc);
      imStones.setMatrixAt(i, m4);
      imCaps.setMatrixAt(i, m4);
    });
    group.add(imStones);
    group.add(imCaps);
    makeLabel(group, 'North Corner Stone N (Km 0 · Bratislava)', toX(0), 38, toZ(R), 0.78);
    makeLabel(group, 'East Corner Stone E (Km 16 · Danube)', toX(R), 38, toZ(0), 0.78);
    makeLabel(group, 'South Corner Stone S (Km 32 · Hungary)', toX(0), 38, toZ(-R), 0.78);
    makeLabel(group, 'West Corner Stone W (Km 48 · Austria)', toX(-R), 38, toZ(0), 0.78);
  }

  // 10. VR Return Portals back to Fowling Pond (inside same WebXR session)
  const portalMall = makeVrPortal('fowling', 'Fowling Pond', '1600 VR World', -32, 6.0, 26, Math.PI * 0.22);
  group.add(portalMall.group);

  const portalBastion = makeVrPortal('fowling', 'Fowling Pond', '1600 VR World', toX(4.32), 6.0, toZ(1.36), Math.PI * 0.5);
  group.add(portalBastion.group);


  // ==========================================================================
  // ROUND 2: REAL URBAN FABRIC — paved ground, street grid, Classical Baroque
  // courtyard blocks, gardens, trees and stone river/canal edges.
  // ==========================================================================
  {
    const _bbCache = new WeakMap(); // publish speed fix: skip the edge walk when the point is outside the polygon box
    const inPoly = (x, y, pts) => { let bb = _bbCache.get(pts); if (!bb) { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const q of pts) { if (q[0] < a) a = q[0]; if (q[0] > b) b = q[0]; if (q[1] < c) c = q[1]; if (q[1] > d) d = q[1]; } bb = [a, b, c, d]; _bbCache.set(pts, bb); } if (x < bb[0] || x > bb[1] || y < bb[2] || y > bb[3]) return false; let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) ins = !ins; } return ins; };
    const diamond = geo.plinth.find((f) => f.name.includes('Boundary')) || geo.plinth[0];
    const plinthPoly = geo.plinth.find((f) => f.name.includes('Civic Plinth'));
    const capitolPoly = geo.plinth.find((f) => f.name.includes('Capitol Hill'));
    const waterPolys = [];
    for (const f of geo.flood) if (f.kind === 'poly') waterPolys.push(f.pts);
    for (const f of geo.waterways) if (f.kind === 'poly') waterPolys.push(f.pts);
    const bldBoxes = [];
    for (const f of geo.buildings) {
      if (!f.pts || f.pts.length < 3) continue;
      const xs = f.pts.map((p) => p[0]), ys = f.pts.map((p) => p[1]);
      bldBoxes.push([Math.min(...xs) - 0.06, Math.max(...xs) + 0.06, Math.min(...ys) - 0.06, Math.max(...ys) + 0.06]);
    }
    const mall = geo.districts.find((f) => f.name.includes('Grand European Mall'));
    const groundKm = (kx, ky) => {
      if (capitolPoly && inPoly(kx, ky, capitolPoly.pts)) return 9.0;
      if (plinthPoly && inPoly(kx, ky, plinthPoly.pts)) return 6.0;
      return 2.1;
    };
    const inWater = (kx, ky, pad = 0.0) => {
      for (const p of waterPolys) {
        if (inPoly(kx, ky, p)) return true;
        if (pad > 0 && (inPoly(kx + pad, ky, p) || inPoly(kx - pad, ky, p) || inPoly(kx, ky + pad, p) || inPoly(kx, ky - pad, p))) return true;
      }
      return false;
    };
    const reserved = (kx, ky) => {
      if (mall && inPoly(kx, ky, mall.pts)) return true;
      if (Math.abs(ky) < 0.36 && Math.abs(kx) < 1.9) return true;            // reflecting basin axis
      if (Math.abs(kx) < 0.14 || Math.abs(ky) < 0.14) return true;            // meridian / continental avenues
    };
    const reservedHard = (kx, ky) => {
      if (mall && inPoly(kx, ky, mall.pts)) return true;
      if (Math.abs(ky) < 0.36 && Math.abs(kx) < 1.9) return true;
      if (Math.hypot(kx + 2.12, ky) < 0.62) return true;
      for (const b of bldBoxes) if (kx > b[0] && kx < b[1] && ky > b[2] && ky < b[3]) return true;
      return false;
      if (Math.abs(kx - ky) < 0.12 || Math.abs(kx + ky) < 0.12) return true;  // diagonal avenues
      if (Math.hypot(kx + 2.12, ky) < 0.62) return true;                      // Administrative Palace
      for (const b of bldBoxes) if (kx > b[0] && kx < b[1] && ky > b[2] && ky < b[3]) return true;
      return false;
    };
    const woodNoise = (kx, ky) => {
      const hsh = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
      const vn = (x, y) => {
        const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
        const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
        return (hsh(xi, yi) * (1 - u) + hsh(xi + 1, yi) * u) * (1 - v) + (hsh(xi, yi + 1) * (1 - u) + hsh(xi + 1, yi + 1) * u) * v;
      };
      return vn(kx / 0.62 + 3.1, ky / 0.62 + 7.7) * 0.65 + vn(kx / 0.23 + 11.3, ky / 0.23 + 1.9) * 0.35;
    };
    const districtAt = (kx, ky) => {
      for (const f of geo.districts) if (f.kind === 'poly' && inPoly(kx, ky, f.pts)) return f.name;
      return '';
    };

    // 1) Paved urban ground: replace the flat pale district fills with real paving / cobbles.
    const paveMat = surfaceMaterial('paving', { tile: 4.2, macro: 0.10, macroScale: 0.006 });
    const wardGroundMat = surfaceMaterial('street', { tile: 3.2, macro: 0.12, macroScale: 0.008, color: 0xd8d2c6 });
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || o.geometry.type !== 'ShapeGeometry') return;
    });

    // 2) Street grid + blocks
    const PITCH = 0.135;          // km between street centre lines (~135 m blocks)
    const ROAD = 0.017;           // km road width (~17 m incl. pavements)
    const facMat = facadeMaterial({ floorH: 3.6, bayW: 3.2, palette: realGround ? 'danubia' : 'baroque' });
    const roofTiles = [roofMaterial(0x8a5a44), roofMaterial(0x74503f), roofMaterial(0x565b60), roofMaterial(0x5f7a6e), roofMaterial(0x7d5646), roofMaterial(0x4d5258)];
    const bBatch = new BuildingBatch();
    const rBatches = roofTiles.map(() => new GeoBatch());
    const courtBatch = new GeoBatch();
    const streetBatch = new GeoBatch();
    const streetSideBatch = new GeoBatch();
    const treePos = [];
    const blobs = [];
    const gardenBatch = new GeoBatch();
    let seed = 4242;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const unitBox = new THREE.BoxGeometry(1, 1, 1); unitBox.translate(0, 0.5, 0);
    const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);

    const N = Math.ceil(11.4 / PITCH);
    const urban = (name) => /Quarter|Financial|Innovation|Garden Ward/.test(name);
    const park = (name) => /Reserve|Agricultural|Mall/.test(name);

    // a grid cell is built-up when it carries courtyard blocks (same test as the block loop below)
    const _bcCache = new Map(); // publish speed fix: same inputs, same answer; computed once per cell
    const builtCell = (i, j) => { const _k = i + ',' + j; if (_bcCache.has(_k)) return _bcCache.get(_k); const _v = builtCellRaw(i, j); _bcCache.set(_k, _v); return _v; };
    const builtCellRaw = (i, j) => {
      const kx0 = i * PITCH + ROAD / 2, kx1 = (i + 1) * PITCH - ROAD / 2;
      const ky0 = j * PITCH + ROAD / 2, ky1 = (j + 1) * PITCH - ROAD / 2;
      const cx = (kx0 + kx1) / 2, cy = (ky0 + ky1) / 2;
      if (!inPoly(cx, cy, diamond.pts)) return false;
      const corners = [[kx0, ky0], [kx1, ky0], [kx0, ky1], [kx1, ky1]];
      if (corners.some(([a, b]) => inWater(a, b, 0.025)) || inWater(cx, cy, 0.02)) return false;
      const res = corners.some(([a, b]) => reserved(a, b)) || reserved(cx, cy);
      return urban(districtAt(cx, cy)) && !res;
    };
    const nearBuiltV = (i, j) => builtCell(i - 1, j) || builtCell(i, j);
    const nearBuiltH = (i, j) => builtCell(i, j - 1) || builtCell(i, j);
    // streets: draw road strips along grid lines, only where both sides are inside the diamond
    const streetSideMat = surfaceMaterial('sidewalk', { tile: 3.0, macro: 0.06, macroScale: 0.01, color: 0xd6d0c4 });
    const streetMat = surfaceMaterial('street', { tile: 2.6, macro: 0.08, macroScale: 0.01, color: 0xd8d2c6 });
    const builtNow = new Set();
    const drawStreets = () => {
    const nearNowV = (i, j) => !realGround || builtNow.has((i - 1) + ',' + j) || builtNow.has(i + ',' + j);
    const nearNowH = (i, j) => !realGround || builtNow.has(i + ',' + (j - 1)) || builtNow.has(i + ',' + j);
    for (let i = -N; i <= N; i++) {
      const c = i * PITCH;
      for (let j = -N * 4; j < N * 4; j++) {
        const a0 = j * PITCH / 4, a1 = (j + 1) * PITCH / 4;
        const am = (a0 + a1) / 2;
        // vertical streets (constant kx = c)
        if (inPoly(c, am, diamond.pts) && !inWater(c, am, 0.01) && !(mall && inPoly(c, am, mall.pts)) && urban(districtAt(c, am)) && nearBuiltV(i, Math.floor(am / PITCH)) && nearNowV(i, Math.floor(am / PITCH))) {
          const y = groundKm(c, am) + 0.10;
          streetSideBatch.add(plane, trs(toX(c), y - 0.02, toZ(am), 0, ROAD * S * (realGround && i % 6 === 0 ? 2.3 : 1.25), 1, (a1 - a0) * S + 0.2));
          streetBatch.add(plane, trs(toX(c), y, toZ(am), 0, ROAD * S * (realGround && i % 6 === 0 ? 1.7 : 0.8), 1, (a1 - a0) * S + 0.2));
        }
        // horizontal streets (constant ky = c)
        if (inPoly(am, c, diamond.pts) && !inWater(am, c, 0.01) && !(mall && inPoly(am, c, mall.pts)) && urban(districtAt(am, c)) && nearBuiltH(Math.floor(am / PITCH), i) && nearNowH(Math.floor(am / PITCH), i)) {
          const y = groundKm(am, c) + 0.10;
          streetSideBatch.add(plane, trs(toX(am), y - 0.02, toZ(c), 0, (a1 - a0) * S + 0.2, 1, ROAD * S * (realGround && i % 6 === 3 ? 2.3 : 1.25)));
          streetBatch.add(plane, trs(toX(am), y, toZ(c), 0, (a1 - a0) * S + 0.2, 1, ROAD * S * (realGround && i % 6 === 3 ? 1.7 : 0.8)));
        }
      }
    }
    };

    // final round: roof style / pitch chosen per block so the wings of one block read as one terrace
    let blkGable = false, blkRR = 0.5, wingCut = [0, 0];
    const addBlockWing = (cx, cz, w, d, h, baseY, ri) => {
      const org = [cx, baseY, cz];
      bBatch.add(unitBox, trs(cx, baseY, cz, 0, w, h, d), [w, h, d], org);
      const rr = realGround ? blkRR : (Math.abs(Math.sin(cx * 12.9898 + cz * 78.233)) * 43758.5453) % 1;
      const rh = Math.min(3.6 + rr * 4.2, Math.min(w, d) * 0.55);
      // final round: about a quarter of the blocks get a steeper gable roof instead of the hip roof
      const gable = realGround ? blkGable : false;
      const rw = w - wingCut[0], rd = d - wingCut[1];
      rBatches[ri].add(gable ? gableRoofGeo(rw, rd, rh * 1.25, 0.3) : hipRoofGeo(rw, rd, rh, 0.3), trs(cx, baseY + h, cz));
    };

    for (let i = -N; i < N; i++) {
      for (let j = -N; j < N; j++) {
        const kx0 = i * PITCH + ROAD / 2, kx1 = (i + 1) * PITCH - ROAD / 2;
        const ky0 = j * PITCH + ROAD / 2, ky1 = (j + 1) * PITCH - ROAD / 2;
        const cx = (kx0 + kx1) / 2, cy = (ky0 + ky1) / 2;
        if (!inPoly(cx, cy, diamond.pts)) continue;
        const name = districtAt(cx, cy);
        const corners = [[kx0, ky0], [kx1, ky0], [kx0, ky1], [kx1, ky1]];
        const wet = corners.some(([a, b]) => inWater(a, b, 0.025)) || inWater(cx, cy, 0.02);
        let res = corners.some(([a, b]) => reserved(a, b)) || reserved(cx, cy);
        // real ground: a garden cell skipped only for an avenue strip left a stair-stepped paving edge along the diagonals;
        // keep the lawn there and lay a straight paved avenue over it instead
        if (realGround && res && !urban(name) && !(mall && inPoly(cx, cy, mall.pts)) && !corners.concat([[cx, cy]]).some(([a, b]) => reservedHard(a, b))) res = false;
        const baseY = groundKm(cx, cy);
        const wM = (kx1 - kx0) * S, dM = (ky1 - ky0) * S;
        if (wet && !(realGround && !urban(name))) continue;   // real ground: lawn runs up to the quay instead of leaving stair-stepped paving
        const edgeKm = 11.3137 - (Math.abs(cx) + Math.abs(cy));
        const hsh = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
        let skipBlock = realGround && urban(name) && rnd() < 0.06;
        let avenueCell = false, parkCell = false;
        const outerNb = /Garden Ward/.test(name);
        if (realGround && urban(name) && !res) {
          // thin and stagger the outer 2-3 rows so the neighbourhood edge is ragged, not a razor-straight carpet edge
          const urb = (ii, jj) => urban(districtAt((ii + 0.5) * PITCH, (jj + 0.5) * PITCH));
          let ring = 9;
          for (let r = 1; r <= 3 && ring === 9; r++) { let all = true; for (let di = -r; di <= r && all; di++) for (let dj = -r; dj <= r && all; dj++) if (Math.max(Math.abs(di), Math.abs(dj)) === r && !urb(i + di, j + dj)) all = false; if (!all) ring = r; }
          if (ring === 1) skipBlock = skipBlock || hsh(i * 1.7, j * 2.3) < 0.75;
          else if (ring === 2) skipBlock = skipBlock || hsh(i * 1.7, j * 2.3) < 0.52;
          else if (ring === 3) skipBlock = skipBlock || hsh(i * 1.7, j * 2.3) < 0.3;
          if (edgeKm < 0.16) skipBlock = true;
          else if (edgeKm < 0.30) skipBlock = skipBlock || hsh(i * 1.7, j * 2.3) < 0.76;
          else if (edgeKm < 0.44) skipBlock = skipBlock || hsh(i * 1.7, j * 2.3) < 0.48;
          // small green squares: occasional 2x2 clearings inside the neighbourhoods
          const sq = hsh(Math.floor(i / 7) * 3.1 + 0.5, Math.floor(j / 7) * 5.7 + 0.5);
          if (realGround && outerNb) {
            // clear avenues every 6th street line (aligned with the wider paved streets): the block row beside it becomes a tree-lined green strip
            const m6 = (v) => ((v % 6) + 6) % 6;
            if (m6(i) === 1 || m6(j) === 4) { skipBlock = true; avenueCell = true; }
            // larger parks: one 3x3 park in about half of the 9x9 cell groups
            const gi = Math.floor(i / 9), gj = Math.floor(j / 9);
            if (hsh(gi * 4.7 + 1.9, gj * 2.9 + 8.1) < 0.5) {
              const pi = gi * 9 + 3 + Math.floor(hsh(gi + 3.3, gj * 1.7) * 3), pj = gj * 9 + 3 + Math.floor(hsh(gi * 2.3, gj + 5.1) * 3);
              if (Math.abs(i - pi) <= 1 && Math.abs(j - pj) <= 1) { skipBlock = true; parkCell = true; }
            }
          }
          if (sq < 0.55) {
            const oi = Math.floor(hsh(Math.floor(i / 7) + 9.3, Math.floor(j / 7) * 1.3) * 5) + 1, oj = Math.floor(hsh(Math.floor(i / 7) * 2.1, Math.floor(j / 7) + 4.7) * 5) + 1;
            const di = i - (Math.floor(i / 7) * 7 + oi), dj = j - (Math.floor(j / 7) * 7 + oj);
            if (di >= 0 && di < 2 && dj >= 0 && dj < 2) skipBlock = true;
          }
        }
        if (urban(name) && !res && !skipBlock) {
          builtNow.add(i + ',' + j);
          // Classical Baroque perimeter block with inner courtyard
          let depth = realGround ? 4.3 + rnd() * 1.1 : 13 + rnd() * 7;          // scene units (block ~14): leaves a courtyard and keeps opposite wings' roofs apart          // wing depth in metres (varied courtyards)
          let h = (baseY > 5 ? 15 : 10) + rnd() * 19 + (rnd() < 0.08 ? 8 : 0);
          const edgeD = 11.3137 - (Math.abs(cx) + Math.abs(cy));
          if (realGround) { const grp = 0.78 + 0.44 * woodNoise(cx * 2.3 + 7.1, cy * 2.3 - 3.7); h *= grp; if (rnd() < 0.12) h *= 0.62; else if (rnd() < 0.08) h *= 1.35; }
          let tower = false;
          if (realGround) {
            // final round: mostly 4 to 6 storeys (3.6 m floors), grouped in neighbourhood patches, few Baroque towers
            const q = 0.5 * rnd() + 0.5 * woodNoise(cx * 1.6 - 2.2, cy * 1.6 + 4.4);
            const storeys = q < 0.14 ? 4 : q < 0.50 ? 5 : q < 0.86 ? 6 : 7;
            h = storeys * 3.6 * (0.97 + rnd() * 0.06);
            if (edgeD < 0.6) h = Math.min(h, 4 * 3.6);
            tower = rnd() < 0.025 && edgeD > 0.8;
            if (tower) h = (9 + Math.floor(rnd() * 3)) * 3.6;
          }
          const ri = Math.floor(rnd() * roofTiles.length);
          const riOf = () => (rnd() < 0.45 ? Math.floor(rnd() * roofTiles.length) : ri);
          // small squares / gaps: a few blocks leave one side open to a garden
          const openSide = rnd() < (realGround ? 0.2 : 0.10) ? Math.floor(rnd() * 4) : -1;
          let X0 = toX(kx0), X1 = toX(kx1), Z0 = toZ(ky1), Z1 = toZ(ky0);
          if (realGround) {
            const inx = rnd() * 1.6, inz = rnd() * 1.6;
            X0 += inx; X1 -= inx; Z0 += inz; Z1 -= inz;
            if (rnd() < 0.18) { const cut = 2 + rnd() * 3; if (rnd() < 0.5) X1 -= cut; else Z0 += cut; }
          }
          const mx = (X0 + X1) / 2, mz = (Z0 + Z1) / 2;
          const W = X1 - X0, D = Z1 - Z0;
          // blocks narrowed by setbacks/cuts: keep opposite wings (and their 0.3 eaves) apart
          if (realGround) depth = Math.max(2.6, Math.min(depth, (Math.min(W, D) - 1.6) / 2));
          if (realGround) {
            blkRR = (Math.abs(Math.sin(mx * 12.9898 + mz * 78.233)) * 43758.5453) % 1;
            blkGable = ((Math.abs(Math.sin(mx * 39.346 + mz * 11.135)) * 24634.6345) % 1) < 0.26;
          }
          wingCut = [0, 0];
          if (openSide !== 0) addBlockWing(mx, Z0 + depth / 2, W, depth, h, baseY, riOf());
          if (openSide !== 1) addBlockWing(mx, Z1 - depth / 2, W, depth, realGround ? h : h * (0.8 + rnd() * 0.32), baseY, riOf());
          const innerD = D - depth * 2;
          if (innerD > 4) {
            // side-wing roofs stop short of the front/back roofs so no roof cuts through another at the corners
            wingCut = realGround ? [0, 2.4] : [0, 0];
            if (openSide !== 2) addBlockWing(X0 + depth / 2, mz, depth, innerD, realGround ? h : h * (0.78 + rnd() * 0.34), baseY, riOf());
            if (openSide !== 3) addBlockWing(X1 - depth / 2, mz, depth, innerD, realGround ? h : h * (0.78 + rnd() * 0.34), baseY, riOf());
            wingCut = [0, 0];
            // courtyard garden
            courtBatch.add(plane, trs(mx, baseY + 0.12, mz, 0, W - depth * 2, 1, innerD));
            if (innerD > 14 && W - depth * 2 > 14) treePos.push([mx, baseY + 0.1, mz, 0.8 + rnd() * 0.4]);
          }
          blobs.push([mx, baseY + 0.06, mz, W, D, 0]);
          // street trees along the block frontages
          for (let t = 0; t < 3; t++) {
            if (rnd() < 0.2) continue;
            const tx = X0 + (t + 0.5 + (rnd() - 0.5) * 0.5) * W / 3;
            treePos.push([tx, groundKm(tx / S, ky0 - ROAD / 2 - 0.03) + 0.1, toZ(ky0) + ROAD * S * (0.22 + rnd() * 0.2), 0.65 + rnd() * 0.45]);
          }
        } else if (!res || park(name)) {
          // gardens / parkland blocks: lawn with paths and trees
          if (mall && inPoly(cx, cy, mall.pts)) continue;
          const X0 = toX(kx0), X1 = toX(kx1), Z0 = toZ(ky1), Z1 = toZ(ky0);
          // real ground: cover the former street corridors too, so no pale grid lines show between open blocks
          gardenBatch.add(plane, trs((X0 + X1) / 2, baseY + 0.08, (Z0 + Z1) / 2, 0, X1 - X0 + (realGround ? ROAD * S + 0.3 : 0), 1, Z1 - Z0 + (realGround ? ROAD * S + 0.3 : 0)));
          // woodland mask: smooth noise over ~0.6 km patches decides woods, open meadow or scattered trees
          const wood = woodNoise(cx, cy);
          let nt;
          if (wood > 0.56) nt = LIGHT_DETAIL ? 9 : 16;          // closed wood / copse
          else if (wood > 0.47) nt = LIGHT_DETAIL ? 3 : 6;      // loose grove
          else nt = rnd() < 0.35 ? 1 : 0;                        // meadow with the odd tree
          if (park(name) && wood <= 0.47 && rnd() < 0.5) nt = 2;
          if (parkCell) nt = Math.max(nt, 5);
          if (avenueCell) {
            // tree-lined avenue: a row of trees along the avenue side of the strip
            const m6 = (v) => ((v % 6) + 6) % 6;
            for (let t = 0; t < 3; t++) {
              const f = (t + 0.5) / 3;
              if (m6(i) === 1) { treePos.push([X0 + 4, baseY + 0.1, Z0 + f * (Z1 - Z0), 0.8 + rnd() * 0.3]); treePos.push([X1 - 4, baseY + 0.1, Z0 + f * (Z1 - Z0), 0.8 + rnd() * 0.3]); }
              else { treePos.push([X0 + f * (X1 - X0), baseY + 0.1, Z0 + 4, 0.8 + rnd() * 0.3]); treePos.push([X0 + f * (X1 - X0), baseY + 0.1, Z1 - 4, 0.8 + rnd() * 0.3]); }
            }
            nt = 0;
          }
          for (let t = 0; t < nt; t++) {
            const tx = X0 + 2 + rnd() * (X1 - X0 - 4), tz = Z0 + 2 + rnd() * (Z1 - Z0 - 4);
            treePos.push([tx, baseY + 0.05, tz, 0.7 + rnd() * 0.8]);
          }
        }
      }
    }

    if (realGround) {
      for (let k = 0; k < 1400; k++) {
        const kx = (rnd() * 2 - 1) * 8.2, ky = (rnd() * 2 - 1) * 8.2;
        if (!inPoly(kx, ky, diamond.pts) || inWater(kx, ky, 0.03)) continue;
        const e = 11.3137 - (Math.abs(kx) + Math.abs(ky));
        if (e > 1.3 || !urban(districtAt(kx, ky))) continue;
        treePos.push([toX(kx), groundKm(kx, ky) + 0.05, toZ(ky), 0.8 + rnd() * 0.6]);
      }
    }
    drawStreets();
    if (!streetSideBatch.empty) { const m = new THREE.Mesh(streetSideBatch.build(), streetSideMat); m.receiveShadow = false; group.add(m); }
    if (!streetBatch.empty) { const m = new THREE.Mesh(streetBatch.build(), streetMat); m.receiveShadow = false; group.add(m); }
    if (!gardenBatch.empty) {
      const gm = pbr.grass.clone();
      // real ground: open blocks read as real land (satellite) with lawn detail, not a flat green grid
      if (realGround) blendSatelliteInto(gm, realGround, { keep: 0.0, tint: [1.02, 1.04, 0.96], key: 'garden' });
      const m = new THREE.Mesh(gardenBatch.build(), gm); m.receiveShadow = true; group.add(m);
    }
    if (!courtBatch.empty) {
      const cm = pbr.grass.clone();
      const m = new THREE.Mesh(courtBatch.build(), cm); m.receiveShadow = true; group.add(m);
    }
    if (!bBatch.empty) { const m = new THREE.Mesh(bBatch.build(), facMat); m.castShadow = true; m.receiveShadow = true; group.add(m); }
    rBatches.forEach((rb, k) => { if (!rb.empty) { const m = new THREE.Mesh(rb.build(), roofTiles[k]); m.castShadow = true; m.receiveShadow = true; group.add(m); } });
    const bs = blobShadows(blobs, { spread: 1.12, opacity: 0.55 });
    if (bs) group.add(bs);

    // final round: cull every tree whose trunk stands on a water surface (river, bypass, branches, canals, basins, moat, wetlands)
    if (realGround && treePos.length) {
      const wetPolys = [], wetLines = [];
      for (const f of geo.flood) {
        if (f.kind === 'poly' && /Danube River|Bypass Channel|Wetland/.test(f.name)) wetPolys.push(f.pts);
        if (f.kind === 'line' && /Old Danube|Mosoni-Duna/.test(f.name)) wetLines.push(f.pts);
      }
      for (const f of geo.waterways) if (f.kind === 'poly') wetPolys.push(f.pts);
      for (const f of geo.buildings) if (/Moat/.test(f.name) && f.pts) wetPolys.push(f.pts);
      const dSeg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy; const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0; return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
      const onWater = (kx, ky, pad) => {
        for (const pts of wetPolys) {
          if (inPoly(kx, ky, pts)) return true;
          for (let i = 0; i < pts.length; i++) { const a1 = pts[i], b1 = pts[(i + 1) % pts.length]; if (dSeg(kx, ky, a1[0], a1[1], b1[0], b1[1]) < pad) return true; }
        }
        for (const pts of wetLines) for (let i = 0; i < pts.length - 1; i++) if (dSeg(kx, ky, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) < 8 / S + pad) return true;
        return false;
      };
      const before = treePos.length;
      const kept = treePos.filter((t) => !onWater(t[0] / S, -t[2] / S, 0.012));
      treePos.length = 0; treePos.push(...kept);
      group.userData.treesCulledFromWater = before - kept.length;
    }
    // trees: light 3D trees near the civic core, crossed-quad impostors farther out
    if (treePos.length) {
      if (realGround) {
        // near trees: photo leaf-card foliage (alpha atlas); farther trees stay simple impostors
        const nearT = [], farT = [];
        for (const t of treePos) (Math.hypot(t[0] + 40, t[2] - 10) < (LIGHT_DETAIL ? 520 : 900) ? nearT : farT).push(t);
        const pt = makeLeafCardTrees(nearT, { height: 11.5, width: 9.4, planes: 5 }); // alpha-tested leaf cards, 5 planes
        if (pt) group.add(pt);
        if (farT.length) group.add(placePhotoTrees(farT, { tiles: [0, 2, 7], height: 10.5, width: 8.6, planes: 2, topQuad: false })); // crossed photo tree cards
      } else group.add(placeTreesLOD(treePos, { kind: 'broadleaf', focus: [-40, 10], nearDist: LIGHT_DETAIL ? 520 : 900, height: 9.5, radius: 3.6 }));
    }
    group.userData.round2 = { trees: treePos.length, blocks: blobs.length };
    if (realGround) {
      // straight paved avenues across the garden lawns (the old stair-stepped reserved strips are lawn again)
      const aveMat = surfaceMaterial('paving', { tile: 0.38, macro: 0.08, macroScale: 0.01, color: 0xcfc8b8 });
      const step = 0.04;
      for (const f of geo.avenues) {
        if (f.kind !== 'line' || !/Diagonal|Meridian|Continental/.test(f.name)) continue;
        const pts = [];
        for (let k = 0; k < f.pts.length - 1; k++) {
          const [ax, ay] = f.pts[k], [bx, by] = f.pts[k + 1];
          const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
          for (let q = (k ? 1 : 0); q <= n; q++) pts.push([ax + (bx - ax) * q / n, ay + (by - ay) * q / n]);
        }
        let run = [];
        const flush = () => { if (run.length > 1) { const m = ribbonLine(run, 11.0, 0, aveMat); group.add(m); } run = []; };
        for (const [kx, ky] of pts) {
          const ok = inPoly(kx, ky, diamond.pts) && groundKm(kx, ky) < 5 && !inWater(kx, ky, 0.03) && !reservedHard(kx, ky);
          if (ok) run.push([kx, ky]); else flush();
        }
        flush();
      }
      // lift each new ribbon to its own ground height
      group.children.forEach((o) => { if (o.isMesh && o.material === aveMat && !o.userData.aveDone) { o.userData.aveDone = true; const pos = o.geometry.attributes.position; for (let v = 0; v < pos.count; v++) { const x = pos.getX(v), z = pos.getZ(v); pos.setY(v, groundKm(x / S, -z / S) + 0.14); } pos.needsUpdate = true; } });
    }
  }

  if (realGround) {
    group.traverse((o) => {
      if (o.isMesh && o.userData.rgProm) {
        const pm = surfaceMaterial('paving', { tile: 0.38, macro: 0.08, macroScale: 0.02, color: 0xd6ccb8 });
        o.material = pm;
      }
    });
  }
  if (realGround) {
    // palace wings, ballroom, gate blocks and arches: metre-scaled Baroque facade UVs instead of one stretched tile
    const civicMats = new Set([mLimestoneBaroque, mCreamPalace]);
    group.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.material) return;
      const g = o.geometry;
      if (o.material.userData && o.material.userData.rgTrim) civicMats.add(o.material);
      if (!(civicMats.has(o.material))) return;
      if (g.type === 'BoxGeometry') { if (!g.boundingBox) g.computeBoundingBox(); facadeUVs(g, 3.4, 3.8, -g.boundingBox.min.y); }
    });
  }
  if (realGround) {
    // wide view: keep only the main landmark + corner labels when the camera is high above the city
    const WIDE_KEEP2 = /Tri-Border Obelisk|European Parliament \(Capitol Island\)|The Danube Bastion$|Danube Federal Harbor/;
    group.traverse((o) => { if (o.isSprite && o.userData.danLabel && !WIDE_KEEP2.test(o.userData.danLabel)) { o.userData.wideHideAbove = 26; o.userData.minorDanLabel = true; } });
    // main labels a little larger so they read on a 390 px phone
    group.traverse((o) => { if (o.isSprite && o.userData.danLabel && WIDE_KEEP2.test(o.userData.danLabel)) o.scale.multiplyScalar(1.3); });
    group.traverse((o) => { if (o.isSprite && o.userData.danLabel && WIDE_KEEP2.test(o.userData.danLabel)) o.userData.danMainLabel = true; });
  }

  // Height lookup for Danubia walking/flying
  function groundAt(x, z) {
    const kx = x / S, ky = -z / S;
    if (Math.hypot(kx - 2.85, ky) < 0.75) return 9.0; // Capitol Hill Terrace
    if (Math.abs(kx) < 5.5 && Math.abs(ky) < 4.5 && Math.abs(kx) + Math.abs(ky) < 7.8) return 6.0; // Elevated Civic Plinth
    if (Math.abs(kx) + Math.abs(ky) <= 11.35) return 2.1; // 16x16 km Diamond
    if (terrainHeightKm) return terrainHeightKm(kx, ky);
    return 0.0;
  }

  const views = {
    'd-overview': { p: [-950, 920, 1280], t: [120, 10, -80] },
    'd-city':     { p: [-330, 170, 400], t: [-40, 10, 10] },
    'd-mall':     { p: [-180, 75, 190], t: [160, 18, 0] },
    'd-bastion':  { p: [toX(5.12), 34, toZ(1.05)], t: [toX(4.65), 10, toZ(1.42)] },
    'd-citadel':  { p: [toX(5.12), 34, toZ(1.05)], t: [toX(4.65), 10, toZ(1.42)] },
    'd-parl':     { p: [toX(1.75), 95, toZ(-0.95)], t: [toX(2.85), 25, toZ(0)] },
    'd-admin':    { p: [toX(-1.32), 54, toZ(-0.56)], t: [toX(-2.12), 18, toZ(0)] },
    'd-flood':    { p: [toX(7.9), 185, toZ(3.1)], t: [toX(5.9), 8, toZ(1.1)] },
    'd-rail':     { p: [-160, 110, toZ(2.5)], t: [0, 14, toZ(3.7)] },
  };

  const xrSpots = [
    () => ({ x: -24, y: 6.1, z: 32, face: [toX(2.85), 0] }),                                   // Grand Mall & Obelisk
    () => ({ x: toX(4.36), y: 6.3, z: toZ(1.36), face: [toX(4.75), toZ(1.45)] }),              // The Danube Bastion Promenade Gate
    () => ({ x: toX(2.25), y: 9.1, z: 18, face: [toX(2.85), 0] }),                             // Capitol Island Parliament
    () => ({ x: toX(-1.74), y: 6.8, z: 14, face: [toX(-2.12), 0] }),                           // Administrative Palace & Chancellery
    () => ({ x: toX(3.35) - 55, y: 6.1, z: toZ(2.25) + 55, face: [toX(3.35), toZ(2.25)] }),    // Defense HQ & Naval Basin
    () => ({ x: -30, y: 6.1, z: toZ(3.15), face: [0, toZ(3.7)] }),                             // Central Euro-Rail Terminal
    () => ({ x: toX(6.45), y: 6.1, z: toZ(1.15), face: [toX(6.78), toZ(1.38)] }),              // Harbor Lock L1 & Wetlands
  ];

  return {
    group,
    groundMeshes,
    groundAt,
    views,
    xrSpots,
    portals: [portalMall.hitMesh, portalBastion.hitMesh],
  };
}
