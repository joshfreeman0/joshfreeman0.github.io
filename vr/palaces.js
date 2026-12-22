import * as THREE from 'three';
import { makeVrPortal } from './danubia.js?v=danubia3';

const GROUND_Y = 22.0;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Failed to load ' + src));
    document.head.appendChild(s);
  });
}

function makeLawnTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#6c8b4e';
  g.fillRect(0, 0, 512, 512);
  let seed = 4219;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  // Subtle estate lawn stripes
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(130,162,88,0.14)' : 'rgba(66,94,44,0.12)';
    g.fillRect(0, i * 64, 512, 64);
  }
  for (let i = 0; i < 6500; i++) {
    const x = rnd() * 512, y = rnd() * 512, s = 1 + rnd() * 3;
    g.fillStyle = rnd() < 0.5 ? 'rgba(155,182,108,0.18)' : 'rgba(54,80,36,0.18)';
    g.fillRect(x, y, s, s);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(160, 160);
  t.anisotropy = 4;
  return t;
}

function yawTo(x, z, tx, tz) {
  return Math.atan2(-(tx - x), -(tz - z));
}

// All 17 walkable palaces + Botanical Conservatory
export const PALACE_SPOTS = [
  // Part 1 — 4 Palaces
  { id: 'blenheim-palace',        label: 'Blenheim Palace',                  site: 'blenheim',   dx: 14, dy: 0.15, dz: 48, lx:  0, ly: 8,  lz: -18, camH: 10,  banner: 'BLENHEIM PALACE',        highlight: true },
  { id: 'blenheim-hall',          label: 'Blenheim · Great Hall',            site: 'blenheim',   dx:  0, dy: 0.45, dz: -14, lx: 0, ly: 4,  lz: -34, camH: 2.0, banner: 'BLENHEIM · GREAT HALL' },
  { id: 'chateau-bordeaux',       label: 'Château de Bordeaux',              site: 'bordeaux',   dx: 18, dy: 0.18, dz: 52, lx:  0, ly: 7,  lz:  -4, camH: 9,   banner: 'CHÂTEAU DE BORDEAUX',    highlight: true },
  { id: 'chateau-bordeaux-hall',  label: 'Bordeaux · Grand Stair Hall',      site: 'bordeaux',   dx:  0, dy: 0.65, dz:  9, lx:  0, ly: 4,  lz: -12, camH: 2.0, banner: 'BORDEAUX · STAIR HALL' },
  { id: 'orangerie-palace',       label: 'Orangerie Palace',                 site: 'orangerie',  dx:  0, dy: 0.15, dz: 52, lx:  0, ly: 6,  lz:  -4, camH: 8.5, banner: 'ORANGERIE PALACE',       highlight: true },
  { id: 'orangerie-rotunda',      label: 'Orangerie · Oval Rotunda',         site: 'orangerie',  dx:  0, dy: 0.68, dz:  5, lx:  0, ly: 4,  lz:  -8, camH: 2.0, banner: 'ORANGERIE · ROTUNDA' },
  { id: 'royal-courtyard-palace', label: 'Royal Courtyard Palace',           site: 'courtyard',  dx: -8, dy: 0.35, dz: 60, lx:  0, ly: 8,  lz:  10, camH: 10,  banner: 'ROYAL COURTYARD PALACE', highlight: true },
  { id: 'royal-courtyard-throne', label: 'Royal Courtyard · Throne Hall',    site: 'courtyard',  dx:  0, dy: 1.72, dz:  5, lx:  0, ly: 5,  lz: -14, camH: 2.0, banner: 'ROYAL THRONE HALL' },
  // Part 2 — 10 Palaces
  { id: 'windsor-court',          label: 'Windsor Court Estate',             site: 'windsor',    dx: 12, dy: 0.16, dz: 48, lx:  4, ly: 7,  lz:  -8, camH: 9,   banner: 'WINDSOR COURT ESTATE',   highlight: true },
  { id: 'windsor-court-foyer',    label: 'Windsor Court · Grand Foyer',      site: 'windsor',    dx:  8, dy: 0.65, dz:  5, lx:  8, ly: 4,  lz: -18, camH: 2.0, banner: 'WINDSOR · GRAND FOYER' },
  { id: 'biltmore-estate',        label: 'Biltmore Estate',                  site: 'biltmore',   dx: 16, dy: 0.18, dz: 50, lx:  0, ly: 9,  lz:  -8, camH: 10,  banner: 'BILTMORE ESTATE',        highlight: true },
  { id: 'biltmore-winter-garden', label: 'Biltmore · Winter Garden',         site: 'biltmore',   dx:  0, dy: 0.65, dz:  2, lx:  0, ly: 5,  lz: -14, camH: 2.0, banner: 'BILTMORE · WINTER GARDEN' },
  { id: 'imperial-hotel',         label: 'Imperial Hotel, Tokyo (FLW)',      site: 'imperial',   dx: 20, dy: 0.16, dz: 54, lx:  0, ly: 6,  lz:  -4, camH: 9,   banner: 'IMPERIAL HOTEL TOKYO',   highlight: true },
  { id: 'imperial-dining',        label: 'Imperial Hotel · Main Dining',     site: 'imperial',   dx:  0, dy: 0.65, dz: 13, lx:  0, ly: 4,  lz: -18, camH: 2.0, banner: 'IMPERIAL · DINING ROOM' },
  { id: 'sater-villa',            label: 'Sater Courtyard Villa',            site: 'sater',      dx: 12, dy: 0.16, dz: 50, lx:  0, ly: 6,  lz:   0, camH: 8.5, banner: 'SATER COURTYARD VILLA',  highlight: true },
  { id: 'sater-lagoon',           label: 'Sater · Lagoon Courtyard',         site: 'sater',      dx: 14, dy: 0.60, dz: -8, lx:-10, ly: 3,  lz:   4, camH: 2.2, banner: 'SATER · LAGOON' },
  { id: 'octagonal-palace',       label: 'Octagonal-Rotunda Palace',         site: 'octagonal',  dx: 16, dy: 0.16, dz: 52, lx:  0, ly: 9,  lz:  -8, camH: 10,  banner: 'OCTAGONAL PALACE',       highlight: true },
  { id: 'octagonal-rotunda',      label: 'Octagonal · Domed Rotunda',        site: 'octagonal',  dx:  0, dy: 0.65, dz:  1, lx:  0, ly: 6,  lz: -16, camH: 2.0, banner: 'OCTAGONAL ROTUNDA' },
  { id: 'thornfield-hall',        label: 'Thornfield Hall',                  site: 'thornfield', dx: 12, dy: 0.16, dz: 44, lx:  0, ly: 7,  lz:  -6, camH: 8.5, banner: 'THORNFIELD HALL',        highlight: true },
  { id: 'thornfield-stair',       label: 'Thornfield · Oak Grand Stair',     site: 'thornfield', dx:  0, dy: 0.65, dz:  3, lx:  0, ly: 4,  lz: -14, camH: 2.0, banner: 'THORNFIELD · STAIR HALL' },
  { id: 'arts-industries',        label: 'Arts & Industries Building',       site: 'artsind',    dx:  0, dy: 0.16, dz: 82, lx:  0, ly: 10, lz:   0, camH: 13,  banner: 'ARTS & INDUSTRIES',      highlight: true },
  { id: 'arts-industries-rotunda',label: 'Arts & Industries · Rotunda',      site: 'artsind',    dx:  0, dy: 0.65, dz: 22, lx:  0, ly: 7,  lz:  -8, camH: 2.0, banner: 'ARTS & IND · ROTUNDA' },
  { id: 'grand-apse-estate',      label: 'Grand Apse & Rotunda Estate',      site: 'grandapse',  dx: 14, dy: 0.16, dz: 48, lx:  0, ly: 7,  lz:  -6, camH: 9,   banner: 'GRAND APSE ESTATE',      highlight: true },
  { id: 'grand-apse-rotunda',     label: 'Grand Apse · Fountain Rotunda',    site: 'grandapse',  dx:  0, dy: 0.65, dz:  6, lx:  0, ly: 5,  lz: -16, camH: 2.0, banner: 'GRAND APSE · ROTUNDA' },
  { id: 'royal-state-palace',     label: 'Royal State Palace',               site: 'royalstate', dx: 14, dy: 0.16, dz: 56, lx:  0, ly: 8,  lz:  -2, camH: 10,  banner: 'ROYAL STATE PALACE',     highlight: true },
  { id: 'royal-state-ballroom',   label: 'Royal State · Grand Ballroom',     site: 'royalstate', dx:  0, dy: 0.65, dz: 11, lx:  0, ly: 5,  lz: -16, camH: 2.0, banner: 'ROYAL STATE · BALLROOM' },
  { id: 'atrium-villa',           label: 'Double-Stair Atrium Villa',        site: 'atrium',     dx: 14, dy: 0.16, dz: 44, lx:  0, ly: 7,  lz:  -4, camH: 8.5, banner: 'ATRIUM VILLA',           highlight: true },
  { id: 'atrium-villa-hall',      label: 'Atrium Villa · Double-Stair Hall', site: 'atrium',     dx:  0, dy: 0.65, dz:  7, lx:  0, ly: 4,  lz: -14, camH: 2.0, banner: 'ATRIUM · STAIR HALL' },
  // Classical Glass-Vaulted Conservatory
  { id: 'bank-conservatory',      label: 'Botanical Glass Conservatory',     site: 'conservatory', dx: -20, dy: 0.30, dz: 0, lx: 14, ly: 4.5, lz: 0, camH: 2.2, banner: 'BOTANICAL CONSERVATORY', highlight: true },
  // Imperial & Papal Palaces (Vienna, Lower Austria & Rome)
  { id: 'hofburg-palace',         label: 'The Hofburg Palace (Vienna)',      site: 'hofburg',   dx: 16,  dy: 0.50, dz: 96, lx:  0, ly: 16, lz: 28,  camH: 18,  banner: 'THE HOFBURG PALACE · VIENNA',       highlight: true },
  { id: 'hofburg-courtyard',      label: 'Hofburg · In der Burg Courtyard',  site: 'hofburg',   dx: 14,  dy: 0.55, dz: 22, lx:  0, ly: 10, lz: -24, camH: 3.2, banner: 'HOFBURG · IMPERIAL COURTYARD' },
  { id: 'laxenburg-palaces',      label: 'Laxenburg Palaces & Franzensburg', site: 'laxenburg', dx: 42,  dy: 0.45, dz: 96, lx:  0, ly: 12, lz: -18, camH: 26,  banner: 'LAXENBURG PALACES · LOWER AUSTRIA', highlight: true },
  { id: 'laxenburg-franzensburg', label: 'Laxenburg · Franzensburg Island',  site: 'laxenburg', dx: 18,  dy: 1.50, dz: 14, lx: -4, ly: 14, lz: -40, camH: 6.5, banner: 'FRANZENSBURG · LAKE ISLAND CASTLE' },
  { id: 'papal-residence',        label: 'Papal Residence in Rome (Vatican)',site: 'papal',     dx: 28,  dy: 0.55, dz: 112,lx:  0, ly: 22, lz: -42, camH: 24,  banner: 'PAPAL RESIDENCE · ST. PETER’S & VATICAN', highlight: true },
  { id: 'papal-piazza',           label: 'Rome · St. Peter’s Square',        site: 'papal',     dx: -16, dy: 0.55, dz: 44, lx: 18, ly: 18, lz: -38, camH: 4.0, banner: 'ST. PETER’S SQUARE & APOSTOLIC PALACE' }
];

