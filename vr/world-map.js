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
    unitsPerKm: 1000,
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
    unitsPerKm: 260,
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
    unitsPerKm: 40,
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
    unitsPerKm: 120,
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
    unitsPerKm: 1000,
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
    unitsPerKm: 1000,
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
    unitsPerKm: 1000,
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
  const MAX_CACHE = 220;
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
  let cityPlanGroup = null;

  const railRibbons = [];
  function addGeoLine(coords, color, y = 3.2, widthKm = 2) {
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
      const nx = -dz * 1.0, nz = dx * 1.0; // unit half-width; update() sets the real width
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
    const base = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
      let dx = next[0] - prev[0], dz = next[1] - prev[1];
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      base.push(p[0], p[1], -dz, dx, p[0], p[1], dz, -dx);
    }
    const ribbon = new THREE.Mesh(geo, mat);
    ribbon.userData.base = base;
    ribbon.renderOrder = 6;
    ribbon.scale.set(1, 1, 1);
    overlayGroup.add(ribbon);
    railRibbons.push(ribbon);
  }
  // Width is applied by scaling the ribbon's x/z... not possible for arbitrary directions, so
  // rewrite the vertex offsets from the stored centre line instead.
  function setRibbonWidth(ribbon, w) {
    const a = ribbon.geometry.attributes.position;
    const base = ribbon.userData.base;
    if (!base) return;
    for (let i = 0; i < a.count; i++) {
      a.setX(i, base[i * 4] + base[i * 4 + 2] * w * 0.5);
      a.setZ(i, base[i * 4 + 1] + base[i * 4 + 3] * w * 0.5);
    }
    a.needsUpdate = true;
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
            addGeoLine(f.geometry.coordinates, isDirect ? 0xFFD24D : 0xE65066, 3.9, 2);
          }
        }
      })
      .catch(() => {});
  }


  // 3b. True-to-scale city plans (footprint + street grid + landmark silhouettes) for every public build.
  // Drawn in local plan coords: 1 unit = 1 km on the ground, +x east, +z south (matches build local metres / 1000).
  cityPlanGroup = new THREE.Group();
  cityPlanGroup.name = 'world-city-plans';
  group.add(cityPlanGroup);

  const planStrokes = [];
  function planGroupFor(b) {
    const g = new THREE.Group();
    const k = 1 / Math.cos((b.lat * Math.PI) / 180); // Mercator scale factor
    g.position.set(b.x, 0, b.z);
    g.scale.set(k, 1, k);
    cityPlanGroup.add(g);
    return g;
  }
  const planFill = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  function planPoly(g, pts, color, opacity, y) {
    const shape = new THREE.Shape();
    pts.forEach((p, i) => { if (i === 0) shape.moveTo(p[0], -p[1]); else shape.lineTo(p[0], -p[1]); });
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), planFill(color, opacity));
    m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 10;
    g.add(m); return m;
  }
  function planRing(g, pts, widthKm, color, y, opacity = 1) {
    const pos = [], idx = [];
    const n = pts.length;
    const closed = Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) < 1e-6;
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const prev = pts[i > 0 ? i - 1 : (closed ? n - 2 : 0)];
      const next = pts[i < n - 1 ? i + 1 : (closed ? 1 : n - 1)];
      let dx = next[0] - prev[0], dz = next[1] - prev[1];
      const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
      const nx = -dz * widthKm * 0.5, nz = dx * widthKm * 0.5;
      pos.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz);
      if (i < n - 1) { const b = i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, planFill(color, opacity));
    m.renderOrder = 12; g.add(m);
    const base = [];
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const prev = pts[i > 0 ? i - 1 : (closed ? n - 2 : 0)];
      const next = pts[i < n - 1 ? i + 1 : (closed ? 1 : n - 1)];
      let dx = next[0] - prev[0], dz = next[1] - prev[1];
      const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
      base.push(p[0], p[1], -dz, dx, p[0], p[1], dz, -dx);
    }
    m.userData.base = base; m.userData.w0 = widthKm; m.userData.k = g.scale.x;
    planStrokes.push(m);
    return m;
  }
  function planLine(g, a, b, widthKm, color, y, opacity = 1) { return planRing(g, [a, b], widthKm, color, y, opacity); }
  function planEllipse(cx, cz, rx, rz, n = 96, rot = 0) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = Math.sin(a) * rx, z = -Math.cos(a) * rz;
      out.push([cx + x * Math.cos(rot) - z * Math.sin(rot), cz + x * Math.sin(rot) + z * Math.cos(rot)]);
    }
    return out;
  }
  function planRect(cx, cz, w, d, rot = 0) {
    const hw = w / 2, hd = d / 2;
    return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [-hw, -hd]].map(([x, z]) => [cx + x * Math.cos(rot) - z * Math.sin(rot), cz + x * Math.sin(rot) + z * Math.cos(rot)]);
  }
  function planBox3D(g, x, z, w, h, d, color, rot = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, h / 2 + 0.01, z); m.rotation.y = rot; g.add(m); return m;
  }
  const GOLD = 0xF2C94C, CREAM = 0xF3ECD9, CRIMSON = 0xC8263F, NAVY = 0x13294B, WATER = 0x2F7FA8, PARK = 0x4E8A45, STONE = 0xE9E1CC, ROAD = 0xD9D1BE;

  const byId = (id) => WORLD_BUILDS.find((b) => b.id === id);

  // ---- Rhenania: 8 x 5 km oval, 6 radiating park boulevards, inner parkway, Oude Rijn canal, Grand Palace ----
  {
    const g = planGroupFor(byId('tristate'));
    const RXK = 4.0, RZK = 2.5;
    planPoly(g, planRect(0, 0, 12, 12), 0x4F7A3E, 0.55, 4.2);              // 12 x 12 km Groene Hart terrain
    planPoly(g, planEllipse(0, 0, RXK, RZK), 0x5E9A50, 0.62, 4.3);
    planRing(g, planEllipse(0, 0, RXK * 1.145, RZK * 1.232), 0.03, 0x3F454C, 4.36); // outer orbital motorway
    const canal = [];
    for (let i = 0; i <= 80; i++) { const x = -4.6 + (9.2 * i) / 80; canal.push([x, (135 + Math.sin((x * 1000) / 1100) * 95 + Math.cos((x * 1000) / 2300) * 35) / 1000]); }
    planRing(g, canal, 0.10, 0xE3DAC7, 4.38);
    planRing(g, canal, 0.076, 0x1F6FA0, 4.4);
    const px = 0, pz = -0.34;
    const targets = [[0, RZK - 0.03], [0, -RZK + 0.03], [RXK - 0.03, -0.34], [-RXK + 0.03, -0.34], [2.6, 1.85], [-2.55, 1.85]];
    for (const t of targets) {
      planLine(g, [px, pz], t, 0.11, 0x3B4A3A, 4.42);
      planLine(g, [px, pz], t, 0.076, 0xF1EAD6, 4.43);
      planLine(g, [px, pz], t, 0.018, PARK, 4.44);
    }
    planRing(g, planEllipse(0, 0, RXK * 0.5, RZK * 0.5), 0.07, 0x3B4A3A, 4.445);
    planRing(g, planEllipse(0, 0, RXK * 0.5, RZK * 0.5), 0.048, 0xF1EAD6, 4.45);
    planPoly(g, planEllipse(px, pz, 0.2, 0.2, 40), CREAM, 1, 4.47);
    for (const [fx, fz] of [[0, 0.62], [1.3, -0.34], [-1.3, -0.34]]) planPoly(g, planEllipse(fx, fz, 0.068, 0.068, 28), CREAM, 1, 4.46);
    // villa / block rows flanking the boulevards (small light blocks)
    for (const t of targets) {
      const dx = t[0] - px, dz = t[1] - pz, len = Math.hypot(dx, dz);
      const ux = dx / len, uz = dz / len, nx = -uz, nz = ux;
      for (let d = 0.45; d < len - 0.2; d += 0.16) {
        for (const off of [-0.075, 0.075]) {
          const bx = px + ux * d + nx * off, bz = pz + uz * d + nz * off;
          const cz = (135 + Math.sin((bx * 1000) / 1100) * 95 + Math.cos((bx * 1000) / 2300) * 35) / 1000;
          if (Math.abs(bz - cz) < 0.07) continue;
          planPoly(g, planRect(bx, bz, 0.07, 0.045, Math.atan2(uz, ux)), 0xF7F1E2, 1, 4.48);
        }
      }
    }
    planRing(g, planEllipse(0, 0, RXK, RZK), 0.03, GOLD, 4.5);
    // Grand Palace of Rhenania + dome, rail terminus
    planBox3D(g, px, pz, 0.26, 0.05, 0.12, STONE);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: NAVY }));
    dome.position.set(px, 0.05, pz); g.add(dome);
    planBox3D(g, -1.2, 0.64, 0.33, 0.03, 0.05, 0xB9C3CC);
  }

  // ---- Danubia: 16 x 16 km rotated diamond (256 km²), axes, Grand Mall, rings ----
  {
    const g = planGroupFor(byId('danubia'));
    const hd = 8 * Math.SQRT2; // half-diagonal ~11.31 km
    const dia = [[0, -hd], [hd, 0], [0, hd], [-hd, 0], [0, -hd]];
    planPoly(g, dia, PARK, 0.85, 4.3);
    planLine(g, [0, -hd], [0, hd], 0.08, ROAD, 4.42);
    planLine(g, [-hd, 0], [hd, 0], 0.08, ROAD, 4.42);
    planLine(g, [-hd / 2, -hd / 2], [hd / 2, hd / 2], 0.05, ROAD, 4.42);
    planLine(g, [-hd / 2, hd / 2], [hd / 2, -hd / 2], 0.05, ROAD, 4.42);
    for (const r of [2.2, 4.4, 6.6]) planRing(g, planRect(0, 0, r * 2, r * 2, Math.PI / 4), 0.04, ROAD, 4.41);
    // rotated street grid inside the diamond
    for (let i = -7; i <= 7; i++) {
      const o = i * 1.0;
      if (Math.abs(o) < 0.3) continue;
      const half = hd - Math.abs(o);
      // lines parallel to the diamond edges (45 degrees)
      const c = Math.SQRT1_2;
      planLine(g, [o * c - half * c, o * c + half * c - 0], [o * c + half * c, o * c - half * c], 0.018, 0xEDE6D3, 4.4, 0.8);
      planLine(g, [-o * c - half * c, -o * c - half * c + 0], [-o * c + half * c, -o * c + half * c], 0.018, 0xEDE6D3, 4.4, 0.8);
    }
    planPoly(g, planRect(0.1, -0.1, 3.2, 0.5, 0), 0xD8E2C8, 1, 4.46);   // Grand Mall
    planRing(g, dia, 0.06, GOLD, 4.5);
    planBox3D(g, -0.6, -0.3, 0.36, 0.07, 0.22, STONE);
    planBox3D(g, 0.8, 0.3, 0.3, 0.06, 0.2, CREAM);
    planBox3D(g, 0, 0, 0.05, 0.12, 0.05, GOLD);
  }

  // ---- Nordia: 10 km circular district with radials and ring ----
  {
    const g = planGroupFor(byId('nordia'));
    planPoly(g, planEllipse(0, 0, 5, 5), PARK, 0.85, 4.3);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI; planLine(g, [Math.cos(a) * 5, Math.sin(a) * 5], [-Math.cos(a) * 5, -Math.sin(a) * 5], 0.05, ROAD, 4.42); }
    planRing(g, planEllipse(0, 0, 2.6, 2.6), 0.045, ROAD, 4.42);
    planRing(g, planEllipse(0, 0, 1.1, 1.1), 0.04, ROAD, 4.43);
    planPoly(g, planEllipse(0, 0, 0.35, 0.35, 32), CREAM, 1, 4.46);
    planRing(g, planEllipse(0, 0, 5, 5), 0.05, GOLD, 4.5);
    planBox3D(g, 0, 0, 0.3, 0.08, 0.3, STONE);
  }

  // ---- Albion: 12 km octagon, park boulevards, rond-points, Grand Canal, terminus ----
  {
    const g = planGroupFor(byId('albion'));
    const oct = [];
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; oct.push([Math.cos(a) * 6 / Math.cos(Math.PI / 8) * 0.92, Math.sin(a) * 6 / Math.cos(Math.PI / 8) * 0.92]); }
    planPoly(g, oct, PARK, 0.85, 4.3);
    planRing(g, planEllipse(0, 0, 6.6, 6.6), 0.035, 0x3F454C, 4.36);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; planLine(g, [0, 0], [Math.cos(a) * 5.9, Math.sin(a) * 5.9], 0.06, ROAD, 4.42); }
    planRing(g, planEllipse(0, 0, 3.0, 3.0), 0.05, ROAD, 4.43);
    planRing(g, [[-5.5, 1.2], [-2.5, 0.6], [0.4, 1.0], [3.2, 0.3], [5.6, 0.9]], 0.09, WATER, 4.44);
    planPoly(g, planEllipse(0, 0, 0.32, 0.32, 32), CREAM, 1, 4.46);
    planRing(g, oct, 0.05, GOLD, 4.5);
    planBox3D(g, 0, 0, 0.34, 0.08, 0.34, STONE);
    planBox3D(g, -0.9, 1.4, 0.4, 0.035, 0.12, 0xB9C3CC);
  }

  // ---- Palaces & Conservatory: estate grounds with palace blocks ----
  {
    const g = planGroupFor(byId('palaces'));
    planPoly(g, planRect(-0.45, -0.8, 7.6, 7.6), PARK, 0.8, 4.3);
    planRing(g, planRect(-0.45, -0.8, 7.6, 7.6), 0.04, GOLD, 4.5);
    for (let i = 0; i < 7; i++) {
      const x = -3.2 + (i % 4) * 1.8, z = -3.4 + Math.floor(i / 4) * 2.4;
      planBox3D(g, x, z, 0.5, 0.05, 0.28, STONE);
    }
    planBox3D(g, 2.4, 1.8, 0.6, 0.05, 0.3, 0xBFD8E0);
  }

  // ---- Fowling Pond (~1600): pond, woods ----
  {
    const g = planGroupFor(byId('fowling'));
    planPoly(g, planEllipse(0, 0, 2.9, 3.3), 0x2F5A2B, 0.85, 4.3);
    planPoly(g, planEllipse(0.2, -0.2, 0.9, 0.6, 48), WATER, 1, 4.4);
    planRing(g, planEllipse(0, 0, 2.9, 3.3), 0.04, GOLD, 4.5);
  }

  // ---- Washington, D.C.: 10 x 10-mile Federal Diamond, Mall, White House ----
  {
    const g = planGroupFor(byId('dc'));
    const hd = 8.05 * Math.SQRT2;
    const dia = [[0, -hd], [hd, 0], [0, hd], [-hd, 0], [0, -hd]];
    planPoly(g, dia, 0x5C7F4E, 0.7, 4.3);
    planLine(g, [-3.6, 0.9], [1.2, 0.9], 0.12, 0xD8E2C8, 4.42); // National Mall
    for (let i = -6; i <= 6; i++) {
      const o = i * 1.2;
      planLine(g, [o, -Math.max(0, hd - Math.abs(o))], [o, Math.max(0, hd - Math.abs(o))], 0.02, 0xEDE6D3, 4.4, 0.7);
      planLine(g, [-Math.max(0, hd - Math.abs(o)), o], [Math.max(0, hd - Math.abs(o)), o], 0.02, 0xEDE6D3, 4.4, 0.7);
    }
    planRing(g, dia, 0.06, GOLD, 4.5);
    planBox3D(g, 0, 0, 0.16, 0.04, 0.09, 0xFFFFFF);
    planBox3D(g, 1.3, 0.9, 0.1, 0.17, 0.1, CREAM);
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
    const camDistW = Math.max(4, camera.position.distanceTo(target));
    // Rail corridors: ~3 px wide on screen at every zoom (never giant slabs)
    const viewH = 2 * camDistW * Math.tan((camera.fov * Math.PI) / 360);
    const pxH = Math.max(200, (typeof window !== 'undefined' ? window.innerHeight : 800));
    const railW = Math.max(0.004, (viewH / pxH) * 3.0);
    const pxKm = viewH / pxH; // km per screen pixel at the target distance
    for (const st of planStrokes) {
      const w = Math.max(st.userData.w0, (pxKm * 1.7) / st.userData.k);
      if (Math.abs((st.userData.w || -1) - w) > w * 0.03) {
        const a = st.geometry.attributes.position, base = st.userData.base;
        for (let i = 0; i < a.count; i++) { a.setX(i, base[i * 4] + base[i * 4 + 2] * w * 0.5); a.setZ(i, base[i * 4 + 1] + base[i * 4 + 3] * w * 0.5); }
        a.needsUpdate = true; st.userData.w = w;
      }
    }
    for (const rb of railRibbons) {
      if (Math.abs((rb.userData.w || -1) - railW) > railW * 0.03) { setRibbonWidth(rb, railW); rb.userData.w = railW; }
    }
    if (cityPlanGroup) cityPlanGroup.visible = camDistW < 420;

    for (const m of markers) {
      const d = Math.max(8, camera.position.distanceTo(m.pin.position));
      // Screen-constant pins far out; shrink toward true scale when zooming in so the
      // pin/label never blankets the city footprint (labels hidden below ~34 km).
      let s = Math.max(0.05, Math.min(180, d * 0.017));
      if (d < 260) s *= Math.max(0.3, d / 260);
      m.pin.scale.set(s, s, s);
      m.label.visible = m.label.visible && true;
      m.label.visible = d > 34 && !(m.build.id === 'palaces' && d >= 1800);
      m.ring.visible = d > 14;
    }

    let z = 3;
    if (camAlt < 6) z = 15;
    else if (camAlt < 12) z = 14;
    else if (camAlt < 24) z = 13;
    else if (camAlt < 48) z = 12;
    else if (camAlt < 95) z = 11;
    else if (camAlt < 190) z = 10;
    else if (camAlt < 380) z = 9;
    else if (camAlt < 760) z = 8;
    else if (camAlt < 1500) z = 7;
    else if (camAlt < 3000) z = 6;
    else if (camAlt < 6000) z = 5;
    else if (camAlt < 12000) z = 4;
    else z = 3;

    const n = 1 << z;
    const size = tileSizeKm(z);
    const centerTx = Math.floor((target.x + ORIGIN_X + HALF_WORLD) / size);
    const centerTy = Math.floor((HALF_WORLD + (target.z + ORIGIN_Z)) / size);
    const radius = z <= 4 ? 3 : (z >= 9 ? 4 : 3);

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
