#!/usr/bin/env node
// Builds /search-index.json for joshfreeman.org site search.
// Usage: node tools/build-search-index.js   (run from the repo root)
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'tools', 'lib', 'models']);
const SKIP_PAGES = new Set(['404.html', 'venonis/index.html', 'dc-vr/index.html', 'shop.html']); // error page + noindex redirects

const PRIVATE_RE = new RegExp(['purple\\s*shore','ast'+'rid','nic'+'ole','car'+'la','han'+'nah','vero'+'nika?','mike\\s+mar'+'tin'].join('|'), 'i');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && !e.name.startsWith('.')) walk(path.join(dir, e.name), out); }
    else out.push(path.relative(ROOT, path.join(dir, e.name)));
  }
  return out;
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rarr: '→', larr: '←', nearr: '↗', times: '×', middot: '·', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', deg: '°', sup2: '²', frac12: '½' };
function decode(s) {
  return s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&([a-z0-9]+);/gi, (m, n) => (n in ENT ? ENT[n] : m));
}
function textOf(html) {
  return decode(html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ').trim();
}
function clip(s, n = 220) {
  s = (s || '').replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), n - 30)).trim() + '…';
}
function urlFor(rel) {
  let u = '/' + rel.replace(/\\/g, '/');
  if (u.endsWith('/index.html')) u = u.slice(0, -'index.html'.length);
  return u;
}

function meta(html, name) {
  const re = new RegExp('<meta[^>]+name=["\']' + name + '["\'][^>]*content=["\']([^"\']*)["\']', 'i');
  const m = html.match(re) || html.match(new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*name=["\']' + name + '["\']', 'i'));
  return m ? decode(m[1]) : '';
}
function title(html) { const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i); return m ? textOf(m[1]) : ''; }