export const PALACE_ALIASES = {
  'palaces': 'blenheim-palace',
  'blenheim': 'blenheim-palace',
  'bordeaux': 'chateau-bordeaux',
  'orangerie': 'orangerie-palace',
  'courtyard': 'royal-courtyard-palace',
  'windsor': 'windsor-court',
  'biltmore': 'biltmore-estate',
  'imperial': 'imperial-hotel',
  'sater': 'sater-villa',
  'octagonal': 'octagonal-palace',
  'thornfield': 'thornfield-hall',
  'arts-and-industries': 'arts-industries',
  'grand-apse': 'grand-apse-estate',
  'royal-state': 'royal-state-palace',
  'double-stair-villa': 'atrium-villa',
  'conservatory': 'bank-conservatory',
  'hofburg': 'hofburg-palace',
  'vienna': 'hofburg-palace',
  'laxenburg': 'laxenburg-palaces',
  'franzensburg': 'laxenburg-franzensburg',
  'papal': 'papal-residence',
  'vatican': 'papal-residence',
  'st-peters': 'papal-residence',
  'quirinal': 'papal-residence'
};

export function resolvePalaceSpot(raw) {
  if (!raw) return null;
  const key = String(raw).toLowerCase().trim();
  const mapped = PALACE_ALIASES[key] || key;
  return PALACE_SPOTS.find(s => s.id === mapped) ? mapped : null;
}

