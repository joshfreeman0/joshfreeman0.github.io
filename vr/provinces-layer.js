import * as THREE from 'three';

// ============================================================================
// NEW ROMAN EMPIRE — PROVINCES LAYER for the Unified World Map (world-map.js)
// ----------------------------------------------------------------------------
// Draws vr/roman-provinces.geojson on the same Web-Mercator plane as the world
// map (1 unit = 1 km): classical Roman provinces (c. 117 AD, imperial gold /
// crimson), the new provinces beyond the original Limes and the merged global
// spheres of the New Roman Empire (royal navy + gold borders), and the historic
// Roman Limes (crimson dashed line with a gold halo).
//
// Height tiers (world-map.js): satellite tiles y <= ~3.34, capital footprints
// 3.5-3.6, rail corridors 3.9, curved links 4.0, city plans 4.2+.
//   province fills  y = 3.40   borders y = 3.45   limes halo/line y = 3.70/3.72
// so the layer sits above the tiles and below the rails and city footprints.
//
// Public-safe: classical geography + modern public country outlines only.
// ============================================================================

export const PROVINCES_GEOJSON_URL = new URL('./roman-provinces.geojson', import.meta.url).href;

const Y_FILL = 3.40;
const Y_BORDER = 3.45;
const Y_LIMES = 3.72;
const Y_LABEL = 6.0;

// Label fade window (camera distance to target, km): hidden at/below 180 km.
const LABEL_FADE_START = 180;
const LABEL_FADE_END = 300;
// Fill/border fade when diving into a city (keeps street grids clean).
const FILL_FADE_START = 22;
const FILL_FADE_END = 60;

