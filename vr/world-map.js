import * as THREE from 'three';
import { buildProvincesLayer } from './provinces-layer.js?v=world3';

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