const PAGE_INFO = {
  '/': { title: 'Home — Josh Freeman · 3D Architecture, Palaces & Worldbuilding', category: 'Page', keywords: 'home homepage josh freeman portfolio projects' },
  '/gallery/': { category: 'Page', keywords: 'art gallery paintings artwork' },
  '/shop/': { title: 'Shop — Art Prints & Merch · Josh Freeman', category: 'Page', keywords: 'shop art prints canvas paintings photographs merch tees hoodies mugs buy' },
  '/danubia/': { category: 'Slides/PDF', keywords: 'danubia slides presentation eastern administrative city diamond europe 16 x 16 km danube social compact european social security disability retirement survivors' },
  '/danubia/parliament/': { category: 'Slides/PDF', keywords: 'danubia parliament all europe nuts 1 map senate house constituencies' },
  '/albion/': { category: 'Slides/PDF', keywords: 'albion slides venonis uk united kingdom federal capital octagon white stone' },
  '/nordia/': { category: 'Slides/PDF', keywords: 'nordia slides nordic capital oresund øresund helsingor helsingborg ven denmark sweden' },
  '/scandia/': { category: 'Slides/PDF', keywords: 'scandia slides norway sweden peninsula administrative capital svinesund iddefjord halden fredriksten oslo gothenburg' },
  '/magdeburg/': { category: 'Slides/PDF', keywords: 'magdeburg germany north-central european imperial administrative capital elbe mittelland canal wasserstrassenkreuz aqueduct cathedral otto henry quedlinburg hsr' },
  '/tristate/': { category: 'Map', keywords: 'tristate city network rhenania map netherlands flanders' },
  '/map/': { title: 'Capital Map — Capital Quartet & Tristate Network (Unified 2D Map)', category: 'Map', keywords: 'capital map unified map 2d route rail map capital quartet roman roads high-speed rail legions' },
  '/world-map/': { title: 'World Map — Zoomable places and 3D / VR links', category: 'Map', keywords: 'world map places zoom satellite search favorites 3d vr' },
  '/us/dc-vr/': { category: 'VR Build', keywords: 'washington dc white house oval office the diamond federal district' },
  '/us/military/': { category: 'Research', keywords: 'us military army marine corps navy air force space force coast guard ranks pay grade basic pay dfas bah bas joint chiefs combatant commands department of defense department of war national guard reserve rotc ocs academy cadet drill pay' },
  '/us/federal-pay/': { category: 'Research', keywords: 'federal pay civilian grades general schedule gs cia secret service public health service noaa commissioned corps ses executive schedule foreign service law enforcement gl federal wage system' },
  '/us/moon-base-alpha/': { category: 'Research', keywords: 'moon base alpha project horizon army lunar outpost nasa south pole outer space treaty si perplexity meta ai claude gemini chatgpt copilot gemini notebook notebooklm muse deepseek anthropic microsoft openai google moon art canvas print wampum world round pendant earrings cabochon donut 2018 volume ii technical report' },
  '/vr/': { title: 'VR — Fowling Pond & 3D Worlds (joshfreeman.org/vr)', category: 'VR Build', keywords: 'vr headset quest webxr fowling pond 3d worlds' },
  '/vr/2026/': { category: 'VR Build', keywords: 'fowling pond 2026 world vr' },
  '/south-coast-rail/': { category: 'Research', keywords: 'south coast rail scr phase 2 phase 3 stoughton electric full build fowling pond raynham taunton east taunton cotley junction mbta massdot train railroad' },
  '/governance/': { category: 'Research', keywords: 'five pillar imperial governance 1692 charter ama amashire danubia rome thebes eastwood commonwealth civic research' },
  '/eagle-bank/': { category: 'Page', keywords: 'eagle bank third bank of the united states bank of the united states eagle ledger use united states eagle play money specimen not legal tender serial lookup' },
  '/bank-of-the-world/': { category: 'Page', keywords: 'bank of the world world bank pontus settlement ledger fictional not the real world bank fowling pond reserve bank' },
  '/money/': { category: 'Page', keywords: 'money currency catalog use eagle united states eagle eagle notes bank of the united states notes fowling pond credit fpc wampum bucks wampum world money kitty cash love kitten pup money ah mm nut money honey money yum money moo money lox x xn silver denarius gold copper quadrans amero energy certificates technate' },
  '/technate/': { category: 'Page', keywords: 'technate of america technocracy howard scott 1940 map energy certificates american union amero greenland caribbean fiction imagined continental' },
};

const SECTION_CATEGORY = { '/south-coast-rail/': 'Research', '/governance/': 'Research', '/danubia/': 'Slides/PDF', '/albion/': 'Slides/PDF', '/nordia/': 'Slides/PDF', '/scandia/': 'Slides/PDF', '/danubia/parliament/': 'Slides/PDF' };

const entries = [];
function add(e) {
  if (!e.title || !e.url) return;
  const blob = [e.title, e.excerpt, e.keywords].join(' ');
  if (PRIVATE_RE.test(blob)) { console.error('SKIP private content:', e.url, e.title); return; }
  entries.push({ title: e.title, url: e.url, category: e.category || 'Page', excerpt: clip(e.excerpt || ''), keywords: (e.keywords || '').replace(/\s+/g, ' ').trim() });
}

const files = walk(ROOT);
const htmlFiles = files.filter(f => f.endsWith('.html') && !SKIP_PAGES.has(f));

