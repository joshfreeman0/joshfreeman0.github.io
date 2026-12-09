#!/usr/bin/env node
/* Fowling Pond shared-world export.
   Loads the STAGING web world headless, reads every named spot (W3D.spots) by recording the
   teleport each one makes, drops anything private, and writes vr-staging/shared/world.json.
   That file is what Blender, Godot, Unity and Unreal read, so the web world stays the one source.

   Usage (from the repo root, with a local server running, e.g. "Run Fowling Pond.bat"):
     cd tools && npm install && npm run export-world
   Env: BASE (default http://127.0.0.1:8080), CHROME (path to Chrome/Edge), OUT (output path).
   Always uses realearth=0 (no Google 3D tiles) so it costs nothing against the daily tile cap. */
'use strict';
const fs = require('fs'), path = require('path');
let puppeteer; try { puppeteer = require('puppeteer-core'); } catch (e) { console.error('Run "npm install" in tools/ first (needs puppeteer-core).'); process.exit(1); }

const ROOT = path.resolve(__dirname, '..');
const BASE = process.env.BASE || 'http://127.0.0.1:8080';
const OUT = process.env.OUT || path.join(ROOT, 'vr-staging', 'shared', 'world.json');
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));

/* Privacy: never export these, whatever the private-zone test says. Extra words (one per line) can be kept outside the
   repo in the file named by DENY_FILE (default /workspace/vr-secrets/export-deny.txt). */
const DENY_WORDS = ['home', 'homes', 'compound', 'famil', 'famille', 'family', 'porch', 'cottage', 'cottages', 'residence', 'guest', 'private', 'owner', 'suite', 'chambre', 'nursery', 'kids', 'tree', 'parcel'];
try { fs.readFileSync(process.env.DENY_FILE || '/workspace/vr-secrets/export-deny.txt', 'utf8').split(/\r?\n/).map(s => s.trim().toLowerCase()).filter(Boolean).forEach(w => DENY_WORDS.push(w.replace(/[^a-z0-9-]/g, ''))); } catch (e) {}
const DENY = new RegExp('(^|[-_])(' + DENY_WORDS.join('|') + ')([-_]|$)|famille|family|compound|cottage|porch|oldhouse|old-house|residence', 'i');
const PRIVATE_RADIUS = 600;   // metres around the world origin: never exported

/* World frame from the web world's own geo.json (public); engines get a public town anchor, not the origin. */
const G0 = JSON.parse(fs.readFileSync(path.join(ROOT, 'vr', 'w3d', 'geo.json'), 'utf8'));
const GEO = {LON0: G0.lon0, LAT0: G0.lat0, KX: G0.kx, KY: G0.ky};

