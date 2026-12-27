/* Public VR Showcase: Classical Glass-Vaulted Botanical Conservatory */
(function () {
const W3D = window.W3D = window.W3D || {};

/* ---------- seeded RNG for deterministic botanical layout ---------- */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/* ---------- procedural PBR canvas textures ---------- */
function mkCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
function mkTex(c, repX, repY, srgb) {
  const t = new THREE.CanvasTexture(c);
  if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX || 1, repY || 1);
  t.anisotropy = W3D.lite ? 2 : 8;
  return t;
}

function aggregateTex(lite) {
  const sz = lite ? 256 : 512, c = mkCanvas(sz, sz), g = c.getContext('2d'), rng = makeRng(4109);
  g.fillStyle = '#ad9b82'; g.fillRect(0, 0, sz, sz);
  for (let i = 0; i < (lite ? 900 : 2800); i++) {
    const x = rng() * sz, y = rng() * sz, r = 1 + rng() * 3.0;
    const v = rng();
    g.fillStyle = v < 0.25 ? '#7e6c57' : v < 0.55 ? '#c7b69c' : v < 0.8 ? '#96836b' : '#ddd0ba';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < (lite ? 1400 : 5000); i++) {
    const x = rng() * sz, y = rng() * sz, r = 0.6 + rng() * 1.5;
    g.fillStyle = rng() < 0.5 ? 'rgba(65,55,44,0.52)' : 'rgba(238,228,210,0.52)';
    g.fillRect(x, y, r, r);
  }
  return mkTex(c, 16, 9, true);
}

function travertineTex(lite) {
  const sz = lite ? 256 : 512, c = mkCanvas(sz, sz), g = c.getContext('2d'), rng = makeRng(7213);
  g.fillStyle = '#cbbca3'; g.fillRect(0, 0, sz, sz);
  for (let y = 0; y < sz; y += 3) {
    const d = (rng() - 0.5) * 18;
    g.fillStyle = 'rgb(' + Math.round(202 + d) + ',' + Math.round(186 + d * 0.9) + ',' + Math.round(160 + d * 0.8) + ')';
    g.fillRect(0, y, sz, 3);
  }
  for (let i = 0; i < (lite ? 600 : 2000); i++) {
    const x = rng() * sz, y = rng() * sz, w = 2 + rng() * 14, h = 1 + rng() * 2.5;
    g.fillStyle = rng() < 0.65 ? 'rgba(110,94,72,0.22)' : 'rgba(242,234,218,0.22)';
    g.fillRect(x, y, w, h);
  }
  return mkTex(c, 2, 4, true);
}

function bronzeTex(lite) {
  const sz = lite ? 128 : 256, c = mkCanvas(sz, sz), g = c.getContext('2d'), rng = makeRng(9031);
  g.fillStyle = '#261e17'; g.fillRect(0, 0, sz, sz);
  for (let i = 0; i < (lite ? 250 : 900); i++) {
    g.fillStyle = rng() < 0.35 ? 'rgba(86,68,48,0.28)' : 'rgba(26,34,28,0.24)';
    g.fillRect(rng() * sz, rng() * sz, 2 + rng() * 12, 2 + rng() * 6);
  }
  g.strokeStyle = 'rgba(122,98,66,0.28)'; g.lineWidth = 2;
  for (let y = 16; y < sz; y += 28) { g.beginPath(); g.moveTo(0, y); g.lineTo(sz, y); g.stroke(); }
  return mkTex(c, 2, 2, true);
}

function grateTex() {
  const c = mkCanvas(256, 128), g = c.getContext('2d');
  g.fillStyle = '#151719'; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#4c4e50'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 120);
  g.fillStyle = '#3d4042';
  for (let x = 14; x < 244; x += 12) g.fillRect(x, 10, 5, 108);
  g.fillRect(8, 60, 240, 8);
  return mkTex(c, 1, 1, true);
}

function waterRippleTex() {
  const sz = 256, c = mkCanvas(sz, sz), g = c.getContext('2d');
  g.fillStyle = '#10181b'; g.fillRect(0, 0, sz, sz);
  for (let y = 0; y < sz; y += 4) {
    for (let x = 0; x < sz; x += 6) {
      const v = Math.sin(x * 0.11 + Math.sin(y * 0.08) * 2.4) * Math.cos(y * 0.12);
      const b = Math.round(24 + (v + 1) * 22);
      g.fillStyle = 'rgb(' + b + ',' + Math.round(b * 1.14) + ',' + Math.round(b * 1.18) + ')';
      g.fillRect(x, y, 6, 4);
    }
  }
  return mkTex(c, 5, 3, true);
}

function palmFrondTex(colMain, colTip) {
  const w = 128, h = 512, c = mkCanvas(w, h), g = c.getContext('2d');
  g.clearRect(0, 0, w, h);
  // central rachis stem
  g.strokeStyle = '#3a5d29'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 10); g.stroke();
  // feathery pinnate leaflets on both sides
  for (let y = 20; y < h - 18; y += 9) {
    const f = (h - y) / h; // 0 at base, 1 at tip
    const span = Math.sin(Math.min(1, f * 1.05) * Math.PI) * (w * 0.46);
    if (span < 4) continue;
    g.strokeStyle = f > 0.65 ? colTip : colMain;
    g.lineWidth = 3.2;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(w / 2, y);
      g.quadraticCurveTo(w / 2 + s * span * 0.55, y - 10, w / 2 + s * span, y - 22);
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = W3D.lite ? 2 : 4;
  return t;
}

function bananaLeafTex() {
  const w = 128, h = 256, c = mkCanvas(w, h), g = c.getContext('2d');
  g.clearRect(0, 0, w, h);
  const grad = g.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0, '#2a5a26'); grad.addColorStop(0.5, '#3d7931'); grad.addColorStop(1, '#58943c');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(w / 2, h - 4);
  g.bezierCurveTo(10, h * 0.72, 6, h * 0.25, w / 2, 4);
  g.bezierCurveTo(w - 6, h * 0.25, w - 10, h * 0.72, w / 2, h - 4);
  g.fill();
  // central midrib + lateral veins
  g.strokeStyle = '#6da649'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(w / 2, h - 6); g.lineTo(w / 2, 10); g.stroke();
  g.strokeStyle = 'rgba(28,60,22,0.35)'; g.lineWidth = 1.5;
  for (let y = 26; y < h - 26; y += 14) {
    g.beginPath(); g.moveTo(w / 2, y); g.lineTo(18, y - 10); g.moveTo(w / 2, y); g.lineTo(w - 18, y - 10); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- geometry helpers ---------- */
const _up = new THREE.Vector3(0, 1, 0);
const _vA = new THREE.Vector3(), _vB = new THREE.Vector3(), _dir = new THREE.Vector3(), _mid = new THREE.Vector3();
const _q = new THREE.Quaternion(), _sc = new THREE.Vector3();

function pushBar(list, ax, ay, az, bx, by, bz, w, d) {
  _vA.set(ax, ay, az); _vB.set(bx, by, bz);
  _dir.subVectors(_vB, _vA);
  const len = _dir.length();
  if (len < 1e-4) return;
  _mid.copy(_vA).addScaledVector(_dir, 0.5);
  _dir.divideScalar(len);
  _q.setFromUnitVectors(_up, _dir);
  _sc.set(w, len, d || w);
  list.push(new THREE.Matrix4().compose(_mid, _q, _sc));
}

function makeInstanced(geo, mat, matrices, parent, castShadow, receiveShadow) {
  if (!matrices.length) return null;
  // Merge all transformed copies into one BufferGeometry per material:
  // 1 draw call (Quest-fast) and immune to any isInstancedMesh culling hooks!
  const src = geo.index ? geo.toNonIndexed() : geo;
  const sPos = src.attributes.position, sNorm = src.attributes.normal, sUv = src.attributes.uv;
  const vCount = sPos.count, totalV = vCount * matrices.length;
  const posArr = new Float32Array(totalV * 3);
  const normArr = sNorm ? new Float32Array(totalV * 3) : null;
  const uvArr = sUv ? new Float32Array(totalV * 2) : null;
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nMat = new THREE.Matrix3();
  for (let i = 0; i < matrices.length; i++) {
    const m = matrices[i];
    if (normArr) nMat.getNormalMatrix(m);
    const base3 = i * vCount * 3, base2 = i * vCount * 2;
    for (let k = 0; k < vCount; k++) {
      v.fromBufferAttribute(sPos, k).applyMatrix4(m);
      posArr[base3 + k * 3] = v.x;
      posArr[base3 + k * 3 + 1] = v.y;
      posArr[base3 + k * 3 + 2] = v.z;
      if (normArr) {
        n.fromBufferAttribute(sNorm, k).applyMatrix3(nMat).normalize();
        normArr[base3 + k * 3] = n.x;
        normArr[base3 + k * 3 + 1] = n.y;
        normArr[base3 + k * 3 + 2] = n.z;
      }
      if (uvArr) {
        uvArr[base2 + k * 2] = sUv.getX(k);
        uvArr[base2 + k * 2 + 1] = sUv.getY(k);
      }
    }
  }
  if (src !== geo) src.dispose();
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  if (normArr) merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  else merged.computeVertexNormals();
  if (uvArr) merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, mat);
  mesh.name = 'showcase-conservatory-merged';
  mesh.castShadow = !!castShadow;
  mesh.receiveShadow = receiveShadow !== false;
  mesh.frustumCulled = false;
  mesh.userData.noFar = true;
  mesh.userData.noCull = true;
  parent.add(mesh);
  return mesh;
}

/* ---------- main builder ---------- */
W3D.buildBankConservatory = function buildBankConservatory(ctx) {
  const { root, walls, floors, HQ, LITE } = ctx;
  const rng = makeRng(20261218);

  const x0 = 900, x1 = 952;             // 52 m East-West
  const z0 = HQ.z + 27, z1 = HQ.z + 55; // -353 .. -325 (28 m North-South)
  const y0 = HQ.y;                       // 34.0
  const yf = y0 + 0.3;                   // 34.3 walkable floor top
  const cx = (x0 + x1) / 2;              // 926
  const cz = (z0 + z1) / 2;              // -339
  const Hwall = 6.2;                     // colonnade / truss springline height above yf
  const archSpanHalf = 9.5;              // nave half-width (z: -348.5 .. -329.5)
  const archRise = 5.6;                  // soaring curved glass vault rise (apex yf + 12.2)

  const grp = new THREE.Group();
  grp.name = 'showcase-conservatory';
  grp.userData.noFar = true;
  root.add(grp);

  /* ---------- Materials ---------- */
  const env = W3D.env || null;
  const matAgg = new THREE.MeshStandardMaterial({ map: aggregateTex(LITE), roughness: 0.86, metalness: 0.02, envMap: env, envMapIntensity: 0.28 });
  const matStone = new THREE.MeshStandardMaterial({ map: travertineTex(LITE), roughness: 0.78, metalness: 0.03, envMap: env, envMapIntensity: 0.32 });
  const matStoneTrim = new THREE.MeshStandardMaterial({ color: 0xd8ccb6, roughness: 0.72, metalness: 0.03, envMap: env, envMapIntensity: 0.3 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0x353a40, roughness: 0.40, metalness: 0.60, envMap: env, envMapIntensity: 0.65 });
  const matIron = new THREE.MeshStandardMaterial({ color: 0x202326, roughness: 0.46, metalness: 0.65, envMap: env, envMapIntensity: 0.55 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0xe6f4fb, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.18, depthWrite: false, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.9 });
  const matRim = new THREE.MeshStandardMaterial({ color: 0x272a2e, roughness: 0.34, metalness: 0.14, envMap: env, envMapIntensity: 0.50 });
  const matBronze = new THREE.MeshStandardMaterial({ map: bronzeTex(LITE), color: 0x46382a, roughness: 0.34, metalness: 0.70, envMap: env, envMapIntensity: 0.80 });
  const matGrate = new THREE.MeshStandardMaterial({ map: grateTex(), roughness: 0.55, metalness: 0.6 });
  const matCushion = new THREE.MeshStandardMaterial({ color: 0xf0e9d8, roughness: 0.86, metalness: 0.0 });
  const matSoil = new THREE.MeshStandardMaterial({ color: 0x241c14, roughness: 0.96, metalness: 0.0 });
  const matMoss = new THREE.MeshStandardMaterial({ color: 0x3d6e2e, roughness: 0.92, metalness: 0.0 });
  const matBark = new THREE.MeshStandardMaterial({ color: 0x5c4a38, roughness: 0.92, metalness: 0.0 });
  const matVine = new THREE.MeshStandardMaterial({ color: 0x6b5640, roughness: 0.90, metalness: 0.0 });
  const matLeafDark = new THREE.MeshStandardMaterial({ color: 0x214924, roughness: 0.60, metalness: 0.02, side: THREE.DoubleSide });
  const matLeafMid = new THREE.MeshStandardMaterial({ color: 0x32692d, roughness: 0.56, metalness: 0.02, side: THREE.DoubleSide });
  const matLeafBright = new THREE.MeshStandardMaterial({ color: 0x4b8738, roughness: 0.52, metalness: 0.02, side: THREE.DoubleSide });
  const matPine = new THREE.MeshStandardMaterial({ color: 0x1a3b20, roughness: 0.82, metalness: 0.0 });
  const matCyclamen = new THREE.MeshStandardMaterial({ color: 0xfdfcf8, roughness: 0.50, metalness: 0.0, side: THREE.DoubleSide });
  const matPoinRed = new THREE.MeshStandardMaterial({ color: 0xcf1c2e, roughness: 0.45, metalness: 0.02, side: THREE.DoubleSide });
  const matPoinCream = new THREE.MeshStandardMaterial({ color: 0xf6ebd0, roughness: 0.48, metalness: 0.02, side: THREE.DoubleSide });
  const matRedTwig = new THREE.MeshStandardMaterial({ color: 0x942424, roughness: 0.72, metalness: 0.0 });
  const matFloralWhite = new THREE.MeshStandardMaterial({ color: 0xf9f9f5, roughness: 0.66, metalness: 0.0 });
  const matStarWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8e6, emissiveIntensity: 0.42, roughness: 0.35 });
  const matGold = new THREE.MeshStandardMaterial({ color: 0xe6b640, roughness: 0.24, metalness: 0.85, envMap: env, envMapIntensity: 0.9 });
  const matCrimsonOrb = new THREE.MeshStandardMaterial({ color: 0xb01624, roughness: 0.22, metalness: 0.55, envMap: env, envMapIntensity: 0.8 });
  const matStarburst = new THREE.MeshStandardMaterial({ color: 0xffb324, emissive: 0xff9a12, emissiveIntensity: 1.55, roughness: 0.25 });

  // Alpha-cutout feathery botanical textures for palms, sago, tree ferns, and banana leaves
  const matPalmFrond = new THREE.MeshStandardMaterial({ map: palmFrondTex('#2f632a', '#488235'), alphaTest: 0.35, roughness: 0.58, side: THREE.DoubleSide });
  const matSagoFrond = new THREE.MeshStandardMaterial({ map: palmFrondTex('#214b22', '#35692b'), alphaTest: 0.35, roughness: 0.52, side: THREE.DoubleSide });
  const matFernFrond = new THREE.MeshStandardMaterial({ map: palmFrondTex('#458033', '#619e42'), alphaTest: 0.35, roughness: 0.60, side: THREE.DoubleSide });
  const matBananaLeaf = new THREE.MeshStandardMaterial({ map: bananaLeafTex(), alphaTest: 0.35, roughness: 0.48, side: THREE.DoubleSide });

  const waterTex = waterRippleTex();
  const matWater = new THREE.MeshStandardMaterial({
    map: waterTex, color: 0x162428, roughness: 0.06, metalness: 0.42,
    envMap: env, envMapIntensity: 1.25
  });
  const matSplash = new THREE.MeshStandardMaterial({
    color: 0xf2faff, transparent: true, opacity: 0.24, roughness: 0.08, metalness: 0.08, depthWrite: false, side: THREE.DoubleSide
  });

  /* ---------- 1. Grounded Foundation Plinth & Exposed-Aggregate Floor ---------- */
  const plinth = new THREE.Mesh(new THREE.BoxGeometry((x1 - x0) + 1.2, 4.2, (z1 - z0) + 1.2), matStone);
  plinth.position.set(cx, y0 - 2.1, cz);
  plinth.receiveShadow = true;
  grp.add(plinth);

  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.3, z1 - z0), matAgg);
  floorMesh.position.set(cx, y0 + 0.15, cz);
  floorMesh.receiveShadow = true;
  grp.add(floorMesh);
  floors.push({ x0, x1, z0, z1, y: yf });

  const pathMesh = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.3, 8.5), matAgg);
  pathMesh.position.set(912, y0 + 0.15, HQ.z + 23);
  pathMesh.receiveShadow = true;
  grp.add(pathMesh);
  floors.push({ x0: 909.2, x1: 914.8, z0: HQ.z + 18.8, z1: z0 + 0.5, y: yf });

  /* ---------- 2. Perimeter Glazed Conservatory Walls & Open North Doorway ---------- */
  const steelBars = [];
  const dadoH = 0.88;
  const wallTopY = yf + Hwall;

  function addWallSeg(ax, az, bx, bz, hasDoor) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const isZ = Math.abs(dz) > Math.abs(dx);

    if (!hasDoor) {
      const dado = new THREE.Mesh(new THREE.BoxGeometry(isZ ? 0.55 : len, dadoH, isZ ? len : 0.55), matStone);
      dado.position.set(mx, yf + dadoH / 2, mz); dado.castShadow = !LITE; dado.receiveShadow = true; grp.add(dado);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(isZ ? 0.68 : len + 0.04, 0.12, isZ ? len + 0.04 : 0.68), matStoneTrim);
      cap.position.set(mx, yf + dadoH + 0.06, mz); grp.add(cap);
      const paneH = Hwall - dadoH - 0.15;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(len, paneH), matGlass);
      pane.position.set(mx, yf + dadoH + 0.12 + paneH / 2, mz);
      if (isZ) pane.rotation.y = Math.PI / 2;
      pane.renderOrder = 3; grp.add(pane);
      const nSub = Math.max(1, Math.round(len / 2));
      for (let i = 0; i <= nSub; i++) {
        const f = i / nSub, px = ax + dx * f, pz = az + dz * f;
        pushBar(steelBars, px, yf + dadoH + 0.1, pz, px, wallTopY, pz, 0.09, 0.12);
      }
      for (const ty of [yf + 2.6, yf + 4.5, wallTopY]) {
        pushBar(steelBars, ax, ty, az, bx, ty, bz, 0.10, 0.12);
      }
      walls.push({
        x0: Math.min(ax, bx) - 0.3, x1: Math.max(ax, bx) + 0.3,
        z0: Math.min(az, bz) - 0.3, z1: Math.max(az, bz) + 0.3,
        y0: y0, y1: wallTopY + 1
      });
    } else {
      pushBar(steelBars, ax, yf, az, ax, wallTopY, az, 0.18, 0.22);
      pushBar(steelBars, bx, yf, bz, bx, wallTopY, bz, 0.18, 0.22);
      pushBar(steelBars, ax, yf + 3.6, az, bx, yf + 3.6, bz, 0.18, 0.22);
      pushBar(steelBars, ax, wallTopY, az, bx, wallTopY, bz, 0.18, 0.22);
      const tH = Hwall - 3.6;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(len, tH), matGlass);
      pane.position.set(mx, yf + 3.6 + tH / 2, mz); pane.renderOrder = 3; grp.add(pane);
    }
  }

  addWallSeg(x0, z0, 909.8, z0, false);
  addWallSeg(909.8, z0, 914.2, z0, true);
  addWallSeg(914.2, z0, x1, z0, false);
  addWallSeg(x0, z1, x1, z1, false);
  addWallSeg(x0, z0, x0, z1, false);
  addWallSeg(x1, z0, x1, z1, false);

  for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [909.8, z0], [914.2, z0]]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.75, Hwall + 0.5, 0.75), matStone);
    pil.position.set(px, yf + (Hwall + 0.5) / 2, pz); pil.castShadow = !LITE; pil.receiveShadow = true; grp.add(pil);
  }
  for (const zz of [z0, z1]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 1.0, 0.40, 0.85), matStoneTrim);
    c.position.set(cx, wallTopY + 0.20, zz); grp.add(c);
  }
  for (const xx of [x0, x1]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.40, z1 - z0 + 1.0), matStoneTrim);
    c.position.set(xx, wallTopY + 0.20, cz); grp.add(c);
  }

  /* ---------- 3. Soaring Arched Steel-and-Glass Vaulted Roof (Photo 1) ---------- */
  const archY = (t, radOff) => {
    const a = t * Math.PI;
    const rZ = archSpanHalf + (radOff || 0);
    const rY = archRise + (radOff || 0);
    return {
      z: cz - Math.cos(a) * rZ,
      y: wallTopY + 0.45 + Math.sin(a) * rY
    };
  };

  for (const side of [-1, 1]) {
    const zOuter = side < 0 ? z0 : z1;
    const zInner = cz + side * archSpanHalf;
    const yOuter = wallTopY + 0.30;
    const yInner = wallTopY + 0.48;
    const span = Math.abs(zInner - zOuter);
    const slopeLen = Math.hypot(span, yInner - yOuter);
    const gRoof = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, slopeLen), matGlass);
    gRoof.position.set(cx, (yOuter + yInner) / 2, (zOuter + zInner) / 2);
    gRoof.rotation.x = -Math.PI / 2 + (side < 0 ? -1 : 1) * Math.atan2(yInner - yOuter, span);
    gRoof.renderOrder = 3; grp.add(gRoof);
    for (let x = x0; x <= x1 + 0.01; x += 4) {
      pushBar(steelBars, x, yOuter, zOuter, x, yInner, zInner, 0.12, 0.12);
    }
    pushBar(steelBars, x0, (yOuter + yInner) / 2, (zOuter + zInner) / 2, x1, (yOuter + yInner) / 2, (zOuter + zInner) / 2, 0.09, 0.09);
  }

  // Open-web arched steel lattice trusses every 4 m along X
  const nArcSegs = 16;
  const trussDepth = 0.50;
  for (let x = x0; x <= x1 + 0.01; x += 4) {
    for (let i = 0; i < nArcSegs; i++) {
      const t0 = i / nArcSegs, t1 = (i + 1) / nArcSegs;
      const in0 = archY(t0, -trussDepth), in1 = archY(t1, -trussDepth);
      const out0 = archY(t0, 0), out1 = archY(t1, 0);
      pushBar(steelBars, x, in0.y, in0.z, x, in1.y, in1.z, 0.12, 0.12);
      pushBar(steelBars, x, out0.y, out0.z, x, out1.y, out1.z, 0.13, 0.13);
      pushBar(steelBars, x, in0.y, in0.z, x, out0.y, out0.z, 0.065, 0.065);
      pushBar(steelBars, x, in0.y, in0.z, x, out1.y, out1.z, 0.06, 0.06);
    }
    const endIn = archY(1, -trussDepth), endOut = archY(1, 0);
    pushBar(steelBars, x, endIn.y, endIn.z, x, endOut.y, endOut.z, 0.065, 0.065);
  }

  // Longitudinal steel purlins + intermediate glazing mullions
  for (let i = 0; i <= nArcSegs; i++) {
    const p = archY(i / nArcSegs, 0.04);
    const thick = (i === 0 || i === nArcSegs || i === nArcSegs / 2) ? 0.16 : 0.09;
    pushBar(steelBars, x0, p.y, p.z, x1, p.y, p.z, thick, thick);
  }
  for (let x = x0 + 1.33; x < x1 - 0.5; x += 1.333) {
    if (Math.abs((x - x0) % 4) < 0.25) continue;
    for (let i = 0; i < nArcSegs; i += 2) {
      const p0 = archY(i / nArcSegs, 0.06), p1 = archY((i + 2) / nArcSegs, 0.06);
      pushBar(steelBars, x, p0.y, p0.z, x, p1.y, p1.z, 0.05, 0.05);
    }
  }

  // Curved glass vault shell
  {
    const pos = [], idx = [];
    for (let i = 0; i <= nArcSegs; i++) {
      const p = archY(i / nArcSegs, 0.08);
      pos.push(x0, p.y, p.z, x1, p.y, p.z);
    }
    for (let i = 0; i < nArcSegs; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, d, a, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const vaultGlass = new THREE.Mesh(geo, matGlass);
    vaultGlass.renderOrder = 3;
    grp.add(vaultGlass);
  }

  // Glazed arched lunette gable ends at West (x0) and East (x1)
  for (const xe of [x0, x1]) {
    const sh = new THREE.Shape();
    sh.moveTo(-archSpanHalf, 0);
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI;
      sh.lineTo(-Math.cos(a) * archSpanHalf, Math.sin(a) * archRise);
    }
    sh.closePath();
    const lun = new THREE.Mesh(new THREE.ShapeGeometry(sh), matGlass);
    lun.rotation.y = Math.PI / 2;
    lun.position.set(xe, wallTopY + 0.45, cz);
    lun.renderOrder = 3;
    grp.add(lun);
    for (let s = -7; s <= 7; s += 2.33) {
      const h = archRise * Math.sqrt(Math.max(0, 1 - (s / archSpanHalf) ** 2));
      pushBar(steelBars, xe, wallTopY + 0.45, cz + s, xe, wallTopY + 0.45 + h, cz + s, 0.075, 0.075);
    }
  }

  // Slender steel support columns on West foreground left/right bays (Photo 1)
  for (const sx of [904, 908, 944, 948]) {
    for (const sz of [cz - archSpanHalf, cz + archSpanHalf]) {
      const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, Hwall + 0.45, 14), matSteel);
      sc.position.set(sx, yf + (Hwall + 0.45) / 2, sz);
      sc.castShadow = !LITE; grp.add(sc);
    }
  }

  makeInstanced(new THREE.BoxGeometry(1, 1, 1), matSteel, steelBars, grp, !LITE, true);

  /* ---------- 4. Monumental Classical Stone Colonnade & Vines (Photo 2) ---------- */
  const colPositions = [];
  for (const sx of [912, 919, 926, 933, 940]) {
    colPositions.push([sx, cz - archSpanHalf + 0.4]); // North colonnade (z = -348.1)
    colPositions.push([sx, cz + archSpanHalf - 0.4]); // South colonnade (z = -329.9)
  }

  const colShaftGeo = new THREE.CylinderGeometry(0.45, 0.51, Hwall - 0.65, 20);
  const colPlinthGeo = new THREE.BoxGeometry(1.24, 0.34, 1.24);
  const colTorusGeo = new THREE.TorusGeometry(0.49, 0.085, 10, 20);
  const colCapGeo = new THREE.BoxGeometry(1.26, 0.26, 1.26);

  const vineLeafMats = [];
  for (let idx = 0; idx < colPositions.length; idx++) {
    const [cxp, czp] = colPositions[idx];
    const shaft = new THREE.Mesh(colShaftGeo, matStone);
    shaft.position.set(cxp, yf + 0.34 + (Hwall - 0.65) / 2, czp);
    shaft.castShadow = !LITE; shaft.receiveShadow = true; grp.add(shaft);

    const pl = new THREE.Mesh(colPlinthGeo, matStoneTrim);
    pl.position.set(cxp, yf + 0.17, czp); pl.receiveShadow = true; grp.add(pl);

    const tor = new THREE.Mesh(colTorusGeo, matStoneTrim);
    tor.rotation.x = Math.PI / 2; tor.position.set(cxp, yf + 0.40, czp); grp.add(tor);

    const cap = new THREE.Mesh(colCapGeo, matStoneTrim);
    cap.position.set(cxp, yf + Hwall - 0.13, czp); grp.add(cap);

    walls.push({ x0: cxp - 0.56, x1: cxp + 0.56, z0: czp - 0.56, z1: czp + 0.56, y0: y0, y1: yf + Hwall });

    // Organic climbing woody vines spiraling up columns (Photo 2)
    const pts = [];
    const turns = 1.6 + (idx % 3) * 0.35;
    const phase = idx * 1.7;
    for (let k = 0; k <= 18; k++) {
      const f = k / 18;
      const a = phase + f * Math.PI * 2 * turns;
      const r = 0.52 + Math.sin(f * 11) * 0.03;
      pts.push(new THREE.Vector3(cxp + Math.cos(a) * r, yf + 0.35 + f * (Hwall - 0.65), czp + Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.055, 6, false), matVine));
    const pts2 = pts.map((p, k) => new THREE.Vector3(p.x + Math.cos(k) * 0.06, p.y, p.z + Math.sin(k) * 0.06));
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 20, 0.028, 5, false), matVine));

    for (let k = 5; k < pts.length; k++) {
      for (let b = 0; b < 3; b++) {
        const p = pts[k];
        vineLeafMats.push(new THREE.Matrix4().compose(
          new THREE.Vector3(p.x + (rng() - 0.5) * 0.25, p.y + (rng() - 0.5) * 0.22, p.z + (rng() - 0.5) * 0.25),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(rng() * 1.5, rng() * 6.28, rng() * 1.5)),
          new THREE.Vector3(0.16 + rng() * 0.12, 0.12 + rng() * 0.08, 0.16)
        ));
      }
    }
  }
  makeInstanced(new THREE.DodecahedronGeometry(0.5, 0), matLeafMid, vineLeafMats, grp, false, true);

  // Far East End Classical Limestone Portico Colonnade (framing centerpiece Christmas tree, Photo 1!)
  {
    const ex = 949.4;
    const ent = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.05, 20.4), matStoneTrim);
    ent.position.set(ex - 0.5, yf + 5.85, cz); ent.castShadow = !LITE; ent.receiveShadow = true; grp.add(ent);
    const corn = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.34, 21.0), matStone);
    corn.position.set(ex - 0.5, yf + 6.52, cz); grp.add(corn);
    for (const pz of [cz - 8.6, cz - 5.2, cz - 2.7, cz + 2.7, cz + 5.2, cz + 8.6]) {
      const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 5.4, 16), matStone);
      pc.position.set(ex - 0.5, yf + 2.7, pz); pc.castShadow = !LITE; pc.receiveShadow = true; grp.add(pc);
      const pb = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.34, 1.05), matStoneTrim);
      pb.position.set(ex - 0.5, yf + 0.17, pz); grp.add(pb);
    }
    for (const pz of [cz - 6.9, cz + 6.9]) {
      const pw = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 3.4), matStone);
      pw.position.set(ex - 0.3, yf + 0.58, pz); grp.add(pw);
    }
  }

  // Low black wrought-iron balustrade along North & South colonnade garden edges (Photo 2)
  const railBars = [];
  for (const side of [-1, 1]) {
    const rz = cz + side * (archSpanHalf - 1.15);
    pushBar(railBars, 916.5, yf + 0.85, rz, 941.5, yf + 0.85, rz, 0.045, 0.045);
    pushBar(railBars, 916.5, yf + 0.12, rz, 941.5, yf + 0.12, rz, 0.035, 0.035);
    for (let rx = 916.5; rx <= 941.51; rx += 0.45) {
      pushBar(railBars, rx, yf, rz, rx, yf + 0.85, rz, 0.025, 0.025);
    }
  }
  makeInstanced(new THREE.BoxGeometry(1, 1, 1), matIron, railBars, grp, false, true);

  // Cast-iron floor drainage grates set flush into aggregate walkways (Photo 2!)
  for (const [gx, gz] of [[915.4, z0 + 2.2], [924.4, z0 + 2.2], [933.4, z0 + 2.2], [918.0, z1 - 2.2], [932.0, z1 - 2.2]]) {
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.82), matGrate);
    gr.rotation.x = -Math.PI / 2; gr.position.set(gx, yf + 0.015, gz); grp.add(gr);
  }

  /* ---------- 5. Centerpiece Curved Reflecting Pool & Twin Bronze Pedestal Fountains (Photo 1) ---------- */
  {
    const basinCx = 915.0;
    const rx = 5.1, rz = 6.3;

    const poolOutline = (pad) => {
      const sh = new THREE.Shape();
      const chHalf = 1.35 + pad;
      const chEast = 940.5 + pad - cx;
      const chWest = 918.4 - cx;
      sh.moveTo(chWest, chHalf);
      sh.lineTo(chEast, chHalf);
      sh.lineTo(chEast, -chHalf);
      sh.lineTo(chWest, -chHalf);
      sh.lineTo(918.4 + pad - cx, -(rz + pad) * 0.78);
      const bCx = basinCx - cx;
      for (let i = 0; i <= 36; i++) {
        const ang = (-0.40 - (i / 36) * 1.20) * Math.PI;
        sh.lineTo(bCx + Math.cos(ang) * (rx + pad), Math.sin(ang) * (rz + pad));
      }
      sh.closePath();
      return sh;
    };

    const rimGeo = new THREE.ExtrudeGeometry(poolOutline(0.26), { depth: 0.22, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2 });
    rimGeo.rotateX(-Math.PI / 2);
    const rimMesh = new THREE.Mesh(rimGeo, matRim);
    rimMesh.position.set(cx, yf, cz);
    rimMesh.castShadow = !LITE; rimMesh.receiveShadow = true;
    grp.add(rimMesh);

    const waterGeo = new THREE.ShapeGeometry(poolOutline(-0.02));
    waterGeo.rotateX(-Math.PI / 2);
    const waterMesh = new THREE.Mesh(waterGeo, matWater);
    waterMesh.position.set(cx, yf + 0.19, cz);
    waterMesh.receiveShadow = true;
    grp.add(waterMesh);

    walls.push({ x0: 909.6, x1: 918.6, z0: cz - 6.5, z1: cz + 6.5, y0: y0, y1: yf + 1.0 });
    walls.push({ x0: 918.4, x1: 940.8, z0: cz - 1.6, z1: cz + 1.6, y0: y0, y1: yf + 1.0 });
  }

  // Twin Sculpted Dark Bronze Pedestal Overflow Fountains (Photo 1!)
  const fountainAnim = [];
  {
    const profile = [
      new THREE.Vector2(0.45, 0.00),
      new THREE.Vector2(0.40, 0.14),
      new THREE.Vector2(0.29, 0.26),
      new THREE.Vector2(0.25, 0.42),
      new THREE.Vector2(0.23, 1.02),
      new THREE.Vector2(0.30, 1.20),
      new THREE.Vector2(0.54, 1.32),
      new THREE.Vector2(0.78, 1.42),
      new THREE.Vector2(0.81, 1.48),
      new THREE.Vector2(0.74, 1.50),
      new THREE.Vector2(0.60, 1.42),
      new THREE.Vector2(0.05, 1.36)
    ];
    const pedGeo = new THREE.LatheGeometry(profile, 24);
    const bowlWaterGeo = new THREE.CircleGeometry(0.74, 24);
    const veilGeo = new THREE.CylinderGeometry(0.74, 0.77, 1.24, 24, 1, true);
    const rippleGeo = new THREE.RingGeometry(0.50, 1.12, 28);

    for (const [fx, fz] of [[913.6, cz - 3.45], [913.6, cz + 3.45]]) {
      const fGrp = new THREE.Group();
      fGrp.position.set(fx, yf + 0.12, fz);

      const ped = new THREE.Mesh(pedGeo, matBronze);
      ped.castShadow = !LITE; ped.receiveShadow = true; fGrp.add(ped);

      const bw = new THREE.Mesh(bowlWaterGeo, matWater);
      bw.rotation.x = -Math.PI / 2; bw.position.y = 1.46; fGrp.add(bw);

      const veil = new THREE.Mesh(veilGeo, matSplash);
      veil.position.y = 0.82; veil.renderOrder = 4; fGrp.add(veil);

      const ring1 = new THREE.Mesh(rippleGeo, matSplash);
      ring1.rotation.x = -Math.PI / 2; ring1.position.y = 0.09; ring1.renderOrder = 4; fGrp.add(ring1);

      const ring2 = new THREE.Mesh(rippleGeo, matSplash);
      ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.095; ring2.scale.setScalar(1.3); ring2.renderOrder = 4; fGrp.add(ring2);

      grp.add(fGrp);
      fountainAnim.push({ veil, ring1, ring2 });
    }
  }

  /* ---------- 6. Lush Layered Botanical Beds (Photos 1 & 2) ---------- */
  for (const side of [-1, 1]) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.28, 6.2), matSoil);
    bed.position.set(930.2, yf + 0.14, cz + side * 4.75);
    bed.receiveShadow = true; grp.add(bed);
  }

  // A. Dense Crisp White Cyclamen Border edging the entire curved reflecting pool rim (Photo 1!)
  {
    const cycLeaves = [], cycBlooms = [];
    const addCyclamen = (px, pz) => {
      const s = 0.88 + rng() * 0.45;
      cycLeaves.push(new THREE.Matrix4().compose(
        new THREE.Vector3(px, yf + 0.14, pz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rng() * 6.28, 0)),
        new THREE.Vector3(0.26 * s, 0.16 * s, 0.26 * s)
      ));
      for (let b = 0; b < 4; b++) {
        cycBlooms.push(new THREE.Matrix4().compose(
          new THREE.Vector3(px + (rng() - 0.5) * 0.20, yf + 0.28 + rng() * 0.18, pz + (rng() - 0.5) * 0.20),
          new THREE.Quaternion().setFromEuler(new THREE.Euler((rng() - 0.5) * 0.55, rng() * 6.28, (rng() - 0.5) * 0.55)),
          new THREE.Vector3(0.095 * s, 0.15 * s, 0.095 * s)
        ));
      }
    };
    const bCx = 915.0, rx = 5.55, rz = 6.75;
    for (let i = 0; i <= 64; i++) {
      const ang = (-0.42 - (i / 64) * 1.16) * Math.PI;
      const px = bCx + Math.cos(ang) * rx;
      const pz = cz - Math.sin(ang) * rz;
      addCyclamen(px, pz);
      if (i % 2 === 0) addCyclamen(px + Math.cos(ang) * 0.30, pz - Math.sin(ang) * 0.30);
    }
    makeInstanced(new THREE.DodecahedronGeometry(1, 0), matLeafDark, cycLeaves, grp, false, true);
    makeInstanced(new THREE.ConeGeometry(0.9, 1.8, 5), matCyclamen, cycBlooms, grp, false, true);
  }

  // B. Vibrant Red & Cream-White Poinsettia Beds (Photos 1 & 2!)
  {
    const poinRed = [], poinCream = [], poinLeaves = [];
    const addPoinsettia = (px, py, pz, isCream) => {
      const s = 0.85 + rng() * 0.45;
      poinLeaves.push(new THREE.Matrix4().compose(
        new THREE.Vector3(px, py + 0.16, pz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rng() * 6.28, 0)),
        new THREE.Vector3(0.30 * s, 0.22 * s, 0.30 * s)
      ));
      const target = isCream ? poinCream : poinRed;
      for (let b = 0; b < 3; b++) {
        target.push(new THREE.Matrix4().compose(
          new THREE.Vector3(px + (rng() - 0.5) * 0.18, py + 0.38 + rng() * 0.22, pz + (rng() - 0.5) * 0.18),
          new THREE.Quaternion().setFromEuler(new THREE.Euler((rng() - 0.5) * 0.45, rng() * 6.28, (rng() - 0.5) * 0.45)),
          new THREE.Vector3(0.28 * s, 0.09 * s, 0.28 * s)
        ));
      }
    };

    for (const side of [-1, 1]) {
      for (let row = 0; row < 5; row++) {
        const px0 = 918.0 + row * 0.62;
        const isCream = row < 2;
        for (let z = 1.85; z <= 6.8; z += 0.48) {
          addPoinsettia(px0 + (rng() - 0.5) * 0.30, yf + 0.24 + row * 0.08, cz + side * (z + (rng() - 0.5) * 0.18), isCream);
        }
      }
      for (let px = 916.8; px <= 936.5; px += 0.52) {
        addPoinsettia(px + (rng() - 0.5) * 0.22, yf + 0.22, cz + side * (7.2 + (rng() - 0.5) * 0.55), false);
        if (side < 0 && px < 929) {
          addPoinsettia(px + (rng() - 0.5) * 0.22, yf + 0.28, cz + side * (6.4 + (rng() - 0.5) * 0.45), false);
        }
      }
    }
    makeInstanced(new THREE.DodecahedronGeometry(1, 0), matLeafDark, poinLeaves, grp, false, true);
    makeInstanced(new THREE.CylinderGeometry(1.0, 0.25, 0.6, 6), matPoinRed, poinRed, grp, false, true);
    makeInstanced(new THREE.CylinderGeometry(1.0, 0.25, 0.6, 6), matPoinCream, poinCream, grp, false, true);
  }

  // C. Ornamental Red-Twig / Burgundy Grasses behind the poinsettias (Photo 1)
  {
    const twigs = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 55; i++) {
        const px = 921.2 + rng() * 3.4;
        const pz = cz + side * (1.9 + rng() * 4.6);
        const h = 1.1 + rng() * 1.2;
        pushBar(twigs, px, yf + 0.24, pz, px + (rng() - 0.5) * 0.45, yf + 0.24 + h, pz + (rng() - 0.5) * 0.45, 0.034, 0.034);
      }
    }
    makeInstanced(new THREE.BoxGeometry(1, 1, 1), matRedTwig, twigs, grp, false, false);
  }

  // D. Sculpted Smooth Green Moss / Boxwood Domes (Photo 2!)
  {
    const mossSpecs = [
      [921.5, cz - 5.4, 1.18, 0.76], [923.4, cz - 4.9, 1.42, 0.96], [925.2, cz - 5.6, 1.08, 0.70],
      [922.6, cz - 6.1, 0.88, 0.58], [926.8, cz - 5.1, 1.24, 0.82], [920.2, cz - 5.9, 0.82, 0.55],
      [925.0, cz + 5.2, 1.15, 0.75], [927.2, cz + 5.6, 0.95, 0.62]
    ];
    const domeGeo = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
    for (const [mx, mz, mr, mh] of mossSpecs) {
      const m = new THREE.Mesh(domeGeo, matMoss);
      m.position.set(mx, yf + 0.18, mz); m.scale.set(mr, mh, mr * 0.92);
      m.castShadow = !LITE; m.receiveShadow = true; grp.add(m);
    }
  }

  // E. Towering Queen Palms with Feathery Alpha-Cutout Pinnate Fronds (Photo 1!)
  function addQueenPalm(px, pz, h, leanX, leanZ) {
    const segs = 7;
    let curX = px, curY = yf + 0.2, curZ = pz;
    for (let i = 0; i < segs; i++) {
      const f0 = i / segs, f1 = (i + 1) / segs;
      const nx = px + leanX * f1 * f1, ny = yf + 0.2 + h * f1, nz = pz + leanZ * f1 * f1;
      const rBot = 0.24 * (1 - f0 * 0.42), rTop = 0.24 * (1 - f1 * 0.42);
      const len = Math.hypot(nx - curX, ny - curY, nz - curZ);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len + 0.08, 10), matBark);
      cyl.position.set((curX + nx) / 2, (curY + ny) / 2, (curZ + nz) / 2);
      cyl.quaternion.setFromUnitVectors(_up, new THREE.Vector3(nx - curX, ny - curY, nz - curZ).normalize());
      cyl.castShadow = !LITE; grp.add(cyl);
      curX = nx; curY = ny; curZ = nz;
    }
    const nFronds = LITE ? 12 : 18;
    for (let i = 0; i < nFronds; i++) {
      const yaw = (i / nFronds) * Math.PI * 2 + rng() * 0.25;
      const pitch = -0.30 - (i % 3) * 0.30;
      const fLen = 3.6 + rng() * 1.5;
      const fGeo = new THREE.PlaneGeometry(1.45, fLen, 1, 7);
      const pos = fGeo.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const u = (pos.getY(k) + fLen / 2) / fLen;
        pos.setZ(k, -u * u * 1.75);
      }
      fGeo.translate(0, fLen / 2, 0); fGeo.computeVertexNormals();
      const fr = new THREE.Mesh(fGeo, matPalmFrond);
      fr.position.set(curX, curY - 0.12, curZ);
      fr.rotation.set(pitch, yaw, 0, 'YXZ');
      grp.add(fr);
    }
  }
  addQueenPalm(925.5, cz - 3.6, 9.2, -0.6, 0.4);
  addQueenPalm(928.8, cz - 2.6, 10.0, 0.4, -0.3);
  addQueenPalm(931.5, cz - 4.8, 8.4, -0.4, 0.3);
  addQueenPalm(935.0, cz + 4.4, 8.2, -0.3, -0.4);

  // F. Giant Bird-of-Paradise / Banana-Leaf Fan Clusters (Photo 1 left side!)
  function addBananaCluster(px, pz, scale) {
    const g = new THREE.Group(); g.position.set(px, yf + 0.22, pz);
    const n = 10;
    for (let i = 0; i < n; i++) {
      const yaw = (i / n) * Math.PI * 2 + rng() * 0.3;
      const len = (2.8 + rng() * 2.1) * scale;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.055, len * 0.55, 5), matLeafMid);
      stem.position.y = len * 0.27;
      const bladeGeo = new THREE.PlaneGeometry(0.95 * scale, len * 0.72, 1, 5);
      const pos = bladeGeo.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const u = (pos.getY(k) + len * 0.36) / (len * 0.72);
        pos.setZ(k, -u * u * 0.85 * scale);
      }
      bladeGeo.translate(0, len * 0.65, 0); bladeGeo.computeVertexNormals();
      const leaf = new THREE.Mesh(bladeGeo, matBananaLeaf);
      const holder = new THREE.Group();
      holder.rotation.set(-0.30 - rng() * 0.44, yaw, 0, 'YXZ');
      holder.add(stem, leaf); g.add(holder);
    }
    grp.add(g);
  }
  addBananaCluster(918.8, cz - 5.2, 1.15);
  addBananaCluster(921.8, cz - 4.4, 1.05);
  addBananaCluster(924.8, cz - 6.0, 0.95);

  // G. Broad Dramatic Arched Sago Palm (Cycad) on Right Foreground (Photo 1 right side!)
  function addSagoPalm(px, pz, scale) {
    const g = new THREE.Group(); g.position.set(px, yf + 0.22, pz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.42 * scale, 1.35 * scale, 12), matBark);
    trunk.position.y = 0.68 * scale; trunk.castShadow = !LITE; g.add(trunk);
    const nF = LITE ? 18 : 28;
    for (let i = 0; i < nF; i++) {
      const tier = i < nF / 2 ? 0 : 1;
      const yaw = (i / (nF / 2)) * Math.PI * 2 + tier * 0.2;
      const len = (2.4 + tier * 0.5) * scale;
      const fGeo = new THREE.PlaneGeometry(0.88 * scale, len, 1, 6);
      const pos = fGeo.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const u = (pos.getY(k) + len / 2) / len;
        pos.setZ(k, -u * u * 1.25 * scale);
      }
      fGeo.translate(0, len / 2, 0); fGeo.computeVertexNormals();
      const fr = new THREE.Mesh(fGeo, matSagoFrond);
      fr.position.y = 1.25 * scale;
      fr.rotation.set(-0.55 - tier * 0.38, yaw, 0, 'YXZ');
      g.add(fr);
    }
    grp.add(g);
  }
  addSagoPalm(922.0, cz + 4.8, 1.18);
  addSagoPalm(929.5, cz + 5.4, 0.88);

  // H. Graceful Tree Ferns along North Colonnade (Photo 2!)
  function addTreeFern(px, pz, h) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, h, 8), matBark);
    tr.position.set(px, yf + 0.2 + h / 2, pz); grp.add(tr);
    for (let i = 0; i < 12; i++) {
      const yaw = (i / 12) * Math.PI * 2 + rng() * 0.3;
      const fLen = 2.0 + rng() * 0.5;
      const fGeo = new THREE.PlaneGeometry(0.92, fLen, 1, 5);
      const pos = fGeo.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const u = (pos.getY(k) + fLen / 2) / fLen;
        pos.setZ(k, -u * u * 0.82);
      }
      fGeo.translate(0, fLen / 2, 0); fGeo.computeVertexNormals();
      const fr = new THREE.Mesh(fGeo, matFernFrond);
      fr.position.set(px, yf + 0.15 + h, pz);
      fr.rotation.set(-1.10, yaw, 0, 'YXZ');
      grp.add(fr);
    }
  }
  addTreeFern(922.0, cz - 3.6, 3.5);
  addTreeFern(926.0, cz - 3.8, 4.0);
  addTreeFern(930.0, cz - 3.5, 3.4);
  addTreeFern(935.0, cz - 4.5, 3.8);

  // Lush evergreen ficus / olive trees framing the right (South) side & far corners (Photo 1)
  const canopyMats = [];
  for (const [tx, tz, th, tr] of [
    [926.5, cz + 6.0, 5.6, 2.3], [931.5, cz + 5.8, 6.2, 2.5], [937.5, cz + 5.2, 5.8, 2.2],
    [938.5, cz - 5.2, 6.0, 2.3], [942.0, cz - 5.8, 5.2, 1.9], [942.0, cz + 5.8, 5.4, 2.0]
  ]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, th * 0.65, 8), matBark);
    trunk.position.set(tx, yf + 0.2 + th * 0.32, tz); grp.add(trunk);
    for (let k = 0; k < 7; k++) {
      canopyMats.push(new THREE.Matrix4().compose(
        new THREE.Vector3(tx + (rng() - 0.5) * tr, yf + th * 0.6 + (rng() - 0.3) * tr * 0.75, tz + (rng() - 0.5) * tr),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rng() * 3, rng() * 3, rng() * 3)),
        new THREE.Vector3(tr * (0.45 + rng() * 0.3), tr * (0.40 + rng() * 0.25), tr * (0.45 + rng() * 0.3))
      ));
    }
  }
  makeInstanced(new THREE.DodecahedronGeometry(1, 1), matLeafDark, canopyMats, grp, !LITE, true);

  // Overhead hanging trailing fern sprays cascading softly from foreground glass roof trusses (top of Photo 1!)
  {
    const hGeo = new THREE.PlaneGeometry(0.85, 2.2, 1, 5);
    const pos = hGeo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const u = (1.1 - pos.getY(k)) / 2.2; // 0 at top, 1 at bottom tip
      pos.setZ(k, Math.sin(u * Math.PI) * 0.28);
    }
    hGeo.computeVertexNormals();
    const hangMats = [];
    for (let i = 0; i < 28; i++) {
      const hx = 907.5 + rng() * 7.5;
      const hz = cz + (rng() - 0.5) * 10.0;
      const hy = wallTopY + 4.6 + rng() * 0.9;
      hangMats.push(new THREE.Matrix4().compose(
        new THREE.Vector3(hx, hy - 0.9, hz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI + (rng() - 0.5) * 0.25, rng() * 6.28, (rng() - 0.5) * 0.25)),
        new THREE.Vector3(0.85 + rng() * 0.5, 0.85 + rng() * 0.6, 1)
      ));
    }
    makeInstanced(hGeo, matFernFrond, hangMats, grp, false, false);
  }

  /* ---------- 7. Holiday Conservatory Accents (Photos 1 & 2) ---------- */
  const orbCrimson = [], orbGold = [];

  function addChristmasTree(px, pz, totalH, baseR, withStarburst) {
    const tGrp = new THREE.Group();
    tGrp.position.set(px, yf + 0.15, pz);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, totalH * 0.25, 8), matBark);
    tr.position.y = totalH * 0.12; tGrp.add(tr);
    const tiers = 10;
    for (let i = 0; i < tiers; i++) {
      const f = i / tiers;
      const r = baseR * (1 - f * 0.84);
      const h = (totalH / tiers) * 1.9;
      const y = totalH * 0.12 + f * (totalH * 0.82);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), matPine);
      cone.position.y = y; cone.rotation.y = i * 0.42;
      cone.castShadow = !LITE; cone.receiveShadow = true;
      tGrp.add(cone);

      const nOrbs = Math.max(4, Math.round(15 * (1 - f * 0.70)));
      for (let k = 0; k < nOrbs; k++) {
        const a = (k / nOrbs) * Math.PI * 2 + i * 0.7;
        const rr = r * 0.87;
        const ox = px + Math.cos(a) * rr;
        const oy = yf + 0.15 + y - h * 0.28 + (rng() - 0.5) * 0.22;
        const oz = pz + Math.sin(a) * rr;
        const sc = 0.088 + rng() * 0.045;
        const m = new THREE.Matrix4().compose(new THREE.Vector3(ox, oy, oz), new THREE.Quaternion(), new THREE.Vector3(sc, sc * (k % 3 === 0 ? 1.5 : 1.0), sc));
        if (k % 2 === 0) orbCrimson.push(m); else orbGold.push(m);
      }
    }

    if (withStarburst) {
      const topY = totalH + 0.38;
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), matStarburst);
      core.position.y = topY; tGrp.add(core);
      for (let r = 0; r < 16; r++) {
        const ray = new THREE.Mesh(new THREE.ConeGeometry(0.07, 1.15, 5), matStarburst);
        ray.position.y = topY;
        ray.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
        tGrp.add(ray);
      }
      const glow = new THREE.PointLight(0xffb84d, 1.5, 18);
      glow.position.set(0, topY, 0); tGrp.add(glow);
    }
    grp.add(tGrp);
  }

  // Centerpiece tall Christmas tree framed by the far East classical portico (Photo 1!)
  addChristmasTree(944.4, cz, 7.6, 2.25, true);
  // Second richly decorated Christmas tree beside the North stone column bay (Photo 2!)
  addChristmasTree(919.4, cz - 6.6, 5.3, 1.38, false);

  makeInstanced(new THREE.SphereGeometry(1, 10, 8), matCrimsonOrb, orbCrimson, grp, false, false);
  makeInstanced(new THREE.SphereGeometry(1, 10, 8), matGold, orbGold, grp, false, false);

  // Hanging White Floral Pomander Spheres (Photo 2!)
  {
    const sphereCenters = [
      [918.6, yf + 5.2, cz - 7.8, 0.56],
      [919.8, yf + 4.8, cz - 7.1, 0.58],
      [921.2, yf + 4.6, cz - 6.3, 0.62],
      [924.2, yf + 4.0, cz - 6.0, 0.54],
      [925.8, yf + 4.9, cz - 6.8, 0.56],
      [927.5, yf + 4.0, cz - 6.2, 0.55],
      [931.0, yf + 4.6, cz - 6.8, 0.56],
      [920.5, yf + 4.8, cz + 6.8, 0.56],
      [926.0, yf + 4.5, cz + 6.6, 0.56],
      [932.0, yf + 4.9, cz + 6.8, 0.56]
    ];
    const floretMats = [], wireBars = [];
    for (const [sx, sy, sz, sr] of sphereCenters) {
      const core = new THREE.Mesh(new THREE.SphereGeometry(sr * 0.86, 12, 10), matFloralWhite);
      core.position.set(sx, sy, sz); grp.add(core);
      const nFl = LITE ? 16 : 28;
      for (let i = 0; i < nFl; i++) {
        const y = 1 - (i / (nFl - 1)) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const th = i * 2.3999632;
        const fx = sx + Math.cos(th) * rad * sr * 0.88;
        const fy = sy + y * sr * 0.88;
        const fz = sz + Math.sin(th) * rad * sr * 0.88;
        const fs = sr * (0.26 + rng() * 0.08);
        floretMats.push(new THREE.Matrix4().compose(
          new THREE.Vector3(fx, fy, fz),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(rng() * 3, rng() * 3, rng() * 3)),
          new THREE.Vector3(fs, fs, fs)
        ));
      }
      pushBar(wireBars, sx, sy + sr * 0.8, sz, sx, wallTopY + 3.0, sz, 0.018, 0.018);
    }
    makeInstanced(new THREE.DodecahedronGeometry(1, 0), matFloralWhite, floretMats, grp, false, true);

    // Suspended White 3D Moravian Stars near glass trusses (Photo 2!)
    const starPositions = [
      [920.2, yf + 6.4, cz - 7.3, 0.42],
      [923.4, yf + 6.6, cz - 6.8, 0.36],
      [927.2, yf + 6.4, cz - 7.0, 0.38],
      [921.5, yf + 6.5, cz + 7.0, 0.38],
      [928.5, yf + 6.5, cz + 6.8, 0.38],
      [936.0, yf + 6.8, cz, 0.46]
    ];
    const starGeo = new THREE.OctahedronGeometry(1, 0);
    for (const [sx, sy, sz, sr] of starPositions) {
      const sGrp = new THREE.Group();
      sGrp.position.set(sx, sy, sz);
      for (const [rx, ry, rz] of [[0, 0, 0], [0.78, 0.78, 0], [0, 0.78, 0.78]]) {
        const p = new THREE.Mesh(starGeo, matStarWhite);
        p.scale.set(sr * 0.35, sr, sr * 0.35); p.rotation.set(rx, ry, rz);
        sGrp.add(p);
      }
      grp.add(sGrp);
      pushBar(wireBars, sx, sy + sr * 0.5, sz, sx, wallTopY + 3.6, sz, 0.015, 0.015);
    }
    makeInstanced(new THREE.BoxGeometry(1, 1, 1), matSteel, wireBars, grp, false, false);
  }

  /* ---------- 8. Empty Wrought-Iron Conservatory Chairs with Cream Cushions (ZERO PEOPLE!) ---------- */
  function addGardenChair(px, pz, yawDeg) {
    const ch = new THREE.Group();
    ch.position.set(px, yf, pz);
    ch.rotation.y = THREE.MathUtils.degToRad(yawDeg);
    const frameBars = [];
    const w = 0.54, d = 0.52, seatY = 0.46, backY = 0.98;
    for (const lx of [-w / 2, w / 2]) for (const lz of [-d / 2, d / 2]) {
      pushBar(frameBars, lx, 0, lz, lx, lz < 0 ? backY : seatY, lz, 0.028, 0.028);
    }
    pushBar(frameBars, -w / 2, seatY, -d / 2, w / 2, seatY, -d / 2, 0.028, 0.028);
    pushBar(frameBars, -w / 2, seatY, d / 2, w / 2, seatY, d / 2, 0.028, 0.028);
    pushBar(frameBars, -w / 2, seatY, -d / 2, -w / 2, seatY, d / 2, 0.028, 0.028);
    pushBar(frameBars, w / 2, seatY, -d / 2, w / 2, seatY, d / 2, 0.028, 0.028);
    pushBar(frameBars, -w / 2, backY, -d / 2, w / 2, backY, -d / 2, 0.030, 0.030);
    pushBar(frameBars, -w / 2, seatY + 0.04, -d / 2, w / 2, backY - 0.04, -d / 2, 0.024, 0.024);
    pushBar(frameBars, w / 2, seatY + 0.04, -d / 2, -w / 2, backY - 0.04, -d / 2, 0.024, 0.024);
    makeInstanced(new THREE.BoxGeometry(1, 1, 1), matIron, frameBars, ch, !LITE, true);
    const cush = new THREE.Mesh(new THREE.BoxGeometry(w - 0.03, 0.08, d - 0.03), matCushion);
    cush.position.set(0, seatY + 0.048, 0); cush.castShadow = !LITE; cush.receiveShadow = true;
    ch.add(cush);
    grp.add(ch);
  }
  // Empty chairs arranged neatly along North colonnade walkway (Photo 2, strictly ZERO people!)
  addGardenChair(915.2, cz - 10.2, 18);
  addGardenChair(916.2, cz - 10.0, 28);
  addGardenChair(917.3, cz - 9.8, 36);
  addGardenChair(918.5, cz - 9.9, 14);
  // Two empty chairs on South colonnade walkway
  addGardenChair(918.0, cz + 9.4, 170);
  addGardenChair(919.2, cz + 9.4, 190);

  /* ---------- 9. Bright Daylight Conservatory Lighting ---------- */
  const dl1 = new THREE.PointLight(0xfffaf0, 1.0, 44);
  dl1.position.set(914, yf + 9.5, cz); grp.add(dl1);

  const dl2 = new THREE.PointLight(0xf6faff, 0.95, 44);
  dl2.position.set(932, yf + 9.8, cz); grp.add(dl2);

  const dl3 = new THREE.PointLight(0xfff4e0, 0.80, 28);
  dl3.position.set(921, yf + 5.6, cz - 9.5); grp.add(dl3);

  /* ---------- 10. Subtle Fountain Water & Ripple Animation ---------- */
  W3D.tickConservatory = function tickConservatory(t) {
    const s = t * 0.001;
    waterTex.offset.set(s * 0.015, Math.sin(s * 0.35) * 0.012);
    for (let i = 0; i < fountainAnim.length; i++) {
      const f = fountainAnim[i];
      const p1 = (s * 0.65 + i * 0.5) % 1;
      const p2 = (s * 0.65 + i * 0.5 + 0.5) % 1;
      f.ring1.scale.setScalar(0.85 + p1 * 0.75);
      f.ring2.scale.setScalar(0.85 + p2 * 0.75);
      f.veil.rotation.y = s * 0.45 * (i === 0 ? 1 : -1);
    }
  };

  /* ---------- 11. Export Metadata ---------- */
  W3D.conservatory = { x: 905.2, y: yf, z: cz, x0, x1, z0, z1 };
  W3D.bankConservatoryReady = true;
};
})();