for (const rel of htmlFiles) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (/noindex/i.test(meta(html, 'robots'))) continue;
  const url = urlFor(rel);
  if (/^\/shop\/[^/]+\/$/.test(url)) continue; // product pages are indexed from catalog.json
  const info = PAGE_INFO[url] || {};
  const t = info.title || title(html) || url;
  const desc = meta(html, 'description');
  const body = textOf(html.slice(html.search(/<body/i)));
  add({ title: t, url, category: info.category || 'Page', excerpt: desc || body, keywords: (info.keywords || '') + ' ' + clip(body, 1500) });

  // Homepage project cards
  if (url === '/') {
    const re = /<a class="card" href="([^"]+)">([\s\S]*?)<\/a>/g; let m;
    while ((m = re.exec(html))) {
      const h3 = (m[2].match(/<h3[^>]*>([\s\S]*?)<\/h3>/) || [])[1];
      const p = (m[2].match(/<p[^>]*>([\s\S]*?)<\/p>/) || [])[1];
      if (!h3) continue;
      const href = m[1];
      const cat = href.startsWith('/vr/') || href.startsWith('/us/dc-vr') || href.startsWith('/dc-vr') ? 'VR Build' : href.startsWith('/map') || href.startsWith('/tristate') ? 'Map' : href.startsWith('/south-coast-rail') || href.startsWith('/governance') ? 'Research' : /danubia|albion|nordia/.test(href) ? 'Slides/PDF' : 'Page';
      add({ title: textOf(h3), url: href, category: cat, excerpt: textOf(p || ''), keywords: 'homepage project ' + textOf(h3) });
    }
  }

  // Sections: <section id=...> with a heading, plus slide decks (section.slide[data-title])
  const secRe = /<section\b([^>]*)>([\s\S]*?)<\/section>/gi; let s; let n = 0;
  while ((s = secRe.exec(html))) {
    n++;
    const attrs = s[1];
    const inner = s[2];
    const idm = attrs.match(/\bid=["']([^"']+)["']/);
    const dt = attrs.match(/data-title=["']([^"']+)["']/);
    const isSlide = /\bclass=["'][^"']*\bslide\b/.test(attrs);
    let id = idm ? idm[1] : (isSlide ? ((url === '/albion/' || url === '/nordia/') ? 's' + n : 'slide-' + n) : '');
    if (id === 'hud') continue; // map HUD duplicates the map page
    if (!id) continue;
    if (url === '/') continue; // homepage groups are covered by the cards
    const h = inner.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/);
    let name = dt ? decode(dt[1]) : h ? textOf(h[1]) : '';
    if (!name || /^(explore|keep exploring)$/i.test(name)) continue;
    const pageName = (info.title || title(html)).split(/\s[—·|]\s/)[0];
    const label = isSlide ? pageName + ' slide ' + n + ': ' + name : name;
    add({ title: label, url: url + '#' + id, category: SECTION_CATEGORY[url] || info.category || 'Page', excerpt: textOf(inner.replace(/<h[1-3][^>]*>[\s\S]*?<\/h[1-3]>/, '')), keywords: pageName + ' ' + name + (isSlide ? ' slide' : ' section') });
  }
}

// Gallery paintings (linked to the gallery page)
if (fs.existsSync(path.join(ROOT, 'gallery/index.html'))) {
  const g = fs.readFileSync(path.join(ROOT, 'gallery/index.html'), 'utf8');
  const re = /<strong>([^<]+)<\/strong>/g; let m; const seen = new Set();
  while ((m = re.exec(g))) { const name = textOf(m[1]); if (seen.has(name)) continue; seen.add(name); add({ title: name, url: '/gallery/', category: 'Page', excerpt: 'Painting in the Art Gallery by Josh Freeman.', keywords: 'art gallery painting artwork ' + name }); }
}

// Shop prints and merch (linked to the shop page)
if (fs.existsSync(path.join(ROOT, 'shop/catalog.json'))) {
  const products = JSON.parse(fs.readFileSync(path.join(ROOT, 'shop/catalog.json'), 'utf8'));
  for (const p of products) {
    const stripped = String(p.title || '').replace(/\s*\|\s*Artist:\s*Josh Freeman\s*$/i, '').trim();
    if (!stripped) continue;
    add({ title: stripped, url: '/shop/' + p.handle + '/', category: 'Page', excerpt: stripped + ' by Josh Freeman, available in the shop.', keywords: 'shop buy print canvas merch ' + stripped });
  }
}

