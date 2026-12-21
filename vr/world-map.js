import * as THREE from 'three';
import { buildProvincesLayer } from './provinces-layer.js?v=world3';

// ============================================================================
// UNIFIED WORLD MAP (1 unit = 1 km in Web Mercator, centered near Atlantic/Europe)
// Seamlessly connects all public 3D/VR builds on one continuously zoomable Earth:
//   - Rhenania (8 x 5 km Groene Hart Oval, NL)
//   - Danubia (16 x 16 km Danube Federal Diamond, AT/SK/HU)
//   - Nordia (10 km Circular Northern Capital, Øresund chokepoint, DK/SE)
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
    subtitle: '10 km Circle · Øresund · Denmark–Sweden',
    lat: 56.040,
    lon: 12.660,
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
    lat: 48.0067, // exact centre of the 16 × 16 km diamond in map/capital-quartet.geojson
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
  {
    id: 'roma',
    worldId: 'roma',
    unitsPerKm: 1000,
    spot: 'roma',
    name: 'Rome',
    subtitle: 'Imperial Roma · Forum, Palatine, Colosseum',
    lat: 41.8902,
    lon: 12.4922,
    color: 0xC59B27,
    accent: 0x9E1B32,
    enterView: 't-overview',
    localScaleKm: 10,
  },
  {
    id: 'carthage',
    worldId: 'carthage',
    unitsPerKm: 1000,
    spot: 'carthage',
    name: 'Carthage',
    subtitle: 'Punic–Roman Carthage · Byrsa & Cothon',
    lat: 36.8529,
    lon: 10.3233,
    color: 0xC59B27,
    accent: 0x9E1B32,
    enterView: 't-overview',
    localScaleKm: 10,
  },
  {
    id: 'lugdunum',
    worldId: 'lugdunum',
    unitsPerKm: 1000,
    spot: 'lugdunum',
    name: 'Lugdunum',
    subtitle: 'Roman Lyon · Capital of the Three Gauls',
    lat: 45.7597,
    lon: 4.8194,
    color: 0xC59B27,
    accent: 0x9E1B32,
    enterView: 't-overview',
    localScaleKm: 10,
  },
  {
    id: 'mogontiacum',
    worldId: 'mogontiacum',
    unitsPerKm: 1000,
    spot: 'mogontiacum',
    name: 'Mainz / Frankfurt',
    subtitle: 'Mogontiacum · Rhine–Main Legion Hub (Tier 2)',
    tier: 2,
    lat: 49.9929,
    lon: 8.2473,
    color: 0xC59B27,
    accent: 0x9E1B32,
    enterView: 't-overview',
    localScaleKm: 10,
  },
  {
    id: 'florentia',
    worldId: 'florentia',
    unitsPerKm: 1000,
    spot: 'florentia',
    name: 'Florence (Florentia)',
    subtitle: 'Duomo · Palazzo Vecchio · Ponte Vecchio (Tier 2)',
    lat: 43.7696,
    lon: 11.2558,
    color: 0xC59B27,
    accent: 0x9E1B32,
    enterView: 't-overview',
    localScaleKm: 10,
    tier: 2,
  },
  {
    id: 'constantinople',
    worldId: 'constantinople',
    unitsPerKm: 1000,
    spot: 'constantinople',
    name: 'Constantinople',
    subtitle: 'Eastern Imperial Capital · Hagia Sophia (Tier 1)',
    lat: 41.0082,
    lon: 28.9784,
    color: 0xF2C94C,
    accent: 0x7A1424,
    enterView: 't-overview',
    localScaleKm: 14,
    tier: 1,
  },
  {
    id: 'prague',
    worldId: 'prague',
    unitsPerKm: 1000,
    spot: 'prague',
    name: 'Prague',
    subtitle: 'Bohemian Basin Citadel · Prague Castle (Tier 2)',
    lat: 50.0755,
    lon: 14.4378,
    color: 0xC59B27,
    accent: 0x13294B,
    enterView: 't-overview',
    localScaleKm: 10,
    tier: 2,
  },
  {
    id: 'warsaw',
    worldId: 'warsaw',
    unitsPerKm: 1000,
    spot: 'warsaw',
    name: 'Warsaw',
    subtitle: 'Vistula Crossing · Modlin Citadel (Tier 2)',
    lat: 52.2297,
    lon: 21.0122,
    color: 0xC59B27,
    accent: 0x13294B,
    enterView: 't-overview',
    localScaleKm: 10,
    tier: 2,
  },
  {
    id: 'olomouc',
    worldId: 'olomouc',
    unitsPerKm: 1000,
    spot: 'olomouc',
    name: 'Olomouc',
    subtitle: 'Moravian Gate Star Fortress · Amber Road (Tier 3)',
    lat: 49.5938,
    lon: 17.2509,
    color: 0xB88B2E,
    accent: 0x4A2530,
    enterView: 't-overview',
    localScaleKm: 8,
    tier: 3,
  },
  {
    id: 'wroclaw',
    worldId: 'wroclaw',
    unitsPerKm: 1000,
    spot: 'wroclaw',
    name: 'Wrocław',
    subtitle: 'Oder Crossing · Northern Moravian Gate (Tier 3)',
    lat: 51.1079,
    lon: 17.0385,
    color: 0xB88B2E,
    accent: 0x4A2530,
    enterView: 't-overview',
    localScaleKm: 8,
    tier: 3,
  },
  {
    id: 'regensburg',
    worldId: 'regensburg',
    unitsPerKm: 1000,
    spot: 'regensburg',
    name: 'Regensburg',
    subtitle: 'Castra Regina · Upper Danube Bend (Tier 3)',
    lat: 49.0134,
    lon: 12.1016,
    color: 0xB88B2E,
    accent: 0x4A2530,
    enterView: 't-overview',
    localScaleKm: 8,
    tier: 3,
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
          } else if (f.geometry && f.geometry.type === 'LineString' && p.layer === 2 && p.added !== 'world3') { // world3 Roman corridors are drawn from RAIL_ROUTES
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

  // ---- Rhenania: 8 x 5 km oval · 12-spoke classical city grid (world3) ----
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
    for (const sx of [-0.68, 0.68]) planLine(g, [sx, -1.48], [sx, 1.18], 0.034, 0x1F6FA0, 4.4); // cross-canals
    const px = 0, pz = -0.34;

    // ---- NEW classical city fabric (drawn under the grand boulevards) ----
    const RH_BLOCKS = [[-3.632,-0.593,0.072,0.072],[-3.632,-0.497,0.072,0.072],[-3.728,-0.212,0.072,0.072,1],[-3.632,-0.212,0.072,0.072],[-3.68,-0.07,0.162,0.158],[-3.728,0.357,0.072,0.072],[-3.632,0.357,0.072,0.072],[-3.632,0.453,0.072,0.072,1],[-3.632,0.547,0.072,0.072],[-3.427,-0.957,0.046,0.046,1],[-3.538,-0.782,0.072,0.072],[-3.442,-0.877,0.072,0.072],[-3.442,-0.782,0.072,0.072],[-3.49,-0.64,0.16,0.16],[-3.538,-0.497,0.072,0.072],[-3.442,-0.497,0.072,0.072],[-3.538,-0.212,0.072,0.072],[-3.442,-0.212,0.072,0.072],[-3.49,-0.07,0.16,0.165],[-3.538,0.357,0.072,0.072,1],[-3.442,0.357,0.072,0.072],[-3.538,0.738,0.072,0.072],[-3.442,0.738,0.072,0.072],[-3.442,0.833,0.072,0.072,1],[-3.442,0.927,0.072,0.072,1],[-3.252,-1.163,0.072,0.072],[-3.3,-1.02,0.155,0.158],[-3.3,-0.83,0.159,0.164,1],[-3.3,-0.64,0.158,0.153],[-3.348,-0.497,0.072,0.072],[-3.252,-0.497,0.072,0.072],[-3.348,-0.212,0.072,0.072],[-3.252,-0.212,0.072,0.072],[-3.348,-0.117,0.072,0.072],[-3.252,-0.117,0.072,0.072],[-3.348,0.357,0.072,0.072,1],[-3.252,0.357,0.072,0.072],[-3.3,0.5,0.153,0.153],[-3.348,0.738,0.072,0.072],[-3.252,0.738,0.072,0.072],[-3.3,1.133,0.046,0.046,1],[-3.237,1.133,0.046,0.046,1],[-3.237,1.197,0.046,0.046],[-3.062,-1.353,0.072,0.072],[-3.11,-1.02,0.165,0.157,1],[-3.11,-0.64,0.161,0.153],[-3.158,-0.497,0.072,0.072],[-3.062,-0.497,0.072,0.072],[-3.158,-0.212,0.072,0.072],[-3.062,-0.212,0.072,0.072],[-3.158,-0.117,0.072,0.072],[-3.158,0.357,0.072,0.072],[-3.062,0.357,0.072,0.072],[-3.11,0.5,0.157,0.158],[-3.158,0.738,0.072,0.072],[-3.062,0.738,0.072,0.072],[-3.11,0.88,0.155,0.158],[-3.173,1.133,0.046,0.046],[-3.11,1.133,0.046,0.046],[-3.047,1.133,0.046,0.046],[-3.158,1.212,0.072,0.072],[-3.062,1.212,0.072,0.072,1],[-3.062,1.308,0.072,0.072],[-3.047,1.387,0.046,0.046],[-2.967,-1.353,0.072,0.072],[-2.873,-1.448,0.072,0.072],[-2.873,-1.353,0.072,0.072],[-2.92,-1.21,0.157,0.163],[-2.92,-0.83,0.153,0.159],[-2.967,-0.688,0.072,0.072],[-2.967,-0.593,0.072,0.072],[-2.983,-0.513,0.046,0.046],[-2.983,-0.45,0.046,0.046],[-2.873,-0.117,0.072,0.072,1],[-2.873,0.263,0.072,0.072],[-2.967,0.547,0.072,0.072],[-2.967,0.738,0.072,0.072,1],[-2.873,0.738,0.072,0.072],[-2.983,1.133,0.046,0.046],[-2.92,1.133,0.046,0.046],[-2.857,1.133,0.046,0.046,1],[-2.967,1.403,0.072,0.072],[-2.667,-1.653,0.046,0.046],[-2.73,-1.21,0.163,0.165],[-2.73,-1.02,0.156,0.158],[-2.777,-0.877,0.072,0.072],[-2.683,-0.688,0.072,0.072],[-2.683,-0.593,0.072,0.072],[-2.777,-0.497,0.072,0.072],[-2.683,-0.497,0.072,0.072],[-2.777,-0.117,0.072,0.072],[-2.683,-0.117,0.072,0.072],[-2.73,0.31,0.16,0.154],[-2.777,0.453,0.072,0.072],[-2.683,0.453,0.072,0.072],[-2.683,0.547,0.072,0.072],[-2.777,0.927,0.072,0.072,1],[-2.793,1.133,0.046,0.046],[-2.73,1.133,0.046,0.046],[-2.667,1.133,0.046,0.046],[-2.73,1.26,0.165,0.164],[-2.683,1.403,0.072,0.072],[-2.683,1.498,0.072,0.072],[-2.683,1.593,0.072,0.072],[-2.477,-1.653,0.046,0.046,1],[-2.477,-1.463,0.046,0.046],[-2.477,-1.4,0.046,0.046],[-2.477,-1.337,0.046,0.046],[-2.477,-1.273,0.046,0.046,1],[-2.477,-1.21,0.046,0.046],[-2.477,-0.957,0.046,0.046],[-2.477,-0.893,0.046,0.046],[-2.477,-0.83,0.046,0.046],[-2.477,-0.767,0.046,0.046],[-2.477,-0.703,0.046,0.046,1],[-2.477,-0.64,0.046,0.046],[-2.477,-0.577,0.046,0.046],[-2.477,-0.513,0.046,0.046],[-2.477,-0.45,0.046,0.046],[-2.477,-0.26,0.046,0.046],[-2.477,-0.197,0.046,0.046],[-2.477,-0.133,0.046,0.046],[-2.477,-0.07,0.046,0.046,1],[-2.477,0.247,0.046,0.046],[-2.477,0.31,0.046,0.046],[-2.477,0.373,0.046,0.046],[-2.477,0.437,0.046,0.046],[-2.477,0.5,0.046,0.046,1],[-2.477,0.563,0.046,0.046],[-2.477,0.753,0.046,0.046],[-2.477,0.817,0.046,0.046],[-2.477,0.88,0.046,0.046],[-2.477,0.943,0.046,0.046],[-2.477,1.197,0.046,0.046],[-2.477,1.26,0.046,0.046,1],[-2.477,1.323,0.046,0.046],[-2.477,1.387,0.046,0.046],[-2.477,1.45,0.046,0.046],[-2.477,1.513,0.046,0.046],[-2.477,1.577,0.046,0.046,1],[-2.477,1.64,0.046,0.046],[-2.303,-1.827,0.072,0.072,1],[-2.35,-1.4,0.155,0.16,1],[-2.397,-1.258,0.072,0.072,1],[-2.397,-0.973,0.072,0.072],[-2.303,-1.067,0.072,0.072],[-2.303,-0.973,0.072,0.072],[-2.35,-0.83,0.155,0.162],[-2.35,-0.64,0.161,0.16],[-2.397,-0.497,0.072,0.072],[-2.303,-0.497,0.072,0.072],[-2.397,-0.212,0.072,0.072],[-2.303,-0.212,0.072,0.072],[-2.397,-0.117,0.072,0.072],[-2.303,-0.117,0.072,0.072,1],[-2.35,0.31,0.153,0.157],[-2.35,0.5,0.158,0.166],[-2.397,0.738,0.072,0.072],[-2.303,0.738,0.072,0.072],[-2.35,0.88,0.156,0.154,1],[-2.397,1.308,0.072,0.072],[-2.413,1.577,0.046,0.046,1],[-2.303,1.782,0.072,0.072],[-2.112,-1.923,0.072,0.072],[-2.097,-1.653,0.046,0.046,1],[-2.208,-1.448,0.072,0.072,1],[-2.112,-1.448,0.072,0.072],[-2.208,-1.163,0.072,0.072],[-2.112,-1.163,0.072,0.072],[-2.16,-1.02,0.162,0.165],[-2.16,-0.83,0.157,0.164],[-2.16,-0.64,0.162,0.156],[-2.208,-0.497,0.072,0.072],[-2.112,-0.497,0.072,0.072],[-2.208,-0.212,0.072,0.072],[-2.112,-0.212,0.072,0.072],[-2.208,-0.117,0.072,0.072],[-2.112,-0.117,0.072,0.072,1],[-2.16,0.31,0.165,0.163],[-2.16,0.5,0.158,0.155,1],[-2.208,0.738,0.072,0.072],[-2.112,0.738,0.072,0.072],[-2.16,0.88,0.162,0.156],[-2.223,1.133,0.046,0.046],[-2.16,1.133,0.046,0.046],[-2.097,1.133,0.046,0.046,1],[-2.16,1.197,0.046,0.046],[-2.208,1.403,0.072,0.072],[-2.112,1.688,0.072,0.072,1],[-2.16,1.83,0.161,0.153],[-2.097,1.957,0.046,0.046],[-2.018,-1.923,0.072,0.072],[-1.923,-1.923,0.072,0.072,1],[-1.97,-1.78,0.159,0.158],[-2.033,-1.653,0.046,0.046],[-1.97,-1.653,0.046,0.046,1],[-1.907,-1.653,0.046,0.046,1],[-1.97,-1.337,0.046,0.046],[-1.907,-1.337,0.046,0.046],[-1.97,-1.21,0.157,0.162],[-1.97,-1.02,0.155,0.163,1],[-1.97,-0.83,0.164,0.159],[-1.97,-0.64,0.163,0.16],[-2.018,-0.497,0.072,0.072],[-2.033,-0.26,0.046,0.046],[-1.907,-0.133,0.046,0.046],[-2.018,0.357,0.072,0.072],[-2.018,0.453,0.072,0.072],[-2.018,0.547,0.072,0.072,1],[-1.923,0.547,0.072,0.072,1],[-2.018,0.738,0.072,0.072],[-1.923,0.738,0.072,0.072],[-1.97,0.88,0.164,0.155],[-2.033,1.133,0.046,0.046],[-1.97,1.513,0.046,0.046],[-1.97,1.64,0.155,0.159],[-2.018,1.972,0.072,0.072,1],[-1.923,1.972,0.072,0.072],[-1.717,-2.097,0.046,0.046,1],[-1.78,-1.97,0.155,0.154],[-1.78,-1.78,0.154,0.16],[-1.843,-1.653,0.046,0.046],[-1.78,-1.653,0.046,0.046],[-1.717,-1.653,0.046,0.046],[-1.717,-1.463,0.046,0.046],[-1.827,-1.258,0.072,0.072],[-1.827,-1.163,0.072,0.072],[-1.827,-0.782,0.072,0.072],[-1.732,-0.782,0.072,0.072],[-1.827,-0.688,0.072,0.072],[-1.78,-0.45,0.046,0.046],[-1.717,-0.513,0.046,0.046],[-1.717,-0.45,0.046,0.046],[-1.827,-0.212,0.072,0.072,1],[-1.732,-0.212,0.072,0.072],[-1.827,-0.117,0.072,0.072],[-1.732,-0.117,0.072,0.072],[-1.827,0.263,0.072,0.072],[-1.732,0.263,0.072,0.072],[-1.732,0.357,0.072,0.072],[-1.732,0.453,0.072,0.072,1],[-1.827,0.738,0.072,0.072],[-1.78,0.88,0.164,0.16,1],[-1.717,1.45,0.046,0.046],[-1.827,1.593,0.072,0.072],[-1.827,1.688,0.072,0.072,1],[-1.732,1.688,0.072,0.072],[-1.78,1.83,0.156,0.16,1],[-1.827,1.972,0.072,0.072],[-1.732,1.972,0.072,0.072],[-1.732,2.067,0.072,0.072],[-1.653,-2.097,0.046,0.046],[-1.59,-2.097,0.046,0.046],[-1.637,-2.018,0.072,0.072,1],[-1.637,-1.923,0.072,0.072],[-1.637,-1.827,0.072,0.072],[-1.637,-1.732,0.072,0.072],[-1.653,-1.653,0.046,0.046],[-1.637,-1.448,0.072,0.072],[-1.637,-0.593,0.072,0.072],[-1.637,-0.497,0.072,0.072],[-1.637,-0.212,0.072,0.072],[-1.637,-0.117,0.072,0.072],[-1.637,0.263,0.072,0.072],[-1.637,0.357,0.072,0.072],[-1.637,0.453,0.072,0.072],[-1.637,0.547,0.072,0.072,1],[-1.637,0.927,0.072,0.072],[-1.59,1.197,0.046,0.046],[-1.59,1.26,0.046,0.046],[-1.59,1.323,0.046,0.046],[-1.637,1.403,0.072,0.072],[-1.637,1.688,0.072,0.072],[-1.637,1.782,0.072,0.072],[-1.637,1.877,0.072,0.072],[-1.637,1.972,0.072,0.072],[-1.637,2.067,0.072,0.072],[-1.353,-2.112,0.072,0.072],[-1.353,-2.018,0.072,0.072],[-1.353,-1.923,0.072,0.072],[-1.353,-1.827,0.072,0.072],[-1.353,-1.448,0.072,0.072],[-1.353,-1.353,0.072,0.072],[-1.353,-1.258,0.072,0.072,1],[-1.337,-1.02,0.046,0.046],[-1.353,-0.782,0.072,0.072],[-1.353,-0.688,0.072,0.072],[-1.353,-0.593,0.072,0.072],[-1.353,-0.497,0.072,0.072],[-1.353,-0.212,0.072,0.072],[-1.353,-0.117,0.072,0.072],[-1.353,0.263,0.072,0.072],[-1.353,0.357,0.072,0.072],[-1.353,0.453,0.072,0.072],[-1.4,1.133,0.046,0.046,1],[-1.337,1.133,0.046,0.046],[-1.353,1.212,0.072,0.072],[-1.353,1.308,0.072,0.072],[-1.353,1.403,0.072,0.072],[-1.353,1.498,0.072,0.072],[-1.4,1.577,0.046,0.046],[-1.337,1.577,0.046,0.046,1],[-1.353,1.782,0.072,0.072],[-1.337,2.147,0.046,0.046],[-1.258,-2.112,0.072,0.072],[-1.163,-2.112,0.072,0.072],[-1.21,-1.97,0.159,0.157],[-1.258,-1.827,0.072,0.072],[-1.163,-1.827,0.072,0.072],[-1.147,-1.653,0.046,0.046],[-1.21,-1.4,0.155,0.162],[-1.258,-1.258,0.072,0.072],[-1.163,-1.258,0.072,0.072],[-1.163,-1.163,0.072,0.072],[-1.258,-0.782,0.072,0.072],[-1.163,-0.877,0.072,0.072],[-1.163,-0.782,0.072,0.072],[-1.21,-0.64,0.159,0.165],[-1.258,-0.497,0.072,0.072],[-1.163,-0.497,0.072,0.072],[-1.258,-0.212,0.072,0.072],[-1.273,-0.133,0.046,0.046,1],[-1.273,-0.07,0.046,0.046],[-1.258,0.263,0.072,0.072],[-1.258,0.357,0.072,0.072],[-1.258,0.453,0.072,0.072],[-1.163,0.453,0.072,0.072],[-1.163,0.833,0.072,0.072],[-1.273,1.133,0.046,0.046],[-1.21,1.133,0.046,0.046],[-1.147,1.133,0.046,0.046],[-1.21,1.26,0.16,0.153],[-1.258,1.403,0.072,0.072,1],[-1.258,1.498,0.072,0.072],[-1.163,1.403,0.072,0.072,1],[-1.258,1.593,0.072,0.072],[-1.163,1.877,0.072,0.072],[-1.258,2.067,0.072,0.072],[-1.163,1.972,0.072,0.072],[-1.163,2.067,0.072,0.072],[-1.258,2.163,0.072,0.072],[-1.163,2.163,0.072,0.072],[-0.957,-2.223,0.046,0.046],[-0.957,-2.16,0.046,0.046,1],[-1.067,-1.923,0.072,0.072],[-1.083,-1.843,0.046,0.046],[-1.02,-1.843,0.046,0.046],[-0.957,-1.843,0.046,0.046],[-1.083,-1.653,0.046,0.046],[-1.02,-1.653,0.046,0.046,1],[-0.957,-1.653,0.046,0.046],[-1.02,-1.4,0.162,0.161],[-1.067,-1.258,0.072,0.072],[-1.067,-1.163,0.072,0.072],[-0.973,-1.258,0.072,0.072],[-0.957,-1.02,0.046,0.046],[-1.067,-0.782,0.072,0.072],[-0.973,-0.782,0.072,0.072],[-1.02,-0.64,0.161,0.156],[-1.067,-0.497,0.072,0.072],[-0.973,-0.212,0.072,0.072],[-1.067,-0.117,0.072,0.072,1],[-0.973,-0.117,0.072,0.072],[-0.973,0.263,0.072,0.072],[-1.083,0.437,0.046,0.046],[-0.957,0.753,0.046,0.046],[-1.02,0.88,0.156,0.164],[-1.083,1.133,0.046,0.046],[-1.067,1.212,0.072,0.072,1],[-1.067,1.308,0.072,0.072,1],[-0.957,1.513,0.046,0.046],[-0.973,1.593,0.072,0.072],[-0.973,1.688,0.072,0.072,1],[-1.067,1.877,0.072,0.072],[-0.973,1.877,0.072,0.072,1],[-1.02,2.02,0.156,0.162,1],[-1.067,2.163,0.072,0.072],[-0.973,2.163,0.072,0.072],[-0.973,2.257,0.072,0.072],[-0.893,-2.287,0.046,0.046],[-0.83,-2.287,0.046,0.046,1],[-0.767,-2.287,0.046,0.046],[-0.83,-2.16,0.156,0.163],[-0.782,-2.018,0.072,0.072,1],[-0.782,-1.923,0.072,0.072],[-0.893,-1.717,0.046,0.046,1],[-0.893,-1.653,0.046,0.046],[-0.83,-1.4,0.155,0.159],[-0.877,-1.258,0.072,0.072,1],[-0.782,-1.258,0.072,0.072],[-0.877,-0.973,0.072,0.072],[-0.782,-0.973,0.072,0.072],[-0.893,-0.767,0.046,0.046,1],[-0.767,-0.893,0.046,0.046],[-0.877,-0.688,0.072,0.072],[-0.83,-0.45,0.046,0.046,1],[-0.767,-0.45,0.046,0.046],[-0.877,-0.212,0.072,0.072],[-0.782,-0.212,0.072,0.072],[-0.877,-0.117,0.072,0.072],[-0.782,-0.117,0.072,0.072],[-0.877,0.263,0.072,0.072,1],[-0.767,0.437,0.046,0.046],[-0.767,0.5,0.046,0.046],[-0.877,0.738,0.072,0.072,1],[-0.782,0.738,0.072,0.072],[-0.877,0.833,0.072,0.072],[-0.877,0.927,0.072,0.072],[-0.782,1.308,0.072,0.072],[-0.83,1.45,0.16,0.161,1],[-0.83,1.64,0.16,0.161],[-0.877,1.877,0.072,0.072],[-0.83,2.02,0.158,0.162],[-0.688,-2.303,0.072,0.072],[-0.593,-2.303,0.072,0.072],[-0.64,-1.97,0.158,0.154],[-0.688,-1.732,0.072,0.072],[-0.593,-1.732,0.072,0.072],[-0.64,-1.653,0.046,0.046],[-0.577,-1.653,0.046,0.046],[-0.593,-1.067,0.072,0.072,1],[-0.593,-0.973,0.072,0.072],[-0.593,-0.877,0.072,0.072],[-0.577,-0.577,0.046,0.046],[-0.593,-0.497,0.072,0.072,1],[-0.593,-0.212,0.072,0.072],[-0.593,-0.117,0.072,0.072],[-0.593,0.357,0.072,0.072,1],[-0.593,0.453,0.072,0.072,1],[-0.593,0.927,0.072,0.072,1],[-0.688,1.308,0.072,0.072],[-0.593,1.308,0.072,0.072],[-0.64,1.45,0.163,0.161,1],[-0.64,1.64,0.155,0.164],[-0.703,1.893,0.046,0.046],[-0.64,1.767,0.046,0.046],[-0.577,1.767,0.046,0.046],[-0.64,2.02,0.156,0.157],[-0.64,2.21,0.163,0.16],[-0.497,-2.303,0.072,0.072],[-0.403,-2.303,0.072,0.072],[-0.45,-2.16,0.165,0.157,1],[-0.497,-2.018,0.072,0.072],[-0.403,-2.018,0.072,0.072],[-0.497,-1.732,0.072,0.072],[-0.403,-1.732,0.072,0.072],[-0.513,-1.653,0.046,0.046],[-0.45,-1.653,0.046,0.046],[-0.387,-1.653,0.046,0.046],[-0.497,-1.448,0.072,0.072],[-0.403,-1.448,0.072,0.072],[-0.403,-1.353,0.072,0.072],[-0.497,-0.973,0.072,0.072],[-0.497,-0.877,0.072,0.072],[-0.497,-0.497,0.072,0.072,1],[-0.497,-0.212,0.072,0.072,1],[-0.403,-0.212,0.072,0.072],[-0.497,-0.117,0.072,0.072],[-0.513,0.31,0.046,0.046,1],[-0.513,0.373,0.046,0.046],[-0.387,0.5,0.046,0.046],[-0.387,0.563,0.046,0.046],[-0.513,0.753,0.046,0.046],[-0.45,0.88,0.157,0.161],[-0.513,1.133,0.046,0.046],[-0.45,1.133,0.046,0.046],[-0.387,1.133,0.046,0.046],[-0.497,1.308,0.072,0.072],[-0.403,1.308,0.072,0.072],[-0.45,1.45,0.159,0.165],[-0.45,1.64,0.158,0.166],[-0.513,1.767,0.046,0.046],[-0.45,1.767,0.046,0.046],[-0.387,1.767,0.046,0.046],[-0.45,2.02,0.154,0.154],[-0.45,2.21,0.157,0.156],[-0.513,2.337,0.046,0.046],[-0.45,2.337,0.046,0.046],[-0.387,2.337,0.046,0.046],[-0.307,-2.303,0.072,0.072],[-0.212,-2.303,0.072,0.072,1],[-0.26,-2.16,0.157,0.156],[-0.307,-2.018,0.072,0.072],[-0.212,-2.018,0.072,0.072],[-0.307,-1.732,0.072,0.072],[-0.212,-1.732,0.072,0.072],[-0.323,-1.653,0.046,0.046],[-0.26,-1.653,0.046,0.046],[-0.197,-1.653,0.046,0.046,1],[-0.26,-1.4,0.161,0.158],[-0.212,-1.163,0.072,0.072,1],[-0.307,-1.067,0.072,0.072,1],[-0.212,-1.067,0.072,0.072,1],[-0.212,-0.973,0.072,0.072],[-0.197,-0.893,0.046,0.046],[-0.323,-0.64,0.046,0.046],[-0.307,-0.212,0.072,0.072],[-0.212,0.357,0.072,0.072],[-0.26,0.5,0.163,0.161],[-0.26,0.88,0.159,0.165],[-0.323,1.133,0.046,0.046],[-0.26,1.133,0.046,0.046],[-0.197,1.133,0.046,0.046],[-0.323,1.323,0.046,0.046],[-0.26,1.323,0.046,0.046],[-0.197,1.323,0.046,0.046],[-0.26,1.45,0.163,0.156,1],[-0.26,1.64,0.165,0.161],[-0.307,1.782,0.072,0.072],[-0.212,1.782,0.072,0.072],[-0.26,2.02,0.155,0.165,1],[-0.323,2.337,0.046,0.046],[-0.26,2.337,0.046,0.046,1],[-0.197,2.337,0.046,0.046],[-0.117,-2.303,0.072,0.072,1],[-0.117,-2.208,0.072,0.072],[-0.117,-2.112,0.072,0.072],[-0.117,-2.018,0.072,0.072],[-0.117,-1.732,0.072,0.072],[-0.133,-1.653,0.046,0.046],[-0.117,-1.448,0.072,0.072,1],[-0.117,-1.353,0.072,0.072],[-0.117,-1.163,0.072,0.072],[-0.117,-1.067,0.072,0.072],[-0.117,-0.973,0.072,0.072],[-0.117,-0.877,0.072,0.072],[-0.117,0.357,0.072,0.072],[-0.117,0.453,0.072,0.072,1],[-0.117,0.547,0.072,0.072,1],[-0.117,0.833,0.072,0.072],[-0.117,0.927,0.072,0.072],[-0.133,1.133,0.046,0.046],[-0.133,1.323,0.046,0.046],[-0.117,1.403,0.072,0.072],[-0.117,1.498,0.072,0.072],[-0.117,1.593,0.072,0.072],[-0.117,1.688,0.072,0.072,1],[-0.117,1.782,0.072,0.072],[-0.117,1.972,0.072,0.072],[-0.117,2.067,0.072,0.072,1],[-0.117,2.163,0.072,0.072],[-0.117,2.257,0.072,0.072],[-0.133,2.337,0.046,0.046],[0.168,-2.303,0.072,0.072],[0.168,-2.208,0.072,0.072],[0.168,-2.112,0.072,0.072],[0.168,-2.018,0.072,0.072],[0.168,-1.732,0.072,0.072],[0.12,-1.653,0.046,0.046],[0.183,-1.653,0.046,0.046],[0.168,-1.448,0.072,0.072],[0.168,-1.353,0.072,0.072],[0.168,-1.163,0.072,0.072,1],[0.168,-1.067,0.072,0.072,1],[0.168,-0.973,0.072,0.072],[0.168,-0.877,0.072,0.072],[0.168,0.357,0.072,0.072,1],[0.168,0.453,0.072,0.072],[0.168,0.547,0.072,0.072],[0.168,0.833,0.072,0.072],[0.168,0.927,0.072,0.072],[0.12,1.133,0.046,0.046],[0.183,1.133,0.046,0.046],[0.12,1.323,0.046,0.046],[0.183,1.323,0.046,0.046],[0.168,1.403,0.072,0.072,1],[0.168,1.498,0.072,0.072],[0.168,1.593,0.072,0.072],[0.168,1.688,0.072,0.072],[0.168,1.782,0.072,0.072],[0.168,1.972,0.072,0.072],[0.168,2.067,0.072,0.072],[0.168,2.163,0.072,0.072],[0.168,2.257,0.072,0.072],[0.12,2.337,0.046,0.046],[0.183,2.337,0.046,0.046],[0.263,-2.303,0.072,0.072],[0.357,-2.303,0.072,0.072],[0.31,-2.16,0.154,0.165],[0.263,-2.018,0.072,0.072,1],[0.357,-2.018,0.072,0.072],[0.263,-1.732,0.072,0.072],[0.357,-1.732,0.072,0.072],[0.247,-1.653,0.046,0.046,1],[0.31,-1.653,0.046,0.046],[0.373,-1.653,0.046,0.046],[0.31,-1.4,0.16,0.166],[0.247,-1.147,0.046,0.046,1],[0.31,-1.147,0.046,0.046],[0.373,-1.147,0.046,0.046],[0.263,-1.067,0.072,0.072,1],[0.373,-0.83,0.046,0.046],[0.247,-0.577,0.046,0.046],[0.31,-0.64,0.046,0.046],[0.373,-0.45,0.046,0.046],[0.357,-0.212,0.072,0.072],[0.263,0.357,0.072,0.072],[0.263,0.453,0.072,0.072],[0.263,0.547,0.072,0.072],[0.357,0.547,0.072,0.072],[0.31,0.88,0.165,0.164],[0.247,1.133,0.046,0.046],[0.31,1.133,0.046,0.046],[0.373,1.133,0.046,0.046],[0.247,1.323,0.046,0.046,1],[0.31,1.323,0.046,0.046],[0.373,1.323,0.046,0.046],[0.31,1.45,0.16,0.166],[0.31,1.64,0.156,0.153],[0.263,1.782,0.072,0.072],[0.357,1.782,0.072,0.072],[0.31,2.21,0.154,0.153],[0.247,2.337,0.046,0.046,1],[0.31,2.337,0.046,0.046],[0.373,2.337,0.046,0.046],[0.453,-2.303,0.072,0.072],[0.547,-2.303,0.072,0.072],[0.453,-2.018,0.072,0.072],[0.547,-2.018,0.072,0.072],[0.547,-1.923,0.072,0.072],[0.453,-1.732,0.072,0.072],[0.547,-1.732,0.072,0.072],[0.437,-1.653,0.046,0.046],[0.5,-1.653,0.046,0.046],[0.563,-1.653,0.046,0.046],[0.453,-1.448,0.072,0.072],[0.453,-1.353,0.072,0.072],[0.547,-1.067,0.072,0.072],[0.547,-0.973,0.072,0.072],[0.453,-0.877,0.072,0.072],[0.547,-0.877,0.072,0.072],[0.547,-0.782,0.072,0.072],[0.563,-0.577,0.046,0.046],[0.547,-0.497,0.072,0.072],[0.453,-0.212,0.072,0.072,1],[0.547,-0.212,0.072,0.072],[0.453,-0.117,0.072,0.072],[0.547,-0.117,0.072,0.072],[0.547,-0.022,0.072,0.072],[0.563,0.373,0.046,0.046],[0.563,0.437,0.046,0.046],[0.5,0.753,0.046,0.046],[0.5,0.88,0.162,0.163],[0.437,1.133,0.046,0.046,1],[0.5,1.133,0.046,0.046],[0.563,1.133,0.046,0.046],[0.453,1.308,0.072,0.072],[0.547,1.308,0.072,0.072],[0.5,1.45,0.162,0.155],[0.5,1.64,0.162,0.157],[0.437,1.767,0.046,0.046],[0.5,1.767,0.046,0.046],[0.563,1.767,0.046,0.046,1],[0.5,2.02,0.159,0.161],[0.437,2.337,0.046,0.046,1],[0.5,2.337,0.046,0.046,1],[0.642,-2.303,0.072,0.072],[0.69,-2.16,0.163,0.156],[0.642,-1.732,0.072,0.072],[0.627,-1.653,0.046,0.046],[0.753,-1.463,0.046,0.046],[0.753,-1.4,0.046,0.046],[0.753,-1.337,0.046,0.046],[0.753,-1.273,0.046,0.046],[0.753,-1.083,0.046,0.046],[0.753,-1.02,0.046,0.046],[0.753,-0.957,0.046,0.046],[0.753,-0.893,0.046,0.046],[0.753,-0.45,0.046,0.046],[0.753,-0.26,0.046,0.046],[0.753,-0.197,0.046,0.046],[0.753,-0.133,0.046,0.046,1],[0.753,-0.07,0.046,0.046],[0.753,-0.007,0.046,0.046],[0.753,0.057,0.046,0.046],[0.753,0.437,0.046,0.046],[0.753,0.5,0.046,0.046],[0.753,0.753,0.046,0.046],[0.642,1.308,0.072,0.072,1],[0.738,1.308,0.072,0.072],[0.69,1.45,0.156,0.16],[0.69,1.64,0.154,0.162],[0.627,1.767,0.046,0.046,1],[0.69,1.893,0.046,0.046],[0.753,1.893,0.046,0.046,1],[0.69,2.21,0.166,0.155],[0.817,-2.287,0.046,0.046],[0.88,-2.287,0.046,0.046],[0.833,-2.208,0.072,0.072],[0.833,-2.112,0.072,0.072],[0.927,-2.208,0.072,0.072],[0.833,-2.018,0.072,0.072],[0.88,-1.653,0.046,0.046],[0.943,-1.653,0.046,0.046,1],[0.88,-1.4,0.161,0.161],[0.833,-1.258,0.072,0.072,1],[0.927,-1.258,0.072,0.072,1],[0.833,-0.973,0.072,0.072],[0.943,-0.767,0.046,0.046],[0.833,-0.688,0.072,0.072],[0.927,-0.688,0.072,0.072],[0.927,-0.593,0.072,0.072],[0.817,-0.45,0.046,0.046],[0.833,-0.212,0.072,0.072],[0.927,-0.212,0.072,0.072],[0.88,-0.07,0.156,0.165,1],[0.927,0.072,0.072,0.072],[0.943,0.563,0.046,0.046,1],[0.833,0.738,0.072,0.072],[0.927,0.738,0.072,0.072],[0.833,0.833,0.072,0.072],[0.927,0.833,0.072,0.072,1],[0.927,0.927,0.072,0.072],[0.833,1.308,0.072,0.072],[0.833,1.403,0.072,0.072],[0.833,1.498,0.072,0.072],[0.927,1.498,0.072,0.072],[0.88,1.64,0.16,0.165],[0.927,1.877,0.072,0.072,1],[0.88,2.02,0.159,0.157],[1.133,-2.097,0.046,0.046],[1.117,-2.018,0.072,0.072],[1.117,-1.923,0.072,0.072],[1.117,-1.827,0.072,0.072],[1.007,-1.653,0.046,0.046],[1.07,-1.653,0.046,0.046],[1.133,-1.653,0.046,0.046],[1.07,-1.4,0.161,0.164,1],[1.07,-1.21,0.16,0.16],[1.022,-0.782,0.072,0.072],[1.117,-0.782,0.072,0.072],[1.07,-0.64,0.16,0.163],[1.117,-0.497,0.072,0.072,1],[1.022,-0.212,0.072,0.072],[1.022,-0.117,0.072,0.072],[1.022,-0.022,0.072,0.072],[1.117,-0.022,0.072,0.072],[1.022,0.072,0.072,0.072],[1.117,0.453,0.072,0.072],[1.022,0.738,0.072,0.072],[1.117,0.738,0.072,0.072,1],[1.07,0.88,0.16,0.154,1],[1.07,1.133,0.046,0.046],[1.133,1.133,0.046,0.046],[1.022,1.212,0.072,0.072],[1.117,1.212,0.072,0.072],[1.117,1.308,0.072,0.072],[1.117,1.403,0.072,0.072,1],[1.007,1.577,0.046,0.046,1],[1.007,1.64,0.046,0.046,1],[1.022,1.877,0.072,0.072],[1.117,1.877,0.072,0.072],[1.022,2.163,0.072,0.072],[1.117,2.163,0.072,0.072,1],[1.212,-2.208,0.072,0.072],[1.212,-2.112,0.072,0.072],[1.308,-2.112,0.072,0.072],[1.26,-1.97,0.155,0.155],[1.212,-1.827,0.072,0.072],[1.308,-1.827,0.072,0.072],[1.26,-1.4,0.165,0.155],[1.212,-1.258,0.072,0.072],[1.212,-1.163,0.072,0.072],[1.308,-1.258,0.072,0.072],[1.212,-0.877,0.072,0.072],[1.212,-0.782,0.072,0.072],[1.308,-0.782,0.072,0.072],[1.26,-0.64,0.154,0.157],[1.212,-0.497,0.072,0.072],[1.308,-0.497,0.072,0.072,1],[1.308,-0.212,0.072,0.072],[1.308,-0.117,0.072,0.072],[1.308,-0.022,0.072,0.072],[1.308,0.072,0.072,0.072],[1.26,0.5,0.157,0.156,1],[1.212,0.833,0.072,0.072],[1.197,1.133,0.046,0.046],[1.26,1.133,0.046,0.046],[1.323,1.133,0.046,0.046],[1.26,1.26,0.164,0.156],[1.26,1.45,0.157,0.154,1],[1.308,1.593,0.072,0.072],[1.197,1.893,0.046,0.046],[1.323,1.767,0.046,0.046],[1.212,1.972,0.072,0.072,1],[1.212,2.067,0.072,0.072],[1.212,2.163,0.072,0.072],[1.308,2.163,0.072,0.072],[1.387,-2.16,0.046,0.046],[1.387,-2.097,0.046,0.046],[1.387,-2.033,0.046,0.046],[1.387,-1.97,0.046,0.046],[1.387,-1.907,0.046,0.046],[1.387,-1.843,0.046,0.046],[1.387,-1.78,0.046,0.046],[1.387,-1.463,0.046,0.046],[1.387,-1.4,0.046,0.046,1],[1.387,-1.337,0.046,0.046],[1.387,-1.273,0.046,0.046],[1.387,-1.02,0.046,0.046],[1.387,-0.767,0.046,0.046],[1.387,-0.703,0.046,0.046],[1.387,-0.64,0.046,0.046],[1.387,-0.577,0.046,0.046],[1.387,-0.513,0.046,0.046],[1.387,-0.45,0.046,0.046],[1.387,-0.26,0.046,0.046],[1.387,-0.197,0.046,0.046],[1.387,-0.133,0.046,0.046,1],[1.387,-0.07,0.046,0.046],[1.387,-0.007,0.046,0.046],[1.387,0.057,0.046,0.046],[1.387,0.437,0.046,0.046],[1.387,0.5,0.046,0.046],[1.387,0.563,0.046,0.046],[1.387,1.26,0.046,0.046],[1.387,1.323,0.046,0.046],[1.387,1.387,0.046,0.046],[1.387,1.45,0.046,0.046],[1.387,1.513,0.046,0.046],[1.387,1.577,0.046,0.046,1],[1.387,1.767,0.046,0.046],[1.387,1.83,0.046,0.046],[1.387,1.893,0.046,0.046,1],[1.593,-2.112,0.072,0.072],[1.64,-1.78,0.153,0.155],[1.64,-1.653,0.046,0.046],[1.703,-1.653,0.046,0.046],[1.593,-1.448,0.072,0.072],[1.688,-1.448,0.072,0.072],[1.577,-1.147,0.046,0.046],[1.703,-1.21,0.046,0.046],[1.593,-0.593,0.072,0.072],[1.593,-0.497,0.072,0.072,1],[1.688,-0.497,0.072,0.072],[1.593,-0.212,0.072,0.072],[1.688,-0.212,0.072,0.072],[1.64,-0.07,0.156,0.158,1],[1.593,0.072,0.072,0.072,1],[1.688,0.072,0.072,0.072],[1.593,0.453,0.072,0.072],[1.593,0.547,0.072,0.072],[1.688,0.453,0.072,0.072],[1.688,0.833,0.072,0.072],[1.577,1.323,0.046,0.046],[1.64,1.323,0.046,0.046,1],[1.703,1.323,0.046,0.046],[1.593,1.403,0.072,0.072],[1.593,1.498,0.072,0.072],[1.688,1.403,0.072,0.072],[1.593,1.688,0.072,0.072],[1.688,1.688,0.072,0.072],[1.64,1.83,0.164,0.165],[1.64,2.02,0.163,0.158],[1.83,-1.97,0.155,0.164],[1.767,-1.653,0.046,0.046],[1.83,-1.653,0.046,0.046,1],[1.893,-1.653,0.046,0.046],[1.893,-1.337,0.046,0.046],[1.782,-1.258,0.072,0.072],[1.877,-1.258,0.072,0.072],[1.877,-1.163,0.072,0.072],[1.767,-0.767,0.046,0.046],[1.83,-0.767,0.046,0.046],[1.893,-0.767,0.046,0.046],[1.877,-0.688,0.072,0.072],[1.877,-0.593,0.072,0.072],[1.767,-0.45,0.046,0.046,1],[1.782,-0.212,0.072,0.072],[1.877,-0.212,0.072,0.072],[1.83,-0.07,0.153,0.154],[1.782,0.072,0.072,0.072,1],[1.877,0.072,0.072,0.072,1],[1.767,0.437,0.046,0.046],[1.893,0.563,0.046,0.046],[1.782,0.738,0.072,0.072],[1.877,0.738,0.072,0.072],[1.83,0.88,0.161,0.16],[1.767,1.323,0.046,0.046],[1.83,1.323,0.046,0.046],[1.782,1.403,0.072,0.072],[1.782,1.688,0.072,0.072],[1.877,1.593,0.072,0.072],[1.877,1.688,0.072,0.072],[1.83,1.83,0.158,0.156],[1.782,1.972,0.072,0.072],[1.877,1.972,0.072,0.072,1],[1.972,-1.923,0.072,0.072],[2.067,-1.923,0.072,0.072],[2.02,-1.78,0.157,0.158],[1.957,-1.653,0.046,0.046],[2.02,-1.653,0.046,0.046,1],[2.083,-1.653,0.046,0.046],[1.957,-1.337,0.046,0.046],[2.02,-1.21,0.155,0.155],[2.067,-1.067,0.072,0.072],[2.067,-0.973,0.072,0.072],[1.972,-0.782,0.072,0.072],[2.067,-0.877,0.072,0.072,1],[2.067,-0.782,0.072,0.072],[2.02,-0.64,0.155,0.163],[1.972,-0.497,0.072,0.072],[2.067,-0.497,0.072,0.072,1],[2.067,-0.212,0.072,0.072],[2.083,-0.133,0.046,0.046],[2.083,-0.07,0.046,0.046],[2.083,-0.007,0.046,0.046],[2.083,0.057,0.046,0.046],[2.02,0.5,0.156,0.162,1],[1.972,0.738,0.072,0.072],[2.067,0.738,0.072,0.072],[2.02,0.88,0.161,0.154,1],[1.957,1.133,0.046,0.046],[2.02,1.133,0.046,0.046],[2.083,1.133,0.046,0.046,1],[2.067,1.212,0.072,0.072],[1.957,1.513,0.046,0.046],[2.02,1.513,0.046,0.046],[2.02,1.64,0.154,0.161],[2.02,1.83,0.157,0.154],[1.972,1.972,0.072,0.072],[2.147,-1.907,0.046,0.046],[2.21,-1.907,0.046,0.046],[2.163,-1.827,0.072,0.072],[2.163,-1.732,0.072,0.072],[2.257,-1.827,0.072,0.072],[2.163,-1.448,0.072,0.072],[2.257,-1.448,0.072,0.072],[2.257,-1.353,0.072,0.072,1],[2.163,-1.163,0.072,0.072],[2.21,-1.02,0.162,0.154],[2.21,-0.83,0.162,0.159],[2.21,-0.64,0.155,0.16],[2.163,-0.497,0.072,0.072],[2.257,-0.497,0.072,0.072],[2.163,-0.212,0.072,0.072],[2.257,-0.212,0.072,0.072],[2.21,-0.07,0.166,0.166],[2.163,0.072,0.072,0.072],[2.257,0.072,0.072,0.072,1],[2.21,0.5,0.155,0.162],[2.163,0.738,0.072,0.072],[2.257,0.738,0.072,0.072],[2.21,0.88,0.154,0.16],[2.147,1.133,0.046,0.046,1],[2.21,1.133,0.046,0.046],[2.273,1.133,0.046,0.046],[2.147,1.197,0.046,0.046],[2.273,1.323,0.046,0.046,1],[2.257,1.403,0.072,0.072],[2.163,1.688,0.072,0.072],[2.163,1.782,0.072,0.072],[2.163,1.877,0.072,0.072],[2.257,1.782,0.072,0.072],[2.337,-1.843,0.046,0.046,1],[2.337,-1.78,0.046,0.046,1],[2.463,-1.653,0.046,0.046],[2.4,-1.4,0.159,0.165,1],[2.447,-1.258,0.072,0.072],[2.353,-0.973,0.072,0.072],[2.4,-0.83,0.161,0.156],[2.4,-0.64,0.166,0.165],[2.353,-0.497,0.072,0.072],[2.447,-0.497,0.072,0.072],[2.353,-0.212,0.072,0.072],[2.447,-0.212,0.072,0.072],[2.4,-0.07,0.163,0.156],[2.337,0.057,0.046,0.046],[2.4,0.057,0.046,0.046],[2.463,0.057,0.046,0.046],[2.463,0.373,0.046,0.046],[2.4,0.5,0.162,0.163,1],[2.353,0.738,0.072,0.072],[2.447,0.738,0.072,0.072],[2.4,0.88,0.163,0.163],[2.353,1.308,0.072,0.072],[2.447,1.212,0.072,0.072],[2.447,1.308,0.072,0.072],[2.4,1.45,0.158,0.157],[2.463,1.577,0.046,0.046],[2.353,1.782,0.072,0.072],[2.653,-1.653,0.046,0.046],[2.653,-1.463,0.046,0.046],[2.653,-1.4,0.046,0.046],[2.653,-1.337,0.046,0.046],[2.653,-1.273,0.046,0.046],[2.653,-1.21,0.046,0.046],[2.653,-1.147,0.046,0.046],[2.653,-1.083,0.046,0.046],[2.653,-1.02,0.046,0.046],[2.653,-0.703,0.046,0.046],[2.653,-0.64,0.046,0.046],[2.653,-0.577,0.046,0.046],[2.653,-0.513,0.046,0.046],[2.653,-0.45,0.046,0.046,1],[2.653,-0.26,0.046,0.046],[2.653,-0.197,0.046,0.046,1],[2.653,-0.133,0.046,0.046],[2.653,-0.07,0.046,0.046],[2.653,-0.007,0.046,0.046],[2.653,0.057,0.046,0.046],[2.653,0.563,0.046,0.046],[2.653,0.753,0.046,0.046],[2.653,1.133,0.046,0.046],[2.653,1.197,0.046,0.046,1],[2.653,1.26,0.046,0.046],[2.653,1.323,0.046,0.046],[2.653,1.387,0.046,0.046],[2.653,1.45,0.046,0.046],[2.653,1.513,0.046,0.046],[2.653,1.577,0.046,0.046],[2.653,1.64,0.046,0.046],[2.732,-1.448,0.072,0.072],[2.732,-1.353,0.072,0.072,1],[2.828,-1.448,0.072,0.072],[2.78,-1.02,0.161,0.161],[2.828,-0.877,0.072,0.072],[2.732,-0.593,0.072,0.072],[2.732,-0.497,0.072,0.072],[2.732,-0.212,0.072,0.072],[2.828,-0.212,0.072,0.072],[2.78,-0.07,0.16,0.159],[2.717,0.057,0.046,0.046],[2.843,0.753,0.046,0.046],[2.732,0.927,0.072,0.072],[2.828,0.833,0.072,0.072,1],[2.828,0.927,0.072,0.072],[2.717,1.133,0.046,0.046],[2.78,1.133,0.046,0.046],[2.843,1.133,0.046,0.046],[2.78,1.26,0.159,0.159],[2.78,1.45,0.159,0.153,1],[2.732,1.593,0.072,0.072],[2.922,-1.448,0.072,0.072],[3.018,-1.353,0.072,0.072],[2.97,-1.21,0.165,0.166,1],[2.97,-0.83,0.163,0.158],[2.922,-0.688,0.072,0.072],[3.018,-0.688,0.072,0.072],[3.018,-0.593,0.072,0.072],[3.018,-0.497,0.072,0.072],[2.907,-0.197,0.046,0.046],[2.922,-0.022,0.072,0.072],[3.018,0.547,0.072,0.072],[2.922,0.738,0.072,0.072],[3.018,0.738,0.072,0.072],[2.97,0.88,0.157,0.158],[2.907,1.133,0.046,0.046],[2.97,1.133,0.046,0.046],[3.033,1.133,0.046,0.046],[2.97,1.26,0.16,0.162],[2.922,1.403,0.072,0.072],[3.097,-1.337,0.046,0.046],[3.112,-1.258,0.072,0.072],[3.112,-1.163,0.072,0.072],[3.208,-1.163,0.072,0.072],[3.16,-1.02,0.164,0.165],[3.16,-0.64,0.16,0.157],[3.112,-0.497,0.072,0.072],[3.208,-0.497,0.072,0.072],[3.112,-0.212,0.072,0.072],[3.208,-0.212,0.072,0.072],[3.16,-0.07,0.161,0.159],[3.112,0.357,0.072,0.072,1],[3.208,0.357,0.072,0.072],[3.16,0.5,0.155,0.166],[3.112,0.738,0.072,0.072],[3.208,0.738,0.072,0.072],[3.112,0.833,0.072,0.072],[3.208,0.833,0.072,0.072],[3.208,0.927,0.072,0.072],[3.097,1.133,0.046,0.046],[3.16,1.133,0.046,0.046,1],[3.223,1.133,0.046,0.046],[3.112,1.212,0.072,0.072,1],[3.112,1.308,0.072,0.072],[3.208,1.212,0.072,0.072],[3.287,-1.147,0.046,0.046],[3.303,-1.067,0.072,0.072],[3.303,-0.973,0.072,0.072],[3.397,-0.973,0.072,0.072],[3.35,-0.83,0.157,0.157],[3.35,-0.64,0.161,0.165],[3.303,-0.497,0.072,0.072],[3.397,-0.497,0.072,0.072],[3.303,-0.212,0.072,0.072],[3.397,-0.212,0.072,0.072],[3.303,0.357,0.072,0.072],[3.397,0.357,0.072,0.072],[3.303,0.738,0.072,0.072,1],[3.397,0.738,0.072,0.072,1],[3.287,1.133,0.046,0.046,1],[3.493,-0.782,0.072,0.072],[3.493,-0.497,0.072,0.072],[3.587,-0.497,0.072,0.072],[3.493,-0.212,0.072,0.072],[3.587,-0.212,0.072,0.072],[3.493,-0.117,0.072,0.072],[3.587,-0.117,0.072,0.072],[3.493,0.357,0.072,0.072],[3.587,0.357,0.072,0.072],[3.54,0.5,0.154,0.166],[3.493,0.738,0.072,0.072],[3.493,0.833,0.072,0.072,1],[3.667,-0.577,0.046,0.046],[3.683,-0.497,0.072,0.072,1],[3.683,-0.212,0.072,0.072],[3.683,-0.117,0.072,0.072,1],[3.683,0.357,0.072,0.072,1],[3.683,0.453,0.072,0.072]];          // [x, z, w, d, brick?]
    const RH_PARTERRES = [[-3.49,0.5],[-3.3,0.88],[-3.11,-1.21],[-3.11,-0.83],[-2.92,-1.02],[-2.92,0.88],[-2.92,1.26],[-2.73,-1.4],[-2.35,1.45],[-2.16,-1.78],[-1.97,1.83],[-0.83,2.21],[-0.64,-2.16],[-0.26,2.21],[0.31,2.02],[0.5,-2.16],[0.5,2.21],[0.69,-1.97],[0.69,2.02],[0.88,2.21],[1.07,2.02],[1.64,-1.97],[1.83,-1.78],[2.78,-1.21],[2.97,-1.02],[3.16,-0.83],[3.35,-0.07],[3.35,0.5],[3.35,0.88],[3.54,-0.64]]; // formal parterre parks
    const RH_RONDS = [[0.229,-0.736,0.05],[0.502,-1.21,0.05],[0.843,-1.8,0.05],[0.56,-0.663,0.05],[1.168,-1.015,0.05],[1.913,-1.444,0.05],[0.576,0.658,0.05],[0.85,1.132,0.05],[1.19,1.721,0.05],[-0.576,0.658,0.05],[-0.85,1.132,0.05],[-1.19,1.721,0.05],[-0.56,-0.663,0.05],[-1.168,-1.015,0.05],[-1.913,-1.444,0.05],[-0.229,-0.736,0.05],[-0.502,-1.21,0.05],[-0.843,-1.8,0.05],[-2.56,-1.56,0.054],[-2.56,1.04,0.054],[-1.48,-1.56,0.054],[-1.48,1.04,0.054],[1.48,-1.56,0.054],[1.48,1.04,0.054],[2.56,-1.56,0.054],[2.56,1.04,0.054],[-2.56,-0.978,0.046],[-1.48,1.631,0.046],[1.48,1.631,0.046],[2.56,-0.978,0.046],[-1.664,-1.56,0.046],[1.664,-1.56,0.046]];    // new fountain rond-points [x, z, r]
    const RH_SPOKES = [[1.149,-2.329],[2.579,-1.829],[1.496,2.251],[-1.496,2.251],[-2.579,-1.829],[-1.149,-2.329]];   // outer ends of the 6 new radial avenues (from the Palace)
    const RH_CROSS_X = [-2.56, -1.48, 1.48, 2.56];
    const RH_CROSS_Z = [-1.56, 1.04];
    const crossZSpan = (x) => { const q = 1 - (x / (RXK * 0.975)) ** 2; return q > 0 ? RZK * 0.975 * Math.sqrt(q) : 0; };
    const crossXSpan = (z) => { const q = 1 - (z / (RZK * 0.975)) ** 2; return q > 0 ? RXK * 0.975 * Math.sqrt(q) : 0; };
    // courtyard blocks: slate-blue mansard rim, cream/brick walls, green garden court
    for (const b of RH_BLOCKS) {
      const [bx, bz, bw, bd] = b;
      planPoly(g, planRect(bx, bz, bw, bd), 0x24395C, 1, 4.405);
      planPoly(g, planRect(bx, bz, bw * 0.90, bd * 0.90), b[4] ? 0xB5715A : 0xF4EDDD, 1, 4.41);
      planPoly(g, planRect(bx, bz, bw * 0.56, bd * 0.56), 0x4F7F41, 1, 4.415);
    }
    // formal parterre parks
    for (const [gx, gz] of RH_PARTERRES) {
      planPoly(g, planRect(gx, gz, 0.166, 0.166), 0xE2D9C4, 1, 4.405);
      planPoly(g, planRect(gx, gz, 0.142, 0.142), 0x35632F, 1, 4.41);
      planLine(g, [gx - 0.07, gz], [gx + 0.07, gz], 0.007, 0xE2D9C4, 4.415);
      planLine(g, [gx, gz - 0.07], [gx, gz + 0.07], 0.007, 0xE2D9C4, 4.415);
    }
    // two new inner ring boulevards
    for (const k of [0.30, 0.75]) {
      planRing(g, planEllipse(0, 0, RXK * k, RZK * k), 0.046, 0xD8D0BE, 4.42);
      planRing(g, planEllipse(0, 0, RXK * k, RZK * k), 0.030, 0x5A6169, 4.422);
      planRing(g, planEllipse(0, 0, RXK * k, RZK * k), 0.009, PARK, 4.424);
    }
    // 6 new radial avenues + grand cross-axes
    for (const e of RH_SPOKES) {
      const dx = e[0] - px, dz = e[1] - pz, len = Math.hypot(dx, dz);
      const s = [px + (dx / len) * 0.175, pz + (dz / len) * 0.175];
      planLine(g, s, e, 0.064, 0xDCD4C2, 4.426);
      planLine(g, s, e, 0.046, 0x5A6169, 4.428);
    }
    for (const x of RH_CROSS_X) { const zs = crossZSpan(x); planLine(g, [x, -zs], [x, zs], 0.060, 0xDCD4C2, 4.426); planLine(g, [x, -zs], [x, zs], 0.042, 0x5A6169, 4.428); }
    for (const z of RH_CROSS_Z) { const xs = crossXSpan(z); planLine(g, [-xs, z], [xs, z], 0.060, 0xDCD4C2, 4.426); planLine(g, [-xs, z], [xs, z], 0.042, 0x5A6169, 4.428); }

    // ---- existing 6 radiating park boulevards (unchanged) ----
    const targets = [[0, RZK - 0.03], [0, -RZK + 0.03], [RXK - 0.03, -0.34], [-RXK + 0.03, -0.34], [2.6, 1.85], [-2.55, 1.85]];
    for (const t of targets) {
      planLine(g, [px, pz], t, 0.11, 0x3B4A3A, 4.43);
      planLine(g, [px, pz], t, 0.076, 0xF1EAD6, 4.432);
      planLine(g, [px, pz], t, 0.018, PARK, 4.434);
    }
    planRing(g, planEllipse(0, 0, RXK * 0.5, RZK * 0.5), 0.07, 0x3B4A3A, 4.436);   // existing 0.50 parkway
    planRing(g, planEllipse(0, 0, RXK * 0.5, RZK * 0.5), 0.048, 0xF1EAD6, 4.437);
    planPoly(g, planEllipse(px, pz, 0.2, 0.2, 40), CREAM, 1, 4.47);
    for (const [fx, fz] of [[0, 0.62], [1.3, -0.34], [-1.3, -0.34]]) planPoly(g, planEllipse(fx, fz, 0.068, 0.068, 28), CREAM, 1, 4.46);
    // new fountain rond-points
    for (const [rx, rz, rr] of RH_RONDS) {
      planPoly(g, planEllipse(rx, rz, rr, rr, 24), CREAM, 1, 4.46);
      planPoly(g, planEllipse(rx, rz, rr * 0.34, rr * 0.34, 16), 0x2F7FA8, 1, 4.465);
    }
    // existing villa / block rows flanking the boulevards (small light blocks)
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
    // Rotated street grid inside the diamond (world3 fix): exact rotated-square coords
    // (u, v) in [-8, 8] x [-8, 8] mapped by x = (u - v)/√2, z = (u + v)/√2, so every line
    // runs parallel to a diamond edge and stays fully inside the 16 × 16 km border.
    {
      const c = Math.SQRT1_2;
      const rot = (u, v) => [(u - v) * c, (u + v) * c];
      for (let i = -7; i <= 7; i++) {
        const o = i * 1.0;
        if (Math.abs(o) < 0.3) continue;
        planLine(g, rot(o, -8), rot(o, 8), 0.018, 0xEDE6D3, 4.4, 0.8);   // constant u
        planLine(g, rot(-8, o), rot(8, o), 0.018, 0xEDE6D3, 4.4, 0.8);   // constant v
      }
    }
    planPoly(g, planRect(0.1, -0.1, 3.2, 0.5, 0), 0xD8E2C8, 1, 4.46);   // Grand Mall
    planRing(g, dia, 0.06, GOLD, 4.5);
    planBox3D(g, -0.6, -0.3, 0.36, 0.07, 0.22, STONE);
    planBox3D(g, 0.8, 0.3, 0.3, 0.06, 0.2, CREAM);
    planBox3D(g, 0, 0, 0.05, 0.12, 0.05, GOLD);
  }

  // ---- Nordia: 10 km circular district at the Øresund chokepoint (Helsingør–Helsingborg), city grids & buildings ----
  {
    const g = planGroupFor(byId('nordia'));
    const ND = {"blocks":[[[-5.978,-3.261],[-6.353,-3.26],[-6.353,-3.45],[-5.978,-3.29]],[[-5.978,-3.087],[-5.978,-2.764],[-6.352,-2.764],[-6.352,-3.086]],[[-5.977,-2.59],[-5.977,-2.268],[-6.351,-2.267],[-6.352,-2.59]],[[-5.977,-2.094],[-5.976,-1.771],[-6.35,-1.77],[-6.351,-2.093]],[[-5.976,-1.597],[-5.976,-1.274],[-6.35,-1.274],[-6.35,-1.597]],[[-5.975,-1.101],[-5.975,-0.778],[-6.349,-0.777],[-6.349,-1.1]],[[-5.975,-0.604],[-5.974,-0.281],[-6.348,-0.281],[-6.349,-0.604]],[[-5.974,-0.108],[-5.973,0.215],[-6.348,0.216],[-6.348,-0.107]],[[-5.973,0.389],[-5.973,0.712],[-6.347,0.712],[-6.347,0.389]],[[-5.972,0.886],[-5.972,1.208],[-6.346,1.209],[-6.347,0.886]],[[-5.972,1.382],[-5.971,1.705],[-6.345,1.705],[-6.346,1.383]],[[-5.971,1.879],[-5.971,2.201],[-6.345,2.202],[-6.345,1.879]],[[-5.97,2.375],[-5.97,2.698],[-6.344,2.698],[-6.344,2.376]],[[-5.97,2.872],[-5.969,3.194],[-6.343,3.195],[-6.344,2.872]],[[-5.969,3.368],[-5.969,3.691],[-6.342,3.692],[-6.343,3.369]],[[-5.968,3.865],[-5.968,4.188],[-6.342,4.188],[-6.342,3.865]],[[-5.968,4.361],[-5.967,4.684],[-6.341,4.685],[-6.341,4.362]],[[-5.967,4.858],[-5.966,5.181],[-6.34,5.181],[-6.341,4.858]],[[-5.547,-3.087],[-5.429,-2.988],[-5.429,-2.765],[-5.803,-2.764],[-5.803,-3.087]],[[-5.428,-2.591],[-5.428,-2.268],[-5.802,-2.268],[-5.803,-2.591]],[[-5.428,-2.095],[-5.427,-1.772],[-5.802,-1.771],[-5.802,-2.094]],[[-5.427,-1.598],[-5.427,-1.275],[-5.801,-1.275],[-5.801,-1.597]],[[-5.426,-1.101],[-5.426,-0.779],[-5.8,-0.778],[-5.801,-1.101]],[[-5.426,-0.605],[-5.425,-0.282],[-5.8,-0.282],[-5.8,-0.604]],[[-5.425,-0.108],[-5.425,0.214],[-5.799,0.215],[-5.799,-0.108]],[[-5.424,0.388],[-5.424,0.711],[-5.798,0.711],[-5.799,0.389]],[[-5.424,0.885],[-5.423,1.208],[-5.797,1.208],[-5.798,0.885]],[[-5.423,1.381],[-5.423,1.704],[-5.797,1.705],[-5.797,1.382]],[[-5.423,1.878],[-5.422,2.201],[-5.796,2.201],[-5.797,1.878]],[[-5.422,2.374],[-5.422,2.697],[-5.795,2.698],[-5.796,2.375]],[[-5.421,2.871],[-5.421,3.194],[-5.795,3.194],[-5.795,2.871]],[[-5.421,3.368],[-5.42,3.69],[-5.794,3.691],[-5.795,3.368]],[[-5.42,3.864],[-5.42,4.187],[-5.793,4.187],[-5.794,3.865]],[[-5.435,4.361],[-5.672,4.684],[-5.793,4.684],[-5.793,4.361]],[[-5.786,4.858],[-5.793,4.872],[-5.793,4.858]],[[-5.254,-2.765],[-5.254,-2.841],[-5.163,-2.765]],[[-4.957,-2.592],[-4.879,-2.527],[-4.879,-2.269],[-5.253,-2.269],[-5.254,-2.591]],[[-4.879,-2.095],[-4.878,-1.772],[-5.253,-1.772],[-5.253,-2.095]],[[-4.878,-1.599],[-4.878,-1.276],[-5.252,-1.275],[-5.252,-1.598]],[[-4.878,-1.102],[-4.877,-0.779],[-5.251,-0.779],[-5.252,-1.102]],[[-4.877,-0.606],[-4.877,-0.283],[-5.251,-0.282],[-5.251,-0.605]],[[-4.876,-0.109],[-4.876,0.214],[-5.25,0.214],[-5.251,-0.109]],[[-4.876,0.388],[-4.875,0.71],[-5.25,0.711],[-5.25,0.388]],[[-4.875,0.884],[-4.875,1.207],[-5.249,1.207],[-5.249,0.885]],[[-4.875,1.381],[-4.874,1.703],[-5.248,1.704],[-5.249,1.381]],[[-4.874,1.877],[-4.874,2.2],[-5.248,2.2],[-5.248,1.878]],[[-4.874,2.374],[-4.873,2.697],[-5.247,2.697],[-5.247,2.374]],[[-4.873,2.87],[-4.873,3.193],[-5.246,3.194],[-5.247,2.871]],[[-4.872,3.367],[-4.872,3.593],[-4.943,3.69],[-5.246,3.69],[-5.246,3.367]],[[-5.07,3.864],[-5.245,4.102],[-5.246,3.864]],[[-4.704,-2.269],[-4.704,-2.38],[-4.573,-2.269]],[[-4.366,-2.096],[-4.33,-2.065],[-4.329,-1.773],[-4.704,-1.773],[-4.704,-2.095]],[[-4.329,-1.599],[-4.329,-1.276],[-4.703,-1.276],[-4.703,-1.599]],[[-4.329,-1.103],[-4.328,-0.78],[-4.703,-0.78],[-4.703,-1.102]],[[-4.328,-0.606],[-4.328,-0.283],[-4.702,-0.283],[-4.702,-0.606]],[[-4.328,-0.11],[-4.327,0.213],[-4.701,0.214],[-4.702,-0.109]],[[-4.327,0.387],[-4.327,0.71],[-4.701,0.71],[-4.701,0.387]],[[-4.327,0.884],[-4.326,1.206],[-4.7,1.207],[-4.701,0.884]],[[-4.326,1.38],[-4.326,1.703],[-4.7,1.703],[-4.7,1.38]],[[-4.326,1.877],[-4.325,2.199],[-4.699,2.2],[-4.7,1.877]],[[-4.325,2.373],[-4.325,2.696],[-4.699,2.696],[-4.699,2.374]],[[-4.341,2.87],[-4.578,3.193],[-4.698,3.193],[-4.699,2.87]],[[-4.155,-1.773],[-4.155,-1.918],[-3.983,-1.773]],[[-3.78,-1.6],[-3.78,-1.277],[-4.154,-1.277],[-4.154,-1.599]],[[-3.78,-1.103],[-3.779,-0.78],[-4.154,-0.78],[-4.154,-1.103]],[[-3.779,-0.607],[-3.779,-0.284],[-4.153,-0.284],[-4.154,-0.606]],[[-3.779,-0.11],[-3.779,0.213],[-4.153,0.213],[-4.153,-0.11]],[[-3.778,0.386],[-3.778,0.709],[-4.152,0.71],[-4.153,0.387]],[[-3.778,0.883],[-3.778,1.206],[-4.152,1.206],[-4.152,0.883]],[[-3.778,1.38],[-3.777,1.702],[-4.151,1.703],[-4.152,1.38]],[[-3.777,1.876],[-3.777,2.1],[-3.849,2.199],[-4.151,2.199],[-4.151,1.876]],[[-3.977,2.373],[-4.15,2.609],[-4.151,2.373]],[[-3.231,-1.104],[-3.231,-0.781],[-3.605,-0.781],[-3.605,-1.103]],[[-3.229,0.883],[-3.229,1.205],[-3.603,1.206],[-3.603,0.883]],[[4.67,-4.826],[4.669,-4.504],[4.27,-4.504],[4.27,-4.827]],[[4.669,-4.33],[4.669,-4.007],[4.269,-4.008],[4.269,-4.33]],[[4.668,-3.833],[4.668,-3.511],[4.269,-3.511],[4.269,-3.834]],[[4.668,-3.337],[4.668,-3.014],[4.268,-3.014],[4.268,-3.337]],[[4.667,-2.84],[4.667,-2.517],[4.268,-2.518],[4.268,-2.841]],[[4.667,-2.344],[4.666,-2.021],[4.267,-2.021],[4.268,-2.344]],[[4.666,-1.847],[4.666,-1.524],[4.267,-1.525],[4.267,-1.848]],[[4.664,0.636],[4.663,0.958],[4.264,0.958],[4.265,0.635]],[[4.663,1.132],[4.663,1.455],[4.264,1.455],[4.264,1.132]],[[4.662,1.629],[4.662,1.951],[4.263,1.951],[4.264,1.628]],[[4.662,2.125],[4.662,2.448],[4.263,2.448],[4.263,2.125]],[[4.661,2.622],[4.661,2.945],[4.262,2.944],[4.263,2.621]],[[4.661,3.118],[4.66,3.441],[4.262,3.441],[4.262,3.118]],[[4.66,3.615],[4.66,3.745],[4.656,3.741],[4.474,3.615]],[[5.269,-4.826],[5.268,-4.503],[4.869,-4.503],[4.869,-4.826]],[[5.268,-4.329],[5.268,-4.006],[4.868,-4.007],[4.869,-4.33]],[[5.268,-3.833],[5.267,-3.51],[4.868,-3.51],[4.868,-3.833]],[[5.267,-3.336],[5.267,-3.013],[4.867,-3.014],[4.868,-3.337]],[[5.266,-2.84],[5.266,-2.517],[4.867,-2.517],[4.867,-2.84]],[[5.266,-2.343],[5.265,-2.02],[4.866,-2.021],[4.866,-2.343]],[[5.265,-1.846],[5.265,-1.524],[4.866,-1.524],[4.866,-1.847]],[[5.265,-1.35],[5.264,-1.027],[4.865,-1.028],[4.865,-1.35]],[[5.264,-0.853],[5.264,-0.531],[4.864,-0.531],[4.865,-0.854]],[[5.263,-0.357],[5.263,-0.034],[4.864,-0.035],[4.864,-0.357]],[[5.263,0.14],[5.262,0.463],[4.863,0.462],[4.864,0.139]],[[5.262,0.636],[5.262,0.959],[4.863,0.959],[4.863,0.636]],[[5.261,1.133],[5.261,1.456],[4.862,1.455],[4.862,1.132]],[[5.261,1.629],[5.26,1.952],[4.862,1.952],[4.862,1.629]],[[5.26,2.126],[5.26,2.449],[4.861,2.448],[4.861,2.125]],[[5.26,2.623],[5.259,2.945],[4.86,2.945],[4.861,2.622]],[[5.259,3.119],[5.259,3.442],[4.86,3.441],[4.86,3.119]],[[5.258,3.616],[5.258,3.938],[4.859,3.938],[4.86,3.615]],[[5.258,4.112],[5.258,4.33],[5.035,4.112]],[[5.868,-4.825],[5.868,-4.502],[5.468,-4.503],[5.469,-4.825]],[[5.867,-4.328],[5.867,-4.006],[5.468,-4.006],[5.468,-4.329]],[[5.867,-3.832],[5.866,-3.509],[5.467,-3.51],[5.467,-3.832]],[[5.866,-3.335],[5.866,-3.013],[5.466,-3.013],[5.467,-3.336]],[[5.865,-2.839],[5.865,-2.516],[5.466,-2.517],[5.466,-2.839]],[[5.865,-2.342],[5.864,-2.019],[5.465,-2.02],[5.465,-2.343]],[[5.864,-1.846],[5.864,-1.523],[5.464,-1.523],[5.465,-1.846]],[[5.863,-1.349],[5.863,-1.026],[5.464,-1.027],[5.464,-1.35]],[[5.863,-0.853],[5.862,-0.53],[5.463,-0.53],[5.463,-0.853]],[[5.862,-0.356],[5.862,-0.033],[5.462,-0.034],[5.463,-0.357]],[[5.861,0.141],[5.861,0.463],[5.462,0.463],[5.462,0.14]],[[5.861,0.637],[5.86,0.96],[5.461,0.959],[5.462,0.637]],[[5.86,1.134],[5.859,1.456],[5.461,1.456],[5.461,1.133]],[[5.859,1.63],[5.859,1.953],[5.46,1.952],[5.46,1.63]],[[5.859,2.127],[5.858,2.449],[5.459,2.449],[5.46,2.126]],[[5.858,2.623],[5.857,2.946],[5.459,2.946],[5.459,2.623]],[[5.857,3.12],[5.857,3.443],[5.458,3.442],[5.458,3.119]],[[5.857,3.616],[5.856,3.939],[5.457,3.939],[5.458,3.616]],[[5.856,4.113],[5.855,4.436],[5.457,4.435],[5.457,4.112]],[[6.467,-4.824],[6.467,-4.501],[6.067,-4.502],[6.068,-4.825]],[[6.467,-4.328],[6.466,-4.005],[6.067,-4.005],[6.067,-4.328]],[[6.466,-3.831],[6.465,-3.508],[6.066,-3.509],[6.066,-3.832]],[[6.465,-3.334],[6.465,-3.012],[6.065,-3.012],[6.066,-3.335]],[[6.464,-2.838],[6.464,-2.515],[6.065,-2.516],[6.065,-2.838]],[[6.464,-2.341],[6.463,-2.019],[6.064,-2.019],[6.064,-2.342]],[[6.463,-1.845],[6.462,-1.522],[6.063,-1.523],[6.064,-1.845]],[[6.462,-1.348],[6.462,-1.026],[6.062,-1.026],[6.063,-1.349]],[[6.461,-0.852],[6.461,-0.529],[6.062,-0.53],[6.062,-0.852]],[[6.461,-0.355],[6.46,-0.032],[6.061,-0.033],[6.062,-0.356]],[[6.46,0.141],[6.459,0.464],[6.06,0.464],[6.061,0.141]],[[6.459,0.638],[6.459,0.961],[6.06,0.96],[6.06,0.637]],[[6.458,1.134],[6.458,1.457],[6.059,1.457],[6.059,1.134]],[[6.458,1.631],[6.457,1.954],[6.058,1.953],[6.059,1.63]],[[6.457,2.128],[6.456,2.45],[6.058,2.45],[6.058,2.127]],[[6.456,2.624],[6.456,2.947],[6.057,2.946],[6.057,2.624]],[[6.455,3.121],[6.455,3.443],[6.056,3.443],[6.057,3.12]],[[6.455,3.617],[6.454,3.94],[6.055,3.939],[6.056,3.617]],[[6.454,4.114],[6.453,4.437],[6.055,4.436],[6.055,4.113]]],"streets":[[[-6.515,-3.519],[-6.515,-3.471],[-6.515,-3.272],[-6.515,-3.074],[-6.514,-2.875],[-6.514,-2.676],[-6.514,-2.478],[-6.513,-2.279],[-6.513,-2.081],[-6.513,-1.882],[-6.513,-1.683],[-6.512,-1.485],[-6.512,-1.286],[-6.512,-1.087],[-6.511,-0.889],[-6.511,-0.69],[-6.511,-0.492],[-6.51,-0.293],[-6.51,-0.094],[-6.51,0.104],[-6.51,0.303],[-6.509,0.501],[-6.509,0.7],[-6.509,0.899],[-6.508,1.097],[-6.508,1.296],[-6.508,1.495],[-6.507,1.693],[-6.507,1.892],[-6.507,2.09],[-6.507,2.289],[-6.506,2.488],[-6.506,2.686],[-6.506,2.885],[-6.505,3.084],[-6.505,3.282],[-6.505,3.481],[-6.504,3.679],[-6.504,3.878],[-6.504,4.077],[-6.503,4.275],[-6.503,4.474],[-6.503,4.672],[-6.503,4.871],[-6.502,5.07],[-6.502,5.268]],[[-5.966,-3.285],[-5.966,-3.273],[-5.966,-3.074],[-5.965,-2.876],[-5.965,-2.677],[-5.965,-2.479],[-5.964,-2.28],[-5.964,-2.081],[-5.964,-1.883],[-5.964,-1.684],[-5.963,-1.486],[-5.963,-1.287],[-5.963,-1.088],[-5.962,-0.89],[-5.962,-0.691],[-5.962,-0.492],[-5.962,-0.294],[-5.961,-0.095],[-5.961,0.103],[-5.961,0.302],[-5.961,0.501],[-5.96,0.699],[-5.96,0.898],[-5.96,1.097],[-5.959,1.295],[-5.959,1.494],[-5.959,1.692],[-5.959,1.891],[-5.958,2.09],[-5.958,2.288],[-5.958,2.487],[-5.958,2.685],[-5.957,2.884],[-5.957,3.083],[-5.957,3.281],[-5.956,3.48],[-5.956,3.679],[-5.956,3.877],[-5.956,4.076],[-5.955,4.274],[-5.955,4.473],[-5.955,4.672],[-5.954,4.87],[-5.954,5.069],[-5.954,5.203]],[[-5.416,-2.978],[-5.416,-2.877],[-5.416,-2.678],[-5.416,-2.479],[-5.415,-2.281],[-5.415,-2.082],[-5.415,-1.883],[-5.415,-1.685],[-5.414,-1.486],[-5.414,-1.288],[-5.414,-1.089],[-5.414,-0.89],[-5.413,-0.692],[-5.413,-0.493],[-5.413,-0.295],[-5.413,-0.096],[-5.412,0.103],[-5.412,0.301],[-5.412,0.5],[-5.412,0.699],[-5.411,0.897],[-5.411,1.096],[-5.411,1.294],[-5.411,1.493],[-5.41,1.692],[-5.41,1.89],[-5.41,2.089],[-5.41,2.288],[-5.409,2.486],[-5.409,2.685],[-5.409,2.883],[-5.409,3.082],[-5.408,3.281],[-5.408,3.479],[-5.408,3.678],[-5.408,3.876],[-5.407,4.075],[-5.407,4.274],[-5.407,4.323]],[[-4.867,-2.516],[-4.867,-2.48],[-4.866,-2.281],[-4.866,-2.083],[-4.866,-1.884],[-4.866,-1.686],[-4.865,-1.487],[-4.865,-1.288],[-4.865,-1.09],[-4.865,-0.891],[-4.865,-0.692],[-4.864,-0.494],[-4.864,-0.295],[-4.864,-0.097],[-4.864,0.102],[-4.863,0.301],[-4.863,0.499],[-4.863,0.698],[-4.863,0.897],[-4.863,1.095],[-4.862,1.294],[-4.862,1.492],[-4.862,1.691],[-4.862,1.89],[-4.861,2.088],[-4.861,2.287],[-4.861,2.485],[-4.861,2.684],[-4.861,2.883],[-4.86,3.081],[-4.86,3.28],[-4.86,3.479],[-4.86,3.577]],[[-4.317,-2.054],[-4.317,-1.885],[-4.317,-1.686],[-4.317,-1.487],[-4.316,-1.289],[-4.316,-1.09],[-4.316,-0.892],[-4.316,-0.693],[-4.316,-0.494],[-4.315,-0.296],[-4.315,-0.097],[-4.315,0.101],[-4.315,0.3],[-4.315,0.499],[-4.314,0.697],[-4.314,0.896],[-4.314,1.095],[-4.314,1.293],[-4.314,1.492],[-4.313,1.69],[-4.313,1.889],[-4.313,2.088],[-4.313,2.286],[-4.313,2.485],[-4.312,2.684],[-4.312,2.83]],[[-3.768,-1.593],[-3.768,-1.488],[-3.767,-1.289],[-3.767,-1.091],[-3.767,-0.892],[-3.767,-0.694],[-3.767,-0.495],[-3.767,-0.296],[-3.766,-0.098],[-3.766,0.101],[-3.766,0.3],[-3.766,0.498],[-3.766,0.697],[-3.766,0.895],[-3.765,1.094],[-3.765,1.293],[-3.765,1.491],[-3.765,1.69],[-3.765,1.889],[-3.764,2.083]],[[-3.218,-1.131],[-3.218,-1.091],[-3.218,-0.893],[-3.218,-0.694],[-3.218,-0.495],[-3.218,-0.297],[-3.218,-0.098],[-3.218,0.101],[-3.217,0.299],[-3.217,0.498],[-3.217,0.696],[-3.217,0.895],[-3.217,1.094],[-3.217,1.292],[-3.217,1.336]],[[-6.54,-3.223],[-6.39,-3.223],[-6.24,-3.223],[-6.091,-3.223],[-5.941,-3.223],[-5.822,-3.224]],[[-6.539,-2.726],[-6.389,-2.726],[-6.24,-2.727],[-6.09,-2.727],[-5.94,-2.727],[-5.79,-2.727],[-5.641,-2.727],[-5.491,-2.728],[-5.341,-2.728],[-5.191,-2.728],[-5.119,-2.728]],[[-6.538,-2.23],[-6.389,-2.23],[-6.239,-2.23],[-6.089,-2.23],[-5.939,-2.23],[-5.79,-2.231],[-5.64,-2.231],[-5.49,-2.231],[-5.34,-2.231],[-5.191,-2.231],[-5.041,-2.232],[-4.891,-2.232],[-4.742,-2.232],[-4.592,-2.232],[-4.529,-2.232]],[[-6.538,-1.733],[-6.388,-1.733],[-6.238,-1.733],[-6.088,-1.734],[-5.939,-1.734],[-5.789,-1.734],[-5.639,-1.734],[-5.49,-1.734],[-5.34,-1.735],[-5.19,-1.735],[-5.04,-1.735],[-4.891,-1.735],[-4.741,-1.735],[-4.591,-1.735],[-4.442,-1.736],[-4.292,-1.736],[-4.142,-1.736],[-3.992,-1.736],[-3.938,-1.736]],[[-6.537,-1.236],[-6.387,-1.237],[-6.237,-1.237],[-6.088,-1.237],[-5.938,-1.237],[-5.788,-1.237],[-5.639,-1.238],[-5.489,-1.238],[-5.339,-1.238],[-5.19,-1.238],[-5.04,-1.238],[-4.89,-1.239],[-4.74,-1.239],[-4.591,-1.239],[-4.441,-1.239],[-4.291,-1.239],[-4.142,-1.239],[-3.992,-1.24],[-3.842,-1.24],[-3.693,-1.24],[-3.543,-1.24],[-3.393,-1.24],[-3.348,-1.24]],[[-6.536,-0.74],[-6.386,-0.74],[-6.237,-0.74],[-6.087,-0.741],[-5.937,-0.741],[-5.788,-0.741],[-5.638,-0.741],[-5.488,-0.741],[-5.339,-0.742],[-5.189,-0.742],[-5.039,-0.742],[-4.89,-0.742],[-4.74,-0.742],[-4.59,-0.742],[-4.441,-0.743],[-4.291,-0.743],[-4.141,-0.743],[-3.991,-0.743],[-3.842,-0.743],[-3.692,-0.743],[-3.542,-0.743],[-3.393,-0.743],[-3.243,-0.744],[-3.093,-0.744],[-2.944,-0.744],[-2.794,-0.744],[-2.758,-0.744]],[[-6.535,-0.243],[-6.386,-0.244],[-6.236,-0.244],[-6.086,-0.244],[-5.937,-0.244],[-5.787,-0.244],[-5.637,-0.245],[-5.488,-0.245],[-5.338,-0.245],[-5.188,-0.245],[-5.039,-0.245],[-4.889,-0.246],[-4.739,-0.246],[-4.59,-0.246],[-4.44,-0.246],[-4.29,-0.246],[-4.141,-0.246],[-3.991,-0.246],[-3.841,-0.247],[-3.692,-0.247],[-3.542,-0.247],[-3.392,-0.247],[-3.243,-0.247],[-3.093,-0.247],[-2.943,-0.247],[-2.794,-0.247],[-2.644,-0.247],[-2.494,-0.248],[-2.45,-0.248]],[[-6.535,0.253],[-6.385,0.253],[-6.235,0.253],[-6.086,0.253],[-5.936,0.252],[-5.786,0.252],[-5.637,0.252],[-5.487,0.252],[-5.337,0.252],[-5.188,0.251],[-5.038,0.251],[-4.888,0.251],[-4.739,0.251],[-4.589,0.251],[-4.44,0.251],[-4.29,0.25],[-4.14,0.25],[-3.991,0.25],[-3.841,0.25],[-3.691,0.25],[-3.542,0.25],[-3.392,0.25],[-3.242,0.249],[-3.093,0.249],[-2.943,0.249],[-2.793,0.249],[-2.689,0.249]],[[-6.534,0.75],[-6.384,0.75],[-6.235,0.749],[-6.085,0.749],[-5.935,0.749],[-5.786,0.749],[-5.636,0.749],[-5.486,0.748],[-5.337,0.748],[-5.187,0.748],[-5.038,0.748],[-4.888,0.748],[-4.738,0.747],[-4.589,0.747],[-4.439,0.747],[-4.289,0.747],[-4.14,0.747],[-3.99,0.747],[-3.84,0.747],[-3.691,0.746],[-3.541,0.746],[-3.392,0.746],[-3.242,0.746],[-3.092,0.746],[-2.943,0.746],[-2.929,0.746]],[[-6.533,1.246],[-6.383,1.246],[-6.234,1.246],[-6.084,1.246],[-5.935,1.245],[-5.785,1.245],[-5.635,1.245],[-5.486,1.245],[-5.336,1.245],[-5.187,1.244],[-5.037,1.244],[-4.887,1.244],[-4.738,1.244],[-4.588,1.244],[-4.438,1.244],[-4.289,1.244],[-4.139,1.243],[-3.99,1.243],[-3.84,1.243],[-3.69,1.243],[-3.541,1.243],[-3.391,1.243],[-3.242,1.243],[-3.169,1.243]],[[-6.532,1.743],[-6.383,1.743],[-6.233,1.742],[-6.083,1.742],[-5.934,1.742],[-5.784,1.742],[-5.635,1.742],[-5.485,1.741],[-5.336,1.741],[-5.186,1.741],[-5.036,1.741],[-4.887,1.741],[-4.737,1.741],[-4.588,1.74],[-4.438,1.74],[-4.288,1.74],[-4.139,1.74],[-3.989,1.74],[-3.84,1.74],[-3.69,1.74],[-3.54,1.739],[-3.512,1.739]],[[-6.532,2.239],[-6.382,2.239],[-6.232,2.239],[-6.083,2.239],[-5.933,2.239],[-5.784,2.238],[-5.634,2.238],[-5.484,2.238],[-5.335,2.238],[-5.185,2.238],[-5.036,2.237],[-4.886,2.237],[-4.737,2.237],[-4.587,2.237],[-4.437,2.237],[-4.288,2.237],[-4.138,2.236],[-3.989,2.236],[-3.877,2.236]],[[-6.531,2.736],[-6.381,2.736],[-6.232,2.736],[-6.082,2.735],[-5.933,2.735],[-5.783,2.735],[-5.633,2.735],[-5.484,2.735],[-5.334,2.734],[-5.185,2.734],[-5.035,2.734],[-4.886,2.734],[-4.736,2.734],[-4.586,2.733],[-4.437,2.733],[-4.287,2.733],[-4.241,2.733]],[[-6.53,3.233],[-6.38,3.232],[-6.231,3.232],[-6.081,3.232],[-5.932,3.232],[-5.782,3.231],[-5.633,3.231],[-5.483,3.231],[-5.334,3.231],[-5.184,3.231],[-5.035,3.231],[-4.885,3.23],[-4.735,3.23],[-4.606,3.23]],[[-6.529,3.729],[-6.38,3.729],[-6.23,3.729],[-6.081,3.728],[-5.931,3.728],[-5.782,3.728],[-5.632,3.728],[-5.483,3.728],[-5.333,3.727],[-5.184,3.727],[-5.034,3.727],[-4.97,3.727]],[[-6.528,4.226],[-6.379,4.225],[-6.229,4.225],[-6.08,4.225],[-5.93,4.225],[-5.781,4.225],[-5.631,4.224],[-5.482,4.224],[-5.335,4.224]],[[-6.528,4.722],[-6.378,4.722],[-6.229,4.722],[-6.079,4.722],[-5.93,4.721],[-5.78,4.721],[-5.699,4.721]],[[-6.527,5.219],[-6.377,5.218],[-6.228,5.218],[-6.079,5.218],[-5.961,5.218]],[[4.095,-5.013],[4.095,-4.815],[4.095,-4.616],[4.095,-4.417],[4.095,-4.219],[4.094,-4.02],[4.094,-3.821],[4.094,-3.623],[4.094,-3.424],[4.094,-3.226],[4.093,-3.027],[4.093,-2.828],[4.093,-2.63],[4.093,-2.431],[4.093,-2.233],[4.093,-2.034],[4.092,-1.835],[4.092,-1.637],[4.092,-1.438],[4.092,-1.239],[4.092,-1.041],[4.091,-0.842],[4.091,-0.644],[4.091,-0.445],[4.091,-0.246],[4.091,-0.048],[4.09,0.151],[4.09,0.35],[4.09,0.548],[4.09,0.747],[4.09,0.945],[4.089,1.144],[4.089,1.343],[4.089,1.541],[4.089,1.74],[4.089,1.938],[4.089,2.137],[4.088,2.336],[4.088,2.534],[4.088,2.733],[4.088,2.932],[4.088,3.13],[4.087,3.329],[4.087,3.347]],[[4.695,-5.013],[4.694,-4.814],[4.694,-4.615],[4.694,-4.417],[4.694,-4.218],[4.694,-4.019],[4.693,-3.821],[4.693,-3.622],[4.693,-3.424],[4.693,-3.225],[4.693,-3.026],[4.692,-2.828],[4.692,-2.629],[4.692,-2.431],[4.692,-2.232],[4.691,-2.033],[4.691,-1.835],[4.691,-1.636],[4.691,-1.437],[4.691,-1.239],[4.69,-1.04],[4.69,-0.842],[4.69,-0.643],[4.69,-0.444],[4.689,-0.246],[4.689,-0.047],[4.689,0.152],[4.689,0.35],[4.689,0.549],[4.688,0.747],[4.688,0.946],[4.688,1.145],[4.688,1.343],[4.687,1.542],[4.687,1.74],[4.687,1.939],[4.687,2.138],[4.687,2.336],[4.686,2.535],[4.686,2.734],[4.686,2.932],[4.686,3.131],[4.686,3.329],[4.685,3.528],[4.685,3.727],[4.685,3.769]],[[5.294,-5.012],[5.294,-4.813],[5.294,-4.615],[5.293,-4.416],[5.293,-4.217],[5.293,-4.019],[5.293,-3.82],[5.292,-3.622],[5.292,-3.423],[5.292,-3.224],[5.292,-3.026],[5.291,-2.827],[5.291,-2.628],[5.291,-2.43],[5.291,-2.231],[5.29,-2.033],[5.29,-1.834],[5.29,-1.635],[5.29,-1.437],[5.289,-1.238],[5.289,-1.04],[5.289,-0.841],[5.289,-0.642],[5.288,-0.444],[5.288,-0.245],[5.288,-0.046],[5.288,0.152],[5.287,0.351],[5.287,0.549],[5.287,0.748],[5.287,0.947],[5.286,1.145],[5.286,1.344],[5.286,1.543],[5.286,1.741],[5.285,1.94],[5.285,2.138],[5.285,2.337],[5.285,2.536],[5.284,2.734],[5.284,2.933],[5.284,3.132],[5.284,3.33],[5.283,3.529],[5.283,3.727],[5.283,3.926],[5.283,4.125],[5.282,4.323],[5.282,4.355]],[[5.893,-5.011],[5.893,-4.812],[5.893,-4.614],[5.893,-4.415],[5.892,-4.217],[5.892,-4.018],[5.892,-3.819],[5.891,-3.621],[5.891,-3.422],[5.891,-3.224],[5.891,-3.025],[5.89,-2.826],[5.89,-2.628],[5.89,-2.429],[5.889,-2.23],[5.889,-2.032],[5.889,-1.833],[5.889,-1.635],[5.888,-1.436],[5.888,-1.237],[5.888,-1.039],[5.888,-0.84],[5.887,-0.641],[5.887,-0.443],[5.887,-0.244],[5.886,-0.046],[5.886,0.153],[5.886,0.352],[5.886,0.55],[5.885,0.749],[5.885,0.947],[5.885,1.146],[5.885,1.345],[5.884,1.543],[5.884,1.742],[5.884,1.941],[5.883,2.139],[5.883,2.338],[5.883,2.536],[5.883,2.735],[5.882,2.934],[5.882,3.132],[5.882,3.331],[5.882,3.53],[5.881,3.728],[5.881,3.927],[5.881,4.125],[5.88,4.324],[5.88,4.523]],[[6.493,-5.01],[6.492,-4.812],[6.492,-4.613],[6.492,-4.414],[6.491,-4.216],[6.491,-4.017],[6.491,-3.819],[6.491,-3.62],[6.49,-3.421],[6.49,-3.223],[6.49,-3.024],[6.489,-2.825],[6.489,-2.627],[6.489,-2.428],[6.488,-2.23],[6.488,-2.031],[6.488,-1.832],[6.488,-1.634],[6.487,-1.435],[6.487,-1.236],[6.487,-1.038],[6.486,-0.839],[6.486,-0.641],[6.486,-0.442],[6.485,-0.243],[6.485,-0.045],[6.485,0.154],[6.485,0.352],[6.484,0.551],[6.484,0.75],[6.484,0.948],[6.483,1.147],[6.483,1.346],[6.483,1.544],[6.482,1.743],[6.482,1.941],[6.482,2.14],[6.482,2.339],[6.481,2.537],[6.481,2.736],[6.481,2.935],[6.48,3.133],[6.48,3.332],[6.48,3.53],[6.479,3.729],[6.479,3.928],[6.479,4.126],[6.478,4.325],[6.478,4.523]],[[1.898,-4.965],[2.048,-4.965],[2.197,-4.965],[2.347,-4.965],[2.497,-4.965],[2.647,-4.965],[2.797,-4.965],[2.947,-4.964],[3.096,-4.964],[3.246,-4.964],[3.396,-4.964],[3.546,-4.964],[3.696,-4.964],[3.846,-4.964],[3.995,-4.964],[4.145,-4.963],[4.295,-4.963],[4.445,-4.963],[4.595,-4.963],[4.745,-4.963],[4.894,-4.963],[5.044,-4.963],[5.194,-4.962],[5.344,-4.962],[5.494,-4.962],[5.644,-4.962],[5.793,-4.962],[5.943,-4.961],[6.093,-4.961],[6.243,-4.961],[6.393,-4.961],[6.543,-4.961]],[[1.898,-4.469],[2.047,-4.468],[2.197,-4.468],[2.347,-4.468],[2.497,-4.468],[2.647,-4.468],[2.796,-4.468],[2.946,-4.468],[3.096,-4.468],[3.246,-4.468],[3.396,-4.468],[3.546,-4.467],[3.695,-4.467],[3.845,-4.467],[3.995,-4.467],[4.145,-4.467],[4.295,-4.467],[4.444,-4.467],[4.594,-4.466],[4.744,-4.466],[4.894,-4.466],[5.044,-4.466],[5.193,-4.466],[5.343,-4.466],[5.493,-4.465],[5.643,-4.465],[5.793,-4.465],[5.943,-4.465],[6.092,-4.465],[6.242,-4.464],[6.392,-4.464],[6.542,-4.464]],[[1.897,-3.972],[2.047,-3.972],[2.197,-3.972],[2.347,-3.972],[2.497,-3.972],[2.646,-3.972],[2.796,-3.971],[2.946,-3.971],[3.096,-3.971],[3.246,-3.971],[3.395,-3.971],[3.545,-3.971],[3.695,-3.971],[3.845,-3.971],[3.995,-3.971],[4.144,-3.97],[4.294,-3.97],[4.444,-3.97],[4.594,-3.97],[4.743,-3.97],[4.893,-3.97],[5.043,-3.969],[5.193,-3.969],[5.343,-3.969],[5.492,-3.969],[5.642,-3.969],[5.792,-3.968],[5.942,-3.968],[6.092,-3.968],[6.241,-3.968],[6.391,-3.968],[6.541,-3.967]],[[1.897,-3.475],[2.047,-3.475],[2.197,-3.475],[2.347,-3.475],[2.496,-3.475],[2.646,-3.475],[2.796,-3.475],[2.946,-3.475],[3.095,-3.475],[3.245,-3.475],[3.395,-3.474],[3.545,-3.474],[3.694,-3.474],[3.844,-3.474],[3.994,-3.474],[4.144,-3.474],[4.294,-3.474],[4.443,-3.474],[4.593,-3.473],[4.743,-3.473],[4.893,-3.473],[5.042,-3.473],[5.192,-3.473],[5.342,-3.473],[5.492,-3.472],[5.642,-3.472],[5.791,-3.472],[5.941,-3.472],[6.091,-3.472],[6.241,-3.471],[6.39,-3.471],[6.54,-3.471]],[[1.897,-2.979],[2.047,-2.979],[2.196,-2.979],[2.346,-2.979],[2.496,-2.979],[2.646,-2.978],[2.796,-2.978],[2.945,-2.978],[3.095,-2.978],[3.245,-2.978],[3.395,-2.978],[3.544,-2.978],[3.694,-2.978],[3.844,-2.978],[3.994,-2.977],[4.143,-2.977],[4.293,-2.977],[4.443,-2.977],[4.593,-2.977],[4.742,-2.977],[4.892,-2.977],[5.042,-2.976],[5.192,-2.976],[5.341,-2.976],[5.491,-2.976],[5.641,-2.976],[5.791,-2.975],[5.94,-2.975],[6.09,-2.975],[6.24,-2.975],[6.39,-2.975],[6.539,-2.974]],[[1.897,-2.482],[2.046,-2.482],[2.196,-2.482],[2.346,-2.482],[2.496,-2.482],[2.645,-2.482],[2.795,-2.482],[2.945,-2.482],[3.095,-2.482],[3.244,-2.482],[3.394,-2.481],[3.544,-2.481],[3.694,-2.481],[3.843,-2.481],[3.993,-2.481],[4.143,-2.481],[4.293,-2.481],[4.442,-2.48],[4.592,-2.48],[4.742,-2.48],[4.892,-2.48],[5.041,-2.48],[5.191,-2.48],[5.341,-2.479],[5.491,-2.479],[5.64,-2.479],[5.79,-2.479],[5.94,-2.479],[6.089,-2.478],[6.239,-2.478],[6.389,-2.478],[6.539,-2.478]],[[1.897,-1.986],[2.046,-1.986],[2.196,-1.986],[2.346,-1.986],[2.495,-1.985],[2.645,-1.985],[2.795,-1.985],[2.945,-1.985],[3.094,-1.985],[3.244,-1.985],[3.394,-1.985],[3.543,-1.985],[3.693,-1.985],[3.843,-1.984],[3.993,-1.984],[4.142,-1.984],[4.292,-1.984],[4.442,-1.984],[4.592,-1.984],[4.741,-1.984],[4.891,-1.983],[5.041,-1.983],[5.19,-1.983],[5.34,-1.983],[5.49,-1.983],[5.64,-1.983],[5.789,-1.982],[5.939,-1.982],[6.089,-1.982],[6.239,-1.982],[6.388,-1.981],[6.538,-1.981]],[[2.197,-1.489],[2.345,-1.489],[2.495,-1.489],[2.645,-1.489],[2.795,-1.489],[2.944,-1.489],[3.094,-1.489],[3.244,-1.488],[3.393,-1.488],[3.543,-1.488],[3.693,-1.488],[3.842,-1.488],[3.992,-1.488],[4.142,-1.488],[4.292,-1.488],[4.441,-1.487],[4.591,-1.487],[4.741,-1.487],[4.89,-1.487],[5.04,-1.487],[5.19,-1.487],[5.34,-1.486],[5.489,-1.486],[5.639,-1.486],[5.789,-1.486],[5.938,-1.486],[6.088,-1.485],[6.238,-1.485],[6.387,-1.485],[6.537,-1.485]],[[2.459,-0.992],[2.495,-0.992],[2.645,-0.992],[2.794,-0.992],[2.944,-0.992],[3.094,-0.992],[3.243,-0.992],[3.393,-0.992],[3.543,-0.992],[3.692,-0.992],[3.842,-0.991],[3.992,-0.991],[4.141,-0.991],[4.291,-0.991],[4.441,-0.991],[4.59,-0.991],[4.74,-0.99],[4.89,-0.99],[5.04,-0.99],[5.189,-0.99],[5.339,-0.99],[5.489,-0.99],[5.638,-0.989],[5.788,-0.989],[5.938,-0.989],[6.087,-0.989],[6.237,-0.989],[6.387,-0.988],[6.536,-0.988]],[[2.629,-0.496],[2.644,-0.496],[2.794,-0.496],[2.944,-0.496],[3.093,-0.495],[3.243,-0.495],[3.393,-0.495],[3.542,-0.495],[3.692,-0.495],[3.842,-0.495],[3.991,-0.495],[4.141,-0.495],[4.291,-0.494],[4.44,-0.494],[4.59,-0.494],[4.74,-0.494],[4.889,-0.494],[5.039,-0.494],[5.189,-0.493],[5.338,-0.493],[5.488,-0.493],[5.638,-0.493],[5.787,-0.493],[5.937,-0.492],[6.087,-0.492],[6.236,-0.492],[6.386,-0.492],[6.536,-0.492]],[[2.783,0.001],[2.794,0.001],[2.943,0.001],[3.093,0.001],[3.243,0.001],[3.392,0.001],[3.542,0.001],[3.691,0.002],[3.841,0.002],[3.991,0.002],[4.14,0.002],[4.29,0.002],[4.44,0.002],[4.589,0.002],[4.739,0.003],[4.889,0.003],[5.038,0.003],[5.188,0.003],[5.338,0.003],[5.487,0.003],[5.637,0.004],[5.787,0.004],[5.936,0.004],[6.086,0.004],[6.236,0.005],[6.385,0.005],[6.535,0.005]],[[2.842,0.497],[2.943,0.498],[3.093,0.498],[3.242,0.498],[3.392,0.498],[3.541,0.498],[3.691,0.498],[3.841,0.498],[3.99,0.498],[4.14,0.499],[4.29,0.499],[4.439,0.499],[4.589,0.499],[4.739,0.499],[4.888,0.499],[5.038,0.499],[5.187,0.5],[5.337,0.5],[5.487,0.5],[5.636,0.5],[5.786,0.5],[5.936,0.501],[6.085,0.501],[6.235,0.501],[6.385,0.501],[6.534,0.501]],[[2.902,0.994],[2.943,0.994],[3.092,0.994],[3.242,0.994],[3.391,0.994],[3.541,0.995],[3.691,0.995],[3.84,0.995],[3.99,0.995],[4.139,0.995],[4.289,0.995],[4.439,0.995],[4.588,0.996],[4.738,0.996],[4.888,0.996],[5.037,0.996],[5.187,0.996],[5.336,0.996],[5.486,0.997],[5.636,0.997],[5.785,0.997],[5.935,0.997],[6.085,0.997],[6.234,0.998],[6.384,0.998],[6.533,0.998]],[[2.962,1.491],[3.092,1.491],[3.241,1.491],[3.391,1.491],[3.541,1.491],[3.69,1.491],[3.84,1.491],[3.989,1.491],[4.139,1.492],[4.289,1.492],[4.438,1.492],[4.588,1.492],[4.737,1.492],[4.887,1.492],[5.037,1.493],[5.186,1.493],[5.336,1.493],[5.485,1.493],[5.635,1.493],[5.785,1.494],[5.934,1.494],[6.084,1.494],[6.233,1.494],[6.383,1.494],[6.533,1.495]],[[3.022,1.987],[3.091,1.987],[3.241,1.987],[3.391,1.988],[3.54,1.988],[3.69,1.988],[3.839,1.988],[3.989,1.988],[4.139,1.988],[4.288,1.988],[4.438,1.988],[4.587,1.989],[4.737,1.989],[4.886,1.989],[5.036,1.989],[5.186,1.989],[5.335,1.989],[5.485,1.99],[5.634,1.99],[5.784,1.99],[5.934,1.99],[6.083,1.99],[6.233,1.991],[6.382,1.991],[6.532,1.991]],[[3.307,2.484],[3.39,2.484],[3.54,2.484],[3.689,2.484],[3.839,2.484],[3.988,2.485],[4.138,2.485],[4.288,2.485],[4.437,2.485],[4.587,2.485],[4.736,2.485],[4.886,2.486],[5.035,2.486],[5.185,2.486],[5.335,2.486],[5.484,2.486],[5.634,2.486],[5.783,2.487],[5.933,2.487],[6.082,2.487],[6.232,2.487],[6.382,2.487],[6.531,2.488]],[[3.635,2.981],[3.689,2.981],[3.838,2.981],[3.988,2.981],[4.138,2.981],[4.287,2.981],[4.437,2.982],[4.586,2.982],[4.736,2.982],[4.885,2.982],[5.035,2.982],[5.184,2.982],[5.334,2.983],[5.484,2.983],[5.633,2.983],[5.783,2.983],[5.932,2.983],[6.082,2.984],[6.231,2.984],[6.381,2.984],[6.53,2.984]],[[4.276,3.478],[4.287,3.478],[4.436,3.478],[4.586,3.478],[4.735,3.478],[4.885,3.479],[5.034,3.479],[5.184,3.479],[5.333,3.479],[5.483,3.479],[5.632,3.48],[5.782,3.48],[5.931,3.48],[6.081,3.48],[6.231,3.48],[6.38,3.481],[6.53,3.481]],[[4.895,3.975],[5.034,3.975],[5.183,3.976],[5.333,3.976],[5.482,3.976],[5.632,3.976],[5.781,3.976],[5.931,3.976],[6.08,3.977],[6.23,3.977],[6.379,3.977],[6.529,3.977]],[[5.402,4.472],[5.482,4.472],[5.631,4.473],[5.781,4.473],[5.93,4.473],[6.08,4.473],[6.229,4.473],[6.379,4.474],[6.528,4.474]]],"stones":[[0.0,-4.965,0],[0.974,-4.87,0],[1.911,-4.587,0],[2.774,-4.128,0],[3.53,-3.51,0],[4.15,-2.757,0],[4.611,-1.898,0],[4.894,-0.966,0],[4.988,0.003,0],[4.892,0.971,0],[4.607,1.903,0],[4.145,2.761,0],[3.871,3.13,1],[3.95,3.031,1],[4.025,2.931,1],[4.214,2.655,1],[-4.232,2.626,1],[-4.298,2.519,1],[-4.361,2.41,1],[-4.42,2.299,1],[-4.478,2.187,1],[-4.532,2.073,1],[-4.607,1.903,0],[-4.892,0.971,0],[-4.988,0.003,0],[-4.894,-0.966,0],[-4.611,-1.898,0],[-4.505,-2.135,1],[-4.558,-2.021,1],[-0.379,-4.951,1],[-0.257,-4.959,1],[-0.131,-4.964,1]],"lm":{"\u00d8resund Imperial Bridge & Triumphal Sea Gate":[0.0,-0.0],"Kronborg Star-Fort":[-2.594,0.199],"Nordia Federal Assembly & Senate Palace (Helsingborg Ridge)":[3.642,-0.296],"Nordia HSR Grand Central Terminal (Helsingborg)":[2.942,1.54],"Classical Naval Admiralty Quay":[-2.992,1.938],"Danish Royal Esplanade (Zealand)":[-3.144,-1.737],"Ven Island":[2.301,14.596],"Helsing\u00f8r (Denmark":[-2.885,0.431],"Helsingborg (Sweden":[2.145,-0.719]}};
    planPoly(g, planEllipse(0, 0, 5, 5), PARK, 0.55, 4.3);
    // Øresund Imperial Bridge & Triumphal Sea Gate across the strait (E–W through the center)
    planLine(g, [-2.75, 0], [2.4, 0], 0.09, CREAM, 4.44);
    planLine(g, [-2.75, 0], [2.4, 0], 0.03, GOLD, 4.45);
    planBox3D(g, 0, 0, 0.22, 0.16, 0.22, GOLD);
    // City grid streets on both banks
    for (const st of ND.streets) planRing(g, st, 0.018, 0xFFFFFF, 4.42, 0.85);
    // Classical city blocks (buildings) on both banks, clipped to the real shoreline
    for (const b of ND.blocks) { planPoly(g, b, 0xD9C28A, 0.95, 4.46); planBox3D(g, (b[0][0] + b[2][0]) / 2, (b[0][1] + b[2][1]) / 2, Math.abs(b[1][0] - b[0][0]) * 0.8, 0.025, Math.abs(b[2][1] - b[1][1]) * 0.8, STONE); }
    // Landmarks: Kronborg star-fort, Federal Assembly, HSR terminal, Admiralty quay
    const L = ND.lm;
    const kron = L['Kronborg Star-Fort'], asm = L['Nordia Federal Assembly & Senate Palace (Helsingborg Ridge)'], hsr = L['Nordia HSR Grand Central Terminal (Helsingborg)'], adm = L['Classical Naval Admiralty Quay'];
    if (kron) { const star = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 0.13 : 0.3; star.push([kron[0] + Math.cos(a) * r, kron[1] + Math.sin(a) * r]); } star.push(star[0]); planPoly(g, star, 0x3E6B3A, 1, 4.47); planBox3D(g, kron[0], kron[1], 0.2, 0.07, 0.2, CREAM); }
    if (asm) { planBox3D(g, asm[0], asm[1], 0.55, 0.09, 0.3, CREAM); planBox3D(g, asm[0], asm[1], 0.12, 0.16, 0.12, GOLD); }
    if (hsr) planBox3D(g, hsr[0], hsr[1], 0.5, 0.07, 0.3, STONE);
    if (adm) planBox3D(g, adm[0], adm[1], 0.4, 0.06, 0.25, STONE);
    // Ven Island · neutral imperial isle (~14.9 km south)
    const ven = L['Ven Island'];
    if (ven) { planPoly(g, planEllipse(ven[0], ven[1], 1.2, 2.3, 40), PARK, 0.9, 4.3); planBox3D(g, ven[0], ven[1], 0.25, 0.07, 0.25, CREAM); }
    // 10 km boundary circle and the 32 boundary stones (witness stones in crimson)
    planRing(g, planEllipse(0, 0, 5, 5), 0.05, GOLD, 4.5);
    for (const s of ND.stones) planBox3D(g, s[0], s[1], 0.07, 0.09, 0.07, s[2] ? CRIMSON : GOLD);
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

  // ---- Rome (Imperial Roma): 10 x 10 km satellite terrain, Tiber, Aurelian circuit, Forum, Palatine, Circus, Colosseum ----
  {
    const b = byId('roma');
    const g = planGroupFor(b);
    // Plan coords are relative to the satellite centre (41.8902 N, 12.4922 E = Colosseum);
    // roma.js local metres are relative to the Roman Forum: plan = (local + [572, 255]) / 1000.
    const L = (x, z) => [(x + 572) / 1000, (z + 255) / 1000];
    planPoly(g, planRect(0, 0, 10, 10), 0x6E7F4A, 0.42, 4.2);
    const tiber = [[-0.55, -5.0], [-0.62, -3.4], [-0.70, -2.2], [-1.05, -1.25], [-1.55, -0.55], [-1.62, 0.15], [-1.25, 0.75], [-0.95, 1.45], [-1.05, 2.4], [-1.25, 3.6], [-1.35, 5.0]];
    planRing(g, tiber, 0.16, 0xE3DAC7, 4.36);
    planRing(g, tiber, 0.12, WATER, 4.38);
    const walls = [[-1.6, -3.1], [-0.6, -3.35], [0.5, -3.2], [1.6, -2.7], [2.35, -1.9], [2.75, -0.9], [2.7, 0.3], [2.35, 1.45], [1.6, 2.35], [0.6, 2.75], [-0.3, 2.55], [-1.3, 2.3], [-2.35, 1.9], [-2.75, 0.9], [-2.6, -0.4], [-2.3, -1.7], [-1.6, -3.1]];
    for (let i = -5; i <= 5; i++) {
      const o = i * 0.5;
      planLine(g, [o, -3.1], [o + 0.25, 2.5], 0.012, 0xEDE6D3, 4.4, 0.55);
      planLine(g, [-2.6, o - 0.3], [2.6, o - 0.1], 0.012, 0xEDE6D3, 4.4, 0.55);
    }
    planRing(g, walls, 0.045, 0xB8A98A, 4.45);
    planRing(g, walls, 0.02, GOLD, 4.5);
    const [px, pz] = L(-696, -678);
    planPoly(g, planEllipse(px, pz, 0.24, 0.24, 32), CREAM, 1, 4.46);
    planPoly(g, planEllipse(px, pz, 0.045, 0.045, 16), GOLD, 1, 4.47);
    planPoly(g, planRect(...L(-10, 10), 0.36, 0.14, 0.35), STONE, 1, 4.46);
    planPoly(g, planEllipse(...L(75, 66), 0.02, 0.02, 16), GOLD, 1, 4.48);
    planPoly(g, planRect(...L(148, 96), 0.12, 0.05, 0.35), CREAM, 1, 4.47);
    planPoly(g, planEllipse(...L(-190, -60), 0.14, 0.2, 32), 0xCDBE9B, 1, 4.45);
    planPoly(g, planRect(...L(150, 425), 0.42, 0.5, 0.1), 0xD9CBA8, 1, 4.45);
    planBox3D(g, ...L(150, 425), 0.24, 0.05, 0.3, STONE, 0.1);
    planPoly(g, planEllipse(...L(35, 735), 0.33, 0.08, 48, 0.42), 0xE7D9B5, 1, 4.46);
    planLine(g, L(-230, 640), L(290, 840), 0.012, GOLD, 4.47);
    planPoly(g, planEllipse(0, 0, 0.095, 0.078, 40), CREAM, 1, 4.47);
    planPoly(g, planEllipse(0, 0, 0.043, 0.03, 32), 0xC9A86A, 1, 4.48);
    planPoly(g, planRect(...L(588, 1500), 0.34, 0.33), 0xD9CBA8, 1, 4.46);
    planBox3D(g, ...L(588, 1500), 0.22, 0.035, 0.21, STONE);
  }

  // ---- Carthage: 10 x 10 km terrain, peninsula, Byrsa Hill, circular naval Cothon & merchant harbour, grid ----
  {
    const g = planGroupFor(byId('carthage'));
    // carthage.js local metres relative to Byrsa (52, 64); plan = (local - [52, 64]) / 1000
    const L = (x, z) => [(x - 52) / 1000, (z - 64) / 1000];
    planPoly(g, planRect(0, 0, 10, 10), WATER, 0.55, 4.2);
    const land = [[-5.0, -5.0], [5.0, -5.0], [5.0, -3.6], [3.4, -3.2], [2.35, -2.55], [1.75, -1.6], [1.55, -0.4], [1.62, 0.9], [1.35, 2.1], [0.75, 2.9], [-0.4, 3.25], [-1.9, 3.0], [-3.2, 2.2], [-4.3, 1.6], [-5.0, 1.4]];
    planPoly(g, land, 0x8C8A55, 0.7, 4.26);
    planRing(g, land, 0.03, 0xE9DCB8, 4.3);
    for (let i = -4; i <= 4; i++) {
      const o = i * 0.3;
      planLine(g, [o - 0.4, -2.2], [o + 0.3, 2.2], 0.012, 0xEDE6D3, 4.4, 0.6);
      planLine(g, [-2.4, o], [1.45, o - 0.25], 0.012, 0xEDE6D3, 4.4, 0.6);
    }
    const wall = [[-2.6, -2.3], [-0.8, -2.7], [0.9, -2.5], [1.7, -1.7], [1.55, -0.3], [1.6, 0.9], [1.3, 2.05], [0.6, 2.75], [-0.6, 2.9], [-1.9, 2.6], [-2.8, 1.6], [-3.0, 0.0], [-2.9, -1.4], [-2.6, -2.3]];
    planRing(g, wall, 0.035, GOLD, 4.5);
    const [mx, mz] = L(385, 1070), [cx, cz] = L(420, 775);
    planPoly(g, planRect(mx, mz, 0.42, 0.2, 0.25), 0x1F5F86, 1, 4.42);
    planRing(g, planRect(mx, mz, 0.42, 0.2, 0.25), 0.02, CREAM, 4.44);
    planPoly(g, planEllipse(cx, cz, 0.16, 0.16, 40), 0x1F5F86, 1, 4.42);
    planPoly(g, planEllipse(cx, cz, 0.055, 0.055, 28), CREAM, 1, 4.44);
    planRing(g, planEllipse(cx, cz, 0.16, 0.16, 40), 0.018, GOLD, 4.45);
    planPoly(g, planEllipse(0, 0, 0.26, 0.22, 40), 0xCDBE9B, 1, 4.45);
    planBox3D(g, 0, 0, 0.16, 0.05, 0.12, STONE);
    planPoly(g, planRect(...L(1000, -180), 0.22, 0.18), 0xD9CBA8, 1, 4.46);
    planPoly(g, planEllipse(...L(553, -559), 0.06, 0.05, 28), CREAM, 1, 4.46);
    planPoly(g, planEllipse(...L(-732, -369), 0.08, 0.055, 32), CREAM, 1, 4.46);
    planPoly(g, planEllipse(...L(-855, 223), 0.26, 0.06, 40, 0.1), 0xE7D9B5, 1, 4.46);
  }

  // ---- Lugdunum (Roman Lyon): 10 x 10 km terrain, Saône & Rhône, Fourvière acropolis, theatres, forum ----
  {
    const g = planGroupFor(byId('lugdunum'));
    const L = (x, z) => [(x - 25) / 1000, (z + 2) / 1000];
    planPoly(g, planRect(0, 0, 10, 10), 0x6E7F4A, 0.45, 4.2);
    const saone = [[0.2, -5.0], [0.45, -3.6], [0.7, -2.2], [0.74, -1.2], [0.72, -0.1], [0.9, 1.2], [0.95, 2.4], [0.8, 3.85]];
    const rhone = [[3.1, -5.0], [2.7, -3.8], [2.3, -2.6], [2.0, -1.3], [1.86, -0.2], [1.6, 1.3], [1.2, 2.6], [0.8, 3.85], [0.6, 5.0]];
    for (const rv of [saone, rhone]) { planRing(g, rv, 0.2, 0xE3DAC7, 4.36); planRing(g, rv, 0.16, WATER, 4.38); }
    planPoly(g, planEllipse(-0.25, 0.0, 0.75, 1.0, 48), 0x7E9458, 0.7, 4.32);
    for (let i = -3; i <= 3; i++) {
      planLine(g, [-0.25 + i * 0.18, -0.85], [-0.25 + i * 0.18, 0.85], 0.012, 0xEDE6D3, 4.4, 0.6);
      planLine(g, [-0.9, i * 0.24], [0.4, i * 0.24], 0.012, 0xEDE6D3, 4.4, 0.6);
    }
    planRing(g, planEllipse(-0.25, 0.0, 0.75, 1.0, 48), 0.03, GOLD, 4.5);
    planPoly(g, planEllipse(...L(25, -2), 0.07, 0.06, 32), CREAM, 1, 4.46);
    planPoly(g, planEllipse(...L(25, 121), 0.045, 0.04, 28), CREAM, 1, 4.46);
    planPoly(g, planRect(...L(-250, 20), 0.16, 0.12), STONE, 1, 4.46);
    planPoly(g, planRect(...L(-270, 235), 0.14, 0.1), 0xD9CBA8, 1, 4.46);
    planPoly(g, planRect(...L(-10, 470), 0.08, 0.06), 0xD9CBA8, 1, 4.46);
    planPoly(g, planRect(...L(868, -1202), 0.1, 0.08), GOLD, 1, 4.46);
    planPoly(g, planEllipse(...L(1060, -1060), 0.075, 0.055, 32), CREAM, 1, 4.46);
    for (let i = 0; i < 6; i++) planLine(g, [1.05 + i * 0.12, -1.6 + i * 0.05], [0.95 + i * 0.1, 1.6], 0.01, 0xEDE6D3, 4.4, 0.55);
  }

  // ---- Mogontiacum (Roman Mainz): 10 x 10 km terrain, Rhine & Main, legionary castra, theatre, bridge ----
  {
    const g = planGroupFor(byId('mogontiacum'));
    const L = (x, z) => [x / 1000, z / 1000];
    planPoly(g, planRect(0, 0, 10, 10), 0x6E7F4A, 0.45, 4.2);
    const rhine = [[2.55, 5.0], [2.45, 3.2], [2.35, 1.4], [2.3, -0.2], [2.25, -1.5], [2.1, -3.2], [1.95, -5.0]];
    const main = [[5.0, -1.9], [4.0, -1.75], [3.1, -1.6], [2.2, -1.5]];
    for (const rv of [rhine, main]) { planRing(g, rv, 0.34, 0xE3DAC7, 4.36); planRing(g, rv, 0.29, WATER, 4.38); }
    for (let i = -5; i <= 5; i++) {
      planLine(g, [1.2 + i * 0.18, -2.6], [1.3 + i * 0.18, 1.6], 0.012, 0xEDE6D3, 4.4, 0.55);
      planLine(g, [0.2, -0.6 + i * 0.36], [2.25, -0.5 + i * 0.36], 0.012, 0xEDE6D3, 4.4, 0.55);
    }
    const cx0 = 1.35, cz0 = -0.16;
    const castra = planRect(cx0, cz0, 0.62, 0.52, 0.15);
    planPoly(g, castra, 0xCDBE9B, 0.9, 4.42);
    planRing(g, castra, 0.03, GOLD, 4.5);
    planLine(g, [cx0 - 0.31, cz0], [cx0 + 0.31, cz0], 0.014, ROAD, 4.44);
    planLine(g, [cx0, cz0 - 0.26], [cx0, cz0 + 0.26], 0.014, ROAD, 4.44);
    planBox3D(g, cx0, cz0, 0.08, 0.03, 0.06, STONE);
    planPoly(g, planEllipse(...L(2125, -22), 0.07, 0.06, 32), CREAM, 1, 4.46);
    planPoly(g, planEllipse(...L(1924, 84), 0.025, 0.025, 20), GOLD, 1, 4.47);
    planPoly(g, planEllipse(...L(1662, -1383), 0.02, 0.02, 16), GOLD, 1, 4.47);
    planLine(g, [2.05, -1.42], [2.55, -1.52], 0.03, STONE, 4.46);
    planPoly(g, planEllipse(...L(2380, -880), 0.12, 0.07, 32), 0x1F5F86, 1, 4.42);
  }

  // 3c. New Roman Empire high-speed rail corridors (world3). Drawn with the same
  // screen-proportional ~3 px ribbons as the capital-quartet corridors.
  const RAIL_ROUTES = [
    { name: 'Danubia ↔ Rome', pts: [[17.1605, 48.0067], [16.3738, 48.2082], [14.5501, 46.0569], [13.7768, 45.6495], [12.3155, 45.4408], [10.9916, 45.4384], [11.2558, 43.7696], [12.4922, 41.8902]] },
    { name: 'Rome ↔ Carthage', pts: [[12.4922, 41.8902], [12.9, 41.45], [13.8, 41.25], [14.25, 40.85], [15.64, 38.11], [15.55, 38.19], [15.29, 37.07], [14.27, 37.57], [13.36, 38.12], [12.43, 37.80], [11.6, 37.3], [10.9, 37.0], [10.3233, 36.8529]] },
    { name: 'Rome ↔ Lugdunum', pts: [[12.4922, 41.8902], [12.10, 42.42], [11.33, 42.76], [11.25, 43.77], [10.40, 43.72], [9.19, 43.77], [8.93, 44.41], [7.69, 45.07], [7.0, 45.19], [6.13, 45.56], [5.72, 45.19], [4.8194, 45.7597]] },
    { name: 'Lugdunum ↔ Rhenania', pts: [[4.8194, 45.7597], [4.8357, 46.3069], [5.0415, 47.3220], [5.7, 47.9], [6.14, 48.69], [6.18, 49.12], [6.13, 49.61], [5.69, 50.05], [5.57, 50.63], [5.69, 50.85], [4.90, 52.37], [4.8000, 52.0850]] },
    { name: 'Mogontiacum ↔ Lugdunum', pts: [[8.2473, 49.9929], [7.59, 49.41], [7.84, 47.99], [7.59, 47.56], [7.34, 47.75], [7.27, 47.05], [6.86, 46.80], [6.63, 46.52], [6.14, 46.20], [5.6, 45.95], [4.8194, 45.7597]] },
    { name: 'Mogontiacum ↔ Rhenania', pts: [[8.2473, 49.9929], [7.59, 50.36], [6.96, 50.94], [6.08, 50.78], [5.69, 50.85], [5.12, 51.0], [4.48, 51.03], [4.30, 51.44], [4.36, 52.01], [4.8000, 52.0850]] },
  ];
  for (const r of RAIL_ROUTES) addGeoLine(r.pts, 0xE65066, 3.9, 2);

  // 3d. New Roman Empire provinces layer (classical provinces, beyond-Limes / global provinces, historic Limes)
  let provincesLayer = null;
  let provincesWanted = true;
  const provincesReady = buildProvincesLayer({ latLonToXZ, visible: provincesWanted })
    .then((pl) => {
      provincesLayer = pl;
      pl.setVisible(provincesWanted);
      group.add(pl.group);
      return pl;
    })
    .catch((err) => { console.warn('Provinces layer failed to load', err); return null; });
  function setProvincesVisible(v) {
    provincesWanted = !!v;
    if (provincesLayer) provincesLayer.setVisible(provincesWanted);
  }
  function getProvincesVisible() {
    return provincesWanted;
  }


  // 3e. UNIFIED ROMAN ROAD NETWORK, PARALLEL IMPERIAL HSR & EUROPE-WIDE LEGION COMMAND (COMMANDED FROM ROME)
  const romanRoadsGroup = new THREE.Group();
  romanRoadsGroup.name = 'roman-roads-network';
  group.add(romanRoadsGroup);

  const imperialHsrGroup = new THREE.Group();
  imperialHsrGroup.name = 'imperial-hsr-corridor';
  group.add(imperialHsrGroup);

  const legionsGroup = new THREE.Group();
  legionsGroup.name = 'roman-legions-command';
  group.add(legionsGroup);

  function addLayerLine(parent, lonLatPts, colorHex, yLift, widthKm = 4.2, opacity = 0.92) {
    const pts = lonLatPts.map(([lon, lat]) => {
      const [x, z] = latLonToXZ(lat, lon);
      return new THREE.Vector3(x, yLift, z);
    });
    const pos = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      const nx = -dz * (widthKm * 0.5), nz = dx * (widthKm * 0.5);
      pos.push(pts[i].x + nx, yLift, pts[i].z + nz, pts[i].x - nx, yLift, pts[i].z - nz);
      if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: opacity < 1, opacity, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 6;
    parent.add(mesh);
    return mesh;
  }

  // Historic Roman Road Network (Antique Bronze-Ochre 0xD9822B)
  const ROMAN_ROADS = [
    { name: 'Via Cassia', pts: [[12.4922, 41.8902], [12.10, 42.42], [11.33, 43.32], [11.2558, 43.7696], [11.3426, 44.4949]] },
    { name: 'Via Emilia & Via Annia', pts: [[11.3426, 44.4949], [11.8768, 45.4064], [12.3155, 45.4408], [13.3672, 45.7703]] },
    { name: 'Amber Road (Via Sucinaria)', pts: [[13.3672, 45.7703], [14.5058, 46.0569], [15.8700, 46.4200], [16.6218, 47.2307], [16.5845, 47.6817], [16.8664, 48.1114], [17.2509, 49.5938], [17.0385, 51.1079], [21.0122, 52.2297]] },
    { name: 'Danube Limes Road (West–East)', pts: [[8.2473, 49.9929], [12.1016, 49.0134], [14.2858, 48.3069], [16.3653, 48.2066], [16.8664, 48.1114], [17.1605, 48.0067], [19.0402, 47.4979], [20.4489, 44.7866], [23.3219, 42.6977], [28.9784, 41.0082]] },
    { name: 'Laxenburg Imperial Spur', pts: [[16.3653, 48.2066], [16.3578, 48.0650], [16.8664, 48.1114]] },
    { name: 'Bohemian Imperial Road', pts: [[12.1016, 49.0134], [14.4378, 50.0755], [17.2509, 49.5938], [17.0385, 51.1079]] },
    { name: 'Via Egnatia & Aegean Road', pts: [[12.4922, 41.8902], [14.25, 40.85], [17.94, 40.63], [19.45, 41.32], [22.9444, 40.6401], [28.9784, 41.0082]] },
    { name: 'Hellenic Road (Thessaloniki–Athens)', pts: [[22.9444, 40.6401], [22.41, 39.64], [23.7275, 37.9838]] },
    { name: 'Eastern Imperial / Varangian Trunk', pts: [[21.0122, 52.2297], [30.5234, 50.4501], [37.6173, 55.7558], [30.3351, 59.9343]] },
    { name: 'Black Sea–Kyiv Imperial Road', pts: [[28.9784, 41.0082], [28.65, 44.18], [30.72, 46.48], [30.5234, 50.4501]] }
  ];
  for (const r of ROMAN_ROADS) addLayerLine(romanRoadsGroup, r.pts, 0xD9822B, 3.8, 5.4, 0.94);

  // Parallel Imperial High-Speed Rail Corridor (Electric Cyan 0x38D9F5, cleanly offset alongside Roman Roads)
  const IMPERIAL_HSR = [
    { name: 'Rome–Florence–Vienna–Danubia HSR', pts: [[12.60, 41.92], [11.38, 43.78], [11.48, 44.52], [12.44, 45.48], [13.52, 45.82], [15.44, 47.07], [16.46, 48.07], [16.48, 48.21], [16.95, 48.13], [17.22, 48.02]] },
    { name: 'Central Europe Fortress HSR', pts: [[8.34, 50.02], [12.18, 49.04], [14.54, 50.10], [17.34, 49.62], [17.14, 51.14], [21.12, 52.26]] },
    { name: 'Danubia–Olomouc–Warsaw Amber HSR', pts: [[17.22, 48.02], [17.34, 49.62], [17.14, 51.14], [21.12, 52.26]] },
    { name: 'Danubia–Constantinople–Athens HSR', pts: [[17.22, 48.02], [19.14, 47.52], [20.56, 44.82], [23.44, 42.72], [29.08, 41.04], [23.04, 40.68], [23.82, 38.01]] },
    { name: 'Eastern Imperial HSR (Warsaw–Kyiv–Moscow–St. Petersburg)', pts: [[21.12, 52.26], [30.64, 50.48], [37.74, 55.78], [30.46, 59.96]] },
    { name: 'Constantinople–Kyiv Express HSR', pts: [[29.08, 41.04], [30.82, 46.52], [30.64, 50.48]] }
  ];
  for (const h of IMPERIAL_HSR) addLayerLine(imperialHsrGroup, h.pts, 0x38D9F5, 4.1, 4.2, 0.92);

  // Europe-Wide Roman Legion Command System (All Reporting to Supreme HQ: Rome)
  const LEGION_GARRISONS = [
    { legion: 'Legio I Danubia',          city: 'Danubia',            lat: 48.0067, lon: 17.1605 },
    { legion: 'Legio XIV Gemina',         city: 'Carnuntum',          lat: 48.1114, lon: 16.8664 },
    { legion: 'Legio X Gemina',           city: 'Vindobona (Vienna)', lat: 48.2066, lon: 16.3653 },
    { legion: 'Legio III Italica',        city: 'Regensburg',         lat: 49.0134, lon: 12.1016 },
    { legion: 'Legio XXII Primigenia',    city: 'Mainz / Frankfurt',  lat: 49.9929, lon: 8.2473  },
    { legion: 'Legio XIII Gemina',        city: 'Lyon (Lugdunum)',    lat: 45.7597, lon: 4.8194  },
    { legion: 'Legio VIII Augusta',       city: 'Milan (Mediolanum)', lat: 45.4642, lon: 9.1900  },
    { legion: 'Legio II Italica',         city: 'Aquileia',           lat: 45.7703, lon: 13.3672 },
    { legion: 'Legio VII Florentia',      city: 'Florence',           lat: 43.7696, lon: 11.2558 },
    { legion: 'Legio XV Moravica',        city: 'Olomouc',            lat: 49.5938, lon: 17.2509 },
    { legion: 'Legio XVI Bohemica',       city: 'Prague',             lat: 50.0755, lon: 14.4378 },
    { legion: 'Legio XVII Silesiaca',     city: 'Wrocław',            lat: 51.1079, lon: 17.0385 },
    { legion: 'Legio XVIII Vistulana',    city: 'Warsaw',             lat: 52.2297, lon: 21.0122 },
    { legion: 'Legio I Orientis',         city: 'Constantinople',     lat: 41.0082, lon: 28.9784 },
    { legion: 'Legio V Macedonica',       city: 'Thessaloniki',       lat: 40.6401, lon: 22.9444 },
    { legion: 'Legio IV Attica',          city: 'Athens',             lat: 37.9838, lon: 23.7275 },
    { legion: 'Legio XIX Dnieprica',      city: 'Kyiv',               lat: 50.4501, lon: 30.5234 },
    { legion: 'Legio XX Moskovia',        city: 'Moscow',             lat: 55.7558, lon: 37.6173 },
    { legion: 'Legio XXI Baltica',        city: 'St. Petersburg',     lat: 59.9343, lon: 30.3351 }
  ];
  const [romeX, romeZ] = latLonToXZ(41.8902, 12.4922);
  const legLineMat = new THREE.LineBasicMaterial({ color: 0xFFD166, transparent: true, opacity: 0.42 });
  const legNodeGeo = new THREE.OctahedronGeometry(5.5, 0);
  const legNodeMat = new THREE.MeshBasicMaterial({ color: 0xC8263F });
  for (const lg of LEGION_GARRISONS) {
    const [gx, gz] = latLonToXZ(lg.lat, lg.lon);
    const midX = (romeX + gx) * 0.5, midZ = (romeZ + gz) * 0.5;
    const dist = Math.hypot(gx - romeX, gz - romeZ);
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(romeX, 6, romeZ),
      new THREE.Vector3(midX, Math.min(180, 24 + dist * 0.08), midZ),
      new THREE.Vector3(gx, 6, gz)
    );
    const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(18));
    legionsGroup.add(new THREE.Line(lineGeo, legLineMat));
    const node = new THREE.Mesh(legNodeGeo, legNodeMat);
    node.position.set(gx, 7.5, gz);
    legionsGroup.add(node);
  }

  // Historic & Eastern Imperial Hub Pins (Carnuntum, Hofburg, Laxenburg, Papal Vatican, Athens, Thessaloniki, Kyiv, Moscow, St. Petersburg)
  const HISTORIC_LANDMARKS = [
    { name: 'Carnuntum',          subtitle: 'Roman Pannonia HQ · ~25 km NW of Danubia', lat: 48.1114, lon: 16.8664, palaceSpot: null },
    { name: 'Hofburg Palace',     subtitle: 'Vienna · Habsburg Imperial Residence',      lat: 48.2066, lon: 16.3653, palaceSpot: 'hofburg-palace' },
    { name: 'Laxenburg Palaces',  subtitle: 'Lower Austria · Franzensburg Island',       lat: 48.0650, lon: 16.3578, palaceSpot: 'laxenburg-palaces' },
    { name: 'Papal Residence',    subtitle: 'Vatican · St. Peter’s & Quirinal (1731)',   lat: 41.9022, lon: 12.4539, palaceSpot: 'papal-residence' },
    { name: 'Athens',             subtitle: 'Eastern Classical Hub · Aegean Gate',       lat: 37.9838, lon: 23.7275, palaceSpot: null },
    { name: 'Thessaloniki',       subtitle: 'Via Egnatia Imperial Hub',                  lat: 40.6401, lon: 22.9444, palaceSpot: null },
    { name: 'Kyiv',               subtitle: 'Dnieper Imperial Hub · Eastern Corridor',   lat: 50.4501, lon: 30.5234, palaceSpot: null },
    { name: 'Moscow',             subtitle: 'Northern Imperial Capital · Eastern Trunk', lat: 55.7558, lon: 37.6173, palaceSpot: null },
    { name: 'St. Petersburg',     subtitle: 'Baltic Imperial Capital · Neva Gate',       lat: 59.9343, lon: 30.3351, palaceSpot: null }
  ];
  const landmarkMarkers = [];
  for (const lm of HISTORIC_LANDMARKS) {
    const [lx, lz] = latLonToXZ(lm.lat, lm.lon);
    const pin = new THREE.Group();
    pin.position.set(lx, 4.6, lz);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.75, 20), new THREE.MeshBasicMaterial({ color: 0xD9822B, depthWrite: false }));
    dot.rotation.x = -Math.PI / 2; pin.add(dot);
    const lblTex = makePinLabel(lm.name, lm.subtitle);
    const lbl = new THREE.Sprite(new THREE.SpriteMaterial({ map: lblTex, transparent: true, depthTest: false, depthWrite: false }));
    lbl.position.set(0, 3.6, 0);
    lbl.scale.set(7.6, 1.9, 1);
    lbl.renderOrder = 19;
    pin.add(lbl);
    group.add(pin);
    landmarkMarkers.push({ lm, pin, lbl });
  }

  function setRomanRoadsVisible(v) { romanRoadsGroup.visible = !!v; }
  function getRomanRoadsVisible() { return romanRoadsGroup.visible; }
  function setHsrVisible(v) { imperialHsrGroup.visible = !!v; }
  function getHsrVisible() { return imperialHsrGroup.visible; }
  function setLegionsVisible(v) { legionsGroup.visible = !!v; }
  function getLegionsVisible() { return legionsGroup.visible; }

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
    if (provincesLayer) provincesLayer.update(camDistW);
    const lmScale = Math.max(1.2, Math.min(26, camDistW * 0.011));
    for (const lm of landmarkMarkers) {
      lm.pin.scale.setScalar(lmScale * 0.72);
      lm.pin.visible = camDistW < 3400;
    }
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
    setProvincesVisible,
    getProvincesVisible,
    setRomanRoadsVisible,
    getRomanRoadsVisible,
    setHsrVisible,
    getHsrVisible,
    setLegionsVisible,
    getLegionsVisible,
    provincesReady,
    railRoutes: RAIL_ROUTES,
  };
}