const STYLE = {
  roman: {
    fillOpacity: 0.17,
    border: 0xC59B27,
    borderOpacity: 0.85,
    labelFill: 'rgba(92, 18, 32, 0.86)',
    labelStroke: '#E8C75A',
    labelText: '#FFF4D0',
  },
  beyond_limes: {
    fillOpacity: 0.14,
    border: 0xE0BC4A,
    borderOpacity: 0.9,
    labelFill: 'rgba(19, 41, 75, 0.86)',
    labelStroke: '#C59B27',
    labelText: '#F6E7B4',
  },
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function defaultLatLonToXZ(lat, lon) {
  // Identical to latLonToXZ in world-map.js (fallback only).
  const WORLD_KM = 40075.016686, HALF_WORLD = WORLD_KM / 2, ORIGIN_X = -2000, ORIGIN_Z = -6300, MAX_LAT = 85.05112878;
  const cLat = Math.max(-MAX_LAT, Math.min(MAX_LAT, lat));
  const x = (lon / 180) * HALF_WORLD - ORIGIN_X;
  const rad = (cLat * Math.PI) / 180;
  const mercY = Math.log(Math.tan(Math.PI / 4 + rad / 2)) * (WORLD_KM / (2 * Math.PI));
  return [x, -mercY - ORIGIN_Z];
}

function polygonsOf(geom) {
  if (!geom) return [];
  if (geom.type === 'Polygon') return [geom.coordinates];
  if (geom.type === 'MultiPolygon') return geom.coordinates;
  return [];
}

function linesOf(geom) {
  if (!geom) return [];
  if (geom.type === 'LineString') return [geom.coordinates];
  if (geom.type === 'MultiLineString') return geom.coordinates;
  return [];
}

function ringAreaXZ(pts) {
  let a = 0;
  for (let i = 0, n = pts.length; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; }
  return Math.abs(a) / 2;
}

function defaultLabelTexture(text, style) {
  const font = 'bold 46px "Trajan Pro", "Times New Roman", Georgia, serif';
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = font;
  const tw = Math.ceil(g.measureText(text).width);
  c.width = Math.max(64, tw + 56);
  c.height = 84;
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = style.labelFill;
  g.beginPath();
  if (g.roundRect) g.roundRect(4, 4, c.width - 8, c.height - 8, 22); else g.rect(4, 4, c.width - 8, c.height - 8);
  g.fill();
  g.strokeStyle = style.labelStroke;
  g.lineWidth = 5;
  g.stroke();
  g.font = font;
  g.fillStyle = style.labelText;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData = { aspect: c.width / c.height };
  return tex;
}

/**
 * Build the provinces overlay.
 * @param {Object}   [opts]
 * @param {Function} [opts.latLonToXZ]  world-map.js projection (lat, lon) -> [x, z]; falls back to the identical formula.
 * @param {Function} [opts.makeLabel]   optional (text, props) => THREE.Texture | THREE.Sprite | THREE.Object3D
 * @param {string}   [opts.url]         optional GeoJSON URL (default: ./roman-provinces.geojson next to this module)
 * @param {boolean}  [opts.visible=true]
 * @returns {Promise<{group: THREE.Group, setVisible: Function, update: Function, labels: Array, features: Array, loaded: boolean}>}
 */
export async function buildProvincesLayer(opts = {}) {
  const { latLonToXZ = defaultLatLonToXZ, makeLabel = null, url = PROVINCES_GEOJSON_URL, visible = true } = opts || {};

  const group = new THREE.Group();
  group.name = 'roman-provinces-layer';
  group.visible = !!visible;

  const fillGroup = new THREE.Group(); fillGroup.name = 'provinces-fills';
  const borderGroup = new THREE.Group(); borderGroup.name = 'provinces-borders';
  const limesGroup = new THREE.Group(); limesGroup.name = 'roman-limes';
  const labelGroup = new THREE.Group(); labelGroup.name = 'province-labels';
  group.add(fillGroup, borderGroup, limesGroup, labelGroup);

  const fillMats = [];   // { mat, base }
  const lineMats = [];   // { mat, base }
  const labels = [];     // { sprite, mat, base, aspect, props }
  let features = [];
  let loaded = false;

  let data = null;
  try {
    const r = await fetch(url);
    if (r.ok) data = await r.json();
  } catch (e) {
    data = null;
  }

  const toXZ = (c) => latLonToXZ(c[1], c[0]);

  function addPolygonFeature(f) {
    const p = f.properties || {};
    const st = STYLE[p.category] || STYLE.roman;
    const fillColor = new THREE.Color(p.color || (p.category === 'beyond_limes' ? '#13294B' : '#C59B27'));
    const fillMat = new THREE.MeshBasicMaterial({
      color: fillColor, transparent: true, opacity: st.fillOpacity, depthWrite: false, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    });
    const borderMat = new THREE.LineBasicMaterial({
      color: st.border, transparent: true, opacity: st.borderOpacity, depthWrite: false,
    });
    fillMats.push({ mat: fillMat, base: st.fillOpacity });
    lineMats.push({ mat: borderMat, base: st.borderOpacity });

    for (const poly of polygonsOf(f.geometry)) {
      if (!poly || !poly[0] || poly[0].length < 4) continue;
      const outer = poly[0].map(toXZ);
      if (ringAreaXZ(outer) < 0.5) continue; // skip specks < 0.5 km²
      const shape = new THREE.Shape();
      outer.forEach(([x, z], i) => (i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)));
      for (let h = 1; h < poly.length; h++) {
        if (!poly[h] || poly[h].length < 4) continue;
        const hole = new THREE.Path();
        poly[h].map(toXZ).forEach(([x, z], i) => (i === 0 ? hole.moveTo(x, -z) : hole.lineTo(x, -z)));
        shape.holes.push(hole);
      }
      let geo;
      try { geo = new THREE.ShapeGeometry(shape); } catch (e) { continue; }
      const mesh = new THREE.Mesh(geo, fillMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = Y_FILL;
      mesh.renderOrder = 3;
      mesh.userData.provinceId = p.id;
      fillGroup.add(mesh);

      for (const ring of poly) {
        if (!ring || ring.length < 2) continue;
        const pts = ring.map((c) => { const [x, z] = toXZ(c); return new THREE.Vector3(x, Y_BORDER, z); });
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), borderMat);
        line.renderOrder = 4;
        borderGroup.add(line);
      }
    }
  }

  function addLimes(f) {
    const haloMat = new THREE.LineBasicMaterial({ color: 0xE8C75A, transparent: true, opacity: 0.55, depthWrite: false });
    const dashMat = new THREE.LineDashedMaterial({
      color: 0xB3122E, dashSize: 70, gapSize: 40, transparent: true, opacity: 0.95, depthWrite: false,
    });
    lineMats.push({ mat: haloMat, base: 0.55 }, { mat: dashMat, base: 0.95 });
    for (const ln of linesOf(f.geometry)) {
      if (!ln || ln.length < 2) continue;
      const pts = ln.map((c) => { const [x, z] = toXZ(c); return new THREE.Vector3(x, Y_LIMES, z); });
      const halo = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), haloMat);
      halo.renderOrder = 5;
      limesGroup.add(halo);
      const dash = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((v) => new THREE.Vector3(v.x, Y_LIMES + 0.01, v.z))), dashMat);
      dash.computeLineDistances();
      dash.renderOrder = 5;
      limesGroup.add(dash);
    }
  }

  function addLabel(f) {
    const p = f.properties || {};
    if (!Number.isFinite(p.labelLat) || !Number.isFinite(p.labelLon)) return;
    const st = STYLE[p.category] || STYLE.roman;
    const text = p.id === 'ludoviciana' ? 'United States' : (p.latinName || p.name || '');
    let obj = null;
    if (typeof makeLabel === 'function') {
      try { obj = makeLabel(text, p); } catch (e) { obj = null; }
    }
    let sprite = null;
    let aspect = 4;
    if (obj && obj.isObject3D) {
      sprite = obj;
      aspect = obj.userData && obj.userData.aspect ? obj.userData.aspect : 4;
    } else {
      const tex = obj && obj.isTexture ? obj : defaultLabelTexture(text, st);
      aspect = (tex.userData && tex.userData.aspect) || (tex.image && tex.image.width && tex.image.height ? tex.image.width / tex.image.height : 4);
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
      sprite = new THREE.Sprite(mat);
    }
    const [x, z] = latLonToXZ(p.labelLat, p.labelLon);
    sprite.position.set(x, Y_LABEL, z);
    sprite.renderOrder = 18;
    sprite.visible = false;
    const mats = [];
    sprite.traverse((o) => { if (o.material) { o.material.transparent = true; o.material.depthTest = false; o.material.depthWrite = false; mats.push(o.material); } });
    labelGroup.add(sprite);
    labels.push({ sprite, mats, aspect, props: p });
  }

  if (data && Array.isArray(data.features)) {
    features = data.features;
    loaded = true;
    for (const f of features) {
      const cat = f.properties && f.properties.category;
      if (cat === 'limes') addLimes(f);
      else if (cat === 'roman' || cat === 'beyond_limes') addPolygonFeature(f);
    }
    for (const f of features) {
      if (f.properties && f.properties.category !== 'limes') addLabel(f);
    }
  }

  let userVisible = !!visible;
  const applyLabelScale = (sprite, aspect, camDist) => {
    const h = Math.max(6, Math.min(420, camDist * 0.034));
    sprite.scale.set(h * aspect, h, 1);
  };

  /**
   * Per-frame update.
   * @param {number} camDist camera distance to the orbit target, in km (world-map units).
   */
  function update(camDist) {
    if (!group.visible) return;
    const d = Math.max(1, Number(camDist) || 1);
    const fillK = smooth(FILL_FADE_START, FILL_FADE_END, d);
    for (const m of fillMats) m.mat.opacity = m.base * fillK;
    for (const m of lineMats) m.mat.opacity = m.base * (0.25 + 0.75 * fillK);
    fillGroup.visible = fillK > 0.01;

    const labelK = smooth(LABEL_FADE_START, LABEL_FADE_END, d);
    for (const L of labels) {
      L.sprite.visible = labelK > 0.01;
      if (!L.sprite.visible) continue;
      for (const m of L.mats) m.opacity = labelK;
      applyLabelScale(L.sprite, L.aspect, d);
    }
  }

  function setVisible(v) {
    userVisible = !!v;
    group.visible = userVisible;
  }

  return { group, setVisible, update, labels, features, loaded };
}
