import * as THREE from 'three';

// ============================================================================
// UNIFIED WORLD MAP (1 unit = 1 km in Web Mercator, centered near Atlantic/Europe)
// Seamlessly connects all public 3D/VR builds on one continuously zoomable Earth:
//   - Rhenania (8 x 5 km Groene Hart Oval, NL)
//   - Danubia (16 x 16 km Danube Federal Diamond, AT/SK/HU)
//   - Nordia (10 km Circular Northern Capital, NO/SE)
//   - Albion (12 km Federal Octagon, Venonis Core, UK)
//   - Palaces & Conservatory (14 Walkable Classical Palaces)
//   - Fowling Pond (~1600 Historic Landscape, Raynham, MA)
//   - Washington, D.C. (Restored 10 x 10-mile Federal Diamond & White House)
// ============================================================================

const WORLD_KM = 40075.016686;
const HALF_WORLD = WORLD_KM / 2;
const ORIGIN_X = -2000;
const ORIGIN_Z = -6300;
const MAX_LAT = 85.05112878;

export function latLonToXZ(lat, lon) {
  const cLat = Math.max(-MAX_LAT, Math.min(MAX_LAT, lat));
  const x = (lon / 180) * HALF_WORLD - ORIGIN_X;
  const rad = (cLat * Math.PI) / 180;
  const mercY = Math.log(Math.tan(Math.PI / 4 + rad / 2)) * (WORLD_KM / (2 * Math.PI));
  const z = -mercY - ORIGIN_Z;
  return [x, z];
}

export function xzToLatLon(x, z) {
  const wx = x + ORIGIN_X;
  const mercY = -(z + ORIGIN_Z);
  const lon = (wx / HALF_WORLD) * 180;
  const lat = (2 * Math.atan(Math.exp((mercY * 2 * Math.PI) / WORLD_KM)) - Math.PI / 2) * (180 / Math.PI);
  return [lat, lon];
}

export const WORLD_BUILDS = [
  {
    id: 'tristate',
    spot: 'rhenania',
    name: 'Rhenania',
    subtitle: '8 × 5 km Oval · Netherlands',
    lat: 52.0850,
    lon: 4.8000,
    color: 0xC59B27,
    accent: 0x9E1B32,
    enterView: 't-overview',
    localScaleKm: 12,
  },
  {
    id: 'albion',
    spot: 'albion',
    name: 'Albion',
    subtitle: '12 km Venonis Core · UK',
    lat: 52.4956,
    lon: -1.3206,
    color: 0xC59B27,
    accent: 0x9E1B32,
    enterView: 'a-overview',
    localScaleKm: 12,
  },
  {
    id: 'nordia',
    spot: 'nordia',
    name: 'Nordia',
    subtitle: '10 km Circle · Norway–Sweden',
    lat: 59.0975,
    lon: 11.2706,
    color: 0xC59B27,
    accent: 0x9E1B32,
    enterView: 'n-overview',
    localScaleKm: 10,
  },
  {
    id: 'danubia',
    spot: 'danubia',
    name: 'Danubia',
    subtitle: '16 × 16 km Diamond · Danube',
    lat: 48.0270,
    lon: 17.1605,
    color: 0xC59B27,
    accent: 0x9E1B32,
    enterView: 'd-overview',
    localScaleKm: 16,
  },
  {
    id: 'palaces',
    spot: 'palaces',
    name: 'Palaces',
    subtitle: '14 Palaces & Conservatory',
    lat: 51.8419,
    lon: -1.3614,
    color: 0xD9B33C,
    accent: 0x13294B,
    enterView: null,
    localScaleKm: 4,
  },
  {
    id: 'fowling',
    spot: 'fowling',
    name: 'Fowling Pond',
    subtitle: 'Raynham, MA · ~1600',
    lat: 41.9330,
    lon: -71.0450,
    color: 0x9E1B32,
    accent: 0xC59B27,
    enterView: 'overview',
    localScaleKm: 7,
  },
  {
    id: 'dc',
    spot: 'dc',
    name: 'Washington, D.C.',
    subtitle: '10 × 10-mi Diamond · White House',
    lat: 38.8977,
    lon: -77.0365,
    color: 0x9E1B32,
    accent: 0xC59B27,
    externalUrl: '/dc-vr/',
    localScaleKm: 16,
  },
].map((b) => {
  const [x, z] = latLonToXZ(b.lat, b.lon);
  return { ...b, x, z };
});