// PDFs
const PDF_TITLES = {
  'danubia/Danubia-Master-Plan.pdf': 'Danubia Master Plan (PDF)',
  'danubia/Danubia-One-Page-Summary.pdf': 'Danubia One-Page Summary (PDF)',
  'danubia/Danubia-Parliament-Complete.pdf': 'Danubia Parliament — Complete (PDF)',
  'albion/Albion-One-Page-Summary.pdf': 'Albion One-Page Summary (PDF)',
  'nordia/Nordia-One-Page-Summary.pdf': 'Nordia One-Page Summary (PDF)',
  'south-coast-rail/South-Coast-Rail-Phase-2-Presentation.pdf': 'South Coast Rail Phase 2 Presentation (PDF)',
};
for (const rel of files.filter(f => f.toLowerCase().endsWith('.pdf'))) {
  if (rel.startsWith('venonis/')) continue; // old redirect path duplicate
  let txt = '';
  try { txt = execFileSync('pdftotext', ['-l', '3', path.join(ROOT, rel), '-'], { encoding: 'utf8' }).replace(/\s+/g, ' '); } catch (e) {}
  add({ title: PDF_TITLES[rel] || path.basename(rel), url: '/' + rel, category: 'Slides/PDF', excerpt: txt, keywords: 'pdf download ' + path.basename(rel, '.pdf').replace(/[-_]/g, ' ') + ' ' + clip(txt, 1200) });
}

// South Coast Rail corridor map and KML
for (const [rel, t, cat, ex, kw] of [
  ['south-coast-rail/south-coast-rail-corridor-map.png', 'South Coast Rail Phases 1–3 Corridor Map (PNG)', 'Map', 'High-resolution map of South Coast Rail Phases 1, 2 and 3 rail lines and stations, with the Phase 2 Fowling Pond under-pond rail tunnel and the East Taunton Station vs. Cotley Junction inset.', 'south coast rail map corridor phases stations png google maps fowling pond tunnel'],
  ['south-coast-rail/south-coast-rail-phases-1-3.kml', 'South Coast Rail Phases 1–3 — KML for Google My Maps / Google Earth', 'Map', 'KML with four layers: Phase 1, Phase 2 with the Fowling Pond tunnel, Phase 3, and 26 historic 1850–1950 corridor stations. Import into Google My Maps or open in Google Earth.', 'south coast rail kml google my maps google earth phases stations historic'],
  ['south-coast-rail/south-coast-rail-historic-network.kml', 'South Coast Rail — Historic Old Colony Rail Network KML', 'Map', 'KML of four historic Old Colony regional lines: Newport–Fall River–Boston and the Dighton & Somerset line via Randolph to Braintree (1846–1932), Fall River–Warren–Providence (1865), Fall River–New Bedford (1875), and New Bedford–Fairhaven–Wareham–Cape Cod (1854).', 'south coast rail historic kml old colony newport fall river dighton somerset randolph braintree warren providence new bedford fairhaven wareham cape cod'],
  ['south-coast-rail/rail-network.geojson', 'South Coast Rail — 8-Layer Rail Network Data (GeoJSON)', 'Map', 'GeoJSON of all 8 rail network layers used by the satellite and street map on the South Coast Rail page.', 'south coast rail geojson satellite street map 8 layers historic network'],
]) if (fs.existsSync(path.join(ROOT, rel))) add({ title: t, url: '/' + rel, category: cat, excerpt: ex, keywords: kw });

