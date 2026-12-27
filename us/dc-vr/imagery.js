// Satellite ground for the D.C. model.
// Google Map Tiles satellite imagery uses the existing referrer-restricted key
// in /art/vr/w3d/gk.js. If those tiles cannot load, fall back to EOX
// Sentinel-2 cloudless tiles, the same public source used by /vr/.

const SOUTH = { lat: 38.79033915, lon: -77.04058603 };
const HALF_DIAGONAL_M = 5 * Math.SQRT2 * 1609.344;

function metersPerDegree(lat) {
  const r = lat * Math.PI / 180;
  return {
    lat: 111132.92 - 559.82 * Math.cos(2 * r) + 1.175 * Math.cos(4 * r),
    lon: 111412.84 * Math.cos(r) - 93.5 * Math.cos(3 * r),
  };
}

const M = metersPerDegree(SOUTH.lat);
export const ORIGIN = {
  lat: SOUTH.lat + HALF_DIAGONAL_M / M.lat,
  lon: SOUTH.lon,
};

export function localToLonLat(x, z) {
  const m = metersPerDegree(ORIGIN.lat);
  return { lon: ORIGIN.lon + x / m.lon, lat: ORIGIN.lat - z / m.lat };
}

function lon2tile(lon, z) {
  return ((lon + 180) / 360) * 2 ** z;
}
function lat2tile(lat, z) {
  const s = Math.sin(lat * Math.PI / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 2 ** z;
}
function tile2lon(x, z) {
  return (x / 2 ** z) * 360 - 180;
}
function tile2lat(y, z) {
  const n = Math.PI - (2 * Math.PI * y) / 2 ** z;
  return (180 / Math.PI) * Math.atan(Math.sinh(n));
}

function loadKey() {
  if (window.JFVR_GK) return Promise.resolve(window.JFVR_GK);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '../../art/vr/w3d/gk.js';
    s.onload = () => (window.JFVR_GK ? resolve(window.JFVR_GK) : reject(new Error('key missing')));
    s.onerror = () => reject(new Error('key script failed'));
    document.head.appendChild(s);
  });
}

async function googleSession(key) {
  const res = await fetch('https://tile.googleapis.com/v1/createSession?key=' + encodeURIComponent(key), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mapType: 'satellite', language: 'en-US', region: 'US' }),
  });
  if (!res.ok) throw new Error('google session ' + res.status);
  const data = await res.json();
  if (!data.session) throw new Error('google session missing');
  return data.session;
}

async function googleCopyright(key, session, bounds) {
  const params = new URLSearchParams({
    session,
    key,
    zoom: '13',
    north: String(bounds.north),
    south: String(bounds.south),
    east: String(bounds.east),
    west: String(bounds.west),
  });
  const res = await fetch('https://tile.googleapis.com/tile/v1/viewport?' + params.toString());
  if (!res.ok) return 'Imagery © Google';
  const data = await res.json();
  const copy = data && (data.copyright || data.copyrightText);
  return copy ? String(copy) : 'Imagery © Google';
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => reject(new Error('tile failed'));
    const timer = setTimeout(() => {
      img.src = '';
      reject(new Error('tile timeout'));
    }, 12000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.src = url;
  });
}

async function loadImageRetry(url) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      return await loadImage(url);
    } catch (err) {
      last = err;
      await new Promise((r) => setTimeout(r, 180 * (i + 1)));
    }
  }
  throw last;
}

async function mapPool(items, limit, worker) {
  let next = 0;
  async function run() {
    while (next < items.length) {
      const i = next++;
      await worker(items[i]);
    }
  }
  const n = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: n }, run));
}

function localFromLonLat(lon, lat) {
  const m = metersPerDegree(ORIGIN.lat);
  return { x: (lon - ORIGIN.lon) * m.lon, z: (ORIGIN.lat - lat) * m.lat };
}

function diamondBounds(padM) {
  const m = metersPerDegree(ORIGIN.lat);
  const dLat = (HALF_DIAGONAL_M + padM) / m.lat;
  const dLon = (HALF_DIAGONAL_M + padM) / m.lon;
  return {
    north: ORIGIN.lat + dLat,
    south: ORIGIN.lat - dLat,
    west: ORIGIN.lon - dLon,
    east: ORIGIN.lon + dLon,
  };
}

function boundsAround(x, z, padM) {
  const c = localToLonLat(x, z);
  const m = metersPerDegree(c.lat);
  return {
    north: c.lat + padM / m.lat,
    south: c.lat - padM / m.lat,
    west: c.lon - padM / m.lon,
    east: c.lon + padM / m.lon,
  };
}