function makePinLabel(title, subtitle) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  c.width = 512;
  c.height = 128;
  g.clearRect(0, 0, c.width, c.height);

  g.fillStyle = 'rgba(19, 41, 75, 0.94)';
  g.beginPath();
  g.roundRect(10, 10, c.width - 20, c.height - 20, 26);
  g.fill();
  g.strokeStyle = '#C59B27';
  g.lineWidth = 6;
  g.stroke();

  g.fillStyle = '#9E1B32';
  g.beginPath();
  g.roundRect(22, 26, 12, c.height - 52, 6);
  g.fill();

  g.fillStyle = '#ffffff';
  g.font = 'bold 42px system-ui, -apple-system, Segoe UI, sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(title, 50, 48);

  g.fillStyle = '#f2d98d';
  g.font = '600 24px system-ui, -apple-system, Segoe UI, sans-serif';
  g.fillText(subtitle, 50, 90);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildWorldMap() {
  const group = new THREE.Group();
  group.name = 'unified-world-map';
  group.visible = false;

  // 1. Deep ocean base plane beneath all tiles
  const oceanGeo = new THREE.PlaneGeometry(WORLD_KM * 1.4, WORLD_KM * 1.4);
  const oceanMat = new THREE.MeshBasicMaterial({ color: 0x0b1d35 });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(-ORIGIN_X, -8.0, -ORIGIN_Z);
  group.add(ocean);

  // Subtle lat/lon graticule grid
  const gridMat = new THREE.LineBasicMaterial({ color: 0x1e3c63, transparent: true, opacity: 0.32, depthWrite: false });
  const gridPts = [];
  for (let lon = -165; lon <= 165; lon += 15) {
    const [x1, z1] = latLonToXZ(-65, lon);
    const [x2, z2] = latLonToXZ(75, lon);
    gridPts.push(x1, -4.0, z1, x2, -4.0, z2);
  }
  for (let lat = -60; lat <= 75; lat += 15) {
    const [x1, z1] = latLonToXZ(lat, -175);
    const [x2, z2] = latLonToXZ(lat, 175);
    gridPts.push(x1, -4.0, z1, x2, -4.0, z2);
  }
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
  group.add(new THREE.LineSegments(gridGeo, gridMat));

  // 2. Slippy ESRI World Imagery tile layers (z=2 permanent base + single active detail zoom)
  const baseTileGroup = new THREE.Group();
  const detailTileGroup = new THREE.Group();
  group.add(baseTileGroup, detailTileGroup);

  const texLoader = new THREE.TextureLoader();
  texLoader.setCrossOrigin('anonymous');

  const tileCache = new Map();
  const MAX_CACHE = 140;
  let frameTick = 0;

  function tileSizeKm(z) {
    return WORLD_KM / (1 << z);
  }

  function createTileMesh(z, tx, ty, isBase) {
    const size = tileSizeKm(z);
    const geo = new THREE.PlaneGeometry(size * 1.004, size * 1.004);
    const y = isBase ? 0.0 : 1.0 + (z - 2) * 0.18;
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: !isBase,
      opacity: isBase ? 1.0 : 0.0,
      polygonOffset: true,
      polygonOffsetFactor: isBase ? 0 : -2,
      polygonOffsetUnits: isBase ? 0 : -2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    const wx = -HALF_WORLD + (tx + 0.5) * size;
    const mercY = HALF_WORLD - (ty + 0.5) * size;
    mesh.position.set(wx - ORIGIN_X, y, -mercY - ORIGIN_Z);
    mesh.visible = isBase;

    const key = z + '/' + tx + '/' + ty;
    const entry = { key, mesh, z, isBase, loaded: false, lastUsed: ++frameTick };
    const url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + z + '/' + ty + '/' + tx;
    texLoader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.generateMipmaps = true;
        mat.map = tex;
        mat.opacity = 1.0;
        mat.transparent = false;
        mat.needsUpdate = true;
        entry.loaded = true;
      },
      undefined,
      () => { entry.loaded = false; }
    );
    (isBase ? baseTileGroup : detailTileGroup).add(mesh);
    return entry;
  }

  let baseInitialized = false;
  function ensureBaseTiles() {
    if (baseInitialized) return;
    baseInitialized = true;
    const z = 2;
    const n = 1 << z;
    for (let tx = 0; tx < n; tx++) {
      for (let ty = 0; ty < n; ty++) {
        const entry = createTileMesh(z, tx, ty, true);
        tileCache.set(entry.key, entry);
      }
    }
  }

  function evictOldTiles(keepZ) {
    if (tileCache.size <= MAX_CACHE) return;
    const candidates = [];
    for (const entry of tileCache.values()) {
      if (!entry.isBase && entry.z !== keepZ) candidates.push(entry);
    }
    candidates.sort((a, b) => a.lastUsed - b.lastUsed);
    while (tileCache.size > MAX_CACHE && candidates.length) {
      const e = candidates.shift();
      detailTileGroup.remove(e.mesh);
      e.mesh.geometry.dispose();
      if (e.mesh.material.map) e.mesh.material.map.dispose();
      e.mesh.material.dispose();
      tileCache.delete(e.key);
    }
  }

  // 3. Capital footprints & High-Speed Rail corridors
  const overlayGroup = new THREE.Group();
  group.add(overlayGroup);

  function addGeoLine(coords, color, y = 3.2, widthKm = 18) {
    const pts = [];
    for (const c of coords) {
      const [x, z] = latLonToXZ(c[1], c[0]);
      pts.push([x, z]);
    }
    if (pts.length < 2) return;
    const pos = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      let dx = next[0] - prev[0], dz = next[1] - prev[1];
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      const nx = -dz * (widthKm * 0.5), nz = dx * (widthKm * 0.5);
      pos.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz);
      if (i < pts.length - 1) {
        const b = i * 2;
        idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    });
    const ribbon = new THREE.Mesh(geo, mat);
    ribbon.renderOrder = 6;
    overlayGroup.add(ribbon);
  }

  function addGeoPolygon(ring, fillColor, strokeColor, y = 3.5) {
    if (!ring || ring.length < 3) return;
    const shape = new THREE.Shape();
    const linePts = [];
    ring.forEach((c, idx) => {
      const [x, z] = latLonToXZ(c[1], c[0]);
      if (idx === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
      linePts.push(new THREE.Vector3(x, y + 0.3, z));
    });
    const fillGeo = new THREE.ShapeGeometry(shape);
    const fillMat = new THREE.MeshBasicMaterial({
      color: fillColor,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    const fillMesh = new THREE.Mesh(fillGeo, fillMat);
    fillMesh.rotation.x = -Math.PI / 2;
    fillMesh.position.y = y;
    fillMesh.renderOrder = 4;
    overlayGroup.add(fillMesh);

    const outlineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
    const outlineMat = new THREE.LineBasicMaterial({ color: strokeColor, depthWrite: false });
    const outline = new THREE.Line(outlineGeo, outlineMat);
    outline.renderOrder = 6;
    overlayGroup.add(outline);
  }

  function addDiamondKm(lat, lon, sideKm, fillColor, strokeColor) {
    const [cx, cz] = latLonToXZ(lat, lon);
    const diagHalf = (sideKm * Math.SQRT2) / 2 / Math.cos((lat * Math.PI) / 180);
    const ptsXZ = [
      [cx, cz - diagHalf],
      [cx + diagHalf, cz],
      [cx, cz + diagHalf],
      [cx - diagHalf, cz],
      [cx, cz - diagHalf],
    ];
    const ring = ptsXZ.map(([x, z]) => {
      const [la, lo] = xzToLatLon(x, z);
      return [lo, la];
    });
    addGeoPolygon(ring, fillColor, strokeColor, 3.6);
  }

  addDiamondKm(38.8977, -77.0365, 16.093, 0x9E1B32, 0xC59B27);
  addDiamondKm(41.9330, -71.0450, 6.2, 0x9E1B32, 0xC59B27);

  function addCurvedLink(lat1, lon1, lat2, lon2, color) {
    const [x1, z1] = latLonToXZ(lat1, lon1);
    const [x2, z2] = latLonToXZ(lat2, lon2);
    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2 - Math.hypot(x2 - x1, z2 - z1) * 0.14;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x1, 4.0, z1),
      new THREE.Vector3(mx, 4.0, mz),
      new THREE.Vector3(x2, 4.0, z2)
    );
    const pts = curve.getPoints(64);
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineDashedMaterial({ color, dashSize: 90, gapSize: 55, transparent: true, opacity: 0.65, depthWrite: false });
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    line.renderOrder = 5;
    overlayGroup.add(line);
  }
  addCurvedLink(41.9330, -71.0450, 52.4956, -1.3206, 0xC59B27);
  addCurvedLink(38.8977, -77.0365, 41.9330, -71.0450, 0xC59B27);

  let geoLoaded = false;
  function ensureGeoJSON() {
    if (geoLoaded) return;
    geoLoaded = true;
    fetch('../map/capital-quartet.geojson')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.features)) return;
        for (const f of data.features) {
          const p = f.properties || {};
          if (f.geometry && f.geometry.type === 'Polygon' && p.layer === 1) {
            addGeoPolygon(f.geometry.coordinates[0], 0xC59B27, 0xFFD966, 3.6);
          } else if (f.geometry && f.geometry.type === 'LineString' && p.layer === 2) {
            const isDirect = /Direct|Stavanger|Nordia/i.test(p.name || '');
            addGeoLine(f.geometry.coordinates, isDirect ? 0xFFD24D : 0xE65066, 3.9, isDirect ? 24 : 18);
          }
        }
      })
      .catch(() => {});
  }

  // 4. Interactive 3D Build Markers (auto-scaling pins + crisp labels)
  const markers = [];
  const hitMeshes = [];

  for (const b of WORLD_BUILDS) {
    const pin = new THREE.Group();
    pin.position.set(b.x, 4.5, b.z);

    const ringGeo = new THREE.RingGeometry(0.95, 1.45, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: b.color, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 7;
    pin.add(ring);

    const discGeo = new THREE.CircleGeometry(0.85, 24);
    const discMat = new THREE.MeshBasicMaterial({ color: b.accent, depthWrite: false });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.05;
    disc.renderOrder = 8;
    pin.add(disc);

    const spireGeo = new THREE.ConeGeometry(0.45, 2.8, 4);
    const spireMat = new THREE.MeshBasicMaterial({ color: 0xFFD55A });
    const spire = new THREE.Mesh(spireGeo, spireMat);
    spire.position.y = 1.6;
    spire.rotation.y = Math.PI / 4;
    spire.renderOrder = 9;
    pin.add(spire);

    const labelTex = makePinLabel(b.name, b.subtitle);
    const labelMat = new THREE.SpriteMaterial({ map: labelTex, transparent: true, depthTest: false, depthWrite: false });
    const label = new THREE.Sprite(labelMat);
    label.position.set(0, 4.2, 0);
    label.scale.set(9.2, 2.3, 1);
    label.renderOrder = 20;
    pin.add(label);

    const hitGeo = new THREE.SphereGeometry(2.6, 12, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hit = new THREE.Mesh(hitGeo, hitMat);
    hit.position.y = 2.0;
    hit.userData.buildId = b.id;
    pin.add(hit);
    hitMeshes.push(hit);

    group.add(pin);
    markers.push({ build: b, pin, label, ring });
  }

  let lastTileKey = '';

  function update(camera, target) {
    if (!group.visible) return;
    ensureBaseTiles();
    ensureGeoJSON();

    const camAlt = Math.max(4, camera.position.y);

    for (const m of markers) {
      const d = Math.max(8, camera.position.distanceTo(m.pin.position));
      const s = Math.max(0.75, Math.min(180, d * 0.017));
      m.pin.scale.set(s, s, s);
      if (m.build.id === 'palaces') {
        m.label.visible = d < 1800;
      }
    }

    let z = 3;
    if (camAlt < 18) z = 12;
    else if (camAlt < 36) z = 11;
    else if (camAlt < 75) z = 10;
    else if (camAlt < 155) z = 9;
    else if (camAlt < 320) z = 8;
    else if (camAlt < 650) z = 7;
    else if (camAlt < 1300) z = 6;
    else if (camAlt < 2600) z = 5;
    else if (camAlt < 5200) z = 4;
    else z = 3;

    const n = 1 << z;
    const size = tileSizeKm(z);
    const centerTx = Math.floor((target.x + ORIGIN_X + HALF_WORLD) / size);
    const centerTy = Math.floor((HALF_WORLD + (target.z + ORIGIN_Z)) / size);
    const radius = z <= 4 ? 3 : 2;

    const gridKey = z + ':' + centerTx + ':' + centerTy;
    if (gridKey !== lastTileKey) {
      lastTileKey = gridKey;
      frameTick++;

      const neededKeys = new Set();
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dy = -radius; dy <= radius; dy++) {
          const tx = ((centerTx + dx) % n + n) % n;
          const ty = centerTy + dy;
          if (ty < 0 || ty >= n) continue;
          const key = z + '/' + tx + '/' + ty;
          neededKeys.add(key);
          let entry = tileCache.get(key);
          if (!entry) {
            entry = createTileMesh(z, tx, ty, false);
            tileCache.set(entry.key, entry);
          } else {
            entry.lastUsed = frameTick;
          }
        }
      }

      for (const entry of tileCache.values()) {
        if (entry.isBase) continue;
        entry.mesh.visible = neededKeys.has(entry.key);
      }
      evictOldTiles(z);
    }
  }

  function getBuild(id) {
    return WORLD_BUILDS.find((b) => b.id === id || b.spot === id) || null;
  }

  function nearestBuild(x, z) {
    let best = null;
    let bestDist = Infinity;
    for (const b of WORLD_BUILDS) {
      const d = Math.hypot(x - b.x, z - b.z);
      if (d < bestDist) {
        bestDist = d;
        best = b;
      }
    }
    return { build: best, distKm: bestDist };
  }

  function raycastBuild(raycaster) {
    if (!group.visible) return null;
    const hits = raycaster.intersectObjects(hitMeshes, false);
    if (!hits.length) return null;
    return getBuild(hits[0].object.userData.buildId);
  }

  return {
    group,
    builds: WORLD_BUILDS,
    latLonToXZ,
    xzToLatLon,
    getBuild,
    nearestBuild,
    update,
    raycastBuild,
  };
}