// VR spots / builds
const VR = [
  ['world', 'Unified World Map (3D/VR)', 'All public 3D and VR builds on one continuously zoomable satellite map: Rhenania, Albion, Nordia, Danubia, Palaces, Fowling Pond, Washington D.C., Rome, Carthage, Lyon, Mainz and more, with Roman Roads, high-speed rail and New Roman Empire provinces.', 'world map unified map europe satellite provinces roman empire'],
  ['danubia', 'Danubia — 3D/VR', '16 × 16 km Classical Baroque European federal capital at the Austria–Slovakia–Hungary Danube tri-border, with the Administrative Palace, Parliament, Triumphal Arches and Grand Mall.', 'danubia federal capital danube bratislava'],
  ['roma', 'Rome (Roma) — 3D/VR', 'Imperial Rome: Temple of Vesta, House of the Vestals, Palatine, Circus Maximus, Baths of Caracalla, Colosseum, Roman Forum, Pantheon, St. Peter’s and Roma Termini Imperiale.', 'rome roma roman forum colosseum vatican imperial'],
  ['vesta', 'Temple of Vesta & House of the Vestals (Rome) — 3D/VR', 'Close-up of the rebuilt Temple of Vesta with its eternal flame and the House of the Vestals in the Roman Forum.', 'vesta vestals temple roman forum rome'],
  ['carthage', 'Carthage — 3D/VR', 'Punic–Roman Carthage: circular naval Cothon and merchant harbor, Byrsa Hill, Antonine Baths, theatre, odeon and La Malga cisterns.', 'carthage carthago punic tunisia africa'],
  ['lugdunum', 'Lyon (Lugdunum) — 3D/VR', 'Roman capital of the Three Gauls: Fourvière Forum, Grand Theatre and Odeon, Sanctuary of the Three Gauls, Gier Aqueduct.', 'lyon lugdunum gaul france'],
  ['mogontiacum', 'Mainz / Frankfurt (Mogontiacum) — 3D/VR', 'Roman legionary capital of Germania Superior: Grand Roman Theatre, Drusus Cenotaph, Römersteine Aqueduct, Great Jupiter Column, Pons Rheni.', 'mainz frankfurt mogontiacum germania rhine'],
  ['florentia', 'Florence (Florentia) — 3D/VR', 'Renaissance and Roman Florentia on the Arno: Brunelleschi’s Duomo, Giotto’s Campanile, Palazzo Vecchio, Ponte Vecchio.', 'florence florentia duomo italy'],
  ['constantinople', 'Constantinople — 3D/VR', 'Eastern Roman imperial capital on the Bosphorus: Hagia Sophia, the Great Palace, Hippodrome.', 'constantinople istanbul byzantine eastern roman'],
  ['prague', 'Prague — 3D/VR', 'Bohemian citadel with Prague Castle, St. Vitus Cathedral, Charles Bridge and Old Town.', 'prague praha bohemia czech'],
  ['warsaw', 'Warsaw — 3D/VR', 'Vistula River crossing with the Royal Castle, Sigismund’s Column and Modlin-style star bastion.', 'warsaw warszawa vistula poland'],
  ['olomouc', 'Olomouc — 3D/VR', 'Polygonal star fortress at the Moravian Gate on the Amber Road.', 'olomouc moravia fortress'],
  ['wroclaw', 'Wrocław — 3D/VR', 'Fortified Oder River crossing with Ostrów Tumski Cathedral Island and Rynek Market Square.', 'wroclaw oder poland'],
  ['regensburg', 'Regensburg (Castra Regina) — 3D/VR', 'Roman legionary fortress at the Danube’s northernmost bend, with the Stone Bridge and Porta Praetoria.', 'regensburg castra regina danube'],
  ['rhenania', 'Rhenania — 3D/VR', 'Classical capital of the Tristate City Network: 8 × 5 km oval on the Oude Rijn in the Netherlands with a 12-spoke classical block grid.', 'rhenania tristate nl3 netherlands oval'],
  ['albion', 'Albion (Venonis Core) — 3D/VR', 'Pure white-stone Beaux-Arts UK federal capital, 12 km octagon with the Venonis Citadel at High Cross.', 'albion venonis uk britain high cross octagon'],
  ['nordia', 'Nordia — 3D/VR', 'Northern capital for Danubia: 10 km circular Nordic district at the Øresund chokepoint, the Helsingør–Helsingborg strait between Denmark and Sweden, with Ven Island.', 'nordia nordic oresund helsingor helsingborg ven denmark sweden'],
  ['scandia', 'Scandia — 3D/VR', 'Norway–Sweden Peninsula Administrative Capital: 10 km circular Classical Nordic Baroque district at Svinesund / Iddefjord on the Norway–Sweden border, paired with Nordia at the Øresund.', 'scandia svinesund iddefjord norway sweden peninsula administrative capital halden'],
  ['fowling', 'Fowling Pond (~1600) — 3D/VR', 'Historic reconstruction of Fowling Pond (Pine Swamp), Raynham / Taunton MA, as it may have looked about 1600.', 'fowling pond pine swamp raynham taunton massachusetts 1600 restoration'],
  ['palaces', 'Palaces Showcase — 3D/VR', 'Walkable classical palaces and estates plus a glass-vaulted botanical conservatory.', 'palaces showcase estates conservatory'],
  ['dc', 'Washington, D.C. & White House — 3D/VR', 'White House, State Ballroom, walkable Oval Office and the Diamond, the original 10-by-10-mile federal district.', 'washington dc white house oval office the diamond federal district'],
  ['hofburg-palace', 'The Hofburg Palace (Vienna) — 3D/VR', 'Walkable 3D Habsburg imperial residence in Vienna.', 'hofburg vienna palace habsburg'],
  ['laxenburg-palaces', 'Laxenburg & Franzensburg — 3D/VR', 'Habsburg imperial summer estate with Franzensburg Castle on its island.', 'laxenburg franzensburg palace'],
  ['papal-residence', 'Papal Residence in Rome — 3D/VR', 'St. Peter’s Square, Bernini’s colonnade, Apostolic Palace and Quirinal Palace.', 'papal vatican st peter rome palace'],
];
for (const [spot, t, ex, kw] of VR) add({ title: t, url: '/vr/?spot=' + spot, category: 'VR Build', excerpt: ex, keywords: kw + ' vr 3d' });