(async () => {
  if (!CHROME) { console.error('No Chrome/Edge found; set CHROME=<path>.'); process.exit(1); }
  const b = await puppeteer.launch({executablePath: CHROME, headless: 'new', protocolTimeout: 1200000,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1200,800']});
  const p = await b.newPage(); await p.setViewport({width: 1200, height: 800});
  let loaded = false;
  await p.setRequestInterception(true);
  p.on('request', r => {
    if (/\/mp\.js|trystero|metered|turn\.json|tile\.googleapis|openrouter/i.test(r.url())) return r.abort();
    if (loaded && r.isNavigationRequest() && r.frame() === p.mainFrame()) return r.abort();   // spots that jump to another page (Mars etc.)
    r.continue();
  });
  const url = BASE + '/art/vr-staging/?realearth=0&nomp=1&companion=0&day=1';
  console.log('loading', url);
  await p.goto(url, {waitUntil: 'load', timeout: 300000});
  await p.waitForFunction('window.W3D_READY === true', {timeout: 600000, polling: 2000});
  await new Promise(r => setTimeout(r, 8000));   // late builders (gallery, palace) register their spots after ready
  loaded = true;
  const raw = await p.evaluate(async () => {
    const W = window.W3D, out = [], real = W.teleportTo;
    const keys = Object.keys(W.spots || {});
    for (const k of keys) {
      let rec = null; W.teleportTo = (x, y, z, yaw) => { if (!rec) rec = {x, y, z, yaw}; };
      try { W.spots[k](); } catch (e) {}
      for (let i = 0; i < 20 && !rec; i++) await new Promise(r => setTimeout(r, 100));
      out.push({key: k, rec});
    }
    W.teleportTo = real;
    const priv = (x, z) => { const P = window.FP_PRIVATE; if (!P || !P.isPrivate) return false;
      for (const [dx, dz] of [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40]]) if (P.isPrivate(x + dx, z + dz)) return true; return false; };
    for (const o of out) if (o.rec && isFinite(o.rec.x) && isFinite(o.rec.z)) o.priv = priv(o.rec.x, o.rec.z);
    return out;
  });
  await b.close();

  const r6 = v => (typeof v === 'number' && isFinite(v)) ? Math.round(v * 100) / 100 : null;
  const spots = [], dropped = {private: 0, unresolved: 0};
  for (const o of raw) {
    const ok = o.rec && isFinite(o.rec.x) && isFinite(o.rec.z);
    if (!ok) { dropped.unresolved++; continue; }
    if (DENY.test(o.key) || o.priv || Math.hypot(o.rec.x, o.rec.z) < PRIVATE_RADIUS) { dropped.private++; continue; }
    const y = r6(o.rec.y);   // the web world drops you on the ground when y is not given
    spots.push({id: o.key, x: r6(o.rec.x), y: y ?? 0, onGround: y === null, z: r6(o.rec.z), yawDeg: r6(o.rec.yaw) ?? 0,
      url: 'https://joshfreeman.org/art/vr-staging/?spot=' + encodeURIComponent(o.key)});
  }
  spots.sort((a, c) => a.id.localeCompare(c.id));
  const anchor = {name: 'Bridgewater (public town anchor, same as the web world\'s place labels)', lat: 41.9904, lon: -70.9751};
  anchor.x = r6((anchor.lon - GEO.LON0) * GEO.KX); anchor.z = r6(-(anchor.lat - GEO.LAT0) * GEO.KY);

  const glbDir = path.join(ROOT, 'vr-staging', 'shared', 'glb');
  /* <name>.glb may have a sidecar <name>.json: {"x":..,"y":..,"z":..,"yawDeg":..,"scale":1,"label":".."} (world metres) */
  const listGlb = (dir, rel) => fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /\.glb$/i.test(f) && !/PRIVATE/i.test(f)).map(f => {
    const a = {id: f.replace(/\.glb$/i, ''), path: rel + f, bytes: fs.statSync(path.join(dir, f)).size};
    const side = path.join(dir, f.replace(/\.glb$/i, '.json'));
    if (fs.existsSync(side)) { try { const j = JSON.parse(fs.readFileSync(side, 'utf8'));
      if (isFinite(j.x) && isFinite(j.z) && !(Math.hypot(j.x, j.z) < PRIVATE_RADIUS)) { a.place = {x: +j.x, y: +j.y || 0, z: +j.z, yawDeg: +j.yawDeg || 0, scale: +j.scale || 1}; a.hasPlace = true; }
      if (j.label) a.label = String(j.label); } catch (e) { console.warn('bad sidecar', side, e.message); } }
    return a; }) : [];
  const assets = [...listGlb(glbDir, '/art/vr-staging/shared/glb/'), ...listGlb(path.join(ROOT, 'vr', 'w3d', 'zoo'), '/art/vr/w3d/zoo/')];   // companion avatars are left out on purpose

  const world = {
    schema: 'fowling-pond-world/1',
    generated: new Date().toISOString(),
    source: 'https://joshfreeman.org/art/vr-staging/ (the web world is the single source of truth)',
    units: 'metres',
    axes: {x: 'east', y: 'up', z: 'south', handedness: 'right-handed (three.js / A-Frame / glTF)', yaw: 'degrees, rotation about +y, 0 = facing -z (north)',
      convert: {godot: 'same axes and metres: position (x, y, z), rotation_degrees.y = yawDeg',
        unity: 'left-handed y-up metres: position (x, y, -z), eulerAngles.y = -yawDeg (glTFast already converts .glb meshes)',
        unreal: 'left-handed z-up centimetres, X north: location (-z*100, x*100, y*100), yaw = -yawDeg'}},
    geo: {method: 'linear local tangent plane: x = (lon - lon0) * kx, z = -(lat - lat0) * ky; valid within ~30 km',
      kx: GEO.KX, ky: GEO.KY, anchor, heightNote: 'y is metres above the local ground datum, not ellipsoid height',
      cesium: 'To line up with Cesium tiles, georeference the engine origin at anchor.lat/lon and offset by -anchor.x, -anchor.z.'},
    spots,
    assets,
    excluded: {why: 'private areas are never exported (owner-only zones, family areas, private grounds)', count: dropped.private, unresolved: dropped.unresolved}
  };
  // The geo math above needs lon0/lat0 internally, but they are not written out: only the public anchor is.
  fs.mkdirSync(path.dirname(OUT), {recursive: true});
  fs.writeFileSync(OUT, JSON.stringify(world, null, 1) + '\n');
  console.log('wrote', OUT, 'spots', spots.length, 'excluded', dropped.private, 'unresolved', dropped.unresolved, 'assets', assets.length);
})().catch(e => { console.error(e); process.exit(1); });