let cached = null;

export async function buildPalacesShowcase() {
  if (cached) return cached;

  const group = new THREE.Group();
  group.name = 'public-palaces-showcase';

  // Sunlit Classical Estate Parkland ground
  const lawnGeo = new THREE.PlaneGeometry(7600, 7600);
  lawnGeo.rotateX(-Math.PI / 2);
  const lawnMat = new THREE.MeshStandardMaterial({
    map: makeLawnTexture(),
    roughness: 0.94,
    metalness: 0.0
  });
  const lawn = new THREE.Mesh(lawnGeo, lawnMat);
  lawn.position.set(-450, GROUND_Y, -800);
  lawn.receiveShadow = true;
  group.add(lawn);

  // Prepare clean W3D architectural host for the allowlisted showcase scripts
  window.THREE = THREE;
  const isMobile = /Mobi|Android|Quest|Oculus/i.test(navigator.userAgent);
  const W3D = window.W3D = {
    root: group,
    terrainH: () => GROUND_Y,
    floors: [lawn],
    walls: [],
    lite: isMobile,
    keepOut: [],
    maskHooks: []
  };
  window.W3D_READY = true;

  await loadScript('./showcase/palaces-1.js?v=pub1');
  await loadScript('./showcase/palaces-2.js?v=pub1');
  await loadScript('./showcase/conservatory.js?v=pub1');
  await loadScript('./showcase/palaces-imperial.js?v=imp1');

  if (typeof W3D.showcasePalaces1Build === 'function') W3D.showcasePalaces1Build();
  if (typeof W3D.showcasePalaces2Build === 'function') W3D.showcasePalaces2Build();
  if (typeof W3D.showcasePalacesImperialBuild === 'function') W3D.showcasePalacesImperialBuild();
  if (typeof W3D.buildBankConservatory === 'function') {
    W3D.buildBankConservatory({
      root: group,
      walls: W3D.walls,
      floors: W3D.floors,
      HQ: { x: 900, y: GROUND_Y, z: -380 },
      LITE: isMobile
    });
  }

  // Collect built sites & base elevations
  const allSites = Object.assign(
    {},
    W3D.showcasePalaces1Sites || {},
    W3D.showcasePalaces2Sites || {},
    W3D.showcasePalacesImperialSites || {},
    { conservatory: { id: 'bank-conservatory', name: 'Botanical Glass Conservatory', x: 926, z: -339, r: 30 } }
  );
  const allBuilt = Object.assign(
    {},
    (W3D.showcasePalaces1 && W3D.showcasePalaces1.BUILT) || {},
    (W3D.showcasePalaces2 && W3D.showcasePalaces2.BUILT) || {},
    (W3D.showcasePalacesImperial && W3D.showcasePalacesImperial.BUILT) || {},
    { conservatory: { baseY: GROUND_Y } }
  );

  // Add subtle estate cypress trees around outer rings of each site (never overlapping buildings)
  {
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 4.5, 6);
    trunkGeo.translate(0, 2.25, 0);
    const crownGeo = new THREE.ConeGeometry(2.6, 11, 7);
    crownGeo.translate(0, 8.8, 0);
    const positions = [];
    let seed = 9137;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (const s of Object.values(allSites)) {
      const rMin = s.r + 22, rMax = s.r + 75;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + (rnd() - 0.5) * 0.22;
        const rr = rMin + rnd() * (rMax - rMin);
        const tx = s.x + Math.cos(a) * rr, tz = s.z + Math.sin(a) * rr;
        positions.push([tx, tz, 0.8 + rnd() * 0.6]);
      }
    }
    const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x5c4632 }), positions.length);
    const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshLambertMaterial({ color: 0x3b6334 }), positions.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    positions.forEach(([x, z, k], i) => {
      p.set(x, GROUND_Y, z); sc.set(k, k, k); m4.compose(p, q, sc);
      trunks.setMatrixAt(i, m4); crowns.setMatrixAt(i, m4);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    group.add(trunks, crowns);
  }

  // Build views & WebXR spots for every showcase location
  const views = {};
  const xrSpots = [];
  const xrSpotById = {};

  for (const sp of PALACE_SPOTS) {
    const S = allSites[sp.site];
    const B = allBuilt[sp.site];
    if (!S) continue;
    const by = (B && isFinite(B.baseY)) ? B.baseY : (GROUND_Y + 0.55);
    const x = S.x + sp.dx, z = S.z + sp.dz;
    const tx = S.x + sp.lx, tz = S.z + sp.lz;
    views[sp.id] = {
      p: [x, by + sp.dy + sp.camH, z],
      t: [tx, by + sp.ly, tz],
      banner: sp.banner
    };
    const xrFn = () => ({ x, y: by + sp.dy, z, yaw: yawTo(x, z, tx, tz), banner: sp.banner, id: sp.id });
    xrSpotById[sp.id] = xrFn;
    if (sp.highlight) xrSpots.push(xrFn);
  }

  // In-VR Portals inside Blenheim Palace Great Court & Botanical Conservatory (stay inside WebXR)
  const blenheim = allSites.blenheim;
  const blenheimBy = (allBuilt.blenheim && allBuilt.blenheim.baseY) || (GROUND_Y + 0.55);
  const pToFp = makeVrPortal(
    'fowling', 'Fowling Pond', 'Raynham c. 1600',
    blenheim.x + 26, blenheimBy + 0.15, blenheim.z + 44,
    yawTo(blenheim.x + 26, blenheim.z + 44, blenheim.x + 14, blenheim.z + 48)
  );
  const pToDan = makeVrPortal(
    'danubia', 'Danubia', 'European Federal Capital',
    blenheim.x - 16, blenheimBy + 0.15, blenheim.z + 44,
    yawTo(blenheim.x - 16, blenheim.z + 44, blenheim.x + 14, blenheim.z + 48)
  );
  const pConsToDan = makeVrPortal(
    'danubia', 'Danubia', 'European Federal Capital',
    904, GROUND_Y + 0.3, -346,
    yawTo(904, -346, 906, -339)
  );
  group.add(pToFp.group, pToDan.group, pConsToDan.group);

  cached = {
    group,
    views,
    xrSpots,
    xrSpotById,
    groundMeshes: [lawn],
    portals: [pToFp.hitMesh, pToDan.hitMesh, pConsToDan.hitMesh],
    groundAt: () => GROUND_Y,
    tick: (tSec) => { if (typeof W3D.tickConservatory === 'function') W3D.tickConservatory(tSec * 1000); }
  };
  return cached;
}