// Individual palaces from vr/palaces.js
try {
  const pj = fs.readFileSync(path.join(ROOT, 'vr/palaces.js'), 'utf8');
  const re = /\{\s*id:\s*'([^']+)',\s*label:\s*'([^']+)'/g; let m;
  const done = new Set(VR.map(v => v[0]));
  while ((m = re.exec(pj))) {
    if (done.has(m[1])) continue; done.add(m[1]);
    add({ title: m[2].replace(/\\'/g, "'") + ' — Palaces 3D/VR', url: '/vr/?spot=' + m[1], category: 'VR Build', excerpt: 'Walkable palace or interior in the Palaces showcase.', keywords: 'palace palaces showcase vr ' + m[2] });
  }
} catch (e) {}

// Merge duplicates that point at the same URL (e.g. homepage cards vs. curated VR entries)
const byUrl = new Map();
const merged = [];
for (let e of entries) {
  if (e.url === '/gallery/' || e.url.includes('#')) { merged.push(e); continue; }
  const prev = byUrl.get(e.url);
  if (!prev) { byUrl.set(e.url, e); merged.push(e); continue; }
  if (prev.keywords.startsWith('homepage project') && !e.keywords.startsWith('homepage project')) { const oldT = prev.title; prev.title = e.title; e = Object.assign({}, e, { title: oldT }); }
  prev.keywords = (prev.keywords + ' ' + e.title + ' ' + e.keywords).replace(/\s+/g, ' ').trim();
  if ((e.excerpt || '').length > (prev.excerpt || '').length && prev.url.startsWith('/vr/')) prev.excerpt = e.excerpt;
}

// De-duplicate by url+title
const seen = new Set();
const out = merged.filter(e => { const k = e.url + '|' + e.title; if (seen.has(k)) return false; seen.add(k); return true; });
fs.writeFileSync(path.join(ROOT, 'search-index.json'), JSON.stringify(out));
const counts = {};
for (const e of out) counts[e.category] = (counts[e.category] || 0) + 1;
console.log('Indexed', out.length, 'items', JSON.stringify(counts));