async function stitch(THREE, bounds, zoom, tileUrl, mipmaps = true) {
  const x0 = Math.floor(lon2tile(bounds.west, zoom));
  const x1 = Math.floor(lon2tile(bounds.east, zoom));
  const y0 = Math.floor(lat2tile(bounds.north, zoom));
  const y1 = Math.floor(lat2tile(bounds.south, zoom));
  const cols = x1 - x0 + 1;
  const rows = y1 - y0 + 1;
  if (cols * rows > 720) throw new Error('tile range too large');
  const canvas = document.createElement('canvas');
  canvas.width = cols * 256;
  canvas.height = rows * 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1c3324';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  let loaded = 0;
  const jobs = [];
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) jobs.push({ tx, ty });
  }
  await mapPool(jobs, 6, async ({ tx, ty }) => {
    try {
      const img = await loadImageRetry(tileUrl(zoom, tx, ty));
      ctx.drawImage(img, (tx - x0) * 256, (ty - y0) * 256);
      loaded++;
    } catch (err) {}
  });
  if (loaded < Math.max(1, Math.floor(jobs.length * 0.85))) throw new Error('too few tiles');

  const nw = localFromLonLat(tile2lon(x0, zoom), tile2lat(y0, zoom));
  const se = localFromLonLat(tile2lon(x1 + 1, zoom), tile2lat(y1 + 1, zoom));
  const width = se.x - nw.x;
  const depth = se.z - nw.z;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = mipmaps;
  tex.minFilter = mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({
      map: tex,
      fog: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((nw.x + se.x) / 2, 0.02, (nw.z + se.z) / 2);
  mesh.name = 'satellite-ground';
  mesh.renderOrder = -2;
  mesh.frustumCulled = true;
  return mesh;
}

function disposeMesh(mesh) {
  if (!mesh) return;
  mesh.geometry.dispose();
  if (mesh.material.map) mesh.material.map.dispose();
  mesh.material.dispose();
}

export async function loadSatelliteGround(THREE) {
  const mobile = window.innerWidth < 760 || /iPhone|iPad|Android/i.test(navigator.userAgent);
  const bounds = diamondBounds(4200);
  let source = 'sentinel';
  let tileUrl = (z, x, y) =>
    'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/GoogleMapsCompatible/' + z + '/' + y + '/' + x + '.jpg';
  let attribution = 'Sentinel-2 cloudless © EOX IT Services GmbH, contains modified Copernicus Sentinel data';

  try {
    const key = await loadKey();
    const session = await googleSession(key);
    const googleUrl = (z, x, y) =>
      'https://tile.googleapis.com/v1/2dtiles/' + z + '/' + x + '/' + y +
      '?session=' + encodeURIComponent(session) + '&key=' + encodeURIComponent(key);
    await loadImage(googleUrl(12, Math.floor(lon2tile(ORIGIN.lon, 12)), Math.floor(lat2tile(ORIGIN.lat, 12))));
    tileUrl = googleUrl;
    source = 'google';
    attribution = await googleCopyright(key, session, bounds);
  } catch (err) {
    source = 'sentinel';
  }

  const baseZoom = mobile ? 13 : 14;
  const mesh = await stitch(THREE, bounds, baseZoom, tileUrl);
  const group = new THREE.Group();
  group.name = 'satellite-ground';
  group.add(mesh);
  try {
    // One low zoom level is enough to fill a phone screen around the Diamond.
    const surround = await stitch(THREE, diamondBounds(mobile ? 28000 : 18000), mobile ? 11 : 12, tileUrl);
    surround.position.y = 0.005;
    surround.renderOrder = -3;
    surround.name = 'satellite-surround';
    group.add(surround);
  } catch (err) {
    console.warn('satellite surround', err && err.message ? err.message : err);
  }

  let detail = null;
  let detailKey = '';
  let busy = false;
  // Sentinel-2 is natively about 10 m, so higher zooms only blur the fallback.
  const detailZoom = source === 'google' ? (mobile ? 16 : 17) : (mobile ? 14 : 15);

  async function updateDetail(x, z, height) {
    if (height > 2400) {
      if (detail) detail.visible = false;
      return;
    }
    if (detail) detail.visible = true;
    const key = Math.round(x / 700) + ':' + Math.round(z / 700) + ':' + detailZoom;
    if (busy || key === detailKey) return;
    busy = true;
    try {
      const close = await stitch(THREE, boundsAround(x, z, 1600), detailZoom, tileUrl, false);
      close.position.y = 0.12;
      close.renderOrder = -1;
      close.material.polygonOffsetFactor = 1;
      close.material.polygonOffsetUnits = 1;
      const previous = detail;
      detail = close;
      detailKey = key;
      group.add(close);
      if (previous) {
        group.remove(previous);
        disposeMesh(previous);
      }
    } catch (err) {
      detailKey = '';
      console.warn('satellite detail', err && err.message ? err.message : err);
    } finally {
      busy = false;
    }
  }

  return { mesh: group, source, attribution, updateDetail };
}
